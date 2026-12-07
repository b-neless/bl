// Hotels and airlines as businesses you actually run.
// Hotels: rooms by type, a price tier, amenities, housekeeping, star ratings,
// guest reviews and occupancy. Airlines: a leased fleet of real aircraft,
// routes from your home city with real distances, fares, load factors, fuel,
// maintenance and safety, strikes and alliances.
import { clamp } from './rng.js';
import type { GameState, Person, Business, HotelState, AirlineState, AirlineRoute } from './types.js';
import { R, log, price, pay, money, newId, use, useCount } from './core.js';
import { INDUSTRY_BY_ID } from '../content/business.js';
import { COUNTRIES, COUNTRY_BY_ID } from '../content/world.js';
import { cityLL, distanceKm } from '../content/geo.js';
import { HOTEL_RATE, HOTEL_TIER_NAME, HOTEL_STAFFING, ROOM_KINDS, AMENITIES, AMENITY_BY_ID, AIRCRAFT, AIRCRAFT_BY_ID, FARE_NAME, MAINT_NAME, ALLIANCES, type RoomKind, type HotelTier } from '../content/operations.js';

const special = (b: Business) => INDUSTRY_BY_ID[b.industry]?.special;
const ownerOf = (s: GameState, b: Business) => s.people[b.ownerId];
const usd = (s: GameState, b: Business, n: number) => price(s, ownerOf(s, b)?.country ?? 'us', n);

// ------------------------------------------------------------ hotels
export function hotelOf(s: GameState, b: Business): HotelState | undefined {
  if (special(b) !== 'hotel') return undefined;
  if (!b.hotel) {
    b.hotel = { tier: 'mid', rooms: { standard: 30, deluxe: 8, suite: 2 }, amenities: [], housekeeping: 'standard', stars: 3, reviews: 38, occupancy: 0, guests: 0 };
    b.staff = Math.max(b.staff, hotelStaffNeed(b, b.hotel));
  }
  return b.hotel;
}
export function roomCount(h: HotelState): number { return h.rooms.standard + h.rooms.deluxe + h.rooms.suite; }
export function hotelStaffNeed(b: Business, h: HotelState): number {
  return Math.round(roomCount(h) * b.branches * HOTEL_STAFFING[h.tier] + h.amenities.reduce((t, a) => t + (AMENITY_BY_ID[a]?.staff ?? 0), 0) * b.branches);
}
function starsOf(b: Business, h: HotelState): number {
  const base = { budget: 2, mid: 3, luxury: 4 }[h.tier];
  const am = h.amenities.reduce((t, a) => t + (AMENITY_BY_ID[a]?.stars ?? 0), 0);
  const suites = Math.min(0.4, h.rooms.suite / Math.max(1, roomCount(h)) * 4);
  return Math.max(1, Math.min(5, Math.round(base + am * 0.6 + suites + (b.quality - 55) / 40 + (h.housekeeping === 'immaculate' ? 0.3 : h.housekeeping === 'basic' ? -0.4 : 0))));
}

function hotelYear(s: GameState, b: Business, isPlayer: boolean) {
  const h = hotelOf(s, b)!;
  const rng = R(s);
  const owner = ownerOf(s, b);
  const news: string[] = [];
  const econ = { boom: 1.12, growth: 1, slowdown: 0.92, recession: 0.75 }[s.econ.phase];
  const need = hotelStaffNeed(b, h);
  const staffing = clamp(b.staff / Math.max(1, need), 0.3, 1.2);
  // guest reviews follow service, cleanliness and what you charge for it
  const clean = { basic: -4, standard: 0, immaculate: 4 }[h.housekeeping];
  const target = 20 + b.quality * 0.18 + b.morale * 0.08 + clean + (staffing - 1) * 20 - (h.tier === 'luxury' && b.quality < 60 ? 6 : 0);
  h.reviews = Math.round(clamp(h.reviews + (target - h.reviews) * 0.4 + rng.normal(0, 1.5), 10, 50));
  h.stars = starsOf(b, h);
  // occupancy: demand against the rooms you have
  const rooms = roomCount(h) * b.branches;
  const draw = h.amenities.reduce((t, a) => t + (AMENITY_BY_ID[a]?.draw ?? 0), 0);
  const tierPull = { budget: 0.78, mid: 0.7, luxury: 0.62 }[h.tier] * (b.priceLevel === 0.85 ? 1.12 : b.priceLevel === 1.2 ? 0.86 : 1);
  const occ = clamp(tierPull * econ * (0.55 + h.reviews / 50 * 0.55) * (0.85 + b.reputation / 250) * (1 + draw) * (1 + b.marketing * 0.04) * rng.float(0.9, 1.08), 0.12, 0.96);
  h.occupancy = Math.round(occ * 100);
  const rate = usd(s, b, HOTEL_RATE[h.tier]) * b.priceLevel * (0.85 + h.stars * 0.05);
  const nightsSold = (k: RoomKind) => h.rooms[k] * b.branches * 365 * occ;
  const roomsRev = (Object.keys(ROOM_KINDS) as RoomKind[]).reduce((t, k) => t + nightsSold(k) * rate * ROOM_KINDS[k].mult, 0);
  const extras = h.amenities.reduce((t, a) => t + (AMENITY_BY_ID[a]?.extra ?? 0), 0);
  const revenue = Math.round(roomsRev * (1 + extras) * Math.min(1, staffing + 0.1));
  h.guests = Math.round(rooms * 365 * occ / 2.1);
  const cost = usd(s, b, rooms * (h.tier === 'luxury' ? 9000 : h.tier === 'mid' ? 5500 : 3500) + h.amenities.reduce((t, a) => t + (AMENITY_BY_ID[a]?.upkeep ?? 0), 0) * b.branches + rooms * { basic: 300, standard: 800, immaculate: 1800 }[h.housekeeping]);
  // what happens in hotels
  const roll = rng.next();
  if (roll < 0.05) { b.reputation = Math.round(clamp(b.reputation + 10)); news.push(`A famous actor stayed at ${b.name} and posted about it. Bookings soared.`); }
  else if (roll < 0.09 && h.housekeeping === 'basic') { b.reputation = Math.round(clamp(b.reputation - 12)); h.reviews = Math.max(10, h.reviews - 6); news.push(`Bed bugs at ${b.name}. The photos were everywhere.`); }
  else if (roll < 0.12 && h.amenities.includes('conference')) { const extra = Math.round(revenue * 0.06); b.cash += extra; news.push(`A big industry conference booked out ${b.name} for a week.`); }
  else if (roll < 0.15 && occ > 0.9) { b.reputation = Math.round(clamp(b.reputation - 5)); news.push(`${b.name} overbooked on a holiday weekend and turned guests away at midnight.`); }
  if (isPlayer) for (const n of news) log(s, n, /bugs|overbooked/.test(n) ? 'bad' : 'good');
  void owner;
  return { boost: 1, cost, news, revenue, staffNeed: need };
}

// ------------------------------------------------------------ airlines
export function airlineOf(s: GameState, b: Business): AirlineState | undefined {
  if (special(b) !== 'airline') return undefined;
  if (!b.airline) {
    const o = ownerOf(s, b);
    const types = AIRCRAFT.filter((a) => s.year >= a.from && (!a.to || s.year <= a.to) && !a.long).sort((a, c) => c.seats - a.seats);
    const start = types[0] ?? AIRCRAFT_BY_ID.a320!;
    b.airline = { hub: { country: o?.country ?? 'us', city: o?.city ?? 'Capital' }, fleet: [{ id: newId(s, 'ac'), type: start.id, since: s.year }, { id: newId(s, 'ac'), type: start.id, since: s.year }], routes: [], fare: 'lowcost', maint: 'standard', safety: 80, incidents: 0, pax: 0, onTime: 85 };
    b.staff = Math.max(b.staff, airlineStaffNeed(b.airline));
  }
  return b.airline;
}
export function airlineStaffNeed(a: AirlineState): number { return Math.round(a.fleet.reduce((n, pl) => n + (AIRCRAFT_BY_ID[pl.type]?.seats ?? 150) * 0.35, 0) + 20); }
/** Before deregulation (1978) flying was a luxury: fares and costs were far higher, and far fewer people flew. */
const eraFare = (s: GameState) => (s.year < 1978 ? 1.8 : s.year < 2000 ? 1.3 : 1);
const eraDemand = (s: GameState) => (s.year < 1960 ? 0.25 : s.year < 1978 ? 0.45 : s.year < 2000 ? 0.75 : 1);
export function aircraftAvailable(s: GameState) { return AIRCRAFT.filter((a) => s.year >= a.from && (!a.to || s.year <= a.to)); }
export function routeKm(a: AirlineState, country: string, city: string): number { return Math.round(distanceKm(cityLL(a.hub.country, a.hub.city), cityLL(country, city))); }
/** Flights a day one aircraft can fly on a route of this length (there and back counts as one). */
export function flightsPerDay(km: number): number { return km < 800 ? 4 : km < 1800 ? 3 : km < 3500 ? 2 : 1; }
/** Schedulers set frequency to fill planes: as many daily return flights as demand justifies, up to what the aircraft can fly. */
export function scheduleFlights(km: number, seats: number, demand: number): number {
  return Math.max(1, Math.min(flightsPerDay(km), Math.round(demand / (seats * 730 * 0.82))));
}
function citySize(country: string, city: string): number {
  const c = COUNTRY_BY_ID[country];
  if (!c) return 0.5;
  const i = c.cities.indexOf(city);
  return (i <= 0 ? 1 : i === 1 ? 0.75 : 0.55) * (['us', 'cn', 'gb', 'de', 'fr', 'jp', 'in', 'ae', 'sg'].includes(country) ? 1.3 : 1);
}
/** Passengers a year who would fly this city pair. */
function routeDemand(s: GameState, b: Business, a: AirlineState, country: string, city: string, km: number): number {
  const dist = km < 300 ? 0.3 : km < 1500 ? 1 : km < 4000 ? 0.85 : km < 9000 ? 0.6 : 0.45;
  const intl = country !== a.hub.country ? 1.1 : 1;
  const econ = { boom: 1.1, growth: 1, slowdown: 0.92, recession: 0.78 }[s.econ.phase];
  const pandemic = s.year === 2020 ? 0.3 : s.year === 2021 ? 0.55 : 1;
  return Math.round(150000 * eraDemand(s) * citySize(a.hub.country, a.hub.city) * citySize(country, city) * dist * intl * econ * pandemic * (0.6 + b.reputation / 125) * (a.alliance ? 1.12 : 1));
}
export function fareFor(s: GameState, b: Business, a: AirlineState, km: number): number {
  return usd(s, b, (a.fare === 'lowcost' ? 35 + km * 0.07 : 60 + km * 0.11) * b.priceLevel * eraFare(s));
}
/** The best destinations you could open next, for the route planner. */
export function routeIdeas(s: GameState, b: Business, a: AirlineState, n = 10): { country: string; city: string; km: number; demand: number }[] {
  const flown = new Set(a.routes.map((r) => `${r.country}|${r.city}`));
  const maxRange = Math.max(0, ...a.fleet.map((pl) => AIRCRAFT_BY_ID[pl.type]?.range ?? 0));
  const out: { country: string; city: string; km: number; demand: number }[] = [];
  for (const c of COUNTRIES) for (const city of c.cities.slice(0, 3)) {
    if (c.id === a.hub.country && city === a.hub.city) continue;
    if (flown.has(`${c.id}|${city}`)) continue;
    const km = routeKm(a, c.id, city);
    if (km < 150 || km > maxRange) continue;
    out.push({ country: c.id, city, km, demand: routeDemand(s, b, a, c.id, city, km) });
  }
  return out.sort((x, y) => y.demand - x.demand).slice(0, n);
}
function idlePlaneFor(a: AirlineState, km: number) {
  const used = new Set(a.routes.map((r) => r.plane));
  return a.fleet.filter((pl) => !used.has(pl.id) && (AIRCRAFT_BY_ID[pl.type]?.range ?? 0) >= km).sort((x, y) => (AIRCRAFT_BY_ID[x.type]!.seats - AIRCRAFT_BY_ID[y.type]!.seats))[0];
}

function airlineYear(s: GameState, b: Business, isPlayer: boolean) {
  const a = airlineOf(s, b)!;
  const rng = R(s);
  const news: string[] = [];
  const need = airlineStaffNeed(a);
  const crewed = clamp(b.staff / Math.max(1, need), 0.2, 1);
  const fuelIdx = { boom: 1.2, growth: 1, slowdown: 0.9, recession: 0.75 }[s.econ.phase] * rng.float(0.85, 1.2);
  // strikes
  let strike = 1;
  if (b.wageLevel < 1 && rng.chance(0.25) || rng.chance(0.04)) { strike = 0.85; b.reputation = Math.round(clamp(b.reputation - 6)); news.push(`${b.name}’s ${rng.pick(['pilots', 'cabin crew', 'baggage handlers'])} went on strike for a week. Thousands of flights were cancelled.`); }
  let revenue = 0;
  let cost = 0;
  let pax = 0;
  for (const r of a.routes) {
    const pl = a.fleet.find((x) => x.id === r.plane);
    const t = pl ? AIRCRAFT_BY_ID[pl.type] : undefined;
    if (!pl || !t) { r.pax = 0; r.load = 0; continue; }
    const fare = fareFor(s, b, a, r.km);
    const elastic = a.fare === 'lowcost' ? 1.2 : 0.85;
    const expected = routeDemand(s, b, a, r.country, r.city, r.km) * elastic / (b.priceLevel === 1.2 ? 1.15 : b.priceLevel === 0.85 ? 0.88 : 1);
    const demand = expected * rng.float(0.85, 1.12);
    r.flights = scheduleFlights(r.km, t.seats, expected);
    const seats = t.seats * r.flights * 2 * 365 * crewed * strike;
    r.pax = Math.round(Math.min(seats * 0.93, demand));
    r.load = seats > 0 ? Math.round(r.pax / seats * 100) : 0;
    revenue += r.pax * fare * (a.fare === 'full' ? 1.1 : 1.15); // ancillaries on low-cost, premium cabins on full-service
    pax += r.pax;
    const flightsYear = r.flights * 2 * 365 * crewed * strike;
    const ask = flightsYear * r.km * t.seats;
    cost += usd(s, b, ask * 0.016 * t.burn * fuelIdx); // fuel
    cost += usd(s, b, ask * (a.fare === 'lowcost' ? 0.017 : 0.026) * eraFare(s)); // handling, catering, sales, crew hotels, overheads
    cost += usd(s, b, flightsYear * (150 + t.seats * (8 + r.km * 0.004) * (r.country === a.hub.country ? 1 : 1.5))); // landing, passenger and navigation charges
  }
  // leases, maintenance, loyalty and lounges
  cost += a.fleet.reduce((t, pl) => t + usd(s, b, AIRCRAFT_BY_ID[pl.type]?.lease ?? 0), 0);
  cost += a.fleet.reduce((t, pl) => t + usd(s, b, (AIRCRAFT_BY_ID[pl.type]?.lease ?? 0) * { minimum: 0.12, standard: 0.25, gold: 0.45 }[a.maint]), 0);
  if (a.alliance) cost += usd(s, b, 1500000);
  // safety
  a.safety = Math.round(clamp(a.safety + ({ minimum: 55, standard: 80, gold: 95 }[a.maint] - a.safety) * 0.4 + rng.normal(0, 2)));
  a.onTime = Math.round(clamp(60 + crewed * 25 + (a.maint === 'gold' ? 6 : a.maint === 'minimum' ? -6 : 0) + rng.normal(0, 4)));
  if (a.fleet.length && rng.chance(0.03 + (100 - a.safety) / 400)) {
    a.incidents += 1;
    const serious = a.safety < 60 && rng.chance(0.4);
    const fine = usd(s, b, serious ? 8000000 : 1500000);
    b.cash -= fine;
    b.reputation = Math.round(clamp(b.reputation - (serious ? 25 : 10)));
    news.push(serious ? `Regulators grounded part of ${b.name}’s fleet after an emergency landing with injuries; investigators blamed skipped maintenance. Fine: ${money(s, fine)}.` : `A ${b.name} flight made an emergency landing after an engine warning. Nobody was hurt. Inspection costs: ${money(s, fine)}.`);
  }
  if (a.onTime >= 85 && rng.chance(0.15)) { b.reputation = Math.round(clamp(b.reputation + 6)); news.push(`${b.name} was named one of the most punctual airlines of the year.`); }
  a.pax = pax;
  if (isPlayer) for (const n of news) log(s, n, /strike|grounded|emergency/.test(n) ? 'bad' : 'good');
  return { boost: 1, cost: Math.round(cost), news, revenue: Math.round(revenue), staffNeed: need };
}

/** The year at a hotel or airline (called from the business year). */
export function opsYear(s: GameState, b: Business, isPlayer: boolean): { boost: number; cost: number; news: string[]; revenue?: number; staffNeed?: number } | undefined {
  const sp = special(b);
  if (sp === 'hotel') return hotelYear(s, b, isPlayer);
  if (sp === 'airline') return airlineYear(s, b, isPlayer);
  return undefined;
}

// ------------------------------------------------------------ decisions
export interface OpsAction { id: string; label: string; group: string; detail?: string; locked?: string; hint?: string }

export function opsActions(s: GameState, p: Person, b: Business): OpsAction[] {
  const out: OpsAction[] = [];
  if (b.closed || b.ownerId !== p.id) return out;
  const fund = (c: number) => (b.cash + p.cash < c ? `Costs ${money(s, c)} — not enough in the business or your own account.` : undefined);
  const once = (k: string) => (useCount(s, `ops:${b.id}:${k}`) ? 'Already done this year.' : undefined);
  const h = hotelOf(s, b);
  if (h) {
    const G = 'Run the hotel';
    for (const t of ['budget', 'mid', 'luxury'] as HotelTier[]) out.push({ id: `h_tier:${t}`, label: `Reposition as ${HOTEL_TIER_NAME[t].toLowerCase()} (${money(s, usd(s, b, HOTEL_RATE[t]))} a night)`, group: G, ...(h.tier === t ? { locked: 'Current positioning.' } : once('tier') ? { locked: once('tier')! } : t === 'luxury' && h.stars < 3 ? { locked: 'Luxury guests expect at least three stars first.' } : {}) });
    for (const k of ['basic', 'standard', 'immaculate'] as const) out.push({ id: `h_clean:${k}`, label: `Housekeeping: ${k}`, group: G, ...(h.housekeeping === k ? { locked: 'Current standard.' } : {}) });
    for (const k of Object.keys(ROOM_KINDS) as RoomKind[]) {
      const c = usd(s, b, ROOM_KINDS[k].build * (k === 'standard' ? 10 : k === 'deluxe' ? 5 : 2));
      out.push({ id: `h_build:${k}`, label: `Add ${k === 'standard' ? 10 : k === 'deluxe' ? 5 : 2} ${ROOM_KINDS[k].name.toLowerCase()}`, group: 'Rooms', detail: money(s, c), ...(fund(c) ? { locked: fund(c)! } : once('build') ? { locked: 'One building project a year.' } : roomCount(h) >= 400 ? { locked: 'The site is full.' } : {}) });
    }
    for (const am of AMENITIES) {
      if (h.amenities.includes(am.id)) continue;
      const c = usd(s, b, am.cost);
      out.push({ id: `h_amenity:${am.id}`, label: `Open a ${am.name.toLowerCase()}`, group: 'Amenities', detail: `${money(s, c)} · ${money(s, usd(s, b, am.upkeep))}/yr`, ...(fund(c) ? { locked: fund(c)! } : once('amenity') ? { locked: 'One new amenity a year.' } : {}) });
    }
    out.push({ id: 'v_day', label: s.shift?.kind === 'venue' ? 'Continue your day at the hotel' : 'Work a day at the hotel', group: G });
  }
  const a = airlineOf(s, b);
  if (a) {
    const G = 'Run the airline';
    for (const f of ['lowcost', 'full'] as const) out.push({ id: `a_fare:${f}`, label: `${FARE_NAME[f]} model`, group: G, ...(a.fare === f ? { locked: 'Current model.' } : once('fare') ? { locked: once('fare')! } : {}), hint: f === 'lowcost' ? 'Cheap seats, fees for everything, more passengers.' : 'Meals, lounges, business class — higher fares, fewer passengers.' });
    for (const m of ['minimum', 'standard', 'gold'] as const) out.push({ id: `a_maint:${m}`, label: `Maintenance: ${MAINT_NAME[m].toLowerCase()}`, group: G, ...(a.maint === m ? { locked: 'Current standard.' } : {}), hint: m === 'minimum' ? 'Cheaper. Safety will slip.' : m === 'gold' ? 'Expensive. Planes almost never break.' : undefined });
    if (!a.alliance) out.push({ id: 'a_alliance', label: `Join the ${ALLIANCES[0]} alliance`, group: G, ...(a.routes.length < 5 ? { locked: 'Alliances want an airline with at least five routes.' } : b.reputation < 50 ? { locked: 'Your reputation isn’t good enough yet (50).' } : {}), hint: 'Codeshares bring passengers; the membership costs money.' });
    out.push({ id: 'v_day', label: s.shift?.kind === 'venue' ? 'Continue your day at the airline' : 'Work a day at the airline', group: G });
    for (const t of aircraftAvailable(s)) {
      const c = usd(s, b, t.lease * 0.5);
      out.push({ id: `a_lease:${t.id}`, label: `Lease a ${t.name} (${t.seats} seats, ${t.range.toLocaleString('en-GB')} km)`, group: 'Fleet', detail: `${money(s, c)} deposit · ${money(s, usd(s, b, t.lease))}/yr`, ...(fund(c) ? { locked: fund(c)! } : a.fleet.length >= 60 ? { locked: 'Your slots and hangars are full.' } : {}) });
    }
    for (const pl of a.fleet) { const t = AIRCRAFT_BY_ID[pl.type]; const flying = a.routes.some((r) => r.plane === pl.id); out.push({ id: `a_return:${pl.id}`, label: `Return the ${t?.name ?? 'aircraft'} leased in ${pl.since}`, group: 'Fleet', ...(flying ? { locked: 'It is flying a route — close the route first.' } : {}) }); }
    for (const idea of routeIdeas(s, b, a, 10)) {
      const pl = idlePlaneFor(a, idea.km);
      const cn = COUNTRY_BY_ID[idea.country]?.name ?? idea.country;
      const t = pl ? AIRCRAFT_BY_ID[pl.type] : undefined;
      const want = idea.demand * (a.fare === 'lowcost' ? 1.2 : 0.85);
      const est = t ? Math.min(93, Math.round(want / (t.seats * 730 * scheduleFlights(idea.km, t.seats, want)) * 100)) : 0;
      out.push({ id: `a_route:${idea.country}:${idea.city}`, label: `${a.hub.city} – ${idea.city}${idea.country !== a.hub.country ? `, ${cn}` : ''}`, group: 'Open a route', detail: `${idea.km.toLocaleString('en-GB')} km · ~${Math.round(want / 1000)}k passengers a year${t ? ` · ${est}% full on your ${t.name}` : ''}`, ...(!pl ? { locked: 'No spare aircraft with the range — lease one first.' } : {}) });
    }
    for (const r of a.routes) out.push({ id: `a_close:${r.id}`, label: `Close ${a.hub.city} – ${r.city}`, group: 'Your routes', detail: `${r.load}% full · ${Math.round(r.pax / 1000)}k passengers` });
  }
  return out;
}

export function opsAct(s: GameState, p: Person, b: Business, id: string): string {
  const act = opsActions(s, p, b).find((x) => x.id === id);
  if (!act) return 'Not available.';
  if (act.locked) return act.locked;
  const spend = (c: number, what: string) => { const fromBiz = Math.min(Math.max(0, b.cash), c); b.cash -= fromBiz; if (c - fromBiz > 0) pay(s, p, -(c - fromBiz), 'Business', `${what} — ${b.name}`); };
  const parts = id.split(':');
  const verb = parts[0]!;
  const arg = parts[1];
  const done = (k: string) => use(s, `ops:${b.id}:${k}`);
  const h = b.hotel; const a = b.airline;
  switch (verb) {
    case 'h_tier': done('tier'); h!.tier = arg as HotelTier; return `${b.name} is now a ${HOTEL_TIER_NAME[h!.tier].toLowerCase()} hotel. New brochures, new prices, new guests.`;
    case 'h_clean': h!.housekeeping = arg as HotelState['housekeeping']; return arg === 'basic' ? 'Fewer cleaners, cheaper towels. Guests may notice.' : arg === 'immaculate' ? 'Turndown service, fresh flowers, spotless bathrooms.' : 'Back to standard housekeeping.';
    case 'h_build': {
      const k = arg as RoomKind; const n = k === 'standard' ? 10 : k === 'deluxe' ? 5 : 2;
      const c = usd(s, b, ROOM_KINDS[k].build * n);
      spend(c, 'New rooms'); done('build'); h!.rooms[k] += n; b.invested += c; b.staff = Math.max(b.staff, hotelStaffNeed(b, h!));
      return `Builders, dust and noise for a season — and ${n} new ${ROOM_KINDS[k].name.toLowerCase()}.`;
    }
    case 'h_amenity': { const am = AMENITY_BY_ID[arg!]!; const c = usd(s, b, am.cost); spend(c, am.name); done('amenity'); h!.amenities.push(am.id); b.invested += c; b.staff = Math.max(b.staff, hotelStaffNeed(b, h!)); h!.stars = starsOf(b, h!); log(s, `${b.name} opened a ${am.name.toLowerCase()}.`, 'good'); return `The ${am.name.toLowerCase()} is open.`; }
    case 'a_fare': done('fare'); a!.fare = arg as AirlineState['fare']; return a!.fare === 'lowcost' ? 'Seats squeezed closer, a fee for bags, a fee for seats, a fee for breathing. Fares down, passengers up.' : 'Hot meals, free bags, a lounge at the hub and a business cabin.';
    case 'a_maint': a!.maint = arg as AirlineState['maint']; return arg === 'minimum' ? 'The accountants are delighted. The engineers are not.' : arg === 'gold' ? 'Every part replaced before it is due.' : 'Standard maintenance schedules.';
    case 'a_alliance': a!.alliance = ALLIANCES[0]; b.reputation = Math.round(clamp(b.reputation + 4)); log(s, `${b.name} joined the ${a!.alliance} alliance.`, 'good'); return `Codeshares, shared lounges and status for your frequent flyers. Welcome to ${a!.alliance}.`;
    case 'a_lease': { const t = AIRCRAFT_BY_ID[arg!]!; spend(usd(s, b, t.lease * 0.5), `${t.name} lease deposit`); a!.fleet.push({ id: newId(s, 'ac'), type: t.id, since: s.year }); b.staff = Math.max(b.staff, airlineStaffNeed(a!)); return `A ${t.name} in your livery rolled out of the paint shop. Open a route for it.`; }
    case 'a_return': { const pl = a!.fleet.find((x) => x.id === arg)!; a!.fleet = a!.fleet.filter((x) => x !== pl); return `The ${AIRCRAFT_BY_ID[pl.type]?.name ?? 'aircraft'} went back to the leasing company.`; }
    case 'a_route': {
      const country = arg!; const city = parts[2]!;
      const km = routeKm(a!, country, city);
      const pl = idlePlaneFor(a!, km)!;
      const t = AIRCRAFT_BY_ID[pl.type]!;
      const r: AirlineRoute = { id: newId(s, 'rt'), country, city, km, plane: pl.id, flights: scheduleFlights(km, t.seats, routeDemand(s, b, a!, country, city, km) * (a!.fare === 'lowcost' ? 1.2 : 0.85)), pax: 0, load: 0 };
      a!.routes.push(r);
      log(s, `${b.name} opened a new route: ${a!.hub.city} to ${city}.`, 'good');
      return `Inaugural flight: ${a!.hub.city} to ${city}, ${km.toLocaleString('en-GB')} km, ${r.flights} return flight${r.flights > 1 ? 's' : ''} a day on your ${AIRCRAFT_BY_ID[pl.type]?.name}. A water-cannon salute on arrival.`;
    }
    case 'a_close': { const r = a!.routes.find((x) => x.id === arg)!; a!.routes = a!.routes.filter((x) => x !== r); return `The last flight to ${r.city} has landed. The aircraft is free for another route.`; }
  }
  return 'Nothing happened.';
}

/** Facts for the business screen. */
export function opsSummary(s: GameState, b: Business): string[] {
  const h = hotelOf(s, b);
  if (h) return [`${'★'.repeat(h.stars)}${'☆'.repeat(5 - h.stars)}`, `${roomCount(h) * b.branches} rooms`, `${(h.reviews / 10).toFixed(1)}/5 reviews`, `${h.occupancy}% occupancy`, `${HOTEL_TIER_NAME[h.tier]}`, `housekeeping ${h.housekeeping}`, `staff ${b.staff}/${hotelStaffNeed(b, h)} needed`];
  const a = airlineOf(s, b);
  if (a) return [`${a.fleet.length} aircraft`, `${a.routes.length} routes from ${a.hub.city}`, `${Math.round(a.pax / 1000).toLocaleString('en-GB')}k passengers last year`, `${a.onTime}% on time`, `safety ${a.safety}/100`, `crew ${b.staff}/${airlineStaffNeed(a)} needed`, `${FARE_NAME[a.fare]}`, ...(a.alliance ? [a.alliance] : [])];
  return [];
}
