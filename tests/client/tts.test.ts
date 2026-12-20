import { describe, expect, it } from "vitest";
import { pickVoice, splitForSpeech, spokenText } from "@/client/tts";

const voices = [
  { name: "Samantha", lang: "en-US", localService: true },
  { name: "Rishi", lang: "en-IN", localService: true },
  { name: "Lekha", lang: "hi-IN", localService: true },
];

describe("spokenText", () => {
  it("pronounces the brand as Vouch", () => {
    expect(spokenText("Hi, I'm v0uch. V0UCH here.")).toBe("Hi, I'm Vouch. Vouch here.");
  });
});

describe("pickVoice", () => {
  it("prefers Indian English for English and romanised Hinglish", () => {
    expect(pickVoice(voices, "en", "How did it go?")?.name).toBe("Rishi");
    expect(pickVoice(voices, "hinglish", "Unhone kya bola?")?.name).toBe("Rishi");
  });
  it("uses a Hindi voice for Devanagari or Hindi", () => {
    expect(pickVoice(voices, "hinglish", "उन्होंने क्या कहा?")?.name).toBe("Lekha");
    expect(pickVoice(voices, "hi", "Kaun decide karega?")?.name).toBe("Lekha");
  });
  it("falls back to any English voice, then null", () => {
    expect(pickVoice([voices[0]!], "hi", "क्या")?.name).toBe("Samantha");
    expect(pickVoice([{ name: "x", lang: "fr-FR" }], "en", "hi")).toBeNull();
  });
  it("accepts underscore language tags (Android)", () => {
    expect(pickVoice([{ name: "a", lang: "hi_IN" }], "hi", "x")?.name).toBe("a");
  });
});

describe("splitForSpeech", () => {
  it("groups sentences into chunks under the limit", () => {
    const chunks = splitForSpeech("One. Two? Three! Four.", 11);
    expect(chunks).toEqual(["One. Two?", "Three!", "Four."]);
  });
  it("handles the Hindi full stop and text without punctuation", () => {
    expect(splitForSpeech("हाँ। ठीक है।", 3)).toEqual(["हाँ।", "ठीक है।"]);
    expect(splitForSpeech("no punctuation here")).toEqual(["no punctuation here"]);
  });
});
