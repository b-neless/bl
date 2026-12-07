// UI check of the floor-plan editor: draw an extension, hire the builders,
// see it finished after a year, convert a room, and buy an empty plot.
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import fs from 'node:fs';

const out = process.argv[2] || '/tmp/bl-build';
fs.mkdirSync(out, { recursive: true });
const srv = spawn('dist/bl-linux', ['--no-browser', '--data', '/tmp/bl-data-build-' + Date.now()], { stdio: ['ignore', 'pipe', 'pipe'] });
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
const cell = (x, y, w) => page.locator('.fp-cell').nth(y * w + x);
await page.goto(url);
await page.waitForSelector('.title-screen');
await page.addStyleTag({ content: '.toast, .celebrate, .confetti { display:none !important; }' });
await page.getByRole('button', { name: /^New life/i }).click();
await page.locator('.modal select').filter({ hasText: '18 — adulthood' }).first().selectOption('18');
await page.getByRole('button', { name: /Be born/ }).click();
await page.waitForTimeout(400); await closeModals();
// a detached house of our own
await page.evaluate(() => { const a = window.__bl; const s = a.s; const p = s.people[s.playerId]; p.birthYear -= 15; p.cash += 1e12; if (p.justice.prison) delete p.justice.prison; p.assets.push({ id: 'a_house', kind: 'home', defId: 'detached', name: 'Detached Family Home, ' + p.city, value: 60000000, paid: 60000000, year: s.year, condition: 90, upkeep: 0 }); p.home = { kind: 'owned', rent: 0, label: 'Detached Family Home, ' + p.city, assetId: 'a_house' }; a.screen = 'build'; a.render(); });
await page.waitForTimeout(300);
if (!(await page.locator('.fp-grid').count())) throw new Error('no floor plan');
const rooms0 = await page.locator('.fp-room').count();
if (rooms0 < 4) errors.push(`ground floor should show the house's rooms, saw ${rooms0}`);
// draw a conservatory in the back garden
await page.locator('.fp-palette .chip', { hasText: 'Conservatory' }).click(); await page.waitForTimeout(100);
await cell(3, 12, 16).click(); await page.waitForTimeout(100);
await cell(7, 14, 16).click(); await page.waitForTimeout(150);
const chk = await page.locator('.fp-check').innerText();
if (!/15 m²/.test(chk) || !/extension/.test(chk) || !/planning permission/.test(chk)) errors.push('draft check: ' + chk.replace(/\s+/g, ' '));
await page.getByRole('button', { name: 'Add to the plan' }).click(); await page.waitForTimeout(200); await closeModals();
// a gym on a new second floor
await page.locator('.fp-floors button', { hasText: 'Second floor' }).click(); await page.waitForTimeout(150);
await page.locator('.fp-palette .chip', { hasText: 'Home gym' }).click(); await page.waitForTimeout(100);
await cell(3, 2, 16).click(); await cell(7, 5, 16).click(); await page.waitForTimeout(150);
await page.getByRole('button', { name: 'Add to the plan' }).click(); await page.waitForTimeout(200); await closeModals();
await page.locator('.fp-floors button', { hasText: 'Ground floor' }).click(); await page.waitForTimeout(150);
await page.locator('.build .panel').first().screenshot({ path: `${out}/build-plan.png` });
// hire the builders (planning permission is a gamble: try a few times)
let built = false;
for (let i = 0; i < 6 && !built; i++) {
  const hire = page.getByRole('button', { name: /^Hire the builders/ });
  if (!(await hire.count())) {
    // refused: draw it again
    await page.locator('.fp-palette .chip', { hasText: 'Conservatory' }).click(); await cell(3, 12, 16).click(); await cell(7, 14, 16).click();
    await page.getByRole('button', { name: 'Add to the plan' }).click(); await page.waitForTimeout(150); await closeModals();
    continue;
  }
  await hire.click(); await page.waitForTimeout(250);
  const msg = await said();
  await closeModals();
  if (/started work/.test(msg)) built = true;
}
if (!built) errors.push('the builders never started');
const building = await page.locator('.fp-room.building').count();
if (built && !building) errors.push('rooms being built should be shown striped');
// a year passes
await page.locator('.age-btn').first().click(); await page.waitForTimeout(600); await closeModals();
await page.evaluate(() => { const a = window.__bl; a.screen = 'build'; a.render(); }); await page.waitForTimeout(250);
if (built && !(await page.locator('.fp-room.built', { hasText: 'Conservatory' }).count())) errors.push('the conservatory was not finished after a year');
// convert the garage into a home office
await page.locator('.fp-palette .chip.on').click().catch(() => {}); await page.waitForTimeout(100);
await page.locator('.fp-room', { hasText: 'Garage' }).first().click(); await page.waitForTimeout(150);
await page.locator('.panel .btn', { hasText: 'Home office' }).first().click(); await page.waitForTimeout(250);
const conv = await said(); await closeModals();
if (!/now a home office/.test(conv)) errors.push('convert: ' + conv.slice(0, 120));
// the new rooms show up in Possessions & Home
await page.evaluate(() => { const a = window.__bl; a.screen = 'bag'; a.render(); }); await page.waitForTimeout(250);
if (built && !(await page.locator('.panel summary', { hasText: 'Conservatory' }).count())) errors.push('the conservatory is not in Possessions & Home');
if (!(await page.getByRole('button', { name: /Floor plan & building work/ }).count())) errors.push('no link to the floor plan from Stuff');
// buy an empty plot and design a house
await page.evaluate(() => { const a = window.__bl; a.screen = 'build'; a.render(); }); await page.waitForTimeout(250);
await page.locator('.btn', { hasText: /^Small building plot/ }).click(); await page.waitForTimeout(250); await closeModals();
await page.locator('.seg button', { hasText: 'Small building plot' }).click(); await page.waitForTimeout(250);
const plotRooms = await page.locator('.fp-room').count();
if (plotRooms) errors.push('a new plot should be empty');
await page.locator('.fp-palette .chip', { hasText: 'Kitchen' }).click(); await cell(2, 2, 12).click(); await cell(5, 5, 12).click();
await page.getByRole('button', { name: 'Add to the plan' }).click(); await page.waitForTimeout(150); await closeModals();
await page.locator('.fp-palette .chip', { hasText: 'Living room' }).click(); await cell(6, 2, 12).click(); await cell(10, 5, 12).click();
await page.getByRole('button', { name: 'Add to the plan' }).click(); await page.waitForTimeout(150); await closeModals();
await page.locator('.fp-palette .chip', { hasText: 'Bathroom' }).click(); await cell(2, 6, 12).click(); await cell(4, 8, 12).click();
await page.getByRole('button', { name: 'Add to the plan' }).click(); await page.waitForTimeout(150); await closeModals();
await page.locator('.fp-palette .chip', { hasText: 'Bedroom' }).click(); await cell(5, 6, 12).click(); await cell(10, 9, 12).click();
await page.getByRole('button', { name: 'Add to the plan' }).click(); await page.waitForTimeout(150); await closeModals();
await page.locator('.build .panel').first().screenshot({ path: `${out}/build-plot.png` });
const planned = await page.locator('.fp-room.planned').count();
if (planned !== 4) errors.push(`expected 4 planned rooms on the plot, saw ${planned}`);
console.log(JSON.stringify({ errors }, null, 1));
await browser.close(); srv.kill();
process.exit(errors.length ? 1 : 0);
