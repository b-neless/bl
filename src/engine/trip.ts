// A trip, day by day. You arrive in a real city with real districts and sights
// (src/content/cityguides.ts) and choose how to spend each day and evening:
// museums, landmarks, beaches, markets, shows, a day trip, or a lie-in. The
// weather, the crowds, who you're with, what's open that year and whether
// you've been before all change how it goes. What you buy comes home with you.
import { clamp } from './rng.js';
import type { GameState, Person, ActiveTrip } from './types.js';
import { R, ageOf, log, stat, ext, pay, money, feel, use, counter, relate } from './core.js';
import { country } from '../content/world.js';
import { weatherOn, type Weather } from './weather.js';
import { makeNPC } from './people.js';
import { spawn } from './items.js';
import { itemDef } from '../content/items.js';
import { itemAllowed } from './tech.js';
import { isRomantic } from './relationships.js';
import { quote, abroad, companions, leaveLeft, STAYS, type TripPlan } from './travel.js';
import { guideFor, KIND, type Sight, type CityGuide, type District } from '../content/cityguides.js';
import { substancesOn } from './content.js';

const doyOf = (s: GameState) => Math.max(1, Math.min(365, s.doy ?? 180));
export const tripDoy = (s: GameState, t: ActiveTrip) => ((doyOf(s) + t.day - 2) % 365) + 1;
export function tripWeather(s: GameState, t: ActiveTrip): Weather { return weatherOn(s, t.plan.country, s.year, tripDoy(s, t)); }
/** A sight's name inside a sentence: "the main square", without "(day trip)". */
export const inline = (name: string) => name.replace(/ \(day trip[^)]*\)/, '').replace(/^(The|A|An) /, (m) => m.toLowerCase());
const people = (t: ActiveTrip) => (t.plan.who === 'friends' ? 1 : 1 + t.crew.length);

/** Sights that exist in this year (built, not yet demolished, not closed for repairs). */
export function sightOpen(s: GameState, x: Sight): string | undefined {
  if (x.from && s.year < x.from) return `Not built yet (opens ${x.from}).`;
  if (x.to && s.year > x.to) return 'Gone.';
  if (x.shut && s.year >= x.shut[0] && s.year <= x.shut[1]) return `Closed for restoration until ${x.shut[1] + 1}.`;
  return undefined;
}
export function cityGuide(s: GameState, countryId: string, city: string): CityGuide {
  const gd = guideFor(countryId, city);
  return { ...gd, sights: gd.sights.filter((x) => !(x.from && s.year < x.from) && !(x.to && s.year > x.to)) };
}
function inSeason(doy: number, x: Sight): boolean {
  if (!x.season) return true;
  const [a, b] = x.season;
  return a <= b ? doy >= a && doy <= b : doy >= a || doy <= b;
}
/** Evening-only (shows, nightlife, night safaris, temples by night)? */
export const eveningOnly = (x: Sight) => KIND[x.kind].evening === 'only' || !!x.eve;

/** Why you can't go there right now (or undefined). */
export function sightLock(s: GameState, p: Person, t: ActiveTrip, x: Sight): string | undefined {
  const shut = sightOpen(s, x);
  if (shut) return shut;
  if (x.season && !inSeason(tripDoy(s, t), x)) return `Not on now — ${x.season[2]}.`;
  if (t.day > t.days) return 'Time to go home.';
  const k = KIND[x.kind];
  if (t.slot === 'day' && eveningOnly(x)) return 'This happens in the evening.';
  if (t.slot === 'evening' && x.day) return 'A day trip needs the whole day.';
  if (t.slot === 'evening' && !eveningOnly(x) && k.evening !== true) return 'Closed in the evening.';
  if (x.kind === 'nightlife' && ageOf(s, p) < 18) return 'You’re too young.';
  if (t.plan.who === 'family' && x.kind === 'nightlife') return 'Not with the children.';
  const wx = tripWeather(s, t);
  if (wx.sky === 'storm' && (x.kind === 'boat' || x.kind === 'hike' || x.kind === 'safari')) return 'Cancelled — there’s a storm.';
  const fee = abroad(s, p, t.plan.country, x.fee * people(t));
  if (fee > p.cash) return `Costs ${money(s, fee)}.`;
  return undefined;
}
export const sightFee = (s: GameState, p: Person, t: ActiveTrip, x: Sight) => abroad(s, p, t.plan.country, x.fee * people(t));

// ------------------------------------------------------------ arriving
/** Book and arrive: pays for travel and lodging, checks the border, opens the trip. */
export function startTrip(s: GameState, p: Person, plan: TripPlan): string {
  if (s.trip) return 'You’re already away.';
  const q = quote(s, p, plan);
  if (q.lock) return q.lock;
  const rng = R(s);
  const dest = country(plan.country);
  const abroadTrip = plan.country !== p.country;
  if (abroadTrip && ['us', 'ca', 'au', 'nz', 'jp'].includes(plan.country) && p.justice.record.some((r) => /custody/.test(r.outcome)) && rng.chance(0.5)) {
    const fare = Math.round(q.travel / 2);
    pay(s, p, -fare, 'Travel', `Flight to ${dest.name} (refused entry)`);
    use(s, 'trip');
    log(s, `Border officers in ${dest.name} refused me entry because of my criminal record. I flew straight home.`, 'bad');
    return `Refused entry at the border because of my record. The flight there was wasted (${money(s, fare)}).`;
  }
  use(s, 'trip');
  // travel, lodging and meals are paid up front; sights, shows and shopping as you go
  pay(s, p, -q.total, 'Travel', `Trip to ${plan.city}, ${dest.name}`);
  const days = plan.nights + 1;
  if (leaveLeft(s, p) < days && p.job) { p.job.perf = Math.round(clamp(p.job.perf - 6)); log(s, 'I took unpaid leave for my trip. My manager wasn’t pleased.', 'bad'); }
  for (let i = 0; i < days; i++) use(s, 'leave');
  const visited = (p.visited ??= {});
  const first = !visited[plan.country];
  const v = (visited[plan.country] ??= { first: s.year, trips: 0, cities: [] });
  const newCity = !v.cities.includes(plan.city);
  v.trips += 1;
  if (newCity) v.cities.push(plan.city);
  counter(s, 'trips');
  if (first && abroadTrip) counter(s, 'countriesVisited');
  const gd = cityGuide(s, plan.country, plan.city);
  const want = plan.stay === 'hostel' ? ['night', 'arty'] : plan.stay === 'luxury' ? ['posh', 'water', 'beach'] : ['centre', 'old'];
  const base = (gd.districts.find((d) => want.includes(d.kind)) ?? gd.districts[0]!).id;
  const crew = companions(s, p, plan.who).map((o) => o.id);
  s.trip = { plan, day: 1, days, slot: 'day', base, seen: [], highlights: [], joy: 0, first, newCity, crew, tz: q.tz, hours: q.hours, notes: [], bought: 0 };
  const notes: string[] = [];
  if (plan.mode !== 'car' && rng.chance(0.06)) { notes.push('The airline lost my luggage for three days.'); s.trip.joy -= 4; }
  if (plan.mode === 'flight' && rng.chance(0.04)) { notes.push('They upgraded me to business class!'); s.trip.joy += 3; }
  s.trip.notes.push(...notes);
  const wx = tripWeather(s, s.trip);
  const where = gd.districts.find((d) => d.id === base)!;
  return `I arrived in ${plan.city}${first && abroadTrip ? ` — my first time in ${dest.name}` : ''} after ${q.hours} hours. ${STAYS[plan.stay as keyof typeof STAYS]?.label ?? 'Hotel'} in ${where.name}. ${wx.emoji} ${wx.label}, ${wx.temp}°C.${q.tz >= 5 ? ` ${q.tz} hours of jet lag.` : ''} ${notes.join(' ')}`.trim();
}

// ------------------------------------------------------------ the days
function advance(s: GameState, t: ActiveTrip, both = false): void {
  t.here = undefined;
  if (t.slot === 'day' && !both) { t.slot = 'evening'; return; }
  t.slot = 'day'; t.day += 1; t.hangover = false;
}
function remember(p: Person, t: ActiveTrip, x: Sight): boolean {
  const v = p.visited?.[t.plan.country];
  if (!v) return false;
  const before = (v.sights ??= []).includes(x.id);
  if (!before) v.sights.push(x.id);
  if (!t.seen.includes(x.id)) t.seen.push(x.id);
  return before;
}
const outdoorF = (wx: Weather, kind: string) => {
  if (kind === 'beach') return wx.sky === 'heatwave' ? 1.3 : wx.sky === 'sunny' ? 1.2 : wx.sky === 'rain' ? 0.35 : wx.sky === 'storm' ? 0.2 : wx.sky === 'snow' ? 0.2 : 0.8;
  return wx.sky === 'sunny' ? 1.15 : wx.sky === 'rain' ? 0.6 : wx.sky === 'storm' ? 0.35 : wx.sky === 'snow' ? 0.8 : wx.sky === 'heatwave' ? 0.8 : 1;
};

/** Spend this part of the day at a sight. */
export function visitSight(s: GameState, p: Person, sightId: string): string {
  const t = s.trip;
  if (!t) return 'You’re not travelling.';
  const gd = cityGuide(s, t.plan.country, t.plan.city);
  const x = gd.sights.find((y) => y.id === sightId);
  if (!x) return 'Not here.';
  const lock = sightLock(s, p, t, x);
  if (lock) return lock;
  const rng = R(s);
  const k = KIND[x.kind];
  const fee = sightFee(s, p, t, x);
  if (fee > 0) pay(s, p, -fee, 'Travel', `${x.name}, ${t.plan.city}`);
  const wx = tripWeather(s, t);
  const again = remember(p, t, x);
  const crew = t.crew.map((id) => s.people[id]).filter((o): o is Person => !!o);
  const partner = crew.find((o) => isRomantic(p.rels[o.id]?.kind ?? 'friend'));
  const lines: string[] = [];
  let f = rng.float(0.8, 1.2);
  if (k.outdoor) f *= outdoorF(wx, x.kind);
  if (again) f *= 0.6; else if ((x.fame ?? 1) >= 3) f *= 1.25;
  if (t.plan.who === 'family') f *= k.kids ?? 1;
  if (t.day === 1 && t.tz >= 5) { f *= 0.75; lines.push('Jet lag made everything feel slightly unreal.'); }
  if (t.hangover) { f *= 0.6; lines.push('My head was pounding.'); }
  if (x.wonder && !again) { f *= 1.3; counter(s, 'wondersSeen'); }
  // the queue
  if ((x.fame ?? 1) >= 3 && t.plan.stay !== 'luxury' && rng.chance(0.3)) { f *= 0.85; ext(p, 'stress', 2); lines.push('Two hours in the queue.'); }
  let joy = Math.max(0, k.joy * f);
  // sombre places are not fun; they matter
  if (x.somber) { joy = 2; stat(p, 'smarts', 1); stat(p, 'happiness', -2); lines.push('It stayed with me for a long time afterwards.'); }
  if (k.smarts && rng.chance(0.5)) stat(p, 'smarts', 1);
  if (k.fitness) ext(p, 'fitness', k.fitness);
  if (k.calm) ext(p, 'stress', -k.calm);
  if (k.health) stat(p, 'health', k.health);
  if (k.outdoor && (wx.sky === 'rain' || wx.sky === 'storm')) lines.push(wx.sky === 'storm' ? 'A storm blew through.' : 'It poured.');
  else if (k.outdoor && wx.sky === 'heatwave' && x.kind !== 'beach') { lines.push(`It was ${wx.temp}°C.`); stat(p, 'health', -1); }
  // what happened
  const crowd = (k.crowd ?? 0) + ((x.fame ?? 1) >= 3 ? 0.04 : 0);
  const roll = rng.next();
  if (roll < crowd * (t.plan.stay === 'luxury' ? 0.6 : 1)) {
    const c = Math.min(p.cash, abroad(s, p, t.plan.country, rng.int(30, 250)));
    if (c > 0) { pay(s, p, -c, 'Crime', `Pickpocketed at ${x.name}`); lines.push(`Someone picked my pocket (${money(s, c)}).`); joy *= 0.6; }
  } else if (x.kind === 'nightlife' && roll < 0.3 && ageOf(s, p) >= 18) {
    const a = ageOf(s, p);
    const o = makeNPC(s, { minAge: Math.max(18, a - 8), maxAge: a + 8, country: t.plan.country, city: t.plan.city });
    relate(s, p, o, 'friend', 'friend', rng.int(55, 80), rng.int(55, 80));
    feel(s, o, p, 0, 0, 0, { t: `we met at ${inline(x.name)} in ${t.plan.city}`, w: 4 });
    lines.push(`I got talking to ${o.first}, a local, and we swapped numbers.`);
    joy += 2;
  } else if (x.kind === 'nightlife' && roll < 0.42 && substancesOn(s)) {
    t.hangover = true; stat(p, 'health', -1);
    lines.push('I drank far too much.');
  } else if (x.kind === 'food' && x.fee <= 10 && roll < 0.06) {
    stat(p, 'health', -3); joy *= 0.5; lines.push('Something I ate disagreed with me.');
  } else if (x.kind === 'market' && roll < 0.2) {
    const c = Math.min(p.cash, abroad(s, p, t.plan.country, rng.int(10, 60)));
    if (c > 0) { pay(s, p, -c, 'Travel', `Overpaid at ${x.name}`); lines.push(`A very friendly man talked me into paying three times the price for something (${money(s, c)}).`); }
  } else if ((x.kind === 'park' || x.kind === 'beach' || x.kind === 'food') && roll < 0.12 && ageOf(s, p) >= 16) {
    const o = makeNPC(s, { minAge: 18, maxAge: 70, country: t.plan.country, city: t.plan.city });
    relate(s, p, o, 'friend', 'friend', rng.int(45, 70), rng.int(45, 70));
    lines.push(`A local called ${o.first} showed me around.`);
  } else if (x.kind === 'landmark' && (x.fame ?? 1) >= 2 && roll < 0.1) {
    lines.push('A stranger asked me to take their photo, then took a lovely one of me.');
    joy += 1;
  }
  // with the people you love
  for (const o of crew) feel(s, o, p, x.love && o === partner ? 3 : 1, 0, 0);
  if (x.love && partner && (t.slot === 'evening' || x.kind === 'viewpoint')) { feel(s, partner, p, 3, 1, 0, { t: `${inline(x.name)} together`, w: 6 }); lines.push(`${partner.first} took my hand.`); joy += 2; }
  joy = Math.round(joy * 10) / 10;
  t.joy += joy;
  t.highlights.push({ name: inline(x.name), joy });
  counter(s, 'sightsSeen');
  const slotWord = t.slot === 'day' ? 'the day' : 'the evening';
  advance(s, t, !!x.day);
  t.here = x.id; // its stalls stay open to you until you move on
  const verdict = joy >= 7 ? 'Unforgettable.' : joy >= 5 ? 'Wonderful.' : joy >= 3 ? 'Lovely.' : joy >= 1.5 ? 'It was fine.' : 'A bit of a let-down.';
  return `${k.emoji} I spent ${slotWord} at ${inline(x.name)}${again ? ' — again' : ''}. ${verdict} ${lines.join(' ')}`.trim();
}

/** Wander a district: free, and you never know. */
export function wander(s: GameState, p: Person, districtId: string): string {
  const t = s.trip;
  if (!t) return 'You’re not travelling.';
  if (t.day > t.days) return 'Time to go home.';
  const gd = cityGuide(s, t.plan.country, t.plan.city);
  const d = gd.districts.find((x) => x.id === districtId);
  if (!d) return 'Not here.';
  const rng = R(s);
  const wx = tripWeather(s, t);
  let joy = 3 * outdoorF(wx, 'walk') * rng.float(0.8, 1.2);
  const evening = t.slot === 'evening';
  const lines: Record<District['kind'], string[]> = {
    old: ['I found a courtyard café nobody seems to know about.', 'I got gloriously lost in the alleys.', 'An old man told me the history of every building on his street.'],
    centre: ['I sat in the square and watched the city go by.', 'I stumbled on a free concert.', 'I walked until my feet hurt.'],
    arty: ['Every wall had a mural on it.', 'I wandered into a gallery opening and drank their wine.', 'I found a second-hand bookshop with a cat asleep in the window.'],
    night: ['A street party broke out around me.', 'I bar-hopped with people I’d met an hour earlier.', 'I ate the best late-night snack of my life.'],
    posh: ['I window-shopped where I could never afford to buy.', 'I’m almost sure I saw a famous actor.', 'Every car was worth more than my home.'],
    water: ['The sunset over the water was ridiculous.', 'I watched the boats come in.', 'I sat by the water with an ice cream.'],
    beach: ['I walked along the sand at sunset.', 'I swam out further than I should have.', 'I fell asleep on the beach.'],
    green: ['I found a quiet bench under the trees.', 'I watched a game of chess in the park.', 'The birdsong was so loud.'],
    market: ['I haggled for fun and bought nothing.', 'I tasted everything I was offered.', 'The smells were overwhelming in the best way.'],
    business: ['Glass towers and office workers on their lunch.', 'I found a rooftop with a free view.', 'Not much to see, honestly.'],
  };
  const line = rng.pick(lines[d.kind] ?? lines.centre);
  const extra: string[] = [];
  if (rng.chance(0.12) && ageOf(s, p) >= 16) {
    const o = makeNPC(s, { minAge: 18, maxAge: 70, country: t.plan.country, city: t.plan.city });
    relate(s, p, o, 'friend', 'friend', rng.int(45, 70), rng.int(45, 70));
    extra.push(`I got chatting with ${o.first}.`);
    joy += 1;
  }
  if (d.kind === 'business') joy *= 0.6;
  ext(p, 'fitness', 1);
  t.base = d.id;
  t.joy += Math.round(joy * 10) / 10;
  advance(s, t);
  return `🚶 I wandered ${d.name}${evening ? ' in the evening' : ''}. ${line} ${extra.join(' ')}`.trim();
}

/** A lie-in, a nap, the hotel pool. */
export function restAtHotel(s: GameState, p: Person): string {
  const t = s.trip;
  if (!t) return 'You’re not travelling.';
  if (t.day > t.days) return 'Time to go home.';
  ext(p, 'stress', -4);
  stat(p, 'health', 1);
  t.joy += t.plan.stay === 'luxury' ? 3 : t.plan.stay === 'hostel' ? 0.5 : 1.5;
  t.hangover = false;
  const what = t.plan.stay === 'luxury' ? 'by the pool with a cocktail' : t.plan.stay === 'hostel' ? 'in my bunk, listening to someone snore' : 'in my room with the curtains closed';
  advance(s, t);
  return `🛏️ I took it easy ${what}.`;
}

/** Things you can buy at the place you've just been. */
export function goodsHere(s: GameState, p: Person): { sight: Sight; goods: { idx: number; name: string; cost: number; lock?: string }[] } | undefined {
  const t = s.trip;
  if (!t?.here) return undefined;
  const x = cityGuide(s, t.plan.country, t.plan.city).sights.find((y) => y.id === t.here);
  if (!x?.buy?.length) return undefined;
  const goods = x.buy.map((g, idx) => {
    const d = itemDef(g.item);
    const cost = abroad(s, p, t.plan.country, g.usd);
    const why = itemAllowed(s, d);
    return { idx, name: g.label ?? d.name, cost, ...(why ? { lock: 'Not sold yet.' } : cost > p.cash ? { lock: `Costs ${money(s, cost)}.` } : {}) };
  }).filter((g) => g.lock !== 'Not sold yet.');
  return goods.length ? { sight: x, goods } : undefined;
}
export function buyHere(s: GameState, p: Person, idx: number): string {
  const t = s.trip;
  const gh = goodsHere(s, p);
  const g = gh?.goods.find((x) => x.idx === idx);
  if (!t || !gh || !g) return 'Not for sale here.';
  if (g.lock) return g.lock;
  const good = gh.sight.buy![idx]!;
  const rng = R(s);
  pay(s, p, -g.cost, 'Shopping', `${g.name} — ${gh.sight.name}, ${t.plan.city}`);
  spawn(s, good.item, 1, p.id, 'p:' + p.id, { q: rng.int(45, 90), cond: 100, made: s.year, prov: `Bought at ${gh.sight.name}, ${t.plan.city}, ${country(t.plan.country).name}`, ...(good.label ? { label: good.label } : {}), ...(good.worth ? { worth: good.worth } : {}) });
  t.bought += 1;
  counter(s, 'travelBuys');
  return `I bought ${/^[aeiou]/i.test(g.name) ? 'an' : 'a'} ${g.name.charAt(0).toLowerCase() + g.name.slice(1)} for ${money(s, g.cost)}. It’s coming home with me.`;
}

// ------------------------------------------------------------ choosing for you, and going home
/** Fill the remaining days sensibly (used for "let the trip unfold" and by takeTrip). */
export function autoTrip(s: GameState, p: Person): void {
  const t = s.trip;
  if (!t) return;
  const rng = R(s);
  for (let guard = 0; guard < 80 && t.day <= t.days; guard++) {
    const gd = cityGuide(s, t.plan.country, t.plan.city);
    const wx = tripWeather(s, t);
    const opts = gd.sights.filter((x) => !sightLock(s, p, t, x) && !t.seen.includes(x.id)).map((x) => {
      const k = KIND[x.kind];
      let score = k.joy * (k.outdoor ? outdoorF(wx, x.kind) : 1) * (t.plan.who === 'family' ? k.kids ?? 1 : 1) * (1 + (x.fame ?? 1) * 0.15) * rng.float(0.7, 1.3);
      if (x.somber) score = 3.5;
      if (x.day && t.day === t.days) score *= 0.3;
      return { x, score };
    }).sort((a, b) => b.score - a.score);
    const tired = t.day === 1 && t.tz >= 5 && t.slot === 'day';
    if (tired || !opts.length) { if (rng.chance(0.5) && !tired) wander(s, p, rng.pick(gd.districts).id); else restAtHotel(s, p); continue; }
    visitSight(s, p, opts[0]!.x.id);
  }
}

/** Fly home: the trip as a whole, and the memories. */
export function finishTrip(s: GameState, p: Person, early = false): string {
  const t = s.trip;
  if (!t) return 'You’re not travelling.';
  delete s.trip;
  const rng = R(s);
  const dest = country(t.plan.country);
  const stay = STAYS[t.plan.stay as keyof typeof STAYS] ?? STAYS.hotel;
  const nov = t.first ? 1.3 : t.newCity ? 1.1 : 1;
  const tired = t.hours > 10 && t.plan.nights <= 2 ? 0.7 : 1;
  const happy = Math.round(clamp(Math.sqrt(Math.max(0, t.joy)) * 2.2 * stay.joy * nov * tired, 1, 24));
  stat(p, 'happiness', happy);
  ext(p, 'stress', -Math.round(happy * 0.8));
  if (t.tz >= 5 && t.plan.nights <= 7) ext(p, 'stress', 3);
  const crew = t.crew.map((id) => s.people[id]).filter((o): o is Person => !!o && o.alive);
  for (const o of crew) { feel(s, o, p, rng.int(4, 8), 2, 0, { t: `our trip to ${t.plan.city}`, w: 5 }); if (p.rels[o.id]) p.rels[o.id]!.last = s.year; }
  const lines = [...t.notes];
  if (t.plan.mode === 'flight' && rng.chance(0.06)) { lines.push('The flight home was delayed for nine hours.'); ext(p, 'stress', 4); }
  if (!t.bought && rng.chance(0.6)) {
    try { spawn(s, 'souvenir', 1, p.id, 'p:' + p.id, { q: rng.int(30, 80), cond: 100, made: s.year, prov: `Bought in ${t.plan.city}, ${dest.name}`, label: `Souvenir from ${t.plan.city}` }); lines.push(`I brought home a souvenir from ${t.plan.city}.`); } catch { /* not in this era */ }
  }
  const best = [...t.highlights].sort((a, b) => b.joy - a.joy).slice(0, 3).map((h) => h.name);
  const who = t.plan.who === 'alone' ? '' : t.plan.who === 'partner' && crew[0] ? ` with ${crew[0].first}` : t.plan.who === 'family' ? ' with the family' : crew.length ? ` with ${crew.map((o) => o.first).join(' and ')}` : '';
  const nightsT = t.plan.nights === 2 ? 'a weekend' : t.plan.nights === 7 ? 'a week' : t.plan.nights === 14 ? 'two weeks' : `${t.plan.nights} nights`;
  const head = `I spent ${early ? `${Math.max(1, t.day - 1)} of ${t.days} planned days` : nightsT} in ${t.plan.city}, ${dest.name}${who}${t.first && t.plan.country !== p.country ? ' — my first time in the country' : ''}.`;
  const hl = best.length ? ` Highlights: ${best.length > 1 ? `${best.slice(0, -1).join(', ')} and ${best.at(-1)}` : best[0]}.` : '';
  const verdict = happy >= 16 ? ' One of the best trips of my life.' : happy >= 10 ? ' A great trip.' : happy >= 5 ? ' A good break.' : ' Not the holiday I’d hoped for.';
  log(s, `${head}${hl}${verdict} ${lines.join(' ')}`.trim(), happy >= 5 ? 'good' : 'neutral');
  return `${head}${hl}${verdict} ${lines.join(' ')}`.trim();
}

/** Book, live every day automatically and come home (for quick trips and the autoplayer). */
export function takeTrip(s: GameState, p: Person, plan: TripPlan): string {
  const r = startTrip(s, p, plan);
  if (!s.trip) return r;
  autoTrip(s, p);
  return finishTrip(s, p);
}

/** Everything the trip screen needs. */
export function tripView(s: GameState, p: Person) {
  const t = s.trip;
  if (!t) return undefined;
  const gd = cityGuide(s, t.plan.country, t.plan.city);
  const wx = tripWeather(s, t);
  const seenBefore = new Set(p.visited?.[t.plan.country]?.sights ?? []);
  return {
    t, guide: gd, weather: wx, over: t.day > t.days,
    districts: gd.districts.map((d) => ({ d, sights: gd.sights.filter((x) => x.district === d.id).map((x) => ({ x, lock: sightLock(s, p, t, x), fee: sightFee(s, p, t, x), seen: seenBefore.has(x.id), today: t.seen.includes(x.id) })) })),
    goods: goodsHere(s, p),
    crew: t.crew.map((id) => s.people[id]).filter((o): o is Person => !!o),
  };
}
