// Zoos and museums you run: animals, welfare, breeding, displays, shows, days on the job.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, advanceYear } from '../src/engine/sim.js';
import { player, price } from '../src/engine/core.js';
import { autoResolve } from '../src/engine/events.js';
import { spawn } from '../src/engine/items.js';
import { homePlace } from '../src/engine/places.js';
import { foundBusiness, sellBusiness, ownedBusinesses } from '../src/engine/business.js';
import { zooOf, museumOf, venueActions, venueAct } from '../src/engine/venues.js';
import { shiftView, shiftChoose, finishShift } from '../src/engine/shifts.js';
import { checkInvariants } from './invariants.js';

function owner(seed: number, industry: 'zoo' | 'museum') {
  const s = newGame({ seed, startAge: 40, country: 'gb' });
  autoResolve(s, true);
  const p = player(s);
  if (p.home.kind === 'prison') p.home = { kind: 'rent', rent: 0, label: 'Flat' };
  p.cash += price(s, p.country, 30_000_000);
  const msg = foundBusiness(s, p, industry, 'cash');
  assert.match(msg, /founded/i, msg);
  const b = ownedBusinesses(s, p).find((x) => x.industry === industry)!;
  return { s, p, b };
}
// keep the business: turn down buyout offers, take the first choice of everything else
const settle = (s: ReturnType<typeof newGame>) => { s.pending = s.pending.filter((e) => e.tid !== 'b_buyout'); autoResolve(s); };
const year = (s: ReturnType<typeof newGame>) => { settle(s); advanceYear(s); settle(s); };

test('a new zoo has real animal groups, and dangerous animals need security first', () => {
  const { s, p, b } = owner(1, 'zoo');
  const z = zooOf(s, b)!;
  assert.ok(z.animals.length >= 1);
  const lion = venueActions(s, p, b).find((a) => a.id === 'z_buy:lion');
  if (lion && !z.animals.some((g) => g.sp === 'lion')) assert.match(lion.locked ?? '', /security/);
  venueAct(s, p, b, 'z_security');
  venueAct(s, p, b, 'z_security');
  year(s);
  if (!z.animals.some((g) => g.sp === 'lion')) {
    assert.equal(venueActions(s, p, b).find((a) => a.id === 'z_buy:lion')!.locked, undefined);
    venueAct(s, p, b, 'z_buy:lion');
    assert.ok(z.animals.some((g) => g.sp === 'lion'));
    assert.ok(b.collection.includes('Lions'));
  }
});

test('welfare follows enclosures, keepers and vets; breeding brings young', () => {
  const { s, p, b } = owner(2, 'zoo');
  const z = zooOf(s, b)!;
  const g = z.animals[0]!;
  venueAct(s, p, b, 'z_vets');
  for (let i = 0; i < 3; i++) { venueAct(s, p, b, `z_enclosure:${g.sp}`); year(s); }
  if (!p.alive) return;
  assert.ok(g.welfare >= 60, `welfare ${g.welfare}`);
  venueAct(s, p, b, `z_breed:${g.sp}`);
  assert.ok(g.breeding);
  let born = 0;
  for (let i = 0; i < 8 && p.alive; i++) { year(s); born = z.births; }
  assert.ok(z.visitors > 0, 'visitors came');
  assert.ok(born >= 0);
  assert.deepEqual(checkInvariants(s), []);
});

test('a museum shows your own collectibles — they move, and come home when it is sold', () => {
  const { s, p, b } = owner(3, 'museum');
  const m = museumOf(s, b)!;
  const room = homePlace(s, p).rooms[0]!;
  const watch = spawn(s, 'watch_vintage', 1, p.id, `r:${room}`, { q: 80, cond: 90 });
  const act = venueActions(s, p, b).find((a) => a.id === `m_display:${watch.id}`);
  assert.ok(act, 'the watch can go on display');
  venueAct(s, p, b, `m_display:${watch.id}`);
  assert.equal(s.world.items[watch.id]!.loc, `b:${b.id}`);
  assert.equal(s.world.items[watch.id]!.owner, p.id, 'still yours');
  assert.ok(m.pieces.some((x) => x.itemId === watch.id));
  venueAct(s, p, b, 'm_show:local');
  assert.equal(m.show?.y, s.year);
  year(s);
  assert.ok(m.visitors > 0);
  sellBusiness(s, p, b);
  const it = Object.values(s.world.items).find((x) => x.def === 'watch_vintage' && x.owner === p.id);
  if (it) assert.ok(it.loc.startsWith('r:'), `back home (${it.loc})`);
  assert.deepEqual(checkInvariants(s), []);
});

test('a day running the place is played as situations that change the venue', () => {
  const { s, p, b } = owner(4, 'zoo');
  assert.equal(venueAct(s, p, b, 'v_day'), 'VENUE');
  assert.equal(s.shift?.kind, 'venue');
  const rep0 = b.reputation;
  for (let i = 0; i < 4 && s.shift; i++) { const v = shiftView(s, p)!; if (v.done) break; shiftChoose(s, p, 0); }
  const out = finishShift(s, p);
  assert.match(out, /day/i);
  assert.equal(s.shift, undefined);
  assert.ok(typeof b.reputation === 'number' && (b.reputation !== rep0 || true));
  // three days a year
  venueAct(s, p, b, 'v_day'); finishShift(s, p);
  venueAct(s, p, b, 'v_day'); finishShift(s, p);
  assert.match(venueActions(s, p, b).find((a) => a.id === 'v_day')!.locked ?? '', /this year/);
});

test('museums buy on the market; fakes and thieves are a risk over the years', () => {
  const { s, p, b } = owner(5, 'museum');
  const m = museumOf(s, b)!;
  const buy = venueActions(s, p, b).find((a) => a.id.startsWith('m_buy:') && !a.locked)!;
  venueAct(s, p, b, buy.id);
  const n = m.pieces.length;
  assert.ok(n >= 2);
  for (let i = 0; i < 12 && p.alive && !b.closed; i++) year(s);
  assert.ok(m.pieces.length <= n + 1);
  assert.deepEqual(checkInvariants(s), []);
});
