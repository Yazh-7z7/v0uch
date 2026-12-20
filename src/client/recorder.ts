/**
 * Browser microphone recorder: MediaRecorder for the audio file, plus a Web Audio analyser that
 * feeds loudness frames to the end-of-speech detector. Audio stays in memory only (privacy rule:
 * no raw audio retained). The caller uploads the blob and drops it.
 */
import { createEndOfSpeechDetector, rmsOf, type EndOfSpeechConfig } from "./endOfSpeech";
import { RecorderError, classifyMediaError } from "./recorderErrors";
import { extensionForMimeType, pickRecordingFormat, type RecordingFormat } from "./recordingFormat";

export type StopReason = "manual" | "silence" | "max-duration";

export interface Recording {
  blob: Blob;
  mimeType: string;
  extension: RecordingFormat["extension"];
  durationMs: number;
  stoppedBy: StopReason;
  /** Voiced time detected (ms). */
  speechMs: number;
}

export interface RecorderOptions {
  /** null = push-to-talk: never stop automatically (except at maxDurationMs). */
  endOfSpeech: EndOfSpeechConfig | null;
  maxDurationMs: number;
  minDurationMs: number;
  onLevel?: (rms: number, isSpeech: boolean) => void;
  /** Called once when the recorder stops by itself (silence or max duration). */
  onAutoStop?: (reason: Exclude<StopReason, "manual">) => void;
}

const FRAME_INTERVAL_MS = 50;

export function recordingSupport(): RecorderError | null {
  if (typeof window === "undefined") return new RecorderError("unsupported");
  if (!window.isSecureContext) return new RecorderError("insecure-context");
  if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
    return new RecorderError("unsupported");
  }
  return null;
}

export class MicRecorder {
  private stream: MediaStream | null = null;
  private mediaRecorder: MediaRecorder | null = null;
  private audioContext: AudioContext | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  private chunks: Blob[] = [];
  private startedAt = 0;
  private speechMs = 0;
  private stopping: Promise<Recording> | null = null;

  constructor(private readonly options: RecorderOptions) {}

  /** Must be called from a user gesture (tap): iOS only allows audio to start inside one. */
  async start(): Promise<void> {
    const unsupported = recordingSupport();
    if (unsupported) throw unsupported;

    // Create the AudioContext synchronously inside the gesture (iOS requirement), before awaiting.
    const AudioCtx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    this.audioContext = AudioCtx ? new AudioCtx() : null;

    try {
      this.stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
    } catch (error) {
      this.cleanup();
      throw new RecorderError(classifyMediaError(error), error instanceof Error ? error.message : undefined);
    }

    const format = pickRecordingFormat((m) => MediaRecorder.isTypeSupported(m));
    try {
      this.mediaRecorder = format.mimeType
        ? new MediaRecorder(this.stream, { mimeType: format.mimeType })
        : new MediaRecorder(this.stream);
    } catch (error) {
      this.cleanup();
      throw new RecorderError("unsupported", error instanceof Error ? error.message : undefined);
    }

    this.chunks = [];
    this.mediaRecorder.ondataavailable = (event) => {
      if (event.data.size > 0) this.chunks.push(event.data);
    };
    this.mediaRecorder.start(250);
    this.startedAt = performance.now();
    this.startLevelMonitor();
  }

  private startLevelMonitor(): void {
    const { audioContext, stream } = this;
    if (!audioContext || !stream) return; // no Web Audio: manual stop and max duration still work
    void audioContext.resume().catch(() => undefined);
    const analyser = audioContext.createAnalyser();
    analyser.fftSize = 2048;
    audioContext.createMediaStreamSource(stream).connect(analyser);
    const buffer = new Float32Array(analyser.fftSize);
    const detector = this.options.endOfSpeech ? createEndOfSpeechDetector(this.options.endOfSpeech) : null;

    this.timer = setInterval(() => {
      const atMs = performance.now() - this.startedAt;
      analyser.getFloatTimeDomainData(buffer);
      const rms = rmsOf(buffer);

      if (atMs >= this.options.maxDurationMs) {
        this.autoStop("max-duration");
        return;
      }
      if (!detector) {
        this.options.onLevel?.(rms, rms > 0.015);
        return;
      }
      const decision = detector.push({ atMs, rms });
      this.speechMs = detector.speechMs;
      if (decision.type === "stop") this.autoStop(decision.reason);
      else this.options.onLevel?.(rms, decision.isSpeech);
    }, FRAME_INTERVAL_MS);
  }

  private autoStop(reason: Exclude<StopReason, "manual">): void {
    if (this.stopping) return;
    // Create the stop promise first so its reason is recorded; later stop() calls return the same promise.
    void this.stop(reason).catch(() => undefined);
    this.options.onAutoStop?.(reason);
  }

  /** Stop and return the recording. Safe to call more than once (returns the same promise). */
  stop(reason: StopReason = "manual"): Promise<Recording> {
    this.stopping ??= new Promise<Recording>((resolve, reject) => {
      const recorder = this.mediaRecorder;
      if (!recorder || recorder.state === "inactive") {
        this.cleanup();
        reject(new RecorderError("unknown", "Recorder was not running."));
        return;
      }
      const durationMs = performance.now() - this.startedAt;
      recorder.onstop = () => {
        const mimeType = recorder.mimeType || this.chunks[0]?.type || "";
        const blob = new Blob(this.chunks, { type: mimeType });
        this.chunks = [];
        this.cleanup();
        if (durationMs < this.options.minDurationMs || blob.size === 0) {
          reject(new RecorderError("too-short"));
          return;
        }
        resolve({
          blob,
          mimeType,
          extension: extensionForMimeType(mimeType) ?? "webm",
          durationMs: Math.round(durationMs),
          stoppedBy: reason,
          speechMs: Math.round(this.speechMs),
        });
      };
      recorder.stop();
    });
    return this.stopping;
  }

  /** Abort without producing a recording (e.g. the rep leaves the page). */
  cancel(): void {
    if (this.mediaRecorder && this.mediaRecorder.state !== "inactive") {
      this.mediaRecorder.onstop = null;
      this.mediaRecorder.stop();
    }
    this.chunks = [];
    this.cleanup();
  }

  private cleanup(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = null;
    void this.audioContext?.close().catch(() => undefined);
    this.audioContext = null;
  }
}
