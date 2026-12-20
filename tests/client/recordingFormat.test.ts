import { describe, expect, it } from "vitest";
import { extensionForMimeType, pickRecordingFormat } from "@/client/recordingFormat";

describe("pickRecordingFormat", () => {
  it("prefers webm/opus (Chrome, Android)", () => {
    expect(pickRecordingFormat(() => true)).toEqual({ mimeType: "audio/webm;codecs=opus", extension: "webm" });
  });

  it("falls back to mp4 (iOS Safari)", () => {
    expect(pickRecordingFormat((m) => m === "audio/mp4")).toEqual({ mimeType: "audio/mp4", extension: "mp4" });
  });

  it("lets the browser choose when nothing is reported as supported, or the check throws", () => {
    expect(pickRecordingFormat(() => false).mimeType).toBe("");
    expect(
      pickRecordingFormat(() => {
        throw new Error("boom");
      }).mimeType,
    ).toBe("");
  });
});

describe("extensionForMimeType (Whisper identifies format by extension)", () => {
  it.each([
    ["audio/webm;codecs=opus", "webm"],
    ["audio/mp4; codecs=mp4a.40.2", "mp4"],
    ["AUDIO/MP4", "mp4"],
    ["audio/x-m4a", "mp4"],
    ["audio/ogg;codecs=opus", "ogg"],
    ["audio/wav", "wav"],
  ])("%s → %s", (mime, ext) => {
    expect(extensionForMimeType(mime)).toBe(ext);
  });

  it("returns null for unknown types", () => {
    expect(extensionForMimeType("")).toBeNull();
    expect(extensionForMimeType("video/quicktime")).toBeNull();
  });
});
