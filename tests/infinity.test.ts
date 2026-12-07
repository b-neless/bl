// Project Infinity acceptance tests: Infinity Mode, Time Machine, persistent
// items, shops, rooms, save migration and very long lives.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, advanceYear, checkAchievements } from '../src/engine/sim.js';
import { player, ageOf, bioAgeOf, netWorth } from '../src/engine/core.js';
import { migrate } from '../src/engine/migrate.js';
import { applyPreset, setCheat, runCheat, editRelationship, undoCheat, spawnItem, toggleLock } from '../src/engine/cheats.js';
import { snapshot, restore, checkpoint } from '../src/engine/chrono.js';
import { townShops, shopStock, buy, askPrice, sellToShop } from '../src/engine/shops.js';
import { homePlace, searchRoom, hiddenLeft } from '../src/engine/places.js';
import { spawn, move, countOf, take, carried, giveItem } from '../src/engine/items.js';
import { autoResolve } from '../src/engine/events.js';
import { checkInvariants } from './invariants.js';
import type { GameState } from '../src/engine/types.js';

function age(s: GameState, years: number): void {
  for (let i = 0; i < years && player(s).alive; i++) { autoResolve(s, true); advanceYear(s); }
  autoResolve(s, true);
}
const strip = (s: GameState) => { const { chrono: _c, ...rest } = s; void _c; return JSON.stringify(rest); };

test('immortality survives every death pathway for 600 years without breaking the save', () => {
  const s = newGame({ seed: 4242, birthYear: 1990 });
  applyPreset(s, 'Immortal Life');
  const p = player(s);
  for (let y = 0; y < 600; y++) {
    autoResolve(s, true);
    p.stats.health = y % 97 === 0 ? 0 : p.stats.health; // force the health-zero pathway now and then
    advanceYear(s);
    assert.ok(player(s).alive, `died in year ${s.year}`);
    if (y % 100 === 0) assert.deepEqual(checkInvariants(s), []);
  }
  assert.ok(ageOf(s, p) >= 600);
  assert.ok(bioAgeOf(s, p) < 20, 'biological age stayed frozen');
  assert.ok(Number.isSafeInteger(p.cash) && Number.isSafeInteger(p.savings), 'money stays exact');
  assert.ok(Number.isSafeInteger(netWorth(s, p)));
  assert.ok(s.econ.priceLevel < 1000, 'currency reforms keep prices bounded');
  assert.ok(JSON.stringify(s).length < 12_000_000, 'save stays a manageable size');
});

test('biological age freezes independently of calendar age', () => {
  const s = newGame({ seed: 7, startAge: 30 });
  const p = player(s);
  const bio0 = bioAgeOf(s, p);
  setCheat(s, 'noAgeing', true);
  age(s, 10);
  if (!player(s).alive) return;
  assert.equal(ageOf(s, p), 40);
  assert.equal(bioAgeOf(s, p), bio0);
  runCheat(s, 'setBioAge', 22);
  assert.equal(bioAgeOf(s, p), 22);
  assert.equal(ageOf(s, p), 40, 'calendar age unchanged');
});

test('rewinding restores the actual previous world state', () => {
  const s = newGame({ seed: 99, startAge: 25 });
  const snap = snapshot(s, 'named', 'before');
  const before = strip(s);
  const p = player(s);
  const shops = townShops(s, p);
  p.cash += 1_000_000;
  const it = shopStock(s, shops[0]!)[0]!;
  buy(s, p, shops[0]!.id, it.id, 1);
  age(s, 3);
  const back = restore(s, snap.id) as unknown as Record<string, unknown>;
  const was = JSON.parse(before) as Record<string, unknown>;
  for (const k of Object.keys(was)) assert.equal(JSON.stringify(back[k]), JSON.stringify(was[k]), `state field ${k} restored`);
  assert.equal(back.year, JSON.parse(snap.data).year);
  assert.equal((back.chrono as { branches: unknown[] }).branches.length, 2, 'a new timeline branch was recorded');
});

test('Time Machine keeps yearly snapshots and named checkpoints', () => {
  const s = newGame({ seed: 5 });
  age(s, 12);
  checkpoint(s, 'Age twelve');
  assert.ok(s.chrono.snaps.filter((x) => x.kind === 'year' || x.kind === 'decade').length >= 10);
  assert.ok(s.chrono.snaps.some((x) => x.kind === 'named' && x.label === 'Age twelve'));
  const target = s.chrono.snaps.find((x) => x.age === 5)!;
  const back = restore(s, target.id);
  assert.equal(ageOf(back, player(back)), 5);
  assert.ok(back.journal.every((y) => y.age <= 5));
});

test('relationship editing cannot corrupt the family tree', () => {
  const s = newGame({ seed: 11, startAge: 20 });
  const p = player(s);
  const parentId = p.parents.find((id) => s.people[id]?.alive);
  if (parentId) {
    const msg = editRelationship(s, parentId, { kind: 'partner' });
    assert.match(msg, /family/);
    assert.equal(p.rels[parentId]!.kind, 'parent');
  }
  assert.match(runCheat(s, 'setAge', 400), /Refused/);
});

test('undo restores the state before an Infinity Mode change', () => {
  const s = newGame({ seed: 12, startAge: 20 });
  const cash = player(s).cash;
  runCheat(s, 'addMoney', 50000);
  assert.ok(player(s).cash > cash);
  const back = undoCheat(s);
  assert.ok(typeof back !== 'string');
  assert.equal(player(back as GameState).cash, cash);
});

test('locked stats never fall', () => {
  const s = newGame({ seed: 13, startAge: 30 });
  const p = player(s);
  p.stats.happiness = 80;
  toggleLock(s, 'happiness');
  age(s, 5);
  if (player(s).alive) assert.ok(p.stats.happiness >= 80);
});

test('shopping: stock falls, the shop is paid, the buyer gets the item', () => {
  const s = newGame({ seed: 21, startAge: 25 });
  const p = player(s);
  p.cash = 10_000_000;
  const shop = townShops(s, p).find((x) => x.type === 'electronics')!;
  const it = shopStock(s, shop).find((x) => x.def === 'laptop_basic') ?? shopStock(s, shop)[0]!;
  const def = it.def;
  const stockBefore = shopStock(s, shop).filter((x) => x.def === def).reduce((n, x) => n + x.qty, 0);
  const till = shop.cash;
  const cost = askPrice(s, shop, it);
  const cash = p.cash;
  const msg = buy(s, p, shop.id, it.id, 1);
  assert.match(msg, /You bought/);
  assert.equal(shopStock(s, shop).filter((x) => x.def === def).reduce((n, x) => n + x.qty, 0), stockBefore - 1);
  assert.equal(shop.cash, till + cost);
  assert.equal(p.cash, cash - cost);
  assert.equal(countOf(s, p.id, def), 1);
  // selling it back moves money and the item the other way
  const mine = Object.values(s.world.items).find((x) => x.owner === p.id && x.def === def)!;
  const before = p.cash;
  const sold = sellToShop(s, p, shop.id, mine.id);
  if (/paid you/.test(sold)) { assert.ok(p.cash > before); assert.equal(countOf(s, p.id, def), 0); }
});

test('item transfers conserve quantities and never duplicate', () => {
  const s = newGame({ seed: 22, startAge: 25 });
  const p = player(s);
  const a = spawn(s, 'apples', 10, p.id, 'p:' + p.id);
  const home = homePlace(s, p);
  move(s, a.id, 4, 'r:' + home.rooms[0]);
  assert.equal(countOf(s, p.id, 'apples'), 10);
  take(s, p.id, 'apples', 7);
  assert.equal(countOf(s, p.id, 'apples'), 3);
  assert.throws(() => take(s, p.id, 'apples', 4));
  assert.equal(countOf(s, p.id, 'apples'), 3, 'a failed take changes nothing');
  for (const it of Object.values(s.world.items)) assert.ok(Number.isInteger(it.qty) && it.qty > 0);
});

test('searching a room never regenerates loot', () => {
  const s = newGame({ seed: 23, startAge: 30 });
  const p = player(s);
  const home = homePlace(s, p);
  const ids = new Set(Object.keys(s.world.items));
  const total = home.rooms.reduce((n, r) => n + hiddenLeft(s, r), 0);
  let found = 0;
  for (let i = 0; i < 12; i++) for (const r of home.rooms) found += searchRoom(s, p, r).found.length;
  assert.equal(found, total, 'everything hidden is eventually found exactly once');
  for (const r of home.rooms) assert.equal(searchRoom(s, p, r).found.length, 0);
  for (const id of Object.keys(s.world.items)) assert.ok(ids.has(id), 'no new items were created by searching');
});

test('gifts move the actual item to the other person and are remembered', () => {
  const s = newGame({ seed: 24, startAge: 25 });
  const p = player(s);
  const friendId = Object.keys(p.rels).find((id) => s.people[id]?.alive)!;
  const it = spawn(s, 'novel', 1, p.id, 'p:' + p.id);
  giveItem(s, p, it.id, friendId);
  assert.equal(s.world.items[it.id]!.owner, friendId);
  assert.ok(carried(s, s.people[friendId]!).some((x) => x.id === it.id));
  assert.ok(s.people[friendId]!.rels[p.id]!.mem.some((m) => /gave me/.test(m.t)));
});

test('historical availability: no smartphones before they existed', () => {
  const s = newGame({ seed: 25, birthYear: 1950, startAge: 30 });
  const p = player(s);
  const all = townShops(s, p).flatMap((sh) => shopStock(s, sh)).map((x) => x.def);
  assert.ok(!all.includes('phone_flagship') && !all.includes('laptop_pro') && !all.includes('vr_headset'));
  assert.match(spawnItem(s, 'phone_flagship', 1), /Refused/);
  assert.ok(Object.values(s.world.items).every((x) => !x.def.startsWith('phone_')));
});

test('existing v2 saves migrate and keep playing', () => {
  const s = newGame({ seed: 31, startAge: 18 });
  age(s, 4);
  const old = JSON.parse(JSON.stringify(s)) as Record<string, unknown>;
  for (const k of ['era', 'world', 'cheats', 'chrono', 'sandboxAch', 'ledgerCount']) delete old[k];
  old.v = 2;
  const cash = player(s).cash;
  const m = migrate(old as unknown as GameState);
  assert.equal(m.v, 3);
  assert.equal(player(m).cash, cash);
  assert.equal(m.era, 'modern');
  age(m, 3);
  assert.deepEqual(checkInvariants(m), []);
});

test('achievements earned with cheats go to the separate sandbox record', () => {
  const s = newGame({ seed: 32, startAge: 18 });
  setCheat(s, 'infiniteMoney', true);
  checkAchievements(s);
  assert.ok(Object.keys(s.sandboxAch).length >= 1);
});
