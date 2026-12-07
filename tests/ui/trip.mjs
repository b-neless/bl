// UI check of a trip day by day: book Paris, see the districts and sights,
// spend a day and an evening, shop at a market, wander, and fly home.
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import fs from 'node:fs';

const out = process.argv[2] || '/tmp/bl-trip';
fs.mkdirSync(out, { recursive: true });
const srv = spawn('dist/bl-linux', ['--no-browser', '--data', '/tmp/bl-data-trip-' + Date.now()], { stdio: ['ignore', 'pipe', 'pipe'] });
const url = await new Promise((res, rej) => { srv.stdout.on('data', (d) => { const m = String(d).match(/BL_URL=(\S+)/); if (m) res(m[1] + '&test=1&ui=' + (process.env.BL_UI || 'dashboard')); }); setTimeout(() => rej(new Error('no url')), 8000); });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
async function closeModals() {
  for (let i = 0; i < 30; i++) {
    const m = page.locator('.modal-wrap:not(.closing)').last();
    if (!(await m.count())) return;
    const b = m.locator('.modal-actions .btn:not(.locked)').first();
    if (await b.count()) await b.click({ timeout: 3000 }).catch(() => {}); else { const c = m.locator('.close'); if (await c.count()) await c.click().catch(() => {}); else return; }
    await page.waitForTimeout(80);
  }
}
const said = async () => (await page.locator('.modal-wrap:not(.closing) .modal-body').last().innerText().catch(() => '')).replace(/\s+/g, ' ');
await page.goto(url);
await page.waitForSelector('.title-screen');
await page.addStyleTag({ content: '.toast, .celebrate, .confetti { display:none !important; }' });
await page.getByRole('button', { name: /^New life/i }).click();
await page.locator('.modal select').filter({ hasText: '18 — adulthood' }).first().selectOption('18');
await page.getByRole('button', { name: /Be born/ }).click();
await page.waitForTimeout(400); await closeModals();
await page.evaluate(() => { const a = window.__bl; const p = a.s.people[a.s.playerId]; p.cash += 1e9; p.birthYear -= 10; p.flags.passport = a.s.year + 10; if (p.justice.prison) { delete p.justice.prison; p.home = { kind: 'rent', rent: 0, label: 'Flat' }; } p.justice.record = []; a.s.doy = 160; a.query.tr_c = 'fr'; a.query.tr_city = 'Paris'; a.query.tr_m = 'flight'; a.screen = 'travel'; a.render(); });
await page.waitForTimeout(250);
if (!(await page.locator('option', { hasText: 'Paris 📖' }).count())) errors.push('planner: Paris should be marked as having a guide');
await page.getByRole('button', { name: /^Book it —/ }).click(); await page.waitForTimeout(300);
const arrived = await said();
if (!/Paris/.test(arrived)) errors.push('arrival: ' + arrived.slice(0, 120));
await closeModals();
if (!(await page.locator('.trip-head').count())) throw new Error('no trip screen after booking');
const districts = await page.locator('.trip-district').count();
if (districts !== 5) errors.push(`Paris should have 5 districts, saw ${districts}`);
// open the Eiffel Tower's district and take the picture
await page.evaluate(() => { const a = window.__bl; a.query.trip_d = 'seventh'; a.render(); });
await page.waitForTimeout(200);
await page.evaluate(() => { const m = document.getElementById('main'); if (m) m.scrollTop = 0; });
await page.waitForTimeout(100);
await page.screenshot({ path: `${out}/trip-paris.png` });
// a day at the Eiffel Tower
await page.locator('.sight-card', { hasText: 'Eiffel Tower' }).first().click(); await page.waitForTimeout(250);
const day1 = await said();
if (!/Eiffel Tower/.test(day1)) errors.push('day: ' + day1.slice(0, 120));
await page.locator('.modal-wrap:not(.closing) .modal').last().screenshot({ path: `${out}/trip-day.png` }).catch(() => {});
await closeModals();
if (!(await page.locator('.chip', { hasText: '🌙 evening' }).count())) errors.push('after a day out it should be evening');
// the evening: the Moulin Rouge is open now
await page.evaluate(() => { for (const d of document.querySelectorAll('.trip-district')) d.open = true; });
const moulin = page.locator('.sight-card', { hasText: 'Moulin Rouge' }).first();
if (await moulin.isDisabled()) errors.push('the Moulin Rouge should be open in the evening');
await moulin.click(); await page.waitForTimeout(250); await closeModals();
// day 2: the market, then buy something
await page.evaluate(() => { for (const d of document.querySelectorAll('.trip-district')) d.open = true; });
await page.locator('.sight-card', { hasText: 'Marché des Enfants Rouges' }).first().click(); await page.waitForTimeout(250); await closeModals();
if (!(await page.locator('.trip-shop').count())) errors.push('no shopping after the market');
else {
  const items0 = await page.evaluate(() => Object.values(window.__bl.s.world.items).filter((i) => i.owner === window.__bl.s.playerId).length);
  await page.locator('.trip-shop .btn', { hasText: 'Bordeaux' }).first().click(); await page.waitForTimeout(250); await closeModals();
  const items1 = await page.evaluate(() => Object.values(window.__bl.s.world.items).filter((i) => i.owner === window.__bl.s.playerId).length);
  if (items1 !== items0 + 1) errors.push(`buying wine should add an item (${items0} → ${items1})`);
}
// wander, then the life screen shows we are away
await page.evaluate(() => { for (const d of document.querySelectorAll('.trip-district')) d.open = true; });
await page.locator('.trip-district .btn', { hasText: 'Wander around Montmartre' }).click(); await page.waitForTimeout(250); await closeModals();
await page.evaluate(() => { const a = window.__bl; a.screen = 'life'; a.render(); });
await page.waitForTimeout(250);
if (!(await page.locator('.ju-banner', { hasText: 'away in Paris' }).count())) errors.push('the life screen should say we are away');
await page.getByRole('button', { name: 'Back to your trip' }).click(); await page.waitForTimeout(250);
// let the rest unfold and come home
await page.getByRole('button', { name: /Let the rest of the trip unfold/ }).click(); await page.waitForTimeout(300);
const home = await said();
if (!/Highlights: /.test(home)) errors.push('homecoming: ' + home.slice(0, 160));
await page.locator('.modal-wrap:not(.closing) .modal').last().screenshot({ path: `${out}/trip-home.png` }).catch(() => {});
await closeModals();
if (await page.locator('.trip-head').count()) errors.push('still away after the trip');
const seen = await page.evaluate(() => (window.__bl.s.people[window.__bl.s.playerId].visited?.fr?.sights ?? []).length);
if (seen < 4) errors.push(`only ${seen} sights recorded`);
console.log(JSON.stringify({ errors }, null, 1));
await browser.close(); srv.kill();
process.exit(errors.length ? 1 : 0);
