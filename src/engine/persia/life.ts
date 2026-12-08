// Safavid Isfahan: a life from 1598, lived a year at a time, from the new capital
// of Shah Abbas through the Afghan siege, Nader Shah, the Zand and the Qajars, the
// wars with Russia, the Bab, the tobacco boycott and the Constitutional
// Revolution, to the end of the Qajars in 1925. Train at the zurkhaneh and send
// silk caravans to Aleppo (both played as situations); go to war (played as
// situations); serve in the divan, rise among the ulama, ride with the Qizilbash.
// The rules of the time apply: non-Muslims paid the jizya and, under the purity
// laws, could not sell food to Muslims; Muslims could not make wine; women of
// good family kept to the andarun; the Jews were forced to convert in 1656–61;
// the Armenians lived in New Julfa. Deterministic: R(s) only.
import type { GameState, Person, Gender, ActiveShift } from '../types.js';
import type { PrState } from './prtypes.js';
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
  TMN, PR_START, PR_C, CITY, JULFA, VILLAGE, PORT, TEHRAN, PR_CLASS_NAME, PR_FAITH_NAME, muslim, rulerOf, PR_CHRONICLE, prWarIn, PR_TRADES, PR_TRADE_BY_ID,
  PR_TRACKS, priceLevel, KEEP_ADULT, MADRASA, JIZYA,
  type PrClass, type PrFaith, type PrWar, type PrRank,
} from '../../content/persia.js';

export function PS(s: GameState): PrState { if (!s.per) throw new Error('Not a Persia game'); return s.per; }
export const yearLabel = (y: number): string => `${y}`;
const man = (p: Person) => p.gender === 'male';
const hist = (s: GameState) => PS(s).history === 'historical';
export function careerRank(g: PrState): PrRank | undefined { return g.career ? PR_TRACKS[g.career.track][g.career.rank] : undefined; }
const inTown = (g: PrState) => g.place === CITY || g.place === JULFA || g.place === TEHRAN || g.place === PORT;
const isfahan = (g: PrState) => g.place === CITY || g.place === JULFA;
/** Where the Shah keeps court: Isfahan until Nader; nowhere settled until the Qajars; then Tehran. */
export function courtCity(s: GameState): string | undefined { if (!hist(s)) return CITY; return s.year < 1736 ? CITY : s.year >= 1786 ? TEHRAN : undefined; }
const jizyaYear = (s: GameState) => !(hist(s) && s.year >= 1882);
const maidanYears = (s: GameState) => !hist(s) || s.year < 1722;

const NAMES: Record<string, { male: readonly string[]; female: readonly string[]; last: readonly string[] }> = {
  shia: { male: ['Abbas', 'Hasan', 'Husayn', 'Ali', 'Mohammad', 'Reza', 'Mahdi', 'Qasem', 'Esmail', 'Jafar', 'Karim', 'Rostam', 'Bahram', 'Kamran'], female: ['Fatemeh', 'Zahra', 'Maryam', 'Khadijeh', 'Zeynab', 'Masumeh', 'Roqayyeh', 'Shirin', 'Parisa', 'Golnar', 'Mahin', 'Tahereh'], last: ['Esfahani', 'Tabrizi', 'Shirazi', 'Kashani', 'Qazvini', 'Mashhadi', 'Yazdi', 'Kermani', 'Hamadani', 'Ardabili'] },
  noble: { male: [], female: [], last: ['Shamlu', 'Ustajlu', 'Afshar', 'Qajar', 'Rumlu', 'Takkalu', 'Zul-Qadr'] },
  cleric: { male: [], female: [], last: ['Majlisi', 'Tabatabai', 'Musavi', 'Hosseini', 'Amili', 'Khatunabadi'] },
  armenian: { male: ['Hovhannes', 'Khachatur', 'Sarkis', 'Grigor', 'Avetik', 'Petros', 'Gaspar', 'Mkrtich'], female: ['Anahit', 'Mariam', 'Shushan', 'Gohar', 'Nvard', 'Takuhi', 'Hripsime'], last: ['Shahrimanian', 'Velijanian', 'Khojamalian', 'Mirmanian', 'Gharibian', 'Aghazarian'] },
  jewish: { male: ['Yaqub', 'Yusef', 'Musa', 'Eshaq', 'Ebrahim', 'Davud', 'Soleyman', 'Elyahu'], female: ['Esther', 'Miriam', 'Shoshan', 'Tavus', 'Hanna', 'Khanum', 'Sarah'], last: ['Lavian', 'Hakimian', 'Kohan', 'Levi', 'Kashani', 'Hamadani'] },
  zoroastrian: { male: ['Ardeshir', 'Rostam', 'Bahram', 'Jamshid', 'Khosrow', 'Mehraban', 'Goshtasb'], female: ['Banu', 'Pari', 'Mahrokh', 'Gohar', 'Firuzeh', 'Morvarid'], last: ['Yazdani', 'Kermani', 'Mehr', 'Jamshidi', 'Ardeshiri'] },
};
const namesOf = (f: PrFaith) => NAMES[f === 'babi' ? 'shia' : f]!;
const lastOf = (cls: PrClass, f: PrFaith) => (f === 'shia' && cls === 'noble' ? NAMES.noble!.last : f === 'shia' && cls === 'cleric' ? NAMES.cleric!.last : namesOf(f).last);
function birth(s: GameState, o: { birthYear: number; gender?: Gender; parents?: Person[]; place: string; first?: string; last?: string; cls: PrClass; faith: PrFaith }): Person {
  const x = makePerson(s, { birthYear: o.birthYear, country: PR_C, city: o.place, wealthClass: 1, ...(o.parents ? { parents: o.parents } : {}), ...(o.gender ? { gender: o.gender } : {}), ...(o.first ? { first: o.first } : {}) });
  const given = namesOf(o.faith);
  if (!o.first) { const taken = takenNames(s, o.parents ?? []); const pool = (x.gender === 'male' ? given.male : given.female).filter((n) => !taken.has(n)); x.first = R(s).pick(pool.length ? pool : x.gender === 'male' ? given.male : given.female); }
  x.last = o.last ?? R(s).pick(lastOf(o.cls, o.faith));
  if (!o.parents?.length) { const rng = R(s); x.look.skin = o.faith === 'armenian' ? rng.int(0, 2) : rng.int(1, 4); x.look.hairColor = rng.pick([0, 0, 0, 1]); x.look.eyes = rng.pick([0, 0, 4, 4, 2]); }
  return x;
}
function distinct(s: GameState, x: Person, me: Person): void {
  if (x.first !== me.first) return;
  const g = NAMES.shia!;
  x.first = R(s).pick((x.gender === 'male' ? g.male : g.female).filter((n) => n !== me.first));
}

// ------------------------------------------------------------ a new life
export interface PrStart { seed?: number; first?: string; gender?: Gender; cls?: PrClass; faith?: PrFaith; start?: 'born' | 'youth' | 'adult'; history?: 'historical' | 'alternate' }
const START: Record<PrClass, { cash: number; standing: number; trade?: string; father: string }> = {
  peasant: { cash: 5, standing: 10, trade: 'farmer', father: 'Sharecropper' },
  artisan: { cash: 15, standing: 15, trade: 'coppersmith', father: 'Coppersmith' },
  merchant: { cash: 300, standing: 30, trade: 'merchant', father: 'Merchant' },
  cleric: { cash: 60, standing: 35, father: 'Mullah' },
  noble: { cash: 2000, standing: 55, father: 'Captain of a hundred' },
};

export function newPrGame(o: PrStart = {}): GameState {
  const seed = (o.seed ?? Math.floor(Math.random() * 2 ** 31)) >>> 0;
  const s = emptyState(seed, PR_START);
  s.era = 'persia';
  const rng = R(s);
  const faith: PrFaith = o.faith === 'armenian' || o.faith === 'jewish' || o.faith === 'zoroastrian' ? o.faith : 'shia';
  const cls: PrClass = faith !== 'shia' && (o.cls === 'cleric' || o.cls === 'noble') ? (faith === 'zoroastrian' ? 'peasant' : 'merchant') : o.cls ?? 'artisan';
  const st = START[cls];
  const place = cls === 'peasant' ? VILLAGE : CITY;
  const myAge = o.start === 'born' ? 0 : o.start === 'adult' ? 20 : 16;
  const fam = rng.pick(lastOf(cls, faith));
  const father = birth(s, { birthYear: PR_START - myAge - rng.int(22, 36), gender: 'male', place, last: fam, cls, faith });
  const mother = birth(s, { birthYear: PR_START - myAge - rng.int(16, 25), gender: 'female', place, last: fam, cls, faith });
  relate(s, father, mother, 'spouse', 'spouse', rng.int(40, 75)); father.spouseId = mother.id; mother.spouseId = father.id;
  const me = birth(s, { birthYear: PR_START - myAge, parents: [father, mother], place, last: fam, cls, faith, ...(o.gender ? { gender: o.gender } : {}), ...(o.first ? { first: o.first } : {}) });
  s.playerId = me.id; me.wasPlayer = true; me.sig = true;
  relate(s, me, father, 'parent', 'child', 70, 80);
  relate(s, me, mother, 'parent', 'child', 80, 85);
  for (let i = 0; i < rng.int(1, 4); i++) {
    const sb = birth(s, { birthYear: Math.max(mother.birthYear + 15, PR_START - rng.int(Math.max(0, myAge - 8), myAge + 8)), parents: [father, mother], place, last: fam, cls, faith });
    if (ageOf(s, sb) < 0) continue;
    relate(s, me, sb, 'sibling', 'sibling', rng.int(45, 80)); sb.sig = true; sb.flags.keep = 1;
  }
  for (const x of [father, mother]) { x.sig = true; x.flags.keep = 1; }
  const tradeStart = faith === 'armenian' && cls === 'merchant' ? 'silkmerchant' : faith === 'jewish' && cls === 'artisan' ? 'goldsmith' : st.trade;
  father.trade = tradeStart ? PR_TRADE_BY_ID[tradeStart]!.name : st.father;
  mother.trade = cls === 'peasant' ? 'Sharecropper' : cls === 'artisan' ? 'Carpet weaver' : 'Keeping the andarun';
  const patron = birth(s, { birthYear: PR_START - rng.int(40, 58), gender: 'male', place, cls: cls === 'peasant' ? 'noble' : cls, faith: cls === 'peasant' ? 'shia' : faith });
  patron.trade = cls === 'peasant' ? 'The landlord' : cls === 'noble' ? 'A great khan of your tribe' : cls === 'cleric' ? 'A mujtahid of the great mosque' : faith === 'armenian' ? 'The kalantar of New Julfa' : faith === 'jewish' ? 'The head of the Jewish quarter' : cls === 'merchant' ? 'The malik al-tujjar, the chief of the merchants' : 'The master of your guild';
  distinct(s, patron, me);
  patron.sig = true; patron.flags.keep = 1; patron.cash = TMN(1000);
  relate(s, me, patron, 'boss', 'coworker', 40, 35);
  for (let i = 0; i < 5; i++) {
    const n = birth(s, { birthYear: PR_START - myAge - rng.int(-4, 10), place, cls: cls === 'noble' || cls === 'cleric' ? 'artisan' : cls, faith: rng.chance(0.8) ? faith : 'shia' });
    distinct(s, n, me);
    n.trade = ageOf(s, n) < 12 ? 'Child' : rng.pick(cls === 'peasant' ? ['Sharecropper', 'Sharecropper', 'Carpet weaver'] : ['Coppersmith', 'Porter', 'Silk weaver', 'Tile-maker', 'Baker', 'Mason']);
    n.sig = true; n.flags.keep = 1;
    if (myAge >= 6) relate(s, me, n, 'friend', 'friend', rng.int(35, 65));
  }
  let tradeId = tradeStart;
  if (tradeId && !man(me) && PR_TRADE_BY_ID[tradeId]!.who === 'men') tradeId = cls === 'artisan' ? 'carpet' : undefined;
  s.per = {
    cls, faith, history: o.history ?? 'historical', place, standing: st.standing, zur: 0, campaigns: 0, caravans: 0, seen: [], news: [],
    ...(tradeId && myAge >= 14 ? { trade: { id: tradeId, skill: 30, since: PR_START } } : {}),
    ...(cls === 'cleric' && myAge >= 16 && man(me) ? { learned: true } : {}),
  };
  if (myAge >= 16) me.cash = TMN(st.cash); else father.cash = TMN(st.cash);
  me.trade = occupation(s, me);
  log(s, `I was ${myAge ? `born ${myAge} years ago` : 'born'} ${place === VILLAGE ? 'in a village on the Zayandeh river, outside Isfahan' : 'in Isfahan'}, to a ${PR_FAITH_NAME[faith]} family. ${PR_CLASS_NAME[cls]}.`, 'big');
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
function news(s: GameState, t: string, tone: 'good' | 'bad' | 'neutral' | 'big' = 'neutral'): void { log(s, t, tone); PS(s).news.push(t); }
const P$ = (s: GameState, n: number) => Math.round(TMN(n) * (hist(s) ? priceLevel(s.year) : 1));
const studying = (s: GameState) => (PS(s).studyUntil ?? 0) > s.year;
const elite = (g: PrState) => g.cls === 'noble' || g.cls === 'cleric' || g.cls === 'merchant';
export function placeName(_s: GameState, g: PrState): string { return g.place; }
export function zurTitle(z: number): string | undefined { return z >= 25 ? 'Champion of Iran' : z >= 10 ? 'Pahlavan' : z > 0 ? 'Wrestler of the zurkhaneh' : undefined; }
export function faithName(s: GameState, f: PrFaith): string { return f === 'babi' && hist(s) && s.year >= 1863 ? 'Baha’i' : PR_FAITH_NAME[f]; }
export function occupation(s: GameState, p: Person): string {
  const g = PS(s);
  const age = ageOf(s, p);
  if (age < 6) return 'Child';
  if (age < 12) return 'At the maktab';
  if (studying(s)) return 'Student at a madrasa';
  const r = careerRank(g);
  if (r) return g.mojahed ? 'Constitutionalist fighter' : r.title;
  if (g.trade) return PR_TRADE_BY_ID[g.trade.id]!.name;
  if (g.cls === 'noble') return man(p) ? 'A young khan' : 'A lady of the andarun';
  if (g.cls === 'cleric' && man(p)) return 'A young sayyid';
  if (!man(p) && elite(g)) return 'Keeping the andarun';
  return 'Day labourer';
}
export function warFor(s: GameState, y = s.year): PrWar | undefined {
  const g = PS(s);
  const side = g.mojahed ? 'mojahed' : 'shah';
  if (g.history === 'historical') return prWarIn(y, side);
  const c = g.altWar?.[y];
  return c && side === 'shah' ? { id: `alt${y}`, from: y, to: y, name: `War with ${c}`, where: c, card: 'alt', won: true, side } : undefined;
}
const hard = (s: GameState) => (PS(s).hard ?? 0) > 0;

// ------------------------------------------------------------ actions
export interface PrAction { id: string; label: string; group: string; locked?: string; hint?: string }
export function prActions(s: GameState, p: Person): PrAction[] {
  const out: PrAction[] = [];
  const add = (id: string, label: string, group: string, locked?: string, hint?: string) => out.push({ id, label, group, ...(locked ? { locked } : {}), ...(hint ? { hint } : {}) });
  if (!p.alive) return out;
  const g = PS(s);
  const age = ageOf(s, p);
  const y = s.year;
  if (s.shift?.kind === 'zurkhaneh' || s.shift?.kind === 'abrisham' || s.shift?.kind === 'jang') { add('p_continue', s.shift.kind === 'zurkhaneh' ? 'Back to the pit' : s.shift.kind === 'abrisham' ? 'Back to the caravan' : 'Back to the war', 'Now'); return out; }
  const once = (k: string, n = 1) => (useCount(s, k) >= n ? 'Done this year.' : undefined);
  const cash = purse(s, p);
  const W = 'Work';
  if (age < 6) add('p_play', 'Play in the courtyard', W, once('p_play', 2));
  else if (age < 12) {
    add('p_school', g.faith === 'armenian' ? 'Go to the church school' : g.faith === 'jewish' ? 'Go to the synagogue school' : g.faith === 'zoroastrian' ? 'Learn the prayers from the mobed' : 'Go to the maktab', W, once('p_school'), muslim(g.faith) ? 'The Qur’an, the alphabet, and Saadi’s Gulistan.' : undefined);
    add('p_chores', g.place === VILLAGE ? 'Mind the sheep and the melon patch' : 'Fetch water from the cistern and run errands in the bazaar', W, once('p_chores'));
  } else if (studying(s)) {
    add('p_study', 'Arabic, logic, law and the traditions', W, once('p_study'), `Until ${g.studyUntil}.`);
  } else {
    if (g.trade && !g.career) {
      const t = PR_TRADE_BY_ID[g.trade.id]!;
      add('p_work', `Work every hour as a ${t.name.toLowerCase()} (skill ${Math.round(g.trade.skill)})`, W, once('p_work'), 'More money and skill, at a cost to your health.');
      if (t.kind === 'abrisham') add('p_caravan', g.place === PORT ? 'Send a cargo up to Isfahan' : 'Send a silk caravan to Aleppo', W, once('p_caravan'), `Caravans: ${g.caravans}.`);
      add('p_quit', 'Give up your work', W);
    } else if (!g.career) {
      for (const t of PR_TRADES) {
        const lock = t.port && g.place !== PORT ? 'Only in Bandar Abbas.' : t.village && g.place !== VILLAGE ? 'Only in the village.' : !t.village && g.place === VILLAGE && t.id !== 'carpet' ? 'You must go to the city for that.'
          : t.who === 'men' && !man(p) ? (elite(g) ? 'A woman of your family does not leave the andarun.' : 'Men’s work, in these years.') : t.who === 'women' && man(p) ? 'Women’s work, in these years.'
          : t.food && !muslim(g.faith) ? 'Under the purity laws, a non-Muslim may not sell food to Muslims.' : t.noMuslim && muslim(g.faith) ? 'Wine is forbidden to a Muslim.' : t.faith && !t.faith.includes(g.faith) ? (t.faith[0] === 'armenian' ? 'The silk trade belongs to the Armenians of New Julfa.' : 'Not for your faith.')
          : t.learned && !g.learned ? 'You need letters.' : t.min && p.stats.smarts < t.min ? `Needs smarts ${t.min}.` : t.from && hist(s) && y < t.from ? `Not until ${t.from}.` : t.until && hist(s) && y >= t.until ? 'The royal library is gone.' : undefined;
        add(`p_trade:${t.id}`, `Take up work: ${t.name.toLowerCase()}`, 'Find work', lock, t.desc);
      }
    }
    if (!g.learned && age >= 12 && age <= 26 && g.place !== VILLAGE) add('p_madrasa', `${!man(p) ? 'Study with a tutor at home' : muslim(g.faith) ? 'Study at a madrasa' : g.faith === 'armenian' ? 'Study at the monastery of the Holy Saviour' : 'Study with a learned man'} (${money(s, P$(s, MADRASA))})`, W, !man(p) && !elite(g) ? 'Only the daughters of great families were taught.' : p.stats.smarts < 45 ? 'Needs smarts 45.' : cash < P$(s, MADRASA) ? `You need ${money(s, P$(s, MADRASA))}.` : undefined, man(p) && muslim(g.faith) ? 'Three years at the Chahar Bagh madrasa: Arabic, logic, jurisprudence and the traditions of the Imams.' : 'Three years of letters.');
  }
  // --- the zurkhaneh
  if (man(p) && age >= 14 && age <= 45 && inTown(g)) add('p_zurkhaneh', 'Train at the zurkhaneh', 'The zurkhaneh', once('p_zurkhaneh'), `The house of strength: clubs, the drum, the Shahnameh, and wrestling in the pit. ${zurTitle(g.zur) ? `You are a ${zurTitle(g.zur)!.toLowerCase()}.` : ''}`);
  // --- moving
  const G = 'Moving';
  if (age >= 16) {
    if (g.place === VILLAGE) add('p_tocity', 'Move to Isfahan', G, once('p_moveyear'));
    if (isfahan(g) && g.cls === 'peasant') add('p_tovillage', 'Go back to the village', G, once('p_moveyear'));
    if (g.place === CITY && (!hist(s) || y >= 1605)) add('p_tojulfa', 'Move across the river to New Julfa', G, once('p_moveyear') ?? (g.faith !== 'armenian' ? 'New Julfa is for the Armenians.' : undefined));
    if (g.place === JULFA) add('p_tocity', 'Move to the city across the river', G, once('p_moveyear'));
    if (g.place !== PORT) add('p_toport', 'Go down to Bandar Abbas', G, once('p_moveyear') ?? (hist(s) && y < 1622 ? 'The Portuguese hold Hormuz.' : g.career ? 'Not while you hold a post.' : undefined), 'The Gulf port: heat, fever, and the trade of the Indies.');
    if (g.place !== TEHRAN && hist(s) && y >= 1786) add('p_totehran', 'Move to Tehran, the Qajar capital', G, once('p_moveyear'));
    if (g.place === PORT || g.place === TEHRAN) add('p_home', 'Go home to Isfahan', G, once('p_moveyear'));
  }
  // --- the court
  const C2 = 'The court';
  const court = courtCity(s);
  if (court && g.place === court && age >= 14) {
    add('p_audience', maidanYears(s) ? 'Watch the Shah from the crowd below the Ali Qapu' : 'Stand in the crowd at the Shah’s salaam', C2, once('p_audience'));
    if (maidanYears(s) && man(p)) add('p_polo', 'Play polo before the Shah in the Maidan', C2, once('p_polo') ?? (g.cls !== 'noble' && !(g.career?.track === 'army' && g.career.rank >= 2) ? 'Only khans and officers play before the Shah.' : undefined), 'The stone goalposts are still at each end of the square.');
    add('p_pishkesh', `Present a gift to a great man (${money(s, P$(s, 2))})`, C2, once('p_pishkesh') ?? (cash < P$(s, 2) ? `You need ${money(s, P$(s, 2))}.` : undefined), 'Nothing is done without a pishkesh.');
  }
  // --- revolution
  if (hist(s) && (y === 1906 || y === 1909) && man(p) && age >= 30 && inTown(g)) add('p_majlis', 'Stand for the Majlis', 'The constitution', once('p_majlis') ?? (g.standing < 40 ? 'You need standing 40.' : undefined), 'Deputies are chosen by the princes, the ulama, the merchants, the landowners and the guilds — and one each for the Armenians, the Jews and the Zoroastrians.');
  if (hist(s) && y >= 1908 && y <= 1909 && man(p) && age >= 16 && age <= 50 && !g.career) add('p_mojahed', 'Join the constitutionalist fighters', 'The constitution', undefined, 'A rifle, a bandolier, and the barricades of Tabriz.');
  // --- careers
  const C = 'Careers';
  const r = careerRank(g);
  if (g.career && r) {
    const t = g.career.track;
    const next = PR_TRACKS[t][g.career.rank + 1];
    if (next && (t !== 'army' || g.career.rank >= 2) && !g.mojahed) add('p_promote', `Seek promotion: ${next.title}`, C, once('p_promote') ?? (g.standing < next.standing ? `You need standing ${next.standing}.` : next.smarts && p.stats.smarts < next.smarts ? `Needs smarts ${next.smarts}.` : undefined));
    add('p_leavecareer', t === 'army' ? 'Leave the army' : 'Give up your post', C, t === 'army' && g.career.until && g.career.until > y ? `You serve until ${g.career.until}.` : t === 'army' && warFor(s) ? 'Not in wartime.' : undefined);
  } else if (age >= 16 && g.place !== VILLAGE) {
    add('p_army', 'Enlist as a musketeer', C, !man(p) ? 'Women did not serve.' : !muslim(g.faith) ? 'Not for a non-Muslim — unless you convert.' : age > 40 ? 'Too old.' : undefined, 'A matchlock, a red cap, and pay from the royal treasury — when it comes.');
    if (g.cls === 'noble') add('p_qizilbash', 'Ride with your tribe’s horsemen', C, !man(p) ? 'Women did not ride to war.' : age > 35 ? 'Too old.' : undefined, 'A captaincy of a hundred, as a khan’s son.');
    add('p_divan', 'Enter the divan as a scribe', C, !man(p) ? 'Women held no office.' : !muslim(g.faith) ? 'Not for a non-Muslim.' : !g.learned ? 'You need letters.' : p.stats.smarts < 45 ? 'Needs smarts 45.' : undefined, 'Firmans, accounts and petitions in Persian, in the royal chancery.');
    add('p_ulama', 'Wear the turban of the ulama', C, !man(p) ? 'Women did not join the ulama.' : g.faith !== 'shia' ? 'Only Shia scholars.' : !g.learned ? 'You must study at a madrasa first.' : p.stats.smarts < 50 ? 'Needs smarts 50.' : undefined, 'Teaching, judging and leading prayer — and the power of the fatwa.');
  }
  const w = warFor(s);
  if (g.career?.track === 'army' && w) add('p_campaign', `Go to war: ${w.where}`, 'War', useCount(s, 'p_campaign') ? 'You have been in action this year.' : undefined);
  else if (g.career?.track === 'army') add('p_drill', 'Musket drill and riding', 'War', once('p_drill'));
  // --- faith
  const F = 'Faith';
  add('p_pray', g.faith === 'armenian' ? 'Go to Vank cathedral' : g.faith === 'jewish' ? 'Go to the synagogue' : g.faith === 'zoroastrian' ? 'Pray before the fire' : g.faith === 'babi' ? 'Meet the believers in secret' : 'Go to Friday prayers', F, once('p_pray'));
  if (!muslim(g.faith) && g.faith !== 'babi' && age >= 14) add('p_convert', 'Convert to Islam', F, undefined, 'A convert inherits from Christian, Jewish or Zoroastrian relatives ahead of them — and the purity laws no longer apply to you.');
  if (hist(s) && y >= 1844 && y <= 1866 && g.faith === 'shia' && age >= 14) add('p_babi', 'Join the followers of the Bab', F, once('p_babi'), 'A new revelation, a new law, and a new age — and the ulama call it heresy.');
  // --- the town
  const T = 'The town';
  if (g.place === VILLAGE) {
    add('p_qanat', 'Help clean the qanat', T, once('p_qanat'), 'The underground channel that brings the village its water from the mountains.');
  } else {
    if (man(p) && age >= 14) add('p_coffee', 'Listen to the Shahnameh in a coffeehouse', T, once('p_coffee'), 'A storyteller acting out Rostam and Sohrab, with a stick for a sword.');
    add('p_hammam', 'Go to the hammam', T, once('p_hammam'));
    add('p_bazaar', g.place === PORT ? 'Walk along the waterfront' : g.place === TEHRAN ? 'Walk in the Tehran bazaar' : 'Walk through the Grand Bazaar', T, once('p_bazaar'));
    if (isfahan(g) && (!hist(s) || y >= 1602)) add('p_bridge', 'Walk on the bridge of thirty-three arches at dusk', T, once('p_bridge'));
    if (g.faith === 'shia') add('p_muharram', 'Mourn Imam Husayn in Muharram', T, once('p_muharram'), hist(s) && y >= 1750 ? 'The ta’zieh: the passion play of Karbala, in a tent in the square.' : 'Processions of mourners beating their chests, and the story of Karbala.');
  }
  // --- home
  const H = 'Home & family';
  if (age >= 15 && !p.spouseId) add('p_marry', 'Let the families arrange a match', H, once('p_marry'));
  return out;
}

export function prAct(s: GameState, p: Person, id: string): string {
  const a = prActions(s, p).find((x) => x.id === id);
  if (!a) return 'Not now.';
  if (a.locked) return a.locked;
  const g = PS(s);
  const rng = R(s);
  const [verb, arg] = id.split(':');
  switch (verb) {
    case 'p_continue': return 'CONTINUE';
    case 'p_play': use(s, 'p_play'); stat(p, 'happiness', 3); return rng.pick(['You played knucklebones in the dust.', 'You chased pigeons off the dovecote.', 'You watched the camels come into the caravanserai.']);
    case 'p_school': use(s, 'p_school'); stat(p, 'smarts', 3); return 'Lines chanted after the teacher, and the stick for the slow.';
    case 'p_chores': use(s, 'p_chores'); ext(p, 'fitness', 2); return g.place === VILLAGE ? 'The sheep up the hill, and the melons watered.' : 'Water from the cistern, and bread from the baker.';
    case 'p_study': use(s, 'p_study'); stat(p, 'smarts', 4); return rng.pick(['Arabic grammar until midnight.', 'A disputation on the law of inheritance in the madrasa courtyard.', 'The traditions of the Twelve Imams, copied and learned by heart.']);
    case 'p_trade': { const t = PR_TRADE_BY_ID[arg!]!; g.trade = { id: t.id, skill: 15, since: s.year }; p.trade = t.name; return `You have taken up work: ${t.name.toLowerCase()}. ${t.desc}`; }
    case 'p_work': use(s, 'p_work'); stat(p, 'health', -3); g.trade!.skill = Math.min(100, g.trade!.skill + 4); return 'From the dawn call to prayer to the lamps.';
    case 'p_quit': delete g.trade; p.trade = occupation(s, p); return 'You have given it up.';
    case 'p_caravan': use(s, 'p_caravan'); return startShift(s, p, 'abrisham');
    case 'p_zurkhaneh': use(s, 'p_zurkhaneh'); return startShift(s, p, 'zurkhaneh');
    case 'p_madrasa': spend(s, p, P$(s, MADRASA), 'Fees and books'); g.studyUntil = s.year + 3; delete g.trade; p.trade = occupation(s, p); return !man(p) ? 'A learned woman comes to the andarun to teach you Hafez and the Qur’an.' : muslim(g.faith) ? 'A cell in the madrasa on the Chahar Bagh, a stipend of bread, and a master who knew Mulla Sadra.' : 'You have begun your studies.';
    case 'p_tocity': use(s, 'p_moveyear'); g.place = CITY; p.city = g.place; if (g.trade?.id === 'farmer') delete g.trade; p.trade = occupation(s, p); return 'Isfahan: the blue domes, the bazaar a mile long under its vaults, and a room in a lane behind it.';
    case 'p_tovillage': use(s, 'p_moveyear'); g.place = VILLAGE; p.city = g.place; g.trade = { id: 'farmer', skill: 30, since: s.year }; p.trade = occupation(s, p); return 'Back to the village and the threshing floor.';
    case 'p_tojulfa': use(s, 'p_moveyear'); g.place = JULFA; p.city = g.place; return 'New Julfa, across the river: churches with domes like mosques, merchants’ houses with frescoes of Venice and Amsterdam inside.';
    case 'p_toport': use(s, 'p_moveyear'); g.place = PORT; p.city = g.place; if (g.trade && !PR_TRADE_BY_ID[g.trade.id]!.kind) delete g.trade; p.trade = occupation(s, p); return 'Down through Shiraz and Lar to the Gulf: forty days, and heat like an oven when you arrive.';
    case 'p_totehran': use(s, 'p_moveyear'); g.place = TEHRAN; p.city = g.place; return 'Tehran: a dusty town at the foot of the Alborz, growing fast around the Qajar court.';
    case 'p_home': use(s, 'p_moveyear'); g.place = g.faith === 'armenian' ? JULFA : CITY; p.city = g.place; if (g.trade?.id === 'gulftrader') delete g.trade; p.trade = occupation(s, p); return 'Home to Isfahan.';
    case 'p_audience': use(s, 'p_audience'); stat(p, 'happiness', 3); g.standing = clamp(g.standing + 1); return maidanYears(s) ? 'The Shah on the high balcony of the Ali Qapu, ambassadors below, elephants and lions paraded through the square.' : 'The Shah on his throne, the courtiers in rows, and a poet reciting a panegyric.';
    case 'p_polo': use(s, 'p_polo'); p.flags.prPolo = 1; ext(p, 'fitness', 2); g.standing = clamp(g.standing + 3); return rng.pick(['You scored between the stone posts, and the Shah threw you a purse.', 'Your horse went down in the scrum. You remounted and played on.', 'A long ride down the Maidan, and a stroke that went wide.']);
    case 'p_pishkesh': use(s, 'p_pishkesh'); spend(s, p, P$(s, 2), 'A pishkesh'); g.standing = clamp(g.standing + 4); return rng.pick(['A Kashan carpet and a basket of Isfahan melons.', 'A horse from the Turkmen steppe.', 'A gold watch from London, received without a word.']);
    case 'p_majlis': {
      use(s, 'p_majlis');
      if (rng.chance(clamp(0.3 + (g.standing - 40) / 80, 0.1, 0.7))) { p.flags.prMajlis = 1; g.standing = clamp(g.standing + 10); ext(p, 'fame', 8); addFact(s, p.id, 'fame', 'sat in the first Persian parliament', true, [], 7); log(s, 'I was elected to the Majlis.', 'big'); return 'Elected! A seat in the Majlis at the Baharestan, among merchants, mullahs and princes, making laws for the first time.'; }
      g.standing = clamp(g.standing - 2); return 'Your guild chose another man.';
    }
    case 'p_mojahed': g.oldTrade = g.trade; delete g.trade; g.mojahed = true; g.career = { track: 'army', rank: 0, since: s.year, until: 1910 }; p.flags.prMojahed = 1; p.trade = occupation(s, p); return 'You have joined the constitutionalist fighters: a rifle, a bandolier across your chest, and a photograph taken with your comrades.';
    case 'p_army': g.oldTrade = g.trade; delete g.trade; g.career = { track: 'army', rank: 0, since: s.year, until: s.year + 3 }; p.trade = occupation(s, p); return 'A matchlock and a red Qizilbash cap.';
    case 'p_qizilbash': g.oldTrade = g.trade; delete g.trade; g.career = { track: 'army', rank: 2, since: s.year }; g.standing = clamp(g.standing + 4); p.trade = occupation(s, p); return 'A hundred horsemen of your tribe, a banner, and a place in the Shah’s army.';
    case 'p_divan': g.career = { track: 'court', rank: 0, since: s.year }; delete g.trade; p.trade = occupation(s, p); return 'A cushion, a reed pen and a pile of firmans in the royal chancery.';
    case 'p_ulama': g.career = { track: 'ulama', rank: 0, since: s.year }; delete g.trade; p.trade = occupation(s, p); return 'A turban, a cloak, and a mosque of your own to lead prayers in.';
    case 'p_promote': return promote(s, p);
    case 'p_leavecareer': { const was = g.career?.track; delete g.career; delete g.mojahed; if (was === 'army' && g.oldTrade) { g.trade = g.oldTrade; delete g.oldTrade; } p.trade = occupation(s, p); return 'You have left.'; }
    case 'p_campaign': return startCampaign(s, p);
    case 'p_drill': use(s, 'p_drill'); ext(p, 'fitness', 3); p.skills.arms = Math.min(100, (p.skills.arms ?? 0) + 2); return 'Volleys at a target, and riding at a gallop with the musket.';
    case 'p_pray': use(s, 'p_pray'); ext(p, 'stress', -3); stat(p, 'happiness', 2); return g.faith === 'armenian' ? 'Vank cathedral: the walls painted with heaven and hell, and the choir.' : g.faith === 'jewish' ? 'The prayers, and news from Kashan and Hamadan afterwards.' : g.faith === 'zoroastrian' ? 'The sacred fire, kept burning for centuries, and the mobed’s prayers in a language few understand.' : g.faith === 'babi' ? 'A locked room, the Bab’s writings read aloud, and a lookout at the door.' : 'Rows of men under the blue dome of the Shah’s mosque.';
    case 'p_convert': {
      const was = g.faith; g.faith = 'shia'; g.standing = clamp(g.standing + 5); p.flags.prConvert = 1; stat(p, 'happiness', -3);
      if (g.place === JULFA) { g.place = CITY; p.city = g.place; }
      if (g.trade && PR_TRADE_BY_ID[g.trade.id]!.noMuslim) delete g.trade;
      p.trade = occupation(s, p);
      return `You recited the profession of faith before a mullah. ${was === 'armenian' ? 'Your family in Julfa will not speak to you.' : 'Your family wept.'}`;
    }
    case 'p_babi': use(s, 'p_babi'); g.faith = 'babi'; p.flags.prBabiJoined = 1; return 'You have read the Bab’s writings and believed. The old law is ended; a new day has dawned.';
    case 'p_qanat': use(s, 'p_qanat'); ext(p, 'fitness', 2); stat(p, 'happiness', 2); return 'Down the shaft on a rope, clearing the silt in the dark, so the water keeps flowing.';
    case 'p_coffee': use(s, 'p_coffee'); stat(p, 'happiness', 4); return rng.pick(['Rostam killing his own son Sohrab without knowing it — the whole coffeehouse in tears.', 'Siyavush riding through the fire.', 'A dervish, a poet, and an argument about Hafez that went on till midnight.']);
    case 'p_hammam': use(s, 'p_hammam'); ext(p, 'stress', -4); stat(p, 'happiness', 2); return 'Steam, henna, a scrub with a rough glove, and all the news of the quarter.';
    case 'p_bazaar': use(s, 'p_bazaar'); stat(p, 'happiness', 3); return g.place === PORT ? 'Dhows, East India Company ships, and pearls from Bahrain.' : rng.pick(['A mile of vaults: coppersmiths, spice-sellers, cloth, carpets, and a caravanserai through every arch.', 'A dervish with a begging bowl shaped like a boat.', 'You bought gaz for your mother.']);
    case 'p_bridge': use(s, 'p_bridge'); stat(p, 'happiness', 4); return 'The arches lit by the sunset, the river below, and young men singing in the lower galleries.';
    case 'p_muharram': use(s, 'p_muharram'); ext(p, 'stress', -2); ext(p, 'karma', 1); return hist(s) && s.year >= 1750 ? 'The ta’zieh: the actor playing Husayn sang his last farewell, and the whole tent wept.' : 'The processions, the chest-beating, and the cry of “Ya Husayn!”';
    case 'p_marry': return marry(s, p);
    default: return 'Not now.';
  }
}

function promote(s: GameState, p: Person): string {
  const g = PS(s);
  const rng = R(s);
  use(s, 'p_promote');
  const t = g.career!.track;
  const next = PR_TRACKS[t][g.career!.rank + 1]!;
  const chance = clamp(0.3 + (g.standing - next.standing) / 60 + (p.stats.smarts - (next.smarts ?? 40)) / 150 + (g.cls === 'noble' || (t === 'ulama' && g.cls === 'cleric') ? 0.08 : 0), 0.06, 0.75);
  if (!rng.chance(chance)) { g.standing = clamp(g.standing - 1); return 'Somebody else got it — somebody with a bigger pishkesh.'; }
  g.career!.rank += 1; g.career!.since = s.year; delete g.career!.until;
  g.standing = clamp(g.standing + 5);
  p.trade = occupation(s, p);
  if (next.id === 'grandvizier') { p.flags.prVizier = 1; ext(p, 'fame', 15); addFact(s, p.id, 'fame', 'was Grand Vizier of Persia', true, [], 9); }
  if (next.id === 'shaykh') { p.flags.prShaykh = 1; ext(p, 'fame', 8); addFact(s, p.id, 'fame', 'was Shaykh al-Islam of Isfahan', true, [], 7); }
  if (next.id === 'sipahsalar') { ext(p, 'fame', 12); }
  log(s, `I became ${next.title}.`, 'big');
  return `You are ${next.title} now.`;
}

function marry(s: GameState, p: Person): string {
  const g = PS(s);
  const rng = R(s);
  use(s, 'p_marry');
  const sp = birth(s, { birthYear: s.year - (man(p) ? rng.int(14, 20) : rng.int(18, 30)), gender: man(p) ? 'female' : 'male', place: g.place, cls: g.cls, faith: g.faith });
  sp.sig = true; sp.flags.keep = 1;
  sp.trade = man(p) ? (g.place === VILLAGE ? 'Sharecropper' : g.cls === 'artisan' ? 'Carpet weaver' : 'Keeping the andarun') : g.cls === 'noble' ? 'Captain of a hundred' : g.cls === 'cleric' ? 'Mullah' : g.cls === 'merchant' ? 'Merchant' : g.place === VILLAGE ? 'Sharecropper' : rng.pick(['Coppersmith', 'Silk weaver', 'Tile-maker', 'Mason']);
  relate(s, p, sp, 'spouse', 'spouse', rng.int(35, 70), rng.int(35, 70)); p.spouseId = sp.id; sp.spouseId = p.id;
  spend(s, p, P$(s, g.cls === 'noble' ? 60 : g.cls === 'merchant' ? 15 : 2), 'The wedding');
  stat(p, 'happiness', 5);
  return `You married ${fullName(sp)}. ${g.faith === 'armenian' ? 'Crowns held over your heads in the church, and three days of feasting in Julfa.' : g.faith === 'jewish' ? 'The canopy, the ketubah, and dancing in the courtyard.' : g.faith === 'zoroastrian' ? 'Rice thrown over you both, and the mobed’s blessing before the fire.' : 'The marriage contract read by a mullah, a mirror and candles on the wedding cloth, and sugar cones rubbed together over your heads.'}`;
}

// ------------------------------------------------------------ the zurkhaneh and the silk caravans (played as situations)
function startShift(s: GameState, p: Person, kind: 'zurkhaneh' | 'abrisham'): string {
  const g = PS(s);
  const rng = R(s);
  const deck = kind === 'zurkhaneh' ? 'pr_zurkhaneh' : 'pr_silk';
  const cards = rng.shuffle([...deckCards(s, deck)]).slice(0, 3).map((c) => c.id);
  const names = shiftNames(s, p);
  names.boss = kind === 'zurkhaneh' ? 'the morshed at his drum' : 'the caravan-master';
  s.shift = {
    kind, track: g.trade?.id ?? kind, decks: [deck], cards, step: 0, score: 0, ok: 0, perf: 0, earned: 0, names, notes: [],
    tier: Math.round(clamp(kind === 'zurkhaneh' ? 25 + g.zur * 1.5 + (p.ext.fitness ?? 50) / 4 : 25 + (g.trade?.skill ?? 0) / 2 + g.caravans * 2)),
    camp: { id: `${kind}${s.year}`, name: kind === 'zurkhaneh' ? 'An evening at the zurkhaneh' : g.place === PORT ? 'A cargo to Isfahan' : 'A silk caravan to Aleppo', where: g.place, days: 1, kind, won: true, role: 'soldier', how: 'volunteer', valour: 0, plunder: 0, ransom: 0 },
  };
  return kind === 'zurkhaneh' ? 'ZURKHANEH' : 'ABRISHAM';
}
function finishWork(s: GameState, p: Person, sh: ActiveShift): string {
  const g = PS(s);
  const camp = sh.camp!;
  if (camp.fell || p.stats.health <= 0) {
    if (survivesAll(s, p)) p.stats.health = Math.max(15, p.stats.health);
    else { playerDies(s, sh.kind === 'zurkhaneh' ? 'A broken neck in the wrestling pit' : 'Killed by Kurdish raiders on the Aleppo road'); return sh.kind === 'zurkhaneh' ? 'You landed badly.' : 'The raiders came out of the hills.'; }
  }
  if (sh.kind === 'zurkhaneh') {
    const before = zurTitle(g.zur);
    g.zur += 1 + camp.valour;
    ext(p, 'fitness', 2);
    const after = zurTitle(g.zur);
    if (after !== before && after === 'Pahlavan') { g.standing = clamp(g.standing + 6); log(s, 'I am a pahlavan of the zurkhaneh.', 'big'); return 'The morshed beat the drum and rang his bell for you: you are a pahlavan now, and the young men stand when you come in.'; }
    if (after !== before && after === 'Champion of Iran') { p.flags.prPahlavan = 1; g.standing = clamp(g.standing + 15); ext(p, 'fame', 10); addFact(s, p.id, 'fame', 'was the champion wrestler of Iran', true, [], 8); log(s, 'I won the champion’s armband.', 'big'); return 'Before the Shah himself, you threw the champion of Tabriz, and they tied the armband of the champion of Iran on your arm.'; }
    return camp.valour >= 3 ? 'The best night of the year in the pit.' : 'Sweat, the drum, and sore shoulders.';
  }
  g.caravans += 1;
  if (g.caravans >= 10) p.flags.prSilk = 1;
  if (g.trade) g.trade.skill = Math.min(100, g.trade.skill + 1);
  if (camp.valour >= 2) {
    const gain = Math.round(P$(s, 5) * camp.valour * (0.6 + (g.trade?.skill ?? 30) / 100) * (g.faith === 'armenian' ? 1.2 : 1));
    pay(s, p, gain, 'Trade', 'Profit on a caravan');
    g.standing = clamp(g.standing + (camp.valour >= 3 ? 2 : 1));
    return `The silk sold well in Aleppo. ${money(s, gain)} clear profit.`;
  }
  const loss = P$(s, 4);
  pay(s, p, -loss, 'Trade', 'A loss on a caravan');
  return `Prices were down in Aleppo, and the tolls were up. You lost ${money(s, loss)}.`;
}
SHIFT_HOOKS.zurkhaneh = finishWork;
SHIFT_HOOKS.abrisham = finishWork;

// ------------------------------------------------------------ war (played as situations)
function startCampaign(s: GameState, p: Person): string {
  const g = PS(s);
  const rng = R(s);
  const w = warFor(s)!;
  use(s, 'p_campaign');
  const pick = (deck: string, taken: string[]) => { const pool = deckCards(s, deck).filter((c) => !taken.includes(c.id)); return pool.length ? rng.pick(pool).id : undefined; };
  const decks = ['pr_march', 'pr_battle', 'pr_named', 'pr_after'];
  const cards: string[] = [];
  for (const d of decks) { const id = d === 'pr_named' ? `pr_named.${w.card}` : pick(d, cards); if (id) cards.push(id); }
  const names = shiftNames(s, p);
  names.boss = g.mojahed ? 'Sattar Khan' : 'your commander';
  s.shift = {
    kind: 'jang', track: careerRank(g)?.id ?? 'soldier', decks, cards, step: 0, score: 0, ok: 0, perf: 0, earned: 0, names, notes: [],
    tier: Math.round(clamp(25 + g.campaigns * 4 + (p.skills.arms ?? 0) / 2 + (g.career?.rank ?? 0) * 5)),
    camp: { id: `${w.id}${s.year}`, name: w.name, where: w.where, days: 0, kind: 'soldier', won: w.won, role: 'soldier', how: 'levy', valour: 0, plunder: 0, ransom: 0 },
  };
  return 'JANG';
}
function finishCampaign(s: GameState, p: Person, sh: ActiveShift): string {
  const camp = sh.camp!;
  const g = PS(s);
  const rng = R(s);
  const w = warFor(s);
  const deadly = w?.deadly ?? 1;
  if (camp.fell || p.stats.health <= 0 || (rng.chance(0.035 * deadly) && !survivesAll(s, p))) {
    if (survivesAll(s, p)) p.stats.health = Math.max(15, p.stats.health);
    else { playerDies(s, rng.chance(0.3) ? 'Fever, in camp' : `Killed at ${camp.where}`); return 'Your name is on a muster roll somewhere.'; }
  }
  g.campaigns += 1;
  p.flags.prCampaigns = (p.flags.prCampaigns ?? 0) + 1;
  if (w?.id === 'karnal') p.flags.prKarnal = 1;
  const lines: string[] = [];
  if (camp.valour >= 4 && rng.chance(0.15)) { p.flags.prKhilat = 1; ext(p, 'fame', 6); g.standing = clamp(g.standing + 8); lines.push(g.mojahed ? 'Your photograph is in the newspapers of Tabriz.' : 'The Shah has sent you a robe of honour and a jewelled sword.'); }
  if (w?.id === 'karnal') { const loot = P$(s, 20 + camp.valour * 10); pay(s, p, loot, 'Plunder', 'Your share of the treasure of Delhi'); lines.push(`Your share of the spoils of Delhi: ${money(s, loot)}.`); }
  p.skills.arms = Math.min(100, (p.skills.arms ?? 0) + 3);
  g.standing = clamp(g.standing + Math.min(6, camp.valour * 2));
  const next = PR_TRACKS.army[(g.career?.rank ?? 0) + 1];
  if (g.career?.track === 'army' && !g.mojahed && next && g.career.rank < 2 && g.standing >= next.standing && rng.chance(0.3 + camp.valour * 0.08)) {
    g.career.rank += 1; g.career.since = s.year; p.trade = occupation(s, p);
    lines.push(`You have been made ${next.title.toLowerCase()}.`);
  }
  log(s, `I came back from ${camp.where}.`, camp.won ? 'good' : 'neutral');
  return ['You came back.', ...lines].join(' ');
}
SHIFT_HOOKS.jang = finishCampaign;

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
export function prYear(s: GameState): string[] {
  const p = player(s);
  if (!p.alive) return [];
  const g = PS(s);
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
    delete g.studyUntil; g.learned = true; stat(p, 'smarts', 3);
    news(s, 'Your studies are done: you read Arabic and write Persian like a scribe.', 'big');
    p.trade = occupation(s, p);
  }
  if (g.career?.track === 'army' && g.career.until && s.year >= g.career.until && g.career.rank < 3 && !warFor(s)) {
    delete g.career; delete g.mojahed; if (g.oldTrade) { g.trade = g.oldTrade; delete g.oldTrade; } p.trade = occupation(s, p);
    news(s, 'Your service is over. You have gone home.', 'neutral');
  }
  if (rng.chance(0.04)) { g.hard = 1; news(s, rng.pick(['Locusts: a cloud of them came over the mountains and ate the wheat in a day.', 'The Zayandeh river ran dry before the harvest.', 'An earthquake in the night; half the quarter is in the street.']), 'bad'); }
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
  const g = PS(s);
  const rng = R(s);
  const h = head(s, p);
  const house = household(s, h);
  const hh = house.reduce((n, x) => n + (ageOf(s, x) < 12 ? 0.4 : 1), 0);
  const notes: string[] = [];
  const pl = hist(s) ? priceLevel(s.year) : 1;
  const lean = hard(s) ? 0.7 : 1;
  const y = s.year;
  let income = 0;
  if (g.trade && !studying(s) && ageOf(s, p) >= 12 && !g.career) {
    const t = PR_TRADE_BY_ID[g.trade.id]!;
    const earn = Math.round(TMN(t.pay * (0.55 + g.trade.skill / 120) * (useCount(s, 'p_work') ? 1.2 : 1)) * pl * (t.village ? lean : 1));
    pay(s, h, earn, 'Work', `A year as a ${t.name.toLowerCase()}`); income += earn;
    g.trade.skill = Math.min(100, g.trade.skill + 1);
  }
  const r = careerRank(g);
  if (r) { const earn = Math.round(TMN(r.pay) * pl * (g.mojahed ? 0.3 : 1)); pay(s, h, earn, 'Work', g.mojahed ? 'A fighter’s pay from the committee' : `As ${r.title}`); income += earn; }
  else if (!g.trade && !studying(s) && ageOf(s, p) >= 16 && g.cls !== 'noble' && !(g.cls === 'cleric' && man(p)) && !(elite(g) && !man(p))) { const earn = Math.round(TMN(man(p) ? rng.int(5, 7) : rng.int(3, 4)) * pl * lean); pay(s, h, earn, 'Work', man(p) ? 'Day labour' : 'Spinning and carpet knots'); income += earn; }
  if (g.cls === 'noble' && !(g.career?.track === 'army' && g.career.rank >= 3)) { const r2 = Math.round(TMN(rng.int(150, 250)) * pl * (hist(s) && y >= 1722 ? 0.6 : 1)); pay(s, h, r2, 'Property', 'Revenue from the family’s land grant and the tribe'); income += r2; }
  if (g.cls === 'cleric' && man(p) && !g.trade && !g.career) { const r2 = Math.round(TMN(rng.int(10, 14)) * pl); pay(s, h, r2, 'Work', 'A stipend from the madrasa’s endowment'); income += r2; }
  const sp0 = person(s, h.spouseId);
  if (elite(g) && !man(p) && !g.trade && !(sp0?.alive) && ageOf(s, p) >= 16) { const r2 = Math.round(TMN(rng.int(4, 6)) * pl); pay(s, h, r2, 'Gifts', 'Support from your family'); income += r2; }
  const sp = sp0;
  if (sp?.alive && ageOf(s, sp) >= 15 && ageOf(s, sp) <= 60 && g.cls !== 'noble' && (man(sp) || !elite(g))) {
    const [lo, hi] = man(sp) ? (g.place === VILLAGE ? [4, 6] : ({ artisan: [9, 12], merchant: [30, 45], cleric: [10, 15], peasant: [4, 6] } as Record<string, [number, number]>)[g.cls] ?? [6, 8]) : [2, 4];
    const add = Math.round(TMN(rng.int(lo, hi)) * pl); pay(s, h, add, 'Work', `${sp.first}’s ${man(sp) ? 'earnings' : 'carpet weaving'}`); income += add;
  }
  const kids = house.filter((x) => x !== p && ageOf(s, x) >= 10 && ageOf(s, x) < 16).length;
  if (kids && !elite(g)) { const m = Math.round(TMN(1) * pl * kids); pay(s, h, m, 'Work', 'The children’s knots on the carpet loom'); income += m; }
  let jizya = 0;
  if (!muslim(g.faith) && g.faith !== 'babi' && jizyaYear(s)) {
    const men = house.filter((x) => man(x) && ageOf(s, x) >= 16).length;
    jizya = Math.round(TMN(JIZYA) * pl * men);
    if (jizya) { pay(s, h, -jizya, 'Tax', 'The jizya'); notes.push(`The jizya: ${money(s, jizya)}.`); }
  }
  const living = Math.round(TMN((0.5 + hh * KEEP_ADULT * (g.place === VILLAGE ? 0.6 : g.place === PORT ? 1.2 : 1)) * pl + (g.cls === 'noble' ? 60 * pl : 0)));
  pay(s, h, -living, 'Living', `Bread, rice, mutton, fuel and rent for ${y}${g.cls === 'noble' ? ', and the household’s servants, horses and retainers' : ''}`);
  if (hard(s)) notes.push('A hard year.');
  if (h.cash < 0) notes.push('We borrowed from a sarraf in the bazaar.');
  for (const t of notes) log(s, t, 'neutral');
  return [`${y}: ${money(s, income)} came in; the household cost ${money(s, living + jizya)}.`, ...notes].join(' ');
}

function people(s: GameState, p: Person): void {
  const g = PS(s);
  const rng = R(s);
  const y = s.year;
  const h = hist(s);
  const siege = h && y === 1722 && isfahan(g);
  const famine = h && ((y >= 1870 && y <= 1872) || (y >= 1917 && y <= 1919));
  const cholera = h && (y === 1821 || y === 1831 || y === 1846 || y === 1904);
  const plague = siege ? 2 : famine ? 1.6 : cholera ? 1.3 : 1;
  for (const o of Object.values(s.people)) {
    if (!o.alive || o.id === p.id || o.country !== PR_C) continue;
    const a = ageOf(s, o);
    const q = (a < 1 ? 0.2 : a < 5 ? 0.04 : a < 15 ? 0.006 : 0.008 * Math.exp(0.06 * (a - 20))) * plague;
    const fam = p.rels[o.id] && ['parent', 'child', 'spouse', 'sibling'].includes(p.rels[o.id]!.kind);
    if (rng.chance(Math.min(0.6, q)) && !(fam && cheatOn(s, 'protectFamily'))) {
      o.alive = false; o.deathYear = y;
      o.deathCause = siege ? 'Starvation in the siege' : famine && rng.chance(0.5) ? 'Hunger' : cholera ? 'Cholera' : a < 5 ? rng.pick(['Smallpox', 'Fever', 'Measles']) : a > 60 ? 'Old age' : rng.pick(['Fever', 'Typhus', 'Consumption', 'Dysentery', 'A stroke']);
      if (p.rels[o.id]) news(s, `${fullName(o)} died (${o.deathCause.toLowerCase()}).`, fam ? 'bad' : 'neutral');
      if (fam) stat(p, 'happiness', -12);
      if (fam && p.parents.includes(o.id) && o.cash > 0) { pay(s, p, o.cash, 'Inheritance', `From ${fullName(o)}`); o.cash = 0; }
    }
  }
  const sp = person(s, p.spouseId);
  const mother = p.gender === 'female' ? p : sp?.gender === 'female' ? sp : undefined;
  const father = mother === p ? sp : p;
  if (sp?.alive && mother && father && ageOf(s, mother) >= 15 && ageOf(s, mother) <= 42 && rng.chance(0.26)) {
    const kid = birth(s, { birthYear: y, parents: [father, mother], place: g.place, last: father.last, cls: g.cls, faith: g.faith });
    kid.sig = true; kid.trade = 'Child'; kid.flags.keep = 1;
    relate(s, p, kid, 'child', 'parent', 90, 90);
    relate(s, sp, kid, 'child', 'parent', 90, 90);
    news(s, `${kid.first} was born.`, 'big');
    if (mother === p && !survivesAll(s, p) && rng.chance(0.015)) { playerDies(s, 'Childbirth'); return; }
  }
  const age = ageOf(s, p);
  applyYearCheats(s, p);
  stat(p, 'health', ((86 - Math.max(0, age - 25) * 0.9) - p.stats.health) * 0.25);
  if (age > 30) stat(p, 'looks', -rng.float(0, 1.1));
  if (siege && g.career?.track !== 'army') stat(p, 'health', -20);
  const q = (age < 1 ? 0.12 : age < 5 ? 0.026 : age < 15 ? 0.005 : 0.008 * Math.exp(0.06 * (age - 20))) * clamp(Math.exp((60 - p.stats.health) / 25), 0.4, 6) * Math.min(plague, 2);
  if (!survivesAll(s, p) && (p.stats.health <= 0 || rng.chance(Math.min(0.6, q)))) { playerDies(s, siege ? 'Starved in the siege of Isfahan' : famine ? 'Hunger, in the great famine' : cholera ? 'Cholera' : age > 60 ? 'Old age' : rng.pick(['Fever', 'Typhus', 'Consumption', 'Smallpox'])); return; }
  if (survivesAll(s, p) && p.stats.health <= 0) p.stats.health = 1;
}

function chronicle(s: GameState, p: Person): void {
  const g = PS(s);
  if (!hist(s)) return;
  const rng = R(s);
  for (const c of PR_CHRONICLE) {
    if (c.y !== s.year || g.seen.includes(c.id)) continue;
    g.seen.push(c.id);
    news(s, c.text, c.tone);
    switch (c.fx) {
      case 'julfa': if (g.faith === 'armenian' && g.place === CITY) { g.place = JULFA; p.city = g.place; news(s, 'Your family has been given a house in New Julfa, among your own people.', 'neutral'); } break;
      case 'jews1656': if (g.faith === 'jewish') { g.forced = true; stat(p, 'happiness', -12); news(s, 'You have been made to say the words of the Muslim faith before a mullah. At home, behind closed shutters, you still light the Sabbath candles.', 'bad'); } break;
      case 'jews1661': if (g.forced) { delete g.forced; stat(p, 'happiness', 8); news(s, 'You may be a Jew again in the open.', 'good'); } break;
      case 'siege':
        if (isfahan(g)) {
          g.hard = Math.max(g.hard ?? 0, 3);
          const h = head(s, p); if (h.cash > 0) { const lost = Math.round(h.cash * 0.4); h.cash -= lost; news(s, `Bread at a hundred times its price: ${money(s, lost)} of your savings went on food.`, 'bad'); }
        }
        break;
      case 'afghans': if (isfahan(g) && g.seen.includes('gulnabad')) { p.flags.prSiege = 1; news(s, 'You lived through the siege of Isfahan.', 'big'); } break;
      case 'tehran': if (g.place === CITY && (g.career?.track === 'court')) { g.place = TEHRAN; p.city = g.place; news(s, 'Your post goes where the court goes: you have moved to Tehran.', 'neutral'); } break;
      case 'famine': g.hard = Math.max(g.hard ?? 0, 2); break;
      case 'babi1850': case 'babi1852':
        if (g.faith === 'babi' && rng.chance(c.fx === 'babi1852' ? 0.35 : 0.25) && !survivesAll(s, p)) { playerDies(s, 'Killed as a Babi'); return; }
        if (g.faith === 'babi' && c.fx === 'babi1852') { p.flags.prBabi = 1; news(s, 'You hid for weeks in a friend’s cellar while the killing went on. You are alive.', 'big'); }
        break;
      case 'majlis': if (g.place === TEHRAN || isfahan(g)) news(s, 'The newspapers are full of the word “constitution”. In the bazaar, people say “mashruteh” the way they once said the Shah’s name.', 'neutral'); break;
      default: break;
    }
  }
}

function rollAlt(s: GameState): void {
  const g = PS(s);
  const rng = R(s);
  g.altWar ??= {};
  if (rng.chance(0.06)) g.altWar[s.year] = rng.pick(['the Ottomans', 'the Uzbeks', 'the Mughals', 'a rebel khan', 'the Afghans']);
  for (const k of Object.keys(g.altWar)) if (Number(k) < s.year - 3) delete g.altWar[Number(k)];
}

/** Plain numbers for the screen. */
export function prView(s: GameState) {
  const g = PS(s);
  const p = player(s);
  const w = warFor(s);
  const r = careerRank(g);
  return {
    year: yearLabel(s.year), ruler: rulerOf(s.year), cls: PR_CLASS_NAME[g.cls], faith: faithName(s, g.faith), place: placeName(s, g),
    learned: !!g.learned, studying: g.studyUntil, zur: zurTitle(g.zur), mojahed: !!g.mojahed, forced: !!g.forced, jizya: !muslim(g.faith) && g.faith !== 'babi' && jizyaYear(s),
    standing: Math.round(g.standing), trade: g.trade ? { ...g.trade, name: PR_TRADE_BY_ID[g.trade.id]!.name } : undefined,
    career: r ? (g.mojahed ? 'Constitutionalist fighter' : r.title) : undefined, war: w ? { name: w.name, where: w.where } : undefined, hard: hard(s),
    campaigns: g.campaigns, caravans: g.caravans, news: g.news, purse: purse(s, p),
  };
}

export function prHeir(s: GameState, h: Person): void {
  const g = PS(s);
  delete g.career; delete g.studyUntil; delete g.oldTrade; delete g.mojahed;
  if (g.trade && PR_TRADE_BY_ID[g.trade.id]!.who === 'men' && !man(h)) delete g.trade;
  if (g.trade && PR_TRADE_BY_ID[g.trade.id]!.who === 'women' && man(h)) delete g.trade;
  if (g.trade && PR_TRADE_BY_ID[g.trade.id]!.learned) delete g.trade;
  if (!(g.cls === 'cleric' && man(h) && ageOf(s, h) >= 16)) delete g.learned;
  g.zur = 0; g.campaigns = 0; g.caravans = 0;
  g.standing = Math.round(g.standing * 0.7);
  h.trade = occupation(s, h);
}
ERA_HOOKS.prHeir = prHeir;
