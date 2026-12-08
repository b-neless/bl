// Everyday things (0.25.0): hundreds more items, the shops that sell them, the year
// each one can first be bought (and the year some stop), alcohol and the content
// switches, and towns from older saves gaining the new shops.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame } from '../src/engine/sim.js';
import { player, ageOf } from '../src/engine/core.js';
import { spawn, useItem, useLock, itemsAt, def } from '../src/engine/items.js';
import { townShops, shopStock, buyLock, SHOP_TYPES, isAlcohol } from '../src/engine/shops.js';
import { MODERN_ITEMS, ALL_ITEMS as ITEMS, itemDef } from '../src/content/items.js';
import { TECH, ITEM_TECH, itemAllowed } from '../src/engine/tech.js';
import { checkInvariants } from './invariants.js';
import type { GameState } from '../src/engine/types.js';

const stockIds = (s: GameState, type: string) => {
  const sh = townShops(s, player(s)).find((x) => x.type === type)!;
  return new Set(shopStock(s, sh).map((it) => it.def));
};

test('six hundred and fifty everyday things, every id unique, every shop list real', () => {
  assert.ok(MODERN_ITEMS.length >= 640, `${MODERN_ITEMS.length} modern items`);
  for (const era of ['modern', 'medieval']) { const ids = ITEMS.filter((d) => d.era === era).map((d) => d.id); assert.equal(new Set(ids).size, ids.length, `ids are unique in ${era}`); }
  for (const t of SHOP_TYPES) for (const id of t.items) assert.equal(itemDef(id).era, 'modern', `${t.id}: ${id}`);
  for (const [id, tech] of Object.entries(ITEM_TECH)) { assert.ok(itemDef(id), id); assert.ok(TECH[tech], `${id} → ${tech}`); }
  for (const d of MODERN_ITEMS) {
    assert.ok((d.price > 0 || d.cat === 'keepsake') && d.kg >= 0, d.id);
    if (d.use) assert.ok(d.use.verb && d.use.text, d.id);
  }
  // nothing new is for sale nowhere
  const sold = new Set(SHOP_TYPES.flatMap((t) => t.items));
  const unsold = MODERN_ITEMS.filter((d) => !sold.has(d.id) && !['keepsake'].includes(d.cat));
  assert.ok(unsold.length < 40, `not sold anywhere: ${unsold.map((d) => d.id).join(' ')}`);
});

test('a town has a bakery, a takeaway, a florist, a stationer, a homeware store, a baby shop, a gallery and a charity shop', () => {
  const s = newGame({ seed: 21, birthYear: 1990, startAge: 30 });
  const types = new Set(townShops(s, player(s)).map((x) => x.type));
  for (const t of ['bakery', 'takeaway', 'florist', 'stationery', 'homeware', 'baby', 'gallery', 'charity']) assert.ok(types.has(t), t);
  const charity = townShops(s, player(s)).find((x) => x.type === 'charity')!;
  for (const it of shopStock(s, charity)) { assert.ok(it.cond < 100, 'second-hand'); assert.ok(it.made < s.year); assert.match(it.hist[0]!.t, /Donated/); }
  for (const e of checkInvariants(s)) assert.fail(e);
});

test('things arrive in their own years — and some leave', () => {
  const old = newGame({ seed: 22, birthYear: 1940, startAge: 25 });
  assert.equal(old.year, 1965);
  const e65 = stockIds(old, 'electronics');
  for (const id of ['gaming_pc', 'mp3_player', 'earbuds', 'smart_speaker', 'walkman', 'vcr', 'dvd_player', 'robot_vacuum', 'action_cam', 'calculator']) assert.ok(!e65.has(id), `${id} in 1965`);
  assert.ok(e65.has('radio_set') && e65.has('record_player') && e65.has('instant_camera'));
  const h65 = stockIds(old, 'homeware');
  assert.ok(h65.has('washing_machine') && h65.has('fridge_freezer') && h65.has('toaster'));
  assert.ok(!h65.has('food_processor') && !h65.has('air_purifier'));
  const mid = newGame({ seed: 23, birthYear: 1960, startAge: 25 });
  assert.equal(mid.year, 1985);
  const e85 = stockIds(mid, 'electronics');
  assert.ok(e85.has('walkman') && e85.has('vcr') && e85.has('calculator'));
  const now = newGame({ seed: 24, birthYear: 1995, startAge: 25 });
  const e20 = stockIds(now, 'electronics');
  for (const id of ['walkman', 'vcr', 'mp3_player']) assert.ok(!e20.has(id), `${id} still new in 2020`);
  for (const id of ['earbuds', 'smart_speaker', 'robot_vacuum', 'gaming_pc', 'printer_3d']) assert.ok(e20.has(id), `${id} missing in 2020`);
  assert.match(itemAllowed(old, itemDef('earbuds')) ?? '', /not been invented/);
});

test('alcohol follows the content switch and the age limit', () => {
  for (const d of ['gin', 'vodka', 'cider_pack', 'prosecco', 'craft_beer', 'rum']) assert.ok(isAlcohol(itemDef(d)), d);
  assert.ok(!isAlcohol(itemDef('smoothie')));
  const dry = newGame({ seed: 25, birthYear: 1990, startAge: 30, opts: { substances: false } });
  const p = player(dry);
  const shops = townShops(dry, p);
  for (const sh of shops) for (const it of shopStock(dry, sh)) assert.ok(!isAlcohol(def(it)), `${it.def} for sale with alcohol off`);
  const gin = spawn(dry, 'gin', 1, p.id, 'p:' + p.id);
  assert.match(useLock(dry, p, gin) ?? '', /content settings/);
  const teen = newGame({ seed: 26, birthYear: 2010, startAge: 16 });
  const tp = player(teen);
  const market = townShops(teen, tp).find((x) => x.type === 'supermarket')!;
  const cider = shopStock(teen, market).find((it) => it.def === 'cider_pack' || it.def === 'gin' || it.def === 'vodka');
  if (cider) assert.match(buyLock(teen, tp, market, cider, 1) ?? '', /too young/);
});

test('every usable new thing can be used at home without breaking anything', () => {
  const s = newGame({ seed: 27, birthYear: 1990, startAge: 30 });
  const p = player(s);
  p.stats.health = 60;
  let used = 0;
  for (const d of MODERN_ITEMS) {
    if (!d.use || itemAllowed(s, d) || d.tags?.includes('alcohol')) continue;
    const it = spawn(s, d.id, 1, p.id, 'p:' + p.id);
    s.yearUse = {};
    const lock = useLock(s, p, it);
    if (lock) continue;
    const out = useItem(s, p, it.id);
    assert.ok(out && !/undefined|NaN/.test(out), `${d.id}: ${out}`);
    for (const k of ['happiness', 'health', 'smarts', 'looks'] as const) assert.ok(p.stats[k] >= 0 && p.stats[k] <= 100, `${d.id} ${k}`);
    used++;
  }
  assert.ok(used >= 120, `${used} items used`);
  assert.ok(ageOf(s, p) === 30);
  for (const e of checkInvariants(s)) assert.fail(e);
});

test('a town from an older save gains the shops that have opened since', () => {
  const s = newGame({ seed: 28, birthYear: 1990, startAge: 30 });
  const p = player(s);
  const before = townShops(s, p);
  const key = `${p.country}|${p.city}`;
  const newer = new Set(['bakery', 'takeaway', 'florist', 'stationery', 'homeware', 'baby', 'gallery', 'charity']);
  s.world.cityShops[key] = s.world.cityShops[key]!.filter((id) => !newer.has(s.world.shops[id]!.type));
  const after = townShops(s, p);
  assert.equal(after.length, before.length);
  assert.ok(itemsAt(s, 's:' + after.find((x) => x.type === 'bakery')!.id).length > 0, 'the new bakery is stocked');
  for (const e of checkInvariants(s)) assert.fail(e);
});
