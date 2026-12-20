import { describe, expect, it } from "vitest";
import { validateAudioUpload } from "@/server/audioUpload";

const file = (bytes: number, name: string) => new File([new Uint8Array(bytes)], name);
const MAX = 4_000_000;

describe("validateAudioUpload", () => {
  it("accepts supported formats and normalises the filename", () => {
    for (const ext of ["webm", "mp4", "m4a", "ogg", "wav", "mp3"]) {
      const result = validateAudioUpload(file(5_000, `my recording.${ext.toUpperCase()}`), MAX);
      expect(result).toMatchObject({ ok: true, filename: `debrief.${ext}` });
    }
  });

  it("rejects a missing file or a text field", () => {
    expect(validateAudioUpload(null, MAX)).toMatchObject({ ok: false, problem: { status: 400, code: "NO_AUDIO" } });
    expect(validateAudioUpload("not a file", MAX)).toMatchObject({ ok: false, problem: { status: 400 } });
  });

  it("rejects unsupported formats with 415", () => {
    expect(validateAudioUpload(file(5_000, "notes.txt"), MAX)).toMatchObject({ ok: false, problem: { status: 415, code: "UNSUPPORTED_AUDIO" } });
    expect(validateAudioUpload(file(5_000, "noextension"), MAX)).toMatchObject({ ok: false, problem: { status: 415 } });
  });

  it("rejects oversize audio with 413 and empty audio with 422", () => {
    expect(validateAudioUpload(file(MAX + 1, "a.webm"), MAX)).toMatchObject({ ok: false, problem: { status: 413, code: "AUDIO_TOO_LARGE" } });
    expect(validateAudioUpload(file(10, "a.webm"), MAX)).toMatchObject({ ok: false, problem: { status: 422, code: "EMPTY_AUDIO" } });
  });
});
