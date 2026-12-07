// End-to-end UI check against the real launcher binary (Linux build of the same Go code).
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import fs from 'node:fs';

const shots = process.argv[2] || '/tmp/bl-shots';
const data = '/tmp/bl-data-' + Date.now();
fs.mkdirSync(shots, { recursive: true });
const srv = spawn('dist/bl-linux', ['--no-browser', '--data', data], { stdio: ['ignore', 'pipe', 'pipe'] });
const url = await new Promise((res, rej) => { srv.stdout.on('data', (d) => { const m = String(d).match(/BL_URL=(\S+)/); if (m) res(m[1] + '&test=1&ui=' + (process.env.BL_UI || 'dashboard')); }); setTimeout(() => rej(new Error('no url')), 8000); });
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
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
await page.goto(url);
await page.waitForSelector('.title-screen');
await page.screenshot({ path: `${shots}/01-title.png` });
await page.getByRole('button', { name: /New life/i }).click();
await page.screenshot({ path: `${shots}/02-newlife.png` });
await page.getByRole('button', { name: /Be born/ }).click();
await page.waitForSelector('.timeline');
await page.screenshot({ path: `${shots}/03-born.png` });

async function clearModals() {
  for (let i = 0; i < 30; i++) {
    const m = page.locator('.modal-wrap:not(.closing)').last();
    if (!(await m.count())) return;
    const b = m.locator('.modal-actions .btn:not(.locked)').first();
    if (await b.count()) await b.click({ timeout: 4000 }).catch(() => {}); else { const c = m.locator('.close'); if (await c.count()) await c.click(); else return; }
    await page.waitForTimeout(80);
  }
}
let eventsSeen = 0;
for (let y = 0; y < 24; y++) {
  await clearModals();
  const btn = page.locator('.age-btn');
  if (!(await btn.count())) break;
  await btn.click();
  await page.waitForTimeout(450);
  if (await page.locator('.modal.event').count()) eventsSeen++;
  if (y === 6) await page.screenshot({ path: `${shots}/04-event.png` });
  await clearModals();
}
await page.screenshot({ path: `${shots}/05-journal.png` });
const navs = ['Character', 'Occupation', 'Relationships', 'Activities', 'Health', 'Finances', 'Assets', 'Family Tree', 'World', 'Achievements', 'Settings'];
let n = 6;
for (const name of navs) {
  await nav(name);
  await page.waitForTimeout(250);
  await page.screenshot({ path: `${shots}/${String(n++).padStart(2, '0')}-${name.replace(/\s/g, '')}.png` });
}
// do an activity
await nav('Activities');
await page.locator('.cat-card', { hasText: 'Mind & Body' }).click();
await page.locator('.act', { hasText: 'Go for a run' }).click();
await page.waitForTimeout(200);
await page.screenshot({ path: `${shots}/${n++}-activity-result.png` });
await clearModals();
// job board
await nav('Occupation');
await page.locator('.tab', { hasText: 'Job board' }).click();
await page.waitForTimeout(200);
await page.screenshot({ path: `${shots}/${n++}-jobboard.png` });
// relationships profile
await nav('Relationships');
await page.locator('.pcard').first().click();
await page.waitForTimeout(200);
await page.screenshot({ path: `${shots}/${n++}-profile.png` });
await page.locator('.act', { hasText: 'Spend time together' }).first().click();
await page.waitForTimeout(200);
await clearModals();
// minigame: memory
await nav('Activities');
if (await page.locator('.cat-card').count()) await page.locator('.cat-card', { hasText: 'Mind & Body' }).click();
await page.locator('.act', { hasText: 'Brain training' }).click();
await page.waitForTimeout(400);
await page.screenshot({ path: `${shots}/${n++}-minigame.png` });
await page.locator('.modal .btn', { hasText: 'Skip' }).click();
await page.waitForTimeout(200);
await clearModals();
// dark theme screenshot
await nav('Settings');
await page.locator('.theme-pick button', { hasText: 'Daylight' }).click();
await nav('Life');
await page.waitForTimeout(300);
await page.screenshot({ path: `${shots}/${n++}-dark.png` });
// save & reload
await page.keyboard.press('Control+s');
await page.waitForTimeout(800);
const ageBefore = await page.locator('.age-badge .odo').innerText();
await page.reload();
await page.waitForSelector('.title-screen');
await page.getByRole('button', { name: /Continue/ }).click();
await page.waitForSelector('.timeline');
const ageAfter = await page.locator('.age-badge .odo').innerText();
const saves = fs.readdirSync(data + '/saves');
console.log(JSON.stringify({ eventsSeen, ageBefore, ageAfter, saves, backups: fs.existsSync(data + '/backups') ? fs.readdirSync(data + '/backups') : [], errors }, null, 1));
await browser.close();
srv.kill();
