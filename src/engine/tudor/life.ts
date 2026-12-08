// Tudor London: a life from 1530, lived a year at a time, from Henry VIII's great
// matter through the Reformation and the burnings, Elizabeth and the Armada, the
// playhouses, the Civil War and the King's head, the Restoration, the Plague and
// the Fire, to the Glorious Revolution and the South Sea Bubble. Tread the boards
// of a playhouse and go to sea (both played as situations); go to war (played as
// situations); serve an apprenticeship, win the freedom of the City and rise to
// Lord Mayor; read law at the Inns of Court; take holy orders. The rules of the
// time apply: the Crown's faith changed four times in thirty years, and those who
// held the wrong one could burn or pay; only freemen kept shops in the City; only
// liverymen and freeholders voted; women could not act until 1660; debtors went
// to the Fleet. Deterministic: R(s) only.
import type { GameState, Person, Gender, ActiveShift } from '../types.js';
import type { TdState } from './tdtypes.js';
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
  PND, TD_START, TD_C, CITY, SOUTHWARK, FARM, GENEVA, NEWENGLAND, TD_CLASS_NAME, TD_FAITH_NAME, rulerOf, officialFaith, TD_CHRONICLE, tdWarIn, TD_TRADES, TD_TRADE_BY_ID,
  TD_TRACKS, priceLevel, KEEP_ADULT, GRAMMAR, INDENTURE, INNS, PASSAGE, ELECTIONS, playhousesOpen,
  type TdClass, type TdFaith, type TdWar, type TdRank,
} from '../../content/tudor.js';

export function TS(s: GameState): TdState { if (!s.tud) throw new Error('Not a Tudor game'); return s.tud; }
export const yearLabel = (y: number): string => `${y}`;
const man = (p: Person) => p.gender === 'male';
const hist = (s: GameState) => TS(s).history === 'historical';
export function careerRank(g: TdState): TdRank | undefined { return g.career ? TD_TRACKS[g.career.track][g.career.rank] : undefined; }
const london = (g: TdState) => g.place === CITY || g.place === SOUTHWARK;
const abroad = (g: TdState) => g.place === GENEVA || g.place === NEWENGLAND;
/** The faith the law demands this year (in alternate history, the old faith stays). */
export const crownFaith = (s: GameState): TdFaith => (hist(s) ? officialFaith(s.year) : 'catholic');
/** After the Test Act (1673), only conforming members of the Church of England held office. */
function testLock(s: GameState, g: TdState): string | undefined {
  if (!hist(s)) return undefined;
  if (g.faith === 'catholic' && s.year >= 1559) return 'Catholics cannot take the oath of supremacy.';
  if (g.faith === 'puritan' && s.year >= 1673) return 'The Test Act shuts out Dissenters.';
  return undefined;
}

const NAMES = {
  male: ['John', 'William', 'Thomas', 'Richard', 'Robert', 'Henry', 'Edward', 'George', 'Francis', 'Nicholas', 'Christopher', 'Walter', 'Hugh', 'Ralph'],
  female: ['Elizabeth', 'Anne', 'Mary', 'Margaret', 'Joan', 'Alice', 'Agnes', 'Katherine', 'Jane', 'Isabel', 'Frances', 'Bridget'],
  puritanMale: ['Praisegod', 'Obadiah', 'Nehemiah', 'Hezekiah', 'Zachariah', 'Josiah'],
  puritanFemale: ['Prudence', 'Patience', 'Mercy', 'Faith', 'Grace', 'Hope'],
};
const SURNAMES: Record<TdClass, readonly string[]> = {
  labourer: ['Smith', 'Baker', 'Turner', 'Carter', 'Fletcher', 'Wright', 'Barber', 'Cooper', 'Mason', 'Taylor'],
  craftsman: ['Walker', 'Webb', 'Fuller', 'Glover', 'Sadler', 'Chandler', 'Draper', 'Collier'],
  merchant: ['Lambert', 'Garrard', 'Hewett', 'Spencer', 'Bond', 'Ducket', 'Rowe', 'Middleton'],
  yeoman: ['Hobbes', 'Goodwin', 'Atwood', 'Hill', 'Brooke', 'Field', 'Wood', 'Mead'],
  gentry: ['Ashley', 'Paston', 'Throckmorton', 'Knollys', 'Fane', 'Wotton', 'Carew', 'Digby'],
};
function birth(s: GameState, o: { birthYear: number; gender?: Gender; parents?: Person[]; place: string; first?: string; last?: string; cls: TdClass; faith: TdFaith }): Person {
  const x = makePerson(s, { birthYear: o.birthYear, country: TD_C, city: o.place, wealthClass: 1, ...(o.parents ? { parents: o.parents } : {}), ...(o.gender ? { gender: o.gender } : {}), ...(o.first ? { first: o.first } : {}) });
  if (!o.first) {
    const taken = takenNames(s, o.parents ?? []);
    const pur = o.faith === 'puritan' && R(s).chance(0.5);
    const base = x.gender === 'male' ? (pur ? NAMES.puritanMale : NAMES.male) : (pur ? NAMES.puritanFemale : NAMES.female);
    const pool = base.filter((n) => !taken.has(n));
    x.first = R(s).pick(pool.length ? pool : base);
  }
  x.last = o.last ?? R(s).pick(SURNAMES[o.cls]);
  if (!o.parents?.length) { const rng = R(s); x.look.skin = rng.int(0, 1); x.look.hairColor = rng.int(0, 4); x.look.eyes = rng.pick([0, 1, 1, 2, 3]); }
  return x;
}
function distinct(s: GameState, x: Person, me: Person): void {
  if (x.first !== me.first) return;
  x.first = R(s).pick((x.gender === 'male' ? NAMES.male : NAMES.female).filter((n) => n !== me.first));
}

// ------------------------------------------------------------ a new life
export interface TdStart { seed?: number; first?: string; gender?: Gender; cls?: TdClass; faith?: TdFaith; start?: 'born' | 'youth' | 'adult'; history?: 'historical' | 'alternate' }
const START: Record<TdClass, { cash: number; standing: number; trade?: string; father: string }> = {
  labourer: { cash: 1, standing: 10, trade: 'labourer', father: 'Labourer' },
  craftsman: { cash: 6, standing: 20, trade: 'cordwainer', father: 'Cordwainer' },
  merchant: { cash: 150, standing: 35, trade: 'mercer', father: 'Mercer' },
  yeoman: { cash: 15, standing: 20, trade: 'husbandman', father: 'Yeoman farmer' },
  gentry: { cash: 400, standing: 55, father: 'A gentleman of Kent' },
};

export function newTdGame(o: TdStart = {}): GameState {
  const seed = (o.seed ?? Math.floor(Math.random() * 2 ** 31)) >>> 0;
  const s = emptyState(seed, TD_START);
  s.era = 'tudor';
  const rng = R(s);
  const faith: TdFaith = o.faith === 'protestant' ? 'protestant' : 'catholic';
  const cls: TdClass = o.cls ?? 'craftsman';
  const st = START[cls];
  const place = cls === 'yeoman' ? FARM : cls === 'labourer' ? SOUTHWARK : CITY;
  const myAge = o.start === 'born' ? 0 : o.start === 'adult' ? 20 : 16;
  const fam = rng.pick(SURNAMES[cls]);
  const father = birth(s, { birthYear: TD_START - myAge - rng.int(24, 38), gender: 'male', place, last: fam, cls, faith });
  const mother = birth(s, { birthYear: TD_START - myAge - rng.int(18, 27), gender: 'female', place, last: fam, cls, faith });
  relate(s, father, mother, 'spouse', 'spouse', rng.int(40, 75)); father.spouseId = mother.id; mother.spouseId = father.id;
  const me = birth(s, { birthYear: TD_START - myAge, parents: [father, mother], place, last: fam, cls, faith, ...(o.gender ? { gender: o.gender } : {}), ...(o.first ? { first: o.first } : {}) });
  s.playerId = me.id; me.wasPlayer = true; me.sig = true;
  relate(s, me, father, 'parent', 'child', 70, 80);
  relate(s, me, mother, 'parent', 'child', 80, 85);
  for (let i = 0; i < rng.int(1, 4); i++) {
    const sb = birth(s, { birthYear: Math.max(mother.birthYear + 15, TD_START - rng.int(Math.max(0, myAge - 8), myAge + 8)), parents: [father, mother], place, last: fam, cls, faith });
    if (ageOf(s, sb) < 0) continue;
    relate(s, me, sb, 'sibling', 'sibling', rng.int(45, 80)); sb.sig = true; sb.flags.keep = 1;
  }
  for (const x of [father, mother]) { x.sig = true; x.flags.keep = 1; }
  father.trade = st.father;
  mother.trade = cls === 'yeoman' ? 'Husbandman' : cls === 'labourer' ? 'Alewife' : 'Keeping house';
  const patron = birth(s, { birthYear: TD_START - rng.int(40, 58), gender: 'male', place, cls: cls === 'labourer' || cls === 'yeoman' ? 'gentry' : cls, faith });
  patron.trade = cls === 'labourer' ? 'The innkeeper who hires you' : cls === 'yeoman' ? 'The lord of the manor' : cls === 'gentry' ? 'A courtier, your father’s friend' : cls === 'merchant' ? 'An alderman of the Mercers’ Company' : 'The master of your company';
  distinct(s, patron, me);
  patron.sig = true; patron.flags.keep = 1; patron.cash = PND(300);
  relate(s, me, patron, 'boss', 'coworker', 40, 35);
  for (let i = 0; i < 5; i++) {
    const n = birth(s, { birthYear: TD_START - myAge - rng.int(-4, 10), place, cls: cls === 'gentry' || cls === 'merchant' ? 'craftsman' : cls, faith });
    distinct(s, n, me);
    n.trade = ageOf(s, n) < 12 ? 'Child' : rng.pick(cls === 'yeoman' ? ['Husbandman', 'Husbandman', 'Labourer'] : ['Labourer', 'Waterman', 'Cordwainer', 'Baker', 'Carpenter', 'Alewife']);
    n.sig = true; n.flags.keep = 1;
    if (myAge >= 6) relate(s, me, n, 'friend', 'friend', rng.int(35, 65));
  }
  let tradeId = st.trade;
  if (tradeId && !man(me) && TD_TRADE_BY_ID[tradeId]!.who === 'men') tradeId = cls === 'labourer' ? 'alewife' : cls === 'craftsman' ? 'silkwoman' : undefined;
  s.tud = {
    cls, faith, history: o.history ?? 'historical', place, standing: st.standing, campaigns: 0, voyages: 0, shows: 0, votes: 0, seen: [], news: [],
    ...(tradeId && myAge >= 14 ? { trade: { id: tradeId, skill: 30, since: TD_START } } : {}),
    ...((cls === 'craftsman' || cls === 'merchant') && myAge >= 20 && man(me) ? { freeman: true } : {}),
    ...(cls === 'gentry' && myAge >= 16 && man(me) ? { learned: true } : {}),
  };
  if (myAge >= 16) me.cash = PND(st.cash); else father.cash = PND(st.cash);
  me.trade = occupation(s, me);
  log(s, `I was ${myAge ? `born ${myAge} years ago` : 'born'} ${place === FARM ? 'on a farm in Middlesex, a morning’s walk from London' : place === SOUTHWARK ? 'in Southwark, across the bridge from the City' : 'in the City of London'}. ${TD_CLASS_NAME[cls]}.`, 'big');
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
function news(s: GameState, t: string, tone: 'good' | 'bad' | 'neutral' | 'big' = 'neutral'): void { log(s, t, tone); TS(s).news.push(t); }
const P$ = (s: GameState, n: number) => Math.round(PND(n) * (hist(s) ? priceLevel(s.year) : 1));
const studying = (s: GameState) => (TS(s).studyUntil ?? 0) > s.year;
const apprenticed = (s: GameState) => (TS(s).apprentice?.until ?? 0) > s.year;
const elite = (g: TdState) => g.cls === 'gentry' || g.cls === 'merchant';
export function placeName(_s: GameState, g: TdState): string { return g.place; }
export function occupation(s: GameState, p: Person): string {
  const g = TS(s);
  const age = ageOf(s, p);
  if (g.prison) return 'A debtor in the Fleet';
  if (age < 6) return 'Child';
  if (age < 12) return 'At the petty school';
  if (studying(s)) return 'Scholar at the grammar school';
  if (apprenticed(s)) return `Apprentice ${TD_TRADE_BY_ID[g.apprentice!.trade]!.name.toLowerCase()}`;
  const r = careerRank(g);
  if (r && g.career!.track !== 'city') return r.title;
  if (g.trade) return TD_TRADE_BY_ID[g.trade.id]!.name + (r ? `, ${r.title.toLowerCase()}` : '');
  if (r) return r.title;
  if (g.cls === 'gentry') return man(p) ? 'A gentleman' : 'A gentlewoman';
  if (!man(p) && g.cls === 'merchant') return 'Keeping house';
  return 'Labourer';
}
export function warFor(s: GameState, y = s.year): TdWar | undefined {
  const g = TS(s);
  const navy = g.career?.track === 'navy';
  if (g.history === 'historical') { const w = tdWarIn(y, navy); return w && w.side === 'civil' ? { ...w, won: g.side !== 'royalist' } : w; }
  const c = g.altWar?.[y];
  return c ? { id: `alt${y}`, from: y, to: y, name: `War with ${c}`, where: c, card: 'alt', won: true, side: 'crown' } : undefined;
}
const hard = (s: GameState) => (TS(s).hard ?? 0) > 0;
export function canVote(s: GameState, p: Person): string | undefined {
  const g = TS(s);
  if (abroad(g)) return 'You are abroad.';
  if (!man(p)) return 'Women cannot vote.';
  if (ageOf(s, p) < 21) return 'You must be twenty-one.';
  if (g.career?.track === 'city' && g.career.rank >= 1) return undefined;
  if (g.cls === 'yeoman' || g.cls === 'gentry') return undefined;
  return 'Only liverymen of the City and forty-shilling freeholders may vote.';
}

// ------------------------------------------------------------ actions
export interface TdAction { id: string; label: string; group: string; locked?: string; hint?: string }
export function tdActions(s: GameState, p: Person): TdAction[] {
  const out: TdAction[] = [];
  const add = (id: string, label: string, group: string, locked?: string, hint?: string) => out.push({ id, label, group, ...(locked ? { locked } : {}), ...(hint ? { hint } : {}) });
  if (!p.alive) return out;
  const g = TS(s);
  const age = ageOf(s, p);
  const y = s.year;
  if (s.shift?.kind === 'playhouse' || s.shift?.kind === 'voyage' || s.shift?.kind === 'muster') { add('t_continue', s.shift.kind === 'playhouse' ? 'Back on stage' : s.shift.kind === 'voyage' ? 'Back on deck' : 'Back to the war', 'Now'); return out; }
  const once = (k: string, n = 1) => (useCount(s, k) >= n ? 'Done this year.' : undefined);
  const cash = purse(s, p);
  if (g.prison) {
    add('t_grate', 'Beg at the grate', 'The Fleet', once('t_grate'), 'The prisoners hang a box out of a grating onto Farringdon Street and call to passers-by: “Pray remember the poor debtors!”');
    add('t_wait', 'Wait for your creditors to settle', 'The Fleet', once('t_wait'));
    return out;
  }
  const W = 'Work';
  if (age < 6) add('t_play', 'Play in the street', W, once('t_play', 2));
  else if (age < 12) {
    add('t_school', 'Go to the petty school', W, once('t_school'), 'The hornbook: the alphabet and the Lord’s Prayer under a sheet of horn.');
    add('t_chores', g.place === FARM ? 'Scare the crows and mind the pigs' : 'Fetch water from the conduit and run errands', W, once('t_chores'));
    if (age >= 7 && !g.learned && !studying(s) && man(p)) add('t_grammar', `Go to the grammar school (${money(s, P$(s, GRAMMAR))})`, W, cash < P$(s, GRAMMAR) ? `You need ${money(s, P$(s, GRAMMAR))}.` : undefined, 'Latin, Latin and Latin — Lily’s Grammar, Ovid, Cicero — from six in the morning, with the birch.');
  } else if (studying(s)) {
    add('t_study', 'Construe Latin and suffer the birch', W, once('t_study'), `Until ${g.studyUntil}.`);
  } else if (apprenticed(s)) {
    add('t_serve', 'Serve your master', W, once('t_serve'), `Your indenture runs until ${g.apprentice!.until}. No marrying, no dice, no taverns, no playhouses — in theory.`);
  } else {
    const keepTrade = !g.career || g.career.track === 'city';
    if (g.trade && keepTrade) {
      const t = TD_TRADE_BY_ID[g.trade.id]!;
      add('t_work', `Work every hour as a ${t.name.toLowerCase()} (skill ${Math.round(g.trade.skill)})`, W, once('t_work'), 'More money and skill, at a cost to your health.');
      if (t.kind === 'playhouse') add('t_perform', 'Play at the playhouse', W, once('t_perform', 2) ?? (hist(s) ? playhousesOpen(y) : undefined) ?? (london(g) ? undefined : 'The playhouses are in London.'), `Performances: ${g.shows}.`);
      if (t.kind === 'voyage') add('t_voyage', t.id === 'adventurer' ? 'Send a venture to sea' : 'Ship out on a voyage', W, once('t_voyage'), `Voyages: ${g.voyages}.`);
      add('t_quit', 'Give up your work', W);
    } else if (!g.career) {
      for (const t of TD_TRADES) {
        const lock = t.farm && g.place !== FARM ? 'Only on the farm.' : !t.farm && g.place === FARM && t.id !== 'servant' ? 'You must go to London for that.' : abroad(g) && !t.farm && t.id !== 'mariner' ? 'Not here.'
          : t.who === 'men' && !man(p) ? (elite(g) ? 'Not for a woman of your family.' : 'Men’s work, in these years.') : t.who === 'women' && man(p) ? 'Women’s work, in these years.'
          : t.guild && !g.freeman && g.place === CITY ? 'You need the freedom of the City: serve an apprenticeship first — or set up in Southwark, outside the City’s rules.'
          : t.cls && !t.cls.includes(g.cls) ? 'You need capital and a name.' : t.learned && !g.learned ? 'You need Latin.' : t.min && p.stats.smarts < t.min ? `Needs smarts ${t.min}.` : t.from && hist(s) && y < t.from ? (t.actress ? 'Women may not act until 1660.' : `Not until ${t.from}.`) : undefined;
        add(`t_trade:${t.id}`, `Take up work: ${t.name.toLowerCase()}`, 'Find work', lock, t.desc);
      }
      if (age <= 17 && !g.freeman && london(g)) {
        for (const t of TD_TRADES.filter((x) => x.guild && x.who === 'men')) add(`t_apprentice:${t.id}`, `Be bound apprentice to a ${t.name.toLowerCase()} (${money(s, P$(s, INDENTURE))})`, 'Apprenticeship', !man(p) ? 'Girls are bound as servants, not apprentices.' : cash < P$(s, INDENTURE) ? `You need ${money(s, P$(s, INDENTURE))}.` : t.min && p.stats.smarts < t.min ? `Needs smarts ${t.min}.` : t.learned && !g.learned ? 'You need Latin.' : t.cls && !t.cls.includes(g.cls) ? 'Masters of that company take merchants’ and gentlemen’s sons.' : undefined, 'Seven years in your master’s house, then the freedom of the City.');
      }
    }
    if (!g.freeman && man(p) && age >= 21 && g.place === CITY) add('t_buyfreedom', `Buy the freedom of the City (${money(s, P$(s, 10))})`, W, cash < P$(s, 10) ? `You need ${money(s, P$(s, 10))}.` : undefined, 'Freedom by redemption: for a fee, without an apprenticeship.');
    if (!g.learned && man(p) && age >= 12 && age <= 18 && g.place !== FARM) add('t_grammar', `Go to the grammar school (${money(s, P$(s, GRAMMAR))})`, W, cash < P$(s, GRAMMAR) ? `You need ${money(s, P$(s, GRAMMAR))}.` : undefined, 'Latin grammar, and then perhaps Oxford or Cambridge.');
  }
  // --- moving
  const G = 'Moving';
  if (age >= 16) {
    if (g.place === FARM || abroad(g)) add('t_tocity', 'Go to the City of London', G, once('t_moveyear') ?? (g.place === GENEVA && hist(s) && y < 1559 ? 'Not while Queen Mary lives.' : undefined));
    if (g.place === CITY) add('t_tosouthwark', 'Cross the bridge to Southwark', G, once('t_moveyear'));
    if (g.place === SOUTHWARK) add('t_tocity', 'Cross the bridge to the City', G, once('t_moveyear'));
    if (london(g) && g.cls === 'yeoman') add('t_tofarm', 'Go back to the farm', G, once('t_moveyear'));
    if (hist(s) && y >= 1554 && y <= 1558 && g.faith === 'protestant' && !abroad(g)) add('t_geneva', `Flee to Geneva (${money(s, P$(s, PASSAGE))})`, G, once('t_moveyear') ?? (cash < P$(s, PASSAGE) ? `You need ${money(s, P$(s, PASSAGE))}.` : undefined), 'Calvin’s city, full of English exiles waiting for Queen Mary to die.');
    if (hist(s) && y >= 1630 && y <= 1640 && g.faith === 'puritan' && !abroad(g)) add('t_newengland', `Sail for New England (${money(s, P$(s, PASSAGE * 2))})`, G, once('t_moveyear') ?? (g.career ? 'Not while you hold a post.' : cash < P$(s, PASSAGE * 2) ? `You need ${money(s, P$(s, PASSAGE * 2))}.` : undefined), 'Ten weeks across the ocean to Massachusetts Bay, to build a godly commonwealth.');
  }
  // --- the realm
  const R2 = 'The realm';
  if (hist(s) && y >= 1642 && y <= 1646 && man(p) && age >= 16 && age <= 60 && !g.side && !abroad(g)) {
    add('t_side:parliament', 'Join the trained bands for Parliament', R2, undefined, 'London is for Parliament: the City’s militia marches with the Earl of Essex.');
    add('t_side:royalist', 'Slip away to the King at Oxford', R2, undefined, 'The court, the cavaliers, and the loyal remnant.');
  }
  if (hist(s) && ELECTIONS.includes(y) && age >= 18) add('t_vote', 'Vote for a member of Parliament', 'Votes', once('t_vote') ?? canVote(s, p));
  // --- careers
  const C = 'Careers';
  const r = careerRank(g);
  if (g.career && r) {
    const t = g.career.track;
    const next = TD_TRACKS[t][g.career.rank + 1];
    if (next && ((t !== 'army' && t !== 'navy') || g.career.rank >= 2) && !(t === 'law' && g.career.rank === 0)) add('t_promote', `Seek promotion: ${next.title}`, C, once('t_promote') ?? (t !== 'navy' && t !== 'army' ? testLock(s, g) : undefined) ?? (y - g.career.since < (t === 'city' ? 3 : t === 'army' || t === 'navy' ? 2 : 5) ? `You have been ${r.title.toLowerCase()} only since ${g.career.since}.` : undefined) ?? (g.standing < next.standing ? `You need standing ${next.standing}.` : next.smarts && p.stats.smarts < next.smarts ? `Needs smarts ${next.smarts}.` : undefined));
    add('t_leavecareer', t === 'army' || t === 'navy' ? 'Leave the service' : t === 'church' ? 'Give up your living' : t === 'city' ? 'Give up the livery' : 'Leave the law', C, (t === 'army' || t === 'navy') && g.career.until && g.career.until > y ? `You serve until ${g.career.until}.` : (t === 'army' || t === 'navy') && warFor(s) ? 'Not in wartime.' : undefined);
  } else if (age >= 16 && !abroad(g)) {
    if (g.freeman) add('t_livery', `Take the livery of your company (${money(s, P$(s, 5))})`, C, !man(p) ? 'Women are not of the livery.' : testLock(s, g) ?? (g.standing < 20 ? 'You need standing 20.' : cash < P$(s, 5) ? `You need ${money(s, P$(s, 5))}.` : undefined), 'The company’s gown and hood, the feasts in the hall, a vote for the City’s members of Parliament — and the road to alderman and Lord Mayor.');
    add('t_inns', `Enter the Inns of Court (${money(s, P$(s, INNS))})`, C, !man(p) ? 'Women may not study the law.' : age > 25 ? 'Too old to begin.' : !g.learned ? 'You need Latin.' : g.cls !== 'gentry' && g.cls !== 'merchant' && g.standing < 30 ? 'The Inns take gentlemen’s and merchants’ sons — or men of standing 30.' : cash < P$(s, INNS) ? `You need ${money(s, P$(s, INNS))}.` : testLock(s, g), 'Five years of moots and readings at Gray’s Inn or the Temple, then a call to the bar.');
    add('t_orders', 'Take holy orders', C, !man(p) ? 'Women may not be ordained.' : !g.learned ? 'You need Latin, and a degree.' : hist(s) && g.faith !== crownFaith(s) && !(g.faith === 'puritan' && crownFaith(s) === 'protestant' && y < 1662) ? `The Church is ${TD_FAITH_NAME[crownFaith(s)]} now.` : undefined, 'A parish, a pulpit, the tithes — and, since 1549, a wife if you like.');
    add('t_navy', 'Go to sea in the Queen’s ships', C, !man(p) ? 'Women did not go to sea.' : age > 40 ? 'Too old.' : undefined, 'Biscuit, beer, salt beef and the cat.');
    add('t_army', g.cls === 'gentry' ? `Raise a company and take a captain’s commission (${money(s, P$(s, 20))})` : 'Enlist as a soldier', C, !man(p) ? 'Women did not serve.' : age > 40 ? 'Too old.' : g.cls === 'gentry' && cash < P$(s, 20) ? `You need ${money(s, P$(s, 20))}.` : undefined, g.cls === 'gentry' ? 'A hundred men in your colours.' : 'A pike or a musket, a buff coat, and eightpence a day.');
  }
  const w = warFor(s);
  if ((g.career?.track === 'army' || g.career?.track === 'navy') && w) add('t_campaign', `Go to war: ${w.where}`, 'War', useCount(s, 't_campaign') ? 'You have been in action this year.' : undefined);
  else if (g.career?.track === 'army' || g.career?.track === 'navy') add('t_drill', g.career.track === 'navy' ? 'Gun drill on the lower deck' : 'Pike and musket drill', 'War', once('t_drill'));
  // --- faith
  const F = 'Faith';
  add('t_church', g.faith === 'catholic' && hist(s) && y >= 1559 ? 'Hear a secret Mass' : g.faith === 'puritan' ? 'Hear a godly preacher' : 'Go to your parish church', F, once('t_church'));
  if (hist(s) && g.faith !== crownFaith(s) && !(g.faith === 'puritan' && crownFaith(s) === 'protestant')) add('t_conform', `Conform to the ${TD_FAITH_NAME[crownFaith(s)]} church`, F, undefined, 'Go to church, take the sacrament, keep your thoughts to yourself.');
  if (g.faith === 'protestant' && (!hist(s) || y >= 1565)) add('t_godly', 'Join the godly — the Puritans', F, once('t_godly'), 'Sermons twice on Sunday, no maypoles, no playhouses, and a Bible in every hand.');
  if (g.faith === 'catholic' && hist(s) && y >= 1534 && y < 1553) add('t_reform', 'Embrace the new learning — the reformed faith', F, once('t_reform'), 'Justification by faith alone, the Bible in English — and, under King Henry, the stake if you say so too loudly.');
  // --- the town
  const T = 'The town';
  if (g.place === FARM || abroad(g)) add('t_market', g.place === NEWENGLAND ? 'Clear another acre of forest' : 'Take the cart to Smithfield market', T, once('t_market'));
  else {
    add('t_tavern', 'Drink at the Mermaid tavern', T, once('t_tavern'));
    if (!hist(s) || y < 1666) add('t_paulswalk', 'Walk in Paul’s Walk', T, once('t_paulswalk'), 'The nave of St Paul’s, where lawyers meet clients, servants look for masters, and all London trades gossip.');
    add('t_bear', 'See the bear-baiting on Bankside', T, once('t_bear') ?? (hist(s) && y >= 1642 && y < 1660 ? 'Parliament has shut the bear gardens.' : undefined));
    add('t_tyburn', 'Watch a hanging at Tyburn', T, once('t_tyburn'));
    if (hist(s) && y >= 1652) add('t_coffee', 'Take coffee in a coffeehouse', T, once('t_coffee'), 'A penny for a dish of coffee, and all the newspapers.');
    add('t_maypole', 'Dance round the maypole on May Day', T, once('t_maypole') ?? (hist(s) && y >= 1644 && y < 1660 ? 'Parliament has banned maypoles.' : g.faith === 'puritan' ? 'Heathen idolatry.' : undefined));
  }
  // --- home
  const H = 'Home & family';
  if (age >= 16 && !p.spouseId) add('t_marry', 'Marry', H, once('t_marry') ?? (apprenticed(s) ? 'Apprentices may not marry.' : hist(s) && g.career?.track === 'church' && y >= 1553 && y < 1559 && g.faith === 'catholic' ? 'Priests may not marry under Queen Mary.' : undefined));
  return out;
}

export function tdAct(s: GameState, p: Person, id: string): string {
  const a = tdActions(s, p).find((x) => x.id === id);
  if (!a) return 'Not now.';
  if (a.locked) return a.locked;
  const g = TS(s);
  const rng = R(s);
  const [verb, arg] = id.split(':');
  switch (verb) {
    case 't_continue': return 'CONTINUE';
    case 't_grate': use(s, 't_grate'); p.flags.ttFleet = 1; { const gift = P$(s, 0.05) + rng.int(0, 20); pay(s, p, gift, 'Gifts', 'Alms at the grate'); return `“Pray remember the poor debtors!” — ${money(s, gift)} in the box by evening.`; }
    case 't_wait': use(s, 't_wait'); ext(p, 'stress', 4); return 'The warden’s fees, a straw mattress, and the smell of the Fleet ditch.';
    case 't_play': use(s, 't_play'); stat(p, 'happiness', 3); return rng.pick(['You played football in the street until a constable chased you off.', 'You watched the heads on the spikes over the bridge gate.', 'You played hoodman blind with the neighbours’ children.']);
    case 't_school': use(s, 't_school'); stat(p, 'smarts', 3); return 'A, B, C — and the Lord’s Prayer — off the hornbook.';
    case 't_chores': use(s, 't_chores'); ext(p, 'fitness', 2); return g.place === FARM ? 'Crows, pigs, and mud to the knees.' : 'Water from the Cheapside conduit, two buckets on a yoke.';
    case 't_grammar': spend(s, p, P$(s, GRAMMAR), 'School fees'); g.studyUntil = s.year + (ageOf(s, p) < 12 ? 5 : 3); return 'St Paul’s School, or Merchant Taylors’: Latin from six in the morning until five, and the birch on Fridays.';
    case 't_study': use(s, 't_study'); stat(p, 'smarts', 4); return rng.pick(['Ovid’s Metamorphoses, construed line by line.', 'A Latin oration on whether a man should marry, delivered to the whole school.', 'The birch, for a false quantity.']);
    case 't_serve': use(s, 't_serve'); stat(p, 'smarts', 1); ext(p, 'discipline', 1); return rng.pick(['Sweeping the shop at five, and the master’s eye on you all day.', 'You learned to cut a sole without wasting an inch of leather.', 'Shrove Tuesday: the apprentices rioted and pulled down a brothel. You stayed in.']);
    case 't_trade': { const t = TD_TRADE_BY_ID[arg!]!; g.trade = { id: t.id, skill: 15, since: s.year }; p.trade = t.name; return `You have taken up work: ${t.name.toLowerCase()}. ${t.desc}`; }
    case 't_apprentice': { spend(s, p, P$(s, INDENTURE), 'Your indenture'); g.apprentice = { trade: arg!, until: s.year + 7 }; delete g.trade; p.trade = occupation(s, p); return `You are bound apprentice for seven years. Your master will feed, clothe and teach you; you will obey him in everything.`; }
    case 't_buyfreedom': spend(s, p, P$(s, 10), 'The freedom of the City'); g.freeman = true; g.standing = clamp(g.standing + 4); return 'Sworn at the Guildhall: you are a freeman of the City of London.';
    case 't_work': use(s, 't_work'); stat(p, 'health', -3); g.trade!.skill = Math.min(100, g.trade!.skill + 4); return 'From the bell at five to the curfew.';
    case 't_quit': delete g.trade; p.trade = occupation(s, p); return 'You have given it up.';
    case 't_perform': return startShift(s, p, 'playhouse');
    case 't_voyage': use(s, 't_voyage'); return startShift(s, p, 'voyage');
    case 't_tocity': use(s, 't_moveyear'); g.place = CITY; p.city = g.place; if (g.trade && TD_TRADE_BY_ID[g.trade.id]!.farm) delete g.trade; p.trade = occupation(s, p); return 'The City: church bells, kites over the rooftops, the stink of the Fleet ditch, and two hundred thousand people.';
    case 't_tosouthwark': use(s, 't_moveyear'); g.place = SOUTHWARK; p.city = g.place; return 'Over London Bridge — shops on both sides, heads on spikes over the gate — to Southwark: inns, playhouses, bear gardens, and the bishop’s brothels.';
    case 't_tofarm': use(s, 't_moveyear'); g.place = FARM; p.city = g.place; g.trade = { id: 'husbandman', skill: 30, since: s.year }; p.trade = occupation(s, p); return 'Back to the farm.';
    case 't_geneva': use(s, 't_moveyear'); spend(s, p, P$(s, PASSAGE), 'Passage to the Continent'); g.place = GENEVA; p.city = g.place; g.oldTrade = g.oldTrade ?? g.trade; delete g.trade; delete g.career; p.trade = occupation(s, p); return 'A night crossing to Flanders, and the long road to Geneva, where Calvin preaches and the English exiles are translating the Bible.';
    case 't_newengland': use(s, 't_moveyear'); spend(s, p, P$(s, PASSAGE * 2), 'Passage to New England'); g.place = NEWENGLAND; p.city = g.place; g.trade = { id: 'husbandman', skill: 20, since: s.year }; p.flags.ttNewEngland = 1; p.trade = occupation(s, p); log(s, 'I sailed for New England.', 'big'); return 'Ten weeks of storms, and then the woods of Massachusetts Bay, a meeting house, and a plot of land to clear.';
    case 't_side': {
      g.side = arg as 'parliament' | 'royalist';
      if (!g.career) { g.oldTrade = g.trade; delete g.trade; g.career = { track: 'army', rank: g.cls === 'gentry' ? 3 : 0, since: s.year, until: 1647 }; p.trade = occupation(s, p); }
      return g.side === 'parliament' ? 'You have joined the trained bands, with a pike and an orange sash.' : 'You slipped out at night with your sword, and rode for Oxford to join the King.';
    }
    case 't_vote': use(s, 't_vote'); g.votes += 1; p.flags.ttVote = g.votes; return 'You gave your vote, out loud, before everyone — and were given dinner by the candidate.';
    case 't_livery': spend(s, p, P$(s, 5), 'The livery fine'); g.career = { track: 'city', rank: 1, since: s.year }; g.standing = clamp(g.standing + 4); return 'You are clothed in the livery of your company: the gown, the hood, and a seat at the feasts in the hall.';
    case 't_inns': spend(s, p, P$(s, INNS), 'Admission to the Inns of Court'); g.career = { track: 'law', rank: 0, since: s.year }; delete g.trade; p.trade = occupation(s, p); return 'Admitted to Gray’s Inn: commons in the hall, moots at night, and Law French.';
    case 't_orders': g.career = { track: 'church', rank: 0, since: s.year }; p.flags.ttOrdained = s.year; delete g.trade; p.trade = occupation(s, p); return 'The bishop laid his hands on your head. A curacy in a City parish, for eight pounds a year.';
    case 't_navy': g.oldTrade = g.trade; delete g.trade; g.career = { track: 'navy', rank: g.cls === 'gentry' ? 3 : 0, since: s.year, until: s.year + 3 }; p.trade = occupation(s, p); return g.cls === 'gentry' ? 'A gentleman volunteer on the quarterdeck.' : 'A hammock, a ration of beer, and a boatswain with a rope’s end.';
    case 't_army': if (g.cls === 'gentry') spend(s, p, P$(s, 20), 'Raising a company'); g.oldTrade = g.trade; delete g.trade; g.career = { track: 'army', rank: g.cls === 'gentry' ? 3 : 0, since: s.year, until: s.year + 3 }; p.trade = occupation(s, p); return g.cls === 'gentry' ? 'A captain, with a hundred men raised from your own tenants.' : 'A coat, a pike, and the King’s shilling.';
    case 't_promote': return promote(s, p);
    case 't_leavecareer': { const was = g.career?.track; delete g.career; if ((was === 'army' || was === 'navy') && g.oldTrade) { g.trade = g.oldTrade; delete g.oldTrade; } p.trade = occupation(s, p); return 'You have left.'; }
    case 't_campaign': return startCampaign(s, p);
    case 't_drill': use(s, 't_drill'); ext(p, 'fitness', 3); p.skills.arms = Math.min(100, (p.skills.arms ?? 0) + 2); return g.career?.track === 'navy' ? 'Running the guns out, again and again.' : 'Push of pike in Finsbury Fields.';
    case 't_church': use(s, 't_church'); ext(p, 'stress', -3); stat(p, 'happiness', 2); return g.faith === 'catholic' && hist(s) && s.year >= 1559 ? 'A priest in a hidden room at a gentleman’s house, the Mass in Latin, and a lookout at the door.' : g.faith === 'puritan' ? 'A two-hour sermon on predestination, and notes taken in shorthand.' : 'Your parish church, the Prayer Book, and the churchwarden noting who is absent.';
    case 't_conform': g.faith = crownFaith(s); p.flags.ttConform = (p.flags.ttConform ?? 0) + 1; return 'You went to church like everyone else and took the sacrament. What you believe is between you and God.';
    case 't_godly': use(s, 't_godly'); g.faith = 'puritan'; return 'You are one of the godly now: plain clothes, long sermons, and no more maypoles.';
    case 't_reform': use(s, 't_reform'); g.faith = 'protestant'; return 'You have read Tyndale’s New Testament, smuggled in a bale of cloth, and believed.';
    case 't_market': use(s, 't_market'); stat(p, 'happiness', 2); return g.place === NEWENGLAND ? 'Stumps, stones, and a fence against the wolves.' : 'Smithfield before dawn: cattle, sheep, horses, and the pickpockets.';
    case 't_tavern': use(s, 't_tavern'); stat(p, 'happiness', 3); return rng.pick(['Sack, a pipe of tobacco, and a playwright arguing about Latin with another playwright.', 'A song, a fight, and a reckoning you could not pay.', 'Ale, oysters and the news from Flanders.']);
    case 't_paulswalk': use(s, 't_paulswalk'); stat(p, 'happiness', 3); if (ageOf(s, p) >= 16) g.standing = clamp(g.standing + 1); return 'Gallants showing off their clothes, lawyers at the pillars, and a dozen rumours about the Queen.';
    case 't_bear': use(s, 't_bear'); stat(p, 'happiness', 3); return 'Sackerson the great bear, chained to a stake, and the dogs set on him one by one.';
    case 't_tyburn': use(s, 't_tyburn'); ext(p, 'stress', 2); return 'A cart, a rope, the last dying speech, and the crowd buying ballads about it before he stopped kicking.';
    case 't_coffee': use(s, 't_coffee'); stat(p, 'happiness', 3); stat(p, 'smarts', 1); return 'A penny for coffee, a seat at the long table, and arguments about the Dutch with whoever sits down.';
    case 't_maypole': use(s, 't_maypole'); stat(p, 'happiness', 5); return 'The maypole in the Strand, garlands, the morris men, and dancing until dark.';
    case 't_marry': return marry(s, p);
    default: return 'Not now.';
  }
}

function promote(s: GameState, p: Person): string {
  const g = TS(s);
  const rng = R(s);
  use(s, 't_promote');
  const t = g.career!.track;
  const next = TD_TRACKS[t][g.career!.rank + 1]!;
  const chance = clamp(0.3 + (g.standing - next.standing) / 60 + (p.stats.smarts - (next.smarts ?? 40)) / 150 + (g.cls === 'gentry' ? 0.08 : 0), 0.06, 0.75);
  if (!rng.chance(chance)) { g.standing = clamp(g.standing - 1); return 'Somebody else got it — somebody with a friend at court.'; }
  g.career!.rank += 1; g.career!.since = s.year; delete g.career!.until;
  g.standing = clamp(g.standing + 5);
  p.trade = occupation(s, p);
  if (next.id === 'mayor') { p.flags.ttMayor = 1; ext(p, 'fame', 12); addFact(s, p.id, 'fame', 'was Lord Mayor of London', true, [], 8); }
  if (next.id === 'chancellor') { p.flags.ttChancellor = 1; ext(p, 'fame', 15); addFact(s, p.id, 'fame', 'was Lord Chancellor of England', true, [], 9); }
  if (next.id === 'archbishop') { ext(p, 'fame', 15); addFact(s, p.id, 'fame', 'was Archbishop of Canterbury', true, [], 9); }
  log(s, `I became ${next.title}.`, 'big');
  return next.id === 'mayor' ? 'You are Lord Mayor of London: the gold chain, the coach, the procession on the river, and the pageants in the streets.' : `You are ${next.title} now.`;
}

function marry(s: GameState, p: Person): string {
  const g = TS(s);
  const rng = R(s);
  use(s, 't_marry');
  const sp = birth(s, { birthYear: s.year - (man(p) ? rng.int(18, 26) : rng.int(22, 32)), gender: man(p) ? 'female' : 'male', place: g.place, cls: g.cls, faith: g.faith });
  sp.sig = true; sp.flags.keep = 1;
  if (!man(p)) p.last = sp.last;
  sp.trade = man(p) ? (g.place === FARM ? 'Husbandman' : g.cls === 'labourer' ? 'Alewife' : g.cls === 'craftsman' ? 'Silkwoman' : 'Keeping house') : g.cls === 'gentry' ? 'A gentleman' : g.cls === 'merchant' ? 'Mercer' : g.place === FARM ? 'Husbandman' : rng.pick(['Cordwainer', 'Carpenter', 'Waterman', 'Baker']);
  relate(s, p, sp, 'spouse', 'spouse', rng.int(35, 70), rng.int(35, 70)); p.spouseId = sp.id; sp.spouseId = p.id;
  spend(s, p, P$(s, g.cls === 'gentry' ? 30 : g.cls === 'merchant' ? 10 : 0.5), 'The wedding');
  stat(p, 'happiness', 5);
  return `You married ${fullName(sp)}. ${g.faith === 'puritan' ? 'A plain wedding, a long sermon, and no dancing.' : 'The banns read three Sundays running, a ring at the church door, and a wedding dinner with too much ale.'}`;
}

// ------------------------------------------------------------ the playhouse and the voyage (played as situations)
function startShift(s: GameState, p: Person, kind: 'playhouse' | 'voyage'): string {
  const g = TS(s);
  const rng = R(s);
  if (kind === 'playhouse') use(s, 't_perform');
  const deck = kind === 'playhouse' ? 'td_playhouse' : 'td_voyage';
  const cards = rng.shuffle([...deckCards(s, deck)]).slice(0, 3).map((c) => c.id);
  const names = shiftNames(s, p);
  names.boss = kind === 'playhouse' ? 'the book-keeper with the prompt book' : 'the master of the ship';
  const globe = hist(s) && s.year >= 1599 && s.year < 1642;
  s.shift = {
    kind, track: g.trade?.id ?? kind, decks: [deck], cards, step: 0, score: 0, ok: 0, perf: 0, earned: 0, names, notes: [],
    tier: Math.round(clamp(25 + (g.trade?.skill ?? 0) / 2 + (kind === 'voyage' ? g.voyages * 2 : g.shows))),
    camp: { id: `${kind}${s.year}`, name: kind === 'playhouse' ? (globe ? 'An afternoon at the Globe' : 'An afternoon at the playhouse') : hist(s) && s.year >= 1577 && s.year <= 1580 ? 'Round the world with Drake' : 'A voyage', where: g.place, days: 1, kind, won: true, role: 'soldier', how: 'volunteer', valour: 0, plunder: 0, ransom: 0 },
  };
  return kind === 'playhouse' ? 'PLAYHOUSE' : 'VOYAGE';
}
function finishWork(s: GameState, p: Person, sh: ActiveShift): string {
  const g = TS(s);
  const camp = sh.camp!;
  if (camp.fell || p.stats.health <= 0) {
    if (survivesAll(s, p)) p.stats.health = Math.max(15, p.stats.health);
    else { playerDies(s, sh.kind === 'playhouse' ? 'Killed in a tavern brawl after the play' : 'Lost at sea'); return sh.kind === 'playhouse' ? 'A quarrel over the reckoning, and a knife.' : 'The ship never came home.'; }
  }
  if (sh.kind === 'playhouse') {
    g.shows += 1;
    if (g.trade) g.trade.skill = Math.min(100, g.trade.skill + 1 + camp.valour);
    const extra = Math.round(P$(s, 0.1) * (0.5 + camp.valour / 2));
    pay(s, p, extra, 'Work', 'Your share of the takings');
    if (hist(s) && s.year >= 1599 && s.year < 1642 && s.year !== 1613) p.flags.ttGlobe = 1;
    g.standing = clamp(g.standing + (camp.valour >= 3 ? 2 : 0));
    return camp.valour >= 3 ? `The groundlings roared. ${money(s, extra)} as your share of the gathering.` : `A fair afternoon. ${money(s, extra)} as your share.`;
  }
  g.voyages += 1;
  if (g.trade) g.trade.skill = Math.min(100, g.trade.skill + 1);
  if (hist(s) && s.year >= 1577 && s.year <= 1580) p.flags.ttDrake = 1;
  if (camp.valour >= 2) {
    const gain = Math.round(P$(s, g.trade?.id === 'adventurer' ? 15 : 2) * camp.valour * (0.6 + (g.trade?.skill ?? 30) / 100));
    pay(s, p, gain, 'Trade', 'Profit on a voyage');
    return `The ship came home with her hold full. ${money(s, gain)} for you.`;
  }
  const loss = P$(s, g.trade?.id === 'adventurer' ? 10 : 0.5);
  pay(s, p, -loss, 'Trade', 'A loss on a voyage');
  return `A poor voyage. You lost ${money(s, loss)}.`;
}
SHIFT_HOOKS.playhouse = finishWork;
SHIFT_HOOKS.voyage = finishWork;

// ------------------------------------------------------------ war (played as situations)
function startCampaign(s: GameState, p: Person): string {
  const g = TS(s);
  const rng = R(s);
  const w = warFor(s)!;
  use(s, 't_campaign');
  const pick = (deck: string, taken: string[]) => { const pool = deckCards(s, deck).filter((c) => !taken.includes(c.id)); return pool.length ? rng.pick(pool).id : undefined; };
  const decks = ['td_march', 'td_battle', 'td_named', 'td_after'];
  const cards: string[] = [];
  for (const d of decks) { const id = d === 'td_named' ? `td_named.${w.card}` : pick(d, cards); if (id) cards.push(id); }
  const names = shiftNames(s, p);
  names.boss = g.career?.track === 'navy' ? 'the captain' : g.side === 'royalist' ? 'Prince Rupert' : 'your captain';
  s.shift = {
    kind: 'muster', track: careerRank(g)?.id ?? 'soldier', decks, cards, step: 0, score: 0, ok: 0, perf: 0, earned: 0, names, notes: [],
    tier: Math.round(clamp(25 + g.campaigns * 4 + (p.skills.arms ?? 0) / 2 + (g.career?.rank ?? 0) * 5)),
    camp: { id: `${w.id}${s.year}`, name: w.name, where: w.where, days: 0, kind: 'soldier', won: w.won, role: 'soldier', how: 'levy', valour: 0, plunder: 0, ransom: 0 },
  };
  return 'MUSTER';
}
function finishCampaign(s: GameState, p: Person, sh: ActiveShift): string {
  const camp = sh.camp!;
  const g = TS(s);
  const rng = R(s);
  const w = warFor(s);
  const deadly = w?.deadly ?? 1;
  if (camp.fell || p.stats.health <= 0 || (rng.chance(0.035 * deadly) && !survivesAll(s, p))) {
    if (survivesAll(s, p)) p.stats.health = Math.max(15, p.stats.health);
    else { playerDies(s, rng.chance(0.3) ? (g.career?.track === 'navy' ? 'Scurvy, at sea' : 'The bloody flux, in camp') : `Killed at ${camp.where}`); return 'Your name is in a muster roll somewhere.'; }
  }
  g.campaigns += 1;
  p.flags.ttCampaigns = (p.flags.ttCampaigns ?? 0) + 1;
  if (w?.id === 'armada') p.flags.ttArmada = 1;
  const lines: string[] = [];
  if (camp.valour >= 4 && rng.chance(0.15)) { p.flags.ttKnighted = 1; ext(p, 'fame', 6); g.standing = clamp(g.standing + 8); lines.push(g.cls === 'gentry' ? 'You have been knighted on the field.' : 'You have been given a gold chain and a pension.'); }
  p.skills.arms = Math.min(100, (p.skills.arms ?? 0) + 3);
  g.standing = clamp(g.standing + Math.min(6, camp.valour * 2));
  const track = g.career?.track;
  const next = track ? TD_TRACKS[track][(g.career?.rank ?? 0) + 1] : undefined;
  if ((track === 'army' || track === 'navy') && next && g.career!.rank < 2 && g.standing >= next.standing && rng.chance(0.3 + camp.valour * 0.08)) {
    g.career!.rank += 1; g.career!.since = s.year; p.trade = occupation(s, p);
    lines.push(`You have been made ${next.title.toLowerCase()}.`);
  }
  log(s, `I came back from ${camp.where}.`, camp.won ? 'good' : 'neutral');
  return ['You came back.', ...lines].join(' ');
}
SHIFT_HOOKS.muster = finishCampaign;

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
export function tdYear(s: GameState): string[] {
  const p = player(s);
  if (!p.alive) return [];
  const g = TS(s);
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
  if (g.prison) { g.prison -= 1; if (!g.prison) { delete g.prison; const h = head(s, p); h.cash = Math.max(h.cash, -P$(s, 2)); p.trade = occupation(s, p); news(s, 'Your creditors have settled for what they could get. You walked out of the Fleet.', 'big'); } }
  if (g.studyUntil && s.year >= g.studyUntil) {
    delete g.studyUntil; g.learned = true; stat(p, 'smarts', 3);
    news(s, 'You have left the grammar school with your Latin.', 'big');
  }
  if (g.apprentice && s.year >= g.apprentice.until) {
    const t = g.apprentice.trade; delete g.apprentice;
    g.freeman = true; g.trade = { id: t, skill: 45, since: s.year }; g.standing = clamp(g.standing + 4); p.trade = occupation(s, p);
    news(s, 'Your indenture is served. Sworn at the Guildhall: you are a freeman of the City, and may keep your own shop.', 'big');
  }
  if (!g.freeman && man(p) && ageOf(s, p) >= 21 && (g.cls === 'craftsman' || g.cls === 'merchant') && g.place === CITY) { g.freeman = true; news(s, 'As your father’s son, you have been admitted a freeman of the City by patrimony.', 'neutral'); }
  if (g.career?.track === 'law' && g.career.rank === 0 && s.year - g.career.since >= 5) { g.career.rank = 1; g.career.since = s.year; g.standing = clamp(g.standing + 3); p.trade = occupation(s, p); news(s, 'You have been called to the bar.', 'big'); }
  // years of service build a name
  if (g.career && g.career.rank >= 1 && g.career.track !== 'army' && g.career.track !== 'navy' && !g.prison) g.standing = clamp(g.standing + (g.career.rank >= 2 ? 2 : 1));
  if ((g.career?.track === 'army' || g.career?.track === 'navy') && g.career.until && s.year >= g.career.until && g.career.rank < 3 && !warFor(s)) {
    delete g.career; if (g.oldTrade) { g.trade = g.oldTrade; delete g.oldTrade; } p.trade = occupation(s, p);
    news(s, 'Your service is over. You have come home.', 'neutral');
  }
  // the persecutions
  if (hist(s) && g.faith === 'protestant' && !abroad(g) && ((s.year >= 1530 && s.year < 1547) || (s.year >= 1555 && s.year <= 1558))) {
    const risk = s.year >= 1555 ? 0.06 : 0.01;
    if (rng.chance(risk)) {
      if (!survivesAll(s, p) && rng.chance(0.6)) { playerDies(s, 'Burned for heresy at Smithfield'); return g.news; }
      g.faith = crownFaith(s); news(s, 'Arrested for heresy and brought before the bishop. You recanted, and carried a faggot in penance at St Paul’s Cross.', 'bad');
    }
  }
  if (rng.chance(0.04)) { g.hard = 1; news(s, rng.pick(['A wet summer: the harvest has rotted, and bread is dear.', 'A hard winter: the Thames froze above the bridge.', 'The sweating sickness: people well at breakfast and dead by dinner.']), 'bad'); }
  if (g.history === 'alternate') rollAlt(s);
  people(s, p);
  if (!p.alive) return g.news;
  chronicle(s, p);
  if (!p.alive) return g.news;
  if (ageOf(s, p) === 6 || ageOf(s, p) === 12) p.trade = occupation(s, p);
  rollEraEvents(s);
  checkAchievements(s);
  return g.news;
}

function yearMoney(s: GameState, p: Person): string {
  const g = TS(s);
  const rng = R(s);
  const h = head(s, p);
  const house = household(s, h);
  const hh = house.reduce((n, x) => n + (ageOf(s, x) < 12 ? 0.4 : 1), 0);
  const notes: string[] = [];
  const pl = hist(s) ? priceLevel(s.year) : 1;
  const lean = hard(s) ? 0.75 : 1;
  const y = s.year;
  let income = 0;
  if (g.prison) notes.push('A year in the Fleet.');
  else {
    if (g.trade && !studying(s) && !apprenticed(s) && ageOf(s, p) >= 12 && (!g.career || g.career.track === 'city')) {
      const t = TD_TRADE_BY_ID[g.trade.id]!;
      const earn = Math.round(PND(t.pay * (0.55 + g.trade.skill / 120) * (useCount(s, 't_work') ? 1.2 : 1)) * pl * (t.farm ? lean : 1));
      pay(s, h, earn, 'Work', `A year as a ${t.name.toLowerCase()}`); income += earn;
      g.trade.skill = Math.min(100, g.trade.skill + 1);
    }
    const r = careerRank(g);
    if (r && r.pay) { const earn = Math.round(PND(r.pay) * pl); pay(s, h, earn, 'Work', `As ${r.title}`); income += earn; }
    if (!r && !g.trade && !studying(s) && !apprenticed(s) && ageOf(s, p) >= 16 && !elite(g)) { const earn = Math.round(PND(man(p) ? rng.int(4, 5) : rng.int(2, 3)) * pl * lean); pay(s, h, earn, 'Work', man(p) ? 'Day labour' : 'Spinning, washing and charring'); income += earn; }
  }
  if (g.cls === 'gentry') { const r2 = Math.round(PND(rng.int(80, 140)) * pl * lean); pay(s, h, r2, 'Property', 'Rents from the manor'); income += r2; }
  if (g.cls === 'merchant' && !g.trade && !g.career && ageOf(s, p) >= 16) { const r2 = Math.round(PND(man(p) ? rng.int(15, 25) : rng.int(5, 8)) * pl); pay(s, h, r2, 'Property', man(p) ? 'Your share of the family business' : 'Your share of the family’s keep'); income += r2; }
  const sp = person(s, h.spouseId);
  if (sp?.alive && ageOf(s, sp) >= 15 && ageOf(s, sp) <= 60 && g.cls !== 'gentry' && (man(sp) || !elite(g))) {
    const [lo, hi] = man(sp) ? (g.place === FARM || g.place === NEWENGLAND ? [5, 7] : ({ labourer: [4, 5], craftsman: [7, 9], merchant: [30, 45] } as Record<string, [number, number]>)[g.cls] ?? [5, 7]) : [2, 3];
    const add = Math.round(PND(rng.int(lo, hi)) * pl); pay(s, h, add, 'Work', `${sp.first}’s ${man(sp) ? 'earnings' : 'spinning and ale'}`); income += add;
  }
  const kids = house.filter((x) => x !== p && ageOf(s, x) >= 12 && ageOf(s, x) < 16).length;
  if (kids && !elite(g)) { const m = Math.round(PND(1) * pl * kids); pay(s, h, m, 'Work', 'The older children’s earnings'); income += m; }
  // recusancy fines
  let fine = 0;
  if (hist(s) && g.faith === 'catholic' && y >= 1559 && !abroad(g) && ageOf(s, p) >= 16) {
    fine = y >= 1581 && elite(g) ? PND(100) : Math.round(PND(2.6));
    pay(s, h, -fine, 'Tax', 'Fines for recusancy'); notes.push(`Fines for staying away from church: ${money(s, fine)}.`);
  }
  const living = g.prison ? Math.round(PND(1) * pl) : apprenticed(s) && h === p ? 0 : Math.round(PND((0.5 + hh * KEEP_ADULT * (g.place === FARM || g.place === NEWENGLAND ? 0.6 : g.cls === 'labourer' ? 0.6 : g.cls === 'craftsman' ? 0.85 : 1)) * pl + (g.cls === 'gentry' ? 40 * pl : g.cls === 'merchant' && man(h) ? 10 * pl : 0)));
  if (living) pay(s, h, -living, 'Living', `Bread, beer, beef, sea-coal and rent for ${y}${g.cls === 'gentry' ? ', and the household’s servants and horses' : ''}`);
  if (hard(s)) notes.push('A hard year.');
  if (h.cash < 0) {
    notes.push('We borrowed from a goldsmith at ten in the hundred.');
    if (h === p && !g.prison && london(g) && g.cls !== 'gentry' && h.cash < -P$(s, 15)) { g.prison = 2; p.trade = occupation(s, p); notes.push('Your creditors have had you arrested for debt. You are in the Fleet prison until they are satisfied.'); }
  }
  for (const t of notes) log(s, t, 'neutral');
  return [`${y}: ${money(s, income)} came in; ${living ? `the household cost ${money(s, living + fine)}` : 'your master keeps you'}.`, ...notes].join(' ');
}

function people(s: GameState, p: Person): void {
  const g = TS(s);
  const rng = R(s);
  const y = s.year;
  const h = hist(s);
  const plagueYr = h && [1563, 1593, 1603, 1625, 1636, 1665].includes(y) && london(g);
  const plague = plagueYr ? (y === 1665 || y === 1603 || y === 1625 ? 2 : 1.6) : h && y === 1551 ? 1.3 : 1;
  for (const o of Object.values(s.people)) {
    if (!o.alive || o.id === p.id || o.country !== TD_C) continue;
    const a = ageOf(s, o);
    const q = (a < 1 ? 0.17 : a < 5 ? 0.035 : a < 15 ? 0.005 : 0.008 * Math.exp(0.06 * (a - 20))) * plague;
    const fam = p.rels[o.id] && ['parent', 'child', 'spouse', 'sibling'].includes(p.rels[o.id]!.kind);
    if (rng.chance(Math.min(0.6, q)) && !(fam && cheatOn(s, 'protectFamily'))) {
      o.alive = false; o.deathYear = y;
      o.deathCause = plagueYr ? 'Plague' : a < 5 ? rng.pick(['Smallpox', 'Fever', 'Griping in the guts']) : a > 65 ? 'Old age' : rng.pick(['Consumption', 'Fever', 'The bloody flux', 'Smallpox', 'An apoplexy']);
      if (p.rels[o.id]) news(s, `${fullName(o)} died (${o.deathCause.toLowerCase()}).`, fam ? 'bad' : 'neutral');
      if (fam) stat(p, 'happiness', -12);
      if (fam && p.parents.includes(o.id) && o.cash > 0) { pay(s, p, o.cash, 'Inheritance', `From ${fullName(o)}`); o.cash = 0; }
    }
  }
  const sp = person(s, p.spouseId);
  const mother = p.gender === 'female' ? p : sp?.gender === 'female' ? sp : undefined;
  const father = mother === p ? sp : p;
  if (sp?.alive && mother && father && !g.prison && ageOf(s, mother) >= 16 && ageOf(s, mother) <= 42 && rng.chance(0.25)) {
    const kid = birth(s, { birthYear: y, parents: [father, mother], place: g.place, last: father.last, cls: g.cls, faith: g.faith });
    kid.sig = true; kid.trade = 'Child'; kid.flags.keep = 1;
    relate(s, p, kid, 'child', 'parent', 90, 90);
    relate(s, sp, kid, 'child', 'parent', 90, 90);
    news(s, `${kid.first} was born, and christened.`, 'big');
    if (mother === p && !survivesAll(s, p) && rng.chance(0.012)) { playerDies(s, 'Childbed'); return; }
  }
  const age = ageOf(s, p);
  applyYearCheats(s, p);
  stat(p, 'health', ((86 - Math.max(0, age - 25) * 0.85) - p.stats.health) * 0.25);
  if (age > 30) stat(p, 'looks', -rng.float(0, 1.1));
  const q = (age < 1 ? 0.1 : age < 5 ? 0.024 : age < 15 ? 0.004 : 0.007 * Math.exp(0.06 * (age - 20))) * clamp(Math.exp((60 - p.stats.health) / 25), 0.4, 6) * plague;
  if (!survivesAll(s, p) && (p.stats.health <= 0 || rng.chance(Math.min(0.6, q)))) { playerDies(s, plagueYr ? 'Plague' : age > 65 ? 'Old age' : rng.pick(['Consumption', 'Fever', 'The bloody flux', 'Smallpox'])); return; }
  if (survivesAll(s, p) && p.stats.health <= 0) p.stats.health = 1;
}

function chronicle(s: GameState, p: Person): void {
  const g = TS(s);
  if (!hist(s)) return;
  const rng = R(s);
  for (const c of TD_CHRONICLE) {
    if (c.y !== s.year || g.seen.includes(c.id)) continue;
    g.seen.push(c.id);
    news(s, c.text, c.tone);
    switch (c.fx) {
      case 'catholic': if (g.career?.track === 'church' && p.spouseId && g.faith !== 'catholic') { delete g.career; p.trade = occupation(s, p); news(s, 'Married clergy are being deprived of their livings. You have lost yours.', 'bad'); } break;
      case 'settlement':
        if (g.place === GENEVA) { g.place = CITY; p.city = g.place; p.flags.ttExile = 1; if (g.oldTrade) { g.trade = g.oldTrade; delete g.oldTrade; } p.trade = occupation(s, p); news(s, 'Queen Mary is dead. You have come home from Geneva, with Calvin’s ideas and a Bible in English.', 'big'); }
        if (g.career?.track === 'church' && (p.flags.ttOrdained ?? 9999) < 1547 && (g.faith !== 'catholic' || (p.flags.ttConform ?? 0) >= 1)) { g.faith = 'protestant'; p.flags.ttBray = 1; news(s, 'You took the oath to the Queen as Supreme Governor without a blink. You have kept your living under Henry, Edward, Mary and Elizabeth — conforming every time.', 'big'); }
        else if (g.career?.track === 'church' && g.faith === 'catholic') { delete g.career; p.trade = occupation(s, p); news(s, 'You would not take the oath to the Queen as Supreme Governor. You have been deprived of your living.', 'bad'); }
        break;
      case 'civilwar': if (g.place === CITY && g.cls === 'gentry' && g.faith === 'catholic') { const h = head(s, p); const lost = Math.round(Math.max(0, h.cash) * 0.2); h.cash -= lost; news(s, `Parliament’s men have searched your house for arms and taken your plate: ${money(s, lost)}.`, 'bad'); } break;
      case 'regicide':
        if (g.side === 'royalist') { g.standing = clamp(g.standing - 10); if (g.cls === 'gentry') { const h = head(s, p); const lost = Math.round(Math.max(0, h.cash) * 0.3); h.cash -= lost; news(s, `Your estate has been sequestered as a delinquent’s. You compounded for it: ${money(s, lost)}.`, 'bad'); } }
        else if (g.side === 'parliament') g.standing = clamp(g.standing + 5);
        break;
      case 'restoration':
        if (g.side === 'royalist') { g.standing = clamp(g.standing + 10); news(s, 'The King has come into his own again — and you, a little.', 'good'); }
        if (g.career?.track === 'army') { delete g.career; if (g.oldTrade) { g.trade = g.oldTrade; delete g.oldTrade; } p.trade = occupation(s, p); news(s, 'The New Model Army is being paid off and disbanded.', 'neutral'); }
        if (g.career?.track === 'church' && g.faith === 'puritan') { delete g.career; p.trade = occupation(s, p); news(s, 'You will not use the Prayer Book. On St Bartholomew’s Day, with two thousand others, you have been ejected from your living.', 'bad'); }
        break;
      case 'fire':
        if (g.place === CITY) {
          p.flags.ttFire = 1; g.hard = Math.max(g.hard ?? 0, 2);
          const h = head(s, p); const lost = Math.round(Math.max(0, h.cash) * 0.4); h.cash -= lost;
          news(s, `Your house burned with the rest. You got out with what you could carry, and camped in Moorfields: ${money(s, lost)} lost.`, 'bad');
        }
        break;
      case 'bubble':
        if (elite(g) && purse(s, p) > P$(s, 300) && rng.chance(0.5)) { const h = head(s, p); const lost = Math.round(h.cash * 0.5); h.cash -= lost; news(s, `You had bought South Sea stock at eight hundred. You have lost ${money(s, lost)}.`, 'bad'); }
        break;
      default: break;
    }
  }
}

function rollAlt(s: GameState): void {
  const g = TS(s);
  const rng = R(s);
  g.altWar ??= {};
  if (rng.chance(0.06)) g.altWar[s.year] = rng.pick(['France', 'Spain', 'the Scots', 'the Dutch', 'rebels in the north']);
  for (const k of Object.keys(g.altWar)) if (Number(k) < s.year - 3) delete g.altWar[Number(k)];
}

/** Plain numbers for the screen. */
export function tdView(s: GameState) {
  const g = TS(s);
  const p = player(s);
  const w = warFor(s);
  const r = careerRank(g);
  const cf = crownFaith(s);
  return {
    year: yearLabel(s.year), ruler: rulerOf(s.year), cls: TD_CLASS_NAME[g.cls], faith: TD_FAITH_NAME[g.faith], place: placeName(s, g), crown: TD_FAITH_NAME[cf],
    dissent: hist(s) && g.faith !== cf && !(g.faith === 'puritan' && cf === 'protestant'), learned: !!g.learned, studying: g.studyUntil, apprentice: g.apprentice ? { trade: TD_TRADE_BY_ID[g.apprentice.trade]!.name, until: g.apprentice.until } : undefined,
    freeman: !!g.freeman, side: g.side, prison: !!g.prison, standing: Math.round(g.standing), trade: g.trade ? { ...g.trade, name: TD_TRADE_BY_ID[g.trade.id]!.name } : undefined,
    career: r?.title, war: w ? { name: w.name, where: w.where } : undefined, hard: hard(s), vote: hist(s) && ELECTIONS.includes(s.year) && !canVote(s, p),
    campaigns: g.campaigns, shows: g.shows, voyages: g.voyages, news: g.news, purse: purse(s, p),
  };
}

export function tdHeir(s: GameState, h: Person): void {
  const g = TS(s);
  delete g.career; delete g.studyUntil; delete g.oldTrade; delete g.apprentice; delete g.prison; delete g.side;
  if (g.place === GENEVA) { g.place = CITY; h.city = g.place; }
  if (g.trade && TD_TRADE_BY_ID[g.trade.id]!.who === 'men' && !man(h)) delete g.trade;
  if (g.trade && TD_TRADE_BY_ID[g.trade.id]!.who === 'women' && man(h)) delete g.trade;
  if (g.trade && TD_TRADE_BY_ID[g.trade.id]!.learned) delete g.trade;
  if (!(g.cls === 'gentry' && man(h) && ageOf(s, h) >= 16)) delete g.learned;
  if (!man(h) || ageOf(s, h) < 21) delete g.freeman;
  g.campaigns = 0; g.shows = 0; g.voyages = 0; g.votes = 0;
  g.standing = Math.round(g.standing * 0.7);
  h.trade = occupation(s, h);
}
ERA_HOOKS.tdHeir = tdHeir;
