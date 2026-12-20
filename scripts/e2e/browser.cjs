const { chromium, devices } = require('playwright');
const path = require('path');
const S = process.argv[2] ?? path.join(__dirname, 'out');
require('fs').mkdirSync(S, { recursive: true });
const WAV = path.join(__dirname, 'fixtures', 'speech.wav');
const setMode = (m) => fetch('http://localhost:3199/__mode', { method: 'POST', body: m });
const agentText = (p) => p.locator('p[aria-live=polite]').innerText();
(async () => {
  const b = await chromium.launch({ args: ['--use-fake-device-for-media-stream', `--use-file-for-fake-audio-capture=${WAV}`, '--use-fake-ui-for-media-stream'] });
  const ctxOpts = process.env.VP === 'desktop' ? { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 } : { ...devices['Pixel 7'] };
  const p = await (await b.newContext({ ...ctxOpts, permissions: ['microphone'] })).newPage();
  const tag = process.env.VP === 'desktop' ? 'd' : 'm';
  p.on('pageerror', (e) => console.log('PAGE ERROR', e.message));
  await p.goto(process.env.BASE ?? 'http://localhost:3142'); await p.waitForTimeout(800);
  await p.screenshot({ path: `${S}/v26-${tag}-t14-start.png` });

  if (process.env.SKIP_A) { await p.getByRole('button', { name: 'Start debrief' }).waitFor(); } else {
  // A) full voice interview: model always wants to ask → code stops at 5, read-back, correction, final
  await setMode('ok,ask');
  const t0 = Date.now();
  await p.getByRole('button', { name: 'Start debrief' }).click();
  await p.getByText('Listening').waitFor({ timeout: 15000 });
  console.log('A opening:', await agentText(p));
  let seen = [];
  for (let i = 0; i < 7; i++) {
    await p.waitForFunction((prev) => { const t = document.querySelector('p[aria-live=polite]')?.textContent; return t && t !== prev; }, seen[seen.length - 1] ?? 'Hi, I\'m v0uch. How did the meeting go? Tell me in your own words, in English or Hindi.', { timeout: 40000 });
    const t = await agentText(p);
    seen.push(t);
    const prog = await p.getByText(/Question \d of 5|Your story first/).innerText();
    console.log(`A turn ${i + 1}: [${prog.replace(/\n/g, ' / ')}] ${t}`);
    if (i === 1) await p.screenshot({ path: `${S}/v26-${tag}-t14-question.png` });
    if (/card is ready/.test(t)) break;
  }
  await p.getByRole('heading', { name: /^Visit card/ }).waitFor({ timeout: 20000 });
  console.log('A total seconds:', Math.round((Date.now() - t0) / 1000));
  const card = await p.locator('ul').last().innerText(); 
  console.log('A card:', card.replace(/\n/g, ' | '));
  await p.getByText('Follow-up draft').waitFor({ timeout: 20000 });
  console.log('A follow-up:', (await p.getByText('Follow-up draft').locator('../..').innerText()).replace(/\n/g, ' | '));
  await p.getByText('Turn timings (ms)').click();
  console.log('A timings:', (await p.locator('table').innerText()).replace(/\n/g, ' | '));
  await p.screenshot({ path: `${S}/v26-${tag}-t14-card.png`, fullPage: true });
  // T2.3: correct the next step → score must recompute
  const scoreText = async () => (await p.getByRole('heading', { name: 'Reality score' }).locator('../../..').innerText()).replace(/\n/g, ' ');
  console.log('A score:', await scoreText());
  console.log('E before:', await scoreText());
  await p.getByRole('button', { name: 'Edit Next step' }).click();
  await p.screenshot({ path: `${S}/v26-${tag}-t23-editor.png` });
  await p.getByRole('radio', { name: 'Evidence' }).check({ force: true });
  await p.getByLabel('Next step', { exact: true }).fill('call to discuss the comparison');
  await p.getByLabel('Date', { exact: true }).fill('Friday 11 am');
  await p.getByLabel('Who proposed the date?').selectOption('customer');
  await p.getByRole('button', { name: 'Save' }).click();
  console.log('E after :', await scoreText());
  console.log('E row   :', (await p.getByText('call to discuss the comparison').locator('..').innerText()).replace(/\n/g, ' | '));
  await p.locator('#follow-up').fill('Hi Priya, thanks for today. Sending the comparison sheet tonight. Talk Friday 11 am.');
  console.log('E draft :', await p.getByText('Edited by you', { exact: true }).isVisible(), await p.getByText(/left$/).innerText());
  // T2.4: share links + downloads
  const wa = await p.getByRole('link', { name: 'WhatsApp' }).getAttribute('href');
  console.log('X whatsapp:', wa.slice(0, 60) + '…', '| decodes ok:', new URL(wa).searchParams.get('text') === 'Hi Priya, thanks for today. Sending the comparison sheet tonight. Talk Friday 11 am.');
  console.log('X sms/email:', (await p.getByRole('link', { name: 'SMS' }).getAttribute('href')).slice(0, 30), (await p.getByRole('link', { name: 'Email' }).getAttribute('href')).slice(0, 40));
  const fs = require('fs');
  const [d1] = await Promise.all([p.waitForEvent('download'), p.getByRole('button', { name: 'Visit card (JSON)' }).click()]);
  const cardJson = JSON.parse(fs.readFileSync(await d1.path(), 'utf8'));
  console.log('X card file:', d1.suggestedFilename(), '| score', cardJson.realityScore.total, cardJson.realityScore.computedBy, '| nextStep flags', JSON.stringify(cardJson.flags.nextStep), '| followUp edited', cardJson.followUp.editedByRep, '| meta', JSON.stringify(cardJson.meta));
  const [d2] = await Promise.all([p.waitForEvent('download'), p.getByRole('button', { name: 'Session log (JSON)' }).click()]);
  const log = JSON.parse(fs.readFileSync(await d2.path(), 'utf8'));
  console.log('X log file:', d2.suggestedFilename(), '| turns', log.turns.length, '| audio', log.containsAudio, '| summary', JSON.stringify(log.latencySummary));
  await p.setViewportSize({ width: 360, height: 780 });
  const overflow = await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  console.log('E 360px horizontal overflow:', overflow);
  await p.screenshot({ path: `${S}/v26-${tag}-t23-360.png`, fullPage: true });
  await p.setViewportSize(ctxOpts.viewport ?? devices['Pixel 7'].viewport);

  // D) T2.7 end-to-end cycle: journey bar, Finish → Done, Visits (on-device), detail, How it works, leave guard, delete
  const journey = async () => (await p.locator('nav[aria-label="Debrief progress"]').innerText()).replace(/\n/g, ' ');
  console.log('D journey on card:', await journey());
  await p.getByRole('button', { name: 'Finish visit' }).click();
  await p.getByRole('heading', { name: 'Debrief done.' }).waitFor({ timeout: 5000 });
  console.log('D journey done   :', await journey());
  console.log('D done screen    :', (await p.locator('main').innerText()).replace(/\n/g, ' | ').slice(0, 260));
  await p.screenshot({ path: `${S}/v27-${tag}-done.png`, fullPage: true });
  await p.getByRole('link', { name: 'Open this card' }).click();
  await p.getByRole('link', { name: '← All visits' }).waitFor();
  console.log('D detail         :', p.url().replace(/^.*#/, '#'), '|', await p.locator('h1').innerText(), '|', await scoreText());
  await p.screenshot({ path: `${S}/v27-${tag}-visit-detail.png`, fullPage: true });
  await p.getByRole('link', { name: /^Visits/ }).click();
  await p.getByRole('heading', { name: 'Visits' }).waitFor();
  await p.reload(); await p.getByRole('heading', { name: 'Visits' }).waitFor(); await p.waitForTimeout(300);
  console.log('D visits (after reload):', (await p.locator('main ul').last().innerText()).replace(/\n/g, ' | '));
  console.log('D localStorage has audio/turns:', await p.evaluate(() => /audio|"turns"/i.test(localStorage.getItem('v0uch.visits.v1') ?? '')));
  console.log('D visits overflow:', await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth));
  await p.screenshot({ path: `${S}/v27-${tag}-visits.png`, fullPage: true });
  await p.getByRole('link', { name: /How/ }).click();
  await p.getByRole('heading', { name: /Two minutes of talking/ }).waitFor();
  await p.screenshot({ path: `${S}/v27-${tag}-how.png`, fullPage: true });
  await p.getByRole('link', { name: 'v0uch home' }).click();
  await p.getByText('Recent visits').waitFor();
  console.log('D home recent    :', (await p.getByText('Recent visits').locator('../..').innerText()).replace(/\n/g, ' | '));
  console.log('D home 360px overflow:', await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth));
  await p.screenshot({ path: `${S}/v27-${tag}-home-recent.png`, fullPage: true });
  // leave guard mid-interview
  await p.getByText('Speak aloud').click();
  await p.getByRole('button', { name: 'Start debrief' }).click();
  await p.getByText('Listening').waitFor({ timeout: 10000 });
  console.log('D journey story  :', await journey(), '|', p.url().replace(/^.*#/, '#'));
  await p.getByRole('link', { name: /^Visits/ }).click();
  await p.getByRole('dialog').waitFor();
  console.log('D guard dialog   :', (await p.getByRole('dialog').innerText()).replace(/\n/g, ' | '), '| url', p.url().replace(/^.*#/, '#'));
  await p.screenshot({ path: `${S}/v27-${tag}-leave-guard.png` });
  await p.getByRole('button', { name: 'Keep going' }).click();
  console.log('D kept going     :', await p.getByText('Listening').isVisible(), (await p.getByRole('dialog').count()) === 0);
  await p.goBack();
  await p.getByRole('dialog').waitFor();
  console.log('D back button guarded:', p.url().replace(/^.*#/, '#'));
  await p.getByRole('button', { name: 'Leave and discard' }).click();
  await p.waitForTimeout(400);
  console.log('D after discard  :', p.url().replace(/^.*#/, '#'), '| visits still', await p.evaluate(() => JSON.parse(localStorage.getItem('v0uch.visits.v1') ?? '[]').length));
  // delete from detail
  await p.goto((process.env.BASE ?? 'http://localhost:3142') + '/#/visits');
  await p.locator('main ul a').first().click();
  await p.getByRole('button', { name: 'Delete visit' }).click();
  await p.getByRole('dialog').getByRole('button', { name: 'Delete' }).click();
  await p.getByText('No visits yet').waitFor({ timeout: 5000 });
  console.log('D deleted → empty list:', p.url().replace(/^.*#/, '#'));
  await p.getByRole('link', { name: 'Debrief', exact: true }).click();
  await p.getByRole('button', { name: 'Start debrief' }).waitFor();
  await p.getByText('Speak aloud').click(); // back on, as flow B expects to turn it off
  }

  if (process.env.ONLY_A) { await b.close(); return; }
  // B) typed answers + malformed model output → template read-back, then 429 STT error + retry
  if (!process.env.SKIP_A && await p.getByRole('button', { name: 'New debrief' }).count()) await p.getByRole('button', { name: 'New debrief' }).click();
  await p.getByText('Speak aloud').click();
  await setMode('ok,bad');
  await p.getByRole('button', { name: 'Start debrief' }).click();
  await p.getByText('Listening').waitFor({ timeout: 10000 });
  await p.getByRole('button', { name: 'Type instead' }).click();
  await p.locator('#typed').fill('Met Priya. She said the premium feels high.');
  await p.getByRole('button', { name: 'Send answer' }).click();
  await p.waitForFunction(() => /Anything I got wrong\?/.test(document.querySelector('p[aria-live=polite]')?.textContent ?? ''), null, { timeout: 20000 });
  console.log('B malformed → template read-back:', await agentText(p), '|', await p.getByText(/Question \d of 5|Your story first/).innerText());

  await setMode('429,ask');
  await p.getByText('Listening').waitFor({ timeout: 10000 });
  await p.waitForTimeout(2500);
  await p.getByRole('button', { name: 'Done' }).click();
  await p.getByText("Couldn't transcribe that").waitFor({ timeout: 25000 });
  console.log('B 429:', (await p.locator('main [role=alert]').innerText()).replace(/\n/g, ' | '));
  await setMode('ok,ask');
  await p.locator('main [role=alert]').getByRole('button', { name: 'Try again' }).click();
  await p.getByRole('heading', { name: /^Visit card/ }).waitFor({ timeout: 25000 });
  console.log('B after retry, card shown:', await p.getByRole('heading', { name: /^Visit card/ }).innerText());

  // C) server down → clear message
  await p.getByRole('button', { name: 'New debrief' }).click();
  await p.route('**/api/transcribe', (r) => r.abort('connectionrefused'));
  await p.getByRole('button', { name: 'Start debrief' }).click();
  await p.getByText('Listening').waitFor({ timeout: 10000 });
  await p.waitForTimeout(2500);
  await p.getByRole('button', { name: 'Done' }).click();
  await p.getByText("Couldn't transcribe that").waitFor({ timeout: 10000 });
  console.log('C network:', (await p.locator('main [role=alert]').innerText()).replace(/\n/g, ' | '));
  await b.close();
})().catch(e => { console.error('E2E FAILED:', e.message); process.exit(1); });
