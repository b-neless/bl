// Golden Age Amsterdam: a life from 1620, lived a year at a time, from the end of
// the truce with Spain through the tulips, Rembrandt, the Peace of Münster, three
// wars with England, the disaster year, the wind trade and the crash of 1763 to the
// French in 1795. Sail to Batavia with the East India Company and paint for the
// market (both played as situations); go to sea with the fleet (played as
// situations); buy Company shares on the Exchange and tulips on paper; rise from
// sailor to admiral, or from clerk to burgomaster. The rules of the time apply: only
// members of the Reformed Church hold office; the guilds keep Jews out; Mennonites do
// not bear arms; women do not go to sea — unless they go in breeches.
// Deterministic: R(s) only.
import type { GameState, Person, Gender, ActiveShift } from '../types.js';
import type { AmState } from './amtypes.js';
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
  GL, AM_START, AM_C, JORDAAN, GRACHT, VLOOIENBURG, WATERLAND, AM_CLASS_NAME, AM_FAITH_NAME, rulerOf, AM_CHRONICLE, amWarIn,
  AM_TRADES, AM_TRADE_BY_ID, AM_TRACKS, PART, vocPrice, vocDividend, tulipPrice, tulipMania, priceLevel, KEEP_ADULT,
  type AmClass, type AmFaith, type AmWar, type AmRank,
} from '../../content/amsterdam.js';

export function AMS(s: GameState): AmState { if (!s.ams) throw new Error('Not an Amsterdam game'); return s.ams; }
export const yearLabel = (y: number): string => `${y}`;
const man = (p: Person) => p.gender === 'male';
const hist = (s: GameState) => AMS(s).history === 'historical';
export function careerRank(g: AmState): AmRank | undefined { return g.career ? AM_TRACKS[g.career.track][g.career.rank] : undefined; }
const inTown = (g: AmState) => g.place !== WATERLAND;
const rich = (g: AmState) => g.cls === 'regent' || g.cls === 'sephardi';

const NAMES: Record<'dutch' | 'sephardi', { m: readonly string[]; f: readonly string[] }> = {
  dutch: { m: ['Jan', 'Pieter', 'Claes', 'Cornelis', 'Hendrick', 'Willem', 'Dirck', 'Jacob', 'Gerrit', 'Adriaen', 'Frans', 'Joost', 'Maerten', 'Reyer', 'Gijsbert', 'Floris'], f: ['Grietje', 'Trijntje', 'Neeltje', 'Aeltje', 'Geertruyd', 'Maritgen', 'Saskia', 'Hendrickje', 'Catharina', 'Lijsbeth', 'Anna', 'Machteld', 'Volckje', 'Agatha'] },
  sephardi: { m: ['Abraham', 'Isaac', 'Jacob', 'David', 'Manuel', 'Moses', 'Daniel', 'Samuel', 'Joseph', 'Aaron'], f: ['Sara', 'Rachel', 'Rebecca', 'Esther', 'Judith', 'Leonor', 'Ribca', 'Branca', 'Abigail', 'Hannah'] },
};
const SURNAMES: Record<AmClass, readonly string[]> = {
  jordaan: ['de Vries', 'Smit', 'Visser', 'Brouwer', 'de Wit', 'Mulder', 'Bakker', 'Schipper'],
  craft: ['van der Heyden', 'de Keyser', 'Vos', 'Bos', 'Kok', 'van Dam', 'Timmer'],
  regent: ['Bicker', 'de Graeff', 'Hooft', 'Huydecoper', 'Six', 'Witsen', 'Valckenier', 'Corver', 'Hudde', 'Reael'],
  sephardi: ['Pinto', 'Curiel', 'Teixeira', 'de Castro', 'Belmonte', 'Mendes', 'da Costa', 'Pereira', 'Lopes Suasso'],
  waterland: ['Schouten', 'Boon', 'Kaan', 'Tol', 'Zeeman', 'Ruyter'],
};
const pool = (cls: AmClass) => (cls === 'sephardi' ? NAMES.sephardi : NAMES.dutch);
function birth(s: GameState, o: { birthYear: number; gender?: Gender; parents?: Person[]; place: string; first?: string; last?: string; cls: AmClass }): Person {
  const x = makePerson(s, { birthYear: o.birthYear, country: AM_C, city: o.place, wealthClass: 1, ...(o.parents ? { parents: o.parents } : {}), ...(o.gender ? { gender: o.gender } : {}), ...(o.first ? { first: o.first } : {}) });
  if (!o.first) {
    const taken = takenNames(s, o.parents ?? []);
    const base = x.gender === 'male' ? pool(o.cls).m : pool(o.cls).f;
    const free = base.filter((n) => !taken.has(n));
    x.first = R(s).pick(free.length ? free : base);
  }
  x.last = o.last ?? R(s).pick(SURNAMES[o.cls]);
  if (!o.parents?.length) { const rng = R(s); x.look.skin = o.cls === 'sephardi' ? rng.int(0, 1) : 0; x.look.hairColor = o.cls === 'sephardi' ? 0 : rng.int(0, 4); }
  return x;
}
function distinct(s: GameState, x: Person, me: Person, cls: AmClass): void {
  if (x.first !== me.first) return;
  x.first = R(s).pick((x.gender === 'male' ? pool(cls).m : pool(cls).f).filter((n) => n !== me.first));
}

// ------------------------------------------------------------ a new life
export interface AmStart { seed?: number; first?: string; gender?: Gender; cls?: AmClass; faith?: AmFaith; start?: 'born' | 'youth' | 'adult'; history?: 'historical' | 'alternate' }
const START: Record<AmClass, { cash: number; standing: number; shares: number; trade?: string; womanTrade?: string; father: string; mother: string; place: string; faith: AmFaith }> = {
  jordaan: { cash: 20, standing: 5, shares: 0, trade: 'porter', womanTrade: 'spinner', father: 'Porter at the weigh-house', mother: 'Spinner', place: JORDAAN, faith: 'reformed' },
  craft: { cash: 120, standing: 20, shares: 0, trade: 'carpenter', womanTrade: 'shopkeeper', father: 'Master carpenter', mother: 'Keeps the shop', place: JORDAAN, faith: 'reformed' },
  regent: { cash: 4000, standing: 55, shares: 4, trade: 'merchant', father: 'Merchant, of the vroedschap', mother: 'Keeping house on the Herengracht', place: GRACHT, faith: 'reformed' },
  sephardi: { cash: 1500, standing: 30, shares: 2, trade: 'merchant', father: 'A merchant in sugar and Brazil wood', mother: 'Keeping house', place: VLOOIENBURG, faith: 'jewish' },
  waterland: { cash: 60, standing: 15, shares: 0, trade: 'dairy', womanTrade: 'dairy', father: 'Dairy farmer', mother: 'Cheese-maker', place: WATERLAND, faith: 'mennonite' },
};

export function newAmGame(o: AmStart = {}): GameState {
  const seed = (o.seed ?? Math.floor(Math.random() * 2 ** 31)) >>> 0;
  const s = emptyState(seed, AM_START);
  s.era = 'amsterdam';
  const rng = R(s);
  const cls: AmClass = o.cls ?? 'jordaan';
  const st = START[cls];
  const faith: AmFaith = o.faith ?? st.faith;
  const place = st.place;
  const myAge = o.start === 'born' ? 0 : o.start === 'adult' ? 20 : 16;
  const fam = rng.pick(SURNAMES[cls]);
  const father = birth(s, { birthYear: AM_START - myAge - rng.int(22, 36), gender: 'male', place, last: fam, cls });
  const mother = birth(s, { birthYear: AM_START - myAge - rng.int(20, 30), gender: 'female', place, last: fam, cls });
  relate(s, father, mother, 'spouse', 'spouse', rng.int(40, 75)); father.spouseId = mother.id; mother.spouseId = father.id;
  const me = birth(s, { birthYear: AM_START - myAge, parents: [father, mother], place, last: fam, cls, ...(o.gender ? { gender: o.gender } : {}), ...(o.first ? { first: o.first } : {}) });
  s.playerId = me.id; me.wasPlayer = true; me.sig = true;
  relate(s, me, father, 'parent', 'child', 70, 80);
  relate(s, me, mother, 'parent', 'child', 80, 85);
  for (let i = 0; i < rng.int(1, 4); i++) {
    const sb = birth(s, { birthYear: Math.max(mother.birthYear + 18, AM_START - rng.int(Math.max(0, myAge - 8), myAge + 8)), parents: [father, mother], place, last: fam, cls });
    if (ageOf(s, sb) < 0) continue;
    relate(s, me, sb, 'sibling', 'sibling', rng.int(45, 80)); sb.sig = true; sb.flags.keep = 1;
  }
  for (const x of [father, mother]) { x.sig = true; x.flags.keep = 1; }
  father.trade = st.father; mother.trade = st.mother;
  const patron = birth(s, { birthYear: AM_START - rng.int(36, 55), gender: 'male', place, cls: cls === 'sephardi' ? 'sephardi' : 'regent' });
  patron.trade = cls === 'sephardi' ? 'A parnas of the synagogue, and a banker' : cls === 'regent' ? 'A burgomaster, your father’s cousin' : cls === 'waterland' ? 'The cheese merchant at Purmerend' : 'A merchant on the Keizersgracht';
  distinct(s, patron, me, cls);
  patron.sig = true; patron.flags.keep = 1; patron.cash = GL(20000);
  relate(s, me, patron, 'boss', 'coworker', 40, 35);
  for (let i = 0; i < 5; i++) {
    const n = birth(s, { birthYear: AM_START - myAge - rng.int(-4, 10), place, cls: cls === 'regent' ? 'craft' : cls });
    distinct(s, n, me, cls);
    n.trade = ageOf(s, n) < 12 ? 'Child' : cls === 'waterland' ? rng.pick(['Dairy farmer', 'Herring fisherman', 'Cheese-maker']) : cls === 'sephardi' ? rng.pick(['Diamond cutter', 'Tobacco spinner', 'Broker']) : rng.pick(['Porter', 'Sailor', 'Carpenter', 'Spinner', 'Maidservant']);
    n.sig = true; n.flags.keep = 1;
    if (myAge >= 6) relate(s, me, n, 'friend', 'friend', rng.int(35, 65));
  }
  const adult = myAge >= 14;
  const tradeId = !adult ? undefined : man(me) ? st.trade : st.womanTrade;
  s.ams = {
    cls, faith, history: o.history ?? 'historical', place, standing: st.standing, shares: st.shares, bulbs: 0, bulbCost: 0, voyages: 0, paintings: 0, battles: 0, seen: [], news: [],
    ...(tradeId ? { trade: { id: tradeId, skill: 30, since: AM_START } } : {}),
    ...(cls === 'regent' || cls === 'sephardi' || (cls === 'craft' && myAge >= 12) ? { literate: true } : {}),
  };
  if (myAge >= 16) me.cash = GL(st.cash); else father.cash = GL(st.cash);
  me.trade = occupation(s, me);
  log(s, `I was ${myAge ? `born ${myAge} years ago` : 'born'} ${place === WATERLAND ? 'in a farmhouse in Waterland, behind the dike, across the IJ from Amsterdam' : place === GRACHT ? 'in a house on the Herengracht, in the new ring of canals' : place === VLOOIENBURG ? 'on the Vlooienburg, among the Portuguese Jews' : 'in the Jordaan, in two rooms up a ladder-stair'}. ${AM_CLASS_NAME[cls]}.`, 'big');
  if (myAge > 0) log(s, `It is ${s.year}. I am ${fullName(me)}, ${myAge} years old.`, 'neutral');
  chronicle(s, me);
  snapshot(s, 'year', `Start · ${s.year}`);
  return s;
}

// ------------------------------------------------------------ helpers
function household(s: GameState, p: Person): Person[] {
  const out = [p];
  const sp = person(s, p.spouseId);
  if (sp?.alive) out.push(sp);
  for (const id of p.children) { const c = person(s, id); if (c?.alive && ageOf(s, c) < 15) out.push(c); }
  for (const id of p.parents) { const c = person(s, id); if (c?.alive && ageOf(s, c) >= 60) out.push(c); }
  return out;
}
function supported(s: GameState, p: Person): boolean { return ageOf(s, p) < 16 && p.parents.some((id) => person(s, id)?.alive); }
function head(s: GameState, p: Person): Person { if (!supported(s, p)) return p; return p.parents.map((id) => person(s, id)).find((x) => x?.alive) ?? p; }
function spend(s: GameState, p: Person, f: number, what: string): void { const h = head(s, p); if (h === p) pay(s, p, -f, 'Living', what); else h.cash -= f; }
function purse(s: GameState, p: Person): number { return head(s, p).cash; }
function news(s: GameState, t: string, tone: 'good' | 'bad' | 'neutral' | 'big' = 'neutral'): void { log(s, t, tone); AMS(s).news.push(t); }
const P$ = (s: GameState, n: number) => Math.round(GL(n) * (hist(s) ? priceLevel(s.year) : 1));
const studying = (s: GameState) => (AMS(s).studyUntil ?? 0) > s.year;
const companyGone = (s: GameState) => hist(s) && s.year >= 1800;
/** What one part of a Company share fetches on the Exchange this year, in stuivers. */
export const partPrice = (s: GameState) => GL((PART * vocPrice(hist(s) ? s.year : 1660)) / 100);
const bulbPrice = (s: GameState) => GL(tulipPrice(hist(s) ? s.year : 1633));
export function placeName(_s: GameState, g: AmState): string { return g.place; }
export function occupation(s: GameState, p: Person): string {
  const g = AMS(s);
  const age = ageOf(s, p);
  if (age < 5) return 'Child';
  if (studying(s)) return 'At school';
  if (age < 12) return g.place === WATERLAND ? 'Minding the cows' : 'Child';
  const r = careerRank(g);
  if (r) return r.title;
  if (g.trade) return g.disguised ? `${AM_TRADE_BY_ID[g.trade.id]!.name} (in breeches)` : AM_TRADE_BY_ID[g.trade.id]!.name;
  if (g.cls === 'regent') return man(p) ? 'A gentleman of the Herengracht' : 'A lady of the Herengracht';
  return man(p) ? 'Day labourer' : 'Keeping house';
}
export function warFor(s: GameState, y = s.year): AmWar | undefined {
  const g = AMS(s);
  if (g.history === 'historical') return amWarIn(y);
  const c = g.altWar?.[y];
  return c ? { id: `alt${y}`, from: y, to: y, name: `War with ${c}`, where: c, card: 'alt', won: true } : undefined;
}
const hard = (s: GameState) => (AMS(s).hard ?? 0) > 0;

// ------------------------------------------------------------ actions
export interface AmAction { id: string; label: string; group: string; locked?: string; hint?: string }
export function amActions(s: GameState, p: Person): AmAction[] {
  const out: AmAction[] = [];
  const add = (id: string, label: string, group: string, locked?: string, hint?: string) => out.push({ id, label, group, ...(locked ? { locked } : {}), ...(hint ? { hint } : {}) });
  if (!p.alive) return out;
  const g = AMS(s);
  const age = ageOf(s, p);
  const y = s.year;
  const H$ = hist(s);
  if (s.shift?.kind === 'retour' || s.shift?.kind === 'schilder' || s.shift?.kind === 'vloot') { add('am_continue', s.shift.kind === 'retour' ? 'Back on deck' : s.shift.kind === 'schilder' ? 'Back to the easel' : 'Back to the fleet', 'Now'); return out; }
  const once = (k: string, n = 1) => (useCount(s, k) >= n ? 'Done this year.' : undefined);
  const cash = purse(s, p);
  const W = 'Work';
  if (age < 5) add('am_play', 'Play with a hoop and a top', W, once('am_play', 2));
  else if (age < 12 && !studying(s)) {
    add('am_skate', 'Skate on the frozen canals', W, once('am_skate'), 'Everyone skates — burgomasters, beggars and children.');
    if (!g.literate) add('am_school', 'Go to school', W, cash < P$(s, 6) ? `The schoolmaster wants ${money(s, P$(s, 6))}.` : undefined, g.cls === 'sephardi' ? 'Hebrew and Portuguese at the Talmud Torah school.' : 'Reading, writing, the catechism and the rod.');
  }
  if (studying(s)) add('am_study', 'Learn your letters and your sums', W, once('am_study'), `Until ${g.studyUntil}.`);
  else if (age >= 12) {
    const r = careerRank(g);
    if (g.trade && !r) {
      const t = AM_TRADE_BY_ID[g.trade.id]!;
      add('am_work', `Work every hour as a ${t.name.toLowerCase()} (skill ${Math.round(g.trade.skill)})`, W, once('am_work'), 'More money and skill, at a cost to your health.');
      if (t.kind === 'retour') add('am_retour', 'Sail to Batavia on a retourschip', W, once('am_retour') ?? (age < 15 ? 'Ship’s boys start at fifteen.' : age > 55 ? 'Too old for the Indies.' : undefined), `Voyages made: ${g.voyages}. Two in five never come home.`);
      if (t.kind === 'schilder') add('am_schilder', 'Paint a canvas', W, once('am_schilder'), `Canvases painted: ${g.paintings}.${g.master ? ' You are a master of the Guild of St Luke.' : ' Six good ones, and the guild may make you a master.'}`);
      add('am_quit', 'Give up your work', W);
    } else if (!r) {
      for (const t of AM_TRADES) {
        const lock = t.town && !inTown(g) ? 'Only in the city.' : t.country && inTown(g) ? 'Only in Waterland.' : t.who === 'men' && !man(p) ? 'Men’s work.' : t.who === 'women' && man(p) ? 'Women’s work.'
          : t.cls && !t.cls.includes(g.cls) ? 'Not for your family.' : t.guild && g.faith === 'jewish' && t.id !== 'printer' && t.id !== 'surgeon' ? 'The guilds do not admit Jews.' : t.literate && !g.literate ? 'You need to read and write.'
            : t.min && p.stats.smarts < t.min ? `Needs smarts ${t.min}.` : t.from && H$ && y < t.from ? `Not until ${t.from}.` : undefined;
        add(`am_trade:${t.id}`, `Take up work: ${t.name.toLowerCase()}`, 'Find work', lock, t.desc);
      }
      if (!man(p) && age >= 16) add('am_breeches', 'Cut your hair, put on breeches, and sign on with the Company as a man', 'Find work', age > 30 ? 'Too old to pass for a boy.' : p.spouseId ? 'A married woman would be missed.' : undefined, 'Women have done it — and some were only found out at the Cape, or in childbirth.');
    }
  }
  // --- money: the Exchange and the tulips
  const M = 'The Exchange';
  if (age >= 16) {
    const pp = Math.round(partPrice(s) * 1.01);
    if (!companyGone(s)) add('am_buyshare', `Buy a part of a Company share (${money(s, pp)} at ${vocPrice(H$ ? y : 1660)}%)`, M, once('am_buyshare', 3) ?? (cash < pp ? `You need ${money(s, pp)}.` : undefined), `You hold ${g.shares} part${g.shares === 1 ? '' : 's'} — ${money(s, GL(g.shares * PART))} at par. The dividend this year: ${vocDividend(H$ ? y : 1660)}%.`);
    if (g.shares > 0 && !companyGone(s)) add('am_sellshare', `Sell a part (${money(s, Math.round(partPrice(s) * 0.99))})`, M, once('am_sellshare', 3));
    if (H$ && tulipMania(y)) add('am_tulip', `Buy a tulip bulb on paper (${money(s, bulbPrice(s))})`, M, once('am_tulip', 3) ?? (cash < bulbPrice(s) ? `You need ${money(s, bulbPrice(s))}.` : undefined), 'In the back room of an inn: a slate, a jug of wine, and wine-money for the seller.');
    if (g.bulbs > 0) add('am_selltulip', `Sell your ${g.bulbs} bulb${g.bulbs === 1 ? '' : 's'} (${money(s, g.bulbs * bulbPrice(s))})`, M, once('am_selltulip'), `They cost you ${money(s, g.bulbCost)}.`);
  }
  // --- moving
  const G = 'Moving';
  if (age >= 16) {
    const move = once('am_moveyear');
    if (g.place !== JORDAAN) add('am_tojordaan', 'Move to the Jordaan', G, move, 'Narrow streets named after flowers, breweries, workshops and a great many people.');
    if (g.place !== GRACHT) add('am_togracht', 'Buy a house on the Herengracht', G, move ?? (cash < P$(s, 15000) ? `A canal house costs ${money(s, P$(s, 15000))}.` : undefined), 'A double-fronted house, a garden behind, and a coach house on the street at the back.');
    if (g.place !== VLOOIENBURG) add('am_tovlooienburg', 'Move to the Vlooienburg', G, move, 'Between the Amstel and the Houtgracht: the Portuguese, the Germans, and Rembrandt’s house in the Breestraat.');
    if (g.place !== WATERLAND) add('am_towaterland', 'Move out to Waterland', G, move, 'Meadows, dikes, wooden houses painted green, and the Mennonite meeting-house.');
  }
  // --- the town
  const T = 'The town';
  if (age >= 14) {
    add('am_kermis', 'Go to the kermis', T, once('am_kermis'), 'Quacks, rope-dancers, waffles and a puppet show.');
    if (age >= 18 && inTown(g)) add('am_portrait', `Have your portrait painted (${money(s, P$(s, 60))})`, T, once('am_portrait') ?? (cash < P$(s, 60) ? `A portrait costs ${money(s, P$(s, 60))}.` : g.standing < 20 ? 'You need standing 20.' : undefined), 'In black, with a ruff, by someone fashionable.');
    if (man(p) && age >= 18 && age <= 60 && inTown(g) && !g.schutter) add('am_schutter', `Join the civic guard (${money(s, P$(s, 40))} for a musket and a sash)`, T, g.faith === 'jewish' ? 'Jews are not admitted to the civic guard.' : g.faith === 'mennonite' ? 'Mennonites do not bear arms — they pay the exemption instead.' : g.standing < 15 ? 'The civic guard is for burghers of some standing (15).' : cash < P$(s, 40) ? `You need ${money(s, P$(s, 40))}.` : undefined, 'Twenty companies, one for each district: drill at the doelen, and banquets that last three days.');
    if (g.schutter) add('am_drill', 'Drill at the doelen, and feast after', T, once('am_drill'));
  }
  // --- careers
  const C = 'Careers';
  const r = careerRank(g);
  if (g.career && r) {
    const t = g.career.track;
    const next = AM_TRACKS[t][g.career.rank + 1];
    if (next && !(t === 'navy' && g.career.rank < 2)) add('am_promote', `Seek promotion: ${next.title}`, C, once('am_promote')
      ?? (y - g.career.since < (t === 'navy' ? 2 : 4) ? `You have been ${r.title.toLowerCase()} only since ${g.career.since}.` : undefined)
      ?? (t === 'city' && g.faith !== 'reformed' ? 'Only members of the Reformed Church hold office in the city.' : undefined)
      ?? (t === 'city' && next.id === 'vroedschap' && g.cls !== 'regent' && cash < P$(s, 20000) ? `The vroedschap fills its own seats — with men worth ${money(s, P$(s, 20000))}.` : undefined)
      ?? (g.standing < next.standing ? `You need standing ${next.standing}.` : next.smarts && p.stats.smarts < next.smarts ? `Needs smarts ${next.smarts}.` : undefined));
    add('am_leavecareer', t === 'navy' ? 'Leave the navy' : 'Leave the town hall', C, t === 'navy' && warFor(s) ? 'Not in wartime — deserters are keelhauled, or hanged from the yardarm.' : undefined);
  } else if (age >= 16) {
    add('am_navy', 'Join the Admiralty’s fleet', C, !man(p) ? 'Women do not serve in the fleet.' : g.faith === 'mennonite' ? 'Mennonites do not bear arms.' : age > 50 ? 'Too old.' : undefined, 'Twelve guilders a month, prize money, and the Admiralty of Amsterdam’s yard on Kattenburg.');
    add('am_klerk', 'Become a clerk at the town hall', C, !man(p) ? 'Women do not hold office.' : !g.literate ? 'You need to read and write.' : g.faith !== 'reformed' ? 'Only members of the Reformed Church hold office in the city.' : undefined, 'Copying deeds and minutes for the secretary of the city.');
  }
  const w = warFor(s);
  if (g.career?.track === 'navy' && w) add('am_campaign', `Go to sea with the fleet: ${w.where}`, 'War', useCount(s, 'am_campaign') ? 'You have fought this year.' : undefined);
  else if (g.career?.track === 'navy') add('am_convoy', 'Convoy the Baltic fleet past the Dunkirk privateers', 'War', once('am_convoy'), 'Grain, timber and tar from Danzig and Riga: the mother trade.');
  // --- faith
  const F = 'Faith';
  add('am_pray', g.faith === 'reformed' ? (H$ && y >= 1631 ? 'Hear the sermon at the Westerkerk' : 'Hear the sermon in the Oude Kerk') : g.faith === 'catholic' ? 'Go to mass in the attic church' : g.faith === 'mennonite' ? 'Go to the meeting at the Lamb' : g.faith === 'lutheran' ? 'Go to the Lutheran church on the Spui' : (H$ && y >= 1675 ? 'Go to the great synagogue' : 'Go to the synagogue on the Houtgracht'), F, once('am_pray'));
  if (g.faith !== 'reformed' && g.faith !== 'jewish') add('am_faith:reformed', 'Join the Reformed Church', F, once('am_faith'), 'The public church: the only road to office.');
  // --- home
  if (age >= 16 && !p.spouseId) add('am_marry', 'Marry', 'Home & family', once('am_marry') ?? (g.disguised ? 'Not while you are passing for a man.' : undefined));
  return out;
}

export function amAct(s: GameState, p: Person, id: string): string {
  const a = amActions(s, p).find((x) => x.id === id);
  if (!a) return 'Not now.';
  if (a.locked) return a.locked;
  const g = AMS(s);
  const rng = R(s);
  const [verb, arg] = id.split(':');
  switch (verb) {
    case 'am_continue': return 'CONTINUE';
    case 'am_play': use(s, 'am_play'); stat(p, 'happiness', 3); return rng.pick(['A hoop down the quay, and nearly into the canal.', 'Kolf on the ice with a stick and a ball.', 'Marbles on the bridge.']);
    case 'am_skate': use(s, 'am_skate'); ext(p, 'fitness', 3); stat(p, 'happiness', 3); return g.place === WATERLAND ? 'From village to village along the ditches, with a koek-en-zopie tent at every bridge.' : 'Round and round the Herengracht, past the regents’ wives in fur.';
    case 'am_school': spend(s, p, P$(s, 6), 'The schoolmaster'); g.studyUntil = s.year + 3; p.trade = occupation(s, p); return g.cls === 'sephardi' ? 'Hebrew in the morning, Portuguese in the afternoon, and Spanish for the poetry.' : 'An ABC board, the Heidelberg catechism, and a schoolmaster with a ferule.';
    case 'am_study': use(s, 'am_study'); stat(p, 'smarts', 4); return 'Your letters, your sums, and the multiplication table chanted aloud.';
    case 'am_trade': { const t = AM_TRADE_BY_ID[arg!]!; g.trade = { id: t.id, skill: 15, since: s.year }; p.trade = occupation(s, p); return `You have taken up work: ${t.name.toLowerCase()}. ${t.desc}`; }
    case 'am_breeches': g.trade = { id: 'sailor', skill: 10, since: s.year }; g.disguised = true; p.trade = occupation(s, p); return 'Your hair cut short, your brother’s breeches, a deeper voice — and a name: Jan. The Company’s recruiter did not look twice.';
    case 'am_work': use(s, 'am_work'); stat(p, 'health', -3); g.trade!.skill = Math.min(100, g.trade!.skill + 4); return 'From the first bell to the last.';
    case 'am_quit': delete g.trade; delete g.disguised; p.trade = occupation(s, p); return 'You have given it up.';
    case 'am_retour': use(s, 'am_retour'); return startShift(s, p, 'retour');
    case 'am_schilder': use(s, 'am_schilder'); return startShift(s, p, 'schilder');
    case 'am_buyshare': { use(s, 'am_buyshare'); const pp = Math.round(partPrice(s) * 1.01); spend(s, p, pp, 'A part of a Company share'); g.shares += 1; if (g.shares >= 6) p.flags.amShare = 1; return `The transfer was written into the Company’s ledger at the East India House: a part of five hundred guilders at par, for ${money(s, pp)}.`; }
    case 'am_sellshare': { use(s, 'am_sellshare'); const pp = Math.round(partPrice(s) * 0.99); g.shares -= 1; pay(s, p, pp, 'Trade', 'A part of a Company share sold'); return `Sold at the Exchange for ${money(s, pp)}, less the broker’s fee.`; }
    case 'am_tulip': { use(s, 'am_tulip'); const c = bulbPrice(s); spend(s, p, c, 'A tulip bulb'); g.bulbs += 1; g.bulbCost += c; return rng.pick(['A Gouda, still in the ground in Haarlem, to be delivered in June.', 'A Switser, red and yellow, on paper.', 'A General of Generals of Gouda, or so the slate says.']); }
    case 'am_selltulip': {
      use(s, 'am_selltulip'); const v = g.bulbs * bulbPrice(s); const gain = v - g.bulbCost; pay(s, p, v, 'Trade', 'Tulip bulbs sold');
      if (hist(s) && s.year === 1636 && gain >= GL(1000)) p.flags.amTulip = 1;
      g.bulbs = 0; g.bulbCost = 0;
      return gain >= 0 ? `Sold, for ${money(s, v)} — ${money(s, gain)} more than they cost you.` : `Sold, for ${money(s, v)}. You lost ${money(s, -gain)}.`;
    }
    case 'am_tojordaan': moveTo(s, p, JORDAAN); return 'Two rooms on the Bloemgracht, and a neighbour who sings.';
    case 'am_togracht': { spend(s, p, P$(s, 15000), 'A house on the Herengracht'); moveTo(s, p, GRACHT); g.standing = clamp(g.standing + 8); return 'A house with a sandstone front, a carved gable, and your name in the register of the canal.'; }
    case 'am_tovlooienburg': moveTo(s, p, VLOOIENBURG); return 'A house by the Houtgracht, and the timber yards behind.';
    case 'am_towaterland': moveTo(s, p, WATERLAND); return 'Across the IJ on the ferry, and the wind smelling of cows.';
    case 'am_kermis': use(s, 'am_kermis'); stat(p, 'happiness', 4); return rng.pick(['A quack pulled a stone out of a man’s head — a real stone, everyone saw it.', 'Oliebollen, beer, and a puppet show about a henpecked husband.', 'You were cheated at the dice, and did not mind.']);
    case 'am_portrait': { use(s, 'am_portrait'); spend(s, p, P$(s, 60), 'A portrait'); g.standing = clamp(g.standing + 2); stat(p, 'happiness', 2); return 'Six sittings, and there you are on the wall: soberer and richer than you ever looked.'; }
    case 'am_schutter': spend(s, p, P$(s, 40), 'A musket and a sash'); g.schutter = true; g.standing = clamp(g.standing + 3); return 'A sash in your company’s colours, a musket you will rarely fire, and a seat at the banquets.';
    case 'am_drill': use(s, 'am_drill'); g.standing = clamp(g.standing + 1); stat(p, 'happiness', 3); return 'Drill in the morning, the banquet in the afternoon, and singing all the way home.';
    case 'am_navy': g.oldTrade = g.trade; delete g.trade; g.career = { track: 'navy', rank: g.cls === 'regent' ? 2 : 0, since: s.year }; p.trade = occupation(s, p); return g.cls === 'regent' ? 'A lieutenant’s commission — your family knows the Admiralty’s commissioners.' : 'A hammock, a sea-chest, and a ship of the line that smells of tar and pickled herring.';
    case 'am_klerk': g.career = { track: 'city', rank: 0, since: s.year }; delete g.trade; p.trade = occupation(s, p); return 'A desk in the secretary’s office of the town hall, and a quill that never stops.';
    case 'am_promote': return promote(s, p);
    case 'am_leavecareer': { const was = g.career?.track; delete g.career; if (was === 'navy' && g.oldTrade) { g.trade = g.oldTrade; delete g.oldTrade; } p.trade = occupation(s, p); return 'You have left.'; }
    case 'am_campaign': return startCampaign(s, p);
    case 'am_convoy': {
      use(s, 'am_convoy'); ext(p, 'fitness', 2); p.skills.arms = Math.min(100, (p.skills.arms ?? 0) + 1);
      if (rng.chance(0.15)) { const prize = P$(s, 40); pay(s, p, prize, 'Gifts', 'Prize money'); g.standing = clamp(g.standing + 2); return `A Dunkirker came too close, and you took her. Your share of the prize: ${money(s, prize)}.`; }
      return 'Two hundred merchantmen to the Sound and back, and not one lost.';
    }
    case 'am_pray': use(s, 'am_pray'); ext(p, 'stress', -3); stat(p, 'happiness', 2); return g.faith === 'reformed' ? 'Two hours of sermon, the men with their hats on, the dogs in the aisles.' : g.faith === 'catholic' ? 'Up three flights of stairs in a canal house, to a church in the attic that everyone knows about and nobody mentions.' : g.faith === 'mennonite' ? 'Plain clothes, no organ, and a sermon on non-resistance.' : g.faith === 'lutheran' ? 'Hymns in German and Dutch.' : 'The Sabbath service, in Hebrew and Portuguese.';
    case 'am_faith': use(s, 'am_faith'); g.faith = arg as AmFaith; return 'The elders examined you on the catechism, and you were admitted to the Lord’s Supper.';
    case 'am_marry': return marry(s, p);
    default: return 'Not now.';
  }
}

function moveTo(s: GameState, p: Person, place: string): void {
  const g = AMS(s);
  use(s, 'am_moveyear');
  g.place = place; p.city = place;
  if (g.trade) { const t = AM_TRADE_BY_ID[g.trade.id]!; if ((t.town && place === WATERLAND) || (t.country && place !== WATERLAND)) delete g.trade; }
  if (place === WATERLAND) delete g.schutter;
  p.trade = occupation(s, p);
}

function promote(s: GameState, p: Person): string {
  const g = AMS(s);
  const rng = R(s);
  use(s, 'am_promote');
  const t = g.career!.track;
  const next = AM_TRACKS[t][g.career!.rank + 1]!;
  const chance = clamp(0.3 + (g.standing - next.standing) / 60 + (p.stats.smarts - (next.smarts ?? 40)) / 150 + (g.cls === 'regent' ? 0.08 : 0), 0.06, 0.75);
  if (!rng.chance(chance)) { g.standing = clamp(g.standing - 1); return t === 'city' ? 'The seat went to a burgomaster’s nephew.' : 'Someone with a better patron at the Admiralty got it.'; }
  g.career!.rank += 1; g.career!.since = s.year;
  g.standing = clamp(g.standing + 5);
  p.trade = occupation(s, p);
  if (next.id === 'schout') { p.flags.amFlag = 1; ext(p, 'fame', 8); addFact(s, p.id, 'fame', 'hoisted a flag as rear-admiral of the fleet', true, [], 8); }
  if (next.id === 'admiraal') { ext(p, 'fame', 14); addFact(s, p.id, 'fame', 'was lieutenant-admiral of Holland', true, [], 9); }
  if (next.id === 'burgemeester') { p.flags.amBurgomaster = 1; ext(p, 'fame', 12); addFact(s, p.id, 'fame', 'was a burgomaster of Amsterdam', true, [], 9); }
  log(s, `I became ${next.title}.`, 'big');
  return `You are ${next.title} now.`;
}

function marry(s: GameState, p: Person): string {
  const g = AMS(s);
  const rng = R(s);
  use(s, 'am_marry');
  const sp = birth(s, { birthYear: s.year - (man(p) ? rng.int(18, 26) : rng.int(22, 32)), gender: man(p) ? 'female' : 'male', place: g.place, cls: g.cls });
  sp.sig = true; sp.flags.keep = 1;
  sp.trade = man(p) ? (g.place === WATERLAND ? 'Cheese-maker' : rich(g) ? 'Keeping house' : rng.pick(['Spinner', 'Seamstress', 'Keeps a stall'])) : g.place === WATERLAND ? 'Dairy farmer' : g.cls === 'regent' ? 'Merchant' : g.cls === 'sephardi' ? 'Merchant' : g.cls === 'craft' ? 'Master carpenter' : rng.pick(['Porter', 'Sailor', 'Brewer’s man']);
  relate(s, p, sp, 'spouse', 'spouse', rng.int(35, 70), rng.int(35, 70)); p.spouseId = sp.id; sp.spouseId = p.id;
  spend(s, p, P$(s, rich(g) ? 300 : 15), 'The wedding');
  stat(p, 'happiness', 5);
  return `You married ${fullName(sp)}. ${g.faith === 'jewish' ? 'Under the canopy, with the ketubah read aloud in Aramaic and Portuguese.' : g.faith === 'catholic' ? 'Before the magistrates at the town hall — the law requires it — and again before a priest in the attic church.' : 'The banns read three Sundays, the vows in church, and a wedding feast with sugar-bread.'}`;
}

// ------------------------------------------------------------ the voyage and the easel (played as situations)
function startShift(s: GameState, p: Person, kind: 'retour' | 'schilder'): string {
  const g = AMS(s);
  const rng = R(s);
  const deck = kind === 'retour' ? 'am_retour' : 'am_schilder';
  const cards = rng.shuffle([...deckCards(s, deck)]).slice(0, 3).map((c) => c.id);
  const names = shiftNames(s, p);
  names.boss = kind === 'retour' ? 'the skipper' : 'the dean of the Guild of St Luke';
  s.shift = {
    kind, track: g.trade?.id ?? kind, decks: [deck], cards, step: 0, score: 0, ok: 0, perf: 0, earned: 0, names, notes: [],
    tier: Math.round(clamp(25 + (g.trade?.skill ?? 0) / 2 + (kind === 'retour' ? g.voyages * 4 : g.paintings * 2 + p.stats.smarts / 6))),
    camp: { id: `${kind}${s.year}`, name: kind === 'retour' ? 'A voyage to Batavia' : 'A canvas', where: kind === 'retour' ? 'Batavia' : 'your studio', days: 1, kind, won: true, role: 'soldier', how: 'volunteer', valour: 0, plunder: 0, ransom: 0 },
  };
  return kind === 'retour' ? 'RETOUR' : 'SCHILDER';
}
function finishWork(s: GameState, p: Person, sh: ActiveShift): string {
  const g = AMS(s);
  const rng = R(s);
  const camp = sh.camp!;
  if (sh.kind === 'retour') {
    if (camp.fell || p.stats.health <= 0 || rng.chance(0.05)) {
      if (survivesAll(s, p)) p.stats.health = Math.max(15, p.stats.health);
      else { playerDies(s, rng.pick(['Scurvy, on the way to the Cape', 'Fever, at Batavia', 'Drowned when the ship went down off the Cape', 'The bloody flux, at sea'])); return 'You were sewn into your hammock with a cannonball at your feet, and put over the side.'; }
    }
    g.voyages += 1;
    if (g.trade) g.trade.skill = Math.min(100, g.trade.skill + 2 + camp.valour);
    const wages = Math.round(P$(s, 120) * (0.7 + camp.valour / 5));
    pay(s, p, wages, 'Work', 'Wages for the voyage, paid at the East India House');
    const lines = [`Home again. Your wages, paid at the East India House: ${money(s, wages)}.`];
    if (camp.plunder > 0) { const priv = P$(s, 30 * camp.plunder); pay(s, p, priv, 'Trade', 'Private trade: pepper and porcelain in your sea-chest'); lines.push(`And ${money(s, priv)} from the pepper and porcelain in your sea-chest.`); }
    if (g.disguised) {
      if (rng.chance(clamp(0.3 - camp.valour * 0.04, 0.08, 0.3))) { delete g.trade; delete g.disguised; g.standing = clamp(g.standing - 4); p.trade = occupation(s, p); return 'You were found out — the surgeon, in the end — and put ashore in disgrace, with your wages forfeit to the poor-box. The magistrates were more amused than angry.'; }
      p.flags.amBreeches = 1;
      lines.push('Nobody ever found out.');
    }
    if (g.voyages >= 3) p.flags.amIndies = 1;
    return lines.join(' ');
  }
  g.paintings += 1;
  if (g.trade) g.trade.skill = Math.min(100, g.trade.skill + 1 + camp.valour);
  const sale = Math.round(P$(s, 12 + camp.valour * 18 + (g.master ? 30 : 0)) * (hist(s) && s.year > 1672 && s.year < 1700 ? 0.6 : 1));
  pay(s, p, sale, 'Work', 'A canvas sold');
  const lines = [`Sold, for ${money(s, sale)}${camp.valour >= 3 ? ', to a merchant who hung it over his mantelpiece' : ', to a dealer at the kermis'}.`];
  if (!g.master && g.paintings >= 6 && camp.valour >= 2) { g.master = true; p.flags.amMaster = 1; g.standing = clamp(g.standing + 5); lines.push('The Guild of St Luke has made you a master: you may sign your work, sell from your shop, and take pupils.'); }
  if (camp.valour >= 4 && rng.chance(0.15)) { ext(p, 'fame', 5); addFact(s, p.id, 'fame', 'painted a picture the whole city talked about', true, [], 6); lines.push('People are coming to the studio to see it.'); }
  return lines.join(' ');
}
SHIFT_HOOKS.retour = finishWork;
SHIFT_HOOKS.schilder = finishWork;

// ------------------------------------------------------------ war at sea (played as situations)
function startCampaign(s: GameState, p: Person): string {
  const g = AMS(s);
  const rng = R(s);
  const w = warFor(s)!;
  use(s, 'am_campaign');
  const pick = (deck: string, taken: string[]) => { const pl = deckCards(s, deck).filter((c) => !taken.includes(c.id)); return pl.length ? rng.pick(pl).id : undefined; };
  const decks = ['am_sail', 'am_fight', 'am_named', 'am_after'];
  const cards: string[] = [];
  for (const d of decks) { const id = d === 'am_named' ? `am_named.${w.card}` : pick(d, cards); if (id) cards.push(id); }
  const names = shiftNames(s, p);
  names.boss = 'the captain';
  s.shift = {
    kind: 'vloot', track: careerRank(g)?.id ?? 'matroos', decks, cards, step: 0, score: 0, ok: 0, perf: 0, earned: 0, names, notes: [],
    tier: Math.round(clamp(25 + g.battles * 4 + (p.skills.arms ?? 0) / 2 + (g.career?.rank ?? 0) * 5)),
    camp: { id: `${w.id}${s.year}`, name: w.name, where: w.where, days: 0, kind: 'soldier', won: w.won, role: 'soldier', how: 'levy', valour: 0, plunder: 0, ransom: 0 },
  };
  return 'VLOOT';
}
function finishCampaign(s: GameState, p: Person, sh: ActiveShift): string {
  const camp = sh.camp!;
  const g = AMS(s);
  const rng = R(s);
  const w = warFor(s);
  const deadly = w?.deadly ?? 1;
  if (camp.fell || p.stats.health <= 0 || (rng.chance(0.04 * deadly) && !survivesAll(s, p))) {
    if (survivesAll(s, p)) p.stats.health = Math.max(15, p.stats.health);
    else { playerDies(s, w?.id === 'lowestoft' ? 'Blown up with the Eendracht at Lowestoft' : rng.chance(0.3) ? 'Fever, aboard the fleet' : `Killed at ${camp.where}`); return 'A round shot, and then nothing.'; }
  }
  g.battles += 1;
  p.flags.amBattles = (p.flags.amBattles ?? 0) + 1;
  if (w?.id === 'medway') p.flags.amMedway = 1;
  if (w?.id === 'fourdays') p.flags.amFourDays = 1;
  const lines: string[] = [];
  if (w?.won) { const prize = P$(s, 20 + camp.plunder * 40 + camp.valour * 10); pay(s, p, prize, 'Gifts', 'Prize money'); lines.push(`Your share of the prize money: ${money(s, prize)}.`); }
  if (camp.valour >= 4 && rng.chance(0.2)) { p.flags.amHero = 1; ext(p, 'fame', 6); g.standing = clamp(g.standing + 8); lines.push('The States General have voted you a gold chain and a medal.'); }
  p.skills.arms = Math.min(100, (p.skills.arms ?? 0) + 3);
  g.standing = clamp(g.standing + Math.min(6, camp.valour * 2));
  const next = g.career?.track === 'navy' ? AM_TRACKS.navy[(g.career?.rank ?? 0) + 1] : undefined;
  if (next && g.career!.rank < 2 && g.standing >= next.standing && rng.chance(0.3 + camp.valour * 0.08)) {
    g.career!.rank += 1; g.career!.since = s.year; p.trade = occupation(s, p);
    lines.push(`You have been made ${next.title.toLowerCase()}.`);
  }
  log(s, `I came home from ${camp.where}.`, camp.won ? 'good' : 'neutral');
  return ['You came home.', ...lines].join(' ');
}
SHIFT_HOOKS.vloot = finishCampaign;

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
export function amYear(s: GameState): string[] {
  const p = player(s);
  if (!p.alive) return [];
  const g = AMS(s);
  if (s.shift) autoShift(s);
  if (!p.alive) return g.news;
  const accounts = yearMoney(s, p);
  snapshot(s, s.year % 10 === 0 ? 'decade' : 'year', `New year ${s.year + 1}`);
  s.prevUse = s.yearUse; s.yearUse = {};
  s.year += 1;
  s.journal.push({ year: s.year, age: ageOf(s, p), lines: [] });
  g.news = accounts ? [accounts] : [];
  if (g.hard) g.hard -= 1;
  if (g.studyUntil && s.year >= g.studyUntil) { delete g.studyUntil; g.literate = true; stat(p, 'smarts', 3); news(s, 'You can read, write and reckon now.', 'big'); }
  if (g.career && g.career.rank >= 1 && g.career.track === 'city') g.standing = clamp(g.standing + (g.career.rank >= 2 ? 2 : 1));
  if (g.career && g.career.rank >= 2 && g.career.track === 'navy') g.standing = clamp(g.standing + 1);
  if (g.shares >= 6) p.flags.amShare = 1;
  if (g.history === 'alternate') rollAlt(s);
  people(s, p);
  if (!p.alive) return g.news;
  chronicle(s, p);
  if (!p.alive) return g.news;
  if (ageOf(s, p) === 5 || ageOf(s, p) === 12) p.trade = occupation(s, p);
  rollEraEvents(s);
  checkAchievements(s);
  return g.news;
}

function yearMoney(s: GameState, p: Person): string {
  const g = AMS(s);
  const rng = R(s);
  const h = head(s, p);
  const house = household(s, h);
  const hh = house.reduce((n, x) => n + (ageOf(s, x) < 12 ? 0.4 : 1), 0);
  const notes: string[] = [];
  const pl = hist(s) ? priceLevel(s.year) : 1;
  const lean = hard(s) ? 0.8 : 1;
  let income = 0;
  if (g.trade && !studying(s) && ageOf(s, p) >= 12 && !g.career) {
    const t = AM_TRADE_BY_ID[g.trade.id]!;
    const away = t.kind === 'retour' ? 0.4 : 1;
    const earn = Math.round(GL(t.pay * (0.55 + g.trade.skill / 120) * (useCount(s, 'am_work') ? 1.2 : 1) * away) * pl * lean);
    pay(s, h, earn, 'Work', t.kind === 'retour' ? 'Two months’ advance, and odd work ashore' : `A year as a ${t.name.toLowerCase()}`); income += earn;
    g.trade.skill = Math.min(100, g.trade.skill + 1);
  }
  const r = careerRank(g);
  if (r && r.pay) { const earn = Math.round(GL(r.pay) * pl); pay(s, h, earn, 'Work', `As ${r.title}`); income += earn; }
  if (g.shares > 0 && !companyGone(s)) { const div = Math.round(GL((g.shares * PART * vocDividend(hist(s) ? s.year : 1660)) / 100)); if (div > 0) { pay(s, h, div, 'Property', 'The Company’s dividend'); income += div; } }
  if (!r && !g.trade && !studying(s) && ageOf(s, p) >= 16 && g.cls !== 'regent') { const earn = Math.round(GL(man(p) ? rng.int(140, 170) : rng.int(60, 80)) * pl * lean); pay(s, h, earn, 'Work', man(p) ? 'Day labour on the quays' : 'Washing and mending'); income += earn; }
  if (rich(g) && ageOf(s, h) >= 16) { const rentes = Math.round(GL(g.cls === 'regent' ? 1500 : 400) * pl); pay(s, h, rentes, 'Property', 'Interest on Holland bonds, and rents from houses'); income += rentes; }
  const sp = person(s, h.spouseId);
  if (sp?.alive && ageOf(s, sp) >= 16 && ageOf(s, sp) <= 62) {
    const [lo, hi] = man(sp) ? (g.cls === 'regent' ? [1500, 2500] : g.cls === 'sephardi' ? [900, 1500] : g.cls === 'craft' ? [260, 320] : g.cls === 'waterland' ? [190, 230] : [140, 170]) : rich(g) ? [0, 0] : g.place === WATERLAND ? [70, 90] : [50, 75];
    if (hi > 0) { const add = Math.round(GL(rng.int(lo, hi)) * pl * lean); pay(s, h, add, 'Work', `${sp.first}’s ${man(sp) ? 'earnings' : g.place === WATERLAND ? 'cheese and butter' : 'spinning and sewing'}`); income += add; }
  }
  // the excise on bread, beer, peat and salt is in the prices; the rich pay the two-hundredth penny on what they own
  let tax = 0;
  if (ageOf(s, h) >= 16) { const worth = Math.max(0, h.cash) + g.shares * partPrice(s); tax = Math.round(worth * 0.005) + Math.round(GL(2) * pl); pay(s, h, -tax, 'Tax', 'The two-hundredth penny, and the poll money'); }
  const keep = g.place === WATERLAND ? 0.8 : 1;
  const rent = g.place === GRACHT ? 400 : g.place === VLOOIENBURG ? 60 : g.place === JORDAAN ? 25 : 0;
  const extra = g.cls === 'regent' ? 1000 : g.cls === 'sephardi' ? (man(h) ? 500 : 150) : 0;
  const living = Math.round(GL(hh * KEEP_ADULT * keep + rent + extra) * pl);
  pay(s, h, -living, 'Living', `Bread, beer, peat, cloth${rent ? ', the rent' : ''} and the rest for ${s.year}${g.cls === 'regent' ? ', the servants and the coach' : ''}`);
  if (h.cash < 0 && !rich(g)) { const relief = Math.min(-h.cash, Math.round(GL(40) * pl)); pay(s, h, relief, 'Gifts', g.faith === 'jewish' ? 'Relief from the community’s poor fund' : g.faith === 'catholic' ? 'Relief from the Catholic poor-masters' : 'Bread and peat from the deacons'); g.standing = clamp(g.standing - 1); notes.push(g.faith === 'jewish' ? 'The community’s poor fund helped us through.' : 'The deacons brought bread and peat, and asked whether we had been to church.'); }
  if (hard(s)) notes.push('A hard year.');
  if (h.cash < 0) notes.push(g.place === WATERLAND ? 'We have borrowed from the cheese merchant against next year’s cheese.' : 'We have pawned the Sunday clothes at the Bank van Lening.');
  for (const t of notes) log(s, t, 'neutral');
  return [`${s.year}: ${money(s, income)} came in; the household cost ${money(s, living + tax)}.${g.shares > 0 ? ` Company shares at ${vocPrice(hist(s) ? s.year : 1660)}%.` : ''}`, ...notes].join(' ');
}

const PLAGUE = [1624, 1636, 1655, 1664];
function people(s: GameState, p: Person): void {
  const g = AMS(s);
  const rng = R(s);
  const y = s.year;
  const H$ = hist(s);
  const plague = H$ && PLAGUE.includes(y) && inTown(g) ? 2 : 1;
  for (const o of Object.values(s.people)) {
    if (!o.alive || o.id === p.id || o.country !== AM_C) continue;
    const a = ageOf(s, o);
    const q = (a < 1 ? 0.15 : a < 5 ? 0.03 : a < 15 ? 0.005 : 0.008 * Math.exp(0.06 * (a - 20))) * plague;
    const fam = p.rels[o.id] && ['parent', 'child', 'spouse', 'sibling'].includes(p.rels[o.id]!.kind);
    if (rng.chance(Math.min(0.6, q)) && !(fam && cheatOn(s, 'protectFamily'))) {
      o.alive = false; o.deathYear = y;
      o.deathCause = plague > 1 ? 'The plague' : a < 5 ? rng.pick(['Smallpox', 'Fever', 'The flux']) : a > 60 ? 'Old age' : rng.pick(['Fever', 'Consumption', 'Smallpox', 'Drowned in a canal', 'The dropsy']);
      if (p.rels[o.id]) news(s, `${fullName(o)} died (${o.deathCause.toLowerCase()}).`, fam ? 'bad' : 'neutral');
      if (fam) stat(p, 'happiness', -12);
      if (fam && p.parents.includes(o.id) && o.cash > 0) { pay(s, p, o.cash, 'Inheritance', `From ${fullName(o)}`); o.cash = 0; }
    }
  }
  const sp = person(s, p.spouseId);
  const mother = p.gender === 'female' ? p : sp?.gender === 'female' ? sp : undefined;
  const father = mother === p ? sp : p;
  if (sp?.alive && mother && father && ageOf(s, mother) >= 18 && ageOf(s, mother) <= 44 && rng.chance(0.24)) {
    const kid = birth(s, { birthYear: y, parents: [father, mother], place: g.place, last: father.last, cls: g.cls });
    kid.sig = true; kid.trade = 'Child'; kid.flags.keep = 1;
    relate(s, p, kid, 'child', 'parent', 90, 90);
    relate(s, sp, kid, 'child', 'parent', 90, 90);
    news(s, `${kid.first} was born${g.faith === 'jewish' ? '' : ', and a lace kraamklopper hung on the door so the neighbours would knock softly'}.`, 'big');
    if (mother === p && !survivesAll(s, p) && rng.chance(0.012)) { playerDies(s, 'Childbed'); return; }
  }
  const age = ageOf(s, p);
  applyYearCheats(s, p);
  stat(p, 'health', ((85 - Math.max(0, age - 25) * 0.9) - p.stats.health) * 0.25);
  if (age > 30) stat(p, 'looks', -rng.float(0, 1.1));
  const q = (age < 1 ? 0.1 : age < 5 ? 0.02 : age < 15 ? 0.004 : 0.007 * Math.exp(0.06 * (age - 20))) * clamp(Math.exp((60 - p.stats.health) / 25), 0.4, 6) * plague;
  if (!survivesAll(s, p) && (p.stats.health <= 0 || rng.chance(Math.min(0.6, q)))) { playerDies(s, plague > 1 ? 'The plague' : age > 60 ? 'Old age' : rng.pick(['Fever', 'Consumption', 'Smallpox'])); return; }
  if (survivesAll(s, p) && p.stats.health <= 0) p.stats.health = 1;
}

function chronicle(s: GameState, p: Person): void {
  const g = AMS(s);
  if (!hist(s)) return;
  for (const c of AM_CHRONICLE) {
    if (c.y !== s.year || g.seen.includes(c.id)) continue;
    g.seen.push(c.id);
    news(s, c.text, c.tone);
    switch (c.fx) {
      case 'plague': if (inTown(g)) { g.hard = Math.max(g.hard ?? 0, 1); stat(p, 'happiness', -4); } break;
      case 'silverfleet': stat(p, 'happiness', 3); if (rich(g)) { const h = head(s, p); const d = P$(s, 300); h.cash += d; news(s, `Your West India Company shares paid ${money(s, d)}.`, 'good'); } break;
      case 'tulips': if (g.bulbs > 0) { g.hard = Math.max(g.hard ?? 0, 1); news(s, `Your ${g.bulbs} bulbs, which cost you ${money(s, g.bulbCost)}, are worth ${money(s, g.bulbs * bulbPrice(s))}.`, 'bad'); } break;
      case 'peace': stat(p, 'happiness', 5); break;
      case 'townhall': if (g.career?.track === 'city') g.standing = clamp(g.standing + 2); break;
      case 'rampjaar': g.hard = Math.max(g.hard ?? 0, 2); if (g.place === WATERLAND) { g.hard = 3; news(s, 'The sluices are open: the meadows are under water, and the cows are on the dike.', 'bad'); } break;
      case 'frost': g.hard = Math.max(g.hard ?? 0, 1); break;
      case 'shipworm': if (g.place === WATERLAND) g.hard = Math.max(g.hard ?? 0, 1); break;
      case 'crash': if (g.trade?.id === 'broker' || g.trade?.id === 'merchant' || g.cls === 'regent') { const h = head(s, p); const lost = Math.round(Math.max(0, h.cash) * 0.2); h.cash -= lost; g.hard = Math.max(g.hard ?? 0, 1); news(s, `Bills you held have come back unpaid: ${money(s, lost)} lost.`, 'bad'); } break;
      case 'synagogue': if (g.faith === 'jewish') stat(p, 'happiness', 5); break;
      case 'vocend': if (g.shares > 0) { const h = head(s, p); const v = Math.round(GL(g.shares * PART * 0.1)); h.cash += v; news(s, `Your ${g.shares} part${g.shares === 1 ? '' : 's'} of the Company became state bonds worth ${money(s, v)}.`, 'bad'); g.shares = 0; } break;
      default: break;
    }
  }
}

function rollAlt(s: GameState): void {
  const g = AMS(s);
  const rng = R(s);
  g.altWar ??= {};
  if (rng.chance(0.07)) g.altWar[s.year] = rng.pick(['England', 'Spain', 'France', 'Sweden', 'the Barbary corsairs', 'Portugal']);
  for (const k of Object.keys(g.altWar)) if (Number(k) < s.year - 3) delete g.altWar[Number(k)];
}

/** Plain numbers for the screen. */
export function amView(s: GameState) {
  const g = AMS(s);
  const p = player(s);
  const w = warFor(s);
  const r = careerRank(g);
  return {
    year: yearLabel(s.year), ruler: rulerOf(s.year), cls: AM_CLASS_NAME[g.cls], faith: AM_FAITH_NAME[g.faith], place: placeName(s, g),
    shares: g.shares, sharePrice: companyGone(s) ? 0 : vocPrice(hist(s) ? s.year : 1660), bulbs: g.bulbs, schutter: !!g.schutter, master: !!g.master, disguised: !!g.disguised,
    literate: !!g.literate, studying: g.studyUntil, standing: Math.round(g.standing), trade: g.trade ? { ...g.trade, name: AM_TRADE_BY_ID[g.trade.id]!.name } : undefined,
    career: r?.title, war: w ? { name: w.name, where: w.where } : undefined, hard: hard(s),
    voyages: g.voyages, paintings: g.paintings, battles: g.battles, news: g.news, purse: purse(s, p),
  };
}

export function amHeir(s: GameState, h: Person): void {
  const g = AMS(s);
  delete g.career; delete g.studyUntil; delete g.oldTrade; delete g.disguised; delete g.master; delete g.schutter;
  if (g.trade && AM_TRADE_BY_ID[g.trade.id]!.who === 'men' && !man(h)) delete g.trade;
  if (g.trade && AM_TRADE_BY_ID[g.trade.id]!.who === 'women' && man(h)) delete g.trade;
  if (g.trade && AM_TRADE_BY_ID[g.trade.id]!.literate && !rich(g)) delete g.trade;
  if (!rich(g) && g.cls !== 'craft') delete g.literate;
  g.voyages = 0; g.paintings = 0; g.battles = 0; g.bulbs = 0; g.bulbCost = 0;
  g.standing = Math.round(g.standing * 0.7);
  h.trade = occupation(s, h);
}
ERA_HOOKS.amHeir = amHeir;
