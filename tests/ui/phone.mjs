// Screenshot tour of the phone-style interface (and a check for console errors).
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
const shots = process.argv[2] || '/tmp/bl-phone';
const w = Number(process.argv[3] || 1440), hgt = Number(process.argv[4] || 900);
fs.mkdirSync(shots, { recursive: true });
const data = '/tmp/bl-data-ph-' + Date.now();
const srv = spawn('dist/bl-linux', ['--no-browser', '--data', data], { stdio: ['ignore', 'pipe', 'pipe'] });
const url = await new Promise((res, rej) => { srv.stdout.on('data', (d) => { const m = String(d).match(/BL_URL=(\S+)/); if (m) res(m[1]); }); setTimeout(() => rej(new Error('no url')), 8000); });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: w, height: hgt } });
const errors = [];
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
const snap = async (n) => { await page.waitForTimeout(250); await page.screenshot({ path: `${shots}/${n}.png` }); };
async function closeModals() { for (let i = 0; i < 20; i++) { const m = page.locator('.modal-wrap:not(.closing)').last(); if (!(await m.count())) return; const b = m.locator('.modal-actions .btn:not(.locked)').first(); if (await b.count()) await b.click({ timeout: 3000 }).catch(() => {}); else { const c = m.locator('.close'); if (await c.count()) await c.click({ timeout: 2000 }).catch(() => {}); else { { const txt = (await m.innerText()).replace(/\s+/g, ' ').slice(0, 160); console.error('STUCK', txt); errors.push(`stuck dialog: ${txt}`); } await page.keyboard.press('Escape'); return; } } await page.waitForTimeout(80); } }
await page.goto(url + (url.includes('?') ? '&' : '?') + 'test=1&ui=phone');
await page.waitForSelector('.title-screen');
await snap('01-title');
await page.getByRole('button', { name: /^New life/i }).click();
await snap('02-newlife');
await page.locator('.modal select').filter({ hasText: '18 — adulthood' }).first().selectOption('18');
await page.getByRole('button', { name: /Be born/ }).click();
await page.waitForSelector('.ph-home');
async function tapFab() { for (let k = 0; k < 8; k++) { try { await page.locator('.ph-notch .age-fab').click({ timeout: 2000 }); return; } catch { await closeModals(); await page.waitForTimeout(200); } } throw new Error('the age button stayed blocked'); }
await closeModals();
for (let i = 0; i < 2; i++) { await tapFab(); await page.waitForTimeout(300); const ev = page.locator('.modal-wrap:not(.closing)'); if (await ev.count()) { await snap('04-event-' + i); await closeModals(); } }
await snap('03-home');
for (const [id, n] of [['work', '05-job'], ['assets', '06-assets'], ['people', '07-people'], ['activities', '08-activities']]) { await page.locator(`.ph-bar [data-nav="${id}"]`).click(); await snap(n); }
// play a little: run an activity, apply for a job, talk to family, skip ahead
const step = async (name, fn) => { try { await fn(); } catch (e) { errors.push(`${name}: ${String(e).split('\n').slice(0, 3).join(' ')}`); } };
await step('activity', async () => {
  await page.locator('.ph-bar [data-nav="activities"]').click();
  await page.locator('.cat-card').first().click();
  await page.locator('.act:not(.locked)').first().click(); await page.waitForTimeout(250);
  await snap('08b-activity'); await closeModals();
});
await step('job', async () => {
  await page.locator('.ph-bar [data-nav="work"]').click();
  const j = page.locator('.job-row:not(.locked)').first();
  if (await j.count()) { await j.click(); await page.waitForTimeout(250); await snap('08c-job-apply'); await closeModals(); }
});
await step('talk', async () => {
  await page.locator('.ph-bar [data-nav="people"]').click();
  await page.locator('.pcard').first().click(); await page.waitForTimeout(250);
  await snap('08d-profile');
  const b = page.locator('.modal-wrap:not(.closing) .btn:not(.locked), .screen .int-btn, .screen .tile-btn').first();
  if (await b.count()) { await b.click(); await page.waitForTimeout(250); }
  await closeModals();
});
await step('skip', async () => {
  await page.locator('.ph-bar [data-nav="life"], .ph-back').first().click().catch(() => {});
  await page.evaluate(() => { const a = window.__bl; a.screen = 'life'; a.render(); });
  await page.getByRole('button', { name: '10 years' }).click(); await page.waitForTimeout(500); await closeModals();
  await snap('08e-after-skip');
});
await step('shift', async () => {
  await page.evaluate(() => { const a = window.__bl; const p = a.s.people[a.s.playerId]; if (!p.job) p.job = { trackId: 'nurse', level: 0, salary: 3000000, perf: 50, years: 0, totalYears: 0, employer: 'City Hospital', started: a.s.year, hours: 37 }; delete p.fameCareer; a.screen = 'life'; a.render(); });
  await page.locator('.ph-row', { hasText: /Work a shift|Continue your shift/ }).first().click(); await page.waitForTimeout(250);
  await snap('35-shift-card');
  let picked = 0;
  for (let i = 0; i < 24; i++) {
    const m = page.locator('.modal-wrap:not(.closing)').last();
    if (!(await m.count())) break;
    const choice = m.locator('.shift-choice').first();
    if (await choice.count()) { await choice.click(); picked++; await page.waitForTimeout(200); if (picked === 1) await snap('36-shift-result'); continue; }
    await m.locator('.modal-actions .btn').first().click(); await page.waitForTimeout(150);
  }
  if (picked < 3) errors.push(`shift: only ${picked} choices made`);
  const logged = await page.evaluate(() => window.__bl.s.journal.at(-1).lines.some((l) => /shift as/.test(l.t)));
  if (!logged) errors.push('shift: no journal line after the shift');
});
await step('today', async () => {
  await page.evaluate(() => { const a = window.__bl; a.s.pending = []; a.screen = 'life'; a.render(); });
  await page.locator('.ph-row', { hasText: 'Live today' }).first().click(); await page.waitForTimeout(200);
  await snap('37-today');
  const doy0 = await page.evaluate(() => window.__bl.s.doy ?? 1);
  for (let i = 0; i < 6; i++) {
    const o = page.locator('.td-opt:not(.locked)').first();
    if (!(await o.count())) break;
    await o.click(); await page.waitForTimeout(150); await closeModals();
    if ((await page.evaluate(() => window.__bl.s.doy ?? 1)) > doy0) break;
  }
  if ((await page.evaluate(() => window.__bl.s.doy ?? 1)) <= doy0) errors.push('today: the day never ended');
  await snap('38-today-next');
});
await step('travel', async () => {
  await page.evaluate(() => { const a = window.__bl; const p = a.s.people[a.s.playerId]; p.cash += 50000000; a.screen = 'travel'; a.render(); });
  await page.waitForTimeout(200);
  const pass = page.getByRole('button', { name: /Get a passport/ }); if (await pass.count()) { await pass.click(); await page.waitForTimeout(150); await closeModals(); }
  await snap('44-travel');
  if (!(await page.locator('.worldmap').count())) errors.push('travel: no map');
  const book = page.getByRole('button', { name: /^Book it —/ });
  let said = '';
  if (await book.count()) { await book.click(); await page.waitForTimeout(250); await snap('45-trip'); said = await page.locator('.modal-wrap:not(.closing)').last().innerText().catch(() => ''); await closeModals(); }
  else errors.push('travel: could not book');
  // the days of the trip
  if (await page.locator('.trip-head').count()) {
    await snap('45b-trip-days');
    const sight = page.locator('.sight-card:not(:disabled)').first();
    if (await sight.count()) { await sight.click(); await page.waitForTimeout(250); await closeModals(); } else errors.push('trip: nothing to do');
    await page.getByRole('button', { name: /Go home early/ }).click(); await page.waitForTimeout(250); await closeModals();
    if (await page.locator('.trip-head').count()) errors.push('trip: still away after going home');
  }
  const went = await page.evaluate(() => Object.keys(window.__bl.s.people[window.__bl.s.playerId].visited ?? {}).length);
  if (!went && !/refused|turned away|can.t|not allowed|need/i.test(said)) errors.push(`travel: the trip was not recorded (${said.slice(0, 120).replace(/\s+/g, ' ')})`);
});
await step('auctions', async () => {
  await page.evaluate(() => { const a = window.__bl; const p = a.s.people[a.s.playerId]; p.cash += 50000000; a.screen = 'auctions'; a.render(); });
  await page.waitForTimeout(200);
  await snap('39-auctions');
  if ((await page.locator('.au-card').count()) < 4) errors.push('auctions: the sale is missing');
  const bid = page.locator('.au-card .btn', { hasText: 'Bid' }).first();
  await bid.click(); await page.waitForTimeout(150);
  await page.locator('.modal-wrap:not(.closing) .modal-actions .btn', { hasText: 'Up to' }).last().click(); await page.waitForTimeout(250);
  await snap('40-auction-result');
  await closeModals();
});
await step('zoo', async () => {
  await closeModals();
  await page.evaluate(() => { const a = window.__bl; const p = a.s.people[a.s.playerId]; p.cash += 1e12; if (p.justice.prison) { delete p.justice.prison; p.home = { kind: 'rent', rent: 0, label: 'Flat' }; } a.screen = 'business'; a.query.biz = ''; a.render(); });
  await page.waitForTimeout(200);
  await page.evaluate(() => { const d = document.querySelector('details.collapsible'); if (d) d.open = true; });
  // the buy dialog can be beaten to the screen by a toast or a late modal: try again if it does not appear
  const buy = page.locator('.modal-wrap:not(.closing) .btn', { hasText: /in cash/ }).first();
  for (let i = 0; i < 3 && !(await buy.isVisible().catch(() => false)); i++) {
    await closeModals();
    await page.evaluate(() => { const d = document.querySelector('details.collapsible'); if (d) d.open = true; });
    await page.locator('.gcard', { hasText: 'Zoo & Wildlife Park' }).first().click(); await page.waitForTimeout(400);
  }
  if (!(await buy.isVisible().catch(() => false))) await snap('46-zoo-no-dialog');
  await buy.click(); await page.waitForTimeout(300); await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.query.biz = Object.keys(a.s.businesses).find((id) => a.s.businesses[id].industry === 'zoo' && a.s.businesses[id].ownerId === a.s.playerId); a.render(); });
  await page.waitForTimeout(250);
  if (!(await page.locator('.venue-panel').count())) throw new Error('no venue panel');
  await page.evaluate(() => document.querySelector('.venue-panel').scrollIntoView({ block: 'start' }));
  await snap('46-zoo');
  await page.locator('.venue-panel .btn', { hasText: /Work a day at the zoo/ }).first().click(); await page.waitForTimeout(250);
  let saw = false;
  for (let i = 0; i < 20; i++) {
    const m = page.locator('.modal-wrap:not(.closing)').last();
    if (!(await m.count())) break;
    if (await m.locator('.shift-card').count()) { if (!saw) await snap('47-zoo-day'); saw = true; await m.locator('.shift-choice').first().click(); await page.waitForTimeout(150); continue; }
    await m.locator('.modal-actions .btn').first().click().catch(() => {}); await page.waitForTimeout(150);
  }
  if (!saw) throw new Error('the zoo day never opened');
  await page.evaluate(() => { const a = window.__bl; a.query.biz = ''; a.screen = 'life'; a.render(); });
});
await step('fame', async () => {
  await closeModals();
  await page.evaluate(() => { const a = window.__bl; const p = a.s.people[a.s.playerId]; p.ext.fame = 72; a.screen = 'fame'; a.render(); });
  await page.waitForTimeout(200);
  if (!(await page.locator('.fame-hero').count())) throw new Error('no fame screen');
  await snap('48-fame');
  await page.locator('.btn', { hasText: /television interview/ }).first().click(); await page.waitForTimeout(200); await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.screen = 'life'; a.render(); });
});
await step('phone', async () => {
  await page.evaluate(() => { const a = window.__bl; a.screen = 'life'; a.render(); });
  await page.locator('.ph-row', { hasText: 'Phone' }).first().click(); await page.waitForTimeout(200);
  await snap('30-phone-home');
  await page.locator('.pa-app[data-app="messages"]').click();
  await page.locator('.pa-thread', { has: page.locator('.pa-face svg') }).first().click(); await page.waitForTimeout(150);
  const hey = page.getByRole('button', { name: 'Check in' }); if (await hey.count()) await hey.click();
  await page.waitForTimeout(150);
  const callBtn = page.getByRole('button', { name: /Call/ }).first(); if (await callBtn.count()) await callBtn.click();
  await page.waitForTimeout(200); await closeModals();
  await snap('31-phone-thread');
  if ((await page.locator('.bub').count()) < 1) errors.push('phone: no message bubbles after texting');
  await page.locator('.pa-back').click(); await page.locator('.pa-back').click();
  await page.locator('.pa-app[data-app="feed"]').click();
  await page.getByRole('button', { name: /Post a selfie/ }).click(); await page.waitForTimeout(200); await closeModals();
  await snap('32-phone-feed');
  if (!(await page.locator('.post.mine').count())) errors.push('phone: my post is missing from the feed');
  await page.locator('.pa-back').click();
  await page.locator('.pa-app[data-app="channel"]').click();
  const g = page.getByRole('button', { name: 'Gaming' }); if (await g.count()) { await g.click(); await page.waitForTimeout(200); await snap('33a-channel-start'); await closeModals(); }
  await page.getByRole('button', { name: /Film, edit & upload/ }).click(); await page.waitForTimeout(200); await closeModals();
  await snap('33-phone-channel');
  if (!(await page.locator('.pa-video').count())) errors.push('phone: uploaded video missing');
  await page.locator('.pa-back').click();
  await page.locator('.pa-app[data-app="dating"]').click();
  const ev = page.getByRole('button', { name: 'Everyone' }); if (await ev.count()) { await ev.click(); await closeModals(); }
  for (let i = 0; i < 4; i++) { const like = page.locator('.pa-swipe .yes'); if (await like.count()) { await like.click(); await page.waitForTimeout(120); } }
  await snap('34-phone-dating');
  await page.locator('.pa-back').click();
});
await step('court', async () => {
  await closeModals();
  await page.evaluate(() => { const a = window.__bl; const p = a.s.people[a.s.playerId]; p.flags.pendingTrial = 4; p.justice.case = { crime: 3, evidence: 60 }; a.s.pending = []; a.screen = 'life'; a.render(); });
  await tapFab(); await page.waitForTimeout(300);
  for (let i = 0; i < 16; i++) {
    const m = page.locator('.modal-wrap:not(.closing)').last();
    if (!(await m.count())) { if (!(await page.evaluate(() => window.__bl.s.pending.length))) break; await tapFab(); await page.waitForTimeout(250); continue; }
    const plea = m.locator('.modal-actions .btn', { hasText: 'public defender' });
    if (await plea.count()) { await plea.click(); await page.waitForTimeout(250); break; }
    await m.locator('.modal-actions .btn:not(.locked)').first().click().catch(() => {}); await page.waitForTimeout(150);
  }
  // the result card, then the courtroom
  let saw = false;
  for (let i = 0; i < 30; i++) {
    const m = page.locator('.modal-wrap:not(.closing)').last();
    if (!(await m.count())) break;
    if (await m.locator('.shift-card').count()) { if (!saw) await snap('41-court'); saw = true; await m.locator('.shift-choice').first().click(); await page.waitForTimeout(150); continue; }
    if (/verdict/i.test(await m.innerText())) await snap('42-verdict');
    await m.locator('.modal-actions .btn').first().click().catch(() => {}); await page.waitForTimeout(150);
  }
  if (!saw) errors.push('court: the trial never opened');
  await page.evaluate(() => { const a = window.__bl; a.screen = 'justice'; a.render(); });
  await page.waitForTimeout(150); await snap('43-justice');
});
await page.evaluate(() => { const a = window.__bl; const p = a.s.people[a.s.playerId]; if (p.justice.prison) { delete p.justice.prison; p.home = { kind: 'rent', rent: 0, label: 'Flat' }; } a.render(); });
await page.locator('.ph-logo').click(); await snap('09-menu'); await page.keyboard.press('Escape'); await page.locator('.sheet-wrap').click({ position: { x: 5, y: 5 } }).catch(() => {});
await page.evaluate(() => { const a = window.__bl; if (a) { a.screen = 'settings'; a.render(); } });
await snap('10-settings');
let k = 11;
for (const scr of ['character', 'health', 'money', 'tree', 'world', 'business', 'challenges', 'achievements', 'time', 'bag', 'town', 'infinity']) {
  await page.evaluate((x) => { const a = window.__bl; a.screen = x; a.render(); }, scr);
  await snap(`${k++}-${scr}`);
}
// death screen
await step('death', async () => {
  await page.evaluate(() => { const a = window.__bl; a.screen = 'life'; a.render(); });
  for (let i = 0; i < 60 && !(await page.locator('.death, .ph-death, [data-screen="death"]').count()); i++) {
    await page.evaluate(() => { const a = window.__bl; const p = a.s.people[a.s.playerId]; if (p.alive) { p.stats.health = 0; p.conditions = [{ id: 'cancer_lung', since: a.s.year - 3, severity: 100, diagnosed: true }]; } a.render(); });
    const fab = page.locator('.ph-notch .age-fab'); if (!(await fab.count())) break;
    await fab.click({ timeout: 4000 }).catch(() => {}); await page.waitForTimeout(150); await closeModals();
    if (await page.evaluate(() => !window.__bl.s.people[window.__bl.s.playerId].alive)) break;
  }
  await page.waitForTimeout(400); await snap(`${k++}-death`);
});
// medieval life
await page.evaluate(() => { const a = window.__bl; a.screen = 'life'; a.render(); });
await page.locator('.ph-logo').click(); await page.waitForTimeout(200);
const mm = page.getByRole('button', { name: /Main menu|Quit to title|Title screen/i }).first();
if (await mm.count()) { await mm.click(); await closeModals(); }
if (!(await page.locator('.title-screen').count())) { await page.evaluate(() => location.reload()); }
await page.waitForSelector('.title-screen');
await page.getByRole('button', { name: /Medieval Life/ }).click();
await page.getByRole('button', { name: 'Begin' }).click();
await page.waitForTimeout(600); await closeModals();
await snap(`${k++}-medieval-day`);
for (const id of ['farm', 'village', 'people', 'bag']) { const b = page.locator(`.ph-bar [data-nav="${id}"]`); if (await b.count()) { await b.click(); await closeModals(); await snap(`${k++}-med-${id}`); } }
// the king's war: a summons, the campaign as a run of situations, home again
await step('war', async () => {
  await closeModals();
  await page.evaluate(() => { const a = window.__bl; const m = a.s.med; m.war = { seen: [], served: [], summons: { id: 'sluys', y: a.s.year, by: 9e9 } }; a.screen = 'day'; a.render(); });
  await page.waitForTimeout(200);
  if (!(await page.locator('.realm-banner').count())) throw new Error('no summons banner');
  await snap(`${k++}-med-summons`);
  await page.locator('.realm-banner .btn', { hasText: /Answer the summons/ }).first().click(); await page.waitForTimeout(250);
  let saw = false;
  for (let i = 0; i < 30; i++) {
    const m = page.locator('.modal-wrap:not(.closing)').last();
    if (!(await m.count())) break;
    if (await m.locator('.shift-card').count()) { if (!saw) await snap(`${k++}-med-campaign`); saw = true; await m.locator('.shift-choice').last().click(); await page.waitForTimeout(150); continue; }
    if (/Home from the war|Fallen/i.test(await m.innerText())) await snap(`${k++}-med-home`);
    await m.locator('.modal-actions .btn').first().click().catch(() => {}); await page.waitForTimeout(150);
  }
  if (!saw) throw new Error('the campaign never opened');
  await page.evaluate(() => { const a = window.__bl; if (a.s.people[a.s.playerId].alive) { a.screen = 'village'; a.render(); } });
  await page.waitForTimeout(150); await snap(`${k++}-med-realm`);
});
// Roman Life: the Forum, the arena, the year turning
await step('rome', async () => {
  await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.s = null; a.render(); });
  await page.waitForSelector('.title-screen');
  await page.getByRole('button', { name: /Roman Life/ }).click();
  await page.locator('.modal select').nth(1).selectOption('male');
  await page.locator('.modal select').nth(3).selectOption('adult');
  await page.getByRole('button', { name: 'Begin' }).click();
  await page.waitForTimeout(600); await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.screen = 'forum'; a.render(); });
  await page.waitForTimeout(200);
  if (!(await page.locator('.rome-hero').count())) throw new Error('no forum');
  await snap(`${k++}-rome-forum`);
  await page.locator('.btn', { hasText: /afternoon at the baths/ }).first().click(); await page.waitForTimeout(200); await closeModals();
  await page.evaluate(() => { const a = window.__bl; const p = a.s.people[a.s.playerId]; p.stats.health = 95; a.s.cheats.on.immortal = true; a.render(); });
  await page.locator('.btn', { hasText: /gladiator school as a murmillo/ }).first().click(); await page.waitForTimeout(200); await closeModals();
  await page.locator('.btn', { hasText: /Fight in the arena/ }).first().click(); await page.waitForTimeout(250);
  let saw = false;
  for (let i = 0; i < 20; i++) {
    const m = page.locator('.modal-wrap:not(.closing)').last();
    if (!(await m.count())) break;
    if (await m.locator('.shift-card').count()) { if (!saw) await snap(`${k++}-rome-arena`); saw = true; await m.locator('.shift-choice').first().click(); await page.waitForTimeout(150); continue; }
    await m.locator('.modal-actions .btn').first().click().catch(() => {}); await page.waitForTimeout(150);
  }
  if (!saw) throw new Error('the bout never opened');
  if (await page.evaluate(() => window.__bl.s.people[window.__bl.s.playerId].alive)) {
    await page.locator('.btn', { hasText: /^End AD/ }).first().click(); await page.waitForTimeout(300);
    await snap(`${k++}-rome-year`); await closeModals();
    await page.evaluate(() => { const a = window.__bl; a.screen = 'people'; a.render(); });
    await page.waitForTimeout(150); await snap(`${k++}-rome-people`);
  }
});
// The Roman Republic: 133 BC
await step('republic', async () => {
  await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.s = null; a.render(); });
  await page.waitForSelector('.title-screen');
  await page.getByRole('button', { name: /Roman Life/ }).click();
  await page.locator('.modal select').nth(0).selectOption('republic');
  if (!(await page.locator('.modal', { hasText: '133 BC' }).count())) errors.push('republic: the dialog should describe 133 BC');
  await page.locator('.modal select').nth(1).selectOption('male');
  await page.locator('.modal select').nth(3).selectOption('adult');
  await page.getByRole('button', { name: 'Begin' }).click();
  await page.waitForTimeout(600); await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.screen = 'forum'; a.render(); });
  await page.waitForTimeout(200);
  const hero = await page.locator('.rome-hero').innerText().catch(() => '');
  if (!/133 BC/.test(hero) || !/Gracchi/.test(hero)) errors.push('republic: the Forum should show 133 BC and the Gracchi: ' + hero.slice(0, 120).replace(/\s+/g, ' '));
  await snap(`${k++}-republic-forum`);
});
// Victorian London: the city, a beat, the year turning
await step('victorian', async () => {
  await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.s = null; a.render(); });
  await page.waitForSelector('.title-screen');
  await page.getByRole('button', { name: /Victorian London/ }).click();
  await page.locator('.modal select').nth(0).selectOption('male');
  await page.locator('.modal select').nth(1).selectOption('artisan');
  await page.locator('.modal select').nth(2).selectOption('anglican');
  await page.locator('.modal select').nth(3).selectOption('adult');
  await page.getByRole('button', { name: 'Begin' }).click();
  await page.waitForTimeout(600); await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.s.cheats.on.immortal = true; delete a.s.vic.trade; a.s.vic.career = { track: 'police', rank: 0, since: 1840 }; a.screen = 'london'; a.render(); });
  await page.waitForTimeout(200);
  if (!(await page.locator('.vic-hero').count())) throw new Error('no London screen');
  const hero = await page.locator('.vic-hero').innerText();
  if (!/1840/.test(hero) || !/Queen Victoria/.test(hero)) errors.push('victorian: the screen should show 1840 and Queen Victoria');
  await snap(`${k++}-vic-city`);
  await page.locator('.btn', { hasText: /Walk your beat/ }).first().click(); await page.waitForTimeout(250);
  let saw = false;
  for (let i = 0; i < 20; i++) {
    const m = page.locator('.modal-wrap:not(.closing)').last();
    if (!(await m.count())) break;
    if (await m.locator('.shift-card').count()) { if (!saw) await snap(`${k++}-vic-beat`); saw = true; await m.locator('.shift-choice').last().click(); await page.waitForTimeout(150); continue; }
    await m.locator('.modal-actions .btn').first().click().catch(() => {}); await page.waitForTimeout(150);
  }
  if (!saw) throw new Error('the beat never began');
  await page.locator('.btn', { hasText: /^End 1840/ }).first().click(); await page.waitForTimeout(300);
  await snap(`${k++}-vic-year`); await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.screen = 'people'; a.render(); });
  await page.waitForTimeout(150); await snap(`${k++}-vic-people`);
});
// The American frontier: St. Louis, the trail west, the year turning
await step('frontier', async () => {
  await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.s = null; a.render(); });
  await page.waitForSelector('.title-screen');
  await page.getByRole('button', { name: /American Frontier/ }).click();
  await page.locator('.modal select').nth(0).selectOption('male');
  await page.locator('.modal select').nth(1).selectOption('farmer');
  await page.locator('.modal select').nth(2).selectOption('american');
  await page.locator('.modal select').nth(3).selectOption('adult');
  await page.getByRole('button', { name: 'Begin' }).click();
  await page.waitForTimeout(600); await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.s.cheats.on.immortal = true; a.s.people[a.s.playerId].cash = 50000; a.screen = 'frontier'; a.render(); });
  await page.waitForTimeout(200);
  if (!(await page.locator('.west-hero').count())) throw new Error('no frontier screen');
  const hero = await page.locator('.west-hero').innerText();
  if (!/1850/.test(hero) || !/President Taylor/.test(hero) || !/St\. Louis/.test(hero)) errors.push('frontier: the screen should show 1850, President Taylor and St. Louis');
  await snap(`${k++}-west-city`);
  await page.locator('.btn', { hasText: /wagon train to California/ }).first().click(); await page.waitForTimeout(250);
  let saw = false;
  for (let i = 0; i < 20; i++) {
    const m = page.locator('.modal-wrap:not(.closing)').last();
    if (!(await m.count())) break;
    if (await m.locator('.shift-card').count()) { if (!saw) await snap(`${k++}-west-trail`); saw = true; await m.locator('.shift-choice').last().click(); await page.waitForTimeout(150); continue; }
    await m.locator('.modal-actions .btn').first().click().catch(() => {}); await page.waitForTimeout(150);
  }
  if (!saw) throw new Error('the trail never began');
  const region = await page.evaluate(() => window.__bl.s.west.region);
  if (region !== 'California') errors.push('frontier: the trail should end in California, not ' + region);
  await page.locator('.btn', { hasText: /^End 1850/ }).first().click(); await page.waitForTimeout(300);
  await snap(`${k++}-west-year`); await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.screen = 'people'; a.render(); });
  await page.waitForTimeout(150); await snap(`${k++}-west-people`);
});
// Chicago: the city, a jazz gig, the year turning
await step('chicago', async () => {
  await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.s = null; a.render(); });
  await page.waitForSelector('.title-screen');
  await page.getByRole('button', { name: /Chicago/ }).click();
  await page.locator('.modal select').nth(0).selectOption('female');
  await page.locator('.modal select').nth(1).selectOption('worker');
  await page.locator('.modal select').nth(2).selectOption('black');
  await page.locator('.modal select').nth(3).selectOption('adult');
  await page.getByRole('button', { name: 'Begin' }).click();
  await page.waitForTimeout(600); await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.s.cheats.on.immortal = true; a.s.chi.trade = { id: 'musician', skill: 40, since: 1920 }; a.screen = 'chicago'; a.render(); });
  await page.waitForTimeout(200);
  if (!(await page.locator('.chi-hero').count())) throw new Error('no Chicago screen');
  const hero = await page.locator('.chi-hero').innerText();
  if (!/1920/.test(hero) || !/Mayor Thompson/.test(hero) || !/Bronzeville/.test(hero)) errors.push('chicago: the screen should show 1920, Mayor Thompson and Bronzeville');
  await snap(`${k++}-chi-city`);
  await page.locator('.btn', { hasText: /Play a night on the South Side/ }).first().click(); await page.waitForTimeout(250);
  let saw = false;
  for (let i = 0; i < 20; i++) {
    const m = page.locator('.modal-wrap:not(.closing)').last();
    if (!(await m.count())) break;
    if (await m.locator('.shift-card').count()) { if (!saw) await snap(`${k++}-chi-gig`); saw = true; await m.locator('.shift-choice').last().click(); await page.waitForTimeout(150); continue; }
    await m.locator('.modal-actions .btn').first().click().catch(() => {}); await page.waitForTimeout(150);
  }
  if (!saw) throw new Error('the gig never began');
  const gigs = await page.evaluate(() => window.__bl.s.chi.gigs);
  if (gigs !== 1) errors.push('chicago: the gig should count, got ' + gigs);
  await page.locator('.btn', { hasText: /^End 1920/ }).first().click(); await page.waitForTimeout(300);
  await snap(`${k++}-chi-year`); await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.screen = 'people'; a.render(); });
  await page.waitForTimeout(150); await snap(`${k++}-chi-people`);
});
// Meiji Japan: the town, a rickshaw day, the year turning
await step('meiji', async () => {
  await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.s = null; a.render(); });
  await page.waitForSelector('.title-screen');
  await page.getByRole('button', { name: /Meiji Japan/ }).click();
  await page.locator('.modal select').nth(0).selectOption('male');
  await page.locator('.modal select').nth(1).selectOption('artisan');
  await page.locator('.modal select').nth(2).selectOption('tokyo');
  await page.locator('.modal select').nth(3).selectOption('buddhist');
  await page.locator('.modal select').nth(4).selectOption('adult');
  await page.getByRole('button', { name: 'Begin' }).click();
  await page.waitForTimeout(600); await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.s.cheats.on.immortal = true; a.s.meiji.trade = { id: 'rickshaw', skill: 30, since: 1868 }; a.screen = 'meiji'; a.render(); });
  await page.waitForTimeout(200);
  if (!(await page.locator('.meiji-hero').count())) throw new Error('no Meiji screen');
  const hero = await page.locator('.meiji-hero').innerText();
  if (!/1868/.test(hero) || !/Meiji 1/.test(hero) || !/Tokyo/.test(hero)) errors.push('meiji: the screen should show 1868, Meiji 1 and Tokyo');
  await snap(`${k++}-mj-city`);
  await page.locator('.btn', { hasText: /Take fares through the city/ }).first().click(); await page.waitForTimeout(250);
  let saw = false;
  for (let i = 0; i < 20; i++) {
    const m = page.locator('.modal-wrap:not(.closing)').last();
    if (!(await m.count())) break;
    if (await m.locator('.shift-card').count()) { if (!saw) await snap(`${k++}-mj-rickshaw`); saw = true; await m.locator('.shift-choice').last().click(); await page.waitForTimeout(150); continue; }
    await m.locator('.modal-actions .btn').first().click().catch(() => {}); await page.waitForTimeout(150);
  }
  if (!saw) throw new Error('the rickshaw day never began');
  await page.locator('.btn', { hasText: /^End 1868/ }).first().click(); await page.waitForTimeout(300);
  await snap(`${k++}-mj-year`); await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.screen = 'people'; a.render(); });
  await page.waitForTimeout(150); await snap(`${k++}-mj-people`);
});
// Ottoman Istanbul: the city, a fire, the year turning
await step('ottoman', async () => {
  await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.s = null; a.render(); });
  await page.waitForSelector('.title-screen');
  await page.getByRole('button', { name: /Ottoman Istanbul/ }).click();
  await page.locator('.modal select').nth(0).selectOption('male');
  await page.locator('.modal select').nth(1).selectOption('artisan');
  await page.locator('.modal select').nth(2).selectOption('armenian');
  await page.locator('.modal select').nth(3).selectOption('adult');
  await page.getByRole('button', { name: 'Begin' }).click();
  await page.waitForTimeout(600); await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.s.cheats.on.immortal = true; a.screen = 'istanbul'; a.render(); });
  await page.waitForTimeout(200);
  if (!(await page.locator('.otto-hero').count())) throw new Error('no Istanbul screen');
  const hero = await page.locator('.otto-hero').innerText();
  if (!/1850/.test(hero) || !/Abdülmecid/.test(hero) || !/Kumkapı/.test(hero)) errors.push('ottoman: the screen should show 1850, Abdülmecid and Kumkapı');
  await snap(`${k++}-ot-city`);
  await page.locator('.btn', { hasText: /Run with the tulumbacı/ }).first().click(); await page.waitForTimeout(250);
  let saw = false;
  for (let i = 0; i < 20; i++) {
    const m = page.locator('.modal-wrap:not(.closing)').last();
    if (!(await m.count())) break;
    if (await m.locator('.shift-card').count()) { if (!saw) await snap(`${k++}-ot-fire`); saw = true; await m.locator('.shift-choice').last().click(); await page.waitForTimeout(150); continue; }
    await m.locator('.modal-actions .btn').first().click().catch(() => {}); await page.waitForTimeout(150);
  }
  if (!saw) throw new Error('the fire never began');
  await page.locator('.btn', { hasText: /^End 1850/ }).first().click(); await page.waitForTimeout(300);
  await snap(`${k++}-ot-year`); await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.screen = 'people'; a.render(); });
  await page.waitForTimeout(150); await snap(`${k++}-ot-people`);
});
// Qing Canton: the city, the county examination, the year turning
await step('qing', async () => {
  await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.s = null; a.render(); });
  await page.waitForSelector('.title-screen');
  await page.getByRole('button', { name: /Qing Canton/ }).click();
  await page.locator('.modal select').nth(0).selectOption('male');
  await page.locator('.modal select').nth(1).selectOption('gentry');
  await page.locator('.modal select').nth(2).selectOption('punti');
  await page.locator('.modal select').nth(3).selectOption('youth');
  await page.getByRole('button', { name: 'Begin' }).click();
  await page.waitForTimeout(600); await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.s.cheats.on.immortal = true; a.screen = 'canton'; a.render(); });
  await page.waitForTimeout(200);
  if (!(await page.locator('.qing-hero').count())) throw new Error('no Canton screen');
  const hero = await page.locator('.qing-hero').innerText();
  if (!/1840/.test(hero) || !/Daoguang/.test(hero) || !/Canton/.test(hero)) errors.push('qing: the screen should show 1840, the Daoguang Emperor and Canton');
  await snap(`${k++}-qg-city`);
  await page.locator('.btn', { hasText: /Sit the county examination/ }).first().click(); await page.waitForTimeout(250);
  let saw = false;
  for (let i = 0; i < 20; i++) {
    const m = page.locator('.modal-wrap:not(.closing)').last();
    if (!(await m.count())) break;
    if (await m.locator('.shift-card').count()) { if (!saw) await snap(`${k++}-qg-exam`); saw = true; await m.locator('.shift-choice').last().click(); await page.waitForTimeout(150); continue; }
    await m.locator('.modal-actions .btn').first().click().catch(() => {}); await page.waitForTimeout(150);
  }
  if (!saw) throw new Error('the examination never began');
  const ex = await page.evaluate(() => window.__bl.s.qing.exams);
  if (ex !== 1) errors.push('qing: the examination should count, got ' + ex);
  await page.locator('.btn', { hasText: /^End 1840/ }).first().click(); await page.waitForTimeout(300);
  await snap(`${k++}-qg-year`); await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.screen = 'people'; a.render(); });
  await page.waitForTimeout(150); await snap(`${k++}-qg-people`);
});
// Heian-kyō: the capital, a poetry contest, the year turning
await step('heian', async () => {
  await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.s = null; a.render(); });
  await page.waitForSelector('.title-screen');
  await page.getByRole('button', { name: /Heian-kyō/ }).first().click();
  await page.locator('.modal select').nth(0).selectOption('female');
  await page.locator('.modal select').nth(1).selectOption('zuryo');
  await page.locator('.modal select').nth(2).selectOption('tendai');
  await page.locator('.modal select').nth(3).selectOption('adult');
  await page.getByRole('button', { name: 'Begin' }).click();
  await page.waitForTimeout(600); await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.s.cheats.on.immortal = true; a.screen = 'heian'; a.render(); });
  await page.waitForTimeout(200);
  if (!(await page.locator('.hn-hero').count())) throw new Error('no capital screen');
  const hero = await page.locator('.hn-hero').innerText();
  if (!/AD 990/.test(hero) || !/Ichijō/.test(hero) || !/Left Capital/.test(hero) || !/Tendai/.test(hero)) errors.push('heian: the screen should show AD 990, the Emperor Ichijō, the Left Capital and the faith');
  await snap(`${k++}-hn-capital`);
  await page.locator('.btn', { hasText: /Compete in a poetry contest/ }).first().click(); await page.waitForTimeout(250);
  let saw = false;
  for (let i = 0; i < 20; i++) {
    const m = page.locator('.modal-wrap:not(.closing)').last();
    if (!(await m.count())) break;
    if (await m.locator('.shift-card').count()) { if (!saw) await snap(`${k++}-hn-poetry`); saw = true; await m.locator('.shift-choice').last().click(); await page.waitForTimeout(150); continue; }
    await m.locator('.modal-actions .btn').first().click().catch(() => {}); await page.waitForTimeout(150);
  }
  if (!saw) throw new Error('the poetry contest never began');
  await page.locator('.btn', { hasText: /^End AD 990/ }).first().click(); await page.waitForTimeout(300);
  await snap(`${k++}-hn-year`); await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.screen = 'people'; a.render(); });
  await page.waitForTimeout(150); await snap(`${k++}-hn-people`);
});
// Bombay: the city, a mill shift, the year turning
await step('bombay', async () => {
  await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.s = null; a.render(); });
  await page.waitForSelector('.title-screen');
  await page.getByRole('button', { name: /Bombay/ }).first().click();
  await page.locator('.modal select').nth(0).selectOption('male');
  await page.locator('.modal select').nth(1).selectOption('girangaon');
  await page.locator('.modal select').nth(2).selectOption('hindu');
  await page.locator('.modal select').nth(3).selectOption('adult');
  await page.getByRole('button', { name: 'Begin' }).click();
  await page.waitForTimeout(600); await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.s.cheats.on.immortal = true; a.screen = 'bombay'; a.render(); });
  await page.waitForTimeout(200);
  if (!(await page.locator('.bom-hero').count())) throw new Error('no city screen');
  const hero = await page.locator('.bom-hero').innerText();
  if (!/1896/.test(hero) || !/Victoria/.test(hero) || !/Girangaon/.test(hero) || !/Hindu/.test(hero)) errors.push('bombay: the screen should show 1896, the Queen-Empress, Girangaon and the faith');
  await snap(`${k++}-bo-city`);
  await page.locator('.btn', { hasText: /Work a shift in the mill/ }).first().click(); await page.waitForTimeout(250);
  let saw = false;
  for (let i = 0; i < 20; i++) {
    const m = page.locator('.modal-wrap:not(.closing)').last();
    if (!(await m.count())) break;
    if (await m.locator('.shift-card').count()) { if (!saw) await snap(`${k++}-bo-mill`); saw = true; await m.locator('.shift-choice').last().click(); await page.waitForTimeout(150); continue; }
    await m.locator('.modal-actions .btn').first().click().catch(() => {}); await page.waitForTimeout(150);
  }
  if (!saw) throw new Error('the mill shift never began');
  await page.locator('.btn', { hasText: /^End 1896/ }).first().click(); await page.waitForTimeout(300);
  await snap(`${k++}-bo-year`); await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.screen = 'people'; a.render(); });
  await page.waitForTimeout(150); await snap(`${k++}-bo-people`);
});
// The Classic Maya: Tikal, a year in the milpa, the year turning
await step('maya', async () => {
  await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.s = null; a.render(); });
  await page.waitForSelector('.title-screen');
  await page.getByRole('button', { name: /The Classic Maya/ }).click();
  await page.locator('.modal select').nth(0).selectOption('male');
  await page.locator('.modal select').nth(1).selectOption('farmer');
  await page.locator('.modal select').nth(2).selectOption('maize');
  await page.locator('.modal select').nth(3).selectOption('adult');
  await page.getByRole('button', { name: 'Begin' }).click();
  await page.waitForTimeout(600); await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.s.cheats.on.immortal = true; a.screen = 'maya'; a.render(); });
  await page.waitForTimeout(200);
  if (!(await page.locator('.maya-hero').count())) throw new Error('no city screen');
  const hero = await page.locator('.maya-hero').innerText();
  if (!/AD 682/.test(hero) || !/Jasaw/.test(hero) || !/hamlet/.test(hero) || !/9\.12\./.test(hero)) errors.push('maya: the screen should show AD 682, Jasaw Chan K’awiil, the hamlet and the Long Count');
  await snap(`${k++}-my-city`);
  await page.locator('.btn', { hasText: /Work the milpa/ }).first().click(); await page.waitForTimeout(250);
  let saw = false;
  for (let i = 0; i < 20; i++) {
    const m = page.locator('.modal-wrap:not(.closing)').last();
    if (!(await m.count())) break;
    if (await m.locator('.shift-card').count()) { if (!saw) await snap(`${k++}-my-milpa`); saw = true; await m.locator('.shift-choice').last().click(); await page.waitForTimeout(150); continue; }
    await m.locator('.modal-actions .btn').first().click().catch(() => {}); await page.waitForTimeout(150);
  }
  if (!saw) throw new Error('the milpa year never began');
  await page.locator('.btn', { hasText: /^End AD 682/ }).first().click(); await page.waitForTimeout(300);
  await snap(`${k++}-my-year`); await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.screen = 'people'; a.render(); });
  await page.waitForTimeout(150); await snap(`${k++}-my-people`);
});
// Old Babylon: the city, a caravan to Mari, the year turning
await step('babylon', async () => {
  await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.s = null; a.render(); });
  await page.waitForSelector('.title-screen');
  await page.getByRole('button', { name: /Old Babylon/ }).click();
  await page.locator('.modal select').nth(0).selectOption('male');
  await page.locator('.modal select').nth(1).selectOption('tamkarum');
  await page.locator('.modal select').nth(2).selectOption('shamash');
  await page.locator('.modal select').nth(3).selectOption('adult');
  await page.getByRole('button', { name: 'Begin' }).click();
  await page.waitForTimeout(600); await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.s.cheats.on.immortal = true; a.screen = 'babylon'; a.render(); });
  await page.waitForTimeout(200);
  if (!(await page.locator('.bab-hero').count())) throw new Error('no city screen');
  const hero = await page.locator('.bab-hero').innerText();
  if (!/1792 BC/.test(hero) || !/Hammurabi/.test(hero) || !/Sippar/.test(hero) || !/Shamash/.test(hero)) errors.push('babylon: the screen should show 1792 BC, Hammurabi, Sippar and the god');
  await snap(`${k++}-bb-city`);
  await page.locator('.btn', { hasText: /Lead a caravan/ }).first().click(); await page.waitForTimeout(250);
  let saw = false;
  for (let i = 0; i < 20; i++) {
    const m = page.locator('.modal-wrap:not(.closing)').last();
    if (!(await m.count())) break;
    if (await m.locator('.shift-card').count()) { if (!saw) await snap(`${k++}-bb-caravan`); saw = true; await m.locator('.shift-choice').last().click(); await page.waitForTimeout(150); continue; }
    await m.locator('.modal-actions .btn').first().click().catch(() => {}); await page.waitForTimeout(150);
  }
  if (!saw) throw new Error('the caravan never left');
  await page.locator('.btn', { hasText: /^End 1792 BC/ }).first().click(); await page.waitForTimeout(300);
  await snap(`${k++}-bb-year`); await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.screen = 'people'; a.render(); });
  await page.waitForTimeout(150); await snap(`${k++}-bb-people`);
});
// Golden Age Amsterdam: the city, a voyage to Batavia, the year turning
await step('amsterdam', async () => {
  await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.s = null; a.render(); });
  await page.waitForSelector('.title-screen');
  await page.getByRole('button', { name: /Golden Age Amsterdam/ }).click();
  await page.locator('.modal select').nth(0).selectOption('male');
  await page.locator('.modal select').nth(1).selectOption('jordaan');
  await page.locator('.modal select').nth(2).selectOption('reformed');
  await page.locator('.modal select').nth(3).selectOption('adult');
  await page.getByRole('button', { name: 'Begin' }).click();
  await page.waitForTimeout(600); await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.s.cheats.on.immortal = true; a.s.ams.trade = { id: 'sailor', skill: 30, since: 1620 }; a.s.people[a.s.playerId].trade = 'Sailor of the East India Company'; a.screen = 'amsterdam'; a.render(); });
  await page.waitForTimeout(200);
  if (!(await page.locator('.ams-hero').count())) throw new Error('no city screen');
  const hero = await page.locator('.ams-hero').innerText();
  if (!/1620/.test(hero) || !/Maurice/.test(hero) || !/Jordaan/.test(hero) || !/Reformed/.test(hero)) errors.push('amsterdam: the screen should show 1620, Maurice, the Jordaan and the faith');
  await snap(`${k++}-am-city`);
  await page.locator('.btn', { hasText: /Sail to Batavia/ }).first().click(); await page.waitForTimeout(250);
  let saw = false;
  for (let i = 0; i < 20; i++) {
    const m = page.locator('.modal-wrap:not(.closing)').last();
    if (!(await m.count())) break;
    if (await m.locator('.shift-card').count()) { if (!saw) await snap(`${k++}-am-voyage`); saw = true; await m.locator('.shift-choice').last().click(); await page.waitForTimeout(150); continue; }
    await m.locator('.modal-actions .btn').first().click().catch(() => {}); await page.waitForTimeout(150);
  }
  if (!saw) throw new Error('the voyage never began');
  await page.locator('.btn', { hasText: /^End 1620/ }).first().click(); await page.waitForTimeout(300);
  await snap(`${k++}-am-year`); await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.screen = 'people'; a.render(); });
  await page.waitForTimeout(150); await snap(`${k++}-am-people`);
});
// The Mongol Empire: the camp, a bout at the naadam, the year turning
await step('mongol', async () => {
  await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.s = null; a.render(); });
  await page.waitForSelector('.title-screen');
  await page.getByRole('button', { name: /The Mongol Empire/ }).click();
  await page.locator('.modal select').nth(0).selectOption('male');
  await page.locator('.modal select').nth(1).selectOption('arat');
  await page.locator('.modal select').nth(2).selectOption('tengri');
  await page.locator('.modal select').nth(3).selectOption('adult');
  await page.getByRole('button', { name: 'Begin' }).click();
  await page.waitForTimeout(600); await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.s.cheats.on.immortal = true; a.screen = 'mongol'; a.render(); });
  await page.waitForTimeout(200);
  if (!(await page.locator('.mon-hero').count())) throw new Error('no camp screen');
  const hero = await page.locator('.mon-hero').innerText();
  if (!/1206/.test(hero) || !/Chinggis/.test(hero) || !/Onon/.test(hero) || !/herd of/.test(hero)) errors.push('mongol: the screen should show 1206, Chinggis Khan, the Onon and the herd');
  await snap(`${k++}-mn-camp`);
  await page.locator('.btn', { hasText: /Wrestle at the naadam/ }).first().click(); await page.waitForTimeout(250);
  let saw = false;
  for (let i = 0; i < 20; i++) {
    const m = page.locator('.modal-wrap:not(.closing)').last();
    if (!(await m.count())) break;
    if (await m.locator('.shift-card').count()) { if (!saw) await snap(`${k++}-mn-naadam`); saw = true; await m.locator('.shift-choice').last().click(); await page.waitForTimeout(150); continue; }
    await m.locator('.modal-actions .btn').first().click().catch(() => {}); await page.waitForTimeout(150);
  }
  if (!saw) throw new Error('the naadam never began');
  await page.locator('.btn', { hasText: /^End 1206/ }).first().click(); await page.waitForTimeout(300);
  await snap(`${k++}-mn-year`); await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.screen = 'people'; a.render(); });
  await page.waitForTimeout(150); await snap(`${k++}-mn-people`);
});
// Imperial Rio de Janeiro: the city, a roda of capoeira, the year turning
await step('rio', async () => {
  await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.s = null; a.render(); });
  await page.waitForSelector('.title-screen');
  await page.getByRole('button', { name: /Imperial Rio de Janeiro/ }).click();
  await page.locator('.modal select').nth(0).selectOption('male');
  await page.locator('.modal select').nth(1).selectOption('liberto');
  await page.locator('.modal select').nth(2).selectOption('catholic');
  await page.locator('.modal select').nth(3).selectOption('adult');
  await page.getByRole('button', { name: 'Begin' }).click();
  await page.waitForTimeout(600); await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.s.cheats.on.immortal = true; a.screen = 'rio'; a.render(); });
  await page.waitForTimeout(200);
  if (!(await page.locator('.rio-hero').count())) throw new Error('no Rio screen');
  const hero = await page.locator('.rio-hero').innerText();
  if (!/1850/.test(hero) || !/Pedro II/.test(hero) || !/Rio de Janeiro/.test(hero)) errors.push('rio: the screen should show 1850, Pedro II and Rio de Janeiro');
  await snap(`${k++}-rj-city`);
  await page.locator('.btn', { hasText: /Play capoeira in the roda/ }).first().click(); await page.waitForTimeout(250);
  let saw = false;
  for (let i = 0; i < 20; i++) {
    const m = page.locator('.modal-wrap:not(.closing)').last();
    if (!(await m.count())) break;
    if (await m.locator('.shift-card').count()) { if (!saw) await snap(`${k++}-rj-roda`); saw = true; await m.locator('.shift-choice').last().click(); await page.waitForTimeout(150); continue; }
    await m.locator('.modal-actions .btn').first().click().catch(() => {}); await page.waitForTimeout(150);
  }
  if (!saw) throw new Error('the roda never began');
  await page.locator('.btn', { hasText: /^End 1850/ }).first().click(); await page.waitForTimeout(300);
  await snap(`${k++}-rj-year`); await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.screen = 'people'; a.render(); });
  await page.waitForTimeout(150); await snap(`${k++}-rj-people`);
});
// Revolutionary Paris: the faubourg, a dinner cooked as cards, the year turning
await step('paris', async () => {
  await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.s = null; a.render(); });
  await page.waitForSelector('.title-screen');
  await page.getByRole('button', { name: /Revolutionary Paris/ }).click();
  await page.locator('.modal select').nth(0).selectOption('female');
  await page.locator('.modal select').nth(1).selectOption('menu');
  await page.locator('.modal select').nth(2).selectOption('catholic');
  await page.locator('.modal select').nth(3).selectOption('adult');
  await page.getByRole('button', { name: 'Begin' }).click();
  await page.waitForTimeout(600); await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.s.cheats.on.immortal = true; a.s.par.trade = { id: 'cook', skill: 30, since: 1780 }; a.screen = 'paris'; a.render(); });
  await page.waitForTimeout(200);
  if (!(await page.locator('.par-hero').count())) throw new Error('no Paris screen');
  const hero = await page.locator('.par-hero').innerText();
  if (!/1780/.test(hero) || !/Louis XVI/.test(hero) || !/Paris/.test(hero) || !/bread at 9 sous/.test(hero)) errors.push('paris: the screen should show 1780, Louis XVI, Paris and the price of bread');
  await snap(`${k++}-pa-faubourg`);
  await page.locator('.btn', { hasText: /Cook a great dinner/ }).first().click(); await page.waitForTimeout(250);
  let saw = false;
  for (let i = 0; i < 20; i++) {
    const m = page.locator('.modal-wrap:not(.closing)').last();
    if (!(await m.count())) break;
    if (await m.locator('.shift-card').count()) { if (!saw) await snap(`${k++}-pa-cuisine`); saw = true; await m.locator('.shift-choice').last().click(); await page.waitForTimeout(150); continue; }
    await m.locator('.modal-actions .btn').first().click().catch(() => {}); await page.waitForTimeout(150);
  }
  if (!saw) throw new Error('the dinner never began');
  await page.locator('.btn', { hasText: /^End 1780/ }).first().click(); await page.waitForTimeout(300);
  await snap(`${k++}-pa-year`); await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.screen = 'people'; a.render(); });
  await page.waitForTimeout(150); await snap(`${k++}-pa-people`);
});
// Colonial Boston: the town, a whaling voyage out of Nantucket, the year turning
await step('boston', async () => {
  await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.s = null; a.render(); });
  await page.waitForSelector('.title-screen');
  await page.getByRole('button', { name: /Colonial Boston/ }).click();
  await page.locator('.modal select').nth(0).selectOption('male');
  await page.locator('.modal select').nth(1).selectOption('sailor');
  await page.locator('.modal select').nth(2).selectOption('congregational');
  await page.locator('.modal select').nth(3).selectOption('adult');
  await page.getByRole('button', { name: 'Begin' }).click();
  await page.waitForTimeout(600); await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.s.cheats.on.immortal = true; a.s.people[a.s.playerId].cash += 9600; a.screen = 'boston'; a.render(); });
  await page.waitForTimeout(200);
  if (!(await page.locator('.bos-hero').count())) throw new Error('no Boston screen');
  const hero = await page.locator('.bos-hero').innerText();
  if (!/1760/.test(hero) || !/King George/.test(hero) || !/Boston/.test(hero)) errors.push('boston: the screen should show 1760, King George III and Boston');
  await snap(`${k++}-bs-town`);
  await page.locator('.btn', { hasText: /Go to Nantucket/ }).first().click(); await page.waitForTimeout(200); await closeModals();
  await page.locator('.btn', { hasText: /Ship out on a whaling voyage/ }).first().click(); await page.waitForTimeout(250);
  let saw = false;
  for (let i = 0; i < 20; i++) {
    const m = page.locator('.modal-wrap:not(.closing)').last();
    if (!(await m.count())) break;
    if (await m.locator('.shift-card').count()) { if (!saw) await snap(`${k++}-bs-whaler`); saw = true; await m.locator('.shift-choice').last().click(); await page.waitForTimeout(150); continue; }
    await m.locator('.modal-actions .btn').first().click().catch(() => {}); await page.waitForTimeout(150);
  }
  if (!saw) throw new Error('the whaling voyage never began');
  await page.locator('.btn', { hasText: /^End 1760/ }).first().click(); await page.waitForTimeout(300);
  await snap(`${k++}-bs-year`); await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.screen = 'people'; a.render(); });
  await page.waitForTimeout(150); await snap(`${k++}-bs-people`);
});
// New Kingdom Egypt: Set Maat, a season in the Valley of the Kings, the year turning
await step('egypt', async () => {
  await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.s = null; a.render(); });
  await page.waitForSelector('.title-screen');
  await page.getByRole('button', { name: /New Kingdom Egypt/ }).click();
  await page.locator('.modal select').nth(0).selectOption('male');
  await page.locator('.modal select').nth(1).selectOption('craftsman');
  await page.locator('.modal select').nth(2).selectOption('adult');
  await page.getByRole('button', { name: 'Begin' }).click();
  await page.waitForTimeout(600); await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.s.cheats.on.immortal = true; a.screen = 'thebes'; a.render(); });
  await page.waitForTimeout(200);
  if (!(await page.locator('.egy-hero').count())) throw new Error('no Thebes screen');
  const hero = await page.locator('.egy-hero').innerText();
  if (!/1350 BC/.test(hero) || !/Akhenaten/.test(hero) || !/Set Maat/.test(hero)) errors.push('egypt: the screen should show 1350 BC, Akhenaten and Set Maat');
  await snap(`${k++}-eg-deir`);
  await page.locator('.btn', { hasText: /Go up to the Valley/ }).first().click(); await page.waitForTimeout(250);
  let saw = false;
  for (let i = 0; i < 20; i++) {
    const m = page.locator('.modal-wrap:not(.closing)').last();
    if (!(await m.count())) break;
    if (await m.locator('.shift-card').count()) { if (!saw) await snap(`${k++}-eg-tomb`); saw = true; await m.locator('.shift-choice').last().click(); await page.waitForTimeout(150); continue; }
    await m.locator('.modal-actions .btn').first().click().catch(() => {}); await page.waitForTimeout(150);
  }
  if (!saw) throw new Error('the season in the Valley never began');
  await page.locator('.btn', { hasText: /^End 1350 BC/ }).first().click(); await page.waitForTimeout(300);
  await snap(`${k++}-eg-year`); await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.screen = 'people'; a.render(); });
  await page.waitForTimeout(150); await snap(`${k++}-eg-people`);
});
// Tudor London: the City, a voyage, the year turning
await step('tudor', async () => {
  await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.s = null; a.render(); });
  await page.waitForSelector('.title-screen');
  await page.getByRole('button', { name: /Tudor London/ }).click();
  await page.locator('.modal select').nth(0).selectOption('male');
  await page.locator('.modal select').nth(1).selectOption('craftsman');
  await page.locator('.modal select').nth(2).selectOption('catholic');
  await page.locator('.modal select').nth(3).selectOption('adult');
  await page.getByRole('button', { name: 'Begin' }).click();
  await page.waitForTimeout(600); await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.s.cheats.on.immortal = true; a.screen = 'tudor'; a.render(); });
  await page.waitForTimeout(200);
  if (!(await page.locator('.tud-hero').count())) throw new Error('no London screen');
  const hero = await page.locator('.tud-hero').innerText();
  if (!/1530/.test(hero) || !/Henry/.test(hero) || !/City of London/.test(hero)) errors.push('tudor: the screen should show 1530, Henry VIII and the City of London');
  await snap(`${k++}-td-city`);
  await page.locator('.btn', { hasText: /Give up your work/ }).first().click(); await page.waitForTimeout(200); await closeModals();
  await page.locator('.btn', { hasText: /Take up work: mariner/ }).first().click(); await page.waitForTimeout(200); await closeModals();
  await page.locator('.btn', { hasText: /Ship out on a voyage/ }).first().click(); await page.waitForTimeout(250);
  let saw = false;
  for (let i = 0; i < 20; i++) {
    const m = page.locator('.modal-wrap:not(.closing)').last();
    if (!(await m.count())) break;
    if (await m.locator('.shift-card').count()) { if (!saw) await snap(`${k++}-td-voyage`); saw = true; await m.locator('.shift-choice').last().click(); await page.waitForTimeout(150); continue; }
    await m.locator('.modal-actions .btn').first().click().catch(() => {}); await page.waitForTimeout(150);
  }
  if (!saw) throw new Error('the voyage never began');
  await page.locator('.btn', { hasText: /^End 1530/ }).first().click(); await page.waitForTimeout(300);
  await snap(`${k++}-td-year`); await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.screen = 'people'; a.render(); });
  await page.waitForTimeout(150); await snap(`${k++}-td-people`);
});
// Safavid Isfahan: the city, an evening at the zurkhaneh, the year turning
await step('persia', async () => {
  await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.s = null; a.render(); });
  await page.waitForSelector('.title-screen');
  await page.getByRole('button', { name: /Safavid Isfahan/ }).click();
  await page.locator('.modal select').nth(0).selectOption('male');
  await page.locator('.modal select').nth(1).selectOption('artisan');
  await page.locator('.modal select').nth(2).selectOption('shia');
  await page.locator('.modal select').nth(3).selectOption('adult');
  await page.getByRole('button', { name: 'Begin' }).click();
  await page.waitForTimeout(600); await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.s.cheats.on.immortal = true; a.screen = 'isfahan'; a.render(); });
  await page.waitForTimeout(200);
  if (!(await page.locator('.per-hero').count())) throw new Error('no Isfahan screen');
  const hero = await page.locator('.per-hero').innerText();
  if (!/1598/.test(hero) || !/Shah Abbas/.test(hero) || !/Isfahan/.test(hero)) errors.push('persia: the screen should show 1598, Shah Abbas and Isfahan');
  await snap(`${k++}-pr-city`);
  await page.locator('.btn', { hasText: /Train at the zurkhaneh/ }).first().click(); await page.waitForTimeout(250);
  let saw = false;
  for (let i = 0; i < 20; i++) {
    const m = page.locator('.modal-wrap:not(.closing)').last();
    if (!(await m.count())) break;
    if (await m.locator('.shift-card').count()) { if (!saw) await snap(`${k++}-pr-zurkhaneh`); saw = true; await m.locator('.shift-choice').last().click(); await page.waitForTimeout(150); continue; }
    await m.locator('.modal-actions .btn').first().click().catch(() => {}); await page.waitForTimeout(150);
  }
  if (!saw) throw new Error('the zurkhaneh never began');
  await page.locator('.btn', { hasText: /^End 1598/ }).first().click(); await page.waitForTimeout(300);
  await snap(`${k++}-pr-year`); await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.screen = 'people'; a.render(); });
  await page.waitForTimeout(150); await snap(`${k++}-pr-people`);
});
// Joseon: the city, a market day, the year turning
await step('joseon', async () => {
  await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.s = null; a.render(); });
  await page.waitForSelector('.title-screen');
  await page.getByRole('button', { name: /Joseon Korea/ }).click();
  await page.locator('.modal select').nth(0).selectOption('male');
  await page.locator('.modal select').nth(1).selectOption('merchant');
  await page.locator('.modal select').nth(2).selectOption('confucian');
  await page.locator('.modal select').nth(3).selectOption('adult');
  await page.getByRole('button', { name: 'Begin' }).click();
  await page.waitForTimeout(600); await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.s.cheats.on.immortal = true; a.screen = 'hanseong'; a.render(); });
  await page.waitForTimeout(200);
  if (!(await page.locator('.jos-hero').count())) throw new Error('no Hanseong screen');
  const hero = await page.locator('.jos-hero').innerText();
  if (!/1592/.test(hero) || !/Seonjo/.test(hero) || !/Hanseong/.test(hero)) errors.push('joseon: the screen should show 1592, King Seonjo and Hanseong');
  await snap(`${k++}-js-city`);
  await page.locator('.btn', { hasText: /Work the five-day market/ }).first().click(); await page.waitForTimeout(250);
  let saw = false;
  for (let i = 0; i < 20; i++) {
    const m = page.locator('.modal-wrap:not(.closing)').last();
    if (!(await m.count())) break;
    if (await m.locator('.shift-card').count()) { if (!saw) await snap(`${k++}-js-market`); saw = true; await m.locator('.shift-choice').last().click(); await page.waitForTimeout(150); continue; }
    await m.locator('.modal-actions .btn').first().click().catch(() => {}); await page.waitForTimeout(150);
  }
  if (!saw) throw new Error('the market day never began');
  await page.locator('.btn', { hasText: /^End 1592/ }).first().click(); await page.waitForTimeout(300);
  await snap(`${k++}-js-year`); await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.screen = 'people'; a.render(); });
  await page.waitForTimeout(150); await snap(`${k++}-js-people`);
});
// Florence: the city, a day in the bottega, the year turning
await step('florence', async () => {
  await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.s = null; a.render(); });
  await page.waitForSelector('.title-screen');
  await page.getByRole('button', { name: /Renaissance Florence/ }).click();
  await page.locator('.modal select').nth(0).selectOption('male');
  await page.locator('.modal select').nth(1).selectOption('artisan');
  await page.locator('.modal select').nth(2).selectOption('catholic');
  await page.locator('.modal select').nth(3).selectOption('adult');
  await page.getByRole('button', { name: 'Begin' }).click();
  await page.waitForTimeout(600); await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.s.cheats.on.immortal = true; a.s.flo.trade = { id: 'painter', skill: 30, since: 1490 }; a.screen = 'florence'; a.render(); });
  await page.waitForTimeout(200);
  if (!(await page.locator('.flo-hero').count())) throw new Error('no Florence screen');
  const hero = await page.locator('.flo-hero').innerText();
  if (!/1490/.test(hero) || !/Lorenzo/.test(hero) || !/Florence/.test(hero)) errors.push('florence: the screen should show 1490, Lorenzo and Florence');
  await snap(`${k++}-fl-city`);
  await page.locator('.btn', { hasText: /Work in the bottega/ }).first().click(); await page.waitForTimeout(250);
  let saw = false;
  for (let i = 0; i < 20; i++) {
    const m = page.locator('.modal-wrap:not(.closing)').last();
    if (!(await m.count())) break;
    if (await m.locator('.shift-card').count()) { if (!saw) await snap(`${k++}-fl-bottega`); saw = true; await m.locator('.shift-choice').last().click(); await page.waitForTimeout(150); continue; }
    await m.locator('.modal-actions .btn').first().click().catch(() => {}); await page.waitForTimeout(150);
  }
  if (!saw) throw new Error('the day in the bottega never began');
  await page.locator('.btn', { hasText: /^End 1490/ }).first().click(); await page.waitForTimeout(300);
  await snap(`${k++}-fl-year`); await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.screen = 'people'; a.render(); });
  await page.waitForTimeout(150); await snap(`${k++}-fl-people`);
});
// Mughal Agra: the city, a day in the workshops, the year turning
await step('mughal', async () => {
  await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.s = null; a.render(); });
  await page.waitForSelector('.title-screen');
  await page.getByRole('button', { name: /Mughal Agra/ }).click();
  await page.locator('.modal select').nth(0).selectOption('male');
  await page.locator('.modal select').nth(1).selectOption('artisan');
  await page.locator('.modal select').nth(2).selectOption('hindu');
  await page.locator('.modal select').nth(3).selectOption('adult');
  await page.getByRole('button', { name: 'Begin' }).click();
  await page.waitForTimeout(600); await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.s.cheats.on.immortal = true; a.screen = 'agra'; a.render(); });
  await page.waitForTimeout(200);
  if (!(await page.locator('.mug-hero').count())) throw new Error('no Agra screen');
  const hero = await page.locator('.mug-hero').innerText();
  if (!/1600/.test(hero) || !/Akbar/.test(hero) || !/Agra/.test(hero)) errors.push('mughal: the screen should show 1600, Akbar and Agra');
  await snap(`${k++}-mg-city`);
  await page.locator('.btn', { hasText: /Work a day in the imperial workshops/ }).first().click(); await page.waitForTimeout(250);
  let saw = false;
  for (let i = 0; i < 20; i++) {
    const m = page.locator('.modal-wrap:not(.closing)').last();
    if (!(await m.count())) break;
    if (await m.locator('.shift-card').count()) { if (!saw) await snap(`${k++}-mg-karkhana`); saw = true; await m.locator('.shift-choice').last().click(); await page.waitForTimeout(150); continue; }
    await m.locator('.modal-actions .btn').first().click().catch(() => {}); await page.waitForTimeout(150);
  }
  if (!saw) throw new Error('the workshop day never began');
  await page.locator('.btn', { hasText: /^End 1600/ }).first().click(); await page.waitForTimeout(300);
  await snap(`${k++}-mg-year`); await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.screen = 'people'; a.render(); });
  await page.waitForTimeout(150); await snap(`${k++}-mg-people`);
});
// St Petersburg: the city, a factory shift, the year turning
await step('russia', async () => {
  await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.s = null; a.render(); });
  await page.waitForSelector('.title-screen');
  await page.getByRole('button', { name: /St Petersburg/ }).click();
  await page.locator('.modal select').nth(0).selectOption('female');
  await page.locator('.modal select').nth(1).selectOption('townsman');
  await page.locator('.modal select').nth(2).selectOption('orthodox');
  await page.locator('.modal select').nth(3).selectOption('adult');
  await page.getByRole('button', { name: 'Begin' }).click();
  await page.waitForTimeout(600); await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.s.cheats.on.immortal = true; a.s.rus.trade = { id: 'factory', skill: 30, since: 1861 }; a.screen = 'petersburg'; a.render(); });
  await page.waitForTimeout(200);
  if (!(await page.locator('.rus-hero').count())) throw new Error('no Petersburg screen');
  const hero = await page.locator('.rus-hero').innerText();
  if (!/1861/.test(hero) || !/Alexander II/.test(hero) || !/St Petersburg/.test(hero)) errors.push('russia: the screen should show 1861, Alexander II and St Petersburg');
  await snap(`${k++}-ru-city`);
  await page.locator('.btn', { hasText: /Work a shift at the Putilov works/ }).first().click(); await page.waitForTimeout(250);
  let saw = false;
  for (let i = 0; i < 20; i++) {
    const m = page.locator('.modal-wrap:not(.closing)').last();
    if (!(await m.count())) break;
    if (await m.locator('.shift-card').count()) { if (!saw) await snap(`${k++}-ru-factory`); saw = true; await m.locator('.shift-choice').last().click(); await page.waitForTimeout(150); continue; }
    await m.locator('.modal-actions .btn').first().click().catch(() => {}); await page.waitForTimeout(150);
  }
  if (!saw) throw new Error('the shift never began');
  await page.locator('.btn', { hasText: /^End 1861/ }).first().click(); await page.waitForTimeout(300);
  await snap(`${k++}-ru-year`); await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.screen = 'people'; a.render(); });
  await page.waitForTimeout(150); await snap(`${k++}-ru-people`);
});
// Cusco: the city, a chasqui run, the year turning
await step('inca', async () => {
  await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.s = null; a.render(); });
  await page.waitForSelector('.title-screen');
  await page.getByRole('button', { name: /Inca empire/ }).click();
  await page.locator('.modal select').nth(0).selectOption('male');
  await page.locator('.modal select').nth(1).selectOption('herder');
  await page.locator('.modal select').nth(2).selectOption('adult');
  await page.getByRole('button', { name: 'Begin' }).click();
  await page.waitForTimeout(600); await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.s.cheats.on.immortal = true; a.screen = 'inca'; a.render(); });
  await page.waitForTimeout(200);
  if (!(await page.locator('.inca-hero').count())) throw new Error('no Cusco screen');
  const hero = await page.locator('.inca-hero').innerText();
  if (!/1500/.test(hero) || !/Huayna Capac/.test(hero)) errors.push('inca: the screen should show 1500 and Huayna Capac');
  await snap(`${k++}-inca-city`);
  await page.locator('.btn', { hasText: /Run your turn as a chasqui/ }).first().click(); await page.waitForTimeout(250);
  let saw = false;
  for (let i = 0; i < 20; i++) {
    const m = page.locator('.modal-wrap:not(.closing)').last();
    if (!(await m.count())) break;
    if (await m.locator('.shift-card').count()) { if (!saw) await snap(`${k++}-inca-road`); saw = true; await m.locator('.shift-choice').last().click(); await page.waitForTimeout(150); continue; }
    await m.locator('.modal-actions .btn').first().click().catch(() => {}); await page.waitForTimeout(150);
  }
  if (!saw) throw new Error('the run never began');
  await page.locator('.btn', { hasText: /^End 1500/ }).first().click(); await page.waitForTimeout(300);
  await snap(`${k++}-inca-year`); await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.screen = 'people'; a.render(); });
  await page.waitForTimeout(150); await snap(`${k++}-inca-people`);
});
// Tenochtitlan: the city, a campaign, the year turning
await step('aztec', async () => {
  await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.s = null; a.render(); });
  await page.waitForSelector('.title-screen');
  await page.getByRole('button', { name: /Aztec empire/ }).click();
  await page.locator('.modal select').nth(0).selectOption('male');
  await page.locator('.modal select').nth(1).selectOption('farmer');
  await page.locator('.modal select').nth(2).selectOption('adult');
  await page.getByRole('button', { name: 'Begin' }).click();
  await page.waitForTimeout(600); await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.s.cheats.on.immortal = true; delete a.s.az.trade; a.s.az.career = { track: 'warrior', rank: 0, since: 1500 }; a.screen = 'aztec'; a.render(); });
  await page.waitForTimeout(200);
  if (!(await page.locator('.az-hero').count())) throw new Error('no Tenochtitlan screen');
  const hero = await page.locator('.az-hero').innerText();
  if (!/1500/.test(hero) || !/Ahuitzotl/.test(hero)) errors.push('aztec: the screen should show 1500 and Ahuitzotl');
  await snap(`${k++}-aztec-city`);
  await page.locator('.btn', { hasText: /March with the army/ }).first().click(); await page.waitForTimeout(250);
  let saw = false;
  for (let i = 0; i < 20; i++) {
    const m = page.locator('.modal-wrap:not(.closing)').last();
    if (!(await m.count())) break;
    if (await m.locator('.shift-card').count()) { if (!saw) await snap(`${k++}-aztec-war`); saw = true; await m.locator('.shift-choice').last().click(); await page.waitForTimeout(150); continue; }
    await m.locator('.modal-actions .btn').first().click().catch(() => {}); await page.waitForTimeout(150);
  }
  if (!saw) throw new Error('the campaign never began');
  await page.locator('.btn', { hasText: /^End 1500/ }).first().click(); await page.waitForTimeout(300);
  await snap(`${k++}-aztec-year`); await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.screen = 'people'; a.render(); });
  await page.waitForTimeout(150); await snap(`${k++}-aztec-people`);
});
// Edo Japan: the city, the fire brigade at a fire, the year turning
await step('edo', async () => {
  await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.s = null; a.render(); });
  await page.waitForSelector('.title-screen');
  await page.getByRole('button', { name: /Edo Japan/ }).click();
  await page.locator('.modal select').nth(0).selectOption('male');
  await page.locator('.modal select').nth(1).selectOption('artisan');
  await page.locator('.modal select').nth(2).selectOption('pureland');
  await page.locator('.modal select').nth(3).selectOption('adult');
  await page.getByRole('button', { name: 'Begin' }).click();
  await page.waitForTimeout(600); await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.s.cheats.on.immortal = true; a.s.edo.brigade = true; a.s.edo.fire = 'Kanda'; a.screen = 'edo'; a.render(); });
  await page.waitForTimeout(200);
  if (!(await page.locator('.edo-hero').count())) throw new Error('no Edo screen');
  const hero = await page.locator('.edo-hero').innerText();
  if (!/1700/.test(hero) || !/Tsunayoshi/.test(hero)) errors.push('edo: the screen should show 1700 and Tsunayoshi');
  await snap(`${k++}-edo-city`);
  await page.locator('.btn', { hasText: /Turn out for the fire in Kanda/ }).first().click(); await page.waitForTimeout(250);
  let saw = false;
  for (let i = 0; i < 20; i++) {
    const m = page.locator('.modal-wrap:not(.closing)').last();
    if (!(await m.count())) break;
    if (await m.locator('.shift-card').count()) { if (!saw) await snap(`${k++}-edo-fire`); saw = true; await m.locator('.shift-choice').last().click(); await page.waitForTimeout(150); continue; }
    await m.locator('.modal-actions .btn').first().click().catch(() => {}); await page.waitForTimeout(150);
  }
  if (!saw) throw new Error('the fire never started');
  await page.locator('.btn', { hasText: /^End 1700/ }).first().click(); await page.waitForTimeout(300);
  await snap(`${k++}-edo-year`); await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.screen = 'people'; a.render(); });
  await page.waitForTimeout(150); await snap(`${k++}-edo-people`);
});
// Song China: the capital, the examination hall, the year turning
await step('song', async () => {
  await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.s = null; a.render(); });
  await page.waitForSelector('.title-screen');
  await page.getByRole('button', { name: /Song China/ }).click();
  await page.locator('.modal select').nth(0).selectOption('male');
  await page.locator('.modal select').nth(1).selectOption('gentry');
  await page.locator('.modal select').nth(2).selectOption('buddhist');
  await page.locator('.modal select').nth(3).selectOption('adult');
  await page.getByRole('button', { name: 'Begin' }).click();
  await page.waitForTimeout(600); await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.s.cheats.on.immortal = true; a.screen = 'song'; a.render(); });
  await page.waitForTimeout(200);
  if (!(await page.locator('.song-hero').count())) throw new Error('no Song China screen');
  const hero = await page.locator('.song-hero').innerText();
  if (!/AD 1100/.test(hero) || !/Huizong/.test(hero)) errors.push('song: the screen should show AD 1100 and Huizong');
  await snap(`${k++}-song-city`);
  // jump to the first examination year to see the hall
  await page.evaluate(() => { const a = window.__bl; a.s.year = 1103; a.s.song.study = 12; a.render(); });
  await page.waitForTimeout(150);
  await page.locator('.btn', { hasText: /Sit the prefectural examination/ }).first().click(); await page.waitForTimeout(250);
  let saw = false;
  for (let i = 0; i < 20; i++) {
    const m = page.locator('.modal-wrap:not(.closing)').last();
    if (!(await m.count())) break;
    if (await m.locator('.shift-card').count()) { if (!saw) await snap(`${k++}-song-exam`); saw = true; await m.locator('.shift-choice').first().click(); await page.waitForTimeout(150); continue; }
    await m.locator('.modal-actions .btn').first().click().catch(() => {}); await page.waitForTimeout(150);
  }
  if (!saw) throw new Error('the examination hall never opened');
  await page.locator('.btn', { hasText: /^End AD 1103/ }).first().click(); await page.waitForTimeout(300);
  await snap(`${k++}-song-year`); await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.screen = 'people'; a.render(); });
  await page.waitForTimeout(150); await snap(`${k++}-song-people`);
});
// Vijayanagara: the city, the court of poets, the year turning
await step('vijayanagara', async () => {
  await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.s = null; a.render(); });
  await page.waitForSelector('.title-screen');
  await page.getByRole('button', { name: /Vijayanagara/ }).click();
  await page.locator('.modal select').nth(0).selectOption('female');
  await page.locator('.modal select').nth(1).selectOption('brahmin');
  await page.locator('.modal select').nth(2).selectOption('hindu');
  await page.locator('.modal select').nth(3).selectOption('adult');
  await page.getByRole('button', { name: 'Begin' }).click();
  await page.waitForTimeout(600); await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.s.cheats.on.immortal = true; a.s.people[a.s.playerId].stats.smarts = 75; a.screen = 'vijaya'; a.render(); });
  await page.waitForTimeout(200);
  if (!(await page.locator('.vij-hero').count())) throw new Error('no Vijayanagara screen');
  const hero = await page.locator('.vij-hero').innerText();
  if (!/AD 1509/.test(hero) || !/Krishnadevaraya/.test(hero)) errors.push('vijayanagara: the screen should show AD 1509 and Krishnadevaraya');
  await snap(`${k++}-vij-city`);
  await page.locator('.btn', { hasText: /Recite at the Bhuvana Vijaya/ }).first().click(); await page.waitForTimeout(250);
  let saw = false;
  for (let i = 0; i < 20; i++) {
    const m = page.locator('.modal-wrap:not(.closing)').last();
    if (!(await m.count())) break;
    if (await m.locator('.shift-card').count()) { if (!saw) await snap(`${k++}-vij-sabha`); saw = true; await m.locator('.shift-choice').first().click(); await page.waitForTimeout(150); continue; }
    await m.locator('.modal-actions .btn').first().click().catch(() => {}); await page.waitForTimeout(150);
  }
  if (!saw) throw new Error('the court never opened');
  await page.locator('.btn', { hasText: /^End AD 1509/ }).first().click(); await page.waitForTimeout(300);
  await snap(`${k++}-vij-year`); await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.screen = 'people'; a.render(); });
  await page.waitForTimeout(150); await snap(`${k++}-vij-people`);
});
// The Mali empire: home, the Mansa’s audience, the year turning
await step('mali', async () => {
  await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.s = null; a.render(); });
  await page.waitForSelector('.title-screen');
  await page.getByRole('button', { name: /The Mali empire/ }).click();
  await page.locator('.modal select').nth(0).selectOption('male');
  await page.locator('.modal select').nth(1).selectOption('noble');
  await page.locator('.modal select').nth(2).selectOption('muslim');
  await page.locator('.modal select').nth(3).selectOption('Niani');
  await page.locator('.modal select').nth(4).selectOption('adult');
  await page.getByRole('button', { name: 'Begin' }).click();
  await page.waitForTimeout(600); await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.s.cheats.on.immortal = true; a.screen = 'mali'; a.render(); });
  await page.waitForTimeout(200);
  if (!(await page.locator('.mali-hero').count())) throw new Error('no Mali screen');
  const hero = await page.locator('.mali-hero').innerText();
  if (!/AD 1312/.test(hero) || !/Musa/.test(hero) || !/Niani/.test(hero)) errors.push('mali: the screen should show AD 1312, Mansa Musa and Niani');
  await snap(`${k++}-mali-home`);
  await page.locator('.btn', { hasText: /Attend the Mansa’s audience/ }).first().click(); await page.waitForTimeout(250);
  let saw = false;
  for (let i = 0; i < 20; i++) {
    const m = page.locator('.modal-wrap:not(.closing)').last();
    if (!(await m.count())) break;
    if (await m.locator('.shift-card').count()) { if (!saw) await snap(`${k++}-mali-audience`); saw = true; await m.locator('.shift-choice').first().click(); await page.waitForTimeout(150); continue; }
    await m.locator('.modal-actions .btn').first().click().catch(() => {}); await page.waitForTimeout(150);
  }
  if (!saw) throw new Error('the audience never opened');
  await page.locator('.btn', { hasText: /^End AD 1312/ }).first().click(); await page.waitForTimeout(300);
  await snap(`${k++}-mali-year`); await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.screen = 'people'; a.render(); });
  await page.waitForTimeout(150); await snap(`${k++}-mali-people`);
});
// Abbasid Baghdad: the city, an evening at the majlis, the year turning
await step('baghdad', async () => {
  await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.s = null; a.render(); });
  await page.waitForSelector('.title-screen');
  await page.getByRole('button', { name: /Abbasid Baghdad/ }).click();
  await page.locator('.modal select').nth(0).selectOption('female');
  await page.locator('.modal select').nth(1).selectOption('merchant');
  await page.locator('.modal select').nth(2).selectOption('christian');
  await page.locator('.modal select').nth(3).selectOption('adult');
  await page.getByRole('button', { name: 'Begin' }).click();
  await page.waitForTimeout(600); await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.s.cheats.on.immortal = true; a.s.people[a.s.playerId].stats.smarts = 75; a.screen = 'baghdad'; a.render(); });
  await page.waitForTimeout(200);
  if (!(await page.locator('.abb-hero').count())) throw new Error('no Baghdad screen');
  const hero = await page.locator('.abb-hero').innerText();
  if (!/AD 786/.test(hero) || !/Harun/.test(hero) || !/Christian/.test(hero)) errors.push('baghdad: the screen should show AD 786, Harun al-Rashid and the family’s faith');
  await snap(`${k++}-baghdad-city`);
  await page.locator('.btn', { hasText: /Recite at the majlis/ }).first().click(); await page.waitForTimeout(250);
  let saw = false;
  for (let i = 0; i < 20; i++) {
    const m = page.locator('.modal-wrap:not(.closing)').last();
    if (!(await m.count())) break;
    if (await m.locator('.shift-card').count()) { if (!saw) await snap(`${k++}-baghdad-majlis`); saw = true; await m.locator('.shift-choice').first().click(); await page.waitForTimeout(150); continue; }
    await m.locator('.modal-actions .btn').first().click().catch(() => {}); await page.waitForTimeout(150);
  }
  if (!saw) throw new Error('the majlis never opened');
  await page.locator('.btn', { hasText: /^End AD 786/ }).first().click(); await page.waitForTimeout(300);
  await snap(`${k++}-baghdad-year`); await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.screen = 'people'; a.render(); });
  await page.waitForTimeout(150); await snap(`${k++}-baghdad-people`);
});
// Constantinople: the City, a chariot race, the year turning
await step('constantinople', async () => {
  await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.s = null; a.render(); });
  await page.waitForSelector('.title-screen');
  await page.getByRole('button', { name: /Constantinople/ }).click();
  await page.locator('.modal select').nth(0).selectOption('male');
  await page.locator('.modal select').nth(1).selectOption('artisan');
  await page.locator('.modal select').nth(2).selectOption('green');
  await page.locator('.modal select').nth(3).selectOption('adult');
  await page.getByRole('button', { name: 'Begin' }).click();
  await page.waitForTimeout(600); await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.s.cheats.on.immortal = true; a.s.people[a.s.playerId].ext.fitness = 80; a.screen = 'city'; a.render(); });
  await page.waitForTimeout(200);
  if (!(await page.locator('.byz-hero').count())) throw new Error('no City screen');
  const hero = await page.locator('.byz-hero').innerText();
  if (!/AD 527/.test(hero) || !/Justinian/.test(hero) || !/Greens/.test(hero)) errors.push('constantinople: the City should show AD 527, Justinian and the Greens');
  await snap(`${k++}-cpl-city`);
  await page.locator('.btn', { hasText: /Try out as a charioteer/ }).first().click(); await page.waitForTimeout(250);
  let saw = false;
  for (let i = 0; i < 20; i++) {
    const m = page.locator('.modal-wrap:not(.closing)').last();
    if (!(await m.count())) break;
    if (await m.locator('.shift-card').count()) { if (!saw) await snap(`${k++}-cpl-race`); saw = true; await m.locator('.shift-choice').first().click(); await page.waitForTimeout(150); continue; }
    await m.locator('.modal-actions .btn').first().click().catch(() => {}); await page.waitForTimeout(150);
  }
  if (!saw) throw new Error('the race never opened');
  await page.locator('.btn', { hasText: /^End AD 527/ }).first().click(); await page.waitForTimeout(300);
  await snap(`${k++}-cpl-year`); await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.screen = 'people'; a.render(); });
  await page.waitForTimeout(150); await snap(`${k++}-cpl-people`);
});
// Classical Athens: the Agora, Salamis, the year turning
await step('athens', async () => {
  await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.s = null; a.render(); });
  await page.waitForSelector('.title-screen');
  await page.getByRole('button', { name: /Classical Athens/ }).click();
  await page.locator('.modal select').nth(0).selectOption('male');
  await page.locator('.modal select').nth(1).selectOption('thete');
  await page.locator('.modal select').nth(2).selectOption('adult');
  await page.getByRole('button', { name: 'Begin' }).click();
  await page.waitForTimeout(600); await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.s.cheats.on.immortal = true; a.screen = 'agora'; a.render(); });
  await page.waitForTimeout(200);
  if (!(await page.locator('.greek-hero').count())) throw new Error('no agora');
  const hero = await page.locator('.greek-hero').innerText();
  if (!/480 BC/.test(hero) || !/Themistocles/.test(hero)) errors.push('athens: the Agora should show 480 BC and Themistocles');
  await snap(`${k++}-athens-agora`);
  await page.locator('.btn', { hasText: /Answer the call-up/ }).first().click(); await page.waitForTimeout(250);
  let saw = false;
  for (let i = 0; i < 20; i++) {
    const m = page.locator('.modal-wrap:not(.closing)').last();
    if (!(await m.count())) break;
    if (await m.locator('.shift-card').count()) { if (!saw) await snap(`${k++}-athens-salamis`); saw = true; await m.locator('.shift-choice').first().click(); await page.waitForTimeout(150); continue; }
    await m.locator('.modal-actions .btn').first().click().catch(() => {}); await page.waitForTimeout(150);
  }
  if (!saw) throw new Error('Salamis never opened');
  await page.locator('.btn', { hasText: /^End 480 BC/ }).first().click(); await page.waitForTimeout(300);
  await snap(`${k++}-athens-year`); await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.screen = 'people'; a.render(); });
  await page.waitForTimeout(150); await snap(`${k++}-athens-people`);
});
// Viking Life: the Hall, a raid, the winter
await step('viking', async () => {
  await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.s = null; a.render(); });
  await page.waitForSelector('.title-screen');
  await page.getByRole('button', { name: /Viking Life/ }).click();
  await page.locator('.modal select').nth(0).selectOption('male');
  await page.locator('.modal select').nth(2).selectOption('adult');
  await page.getByRole('button', { name: 'Begin' }).click();
  await page.waitForTimeout(600); await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.s.cheats.on.immortal = true; a.screen = 'hall'; a.render(); });
  await page.waitForTimeout(200);
  if (!(await page.locator('.norse-hero').count())) throw new Error('no hall');
  await snap(`${k++}-viking-hall`);
  await page.locator('.btn', { hasText: /Work the farm hard/ }).first().click(); await page.waitForTimeout(200); await closeModals();
  await page.locator('.btn', { hasText: /Go a-viking/ }).first().click(); await page.waitForTimeout(250);
  let saw = false;
  for (let i = 0; i < 20; i++) {
    const m = page.locator('.modal-wrap:not(.closing)').last();
    if (!(await m.count())) break;
    if (await m.locator('.shift-card').count()) { if (!saw) await snap(`${k++}-viking-raid`); saw = true; await m.locator('.shift-choice').first().click(); await page.waitForTimeout(150); continue; }
    await m.locator('.modal-actions .btn').first().click().catch(() => {}); await page.waitForTimeout(150);
  }
  if (!saw) throw new Error('the raid never opened');
  await page.locator('.btn', { hasText: /^End the year/ }).first().click(); await page.waitForTimeout(300);
  await snap(`${k++}-viking-winter`); await closeModals();
  await page.evaluate(() => { const a = window.__bl; a.screen = 'people'; a.render(); });
  await page.waitForTimeout(150); await snap(`${k++}-viking-people`);
});
await browser.close(); srv.kill();
console.log(JSON.stringify({ errors }, null, 1));
if (errors.length) process.exit(1);
