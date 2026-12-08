// Florence: a life from 1490, lived a year at a time, from Lorenzo the Magnificent
// through Savonarola and the republic, the Medici popes and the siege, the dukes
// and grand dukes, Galileo, the reformers, Napoleon, and Italy. Work in a painter's
// or sculptor's bottega and do business at the bank (both played as situations);
// go to war (played as situations); choose a party in the years of faction, and
// risk exile and the rope; sit in the Signoria, serve in the chancery like
// Machiavelli, rise in the Church — or, for a woman, in a convent. The rules of the
// time apply: only guildsmen held office; women held none, and needed a dowry to
// marry or a smaller one to take the veil; Jews could not join the guilds, and
// lived in the ghetto from 1571 until Italy made them citizens. Deterministic:
// R(s) only.
import type { GameState, Person, Gender, ActiveShift } from '../types.js';
import type { FlState } from './fltypes.js';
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
  LIR, FL_START, FL_C, CITY, FARM, EXILE, FL_CLASS_NAME, FL_FAITH_NAME, FACTION_NAME, rulerOf, FL_CHRONICLE, flWarIn, FL_TRADES, FL_TRADE_BY_ID,
  FL_TRACKS, priceLevel, KEEP_ADULT, LATIN, DOWRY, SPIRITUAL_DOWRY,
  type FlClass, type FlFaith, type FlFaction, type FlWar, type FlRank,
} from '../../content/florence.js';

export function FS(s: GameState): FlState { if (!s.flo) throw new Error('Not a Florence game'); return s.flo; }
export const yearLabel = (y: number): string => `${y}`;
const man = (p: Person) => p.gender === 'male';
const hist = (s: GameState) => FS(s).history === 'historical';
export function careerRank(g: FlState): FlRank | undefined { return g.career ? FL_TRACKS[g.career.track][g.career.rank] : undefined; }
const duchy = (s: GameState) => hist(s) && s.year >= 1532;
export function rankTitle(s: GameState, r: FlRank): string { return duchy(s) && r.duchy ? r.duchy : r.title; }
/** The laws that kept Jews out of the guilds and the offices, until Italy. */
const jewLaw = (s: GameState, g: FlState) => g.faith === 'jewish' && !(hist(s) && s.year >= 1861);
const tortureOk = (s: GameState) => !(hist(s) && s.year >= 1786);
const knightsOpen = (s: GameState) => !hist(s) || s.year >= 1562;
const livornoOpen = (s: GameState) => !hist(s) || s.year >= 1593;
const ghettoYears = (s: GameState) => hist(s) && s.year >= 1571 && s.year < 1861;
const ELECTIONS = [1861, 1865, 1867, 1870];
const VOLUNTEER = [1848, 1859, 1866];

const SURNAMES: Record<string, readonly string[]> = {
  patrician: ['Strozzi', 'Rucellai', 'Pitti', 'Capponi', 'Soderini', 'Tornabuoni', 'Pazzi', 'Albizzi', 'Guicciardini', 'Corsini', 'Ridolfi', 'Salviati'],
  merchant: ['Bardi', 'Peruzzi', 'Sassetti', 'Martelli', 'Bartolini', 'Gondi', 'Del Bene', 'Davanzati'],
  artisan: ['Del Sarto', 'Bencivenni', 'Fabbri', 'Ciardi', 'Masi', 'Landi', 'Baldi', 'Neri', 'Lippi'],
  ciompi: ['Bruni', 'Cecchi', 'Mazzei', 'Lapini', 'Nuti', 'Ciani', 'Bini', 'Grassi'],
  peasant: ['Mugnai', 'Poggi', 'Casini', 'Fantoni', 'Righi', 'Biagi', 'Nencini'],
  jewish: ['da Pisa', 'da Rieti', 'Abravanel', 'Sacerdote', 'da Fano', 'Levi', 'del Vecchio', 'Finzi'],
};
const GIVEN: Record<FlFaith, { male: readonly string[]; female: readonly string[] }> = {
  catholic: { male: ['Giovanni', 'Lorenzo', 'Piero', 'Francesco', 'Antonio', 'Niccolò', 'Bernardo', 'Filippo', 'Jacopo', 'Luca', 'Andrea', 'Cosimo', 'Bartolomeo', 'Matteo'], female: ['Caterina', 'Lucrezia', 'Maria', 'Ginevra', 'Alessandra', 'Nannina', 'Bianca', 'Lisa', 'Margherita', 'Francesca', 'Costanza', 'Agnola'] },
  jewish: { male: ['Abramo', 'Isacco', 'Giacobbe', 'Salomone', 'Davide', 'Mosè', 'Emanuele', 'Leone'], female: ['Sara', 'Rachele', 'Ester', 'Stella', 'Diamante', 'Fiorina', 'Bella'] },
};
const stockOf = (cls: FlClass, faith: FlFaith): string => (faith === 'jewish' ? 'jewish' : cls);
function birth(s: GameState, o: { birthYear: number; gender?: Gender; parents?: Person[]; place: string; first?: string; last?: string; cls: FlClass; faith: FlFaith }): Person {
  const x = makePerson(s, { birthYear: o.birthYear, country: FL_C, city: o.place, wealthClass: 1, ...(o.parents ? { parents: o.parents } : {}), ...(o.gender ? { gender: o.gender } : {}), ...(o.first ? { first: o.first } : {}) });
  const given = GIVEN[o.faith];
  if (!o.first) { const taken = takenNames(s, o.parents ?? []); const pool = (x.gender === 'male' ? given.male : given.female).filter((n) => !taken.has(n)); x.first = R(s).pick(pool.length ? pool : x.gender === 'male' ? given.male : given.female); }
  x.last = o.last ?? R(s).pick(SURNAMES[stockOf(o.cls, o.faith)]!);
  if (!o.parents?.length) { const rng = R(s); x.look.skin = rng.int(0, 2); x.look.hairColor = rng.pick([0, 0, 1, 1, 2, 3]); x.look.eyes = rng.pick([0, 0, 1, 2, 4, 4]); }
  return x;
}
/** Strangers should not share your name. */
function distinct(s: GameState, x: Person, me: Person): void {
  if (x.first !== me.first) return;
  const pool = (x.gender === 'male' ? GIVEN.catholic.male : GIVEN.catholic.female).filter((n) => n !== me.first);
  x.first = R(s).pick(pool);
}

// ------------------------------------------------------------ a new life
export interface FlStart { seed?: number; first?: string; gender?: Gender; cls?: FlClass; faith?: FlFaith; start?: 'born' | 'youth' | 'adult'; history?: 'historical' | 'alternate' }
const START: Record<FlClass, { cash: number; standing: number; trade?: string; father: string }> = {
  peasant: { cash: 20, standing: 10, trade: 'mezzadro', father: 'Sharecropper' },
  ciompi: { cash: 15, standing: 10, trade: 'carder', father: 'Wool carder' },
  artisan: { cash: 60, standing: 20, trade: 'shoemaker', father: 'Shoemaker' },
  merchant: { cash: 2000, standing: 35, trade: 'lanaiolo', father: 'Wool merchant' },
  patrician: { cash: 10000, standing: 55, father: 'A gentleman of the councils' },
};

export function newFlGame(o: FlStart = {}): GameState {
  const seed = (o.seed ?? Math.floor(Math.random() * 2 ** 31)) >>> 0;
  const s = emptyState(seed, FL_START);
  s.era = 'florence';
  const rng = R(s);
  const faith: FlFaith = o.faith ?? 'catholic';
  const cls: FlClass = faith === 'jewish' ? (o.cls === 'merchant' || o.cls === 'patrician' ? 'merchant' : 'artisan') : o.cls ?? 'artisan';
  const st = START[cls];
  const place = cls === 'peasant' ? FARM : CITY;
  const myAge = o.start === 'born' ? 0 : o.start === 'adult' ? 20 : 16;
  const fam = rng.pick(SURNAMES[stockOf(cls, faith)]!);
  const father = birth(s, { birthYear: FL_START - myAge - rng.int(25, 40), gender: 'male', place, last: fam, cls, faith });
  const mother = birth(s, { birthYear: FL_START - myAge - rng.int(17, 26), gender: 'female', place, cls, faith });
  relate(s, father, mother, 'spouse', 'spouse', rng.int(40, 75)); father.spouseId = mother.id; mother.spouseId = father.id;
  const me = birth(s, { birthYear: FL_START - myAge, parents: [father, mother], place, last: fam, cls, faith, ...(o.gender ? { gender: o.gender } : {}), ...(o.first ? { first: o.first } : {}) });
  s.playerId = me.id; me.wasPlayer = true; me.sig = true;
  relate(s, me, father, 'parent', 'child', 70, 80);
  relate(s, me, mother, 'parent', 'child', 80, 85);
  for (let i = 0; i < rng.int(1, 4); i++) {
    const sb = birth(s, { birthYear: Math.max(mother.birthYear + 15, FL_START - rng.int(Math.max(0, myAge - 8), myAge + 8)), parents: [father, mother], place, last: fam, cls, faith });
    if (ageOf(s, sb) < 0) continue;
    relate(s, me, sb, 'sibling', 'sibling', rng.int(45, 80)); sb.sig = true; sb.flags.keep = 1;
  }
  for (const x of [father, mother]) { x.sig = true; x.flags.keep = 1; }
  const jewTrade = faith === 'jewish' ? (cls === 'merchant' ? 'pawnbroker' : 'rigattiere') : undefined;
  father.trade = jewTrade ? FL_TRADE_BY_ID[jewTrade]!.name : st.father;
  mother.trade = cls === 'peasant' ? 'Sharecropper' : cls === 'ciompi' ? 'Spinner' : 'Keeping house';
  const patron = birth(s, { birthYear: FL_START - rng.int(40, 58), gender: 'male', place, cls: cls === 'peasant' || cls === 'ciompi' ? 'patrician' : cls, faith });
  patron.trade = cls === 'peasant' ? 'The landlord' : cls === 'ciompi' ? 'The wool merchant you work for' : cls === 'patrician' ? 'An old friend of the Medici' : faith === 'jewish' ? 'The head of the community' : cls === 'merchant' ? 'A consul of the Arte della Lana' : 'The consul of your guild';
  distinct(s, patron, me);
  patron.sig = true; patron.flags.keep = 1; patron.cash = LIR(5000);
  relate(s, me, patron, 'boss', 'coworker', 40, 35);
  for (let i = 0; i < 5; i++) {
    const n = birth(s, { birthYear: FL_START - myAge - rng.int(-4, 10), place, cls: cls === 'patrician' ? 'artisan' : cls === 'merchant' ? 'artisan' : cls, faith: rng.chance(0.85) ? faith : 'catholic' });
    distinct(s, n, me);
    n.trade = ageOf(s, n) < 12 ? 'Child' : rng.pick(cls === 'peasant' ? ['Sharecropper', 'Sharecropper', 'Shepherd'] : ['Wool carder', 'Silk weaver', 'Baker', 'Stonemason', 'Shoemaker', 'Servant']);
    n.sig = true; n.flags.keep = 1;
    if (myAge >= 6) relate(s, me, n, 'friend', 'friend', rng.int(35, 65));
  }
  let tradeId = jewTrade ?? st.trade;
  if (tradeId && !man(me) && FL_TRADE_BY_ID[tradeId]!.who === 'men') tradeId = cls === 'peasant' ? 'mezzadro' : 'silk';
  if (cls === 'merchant' && !man(me)) tradeId = undefined;
  s.flo = {
    cls, faith, history: o.history ?? 'historical', place, standing: st.standing, campaigns: 0, deals: 0, shifts: 0, votes: 0, seen: [], news: [],
    ...(tradeId && myAge >= 14 ? { trade: { id: tradeId, skill: 30, since: FL_START } } : {}),
  };
  if (myAge >= 16) me.cash = LIR(st.cash); else father.cash = LIR(st.cash);
  me.trade = occupation(s, me);
  log(s, `I was ${myAge ? `born ${myAge} years ago` : 'born'} ${place === FARM ? 'on a farm in the Mugello, north of Florence' : 'in Florence'}, to a ${FL_FAITH_NAME[faith]} family. ${FL_CLASS_NAME[cls]}.`, 'big');
  if (myAge > 0) log(s, `It is ${s.year}. ${rulerOf(s.year)} rules the city. I am ${fullName(me)}, ${myAge} years old.`, 'neutral');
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
function news(s: GameState, t: string, tone: 'good' | 'bad' | 'neutral' | 'big' = 'neutral'): void { log(s, t, tone); FS(s).news.push(t); }
const P$ = (s: GameState, n: number) => Math.round(LIR(n) * (hist(s) ? priceLevel(s.year) : 1));
const studying = (s: GameState) => (FS(s).studyUntil ?? 0) > s.year;
const inCity = (g: FlState) => g.place === CITY;
export function placeName(s: GameState, g: FlState): string { return g.place === CITY && g.faith === 'jewish' && ghettoYears(s) ? 'Florence (the Ghetto)' : g.place; }
function guildsman(g: FlState): boolean { return g.cls === 'artisan' || g.cls === 'merchant' || g.cls === 'patrician' || !!(g.trade && FL_TRADE_BY_ID[g.trade.id]!.guild); }
export function occupation(s: GameState, p: Person): string {
  const g = FS(s);
  const age = ageOf(s, p);
  if (g.exile) return 'In exile';
  if (age < 6) return 'Child';
  if (age < 12) return 'At school';
  if (studying(s)) return 'Studying Latin with a humanist';
  const r = careerRank(g);
  if (r) return rankTitle(s, r);
  if (g.trade) return FL_TRADE_BY_ID[g.trade.id]!.name;
  if (g.cls === 'patrician') return man(p) ? 'A gentleman of the city' : 'A lady of a great house';
  if (!man(p) && g.cls === 'merchant') return 'Keeping house';
  return 'Day labourer';
}
export function warFor(s: GameState, y = s.year): FlWar | undefined {
  const g = FS(s);
  const side = g.career?.track === 'knights' ? 'sea' : 'land';
  if (g.history === 'historical') return flWarIn(y, side);
  const c = g.altWar?.[y];
  return c ? { id: `alt${y}`, from: y, to: y, name: `War with ${c}`, where: c, card: 'alt', won: true, side } : undefined;
}
const hard = (s: GameState) => (FS(s).hard ?? 0) > 0;
/** Who could vote in the new Italy (1860–). */
export function canVote(s: GameState, p: Person): string | undefined {
  const g = FS(s);
  if (g.exile) return 'Not from exile.';
  if (!man(p)) return 'Women cannot vote.';
  if (s.year === 1860) return ageOf(s, p) < 21 ? 'You must be twenty-one.' : undefined;
  if (ageOf(s, p) < 25) return 'You must be twenty-five.';
  if (!g.learned && g.cls !== 'merchant' && g.cls !== 'patrician') return 'Only men who can read and pay forty lire in taxes may vote.';
  return undefined;
}

// ------------------------------------------------------------ actions
export interface FlAction { id: string; label: string; group: string; locked?: string; hint?: string }
export function flActions(s: GameState, p: Person): FlAction[] {
  const out: FlAction[] = [];
  const add = (id: string, label: string, group: string, locked?: string, hint?: string) => out.push({ id, label, group, ...(locked ? { locked } : {}), ...(hint ? { hint } : {}) });
  if (!p.alive) return out;
  const g = FS(s);
  const age = ageOf(s, p);
  const y = s.year;
  if (s.shift?.kind === 'bottega' || s.shift?.kind === 'banco' || s.shift?.kind === 'guerra') { add('f_continue', s.shift.kind === 'bottega' ? 'Back to the bottega' : s.shift.kind === 'banco' ? 'Back to the counting-house' : 'Back to the war', 'Now'); return out; }
  const once = (k: string, n = 1) => (useCount(s, k) >= n ? 'Done this year.' : undefined);
  const cash = purse(s, p);
  if (g.exile) {
    const X = 'Exile';
    add('f_endure', 'Read the ancients and wait', X, once('f_endure'));
    add('f_write', 'Write a book on how princes rule', X, p.flags.flPrince ? 'You have written your book.' : !g.learned ? 'You would need Latin and letters.' : once('f_write'), 'In the evening, like Machiavelli at Sant’Andrea, you put on your court clothes and go into the company of the ancients.');
    add('f_petition', 'Petition to be allowed home', X, once('f_petition'));
    return out;
  }
  const W = 'Work';
  if (age < 6) add('f_play', 'Play in the street', W, once('f_play', 2));
  else if (age < 12) {
    add('f_school', g.faith === 'jewish' ? 'Learn Hebrew from the rabbi' : 'Go to the abacus school', W, once('f_school'), g.faith === 'jewish' ? 'The alphabet, the prayers, and the Torah portion.' : 'Reading, writing, and the merchant’s arithmetic: exchange rates, interest and partnerships.');
    add('f_chores', g.place === FARM ? 'Mind the sheep and gather olives' : 'Fetch water from the fountain and run errands', W, once('f_chores'));
  } else if (studying(s)) {
    add('f_study', 'Cicero, Virgil and rhetoric', W, once('f_study'), `Until ${g.studyUntil}.`);
  } else {
    if (g.trade && (!g.career || g.career.track === 'office')) {
      const t = FL_TRADE_BY_ID[g.trade.id]!;
      add('f_work', `Work every hour as a ${t.name.toLowerCase()} (skill ${Math.round(g.trade.skill)})`, W, once('f_work'), 'More money and skill, at a cost to your health.');
      if (t.kind === 'bottega') add('f_shift', 'Work in the bottega', W, once('f_shift', 2) ?? (inCity(g) ? undefined : 'The botteghe are in the city.'), `Days in the bottega: ${g.shifts}.`);
      if (t.kind === 'banco') add('f_deal', t.id === 'pawnbroker' ? 'Open the loan bank for the day' : g.place === 'Livorno' ? 'Do business on the quay' : 'Do business on the Mercato Nuovo', W, once('f_deal'), `Deals: ${g.deals}.`);
      add('f_quit', 'Give up your work', W);
    } else if (!g.career) {
      for (const t of FL_TRADES) {
        const lock = t.port && g.place !== 'Livorno' ? 'Only in Livorno.' : t.farm && g.place !== FARM ? 'Only on the farm.' : !t.farm && g.place === FARM && t.id !== 'spinner' ? 'You must go to the city for that.'
          : t.who === 'men' && !man(p) ? 'Men’s work, in these years.' : t.who === 'women' && man(p) ? 'Women’s work, in these years.'
          : t.jewish && g.faith !== 'jewish' ? 'Christians may not lend at interest.' : t.guild && jewLaw(s, g) ? 'Jews could not join the guilds.'
          : t.cls && !t.cls.includes(g.cls) ? 'You need a merchant family’s capital and name.' : t.learned && !g.learned ? 'You need Latin.'
          : t.min && p.stats.smarts < t.min ? `Needs smarts ${t.min}.` : t.from && hist(s) && y < t.from ? `Not until ${t.from}.` : undefined;
        add(`f_trade:${t.id}`, `Take up work: ${t.name.toLowerCase()}`, 'Find work', lock, t.desc);
      }
    }
    if (!g.learned && age >= 12 && age <= 24 && g.place !== FARM) {
      add('f_latin', `${man(p) ? 'Study Latin and rhetoric with a humanist' : 'Study Latin with a tutor'} (${money(s, P$(s, LATIN))})`, W, !man(p) && g.cls !== 'patrician' && g.cls !== 'merchant' ? 'Only the daughters of great families were taught Latin.' : p.stats.smarts < 45 ? 'Needs smarts 45.' : cash < P$(s, LATIN) ? `You need ${money(s, P$(s, LATIN))}.` : undefined, 'Three years of Cicero, Virgil, Livy and the art of a fine letter — the key to the chancery, the Church and the law.');
    }
  }
  // --- moving
  const G = 'Moving';
  if (age >= 16) {
    if (g.place === FARM) add('f_tocity', 'Move to Florence', G, once('f_moveyear'));
    if (inCity(g) && g.cls === 'peasant') add('f_tofarm', 'Go back to the farm', G, once('f_moveyear'));
    if (g.place !== 'Livorno') add('f_tolivorno', 'Move to Livorno, the free port', G, once('f_moveyear') ?? (!livornoOpen(s) ? 'Livorno is a little fishing town until the 1590s.' : g.career ? 'Not while you hold a post.' : undefined), 'Merchants of every nation and faith, with no ghetto and no customs.');
    else add('f_return', 'Go back to Florence', G, once('f_moveyear'));
  }
  // --- the city
  const C2 = 'The city';
  if (hist(s) && y <= 1537 && age >= 16 && man(p) && g.place !== FARM) {
    const opts: FlFaction[] = ['palleschi'];
    if (y >= 1491 && y <= 1530) opts.push('piagnoni');
    if (y >= 1494 && y <= 1530) opts.push('arrabbiati');
    for (const f of opts) if (g.faction !== f) add(`f_faction:${f}`, `Join ${FACTION_NAME[f]}`, C2, once('f_faction'), f === 'palleschi' ? 'The friends of the Medici: the balls on their coat of arms.' : f === 'piagnoni' ? 'The friar’s followers, who weep for the city’s sins.' : 'Rich young men who hate the friar — and the Medici.');
  }
  if (inCity(g) && age >= 16) add('f_patron', `Pay court to a great family (${money(s, P$(s, 10))})`, C2, once('f_patron') ?? (cash < P$(s, 10) ? `You need ${money(s, P$(s, 10))}.` : undefined), 'In Florence, nothing is done without friends.');
  // --- careers
  const C = 'Careers';
  const r = careerRank(g);
  if (g.career && r) {
    const t = g.career.track;
    const next = FL_TRACKS[t][g.career.rank + 1];
    if (next && (t !== 'army' || g.career.rank >= 2)) add('f_promote', `Seek promotion: ${rankTitle(s, next)}`, C, once('f_promote') ?? (g.standing < next.standing ? `You need standing ${next.standing}.` : next.smarts && p.stats.smarts < next.smarts ? `Needs smarts ${next.smarts}.` : undefined));
    add('f_leavecareer', t === 'army' || t === 'knights' ? 'Leave the service' : t === 'church' ? 'Leave the priesthood' : t === 'convent' ? 'Leave the convent' : 'Give up your office', C, t === 'convent' || t === 'church' ? 'You have taken vows.' : t === 'army' && g.career.until && g.career.until > y ? `You signed on until ${g.career.until}.` : (t === 'army' || t === 'knights') && warFor(s) ? 'Not in wartime.' : undefined);
  } else if (age >= 16) {
    add('f_army', hist(s) && y >= 1506 && y <= 1512 ? 'Join Machiavelli’s militia' : duchy(s) ? 'Enlist in the Grand Duke’s army' : 'Enlist with a condottiere', C, !man(p) ? 'Women did not serve.' : age > 40 ? 'Too old.' : undefined, 'A pike or a crossbow, a jacket in the city’s colours, and pay when there is money.');
    add('f_office', 'Seek a seat in the councils', C, !man(p) ? 'Women held no office.' : age < 29 ? 'You must be twenty-nine.' : jewLaw(s, g) ? 'Jews held no office.' : !guildsman(g) ? 'Only guildsmen hold office.' : hist(s) && y >= 1860 ? 'The councils are gone; Italy has a parliament.' : !inCity(g) ? 'The councils sit in the Palazzo Vecchio.' : g.standing < 15 ? 'You need standing 15.' : undefined, 'Names are drawn by lot from bags of the eligible, every two months.');
    add('f_chancery', 'Become a notary of the chancery', C, !man(p) ? 'Women held no office.' : jewLaw(s, g) ? 'Jews held no office.' : !g.learned ? 'You need Latin.' : p.stats.smarts < 50 ? 'Needs smarts 50.' : !inCity(g) ? 'The chancery is in the Palazzo Vecchio.' : undefined, 'Letters, treaties and dispatches for the Signoria — and missions to kings and popes.');
    add('f_church', 'Take holy orders', C, !man(p) ? 'Women may take the veil, not orders.' : g.faith === 'jewish' ? 'Not for a Jew.' : p.spouseId ? 'A married man cannot take holy orders.' : !g.learned ? 'You need Latin.' : p.stats.smarts < 45 ? 'Needs smarts 45.' : undefined, 'A tonsure, a benefice, and — for a man from the right family — a red hat one day.');
    add('f_knight', `Become a Knight of St Stephen (${money(s, P$(s, 200))})`, C, !knightsOpen(s) ? 'The Order of St Stephen is founded in 1562.' : !man(p) ? 'Men only.' : age > 40 ? 'Too old.' : g.faith === 'jewish' ? 'Not for a Jew.' : g.cls !== 'patrician' && g.standing < 50 ? 'Proofs of nobility — or standing 50.' : cash < P$(s, 200) ? `You need ${money(s, P$(s, 200))}.` : undefined, 'A red cross on a white cloak, and the galleys of Pisa against the corsairs.');
    if (hist(s) && VOLUNTEER.includes(y) && man(p) && age <= 45) add('f_volunteer', 'Volunteer to fight for Italy', C, undefined, 'A red shirt or a uniform, and the road north.');
  }
  if (!g.career && !man(p) && g.faith === 'catholic' && age >= 12 && age <= 30 && !p.spouseId) add('f_convent', `Enter a convent (a dowry of ${money(s, P$(s, SPIRITUAL_DOWRY))})`, C, cash < P$(s, SPIRITUAL_DOWRY) ? `You need ${money(s, P$(s, SPIRITUAL_DOWRY))}.` : undefined, 'One in two daughters of good family takes the veil: a convent dowry is a fraction of a marriage dowry.');
  const w = warFor(s);
  if ((g.career?.track === 'army' || g.career?.track === 'knights') && w) add('f_campaign', `Go to war: ${w.where}`, 'War', useCount(s, 'f_campaign') ? 'You have been in action this year.' : undefined);
  else if (g.career?.track === 'army' || g.career?.track === 'knights') add('f_drill', g.career.track === 'knights' ? 'Train on the galleys at Pisa' : 'Drill with pike and crossbow', 'War', once('f_drill'));
  // --- votes
  if (hist(s) && (y === 1860 || ELECTIONS.includes(y)) && age >= 18) add('f_vote', y === 1860 ? 'Vote in the plebiscite to join Italy' : 'Vote for the Chamber of Deputies', 'Votes', once('f_vote') ?? canVote(s, p));
  // --- the town
  const T = 'The town';
  if (g.place === FARM) {
    add('f_mass', 'Go to mass at the parish church', T, once('f_mass'));
    add('f_vendemmia', 'The grape harvest and the new wine', T, once('f_vendemmia'));
  } else {
    add('f_mass', g.faith === 'jewish' ? 'Go to the synagogue' : 'Go to mass at the Duomo', T, once('f_mass'));
    if (g.faith === 'catholic') add('f_sermon', hist(s) && y >= 1490 && y <= 1497 ? 'Hear Savonarola preach at San Marco' : 'Hear a sermon at Santa Croce', T, once('f_sermon'));
    if (inCity(g)) {
      add('f_piazza', 'Walk in the Piazza della Signoria', T, once('f_piazza'));
      add('f_sangiovanni', 'The feast of San Giovanni', T, once('f_sangiovanni'), 'June 24th: the procession, the palio horse race through the streets, and fireworks over the Arno.');
      if (man(p) && age >= 16 && age <= 40) add('f_calcio', 'Play calcio in the Piazza Santa Croce', T, once('f_calcio'), 'Twenty-seven a side, a ball, and very few rules.');
      if (hist(s) && y >= 1610 && y <= 1641) add('f_telescope', 'Look through Signor Galileo’s spyglass', T, p.flags.flGalileo ? 'You have seen the Medicean Stars.' : g.standing < 30 && !g.learned ? 'Galileo receives the learned and the well-connected.' : undefined);
    }
    if (age >= 16) add('f_tavern', 'Go to the tavern', T, once('f_tavern'));
  }
  // --- home
  const H = 'Home & family';
  if (age >= 16 && !p.spouseId) add('f_marry', 'Let the families arrange a match', H, once('f_marry') ?? (g.career?.track === 'church' || g.career?.track === 'convent' ? 'You have taken vows.' : undefined), man(p) ? `Your bride will bring a dowry of about ${money(s, P$(s, DOWRY[g.cls]))}.` : `Your family must find a dowry of about ${money(s, P$(s, DOWRY[g.cls]))}.`);
  return out;
}

export function flAct(s: GameState, p: Person, id: string): string {
  const a = flActions(s, p).find((x) => x.id === id);
  if (!a) return 'Not now.';
  if (a.locked) return a.locked;
  const g = FS(s);
  const rng = R(s);
  const [verb, arg] = id.split(':');
  switch (verb) {
    case 'f_continue': return 'CONTINUE';
    case 'f_endure': use(s, 'f_endure'); ext(p, 'stress', 3); stat(p, 'smarts', 1); return rng.pick(['Livy by candlelight, and letters to friends who do not answer.', 'Birds trapped at dawn, and backgammon with the innkeeper and the butcher by noon.', 'You walked to the hill where you can see the dome of the Duomo, far off.']);
    case 'f_write': {
      use(s, 'f_write'); p.flags.flPrince = 1; stat(p, 'smarts', 3); ext(p, 'fame', 5);
      addFact(s, p.id, 'fame', 'wrote a book on statecraft in exile', true, [], 7); log(s, 'In exile, I wrote a book about how princes win and keep power.', 'big');
      return 'A little book, about how princes win their states and keep them — not as they should, but as they do. You have dedicated it to a Medici, in the hope that someone will read it.';
    }
    case 'f_petition': {
      use(s, 'f_petition');
      if (rng.chance(clamp(0.12 + g.standing / 300, 0.1, 0.45))) { release(s, p, 'Your petition was granted. You may come home.'); return 'You may go home.'; }
      return 'No answer.';
    }
    case 'f_play': use(s, 'f_play'); stat(p, 'happiness', 3); return rng.pick(['You threw stones at the Arno with the other children.', 'You played at being the Signoria, with a bucket for a bell.', 'You watched the lions in their cage behind the Palazzo Vecchio.']);
    case 'f_school': use(s, 'f_school'); stat(p, 'smarts', 3); return g.faith === 'jewish' ? 'Hebrew letters, chanted.' : 'Problems of exchange between the florin and the ducat, worked on a slate.';
    case 'f_chores': use(s, 'f_chores'); ext(p, 'fitness', 2); return g.place === FARM ? 'Olives off the trees with a stick, and the sheep up the hill.' : 'Water from the fountain, bread from the baker.';
    case 'f_study': use(s, 'f_study'); stat(p, 'smarts', 4); return rng.pick(['Cicero’s letters, copied and learned by heart.', 'A Latin oration in praise of the city, read aloud and torn apart by your master.', 'Plato in Ficino’s Latin.']);
    case 'f_trade': { const t = FL_TRADE_BY_ID[arg!]!; g.trade = { id: t.id, skill: 15, since: s.year }; p.trade = t.name; return `You have taken up work: ${t.name.toLowerCase()}. ${t.desc}`; }
    case 'f_work': use(s, 'f_work'); stat(p, 'health', -3); g.trade!.skill = Math.min(100, g.trade!.skill + 4); checkMaster(s, p); return 'From the first bell to the last.';
    case 'f_quit': delete g.trade; p.trade = occupation(s, p); return 'You have given it up.';
    case 'f_shift': return startShift(s, p, 'bottega');
    case 'f_deal': use(s, 'f_deal'); return startShift(s, p, 'banco');
    case 'f_latin': spend(s, p, P$(s, LATIN), 'A humanist’s fees'); g.studyUntil = s.year + 3; delete g.trade; p.trade = occupation(s, p); return man(p) ? 'A master who knew Poliziano, and a room of boys declaiming Cicero.' : 'An old humanist comes to the house, and you read Virgil together in your mother’s room.';
    case 'f_tocity': use(s, 'f_moveyear'); g.place = CITY; p.city = g.place; if (g.trade?.id === 'mezzadro') delete g.trade; p.trade = occupation(s, p); return 'You have come to Florence: the dome of the Duomo, the stink of the tanneries, and a room in the Oltrarno.';
    case 'f_tofarm': use(s, 'f_moveyear'); g.place = FARM; p.city = g.place; g.trade = { id: 'mezzadro', skill: 30, since: s.year }; p.trade = occupation(s, p); return 'Back to the farm, and the landlord’s half.';
    case 'f_tolivorno': use(s, 'f_moveyear'); g.place = 'Livorno'; p.city = g.place; if (g.trade && FL_TRADE_BY_ID[g.trade.id]!.guild) delete g.trade; p.trade = occupation(s, p); return 'Livorno: a new town of straight streets and fortresses, English and Dutch sailors, Armenian and Jewish merchants, and galley slaves on the quay.';
    case 'f_return': use(s, 'f_moveyear'); g.place = CITY; p.city = g.place; if (g.trade?.id === 'livornese') delete g.trade; p.trade = occupation(s, p); return 'Back to Florence.';
    case 'f_faction': {
      use(s, 'f_faction');
      const was = g.faction;
      g.faction = arg as FlFaction;
      if (was) g.standing = clamp(g.standing - 3);
      return `You are with ${FACTION_NAME[g.faction]} now.${was ? ' Your old friends will not forget it.' : ''}`;
    }
    case 'f_patron': use(s, 'f_patron'); spend(s, p, P$(s, 10), 'Gifts to a patron'); g.standing = clamp(g.standing + 4); return rng.pick(['A brace of pheasants, a letter full of compliments, and an hour in the antechamber.', 'You stood godfather to the steward’s son.', 'A sonnet in praise of the family, and a cask of wine.']);
    case 'f_army': g.oldTrade = g.trade; g.career = { track: 'army', rank: 0, since: s.year, until: s.year + 3 }; delete g.trade; p.trade = occupation(s, p); return 'A pike, a jacket, and a captain who has fought in every war in Italy.';
    case 'f_volunteer': g.oldTrade = g.trade; g.career = { track: 'army', rank: 0, since: s.year, until: s.year + 1 }; delete g.trade; p.trade = occupation(s, p); return 'You have joined the volunteers: students, workmen and shopkeepers, singing as they march.';
    case 'f_office': g.career = { track: 'office', rank: 0, since: s.year }; p.trade = occupation(s, p); return duchy(s) ? 'A seat in the Duke’s Council of Two Hundred.' : 'Your name has gone into the bags. You sit in the council, and wait to be drawn for the Signoria.';
    case 'f_chancery': g.career = { track: 'chancery', rank: 0, since: s.year }; delete g.trade; p.trade = occupation(s, p); return 'A desk in the chancery of the Palazzo Vecchio, among the letters to kings.';
    case 'f_church': g.career = { track: 'church', rank: 0, since: s.year }; delete g.trade; p.trade = occupation(s, p); return 'The tonsure, the vows, and a parish of your own.';
    case 'f_convent': spend(s, p, P$(s, SPIRITUAL_DOWRY), 'A convent dowry'); g.career = { track: 'convent', rank: 0, since: s.year }; delete g.trade; p.trade = occupation(s, p); return 'You have taken the white veil of a novice at Le Murate. Behind the grille: prayers, embroidery, letters, gossip, and the singing that half Florence comes to hear.';
    case 'f_knight': spend(s, p, P$(s, 200), 'Proofs of nobility'); g.career = { track: 'knights', rank: 0, since: s.year }; delete g.trade; p.trade = occupation(s, p); g.standing = clamp(g.standing + 5); return 'The red cross of St Stephen on a white cloak, in the church of the Order in Pisa.';
    case 'f_promote': return promote(s, p);
    case 'f_leavecareer': { const was = g.career?.track; delete g.career; if (was === 'army' && g.oldTrade) { g.trade = g.oldTrade; delete g.oldTrade; } p.trade = occupation(s, p); return 'You have left.'; }
    case 'f_campaign': return startCampaign(s, p);
    case 'f_drill': use(s, 'f_drill'); ext(p, 'fitness', 3); p.skills.arms = Math.min(100, (p.skills.arms ?? 0) + 2); return g.career?.track === 'knights' ? 'Rowing drill, boarding drill, and the arquebus.' : 'Pike drill in the Piazza, to the drum.';
    case 'f_vote': use(s, 'f_vote'); g.votes += 1; p.flags.flVote = g.votes; return s.year === 1860 ? 'You voted for union with the Kingdom of Victor Emmanuel. Nearly everyone did.' : 'You cast your vote.';
    case 'f_mass': use(s, 'f_mass'); ext(p, 'stress', -3); stat(p, 'happiness', 2); return g.faith === 'jewish' ? 'The prayers, the Torah carried round, and news from Rome and Livorno afterwards.' : g.place === FARM ? 'The parish priest, the whole valley in their best, and the landlord in the front pew.' : 'Under Brunelleschi’s dome, the biggest in the world.';
    case 'f_sermon': use(s, 'f_sermon'); ext(p, 'karma', 1); return hist(s) && s.year <= 1497 ? 'The friar thundered for three hours against the rich, the Medici, the Pope and the painters of naked saints. Women wept; men went home and burned their cards.' : 'A Franciscan on the vanity of riches, and the crowd checking their purses.';
    case 'f_piazza': use(s, 'f_piazza'); stat(p, 'happiness', 3); return hist(s) && s.year >= 1504 ? 'The David, white against the Palazzo Vecchio, and the crowd that always stands looking up at it.' : 'The Palazzo Vecchio, the Loggia, and everyone who matters walking up and down.';
    case 'f_sangiovanni': use(s, 'f_sangiovanni'); stat(p, 'happiness', 5); return 'The procession of the guilds, the palio of riderless horses through the streets, and fireworks over the Arno.';
    case 'f_calcio': {
      use(s, 'f_calcio'); stat(p, 'happiness', 4); ext(p, 'fitness', 3);
      if (rng.chance(0.15)) { stat(p, 'health', -10); return 'You scored — and came off the sand with a broken nose.'; }
      return 'Two hours of punches, tackles and glory in the sand of Santa Croce.';
    }
    case 'f_telescope': p.flags.flGalileo = 1; stat(p, 'smarts', 3); log(s, 'I looked through Galileo’s spyglass.', 'big'); return 'Through the tube, Jupiter was a little disc, and beside it, in a line, four tiny stars that will not stay still: the Medicean Stars, going round it.';
    case 'f_tavern': use(s, 'f_tavern'); stat(p, 'happiness', 3); return 'Chianti, tripe, and a dice game you should not have joined.';
    case 'f_vendemmia': use(s, 'f_vendemmia'); stat(p, 'happiness', 4); return 'Baskets of grapes, purple feet in the vat, and new wine at the end of the day.';
    case 'f_marry': return marry(s, p);
    default: return 'Not now.';
  }
}

function checkMaster(s: GameState, p: Person): void {
  const g = FS(s);
  if (g.trade && FL_TRADE_BY_ID[g.trade.id]!.kind === 'bottega' && g.trade.skill >= 80 && !p.flags.flMaster) { p.flags.flMaster = 1; ext(p, 'fame', 6); log(s, 'I am a master: the bottega is mine, and the patrons ask for me by name.', 'big'); }
}

function promote(s: GameState, p: Person): string {
  const g = FS(s);
  const rng = R(s);
  use(s, 'f_promote');
  const t = g.career!.track;
  const next = FL_TRACKS[t][g.career!.rank + 1]!;
  const chance = clamp(0.3 + (g.standing - next.standing) / 60 + (p.stats.smarts - (next.smarts ?? 40)) / 150 + (g.cls === 'patrician' ? 0.08 : 0) + (t === 'office' && g.faction === 'palleschi' && hist(s) && s.year >= 1512 && s.year < 1527 ? 0.1 : 0), 0.06, 0.75);
  if (!rng.chance(chance)) { g.standing = clamp(g.standing - 1); return t === 'office' ? 'Your name was not drawn from the bag this time.' : 'Somebody else got it — somebody with better friends.'; }
  g.career!.rank += 1; g.career!.since = s.year; delete g.career!.until;
  g.standing = clamp(g.standing + 5);
  p.trade = occupation(s, p);
  const title = rankTitle(s, next);
  if (next.id === 'gonfaloniere') { p.flags.flGonfaloniere = 1; ext(p, 'fame', 10); addFact(s, p.id, 'fame', duchy(s) ? 'was the Duke’s first secretary' : 'was Gonfaloniere of Justice of Florence', true, [], 8); }
  if (next.id === 'cardinal') { p.flags.flCardinal = 1; ext(p, 'fame', 15); addFact(s, p.id, 'fame', 'was made a cardinal', true, [], 9); }
  if (next.id === 'abbess') { p.flags.flAbbess = 1; ext(p, 'fame', 4); }
  log(s, `I became ${title}.`, 'big');
  return next.id === 'prior' && !duchy(s) ? 'Your name was drawn: two months as a Prior, living in the Palazzo Vecchio, in a crimson gown, not allowed home.' : `You are ${title} now.`;
}

function marry(s: GameState, p: Person): string {
  const g = FS(s);
  const rng = R(s);
  use(s, 'f_marry');
  const sp = birth(s, { birthYear: s.year - (man(p) ? rng.int(16, 22) : rng.int(24, 34)), gender: man(p) ? 'female' : 'male', place: g.place, cls: g.cls, faith: g.faith });
  sp.sig = true; sp.flags.keep = 1;
  sp.trade = man(p) ? (g.place === FARM ? 'Sharecropper' : g.cls === 'ciompi' ? 'Spinner' : g.cls === 'artisan' ? 'Silk winder' : 'Keeping house') : g.place === FARM ? 'Sharecropper' : g.faith === 'jewish' ? 'Second-hand dealer' : g.cls === 'patrician' ? 'A gentleman of the councils' : g.cls === 'merchant' ? 'Wool merchant' : g.cls === 'ciompi' ? 'Wool carder' : rng.pick(['Shoemaker', 'Baker', 'Stonemason', 'Silk weaver']);
  relate(s, p, sp, 'spouse', 'spouse', rng.int(35, 70), rng.int(35, 70)); p.spouseId = sp.id; sp.spouseId = p.id;
  const dowry = P$(s, DOWRY[g.cls]);
  let dline: string;
  if (man(p)) { pay(s, p, dowry, 'Gifts', 'Your bride’s dowry'); dline = `She brought a dowry of ${money(s, dowry)}.`; }
  else { const paid = Math.max(0, Math.min(dowry, purse(s, p))); if (paid) spend(s, p, paid, 'Your dowry'); dline = paid >= dowry ? `Your dowry was ${money(s, dowry)}.` : `Your family scraped together ${money(s, paid)} for your dowry.`; }
  stat(p, 'happiness', 5);
  return `You married ${fullName(sp)}. ${dline} ${g.faith === 'jewish' ? 'The canopy, the broken glass, and dancing until dawn.' : 'The ring given before a notary, a procession through the streets to the groom’s house, and a feast.'}`;
}

// ------------------------------------------------------------ the bottega and the bank (played as situations)
function startShift(s: GameState, p: Person, kind: 'bottega' | 'banco'): string {
  const g = FS(s);
  const rng = R(s);
  if (kind === 'bottega') use(s, 'f_shift');
  const deck = kind === 'bottega' ? 'fl_bottega' : 'fl_banco';
  const cards = rng.shuffle([...deckCards(s, deck)]).slice(0, 3).map((c) => c.id);
  const names = shiftNames(s, p);
  names.boss = kind === 'bottega' ? 'the master' : 'the senior partner';
  s.shift = {
    kind, track: g.trade?.id ?? kind, decks: [deck], cards, step: 0, score: 0, ok: 0, perf: 0, earned: 0, names, notes: [],
    tier: Math.round(clamp(25 + (g.trade?.skill ?? 0) / 2 + (kind === 'banco' ? g.deals * 2 : 0))),
    camp: { id: `${kind}${s.year}`, name: kind === 'bottega' ? 'A day in the bottega' : g.place === 'Livorno' ? 'A day on the quay at Livorno' : 'A day at the bank', where: g.place, days: 1, kind, won: true, role: 'soldier', how: 'volunteer', valour: 0, plunder: 0, ransom: 0 },
  };
  return kind === 'bottega' ? 'BOTTEGA' : 'BANCO';
}
function finishWork(s: GameState, p: Person, sh: ActiveShift): string {
  const g = FS(s);
  const camp = sh.camp!;
  if (camp.fell || p.stats.health <= 0) {
    if (survivesAll(s, p)) p.stats.health = Math.max(15, p.stats.health);
    else { playerDies(s, sh.kind === 'bottega' ? 'Fell from the scaffolding of a fresco' : 'Knifed by a ruined debtor'); return sh.kind === 'bottega' ? 'The scaffolding gave way.' : 'He was waiting in the alley.'; }
  }
  if (sh.kind === 'bottega') {
    g.shifts += 1;
    if (g.trade) g.trade.skill = Math.min(100, g.trade.skill + 1 + camp.valour);
    const extra = Math.round(P$(s, 2) * (0.5 + camp.valour / 2));
    pay(s, p, extra, 'Work', 'A payment from a patron');
    if (camp.valour >= 4) { g.standing = clamp(g.standing + 3); p.flags.flCommission = 1; }
    checkMaster(s, p);
    return camp.valour >= 4 ? `A patron has asked for you by name. ${money(s, extra)} for the day.` : `The light went, and you washed the brushes. ${money(s, extra)} for the day.`;
  }
  g.deals += 1;
  if (g.trade) g.trade.skill = Math.min(100, g.trade.skill + 1);
  if (camp.valour >= 2) {
    const gain = Math.round(P$(s, 30) * camp.valour * (0.6 + (g.trade?.skill ?? 30) / 100));
    pay(s, p, gain, 'Trade', 'Profit on the day’s business');
    g.standing = clamp(g.standing + (camp.valour >= 3 ? 2 : 1));
    return `The books balance — in your favour. ${money(s, gain)} clear profit.`;
  }
  const loss = P$(s, 25);
  pay(s, p, -loss, 'Trade', 'A bad debt');
  return `A bad debt, and a letter of exchange that came back protested. You lost ${money(s, loss)}.`;
}
SHIFT_HOOKS.bottega = finishWork;
SHIFT_HOOKS.banco = finishWork;

// ------------------------------------------------------------ war (played as situations)
function startCampaign(s: GameState, p: Person): string {
  const g = FS(s);
  const rng = R(s);
  const w = warFor(s)!;
  use(s, 'f_campaign');
  const pick = (deck: string, taken: string[]) => { const pool = deckCards(s, deck).filter((c) => !taken.includes(c.id)); return pool.length ? rng.pick(pool).id : undefined; };
  const decks = ['fl_march', 'fl_battle', 'fl_named', 'fl_after'];
  const cards: string[] = [];
  for (const d of decks) { const id = d === 'fl_named' ? `fl_named.${w.card}` : pick(d, cards); if (id) cards.push(id); }
  const names = shiftNames(s, p);
  names.boss = g.career?.track === 'knights' ? 'the captain of the galley' : 'your captain';
  s.shift = {
    kind: 'guerra', track: careerRank(g)?.id ?? 'soldier', decks, cards, step: 0, score: 0, ok: 0, perf: 0, earned: 0, names, notes: [],
    tier: Math.round(clamp(25 + g.campaigns * 4 + (p.skills.arms ?? 0) / 2 + (g.career?.rank ?? 0) * 5)),
    camp: { id: `${w.id}${s.year}`, name: w.name, where: w.where, days: 0, kind: 'soldier', won: w.won, role: 'soldier', how: 'levy', valour: 0, plunder: 0, ransom: 0 },
  };
  return 'GUERRA';
}
function finishCampaign(s: GameState, p: Person, sh: ActiveShift): string {
  const camp = sh.camp!;
  const g = FS(s);
  const rng = R(s);
  const w = warFor(s);
  const deadly = w?.deadly ?? 1;
  if (camp.fell || p.stats.health <= 0 || (rng.chance(0.035 * deadly) && !survivesAll(s, p))) {
    if (survivesAll(s, p)) p.stats.health = Math.max(15, p.stats.health);
    else { playerDies(s, rng.chance(0.3) ? 'Fever, in camp' : `Killed at ${camp.where}`); return 'Your name is in a muster roll somewhere.'; }
  }
  g.campaigns += 1;
  p.flags.flCampaigns = (p.flags.flCampaigns ?? 0) + 1;
  if (w?.id === 'lepanto') p.flags.flLepanto = 1;
  const lines: string[] = [];
  if (camp.valour >= 4 && rng.chance(0.15)) { p.flags.flChain = 1; ext(p, 'fame', 6); g.standing = clamp(g.standing + 8); lines.push(duchy(s) ? 'The Grand Duke has given you a gold chain and a pension.' : 'The Signoria has given you a gold chain and a purse of florins.'); }
  p.skills.arms = Math.min(100, (p.skills.arms ?? 0) + 3);
  g.standing = clamp(g.standing + Math.min(6, camp.valour * 2));
  const next = FL_TRACKS.army[(g.career?.rank ?? 0) + 1];
  if (g.career?.track === 'army' && next && g.career.rank < 2 && g.standing >= next.standing && rng.chance(0.3 + camp.valour * 0.08)) {
    g.career.rank += 1; g.career.since = s.year; p.trade = occupation(s, p);
    lines.push(`You have been made ${next.title.toLowerCase()}.`);
  }
  log(s, `I came back from ${camp.where}.`, camp.won ? 'good' : 'neutral');
  return ['You came back.', ...lines].join(' ');
}
SHIFT_HOOKS.guerra = finishCampaign;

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

/** Exile from the city — after the rope, if they think you know something. */
function banish(s: GameState, p: Person, why: string, kill: number, yrs: number, rope = false): boolean {
  const g = FS(s);
  const rng = R(s);
  if (rope && tortureOk(s)) {
    stat(p, 'health', -20);
    news(s, 'Arrested, and given six drops of the rope in the Bargello: hoisted by the wrists tied behind your back, and dropped.', 'bad');
    if (p.stats.health <= 0 && !survivesAll(s, p)) { playerDies(s, 'Died under torture in the Bargello'); return true; }
    if (survivesAll(s, p)) p.stats.health = Math.max(15, p.stats.health);
    p.flags.flStrappado = 1;
  }
  if (!survivesAll(s, p) && tortureOk(s) && rng.chance(kill)) { playerDies(s, why); return true; }
  g.home = g.place === EXILE ? CITY : g.place;
  g.exile = yrs; g.oldTrade = g.oldTrade ?? g.trade; delete g.trade; delete g.career;
  g.place = EXILE; p.city = g.place; p.flags.flExiled = 1; p.trade = occupation(s, p);
  news(s, `Banished from Florence for ${yrs} years: you must not come within twenty miles of the walls.`, 'bad');
  return false;
}
function release(s: GameState, p: Person, text: string): void {
  const g = FS(s);
  delete g.exile;
  g.place = g.home && g.home !== EXILE ? g.home : CITY; delete g.home; p.city = g.place;
  if (g.oldTrade) { g.trade = g.oldTrade; delete g.oldTrade; }
  p.trade = occupation(s, p);
  news(s, text, 'big');
}

// ------------------------------------------------------------ the year turns
export function flYear(s: GameState): string[] {
  const p = player(s);
  if (!p.alive) return [];
  const g = FS(s);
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
  if (g.exile) {
    g.exile -= 1;
    if (!g.exile) release(s, p, 'Your exile is over. You came in through the Porta San Gallo and stood a long while looking at the dome.');
  }
  if (g.studyUntil && s.year >= g.studyUntil) {
    delete g.studyUntil; g.learned = true; stat(p, 'smarts', 3);
    news(s, 'Your studies are done: you write Latin like a chancellor.', 'big');
    p.trade = occupation(s, p);
  }
  if (g.career?.track === 'army' && g.career.until && s.year >= g.career.until && g.career.rank < 3 && !warFor(s)) {
    delete g.career; if (g.oldTrade) { g.trade = g.oldTrade; delete g.oldTrade; } p.trade = occupation(s, p);
    news(s, 'Your service is over. You have gone home.', 'neutral');
  }
  if (g.career?.track === 'convent' && g.career.rank === 0 && s.year - g.career.since >= 1) { g.career.rank = 1; g.career.since = s.year; p.trade = occupation(s, p); news(s, 'You have made your vows and taken the black veil.', 'big'); }
  // Napoleon's conscription
  const age = ageOf(s, p);
  if (hist(s) && man(p) && !g.career && !studying(s) && g.place !== EXILE && s.year >= 1808 && s.year <= 1813 && age >= 20 && age <= 26 && rng.chance(0.25)) {
    g.oldTrade = g.trade; delete g.trade; g.career = { track: 'army', rank: 0, since: s.year, until: s.year + 4 }; p.trade = occupation(s, p);
    news(s, 'The French conscription has taken you: a blue coat, a musket, and the road north.', 'big');
  }
  if (rng.chance(0.04)) { g.hard = 1; news(s, rng.pick(['The Arno has flooded the city; there is mud to the first floor in Santa Croce.', 'A bad harvest: bread is dear, and the bakers are guarded.', 'A hard winter: the Arno froze, and the poor are burning their furniture.']), 'bad'); }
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
  const g = FS(s);
  const rng = R(s);
  const h = head(s, p);
  const house = household(s, h);
  const hh = house.reduce((n, x) => n + (ageOf(s, x) < 12 ? 0.4 : 1), 0);
  const notes: string[] = [];
  const pl = hist(s) ? priceLevel(s.year) : 1;
  const lean = hard(s) ? 0.75 : 1;
  const elite = g.cls === 'patrician' || g.cls === 'merchant';
  const veiled = g.career?.track === 'convent' || g.career?.track === 'church';
  let income = 0;
  if (g.exile) notes.push('A year in exile.');
  else {
    if (g.trade && !studying(s) && ageOf(s, p) >= 12 && (!g.career || g.career.track === 'office')) {
      const t = FL_TRADE_BY_ID[g.trade.id]!;
      const earn = Math.round(LIR(t.pay * (0.55 + g.trade.skill / 120) * (useCount(s, 'f_work') ? 1.2 : 1)) * pl * (t.farm ? lean : 1));
      pay(s, h, earn, 'Work', `A year as a ${t.name.toLowerCase()}`); income += earn;
      g.trade.skill = Math.min(100, g.trade.skill + 1);
      checkMaster(s, p);
    }
    const r = careerRank(g);
    if (r && r.pay) { const earn = Math.round(LIR(r.pay) * pl); pay(s, h, earn, 'Work', `As ${rankTitle(s, r)}`); income += earn; }
    else if (!r && !g.trade && !studying(s) && ageOf(s, p) >= 16 && !elite) { const earn = Math.round(LIR(man(p) ? rng.int(80, 110) : rng.int(40, 60)) * pl * lean); pay(s, h, earn, 'Work', man(p) ? 'Day labour' : 'Spinning and washing'); income += earn; }
  }
  if (g.cls === 'patrician' && !veiled) { const r2 = Math.round(LIR(rng.int(1500, 2500)) * pl * (g.exile ? 0.5 : 1)); pay(s, h, r2, 'Property', 'Rents from the family’s farms, and shares in the bank'); income += r2; }
  if (g.cls === 'merchant' && !g.trade && !g.career && !g.exile && ageOf(s, p) >= 16) { const r2 = Math.round(LIR(man(p) ? rng.int(150, 250) : rng.int(60, 90)) * pl); pay(s, h, r2, 'Property', man(p) ? 'Your share of the family business' : 'Your share of the family’s keep'); income += r2; }
  const sp = person(s, h.spouseId);
  if (sp?.alive && ageOf(s, sp) >= 15 && ageOf(s, sp) <= 60 && !g.exile && !(g.cls === 'patrician') && (man(sp) || !elite)) {
    const [lo, hi] = man(sp) ? (g.place === FARM ? [60, 90] : ({ ciompi: [80, 110], artisan: [150, 200], merchant: [600, 900], peasant: [60, 90] } as Record<string, [number, number]>)[g.cls] ?? [80, 110]) : [30, 50];
    const add = Math.round(LIR(rng.int(lo, hi)) * pl); pay(s, h, add, 'Work', `${sp.first}’s ${man(sp) ? 'earnings' : 'spinning and silk-winding'}`); income += add;
  }
  const kids = house.filter((x) => x !== p && ageOf(s, x) >= 12 && ageOf(s, x) < 16).length;
  if (kids && !elite) { const m = Math.round(LIR(25) * pl * kids); pay(s, h, m, 'Work', 'The older children’s earnings'); income += m; }
  const living = g.exile ? Math.round(LIR(30) * pl) : veiled && g.career?.track === 'convent' ? 0 : Math.round(LIR((10 + hh * KEEP_ADULT * (g.place === FARM ? 0.6 : 1)) * pl + (g.cls === 'patrician' ? 800 * pl : g.cls === 'merchant' && man(h) ? 150 * pl : 0)));
  if (living) pay(s, h, -living, 'Living', `Bread, wine, oil, firewood, cloth and rent for ${s.year}${g.cls === 'patrician' ? ', and the palazzo’s servants' : ''}`);
  if (hard(s)) notes.push('A hard year.');
  if (h.cash < 0) notes.push(hist(s) && s.year >= 1496 ? 'We pawned the good linen at the Monte di Pietà.' : 'We pawned the good linen with the Jewish lenders.');
  for (const t of notes) log(s, t, 'neutral');
  return [`${s.year}: ${money(s, income)} came in; ${living ? `the household cost ${money(s, living)}` : 'the convent keeps you'}.`, ...notes].join(' ');
}

function people(s: GameState, p: Person): void {
  const g = FS(s);
  const rng = R(s);
  const y = s.year;
  const h = hist(s);
  const plagueYr = h && ((y >= 1522 && y <= 1523) || (y >= 1527 && y <= 1528) || (y >= 1630 && y <= 1631) || y === 1633);
  const choleraYr = h && (y === 1835 || y === 1855);
  const siege = h && (y === 1529 || y === 1530) && g.place === CITY;
  const plague = plagueYr ? (y >= 1630 ? 2.2 : y >= 1527 ? 2 : 1.6) : choleraYr ? 1.3 : siege ? 1.4 : 1;
  for (const o of Object.values(s.people)) {
    if (!o.alive || o.id === p.id || o.country !== FL_C) continue;
    const a = ageOf(s, o);
    const q = (a < 1 ? 0.18 : a < 5 ? 0.035 : a < 15 ? 0.005 : 0.008 * Math.exp(0.06 * (a - 20))) * plague * (h && y >= 1800 ? 0.85 : 1);
    const fam = p.rels[o.id] && ['parent', 'child', 'spouse', 'sibling'].includes(p.rels[o.id]!.kind);
    if (rng.chance(Math.min(0.6, q)) && !(fam && cheatOn(s, 'protectFamily'))) {
      o.alive = false; o.deathYear = y;
      o.deathCause = plagueYr ? 'Plague' : choleraYr ? 'Cholera' : siege && rng.chance(0.5) ? 'Hunger, in the siege' : a < 5 ? rng.pick(['Smallpox', 'Fever', 'Measles']) : a > 65 ? 'Old age' : rng.pick(['Fever', 'Consumption', 'Pleurisy', 'Dysentery', 'A stroke']);
      if (p.rels[o.id]) news(s, `${fullName(o)} died (${o.deathCause.toLowerCase()}).`, fam ? 'bad' : 'neutral');
      if (fam) stat(p, 'happiness', -12);
      if (fam && p.parents.includes(o.id) && o.cash > 0) { pay(s, p, o.cash, 'Inheritance', `From ${fullName(o)}`); o.cash = 0; }
    }
  }
  const sp = person(s, p.spouseId);
  const mother = p.gender === 'female' ? p : sp?.gender === 'female' ? sp : undefined;
  const father = mother === p ? sp : p;
  if (sp?.alive && mother && father && !g.exile && ageOf(s, mother) >= 15 && ageOf(s, mother) <= 42 && rng.chance(0.25)) {
    const kid = birth(s, { birthYear: y, parents: [father, mother], place: g.place, last: father.last, cls: g.cls, faith: g.faith });
    kid.sig = true; kid.trade = 'Child'; kid.flags.keep = 1;
    relate(s, p, kid, 'child', 'parent', 90, 90);
    relate(s, sp, kid, 'child', 'parent', 90, 90);
    news(s, `${kid.first} was born${g.faith === 'catholic' ? ', and baptised in the Baptistery of San Giovanni, like every Florentine' : ''}.`, 'big');
    if (mother === p && !survivesAll(s, p) && rng.chance(0.012)) { playerDies(s, 'Childbirth'); return; }
  }
  const age = ageOf(s, p);
  applyYearCheats(s, p);
  stat(p, 'health', ((86 - Math.max(0, age - 25) * 0.85) - p.stats.health) * 0.25);
  if (age > 30) stat(p, 'looks', -rng.float(0, 1.1));
  if (siege && y === 1530 && g.career?.track !== 'army') stat(p, 'health', -15);
  const q = (age < 1 ? 0.1 : age < 5 ? 0.022 : age < 15 ? 0.004 : 0.007 * Math.exp(0.06 * (age - 20))) * clamp(Math.exp((60 - p.stats.health) / 25), 0.4, 6) * Math.min(plague, 2);
  if (!survivesAll(s, p) && (p.stats.health <= 0 || rng.chance(Math.min(0.6, q)))) { playerDies(s, plagueYr ? 'Plague' : choleraYr ? 'Cholera' : age > 65 ? 'Old age' : rng.pick(['Fever', 'Consumption', 'Pleurisy', 'A stroke'])); return; }
  if (survivesAll(s, p) && p.stats.health <= 0) p.stats.health = 1;
}

function chronicle(s: GameState, p: Person): void {
  const g = FS(s);
  if (!hist(s)) return;
  const rng = R(s);
  const loseOffice = () => { if (g.career?.track === 'office' || g.career?.track === 'chancery') { delete g.career; p.trade = occupation(s, p); news(s, 'You have lost your post.', 'bad'); } };
  for (const c of FL_CHRONICLE) {
    if (c.y !== s.year || g.seen.includes(c.id)) continue;
    g.seen.push(c.id);
    news(s, c.text, c.tone);
    if (g.exile) continue;
    switch (c.fx) {
      case 'medici_out':
        if (g.faction === 'palleschi') { g.standing = clamp(g.standing - 10); loseOffice(); if (rng.chance(0.2)) { if (banish(s, p, 'Killed by the crowd as a friend of the Medici', 0.03, rng.int(2, 4))) return; } }
        break;
      case 'friar':
        if (g.faction === 'piagnoni') { g.standing = clamp(g.standing - 10); loseOffice(); if (rng.chance(0.15)) { if (banish(s, p, 'Killed in the riot at San Marco', 0.03, rng.int(2, 3))) return; } }
        else if (g.faction === 'arrabbiati') g.standing = clamp(g.standing + 5);
        break;
      case 'medici_back':
        if (g.faction === 'palleschi') {
          g.standing = clamp(g.standing + 15);
          const next = g.career ? FL_TRACKS[g.career.track][g.career.rank + 1] : undefined;
          if (g.career?.track === 'office' && next) { g.career.rank += 1; g.career.since = s.year; p.trade = occupation(s, p); news(s, `The Medici remember their friends: you are ${rankTitle(s, next)} now.`, 'big'); }
          else news(s, 'The Medici remember their friends.', 'big');
        } else if (g.career?.track === 'office' || g.career?.track === 'chancery') {
          loseOffice();
          if (rng.chance(0.3)) { if (banish(s, p, 'Died under torture in the Bargello', 0.02, rng.int(1, 2), true)) return; }
        }
        break;
      case 'medici_out2':
        if (g.faction === 'palleschi') { g.standing = clamp(g.standing - 10); loseOffice(); if (rng.chance(0.15)) { if (banish(s, p, 'Killed by the crowd as a friend of the Medici', 0.03, rng.int(2, 3))) return; } }
        break;
      case 'siege': if (g.place === CITY) g.hard = Math.max(g.hard ?? 0, 2); break;
      case 'medici_back2':
        if (g.place === CITY) { p.flags.flSiege = 1; news(s, 'You lived through the siege.', 'big'); }
        if (g.faction === 'piagnoni' || g.faction === 'arrabbiati') { g.standing = clamp(g.standing - 15); loseOffice(); if (rng.chance(0.35)) { if (banish(s, p, 'Beheaded in the Bargello after the siege', 0.06, rng.int(3, 6), true)) return; } }
        else if (g.faction === 'palleschi') g.standing = clamp(g.standing + 10);
        break;
      case 'duchy': if (g.career?.track === 'office') { p.trade = occupation(s, p); news(s, 'Your council seat is now in the Duke’s Council of Two Hundred.', 'neutral'); } break;
      case 'cosimo': if (g.faction) { delete g.faction; news(s, 'The parties are finished. There is only the Duke.', 'neutral'); } break;
      case 'ghetto': if (g.faith === 'jewish' && g.place === CITY) { stat(p, 'happiness', -8); news(s, 'You have had to move into the ghetto: two crowded streets behind gates locked at sundown, and rents set by Christian landlords.', 'bad'); } break;
      case 'livorno': if (g.faith === 'jewish') news(s, 'Livorno would take you — without a ghetto or a badge.', 'neutral'); break;
      case 'italy': if (g.faith === 'jewish') { stat(p, 'happiness', 6); news(s, 'You are a citizen of Italy, with every right of every other.', 'big'); } break;
      default: break;
    }
  }
}

function rollAlt(s: GameState): void {
  const g = FS(s);
  const rng = R(s);
  g.altWar ??= {};
  if (rng.chance(0.06)) g.altWar[s.year] = rng.pick(['Siena', 'Pisa', 'Milan', 'the Pope', 'the French']);
  for (const k of Object.keys(g.altWar)) if (Number(k) < s.year - 3) delete g.altWar[Number(k)];
}

/** Plain numbers for the screen. */
export function flView(s: GameState) {
  const g = FS(s);
  const p = player(s);
  const w = warFor(s);
  const r = careerRank(g);
  return {
    year: yearLabel(s.year), ruler: rulerOf(s.year), cls: FL_CLASS_NAME[g.cls], faith: FL_FAITH_NAME[g.faith], place: placeName(s, g),
    learned: !!g.learned, studying: g.studyUntil, exile: g.exile, faction: g.faction ? FACTION_NAME[g.faction].split(',')[0] : undefined,
    standing: Math.round(g.standing), trade: g.trade ? { ...g.trade, name: FL_TRADE_BY_ID[g.trade.id]!.name } : undefined,
    career: r ? rankTitle(s, r) : undefined, war: w ? { name: w.name, where: w.where } : undefined, hard: hard(s), vote: !canVote(s, p) && (s.year === 1860 || ELECTIONS.includes(s.year)) && hist(s),
    campaigns: g.campaigns, shifts: g.shifts, deals: g.deals, news: g.news, purse: purse(s, p),
  };
}

export function flHeir(s: GameState, h: Person): void {
  const g = FS(s);
  delete g.career; delete g.studyUntil; delete g.oldTrade; delete g.faction;
  if (g.exile || g.place === EXILE) { delete g.exile; g.place = g.home && g.home !== EXILE ? g.home : CITY; h.city = g.place; }
  delete g.home;
  if (g.trade && FL_TRADE_BY_ID[g.trade.id]!.who === 'men' && !man(h)) delete g.trade;
  if (g.trade && FL_TRADE_BY_ID[g.trade.id]!.who === 'women' && man(h)) delete g.trade;
  if (g.trade && FL_TRADE_BY_ID[g.trade.id]!.learned) delete g.trade;
  delete g.learned;
  g.campaigns = 0; g.deals = 0; g.shifts = 0; g.votes = 0;
  g.standing = Math.round(g.standing * 0.7);
  h.trade = occupation(s, h);
}
ERA_HOOKS.flHeir = flHeir;
