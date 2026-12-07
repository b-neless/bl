// Third UI pass: businesses, challenges, royalty, mods and every mini-game.
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
const shots = process.argv[2] || '/tmp/bl-shots3';
fs.mkdirSync(shots, { recursive: true });
const data = '/tmp/bl-data3-' + Date.now();
const srv = spawn('dist/bl-linux', ['--no-browser', '--data', data], { stdio: ['ignore', 'pipe', 'pipe'] });
const url = await new Promise((res) => srv.stdout.on('data', (d) => { const m = String(d).match(/BL_URL=(\S+)/); if (m) res(m[1] + '&test=1&ui=' + (process.env.BL_UI || 'dashboard')); }));
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

const NAVMAP = { Life: 'life', Character: 'character', Occupation: 'work', Relationships: 'people', Activities: 'activities', Health: 'health', Finances: 'money', Assets: 'assets', Business: 'business', 'Family Tree': 'tree', World: 'world', Challenges: 'challenges', Achievements: 'achievements', Settings: 'settings' };
async function nav(name) {
  const id = NAVMAP[name];
  const direct = page.locator(`.rail [data-nav="${id}"]`);
  if (await direct.count()) { await direct.click(); return; }
  await page.locator('.rail [data-nav="more"]').click();
  await page.locator('.flyout .tile-btn', { hasText: ({ tree: 'Family', achievements: 'Awards' })[id] ?? name }).click();
}
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
const clear = async () => { for (let i = 0; i < 30; i++) { const m = page.locator('.modal-wrap:not(.closing)').last(); if (!(await m.count())) return; const b = m.locator('.modal-actions .btn:not(.locked)').first(); if (await b.count()) await b.click({ timeout: 3000 }).catch(() => {}); else { const c = m.locator('.close'); if (await c.count()) await c.click(); else return; } await page.waitForTimeout(60); } };
await page.goto(url);
// challenges from the title screen
await page.getByRole('button', { name: /^Challenges/ }).click();
await page.waitForTimeout(200);
await page.screenshot({ path: `${shots}/01-challenges.png` });
await page.locator('.modal .chal-card .btn', { hasText: 'Start a life' }).first().click();
await page.locator('label.check', { hasText: 'royal' }).locator('input').check();
await page.locator('label.field', { hasText: 'Start at age' }).locator('select').selectOption('30');
await page.getByRole('button', { name: /Be born/ }).click();
await page.waitForSelector('.timeline');
await clear();
await page.screenshot({ path: `${shots}/02-royal-journal.png` });
await nav('Occupation');
await page.locator('.tab', { hasText: 'Special careers' }).click();
await page.waitForTimeout(150);
await page.screenshot({ path: `${shots}/03-royal.png` });
await page.evaluate(() => { const a = window.__bl; const p = a.s.people[a.s.playerId]; p.cash += 900_000_000; a.render(); });
// business
await nav('Business');
await page.locator('details.collapsible .gcard', { hasText: 'Café' }).first().click();
await page.locator('.modal .btn', { hasText: /in cash/ }).click();
await page.waitForTimeout(150); await clear();
await page.locator('.biz-card').first().click();
await page.locator('.btn', { hasText: 'Hire 5 employees' }).click(); await clear();
await page.locator('.btn', { hasText: 'Strong marketing' }).click(); await clear();
for (let i = 0; i < 4; i++) { await clear(); await page.locator('.age-btn').click(); await page.waitForTimeout(350); }
await clear();
await nav('Business');
await page.locator('.biz-card').first().click().catch(() => {});
await page.waitForTimeout(200);
await page.screenshot({ path: `${shots}/04-business.png` });
// every mini-game opens and can be skipped
const games = ['memory', 'exam', 'driving', 'reaction', 'maze', 'interview', 'penalty', 'rhythm', 'cooking', 'typing', 'negotiation', 'debate', 'language', 'pattern', 'trivia', 'detective', 'photo', 'gardening', 'pairs', 'treasure', 'parking'];
let opened = 0;
for (const g of games) {
  await page.evaluate((k) => window.__blPlay(k), g);
  await page.waitForTimeout(250);
  if (await page.locator('.mg-modal').count()) opened++;
  if (g === 'penalty' || g === 'gardening' || g === 'parking') await page.screenshot({ path: `${shots}/mg-${g}.png` });
  await page.locator('.mg-modal .btn', { hasText: 'Skip' }).click().catch(() => {});
  await page.waitForTimeout(100); await clear();
}
// casino games have their own exit
for (const g of ['blackjack', 'roulette']) { await page.evaluate((k) => window.__blPlay(k), g); await page.waitForTimeout(200); if (await page.locator('.mg-modal').count()) opened++; await page.locator('.mg-modal .btn', { hasText: 'Leave' }).click().catch(() => {}); await clear(); }
// mods
await nav('Settings');
await page.locator('.btn', { hasText: 'Install the example mod' }).click();
await page.waitForTimeout(300); await clear();
await page.reload(); await page.waitForSelector('.title-screen');
await page.getByRole('button', { name: /Continue/ }).click(); await page.waitForSelector('.timeline'); await clear();
await nav('Settings');
await page.waitForTimeout(200);
const modText = await page.locator('.asset', { hasText: 'Coffee Culture' }).innerText().catch(() => 'missing');
await page.screenshot({ path: `${shots}/05-settings-mods.png`, fullPage: true });
await nav('Challenges');
await page.screenshot({ path: `${shots}/06-challenge-progress.png` });
console.log(JSON.stringify({ minigamesOpened: opened, of: games.length + 2, mod: modText.replace(/\s+/g, ' '), modsDir: fs.existsSync(data + '/mods') ? fs.readdirSync(data + '/mods') : [], errors }, null, 1));
await browser.close(); srv.kill();
