// Colonial Boston: a life from 1760, lived a year at a time, from the Great Fire and
// the Stamp Act through the Massacre, the Tea Party, Lexington and Bunker Hill, the
// evacuation and independence, the end of slavery in Massachusetts, Shays'
// Rebellion, the China trade, Old Ironsides and the mills of Lowell. Go whaling out
// of Nantucket and work the looms at Lowell (both played as situations); go to war
// (played as situations); rise from freeholder to Governor, go from Harvard to the
// pulpit or the bench. The rules of the time apply: slavery is legal until 1783, and
// the enslaved can sue for their freedom; only boys go to the Latin School and
// Harvard; only freeholders speak at town meeting; in 1774–76 everyone must choose
// a side, and loyalists sail away with the British. Deterministic: R(s) only.
import type { GameState, Person, Gender, ActiveShift } from '../types.js';
import type { BsState } from './bstypes.js';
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
  LM, BS_START, BS_C, BOSTON, FARM, NANTUCKET, HALIFAX, LOWELL, BS_CLASS_NAME, BS_FAITH_NAME, rulerOf, slavery, BS_CHRONICLE, bsWarIn, BS_TRADES, BS_TRADE_BY_ID,
  BS_TRACKS, priceLevel, KEEP_ADULT, HARVARD, PASSAGE, FREEDOM_PRICE, LAWYER,
  type BsClass, type BsFaith, type BsWar, type BsRank,
} from '../../content/boston.js';

export function BSS(s: GameState): BsState { if (!s.bos) throw new Error('Not a Boston game'); return s.bos; }
export const yearLabel = (y: number): string => `${y}`;
const man = (p: Person) => p.gender === 'male';
const hist = (s: GameState) => BSS(s).history === 'historical';
export function careerRank(g: BsState): BsRank | undefined { return g.career ? BS_TRACKS[g.career.track][g.career.rank] : undefined; }
const abroad = (g: BsState) => g.place === HALIFAX;
const black = (p: Person) => !!p.flags.bsBlack;

const NAMES = {
  male: ['John', 'William', 'Samuel', 'Joseph', 'Thomas', 'Benjamin', 'Nathaniel', 'Ebenezer', 'Josiah', 'Jonathan', 'Isaiah', 'Daniel', 'Elijah', 'Joshua'],
  female: ['Mary', 'Elizabeth', 'Sarah', 'Abigail', 'Hannah', 'Mercy', 'Lydia', 'Rebecca', 'Martha', 'Ruth', 'Deborah', 'Susanna', 'Anna', 'Lucy'],
  blackMale: ['Cato', 'Caesar', 'Prince', 'Primus', 'Scipio', 'Cuffee', 'Pompey', 'Quock', 'Boston', 'Cyrus'],
  blackFemale: ['Phillis', 'Dinah', 'Flora', 'Chloe', 'Rose', 'Violet', 'Belinda', 'Lucy', 'Jenny', 'Bett'],
};
const SURNAMES: Record<BsClass, readonly string[]> = {
  sailor: ['Gray', 'Snow', 'Hall', 'Dill', 'Low', 'Knox', 'Fenno', 'Tuttle', 'Harris', 'Doane'],
  artisan: ['Hichborn', 'Kneeland', 'Draper', 'Fleet', 'Pierce', 'Tileston', 'Coburn', 'Goodwin'],
  merchant: ['Amory', 'Bromfield', 'Inman', 'Greenleaf', 'Sargent', 'Wendell', 'Rowe', 'Brimmer'],
  farmer: ['Munroe', 'Parker', 'Buttrick', 'Hosmer', 'Wheeler', 'Barrett', 'Brooks', 'Fiske'],
  enslaved: ['Amory', 'Bromfield', 'Inman', 'Greenleaf', 'Sargent', 'Wendell', 'Rowe', 'Brimmer'],
};
function birth(s: GameState, o: { birthYear: number; gender?: Gender; parents?: Person[]; place: string; first?: string; last?: string; cls: BsClass; black?: boolean }): Person {
  const x = makePerson(s, { birthYear: o.birthYear, country: BS_C, city: o.place, wealthClass: 1, ...(o.parents ? { parents: o.parents } : {}), ...(o.gender ? { gender: o.gender } : {}), ...(o.first ? { first: o.first } : {}) });
  const blk = o.black ?? !!o.parents?.some((q) => q.flags.bsBlack);
  if (!o.first) {
    const taken = takenNames(s, o.parents ?? []);
    const base = x.gender === 'male' ? (blk ? NAMES.blackMale : NAMES.male) : (blk ? NAMES.blackFemale : NAMES.female);
    const pool = base.filter((n) => !taken.has(n));
    x.first = R(s).pick(pool.length ? pool : base);
  }
  x.last = o.last ?? R(s).pick(SURNAMES[o.cls]);
  if (blk) x.flags.bsBlack = 1;
  if (!o.parents?.length) { const rng = R(s); x.look.skin = blk ? rng.int(4, 5) : rng.int(0, 1); x.look.hairColor = blk ? 0 : rng.int(0, 4); x.look.eyes = blk ? 0 : rng.pick([0, 1, 1, 2, 3]); }
  return x;
}
function distinct(s: GameState, x: Person, me: Person): void {
  if (x.first !== me.first) return;
  x.first = R(s).pick((x.gender === 'male' ? NAMES.male : NAMES.female).filter((n) => n !== me.first));
}

// ------------------------------------------------------------ a new life
export interface BsStart { seed?: number; first?: string; gender?: Gender; cls?: BsClass; faith?: BsFaith; start?: 'born' | 'youth' | 'adult'; history?: 'historical' | 'alternate' }
const START: Record<BsClass, { cash: number; standing: number; trade?: string; womanTrade?: string; father: string; place: string }> = {
  sailor: { cash: 3, standing: 10, trade: 'sailor', womanTrade: 'seamstress', father: 'Sailor', place: BOSTON },
  artisan: { cash: 15, standing: 20, trade: 'silversmith', womanTrade: 'milliner', father: 'Silversmith', place: BOSTON },
  merchant: { cash: 300, standing: 40, trade: 'merchant', father: 'Merchant on the Long Wharf', place: BOSTON },
  farmer: { cash: 20, standing: 20, trade: 'farmer', womanTrade: 'farmer', father: 'Farmer', place: FARM },
  enslaved: { cash: 0, standing: 0, father: 'Enslaved in the house', place: BOSTON },
};

export function newBsGame(o: BsStart = {}): GameState {
  const seed = (o.seed ?? Math.floor(Math.random() * 2 ** 31)) >>> 0;
  const s = emptyState(seed, BS_START);
  s.era = 'boston';
  const rng = R(s);
  const cls: BsClass = o.cls ?? 'artisan';
  const faith: BsFaith = o.faith ?? 'congregational';
  const st = START[cls];
  const place = st.place;
  const blk = cls === 'enslaved';
  const myAge = o.start === 'born' ? 0 : o.start === 'adult' ? 20 : 16;
  const fam = rng.pick(SURNAMES[cls]);
  const father = birth(s, { birthYear: BS_START - myAge - rng.int(24, 38), gender: 'male', place, last: fam, cls, black: blk });
  const mother = birth(s, { birthYear: BS_START - myAge - rng.int(18, 27), gender: 'female', place, last: fam, cls, black: blk });
  relate(s, father, mother, 'spouse', 'spouse', rng.int(40, 75)); father.spouseId = mother.id; mother.spouseId = father.id;
  const me = birth(s, { birthYear: BS_START - myAge, parents: [father, mother], place, last: fam, cls, ...(o.gender ? { gender: o.gender } : {}), ...(o.first ? { first: o.first } : {}) });
  s.playerId = me.id; me.wasPlayer = true; me.sig = true;
  relate(s, me, father, 'parent', 'child', 70, 80);
  relate(s, me, mother, 'parent', 'child', 80, 85);
  for (let i = 0; i < rng.int(1, 4); i++) {
    const sb = birth(s, { birthYear: Math.max(mother.birthYear + 15, BS_START - rng.int(Math.max(0, myAge - 8), myAge + 8)), parents: [father, mother], place, last: fam, cls });
    if (ageOf(s, sb) < 0) continue;
    relate(s, me, sb, 'sibling', 'sibling', rng.int(45, 80)); sb.sig = true; sb.flags.keep = 1;
  }
  for (const x of [father, mother]) { x.sig = true; x.flags.keep = 1; }
  father.trade = st.father;
  mother.trade = cls === 'farmer' ? 'Farmer’s wife' : cls === 'enslaved' ? 'Enslaved in the house' : cls === 'merchant' ? 'Keeping house' : cls === 'sailor' ? 'Washerwoman' : 'Keeping house';
  const patron = birth(s, { birthYear: BS_START - rng.int(40, 58), gender: 'male', place, cls: blk ? 'merchant' : cls === 'farmer' || cls === 'sailor' ? 'merchant' : cls, ...(blk ? { last: fam } : {}) });
  patron.trade = cls === 'enslaved' ? 'Your master, a merchant' : cls === 'sailor' ? 'The shipowner you sail for' : cls === 'farmer' ? 'The deacon of your church' : cls === 'merchant' ? 'Your father’s partner' : 'A merchant who buys your silver';
  distinct(s, patron, me);
  patron.sig = true; patron.flags.keep = 1; patron.cash = LM(800);
  relate(s, me, patron, 'boss', 'coworker', blk ? 25 : 40, 35);
  for (let i = 0; i < 5; i++) {
    const n = birth(s, { birthYear: BS_START - myAge - rng.int(-4, 10), place, cls: cls === 'merchant' ? 'artisan' : cls, black: blk && i < 2 });
    distinct(s, n, me);
    n.trade = ageOf(s, n) < 12 ? 'Child' : n.flags.bsBlack ? rng.pick(['Enslaved in the house', 'Sailor', 'Labourer']) : rng.pick(cls === 'farmer' ? ['Farmer', 'Farmer', 'Blacksmith'] : ['Sailor', 'Ropemaker', 'Housewright', 'Cooper', 'Shopkeeper', 'Seamstress']);
    n.sig = true; n.flags.keep = 1;
    if (myAge >= 6) relate(s, me, n, 'friend', 'friend', rng.int(35, 65));
  }
  const adult = myAge >= 14;
  const tradeId = !adult ? undefined : man(me) ? st.trade : st.womanTrade;
  s.bos = {
    cls, faith, history: o.history ?? 'historical', place, standing: st.standing, campaigns: 0, voyages: 0, shifts: 0, seen: [], news: [],
    ...(blk ? { enslaved: true } : {}),
    ...(tradeId ? { trade: { id: tradeId, skill: 30, since: BS_START } } : {}),
    ...(cls === 'merchant' && myAge >= 16 && man(me) ? { latin: true } : {}),
  };
  if (myAge >= 16) me.cash = LM(st.cash); else father.cash = LM(st.cash);
  me.trade = occupation(s, me);
  log(s, `I was ${myAge ? `born ${myAge} years ago` : 'born'} ${place === FARM ? 'on a farm in Middlesex County, a day’s ride from Boston' : 'in Boston, on its peninsula in the bay'}. ${BS_CLASS_NAME[cls]}.`, 'big');
  if (myAge > 0) log(s, `It is ${s.year}. ${rulerOf(s.year)} reigns. I am ${fullName(me)}, ${myAge} years old.`, 'neutral');
  chronicle(s, me);
  snapshot(s, 'year', `Start · ${s.year}`);
  return s;
}

// ------------------------------------------------------------ helpers
function household(s: GameState, p: Person): Person[] {
  const out = [p];
  const sp = person(s, p.spouseId);
  if (sp?.alive) out.push(sp);
  for (const id of p.children) { const c = person(s, id); if (c?.alive && ageOf(s, c) < 16) out.push(c); }
  for (const id of p.parents) { const c = person(s, id); if (c?.alive && ageOf(s, c) >= 60) out.push(c); }
  return out;
}
function supported(s: GameState, p: Person): boolean { return ageOf(s, p) < 16 && p.parents.some((id) => person(s, id)?.alive); }
function head(s: GameState, p: Person): Person { if (!supported(s, p)) return p; return p.parents.map((id) => person(s, id)).find((x) => x?.alive) ?? p; }
function spend(s: GameState, p: Person, f: number, what: string): void { const h = head(s, p); if (h === p) pay(s, p, -f, 'Living', what); else h.cash -= f; }
function purse(s: GameState, p: Person): number { return head(s, p).cash; }
function news(s: GameState, t: string, tone: 'good' | 'bad' | 'neutral' | 'big' = 'neutral'): void { log(s, t, tone); BSS(s).news.push(t); }
const P$ = (s: GameState, n: number) => Math.round(LM(n) * (hist(s) ? priceLevel(s.year) : 1));
const studying = (s: GameState) => (BSS(s).studyUntil ?? 0) > s.year;
const enslaved = (s: GameState) => !!BSS(s).enslaved && (!hist(s) || slavery(s.year));
export function placeName(_s: GameState, g: BsState): string { return g.place; }
export function occupation(s: GameState, p: Person): string {
  const g = BSS(s);
  const age = ageOf(s, p);
  if (age < 6) return 'Child';
  if (enslaved(s)) return age < 12 ? 'An enslaved child' : 'Enslaved in a merchant’s house';
  if (studying(s)) return g.college ? (man(p) ? 'Student at Harvard College' : 'Student at a female seminary') : 'Scholar at the Latin School';
  if (age < 12) return 'At school';
  const r = careerRank(g);
  if (r && g.career!.track !== 'town') return r.title;
  if (g.trade) return BS_TRADE_BY_ID[g.trade.id]!.name + (r && g.career!.rank >= 1 ? `, ${r.title.toLowerCase()}` : '');
  if (r && g.career!.rank >= 1) return r.title;
  if (g.cls === 'merchant') return man(p) ? 'A gentleman' : 'Keeping house';
  return man(p) ? 'Labourer' : 'Keeping house';
}
export function warFor(s: GameState, y = s.year): BsWar | undefined {
  const g = BSS(s);
  const navy = g.career?.track === 'navy';
  if (g.history === 'historical') return bsWarIn(y, navy);
  const c = g.altWar?.[y];
  return c ? { id: `alt${y}`, from: y, to: y, name: `War with ${c}`, where: c, card: 'alt', won: true, side: 'crown' } : undefined;
}
const hard = (s: GameState) => (BSS(s).hard ?? 0) > 0;
/** A freeholder: a man of twenty-one with land, or forty pounds. */
export function freeholder(s: GameState, p: Person): string | undefined {
  const g = BSS(s);
  if (enslaved(s)) return 'You are not free.';
  if (!man(p)) return 'Women do not speak at town meeting.';
  if (ageOf(s, p) < 21) return 'You must be twenty-one.';
  if (abroad(g)) return 'You are in exile.';
  if (g.side === 'loyalist' && hist(s) && s.year >= 1776) return 'Loyalists have no voice here now.';
  if (g.place === FARM || purse(s, p) >= P$(s, 40)) return undefined;
  return 'Only freeholders — men with land or forty pounds — may vote.';
}
function makeFree(s: GameState, p: Person, how: string): void {
  const g = BSS(s);
  delete g.enslaved;
  p.flags.bsFree = 1;
  g.standing = clamp(g.standing + 5);
  p.trade = occupation(s, p);
  news(s, how, 'big');
  log(s, 'I am free.', 'big');
}

// ------------------------------------------------------------ actions
export interface BsAction { id: string; label: string; group: string; locked?: string; hint?: string }
export function bsActions(s: GameState, p: Person): BsAction[] {
  const out: BsAction[] = [];
  const add = (id: string, label: string, group: string, locked?: string, hint?: string) => out.push({ id, label, group, ...(locked ? { locked } : {}), ...(hint ? { hint } : {}) });
  if (!p.alive) return out;
  const g = BSS(s);
  const age = ageOf(s, p);
  const y = s.year;
  if (s.shift?.kind === 'whaler' || s.shift?.kind === 'loom' || s.shift?.kind === 'regiment') { add('b_continue', s.shift.kind === 'whaler' ? 'Back on deck' : s.shift.kind === 'loom' ? 'Back to the looms' : 'Back to the war', 'Now'); return out; }
  const once = (k: string, n = 1) => (useCount(s, k) >= n ? 'Done this year.' : undefined);
  const cash = purse(s, p);
  const W = 'Work';
  const unfree = enslaved(s);
  if (age < 6) add('b_play', 'Play in the lane', W, once('b_play', 2));
  else if (age < 14 && !studying(s)) {
    add('b_school', unfree ? 'Learn your letters in secret' : man(p) ? 'Go to the writing school' : 'Go to the dame school', W, once('b_school'), unfree ? 'Some masters allow it; some do not.' : 'Reading, writing and ciphering — and the catechism.');
    add('b_chores', g.place === FARM ? 'Mind the sheep and fetch the cows' : unfree ? 'Fetch, carry and wait at table' : 'Fetch water and run errands', W, once('b_chores'));
    if (age >= 7 && man(p) && !g.latin) add('b_latin', 'Go to the Latin School', W, unfree ? 'Enslaved children are not sent to the Latin School.' : g.place !== BOSTON ? 'The Latin School is in Boston.' : undefined, 'Free to the town’s boys: Latin and Greek from seven in the morning, and the ferule for mistakes.');
  }
  if (studying(s)) add('b_study', g.latin && age >= 14 ? 'Recite at Harvard' : 'Construe Cicero and suffer the ferule', W, once('b_study'), `Until ${g.studyUntil}.`);
  else if (age >= 14 && !g.learned) {
    if (man(p) && age <= 20) add('b_harvard', `Go to Harvard College (${money(s, P$(s, HARVARD))})`, W, unfree ? 'You are not free.' : !g.latin ? 'You need Latin from a grammar school.' : cash < P$(s, HARVARD) ? `You need ${money(s, P$(s, HARVARD))}.` : undefined, 'Four years at Cambridge: Latin, Greek, Hebrew, logic, divinity — and a degree that opens the pulpit, the bar and the counting-house.');
    if (!man(p) && age <= 25 && (!hist(s) || y >= 1837)) add('b_seminary', `Go to Mount Holyoke Female Seminary (${money(s, P$(s, HARVARD / 2))})`, W, unfree ? 'You are not free.' : cash < P$(s, HARVARD / 2) ? `You need ${money(s, P$(s, HARVARD / 2))}.` : undefined, 'Mary Lyon’s seminary at South Hadley: chemistry, Latin and algebra, for women.');
  }
  if (unfree && age >= 12) {
    const B = 'Bondage';
    add('b_serve', 'Serve in the house', B, once('b_serve'), 'Fires, water, the kitchen and the table — from before dawn.');
    add('b_hire', 'Be hired out by the day', B, once('b_hire'), 'Your master takes most of what you earn. Most — not all.');
    if (age >= 18) add('b_suit', `Sue your master for your freedom (${money(s, P$(s, LAWYER))})`, B, once('b_suit') ?? (cash < P$(s, LAWYER) ? `A lawyer costs ${money(s, P$(s, LAWYER))}.` : undefined), 'Massachusetts courts hear freedom suits — and sometimes the jury finds for the slave.');
    if (age >= 16) add('b_buy', `Buy your freedom (${money(s, P$(s, FREEDOM_PRICE))})`, B, cash < P$(s, FREEDOM_PRICE) ? `You need ${money(s, P$(s, FREEDOM_PRICE))}.` : undefined);
    if (age >= 16 && man(p)) add('b_run', 'Run away to sea', B, once('b_run'), 'Ship captains ask few questions — but your master will advertise for you.');
  }
  if (!unfree && !studying(s) && age >= 12) {
    const r = careerRank(g);
    const keepTrade = !g.career || g.career.track === 'town';
    if (g.trade && keepTrade) {
      const t = BS_TRADE_BY_ID[g.trade.id]!;
      add('b_work', `Work every hour as a ${t.name.toLowerCase()} (skill ${Math.round(g.trade.skill)})`, W, once('b_work'), 'More money and skill, at a cost to your health.');
      if (t.kind === 'whaler') add('b_whale', 'Ship out on a whaling voyage', W, once('b_whale') ?? (g.place === NANTUCKET ? undefined : 'Whalers sail from Nantucket.') ?? (hist(s) && ((y >= 1775 && y <= 1783) || y === 1808 || (y >= 1812 && y <= 1814)) ? 'The fleet is laid up — war, or the embargo.' : undefined), `Voyages: ${g.voyages}.`);
      if (t.kind === 'loom') add('b_loom', 'Run your looms for the season', W, once('b_loom') ?? (g.place === LOWELL ? undefined : 'The mills are at Lowell.'), `Seasons: ${g.shifts}.`);
      add('b_quit', 'Give up your work', W);
    } else if (!r || g.career?.track === 'town') {
      for (const t of BS_TRADES) {
        const lock = t.farm && g.place !== FARM ? 'Only on the farm.' : t.place && g.place !== t.place ? `Only at ${t.place}.` : abroad(g) && t.id !== 'labourer' && t.id !== 'seamstress' && t.id !== 'servant' ? 'Not in exile.'
          : t.who === 'men' && !man(p) ? (g.cls === 'merchant' ? 'Not for a woman of your family.' : 'Men’s work, in these years.') : t.who === 'women' && man(p) ? 'Women’s work, in these years.'
          : t.cls && !t.cls.includes(g.cls) ? 'You need capital, credit and a name on the Long Wharf.' : t.learned && !g.learned ? 'You need a college education.' : t.min && p.stats.smarts < t.min ? `Needs smarts ${t.min}.` : t.from && hist(s) && y < t.from ? `Not until ${t.from}.` : undefined;
        add(`b_trade:${t.id}`, `Take up work: ${t.name.toLowerCase()}`, 'Find work', lock, t.desc);
      }
    }
  }
  // --- moving
  const G = 'Moving';
  if (age >= 16 && !unfree) {
    const move = once('b_moveyear');
    if (g.place !== BOSTON && g.place !== HALIFAX) add('b_toboston', 'Go to Boston', G, move);
    if (g.place === HALIFAX) add('b_toboston', 'Come home from Halifax', G, move ?? (hist(s) && y < 1784 ? 'Not while the war lasts.' : undefined), 'Your old neighbours will remember which side you took.');
    if (g.place !== FARM && !abroad(g)) add('b_tofarm', 'Go back to the farm', G, move ?? (g.cls === 'farmer' ? undefined : 'Your family has no farm.'));
    if (g.place !== NANTUCKET && !abroad(g)) add('b_tonantucket', `Go to Nantucket, for the whaling (${money(s, P$(s, PASSAGE))})`, G, move ?? (!man(p) ? 'Whalers are men — their wives keep Nantucket running.' : cash < P$(s, PASSAGE) ? `You need ${money(s, P$(s, PASSAGE))}.` : undefined), 'Sand, grey shingles, Quaker meeting houses, and a harbour full of whale ships.');
    if (g.place !== LOWELL && !abroad(g) && (!hist(s) || y >= 1823)) add('b_tolowell', `Go to Lowell, to the mills (${money(s, P$(s, PASSAGE / 2))})`, G, move ?? (cash < P$(s, PASSAGE / 2) ? `You need ${money(s, P$(s, PASSAGE / 2))}.` : undefined), 'Brick mills on the Merrimack, the bell at five, and good wages — for a farmer’s daughter.');
  }
  // --- the town and the cause
  const R2 = 'The town and the cause';
  if (hist(s) && y >= 1774 && y <= 1775 && age >= 16 && !g.side && !abroad(g)) {
    add('b_side:patriot', 'Join the Sons of Liberty', R2, undefined, 'The Liberty Tree, the Committee of Correspondence, and the minute companies drilling on the Common.');
    add('b_side:loyalist', 'Stand with the King', R2, undefined, unfree ? 'The British promise freedom to slaves who come to them.' : 'Sign the loyal address to the Governor, and hope the troops can keep order.');
  }
  if (age >= 21 && (!hist(s) || y < 1822) && g.place !== HALIFAX && g.place !== LOWELL && g.place !== NANTUCKET) add('b_townmeeting', g.place === FARM ? 'Speak at the town meeting' : 'Speak at the town meeting in Faneuil Hall', R2, once('b_townmeeting') ?? freeholder(s, p), 'Every March: the selectmen, the schools, the roads, the poor — and, these days, the rights of Englishmen.');
  if (hist(s) && y >= 1765 && y <= 1775 && g.place === BOSTON && age >= 12) add('b_liberty', 'Gather under the Liberty Tree', R2, once('b_liberty'), 'The great elm at Hanover Square, with lanterns in its branches and effigies hanging from it.');
  if (hist(s) && y < 1775 && g.place === BOSTON && man(p) && age >= 12 && age <= 30) add('b_popeday', 'March in the Pope’s Day procession', R2, once('b_popeday'), 'November 5th: the North End and South End gangs drag their Pope effigies through the streets, and fight for each other’s.');
  // --- careers
  const C = 'Careers';
  const r = careerRank(g);
  if (g.career && r) {
    const t = g.career.track;
    const next = BS_TRACKS[t][g.career.rank + 1];
    if (next && ((t !== 'army' && t !== 'navy') || g.career.rank >= 2) && !(t === 'law' && g.career.rank === 0)) add('b_promote', `Seek promotion: ${next.title}`, C, once('b_promote') ?? (y - g.career.since < (t === 'army' || t === 'navy' ? 2 : t === 'town' ? 3 : 5) ? `You have been ${r.title.toLowerCase()} only since ${g.career.since}.` : undefined) ?? (next.id === 'governor' && hist(s) && y < 1780 ? 'The King appoints the Governor.' : undefined) ?? (next.id === 'senator' && hist(s) && y < 1780 ? 'There is no Senate until the constitution.' : undefined) ?? (t === 'town' && freeholder(s, p) && g.place !== LOWELL ? freeholder(s, p) : undefined) ?? (g.standing < next.standing ? `You need standing ${next.standing}.` : next.smarts && p.stats.smarts < next.smarts ? `Needs smarts ${next.smarts}.` : undefined));
    add('b_leavecareer', t === 'army' || t === 'navy' ? 'Leave the service' : t === 'ministry' ? 'Leave the pulpit' : t === 'town' ? 'Give up public life' : 'Leave the law', C, (t === 'army' || t === 'navy') && g.career.until && g.career.until > y ? `You serve until ${g.career.until}.` : (t === 'army' || t === 'navy') && warFor(s) ? 'Not in wartime.' : undefined);
  } else if (age >= 16 && !abroad(g) && !unfree) {
    add('b_town', 'Stand for office as a freeholder', C, freeholder(s, p) ?? (g.standing < 15 ? 'You need standing 15.' : undefined), 'Fence-viewer, hog-reeve, constable — and then the selectmen.');
    add('b_ministry', 'Become a candidate for the ministry', C, !man(p) ? 'Women may not preach.' : !g.learned ? 'You need a Harvard degree.' : undefined, 'A sermon on trial before the congregation, and if they like you, a call.');
    add('b_law', 'Read law in an attorney’s office', C, !man(p) ? 'Women may not practise law.' : !g.learned ? 'You need a Harvard degree.' : hist(s) && g.side === 'loyalist' && y >= 1776 ? 'Loyalists are barred from the courts.' : undefined, 'Three years copying writs and reading Coke, then admission to the bar.');
    const rev = hist(s) && y >= 1775 && y <= 1783;
    add('b_army', g.cls === 'merchant' || g.learned ? `Take a captain’s commission (${money(s, P$(s, 20))})` : 'Enlist', C, !man(p) ? 'Women did not enlist — openly.' : age > 45 ? 'Too old.' : rev && g.side === 'loyalist' ? 'The loyalist regiments are in New York, not here.' : hist(s) && black(p) && y >= 1792 ? 'Since 1792, the militia takes only white men.' : (g.cls === 'merchant' || g.learned) && cash < P$(s, 20) ? `You need ${money(s, P$(s, 20))}.` : undefined, rev ? 'The Continental Army: a musket, a cartridge box, and pay in paper money.' : 'A musket and a uniform coat.');
    add('b_navy', 'Go to sea in a ship of war', C, !man(p) ? 'Women did not go to sea — openly.' : age > 45 ? 'Too old.' : rev && g.side === 'loyalist' ? 'Not against the King.' : undefined, 'Grog, hardtack, and a share of the prize money.');
  }
  const w = warFor(s);
  if ((g.career?.track === 'army' || g.career?.track === 'navy') && w) add('b_campaign', `Go to war: ${w.where}`, 'War', useCount(s, 'b_campaign') ? 'You have fought this year.' : undefined);
  else if (g.career?.track === 'army' || g.career?.track === 'navy') add('b_drill', g.career.track === 'navy' ? 'Gun drill' : 'Drill on the Common', 'War', once('b_drill'));
  // --- faith
  const F = 'Faith';
  add('b_meeting', g.faith === 'anglican' ? 'Go to King’s Chapel' : g.faith === 'baptist' ? 'Go to the Baptist meeting' : 'Go to meeting', F, once('b_meeting'));
  if (g.faith !== 'congregational') add('b_faith:congregational', 'Join the Congregational church', F, once('b_faith'));
  if (g.faith !== 'baptist') add('b_faith:baptist', 'Be baptised by immersion, as a Baptist', F, once('b_faith'));
  // --- the town
  const T = 'The town';
  if (g.place === FARM) add('b_market', 'Take the cart to Boston market', T, once('b_market'));
  if (g.place === BOSTON) {
    add('b_tavern', 'Drink at the Green Dragon tavern', T, once('b_tavern') ?? (unfree ? 'Not without your master’s leave.' : undefined));
    add('b_common', 'Walk on the Common', T, once('b_common'));
    add('b_lecture', 'Hear the Thursday lecture', T, once('b_lecture'));
    if (g.cls === 'merchant') add('b_coffee', 'Read the papers at the British Coffee House', T, once('b_coffee') ?? (hist(s) && y >= 1776 ? 'It is the American Coffee House now.' : undefined));
  }
  if (g.place === NANTUCKET) add('b_walk', 'Watch for sails from the widow’s walk', T, once('b_walk'));
  if (g.place === LOWELL) add('b_offering', 'Write for the Lowell Offering', T, once('b_offering') ?? (hist(s) && y < 1840 ? 'Not until 1840.' : undefined), 'A magazine written by the mill girls themselves.');
  // --- home
  const H = 'Home & family';
  if (age >= 16 && !p.spouseId) add('b_marry', 'Marry', H, once('b_marry') ?? (studying(s) ? 'Not while you are a student.' : undefined));
  return out;
}

export function bsAct(s: GameState, p: Person, id: string): string {
  const a = bsActions(s, p).find((x) => x.id === id);
  if (!a) return 'Not now.';
  if (a.locked) return a.locked;
  const g = BSS(s);
  const rng = R(s);
  const [verb, arg] = id.split(':');
  switch (verb) {
    case 'b_continue': return 'CONTINUE';
    case 'b_play': use(s, 'b_play'); stat(p, 'happiness', 3); return rng.pick(['You went sledding down Beacon Hill.', 'You fished off the end of a wharf.', 'You played at soldiers on the Common.']);
    case 'b_school': use(s, 'b_school'); stat(p, 'smarts', 3); return enslaved(s) ? 'Letters scratched on a slate by the kitchen fire, when no one was looking.' : 'The New England Primer: “In Adam’s fall, we sinned all.”';
    case 'b_chores': use(s, 'b_chores'); ext(p, 'fitness', 2); return g.place === FARM ? 'Cows, sheep and stone walls.' : 'Water from the town pump, two buckets at a time.';
    case 'b_latin': g.studyUntil = s.year + 6; g.latin = true; p.trade = occupation(s, p); return 'The South Grammar School — the Latin School — on School Street: Cheever’s Accidence, Virgil, and the ferule.';
    case 'b_study': use(s, 'b_study'); stat(p, 'smarts', 4); return rng.pick(['A Latin oration, learned by heart.', 'Euclid, the first six books.', 'A flogging for skipping prayers.']);
    case 'b_harvard': spend(s, p, P$(s, HARVARD), 'Harvard College'); g.studyUntil = s.year + 4; g.college = true; p.trade = occupation(s, p); return 'Admitted to Harvard College: a room in Massachusetts Hall, commons in the hall, and your place in the class list by your family’s rank.';
    case 'b_seminary': spend(s, p, P$(s, HARVARD / 2), 'Mount Holyoke Female Seminary'); g.latin = true; g.college = true; g.studyUntil = s.year + 3; p.trade = occupation(s, p); return 'South Hadley: domestic work an hour a day, and chemistry, botany, Latin and algebra the rest.';
    case 'b_serve': use(s, 'b_serve'); stat(p, 'health', -2); ext(p, 'stress', 3); return rng.pick(['Fires laid, water carried, the table waited on, the master’s boots blacked.', 'The mistress was in a temper all day.', 'You heard the master’s guests talking about liberty over dinner.']);
    case 'b_hire': { use(s, 'b_hire'); const k = P$(s, 0.5) + rng.int(0, 240); pay(s, p, k, 'Work', 'Your share of your hire'); return `Unloading ships on the Long Wharf all day. Your master took the wages; you kept ${money(s, k)}.`; }
    case 'b_suit': {
      use(s, 'b_suit'); spend(s, p, P$(s, LAWYER), 'A lawyer for your freedom suit');
      const odds = hist(s) && s.year >= 1780 ? 0.85 : 0.3;
      if (rng.chance(odds)) { makeFree(s, p, hist(s) && s.year >= 1780 ? 'The jury found that under the new constitution all men are born free and equal — you among them. You walked out of the courthouse free.' : 'The jury of the Inferior Court found for you. Your master appealed, then gave up. You are free.'); return 'Free.'; }
      stat(p, 'happiness', -6); return 'The jury found for your master. You went back to the house.';
    }
    case 'b_buy': spend(s, p, P$(s, FREEDOM_PRICE), 'The price of your freedom'); makeFree(s, p, 'You counted out the money on your master’s desk, and he wrote out your manumission. You are free.'); return 'Free.';
    case 'b_run': {
      use(s, 'b_run');
      if (rng.chance(0.45)) { makeFree(s, p, 'You signed on as a seaman under another name, and the ship sailed on the tide. Your master’s advertisement ran for a month.'); g.trade = { id: 'sailor', skill: 20, since: s.year }; p.trade = occupation(s, p); return 'Away to sea.'; }
      stat(p, 'health', -10); g.standing = clamp(g.standing - 3); return 'A constable took you on the wharf. You were whipped, and sent back.';
    }
    case 'b_trade': { const t = BS_TRADE_BY_ID[arg!]!; g.trade = { id: t.id, skill: 15, since: s.year }; p.trade = occupation(s, p); return `You have taken up work: ${t.name.toLowerCase()}. ${t.desc}`; }
    case 'b_work': use(s, 'b_work'); stat(p, 'health', -3); g.trade!.skill = Math.min(100, g.trade!.skill + 4); return 'From dawn to dark, six days a week.';
    case 'b_quit': delete g.trade; p.trade = occupation(s, p); return 'You have given it up.';
    case 'b_whale': use(s, 'b_whale'); return startShift(s, p, 'whaler');
    case 'b_loom': use(s, 'b_loom'); return startShift(s, p, 'loom');
    case 'b_toboston': moveTo(s, p, BOSTON); if (g.side === 'loyalist') g.standing = clamp(g.standing - 10); return 'Boston: steeples, wharves, the smell of fish and tar, and the newspapers.';
    case 'b_tofarm': moveTo(s, p, FARM); g.trade = { id: 'farmer', skill: 30, since: s.year }; p.trade = occupation(s, p); return 'Back to the farm.';
    case 'b_tonantucket': spend(s, p, P$(s, PASSAGE), 'Passage to Nantucket'); moveTo(s, p, NANTUCKET); g.trade = { id: 'whaler', skill: 15, since: s.year }; p.trade = occupation(s, p); return 'Nantucket: the island where every family has a man at sea, and the women run everything else.';
    case 'b_tolowell': spend(s, p, P$(s, PASSAGE / 2), 'The stage to Lowell'); moveTo(s, p, LOWELL); return 'Lowell: brick mills, canals, the bell, and a corporation boarding house with a curfew at ten.';
    case 'b_side': {
      g.side = arg as 'patriot' | 'loyalist';
      if (g.side === 'loyalist' && (g.career?.track === 'army' || g.career?.track === 'navy')) { delete g.career; if (g.oldTrade) { g.trade = g.oldTrade; delete g.oldTrade; } p.trade = occupation(s, p); }
      return g.side === 'patriot' ? 'You have taken the oath of the Sons of Liberty. Your name is on a list — and the Governor has lists too.' : 'You have signed the loyal address. Somebody has already chalked “Tory” on your door.';
    }
    case 'b_townmeeting': use(s, 'b_townmeeting'); g.standing = clamp(g.standing + 1); return 'You stood up in the hall, and the moderator let you speak.';
    case 'b_liberty': use(s, 'b_liberty'); if (g.side !== 'loyalist') g.standing = clamp(g.standing + 1); stat(p, 'happiness', 2); return 'Speeches, songs and a lantern-lit crowd under the great elm.';
    case 'b_popeday': use(s, 'b_popeday'); stat(p, 'happiness', 4); if (rng.chance(0.2)) { stat(p, 'health', -8); return 'The North End and South End met at Union Street, and you got a cudgel on the head.'; } return 'You dragged the North End Pope all the way to Copp’s Hill and burned it.';
    case 'b_town': g.career = { track: 'town', rank: 0, since: s.year }; g.standing = clamp(g.standing + 2); return 'The town has made you a fence-viewer. It is a beginning.';
    case 'b_ministry': g.career = { track: 'ministry', rank: 0, since: s.year }; delete g.trade; p.trade = occupation(s, p); return 'You preached on trial: an hour and a half on the covenant of grace.';
    case 'b_law': g.career = { track: 'law', rank: 0, since: s.year }; delete g.trade; p.trade = occupation(s, p); return 'A desk in an attorney’s office, a copy of Coke upon Littleton, and writs to copy.';
    case 'b_army': { const cap = g.cls === 'merchant' || !!g.learned; if (cap) spend(s, p, P$(s, 20), 'A captain’s commission'); g.oldTrade = g.trade; delete g.trade; g.career = { track: 'army', rank: cap ? 3 : 0, since: s.year, until: s.year + 3 }; p.trade = occupation(s, p); return cap ? 'A captain, with a company of your neighbours.' : 'A musket, a cartridge box, and three years.'; }
    case 'b_navy': g.oldTrade = g.trade; delete g.trade; g.career = { track: 'navy', rank: 0, since: s.year, until: s.year + 3 }; p.trade = occupation(s, p); return 'A hammock, a ration of grog, and the bosun’s starter.';
    case 'b_promote': return promote(s, p);
    case 'b_leavecareer': { const was = g.career?.track; delete g.career; if ((was === 'army' || was === 'navy') && g.oldTrade) { g.trade = g.oldTrade; delete g.oldTrade; } p.trade = occupation(s, p); return 'You have left.'; }
    case 'b_campaign': return startCampaign(s, p);
    case 'b_drill': use(s, 'b_drill'); ext(p, 'fitness', 3); p.skills.arms = Math.min(100, (p.skills.arms ?? 0) + 2); return g.career?.track === 'navy' ? 'Running the guns out, again and again.' : 'Manual of arms on the Common, in the rain.';
    case 'b_meeting': use(s, 'b_meeting'); ext(p, 'stress', -3); stat(p, 'happiness', 2); return g.faith === 'anglican' ? 'The Prayer Book, an organ, and prayers for the King.' : g.faith === 'baptist' ? 'Hymns, and a sermon on believers’ baptism.' : 'Two hours on a hard bench: a sermon on the covenant, and the tithingman’s rod for anyone who nods.';
    case 'b_faith': use(s, 'b_faith'); g.faith = arg as BsFaith; return arg === 'baptist' ? 'Plunged into the river in your shirt, before the whole congregation.' : 'You have owned the covenant before the congregation.';
    case 'b_market': use(s, 'b_market'); stat(p, 'happiness', 2); return 'Over the Neck before dawn, with butter, eggs, apples and a calf, to Faneuil Hall market.';
    case 'b_tavern': use(s, 'b_tavern'); stat(p, 'happiness', 3); return rng.pick(['Flip, made with a red-hot loggerhead, and a great deal of talk about Parliament.', 'Rum punch, and a song about the Governor that you had better not repeat.', 'Cider, oysters and the news from London.']);
    case 'b_common': use(s, 'b_common'); stat(p, 'happiness', 2); return 'Cows grazing, couples walking the Mall under the elms, and the powder house on the hill.';
    case 'b_lecture': use(s, 'b_lecture'); stat(p, 'smarts', 1); return 'The Thursday lecture at the First Church: an hour on Providence.';
    case 'b_coffee': use(s, 'b_coffee'); g.standing = clamp(g.standing + 1); return 'Coffee, the London papers six weeks old, and the price of molasses.';
    case 'b_walk': use(s, 'b_walk'); ext(p, 'stress', 2); return 'A sail on the horizon — but not his.';
    case 'b_offering': use(s, 'b_offering'); stat(p, 'smarts', 2); g.standing = clamp(g.standing + 1); return 'A story about a farm girl who comes to the mills — not yourself, of course.';
    case 'b_marry': return marry(s, p);
    default: return 'Not now.';
  }
}

function moveTo(s: GameState, p: Person, place: string): void {
  const g = BSS(s);
  use(s, 'b_moveyear');
  g.place = place; p.city = place;
  if (g.trade) { const t = BS_TRADE_BY_ID[g.trade.id]!; if ((t.farm && place !== FARM) || (t.place && t.place !== place)) delete g.trade; }
  p.trade = occupation(s, p);
}

function promote(s: GameState, p: Person): string {
  const g = BSS(s);
  const rng = R(s);
  use(s, 'b_promote');
  const t = g.career!.track;
  const next = BS_TRACKS[t][g.career!.rank + 1]!;
  const chance = clamp(0.3 + (g.standing - next.standing) / 60 + (p.stats.smarts - (next.smarts ?? 40)) / 150 + (g.cls === 'merchant' ? 0.08 : 0), 0.06, 0.75);
  if (!rng.chance(chance)) { g.standing = clamp(g.standing - 1); return t === 'town' ? 'The town meeting chose someone else.' : 'Somebody else got it — somebody with better connections.'; }
  g.career!.rank += 1; g.career!.since = s.year; delete g.career!.until;
  g.standing = clamp(g.standing + 5);
  p.trade = occupation(s, p);
  if (next.id === 'governor') { p.flags.bsGovernor = 1; ext(p, 'fame', 15); addFact(s, p.id, 'fame', 'was Governor of Massachusetts', true, [], 9); }
  if (next.id === 'chief' || next.id === 'president') { ext(p, 'fame', 12); addFact(s, p.id, 'fame', next.id === 'chief' ? 'was Chief Justice of Massachusetts' : 'was President of Harvard College', true, [], 8); }
  log(s, `I became ${next.title}.`, 'big');
  return next.id === 'governor' ? 'You are Governor of the Commonwealth of Massachusetts — His Excellency.' : `You are ${next.title} now.`;
}

function marry(s: GameState, p: Person): string {
  const g = BSS(s);
  const rng = R(s);
  use(s, 'b_marry');
  const sp = birth(s, { birthYear: s.year - (man(p) ? rng.int(18, 26) : rng.int(22, 32)), gender: man(p) ? 'female' : 'male', place: g.place, cls: g.cls, black: black(p) });
  sp.sig = true; sp.flags.keep = 1;
  if (!man(p)) p.last = sp.last;
  sp.trade = enslaved(s) ? 'Enslaved in another house' : man(p) ? (g.place === FARM ? 'Farmer’s wife' : g.cls === 'merchant' ? 'Keeping house' : rng.pick(['Seamstress', 'Washerwoman', 'Keeping house'])) : g.cls === 'merchant' ? 'Merchant' : g.place === FARM ? 'Farmer' : g.place === NANTUCKET ? 'Whaleman' : rng.pick(['Sailor', 'Housewright', 'Cooper', 'Ropemaker', 'Shopkeeper']);
  relate(s, p, sp, 'spouse', 'spouse', rng.int(35, 70), rng.int(35, 70)); p.spouseId = sp.id; sp.spouseId = p.id;
  spend(s, p, P$(s, g.cls === 'merchant' ? 20 : 0.5), 'The wedding');
  stat(p, 'happiness', 5);
  return `You married ${fullName(sp)}. ${enslaved(s) ? 'Your masters gave their leave; the minister read the service in the kitchen.' : 'The banns were published, the minister married you in the parlour, and there was cake and cider.'}`;
}

// ------------------------------------------------------------ the whale ship and the looms (played as situations)
function startShift(s: GameState, p: Person, kind: 'whaler' | 'loom'): string {
  const g = BSS(s);
  const rng = R(s);
  const deck = kind === 'whaler' ? 'bs_whaler' : 'bs_loom';
  const cards = rng.shuffle([...deckCards(s, deck)]).slice(0, 3).map((c) => c.id);
  const names = shiftNames(s, p);
  names.boss = kind === 'whaler' ? 'the captain' : 'the overseer';
  s.shift = {
    kind, track: g.trade?.id ?? kind, decks: [deck], cards, step: 0, score: 0, ok: 0, perf: 0, earned: 0, names, notes: [],
    tier: Math.round(clamp(25 + (g.trade?.skill ?? 0) / 2 + (kind === 'whaler' ? g.voyages * 3 : g.shifts))),
    camp: { id: `${kind}${s.year}`, name: kind === 'whaler' ? 'A whaling voyage' : 'A season at the looms', where: kind === 'whaler' ? 'the whaling grounds' : 'the mill', days: 1, kind, won: true, role: 'soldier', how: 'volunteer', valour: 0, plunder: 0, ransom: 0 },
  };
  return kind === 'whaler' ? 'WHALER' : 'LOOM';
}
function finishWork(s: GameState, p: Person, sh: ActiveShift): string {
  const g = BSS(s);
  const camp = sh.camp!;
  if (camp.fell || p.stats.health <= 0) {
    if (survivesAll(s, p)) p.stats.health = Math.max(15, p.stats.health);
    else { playerDies(s, sh.kind === 'whaler' ? 'Lost at sea, when a whale stove the boat' : 'Consumption, from the cotton dust'); return sh.kind === 'whaler' ? 'The whale came up under the boat.' : 'The cough would not go away.'; }
  }
  if (sh.kind === 'loom') {
    g.shifts += 1;
    if (g.trade) g.trade.skill = Math.min(100, g.trade.skill + 1 + camp.valour);
    const extra = Math.round(P$(s, 2) * (0.5 + camp.valour / 2));
    pay(s, p, extra, 'Work', 'Premium for good cloth');
    return camp.valour >= 3 ? `The overseer marked your cloth first quality. ${money(s, extra)} in premiums.` : `A season at the looms. ${money(s, extra)} extra.`;
  }
  g.voyages += 1;
  if (g.trade) g.trade.skill = Math.min(100, g.trade.skill + 2);
  if (g.voyages >= 5) p.flags.bsWhaler = 1;
  if (camp.valour >= 2) {
    const gain = Math.round(P$(s, 12) * camp.valour * (0.6 + (g.trade?.skill ?? 30) / 100));
    pay(s, p, gain, 'Trade', 'Your lay of the voyage');
    return `A greasy voyage: the hold full of sperm oil. Your lay came to ${money(s, gain)}.`;
  }
  const lay = P$(s, 3);
  pay(s, p, lay, 'Trade', 'Your lay of the voyage');
  return `A poor voyage — a clean ship, half empty. Your lay came to ${money(s, lay)}, after what you owed the ship’s store.`;
}
SHIFT_HOOKS.whaler = finishWork;
SHIFT_HOOKS.loom = finishWork;

// ------------------------------------------------------------ war (played as situations)
function startCampaign(s: GameState, p: Person): string {
  const g = BSS(s);
  const rng = R(s);
  const w = warFor(s)!;
  use(s, 'b_campaign');
  const pick = (deck: string, taken: string[]) => { const pool = deckCards(s, deck).filter((c) => !taken.includes(c.id)); return pool.length ? rng.pick(pool).id : undefined; };
  const decks = ['bs_march', 'bs_battle', 'bs_named', 'bs_after'];
  const cards: string[] = [];
  for (const d of decks) { const id = d === 'bs_named' ? `bs_named.${w.card}` : pick(d, cards); if (id) cards.push(id); }
  const names = shiftNames(s, p);
  names.boss = g.career?.track === 'navy' ? 'the captain' : 'your colonel';
  s.shift = {
    kind: 'regiment', track: careerRank(g)?.id ?? 'private', decks, cards, step: 0, score: 0, ok: 0, perf: 0, earned: 0, names, notes: [],
    tier: Math.round(clamp(25 + g.campaigns * 4 + (p.skills.arms ?? 0) / 2 + (g.career?.rank ?? 0) * 5)),
    camp: { id: `${w.id}${s.year}`, name: w.name, where: w.where, days: 0, kind: 'soldier', won: w.won, role: 'soldier', how: 'levy', valour: 0, plunder: 0, ransom: 0 },
  };
  return 'REGIMENT';
}
function finishCampaign(s: GameState, p: Person, sh: ActiveShift): string {
  const camp = sh.camp!;
  const g = BSS(s);
  const rng = R(s);
  const w = warFor(s);
  const deadly = w?.deadly ?? 1;
  if (camp.fell || p.stats.health <= 0 || (rng.chance(0.035 * deadly) && !survivesAll(s, p))) {
    if (survivesAll(s, p)) p.stats.health = Math.max(15, p.stats.health);
    else { playerDies(s, rng.chance(0.3) ? (g.career?.track === 'navy' ? 'Fever, at sea' : 'Camp fever') : `Killed at ${camp.where}`); return 'Your name was in the casualty list in the Boston Gazette.'; }
  }
  g.campaigns += 1;
  p.flags.bsCampaigns = (p.flags.bsCampaigns ?? 0) + 1;
  if (w?.id === 'bunker') p.flags.bsBunker = 1;
  if (w?.id === 'guerriere' || w?.id === 'cyane') p.flags.bsIronsides = 1;
  const lines: string[] = [];
  if (camp.valour >= 4 && rng.chance(0.15)) { p.flags.bsHonour = 1; ext(p, 'fame', 6); g.standing = clamp(g.standing + 8); lines.push('Your colonel has mentioned you by name in his report to Congress.'); }
  if (g.career?.track === 'navy' && w?.won) { const prize = P$(s, 5 + camp.valour * 3); pay(s, p, prize, 'Gifts', 'Prize money'); lines.push(`Your share of the prize money: ${money(s, prize)}.`); }
  p.skills.arms = Math.min(100, (p.skills.arms ?? 0) + 3);
  g.standing = clamp(g.standing + Math.min(6, camp.valour * 2));
  const track = g.career?.track;
  const next = track ? BS_TRACKS[track][(g.career?.rank ?? 0) + 1] : undefined;
  if ((track === 'army' || track === 'navy') && next && g.career!.rank < 2 && g.standing >= next.standing && rng.chance(0.3 + camp.valour * 0.08)) {
    g.career!.rank += 1; g.career!.since = s.year; p.trade = occupation(s, p);
    lines.push(`You have been made ${next.title.toLowerCase()}.`);
  }
  log(s, `I came back from ${camp.where}.`, camp.won ? 'good' : 'neutral');
  return ['You came back.', ...lines].join(' ');
}
SHIFT_HOOKS.regiment = finishCampaign;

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
export function bsYear(s: GameState): string[] {
  const p = player(s);
  if (!p.alive) return [];
  const g = BSS(s);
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
  if (g.studyUntil && s.year >= g.studyUntil) {
    const college = !!g.college;
    delete g.studyUntil; delete g.college; stat(p, 'smarts', 3);
    if (college) { g.learned = true; if (man(p)) p.flags.bsHarvard = 1; news(s, man(p) ? 'Commencement: you have taken your degree at Harvard College, and argued a thesis in Latin before the Governor.' : 'You have finished at the seminary, as educated as almost any man in the state.', 'big'); }
    else news(s, 'You have left the Latin School, ready for college.', 'big');
  }
  if (g.career?.track === 'law' && g.career.rank === 0 && s.year - g.career.since >= 3) { g.career.rank = 1; g.career.since = s.year; g.standing = clamp(g.standing + 3); p.trade = occupation(s, p); news(s, 'You have been admitted to the bar as an attorney.', 'big'); }
  if ((g.career?.track === 'army' || g.career?.track === 'navy') && g.career.until && s.year >= g.career.until && g.career.rank < 3 && !warFor(s)) {
    delete g.career; if (g.oldTrade) { g.trade = g.oldTrade; delete g.oldTrade; } p.trade = occupation(s, p);
    news(s, 'Your enlistment is up. You have come home.', 'neutral');
  }
  if (g.career && g.career.rank >= 1 && g.career.track !== 'army' && g.career.track !== 'navy') g.standing = clamp(g.standing + (g.career.rank >= 2 ? 2 : 1));
  if (rng.chance(0.04)) { g.hard = 1; news(s, rng.pick(['A hard winter: the harbour froze, and firewood is dear.', 'A drought: the hay is thin and the corn worse.', 'Throat distemper in the town: the children are dying of it.']), 'bad'); }
  if (g.history === 'alternate') rollAlt(s);
  people(s, p);
  if (!p.alive) return g.news;
  chronicle(s, p);
  if (!p.alive) return g.news;
  if (ageOf(s, p) === 6 || ageOf(s, p) === 12 || ageOf(s, p) === 16) p.trade = occupation(s, p);
  rollEraEvents(s);
  checkAchievements(s);
  return g.news;
}

function yearMoney(s: GameState, p: Person): string {
  const g = BSS(s);
  const rng = R(s);
  const h = head(s, p);
  const house = household(s, h);
  const hh = house.reduce((n, x) => n + (ageOf(s, x) < 12 ? 0.4 : 1), 0);
  const notes: string[] = [];
  const pl = hist(s) ? priceLevel(s.year) : 1;
  const lean = hard(s) ? 0.75 : 1;
  const y = s.year;
  const unfree = enslaved(s);
  let income = 0;
  if (!unfree) {
    if (g.trade && !studying(s) && ageOf(s, p) >= 12 && (!g.career || g.career.track === 'town')) {
      const t = BS_TRADE_BY_ID[g.trade.id]!;
      const idle = hist(s) && (t.id === 'sailor' || t.id === 'whaler' || t.id === 'merchant' || t.id === 'shipwright' || t.id === 'ropemaker') && (y === 1774 || y === 1808 || (t.id === 'whaler' && y >= 1775 && y <= 1783)) ? 0.4 : 1;
      const earn = Math.round(LM(t.pay * (0.55 + g.trade.skill / 120) * (useCount(s, 'b_work') ? 1.2 : 1)) * pl * (t.farm ? lean : 1) * idle);
      pay(s, h, earn, 'Work', `A year as a ${t.name.toLowerCase()}`); income += earn;
      if (idle < 1) notes.push(y === 1808 ? 'The embargo: the ships are tied up, and there is no work.' : y === 1774 ? 'The port is closed: no ships, no work.' : 'The whale fleet is laid up for the war.');
      g.trade.skill = Math.min(100, g.trade.skill + 1);
    }
    const r = careerRank(g);
    if (r && r.pay) { const earn = Math.round(LM(r.pay) * pl); pay(s, h, earn, 'Work', `As ${r.title}`); income += earn; }
    if ((!r || g.career?.track === 'town') && !g.trade && !studying(s) && ageOf(s, p) >= 16 && g.cls !== 'merchant') { const earn = Math.round(LM(man(p) ? rng.int(15, 20) : rng.int(6, 9)) * pl * lean); pay(s, h, earn, 'Work', man(p) ? 'Day labour' : 'Spinning, sewing and washing'); income += earn; }
    if (g.cls === 'merchant' && !g.trade && !g.career && ageOf(s, p) >= 16) { const r2 = Math.round(LM(man(p) ? rng.int(30, 50) : rng.int(10, 15)) * pl); pay(s, h, r2, 'Property', man(p) ? 'Your share of the family’s business' : 'Your share of the family’s keep'); income += r2; }
  }
  const sp = person(s, h.spouseId);
  if (!unfree && sp?.alive && ageOf(s, sp) >= 15 && ageOf(s, sp) <= 60 && !(g.cls === 'merchant' && !man(sp))) {
    const [lo, hi] = man(sp) ? (g.place === FARM ? [20, 28] : ({ sailor: [18, 24], artisan: [25, 35], merchant: [100, 150], farmer: [18, 24], enslaved: [14, 20] } as Record<string, [number, number]>)[g.cls] ?? [18, 24]) : [4, 8];
    const add = Math.round(LM(rng.int(lo, hi)) * pl * lean); pay(s, h, add, 'Work', `${sp.first}’s ${man(sp) ? 'earnings' : 'spinning, sewing and washing'}`); income += add;
  }
  const kids = house.filter((x) => x !== p && ageOf(s, x) >= 12 && ageOf(s, x) < 16).length;
  if (!unfree && kids && g.cls !== 'merchant') { const m = Math.round(LM(2) * pl * kids); pay(s, h, m, 'Work', 'The older children’s earnings'); income += m; }
  let tax = 0;
  if (!unfree && hist(s) && y < 1833 && man(h) && ageOf(s, h) >= 16 && !abroad(g)) { tax = Math.round(LM(0.5) * pl); pay(s, h, -tax, 'Tax', g.faith === 'congregational' ? 'The minister’s rate' : 'The minister’s rate — for a church that is not yours'); }
  const keep = g.place === FARM ? 0.7 : g.cls === 'sailor' || g.cls === 'enslaved' ? 0.85 : 1;
  const living = unfree && h === p ? 0 : Math.round(LM(0.5 + hh * KEEP_ADULT * keep) * pl + (g.cls === 'merchant' && man(h) ? LM(60) * pl : g.cls === 'artisan' && man(h) && g.trade ? LM(8) * pl : 0));
  if (living) pay(s, h, -living, 'Living', `Bread, salt pork, cod, firewood and rent for ${y}${g.cls === 'merchant' ? ', and the servants and the carriage' : g.cls === 'artisan' && man(h) && g.trade ? ', and the shop' : ''}`);
  if (hard(s)) notes.push('A hard year.');
  if (h.cash < 0) notes.push(g.place === FARM ? 'We owe the storekeeper, on the book, until the harvest.' : 'We are living on credit at the shop.');
  for (const t of notes) log(s, t, 'neutral');
  return [`${y}: ${money(s, income)} came in; ${living ? `the household cost ${money(s, living + tax)}` : 'your master feeds and clothes you'}.`, ...notes].join(' ');
}

function people(s: GameState, p: Person): void {
  const g = BSS(s);
  const rng = R(s);
  const y = s.year;
  const h = hist(s);
  const epidemic = h && (y === 1764 || y === 1792 || y === 1775 || y === 1776) && g.place === BOSTON ? 1.4 : 1;
  for (const o of Object.values(s.people)) {
    if (!o.alive || o.id === p.id || o.country !== BS_C) continue;
    const a = ageOf(s, o);
    const q = (a < 1 ? 0.15 : a < 5 ? 0.03 : a < 15 ? 0.005 : 0.007 * Math.exp(0.06 * (a - 20))) * epidemic;
    const fam = p.rels[o.id] && ['parent', 'child', 'spouse', 'sibling'].includes(p.rels[o.id]!.kind);
    if (rng.chance(Math.min(0.6, q)) && !(fam && cheatOn(s, 'protectFamily'))) {
      o.alive = false; o.deathYear = y;
      o.deathCause = epidemic > 1 ? 'Smallpox' : a < 5 ? rng.pick(['Throat distemper', 'Fever', 'The bloody flux']) : a > 65 ? 'Old age' : rng.pick(['Consumption', 'Fever', 'Pleurisy', 'Smallpox', 'Lost at sea']);
      if (o.deathCause === 'Lost at sea' && o.gender !== 'male') o.deathCause = 'Consumption';
      if (p.rels[o.id]) news(s, `${fullName(o)} died (${o.deathCause.toLowerCase()}).`, fam ? 'bad' : 'neutral');
      if (fam) stat(p, 'happiness', -12);
      if (fam && p.parents.includes(o.id) && o.cash > 0) { pay(s, p, o.cash, 'Inheritance', `From ${fullName(o)}`); o.cash = 0; }
    }
  }
  const sp = person(s, p.spouseId);
  const mother = p.gender === 'female' ? p : sp?.gender === 'female' ? sp : undefined;
  const father = mother === p ? sp : p;
  if (sp?.alive && mother && father && ageOf(s, mother) >= 16 && ageOf(s, mother) <= 42 && rng.chance(0.27)) {
    const kid = birth(s, { birthYear: y, parents: [father, mother], place: g.place, last: father.last, cls: g.cls });
    kid.sig = true; kid.trade = 'Child'; kid.flags.keep = 1;
    relate(s, p, kid, 'child', 'parent', 90, 90);
    relate(s, sp, kid, 'child', 'parent', 90, 90);
    news(s, `${kid.first} was born, and baptised on the next Sunday.`, 'big');
    if (mother === p && !survivesAll(s, p) && rng.chance(0.01)) { playerDies(s, 'Childbed'); return; }
  }
  const age = ageOf(s, p);
  applyYearCheats(s, p);
  stat(p, 'health', ((86 - Math.max(0, age - 25) * 0.85) - p.stats.health) * 0.25);
  if (age > 30) stat(p, 'looks', -rng.float(0, 1.1));
  const q = (age < 1 ? 0.1 : age < 5 ? 0.022 : age < 15 ? 0.004 : 0.0065 * Math.exp(0.06 * (age - 20))) * clamp(Math.exp((60 - p.stats.health) / 25), 0.4, 6) * epidemic;
  if (!survivesAll(s, p) && (p.stats.health <= 0 || rng.chance(Math.min(0.6, q)))) { playerDies(s, epidemic > 1 ? 'Smallpox' : age > 65 ? 'Old age' : rng.pick(['Consumption', 'Fever', 'Pleurisy'])); return; }
  if (survivesAll(s, p) && p.stats.health <= 0) p.stats.health = 1;
}

function chronicle(s: GameState, p: Person): void {
  const g = BSS(s);
  if (!hist(s)) return;
  const rng = R(s);
  for (const c of BS_CHRONICLE) {
    if (c.y !== s.year || g.seen.includes(c.id)) continue;
    g.seen.push(c.id);
    news(s, c.text, c.tone);
    switch (c.fx) {
      case 'fire': if (g.place === BOSTON && rng.chance(0.3)) { const h = head(s, p); const lost = Math.round(Math.max(0, h.cash) * 0.3); h.cash -= lost; news(s, `Your lodging was in the path of the fire. You saved what you could carry: ${money(s, lost)} lost.`, 'bad'); } break;
      case 'smallpox':
        if (g.place === BOSTON) {
          const h = head(s, p);
          if (h.cash >= P$(s, 2) && !enslaved(s)) { h.cash -= P$(s, 2); news(s, 'You were inoculated at the hospital on Castle Island: three weeks of fever and a few pocks, and never again.', 'neutral'); }
          else if (rng.chance(0.25)) { stat(p, 'health', -30); stat(p, 'looks', -10); news(s, 'You took the smallpox the natural way. You lived, with the marks to show for it.', 'bad'); }
        }
        break;
      case 'port': if (g.place === BOSTON && (g.cls === 'sailor' || g.cls === 'merchant')) g.hard = Math.max(g.hard ?? 0, 2); break;
      case 'evacuation':
        if (g.side === 'loyalist' && g.place === BOSTON) {
          g.place = HALIFAX; p.city = g.place; p.flags.bsHalifax = 1;
          if (enslaved(s)) makeFree(s, p, 'You went aboard the British transports with the other Black loyalists. In Halifax, nobody owns you.');
          const h = head(s, p); const lost = Math.round(Math.max(0, h.cash) * 0.5); h.cash -= lost;
          if (g.trade && BS_TRADE_BY_ID[g.trade.id]!.farm) delete g.trade;
          p.trade = occupation(s, p);
          news(s, `You sailed with the fleet for Halifax, with what you could carry. Your house and goods will be confiscated: ${money(s, lost)} lost.`, 'bad');
        } else if (g.side === 'patriot') { g.standing = clamp(g.standing + 5); }
        break;
      case 'abolition': if (g.enslaved) makeFree(s, p, 'Slavery is over in Massachusetts. You told your master you would stay only for wages — and he paid them.'); break;
      case 'shays': if (g.place === FARM && purse(s, p) < 0) { g.hard = Math.max(g.hard ?? 0, 1); news(s, 'The sheriff has been at the farm with a writ for your debts. Your neighbours are talking about closing the court.', 'bad'); } break;
      case 'embargo': if (g.cls === 'sailor' || g.cls === 'merchant' || g.place === NANTUCKET) g.hard = Math.max(g.hard ?? 0, 1); break;
      case 'cold': if (g.place === FARM) g.hard = Math.max(g.hard ?? 0, 1); break;
      case 'panic': if (g.cls === 'merchant' && purse(s, p) > P$(s, 100)) { const h = head(s, p); const lost = Math.round(h.cash * 0.25); h.cash -= lost; news(s, `Two of your debtors have failed, and your bank has suspended. You have lost ${money(s, lost)}.`, 'bad'); } break;
      default: break;
    }
  }
}

function rollAlt(s: GameState): void {
  const g = BSS(s);
  const rng = R(s);
  g.altWar ??= {};
  if (rng.chance(0.05)) g.altWar[s.year] = rng.pick(['France', 'Spain', 'Britain', 'the Algerine pirates', 'the Shawnee']);
  for (const k of Object.keys(g.altWar)) if (Number(k) < s.year - 3) delete g.altWar[Number(k)];
}

/** Plain numbers for the screen. */
export function bsView(s: GameState) {
  const g = BSS(s);
  const p = player(s);
  const w = warFor(s);
  const r = careerRank(g);
  return {
    year: yearLabel(s.year), ruler: rulerOf(s.year), cls: BS_CLASS_NAME[g.cls], faith: BS_FAITH_NAME[g.faith], place: placeName(s, g),
    enslaved: enslaved(s), latin: !!g.latin, learned: !!g.learned, studying: g.studyUntil, side: g.side, exile: abroad(g),
    standing: Math.round(g.standing), trade: g.trade ? { ...g.trade, name: BS_TRADE_BY_ID[g.trade.id]!.name } : undefined,
    career: r?.title, war: w ? { name: w.name, where: w.where } : undefined, hard: hard(s), vote: !freeholder(s, p),
    campaigns: g.campaigns, voyages: g.voyages, shifts: g.shifts, news: g.news, purse: purse(s, p),
  };
}

export function bsHeir(s: GameState, h: Person): void {
  const g = BSS(s);
  delete g.career; delete g.studyUntil; delete g.oldTrade;
  if (g.trade && BS_TRADE_BY_ID[g.trade.id]!.who === 'men' && !man(h)) delete g.trade;
  if (g.trade && BS_TRADE_BY_ID[g.trade.id]!.who === 'women' && man(h)) delete g.trade;
  if (g.trade && BS_TRADE_BY_ID[g.trade.id]!.learned) delete g.trade;
  delete g.learned; delete g.latin;
  if (g.side && !(g.history === 'historical' && s.year <= 1800)) delete g.side;
  g.campaigns = 0; g.voyages = 0; g.shifts = 0;
  g.standing = Math.round(g.standing * 0.7);
  h.trade = occupation(s, h);
}
ERA_HOOKS.bsHeir = bsHeir;
