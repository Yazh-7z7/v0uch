# Browser and live checks (dev tools, not part of the app)

These scripts are how every UI ticket (T1.2–T2.7) was checked. They aren't in `npm run check`, because they need a browser.

Setup (once, on your machine; Playwright isn't a project dependency on purpose):
```bash
npm install --no-save playwright && npx playwright install chromium
```

## 1. Full browser flow against a Groq stand-in (no API key, no tokens used)
Terminal 1, the stand-in for Groq (port 3199):
```bash
node scripts/e2e/fake-groq.mjs
```
Terminal 2, the app pointed at it:
```bash
npm run build && GROQ_API_KEY=test-key GROQ_BASE_URL=http://localhost:3199 npx next start -p 3142
```
Terminal 3, the test (phone size; add `VP=desktop` for 1440×900, `ONLY_A=1` for the main flow only):
```bash
node scripts/e2e/browser.cjs
```
It drives the real UI with a simulated microphone (`fixtures/speech.wav`): 5 questions → read-back → correction → card; edits a field (score 1/5 → 2/5); checks the WhatsApp/SMS/email links and both JSON downloads; then (T2.7) the journey bar, Finish visit → Done, the Visits list after a reload, a saved visit's page, How it works, the leave-debrief guard on a nav link and on Back, and deleting a visit; then malformed model output, an STT 429 with Try again, and the server being unreachable. Screenshots go to `scripts/e2e/out/`. Every printed line should appear without `E2E FAILED`.

## 2. Typed debrief against the deployed app (real model, uses Groq tokens)
```bash
node scripts/e2e/live.mjs '["Meeting went well, she loved the plan.", "She said the premium feels high and she will discuss it with her husband.", "I said I would send a comparison sheet.", "I dont know if anyone else is involved.", "Nothing else.", "No, that is right."]'
```
`BASE=http://localhost:3000` targets a local server instead. Writes `live-out.json` (gitignored). It prints each question, the card, the follow-up and the latency per turn. Space runs at least a minute apart on the free tier.
