// The American frontier: a life from St. Louis in 1850, lived a year at a time.
// Take a wagon train west (the trail played as situations); work a claim in the
// gold fields (played as situations); file a homestead; ride for the Pony
// Express; serve in the Civil War (battles played as situations); wear a
// sheriff’s badge. Origins matter, as they did: Chinese miners paid the foreign
// miners’ tax and could not become citizens, vote or homestead; Californios lost
// their ranchos to the Land Commission; women could homestead as heads of
// household but could vote only where a territory or state allowed it. The West
// was taken from the peoples who lived there, and the chronicle says so.
// Deterministic: R(s) only.
import type { GameState, Person, Gender, ActiveShift } from '../types.js';
import type { WestState } from './wtypes.js';
import { clamp } from '../rng.js';
import { R, player, person, ageOf, log, fullName, relate, pay, stat, ext, money, use, useCount } from '../core.js';
import { makePerson, takenNames } from '../people.js';
import { emptyState, playerDies, checkAchievements, ERA_HOOKS } from '../sim.js';
import { snapshot } from '../chrono.js';
import { addFact } from '../worldtick.js';
import { survivesAll, applyYearCheats } from '../cheats.js';
import { cheatOn } from '../cheatflags.js';
import { shiftNames, shiftView, shiftChoose, finishShift, SHIFT_HOOKS } from '../shifts.js';
import { rollEraEvents } from '../events.js';
import { deckCards } from '../content.js';
import {
  USD, WEST_START, WEST_C, WEST_CLASS_NAME, WEST_ORIGIN_NAME, presidentOf, WEST_CHRONICLE, westWarIn, WEST_TRADES, WEST_TRADE_BY_ID,
  WEST_ARMY, WEST_LAW, LAND_YIELD, LAND_PRICE, TRAIL_COST,
  type WestClass, type WestOrigin, type WestRegion, type WestWar, type WestRank,
} from '../../content/frontier.js';

export function WS(s: GameState): WestState { if (!s.west) throw new Error('Not a frontier game'); return s.west; }
export const yearLabel = (y: number): string => `${y}`;
const man = (p: Person) => p.gender === 'male';
const TRACKS = { army: WEST_ARMY, law: WEST_LAW } as const;
export function careerRank(g: WestState): WestRank | undefined { return g.career ? TRACKS[g.career.track][g.career.rank] : undefined; }
const hist = (s: GameState) => WS(s).history === 'historical';
const citizen = (g: WestState) => g.origin !== 'chinese';
const SURNAMES: Record<WestOrigin, readonly string[]> = {
  american: ['Smith', 'Johnson', 'Brown', 'Miller', 'Davis', 'Wilson', 'Clark', 'Walker', 'Hall', 'Young', 'Allen', 'Baker', 'Carter', 'Mitchell', 'Turner'],
  irish: ['Murphy', 'Kelly', 'O’Brien', 'Sullivan', 'Ryan', 'Byrne', 'Doyle', 'McCarthy', 'Walsh', 'O’Neill'],
  german: ['Schmidt', 'Müller', 'Schneider', 'Fischer', 'Weber', 'Becker', 'Wagner', 'Hoffmann', 'Koch', 'Busch'],
  chinese: ['Wong', 'Lee', 'Chan', 'Chin', 'Ng', 'Leung', 'Yee', 'Fong', 'Lum', 'Jow'],
  californio: ['Vallejo', 'Castro', 'Pico', 'Alvarado', 'Sepúlveda', 'Estudillo', 'Bandini', 'Carrillo', 'Peralta', 'Soto'],
};
const GIVEN: Record<WestOrigin, { male: readonly string[]; female: readonly string[] }> = {
  american: { male: ['John', 'William', 'James', 'George', 'Charles', 'Thomas', 'Joseph', 'Henry', 'Samuel', 'David', 'Benjamin', 'Isaac', 'Andrew', 'Jesse', 'Elijah', 'Wyatt', 'Levi', 'Abraham', 'Daniel', 'Jacob'], female: ['Mary', 'Sarah', 'Elizabeth', 'Martha', 'Nancy', 'Margaret', 'Susan', 'Rebecca', 'Hannah', 'Harriet', 'Clara', 'Emma', 'Abigail', 'Rachel', 'Eliza', 'Laura', 'Lydia', 'Lucy'] },
  irish: { male: ['Patrick', 'Michael', 'John', 'James', 'Thomas', 'Daniel', 'Dennis', 'Timothy', 'Cornelius', 'Bartholomew'], female: ['Bridget', 'Mary', 'Catherine', 'Margaret', 'Ellen', 'Honora', 'Johanna', 'Anne', 'Julia', 'Nora'] },
  german: { male: ['Johann', 'Wilhelm', 'Friedrich', 'Heinrich', 'Karl', 'Georg', 'Ludwig', 'August', 'Konrad', 'Jakob'], female: ['Anna', 'Maria', 'Katharina', 'Elisabeth', 'Margaretha', 'Sophia', 'Christina', 'Louisa', 'Wilhelmina', 'Magdalena'] },
  chinese: { male: ['Ah Sing', 'Ah Lum', 'Kwong', 'Sing', 'Chung', 'Hong', 'Kee', 'Wah', 'Yung', 'Lai'], female: ['Ah Toy', 'Mei', 'Lan', 'Ying', 'Sum', 'Yuet', 'Kam', 'Siu'] },
  californio: { male: ['José', 'Mariano', 'Pío', 'Juan Bautista', 'Andrés', 'Salvador', 'Ignacio', 'Tiburcio', 'Joaquín', 'Antonio'], female: ['María', 'Josefa', 'Encarnación', 'Guadalupe', 'Rosa', 'Concepción', 'Teresa', 'Luisa'] },
};
/** How people of each origin looked, for those whose parents the game does not know. */
const TINT: Record<WestOrigin, { skin: [number, number]; hair: [number, number]; eyes: number[] }> = {
  american: { skin: [0, 1], hair: [0, 4], eyes: [0, 1, 2, 3, 4] }, irish: { skin: [0, 0], hair: [1, 4], eyes: [1, 1, 2, 3] }, german: { skin: [0, 1], hair: [1, 4], eyes: [1, 1, 2, 3, 0] },
  chinese: { skin: [1, 2], hair: [0, 0], eyes: [4, 4, 0] }, californio: { skin: [1, 4], hair: [0, 1], eyes: [0, 4, 4] },
};
function birth(s: GameState, o: { birthYear: number; gender?: Gender; parents?: Person[]; region: string; first?: string; last?: string; origin: WestOrigin }): Person {
  const x = makePerson(s, { birthYear: o.birthYear, country: WEST_C, city: o.region, wealthClass: 1, ...(o.parents ? { parents: o.parents } : {}), ...(o.gender ? { gender: o.gender } : {}), ...(o.first ? { first: o.first } : {}) });
  const given = GIVEN[o.origin];
  if (!o.first) { const taken = takenNames(s, o.parents ?? []); const pool = (x.gender === 'male' ? given.male : given.female).filter((n) => !taken.has(n)); x.first = R(s).pick(pool.length ? pool : x.gender === 'male' ? given.male : given.female); }
  x.last = o.last ?? R(s).pick(SURNAMES[o.origin]);
  if (o.origin === 'chinese') x.flags.sf = 1;
  if (!o.parents?.length) { const t = TINT[o.origin]; const rng = R(s); x.look.skin = rng.int(t.skin[0], t.skin[1]); x.look.hairColor = rng.int(t.hair[0], t.hair[1]); x.look.eyes = rng.pick(t.eyes); }
  if (o.first) x.first = o.first;
  return x;
}

// ------------------------------------------------------------ a new life
export interface WestStart { seed?: number; first?: string; gender?: Gender; cls?: WestClass; origin?: WestOrigin; start?: 'born' | 'youth' | 'adult'; history?: 'historical' | 'alternate' }
const START: Record<WestClass, { land: number; cash: number; standing: number; trade?: string }> = {
  farmer: { land: 1, cash: 60, standing: 20, trade: 'farmer' },
  laborer: { land: 0, cash: 25, standing: 10, trade: 'laborer' },
  storekeeper: { land: 0, cash: 600, standing: 30, trade: 'store' },
  rancher: { land: 5, cash: 300, standing: 30 },
  gentleman: { land: 2, cash: 6000, standing: 50 },
};

export function newWestGame(o: WestStart = {}): GameState {
  const seed = (o.seed ?? Math.floor(Math.random() * 2 ** 31)) >>> 0;
  const s = emptyState(seed, WEST_START);
  s.era = 'frontier';
  const rng = R(s);
  const origin: WestOrigin = o.origin ?? 'american';
  const cls = origin === 'chinese' && (o.cls === 'gentleman' || o.cls === 'rancher') ? 'laborer' : o.cls ?? 'farmer';
  const st = START[cls];
  const region: WestRegion = origin === 'chinese' || origin === 'californio' ? 'California' : 'St. Louis';
  const myAge = o.start === 'born' ? 0 : o.start === 'adult' ? 20 : 16;
  const fam = rng.pick(SURNAMES[origin]);
  const father = birth(s, { birthYear: WEST_START - myAge - rng.int(26, 38), gender: 'male', region, last: fam, origin });
  const mother = birth(s, { birthYear: WEST_START - myAge - rng.int(19, 28), gender: 'female', region, last: fam, origin });
  relate(s, father, mother, 'spouse', 'spouse', rng.int(45, 80)); father.spouseId = mother.id; mother.spouseId = father.id;
  const me = birth(s, { birthYear: WEST_START - myAge, parents: [father, mother], region, last: fam, origin, ...(o.gender ? { gender: o.gender } : {}), ...(o.first ? { first: o.first } : {}) });
  s.playerId = me.id; me.wasPlayer = true; me.sig = true;
  relate(s, me, father, 'parent', 'child', 70, 80);
  relate(s, me, mother, 'parent', 'child', 80, 85);
  for (let i = 0; i < rng.int(1, 4); i++) {
    const sb = birth(s, { birthYear: Math.max(mother.birthYear + 15, WEST_START - rng.int(Math.max(0, myAge - 8), myAge + 8)), parents: [father, mother], region, last: fam, origin });
    if (ageOf(s, sb) < 0) continue;
    relate(s, me, sb, 'sibling', 'sibling', rng.int(45, 80)); sb.sig = true; sb.flags.keep = 1;
  }
  for (const x of [father, mother]) { x.sig = true; x.flags.keep = 1; }
  father.trade = cls === 'gentleman' ? 'A banker' : cls === 'rancher' ? 'Rancher' : WEST_TRADE_BY_ID[st.trade ?? 'farmer']!.name;
  mother.trade = cls === 'gentleman' ? 'Mistress of the house' : origin === 'chinese' ? 'Laundry' : 'Keeping house';
  const patron = birth(s, { birthYear: WEST_START - rng.int(40, 58), gender: 'male', region, last: rng.pick(SURNAMES[origin === 'chinese' ? 'chinese' : 'american']), origin: origin === 'chinese' ? 'chinese' : 'american' });
  patron.trade = origin === 'chinese' ? 'President of the Sam Yup company' : cls === 'gentleman' ? 'A Congressman' : 'A merchant on the levee'; patron.sig = true; patron.flags.keep = 1; patron.cash = USD(50000);
  relate(s, me, patron, 'boss', 'coworker', 40, 35);
  for (let i = 0; i < 5; i++) {
    const n = birth(s, { birthYear: WEST_START - myAge - rng.int(-4, 10), region, origin: rng.chance(0.7) ? origin : 'american' });
    n.trade = ageOf(s, n) < 12 ? 'Child' : rng.pick(['Farmer', 'Labourer', 'Blacksmith', 'Freighter', 'Laundry', 'Storekeeper', 'Miner']);
    n.sig = true; n.flags.keep = 1;
    if (myAge >= 6) relate(s, me, n, 'friend', 'friend', rng.int(35, 65));
  }
  const tradeId = st.trade && !man(me) && WEST_TRADE_BY_ID[st.trade]!.who === 'men' ? (origin === 'chinese' ? 'laundry' : 'seamstress') : st.trade;
  s.west = { cls, origin, history: o.history ?? 'historical', region, land: origin === 'californio' && cls !== 'laborer' ? st.land + 6 : st.land, standing: st.standing, campaigns: 0, claims: 0, votes: 0, seen: [], news: [],
    ...(tradeId && myAge >= 14 ? { trade: { id: tradeId, skill: 30, since: WEST_START } } : {}) };
  if (myAge >= 16) me.cash = USD(st.cash); else father.cash = USD(st.cash);
  me.trade = occupation(s, me);
  log(s, `I was ${myAge ? `born ${myAge} years ago` : 'born'} ${region === 'St. Louis' ? 'in St. Louis, on the Mississippi' : origin === 'chinese' ? 'in Guangdong, and came to San Francisco on a ship' : 'in California, in the old Mexican province'}, to a ${WEST_ORIGIN_NAME[origin]} family. ${WEST_CLASS_NAME[cls]}.`, 'big');
  if (myAge > 0) log(s, `It is ${s.year}. ${presidentOf(s.year)} is in the White House. I am ${fullName(me)}, ${myAge} years old.`, 'neutral');
  chronicle(s, me);
  snapshot(s, 'year', `Start · ${s.year}`);
  return s;
}

// ------------------------------------------------------------ helpers
function household(s: GameState, p: Person): Person[] {
  const out = [p];
  const sp = person(s, p.spouseId);
  if (sp?.alive) out.push(sp);
  for (const id of p.children) { const c = person(s, id); if (c?.alive && ageOf(s, c) < 18) out.push(c); }
  for (const id of p.parents) { const c = person(s, id); if (c?.alive && ageOf(s, c) >= 60) out.push(c); }
  return out;
}
function supported(s: GameState, p: Person): boolean { return ageOf(s, p) < 18 && p.parents.some((id) => person(s, id)?.alive); }
function head(s: GameState, p: Person): Person { if (!supported(s, p)) return p; return p.parents.map((id) => person(s, id)).find((x) => x?.alive) ?? p; }
function spend(s: GameState, p: Person, f: number, what: string): void { const h = head(s, p); if (h === p) pay(s, p, -f, 'Living', what); else h.cash -= f; }
function purse(s: GameState, p: Person): number { return head(s, p).cash; }
function news(s: GameState, t: string, tone: 'good' | 'bad' | 'neutral' | 'big' = 'neutral'): void { log(s, t, tone); WS(s).news.push(t); }
export function occupation(s: GameState, p: Person): string {
  const g = WS(s);
  const age = ageOf(s, p);
  if (age < 6) return 'Child';
  if (age < 14) return 'At the schoolhouse';
  const r = careerRank(g);
  if (r) return r.title;
  if (g.trade) return WEST_TRADE_BY_ID[g.trade.id]!.name;
  if (g.cls === 'rancher') return 'Rancher';
  if (g.cls === 'gentleman') return man(p) ? 'A gentleman of means' : 'A lady of means';
  if (g.land >= 1) return 'Farmer';
  return 'Day labourer';
}
export function warFor(s: GameState, y = s.year): WestWar | undefined {
  const g = WS(s);
  if (g.history === 'historical') return westWarIn(y);
  const c = g.altWar?.[y];
  return c ? { id: `alt${y}`, from: y, to: y, name: `War with ${c}`, where: c, card: 'alt', won: true } : undefined;
}
const hard = (s: GameState) => (WS(s).hard ?? 0) > 0;
const goldCountry = (g: WestState) => g.region === 'California' || g.region === 'Colorado';
const isElection = (y: number) => y % 4 === 0;
export function canVote(s: GameState, p: Person): string | undefined {
  const g = WS(s);
  if (ageOf(s, p) < 21) return 'You must be twenty-one.';
  if (!citizen(g)) return 'Chinese immigrants cannot become citizens, so they cannot vote.';
  if (!man(p)) return hist(s) && (s.year >= 1920 || (g.region === 'Colorado' && s.year >= 1893)) ? undefined : 'Women cannot vote here — not yet.';
  return undefined;
}

// ------------------------------------------------------------ actions
export interface WestAction { id: string; label: string; group: string; locked?: string; hint?: string }
export function westActions(s: GameState, p: Person): WestAction[] {
  const out: WestAction[] = [];
  const add = (id: string, label: string, group: string, locked?: string, hint?: string) => out.push({ id, label, group, ...(locked ? { locked } : {}), ...(hint ? { hint } : {}) });
  if (!p.alive) return out;
  const g = WS(s);
  const age = ageOf(s, p);
  if (s.shift?.kind === 'trail' || s.shift?.kind === 'claim' || s.shift?.kind === 'bluecoat') { add('w_continue', s.shift.kind === 'trail' ? 'Back to the trail' : s.shift.kind === 'claim' ? 'Back to the claim' : 'Back to the regiment', 'Now'); return out; }
  const once = (k: string, n = 1) => (useCount(s, k) >= n ? 'Done this year.' : undefined);
  const cash = purse(s, p);
  const W = 'Work';
  if (age < 6) add('w_play', 'Play in the yard', W, once('w_play', 2));
  else if (age < 14) {
    add('w_school', g.origin === 'chinese' ? 'Learn to read at the mission school' : 'Go to the schoolhouse', W, once('w_school'), 'McGuffey’s Readers, slates, and a switch on the teacher’s desk.');
    add('w_chores', 'Do your chores', W, once('w_chores'));
  } else {
    if (g.trade) {
      const t = WEST_TRADE_BY_ID[g.trade.id]!;
      add('w_work', `Work every hour God sends as a ${t.name.toLowerCase()} (skill ${Math.round(g.trade.skill)})`, W, once('w_work'), 'More money and skill, at a cost to your health.');
      add('w_quit', 'Give up your trade', W);
    } else if (!g.career) {
      for (const t of WEST_TRADES) {
        const lock = t.who === 'men' && !man(p) ? 'Men’s work.' : t.who === 'women' && man(p) ? 'Women’s work.' : t.min && p.stats.smarts < t.min ? `Needs smarts ${t.min}.` : t.from && hist(s) && s.year < t.from ? `Not until ${t.from}.` : undefined;
        add(`w_trade:${t.id}`, `Take up a trade: ${t.name.toLowerCase()}`, 'Choose a trade', lock, t.desc);
      }
    }
    if (age >= 16 && goldCountry(g)) add('w_claim', 'Work a claim in the gold fields', W, once('w_claim') ?? (hist(s) && s.year > 1875 ? 'The easy gold is long gone; it takes companies and machines now.' : undefined), `Pan, rocker, long tom — and luck. Claims worked: ${g.claims}.`);
    if (age >= 18) add('w_buyland', `Buy a quarter-section (${money(s, USD(LAND_PRICE))})`, W, g.region === 'St. Louis' ? 'Good land near St. Louis is long taken — the land is out west.' : cash < USD(LAND_PRICE) ? `You need ${money(s, USD(LAND_PRICE))}.` : undefined, `160 acres. About ${money(s, USD(LAND_YIELD))} a year clear once it is broken.`);
    if (age >= 18 && g.land > 0) add('w_sellland', `Sell a quarter-section (${money(s, USD(LAND_PRICE))})`, W);
    if (age >= 21 && (!hist(s) || s.year >= 1862) && g.homestead === undefined) add('w_homestead', 'File a homestead claim on 160 acres', W, !citizen(g) ? 'Only citizens, or those who mean to become citizens, may homestead — and the Chinese cannot.' : g.region === 'St. Louis' ? 'The homestead land is out west.' : !man(p) && p.spouseId ? 'A married woman cannot file — her husband is the head of the household.' : undefined, 'Free land — if you live on it and farm it for five years.');
  }
  // --- going west
  const G = 'Going west';
  if (age >= 16 && g.region === 'St. Louis') {
    const train = hist(s) && s.year >= 1869;
    for (const dest of ['California', 'Oregon'] as const) add(`w_west:${dest}`, train ? `Take the train to ${dest} (${money(s, USD(100))})` : `Join a wagon train to ${dest} (${money(s, USD(TRAIL_COST))})`, G, once('w_westyear') ?? (cash < USD(train ? 100 : TRAIL_COST) ? `You need ${money(s, USD(train ? 100 : TRAIL_COST))} for the outfit.` : undefined), train ? 'Four days and a half, in a Pullman if you can afford one.' : 'Two thousand miles by ox wagon: five months, if the snows hold off.');
    if (!hist(s) || s.year >= 1854) add('w_move:Kansas', 'Move to Kansas', G, once('w_westyear'), 'Free-soilers and slavers are fighting over it.');
    if (!hist(s) || s.year >= 1858) add('w_move:Colorado', 'Go to Colorado — Pike’s Peak or bust', G, once('w_westyear'));
  }
  if (age >= 18 && hist(s) && s.year === 1889 && g.region !== 'Oklahoma') add('w_landrun', 'Make the run into Oklahoma', G, useCount(s, 'w_landrun') ? 'You have run.' : !citizen(g) ? 'Only citizens may claim.' : undefined, 'At noon the cannon fires. Fastest horse wins.');
  if (age >= 15 && age <= 30 && man(p) && hist(s) && (s.year === 1860 || s.year === 1861)) add('w_pony', 'Ride for the Pony Express', G, useCount(s, 'w_pony') ? 'You have ridden.' : undefined, '“Wanted: young, skinny, wiry fellows, not over eighteen. Expert riders willing to risk death daily.”');
  // --- careers
  const C = 'Careers';
  if (age >= 18) {
    const r = careerRank(g);
    if (g.career && r) {
      const t = g.career.track;
      const next = TRACKS[t][g.career.rank + 1];
      if (next && t === 'law') add('w_promote', `Seek promotion: ${next.title}`, C, once('w_promote') ?? (g.standing < next.standing ? `You need standing ${next.standing}.` : next.smarts && p.stats.smarts < next.smarts ? `Needs smarts ${next.smarts}.` : undefined));
      add('w_leavecareer', t === 'army' ? 'Muster out' : 'Hand in your badge', C);
    } else if (!g.career) {
      add('w_army', 'Enlist in the army', C, !man(p) ? 'Women did not serve — though a few hundred disguised themselves as men to fight in the Civil War.' : age > 45 ? 'Too old.' : undefined, 'Thirteen dollars a month, a blue coat, and hardtack.');
      add('w_law', 'Pin on a deputy’s badge', C, !man(p) ? 'There were no women deputies.' : g.origin === 'chinese' ? 'No county in the West would have given a Chinese man a badge.' : age < 21 ? 'You must be twenty-one.' : g.standing < 20 ? 'You need standing 20.' : g.region === 'St. Louis' ? 'The frontier counties need deputies, not St. Louis.' : undefined, 'Horse thieves, claim jumpers and drunks.');
    }
  }
  const w = warFor(s);
  if (g.career?.track === 'army' && w) add('w_campaign', `March with the regiment: ${w.where}`, 'War', useCount(s, 'w_campaign') ? 'You have been on campaign this year.' : undefined);
  else if (g.career?.track === 'army') add('w_drill', 'Drill and stand guard', 'War', once('w_drill'));
  // --- votes and the town
  if (isElection(s.year) && age >= 18) add('w_vote', `Vote for President`, 'Votes', once('w_vote') ?? canVote(s, p));
  const T = 'The town';
  if (age >= 16) add('w_saloon', 'Go to the saloon', T, once('w_saloon'));
  add('w_church', g.origin === 'chinese' ? 'Burn incense at the joss house' : g.origin === 'irish' || g.origin === 'californio' ? 'Go to mass' : g.origin === 'german' ? 'Go to the Lutheran church' : 'Go to meeting on Sunday', T, once('w_church'));
  if (age >= 12) add('w_dance', 'Go to the barn dance', T, once('w_dance'));
  if (age >= 12) add('w_rodeo', 'Ride and rope at the county fair', T, once('w_rodeo'));
  // --- home
  const H = 'Home & family';
  if (age >= 18 && g.land > 0) add('w_raising', `Hold a barn raising (${money(s, USD(20))})`, H, once('w_raising') ?? (cash < USD(20) ? `It costs ${money(s, USD(20))}.` : undefined));
  if (age >= 18 && !p.spouseId) add('w_marry', g.origin === 'chinese' && man(p) && hist(s) && s.year >= 1875 ? 'Send for a wife from China' : 'Court someone and marry', H, once('w_marry') ?? (g.origin === 'chinese' && man(p) && hist(s) && s.year >= 1875 ? 'The Page Act of 1875 keeps Chinese women out. Few Chinese men here could marry.' : undefined));
  return out;
}

export function westAct(s: GameState, p: Person, id: string): string {
  const a = westActions(s, p).find((x) => x.id === id);
  if (!a) return 'Not now.';
  if (a.locked) return a.locked;
  const g = WS(s);
  const rng = R(s);
  const [verb, arg] = id.split(':');
  switch (verb) {
    case 'w_continue': return 'CONTINUE';
    case 'w_play': use(s, 'w_play'); stat(p, 'happiness', 3); return rng.pick(['You chased the chickens, and the chickens won.', 'You built a raft and floated it on the creek.', 'You watched the steamboats on the levee.']);
    case 'w_school': use(s, 'w_school'); stat(p, 'smarts', 3); return 'Spelling bees, sums on a slate, and the switch on the desk.';
    case 'w_chores': use(s, 'w_chores'); ext(p, 'fitness', 2); return 'Water hauled, wood split, the cow milked.';
    case 'w_trade': { const t = WEST_TRADE_BY_ID[arg!]!; g.trade = { id: t.id, skill: 15, since: s.year }; p.trade = t.name; return `You have taken up a trade: ${t.name.toLowerCase()}. ${t.desc}`; }
    case 'w_work': use(s, 'w_work'); stat(p, 'health', -3); g.trade!.skill = Math.min(100, g.trade!.skill + 4); return 'Up before dawn, in after dark.';
    case 'w_quit': delete g.trade; p.trade = occupation(s, p); return 'You have given up your trade.';
    case 'w_claim': return startClaim(s, p);
    case 'w_buyland': spend(s, p, USD(LAND_PRICE), 'A quarter-section'); g.land += 1; return 'A hundred and sixty acres, recorded at the land office in your name.';
    case 'w_sellland': g.land -= 1; pay(s, head(s, p), USD(LAND_PRICE), 'Property', 'Land sold'); return 'Sold.';
    case 'w_homestead': g.homestead = s.year; return 'You paid the eighteen-dollar filing fee at the land office. Now: a sod house, a well, and five years.';
    case 'w_west': { use(s, 'w_westyear'); const train = hist(s) && s.year >= 1869; spend(s, p, USD(train ? 100 : TRAIL_COST), train ? 'A railroad ticket west' : 'A wagon, oxen and supplies'); if (train) { g.region = arg as WestRegion; p.city = g.region; return `Four and a half days on the train, and you were in ${arg}.`; } return startTrail(s, p, arg as WestRegion); }
    case 'w_move': use(s, 'w_westyear'); g.region = arg as WestRegion; p.city = g.region; spend(s, p, Math.min(USD(60), Math.max(0, purse(s, p))), 'Moving west'); return `You loaded the wagon and went to ${arg}.`;
    case 'w_landrun': {
      use(s, 'w_landrun');
      if (rng.chance(clamp(0.4 + p.ext.fitness / 200, 0.2, 0.8))) { g.land += 1; g.region = 'Oklahoma'; p.city = 'Oklahoma'; p.flags.wsLandRun = 1; return 'Your horse was fast. You drove your stake into a quarter-section by a creek before anyone else got there.'; }
      return rng.pick(['A “Sooner” who had sneaked in the night before was already sitting on the land you wanted.', 'Your horse went lame in a dry wash.']);
    }
    case 'w_pony': { use(s, 'w_pony'); const earn = USD(100); pay(s, p, earn, 'Work', 'Pony Express wages'); p.flags.wsPony = 1; ext(p, 'fitness', 3); if (!survivesAll(s, p) && rng.chance(0.03)) { playerDies(s, 'Killed riding for the Pony Express'); return 'Your horse came in without you.'; } return 'Seventy-five miles a day, a fresh horse every ten, and the mochila of letters never leaving your saddle.'; }
    case 'w_army': g.career = { track: 'army', rank: g.cls === 'gentleman' ? 3 : 0, since: s.year }; delete g.trade; p.trade = occupation(s, p); ext(p, 'fitness', 2); return g.cls === 'gentleman' ? 'Your father knows the governor. You have a lieutenant’s commission in the volunteers.' : 'You signed your name, raised your hand, and were handed a uniform two sizes too big.';
    case 'w_law': g.career = { track: 'law', rank: 0, since: s.year }; delete g.trade; p.trade = occupation(s, p); return 'A tin star, a Colt, and a county the size of Connecticut.';
    case 'w_promote': return promote(s, p);
    case 'w_leavecareer': delete g.career; p.trade = occupation(s, p); return 'You have left.';
    case 'w_campaign': return startCampaign(s, p);
    case 'w_drill': use(s, 'w_drill'); ext(p, 'fitness', 3); p.skills.arms = Math.min(100, (p.skills.arms ?? 0) + 2); return 'Drill, guard duty, and beans.';
    case 'w_vote': use(s, 'w_vote'); g.votes += 1; p.flags.wsVote = g.votes; if (!man(p)) p.flags.wsHerVote = 1; return 'You climbed the steps of the courthouse and cast your ballot.';
    case 'w_saloon': use(s, 'w_saloon'); stat(p, 'happiness', 3); return rng.pick(['Whiskey, a piano with three dead keys, and a poker game you had the sense to leave.', 'A fight broke out over a card game. You kept your head down.']);
    case 'w_church': use(s, 'w_church'); ext(p, 'stress', -3); stat(p, 'happiness', 2); return g.origin === 'chinese' ? 'Incense for Guan Di, and news from home.' : 'Hymns, a long sermon, and dinner on the grounds after.';
    case 'w_dance': use(s, 'w_dance'); stat(p, 'happiness', 5); return 'A fiddler, a caller, and dancing on the threshing floor till the lanterns burned out.';
    case 'w_rodeo': use(s, 'w_rodeo'); ext(p, 'fitness', 2); if (rng.chance(0.35 + p.ext.fitness / 300)) { g.standing = clamp(g.standing + 2); return 'You stayed on the bronc for the full ride. The crowd threw their hats.'; } stat(p, 'health', -3); return 'The bronc threw you into the fence.';
    case 'w_raising': use(s, 'w_raising'); spend(s, p, USD(20), 'A barn raising'); g.standing = clamp(g.standing + 2); for (const r of Object.values(p.rels)) if (r.kind === 'friend') r.aff = Math.min(100, r.aff + 3); return 'Forty neighbours, one day, one barn — and a supper after for everyone.';
    case 'w_marry': return marry(s, p);
    default: return 'Not now.';
  }
}

function promote(s: GameState, p: Person): string {
  const g = WS(s);
  const rng = R(s);
  use(s, 'w_promote');
  const next = TRACKS[g.career!.track][g.career!.rank + 1]!;
  const chance = clamp(0.3 + (g.standing - next.standing) / 60 + (p.stats.smarts - (next.smarts ?? 40)) / 150, 0.06, 0.75);
  if (!rng.chance(chance)) { g.standing = clamp(g.standing - 1); return next.id === 'sheriff' ? 'You lost the election, by forty votes.' : 'Another was appointed.'; }
  g.career!.rank += 1; g.career!.since = s.year;
  g.standing = clamp(g.standing + 5);
  p.trade = occupation(s, p);
  if (next.id === 'marshal') { p.flags.wsMarshal = 1; ext(p, 'fame', 8); }
  log(s, `I became ${next.title}.`, 'big');
  return `You are ${next.title} now.`;
}

function marry(s: GameState, p: Person): string {
  const g = WS(s);
  const rng = R(s);
  use(s, 'w_marry');
  const sp = birth(s, { birthYear: s.year - (man(p) ? rng.int(17, 24) : rng.int(21, 30)), gender: man(p) ? 'female' : 'male', region: g.region, origin: rng.chance(0.75) ? g.origin : 'american' });
  sp.sig = true; sp.flags.keep = 1;
  if (man(p)) sp.last = p.last; else p.last = sp.last;
  sp.trade = man(p) ? 'Keeping house' : rng.pick(['Farmer', 'Blacksmith', 'Freighter', 'Storekeeper', 'Labourer']);
  relate(s, p, sp, 'spouse', 'spouse', rng.int(45, 75), rng.int(45, 75)); p.spouseId = sp.id; sp.spouseId = p.id;
  stat(p, 'happiness', 6);
  return `You married ${fullName(sp)}. The preacher rode in for it, and the whole valley came.`;
}

// ------------------------------------------------------------ the trail (played as situations)
function startTrail(s: GameState, p: Person, dest: WestRegion): string {
  const rng = R(s);
  const cards = rng.shuffle([...deckCards(s, 'fw_trail')]).slice(0, 4).map((c) => c.id);
  const names = shiftNames(s, p);
  names.boss = 'the wagon master';
  s.shift = {
    kind: 'trail', track: 'trail', decks: ['fw_trail'], cards, step: 0, score: 0, ok: 0, perf: 0, earned: 0, names, notes: [dest],
    tier: Math.round(clamp(30 + p.ext.fitness / 3 + p.stats.smarts / 6)),
    camp: { id: `trail${s.year}`, name: `The trail to ${dest}`, where: dest, days: 150, kind: 'trail', won: true, role: 'soldier', how: 'volunteer', valour: 0, plunder: 0, ransom: 0 },
  };
  return 'TRAIL';
}
function finishTrail(s: GameState, p: Person, sh: ActiveShift): string {
  const g = WS(s);
  const rng = R(s);
  const camp = sh.camp!;
  const dest = (sh.notes[0] ?? camp.where) as WestRegion;
  if (camp.fell || p.stats.health <= 0) {
    if (survivesAll(s, p)) p.stats.health = Math.max(15, p.stats.health);
    else { playerDies(s, 'Died on the trail west'); return 'They buried you beside the trail, and drove the wagons over the grave so the wolves would not find it.'; }
  }
  const lines: string[] = [];
  const kin = [person(s, p.spouseId), ...p.children.map((id) => person(s, id))].filter((x): x is Person => !!x && x.alive);
  if (camp.valour < 2 && kin.length && rng.chance(0.25) && !cheatOn(s, 'protectFamily')) { const o = rng.pick(kin); o.alive = false; o.deathYear = s.year; o.deathCause = 'Cholera, on the trail'; stat(p, 'happiness', -15); lines.push(`${o.first} died of cholera on the Platte, and is buried by the trail.`); }
  g.region = dest; p.city = dest; p.flags.wsTrail = 1;
  g.standing = clamp(g.standing + 3);
  lines.unshift(`Five months and two thousand miles. You are in ${dest}.`);
  log(s, `I came over the trail to ${dest}.`, 'big');
  return lines.join(' ');
}
SHIFT_HOOKS.trail = finishTrail;

// ------------------------------------------------------------ the claim (played as situations)
function startClaim(s: GameState, p: Person): string {
  const g = WS(s);
  const rng = R(s);
  use(s, 'w_claim');
  const cards = rng.shuffle([...deckCards(s, 'fw_claim')]).slice(0, 3).map((c) => c.id);
  const names = shiftNames(s, p);
  names.boss = 'the claim next door';
  s.shift = {
    kind: 'claim', track: 'claim', decks: ['fw_claim'], cards, step: 0, score: 0, ok: 0, perf: 0, earned: 0, names, notes: [],
    tier: Math.round(clamp(25 + g.claims * 3 + p.ext.fitness / 4)),
    camp: { id: `claim${s.year}`, name: `A claim in ${g.region}`, where: g.region, days: 1, kind: 'claim', won: true, role: 'soldier', how: 'volunteer', valour: 0, plunder: 0, ransom: 0 },
  };
  return 'CLAIM';
}
function finishClaim(s: GameState, p: Person, sh: ActiveShift): string {
  const g = WS(s);
  const rng = R(s);
  const camp = sh.camp!;
  g.claims += 1;
  const fade = hist(s) ? clamp(1 - Math.max(0, s.year - 1852) / 25, 0.25, 1) : 0.8;
  let gold = Math.round(USD((80 + camp.valour * 120) * rng.float(0.3, 1.6) * fade));
  const lines: string[] = [];
  if (camp.valour >= 4 && rng.chance(0.25)) { gold += USD(rng.int(2000, 8000)); p.flags.wsStrike = 1; ext(p, 'fame', 4); addFact(s, p.id, 'fame', 'struck it rich in the gold fields', true, [], 6); lines.push('Eureka! A pocket of nuggets the size of hens’ eggs. The whole camp came to look.'); }
  if (g.origin === 'chinese' && hist(s) && s.year >= 1852) { const tax = USD(36); gold -= tax; lines.push(`The tax collector took ${money(s, tax)} in foreign miners’ tax.`); }
  pay(s, p, gold, 'Work', 'Gold dust, sold at the assay office');
  lines.unshift(`A season’s work: ${money(s, Math.max(0, gold))} in dust.`);
  return lines.join(' ');
}
SHIFT_HOOKS.claim = finishClaim;

// ------------------------------------------------------------ war (played as situations)
function startCampaign(s: GameState, p: Person): string {
  const g = WS(s);
  const rng = R(s);
  const w = warFor(s)!;
  use(s, 'w_campaign');
  const pick = (deck: string, taken: string[]) => { const pool = deckCards(s, deck).filter((c) => !taken.includes(c.id)); return pool.length ? rng.pick(pool).id : undefined; };
  const decks = ['fw_march', 'fw_battle', 'fw_named', 'fw_after'];
  const cards: string[] = [];
  for (const d of decks) { const id = d === 'fw_named' ? `fw_named.${w.card}` : pick(d, cards); if (id) cards.push(id); }
  const names = shiftNames(s, p);
  names.boss = w.id === 'cuba' ? 'Colonel Roosevelt' : w.id === 'atlanta' ? 'General Sherman' : w.id === 'shiloh' ? 'General Grant' : 'the colonel';
  s.shift = {
    kind: 'bluecoat', track: careerRank(g)?.id ?? 'private', decks, cards, step: 0, score: 0, ok: 0, perf: 0, earned: 0, names, notes: [],
    tier: Math.round(clamp(25 + g.campaigns * 4 + (p.skills.arms ?? 0) / 2 + (g.career?.rank ?? 0) * 5)),
    camp: { id: `${w.id}${s.year}`, name: w.name, where: w.where, days: 0, kind: 'soldier', won: w.won, role: 'soldier', how: 'levy', valour: 0, plunder: 0, ransom: 0 },
  };
  return 'BLUECOAT';
}
function finishCampaign(s: GameState, p: Person, sh: ActiveShift): string {
  const camp = sh.camp!;
  const g = WS(s);
  const rng = R(s);
  const w = warFor(s);
  const deadly = w?.deadly ?? 1;
  if (camp.fell || p.stats.health <= 0 || (rng.chance(0.04 * deadly) && !survivesAll(s, p))) {
    if (survivesAll(s, p)) p.stats.health = Math.max(15, p.stats.health);
    else { playerDies(s, rng.chance(0.4) ? 'Camp fever, in the army' : `Killed at ${camp.where}`); return 'Your name was in the casualty list in the newspaper.'; }
  }
  g.campaigns += 1;
  p.flags.wsCampaigns = (p.flags.wsCampaigns ?? 0) + 1;
  if (w?.id === 'gettysburg') p.flags.wsGettysburg = 1;
  const lines: string[] = [];
  if (camp.valour >= 4 && rng.chance(0.15)) { p.flags.wsMedal = 1; ext(p, 'fame', 8); lines.push('You have been awarded the Medal of Honor.'); }
  p.skills.arms = Math.min(100, (p.skills.arms ?? 0) + 3);
  g.standing = clamp(g.standing + Math.min(6, camp.valour * 2));
  const next = WEST_ARMY[(g.career?.rank ?? 0) + 1];
  if (g.career?.track === 'army' && next && next.id !== 'lieutenant' && g.standing >= next.standing && rng.chance(0.25 + camp.valour * 0.08)) {
    g.career.rank += 1; g.career.since = s.year; p.trade = occupation(s, p);
    lines.push(`You have been made ${next.title.toLowerCase()}.`);
  }
  log(s, `I came back from ${camp.where}.`, camp.won ? 'good' : 'neutral');
  return ['Back from the war.', ...lines].join(' ');
}
SHIFT_HOOKS.bluecoat = finishCampaign;

function autoShift(s: GameState): void {
  const p = player(s);
  let guard = 0;
  while (s.shift && guard++ < 12) {
    const v = shiftView(s, p);
    if (!v || v.done || !v.card) break;
    let best = 0;
    v.choices.forEach((c, i) => { if (c.chance > v.choices[best]!.chance) best = i; });
    shiftChoose(s, p, best);
  }
  if (s.shift) finishShift(s, p);
}

// ------------------------------------------------------------ the year turns
export function westYear(s: GameState): string[] {
  const p = player(s);
  if (!p.alive) return [];
  const g = WS(s);
  if (s.shift) autoShift(s);
  if (!p.alive) return g.news;
  const accounts = yearMoney(s, p);
  snapshot(s, s.year % 10 === 0 ? 'decade' : 'year', `New year ${s.year + 1}`);
  s.prevUse = s.yearUse; s.yearUse = {};
  s.year += 1;
  s.journal.push({ year: s.year, age: ageOf(s, p), lines: [] });
  g.news = accounts ? [accounts] : [];
  if (g.hard) g.hard -= 1;
  const rng = R(s);
  if (rng.chance(0.05)) { g.hard = 1; news(s, rng.pick(['Grasshoppers came in a cloud that blotted out the sun, and ate everything green — even the handles of the hoes.', 'Drought. The creek dried up in July and the corn burned in the field.', 'A blizzard came down out of the north and did not stop for three days.']), 'bad'); }
  if (g.homestead !== undefined && s.year - g.homestead >= 5) { g.land += 1; delete g.homestead; p.flags.wsHomestead = 1; news(s, 'Five years on the land: you have proved up your homestead. The patent has come from Washington with the President’s name on it.', 'big'); }
  if (g.history === 'alternate') rollAlt(s);
  people(s, p);
  if (!p.alive) return g.news;
  chronicle(s, p);
  if (!p.alive) return g.news;
  if (ageOf(s, p) === 6 || ageOf(s, p) === 14) p.trade = occupation(s, p);
  rollEraEvents(s);
  checkAchievements(s);
  return g.news;
}

function yearMoney(s: GameState, p: Person): string {
  const g = WS(s);
  const rng = R(s);
  const h = head(s, p);
  const hh = household(s, h).reduce((n, x) => n + (ageOf(s, x) < 14 ? 0.4 : 1), 0);
  const notes: string[] = [];
  let income = 0;
  const lean = hard(s) ? 0.5 : 1;
  if (g.land > 0) { const crop = Math.round(USD(g.land * LAND_YIELD * (g.cls === 'rancher' ? 1.4 : 1) * (g.region === 'California' && hist(s) && s.year < 1856 ? 1.5 : 1)) * rng.float(0.7, 1.2) * lean); pay(s, h, crop, 'Farm', g.cls === 'rancher' ? 'Cattle sold at the railhead' : 'Crops and stock sold'); income += crop; }
  if (g.cls === 'gentleman') { const div = USD(rng.int(1200, 1800)); pay(s, h, div, 'Property', 'Dividends and rents'); income += div; }
  if (g.trade && ageOf(s, p) >= 14) {
    const t = WEST_TRADE_BY_ID[g.trade.id]!;
    const earn = Math.round(USD(t.pay * (0.4 + g.trade.skill / 80) * (useCount(s, 'w_work') ? 1.25 : 1) * (t.id === 'farmer' ? lean : 1) * (g.region === 'California' && hist(s) && s.year < 1856 ? 1.5 : 1)));
    pay(s, h, earn, 'Work', `A year as a ${t.name.toLowerCase()}${g.region === 'California' && hist(s) && s.year < 1856 ? ' (gold-rush prices)' : ''}`); income += earn;
    g.trade.skill = Math.min(100, g.trade.skill + 1);
  }
  const r = careerRank(g);
  if (r) { const earn = USD(r.pay); pay(s, h, earn, 'Work', `As ${r.title}`); income += earn; }
  else if (!g.trade && ageOf(s, p) >= 16 && g.land < 2 && g.cls !== 'gentleman') { const earn = Math.round(USD(rng.int(250, 330)) * lean); pay(s, h, earn, 'Work', 'Day labour'); income += earn; }
  const sp = person(s, h.spouseId);
  if (sp?.alive && ageOf(s, sp) >= 16 && ageOf(s, sp) <= 65 && g.cls !== 'gentleman') {
    const [lo, hi] = man(sp) ? ({ farmer: [200, 260], laborer: [280, 320], storekeeper: [350, 450], rancher: [300, 400] } as Record<string, [number, number]>)[g.cls] ?? [250, 300] : [80, 150];
    const add = Math.round(USD(rng.int(lo, hi)) * lean); pay(s, h, add, 'Work', `${sp.first}’s ${man(sp) ? 'wages' : 'egg and butter money, and boarders'}`); income += add;
  }
  const soldier = g.career?.track === 'army' && h === p && !p.spouseId;
  const living = Math.round(USD((soldier ? 20 : hh * 100) * (g.region === 'California' && hist(s) && s.year < 1856 ? 1.6 : 1) + (g.cls === 'gentleman' ? 600 : g.cls === 'storekeeper' ? 40 : 0)));
  pay(s, h, -living, 'Living', soldier ? 'Your kit and your tobacco' : `Flour, coffee, cloth, coal oil and the doctor for ${s.year}`);
  if (hard(s)) notes.push('A hard year.');
  if (h.cash < 0) {
    notes.push('We ran up a bill at the store.');
    if (h.cash < -USD(300) && g.land > 0) { g.land -= 1; pay(s, h, USD(LAND_PRICE), 'Property', 'Land sold to pay debts'); notes.push('The bank foreclosed on a quarter-section.'); }
  }
  for (const t of notes) log(s, t, 'neutral');
  return [`${s.year}: ${money(s, income)} came in; the household cost ${money(s, living)}.`, ...notes].join(' ');
}

function people(s: GameState, p: Person): void {
  const g = WS(s);
  const rng = R(s);
  const plague = !hist(s) ? 1 : s.year === 1850 || s.year === 1866 ? 1.6 : s.year === 1918 ? 1.8 : 1;
  for (const o of Object.values(s.people)) {
    if (!o.alive || o.id === p.id || o.country !== WEST_C) continue;
    const a = ageOf(s, o);
    const q = (a < 1 ? 0.13 : a < 5 ? 0.025 : a < 15 ? 0.005 : 0.007 * Math.exp(0.058 * (a - 20))) * plague;
    const fam = p.rels[o.id] && ['parent', 'child', 'spouse', 'sibling'].includes(p.rels[o.id]!.kind);
    if (rng.chance(Math.min(0.6, q)) && !(fam && cheatOn(s, 'protectFamily'))) {
      o.alive = false; o.deathYear = s.year;
      o.deathCause = plague > 1 ? (s.year === 1918 ? 'Influenza' : 'Cholera') : a < 5 ? rng.pick(['Diphtheria', 'Scarlet fever', 'Measles']) : a > 65 ? 'Old age' : rng.pick(['Consumption', 'Typhoid', 'A fall from a horse', 'Childbirth', 'Pneumonia']);
      if (o.deathCause === 'Childbirth' && o.gender !== 'female') o.deathCause = 'Pneumonia';
      if (p.rels[o.id]) news(s, `${fullName(o)} died (${o.deathCause.toLowerCase()}).`, fam ? 'bad' : 'neutral');
      if (fam) stat(p, 'happiness', -12);
      if (fam && p.parents.includes(o.id) && o.cash > 0) { pay(s, p, o.cash, 'Inheritance', `From ${fullName(o)}`); o.cash = 0; }
    }
  }
  const sp = person(s, p.spouseId);
  const mother = p.gender === 'female' ? p : sp?.gender === 'female' ? sp : undefined;
  const father = mother === p ? sp : p;
  if (sp?.alive && mother && father && ageOf(s, mother) >= 17 && ageOf(s, mother) <= 43 && rng.chance(0.28)) {
    const kid = birth(s, { birthYear: s.year, parents: [father, mother], region: g.region, last: father.last, origin: g.origin });
    kid.sig = true; kid.trade = 'Child'; kid.flags.keep = 1;
    relate(s, p, kid, 'child', 'parent', 90, 90);
    relate(s, sp, kid, 'child', 'parent', 90, 90);
    news(s, `${kid.first} was born${g.region === 'St. Louis' ? '' : ', with a neighbour woman riding twenty miles to help'}.`, 'big');
    if (mother === p && !survivesAll(s, p) && rng.chance(0.015)) { playerDies(s, 'Childbirth'); return; }
  }
  const age = ageOf(s, p);
  applyYearCheats(s, p);
  stat(p, 'health', ((86 - Math.max(0, age - 25) * 0.85) - p.stats.health) * 0.25);
  if (age > 30) stat(p, 'looks', -rng.float(0, 1.1));
  const q = (age < 1 ? 0.08 : age < 5 ? 0.02 : age < 15 ? 0.004 : 0.007 * Math.exp(0.058 * (age - 20))) * clamp(Math.exp((60 - p.stats.health) / 25), 0.4, 6) * Math.min(plague, 1.5);
  if (!survivesAll(s, p) && (p.stats.health <= 0 || rng.chance(Math.min(0.6, q)))) { playerDies(s, plague > 1 ? (s.year === 1918 ? 'Influenza' : 'Cholera') : age > 65 ? 'Old age' : rng.pick(['Consumption', 'Typhoid', 'Pneumonia', 'A fall from a horse'])); return; }
  if (survivesAll(s, p) && p.stats.health <= 0) p.stats.health = 1;
}

function chronicle(s: GameState, p: Person): void {
  const g = WS(s);
  if (!hist(s)) return;
  for (const c of WEST_CHRONICLE) {
    if (c.y !== s.year || g.seen.includes(c.id)) continue;
    g.seen.push(c.id);
    news(s, c.text, c.tone);
    switch (c.fx) {
      case 'panic': g.hard = Math.max(g.hard ?? 0, 2); { const lost = Math.round(Math.max(0, purse(s, p)) * 0.15); if (lost) { spend(s, p, lost, 'Lost when the bank failed'); news(s, `The bank closed its doors. You lost ${money(s, lost)}.`, 'bad'); } } break;
      case 'railroad': if (g.trade?.id === 'railroad') { p.flags.wsSpike = 1; news(s, 'You were there when the last spike was driven, and the telegraph clicked one word to the whole country: “Done.”', 'good'); } break;
      case 'exclusion': if (g.origin === 'chinese') { stat(p, 'happiness', -10); news(s, 'If you go home to China, you can never come back.', 'bad'); } break;
      case 'minertax': break;
      case 'homestead': if (g.region !== 'St. Louis') news(s, 'There is free land all around you — if you can prove up.', 'good'); break;
      default: break;
    }
  }
  if (s.year === 1855 && g.origin === 'californio' && g.land > 1) { const lost = Math.floor(g.land / 2); g.land -= lost; news(s, 'The Land Commission and the lawyers have taken half the family rancho. The Mexican grant was good under Mexico; the American court wanted surveys and papers, and squatters were already on the land.', 'bad'); }
}

function rollAlt(s: GameState): void {
  const g = WS(s);
  const rng = R(s);
  g.altWar ??= {};
  if (rng.chance(0.08)) g.altWar[s.year] = rng.pick(['Mexico', 'Britain over Oregon', 'a rebellion in the South', 'Spain']);
  for (const k of Object.keys(g.altWar)) if (Number(k) < s.year - 3) delete g.altWar[Number(k)];
}

/** Plain numbers for the screen. */
export function westView(s: GameState) {
  const g = WS(s);
  const p = player(s);
  const w = warFor(s);
  const r = careerRank(g);
  return {
    year: yearLabel(s.year), president: presidentOf(s.year), cls: WEST_CLASS_NAME[g.cls], origin: WEST_ORIGIN_NAME[g.origin], region: g.region,
    land: g.land, homestead: g.homestead, standing: Math.round(g.standing), trade: g.trade ? { ...g.trade, name: WEST_TRADE_BY_ID[g.trade.id]!.name } : undefined,
    career: r?.title, war: w ? { name: w.name, where: w.where } : undefined, hard: hard(s), vote: !canVote(s, p),
    campaigns: g.campaigns, claims: g.claims, news: g.news, purse: purse(s, p),
  };
}

export function westHeir(s: GameState, h: Person): void {
  const g = WS(s);
  delete g.career;
  if (g.trade && WEST_TRADE_BY_ID[g.trade.id]!.who === 'men' && !man(h)) delete g.trade;
  if (g.trade && WEST_TRADE_BY_ID[g.trade.id]!.who === 'women' && man(h)) delete g.trade;
  g.campaigns = 0; g.claims = 0; g.votes = 0;
  g.standing = Math.round(g.standing * 0.7);
  h.trade = occupation(s, h);
}
ERA_HOOKS.westHeir = westHeir;
