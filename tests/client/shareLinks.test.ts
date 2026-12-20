import { describe, expect, it } from "vitest";
import { emailUrl, smsUrl, whatsappUrl } from "@/client/shareLinks";

const tricky = "Namaste Priya 🙏\nPremium ₹1.25 lakh & discount #2? 50% off = नमस्ते";

describe("share links (rep sends; text must survive encoding)", () => {
  it("WhatsApp: wa.me with fully encoded text that decodes back exactly", () => {
    const url = whatsappUrl(tricky);
    expect(url.startsWith("https://wa.me/?text=")).toBe(true);
    const encoded = url.slice("https://wa.me/?text=".length);
    expect(encoded).not.toMatch(/[\s&#?\n]/);
    expect(decodeURIComponent(encoded)).toBe(tricky);
    expect(new URL(url).searchParams.get("text")).toBe(tricky);
  });

  it("SMS and email bodies are encoded and decode back exactly", () => {
    const sms = smsUrl(tricky);
    expect(sms.startsWith("sms:?&body=")).toBe(true);
    expect(decodeURIComponent(sms.slice("sms:?&body=".length))).toBe(tricky);

    const mail = emailUrl(tricky);
    const [, query] = mail.split("?");
    const params = new URLSearchParams(query);
    expect(params.get("body")).toBe(tricky);
    expect(params.get("subject")).toBe("Following up on our meeting");
  });

  it("no recipient is ever pre-filled (the rep chooses the contact)", () => {
    expect(whatsappUrl("hi")).not.toMatch(/phone=|wa\.me\/\d/);
    expect(smsUrl("hi")).toMatch(/^sms:\?/);
    expect(emailUrl("hi")).toMatch(/^mailto:\?/);
  });
});
