// St Petersburg: a life from 1861, lived a year at a time, from the emancipation
// of the serfs through the reforms and the bombs, Bloody Sunday and the Duma, the
// Great War and the revolutions, the Soviet years, the Terror and the siege.
// Work a shift at the Putilov works and print leaflets in the underground (both
// played as situations); be conscripted and fight (played as situations); climb
// the Table of Ranks, sit in the Duma, or rise in the Party — and survive it.
// The rules of the time apply: Jews were kept to the Pale of Settlement unless
// privileged, and barred from state service and officers' commissions; women
// could not vote until 1917 or sit at the bar; after 1917 nobles, priests and
// merchants became "former people". Deterministic: R(s) only.
import type { GameState, Person, Gender, ActiveShift } from '../types.js';
import type { RuState } from './rutypes.js';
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
  RUB, RU_START, RU_C, RU_CLASS_NAME, RU_FAITH_NAME, cityName, rulerOf, DUMA_ELECTIONS, RU_CHRONICLE, ruWarIn, RU_TRADES, RU_TRADE_BY_ID,
  RU_TRACKS, priceLevel, LAND_YIELD, KEEP_ADULT, PASSAGE, UNIVERSITY, gendered,
  type RuClass, type RuFaith, type RuWar, type RuRank,
} from '../../content/russia.js';

export function RS(s: GameState): RuState { if (!s.rus) throw new Error('Not a St Petersburg game'); return s.rus; }
export const yearLabel = (y: number): string => `${y}`;
const man = (p: Person) => p.gender === 'male';
export function careerRank(g: RuState): RuRank | undefined { return g.career ? RU_TRACKS[g.career.track][g.career.rank] : undefined; }
export function rankTitle(s: GameState, r: RuRank): string { return r.soviet && hist(s) && s.year >= 1918 ? r.soviet : r.title; }
const hist = (s: GameState) => RS(s).history === 'historical';
const soviet = (s: GameState) => hist(s) && s.year >= 1918;
const VILLAGE = 'a village near Novgorod';
const away = (g: RuState) => g.place === 'Siberia' || g.place === 'New York' || g.place === 'Tashkent';
const ELECTIONS = [...DUMA_ELECTIONS, 1937, 1946, 1950];
const SURNAMES: Record<string, readonly string[]> = {
  common: ['Ivanov', 'Petrov', 'Smirnov', 'Kuznetsov', 'Popov', 'Vasiliev', 'Sokolov', 'Mikhailov', 'Novikov', 'Fyodorov', 'Morozov', 'Volkov', 'Lebedev', 'Semyonov'],
  clergy: ['Preobrazhensky', 'Voskresensky', 'Rozhdestvensky', 'Uspensky', 'Bogoyavlensky', 'Pokrovsky', 'Troitsky', 'Znamensky'],
  noble: ['Lvov', 'Rostovtsev', 'Bezobrazov', 'Shcherbatov', 'Uvarov', 'Kurakin', 'Vyazemsky', 'Obolensky'],
  jewish: ['Rabinovich', 'Kaplan', 'Shapiro', 'Gurevich', 'Ginzburg', 'Levin', 'Katz', 'Friedman', 'Polyakov', 'Brodsky'],
  lutheran: ['Schmidt', 'Müller', 'Krause', 'Lange', 'Meyer', 'Wagner', 'von Berg', 'Hoffmann', 'Brandt', 'Keller'],
  catholic: ['Kowalski', 'Nowakowski', 'Wiśniewski', 'Zieliński', 'Kamiński', 'Lewandowski', 'Dąbrowski', 'Wójcicki'],
};
const GIVEN: Record<RuFaith, { male: readonly string[]; female: readonly string[] }> = {
  orthodox: { male: ['Ivan', 'Pyotr', 'Nikolai', 'Alexei', 'Mikhail', 'Sergei', 'Vasily', 'Fyodor', 'Dmitry', 'Grigory', 'Andrei', 'Pavel'], female: ['Maria', 'Anna', 'Yekaterina', 'Tatiana', 'Olga', 'Natalia', 'Yelena', 'Varvara', 'Praskovya', 'Agafya', 'Avdotya', 'Sofia'] },
  jewish: { male: ['Moshe', 'Yankel', 'Hersh', 'Shmuel', 'Itzik', 'Leib', 'Mendel', 'Avrom', 'Berl', 'Chaim'], female: ['Rivka', 'Sarah', 'Feiga', 'Chaya', 'Golda', 'Leah', 'Rokhl', 'Beyla', 'Malka', 'Esther'] },
  lutheran: { male: ['Karl', 'Friedrich', 'Wilhelm', 'Heinrich', 'Otto', 'Ernst', 'Georg', 'Johann'], female: ['Anna', 'Luise', 'Emilie', 'Charlotte', 'Marie', 'Auguste', 'Amalie'] },
  catholic: { male: ['Stanisław', 'Józef', 'Jan', 'Kazimierz', 'Władysław', 'Antoni', 'Feliks'], female: ['Maria', 'Zofia', 'Helena', 'Jadwiga', 'Wanda', 'Stanisława'] },
};
const stockOf = (cls: RuClass, faith: RuFaith): string => (faith !== 'orthodox' ? faith : cls === 'clergy' ? 'clergy' : cls === 'noble' ? 'noble' : 'common');
function birth(s: GameState, o: { birthYear: number; gender?: Gender; parents?: Person[]; place: string; first?: string; last?: string; cls: RuClass; faith: RuFaith }): Person {
  const x = makePerson(s, { birthYear: o.birthYear, country: RU_C, city: o.place, wealthClass: 1, ...(o.parents ? { parents: o.parents } : {}), ...(o.gender ? { gender: o.gender } : {}), ...(o.first ? { first: o.first } : {}) });
  const given = GIVEN[o.faith];
  if (!o.first) { const taken = takenNames(s, o.parents ?? []); const pool = (x.gender === 'male' ? given.male : given.female).filter((n) => !taken.has(n)); x.first = R(s).pick(pool.length ? pool : x.gender === 'male' ? given.male : given.female); }
  x.last = gendered(o.last ?? R(s).pick(SURNAMES[stockOf(o.cls, o.faith)]!), x.gender === 'female');
  if (!o.parents?.length) { const rng = R(s); x.look.skin = rng.int(0, 1); x.look.hairColor = rng.int(0, 4); x.look.eyes = rng.pick([0, 1, 1, 2, 3, 4]); }
  return x;
}
/** the family name in its masculine form, for children and wives */
const stem = (last: string): string => last.replace(/skaya$/, 'sky').replace(/ska$/, 'ski').replace(/(ov|ev|in|yn)a$/, '$1');

// ------------------------------------------------------------ a new life
export interface RuStart { seed?: number; first?: string; gender?: Gender; cls?: RuClass; faith?: RuFaith; start?: 'born' | 'youth' | 'adult'; history?: 'historical' | 'alternate' }
const START: Record<RuClass, { cash: number; standing: number; trade?: string; land: number }> = {
  peasant: { cash: 10, standing: 10, trade: 'farmer', land: 4 },
  townsman: { cash: 25, standing: 15, trade: 'carpenter', land: 0 },
  merchant: { cash: 1500, standing: 30, trade: 'trader', land: 0 },
  clergy: { cash: 150, standing: 30, land: 0 },
  noble: { cash: 8000, standing: 55, land: 0 },
};

export function newRuGame(o: RuStart = {}): GameState {
  const seed = (o.seed ?? Math.floor(Math.random() * 2 ** 31)) >>> 0;
  const s = emptyState(seed, RU_START);
  s.era = 'russia';
  const rng = R(s);
  const faith: RuFaith = o.faith ?? 'orthodox';
  const cls: RuClass = faith !== 'orthodox' && (o.cls === 'clergy' || o.cls === 'peasant') ? 'townsman' : faith === 'jewish' && o.cls === 'noble' ? 'merchant' : o.cls ?? 'townsman';
  const st = START[cls];
  const place = faith === 'jewish' && cls !== 'merchant' ? 'Vilna' : cls === 'peasant' ? VILLAGE : 'St Petersburg';
  const myAge = o.start === 'born' ? 0 : o.start === 'adult' ? 20 : 16;
  const fam = rng.pick(SURNAMES[stockOf(cls, faith)]!);
  const father = birth(s, { birthYear: RU_START - myAge - rng.int(24, 38), gender: 'male', place, last: fam, cls, faith });
  const mother = birth(s, { birthYear: RU_START - myAge - rng.int(18, 27), gender: 'female', place, last: fam, cls, faith });
  relate(s, father, mother, 'spouse', 'spouse', rng.int(40, 75)); father.spouseId = mother.id; mother.spouseId = father.id;
  const me = birth(s, { birthYear: RU_START - myAge, parents: [father, mother], place, last: fam, cls, faith, ...(o.gender ? { gender: o.gender } : {}), ...(o.first ? { first: o.first } : {}) });
  s.playerId = me.id; me.wasPlayer = true; me.sig = true;
  relate(s, me, father, 'parent', 'child', 70, 80);
  relate(s, me, mother, 'parent', 'child', 80, 85);
  for (let i = 0; i < rng.int(1, 4); i++) {
    const sb = birth(s, { birthYear: Math.max(mother.birthYear + 15, RU_START - rng.int(Math.max(0, myAge - 8), myAge + 8)), parents: [father, mother], place, last: fam, cls, faith });
    if (ageOf(s, sb) < 0) continue;
    relate(s, me, sb, 'sibling', 'sibling', rng.int(45, 80)); sb.sig = true; sb.flags.keep = 1;
  }
  for (const x of [father, mother]) { x.sig = true; x.flags.keep = 1; }
  father.trade = cls === 'noble' ? 'A landowner, retired from the Guards' : cls === 'clergy' ? 'Parish priest' : cls === 'peasant' ? 'Peasant farmer' : RU_TRADE_BY_ID[st.trade!]!.name;
  mother.trade = cls === 'peasant' ? 'Peasant farmer' : 'Keeping house';
  const patron = birth(s, { birthYear: RU_START - rng.int(40, 58), gender: 'male', place, cls: cls === 'peasant' ? 'peasant' : cls, faith });
  patron.trade = cls === 'peasant' ? 'The village elder' : cls === 'noble' ? 'A general, your father’s old comrade' : cls === 'clergy' ? 'The archpriest' : faith === 'jewish' ? 'The rabbi' : 'The guild elder'; patron.sig = true; patron.flags.keep = 1; patron.cash = RUB(5000);
  relate(s, me, patron, 'boss', 'coworker', 40, 35);
  for (let i = 0; i < 5; i++) {
    const n = birth(s, { birthYear: RU_START - myAge - rng.int(-4, 10), place, cls: cls === 'noble' ? 'townsman' : cls, faith: rng.chance(0.8) ? faith : 'orthodox' });
    n.trade = ageOf(s, n) < 12 ? 'Child' : rng.pick(cls === 'peasant' ? ['Peasant farmer', 'Seasonal labourer'] : ['Factory hand', 'Cabman', 'Carpenter', 'Seamstress', 'Shop assistant', 'Yard-keeper']);
    n.sig = true; n.flags.keep = 1;
    if (myAge >= 6) relate(s, me, n, 'friend', 'friend', rng.int(35, 65));
  }
  const tradeId = st.trade && !man(me) && RU_TRADE_BY_ID[st.trade]!.who === 'men' ? 'seamstress' : st.trade;
  s.rus = {
    cls, faith, history: o.history ?? 'historical', place, land: st.land, heat: 0, standing: st.standing, campaigns: 0, leaflets: 0, shifts: 0, votes: 0, seen: [], news: [],
    ...(cls === 'peasant' ? { redemption: 49 } : {}),
    ...(tradeId && myAge >= 14 ? { trade: { id: tradeId, skill: 30, since: RU_START } } : {}),
  };
  if (myAge >= 16) me.cash = RUB(st.cash); else father.cash = RUB(st.cash);
  me.trade = occupation(s, me);
  if (cls === 'peasant') me.flags.rsFree = 1;
  log(s, `I was ${myAge ? `born ${myAge} years ago` : 'born'} ${place === VILLAGE ? 'a serf, in a village near Novgorod' : `in ${place}`}, to a ${RU_FAITH_NAME[faith].split(' (')[0]} family. ${RU_CLASS_NAME[cls]}.`, 'big');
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
function news(s: GameState, t: string, tone: 'good' | 'bad' | 'neutral' | 'big' = 'neutral'): void { log(s, t, tone); RS(s).news.push(t); }
const P$ = (s: GameState, n: number) => Math.round(RUB(n) * (hist(s) ? priceLevel(s.year) : 1));
const studying = (s: GameState) => (RS(s).studyUntil ?? 0) > s.year;
export function placeName(s: GameState, g: RuState): string { return g.place === 'St Petersburg' ? cityName(hist(s) ? s.year : 1861) : g.place; }
export function occupation(s: GameState, p: Person): string {
  const g = RS(s);
  const age = ageOf(s, p);
  if (g.exile) return g.place === 'Siberia' && s.year < 1918 ? 'In exile in Siberia' : 'A prisoner in the camps';
  if (age < 6) return 'Child';
  if (age < 12) return 'At school';
  if (studying(s)) return g.studyFor === 'junker' ? 'Cadet at the military school' : g.studyFor === 'bestuzhev' ? 'Student of the Bestuzhev Courses' : 'University student';
  const r = careerRank(g);
  if (r) return rankTitle(s, r);
  if (g.trade) return RU_TRADE_BY_ID[g.trade.id]!.name;
  if (g.cls === 'noble' && !g.former) return man(p) ? 'A gentleman of leisure' : 'A lady of society';
  if (g.cls === 'clergy' && !g.former) return man(p) ? 'Seminarian' : 'A priest’s daughter';
  return 'Day labourer';
}
export function warFor(s: GameState, y = s.year): RuWar | undefined {
  const g = RS(s);
  if (g.history === 'historical') return ruWarIn(y);
  const c = g.altWar?.[y];
  return c ? { id: `alt${y}`, from: y, to: y, name: `War with ${c}`, where: c, card: 'alt', won: true } : undefined;
}
const hard = (s: GameState) => (RS(s).hard ?? 0) > 0;
const isElection = (s: GameState) => (!hist(s) ? s.year % 5 === 1 && s.year >= 1906 : ELECTIONS.includes(s.year));
/** Who could vote, by the law of each year. */
export function canVote(s: GameState, p: Person): string | undefined {
  const g = RS(s);
  if (away(g)) return g.exile ? 'Not from exile.' : 'You are abroad.';
  if (!hist(s)) return ageOf(s, p) < 21 ? 'You must be twenty-one.' : undefined;
  if (s.year < 1917) { if (!man(p)) return 'Women cannot vote for the Duma.'; if (ageOf(s, p) < 25) return 'You must be twenty-five.'; return undefined; }
  if (ageOf(s, p) < 18) return 'You must be eighteen.';
  if (g.former && s.year < 1936) return 'As a “former person” you have been deprived of the vote.';
  return undefined;
}
/** Where a Jew might live outside the Pale, before 1917. */
function paleLock(s: GameState, g: RuState): string | undefined {
  return g.faith === 'jewish' && hist(s) && s.year < 1917 && !g.degree && g.cls !== 'merchant' ? 'Jews may live outside the Pale of Settlement only as first-guild merchants, university graduates or certain craftsmen.' : undefined;
}

// ------------------------------------------------------------ actions
export interface RuAction { id: string; label: string; group: string; locked?: string; hint?: string }
export function ruActions(s: GameState, p: Person): RuAction[] {
  const out: RuAction[] = [];
  const add = (id: string, label: string, group: string, locked?: string, hint?: string) => out.push({ id, label, group, ...(locked ? { locked } : {}), ...(hint ? { hint } : {}) });
  if (!p.alive) return out;
  const g = RS(s);
  const age = ageOf(s, p);
  const y = s.year;
  if (s.shift?.kind === 'zavod' || s.shift?.kind === 'podpolye' || s.shift?.kind === 'soldat') { add('r_continue', s.shift.kind === 'zavod' ? 'Back to the factory floor' : s.shift.kind === 'podpolye' ? 'Back to the cellar' : 'Back to the front', 'Now'); return out; }
  const once = (k: string, n = 1) => (useCount(s, k) >= n ? 'Done this year.' : undefined);
  const cash = purse(s, p);
  if (g.exile) {
    const X = g.place === 'Siberia' && y < 1918 ? 'Exile' : 'The camp';
    add('r_endure', X === 'Exile' ? 'Chop wood, read, and write letters' : 'Fell trees and survive', X, once('r_endure'));
    add('r_escape', 'Try to escape', X, once('r_escape'), X === 'Exile' ? 'Many exiles simply walked away. Many froze.' : 'Almost nobody gets out of the camps alive that way.');
    return out;
  }
  const W = 'Work';
  if (age < 6) add('r_play', 'Play in the courtyard', W, once('r_play', 2));
  else if (age < 12) {
    add('r_school', g.faith === 'jewish' ? 'Go to cheder' : g.cls === 'noble' || g.cls === 'merchant' ? 'Go to the gymnasium' : 'Go to the parish school', W, once('r_school'), g.faith === 'jewish' ? 'Hebrew letters and the Torah from the melamed.' : 'Reading, writing, arithmetic and the catechism.');
    add('r_chores', g.place === VILLAGE ? 'Mind the geese and help in the fields' : 'Fetch water and run errands', W, once('r_chores'));
  } else if (studying(s)) {
    add('r_study', g.studyFor === 'junker' ? 'Drill and tactics' : 'Lectures and the library', W, once('r_study'), `Until ${g.studyUntil}.`);
  } else {
    if (g.trade && !g.career) {
      const t = RU_TRADE_BY_ID[g.trade.id]!;
      add('r_work', `Work every hour as a ${t.name.toLowerCase()} (skill ${Math.round(g.trade.skill)})`, W, once('r_work'), 'More money and skill, at a cost to your health.');
      if (t.id === 'factory') add('r_shift', 'Work a shift at the Putilov works', W, once('r_shift', 2), `Shifts worked: ${g.shifts}.`);
      add('r_quit', 'Give up your work', W);
    } else if (!g.career) {
      for (const t of RU_TRADES) {
        const lock = t.abroad !== undefined && t.abroad !== (g.place === 'New York') ? 'Only in America.' : !t.abroad && g.place === 'New York' ? 'Not here.' : t.village && g.place !== VILLAGE ? 'Only in the village.' : !t.village && g.place === VILLAGE && t.id !== 'otkhodnik' ? 'You must go to the city for that.'
          : t.who === 'men' && !man(p) ? 'Men’s work, in these years.' : t.who === 'women' && man(p) ? 'Women’s work, in these years.' : t.cls && t.cls !== g.cls ? 'Priests come from the clergy estate and the seminary.'
          : t.degree && !g.degree ? 'You need a degree.' : t.min && p.stats.smarts < t.min ? `Needs smarts ${t.min}.` : t.from && hist(s) && y < t.from ? `Not until ${t.from}.` : undefined;
        add(`r_trade:${t.id}`, `Take up work: ${t.name.toLowerCase()}`, 'Find work', lock, t.desc);
      }
    }
    if (!g.degree && age >= 17 && age <= 26 && !away(g)) {
      if (man(p) || soviet(s)) add('r_university', `Enter the university (${money(s, P$(s, UNIVERSITY))})`, W, g.faith === 'jewish' && hist(s) && y >= 1887 && y < 1917 && p.stats.smarts < 70 ? 'The quota for Jewish students is full.' : g.former && hist(s) && y < 1936 ? 'Children of “former people” are not admitted.' : p.stats.smarts < 55 ? 'Needs smarts 55.' : cash < P$(s, UNIVERSITY) ? `You need ${money(s, P$(s, UNIVERSITY))}.` : undefined, 'Law, medicine, engineering or the sciences — four years.');
      else add('r_bestuzhev', `Enter the Bestuzhev Courses (${money(s, P$(s, UNIVERSITY))})`, W, hist(s) && y < 1878 ? 'The Higher Courses for Women open in 1878.' : p.stats.smarts < 55 ? 'Needs smarts 55.' : cash < P$(s, UNIVERSITY) ? `You need ${money(s, P$(s, UNIVERSITY))}.` : undefined, 'University teaching for women, on Vasilievsky Island.');
    }
    if (man(p) && age >= 16 && age <= 22 && !g.career && !away(g)) add('r_junker', 'Enter a military school', W, g.faith === 'jewish' && hist(s) && y < 1917 ? 'Jews could not become officers.' : p.stats.smarts < 50 ? 'Needs smarts 50.' : undefined, 'Two years, then an officer’s epaulettes.');
  }
  // --- moving
  const G = 'Moving';
  if (age >= 16 && !g.exile) {
    if (g.place !== 'St Petersburg' && g.place !== 'New York' && g.place !== 'Tashkent') add('r_tocity', `Move to ${cityName(hist(s) ? y : 1861)}`, G, once('r_moveyear') ?? paleLock(s, g), g.place === VILLAGE ? 'The commune must give you a passport, and you still owe your share of the payments.' : undefined);
    if (g.place === 'St Petersburg' && g.cls === 'peasant' && g.land > 0) add('r_tovillage', 'Go back to the village', G, once('r_moveyear'));
    if (g.place !== 'New York' && g.place !== 'Tashkent') add('r_emigrate', `Emigrate to America (${money(s, P$(s, PASSAGE))})`, G, once('r_moveyear') ?? (g.career ? 'Not while you hold a post.' : hist(s) && (y < 1881 || y > 1914) ? (y < 1881 ? 'Not many go yet.' : 'The borders are closed.') : cash < P$(s, PASSAGE) ? `You need ${money(s, P$(s, PASSAGE))}.` : undefined), 'A train to Hamburg, a ship to Ellis Island.');
    if (g.place === 'New York' && (!hist(s) || y < 1918)) add('r_return', 'Go home', G, once('r_moveyear'));
    if (g.place === 'St Petersburg' && hist(s) && y === 1942 && !g.career) add('r_evacuate', 'Evacuate across the ice of Lake Ladoga', G, undefined, 'The Road of Life: a truck across the frozen lake under German shellfire, and a train to Tashkent.');
    if (g.place === 'Tashkent' && hist(s) && y >= 1944) add('r_return', 'Go home to Leningrad', G, once('r_moveyear'));
  }
  // --- revolution
  const RV = 'The underground';
  if (age >= 16 && (!hist(s) || y < 1917) && !away(g)) {
    if (!g.revolutionary) add('r_underground', 'Join the revolutionary underground', RV, undefined, 'The People’s Will, the Socialist Revolutionaries, the Social Democrats: banned books, secret meetings, and the Okhrana watching.');
    else add('r_leaflets', 'Print and hand out leaflets', RV, once('r_leaflets'), `Leaflets printed: ${g.leaflets}. The heat on you: ${Math.round(g.heat)}.`);
  }
  // --- careers
  const C = 'Careers';
  const r = careerRank(g);
  if (g.career && r) {
    const t = g.career.track;
    const next = RU_TRACKS[t][g.career.rank + 1];
    if (next && (t !== 'army' || g.career.rank >= 3)) add('r_promote', `Seek promotion: ${rankTitle(s, next)}`, C, once('r_promote') ?? (g.standing < next.standing ? `You need standing ${next.standing}.` : next.smarts && p.stats.smarts < next.smarts ? `Needs smarts ${next.smarts}.` : undefined));
    add('r_leavecareer', t === 'army' ? 'Leave the army' : t === 'party' ? 'Hand in your Party card' : t === 'duma' ? 'Leave the Duma' : 'Retire from the service', C, t === 'army' && g.career.until && g.career.until > y ? `Your service runs until ${g.career.until}.` : t === 'army' && warFor(s) ? 'Not in wartime.' : t === 'party' && soviet(s) ? 'Nobody hands in a Party card and keeps their job — or their freedom.' : undefined);
  } else if (age >= 16 && !away(g)) {
    add('r_army', 'Volunteer for the army', C, !man(p) ? (hist(s) && y >= 1941 ? undefined : 'Women did not serve — though in 1917 there were women’s battalions.') : age > 40 ? 'Too old.' : undefined, soviet(s) ? 'The Red Army.' : 'Grey greatcoat, rifle and a sergeant-major who has served twenty years.');
    if (!soviet(s) || !hist(s)) add('r_chin', 'Enter the civil service at the bottom of the Table of Ranks', C, !man(p) ? 'Women may not hold rank.' : g.faith === 'jewish' && hist(s) ? 'Jews may not enter state service.' : p.stats.smarts < 45 ? 'Needs smarts 45.' : undefined, 'Fourteen classes, from Collegiate Registrar to Chancellor. A uniform for every one.');
    if (isElection(s) && hist(s) && y >= 1906 && y <= 1912) add('r_stand', `Stand for the Duma (${money(s, P$(s, 200))})`, C, !man(p) ? 'Women cannot stand for the Duma.' : age < 25 ? 'You must be twenty-five.' : g.standing < 40 ? 'You need standing 40.' : cash < P$(s, 200) ? `You need ${money(s, P$(s, 200))}.` : undefined, 'The electors of your curia choose the deputies.');
    if (soviet(s)) add('r_party', 'Join the Communist Party', C, g.former && y < 1936 ? 'The Party does not admit “former people”.' : g.standing < 15 ? 'You need standing 15.' : undefined, 'A Party card opens every door. It can also close them.');
  }
  const w = warFor(s);
  if (g.career?.track === 'army' && w) add('r_campaign', `Go to the front: ${w.where}`, 'War', useCount(s, 'r_campaign') ? 'You have been in action this year.' : undefined);
  else if (g.career?.track === 'army') add('r_drill', 'Drill and stand inspection', 'War', once('r_drill'));
  // --- votes
  if (isElection(s) && age >= 18) add('r_vote', hist(s) && y >= 1937 ? 'Vote (there is one candidate)' : y === 1917 && hist(s) ? 'Vote for the Constituent Assembly' : 'Vote for the Duma electors', 'Votes', once('r_vote') ?? canVote(s, p));
  // --- the town
  const T = 'The town';
  if (!away(g)) {
    add('r_banya', 'Go to the banya', T, once('r_banya'));
    add('r_worship', g.faith === 'jewish' ? 'Go to the synagogue' : g.faith === 'lutheran' ? 'Go to St Peter’s church on the Nevsky' : g.faith === 'catholic' ? 'Go to mass at St Catherine’s' : 'Go to church', T, once('r_worship'));
    if (g.place === 'St Petersburg') {
      add('r_nevsky', 'Walk on the Nevsky Prospekt', T, once('r_nevsky'));
      add('r_ballet', `Go to the ballet at the Mariinsky (${money(s, P$(s, 1))})`, T, once('r_ballet') ?? (cash < P$(s, 1) ? `You need ${money(s, P$(s, 1))}.` : undefined));
    }
    if (age >= 16) add('r_tavern', hist(s) && y >= 1914 && y <= 1924 ? 'Find some samogon' : 'Go to the traktir', T, once('r_tavern'), hist(s) && y >= 1914 && y <= 1924 ? 'Vodka is forbidden; home-brew is not hard to find.' : 'Tea from the samovar, vodka, and an organ grinder.');
    add('r_skate', 'Skate on the ice hills by the Neva', T, once('r_skate'));
  }
  // --- home
  const H = 'Home & family';
  if (age >= 16 && !p.spouseId) add('r_marry', soviet(s) ? 'Marry at the registry office' : 'Let the matchmaker find a match', H, once('r_marry'));
  return out;
}

export function ruAct(s: GameState, p: Person, id: string): string {
  const a = ruActions(s, p).find((x) => x.id === id);
  if (!a) return 'Not now.';
  if (a.locked) return a.locked;
  const g = RS(s);
  const rng = R(s);
  const [verb, arg] = id.split(':');
  switch (verb) {
    case 'r_continue': return 'CONTINUE';
    case 'r_endure': use(s, 'r_endure'); ext(p, 'stress', 4); stat(p, 'smarts', 1); return g.place === 'Siberia' && s.year < 1918 ? 'A log hut, a stove, books from home, and the long white winter.' : 'Felling trees in the snow on a ration of bread and gruel.';
    case 'r_escape': {
      use(s, 'r_escape');
      if (rng.chance(s.year < 1918 ? 0.25 : 0.04)) { delete g.exile; g.place = 'St Petersburg'; p.city = g.place; g.heat = clamp(g.heat + 30); p.trade = occupation(s, p); return 'You walked out in the spring with false papers, and reached the capital in a month.'; }
      stat(p, 'health', -10); if (!survivesAll(s, p) && rng.chance(0.1)) { playerDies(s, 'Froze trying to escape from exile'); return 'They found you in the spring.'; }
      return 'You were caught and brought back.';
    }
    case 'r_play': use(s, 'r_play'); stat(p, 'happiness', 3); return rng.pick(['You built a snow fortress in the courtyard.', 'You played knucklebones with the yard-keeper’s children.', 'You watched the ships on the Neva.']);
    case 'r_school': use(s, 'r_school'); stat(p, 'smarts', 3); return 'Lessons by heart, and a teacher with a ruler.';
    case 'r_chores': use(s, 'r_chores'); ext(p, 'fitness', 2); return 'Water from the pump, wood for the stove.';
    case 'r_study': use(s, 'r_study'); stat(p, 'smarts', 4); return 'Lectures, arguments in the corridors, and forbidden books passed from hand to hand.';
    case 'r_trade': { const t = RU_TRADE_BY_ID[arg!]!; g.trade = { id: t.id, skill: 15, since: s.year }; p.trade = t.name; return `You have taken up work: ${t.name.toLowerCase()}. ${t.desc}`; }
    case 'r_work': use(s, 'r_work'); stat(p, 'health', -3); g.trade!.skill = Math.min(100, g.trade!.skill + 4); return 'From the morning whistle to the evening one.';
    case 'r_quit': delete g.trade; p.trade = occupation(s, p); return 'You have given it up.';
    case 'r_shift': return startShift(s, p, 'zavod', 'ru_factory', 'the foreman');
    case 'r_leaflets': use(s, 'r_leaflets'); return startShift(s, p, 'podpolye', 'ru_underground', 'the committee');
    case 'r_university': spend(s, p, P$(s, UNIVERSITY), 'University fees'); g.studyUntil = s.year + 4; g.studyFor = 'university'; delete g.trade; p.trade = occupation(s, p); return 'You have enrolled at the university on Vasilievsky Island.';
    case 'r_bestuzhev': spend(s, p, P$(s, UNIVERSITY), 'Course fees'); g.studyUntil = s.year + 4; g.studyFor = 'bestuzhev'; delete g.trade; p.trade = occupation(s, p); return 'You have enrolled in the Higher Courses for Women.';
    case 'r_junker': g.studyUntil = s.year + 2; g.studyFor = 'junker'; delete g.trade; p.trade = occupation(s, p); return soviet(s) ? 'You have entered a school for Red commanders.' : 'You have entered the Pavlovsky military school.';
    case 'r_tocity': use(s, 'r_moveyear'); g.place = 'St Petersburg'; p.city = g.place; if (g.trade?.id === 'farmer') { delete g.trade; } p.trade = occupation(s, p); return `You have come to ${cityName(hist(s) ? s.year : 1861)}: stone, smoke, the river, and a corner of a rented room.`;
    case 'r_tovillage': use(s, 'r_moveyear'); g.place = VILLAGE; p.city = g.place; g.trade = { id: 'farmer', skill: 30, since: s.year }; p.trade = occupation(s, p); return 'Back to the village, the commune and the strips of rye.';
    case 'r_emigrate': use(s, 'r_moveyear'); spend(s, p, P$(s, PASSAGE), 'Passage to America'); g.place = 'New York'; p.city = g.place; g.oldTrade = g.trade; g.trade = { id: 'sweatshop', skill: 15, since: s.year }; p.trade = occupation(s, p); p.flags.rsAmerica = 1; return 'A train to Hamburg, steerage across the Atlantic, Ellis Island, and a tenement on the Lower East Side.';
    case 'r_return': use(s, 'r_moveyear'); g.place = 'St Petersburg'; p.city = g.place; if (g.trade?.id === 'sweatshop') { if (g.oldTrade) g.trade = g.oldTrade; else delete g.trade; } delete g.oldTrade; p.trade = occupation(s, p); return 'Home.';
    case 'r_evacuate': g.place = 'Tashkent'; p.city = g.place; return 'Across the ice in a lorry with its doors off, ready to jump if it broke through. Then a train for weeks, to Tashkent.';
    case 'r_underground': g.revolutionary = true; p.flags.rsRevolutionary = 1; return 'You were introduced to a circle by a student with spectacles. You swore an oath, and were given a false name and a copy of a pamphlet.';
    case 'r_army': g.oldTrade = g.trade; g.career = { track: 'army', rank: 0, since: s.year, until: s.year + 4 }; delete g.trade; p.flags.rsServed = 1; p.trade = occupation(s, p); return soviet(s) ? 'A Red Army greatcoat with a star on the cap.' : 'A grey greatcoat, a rifle, and a regimental chaplain.';
    case 'r_chin': g.career = { track: 'chin', rank: 0, since: s.year }; delete g.trade; p.trade = occupation(s, p); return 'A green uniform with brass buttons, a desk in a ministry, and thirteen classes above you.';
    case 'r_stand': {
      use(s, 'r_stand'); spend(s, p, P$(s, 200), 'An election');
      if (rng.chance(clamp(0.25 + (g.standing - 40) / 80, 0.1, 0.7))) { g.career = { track: 'duma', rank: 0, since: s.year }; p.flags.rsDuma = 1; p.trade = occupation(s, p); ext(p, 'fame', 6); log(s, 'I was elected to the State Duma.', 'big'); return 'Elected! You take your seat in the Tauride Palace.'; }
      g.standing = clamp(g.standing - 2); return 'The electors chose another man.';
    }
    case 'r_party': g.career = { track: 'party', rank: 0, since: s.year }; p.flags.rsParty = 1; p.trade = occupation(s, p); return 'A red Party card, and meetings every evening.';
    case 'r_promote': return promote(s, p);
    case 'r_leavecareer': { const was = g.career?.track; delete g.career; if (was === 'army' && g.oldTrade) { g.trade = g.oldTrade; delete g.oldTrade; } p.trade = occupation(s, p); return 'You have left.'; }
    case 'r_campaign': return startCampaign(s, p);
    case 'r_drill': use(s, 'r_drill'); ext(p, 'fitness', 3); p.skills.arms = Math.min(100, (p.skills.arms ?? 0) + 2); return 'Drill on the Field of Mars.';
    case 'r_vote': use(s, 'r_vote'); g.votes += 1; p.flags.rsVote = g.votes; return hist(s) && s.year >= 1937 ? 'You took the ballot with one name on it and put it in the box. Ninety-nine per cent turnout.' : 'You cast your vote.';
    case 'r_banya': use(s, 'r_banya'); ext(p, 'stress', -4); stat(p, 'happiness', 2); return 'Steam, birch twigs, and a roll in the snow.';
    case 'r_worship': use(s, 'r_worship'); ext(p, 'stress', -3); stat(p, 'happiness', 2); return hist(s) && s.year >= 1929 && s.year < 1943 ? 'The church is open, but a man is writing down the names of those who come.' : 'Candles, icons, and the deacon’s great voice.';
    case 'r_nevsky': use(s, 'r_nevsky'); stat(p, 'happiness', 3); return rng.pick(['Shop windows, officers, carriages, and the spire of the Admiralty at the end.', 'You saw a grand duke’s sledge go by at a gallop.', 'A queue for bread a block long.']);
    case 'r_ballet': use(s, 'r_ballet'); spend(s, p, P$(s, 1), 'The ballet'); stat(p, 'happiness', 5); return 'Swan Lake, from the gallery.';
    case 'r_tavern': use(s, 'r_tavern'); stat(p, 'happiness', 3); return 'Tea from the samovar, something stronger, and a fight you stayed out of.';
    case 'r_skate': use(s, 'r_skate'); ext(p, 'fitness', 2); stat(p, 'happiness', 3); return 'Down the ice hills on a sledge, screaming.';
    case 'r_marry': return marry(s, p);
    default: return 'Not now.';
  }
}

function promote(s: GameState, p: Person): string {
  const g = RS(s);
  const rng = R(s);
  use(s, 'r_promote');
  const t = g.career!.track;
  const next = RU_TRACKS[t][g.career!.rank + 1]!;
  const chance = clamp(0.3 + (g.standing - next.standing) / 60 + (p.stats.smarts - (next.smarts ?? 40)) / 150 + (g.cls === 'noble' && !soviet(s) ? 0.08 : 0), 0.06, 0.75);
  if (!rng.chance(chance)) { g.standing = clamp(g.standing - 1); return 'Somebody else got it.'; }
  g.career!.rank += 1; g.career!.since = s.year; delete g.career!.until;
  g.standing = clamp(g.standing + 5);
  p.trade = occupation(s, p);
  const title = rankTitle(s, next);
  if (next.id === 'actual') { p.flags.rsExcellency = 1; ext(p, 'fame', 8); log(s, 'I am an Actual State Counsellor: “Your Excellency”, and a hereditary noble.', 'big'); }
  if (next.id === 'minister') { ext(p, 'fame', 15); addFact(s, p.id, 'fame', 'became a minister of the Tsar', true, [], 9); }
  if (next.id === 'cc') { ext(p, 'fame', 12); addFact(s, p.id, 'fame', 'sat on the Central Committee', true, [], 8); }
  log(s, `I became ${title}.`, 'big');
  return `You are ${title} now.`;
}

function marry(s: GameState, p: Person): string {
  const g = RS(s);
  const rng = R(s);
  use(s, 'r_marry');
  const sp = birth(s, { birthYear: s.year - (man(p) ? rng.int(17, 24) : rng.int(20, 32)), gender: man(p) ? 'female' : 'male', place: g.place, cls: g.cls, faith: rng.chance(0.85) ? g.faith : 'orthodox' });
  sp.sig = true; sp.flags.keep = 1;
  if (man(p)) sp.last = gendered(stem(p.last), true); else p.last = gendered(stem(sp.last), true);
  sp.trade = man(p) ? (g.place === VILLAGE ? 'Peasant farmer' : 'Keeping house') : rng.pick(['Factory hand', 'Carpenter', 'Cabman', 'Shop assistant', 'Office clerk']);
  relate(s, p, sp, 'spouse', 'spouse', rng.int(35, 70), rng.int(35, 70)); p.spouseId = sp.id; sp.spouseId = p.id;
  stat(p, 'happiness', 5);
  return `You married ${fullName(sp)}. ${soviet(s) ? 'Five minutes at the registry office, and a party in a communal flat.' : g.faith === 'jewish' ? 'Under the canopy, and dancing until morning.' : 'Crowns held over your heads in church, and a wedding feast that lasted three days.'}`;
}

// ------------------------------------------------------------ the factory and the underground (played as situations)
function startShift(s: GameState, p: Person, kind: 'zavod' | 'podpolye', deck: string, boss: string): string {
  const g = RS(s);
  const rng = R(s);
  if (kind === 'zavod') use(s, 'r_shift');
  const cards = rng.shuffle([...deckCards(s, deck)]).slice(0, 3).map((c) => c.id);
  const names = shiftNames(s, p);
  names.boss = boss;
  s.shift = {
    kind, track: g.trade?.id ?? kind, decks: [deck], cards, step: 0, score: 0, ok: 0, perf: 0, earned: 0, names, notes: [],
    tier: Math.round(clamp(kind === 'zavod' ? 25 + (g.trade?.skill ?? 0) / 2 : 25 + g.leaflets * 3 + p.stats.smarts / 4)),
    camp: { id: `${kind}${s.year}`, name: kind === 'zavod' ? 'A shift at the Putilov works' : 'A night in the underground', where: cityName(s.year), days: 1, kind, won: true, role: 'soldier', how: 'volunteer', valour: 0, plunder: 0, ransom: 0 },
  };
  return kind === 'zavod' ? 'ZAVOD' : 'PODPOLYE';
}
function finishWork(s: GameState, p: Person, sh: ActiveShift): string {
  const g = RS(s);
  const camp = sh.camp!;
  if (camp.fell || p.stats.health <= 0) {
    if (survivesAll(s, p)) p.stats.health = Math.max(15, p.stats.health);
    else { playerDies(s, sh.kind === 'zavod' ? 'An accident at the works' : 'Shot resisting arrest'); return sh.kind === 'zavod' ? 'The machine caught you.' : 'The gendarmes fired.'; }
  }
  if (sh.kind === 'zavod') {
    g.shifts += 1;
    if (g.trade) g.trade.skill = Math.min(100, g.trade.skill + 1 + camp.valour);
    const extra = Math.round(P$(s, 2) * (0.5 + camp.valour / 2));
    pay(s, p, extra, 'Work', 'Piecework bonus');
    return `The whistle went at last. ${money(s, extra)} in piecework.`;
  }
  g.leaflets += 1;
  g.heat = clamp(g.heat + 6 + (camp.valour < 2 ? 6 : 0));
  g.standing = clamp(g.standing + Math.min(4, camp.valour));
  return camp.valour >= 3 ? 'The leaflets were on every factory gate on the Vyborg side by morning.' : 'The leaflets went out. You do not know who read them.';
}
SHIFT_HOOKS.zavod = finishWork;
SHIFT_HOOKS.podpolye = finishWork;

// ------------------------------------------------------------ war (played as situations)
function startCampaign(s: GameState, p: Person): string {
  const g = RS(s);
  const rng = R(s);
  const w = warFor(s)!;
  use(s, 'r_campaign');
  const pick = (deck: string, taken: string[]) => { const pool = deckCards(s, deck).filter((c) => !taken.includes(c.id)); return pool.length ? rng.pick(pool).id : undefined; };
  const decks = ['ru_march', 'ru_battle', 'ru_named', 'ru_after'];
  const cards: string[] = [];
  for (const d of decks) { const id = d === 'ru_named' ? `ru_named.${w.card}` : pick(d, cards); if (id) cards.push(id); }
  const names = shiftNames(s, p);
  names.boss = soviet(s) ? 'the commissar' : 'the company commander';
  s.shift = {
    kind: 'soldat', track: careerRank(g)?.id ?? 'soldier', decks, cards, step: 0, score: 0, ok: 0, perf: 0, earned: 0, names, notes: [],
    tier: Math.round(clamp(25 + g.campaigns * 4 + (p.skills.arms ?? 0) / 2 + (g.career?.rank ?? 0) * 5)),
    camp: { id: `${w.id}${s.year}`, name: w.name, where: w.where, days: 0, kind: 'soldier', won: w.won, role: 'soldier', how: 'levy', valour: 0, plunder: 0, ransom: 0 },
  };
  return 'SOLDAT';
}
function finishCampaign(s: GameState, p: Person, sh: ActiveShift): string {
  const camp = sh.camp!;
  const g = RS(s);
  const rng = R(s);
  const w = warFor(s);
  const deadly = w?.deadly ?? 1;
  if (camp.fell || p.stats.health <= 0 || (rng.chance(0.035 * deadly) && !survivesAll(s, p))) {
    if (survivesAll(s, p)) p.stats.health = Math.max(15, p.stats.health);
    else { playerDies(s, rng.chance(0.3) ? 'Typhus, at the front' : `Killed in action in ${camp.where}`); return 'Your name is on a list somewhere.'; }
  }
  g.campaigns += 1;
  p.flags.rsCampaigns = (p.flags.rsCampaigns ?? 0) + 1;
  if (w?.id === 'shipka') p.flags.rsShipka = 1;
  if (w?.id === 'berlin') p.flags.rsBerlin = 1;
  const lines: string[] = [];
  if (camp.valour >= 4 && rng.chance(0.15)) { p.flags.rsMedal = 1; ext(p, 'fame', 6); g.standing = clamp(g.standing + 8); lines.push(soviet(s) ? 'You have been made a Hero of the Soviet Union.' : 'You have been awarded the Cross of St George.'); }
  p.skills.arms = Math.min(100, (p.skills.arms ?? 0) + 3);
  g.standing = clamp(g.standing + Math.min(6, camp.valour * 2));
  const next = RU_TRACKS.army[(g.career?.rank ?? 0) + 1];
  if (g.career?.track === 'army' && next && g.career.rank < 2 && g.standing >= next.standing && rng.chance(0.3 + camp.valour * 0.08)) {
    g.career.rank += 1; g.career.since = s.year; p.trade = occupation(s, p);
    lines.push(`You have been made ${next.title.toLowerCase()}.`);
  }
  log(s, `I came back from ${camp.where}.`, camp.won ? 'good' : 'neutral');
  return ['You came back.', ...lines].join(' ');
}
SHIFT_HOOKS.soldat = finishCampaign;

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

function arrest(s: GameState, p: Person, why: string, shoot: number): boolean {
  const g = RS(s);
  const rng = R(s);
  if (!survivesAll(s, p) && rng.chance(shoot)) { playerDies(s, why); return true; }
  const yrs = soviet(s) ? rng.int(8, 10) : rng.int(3, 5);
  g.exile = yrs; g.oldTrade = g.oldTrade ?? g.trade; delete g.trade; delete g.career; g.heat = 0;
  g.place = soviet(s) ? 'Kolyma' : 'Siberia'; p.city = g.place; p.flags.rsExiled = 1; p.trade = occupation(s, p);
  news(s, soviet(s) ? `Arrested in the night. Ten minutes’ questioning, a confession, and ${yrs} years in the camps of Kolyma.` : `Arrested by the gendarmes, and sentenced by administrative order: ${yrs} years of exile in Siberia.`, 'bad');
  return false;
}

// ------------------------------------------------------------ the year turns
export function ruYear(s: GameState): string[] {
  const p = player(s);
  if (!p.alive) return [];
  const g = RS(s);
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
    if (g.place === 'Kolyma' && !survivesAll(s, p) && rng.chance(0.12)) { playerDies(s, 'Died in the camps of Kolyma'); return g.news; }
    if (!g.exile) { delete g.exile; const wasCamp = g.place === 'Kolyma'; g.place = 'St Petersburg'; p.city = g.place; if (g.oldTrade) { g.trade = g.oldTrade; delete g.oldTrade; } p.flags.rsSiberia = 1; p.trade = occupation(s, p); news(s, wasCamp ? 'Released. Thin, grey and silent, you came back to a city that did not ask where you had been.' : 'Your term of exile is over. You came back by train, older, with a beard and a trunk of books.', 'big'); }
  }
  if (g.studyUntil && s.year >= g.studyUntil) {
    const was = g.studyFor;
    delete g.studyUntil; delete g.studyFor;
    if (was === 'junker') { g.career = { track: 'army', rank: 3, since: s.year }; p.flags.rsServed = 1; news(s, soviet(s) ? 'You are a Red commander now: a lieutenant.' : 'You have your officer’s epaulettes: ensign.', 'big'); }
    else { g.degree = true; if (was === 'bestuzhev') p.flags.rsBestuzhev = 1; news(s, 'You have your diploma.', 'big'); }
    p.trade = occupation(s, p);
  }
  if (g.career?.track === 'army' && g.career.until && s.year >= g.career.until && g.career.rank < 3 && !warFor(s)) {
    delete g.career; if (g.oldTrade) { g.trade = g.oldTrade; delete g.oldTrade; } p.trade = occupation(s, p);
    news(s, 'Your service is over. You have gone home a reservist.', 'neutral');
  }
  const age = ageOf(s, p);
  const w = warFor(s);
  // the draft
  if (hist(s) && man(p) && !g.career && !studying(s) && !away(g) && s.year >= 1874) {
    const fresh = age === 20 && rng.chance(0.3) && !w;
    const war = !!w && age >= 19 && age <= (s.year >= 1939 ? 50 : 43) && rng.chance(0.45);
    if (fresh || war) {
      g.oldTrade = g.trade; delete g.trade;
      g.career = { track: 'army', rank: 0, since: s.year, until: s.year + (war ? 2 : 4) }; p.flags.rsServed = 1; p.trade = occupation(s, p);
      news(s, war ? (soviet(s) ? 'Your call-up papers have come. The Red Army needs every man.' : 'Mobilisation: your class has been called to the colours.') : 'The lot has fallen on you: four years in the army.', 'big');
    }
  }
  // the Okhrana
  if (g.revolutionary && hist(s) && s.year < 1917 && !away(g) && rng.chance(g.heat / 300)) { if (arrest(s, p, 'Hanged in the Schlüsselburg fortress', 0.03)) return g.news; }
  if (g.revolutionary && !away(g)) g.heat = clamp(g.heat - 4);
  // redemption payments
  if (g.redemption && hist(s) && s.year >= 1907) { delete g.redemption; news(s, 'The redemption payments are cancelled. The land is yours — or the commune’s.', 'good'); }
  if (rng.chance(0.04)) { g.hard = 1; news(s, rng.pick(['The Neva flooded the lower town in November.', 'A cholera summer: the hospitals full, and the water carts doused with lime.', 'A winter of forty below.']), 'bad'); }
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
  const g = RS(s);
  const rng = R(s);
  const h = head(s, p);
  const hh = household(s, h).reduce((n, x) => n + (ageOf(s, x) < 12 ? 0.4 : 1), 0);
  const notes: string[] = [];
  const pl = hist(s) ? priceLevel(s.year) : 1;
  const lean = hard(s) ? 0.7 : 1;
  let income = 0;
  if (g.exile) { notes.push(g.place === 'Kolyma' ? 'A year in the camps.' : 'A year in exile, on the government’s allowance of a few rubles a month.'); }
  else {
    if (g.land > 0 && g.place === VILLAGE) { const crop = Math.round(RUB(g.land * LAND_YIELD) * pl * rng.float(0.7, 1.2) * lean); pay(s, h, crop, 'Farm', 'Rye, oats and flax from the allotment'); income += crop; }
    if (g.trade && !studying(s) && ageOf(s, p) >= 12 && !g.career) {
      const t = RU_TRADE_BY_ID[g.trade.id]!;
      const earn = Math.round(RUB(t.pay * (0.55 + g.trade.skill / 120) * (useCount(s, 'r_work') ? 1.2 : 1)) * (t.abroad ? 1 : pl) * (t.id === 'farmer' ? lean : 1));
      pay(s, h, earn, 'Work', `A year as a ${t.name.toLowerCase()}`); income += earn;
      g.trade.skill = Math.min(100, g.trade.skill + 1);
    }
    const r = careerRank(g);
    if (r) { const earn = Math.round(RUB(r.pay) * pl); pay(s, h, earn, 'Work', `As ${rankTitle(s, r)}`); income += earn; }
    else if (!g.trade && !studying(s) && ageOf(s, p) >= 16 && !(g.cls === 'noble' && !g.former) && !(g.cls === 'clergy' && man(p) && !g.former)) { const earn = Math.round(RUB(rng.int(70, 100)) * pl * lean); pay(s, h, earn, 'Work', 'Day labour'); income += earn; }
  }
  if (g.cls === 'noble' && !g.former) { const r2 = Math.round(RUB(hist(s) && s.year < 1861 ? 3000 : rng.int(1600, 2200)) * pl); pay(s, h, r2, 'Property', 'The estate, rents and the redemption bonds'); income += r2; }
  if (g.cls === 'clergy' && !g.former && !g.trade && man(p) && !g.career) { const r2 = Math.round(RUB(rng.int(150, 220)) * pl); pay(s, h, r2, 'Work', 'Fees for services, and the parish glebe'); income += r2; }
  const sp = person(s, h.spouseId);
  if (sp?.alive && ageOf(s, sp) >= 16 && ageOf(s, sp) <= 60 && !(g.cls === 'noble' && !g.former) && !g.exile) {
    const [lo, hi] = man(sp) ? (g.place === 'New York' ? [350, 500] : g.place === VILLAGE ? [40, 60] : ({ townsman: [160, 200], merchant: [300, 450], clergy: [150, 250], peasant: [120, 160] } as Record<string, [number, number]>)[g.cls] ?? [150, 190]) : soviet(s) ? [120, 170] : g.place === VILLAGE ? [35, 60] : [25, 55];
    const add = Math.round(RUB(rng.int(lo, hi)) * (g.place === 'New York' ? 1 : pl)); pay(s, h, add, 'Work', `${sp.first}’s ${man(sp) ? 'wages' : soviet(s) ? 'wages at the factory' : 'sewing and washing'}`); income += add;
  }
  const kids = household(s, h).filter((x) => x !== p && ageOf(s, x) >= 12 && ageOf(s, x) < 16).length;
  if (kids && !(g.cls === 'noble' && !g.former)) { const m = Math.round(RUB(20) * pl * kids); pay(s, h, m, 'Work', 'The older children’s earnings'); income += m; }
  const redemption = g.redemption && g.place === VILLAGE ? Math.round(RUB(g.land * 4) * pl) : 0;
  const living = g.exile ? Math.round(RUB(10) * pl) : Math.round(RUB((10 + hh * KEEP_ADULT * (g.place === VILLAGE ? 0.45 : 1)) * (g.place === 'New York' ? 1 : pl) * (g.place === 'New York' ? 3 : 1) + (g.cls === 'noble' && !g.former ? 1200 * pl : 0)) + redemption);
  pay(s, h, -living, 'Living', `Bread, fuel, rent and the doctor for ${s.year}${redemption ? ', and the redemption payment' : ''}`);
  if (hard(s)) notes.push('A hard year.');
  if (h.cash < 0) {
    notes.push('We pawned the samovar.');
    if (h.cash < -RUB(100) * pl && g.land > 0 && g.place === VILLAGE) { g.land -= 1; notes.push('The commune took back a strip of our land for the arrears.'); h.cash = Math.max(h.cash, -RUB(50) * pl); }
  }
  for (const t of notes) log(s, t, 'neutral');
  return [`${s.year}: ${money(s, income)} came in; the household cost ${money(s, living)}.`, ...notes].join(' ');
}

function people(s: GameState, p: Person): void {
  const g = RS(s);
  const rng = R(s);
  const siege = hist(s) && (s.year === 1942 || s.year === 1943) && g.place === 'St Petersburg';
  const plague = !hist(s) ? 1 : s.year === 1892 ? 1.4 : s.year >= 1918 && s.year <= 1921 ? 1.6 : siege ? 3 : 1;
  for (const o of Object.values(s.people)) {
    if (!o.alive || o.id === p.id || o.country !== RU_C) continue;
    const a = ageOf(s, o);
    const q = (a < 1 ? 0.2 : a < 5 ? 0.035 : a < 15 ? 0.005 : 0.008 * Math.exp(0.06 * (a - 20))) * plague * (hist(s) && s.year >= 1946 ? 0.7 : 1);
    const fam = p.rels[o.id] && ['parent', 'child', 'spouse', 'sibling'].includes(p.rels[o.id]!.kind);
    if (rng.chance(Math.min(0.6, q)) && !(fam && cheatOn(s, 'protectFamily'))) {
      o.alive = false; o.deathYear = s.year;
      o.deathCause = siege ? 'Starvation in the siege' : plague > 1 ? (s.year >= 1918 ? 'Typhus' : 'Cholera') : a < 5 ? rng.pick(['Diphtheria', 'Scarlet fever', 'Measles']) : a > 65 ? 'Old age' : rng.pick(['Tuberculosis', 'Tuberculosis', 'Typhoid', 'Pneumonia', 'A stroke', 'Drink']);
      if (p.rels[o.id]) news(s, `${fullName(o)} died (${o.deathCause.toLowerCase()}).`, fam ? 'bad' : 'neutral');
      if (fam) stat(p, 'happiness', -12);
      if (fam && p.parents.includes(o.id) && o.cash > 0) { pay(s, p, o.cash, 'Inheritance', `From ${fullName(o)}`); o.cash = 0; }
    }
  }
  const sp = person(s, p.spouseId);
  const mother = p.gender === 'female' ? p : sp?.gender === 'female' ? sp : undefined;
  const father = mother === p ? sp : p;
  if (sp?.alive && mother && father && !g.exile && ageOf(s, mother) >= 17 && ageOf(s, mother) <= 42 && rng.chance(hist(s) && s.year >= 1930 ? 0.15 : 0.25)) {
    const kid = birth(s, { birthYear: s.year, parents: [father, mother], place: g.place, last: stem(father.last), cls: g.cls, faith: g.faith });
    kid.sig = true; kid.trade = 'Child'; kid.flags.keep = 1;
    relate(s, p, kid, 'child', 'parent', 90, 90);
    relate(s, sp, kid, 'child', 'parent', 90, 90);
    news(s, `${kid.first} was born.`, 'big');
    if (mother === p && !survivesAll(s, p) && rng.chance(0.01)) { playerDies(s, 'Childbirth'); return; }
  }
  const age = ageOf(s, p);
  applyYearCheats(s, p);
  stat(p, 'health', ((86 - Math.max(0, age - 25) * 0.85) - p.stats.health) * 0.25);
  if (age > 30) stat(p, 'looks', -rng.float(0, 1.1));
  if (siege && g.career?.track !== 'army') stat(p, 'health', -25);
  const q = (age < 1 ? 0.12 : age < 5 ? 0.025 : age < 15 ? 0.004 : 0.007 * Math.exp(0.06 * (age - 20))) * clamp(Math.exp((60 - p.stats.health) / 25), 0.4, 6) * Math.min(plague, 2);
  if (!survivesAll(s, p) && (p.stats.health <= 0 || rng.chance(Math.min(0.6, q)))) { playerDies(s, siege ? 'Starvation in the siege of Leningrad' : plague > 1 && s.year >= 1918 ? 'Typhus' : age > 65 ? 'Old age' : rng.pick(['Tuberculosis', 'Typhoid', 'Pneumonia', 'A stroke'])); return; }
  if (survivesAll(s, p) && p.stats.health <= 0) p.stats.health = 1;
}

function chronicle(s: GameState, p: Person): void {
  const g = RS(s);
  if (!hist(s)) return;
  const rng = R(s);
  for (const c of RU_CHRONICLE) {
    if (c.y !== s.year || g.seen.includes(c.id)) continue;
    g.seen.push(c.id);
    news(s, c.text, c.tone);
    if (g.place === 'New York') continue;
    switch (c.fx) {
      case 'emancipation': if (g.cls === 'noble') news(s, 'Your family’s serfs are free. The government will pay for their land in bonds; the peasants will pay the government.', 'neutral'); break;
      case 'pogrom': if (g.faith === 'jewish') { stat(p, 'happiness', -12); news(s, 'Letters from cousins in the south: houses burned, a synagogue wrecked, a neighbour killed.', 'bad'); } break;
      case 'mayLaws': if (g.faith === 'jewish') stat(p, 'happiness', -5); break;
      case 'famine': g.hard = Math.max(g.hard ?? 0, 1); break;
      case 'october':
        if (g.cls === 'noble' || g.cls === 'merchant' || g.cls === 'clergy') { g.former = true; news(s, 'You are a “former person” now: your class is abolished, your property is the people’s, and your ration card is the lowest category.', 'bad'); }
        { const keep = RUB(200) * priceLevel(s.year); const h = head(s, p); if (h.cash > keep) { const lost = h.cash - keep; h.cash = keep; news(s, `The banks have been nationalised. ${money(s, lost)} of your savings is gone.`, 'bad'); } }
        if (g.career?.track === 'chin' || g.career?.track === 'duma') { delete g.career; p.trade = occupation(s, p); news(s, 'The ranks and the Duma are abolished. You have no post.', 'bad'); }
        if (g.revolutionary) { g.career = { track: 'party', rank: 0, since: s.year }; g.standing = clamp(g.standing + 15); p.flags.rsParty = 1; p.trade = occupation(s, p); news(s, 'The underground is the government now. You are an Old Bolshevik, with a Party card numbered in the low thousands.', 'big'); }
        if (g.trade?.id === 'trader' || g.trade?.id === 'priest' || g.trade?.id === 'lawyer') { delete g.trade; p.trade = occupation(s, p); }
        break;
      case 'civilwar': g.hard = Math.max(g.hard ?? 0, 3); break;
      case 'collectivize':
        if (g.place === VILLAGE) {
          if (g.land >= 6) { g.land = 0; arrest(s, p, 'Shot as a kulak', 0.1); if (!p.alive) return; news(s, 'Your family has been declared kulaks: everything taken, and a cattle truck to the north.', 'bad'); }
          else { g.land = 0; news(s, 'Your strips, your horse and your cow belong to the collective farm now.', 'bad'); }
        }
        break;
      case 'terror': {
        const r = g.career ? careerRank(g) : undefined;
        const risk = g.career?.track === 'party' && (g.career.rank >= 1 || p.flags.rsRevolutionary) ? 0.3 : g.career?.track === 'army' && (g.career.rank ?? 0) >= 3 ? 0.2 : g.former ? 0.12 : g.faith !== 'orthodox' ? 0.06 : 0.02;
        if (g.place !== 'Tashkent' && rng.chance(risk)) { if (arrest(s, p, `Shot in 1937${r ? `, a ${rankTitle(s, r).toLowerCase()}` : ''}`, 0.5)) return; }
        break;
      }
      case 'siegeend': if (g.place === 'St Petersburg' && g.seen.includes('barbarossa')) { p.flags.rsRoadOfLife = 1; news(s, 'You lived through the siege.', 'big'); } break;
      case 'victory': stat(p, 'happiness', 10); break;
      default: break;
    }
  }
}

function rollAlt(s: GameState): void {
  const g = RS(s);
  const rng = R(s);
  g.altWar ??= {};
  if (rng.chance(0.06)) g.altWar[s.year] = rng.pick(['Turkey', 'Sweden', 'Austria', 'a rising in the Caucasus']);
  for (const k of Object.keys(g.altWar)) if (Number(k) < s.year - 3) delete g.altWar[Number(k)];
}

/** Plain numbers for the screen. */
export function ruView(s: GameState) {
  const g = RS(s);
  const p = player(s);
  const w = warFor(s);
  const r = careerRank(g);
  return {
    year: yearLabel(s.year), ruler: rulerOf(s.year), cls: RU_CLASS_NAME[g.cls], faith: RU_FAITH_NAME[g.faith].split(' (')[0]!, place: placeName(s, g),
    land: g.land, redemption: g.redemption, degree: !!g.degree, studying: g.studyUntil, studyFor: g.studyFor, exile: g.exile, former: !!g.former, revolutionary: !!g.revolutionary, heat: g.revolutionary ? Math.round(g.heat) : undefined,
    standing: Math.round(g.standing), trade: g.trade ? { ...g.trade, name: RU_TRADE_BY_ID[g.trade.id]!.name } : undefined,
    career: r ? rankTitle(s, r) : undefined, war: w ? { name: w.name, where: w.where } : undefined, hard: hard(s), vote: !canVote(s, p), election: isElection(s),
    campaigns: g.campaigns, shifts: g.shifts, leaflets: g.leaflets, news: g.news, purse: purse(s, p),
  };
}

export function ruHeir(s: GameState, h: Person): void {
  const g = RS(s);
  delete g.career; delete g.studyUntil; delete g.studyFor; delete g.oldTrade; delete g.revolutionary; delete g.exile;
  if (g.place === 'Siberia' || g.place === 'Kolyma') { g.place = 'St Petersburg'; h.city = g.place; }
  if (g.trade && RU_TRADE_BY_ID[g.trade.id]!.who === 'men' && !man(h)) delete g.trade;
  if (g.trade && RU_TRADE_BY_ID[g.trade.id]!.who === 'women' && man(h)) delete g.trade;
  if (g.trade && RU_TRADE_BY_ID[g.trade.id]!.degree) delete g.trade;
  delete g.degree;
  g.heat = 0; g.campaigns = 0; g.leaflets = 0; g.shifts = 0; g.votes = 0;
  g.standing = Math.round(g.standing * 0.7);
  h.trade = occupation(s, h);
}
ERA_HOOKS.ruHeir = ruHeir;
