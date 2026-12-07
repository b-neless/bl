// Trips day by day: real districts and sights, opening years, evenings and day
// trips, markets whose goods come home, and the memories at the end.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, advanceYear } from '../src/engine/sim.js';
import { player, price } from '../src/engine/core.js';
import { autoResolve } from '../src/engine/events.js';
import { COUNTRIES } from '../src/content/world.js';
import { GUIDES, guideFor, KIND, WONDERS } from '../src/content/cityguides.js';
import { itemDef } from '../src/content/items.js';
import { getPassport } from '../src/engine/travel.js';
import { startTrip, visitSight, wander, restAtHotel, finishTrip, takeTrip, cityGuide, sightLock, goodsHere, buyHere, tripView } from '../src/engine/trip.js';
import { ownedBy } from '../src/engine/items.js';
import { checkInvariants } from './invariants.js';

function traveller(seed: number, year = 2026) {
  const s = newGame({ seed, startAge: 30, country: 'gb', birthYear: year - 30 });
  autoResolve(s, true);
  const p = player(s);
  p.city = 'London';
  p.cash += price(s, p.country, 200_000);
  if (p.home.kind === 'prison') p.home = { kind: 'rent', rent: 0, label: 'Flat' };
  getPassport(s, p);
  return { s, p };
}
const go = (s: ReturnType<typeof traveller>['s'], p: ReturnType<typeof traveller>['p'], country: string, city: string, nights = 7, who: 'alone' | 'partner' | 'family' | 'friends' = 'alone') => {
  const r = startTrip(s, p, { country, city, mode: 'flight', nights, stay: 'hotel', who });
  assert.ok(s.trip, r);
  return r;
};

test('every city has districts and sights; written guides are consistent', () => {
  for (const c of COUNTRIES) for (const city of c.cities) {
    const gd = guideFor(c.id, city);
    assert.ok(gd.districts.length >= 2, `${city} districts`);
    assert.ok(gd.sights.length >= 5, `${city} sights`);
  }
  assert.ok(GUIDES.length >= 45, `${GUIDES.length} written guides`);
  const ids = new Set<string>();
  for (const gd of GUIDES) {
    assert.ok(COUNTRIES.find((c) => c.id === gd.country)?.cities.includes(gd.city), `${gd.city} is a city in the game`);
    for (const x of gd.sights) {
      assert.ok(!ids.has(x.id), `duplicate ${x.id}`); ids.add(x.id);
      assert.ok(gd.districts.some((d) => d.id === x.district), `${x.name} is in a real district of ${gd.city}`);
      assert.ok(KIND[x.kind], x.name);
      assert.ok(x.fee >= 0);
      for (const g of x.buy ?? []) assert.equal(itemDef(g.item).era, 'modern', `${g.item} at ${x.name}`);
    }
  }
  assert.equal(WONDERS.size, 5);
});

test('sights exist only in their years', () => {
  const at = (year: number, country: string, city: string) => { const { s } = traveller(3, year); return cityGuide(s, country, city).sights.map((x) => x.name); };
  assert.ok(!at(2005, 'ae', 'Dubai').includes('Burj Khalifa — At the Top'));
  assert.ok(at(2015, 'ae', 'Dubai').includes('Burj Khalifa — At the Top'));
  assert.ok(at(1990, 'us', 'New York').includes('Top of the World Trade Center'));
  assert.ok(!at(2005, 'us', 'New York').includes('Top of the World Trade Center'));
  assert.ok(at(2005, 'jp', 'Tokyo').includes('Tsukiji fish market'));
  assert.ok(at(2020, 'jp', 'Tokyo').includes('Toyosu fish market'));
  // closed for repairs: Notre-Dame after the fire
  const { s, p } = traveller(4, 2021);
  go(s, p, 'fr', 'Paris');
  const nd = cityGuide(s, 'fr', 'Paris').sights.find((x) => x.name === 'Notre-Dame de Paris')!;
  assert.match(sightLock(s, p, s.trip!, nd) ?? '', /restoration until 2025/);
});

test('a day at a museum costs money, teaches you something and is remembered', () => {
  const { s, p } = traveller(5);
  go(s, p, 'it', 'Rome');
  const t = s.trip!;
  const c0 = p.cash;
  const vat = cityGuide(s, 'it', 'Rome').sights.find((x) => x.name.startsWith('Vatican Museums'))!;
  const out = visitSight(s, p, vat.id);
  assert.match(out, /Vatican/);
  assert.ok(p.cash < c0, 'paid the entry fee');
  assert.equal(t.slot, 'evening');
  assert.ok(p.visited!.it!.sights!.includes(vat.id));
  // evening: shows and nightlife open, museums shut
  assert.match(sightLock(s, p, t, vat) ?? '', /evening/);
  const aperitivo = cityGuide(s, 'it', 'Rome').sights.find((x) => x.kind === 'nightlife')!;
  assert.equal(sightLock(s, p, t, aperitivo), undefined);
  visitSight(s, p, aperitivo.id);
  assert.equal(t.day, 2);
  assert.equal(t.slot, 'day');
  // nightlife is locked in daytime
  assert.match(sightLock(s, p, t, aperitivo) ?? '', /evening/);
});

test('day trips take the whole day; resting and wandering pass time too', () => {
  const { s, p } = traveller(6);
  go(s, p, 'in', 'Delhi');
  const t = s.trip!;
  const taj = cityGuide(s, 'in', 'Delhi').sights.find((x) => x.name.startsWith('The Taj Mahal'))!;
  visitSight(s, p, taj.id);
  assert.equal(t.day, 2);
  assert.equal(t.slot, 'day');
  restAtHotel(s, p);
  assert.equal(t.slot, 'evening');
  assert.match(sightLock(s, p, t, taj) ?? '', /whole day/);
  wander(s, p, 'old');
  assert.equal(t.day, 3);
  assert.ok(p.visited!.in!.sights!.includes(taj.id));
});

test('market goods are real things you bring home', () => {
  const { s, p } = traveller(7);
  go(s, p, 'tr', 'Istanbul');
  const bazaar = cityGuide(s, 'tr', 'Istanbul').sights.find((x) => x.name === 'Grand Bazaar')!;
  visitSight(s, p, bazaar.id);
  const gh = goodsHere(s, p)!;
  assert.ok(gh.goods.length >= 3);
  const n0 = ownedBy(s, p.id).length;
  const tea = gh.goods.find((g) => /tea/i.test(g.name))!;
  assert.match(buyHere(s, p, tea.idx), /bought/i);
  const mine = ownedBy(s, p.id);
  assert.equal(mine.length, n0 + 1);
  assert.ok(mine.some((i) => i.hist.some((h) => /Grand Bazaar/.test(h.t))));
  // once you move on, the stalls are behind you
  restAtHotel(s, p);
  assert.equal(goodsHere(s, p), undefined);
  assert.deepEqual(checkInvariants(s), []);
});

test('the northern lights only in winter', () => {
  const { s, p } = traveller(8);
  s.doy = 190; // July
  go(s, p, 'no', 'Tromso');
  restAtHotel(s, p);
  const aurora = cityGuide(s, 'no', 'Tromso').sights.find((x) => x.name === 'Northern lights chase')!;
  assert.match(sightLock(s, p, s.trip!, aurora) ?? '', /September to March/);
  finishTrip(s, p, true);
  s.doy = 20;
  go(s, p, 'no', 'Tromso');
  restAtHotel(s, p);
  const lock = sightLock(s, p, s.trip!, aurora);
  assert.ok(!lock || /storm|Costs/.test(lock), String(lock));
});

test('coming home: happiness, highlights in the journal, and the trip is over', () => {
  const { s, p } = traveller(9);
  const h0 = p.stats.happiness;
  p.stats.happiness = Math.min(h0, 60);
  const before = p.stats.happiness;
  go(s, p, 'fr', 'Paris');
  const gd = cityGuide(s, 'fr', 'Paris');
  visitSight(s, p, gd.sights.find((x) => x.name === 'Eiffel Tower')!.id);
  visitSight(s, p, gd.sights.find((x) => x.name === 'Seine river cruise')!.id);
  const out = finishTrip(s, p);
  assert.match(out, /Paris/);
  assert.match(out, /Highlights: /);
  assert.equal(s.trip, undefined);
  assert.ok(p.stats.happiness > before);
  assert.ok(s.journal.at(-1)!.lines.some((l) => /Eiffel Tower|Seine/.test(JSON.stringify(l))));
});

test('an unfinished trip plays itself out when the year ends; quick trips still work', () => {
  const { s, p } = traveller(10);
  go(s, p, 'jp', 'Tokyo', 7);
  advanceYear(s);
  assert.equal(s.trip, undefined);
  assert.ok((p.visited!.jp!.sights ?? []).length >= 3, 'the days were spent somewhere');
  const r = takeTrip(s, p, { country: 'gb', city: 'Edinburgh', mode: 'train', nights: 2, stay: 'hostel', who: 'alone' });
  assert.match(r, /Edinburgh/);
  assert.equal(s.trip, undefined);
  assert.ok(tripView(s, p) === undefined);
  assert.deepEqual(checkInvariants(s), []);
});

test('a city without a written guide still has somewhere to go', () => {
  const { s, p } = traveller(11);
  go(s, p, 'pl', 'Lodz', 2);
  const v = tripView(s, p)!;
  assert.ok(v.guide.generic);
  assert.ok(v.districts.every((d) => d.d.name.length > 0));
  const open = v.districts.flatMap((d) => d.sights).find((x) => !x.lock)!;
  assert.match(visitSight(s, p, open.x.id), /Lodz|square|museum|market|park|Old|city/i);
});
