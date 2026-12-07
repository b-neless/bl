// Auctions, storage units, appraisals and consignment — with items that only ever move.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, advanceYear } from '../src/engine/sim.js';
import { player, price } from '../src/engine/core.js';
import { autoResolve } from '../src/engine/events.js';
import { spawn, itemsAt, ownedBy } from '../src/engine/items.js';
import { cityAuctions, placeBid, appraise, consign, lotItems, currentPrice } from '../src/engine/auctions.js';
import { checkInvariants } from './invariants.js';

function rich(seed: number) {
  const s = newGame({ seed, startAge: 35, country: 'gb' });
  autoResolve(s, true);
  const p = player(s);
  p.cash += price(s, p.country, 3_000_000);
  if (p.home.kind === 'prison') p.home = { kind: 'rent', rent: 0, label: 'Flat' };
  return { s, p };
}

test('a yearly sale of lots and storage units, the same every time you look', () => {
  const { s, p } = rich(1);
  const a = cityAuctions(s, p);
  assert.equal(a.length, 6);
  assert.deepEqual(cityAuctions(s, p).map((x) => x.id), a.map((x) => x.id));
  assert.equal(a.filter((x) => x.kind === 'unit').length, 2);
  for (const x of a) for (const id of x.items) { const it = s.world.items[id]!; assert.equal(it.loc, `u:${x.id}`); assert.equal(it.owner, `unit:${x.id}`); }
  assert.ok(a.filter((x) => x.kind === 'unit').every((u) => (u.hint?.length ?? 0) > 0));
});

test('winning pays hammer plus premium and brings the lot home; losing sends it away', () => {
  const { s, p } = rich(2);
  const [lot, lot2] = cityAuctions(s, p).filter((x) => x.kind === 'lot');
  const c0 = p.cash;
  const r = placeBid(s, p, lot!.id, Math.max(...lot!.bidders.map((b) => b.max)) * 3);
  assert.ok(r.won, r.text);
  assert.ok(p.cash < c0);
  assert.equal(lot!.state, 'sold');
  const it = s.world.items[lot!.items[0]!]!;
  assert.equal(it.owner, p.id);
  assert.ok(it.loc.startsWith('r:'));
  assert.match(r.log.join(' '), /bids|sold/);
  const lose = placeBid(s, p, lot2!.id, lot2!.start);
  if (!lose.won) { assert.equal(lot2!.state === 'sold' || lot2!.state === 'unsold', true); assert.equal(lotItems(s, lot2!).length, 0, 'the lot left with its buyer'); }
  assert.match(placeBid(s, p, lot!.id, 999999999).text, /over/);
});

test('storage units hide their contents until you win them', () => {
  const { s, p } = rich(3);
  const unit = cityAuctions(s, p).find((x) => x.kind === 'unit')!;
  const inside = [...unit.items];
  assert.ok(inside.length > 0);
  for (const id of inside) assert.notEqual(s.world.items[id]!.owner, p.id, 'not yours before the hammer');
  const r = placeBid(s, p, unit.id, Math.max(...unit.bidders.map((b) => b.max)) * 2 + currentPrice(unit));
  assert.ok(r.won, r.text);
  // everything in the unit is now yours (moving it in may also unpack your own things for the first time)
  for (const id of inside) assert.equal(s.world.items[id]!.owner, p.id);
  assert.ok(ownedBy(s, p.id).length >= inside.length);
});

test('appraisals reveal true values and fakes; consigning sells for a commission', () => {
  const { s, p } = rich(4);
  const lot = cityAuctions(s, p).find((x) => x.kind === 'lot')!;
  const it = s.world.items[lot.items[0]!]!;
  const r = appraise(s, p, it.id);
  assert.match(r, /Appraised|fake/);
  assert.ok(it.appraised !== undefined);
  const mine = spawn(s, 'antique_vase', 1, p.id, 'p:' + p.id, { q: 80, cond: 90, worth: 1.5, force: true });
  appraise(s, p, mine.id);
  const c0 = p.cash;
  const out = consign(s, p, mine.id);
  assert.match(out, /hammer|Nobody/);
  if (/hammer/.test(out)) { assert.ok(p.cash > c0); assert.equal(s.world.items[mine.id], undefined); assert.ok(s.ledger.some((e) => /commission/.test(e.d))); }
});

test('unsold lots go to rivals at the year end and leave nothing behind', () => {
  const { s, p } = rich(5);
  const sale = cityAuctions(s, p);
  autoResolve(s, true); advanceYear(s);
  for (const a of sale) { assert.notEqual(a.state, 'open'); assert.equal(itemsAt(s, `u:${a.id}`).length, 0); }
  for (const e of checkInvariants(s)) assert.fail(e);
});
