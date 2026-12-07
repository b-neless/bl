// UI check of hotels and airlines: found each, open routes, lease a plane, build rooms, play a day.
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
const out = process.argv[2] || '/tmp/bl-ops'; fs.mkdirSync(out, { recursive: true });
const srv = spawn('dist/bl-linux', ['--no-browser', '--data', '/tmp/bl-data-ops-' + Date.now()], { stdio: ['ignore', 'pipe', 'pipe'] });
const url = await new Promise((res, rej) => { srv.stdout.on('data', (d) => { const m = String(d).match(/BL_URL=(\S+)/); if (m) res(m[1] + '&test=1&ui=dashboard'); }); setTimeout(() => rej(new Error('no url')), 8000); });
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
await page.goto(url);
await page.waitForSelector('.title-screen');
await page.addStyleTag({ content: '.toast, .celebrate, .confetti { display:none !important; }' });
await page.getByRole('button', { name: /^New life/i }).click();
await page.locator('.modal select').filter({ hasText: '18 — adulthood' }).first().selectOption('18');
await page.getByRole('button', { name: /Be born/ }).click();
await page.waitForTimeout(400); await closeModals();
async function found(label, ind) {
  await page.evaluate(() => { const a = window.__bl; const p = a.s.people[a.s.playerId]; p.birthYear -= 22; p.cash += 1e12; if (p.justice.prison) { delete p.justice.prison; p.home = { kind: 'rent', rent: 0, label: 'Flat' }; } a.screen = 'business'; a.query.biz = ''; a.render(); });
  await page.waitForTimeout(200);
  await page.evaluate(() => { for (const d of document.querySelectorAll('details.collapsible')) d.open = true; });
  await page.locator('.gcard', { hasText: label }).first().click(); await page.waitForTimeout(250);
  await page.locator('.modal-wrap:not(.closing) .btn', { hasText: /in cash/ }).first().click(); await page.waitForTimeout(300); await closeModals();
  const open = () => page.evaluate((ind) => { const a = window.__bl; a.screen = 'business'; a.query.biz = Object.keys(a.s.businesses).find((id) => a.s.businesses[id].industry === ind && a.s.businesses[id].ownerId === a.s.playerId); a.render(); }, ind);
  await open(); await page.waitForTimeout(250);
  if (!(await page.locator('.venue-panel').count())) throw new Error('no panel for ' + ind);
  return open;
}
async function click(re) { await page.evaluate(() => { for (const d of document.querySelectorAll('.venue-panel details')) d.open = true; }); const b = page.locator('.venue-panel .btn:not(.locked)', { hasText: re }).first(); if (!(await b.count())) throw new Error('no button ' + re); await b.click(); await page.waitForTimeout(200); await closeModals(); }
async function ageUp(open) { await page.locator('.age-btn').first().click(); await page.waitForTimeout(500); await closeModals(); await open(); await page.waitForTimeout(250); }
// airline
let open = await found('Airline', 'airline');
await page.evaluate(() => { for (const d of document.querySelectorAll('.venue-panel details')) d.open = true; });
await click(/ – /); await click(/ – /);
await click(/^Lease a .*A3|^Lease a .*737/); await click(/ – /);
await ageUp(open);
await page.evaluate(() => document.querySelector('.venue-panel').scrollIntoView({ block: 'start' }));
await page.locator('.venue-panel').screenshot({ path: `${out}/airline.png` });
const routes = await page.locator('.venue-panel .venue-li').count();
if (routes !== 3) errors.push(`airline: expected 3 routes on the panel, saw ${routes}`);
if (!(await page.locator('.kv', { hasText: 'Seats filled' }).count())) errors.push('airline: no seats-filled figure');
// hotel
open = await found('Hotel', 'hotel');
await page.evaluate(() => { for (const d of document.querySelectorAll('.venue-panel details')) d.open = true; });
await click(/Add 2 suites/); await click(/Open a spa/);
await ageUp(open);
await page.evaluate(() => { for (const d of document.querySelectorAll('.venue-panel details')) d.open = d.querySelector('summary')?.textContent?.startsWith('Run') ?? false; });
await page.locator('.venue-panel').screenshot({ path: `${out}/hotel.png` });
if (!(await page.locator('.kv', { hasText: 'Occupancy' }).count())) errors.push('hotel: no occupancy figure');
if (!(await page.locator('.venue-panel', { hasText: 'Suites: 4' }).count())) errors.push('hotel: the new suites are missing');
// a day at the hotel
await page.locator('.venue-panel .btn', { hasText: /Work a day at the hotel/ }).first().click(); await page.waitForTimeout(300);
const m = page.locator('.modal-wrap:not(.closing)').last();
if (await m.locator('.shift-card').count()) { await page.waitForTimeout(600); await m.screenshot({ path: `${out}/hotel-day.png` }); } else errors.push('no hotel day card');
for (let i = 0; i < 12; i++) {
  const w = page.locator('.modal-wrap:not(.closing)').last();
  if (!(await w.count())) break;
  if (await w.locator('.shift-choice').count()) await w.locator('.shift-choice').first().click(); else await w.locator('.modal-actions .btn').first().click().catch(() => {});
  await page.waitForTimeout(200);
}
console.log(JSON.stringify({ errors }, null, 1));
await browser.close(); srv.kill();
process.exit(errors.length ? 1 : 0);
