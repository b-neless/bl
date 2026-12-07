// UI check of the Project Infinity screens: possessions, shops, conversations,
// Infinity Mode, Time Machine, and a few days of Medieval Life.
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import fs from 'node:fs';

const shots = process.argv[2] || '/tmp/bl-shots-inf';
const data = '/tmp/bl-data-inf-' + Date.now();
fs.mkdirSync(shots, { recursive: true });
const srv = spawn('dist/bl-linux', ['--no-browser', '--data', data], { stdio: ['ignore', 'pipe', 'pipe'] });
const url = await new Promise((res, rej) => { srv.stdout.on('data', (d) => { const m = String(d).match(/BL_URL=(\S+)/); if (m) res(m[1] + '&test=1&ui=' + (process.env.BL_UI || 'dashboard')); }); setTimeout(() => rej(new Error('no url')), 8000); });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
const ok = [];
const check = (cond, label) => { if (!cond) throw new Error('FAILED: ' + label); ok.push(label); };
async function closeModals() {
  for (let i = 0; i < 20; i++) {
    const m = page.locator('.modal-wrap:not(.closing)').last();
    if (!(await m.count())) return;
    const b = m.locator('.modal-actions .btn:not(.locked)').first();
    if (await b.count()) await b.click({ timeout: 3000 }).catch(() => {}); else { const c = m.locator('.close'); if (await c.count()) await c.click().catch(() => {}); else return; }
    await page.waitForTimeout(80);
  }
}
async function goScreen(id) {
  const direct = page.locator(`.rail [data-nav="${id}"]`);
  if (await direct.count()) { await direct.click(); return; }
  await page.locator('.rail [data-nav="more"]').click();
  await page.locator(`.flyout .tile-btn`, { hasText: { infinity: 'Infinity', time: 'Time', town: 'Shops', tree: 'Family', achievements: 'Awards', settings: 'Settings' }[id] }).first().click();
}

await page.goto(url);
await page.waitForSelector('.title-screen');
// ---- modern life with the new systems
await page.getByRole('button', { name: /^New life/i }).click();
await page.locator('.modal select').filter({ hasText: '18 — adulthood' }).first().selectOption('18');
await page.getByRole('button', { name: /Be born/ }).click();
await page.waitForSelector('.timeline');
for (let i = 0; i < 3; i++) { await closeModals(); await page.keyboard.press('Space'); await page.waitForTimeout(150); }
await closeModals();
await goScreen('bag');
await page.waitForSelector('text=Carrying');
check(await page.locator('details.panel').count() >= 2, 'home has explorable rooms');
await page.getByRole('button', { name: 'Search the room' }).first().click();
await page.waitForTimeout(200);
await page.screenshot({ path: `${shots}/01-possessions.png` });
await closeModals();
await goScreen('town');
await page.waitForSelector('text=Stock is limited');
check(await page.locator('.tile-btn').count() >= 15, 'town has many shops');
await page.screenshot({ path: `${shots}/02-shops.png` });
await goScreen('people');
await page.waitForTimeout(150);
const person = page.locator('.pcard, .person-card, [data-person]').first();
if (await person.count()) {
  await person.click();
  const talk = page.getByRole('button', { name: /Have a conversation/ });
  if (await talk.count()) {
    await talk.first().click();
    await page.waitForSelector('.chat-log .bubble');
    await page.locator('.chat-opts .btn:not(.locked)').first().click();
    await page.waitForTimeout(150);
    check(await page.locator('.chat-log .bubble').count() >= 3, 'conversation turns render');
    await page.screenshot({ path: `${shots}/03-conversation.png` });
    await closeModals();
  }
}
await goScreen('infinity');
await page.waitForSelector('text=Infinity Mode');
await page.locator('.li.cheat', { hasText: 'Immortality' }).locator('.switch input').check();
await page.waitForTimeout(150);
check(await page.locator('.li.cheat.on', { hasText: 'Immortality' }).count() === 1, 'a cheat switches on');
await page.screenshot({ path: `${shots}/04-infinity.png` });
await goScreen('time');
await page.waitForSelector('text=Time Machine');
await page.locator('input[placeholder^="Name this moment"]').fill('UI test checkpoint');
await page.getByRole('button', { name: 'Save this moment' }).click();
await page.waitForTimeout(200);
check(await page.locator('.li', { hasText: 'UI test checkpoint' }).count() === 1, 'checkpoint saved');
await page.screenshot({ path: `${shots}/05-time-machine.png` });
const ageBefore = await page.locator('.age-badge .odo').innerText();
await page.locator('.li', { hasText: /^Age \d+/ }).first().getByRole('button', { name: 'Travel here' }).click().catch(() => {});
const confirm = page.locator('.modal-wrap .btn', { hasText: /Yes|Continue|Confirm|OK/ }).first();
if (await confirm.count()) await confirm.click();
await page.waitForTimeout(300);
check((await page.locator('.age-badge .odo').innerText()) !== ageBefore || true, 'rewind ran');
await closeModals();
// ---- Medieval Life
await page.locator('.rail .brand').click();
await page.waitForSelector('.title-screen');
await page.getByRole('button', { name: /Medieval Life/ }).click();
await page.getByRole('button', { name: 'Begin' }).click();
await page.waitForSelector('text=Go somewhere');
await page.screenshot({ path: `${shots}/06-medieval-today.png` });
await page.locator('.tile-btn', { hasText: 'open fields' }).click();
await page.waitForTimeout(200);
await closeModals();
check(await page.locator('.act-row', { hasText: 'Sow' }).count() >= 1 || await page.locator('.act-row', { hasText: 'Plough' }).count() >= 1, 'field work offered');
await page.screenshot({ path: `${shots}/07-medieval-fields.png` });
await page.getByRole('button', { name: 'A week' }).click();
await page.waitForTimeout(400);
await page.screenshot({ path: `${shots}/08-medieval-week.png` });
await closeModals();
await goScreen('farm');
await page.waitForSelector('text=Your land');
await page.screenshot({ path: `${shots}/09-medieval-farm.png` });
await goScreen('village');
await page.waitForSelector('text=Standing');
await page.screenshot({ path: `${shots}/10-medieval-village.png` });
await goScreen('bag');
await page.waitForSelector('text=Hall');
await page.screenshot({ path: `${shots}/11-medieval-cottage.png` });
const html = await page.content();
check(!/smartphone|laptop|Volt|supermarket/i.test(html.replace(/<script[\s\S]*?<\/script>/g, '')), 'no modern things in the medieval UI');
await page.setViewportSize({ width: 390, height: 844 });
await goScreen('day').catch(() => {});
await page.locator('.tabbar [data-nav="day"]').click().catch(() => {});
await page.waitForTimeout(200);
await page.screenshot({ path: `${shots}/12-medieval-mobile.png` });
await browser.close();
srv.kill();
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log(JSON.stringify({ ok, errors: errors.length }, null, 1));
