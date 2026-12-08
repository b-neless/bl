// Medieval Life — a daily-clock life in an English village, c. 1340, on the
// same engine as modern life. Every bushel, egg and penny is a real item or a
// real coin; work takes hours; the village, weather, crops, animals and
// market move on whether or not the player acts.
import type { GameState, Person, Gender } from '../types.js';
import type { Item } from '../itypes.js';
import type { MedState, Plot, Beast, Weather, Good } from './mtypes.js';
import { clamp, Rng } from '../rng.js';
import { R, player, person, ageOf, bioAgeOf, log, fullName, relate, pay, stat, ext, newId, feel, money } from '../core.js';
import { emptyState } from '../sim.js';
import { makePerson } from '../people.js';
import { spawn, take, countOf, itemsAt, consume, def, carried, equip, applyEffect, dayStamp, isSpoiled } from '../items.js';
import { makePlace } from '../places.js';
import { itemDef } from '../../content/items.js';
import { CROPS, CROP, FOOD_POINTS, NEEDS_COOKING, SPECIES_BY_ID, RECIPES, RECIPE, GOODS, TOWN_GOODS, CALENDAR, MED_PLACE, type Recipe } from '../../content/medieval.js';
import { survivesAll, applyYearCheats } from '../cheats.js';
import { cheatOn } from '../cheatflags.js';
import { snapshot } from '../chrono.js';
import { addFact } from '../worldtick.js';
import { playerDies } from '../sim.js';
import { warDayTick, warActions, warAct, autoCampaign, reeveInOffice, type MedWar } from './war.js';

export const VILLAGE = 'Ashby Parva';
const MONTHS: [string, number][] = [['January', 31], ['February', 28], ['March', 31], ['April', 30], ['May', 31], ['June', 30], ['July', 31], ['August', 31], ['September', 30], ['October', 31], ['November', 30], ['December', 31]];
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function M(s: GameState): MedState { if (!s.med) throw new Error('Not a medieval game'); return s.med; }
export function isMedieval(s: GameState): boolean { return s.era === 'medieval' && !!s.med; }

// ------------------------------------------------------------ calendar
export function medDate(s: GameState): { day: number; month: string; weekday: string; wd: number; season: 'Winter' | 'Spring' | 'Summer' | 'Autumn'; label: string; feast?: string } {
  const m = M(s);
  let d = m.doy;
  let month = 'December';
  let day = 1;
  for (const [name, n] of MONTHS) { if (d < n) { month = name; day = d + 1; break; } d -= n; }
  const wd = ((s.year - 1340) * 365 + m.doy + 6) % 7; // 1 Jan 1340 (Julian) taken as a Saturday
  const season = m.doy < 59 || m.doy >= 334 ? 'Winter' : m.doy < 151 ? 'Spring' : m.doy < 243 ? 'Summer' : 'Autumn';
  const feast = CALENDAR.find((c) => c.doy === m.doy)?.name;
  return { day, month, weekday: WEEKDAYS[wd]!, wd, season, label: `${WEEKDAYS[wd]}, ${day} ${month} ${s.year}`, ...(feast ? { feast } : {}) };
}
export function hourLabel(h: number): string {
  const hh = Math.floor(h);
  const mm = Math.round((h - hh) * 60);
  const names = ['dawn', 'morning', 'midday', 'afternoon', 'evening', 'night'];
  const part = h < 7 ? names[0] : h < 11 ? names[1] : h < 14 ? names[2] : h < 18 ? names[3] : h < 21 ? names[4] : names[5];
  return `${part} (${hh}:${mm.toString().padStart(2, '0')})`;
}
const isMarketDay = (s: GameState) => medDate(s).wd === 4;
const isSunday = (s: GameState) => medDate(s).wd === 0;

// ------------------------------------------------------------ weather
function rollWeather(s: GameState, rng: Rng): Weather {
  const m = M(s);
  const mean = 10 + 7 * Math.sin((2 * Math.PI * (m.doy - 110)) / 365);
  const prev = m.weather;
  const temp = Math.round((mean * 0.7 + prev.temp * 0.3 + rng.normal(0, 2.5)) * 10) / 10;
  const autumnWinter = m.doy > 270 || m.doy < 80;
  const persist = rng.chance(0.55) && prev.kind !== 'storm';
  let kind: Weather['kind'];
  if (persist && !(prev.kind === 'snow' && temp > 2) && !(prev.kind === 'heat' && temp < 20)) kind = prev.kind;
  else {
    const wet = rng.chance(autumnWinter ? 0.45 : 0.32);
    if (wet) kind = temp < 1 ? 'snow' : rng.chance(autumnWinter ? 0.08 : 0.03) ? 'storm' : 'rain';
    else kind = temp < 0 ? 'frost' : temp > 23 ? 'heat' : rng.chance(m.doy > 260 && m.doy < 330 ? 0.12 : 0.03) ? 'fog' : rng.chance(0.5) ? 'cloud' : 'clear';
  }
  const wetness = clamp(prev.wet * 0.85 + (kind === 'rain' ? 22 : kind === 'storm' ? 35 : kind === 'snow' ? 10 : kind === 'heat' ? -10 : -3), 0, 100);
  return { kind, temp, wet: Math.round(wetness) };
}
export function weatherText(w: Weather): string {
  const t = `${Math.round(w.temp)}°C`;
  return ({ clear: `Clear skies, ${t}`, cloud: `Overcast, ${t}`, rain: `Rain, ${t}`, storm: `A storm is blowing, ${t}`, snow: `Snow, ${t}`, frost: `Hard frost, ${t}`, fog: `Thick fog, ${t}`, heat: `Hot and close, ${t}` } as Record<string, string>)[w.kind] ?? t;
}

// ------------------------------------------------------------ setup
export interface MedStart { seed?: number; first?: string; last?: string; gender?: Gender; start?: 'young' | 'married' | 'newborn'; status?: 'villein' | 'free'; history?: 'historical' | 'alternate' }

export function newMedievalGame(o: MedStart = {}): GameState {
  const seed = (o.seed ?? Math.floor(Math.random() * 2 ** 31)) >>> 0;
  const s = emptyState(seed, 1340);
  s.era = 'medieval';
  s.opts.gambling = false;
  const rng = R(s);
  const C = 'eng1340';
  const surname = o.last ?? rng.pick(['atte Wode', 'Reeve', 'Croft', 'Godwin', 'Hobbes', 'Grene', 'Thatcher', 'Brook']);
  const start = o.start ?? 'young';
  const myAge = start === 'newborn' ? 0 : start === 'married' ? 25 : 18;
  // family: a widowed mother, younger siblings (the father died last winter)
  const motherAge = myAge + rng.int(19, 28);
  const mother = makePerson(s, { gender: 'female', birthYear: 1340 - motherAge, country: C, city: VILLAGE, last: surname, wealthClass: 1 });
  const father = makePerson(s, { gender: 'male', birthYear: 1340 - motherAge - rng.int(1, 6), country: C, city: VILLAGE, last: surname, wealthClass: 1 });
  relate(s, mother, father, 'spouse', 'spouse', 70); mother.spouseId = father.id; father.spouseId = mother.id;
  const me = makePerson(s, { birthYear: 1340 - myAge, country: C, city: VILLAGE, parents: [mother, father], last: surname, wealthClass: 1, ...(o.first ? { first: o.first } : {}), ...(o.gender ? { gender: o.gender } : {}) });
  s.playerId = me.id; me.wasPlayer = true; me.sig = true;
  me.needs = { food: 80, drink: 80, energy: 90, warmth: 80, clean: 70 };
  me.trade = 'Husbandman';
  relate(s, me, mother, 'parent', 'child', 75, 85);
  relate(s, me, father, 'parent', 'child', 70, 80);
  const sibs: Person[] = [];
  if (start !== 'newborn') for (let i = 0; i < rng.int(1, 2); i++) {
    const sb = makePerson(s, { birthYear: Math.max(mother.birthYear + 15, 1340 - rng.int(8, Math.max(9, myAge - 1))), country: C, city: VILLAGE, parents: [mother, father], last: surname, wealthClass: 1 });
    relate(s, me, sb, 'sibling', 'sibling', 60, 65); relate(s, mother, sb, 'child', 'parent', 80, 75); sibs.push(sb);
  }
  for (const x of [mother, father, ...sibs]) { x.trade = x === mother ? 'Housewife and brewster' : x === father ? 'Husbandman' : 'Child'; x.needs = { food: 80, drink: 80, energy: 90, warmth: 80, clean: 70 }; }
  if (start !== 'newborn') { father.alive = false; father.deathYear = 1339; father.deathCause = 'A fever after the harvest'; }
  // the village
  const mk = (trade: string, min: number, max: number, g?: Gender) => { const x = makePerson(s, { birthYear: 1340 - rng.int(min, max), country: C, city: VILLAGE, wealthClass: 1, ...(g ? { gender: g } : {}) }); x.trade = trade; x.flags.keep = 1; x.sig = true; x.needs = { food: 80, drink: 80, energy: 90, warmth: 80, clean: 70 }; return x; };
  const lord = mk('Lord of the manor', 35, 55, 'male'); lord.first = 'Hugh'; lord.last = 'de Ashby'; lord.cash = 40 * 960; lord.wealthClass = 4;
  const reeve = mk('Reeve', 35, 55); const priest = mk('Parish priest', 30, 60, 'male'); priest.first = 'Simon'; priest.last = '(Father)';
  const miller = mk('Miller', 30, 55); const smith = mk('Smith', 25, 50, 'male'); const alewife = mk('Alewife', 28, 55, 'female');
  const neighbours: Person[] = [];
  for (let i = 0; i < 7; i++) {
    const head = mk(rng.pick(['Husbandman', 'Cottar', 'Shepherd', 'Ploughman', 'Carpenter', 'Thatcher', 'Weaver']), 24, 60);
    const sp = mk(head.gender === 'male' ? 'Housewife' : 'Husbandman', 22, 58, head.gender === 'male' ? 'female' : 'male');
    sp.last = head.last; relate(s, head, sp, 'spouse', 'spouse', rng.int(45, 85)); head.spouseId = sp.id; sp.spouseId = head.id;
    neighbours.push(head, sp);
    const kids = rng.int(0, 3);
    for (let k = 0; k < kids; k++) {
      const kid = makePerson(s, { birthYear: 1340 - rng.int(1, 22), country: C, city: VILLAGE, parents: [head, sp], last: head.last, wealthClass: 1 });
      kid.flags.keep = 1; kid.sig = true; kid.trade = ageOf(s, kid) >= 14 ? rng.pick(['Labourer', 'Dairymaid', 'Shepherd boy', 'Servant']) : 'Child';
      relate(s, head, kid, 'child', 'parent', 80); relate(s, sp, kid, 'child', 'parent', 80); neighbours.push(kid);
    }
  }
  for (const x of [reeve, priest, miller, smith, alewife, ...neighbours]) {
    if (start === 'newborn') continue;
    relate(s, me, x, ageOf(s, x) >= 14 && Math.abs(ageOf(s, x) - myAge) < 8 ? 'friend' : 'friend', 'friend', rng.int(30, 60), rng.int(30, 60));
  }
  relate(s, me, lord, 'boss', 'coworker', 30, 25);
  s.med = {
    year0: 1340, doy: 79, hour: 6, weather: { kind: 'cloud', temp: 8, wet: 55 }, village: VILLAGE, manor: 'Ashby Manor',
    lord: lord.id, reeve: reeve.id, priest: priest.id, miller: miller.id, smith: smith.id, alewife: alewife.id, neighbours: neighbours.map((x) => x.id),
    status: o.status ?? 'villein', plots: [], beasts: {}, market: { place: 'green', goods: {}, cash: 6000, day: 0, traders: [] }, obligations: [],
    rep: { lord: 50, village: 55, church: 50 }, harvest: 100, routine: { work: 'balanced', meals: 2 }, wild: { wood: 220, hazel: 60, berries: 0, nuts: 0, mushrooms: 0, herbs: 30, deer: 24, coneys: 90, fish: 60 },
    daysPlayed: 0, events: [],
  };
  const m = s.med;
  (m as MedState & { at?: string }).at = 'home';
  Object.assign(m, { water: 70, house: 70, owed: 1, fines: 0, town: { place: 'town', goods: {}, cash: 40000, day: 0, traders: [] }, eggBank: 0, history: o.history ?? 'historical', lastCourt: 79, pregnancy: undefined, tax: 0 });
  initMarket(s, m.market, false);
  initMarket(s, ext_(s).town, true);
  // land: strips in the three open fields plus the croft behind the cottage
  const strip = (id: string, name: string, field: string, crop: string | undefined, stage: Plot['stage'], growth: number, fert: number, hist: string): Plot =>
    ({ id, name, acres: 1, field, ...(crop ? { crop, sown: dayStamp(s) - 170 } : {}), stage, growth, fert, moist: 55, weeds: crop ? 12 : 28, pests: crop ? 4 : 0, dmg: 0, tenure: 'customary', rent: 0, hist: [hist] });
  m.plots = [
    strip('n1', 'North Field, strip by the brook', 'North Field', 'wheat', 'sown', 34, 62, 'fallow'),
    strip('n2', 'North Field, long strip', 'North Field', 'wheat', 'sown', 33, 58, 'fallow'),
    strip('n3', 'North Field, headland strip', 'North Field', 'wheat', 'sown', 35, 60, 'fallow'),
    strip('s1', 'South Field, strip under the hill', 'South Field', undefined, 'stubble', 0, 55, 'wheat'),
    strip('s2', 'South Field, middle strip', 'South Field', undefined, 'stubble', 0, 52, 'wheat'),
    strip('s3', 'South Field, stony strip', 'South Field', undefined, 'stubble', 0, 46, 'wheat'),
    strip('e1', 'East Field, strip by the wood', 'East Field', undefined, 'fallow', 0, 58, 'barley'),
    strip('e2', 'East Field, wet strip', 'East Field', undefined, 'fallow', 0, 61, 'oats'),
    { id: 'croft', name: 'Croft garden', acres: 0.5, field: 'croft', stage: 'stubble', growth: 0, fert: 70, moist: 60, weeds: 20, pests: 0, dmg: 0, tenure: 'customary', rent: 0, hist: ['kale'] },
  ];
  // the cottage, with its rooms and stores
  const home = makePlace(s, { kind: 'home', name: 'Cottage', era: 'medieval', ownerId: me.id, country: C, city: VILLAGE, key: 'med:cottage' }, [
    { name: 'Hall', kind: 'hall', containers: [['Meal chest', 'pantry', 200], ['Shelf by the hearth', 'shelves', 30]] },
    { name: 'Chamber', kind: 'chamber', containers: [['Clothes chest', 'chest', 60], ['Strongbox under the bed', 'strongbox', 10]] },
    { name: 'Byre', kind: 'byre', containers: [['Hayloft', 'loft', 600], ['Tool rack', 'rack', 80]] },
  ], false);
  s.world.homeOf[me.id] = home.id;
  const [hall, chamber, byre] = home.rooms.map((id) => s.world.rooms[id]!);
  const pantry = 'c:' + hall!.containers[0]!.id; const shelf = 'c:' + hall!.containers[1]!.id;
  const chest = 'c:' + chamber!.containers[0]!.id; const loft = 'c:' + byre!.containers[0]!.id; const rack = 'c:' + byre!.containers[1]!.id;
  const g = (id: string, n: number, loc: string, q = 50) => spawn(s, 'm_' + id, n, me.id, loc, { q, cond: rng.int(55, 95), prov: 'Part of the household goods' });
  g('oats', 9, pantry); g('peas', 3, pantry); g('wheat', 4, pantry); g('cheese', 3, pantry); g('salt_pork', 6, pantry); g('onions', 3, pantry); g('kale', 4, pantry); g('salt', 2, pantry); g('ale', 2, pantry); g('bread', 4, pantry);
  g('seed_barley', 16, loft); g('seed_oats', 16, loft); g('seed_peas', 12, loft); g('seed_kale', 2, loft); g('seed_onion', 2, loft); g('seed_leek', 1, loft);
  g('firewood', 14, loft); g('hay', 6, loft); g('straw', 4, loft);
  g('sickle', 1, rack); g('spade', 1, rack); g('hoe', 1, rack); g('flail', 1, rack); g('earthen_pot', 1, shelf); g('bucket', 1, shelf); g('bowl', 4, shelf); g('spoon', 4, shelf); g('spindle', 1, shelf); g('needle', 1, shelf); g('blanket', 1, chest); g('straw_mattress', 1, 'r:' + chamber!.id);
  // hidden things in the cottage, rolled once
  spawn(s, 'm_old_coin', 3, me.id, 'h:' + hall!.id, { prov: 'Hidden under the hearthstone by your father' });
  if (rng.chance(0.6)) spawn(s, 'm_brooch', 1, me.id, 'h:' + chamber!.id, { q: 60, prov: 'Your grandmother’s brooch, tucked into the thatch', label: 'Grandmother’s Brooch' });
  spawn(s, 'm_rusty_knife', 1, me.id, 'h:' + byre!.id, { cond: 30, prov: 'Lost in the byre straw years ago' });
  // clothes on your back
  const wear = (id: string) => { const it = spawn(s, 'm_' + id, 1, me.id, 'p:' + me.id, { q: 45, cond: rng.int(50, 85), prov: 'Made at home' }); equip(s, me, it.id); };
  if (start !== 'newborn') { wear(me.gender === 'female' ? 'kirtle' : 'tunic'); wear('hose'); wear('hood'); wear('shoes'); wear('knife'); wear('belt'); }
  me.cash = start === 'newborn' ? 0 : 30 * 4;
  // animals
  const beast = (sp: string, sex: 'f' | 'm', age: number, name: string) => { const b: Beast = { id: newId(s, 'b'), sp, name, sex, born: dayStamp(s) - age * 365, health: rng.int(70, 95), fed: 70, temper: rng.pick(['placid', 'skittish', 'stubborn', 'gentle']), prod: rng.int(45, 80), owner: me.id, offspring: 0, notes: [] }; m.beasts[b.id] = b; };
  for (let i = 0; i < 6; i++) beast('hen', 'f', rng.int(1, 4), rng.pick(['Speckle', 'Old Brown', 'Pullet', 'Hen', 'Ginger', 'Dot']));
  beast('cow', 'f', 6, 'Bluebell'); beast('pig', 'f', 1, 'Sow'); beast('ewe', 'f', 3, 'Ewe'); beast('ewe', 'f', 4, 'Old Ewe');
  log(s, start === 'newborn' ? `I was born in ${VILLAGE}, a village of the manor of Ashby, in the year of Our Lord ${s.year}.` : `It is Lady Day, ${s.year}. My father died after last harvest; the holding — eight acres in the common fields, a croft, a cow and a few beasts — passed to me at the manor court. The lord took our best ox as heriot. My mother${sibs.length ? ` and ${sibs.map((x) => x.first).join(' and ')}` : ''} depend on me now.`, 'big');
  if (start === 'married') { const sp = makePerson(s, { birthYear: 1340 - rng.int(20, 27), country: C, city: VILLAGE, gender: me.gender === 'male' ? 'female' : 'male', last: surname, wealthClass: 1 }); sp.trade = 'Housewife and brewster'; sp.sig = true; sp.needs = { ...me.needs }; relate(s, me, sp, 'spouse', 'spouse', 72, 75); me.spouseId = sp.id; sp.spouseId = me.id; log(s, `I married ${sp.first} two summers ago.`, 'good'); }
  if (start === 'newborn') { growUp(s, 14); }
  snapshot(s, 'day', `Start · ${medDate(s).label}`);
  return s;
}

/** Fields that aren't in the shared MedState type (kept here so the type stays readable). */
interface MedExt { skipping?: boolean; hwarned?: number; at: string; hay?: number; bin?: number; work?: boolean; warned?: number; water: number; house: number; owed: number; fines: number; town: MedState['market']; eggBank: number; history: 'historical' | 'alternate'; lastCourt: number; pregnancy?: { due: number; father: string }; tax: number; offer?: Offer; plague?: number; leased?: number; war?: MedWar; away?: boolean }
export interface Offer { id: string; from: string; text: string; give: [string, number]; get: [string, number]; }
export function ext_(s: GameState): MedExt { return M(s) as unknown as MedExt; }

function initMarket(s: GameState, mk: MedState['market'], town: boolean): void {
  const rng = R(s);
  const table = town ? { ...GOODS, ...TOWN_GOODS } : GOODS;
  for (const [id, g] of Object.entries(table)) {
    const target = town ? Math.round(g.target * 2.5) : g.target;
    mk.goods[id] = { id, base: g.base, stock: Math.round(target * rng.float(0.5, 1.1)) } as Good;
  }
  mk.cash = town ? 60000 : 9000;
  mk.day = dayStamp(s);
}

/** Price of a good at a market right now, in farthings, for buying (ask) or selling (bid). */
export function goodPrice(s: GameState, mk: MedState['market'], id: string, side: 'buy' | 'sell'): number {
  const g = mk.goods[id];
  if (!g) return 0;
  const town = mk.place === 'town';
  const spec = (town ? TOWN_GOODS[id] : undefined) ?? GOODS[id];
  const target = (spec?.target ?? 10) * (town ? 2.5 : 1);
  const season = (GOODS[id]?.season?.(M(s).doy) ?? 1);
  const scarcity = Math.pow(target / Math.max(1, g.stock), 0.55);
  const harvest = /wheat|rye|barley|oats|peas|beans|flour|malt|bread|seed/.test(id) ? 100 / Math.max(50, M(s).harvest) : 1;
  const wages = ext_(s).plague && s.year >= 1349 ? (/tunic|hose|hood|shoes|cloak|kirtle|tool|sickle|scythe|knife|spade|hoe/.test(id) ? 1.35 : 1) : 1;
  const mid = g.base * clamp(season * scarcity * harvest * wages, 0.4, 3.5);
  const farthings = mid * 4 * (side === 'buy' ? 1.08 : 0.82);
  return Math.max(1, Math.round(farthings));
}

// ------------------------------------------------------------ people at home
export function household(s: GameState, p: Person): Person[] {
  const out: Person[] = [p];
  const add = (x: Person | undefined) => { if (x && x.alive && !out.includes(x) && x.flags.leftHome !== 1) out.push(x); };
  add(person(s, p.spouseId));
  for (const id of p.children) { const c = person(s, id); if (c && (ageOf(s, c) < 18 || !c.spouseId)) add(c); }
  for (const id of p.parents) { const par = person(s, id); if (par && !par.spouseId || (par && !person(s, par.spouseId)?.alive)) add(par); }
  for (const [id, r] of Object.entries(p.rels)) if (r.kind === 'sibling') { const sb = person(s, id); if (sb && ageOf(s, sb) < 18 && sb.parents.some((x) => out.some((h) => h.id === x))) add(sb); }
  return out;
}
function mealNeed(s: GameState, x: Person): number { const a = ageOf(s, x); return a < 2 ? 20 : a < 12 ? 45 : 70; }
export function workers(s: GameState, p: Person): number {
  let w = 1;
  for (const x of household(s, p)) { if (x === p) continue; const a = ageOf(s, x); if (a >= 16 && a < 60) w += 0.7; else if (a >= 10 && a < 16) w += 0.35; else if (a >= 60 && a < 70) w += 0.3; }
  return Math.round(w * 100) / 100;
}

// ------------------------------------------------------------ stores
export function homeLocs(s: GameState, p: Person): string[] {
  const pl = s.world.places[s.world.homeOf[p.id] ?? ''];
  if (!pl) return ['p:' + p.id];
  const out = ['p:' + p.id];
  for (const rid of pl.rooms) { const r = s.world.rooms[rid]!; out.push('r:' + rid, ...r.containers.map((c) => 'c:' + c.id)); }
  return out;
}
// While the action list is being built, stock and tool checks read from one precomputed index.
let INV: { counts: Record<string, number>; tags: Set<string> } | null = null;
function buildIndex(s: GameState, p: Person): { counts: Record<string, number>; tags: Set<string> } {
  const locs = new Set(homeLocs(s, p));
  const counts: Record<string, number> = {};
  const tags = new Set<string>();
  for (const it of Object.values(s.world.items)) {
    if (it.owner !== p.id || !locs.has(it.loc)) continue;
    counts[it.def] = (counts[it.def] ?? 0) + it.qty;
    if (it.cond > 0) for (const t of def(it).tags ?? []) tags.add(t);
  }
  return { counts, tags };
}
export function stock(s: GameState, p: Person, defId: string): number { return INV ? INV.counts[defId] ?? 0 : countOf(s, p.id, defId, homeLocs(s, p)); }
export function hasTool(s: GameState, p: Person, tag: string): boolean {
  if (INV) return INV.tags.has(tag);
  const locs = new Set(homeLocs(s, p));
  return Object.values(s.world.items).some((it) => it.owner === p.id && locs.has(it.loc) && it.cond > 0 && (def(it).tags ?? []).includes(tag));
}
function storeLoc(s: GameState, p: Person, kind: 'pantry' | 'loft' | 'rack' | 'strongbox'): string {
  const pl = s.world.places[s.world.homeOf[p.id] ?? ''];
  if (pl) for (const rid of pl.rooms) for (const c of s.world.rooms[rid]!.containers) if (c.kind === kind) return 'c:' + c.id;
  return 'p:' + p.id;
}
function storeFor(defId: string): 'pantry' | 'loft' | 'rack' {
  const d = itemDef(defId);
  if (d.cat === 'tool') return 'rack';
  if (d.cat === 'fuel' || d.cat === 'fodder' || d.cat === 'seed' || d.cat === 'material' || defId.startsWith('m_sheaf')) return 'loft';
  return 'pantry';
}
export function gain(s: GameState, p: Person, defId: string, n: number, prov: string, q = 50): void {
  if (n <= 0) return;
  spawn(s, defId, Math.round(n), p.id, storeLoc(s, p, storeFor(defId)), { q, prov });
}
function useUp(s: GameState, p: Person, defId: string, n: number): boolean {
  if (stock(s, p, defId) < n) return false;
  take(s, p.id, defId, n, homeLocs(s, p));
  return true;
}

// ------------------------------------------------------------ time & needs
const INTENSITY = { rest: -4, light: 1.5, medium: 3.5, heavy: 6 } as const;
export type Intensity = keyof typeof INTENSITY;

export function passHours(s: GameState, p: Person, h: number, intensity: Intensity, outdoors: boolean): void {
  const m = M(s);
  const n = p.needs!;
  const noNeeds = cheatOn(s, 'noNeeds');
  m.hour = Math.round((m.hour + h) * 100) / 100;
  if (noNeeds) { n.food = n.drink = n.energy = n.warmth = 100; return; }
  n.food = clamp(n.food - 2.4 * h);
  n.drink = clamp(n.drink - (m.weather.kind === 'heat' ? 4.5 : 3) * h);
  n.energy = clamp(n.energy - INTENSITY[intensity] * h * (p.ext.fitness > 60 ? 0.85 : 1));
  const clothes = Object.values(carried(s, p)).filter((it) => it.eq).reduce((w, it) => w + (def(it).warmth ?? 0) * (0.4 + it.cond / 166), 0);
  const t = m.weather.temp - (m.weather.kind === 'rain' || m.weather.kind === 'storm' ? 4 : 0) + (outdoors ? 0 : 4);
  if (t < 12) n.warmth = clamp(n.warmth - (12 - t) * 0.5 * h * Math.max(0.15, 1 - clothes / 28) + (intensity === 'heavy' ? 1.5 * h : 0));
  else n.warmth = clamp(n.warmth + 2 * h);
  if (n.food < 10 || n.drink < 10 || n.warmth < 12) stat(p, 'health', -0.4 * h);
}

/** Spend hours on something. Returns a reason if there's not enough day left or you're too spent. */
export function canSpend(s: GameState, p: Person, h: number, intensity: Intensity = 'medium'): string | undefined {
  const m = M(s);
  if (m.hour + h > 22) return `There isn’t enough daylight left (${hourLabel(m.hour)}). Sleep, and start again tomorrow.`;
  if (intensity === 'heavy' && p.needs!.energy < 15 && !cheatOn(s, 'noNeeds')) return 'You are too exhausted for heavy work. Eat and rest.';
  if (ageOf(s, p) < 7) return 'You are too young.';
  return undefined;
}

// ------------------------------------------------------------ actions
export interface MedAction { id: string; label: string; group: string; hours: number; locked?: string; hint?: string; arg?: string }

export function here(s: GameState): string { return ext_(s).at; }

export function travelTo(s: GameState, p: Person, place: string): string {
  const to = MED_PLACE[place];
  if (!to) return 'Nowhere.';
  const from = MED_PLACE[here(s)]!;
  if (place === here(s)) return `You are already at ${to.name.toLowerCase()}.`;
  const h = Math.max(0.1, Math.max(from.travel, to.travel) + (place === 'town' || here(s) === 'town' ? 0 : 0.1));
  const why = canSpend(s, p, h, 'light');
  if (why) return why;
  if (place === 'town' && M(s).status === 'villein' && M(s).rep.lord < 25) return 'The reeve has forbidden you to leave the manor until you make amends.';
  passHours(s, p, h, 'light', true);
  ext_(s).at = place;
  const w = M(s).weather.kind;
  return `You walk to ${to.name.toLowerCase()}${w === 'rain' || w === 'storm' ? ' through the mud and rain' : w === 'snow' ? ' through the snow' : ''}.${place === 'green' && isMarketDay(s) ? ' It is market day: the stalls are up.' : ''}`;
}

export function medActions(s: GameState, p: Person): MedAction[] {
  INV = buildIndex(s, p);
  try { return buildActions(s, p); } finally { INV = null; }
}
function buildActions(s: GameState, p: Person): MedAction[] {
  if (s.shift?.kind === 'campaign') return warActions(s, p);
  const m = M(s);
  const x = ext_(s);
  const at = x.at;
  const out: MedAction[] = [];
  const add = (id: string, label: string, group: string, hours: number, locked?: string, hint?: string, arg?: string) => out.push({ id, label, group, hours, ...(locked ? { locked } : {}), ...(hint ? { hint } : {}), ...(arg ? { arg } : {}) });
  const time = (h: number, i: Intensity = 'medium') => canSpend(s, p, h, i);
  const n = p.needs!;
  const date = medDate(s);
  const holy = isSunday(s) || date.feast !== undefined && CALENDAR.find((c) => c.doy === m.doy)?.kind !== 'quarter';
  // ---- anywhere
  const ready = readyFoods(s, p);
  add('eat', ready.length ? `Eat (${def(ready[0]!).name.toLowerCase()})` : 'Eat', 'Yourself', 0.5, ready.length ? (n.food > 90 ? 'You are not hungry.' : undefined) : 'Nothing ready to eat with you or at home. Cook something.');
  add('drink', 'Drink', 'Yourself', 0.2, at === 'home' && x.water < 5 && !stock(s, p, 'm_ale') ? 'The water butt is empty. Fetch water from the brook.' : at !== 'home' && at !== 'river' && at !== 'alehouse' ? 'Nothing to drink here.' : n.drink > 92 ? 'You are not thirsty.' : undefined);
  add('rest', 'Rest for an hour', 'Yourself', 1, time(1, 'rest'));
  add('sleep', 'Go to bed (end the day)', 'Yourself', 0, at !== 'home' ? 'Go home first.' : undefined);
  if (at === 'home') {
    add('fetch_hint', 'Water butt: ' + Math.round(x.water) + '%', 'Home', 0, 'Fetch water at the brook.');
    for (const r of RECIPES) {
      if (r.place && r.place !== 'home') continue;
      add('craft', r.name, r.group, r.hours, craftLock(s, p, r) ?? time(r.hours, 'light'), recipeHint(s, r), r.id);
    }
    add('repair_house', 'Repair the thatch and walls', 'Home', 4, x.house > 92 ? 'The cottage is in good repair.' : !stock(s, p, 'm_thatch') || !stock(s, p, 'm_clay') ? 'You need thatching straw and clay daub.' : time(4, 'heavy'), `Cottage condition ${Math.round(x.house)}%`);
    add('family', 'Spend the evening with the family', 'Home', 2, household(s, p).length < 2 ? 'You live alone.' : m.hour < 16 ? 'Evening comes after the day’s work.' : time(2, 'rest'));
    add('feed_hay', 'Feed hay to the animals', 'Animals', 0.5, !Object.values(m.beasts).some((b) => b.owner === p.id) ? 'You have no animals.' : !stock(s, p, 'm_hay') && !stock(s, p, 'm_straw') ? 'No hay or straw in the loft.' : time(0.5, 'light'));
    for (const sp of ['cow', 'goat'] as const) {
      const cows = Object.values(m.beasts).filter((b) => b.owner === p.id && b.sp === sp && b.sex === 'f' && ageOf2(s, b) >= 2);
      if (cows.length) { const spec = SPECIES_BY_ID[sp]!.product!; add('milk', `${spec.verb}${cows.length > 1 ? 's' : ''}`, 'Animals', spec.hours * cows.length, inSeason(m.doy, spec.season) ? (cows.every((b) => b.last === dayStamp(s)) ? 'Already milked today.' : time(spec.hours * cows.length, 'light')) : 'Dry until after calving in spring.', undefined, sp); }
    }
    if (Object.values(m.beasts).some((b) => b.owner === p.id && b.sp === 'hen')) add('eggs', `Collect eggs (${Math.floor(x.eggBank)} laid)`, 'Animals', 0.25, x.eggBank < 1 ? 'No eggs today.' : undefined);
    if (inSeason(m.doy, [150, 195]) && Object.values(m.beasts).some((b) => b.owner === p.id && b.sp === 'ewe' && b.last !== s.year)) add('shear', 'Shear the sheep', 'Animals', 1.5, !hasTool(s, p, 'shear') ? 'You need shears (town market).' : time(1.5, 'medium'));
    if (m.doy >= 305 && m.doy <= 335) add('slaughter', 'Martinmas: slaughter a beast for winter meat', 'Animals', 4, Object.values(m.beasts).some((b) => b.owner === p.id && SPECIES_BY_ID[b.sp]?.meat) ? time(4, 'heavy') : 'Nothing to slaughter.');
    add('search', 'Search the cottage', 'Home', 1, time(1, 'light'));
    add('coins_in', 'Put coins in the strongbox', 'Money', 0.1, p.cash < 4 ? 'Your purse is empty.' : undefined);
    add('coins_out', 'Take coins from the strongbox', 'Money', 0.1, stock(s, p, 'm_penny') < 1 ? 'The strongbox is empty.' : undefined);
  }
  if (at === 'fields') {
    for (const pl of m.plots) {
      const crops = CROPS.filter((c) => (pl.field === 'croft') === (c.kind === 'garden'));
      if (pl.stage === 'stubble' || pl.stage === 'fallow' || pl.stage === 'harvested') add('plough', `${pl.field === 'croft' ? 'Dig' : 'Plough'} ${pl.name} (${pl.acres} ac)`, 'Fields', ploughHours(s, p, pl), holy ? 'No fieldwork on a holy day.' : time(Math.min(10, ploughHours(s, p, pl)), 'heavy'), ploughHint(s, p, pl), pl.id);
      if (pl.stage === 'ploughed') for (const c of crops) add('sow', `Sow ${c.name.toLowerCase()} in ${pl.name}`, 'Fields', Math.ceil(pl.acres * 3), sowLock(s, p, pl, c.id) ?? (holy ? 'No fieldwork on a holy day.' : time(Math.min(10, pl.acres * 3), 'medium')), `${Math.ceil(c.seedPerAcre * pl.acres)} pecks of seed`, `${pl.id}:${c.id}`);
      if (pl.stage === 'sown' && pl.weeds > 15) add('weed', `Weed ${pl.name} (weeds ${Math.round(pl.weeds)}%)`, 'Fields', Math.ceil(pl.acres * 3), holy ? 'No fieldwork on a holy day.' : time(Math.min(10, pl.acres * 3), 'medium'), undefined, pl.id);
      if (pl.stage === 'ripe') add('harvest', `Harvest ${pl.name}`, 'Fields', reapHours(s, p, pl), !hasTool(s, p, 'reap') && pl.field !== 'croft' ? 'You need a sickle or scythe.' : holy ? 'No fieldwork on a holy day.' : time(Math.min(10, reapHours(s, p, pl)), 'heavy'), `About ${Math.round(expectedYield(s, pl))} ${pl.field === 'croft' ? 'units' : 'pecks'}`, pl.id);
      if ((pl.stage === 'stubble' || pl.stage === 'fallow' || pl.stage === 'ploughed') && pl.fert < 85) add('manure', `Spread muck on ${pl.name}`, 'Fields', 3, stock(s, p, 'm_manure') < 1 ? 'No muck in the byre yet (it builds up over winter).' : time(3, 'heavy'), undefined, pl.id);
    }
    add('mow', 'Mow your share of the common meadow', 'Fields', 8, m.doy < 160 || m.doy > 205 ? 'Haymaking is in June and July.' : (x.hay ?? 0) >= 4 ? 'You have mown your share this year.' : !hasTool(s, p, 'reap') ? 'You need a scythe or sickle.' : holy ? 'No fieldwork on a holy day.' : time(8, 'heavy'), 'Hay for the beasts in winter.');
    add('weekwork', `Do week-work on the lord’s demesne (${x.owed} day${x.owed === 1 ? '' : 's'} owed)`, 'Obligations', 8, m.status === 'free' ? 'As a free tenant you owe no labour.' : x.owed <= 0 ? 'You owe no labour this week.' : holy ? 'Not on a holy day.' : time(8, 'heavy'));
    add('hire_out', `Work for wages (${money(s, dayWage(s))} a day)`, 'Earn', 8, holy ? 'Not on a holy day.' : !x.work ? 'Nobody is hiring today. Try again tomorrow.' : time(8, 'heavy'));
  }
  if (at === 'green') {
    add('market', isMarketDay(s) ? 'Browse the market stalls' : 'Market (Thursdays only)', 'Market', 0.5, isMarketDay(s) ? (m.hour > 16 ? 'The stalls have packed up.' : undefined) : 'The market is held on Thursdays.');
    add('chat', 'Chat with whoever is about', 'People', 1, time(1, 'light'));
    add('buy_beast', 'Buy or sell livestock', 'Market', 0.5, isMarketDay(s) ? undefined : 'Livestock is sold on market days.');
  }
  if (at === 'church') {
    add('mass', 'Hear Mass', 'Church', 1.5, isSunday(s) || date.feast ? (m.hour > 12 ? 'Mass was this morning.' : undefined) : 'Mass is said on Sundays and feast days.');
    add('pray', 'Pray for a while', 'Church', 0.5, undefined);
  }
  if (at === 'mill') add('grind', 'Have wheat ground (the miller keeps a sixteenth)', 'Mill', 1, stock(s, p, 'm_wheat') < 1 ? 'You have no wheat.' : time(1, 'light'));
  if (at === 'smithy') { add('repair_tools', 'Have your tools sharpened and mended', 'Smithy', 1, time(1, 'light')); add('shop_smith', 'Buy iron tools', 'Smithy', 0.3, undefined); }
  if (at === 'alehouse') { add('buy_ale', `Buy a gallon of ale (${money(s, Math.round(goodPrice(s, m.market, 'm_ale', 'buy')))})`, 'Alehouse', 0.3, p.cash < goodPrice(s, m.market, 'm_ale', 'buy') ? 'Not enough coin.' : undefined); add('chat', 'Sit and hear the news', 'People', 1.5, time(1.5, 'rest')); }
  if (at === 'manor') {
    const due = m.obligations.filter((o) => o.state !== 'paid' && o.kind !== 'labour');
    add('pay_rent', due.length ? `Pay what you owe (${money(s, due.reduce((a, o) => a + (o.amount - o.done), 0))})` : 'Pay rent', 'Manor', 0.5, due.length ? undefined : 'Nothing is owed right now.');
    add('lease', 'Ask the steward to lease more land', 'Manor', 1, m.rep.lord < 45 ? 'The steward will not deal with you until you are in better standing.' : (x.leased ?? 0) >= s.year ? 'You already asked this year.' : undefined);
    add('freedom', `Ask to buy your freedom (${money(s, freedomPrice(s))})`, 'Manor', 1, m.status === 'free' ? 'You are already free.' : m.rep.lord < 60 ? 'The lord does not favour you enough yet (standing 60 needed).' : p.cash + stock(s, p, 'm_penny') * 4 < freedomPrice(s) ? 'You cannot afford it.' : undefined);
    add('hire_out', `Labour on the demesne for wages (${money(s, dayWage(s))} a day)`, 'Earn', 8, holy ? 'Not on a holy day.' : !x.work ? 'The bailiff has no work today.' : time(8, 'heavy'));
  }
  if (at === 'forest') {
    const w = m.wild;
    add('gather_wood', 'Gather fallen wood', 'Gather', 3, w.wood! < 5 ? 'The deadwood has been picked clean. Give it time.' : time(3, 'medium'));
    add('gather_hazel', 'Cut hazel rods (coppice)', 'Gather', 3, !hasTool(s, p, 'chop') ? 'You need a billhook or axe.' : w.hazel! < 4 ? 'The coppice needs time to regrow.' : time(3, 'medium'));
    add('forage', 'Forage (berries, nuts, mushrooms, herbs)', 'Gather', 3, (w.berries! + w.nuts! + w.mushrooms! + w.herbs!) < 3 ? 'Nothing much to find at this time of year.' : time(3, 'light'));
    if (s.opts.crime) add('poach', 'Poach a coney or deer (the lord’s game)', 'Risky', 4, time(4, 'medium'), 'A crime under forest law. You may be caught.');
  }
  if (at === 'river') {
    add('water', 'Fetch water for the house', 'Brook', 0.75, hasTool(s, p, 'bucket') || stock(s, p, 'm_bucket') ? time(0.75, 'light') : 'You need a bucket.');
    add('wash', 'Wash yourself and your clothes', 'Brook', 1, time(1, 'light'));
    add('fish', 'Fish with line and hook', 'Brook', 3, !hasTool(s, p, 'fish') ? 'You need a fishing line (town market).' : m.wild.fish! < 3 ? 'The fish are wary; leave them a while.' : time(3, 'light'));
  }
  if (at === 'town') {
    add('market', 'Browse Kingsford market', 'Market', 0.5, isSunday(s) ? 'No market on the Sabbath.' : m.hour > 17 ? 'The market has closed for the day.' : undefined);
    add('buy_beast', 'Buy or sell livestock', 'Market', 0.5, isSunday(s) ? 'No market on the Sabbath.' : undefined);
  }
  out.push(...warActions(s, p));
  return out;
}

function inSeason(doy: number, [a, b]: [number, number]): boolean { return a <= b ? doy >= a && doy <= b : doy >= a || doy <= b; }
export function ageOf2(s: GameState, b: Beast): number { return Math.floor((dayStamp(s) - b.born) / 365); }
export function dayWage(s: GameState): number {
  const m = M(s);
  let d = m.doy >= 205 && m.doy <= 255 ? 3 : 1.5; // harvest wages double
  if (ext_(s).plague && s.year >= 1349) d *= 1.8;
  return Math.round(d * 4);
}
export function freedomPrice(s: GameState): number { return (ext_(s).plague && s.year >= 1349 ? 160 : 240) * 4; }
function readyFoods(s: GameState, p: Person): Item[] {
  const locs = ext_(s).at === 'home' ? homeLocs(s, p) : ['p:' + p.id];
  return Object.values(s.world.items).filter((it) => it.owner === p.id && locs.includes(it.loc) && FOOD_POINTS[it.def] !== undefined && !NEEDS_COOKING.has(it.def) && !/m_(wheat|rye|barley|oats|peas|beans|flour|maslin|milk|honey)$/.test(it.def) && !isSpoiled(s, it))
    .sort((a, b) => ((itemDef(a.def).spoil ?? 999) - (itemDef(b.def).spoil ?? 999)) || (FOOD_POINTS[b.def]! - FOOD_POINTS[a.def]!));
}
function craftLock(s: GameState, p: Person, r: Recipe): string | undefined {
  for (const [id, n] of r.inputs) if (stock(s, p, id) < n) return `Needs ${n} × ${itemDef(id).name.toLowerCase()} (you have ${stock(s, p, id)}).`;
  if (r.tool && !hasTool(s, p, r.tool)) return `Needs a tool for this (${r.tool}).`;
  return undefined;
}
function recipeHint(s: GameState, r: Recipe): string { return `${r.inputs.map(([id, n]) => `${n} ${itemDef(id).name.replace(/ \(.*\)/, '').toLowerCase()}`).join(' + ')} → ${r.out[1]} ${itemDef(r.out[0]).name.replace(/ \(.*\)/, '').toLowerCase()}`; }
/** Seed for sowing: bought seed corn first, then your own threshed grain kept back as seed. */
export function seedStock(s: GameState, p: Person, cropId: string): number {
  const c = CROP[cropId]!;
  return stock(s, p, c.seed) + (c.kind === 'garden' ? 0 : stock(s, p, c.grain));
}
function useSeed(s: GameState, p: Person, cropId: string, n: number): void {
  const c = CROP[cropId]!;
  const a = Math.min(n, stock(s, p, c.seed));
  if (a) useUp(s, p, c.seed, a);
  if (n - a > 0) useUp(s, p, c.grain, n - a);
}
function ownOxen(s: GameState, p: Person): number { return Object.values(M(s).beasts).filter((b) => b.owner === p.id && b.sp === 'ox' && b.health > 30).length; }
function ploughHours(s: GameState, p: Person, pl: Plot): number { return Math.round((pl.field === 'croft' ? 16 : 6) * pl.acres / Math.max(1, workers(s, p) * 0.7) * 10) / 10; }
function ploughHint(s: GameState, p: Person, pl: Plot): string { return pl.field === 'croft' ? 'Dug with the spade.' : ownOxen(s, p) >= 2 && hasTool(s, p, 'plough') ? 'With your own team.' : `Hire the village plough team: ${money(s, Math.ceil(pl.acres) * 8)}.`; }
function reapHours(s: GameState, p: Person, pl: Plot): number { return Math.round((pl.field === 'croft' ? 6 : 10) * pl.acres / workers(s, p) * 10) / 10; }
function sowLock(s: GameState, p: Person, pl: Plot, cropId: string): string | undefined {
  const c = CROP[cropId]!;
  if (!inSeason(M(s).doy, c.sow)) return `${c.name} is sown between ${dateOfDoy(c.sow[0])} and ${dateOfDoy(c.sow[1])}.`;
  const need = Math.ceil(c.seedPerAcre * pl.acres);
  const have = seedStock(s, p, c.id);
  if (have < need) return `You need ${need} pecks of seed ${c.name.toLowerCase()} (seed corn or threshed grain; you have ${have}).`;
  if (pl.field !== 'croft' && c.kind === 'winter' && pl.field !== winterField(s)) return `By village custom, winter corn goes in the ${winterField(s)} this year.`;
  if (pl.field !== 'croft' && c.kind === 'spring' && pl.field !== springField(s)) return `By village custom, spring crops go in the ${springField(s)} this year.`;
  return undefined;
}
const FIELDS = ['North Field', 'South Field', 'East Field'];
export function winterField(s: GameState): string { const autumn = M(s).doy >= 200 ? 1 : 0; return FIELDS[(s.year + autumn - 1340 + 0) % 3]!; }
export function springField(s: GameState): string { return FIELDS[(s.year - 1340 + 1) % 3]!; }
export function fallowField(s: GameState): string { return FIELDS[(s.year - 1340 + 2) % 3]!; }
export function dateOfDoy(doy: number): string { let d = doy; for (const [n, len] of MONTHS) { if (d < len) return `${d + 1} ${n}`; d -= len; } return ''; }

export function expectedYield(s: GameState, pl: Plot): number {
  const c = pl.crop ? CROP[pl.crop] : undefined;
  if (!c) return 0;
  const f = (0.45 + pl.fert / 110) * (1 - pl.weeds / 220) * (1 - pl.pests / 200) * (1 - pl.dmg / 150) * (M(s).harvest / 100) * (cheatOn(s, 'bountifulHarvest') ? 1.6 : 1);
  return Math.max(0, c.yieldPerAcre * pl.acres * f);
}

/** Do an action. Returns a short narrative of what actually happened. */
export function medAct(s: GameState, p: Person, id: string, arg?: string): string {
  const a = medActions(s, p).find((x) => x.id === id && (arg === undefined || x.arg === arg));
  if (!a) return 'You can’t do that here.';
  if (a.locked) return a.locked;
  if (a.id.startsWith('w_')) return warAct(s, p, a.id);
  const m = M(s);
  const x = ext_(s);
  const rng = R(s);
  const n = p.needs!;
  const skillUp = (k: string, d: number) => { p.skills[k] = Math.min(100, Math.round(((p.skills[k] ?? 0) + d) * 10) / 10); };
  switch (id) {
    case 'eat': {
      const f = readyFoods(s, p)[0]!;
      const pts = FOOD_POINTS[f.def] ?? 20;
      const d = def(f);
      consume(s, f.id, 1);
      n.food = clamp(n.food + Math.min(60, pts * 1.4));
      if (d.use?.fx) applyEffect(s, p, { ...d.use.fx, food: 0 });
      passHours(s, p, 0.5, 'rest', false);
      return d.use?.text ?? `You ate the ${d.name.toLowerCase()}.`;
    }
    case 'drink': {
      if (x.at === 'alehouse' || (x.at === 'home' && stock(s, p, 'm_ale') && n.drink < 60 && x.water < 20)) { if (x.at === 'home') useUp(s, p, 'm_ale', 1); n.drink = 100; stat(p, 'happiness', 1); passHours(s, p, 0.2, 'rest', false); return 'A long drink of ale.'; }
      if (x.at === 'home') x.water = Math.max(0, x.water - 4);
      n.drink = 100; passHours(s, p, 0.2, 'rest', false);
      return x.at === 'river' ? 'Cold, clean water from the brook.' : 'A dipper of water from the butt.';
    }
    case 'rest': passHours(s, p, 1, 'rest', x.at !== 'home'); return 'You sat a while and got your breath back.';
    case 'sleep': return sleep(s);
    case 'craft': {
      const r = RECIPE[arg!]!;
      for (const [iid, q] of r.inputs) useUp(s, p, iid, q);
      const skill = p.skills[r.skill] ?? 0;
      const q = Math.round(clamp(30 + skill * 0.6 + rng.int(-10, 10)));
      gain(s, p, r.out[0], r.out[1], `Made by ${fullName(p)} (${r.name.toLowerCase()})`, q);
      passHours(s, p, r.hours, 'light', false);
      skillUp(r.skill, 1.5);
      return `${r.note} (+${r.out[1]} ${itemDef(r.out[0]).name.toLowerCase()}, quality ${q})`;
    }
    case 'repair_house': useUp(s, p, 'm_thatch', 1); useUp(s, p, 'm_clay', 1); x.house = clamp(x.house + 22); passHours(s, p, 4, 'heavy', true); skillUp('building', 2); return 'You patched the thatch and daubed the cracks. The draughts are fewer.';
    case 'family': {
      passHours(s, p, 2, 'rest', false);
      const fam = household(s, p).filter((h) => h !== p);
      for (const f of fam) { feel(s, f, p, 2, 1); stat(f, 'happiness', 2); }
      stat(p, 'happiness', 3); ext(p, 'stress', -4);
      const kid = fam.find((f) => ageOf(s, f) < 12);
      return kid ? `By the fire, ${kid.first} begged for a story. You told the one about the giant of the old barrow, and the whole household laughed.` : 'You sat by the fire together, talking over the day.';
    }
    case 'feed_hay': {
      const bs = Object.values(m.beasts).filter((b) => b.owner === p.id);
      const need = Math.max(1, Math.ceil(bs.reduce((t, b) => t + SPECIES_BY_ID[b.sp]!.winterFeed, 0) / 7));
      let fed = 0;
      for (let i = 0; i < need; i++) { if (useUp(s, p, 'm_hay', 1) || useUp(s, p, 'm_straw', 1)) fed++; }
      for (const b of bs) b.fed = clamp(b.fed + 60 * (fed / Math.max(1, need)));
      passHours(s, p, 0.5, 'light', true);
      return `You forked ${fed} truss${fed === 1 ? '' : 'es'} of fodder into the mangers.`;
    }
    case 'milk': {
      const cows = Object.values(m.beasts).filter((b) => b.owner === p.id && b.sp === arg && b.sex === 'f' && ageOf2(s, b) >= 2 && b.last !== dayStamp(s));
      let gallons = 0;
      for (const b of cows) { gallons += (SPECIES_BY_ID[b.sp]!.product!.perDay) * (0.5 + b.prod / 100) * (b.fed > 40 ? 1 : 0.5) * 2; b.last = dayStamp(s); }
      const g = Math.max(1, Math.round(gallons));
      gain(s, p, 'm_milk', g, `Milked from ${cows.map((b) => b.name).join(', ')}`);
      passHours(s, p, a.hours, 'light', false);
      skillUp('husbandry', 0.5);
      return `${g} gallon${g > 1 ? 's' : ''} of milk. It will sour in a couple of days — drink it, or make cheese or butter.`;
    }
    case 'eggs': { const dozen = Math.floor(x.eggBank / 12); const loose = Math.floor(x.eggBank) - dozen * 12; x.eggBank -= dozen * 12; if (dozen) gain(s, p, 'm_eggs', dozen, 'Collected from the hens'); passHours(s, p, 0.25, 'light', true); return dozen ? `You collected ${dozen} dozen eggs${loose ? ` (and left ${loose} for the next dozen)` : ''}.` : `Only ${loose} eggs so far — not yet a dozen.`; }
    case 'shear': {
      const ewes = Object.values(m.beasts).filter((b) => b.owner === p.id && b.sp === 'ewe' && b.last !== s.year);
      for (const b of ewes) b.last = s.year;
      gain(s, p, 'm_fleece', ewes.length, 'Shorn from the household’s sheep');
      passHours(s, p, 1.5, 'medium', true); skillUp('husbandry', 1);
      return `You sheared ${ewes.length} sheep: ${ewes.length} fleece${ewes.length > 1 ? 's' : ''} of wool.`;
    }
    case 'slaughter': {
      const pick = Object.values(m.beasts).filter((b) => b.owner === p.id && SPECIES_BY_ID[b.sp]?.meat).sort((b1, b2) => (b2.sp === 'pig' ? 1 : 0) - (b1.sp === 'pig' ? 1 : 0) || ageOf2(s, b2) - ageOf2(s, b1))[0]!;
      const sp = SPECIES_BY_ID[pick.sp]!;
      delete m.beasts[pick.id];
      for (const [iid, q] of sp.meat!.items) gain(s, p, iid, q, `From ${pick.name} the ${sp.name.toLowerCase()}`);
      if (!useUp(s, p, 'm_salt', 2)) { log(s, 'Without enough salt, some of the meat will not keep.', 'bad'); }
      passHours(s, p, 4, 'heavy', true);
      log(s, `${sp.meat!.note}`);
      return `${sp.meat!.note} (${sp.meat!.items.map(([iid, q]) => `${q} × ${itemDef(iid).name.toLowerCase()}`).join(', ')})`;
    }
    case 'coins_in': { const pennies = Math.floor(p.cash / 4); pay(s, p, -pennies * 4, 'Savings', 'Coins put in the strongbox'); spawn(s, 'm_penny', pennies, p.id, storeLoc(s, p, 'strongbox'), { prov: 'Savings' }); passHours(s, p, 0.1, 'rest', false); return `You counted ${pennies} silver pennies into the strongbox.`; }
    case 'coins_out': { const nn = stock(s, p, 'm_penny'); take(s, p.id, 'm_penny', nn, homeLocs(s, p)); pay(s, p, nn * 4, 'Savings', 'Coins taken from the strongbox'); passHours(s, p, 0.1, 'rest', false); return `You took ${nn} pennies from the strongbox into your purse.`; }
    case 'search': { const pl = s.world.places[s.world.homeOf[p.id]!]!; const found: string[] = []; for (const rid of pl.rooms) { const left = itemsAt(s, 'h:' + rid); for (const it of left) if (rng.chance(0.4 + p.stats.smarts / 300)) { it.loc = 'r:' + rid; it.hist.push({ y: s.year, t: `Found by ${fullName(p)}` }); found.push(it.label ?? def(it).name.toLowerCase()); if (it.def === 'm_old_coin') { /* old coins still spend */ } } s.world.rooms[rid]!.searched++; } passHours(s, p, 1, 'light', false); if (found.length) log(s, `Searching the cottage, I found ${found.join(', ')}.`, 'good'); return found.length ? `You found: ${found.join(', ')}.` : 'You turned the cottage over and found nothing new.'; }
    case 'plough': {
      const pl = m.plots.find((q) => q.id === arg)!;
      const own = ownOxen(s, p) >= 2 && hasTool(s, p, 'plough');
      const fee = pl.field === 'croft' || own ? 0 : Math.ceil(pl.acres) * 8;
      if (p.cash < fee) return `You need ${money(s, fee)} to hire the plough team.`;
      if (fee) { pay(s, p, -fee, 'Farm', `Hire of the village plough team for ${pl.name}`); const owner = person(s, M(s).reeve); if (owner) owner.cash += fee; }
      const h = Math.min(10, a.hours);
      passHours(s, p, h, 'heavy', true);
      pl.stage = 'ploughed'; pl.weeds = Math.max(0, pl.weeds - 25);
      skillUp('farming', 1.5);
      return pl.field === 'croft' ? 'You dug over the croft, row by row.' : `You ${own ? 'drove your team' : 'walked beside the hired team'} up and down until the strip lay ploughed.`;
    }
    case 'sow': {
      const [pid, cid] = arg!.split(':');
      const pl = m.plots.find((q) => q.id === pid)!;
      const c = CROP[cid!]!;
      useSeed(s, p, c.id, Math.ceil(c.seedPerAcre * pl.acres));
      pl.crop = c.id; pl.stage = 'sown'; pl.growth = 0; pl.sown = dayStamp(s); pl.weeds = 5; pl.pests = 0; pl.dmg = 0;
      passHours(s, p, Math.min(10, a.hours), 'medium', true);
      skillUp('farming', 1);
      log(s, `Sowed ${c.name.toLowerCase()} — ${pl.name}.`);
      return `You broadcast the seed by hand and harrowed it in. The rooks watched from the hedge.`;
    }
    case 'weed': { const pl = m.plots.find((q) => q.id === arg)!; pl.weeds = Math.max(0, pl.weeds - 35 * Math.min(1, workers(s, p) / 1.5)); passHours(s, p, Math.min(10, a.hours), 'medium', true); skillUp('farming', 0.5); return `Hours of hoeing thistles and dock. The ${pl.crop} looks better for it.`; }
    case 'harvest': return harvest(s, p, arg!);
    case 'manure': { const pl = m.plots.find((q) => q.id === arg)!; useUp(s, p, 'm_manure', 1); pl.fert = clamp(pl.fert + 10); passHours(s, p, 3, 'heavy', true); return 'You carted the muck out from the byre and spread it on the strips.'; }
    case 'mow': {
      const got = Math.round(5 * Math.min(2, workers(s, p)) * (m.weather.kind === 'rain' ? 0.6 : 1));
      gain(s, p, 'm_hay', got, `Mown from the common meadow, ${s.year}`);
      x.hay = (x.hay ?? 0) + 1;
      passHours(s, p, 8, 'heavy', true);
      return `Scythe, rake and pitchfork from dawn: ${got} trusses of hay${m.weather.kind === 'rain' ? ', though the rain spoiled some of it' : ''}.`;
    }
    case 'weekwork': {
      passHours(s, p, 8, 'heavy', true);
      x.owed = Math.max(0, x.owed - 1);
      m.rep.lord = clamp(m.rep.lord + 1);
      skillUp('farming', 0.5);
      return rng.pick(['You spent the day carting dung on the demesne under the reeve’s eye.', 'A day’s ploughing on the lord’s land. Your own strips will have to wait.', 'You threshed the lord’s barley in his great barn from dawn to dusk.', 'A day mending the manor’s hedges and ditches.']);
    }
    case 'hire_out': {
      const w = dayWage(s);
      passHours(s, p, 8, 'heavy', true);
      const lord = person(s, m.lord);
      if (lord) lord.cash -= w;
      pay(s, p, w, 'Wages', 'A day’s hired labour');
      x.work = false;
      n.food = clamp(n.food + 30);
      skillUp('farming', 0.5);
      // after the pestilence, wages above the old rates break the Statute of Labourers
      if (x.war?.wageLaw && x.plague && rng.chance(0.03)) {
        m.obligations.push({ id: newId(s, 'ob'), kind: 'fine', label: 'Fine under the Statute of Labourers for taking excess wages', due: dayStamp(s) + 21, amount: 12 * 4, done: 0, state: 'open' });
        return `A long day’s work for ${money(s, w)} — and the justices of labourers heard about it. You are fined ${money(s, 48)} for taking more than the old wage.`;
      }
      return `A long day’s work for ${money(s, w)} and your dinner.`;
    }
    case 'market': return 'MARKET';
    case 'buy_beast': return 'BEASTS';
    case 'shop_smith': return 'SMITH';
    case 'chat': return 'CHAT';
    case 'mass': {
      passHours(s, p, 1.5, 'rest', false);
      m.rep.church = clamp(m.rep.church + 2); m.rep.village = clamp(m.rep.village + 1);
      stat(p, 'happiness', 2); ext(p, 'stress', -3);
      const priest = person(s, m.priest);
      return `Father ${priest?.first ?? 'Simon'} said Mass in Latin; you understood the Paternoster and the Ave, and the sermon on the wise and foolish virgins. Afterwards the village lingered in the churchyard to talk.`;
    }
    case 'pray': passHours(s, p, 0.5, 'rest', false); ext(p, 'stress', -2); m.rep.church = clamp(m.rep.church + 0.5); return 'You knelt in the cool dark of the nave for a while.';
    case 'grind': {
      const wheat = stock(s, p, 'm_wheat');
      const toll = Math.max(1, Math.round(wheat / 16));
      useUp(s, p, 'm_wheat', wheat);
      gain(s, p, 'm_flour', wheat - toll, 'Ground at the lord’s mill');
      const miller = person(s, m.miller); if (miller) gain(s, miller, 'm_flour', toll, 'Multure taken at the mill');
      passHours(s, p, 1, 'light', true);
      return `The miller ground ${wheat} pecks of wheat and kept ${toll} as his toll. You carried home ${wheat - toll} pecks of flour.`;
    }
    case 'repair_tools': {
      const tools = Object.values(s.world.items).filter((it) => it.owner === p.id && def(it).cat === 'tool' && it.cond < 90);
      const cost = tools.length * 2;
      if (!tools.length) return 'Your tools are in good order.';
      if (p.cash < cost) return `The smith wants ${money(s, cost)} for the work.`;
      pay(s, p, -cost, 'Repairs', 'Smith’s work'); const smith = person(s, m.smith); if (smith) smith.cash += cost;
      for (const t of tools) t.cond = 100;
      passHours(s, p, 1, 'light', false);
      return `The smith ground and set ${tools.length} tool${tools.length > 1 ? 's' : ''} for ${money(s, cost)}.`;
    }
    case 'buy_ale': { const pr = goodPrice(s, m.market, 'm_ale', 'buy'); pay(s, p, -pr, 'Food', 'Ale at the alehouse'); const aw = person(s, m.alewife); if (aw) aw.cash += pr; n.drink = 100; stat(p, 'happiness', 2); passHours(s, p, 0.3, 'rest', false); return 'You drank a gallon of ale with the others by the fire. It was thin but welcome.'; }
    case 'pay_rent': {
      let paid = 0;
      for (const o of m.obligations.filter((q) => q.state !== 'paid' && q.kind !== 'labour')) {
        const want = o.amount - o.done;
        const give = Math.min(want, p.cash);
        if (give <= 0) break;
        pay(s, p, -give, o.kind === 'fine' ? 'Fines' : 'Rent', o.label);
        const lord = person(s, m.lord); if (lord) lord.cash += give;
        o.done += give; paid += give;
        if (o.done >= o.amount) o.state = 'paid';
      }
      passHours(s, p, 0.5, 'light', false);
      if (!paid) return 'Your purse is empty. Fetch coins from the strongbox or sell something first.';
      m.rep.lord = clamp(m.rep.lord + 2);
      return `You paid the steward ${money(s, paid)}. He wrote it in the account roll.`;
    }
    case 'lease': {
      x.leased = s.year;
      const vacancy = rng.chance(ext_(s).plague && s.year >= 1349 ? 0.9 : 0.35);
      passHours(s, p, 1, 'light', false);
      if (!vacancy) return 'The steward says no land is free this year. Come back when someone gives up a holding.';
      const acres = rng.pick([1, 2, 2, 3]);
      const rent = acres * (ext_(s).plague && s.year >= 1349 ? 6 : 10) * 4;
      m.plots.push({ id: 'l' + newId(s, ''), name: `Leased strips (${acres} ac)`, acres, field: springField(s), stage: 'stubble', growth: 0, fert: rng.int(40, 65), moist: 55, weeds: 30, pests: 0, dmg: 0, tenure: 'leased', rent, hist: [] });
      log(s, `I took a lease of ${acres} acre${acres > 1 ? 's' : ''} from the lord at ${money(s, rent)} a year.`, 'good');
      return `The steward entered it in the court roll: ${acres} acre${acres > 1 ? 's' : ''} in the ${springField(s)}, at ${money(s, rent)} a year.`;
    }
    case 'freedom': {
      const price = freedomPrice(s);
      if (p.cash < price) { const pennies = Math.min(stock(s, p, 'm_penny'), Math.ceil((price - p.cash) / 4)); if (pennies) { take(s, p.id, 'm_penny', pennies, homeLocs(s, p)); pay(s, p, pennies * 4, 'Savings', 'Coins from the strongbox'); } }
      if (p.cash < price) return 'You cannot raise enough coin.';
      pay(s, p, -price, 'Freedom', 'Manumission paid to the lord'); const lord = person(s, m.lord); if (lord) lord.cash += price;
      m.status = 'free'; x.owed = 0;
      spawn(s, 'm_charter', 1, p.id, storeLoc(s, p, 'strongbox'), { label: 'Charter of Manumission', prov: `Sealed by ${lord ? fullName(lord) : 'the lord'} in ${s.year}` });
      log(s, `I bought my freedom from ${lord ? fullName(lord) : 'the lord'} for ${money(s, price)}. I am a free man of ${VILLAGE}${p.gender === 'female' ? ' — a free woman' : ''}. My children will be born free.`, 'big');
      passHours(s, p, 1, 'light', false);
      return 'The lord’s seal pressed into the wax. You walked out of the manor house free.';
    }
    case 'gather_wood': { const got = Math.min(m.wild.wood!, rng.int(3, 6) + Math.round(workers(s, p))); m.wild.wood! -= got; gain(s, p, 'm_firewood', got, 'Gathered in the wood'); passHours(s, p, 3, 'medium', true); return `You gathered ${got} bundles of fallen wood and carried them home on your back.`; }
    case 'gather_hazel': { const got = Math.min(m.wild.hazel!, rng.int(2, 4)); m.wild.hazel! -= got; gain(s, p, 'm_hazel_rods', got, 'Cut from the coppice'); passHours(s, p, 3, 'medium', true); return `You cut ${got} bundles of hazel rods.`; }
    case 'forage': {
      const found: string[] = [];
      const tryGet = (k: string, item: string, max: number) => { const q = Math.min(m.wild[k]!, rng.int(0, max)); if (q > 0) { m.wild[k]! -= q; gain(s, p, item, q, 'Foraged in the wood'); found.push(`${q} × ${itemDef(item).name.toLowerCase()}`); } };
      tryGet('berries', 'm_berries', 3); tryGet('nuts', 'm_nuts', 3); tryGet('mushrooms', 'm_mushrooms', 2); tryGet('herbs', 'm_herbs', 3);
      passHours(s, p, 3, 'light', true); skillUp('foraging', 1);
      return found.length ? `You came back with ${found.join(', ')}.` : 'Hours of searching, and very little to show for it.';
    }
    case 'poach': return poach(s, p);
    case 'water': { x.water = 100; passHours(s, p, 0.75, 'light', true); return 'Two heavy buckets from the brook, twice over. The butt is full.'; }
    case 'wash': { n.clean = 100; for (const it of carried(s, p)) if (it.eq) it.cond = Math.min(100, it.cond + 1); passHours(s, p, 1, 'light', true); return m.weather.temp < 8 ? 'You washed in the brook. The cold took your breath away.' : 'You washed in the brook and beat your linen clean on the stones.'; }
    case 'fish': { const got = Math.min(m.wild.fish!, rng.int(0, 3) + Math.round((p.skills.fishing ?? 0) / 40)); m.wild.fish! -= got; if (got) gain(s, p, 'm_fish', got, 'Caught in the brook'); passHours(s, p, 3, 'light', true); skillUp('fishing', 1); return got ? `You caught ${got} fish.` : 'Not a bite all afternoon.'; }
  }
  return 'Nothing happened.';
}

function harvest(s: GameState, p: Person, plotId: string): string {
  const m = M(s);
  const pl = m.plots.find((q) => q.id === plotId)!;
  const c = CROP[pl.crop!]!;
  const total = Math.max(1, Math.round(expectedYield(s, pl) * R(s).float(0.9, 1.1)));
  const tithe = pl.field === 'croft' ? 0 : Math.round(total / 10);
  const kept = total - tithe;
  gain(s, p, c.sheaf, kept, `Harvested from ${pl.name}, ${s.year}`, Math.round(clamp(40 + pl.fert / 3 - pl.weeds / 4)));
  if (tithe) { const priest = person(s, m.priest); if (priest) gain(s, priest, c.sheaf, tithe, `Tithe from ${fullName(p)}`); }
  if (pl.field !== 'croft') gain(s, p, 'm_straw', Math.round(kept / 4), 'Straw from the harvest');
  const h = Math.min(10, reapHours(s, p, pl));
  passHours(s, p, h, 'heavy', true);
  pl.hist.unshift(c.id); pl.hist.length = Math.min(pl.hist.length, 4);
  pl.fert = clamp(pl.fert + c.fert);
  pl.stage = 'harvested'; pl.crop = undefined; pl.growth = 0;
  p.skills.farming = Math.min(100, (p.skills.farming ?? 0) + 2);
  log(s, `Harvested the ${c.name.toLowerCase()} (${pl.name}): ${total} ${pl.field === 'croft' ? '' : 'pecks '}${tithe ? `(${tithe} left in the field as the tithe)` : ''}.`.replace('  ', ' '), 'good');
  return `${c.kind === 'garden' ? 'You lifted and bundled the crop.' : 'Reaping from first light, binding sheaves, stooking them to dry, carting them home.'} ${kept} ${c.kind === 'garden' ? itemDef(c.sheaf).name.toLowerCase() : 'pecks’ worth of sheaves'} went into the loft${tithe ? `; every tenth sheaf was left for the church` : ''}.${c.kind !== 'garden' ? ' Thresh them over the winter.' : ''}`;
}

function poach(s: GameState, p: Person): string {
  const m = M(s);
  const rng = R(s);
  passHours(s, p, 4, 'medium', true);
  const deer = rng.chance(0.25) && m.wild.deer! > 2;
  const success = rng.chance(0.35 + (p.skills.foraging ?? 0) / 300);
  const caught = rng.chance(deer ? 0.3 : 0.15);
  const inc = { id: newId(s, 'inc'), kind: 'poaching', y: s.year, perp: p.id, victim: m.lord, place: 'forest', items: [] as string[], witnesses: caught ? [m.reeve] : [], evidence: caught ? 80 : 10, suspicion: caught ? 90 : 15, state: caught ? 'solved' as const : 'open' as const, pub: caught };
  s.world.incidents.push(inc);
  if (success) { if (deer) { m.wild.deer! -= 1; gain(s, p, 'm_venison', 1, 'Taken unlawfully from the lord’s wood'); } else { m.wild.coneys! -= 1; gain(s, p, 'm_rabbit', 2, 'Taken unlawfully from the lord’s warren'); } }
  if (caught) {
    const fine = deer ? 40 * 4 : 6 * 4;
    m.obligations.push({ id: newId(s, 'ob'), kind: 'fine', label: `Amercement for poaching ${deer ? 'a deer' : 'coneys'}`, due: dayStamp(s) + 21, amount: fine, done: 0, state: 'open' });
    m.rep.lord = clamp(m.rep.lord - (deer ? 20 : 8)); m.rep.village = clamp(m.rep.village - 2);
    p.justice.record.push({ crime: deer ? 'Poaching deer' : 'Poaching coneys', year: s.year, outcome: `Fined ${money(s, fine)} at the manor court` });
    addFact(s, p.id, 'crime', `was caught poaching ${deer ? 'the lord’s deer' : 'coneys'}`, true, [m.reeve], 9);
    log(s, `I was caught poaching ${deer ? 'a deer' : 'coneys'} in the lord’s wood. I will be fined ${money(s, fine)} at the next court.`, 'bad');
    return `The reeve caught you ${success ? 'with the game still warm' : 'setting snares'}. You will answer for it at the manor court: a fine of ${money(s, fine)}.`;
  }
  if (success) addFact(s, p.id, 'crime', `poached ${deer ? 'a deer' : 'coneys'} from the lord’s wood`, false, [], 7);
  return success ? `You came home after dark with ${deer ? 'a haunch of venison' : 'two coneys'} under a sack. No one saw — you think.` : 'You waited in the bracken for hours and caught nothing.';
}

// ------------------------------------------------------------ markets
export function currentMarket(s: GameState): MedState['market'] | undefined {
  const at = here(s);
  if (at === 'town') return ext_(s).town;
  if (at === 'green' && isMarketDay(s)) return M(s).market;
  if (at === 'smithy') return M(s).market;
  return undefined;
}
export function marketGoods(s: GameState, mk: MedState['market'], smithOnly = false): { id: string; name: string; stock: number; buy: number; sell: number }[] {
  const ids = Object.keys(mk.goods).filter((id) => !smithOnly || /sickle|knife|hoe|spade|nails|needle|flail|pitchfork|rake/.test(id));
  return ids.map((id) => ({ id, name: itemDef(id).name, stock: mk.goods[id]!.stock, buy: goodPrice(s, mk, id, 'buy'), sell: goodPrice(s, mk, id, 'sell') })).sort((a, b) => a.name.localeCompare(b.name));
}
export function marketBuy(s: GameState, p: Person, mkName: 'village' | 'town', id: string, qty: number): string {
  const mk = mkName === 'town' ? ext_(s).town : M(s).market;
  const g = mk.goods[id];
  if (!g || g.stock < qty) return 'Not enough in stock.';
  const unit = goodPrice(s, mk, id, 'buy');
  const total = unit * qty;
  const free = cheatOn(s, 'freeShopping');
  if (!free && p.cash < total) return `You need ${money(s, total)}.`;
  if (!free) pay(s, p, -total, 'Market', `${qty} × ${itemDef(id).name} at ${mkName === 'town' ? 'Kingsford' : 'the village'} market`);
  mk.cash += total;
  g.stock -= qty;
  gain(s, p, id, qty, `Bought at ${mkName === 'town' ? 'Kingsford' : VILLAGE} market for ${money(s, total)}`);
  s.world.trades.push({ y: s.year, d: M(s).doy, buyer: p.id, seller: 'market:' + mkName, item: id, qty, amt: total });
  if (s.world.trades.length > 200) s.world.trades.shift();
  passHours(s, p, 0.1, 'light', true);
  return `You bought ${qty} × ${itemDef(id).name.toLowerCase()} for ${free ? 'nothing (Infinity Mode)' : money(s, total)}.`;
}
export function marketSell(s: GameState, p: Person, mkName: 'village' | 'town', id: string, qty: number): string {
  const mk = mkName === 'town' ? ext_(s).town : M(s).market;
  if (!mk.goods[id]) mk.goods[id] = { id, base: GOODS[id]?.base ?? TOWN_GOODS[id]?.base ?? itemDef(id).price, stock: 0 };
  const have = countOf(s, p.id, id, homeLocs(s, p));
  if (have < qty) return `You only have ${have}.`;
  const total = goodPrice(s, mk, id, 'sell') * qty;
  if (mk.cash < total) return 'The traders don’t have that much coin left today.';
  take(s, p.id, id, qty, homeLocs(s, p));
  mk.goods[id]!.stock += qty;
  mk.cash -= total;
  pay(s, p, total, 'Market', `Sold ${qty} × ${itemDef(id).name}`);
  s.world.trades.push({ y: s.year, d: M(s).doy, buyer: 'market:' + mkName, seller: p.id, item: id, qty, amt: total });
  passHours(s, p, 0.1, 'light', true);
  return `You sold ${qty} × ${itemDef(id).name.toLowerCase()} for ${money(s, total)}.`;
}
export function beastPrice(s: GameState, sp: string, side: 'buy' | 'sell'): number {
  const base = SPECIES_BY_ID[sp]!.price * 4;
  const plague = ext_(s).plague && s.year >= 1349 ? 0.7 : 1;
  return Math.round(base * plague * (side === 'buy' ? 1.1 : 0.8));
}
export function buyBeast(s: GameState, p: Person, sp: string): string {
  const pr = beastPrice(s, sp, 'buy');
  const free = cheatOn(s, 'freeShopping');
  if (!free && p.cash < pr) return `A ${SPECIES_BY_ID[sp]!.name.toLowerCase()} costs ${money(s, pr)}.`;
  if (!free) pay(s, p, -pr, 'Livestock', `Bought a ${SPECIES_BY_ID[sp]!.name.toLowerCase()}`);
  const rng = R(s);
  const b: Beast = { id: newId(s, 'b'), sp, name: rng.pick(['Brownie', 'Daisy', 'Blackfoot', 'Whitey', 'Old Tom', 'Bess', 'Red', 'Star', 'Patch']), sex: sp === 'ox' ? 'm' : rng.chance(0.7) ? 'f' : 'm', born: dayStamp(s) - rng.int(1, 4) * 365, health: rng.int(65, 95), fed: 70, temper: rng.pick(['placid', 'skittish', 'stubborn', 'gentle']), prod: rng.int(40, 85), owner: p.id, trained: sp === 'ox' || sp === 'horse', offspring: 0, notes: [`Bought at market in ${s.year}`] };
  M(s).beasts[b.id] = b;
  return `You led home ${b.name}, a ${b.temper} ${SPECIES_BY_ID[sp]!.name.toLowerCase()}, for ${free ? 'nothing' : money(s, pr)}.`;
}
export function sellBeast(s: GameState, p: Person, beastId: string): string {
  const b = M(s).beasts[beastId];
  if (!b || b.owner !== p.id) return 'Not yours.';
  const pr = Math.round(beastPrice(s, b.sp, 'sell') * (0.5 + b.health / 200));
  delete M(s).beasts[beastId];
  pay(s, p, pr, 'Livestock', `Sold ${b.name}`);
  return `You sold ${b.name} for ${money(s, pr)}.`;
}

// ------------------------------------------------------------ the day ends
export function sleep(s: GameState): string {
  const p = player(s);
  const m = M(s);
  const x = ext_(s);
  const rng = R(s);
  const lines: string[] = [];
  // household supper and breakfast from the stores
  lines.push(...feedHousehold(s, p));
  // warmth: a fire if it's cold
  const cold = m.weather.temp < 9;
  if (cold) { if (useUp(s, p, 'm_firewood', 1) || useUp(s, p, 'm_peat', 1) || useUp(s, p, 'm_faggots', 1)) p.needs!.warmth = clamp(Math.max(p.needs!.warmth, 70) + 20 - (100 - x.house) / 5); else { p.needs!.warmth = clamp(p.needs!.warmth - 25); lines.push('No fuel for the fire — a bitterly cold night.'); for (const h of household(s, p)) if (h !== p) stat(h, 'health', -1); } }
  else p.needs!.warmth = clamp(p.needs!.warmth + 30);
  const n = p.needs!;
  n.energy = clamp((n.food > 25 && n.warmth > 25 ? 100 : 70) - (x.house < 30 ? 10 : 0));
  n.drink = x.water > 10 ? 90 : clamp(n.drink - 20);
  if (x.water > 0) x.water = Math.max(0, x.water - 6 * household(s, p).length);
  n.clean = clamp(n.clean - 9);
  if (n.drink < 20 && x.water <= 0) lines.push('The water butt is dry. Someone must go to the brook.');
  // the world moves on overnight
  advanceDay(s, lines);
  m.hour = 5.5;
  if (x.at !== 'home') x.at = 'home';
  const d = medDate(s);
  if (lines.length) m.events.push({ d: dayStamp(s), t: lines.join(' ').slice(0, 400) });
  if (m.events.length > 14) m.events.shift();
  void rng;
  return [`You slept. It is ${d.label}${d.feast ? ` — ${d.feast}` : ''}. ${weatherText(m.weather)}.`, ...lines].join(' ');
}

function useFuel(s: GameState, p: Person): boolean { return useUp(s, p, 'm_firewood', 1) || useUp(s, p, 'm_faggots', 1) || useUp(s, p, 'm_peat', 1); }

function feedHousehold(s: GameState, p: Person): string[] {
  const hh = household(s, p);
  const need = hh.reduce((t, h) => t + mealNeed(s, h), 0);
  const locs = homeLocs(s, p);
  let got = 0;
  let cooked = false;
  const foods = Object.values(s.world.items).filter((it) => it.owner === p.id && locs.includes(it.loc) && (FOOD_POINTS[it.def] ?? 0) > 0)
    .sort((a, b) => (isSpoiled(s, b) ? 1 : 0) - (isSpoiled(s, a) ? 1 : 0) || (NEEDS_COOKING.has(a.def) ? 1 : 0) - (NEEDS_COOKING.has(b.def) ? 1 : 0) || ((itemDef(a.def).spoil ?? 9999) - (itemDef(b.def).spoil ?? 9999)));
  // what's left in an opened sack from earlier days is eaten first
  const x = ext_(s);
  const fromBin = Math.min(x.bin ?? 0, need);
  got += fromBin; x.bin = (x.bin ?? 0) - fromBin;
  if (fromBin > 0) cooked = useFuel(s, p) || cooked;
  for (const it of foods) {
    if (got >= need) break;
    if (isSpoiled(s, it)) { delete s.world.items[it.id]; continue; }
    const pts = FOOD_POINTS[it.def]!;
    if (NEEDS_COOKING.has(it.def) && !cooked) { if (!useFuel(s, p)) continue; cooked = true; }
    const units = Math.min(it.qty, Math.ceil((need - got) / pts));
    consume(s, it.id, units);
    got += units * pts;
    if (got > need && NEEDS_COOKING.has(it.def)) { x.bin = (x.bin ?? 0) + (got - need); got = need; }
  }
  const share = Math.min(1, got / Math.max(1, need));
  const out: string[] = [];
  for (const h of hh) {
    if (!h.needs) h.needs = { food: 80, drink: 80, energy: 90, warmth: 80, clean: 70 };
    if (h === p) p.needs!.food = clamp(Math.max(p.needs!.food, 25 + 55 * share));
    else h.needs.food = clamp(30 + 60 * share);
    if (share < 0.6) { stat(h, 'health', -(0.6 - share) * 4); if (h !== p) { stat(h, 'happiness', -2); feel(s, h, p, -1); } }
  }
  if (share < 0.6) out.push(share < 0.25 ? 'The household went to bed hungry. There is almost nothing left in the meal chest.' : 'Supper was thin tonight; the stores are running low.');
  return out;
}

/** The world's day: weather, crops, beasts, markets, obligations, neighbours, births and deaths. */
function advanceDay(s: GameState, lines: string[]): void {
  const m = M(s);
  const x = ext_(s);
  const rng = R(s);
  const p = player(s);
  m.daysPlayed += 1;
  m.doy += 1;
  if (m.doy >= 365) { m.doy = 0; newYear(s, lines); }
  m.weather = rollWeather(s, rng);
  const w = m.weather;
  // is anyone hiring today? Almost always at harvest; after the pestilence, labour is scarce and work plentiful
  x.work = rng.chance(m.doy >= 205 && m.doy <= 255 ? 0.95 : x.plague && s.year >= 1349 ? 0.85 : 0.45);
  if ((w.kind === 'storm' && rng.chance(0.6)) || (w.kind === 'rain' && rng.chance(0.08))) { x.house = clamp(x.house - rng.int(2, 7)); if (w.kind === 'storm') lines.push('The storm tore at the thatch; the roof needs mending.'); }
  // crops
  for (const pl of m.plots) {
    pl.moist = clamp(pl.moist * 0.9 + w.wet * 0.1);
    if (pl.stage !== 'sown' || !pl.crop) continue;
    const c = CROP[pl.crop]!;
    const tf = w.temp < 3 ? 0.12 : w.temp < 7 ? 0.5 : w.temp > 26 ? 0.8 : 1;
    const mf = pl.moist < 18 ? 0.5 : pl.moist > 92 ? 0.75 : 1;
    pl.growth = Math.min(100, pl.growth + (100 / c.days) * tf * mf * 1.05);
    if (m.doy > 90 && m.doy < 240) pl.weeds = clamp(pl.weeds + 0.45);
    if (m.doy > 150 && m.doy < 230 && rng.chance(0.01)) pl.pests = clamp(pl.pests + rng.int(5, 20));
    if ((w.kind === 'storm') && pl.growth > 80) pl.dmg = clamp(pl.dmg + rng.int(3, 12));
    if (pl.growth >= 100) { pl.stage = 'ripe'; lines.push(`The ${c.name.toLowerCase()} is ripe (${pl.name}). Harvest it before it sheds.`); (pl as Plot & { ripeOn?: number }).ripeOn = dayStamp(s); }
  }
  for (const pl of m.plots) if (pl.stage === 'ripe') { const since = dayStamp(s) - ((pl as Plot & { ripeOn?: number }).ripeOn ?? dayStamp(s)); if (since > 21) pl.dmg = clamp(pl.dmg + 2); }
  for (const pl of m.plots) if ((pl.stage === 'harvested') && m.doy > 300) pl.stage = 'stubble';
  // beasts
  const grazing = m.doy > 95 && m.doy < 305;
  for (const b of Object.values(m.beasts)) {
    if (b.owner !== p.id) continue;
    const sp = SPECIES_BY_ID[b.sp]!;
    b.fed = clamp(b.fed - 12 + (grazing || sp.winterFeed === 0 ? 14 : w.kind === 'snow' || w.kind === 'frost' ? 0 : 6));
    if (b.fed < 25) b.health = clamp(b.health - 3); else b.health = clamp(b.health + 0.5);
    if (b.sp === 'hen' && inSeason(m.doy, sp.product!.season) && b.health > 30) x.eggBank += sp.product!.perDay * (0.5 + b.prod / 100);
    if (b.sp === 'hen' && !inSeason(m.doy, sp.product!.season)) x.eggBank += 0.08;
    if (rng.chance(0.0006) || b.health <= 0 || ageOf2(s, b) > sp.life + rng.int(0, 3)) { delete m.beasts[b.id]; lines.push(`${b.name} the ${sp.name.toLowerCase()} died${b.health <= 0 ? ' — the beast had been going hungry' : ''}.`); if (b.sp === 'cow' || b.sp === 'ox') gain(s, p, 'm_hide', 1, `Hide of ${b.name}`); continue; }
    if (b.sp === 'hen' && rng.chance(0.0012)) { delete m.beasts[b.id]; lines.push(`A fox took ${b.name} in the night.`); continue; }
    // spring births
    const sire = b.sp === 'hen' || b.sp === 'goose' ? Object.values(m.beasts).some((o) => o.owner === p.id && o.sp === b.sp && o.sex === 'm') : ['cow', 'ewe', 'pig', 'goat'].includes(b.sp);
    if (b.sex === 'f' && sire && ageOf2(s, b) >= (b.sp === 'hen' || b.sp === 'goose' ? 1 : 2) && m.doy === (b.sp === 'ewe' ? 90 : b.sp === 'cow' ? 100 : b.sp === 'pig' ? 110 : 120) && rng.chance(sp.birthChance)) {
      const k = rng.int(sp.litter[0], sp.litter[1]);
      for (let i = 0; i < k; i++) { const nb: Beast = { id: newId(s, 'b'), sp: b.sp, name: `${b.name}’s ${b.sp === 'cow' ? 'calf' : b.sp === 'ewe' ? 'lamb' : b.sp === 'pig' ? 'piglet' : 'young'}`, sex: rng.chance(0.5) ? 'f' : 'm', born: dayStamp(s), health: 80, fed: 70, temper: rng.pick(['placid', 'skittish', 'gentle']), prod: rng.int(40, 85), owner: p.id, offspring: 0, notes: [`Born to ${b.name}`] }; m.beasts[nb.id] = nb; }
      b.offspring += k;
      lines.push(`${b.name} gave birth to ${k} ${k > 1 ? sp.plural.toLowerCase() : 'young'}.`);
    }
  }
  // muck builds up over winter in the byre
  if (!grazing && Object.values(m.beasts).some((b) => b.owner === p.id && b.sp !== 'hen') && m.doy % 10 === 0) gain(s, p, 'm_manure', 1, 'From the byre');
  // wild resources regrow with the seasons
  const wild = m.wild;
  wild.wood = Math.min(260, wild.wood! + 2.5); wild.hazel = Math.min(70, wild.hazel! + 0.25); wild.fish = Math.min(70, wild.fish! + 0.6); wild.coneys = Math.min(120, wild.coneys! + 0.3);
  wild.herbs = m.doy > 100 && m.doy < 270 ? Math.min(40, wild.herbs! + 0.8) : Math.max(0, wild.herbs! - 0.5);
  wild.berries = m.doy > 210 && m.doy < 275 ? Math.min(60, wild.berries! + 2) : Math.max(0, wild.berries! - 1);
  wild.nuts = m.doy > 245 && m.doy < 305 ? Math.min(50, wild.nuts! + 1.5) : Math.max(0, wild.nuts! - 0.3);
  wild.mushrooms = m.doy > 240 && m.doy < 320 && w.wet > 40 ? Math.min(40, wild.mushrooms! + 1.5) : Math.max(0, wild.mushrooms! - 0.8);
  // markets: neighbours bring produce and buy what they need
  for (const mk of [m.market, x.town]) {
    const town = mk === x.town;
    for (const g of Object.values(mk.goods)) {
      const spec = (town ? TOWN_GOODS[g.id] : undefined) ?? GOODS[g.id];
      const target = (spec?.target ?? 10) * (town ? 2.5 : 1) / (GOODS[g.id]?.season?.(m.doy) ?? 1);
      g.stock = Math.max(0, Math.round(g.stock + (target - g.stock) * 0.04 + rng.normal(0, Math.max(0.5, target * 0.03))));
    }
    mk.cash = Math.round(mk.cash + ((town ? 60000 : 9000) - mk.cash) * 0.05);
  }
  // obligations: rent on quarter days, week-work every Monday
  const date = medDate(s);
  const q = CALENDAR.find((c) => c.doy === m.doy && c.kind === 'quarter');
  if (q && reeveInOffice(s)) lines.push(`${q.name.replace(' (rent due)', '')}: as reeve, your rent is remitted this quarter.`);
  else if (q) {
    const due = Math.round(m.status === 'free' ? 8 * 6 * 4 / 4 : 12 * 4) + Math.round(m.plots.filter((pl) => pl.tenure === 'leased').reduce((t, pl) => t + pl.rent, 0) / 4);
    m.obligations.push({ id: newId(s, 'ob'), kind: 'rent', label: `Quarter rent — ${q.name.replace(/ \(rent due\)/, '')} ${s.year}`, due: dayStamp(s) + 14, amount: due, done: 0, state: 'open' });
    lines.push(`${q.name.replace(' (rent due)', '')}: ${money(s, due)} rent is due at the manor within a fortnight.`);
  }
  for (const o of [...m.obligations]) if (o.state === 'open' && dayStamp(s) > o.due && o.kind !== 'labour') {
    o.state = 'late'; m.rep.lord = clamp(m.rep.lord - 5);
    if (o.kind !== 'fine') { m.obligations.push({ id: newId(s, 'ob'), kind: 'fine', label: `Fine for late payment (${o.label})`, due: dayStamp(s) + 21, amount: 3 * 4, done: 0, state: 'open' }); lines.push('You missed a payment to the manor. The steward has fined you.'); }
  }
  // everything overdue is carried as one arrears account; large arrears are taken in goods (distraint)
  const late = m.obligations.filter((o) => o.state === 'late');
  if (late.length > 1) {
    const total = late.reduce((t, o) => t + o.amount - o.done, 0);
    m.obligations = m.obligations.filter((o) => o.state !== 'late');
    m.obligations.push({ id: newId(s, 'ob'), kind: 'fine', label: 'Arrears owed to the manor', due: dayStamp(s), amount: total, done: 0, state: 'late' });
  }
  const arrears = m.obligations.find((o) => o.state === 'late');
  if (arrears && arrears.amount - arrears.done > 480 && m.doy % 28 === 0) {
    const beast = Object.values(m.beasts).filter((b) => b.owner === p.id).sort((a, b) => SPECIES_BY_ID[b.sp]!.price - SPECIES_BY_ID[a.sp]!.price)[0];
    const lord = person(s, m.lord);
    if (beast) { const v = SPECIES_BY_ID[beast.sp]!.price * 4; delete m.beasts[beast.id]; arrears.done += v; lines.push(`The bailiff took ${beast.name} the ${SPECIES_BY_ID[beast.sp]!.name.toLowerCase()} against your arrears.`); log(s, `The lord’s bailiff seized ${beast.name} for the arrears I owed.`, 'bad'); }
    else { const grain = ['m_wheat', 'm_barley', 'm_oats', 'm_peas', 'm_rye'].find((id) => stock(s, p, id) >= 8); if (grain) { useUp(s, p, grain, 8); if (lord) gain(s, lord, grain, 8, 'Taken in distraint'); arrears.done += Math.round(GOODS[grain]!.base * 4 * 8); lines.push('The bailiff carried off grain against your arrears.'); } }
    if (arrears.done >= arrears.amount) arrears.state = 'paid';
  }
  if (date.wd === 1 && m.status === 'villein' && (x.away || reeveInOffice(s))) x.owed = 0; // away at the war, or the reeve: excused
  else if (date.wd === 1 && m.status === 'villein') {
    if (x.owed > 1) { m.rep.lord = clamp(m.rep.lord - 3 * (x.owed - 1)); m.obligations.push({ id: newId(s, 'ob'), kind: 'fine', label: `Fine for ${x.owed - 1} day${x.owed > 2 ? 's' : ''} of week-work not done`, due: dayStamp(s) + 21, amount: (x.owed - 1) * 4, done: 0, state: 'open' }); lines.push('The reeve noted the week-work you did not do. You will be fined at court.'); }
    x.owed = 1 + (m.doy >= 210 && m.doy <= 245 ? 1 : 0);
  }
  m.obligations = m.obligations.filter((o) => o.state !== 'paid' || o.due > dayStamp(s) - 60);
  // household: pregnancy and births
  const sp = person(s, p.spouseId);
  const mother = p.gender === 'female' ? p : sp?.gender === 'female' ? sp : undefined;
  if (sp && sp.alive && mother && !x.pregnancy && ageOf(s, mother) >= 17 && ageOf(s, mother) <= 42 && rng.chance(0.0011)) { x.pregnancy = { due: dayStamp(s) + 270, father: mother === p ? sp.id : p.id }; lines.push(mother === p ? 'You are with child.' : `${sp.first} is with child.`); }
  if (x.pregnancy && dayStamp(s) >= x.pregnancy.due && mother) {
    const father = person(s, mother === p ? sp?.id : p.id) ?? sp!;
    const kid = makePerson(s, { birthYear: s.year, country: 'eng1340', city: VILLAGE, parents: [mother, father], last: p.last, wealthClass: 1 });
    kid.sig = true; kid.trade = 'Child'; kid.needs = { food: 80, drink: 80, energy: 90, warmth: 80, clean: 70 };
    relate(s, p, kid, 'child', 'parent', 90, 90);
    if (sp) relate(s, sp, kid, 'child', 'parent', 90, 90);
    delete x.pregnancy;
    log(s, `${kid.first} was born, and baptised the same day at St Mary’s.`, 'big');
    lines.push(`A child is born: ${kid.first}.`);
  }
  // historical events (Historical Mode follows the record; Alternate History may not)
  historyTick(s, lines);
  warDayTick(s, lines);
  // health & mortality for the player — daily share of a medieval annual hazard
  const age = bioAgeOf(s, p);
  const q2 = (age < 1 ? 0.2 : age < 5 ? 0.04 : age < 15 ? 0.01 : 0.012 * Math.exp(0.055 * (age - 20))) * clamp(Math.exp((60 - p.stats.health) / 25), 0.4, 6) * (x.plague && s.year >= 1348 && s.year <= 1349 && m.doy > 100 ? 25 : 1);
  if (p.stats.health < 25 && p.needs!.food < 20) lines.push('You are weak with hunger.');
  if (!survivesAll(s, p) && (p.stats.health <= 0 || rng.chance(Math.min(0.5, q2 / 365)))) {
    const cause = p.stats.health <= 0 ? (p.needs!.food < 15 ? 'Starvation' : p.needs!.warmth < 15 ? 'Cold and fever in the hungry winter' : 'Wasting sickness') : x.plague && s.year >= 1348 && s.year <= 1349 ? 'The great pestilence' : age > 55 ? 'Old age' : rng.pick(['A fever', 'The bloody flux', 'A wound that festered', 'A fall from a cart']);
    playerDies(s, cause);
    lines.push(`${fullName(p)} died. ${cause}.`);
    return;
  }
  if (survivesAll(s, p) && p.stats.health <= 0) p.stats.health = 1;
  if (cheatOn(s, 'noNeeds')) p.needs = { food: 100, drink: 100, energy: 100, warmth: 100, clean: 100 };
  if (cheatOn(s, 'perfectHealth')) { p.stats.health = 100; p.conditions = []; }
  // a daily snapshot for the Time Machine (weekly while days are being skipped on routine)
  if (!x.skipping || m.doy % 7 === 0) snapshot(s, 'day');
}

function historyTick(s: GameState, lines: string[]): void {
  const m = M(s);
  const x = ext_(s);
  const rng = R(s);
  // The Black Death reached Dorset in June 1348 and much of England by 1349.
  const arrives = x.history === 'historical' ? s.year === 1348 && m.doy === 200 : s.year >= 1345 && !x.plague && rng.chance(0.0004);
  if (arrives && !x.plague) {
    x.plague = s.year;
    log(s, 'News came up the road from the coast: a great pestilence is spreading through the towns. People die within days of falling ill.', 'bad');
    lines.push('A pestilence has come to England.');
    s.world.facts.push({ id: newId(s, 'f'), about: s.playerId, kind: 'history', text: 'lived through the coming of the great pestilence', y: s.year, pub: true, knownBy: [], w: 2 });
  }
  if (x.plague && (s.year === x.plague && m.doy > 220 || s.year === x.plague + 1 && m.doy < 160)) {
    for (const o of Object.values(s.people)) {
      if (!o.alive || o.id === s.playerId || o.city !== VILLAGE) continue;
      if (rng.chance(0.0022)) {
        o.alive = false; o.deathYear = s.year; o.deathCause = 'The great pestilence';
        const r = player(s).rels[o.id];
        if (r) { lines.push(`${fullName(o)} died of the pestilence.`); if (['parent', 'child', 'spouse', 'sibling'].includes(r.kind)) { log(s, `My ${r.kind} ${o.first} died of the pestilence.`, 'bad'); stat(player(s), 'happiness', -15); } }
      }
    }
  }
  if (x.plague && s.year === x.plague + 1 && m.doy === 200) log(s, 'The pestilence has passed, leaving half the village in the churchyard. There is land for anyone who will work it, and the lords must pay more for labour.', 'big');
}

function newYear(s: GameState, lines: string[]): void {
  const m = M(s);
  const rng = R(s);
  const p = player(s);
  snapshot(s, s.year % 10 === 9 ? 'decade' : 'year', `New Year ${s.year + 1}`);
  s.year += 1;
  s.journal.push({ year: s.year, age: ageOf(s, p), lines: [] });
  // the village harvest index for the coming season
  m.harvest = Math.round(clamp(rng.normal(100, 16), 55, 135));
  ext_(s).hay = 0;
  if (m.harvest < 75) { log(s, 'Wet spring, poor prospects: the old men say this will be a hungry year.', 'bad'); lines.push('A poor season is feared; grain is dear.'); }
  // ageing for everyone in the village
  for (const o of Object.values(s.people)) {
    if (!o.alive || o.id === p.id) continue;
    const a = ageOf(s, o);
    const q = (a < 1 ? 0.2 : a < 5 ? 0.04 : a < 15 ? 0.01 : 0.012 * Math.exp(0.055 * (a - 20)));
    if (o.city === VILLAGE && rng.chance(q) && !(cheatOn(s, 'protectFamily') && p.rels[o.id] && ['parent', 'child', 'spouse', 'sibling'].includes(p.rels[o.id]!.kind))) {
      o.alive = false; o.deathYear = s.year; o.deathCause = a < 5 ? 'A childhood fever' : a > 55 ? 'Old age' : rng.pick(['A fever', 'Consumption', 'An accident at harvest']);
      const r = p.rels[o.id];
      if (r) { log(s, `${fullName(o)} died (${o.deathCause.toLowerCase()}).`, ['parent', 'child', 'spouse', 'sibling'].includes(r.kind) ? 'bad' : 'neutral'); if (['parent', 'child', 'spouse', 'sibling'].includes(r.kind)) stat(p, 'happiness', -12); }
      continue;
    }
    if (a === 14 && o.trade === 'Child') o.trade = rng.pick(['Labourer', 'Servant', 'Dairymaid', 'Shepherd']);
    // village marriages and births among neighbours
    if (o.city === VILLAGE && o.gender === 'female' && o.spouseId && a >= 18 && a <= 40 && rng.chance(0.25)) {
      const f = person(s, o.spouseId);
      if (f?.alive) { const kid = makePerson(s, { birthYear: s.year, country: 'eng1340', city: VILLAGE, parents: [o, f], last: f.last, wealthClass: 1 }); kid.trade = 'Child'; kid.flags.keep = 1; relate(s, o, kid, 'child', 'parent', 85); relate(s, f, kid, 'child', 'parent', 85); }
    }
  }
  // the player ages
  const bioBefore = bioAgeOf(s, p);
  applyYearCheats(s, p);
  const target = 88 - Math.max(0, bioBefore - 25) * 0.9 - (100 - (p.needs?.food ?? 70)) * 0.1;
  stat(p, 'health', (target - p.stats.health) * 0.25);
  if (bioBefore > 30) stat(p, 'looks', -rng.float(0, 1.2));
  // the king’s tax on movable goods (a fifteenth), most years in the 1340s
  if (rng.chance(0.6)) {
    const movables = Object.values(m.beasts).filter((b) => b.owner === p.id).reduce((t, b) => t + SPECIES_BY_ID[b.sp]!.price, 0) * 4;
    if (movables > 120 * 4) { const tax = Math.round(movables / 15); m.obligations.push({ id: newId(s, 'ob'), kind: 'fine', label: `The king’s fifteenth (tax on movables) ${s.year}`, due: dayStamp(s) + 60, amount: tax, done: 0, state: 'open' }); log(s, `The king’s collectors assessed my goods for the fifteenth: ${money(s, tax)}.`); }
  }
  // rotation: fallow strips rest, and last year's fields come back into use
  for (const pl of m.plots) if (pl.field === fallowField(s) && pl.stage !== 'sown') { pl.stage = 'fallow'; pl.fert = clamp(pl.fert + 14); pl.weeds = clamp(pl.weeds + 10); }
}

/** Childhood in fast-forward: growing up in the household until old enough to work. */
export function growUp(s: GameState, toAge: number): void {
  const p = player(s);
  while (ageOf(s, p) < toAge) {
    const before = ageOf(s, p);
    while (ageOf(s, p) === before) {
      autoDay(s);
      if (!p.alive) return;
    }
    const a = ageOf(s, p);
    if (a === 5) log(s, 'I am old enough to scare crows from the fields and fetch water.');
    if (a === 8) { log(s, 'I mind the geese and help weed the croft.'); p.skills.farming = (p.skills.farming ?? 0) + 5; }
    if (a === 12) { log(s, 'I work in the fields with the grown-ups now.'); p.skills.farming = (p.skills.farming ?? 0) + 10; }
  }
}

/** Automated day (routine): eat, water, beasts, the season's work, sleep. */
export function autoDay(s: GameState): string[] {
  const p = player(s);
  const m = M(s);
  const x = ext_(s);
  const done: string[] = [];
  if (s.shift?.kind === 'campaign') { const r = autoCampaign(s); if (r) done.push(r); if (!p.alive) return done; }
  const tryAct = (id: string, arg?: string) => { const a = medActions(s, p).find((q) => q.id === id && (arg === undefined || q.arg === arg)); if (a && !a.locked) { const r = medAct(s, p, id, arg); done.push(r); return true; } return false; };
  if (ageOf(s, p) >= 7) {
    if (x.at !== 'home') travelTo(s, p, 'home');
    if (p.needs!.food < 60) tryAct('eat');
    if (x.water < 40) { travelTo(s, p, 'river'); tryAct('water'); travelTo(s, p, 'home'); }
    tryAct('eggs'); tryAct('milk', 'cow'); tryAct('milk', 'goat');
    if ((m.doy < 95 || m.doy > 305) && Object.values(m.beasts).some((b) => b.owner === p.id && b.fed < 50)) tryAct('feed_hay');
    const date = medDate(s);
    if (date.wd === 0) { travelTo(s, p, 'church'); tryAct('mass'); travelTo(s, p, 'home'); }
    else if (ageOf(s, p) >= 12) {
      travelTo(s, p, 'fields');
      if (x.owed > 0 && m.status === 'villein') tryAct('weekwork');
      else {
        const acts = medActions(s, p).filter((a) => !a.locked && ['harvest', 'sow', 'plough', 'weed'].includes(a.id));
        const sowable = (plotId: string) => { const pl = m.plots.find((q) => q.id === plotId)!; return CROPS.some((c) => (pl.field === 'croft') === (c.kind === 'garden') && !sowLock(s, p, { ...pl, stage: 'ploughed' }, c.id)); };
        const plough = acts.find((a) => a.id === 'plough' && sowable(a.arg!) && (m.plots.find((q) => q.id === a.arg)!.field === 'croft' || p.cash >= 8 * 4 || ownOxen(s, p) >= 2));
        const mow = acts.find((a) => a.id === 'mow');
        const pick = acts.find((a) => a.id === 'harvest') ?? acts.find((a) => a.id === 'sow') ?? plough ?? mow ?? acts.find((a) => a.id === 'weed');
        const lowFood = medSummary(s).days < 10;
        const sowingSoon = (m.doy >= 250 && m.doy <= 330) || (m.doy >= 40 && m.doy <= 120);
        const sheaves = ['m_sheaf_wheat', 'm_sheaf_rye', 'm_sheaf_barley', 'm_sheaf_oats', 'm_sheaf_peas'].reduce((t2, id) => t2 + stock(s, p, id), 0);
        const needSeed = sowingSoon && sheaves > 0 && m.plots.some((pl) => (pl.stage !== 'sown' && pl.stage !== 'ripe') && pl.field !== 'croft' && CROPS.some((c) => c.kind !== 'garden' && inSeason(m.doy + 10, c.sow) && seedStock(s, p, c.id) < c.seedPerAcre * pl.acres));
        const dues = m.obligations.filter((o) => o.state !== 'paid' && o.kind !== 'labour').reduce((t2, o) => t2 + o.amount - o.done, 0);
        if (needSeed && !pick?.id.startsWith('harvest')) { travelTo(s, p, 'home'); for (const r of ['thresh', 'thresh_rye', 'thresh_barley', 'thresh_oats', 'thresh_peas']) for (let i = 0; i < 3; i++) tryAct('craft', r); }
        else if (pick) tryAct(pick.id, pick.arg);
        else if (isMarketDay(s) && (dues > p.cash || lowFood)) { travelTo(s, p, 'green'); sellSurplus(s, p, done); }
        else if (isMarketDay(s) && m.doy > 240 && m.doy < 320 && stock(s, p, 'm_hay') < 25 && Object.values(m.beasts).some((b) => b.owner === p.id && SPECIES_BY_ID[b.sp]!.winterFeed > 0) && p.cash - dues > 40) { travelTo(s, p, 'green'); done.push(marketBuy(s, p, 'village', 'm_hay', Math.min(10, m.market.goods.m_hay?.stock ?? 0, Math.floor((p.cash - dues) / goodPrice(s, m.market, 'm_hay', 'buy'))))); }
        if (!pick && lowFood && isMarketDay(s) && p.cash - dues >= goodPrice(s, m.market, 'm_oats', 'buy') * 2) { travelTo(s, p, 'green'); const each = goodPrice(s, m.market, 'm_oats', 'buy'); const n2 = Math.min(m.market.goods.m_oats?.stock ?? 0, Math.floor((p.cash - dues) * 0.7 / each)); if (n2 > 0) done.push(marketBuy(s, p, 'village', 'm_oats', n2)); }
        else if (x.work && (lowFood || p.cash < 48)) tryAct('hire_out');
        else if (stock(s, p, 'm_firewood') < 10) { travelTo(s, p, 'forest'); tryAct('gather_wood'); }
        else { travelTo(s, p, 'home'); for (const r of ['thresh', 'thresh_barley', 'thresh_oats', 'thresh_peas', 'thresh_rye']) for (let i = 0; i < 4; i++) tryAct('craft', r); }
      }
      travelTo(s, p, 'home');
      const due = m.obligations.filter((o) => o.state !== 'paid' && o.kind !== 'labour').reduce((t, o) => t + o.amount - o.done, 0);
      if (due > 0 && p.cash >= due) { travelTo(s, p, 'manor'); tryAct('pay_rent'); travelTo(s, p, 'home'); }
      if (stock(s, p, 'm_pottage') < 4) { tryAct('craft', 'pottage') || tryAct('craft', 'pottage_peas'); }
    }
    if (x.house < 50) tryAct('repair_house');
    if (p.needs!.clean < 30 && medDate(s).wd === 6) { travelTo(s, p, 'river'); tryAct('wash'); travelTo(s, p, 'home'); }
  }
  if (x.at !== 'home') travelTo(s, p, 'home');
  done.push(sleep(s));
  return done;
}

/** Routine selling on market day: surplus beasts first, then spare grain and produce. */
function sellSurplus(s: GameState, p: Person, done: string[]): void {
  const m = M(s);
  const keep: Record<string, number> = { hen: 10, goose: 4, cow: 2, ox: 2, horse: 1, ewe: 6, goat: 2, pig: 2 };
  const by: Record<string, Beast[]> = {};
  for (const b of Object.values(m.beasts)) if (b.owner === p.id) (by[b.sp] ??= []).push(b);
  for (const [sp, list] of Object.entries(by)) {
    const extra = list.sort((a, b) => b.born - a.born).slice(keep[sp] ?? 2);
    for (const b of extra) done.push(sellBeast(s, p, b.id));
  }
  for (const id of ['m_cheese', 'm_butter', 'm_eggs', 'm_fleece', 'm_yarn']) { const n = stock(s, p, id); if (n > 2) done.push(marketSell(s, p, 'village', id, n - 2)); }
}

/** Skip ahead several days on routine, stopping early if something needs your attention. */
export function skipDays(s: GameState, days: number): { days: number; stopped?: string; notes: string[] } {
  const p = player(s);
  const notes: string[] = [];
  const xs = ext_(s);
  xs.skipping = days > 1;
  try { return skipLoop(s, p, days, notes); } finally { xs.skipping = false; }
}
function skipLoop(s: GameState, p: Person, days: number, notes: string[]): { days: number; stopped?: string; notes: string[] } {
  for (let i = 0; i < days; i++) {
    const famBefore = household(s, p).length;
    const before = s.journal.reduce((t, y) => t + y.lines.length, 0);
    autoDay(s);
    if (!p.alive) return { days: i + 1, stopped: 'You died.', notes };
    const big = s.journal.flatMap((y) => y.lines).slice(before).filter((l) => l.tone === 'big' || l.tone === 'bad');
    notes.push(...big.map((l) => l.t));
    const xw = ext_(s);
    if (p.stats.health < 30 && (xw.hwarned ?? 0) < dayStamp(s) - 14) { xw.hwarned = dayStamp(s); return { days: i + 1, stopped: 'Your health is failing.', notes }; }
    if (household(s, p).length !== famBefore) return { days: i + 1, stopped: 'Something has happened in the family.', notes };
    if (big.some((l) => l.tone === 'big')) return { days: i + 1, stopped: 'Something important happened.', notes };
    const food = medSummary(s).food;
    const low = food < household(s, p).reduce((t, h) => t + mealNeed(s, h), 0) * 3;
    const x = ext_(s);
    if (low && (x.warned ?? 0) < dayStamp(s) - 14) { x.warned = dayStamp(s); return { days: i + 1, stopped: 'The meal chest is nearly empty.', notes }; }
    if (M(s).plots.some((pl) => pl.stage === 'ripe') && !medActions(s, p).length) return { days: i + 1, notes };
  }
  return { days, notes };
}

/**
 * Time passing while you are away from the village (at the war, or marching on London).
 * The household eats from the stores, brings in any ripe crop, feeds the beasts and pays
 * the manor from your purse; you are excused week-work. Returns the notable news.
 */
export function awayDays(s: GameState, days: number): string[] {
  const p = player(s);
  const m = M(s);
  const x = ext_(s);
  const notes: string[] = [];
  x.away = true;
  const wasSkipping = x.skipping;
  x.skipping = true;
  try {
    for (let i = 0; i < days && p.alive; i++) {
      const lines: string[] = [];
      const hh = household(s, p);
      const helpers = hh.filter((h) => h.id !== p.id && ageOf(s, h) >= 12);
      if (hh.length > 1) {
        // the family eats from the stores; when they run short, casual work and gleaning keep them on half rations
        const need = hh.filter((h) => h.id !== p.id).reduce((t, h) => t + mealNeed(s, h), 0);
        if (helpers.length && medSummary(s).food < need) x.bin = (x.bin ?? 0) + Math.round(need * 0.5);
        const hp = p.stats.health;
        feedHousehold(s, p);
        p.stats.health = hp; // you eat from the army’s carts
      }
      const before = s.journal.reduce((t, y) => t + y.lines.length, 0);
      advanceDay(s, lines);
      if (!p.alive) break;
      notes.push(...s.journal.flatMap((y) => y.lines).slice(before).filter((l) => l.tone === 'big' || l.tone === 'bad').map((l) => l.t));
      // you eat from the army’s carts
      p.needs = { food: 70, drink: 75, energy: 70, warmth: 65, clean: 25 };
      m.hour = 5.5;
      x.at = 'home';
      if (!helpers.length) continue;
      for (const pl of m.plots) if (pl.stage === 'ripe') { harvest(s, p, pl.id); notes.push(`Your family brought in the ${pl.name}.`); }
      for (const b of Object.values(m.beasts)) if (b.owner === p.id && b.fed < 45 && SPECIES_BY_ID[b.sp]!.winterFeed > 0 && useUp(s, p, 'm_hay', 1)) b.fed = clamp(b.fed + 40);
      x.water = Math.max(x.water, 60);
      for (const o of m.obligations.filter((q) => q.state !== 'paid' && q.kind !== 'labour' && q.due - dayStamp(s) <= 3)) {
        const give = Math.min(o.amount - o.done, p.cash);
        if (give <= 0) break;
        pay(s, p, -give, o.kind === 'fine' ? 'Fines' : 'Rent', `${o.label} (paid by the household)`);
        o.done += give;
        if (o.done >= o.amount) o.state = 'paid';
      }
      p.needs = { food: 70, drink: 75, energy: 70, warmth: 65, clean: 25 };
      m.hour = 5.5;
    }
  } finally {
    x.away = false;
    x.skipping = wasSkipping;
  }
  return notes;
}

export function medSummary(s: GameState): { food: number; days: number } {
  const p = player(s);
  const food = (ext_(s).bin ?? 0) + Object.values(s.world.items).filter((it) => it.owner === p.id && FOOD_POINTS[it.def]).reduce((t, it) => t + (FOOD_POINTS[it.def] ?? 0) * it.qty, 0);
  const need = household(s, p).reduce((t, h) => t + mealNeed(s, h), 0);
  return { food, days: Math.floor(food / Math.max(1, need)) };
}

/** Courtship ends in marriage at the church door (opposite-sex, as the Church then required). */
export function marryLock(s: GameState, p: Person, o: Person): string | undefined {
  if (!o.alive) return 'They have died.';
  if (ageOf(s, p) < 14 || ageOf(s, o) < 14) return 'Too young to marry, even by the custom of the day.';
  if (p.spouseId) return 'You are already married.';
  if (o.spouseId) return `${o.first} is married.`;
  if (p.gender === o.gender || p.gender === 'nonbinary' || o.gender === 'nonbinary') return 'The Church of this time only marries a man and a woman.';
  if ((o.rels[p.id]?.aff ?? 0) < 70) return `${o.first} isn’t ready to marry you.`;
  return undefined;
}
export function marry(s: GameState, p: Person, otherId: string): string {
  const o = person(s, otherId)!;
  const why = marryLock(s, p, o);
  if (why) return why;
  const merchet = M(s).status === 'villein' ? 24 : 0;
  const feast = 24 * 4;
  if (p.cash < merchet + feast && !cheatOn(s, 'freeShopping')) return `You need ${money(s, merchet + feast)} for the wedding ale${merchet ? ' and the lord’s merchet fee' : ''}.`;
  if (!cheatOn(s, 'freeShopping')) { pay(s, p, -(merchet + feast), 'Wedding', `Wedding ale${merchet ? ' and merchet' : ''}`); const lord = person(s, M(s).lord); if (lord && merchet) lord.cash += merchet; }
  p.spouseId = o.id; o.spouseId = p.id;
  p.rels[o.id]!.kind = 'spouse'; o.rels[p.id]!.kind = 'spouse';
  o.flags.leftHome = 0;
  o.needs ??= { food: 80, drink: 80, energy: 90, warmth: 80, clean: 70 };
  feel(s, o, p, 10, 10, 5, { t: 'our wedding at the church door', w: 15 });
  log(s, `I married ${fullName(o)} at the door of St Mary’s. The whole village drank our health.`, 'big');
  return `Banns read, vows said at the church door, and ale for the whole village. ${o.first} is your ${o.gender === 'female' ? 'wife' : 'husband'}.`;
}

export { CROPS, GOODS, RECIPES };
