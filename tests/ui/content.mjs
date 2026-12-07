// UI check of Content & maturity: presets for this life and for new lives,
// and that switched-off content is really gone.
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import fs from 'node:fs';

const out = process.argv[2] || '/tmp/bl-content';
fs.mkdirSync(out, { recursive: true });
const srv = spawn('dist/bl-linux', ['--no-browser', '--data', '/tmp/bl-data-content-' + Date.now()], { stdio: ['ignore', 'pipe', 'pipe'] });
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
await page.goto(url);
await page.waitForSelector('.title-screen');
await page.getByRole('button', { name: /^New life/i }).click();
if (!(await page.locator('.nl-content', { hasText: 'Content: Mature' }).count())) errors.push('the new-life dialog should say the content is Mature by default');
await page.locator('.modal select').filter({ hasText: '18 — adulthood' }).first().selectOption('18');
await page.getByRole('button', { name: /Be born/ }).click();
await page.waitForTimeout(400); await closeModals();
await page.evaluate(() => { const a = window.__bl; a.screen = 'settings'; a.render(); }); await page.waitForTimeout(250);
const life = page.locator('.content-block').first();
const fresh = page.locator('.content-block').nth(1);
await life.locator('.seg button', { hasText: 'Family' }).click(); await page.waitForTimeout(150);
const o = await page.evaluate(() => window.__bl.s.opts);
if (o.gambling || o.crime || o.substances !== false || o.violence !== 'mild' || o.affairs !== false || o.hard !== false) errors.push('Family should switch everything off: ' + JSON.stringify(o));
await fresh.locator('.seg button', { hasText: 'Teen' }).click(); await page.waitForTimeout(150);
await page.locator('.content-panel').screenshot({ path: `${out}/content-settings.png` });
// one switch by hand makes it Custom
await life.locator('label.check', { hasText: 'Affairs & infidelity' }).locator('input').check(); await page.waitForTimeout(150);
if (!(await life.locator('.seg button.on', { hasText: 'Custom' }).count())) errors.push('changing one switch should show Custom');
// vices are gone from activities
await page.evaluate(() => { const a = window.__bl; a.screen = 'activities'; a.render(); }); await page.waitForTimeout(250);
const vice = await page.evaluate(() => [...document.querySelectorAll('.act, .btn, button')].map((b) => b.textContent + ' ' + (b.getAttribute('title') ?? '')).filter((t) => /drinks|cigarette|party drugs/i.test(t)).join(' | '));
if (vice && !/content settings/.test(vice)) errors.push('drinking should be locked by content settings: ' + vice.slice(0, 160));
// a new life starts as Teen
await page.evaluate(() => { const a = window.__bl; a.s = null; a.render(); }); await page.waitForTimeout(300);
await page.getByRole('button', { name: /^New life/i }).click(); await page.waitForTimeout(150);
if (!(await page.locator('.nl-content', { hasText: 'Content: Teen' }).count())) errors.push('the new-life dialog should now say Teen');
await page.getByRole('button', { name: /Be born/ }).click(); await page.waitForTimeout(400); await closeModals();
const o2 = await page.evaluate(() => window.__bl.s.opts);
if (o2.gambling || !o2.crime || o2.substances !== false || o2.violence !== 'mild') errors.push('a new life should start Teen: ' + JSON.stringify(o2));
console.log(JSON.stringify({ errors }, null, 1));
await browser.close(); srv.kill();
process.exit(errors.length ? 1 : 0);
