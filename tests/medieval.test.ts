// Medieval Life acceptance tests.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newMedievalGame, M, ext_, medAct, medActions, travelTo, sleep, skipDays, stock, marketBuy, gain, household } from '../src/engine/medieval/life.js';
import { player, ageOf } from '../src/engine/core.js';
import { spawnItem, applyPreset } from '../src/engine/cheats.js';
import { snapshot, restore } from '../src/engine/chrono.js';
import { itemDef } from '../src/content/items.js';
import type { GameState } from '../src/engine/types.js';

const modernIn = (s: GameState) => Object.values(s.world.items).filter((it) => itemDef(it.def).era !== 'medieval');

test('a new medieval life starts on Lady Day 1340 with a real household, land and stores', () => {
  const s = newMedievalGame({ seed: 1 });
  const p = player(s);
  assert.equal(s.year, 1340);
  assert.equal(s.era, 'medieval');
  assert.ok(household(s, p).length >= 2);
  assert.ok(M(s).plots.length >= 8);
  assert.ok(stock(s, p, 'm_oats') > 0 && stock(s, p, 'm_seed_barley') > 0);
  assert.equal(modernIn(s).length, 0);
});

test('sowing uses seed, the crop grows, harvest gives sheaves, threshing gives grain', () => {
  const s = newMedievalGame({ seed: 2 });
  const p = player(s);
  travelTo(s, p, 'fields');
  const seedBefore = stock(s, p, 'm_seed_barley');
  const plough = medActions(s, p).find((a) => a.id === 'plough' && a.arg === 's1')!;
  assert.ok(!plough.locked, plough.locked ?? "");
  medAct(s, p, 'plough', 's1');
  const sow = medActions(s, p).find((a) => a.id === 'sow' && a.arg === 's1:barley')!;
  assert.ok(!sow.locked, sow.locked ?? "");
  medAct(s, p, 'sow', 's1:barley');
  assert.equal(stock(s, p, 'm_seed_barley'), seedBefore - 16);
  const plot = M(s).plots.find((x) => x.id === 's1')!;
  for (let i = 0; i < 200 && plot.stage !== 'ripe'; i++) { p.stats.health = 90; sleep(s); }
  assert.equal(plot.stage, 'ripe', 'barley ripened over the summer');
  ext_(s).at = 'fields'; M(s).hour = 6;
  if (medActions(s, p).find((a) => a.id === 'harvest' && a.arg === 's1')!.locked?.includes('holy')) sleep(s);
  ext_(s).at = 'fields'; M(s).hour = 6;
  const sheafBefore = stock(s, p, 'm_sheaf_barley');
  medAct(s, p, 'harvest', 's1');
  const sheaves = stock(s, p, 'm_sheaf_barley') - sheafBefore;
  assert.ok(sheaves > 10, `harvest produced ${sheaves} pecks of sheaves`);
  ext_(s).at = 'home'; M(s).hour = 6;
  const grain = stock(s, p, 'm_barley');
  medAct(s, p, 'craft', 'thresh_barley');
  assert.equal(stock(s, p, 'm_barley'), grain + 1);
  assert.equal(stock(s, p, 'm_sheaf_barley'), sheafBefore + sheaves - 1);
});

test('the household eats real food from the stores every night', () => {
  const s = newMedievalGame({ seed: 3 });
  const p = player(s);
  const total = () => Object.values(s.world.items).filter((it) => it.owner === p.id && /m_(oats|peas|wheat|bread|cheese|salt_pork|onions|kale)$/.test(it.def)).reduce((t, it) => t + it.qty, 0);
  const before = total();
  sleep(s); sleep(s);
  assert.ok(total() < before, 'food was consumed');
});

test('crafting consumes ingredients and produces the item', () => {
  const s = newMedievalGame({ seed: 4 });
  const p = player(s);
  gain(s, p, 'm_milk', 4, 'test'); gain(s, p, 'm_salt', 1, 'test'); gain(s, p, 'm_cheese_press', 1, 'test');
  const milk = stock(s, p, 'm_milk'); const cheese = stock(s, p, 'm_cheese');
  medAct(s, p, 'craft', 'cheese');
  assert.equal(stock(s, p, 'm_milk'), milk - 4);
  assert.equal(stock(s, p, 'm_cheese'), cheese + 3);
});

test('buying at market moves coin to the traders, stock down, goods home', () => {
  const s = newMedievalGame({ seed: 5 });
  const p = player(s);
  p.cash = 400;
  const g = M(s).market.goods.m_salt!;
  const stockBefore = g.stock; const till = M(s).market.cash; const salt = stock(s, p, 'm_salt'); const cash = p.cash;
  marketBuy(s, p, 'village', 'm_salt', 2);
  assert.equal(g.stock, stockBefore - 2);
  assert.equal(stock(s, p, 'm_salt'), salt + 2);
  assert.equal(M(s).market.cash - till, cash - p.cash, 'what you pay is what the traders receive');
});

test('modern technology can never appear in the fourteenth century', () => {
  const s = newMedievalGame({ seed: 6 });
  assert.match(spawnItem(s, 'phone_flagship', 1), /Refused/);
  assert.match(spawnItem(s, 'laptop_pro', 1), /Refused/);
  skipDays(s, 120);
  assert.equal(modernIn(s).length, 0);
  assert.ok(!s.journal.flatMap((y) => y.lines).some((l) => /phone|internet|computer|car\b|television/i.test(l.t)));
});

test('rewinding a day restores stores, beasts and the calendar', () => {
  const s = newMedievalGame({ seed: 7 });
  const snap = snapshot(s, 'named', 'dawn');
  const doy = M(s).doy; const oats = stock(s, player(s), 'm_oats'); const beasts = Object.keys(M(s).beasts).length;
  skipDays(s, 10);
  const back = restore(s, snap.id);
  assert.equal(back.med!.doy, doy);
  assert.equal(stock(back, player(back), 'm_oats'), oats);
  assert.equal(Object.keys(back.med!.beasts).length, beasts);
});

test('poaching leaves a persistent incident and, if caught, a record and a fine', () => {
  let caught = false;
  for (let seed = 10; seed < 40 && !caught; seed++) {
    const s = newMedievalGame({ seed });
    const p = player(s);
    s.opts.crime = true;
    travelTo(s, p, 'forest');
    medAct(s, p, 'poach');
    assert.equal(s.world.incidents.length, 1);
    if (p.justice.record.length) { caught = true; assert.ok(M(s).obligations.some((o) => o.kind === 'fine')); }
  }
  assert.ok(caught, 'someone was caught within 30 tries');
});

test('the Black Death arrives in 1348 in Historical Mode and empties the village', () => {
  const s = newMedievalGame({ seed: 8, history: 'historical' });
  applyPreset(s, 'Immortal Life');
  const alive = () => Object.values(s.people).filter((o) => o.alive && o.city === M(s).village && o.id !== s.playerId).length;
  while (s.year < 1348) skipDays(s, 60);
  const before = alive();
  while (s.year < 1350) skipDays(s, 60);
  assert.ok(ext_(s).plague === 1348);
  assert.ok(alive() < before * 0.8, `village went from ${before} to ${alive()}`);
  assert.ok(player(s).alive, 'the immortal survives');
});

test('an immortal lives decades of medieval days without breaking the save', () => {
  const s = newMedievalGame({ seed: 9 });
  applyPreset(s, 'Immortal Life');
  const t0 = Date.now();
  for (let i = 0; i < 40 * 6; i++) skipDays(s, 60);
  const p = player(s);
  assert.ok(p.alive);
  assert.ok(s.year >= 1360, `reached ${s.year}`);
  assert.ok(ageOf(s, p) >= 38);
  assert.ok(Date.now() - t0 < 240_000, 'forty years simulate in under four minutes');
  for (const it of Object.values(s.world.items)) assert.ok(Number.isInteger(it.qty) && it.qty > 0);
  assert.ok(Number.isSafeInteger(p.cash));
  assert.equal(modernIn(s).length, 0);
});
