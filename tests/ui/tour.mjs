// Visual QA tour: plays a life and screenshots every screen at desktop, tablet, phone and ultrawide sizes.
// Usage: node tests/ui/tour.mjs [outDir] [years]   (needs dist/bl-linux from scripts/build.sh all)
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
const out = process.argv[2] || '/tmp/bl-tour';
const years = Number(process.argv[3] || 26);
fs.mkdirSync(out, { recursive: true });
const data = '/tmp/bl-qa-' + Date.now();
const srv = spawn('dist/bl-linux', ['--no-browser', '--data', data], { stdio: ['ignore', 'pipe', 'pipe'] });
const url = await new Promise((res, rej) => { srv.stdout.on('data', (d) => { const m = String(d).match(/BL_URL=(\S+)/); if (m) res(m[1] + '&test=1&ui=' + (process.env.BL_UI || 'dashboard')); }); setTimeout(() => rej(new Error('no url')), 8000); });
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
await page.goto(url + '&test=1');
await page.waitForSelector('.title-screen');
await page.waitForTimeout(900);
await page.screenshot({ path: `${out}/01-title.png` });
await page.getByRole('button', { name: /New life/i }).click();
await page.waitForTimeout(500);
await page.screenshot({ path: `${out}/02-newlife.png` });
await page.getByRole('button', { name: /Be born/ }).click();
await page.waitForSelector('.timeline');
await page.waitForTimeout(1200);
await page.screenshot({ path: `${out}/03-born.png` });
async function clearModals(shotEvent) {
  for (let i = 0; i < 30; i++) {
    const m = page.locator('.modal-wrap:not(.closing)').last();
    if (!(await m.count())) return;
    if (shotEvent && (await page.locator('.modal.event').count())) { await page.waitForTimeout(600); await page.screenshot({ path: `${out}/04-event.png` }); shotEvent = false; }
    const b = m.locator('.modal-actions .btn:not(.locked)').first();
    if (await b.count()) await b.click({ timeout: 4000 }).catch(() => {}); else { const c = m.locator('.close'); if (await c.count()) await c.click(); else return; }
    await page.waitForTimeout(120);
  }
}
let shotEvent = true;
for (let y = 0; y < years; y++) {
  await clearModals(shotEvent && y > 6);
  if (y > 6 && !fs.existsSync(`${out}/04-event.png`)) shotEvent = true; else shotEvent = false;
  await page.keyboard.press('Space');
  await page.waitForTimeout(260);
}
await page.waitForTimeout(700);
await clearModals(false);
await page.waitForTimeout(1300);
await page.screenshot({ path: `${out}/05-life.png` });
const screens = ['character', 'work', 'people', 'activities', 'health', 'money', 'assets', 'business', 'tree', 'world', 'challenges', 'achievements', 'settings'];
for (const s of screens) {
  await page.evaluate((s) => { window.__bl.screen = s; window.__bl.render(); }, s);
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${out}/10-${s}.png` });
}
// a result modal and a toast
await page.evaluate(() => { window.__bl.screen = 'activities'; window.__bl.tab.activities = 'Mind & Body'; window.__bl.render(); });
await page.waitForTimeout(400);
await page.screenshot({ path: `${out}/11-activities-cat.png` });
const t = page.locator('.act:not(.locked)').first();
if (await t.count()) { await t.click(); await page.waitForTimeout(700); await page.screenshot({ path: `${out}/12-result.png` }); await clearModals(false); }
// sizes
await page.evaluate(() => { window.__bl.screen = 'life'; window.__bl.render(); });
for (const [w, h, n] of [[1024, 768, 'tablet'], [390, 844, 'mobile'], [2560, 1080, 'ultrawide']]) {
  await page.setViewportSize({ width: w, height: h });
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${out}/20-life-${n}.png` });
}
await page.setViewportSize({ width: 390, height: 844 });
for (const s of ['people', 'money', 'activities']) { await page.evaluate((s) => { window.__bl.screen = s; window.__bl.render(); }, s); await page.waitForTimeout(400); await page.screenshot({ path: `${out}/21-mobile-${s}.png` }); }
await page.locator('.tabbar [data-nav="more-m"]').click(); await page.waitForTimeout(500); await page.screenshot({ path: `${out}/22-mobile-more.png` });
fs.writeFileSync(`${out}/errors.json`, JSON.stringify(errors, null, 1));
console.log('errors', errors.length, errors.slice(0, 8));
await browser.close();
srv.kill();
