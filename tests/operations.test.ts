// Hotels and airlines you run: rooms, amenities, stars and reviews; fleets, routes, load factors and safety.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, advanceYear } from '../src/engine/sim.js';
import { player, price } from '../src/engine/core.js';
import { autoResolve } from '../src/engine/events.js';
import { foundBusiness, ownedBusinesses, bizActions } from '../src/engine/business.js';
import { venueActions, venueAct } from '../src/engine/venues.js';
import { hotelOf, airlineOf, roomCount, routeIdeas, flightsPerDay, opsSummary } from '../src/engine/operations.js';
import { AIRCRAFT_BY_ID } from '../src/content/operations.js';
import { shiftView, shiftChoose, finishShift } from '../src/engine/shifts.js';
import { checkInvariants } from './invariants.js';

function owner(seed: number, industry: 'hotel' | 'airline', year = 2026) {
  const s = newGame({ seed, startAge: 40, country: 'gb', birthYear: year - 40 });
  autoResolve(s, true);
  const p = player(s);
  if (p.home.kind === 'prison') p.home = { kind: 'rent', rent: 0, label: 'Flat' };
  p.cash += price(s, p.country, 400_000_000);
  const msg = foundBusiness(s, p, industry, 'cash');
  assert.match(msg, /founded/i, msg);
  const b = ownedBusinesses(s, p).find((x) => x.industry === industry)!;
  return { s, p, b };
}
const settle = (s: ReturnType<typeof newGame>) => { s.pending = s.pending.filter((e) => e.tid !== 'b_buyout'); autoResolve(s); };
const year = (s: ReturnType<typeof newGame>) => { settle(s); advanceYear(s); settle(s); };

test('a hotel has rooms by type, and amenities and rooms can be added', () => {
  const { s, p, b } = owner(1, 'hotel');
  const h = hotelOf(s, b)!;
  assert.equal(roomCount(h), 40);
  const before = h.rooms.suite;
  assert.match(venueAct(s, p, b, 'h_build:suite'), /new/i);
  assert.equal(h.rooms.suite, before + 2);
  assert.match(venueActions(s, p, b).find((a) => a.id === 'h_build:standard')!.locked ?? '', /one building project/i);
  venueAct(s, p, b, 'h_amenity:spa');
  assert.ok(h.amenities.includes('spa'));
  assert.ok(venueActions(s, p, b).find((a) => a.id === 'h_tier:luxury'));
});

test('a hotel year fills rooms, earns, and reviews follow housekeeping', () => {
  const { s, p, b } = owner(2, 'hotel');
  const h = hotelOf(s, b)!;
  venueAct(s, p, b, 'h_clean:immaculate');
  for (let i = 0; i < 3 && p.alive; i++) year(s);
  assert.ok(h.occupancy > 10 && h.occupancy <= 96, `occupancy ${h.occupancy}`);
  assert.ok(h.guests > 0);
  assert.ok((b.history.at(-1)?.revenue ?? 0) > 0, 'rooms earned money');
  assert.ok(h.stars >= 1 && h.stars <= 5);
  const good = h.reviews;
  venueAct(s, p, b, 'h_clean:basic');
  b.staff = 3;
  for (let i = 0; i < 3 && p.alive; i++) year(s);
  assert.ok(h.reviews < good, `reviews fell from ${good} to ${h.reviews}`);
  assert.ok(opsSummary(s, b).some((x) => /occupancy/.test(x)));
  assert.deepEqual(checkInvariants(s), []);
});

test('hotels open in new cities instead of branches; airlines cannot branch', () => {
  const { s, p, b } = owner(3, 'hotel');
  assert.match(bizActions(s, p, b).find((a) => a.id === 'branch')?.label ?? '', /hotel in a new city/);
  const air = owner(4, 'airline');
  assert.equal(bizActions(air.s, air.p, air.b).find((a) => a.id === 'branch'), undefined);
});

test('an airline starts with leased aircraft and opens real routes from its home city', () => {
  const { s, p, b } = owner(5, 'airline');
  const a = airlineOf(s, b)!;
  assert.equal(a.fleet.length, 2);
  assert.equal(a.hub.city, p.city);
  const ideas = routeIdeas(s, b, a);
  assert.ok(ideas.length >= 3, 'somewhere to fly');
  const range = AIRCRAFT_BY_ID[a.fleet[0]!.type]!.range;
  assert.ok(ideas.every((x) => x.km <= range && x.km >= 150));
  const first = ideas[0]!;
  assert.match(venueAct(s, p, b, `a_route:${first.country}:${first.city}`), /Inaugural/);
  assert.equal(a.routes.length, 1);
  assert.ok(a.routes[0]!.flights >= 1 && a.routes[0]!.flights <= flightsPerDay(first.km));
  const second = routeIdeas(s, b, a)[0]!;
  venueAct(s, p, b, `a_route:${second.country}:${second.city}`);
  // both planes now busy
  const third = routeIdeas(s, b, a)[0]!;
  assert.match(venueActions(s, p, b).find((x) => x.id === `a_route:${third.country}:${third.city}`)!.locked ?? '', /lease one/);
  assert.match(venueActions(s, p, b).find((x) => x.id === `a_return:${a.fleet[0]!.id}`)!.locked ?? '', /close the route/);
});

test('an airline year carries passengers, burns fuel and tracks safety', () => {
  const { s, p, b } = owner(6, 'airline');
  const a = airlineOf(s, b)!;
  b.cash += price(s, p.country, 300_000_000); // deep pockets, so a bad year can't close it mid-test
  for (const idea of routeIdeas(s, b, a).slice(0, 2)) venueAct(s, p, b, `a_route:${idea.country}:${idea.city}`);
  year(s);
  assert.ok(a.pax > 0, 'passengers flew');
  assert.ok(a.routes.every((r) => r.load >= 0 && r.load <= 97));
  assert.ok((b.history.at(-1)?.revenue ?? 0) > 0);
  venueAct(s, p, b, 'a_maint:minimum');
  for (let i = 0; i < 3 && p.alive; i++) year(s);
  assert.ok(a.safety < 75, `safety ${a.safety} slips on minimum maintenance`);
  venueAct(s, p, b, 'a_maint:gold');
  for (let i = 0; i < 3 && p.alive; i++) year(s);
  if (!p.alive || b.closed) return;
  assert.ok(a.safety > 80, `safety ${a.safety} recovers (${b.closedReason ?? 'open'})`);
  assert.deepEqual(checkInvariants(s), []);
});

test('the jet age: a 1960 airline flies piston or early jets, not A320s', () => {
  const { s, b } = owner(7, 'airline', 1960);
  const a = airlineOf(s, b)!;
  for (const pl of a.fleet) {
    const t = AIRCRAFT_BY_ID[pl.type]!;
    assert.ok(t.from <= 1960 && (!t.to || t.to >= 1960), `${t.name} flies in 1960`);
  }
});

test('a day at the hotel and the airline plays its own deck', () => {
  for (const ind of ['hotel', 'airline'] as const) {
    const { s, p, b } = owner(8, ind);
    if (ind === 'airline') { const a = airlineOf(s, b)!; const i = routeIdeas(s, b, a)[0]!; venueAct(s, p, b, `a_route:${i.country}:${i.city}`); }
    assert.equal(venueAct(s, p, b, 'v_day'), 'VENUE');
    assert.ok(s.shift!.cards.every((id) => id.startsWith(ind === 'hotel' ? 'hotel_day.' : 'airline_day.')), s.shift!.cards.join(','));
    for (let i = 0; i < 12 && s.shift; i++) { const v = shiftView(s, p)!; if (v.done) break; shiftChoose(s, p, 0); }
    assert.match(finishShift(s, p), /day/i);
    assert.equal(s.shift, undefined);
  }
});
