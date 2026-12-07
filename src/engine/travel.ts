// Travel with real distances. Plan a trip anywhere in the game's world — by car,
// coach, train or plane — for a weekend, a week or a fortnight, alone or with
// people you love. Cost, journey time, jet lag, the weather where you're going,
// your passport, your holiday allowance and your record all matter.
// The days you spend there: src/engine/trip.ts.
import type { GameState, Person } from './types.js';
import { ageOf, pay, price, money, useCount } from './core.js';
import { country, COUNTRIES } from '../content/world.js';
import { cityLL, distanceKm, LANDMASS } from '../content/geo.js';
import { isRomantic } from './relationships.js';
import { track } from '../content/careers.js';

export type Mode = 'car' | 'coach' | 'train' | 'flight' | 'business';
export type Stay = 'hostel' | 'hotel' | 'luxury';
export type Who = 'alone' | 'partner' | 'family' | 'friends';
export interface TripPlan { country: string; city: string; mode: Mode; nights: number; stay: Stay; who: Who }

export const MODES: Record<Mode, { label: string; emoji: string; kmh: number; perKm: number; base: number; ground: boolean }> = {
  car: { label: 'Drive', emoji: '🚗', kmh: 80, perKm: 0.12, base: 0, ground: true },
  coach: { label: 'Coach', emoji: '🚌', kmh: 65, perKm: 0.06, base: 10, ground: true },
  train: { label: 'Train', emoji: '🚆', kmh: 140, perKm: 0.15, base: 20, ground: true },
  flight: { label: 'Fly economy', emoji: '✈️', kmh: 750, perKm: 0.09, base: 80, ground: false },
  business: { label: 'Fly business', emoji: '🥂', kmh: 750, perKm: 0.32, base: 300, ground: false },
};
export const STAYS: Record<Stay, { label: string; usd: number; joy: number }> = {
  hostel: { label: 'Hostel', usd: 30, joy: 0.85 },
  hotel: { label: 'Hotel', usd: 120, joy: 1 },
  luxury: { label: 'Luxury resort', usd: 480, joy: 1.35 },
};
export const LENGTHS = [2, 7, 14];

/** Money spent at the destination, in your own currency. */
export function abroad(s: GameState, p: Person, dest: string, usd: number): number {
  return Math.round(usd * country(dest).price * country(p.country).fx * s.econ.priceLevel * 100);
}

export function travelLock(s: GameState, p: Person): string | undefined {
  if (s.era !== 'modern') return 'Travel in this era is a different story.';
  if (!p.alive) return 'Not possible.';
  if (p.home.kind === 'prison') return 'You are in prison.';
  if (ageOf(s, p) < 16) return 'You are too young to travel without your parents.';
  if (useCount(s, 'trip') >= 4) return 'You have been away enough this year.';
  return undefined;
}

export function hasPassport(s: GameState, p: Person): boolean { return (p.flags.passport ?? 0) >= s.year; }
export function passportCost(s: GameState, p: Person): number { return price(s, p.country, 120); }
export function getPassport(s: GameState, p: Person): string {
  if (hasPassport(s, p)) return `Your passport is valid until ${p.flags.passport}.`;
  if (p.home.kind === 'prison') return 'You are in prison.';
  const c = passportCost(s, p);
  if (p.cash < c) return `A passport costs ${money(s, c)}.`;
  pay(s, p, -c, 'Travel', 'Passport');
  p.flags.passport = s.year + 10;
  return `I got my passport. It’s valid until ${s.year + 10}.`;
}

/** Days off you have left this year (full-time jobs give 25). */
export function leaveLeft(s: GameState, p: Person): number {
  if (!p.job || track(p.job.trackId).partTime) return 99;
  return Math.max(0, 25 - useCount(s, 'leave'));
}

export function distanceTo(p: Person, dest: string, city: string): number {
  return distanceKm(cityLL(p.country, p.city), cityLL(dest, city));
}

export function modeLock(s: GameState, p: Person, plan: Pick<TripPlan, 'country' | 'city' | 'mode'>): string | undefined {
  const km = distanceTo(p, plan.country, plan.city);
  const m = MODES[plan.mode];
  const same = plan.country === p.country;
  if (m.ground) {
    const landOk = same || (LANDMASS[p.country] === LANDMASS[plan.country]) || (p.country === 'gb' && plan.country === 'fr') || (p.country === 'fr' && plan.country === 'gb');
    if (!landOk) return 'You can’t get there over land.';
    if (km > (plan.mode === 'car' ? 2500 : plan.mode === 'coach' ? 2500 : 3000)) return 'Far too far to go by land.';
    if (plan.mode === 'car' && !p.licenses.includes('driver')) return 'You need a driving licence.';
  } else if (km < 150) return 'Too close to fly.';
  return undefined;
}

export interface Quote { km: number; hours: number; travel: number; lodging: number; food: number; total: number; people: number; tz: number; lock?: string }

export function companions(s: GameState, p: Person, who: Who): Person[] {
  const out: Person[] = [];
  for (const [id, r] of Object.entries(p.rels)) {
    const o = s.people[id];
    if (!o?.alive || o.home.kind === 'prison') continue;
    if (who === 'partner' && isRomantic(r.kind)) out.push(o);
    if (who === 'family' && (isRomantic(r.kind) || (r.kind === 'child' && ageOf(s, o) < 18))) out.push(o);
    if (who === 'friends' && ['friend', 'bestfriend'].includes(r.kind) && ageOf(s, o) >= 16 && r.aff >= 45 && out.length < 3) out.push(o);
  }
  return out;
}

export function quote(s: GameState, p: Person, plan: TripPlan): Quote {
  const km = distanceTo(p, plan.country, plan.city);
  const m = MODES[plan.mode];
  const crew = companions(s, p, plan.who);
  const payFor = plan.who === 'friends' ? 1 : 1 + crew.length; // friends pay their own way
  const ownCar = plan.mode === 'car' && p.assets.some((a) => a.kind === 'vehicle');
  const travelUsd = (m.base + m.perKm * km) * 2 * (plan.mode === 'car' ? 1 : payFor) + (plan.mode === 'car' && !ownCar ? 45 * (plan.nights + 1) : 0);
  const travel = price(s, p.country, travelUsd);
  const rooms = plan.who === 'family' ? Math.max(1, Math.ceil(payFor / 2)) : plan.who === 'friends' ? 1 : 1;
  const lodging = abroad(s, p, plan.country, STAYS[plan.stay].usd * plan.nights * rooms * (plan.who === 'partner' ? 1 : 1));
  const food = abroad(s, p, plan.country, 35 * (plan.nights + 1) * payFor);
  const lonA = cityLL(p.country, p.city)[1], lonB = cityLL(plan.country, plan.city)[1];
  let tz = Math.abs(lonA - lonB) / 15;
  if (tz > 12) tz = 24 - tz;
  let lock = travelLock(s, p) ?? modeLock(s, p, plan);
  if (!lock && plan.country !== p.country && !hasPassport(s, p)) lock = 'You need a passport to go abroad.';
  if (!lock && plan.who !== 'alone' && !crew.length) lock = plan.who === 'partner' ? 'You don’t have a partner.' : plan.who === 'family' ? 'You don’t have a family to take.' : 'None of your friends can come.';
  const total = travel + lodging + food;
  if (!lock && p.cash < total) lock = `This trip costs ${money(s, total)}.`;
  return { km, hours: Math.round((km / m.kmh + (m.ground ? 0 : 3)) * 10) / 10, travel, lodging, food, total, people: 1 + crew.length, tz: Math.round(tz), ...(lock ? { lock } : {}) };
}

export function destinations(s: GameState, p: Person): { country: string; name: string; cities: string[]; km: number; visited: boolean }[] {
  return COUNTRIES.map((c) => ({ country: c.id, name: c.name, cities: c.cities, km: distanceTo(p, c.id, c.cities[0]!), visited: !!p.visited?.[c.id] || c.id === p.country })).sort((a, b) => a.km - b.km);
}
