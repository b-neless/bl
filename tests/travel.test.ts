// Travel with real distances, passports, holiday allowance and border checks.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame } from '../src/engine/sim.js';
import { player, price } from '../src/engine/core.js';
import { autoResolve } from '../src/engine/events.js';
import { cityLL, distanceKm } from '../src/content/geo.js';
import { COUNTRIES } from '../src/content/world.js';
import { quote, getPassport, modeLock, travelLock, leaveLeft } from '../src/engine/travel.js';
import { takeTrip } from '../src/engine/trip.js';
import { hire, endJob } from '../src/engine/career.js';
import { track } from '../src/content/careers.js';
import { ownedBy } from '../src/engine/items.js';
import { checkInvariants } from './invariants.js';

function traveller(seed: number) {
  const s = newGame({ seed, startAge: 30, country: 'gb' });
  autoResolve(s, true);
  const p = player(s);
  p.city = 'London';
  p.cash += price(s, p.country, 100_000);
  if (p.home.kind === 'prison') p.home = { kind: 'rent', rent: 0, label: 'Flat' };
  if (!p.licenses.includes('driver')) p.licenses.push('driver');
  return { s, p };
}

test('distances are real', () => {
  const lp = distanceKm(cityLL('gb', 'London'), cityLL('fr', 'Paris'));
  assert.ok(lp > 300 && lp < 380, `London–Paris ${lp}`);
  const ls = distanceKm(cityLL('gb', 'London'), cityLL('au', 'Sydney'));
  assert.ok(ls > 16500 && ls < 17500, `London–Sydney ${ls}`);
  for (const c of COUNTRIES) for (const city of c.cities) assert.ok(cityLL(c.id, city).some((x) => x !== 0), `${city} has a location`);
});

test('passports, ground vs air, and what a trip costs', () => {
  const { s, p } = traveller(1);
  delete p.flags.passport;
  const plan = { country: 'fr', city: 'Paris', mode: 'train' as const, nights: 2, stay: 'hotel' as const, who: 'alone' as const };
  assert.match(quote(s, p, plan).lock!, /passport/);
  assert.match(getPassport(s, p), /passport/);
  const q = quote(s, p, plan);
  assert.equal(q.lock, undefined, String(q.lock));
  assert.ok(q.total > 0 && q.km > 300);
  assert.match(modeLock(s, p, { country: 'jp', city: 'Tokyo', mode: 'train' })!, /over land/);
  assert.match(modeLock(s, p, { country: 'gb', city: 'Manchester', mode: 'flight' }) ?? 'ok', /ok|close/);
  const far = quote(s, p, { country: 'au', city: 'Sydney', mode: 'business', nights: 14, stay: 'luxury', who: 'alone' });
  assert.ok(far.total > q.total * 5);
  assert.ok(far.tz >= 9);
});

test('a trip costs money, makes memories, brings things home and counts your countries', () => {
  const { s, p } = traveller(2);
  getPassport(s, p);
  const c0 = p.cash;
  const items0 = ownedBy(s, p.id).length;
  const out = takeTrip(s, p, { country: 'it', city: 'Rome', mode: 'flight', nights: 7, stay: 'hotel', who: 'alone' });
  assert.match(out, /Rome/);
  assert.ok(p.cash < c0);
  assert.equal(p.visited!.it!.trips, 1);
  assert.ok(p.visited!.it!.cities.includes('Rome'));
  assert.ok(ownedBy(s, p.id).length >= items0);
  for (let i = 0; i < 3; i++) takeTrip(s, p, { country: 'gb', city: 'Edinburgh', mode: 'train', nights: 2, stay: 'hostel', who: 'alone' });
  assert.match(travelLock(s, p)!, /enough/);
  for (const e of checkInvariants(s)) assert.fail(e);
});

test('a full-time job gives 25 days off; going over costs you at work', () => {
  const { s, p } = traveller(3);
  getPassport(s, p);
  if (p.job) endJob(s, p, 'Quit');
  hire(s, p, track('accountant'), 0, 'Ledger & Co', price(s, p.country, 40000));
  p.job!.perf = 60;
  takeTrip(s, p, { country: 'es', city: 'Malaga', mode: 'flight', nights: 14, stay: 'hotel', who: 'alone' });
  assert.equal(leaveLeft(s, p), 10);
  takeTrip(s, p, { country: 'gr', city: 'Athens', mode: 'flight', nights: 14, stay: 'hotel', who: 'alone' });
  assert.ok(p.job!.perf < 60, 'unpaid leave was noticed');
});

test('a prison record can get you turned away at some borders', () => {
  let refused = false;
  for (let seed = 10; seed < 40 && !refused; seed++) {
    const { s, p } = traveller(seed);
    getPassport(s, p);
    p.justice.record.push({ crime: 'Burglary', year: s.year - 3, outcome: '2 years in custody' });
    const out = takeTrip(s, p, { country: 'us', city: 'New York', mode: 'flight', nights: 7, stay: 'hotel', who: 'alone' });
    refused = /refused entry/i.test(out);
  }
  assert.ok(refused);
});
