// Second UI pass: adult life, purchases, jobs, investing, death, legacy and heirs.
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
const shots = process.argv[2] || '/tmp/bl-shots2';
fs.mkdirSync(shots, { recursive: true });
const data = '/tmp/bl-data2-' + Date.now();
const srv = spawn('dist/bl-linux', ['--no-browser', '--data', data], { stdio: ['ignore', 'pipe', 'pipe'] });
const url = await new Promise((res) => srv.stdout.on('data', (d) => { const m = String(d).match(/BL_URL=(\S+)/); if (m) res(m[1] + '&test=1&ui=' + (process.env.BL_UI || 'dashboard')); }));
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

const NAVMAP = { Life: 'life', Character: 'character', Occupation: 'work', Relationships: 'people', Activities: 'activities', Health: 'health', Finances: 'money', Assets: 'assets', Business: 'business', 'Family Tree': 'tree', World: 'world', Challenges: 'challenges', Achievements: 'achievements', Settings: 'settings' };
async function tap(loc) {
  for (let i = 0; i < 12; i++) { try { await loc.click({ timeout: 2500 }); return; } catch (e) { if (i === 11) throw e; await clear(); } }
}
async function nav(name) {
  const id = NAVMAP[name];
  const direct = page.locator(`.rail [data-nav="${id}"]`);
  await clear();
  if (await direct.count()) { await tap(direct); return; }
  await page.locator('.rail [data-nav="more"]').click();
  await page.locator('.flyout .tile-btn', { hasText: ({ tree: 'Family', achievements: 'Awards' })[id] ?? name }).click();
}
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
const clear = async () => { for (let i = 0; i < 30; i++) { const m = page.locator('.modal-wrap:not(.closing)').last(); if (!(await m.count())) return; const b = m.locator('.modal-actions .btn:not(.locked)').first(); if (await b.count()) await b.click({ timeout: 3000 }).catch(() => {}); else { const c = m.locator('.close'); if (await c.count()) await c.click(); else return; } await page.waitForTimeout(60); } };
await page.goto(url);
await page.getByRole('button', { name: /New life/i }).click();
await page.locator('label.field', { hasText: 'Start at age' }).locator('select').selectOption('18');
await page.locator('label.field', { hasText: 'Country' }).locator('select').selectOption('gb');
await page.getByRole('button', { name: /Be born/ }).click();
await page.waitForSelector('.timeline');
await clear();
// give the adult some money via sandbox-free path: inheritance-like gift through the debug hook
await page.evaluate(() => { const a = window.__bl; const p = a.s.people[a.s.playerId]; p.cash += 500_000_000; p.stats.smarts = 85; a.render(); });
await nav('Occupation');
await page.locator('.tab', { hasText: 'Education' }).click();
await page.locator('details.collapsible summary', { hasText: 'University' }).click();
await page.screenshot({ path: `${shots}/01-education.png` });
await page.locator('details.collapsible .list-item:not(.locked)').first().click();
await page.locator('.modal .btn', { hasText: 'Student loan' }).click();
await page.waitForTimeout(200); await clear();
await page.locator('.tab', { hasText: 'Job board' }).click();
await page.locator('.list .job-row').first().click();
await page.locator('.modal .btn', { hasText: 'Prepare & interview' }).click();
await page.waitForTimeout(300);
await page.screenshot({ path: `${shots}/02-interview.png` });
await page.locator('.modal .btn', { hasText: 'Skip' }).click();
await page.waitForTimeout(300); await clear();
await nav('Assets');
await page.locator('.tab', { hasText: 'Vehicles' }).click();
await page.locator('.asset-card .btn', { hasText: 'Buy' }).first().click();
await page.waitForTimeout(200); await clear();
await page.locator('.tab', { hasText: 'Real estate' }).click();
await page.locator('.asset-card .btn', { hasText: 'Buy outright' }).nth(3).click();
await page.locator('.modal .btn', { hasText: 'Yes, do it' }).click();
await page.waitForTimeout(200); await clear();
await page.locator('.tab', { hasText: 'My stuff' }).click();
await page.screenshot({ path: `${shots}/03-assets.png` });
await nav('Finances');
await page.locator('.tab', { hasText: 'Investments' }).click();
await page.locator('.market .btn', { hasText: 'Trade' }).first().click();
await page.locator('.modal .btn', { hasText: /^Buy/ }).first().click();
await page.waitForTimeout(200); await clear();
await page.screenshot({ path: `${shots}/04-invest.png` });
for (let i = 0; i < 6; i++) { await clear(); await tap(page.locator('.age-btn')); await page.waitForTimeout(350); }
await clear();
await nav('Finances');
await page.locator('.tab', { hasText: 'Overview' }).click();
await page.screenshot({ path: `${shots}/05-finances.png` });
await nav('Occupation');
await page.screenshot({ path: `${shots}/06-occupation.png` });
// make sure there is an heir, then die
await page.evaluate(() => { const a = window.__bl; const p = a.s.people[a.s.playerId]; p.pregnancy = { due: a.s.year + 1 }; a.render(); });
await clear(); await tap(page.locator('.age-btn')); await page.waitForTimeout(400); await clear();
await page.evaluate(() => { const a = window.__bl; const p = a.s.people[a.s.playerId]; p.birthYear -= 70; p.conditions.push({ id: 'cancer_lung', since: a.s.year, severity: 100, diagnosed: true }); p.stats.health = 1; a.s.pending = []; a.render(); });
for (let i = 0; i < 15; i++) { await clear(); if (await page.locator('.death').count()) break; const b = page.locator('.age-btn', { hasText: 'Age' }); if (await b.count()) await b.click(); await page.waitForTimeout(500); }
await page.waitForTimeout(1800); await clear();
await page.waitForSelector('.death', { timeout: 5000 });
await page.screenshot({ path: `${shots}/07-death.png`, fullPage: false });
const heirs = await page.locator('.death .heir').count();
if (heirs) { await page.locator('.death .heir').first().click(); await page.waitForSelector('.timeline'); await clear(); }
await page.screenshot({ path: `${shots}/08-heir.png` });
const gen = await page.locator('.status-chip', { hasText: 'Generation' }).innerText().catch(() => 'generation chip missing');
console.log(JSON.stringify({ heirs, gen: gen.replace(/\s+/g, ' '), errors }, null, 1));
await browser.close(); srv.kill();
