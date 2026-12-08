// Joseon Korea: a life from 1592, lived a year at a time, from the Japanese
// invasions and Admiral Yi through the Manchu wars, the factional purges, the
// reforming kings, the Catholic martyrs and the Donghak, to the opening of the
// ports, the end of slavery and the examinations in 1894, and annexation in 1910.
// Trade at the five-day markets and, for a slave, run for freedom (both played as
// situations); go to war (played as situations); sit the examinations, rise in
// the King's service, enter the palace as a maid, or shave your head for a
// mountain temple. The rules of the time apply: birth decided almost everything;
// only yangban sat the civil examination in practice; slaves served their masters
// and gave them half of what they earned; commoners paid the military cloth tax;
// monks could not enter the capital from 1623 to 1895. Deterministic: R(s) only.
import type { GameState, Person, Gender, ActiveShift } from '../types.js';
import type { JsState } from './jstypes.js';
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
  NYG, JS_START, JS_C, SEOUL, FARM, TEMPLE, EXILE, UIJU, JS_CLASS_NAME, JS_FAITH_NAME, FACTION_NAME, rulerOf, JS_CHRONICLE, jsWarIn, JS_TRADES, JS_TRADE_BY_ID,
  JS_TRACKS, priceLevel, KEEP_ADULT, SEOWON, CERTIFICATE, FREEDOM,
  type JsClass, type JsFaith, type JsFaction, type JsWar, type JsRank,
} from '../../content/joseon.js';

export function JS(s: GameState): JsState { if (!s.jos) throw new Error('Not a Joseon game'); return s.jos; }
export const yearLabel = (y: number): string => `${y}`;
const man = (p: Person) => p.gender === 'male';
const hist = (s: GameState) => JS(s).history === 'historical';
export function careerRank(g: JsState): JsRank | undefined { return g.career ? JS_TRACKS[g.career.track][g.career.rank] : undefined; }
export function rankTitle(r: JsRank, p: Person): string { return !man(p) && r.female ? r.female : r.title; }
const examsOpen = (s: GameState) => !(hist(s) && s.year >= 1894);
const examYear = (s: GameState) => s.year % 3 === 0;
/** Monks were barred from the capital from 1623 until 1895. */
const monkBan = (s: GameState) => hist(s) && s.year >= 1623 && s.year < 1895;
const uibyeongYear = (s: GameState) => hist(s) && ((s.year >= 1592 && s.year <= 1598) || (s.year >= 1895 && s.year <= 1896) || (s.year >= 1905 && s.year <= 1910));
const imjin = (s: GameState) => hist(s) && s.year >= 1592 && s.year <= 1598;

const SURNAMES = ['Kim', 'Yi', 'Bak', 'Choe', 'Jeong', 'Gang', 'Jo', 'Yun', 'Jang', 'Im', 'Han', 'Sin', 'Seo', 'Gwon', 'Hwang', 'An', 'Song', 'Hong', 'Yu', 'Heo'];
const JUNGIN = ['Hyeon', 'Yi', 'Kim', 'Jo', 'Byeon', 'Jeong', 'O'];
const GIVEN = {
  male: ['Sun-sin', 'Deok-su', 'Man-sik', 'Seong-ho', 'Ik-su', 'Jae-u', 'Si-min', 'Yun-sik', 'Mun-su', 'Chang-hyeon', 'Gwang-su', 'Sang-hun', 'Jeong-hui', 'Hong-do'],
  female: ['Ok-hui', 'Bun-i', 'Gap-sun', 'Seol-hwa', 'Chun-hyang', 'Mae-hwa', 'Yeon-hwa', 'Man-deok', 'Hyang-i', 'Sun-i', 'Kkot-nim', 'Jeong-ae'],
};
const LOWBORN = {
  male: ['Dol-swe', 'Mak-dong', 'Bok-dong', 'Gae-dong', 'Eok-swe', 'Ttol-i', 'Bawi', 'Sam-dol'],
  female: ['Mak-nyeo', 'Bun-ye', 'Seom-i', 'Ggeut-nyeo', 'Ok-ji', 'Sun-dan', 'Gap-i'],
};
function birth(s: GameState, o: { birthYear: number; gender?: Gender; parents?: Person[]; place: string; first?: string; last?: string; cls: JsClass }): Person {
  const x = makePerson(s, { birthYear: o.birthYear, country: JS_C, city: o.place, wealthClass: 1, ...(o.parents ? { parents: o.parents } : {}), ...(o.gender ? { gender: o.gender } : {}), ...(o.first ? { first: o.first } : {}) });
  const given = o.cls === 'nobi' ? LOWBORN : GIVEN;
  if (!o.first) { const taken = takenNames(s, o.parents ?? []); const pool = (x.gender === 'male' ? given.male : given.female).filter((n) => !taken.has(n)); x.first = R(s).pick(pool.length ? pool : x.gender === 'male' ? given.male : given.female); }
  x.last = o.last ?? R(s).pick(o.cls === 'jungin' ? JUNGIN : SURNAMES);
  x.flags.sf = 1;
  if (!o.parents?.length) { const rng = R(s); x.look.skin = rng.int(1, 3); x.look.hairColor = 0; x.look.eyes = rng.pick([4, 4, 4, 0]); }
  return x;
}
function distinct(s: GameState, x: Person, me: Person): void {
  if (x.first !== me.first) return;
  const pool = (x.gender === 'male' ? GIVEN.male : GIVEN.female).filter((n) => n !== me.first);
  x.first = R(s).pick(pool);
}

// ------------------------------------------------------------ a new life
export interface JsStart { seed?: number; first?: string; gender?: Gender; cls?: JsClass; faith?: JsFaith; start?: 'born' | 'youth' | 'adult'; history?: 'historical' | 'alternate' }
const START: Record<JsClass, { cash: number; standing: number; trade?: string; father: string }> = {
  yangban: { cash: 300, standing: 55, father: 'A scholar of the yangban' },
  jungin: { cash: 120, standing: 35, father: 'Interpreter of Chinese' },
  farmer: { cash: 5, standing: 10, trade: 'tenant', father: 'Tenant farmer' },
  merchant: { cash: 80, standing: 20, trade: 'shopkeeper', father: 'Shopkeeper on Jongno' },
  nobi: { cash: 0, standing: 0, trade: 'houseslave', father: 'House slave' },
};

export function newJsGame(o: JsStart = {}): GameState {
  const seed = (o.seed ?? Math.floor(Math.random() * 2 ** 31)) >>> 0;
  const s = emptyState(seed, JS_START);
  s.era = 'joseon';
  const rng = R(s);
  const faith: JsFaith = o.faith === 'buddhist' ? 'buddhist' : 'confucian';
  const cls: JsClass = o.cls ?? 'farmer';
  const st = START[cls];
  const place = cls === 'farmer' ? FARM : SEOUL;
  const myAge = o.start === 'born' ? 0 : o.start === 'adult' ? 20 : 16;
  const fam = rng.pick(cls === 'jungin' ? JUNGIN : SURNAMES);
  const father = birth(s, { birthYear: JS_START - myAge - rng.int(22, 36), gender: 'male', place, last: fam, cls });
  const mother = birth(s, { birthYear: JS_START - myAge - rng.int(16, 25), gender: 'female', place, cls });
  relate(s, father, mother, 'spouse', 'spouse', rng.int(40, 75)); father.spouseId = mother.id; mother.spouseId = father.id;
  const me = birth(s, { birthYear: JS_START - myAge, parents: [father, mother], place, last: fam, cls, ...(o.gender ? { gender: o.gender } : {}), ...(o.first ? { first: o.first } : {}) });
  s.playerId = me.id; me.wasPlayer = true; me.sig = true;
  relate(s, me, father, 'parent', 'child', 70, 80);
  relate(s, me, mother, 'parent', 'child', 80, 85);
  for (let i = 0; i < rng.int(1, 4); i++) {
    const sb = birth(s, { birthYear: Math.max(mother.birthYear + 15, JS_START - rng.int(Math.max(0, myAge - 8), myAge + 8)), parents: [father, mother], place, last: fam, cls });
    if (ageOf(s, sb) < 0) continue;
    relate(s, me, sb, 'sibling', 'sibling', rng.int(45, 80)); sb.sig = true; sb.flags.keep = 1;
  }
  for (const x of [father, mother]) { x.sig = true; x.flags.keep = 1; }
  father.trade = st.father;
  mother.trade = cls === 'farmer' ? 'Tenant farmer' : cls === 'nobi' ? 'House slave' : 'Keeping the inner rooms';
  const patron = birth(s, { birthYear: JS_START - rng.int(40, 58), gender: 'male', place, cls: cls === 'yangban' || cls === 'nobi' || cls === 'farmer' ? 'yangban' : cls });
  patron.trade = cls === 'nobi' ? 'Your master' : cls === 'farmer' ? 'The landlord' : cls === 'yangban' ? 'A minister, your father’s old classmate' : cls === 'jungin' ? 'The head of the Office of Interpreters' : 'The head of the shopkeepers’ guild';
  distinct(s, patron, me);
  patron.sig = true; patron.flags.keep = 1; patron.cash = NYG(500);
  relate(s, me, patron, 'boss', 'coworker', cls === 'nobi' ? 20 : 40, 35);
  for (let i = 0; i < 5; i++) {
    const n = birth(s, { birthYear: JS_START - myAge - rng.int(-4, 10), place, cls: cls === 'yangban' ? 'merchant' : cls });
    distinct(s, n, me);
    n.trade = ageOf(s, n) < 12 ? 'Child' : rng.pick(cls === 'farmer' ? ['Tenant farmer', 'Tenant farmer', 'Hired farmhand'] : cls === 'nobi' ? ['House slave', 'House slave', 'Butcher'] : ['Peddler', 'Potter', 'Carpenter', 'Blacksmith', 'Seamstress', 'Tavern keeper']);
    n.sig = true; n.flags.keep = 1;
    if (myAge >= 6) relate(s, me, n, 'friend', 'friend', rng.int(35, 65));
  }
  let tradeId = st.trade;
  if (tradeId && !man(me) && JS_TRADE_BY_ID[tradeId]!.who === 'men') tradeId = 'seamstress';
  s.jos = {
    cls, faith, history: o.history ?? 'historical', place, standing: st.standing, campaigns: 0, markets: 0, seen: [], news: [],
    ...(cls === 'nobi' ? { bornNobi: true } : {}),
    ...(tradeId && myAge >= 14 ? { trade: { id: tradeId, skill: 30, since: JS_START } } : {}),
    ...(cls === 'jungin' && myAge >= 16 && man(me) ? { career: { track: 'technical' as const, rank: 0, since: JS_START } } : {}),
    ...(cls === 'yangban' && myAge >= 16 && man(me) ? { learned: true } : {}),
  };
  if (myAge >= 16) me.cash = NYG(st.cash); else father.cash = NYG(st.cash);
  me.trade = occupation(s, me);
  log(s, `I was ${myAge ? `born ${myAge} years ago` : 'born'} ${place === FARM ? 'in a village in Gyeonggi, south of the capital' : 'in Hanseong, the capital of Joseon'}. ${JS_CLASS_NAME[cls]}.`, 'big');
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
function news(s: GameState, t: string, tone: 'good' | 'bad' | 'neutral' | 'big' = 'neutral'): void { log(s, t, tone); JS(s).news.push(t); }
const P$ = (s: GameState, n: number) => Math.round(NYG(n) * (hist(s) ? priceLevel(s.year) : 1));
const studying = (s: GameState) => (JS(s).studyUntil ?? 0) > s.year;
const cloistered = (g: JsState) => g.career?.track === 'monk' || g.career?.track === 'palace';
export function placeName(_s: GameState, g: JsState): string { return g.place; }
export function occupation(s: GameState, p: Person): string {
  const g = JS(s);
  const age = ageOf(s, p);
  if (g.exile) return 'In exile';
  if (age < 6) return 'Child';
  if (age < 12) return g.cls === 'nobi' ? 'A slave child' : 'At the village school';
  if (studying(s)) return 'Student at a seowon';
  const r = careerRank(g);
  if (r) return rankTitle(r, p);
  if (g.trade) return JS_TRADE_BY_ID[g.trade.id]!.name;
  if (g.cls === 'yangban') return man(p) ? 'A scholar preparing for the examination' : 'A lady of the inner rooms';
  if (!man(p) && (g.cls === 'jungin' || g.cls === 'merchant')) return 'Keeping the inner rooms';
  return g.cls === 'nobi' ? 'House slave' : 'Day labourer';
}
export function warFor(s: GameState, y = s.year): JsWar | undefined {
  const g = JS(s);
  const side = g.irregular ?? 'joseon';
  if (g.history === 'historical') return jsWarIn(y, side);
  const c = g.altWar?.[y];
  return c && side === 'joseon' ? { id: `alt${y}`, from: y, to: y, name: `War with ${c}`, where: c, card: 'alt', won: true, side } : undefined;
}
const hard = (s: GameState) => (JS(s).hard ?? 0) > 0;
const free = (g: JsState) => g.cls !== 'nobi';

// ------------------------------------------------------------ actions
export interface JsAction { id: string; label: string; group: string; locked?: string; hint?: string }
export function jsActions(s: GameState, p: Person): JsAction[] {
  const out: JsAction[] = [];
  const add = (id: string, label: string, group: string, locked?: string, hint?: string) => out.push({ id, label, group, ...(locked ? { locked } : {}), ...(hint ? { hint } : {}) });
  if (!p.alive) return out;
  const g = JS(s);
  const age = ageOf(s, p);
  const y = s.year;
  if (s.shift?.kind === 'jangteo' || s.shift?.kind === 'domang' || s.shift?.kind === 'jeonjaeng') { add('j_continue', s.shift.kind === 'jangteo' ? 'Back to the market' : s.shift.kind === 'domang' ? 'Keep running' : 'Back to the war', 'Now'); return out; }
  const once = (k: string, n = 1) => (useCount(s, k) >= n ? 'Done this year.' : undefined);
  const cash = purse(s, p);
  if (g.exile) {
    const X = 'Exile';
    add('j_endure', 'Read, teach the island children, and wait', X, once('j_endure'));
    add('j_write', 'Write books', X, p.flags.jsDasan ? 'You have written your books.' : !g.learned ? 'You would need the classics and a brush.' : once('j_write'), 'Like Jeong Yak-yong in his thatched hut at Gangjin: on government, on farming, on how a magistrate should treat the people.');
    add('j_petition', 'Petition the King to be allowed home', X, once('j_petition'));
    return out;
  }
  const W = 'Work';
  if (age < 6) add('j_play', 'Play in the lane', W, once('j_play', 2));
  else if (age < 12) {
    add('j_school', g.cls === 'nobi' ? 'Listen at the door of the village school' : 'Go to the village school', W, once('j_school'), 'The Thousand Character Classic, chanted aloud: “Heaven is dark, earth is yellow…”');
    add('j_chores', g.place === FARM ? 'Mind the ox and scare the sparrows from the rice' : 'Fetch water and carry firewood', W, once('j_chores'));
  } else if (studying(s)) {
    add('j_study', 'The Four Books and the Five Classics', W, once('j_study'), `Until ${g.studyUntil}.`);
  } else {
    if (g.trade && !g.career) {
      const t = JS_TRADE_BY_ID[g.trade.id]!;
      add('j_work', `Work every hour as a ${t.name.toLowerCase()} (skill ${Math.round(g.trade.skill)})`, W, once('j_work'), 'More money and skill, at a cost to your health.');
      if (t.kind === 'jangteo') add('j_market', g.place === UIJU ? 'Trade at the border market' : 'Work the five-day market', W, once('j_market'), `Markets: ${g.markets}.`);
      add('j_quit', 'Give up your work', W, g.cls === 'nobi' && t.id === 'houseslave' ? 'You belong to your master.' : undefined);
    } else if (!g.career) {
      for (const t of JS_TRADES) {
        const lock = t.port && g.place !== UIJU ? 'Only in Uiju.' : t.farm && g.place !== FARM ? 'Only in the village.' : !t.farm && g.place === FARM && t.id !== 'weaver' && t.id !== 'mudang' ? 'You must go to the city for that.'
          : t.who === 'men' && !man(p) ? (g.cls === 'yangban' ? 'A yangban woman does not leave the inner rooms.' : 'Men’s work, in these years.') : t.who === 'women' && man(p) ? 'Women’s work, in these years.'
          : g.cls === 'yangban' && !t.learned && t.id !== 'mudang' ? 'A yangban does not work with his hands.' : t.cls && !t.cls.includes(g.cls) ? (t.cls.length === 1 && t.cls[0] === 'nobi' ? 'Only the lowborn do this work.' : 'Not for a family like yours.')
          : t.learned && !g.learned ? 'You need the classics.' : t.min && p.stats.smarts < t.min ? `Needs smarts ${t.min}.` : undefined;
        add(`j_trade:${t.id}`, `Take up work: ${t.name.toLowerCase()}`, 'Find work', lock, t.desc);
      }
    }
    if (!g.learned && man(p) && age >= 12 && age <= 30 && free(g)) add('j_seowon', `Study at a seowon (${money(s, P$(s, SEOWON))})`, W, g.cls !== 'yangban' && g.cls !== 'jungin' && !g.bought ? 'The academies take the sons of yangban — and of jungin, sometimes.' : p.stats.smarts < 45 ? 'Needs smarts 45.' : cash < P$(s, SEOWON) ? `You need ${money(s, P$(s, SEOWON))}.` : undefined, 'Three years among the pines at a private academy: the Four Books, the Five Classics, and how to write an examination essay.');
  }
  // --- freedom
  if (g.cls === 'nobi' && age >= 14) {
    const F = 'Freedom';
    add('j_redeem', `Buy your freedom from your master (${money(s, P$(s, FREEDOM))})`, F, cash < P$(s, FREEDOM) ? `You need ${money(s, P$(s, FREEDOM))}.` : undefined, 'He might sell you yourself — at a price.');
    add('j_flee', 'Run away', F, once('j_flee'), 'At night, with a bundle, to a province where nobody knows your face. The slave hunters are paid by the head.');
  }
  // --- examinations
  if (man(p) && age >= 16 && !g.career && examsOpen(s)) {
    const E = 'Examinations';
    const notYear = examYear(s) ? undefined : `The next examination is in ${y + (3 - (y % 3))}.`;
    add('j_munkwa', 'Sit the civil service examination', E, once('j_munkwa') ?? notYear ?? (!free(g) ? 'Not for a slave.' : g.cls !== 'yangban' && !g.bought ? 'In practice, only yangban sons sit the munkwa.' : !g.learned ? 'You must study the classics first.' : undefined), 'Thousands of candidates in the palace courtyard, one essay each, and thirty-three names on the list.');
    add('j_mukwa', 'Sit the military examination', E, once('j_mukwa') ?? notYear ?? (!free(g) && !imjin(s) ? 'Not for a slave.' : undefined), 'Archery on foot and on horseback, the spear, and a little of the military classics.');
    if (g.cls === 'jungin') add('j_japkwa', 'Sit the technical examination', E, once('j_japkwa') ?? notYear ?? (p.stats.smarts < 50 ? 'Needs smarts 50.' : undefined), 'Chinese, Manchu, Mongolian or Japanese — or medicine, law, astronomy or accounting.');
  }
  // --- moving
  const G = 'Moving';
  if (age >= 16 && free(g) && g.career?.track !== 'palace') {
    const banned = g.career?.track === 'monk' && monkBan(s) ? 'Monks may not enter the capital.' : undefined;
    if (g.place === FARM || g.place === TEMPLE || g.place === UIJU) add('j_tocity', 'Go to Hanseong', G, once('j_moveyear') ?? banned);
    if (g.place === SEOUL && (g.cls === 'farmer' || g.cls === 'nobi')) add('j_tofarm', 'Go back to the village', G, once('j_moveyear') ?? (g.career ? 'Not while you hold a post.' : undefined));
    if (g.place !== UIJU && !g.career) add('j_touiju', `Go north to Uiju, on the Yalu (${money(s, P$(s, 3))})`, G, once('j_moveyear') ?? (cash < P$(s, 3) ? `You need ${money(s, P$(s, 3))}.` : undefined), 'The border town where the embassies cross to China, and the merchants follow.');
  }
  // --- status and the court
  const C2 = 'The capital';
  if (man(p) && age >= 16 && free(g) && g.cls !== 'yangban' && !g.bought && hist(s) && y < 1894) add('j_buyrank', `Buy a blank certificate of office (${money(s, P$(s, CERTIFICATE))})`, C2, cash < P$(s, CERTIFICATE) ? `You need ${money(s, P$(s, CERTIFICATE))}.` : undefined, 'The government sells honorary ranks for grain. A yangban in all but birth — no military tax, and the right to sit the examinations.');
  if (hist(s) && y <= 1800 && man(p) && age >= 20 && (g.career?.track === 'civil' || (g.cls === 'yangban' && g.learned)) && g.place === SEOUL) {
    const opts: JsFaction[] = y < 1623 ? ['westerners', 'southerners', 'northerners'] : ['westerners', 'southerners'];
    for (const f of opts) if (g.faction !== f) add(`j_faction:${f}`, `Join ${FACTION_NAME[f]}`, C2, once('j_faction'), f === 'westerners' ? 'The faction of Yi I and Song Si-yeol, strict about the rites.' : f === 'southerners' ? 'The faction of Yi Hwang’s disciples.' : 'The faction of King Gwanghae.');
  }
  if (g.place === SEOUL && age >= 16 && free(g)) add('j_gift', `Send gifts to a minister’s household (${money(s, P$(s, 3))})`, C2, once('j_gift') ?? (cash < P$(s, 3) ? `You need ${money(s, P$(s, 3))}.` : undefined), 'Dried persimmons, ginseng, and a letter of compliments.');
  // --- rising up
  const RU = 'Rising up';
  if (uibyeongYear(s) && age >= 16 && age <= 55 && man(p) && !g.career) add('j_uibyeong', 'Join a righteous army', RU, undefined, s.year < 1600 ? 'Scholars, peasants, monks and slaves, fighting the Japanese from the hills.' : 'Old soldiers, hunters and scholars with matchlocks, against the Japanese.');
  if (hist(s) && y === 1894 && age >= 16 && age <= 55 && (g.faith === 'donghak' || g.cls === 'farmer' || g.cls === 'nobi') && !g.career) add('j_rise', 'March with the Donghak peasant army', RU, undefined, 'White cloth, bamboo spears, a few muskets, and a slogan: “Drive out the Japanese and the Westerners; punish the corrupt.”');
  // --- careers
  const C = 'Careers';
  const r = careerRank(g);
  if (g.career && r) {
    const t = g.career.track;
    const next = JS_TRACKS[t][g.career.rank + 1];
    if (next && (t !== 'army' || g.career.rank >= 3) && !(t === 'army' && g.irregular)) add('j_promote', `Seek promotion: ${rankTitle(next, p)}`, C, once('j_promote') ?? (g.standing < next.standing ? `You need standing ${next.standing}.` : next.smarts && p.stats.smarts < next.smarts ? `Needs smarts ${next.smarts}.` : undefined));
    add('j_leavecareer', t === 'army' ? 'Leave the army' : t === 'monk' ? 'Return to the world' : t === 'palace' ? 'Leave the palace' : 'Resign your post', C, t === 'palace' ? 'Palace women belong to the King.' : t === 'army' && g.career.until && g.career.until > y ? `You serve until ${g.career.until}.` : t === 'army' && warFor(s) ? 'Not in wartime.' : undefined);
  } else if (age >= 16) {
    add('j_army', 'Enlist as a soldier', C, !man(p) ? 'Women did not serve.' : age > 45 ? 'Too old.' : !free(g) && !imjin(s) ? 'Not for a slave — except in the war, when slaves who fought were freed.' : hist(s) && y >= 1907 ? 'The army has been disbanded.' : undefined, 'A felt hat, a spear or a matchlock, and duty on the walls.');
    add('j_monk', 'Shave your head and enter a mountain temple', C, p.spouseId ? 'Leave your family first.' : undefined, 'Sutras at dawn, gruel, wood to chop — and nobody’s slave or tenant.');
  }
  if (!g.career && !man(p) && age >= 10 && age <= 16 && g.cls !== 'yangban' && !p.spouseId) add('j_palace', 'Enter the palace as a maid', C, undefined, 'The palace women belong to the King: they never marry, and leave only when they are old or ill. A few have become queens.');
  const w = warFor(s);
  if (g.career?.track === 'army' && w) add('j_campaign', `Go to war: ${w.where}`, 'War', useCount(s, 'j_campaign') ? 'You have been in action this year.' : undefined);
  else if (g.career?.track === 'army') add('j_drill', 'Archery and drill', 'War', once('j_drill'));
  // --- faith
  const F2 = 'Faith';
  add('j_rites', g.faith === 'catholic' ? 'Pray in secret with the believers' : g.faith === 'donghak' ? 'Chant the Donghak incantation' : g.faith === 'buddhist' ? 'Light a lamp at a temple' : 'Perform the rites for the ancestors', F2, once('j_rites'));
  if ((!hist(s) || y >= 1784) && g.faith !== 'catholic' && age >= 14) add('j_catholic', 'Go to a secret Catholic meeting', F2, once('j_catholic'), 'The Western Learning: one Lord of Heaven, before whom yangban and slave are equal. And no ancestral rites.');
  if (g.faith === 'catholic') add('j_apostasy', 'Renounce the Western Learning', F2, undefined, 'Many did, under torture. Some went back to it.');
  if ((!hist(s) || y >= 1860) && g.faith !== 'donghak' && age >= 14) add('j_donghak', 'Join the Donghak, the Eastern Learning', F2, once('j_donghak'), '“Man is Heaven.” A faith for farmers and the poor.');
  // --- the town
  const T = 'The town';
  if (g.place === FARM || g.place === TEMPLE) {
    add('j_nongak', 'Dance to the farmers’ band', T, once('j_nongak'), 'Gongs, drums and ribbons on hats, to make the rice grow.');
  } else {
    add('j_jongno', g.place === UIJU ? 'Walk down to the Yalu' : 'Walk through the shops of Jongno', T, once('j_jongno'));
    add('j_show', hist(s) && y >= 1700 ? 'Listen to a pansori singer' : 'Watch a mask dance', T, once('j_show'), hist(s) && y >= 1700 ? 'One singer, one drummer, and a story that takes all night.' : 'Masked dancers mocking yangban and monks, to drums and flutes.');
    if (age >= 16) add('j_jumak', 'Drink makgeolli at a jumak', T, once('j_jumak'));
    add('j_baduk', 'Play baduk', T, once('j_baduk'));
  }
  // --- home
  const H = 'Home & family';
  if (age >= 15 && !p.spouseId) add('j_marry', 'Let the matchmaker arrange a match', H, once('j_marry') ?? (cloistered(g) ? (g.career?.track === 'palace' ? 'Palace women belong to the King.' : 'Monks do not marry.') : undefined));
  return out;
}

export function jsAct(s: GameState, p: Person, id: string): string {
  const a = jsActions(s, p).find((x) => x.id === id);
  if (!a) return 'Not now.';
  if (a.locked) return a.locked;
  const g = JS(s);
  const rng = R(s);
  const [verb, arg] = id.split(':');
  switch (verb) {
    case 'j_continue': return 'CONTINUE';
    case 'j_endure': use(s, 'j_endure'); ext(p, 'stress', 3); stat(p, 'smarts', 1); return rng.pick(['A thatched hut behind a thorn hedge, the sea, and the island children reciting their characters.', 'Letters from your sons, months late.', 'You grew tea on the hillside, and named the hut after it.']);
    case 'j_write': {
      use(s, 'j_write'); p.flags.jsDasan = 1; stat(p, 'smarts', 3); ext(p, 'fame', 5);
      addFact(s, p.id, 'fame', 'wrote books on government in exile', true, [], 7); log(s, 'In exile, I wrote books on how the country should be governed.', 'big');
      return 'Book after book: on the duties of a magistrate, on land, on the law, on the classics — written so that someone, someday, might govern better.';
    }
    case 'j_petition': {
      use(s, 'j_petition');
      if (rng.chance(clamp(0.1 + g.standing / 300, 0.08, 0.4))) { release(s, p, 'A royal pardon has come. You may go home.'); return 'You may go home.'; }
      return 'No answer from the palace.';
    }
    case 'j_play': use(s, 'j_play'); stat(p, 'happiness', 3); return rng.pick(['You played jegichagi, kicking a shuttlecock of paper and a coin.', 'You flew a kite over the frozen river.', 'You played yut with the neighbours’ children.']);
    case 'j_school': use(s, 'j_school'); stat(p, 'smarts', g.cls === 'nobi' ? 1 : 3); return g.cls === 'nobi' ? 'You learned a few characters through the door, until the teacher chased you off.' : 'The Thousand Character Classic, chanted until your voice gave out.';
    case 'j_chores': use(s, 'j_chores'); ext(p, 'fitness', 2); return g.place === FARM ? 'The ox to the stream, the sparrows from the paddies.' : 'Water from the well, wood for the ondol fire.';
    case 'j_study': use(s, 'j_study'); stat(p, 'smarts', 4); return rng.pick(['Mencius, line by line, with the commentary of Zhu Xi.', 'Practice essays for the examination, torn up by the master.', 'A debate in the pavilion on the Four-Seven question, late into the night.']);
    case 'j_trade': { const t = JS_TRADE_BY_ID[arg!]!; g.trade = { id: t.id, skill: 15, since: s.year }; p.trade = t.name; return `You have taken up work: ${t.name.toLowerCase()}. ${t.desc}`; }
    case 'j_work': use(s, 'j_work'); stat(p, 'health', -3); g.trade!.skill = Math.min(100, g.trade!.skill + 4); return 'From before dawn until after dark.';
    case 'j_quit': delete g.trade; p.trade = occupation(s, p); return 'You have given it up.';
    case 'j_market': use(s, 'j_market'); return startShift(s, p, 'jangteo');
    case 'j_flee': use(s, 'j_flee'); return startShift(s, p, 'domang');
    case 'j_seowon': spend(s, p, P$(s, SEOWON), 'Seowon fees and rice'); g.studyUntil = s.year + 3; delete g.trade; p.trade = occupation(s, p); return 'A private academy among the pines, a shrine to its founding sage, and a room with three other students.';
    case 'j_redeem': spend(s, p, P$(s, FREEDOM), 'The price of your freedom'); makeFree(s, p, 'Your master took the money and burned your entry in his slave register in front of you. You are a commoner now.'); return 'You are free.';
    case 'j_munkwa': return exam(s, p, 'munkwa');
    case 'j_mukwa': return exam(s, p, 'mukwa');
    case 'j_japkwa': return exam(s, p, 'japkwa');
    case 'j_tocity': use(s, 'j_moveyear'); g.place = SEOUL; p.city = g.place; if (g.trade && JS_TRADE_BY_ID[g.trade.id]!.farm) delete g.trade; p.trade = occupation(s, p); return 'Hanseong: the walls over the hills, the great gates shut at the evening bell, tiled roofs of the North Village and thatch everywhere else.';
    case 'j_tofarm': use(s, 'j_moveyear'); g.place = FARM; p.city = g.place; if (g.trade && !JS_TRADE_BY_ID[g.trade.id]!.farm) delete g.trade; if (!g.trade && free(g)) g.trade = { id: 'tenant', skill: 30, since: s.year }; p.trade = occupation(s, p); return 'Back to the village, the paddies and the landlord’s steward.';
    case 'j_touiju': use(s, 'j_moveyear'); spend(s, p, P$(s, 3), 'The road north'); g.place = UIJU; p.city = g.place; if (g.trade && !JS_TRADE_BY_ID[g.trade.id]!.kind) delete g.trade; p.trade = occupation(s, p); return 'Three weeks on the road north, to Uiju on the Yalu, where China begins across the water.';
    case 'j_buyrank': spend(s, p, P$(s, CERTIFICATE), 'A certificate of office'); g.bought = true; p.flags.jsBought = 1; g.standing = clamp(g.standing + 10); return 'A sheet of paper with the royal seal and a blank where your name was written in. You are excused the military tax, and your sons may sit the examinations. The real yangban will never think of you as one of them.';
    case 'j_faction': { use(s, 'j_faction'); const was = g.faction; g.faction = arg as JsFaction; if (was) g.standing = clamp(g.standing - 3); return `You are with ${FACTION_NAME[g.faction]} now.${was ? ' Your old friends will remember it.' : ''}`; }
    case 'j_gift': use(s, 'j_gift'); spend(s, p, P$(s, 3), 'Gifts to a minister'); g.standing = clamp(g.standing + 3); return rng.pick(['Ginseng from Gaeseong, and an hour in the outer room.', 'Dried persimmons and a poem in praise of his calligraphy.', 'A pair of hunting falcons. He was pleased.']);
    case 'j_uibyeong': g.oldTrade = g.trade; delete g.trade; g.irregular = 'uibyeong'; g.career = { track: 'army', rank: 0, since: s.year, until: s.year + 1 }; p.trade = occupation(s, p); return s.year < 1600 ? 'You have joined a righteous army: a scholar in a red robe at its head, monks and farmers and slaves in its ranks.' : 'You have joined a righteous army in the mountains.';
    case 'j_rise': g.oldTrade = g.trade; delete g.trade; g.irregular = 'donghak'; g.career = { track: 'army', rank: 0, since: s.year, until: s.year + 1 }; p.flags.jsDonghak = 1; p.trade = occupation(s, p); log(s, 'I marched with the Donghak peasant army.', 'big'); return 'You have joined the peasant army of Jeon Bong-jun — “the Green Bean General” — under banners reading “Help the nation, comfort the people”.';
    case 'j_army': g.oldTrade = g.trade; delete g.trade; g.career = { track: 'army', rank: 0, since: s.year, until: s.year + 3 }; p.trade = occupation(s, p); return 'A soldier’s felt hat with a red tassel, a spear, and turns of duty on the walls.';
    case 'j_monk': g.oldTrade = g.trade; delete g.trade; g.career = { track: 'monk', rank: 0, since: s.year }; g.home = g.place === TEMPLE ? g.home : g.place; g.place = TEMPLE; p.city = g.place; p.trade = occupation(s, p); return 'The razor, a grey robe, and a temple in the mountains with a bell that rings at three in the morning.';
    case 'j_palace': g.career = { track: 'palace', rank: 0, since: s.year }; delete g.trade; g.place = SEOUL; p.city = g.place; p.trade = occupation(s, p); return 'Through the gate of Changdeok palace, a new hairstyle, and fifteen years of learning before you are a full court lady.';
    case 'j_promote': return promote(s, p);
    case 'j_leavecareer': { const was = g.career?.track; delete g.career; delete g.irregular; if (was === 'monk') { g.place = g.home && g.home !== TEMPLE ? g.home : FARM; p.city = g.place; delete g.home; } if (g.oldTrade) { g.trade = g.oldTrade; delete g.oldTrade; } p.trade = occupation(s, p); return was === 'monk' ? 'You let your hair grow, and went back down the mountain.' : 'You have left.'; }
    case 'j_campaign': return startCampaign(s, p);
    case 'j_drill': use(s, 'j_drill'); ext(p, 'fitness', 3); p.skills.arms = Math.min(100, (p.skills.arms ?? 0) + 2); return 'Archery at the butts, the horn bow drawn to the ear.';
    case 'j_rites': use(s, 'j_rites'); ext(p, 'stress', -3); stat(p, 'happiness', 2); return g.faith === 'catholic' ? 'A hidden room, a crucifix, the prayers in Korean in a whisper.' : g.faith === 'donghak' ? '“Ultimate energy being all around, I pray that it may pour into me…” — chanted until you feel Heaven in your chest.' : g.faith === 'buddhist' ? 'A paper lantern, a bow before the Buddha, and the monks chanting.' : 'Rice, wine, fruit and fish on the table before the spirit tablets, and the family bowing in order of age.';
    case 'j_catholic': use(s, 'j_catholic'); g.faith = 'catholic'; p.flags.jsCatholic = 1; return 'In a hidden room, a man read from a book of the Lord of Heaven, and called a slave “brother”. You were baptised with a new name, and you have put away your ancestral tablets.';
    case 'j_apostasy': g.faith = 'confucian'; return 'You have burned the books and set up the tablets again.';
    case 'j_donghak': use(s, 'j_donghak'); g.faith = 'donghak'; return 'You have joined the Donghak: “Man is Heaven, so serve man as you would serve Heaven.”';
    case 'j_nongak': use(s, 'j_nongak'); stat(p, 'happiness', 4); return 'Gongs and drums all day, the long ribbon on the lead dancer’s hat spinning, and rice wine in the fields.';
    case 'j_jongno': use(s, 'j_jongno'); stat(p, 'happiness', 3); return g.place === UIJU ? 'The ice on the Yalu, Chinese traders on the far bank, and a caravan of ginseng going over.' : rng.pick(['The great bell, the licensed shops, and peddlers who are not supposed to be there.', 'A yangban on a horse, servants running ahead shouting the way clear.', 'A storyteller reading a novel aloud by the bridge, stopping at the best part for coins.']);
    case 'j_show': use(s, 'j_show'); stat(p, 'happiness', 4); return hist(s) && s.year >= 1700 ? 'The Song of Chunhyang: the singer wept, the drummer shouted “Eolsigu!”, and so did you.' : 'The masked monk who loves a dancing girl, and the yangban who is a fool.';
    case 'j_jumak': use(s, 'j_jumak'); stat(p, 'happiness', 3); return 'Makgeolli, gukbap, and travellers’ news.';
    case 'j_baduk': use(s, 'j_baduk'); stat(p, 'smarts', 1); stat(p, 'happiness', 2); return rng.pick(['You won by three stones.', 'You lost a great group in the corner and did not notice until it was too late.']);
    case 'j_marry': return marry(s, p);
    default: return 'Not now.';
  }
}

function exam(s: GameState, p: Person, kind: 'munkwa' | 'mukwa' | 'japkwa'): string {
  const g = JS(s);
  const rng = R(s);
  use(s, `j_${kind}`);
  const fit = p.ext.fitness ?? 50;
  const chance = kind === 'munkwa' ? clamp(0.06 + (p.stats.smarts - 55) / 120 + g.standing / 500, 0.02, 0.5) : kind === 'mukwa' ? clamp(0.15 + (fit - 50) / 150 + (p.skills.arms ?? 0) / 200 + (imjin(s) ? 0.2 : 0), 0.05, 0.7) : clamp(0.25 + (p.stats.smarts - 50) / 120, 0.1, 0.7);
  if (!rng.chance(chance)) { stat(p, 'happiness', -3); return kind === 'munkwa' ? 'Your name was not on the list. Some men sit it for thirty years.' : 'Your name was not on the list.'; }
  g.oldTrade = g.trade; delete g.trade;
  if (kind === 'munkwa') {
    const top = rng.chance(clamp(0.06 + (p.stats.smarts - 70) / 100, 0.02, 0.3));
    g.career = { track: 'civil', rank: top ? 1 : 0, since: s.year }; g.standing = clamp(g.standing + (top ? 15 : 8));
    if (top) { p.flags.jsJangwon = 1; ext(p, 'fame', 8); log(s, 'I came first in the civil service examination: jangwon.', 'big'); }
    else log(s, 'I passed the civil service examination.', 'big');
    p.trade = occupation(s, p);
    return top ? 'First place: jangwon! A paper flower on your hat, the royal musicians in front, and three days riding through the streets to be cheered.' : 'Your name is on the list. A paper flower on your hat, and a ride through the city with the musicians.';
  }
  if (kind === 'mukwa') {
    g.career = { track: 'army', rank: 3, since: s.year }; g.standing = clamp(g.standing + 6); p.trade = occupation(s, p);
    if (g.cls === 'nobi') makeFree(s, p, 'In the war, a slave who passes the military examination is a slave no longer.');
    log(s, 'I passed the military examination.', 'big');
    return 'You passed. A military officer’s commission.';
  }
  g.career = { track: 'technical', rank: 1, since: s.year }; g.standing = clamp(g.standing + 5); p.trade = occupation(s, p);
  return 'You passed the technical examination. You are an interpreter of Chinese now.';
}

function makeFree(s: GameState, p: Person, text: string): void {
  const g = JS(s);
  if (g.cls !== 'nobi') return;
  g.cls = 'farmer';
  if (g.trade?.id === 'houseslave') { delete g.trade; }
  if (!g.trade && !g.career) g.trade = { id: man(p) ? (g.place === FARM ? 'farmhand' : 'carpenter') : (g.place === FARM ? 'weaver' : 'seamstress'), skill: 20, since: s.year };
  if (g.bornNobi) p.flags.jsFree = 1;
  g.standing = clamp(g.standing + 8); stat(p, 'happiness', 15);
  p.trade = occupation(s, p);
  news(s, text, 'big');
  log(s, 'I am free.', 'big');
}

function promote(s: GameState, p: Person): string {
  const g = JS(s);
  const rng = R(s);
  use(s, 'j_promote');
  const t = g.career!.track;
  const next = JS_TRACKS[t][g.career!.rank + 1]!;
  const chance = clamp(0.3 + (g.standing - next.standing) / 60 + (p.stats.smarts - (next.smarts ?? 40)) / 150 + (g.cls === 'yangban' ? 0.08 : 0) + (t === 'palace' && next.id === 'consort' ? (p.stats.looks - 60) / 150 - 0.15 : 0), 0.04, 0.75);
  if (!rng.chance(chance)) { g.standing = clamp(g.standing - 1); return 'Somebody else got it — somebody from a better family.'; }
  g.career!.rank += 1; g.career!.since = s.year; delete g.career!.until;
  g.standing = clamp(g.standing + 5);
  p.trade = occupation(s, p);
  const title = rankTitle(next, p);
  if (next.id === 'premier') { p.flags.jsPremier = 1; ext(p, 'fame', 15); addFact(s, p.id, 'fame', 'was Chief State Councillor of Joseon', true, [], 9); }
  if (next.id === 'consort') { p.flags.jsConsort = 1; ext(p, 'fame', 12); addFact(s, p.id, 'fame', 'rose from palace maid to royal consort', true, [], 8); }
  if (next.id === 'admiral') { ext(p, 'fame', 10); }
  log(s, `I became ${title}.`, 'big');
  return next.id === 'consort' ? 'The King has noticed you. You have been raised to royal consort, with your own residence in the palace.' : `You are ${title} now.`;
}

function marry(s: GameState, p: Person): string {
  const g = JS(s);
  const rng = R(s);
  use(s, 'j_marry');
  const sp = birth(s, { birthYear: s.year - (man(p) ? rng.int(15, 20) : rng.int(17, 26)), gender: man(p) ? 'female' : 'male', place: g.place, cls: g.cls });
  if (sp.last === p.last) sp.last = rng.pick(SURNAMES.filter((n) => n !== p.last));
  sp.sig = true; sp.flags.keep = 1;
  sp.trade = man(p) ? (g.place === FARM ? 'Tenant farmer' : g.cls === 'nobi' ? 'House slave' : 'Keeping the inner rooms') : g.cls === 'yangban' ? 'A scholar of the yangban' : g.cls === 'jungin' ? 'Interpreter of Chinese' : g.cls === 'nobi' ? 'House slave' : g.place === FARM ? 'Tenant farmer' : rng.pick(['Peddler', 'Potter', 'Carpenter', 'Blacksmith']);
  relate(s, p, sp, 'spouse', 'spouse', rng.int(35, 70), rng.int(35, 70)); p.spouseId = sp.id; sp.spouseId = p.id;
  spend(s, p, P$(s, g.cls === 'yangban' ? 30 : g.cls === 'nobi' ? 0.5 : 3), 'The wedding');
  stat(p, 'happiness', 5);
  return `You married ${fullName(sp)}. ${g.cls === 'nobi' ? 'Your master gave his permission, and a bowl of rice wine.' : 'A wooden goose given to the bride’s mother, bows exchanged across a table, and the bride carried to her new home in a palanquin.'}`;
}

// ------------------------------------------------------------ the market and the flight (played as situations)
function startShift(s: GameState, p: Person, kind: 'jangteo' | 'domang'): string {
  const g = JS(s);
  const rng = R(s);
  const deck = kind === 'jangteo' ? 'js_market' : 'js_flight';
  const cards = rng.shuffle([...deckCards(s, deck)]).slice(0, 3).map((c) => c.id);
  const names = shiftNames(s, p);
  names.boss = kind === 'jangteo' ? 'the head of the peddlers’ guild' : 'the slave hunter';
  s.shift = {
    kind, track: g.trade?.id ?? kind, decks: [deck], cards, step: 0, score: 0, ok: 0, perf: 0, earned: 0, names, notes: [],
    tier: Math.round(clamp(kind === 'jangteo' ? 25 + (g.trade?.skill ?? 0) / 2 + g.markets * 2 : 30 + p.stats.smarts / 4 + (p.ext.fitness ?? 50) / 4)),
    camp: { id: `${kind}${s.year}`, name: kind === 'jangteo' ? (g.place === UIJU ? 'The border market' : 'The five-day market') : 'The flight', where: g.place, days: 1, kind, won: true, role: 'soldier', how: 'volunteer', valour: 0, plunder: 0, ransom: 0 },
  };
  return kind === 'jangteo' ? 'JANGTEO' : 'DOMANG';
}
function finishWork(s: GameState, p: Person, sh: ActiveShift): string {
  const g = JS(s);
  const camp = sh.camp!;
  if (camp.fell || p.stats.health <= 0) {
    if (survivesAll(s, p)) p.stats.health = Math.max(15, p.stats.health);
    else { playerDies(s, sh.kind === 'jangteo' ? 'Killed by bandits on the road between markets' : 'Beaten to death by slave hunters'); return sh.kind === 'jangteo' ? 'Bandits on the mountain pass.' : 'They caught you.'; }
  }
  if (sh.kind === 'domang') {
    if (camp.valour >= 3) {
      makeFree(s, p, 'You walked for a month, by night, to a valley where nobody knew your face, and took a new name. Nobody came after you.');
      g.place = FARM; p.city = g.place; if (!g.trade) g.trade = { id: 'farmhand', skill: 20, since: s.year };
      if (!man(p) && g.trade.id === 'farmhand') g.trade = { id: 'weaver', skill: 20, since: s.year };
      p.trade = occupation(s, p);
      return 'You are free — as long as nobody finds you.';
    }
    stat(p, 'health', -12); g.standing = clamp(g.standing - 3);
    return 'The slave hunters caught you at a ferry, and brought you back tied behind a horse. Your master had you beaten.';
  }
  g.markets += 1;
  if (g.trade) g.trade.skill = Math.min(100, g.trade.skill + 1);
  if (camp.valour >= 2) {
    const gain = Math.round(P$(s, 2) * camp.valour * (0.6 + (g.trade?.skill ?? 30) / 100));
    pay(s, p, gain, 'Trade', 'Profit at the market');
    g.standing = clamp(g.standing + (camp.valour >= 3 ? 1 : 0));
    return `A good market day. ${money(s, gain)} clear profit.`;
  }
  const loss = P$(s, 1.5);
  pay(s, p, -loss, 'Trade', 'A loss at the market');
  return `A bad market day. You lost ${money(s, loss)}.`;
}
SHIFT_HOOKS.jangteo = finishWork;
SHIFT_HOOKS.domang = finishWork;

// ------------------------------------------------------------ war (played as situations)
function startCampaign(s: GameState, p: Person): string {
  const g = JS(s);
  const rng = R(s);
  const w = warFor(s)!;
  use(s, 'j_campaign');
  const pick = (deck: string, taken: string[]) => { const pool = deckCards(s, deck).filter((c) => !taken.includes(c.id)); return pool.length ? rng.pick(pool).id : undefined; };
  const decks = ['js_march', 'js_battle', 'js_named', 'js_after'];
  const cards: string[] = [];
  for (const d of decks) { const id = d === 'js_named' ? `js_named.${w.card}` : pick(d, cards); if (id) cards.push(id); }
  const names = shiftNames(s, p);
  names.boss = g.irregular === 'donghak' ? 'the Green Bean General' : g.irregular === 'uibyeong' ? 'the leader of the righteous army' : 'your commander';
  s.shift = {
    kind: 'jeonjaeng', track: careerRank(g)?.id ?? 'soldier', decks, cards, step: 0, score: 0, ok: 0, perf: 0, earned: 0, names, notes: [],
    tier: Math.round(clamp(25 + g.campaigns * 4 + (p.skills.arms ?? 0) / 2 + (g.career?.rank ?? 0) * 5)),
    camp: { id: `${w.id}${s.year}`, name: w.name, where: w.where, days: 0, kind: 'soldier', won: w.won, role: 'soldier', how: 'levy', valour: 0, plunder: 0, ransom: 0 },
  };
  return 'JEONJAENG';
}
function finishCampaign(s: GameState, p: Person, sh: ActiveShift): string {
  const camp = sh.camp!;
  const g = JS(s);
  const rng = R(s);
  const w = warFor(s);
  const deadly = w?.deadly ?? 1;
  if (camp.fell || p.stats.health <= 0 || (rng.chance(0.035 * deadly) && !survivesAll(s, p))) {
    if (survivesAll(s, p)) p.stats.health = Math.max(15, p.stats.health);
    else { playerDies(s, rng.chance(0.3) ? 'Fever, in camp' : `Killed at ${camp.where}`); return 'Your name is on a muster roll somewhere.'; }
  }
  g.campaigns += 1;
  p.flags.jsCampaigns = (p.flags.jsCampaigns ?? 0) + 1;
  if (w?.id === 'myeongnyang' || w?.id === 'noryang') p.flags.jsYi = 1;
  if (w?.id === 'haengju') p.flags.jsHaengju = 1;
  const lines: string[] = [];
  if (g.cls === 'nobi' && imjin(s) && camp.valour >= 3) { makeFree(s, p, 'For the enemy heads you took, the King has struck your name from the slave registers.'); lines.push('You are free.'); }
  if (camp.valour >= 4 && rng.chance(0.15)) { p.flags.jsMerit = 1; ext(p, 'fame', 6); g.standing = clamp(g.standing + 8); lines.push(g.irregular ? 'Your name is spoken in every village in the valley.' : 'You have been named a Meritorious Subject, with land and slaves of your own.'); }
  p.skills.arms = Math.min(100, (p.skills.arms ?? 0) + 3);
  g.standing = clamp(g.standing + Math.min(6, camp.valour * 2));
  const next = JS_TRACKS.army[(g.career?.rank ?? 0) + 1];
  if (g.career?.track === 'army' && !g.irregular && next && g.career.rank < 2 && g.standing >= next.standing && rng.chance(0.3 + camp.valour * 0.08)) {
    g.career.rank += 1; g.career.since = s.year; p.trade = occupation(s, p);
    lines.push(`You have been made ${next.title.toLowerCase()}.`);
  }
  log(s, `I came back from ${camp.where}.`, camp.won ? 'good' : 'neutral');
  return ['You came back.', ...lines].join(' ');
}
SHIFT_HOOKS.jeonjaeng = finishCampaign;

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

/** Exile to a far island, or the poison cup. */
function banish(s: GameState, p: Person, why: string, kill: number, yrs: number): boolean {
  const g = JS(s);
  const rng = R(s);
  if (!survivesAll(s, p) && rng.chance(kill)) { playerDies(s, why); return true; }
  g.home = g.place === EXILE ? SEOUL : g.place === TEMPLE ? FARM : g.place;
  g.exile = yrs; g.oldTrade = g.oldTrade ?? g.trade; delete g.trade; delete g.career; delete g.irregular;
  g.place = EXILE; p.city = g.place; p.flags.jsExiled = 1; p.trade = occupation(s, p);
  news(s, `Sentenced to exile on a far island for ${yrs} years, behind a thorn hedge.`, 'bad');
  return false;
}
function release(s: GameState, p: Person, text: string): void {
  const g = JS(s);
  delete g.exile;
  g.place = g.home && g.home !== EXILE ? g.home : SEOUL; delete g.home; p.city = g.place;
  if (g.oldTrade) { g.trade = g.oldTrade; delete g.oldTrade; }
  p.flags.jsReleased = 1; p.trade = occupation(s, p);
  news(s, text, 'big');
}

// ------------------------------------------------------------ the year turns
export function jsYear(s: GameState): string[] {
  const p = player(s);
  if (!p.alive) return [];
  const g = JS(s);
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
    if (!g.exile) release(s, p, 'Your exile is over. A boat to the mainland, and the long road home.');
  }
  if (g.studyUntil && s.year >= g.studyUntil) {
    delete g.studyUntil; g.learned = true; stat(p, 'smarts', 3);
    news(s, 'Your years at the seowon are over: you can write an examination essay with the best of them.', 'big');
    p.trade = occupation(s, p);
  }
  if (g.career?.track === 'army' && g.career.until && s.year >= g.career.until && g.career.rank < 3 && !warFor(s)) {
    delete g.career; delete g.irregular; if (g.oldTrade) { g.trade = g.oldTrade; delete g.oldTrade; } p.trade = occupation(s, p);
    news(s, 'Your service is over. You have gone home.', 'neutral');
  }
  if (g.career?.track === 'monk' && g.career.rank === 0 && s.year - g.career.since >= 3) { g.career.rank = 1; g.career.since = s.year; p.trade = occupation(s, p); news(s, 'You have taken the full precepts.', 'big'); }
  if (rng.chance(0.04)) { g.hard = 1; news(s, rng.pick(['Drought: the rice seedlings never went into the paddies.', 'The Han flooded the riverside villages.', 'A smallpox year: the spirit of the pox is being sent away with offerings in every lane.']), 'bad'); }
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
  const g = JS(s);
  const rng = R(s);
  const h = head(s, p);
  const house = household(s, h);
  const hh = house.reduce((n, x) => n + (ageOf(s, x) < 12 ? 0.4 : 1), 0);
  const notes: string[] = [];
  const pl = hist(s) ? priceLevel(s.year) : 1;
  const lean = hard(s) ? 0.7 : 1;
  const y = s.year;
  let income = 0;
  if (g.exile) notes.push('A year in exile.');
  else {
    if (g.trade && !studying(s) && ageOf(s, p) >= 12 && !g.career) {
      const t = JS_TRADE_BY_ID[g.trade.id]!;
      let earn = Math.round(NYG(t.pay * (0.55 + g.trade.skill / 120) * (useCount(s, 'j_work') ? 1.2 : 1)) * pl * (t.farm ? lean : 1));
      if (g.cls === 'nobi' && t.id !== 'houseslave') { const tribute = Math.round(earn / 2); earn -= tribute; notes.push(`Your master took ${money(s, tribute)} of it.`); }
      pay(s, h, earn, 'Work', `A year as a ${t.name.toLowerCase()}`); income += earn;
      g.trade.skill = Math.min(100, g.trade.skill + 1);
    }
    const r = careerRank(g);
    if (r && r.pay) { const earn = Math.round(NYG(r.pay) * pl); pay(s, h, earn, 'Work', `As ${rankTitle(r, p)}`); income += earn; }
    if (g.career?.track === 'technical' && g.career.rank >= 2) { const bonus = Math.round(NYG(rng.int(40, 120)) * pl); pay(s, h, bonus, 'Trade', 'Private trade on the embassy to Beijing'); income += bonus; }
    if (!r && !g.trade && !studying(s) && ageOf(s, p) >= 16 && g.cls !== 'yangban' && !(man(p) ? false : g.cls === 'jungin' || g.cls === 'merchant')) { const earn = Math.round(NYG(man(p) ? (g.place === FARM ? rng.int(6, 8) : rng.int(8, 11)) : rng.int(5, 7)) * pl * lean); pay(s, h, earn, 'Work', man(p) ? 'Day labour' : 'Weaving and washing'); income += earn; }
  }
  if (g.cls === 'yangban' && !cloistered(g)) { const r2 = Math.round(NYG(rng.int(40, 70)) * pl * (g.exile ? 0.5 : 1) * lean); pay(s, h, r2, 'Property', 'Rice from the tenants, and the slaves’ labour'); income += r2; }
  if (g.cls === 'jungin' && !g.career && !g.trade && !g.exile && ageOf(s, p) >= 16) { const r2 = Math.round(NYG(man(p) ? rng.int(10, 15) : rng.int(6, 9)) * pl); pay(s, h, r2, 'Work', man(p) ? 'Translating, and a little trade' : 'Embroidery, and the family’s help'); income += r2; }
  if (g.cls === 'merchant' && !man(p) && !g.trade && !g.exile && ageOf(s, p) >= 16) { const r2 = Math.round(NYG(rng.int(5, 8)) * pl); pay(s, h, r2, 'Work', 'Minding the stall'); income += r2; }
  const sp = person(s, h.spouseId);
  if (sp?.alive && ageOf(s, sp) >= 15 && ageOf(s, sp) <= 60 && !g.exile && !cloistered(g) && g.cls !== 'yangban') {
    const [lo, hi] = man(sp) ? (g.place === FARM ? [5, 8] : ({ merchant: [20, 30], jungin: [30, 45], nobi: [2, 3], farmer: [5, 8] } as Record<string, [number, number]>)[g.cls] ?? [6, 9]) : [3, 5];
    const add = Math.round(NYG(rng.int(lo, hi)) * pl); pay(s, h, add, 'Work', `${sp.first}’s ${man(sp) ? 'earnings' : 'weaving and sewing'}`); income += add;
  }
  const kids = house.filter((x) => x !== p && ageOf(s, x) >= 12 && ageOf(s, x) < 16).length;
  if (kids && g.cls !== 'yangban') { const m = Math.round(NYG(1.5) * pl * kids); pay(s, h, m, 'Work', 'The older children’s work'); income += m; }
  // the military cloth tax
  let gunpo = 0;
  if (hist(s) && y < 1894 && !g.exile) {
    const liable = house.filter((x) => man(x) && ageOf(s, x) >= 16 && ageOf(s, x) <= 60).length;
    const pays = y >= 1871 ? true : (g.cls === 'farmer' || g.cls === 'merchant') && !g.bought && g.career?.track !== 'army' && !cloistered(g);
    if (pays && liable) { gunpo = Math.round(NYG(y >= 1750 ? 1 : 2) * pl * liable); pay(s, h, -gunpo, 'Tax', 'The military cloth tax'); notes.push(`The military cloth tax: ${money(s, gunpo)}.`); }
  }
  const living = g.exile ? Math.round(NYG(2) * pl) : cloistered(g) ? 0 : Math.round(NYG((g.cls === 'nobi' ? 0.5 + hh * KEEP_ADULT * 0.15 : 1 + hh * KEEP_ADULT * (g.place === FARM ? 0.6 : 1)) * pl + (g.cls === 'yangban' ? 20 * pl : 0)));
  if (living) pay(s, h, -living, 'Living', `Rice, firewood, cloth and soy for ${y}${g.cls === 'yangban' ? ', and the household’s servants' : ''}`);
  if (hard(s)) notes.push('A hard year.');
  if (h.cash < 0) notes.push(g.place === FARM ? 'We borrowed grain from the landlord in spring, to repay half again at harvest.' : 'We borrowed from a moneylender.');
  for (const t of notes) log(s, t, 'neutral');
  return [`${y}: ${money(s, income)} came in; ${living ? `the household cost ${money(s, living + gunpo)}` : cloistered(g) ? (g.career?.track === 'palace' ? 'the palace keeps you' : 'the temple keeps you') : 'nothing to spend'}.`, ...notes].join(' ');
}

function people(s: GameState, p: Person): void {
  const g = JS(s);
  const rng = R(s);
  const y = s.year;
  const h = hist(s);
  const war = h && y >= 1592 && y <= 1594;
  const famine = h && ((y >= 1670 && y <= 1671) || (y >= 1695 && y <= 1696));
  const cholera = h && (y === 1821 || y === 1859 || y === 1886);
  const plague = war ? 1.6 : famine ? 1.8 : cholera ? 1.4 : 1;
  for (const o of Object.values(s.people)) {
    if (!o.alive || o.id === p.id || o.country !== JS_C) continue;
    const a = ageOf(s, o);
    const q = (a < 1 ? 0.2 : a < 5 ? 0.04 : a < 15 ? 0.006 : 0.009 * Math.exp(0.06 * (a - 20))) * plague;
    const fam = p.rels[o.id] && ['parent', 'child', 'spouse', 'sibling'].includes(p.rels[o.id]!.kind);
    if (rng.chance(Math.min(0.6, q)) && !(fam && cheatOn(s, 'protectFamily'))) {
      o.alive = false; o.deathYear = y;
      o.deathCause = war && rng.chance(0.4) ? 'Killed in the war' : famine ? 'Hunger' : cholera ? 'Cholera' : a < 5 ? rng.pick(['Smallpox', 'Smallpox', 'Fever', 'Measles']) : a > 60 ? 'Old age' : rng.pick(['Fever', 'Typhus', 'Consumption', 'Dysentery', 'A stroke']);
      if (p.rels[o.id]) news(s, `${fullName(o)} died (${o.deathCause.toLowerCase()}).`, fam ? 'bad' : 'neutral');
      if (fam) stat(p, 'happiness', -12);
      if (fam && p.parents.includes(o.id) && o.cash > 0) { pay(s, p, o.cash, 'Inheritance', `From ${fullName(o)}`); o.cash = 0; }
    }
  }
  const sp = person(s, p.spouseId);
  const mother = p.gender === 'female' ? p : sp?.gender === 'female' ? sp : undefined;
  const father = mother === p ? sp : p;
  if (sp?.alive && mother && father && !g.exile && !cloistered(g) && ageOf(s, mother) >= 15 && ageOf(s, mother) <= 42 && rng.chance(0.26)) {
    const kid = birth(s, { birthYear: y, parents: [father, mother], place: g.place, last: father.last, cls: g.cls });
    kid.sig = true; kid.trade = 'Child'; kid.flags.keep = 1;
    relate(s, p, kid, 'child', 'parent', 90, 90);
    relate(s, sp, kid, 'child', 'parent', 90, 90);
    news(s, `${kid.first} was born${kid.gender === 'male' && g.cls !== 'nobi' ? ' — a son, and a straw rope with red peppers hung across the gate' : ''}.`, 'big');
    if (mother === p && !survivesAll(s, p) && rng.chance(0.015)) { playerDies(s, 'Childbirth'); return; }
  }
  const age = ageOf(s, p);
  applyYearCheats(s, p);
  stat(p, 'health', ((86 - Math.max(0, age - 25) * 0.9) - p.stats.health) * 0.25);
  if (age > 30) stat(p, 'looks', -rng.float(0, 1.1));
  const q = (age < 1 ? 0.12 : age < 5 ? 0.028 : age < 15 ? 0.005 : 0.008 * Math.exp(0.06 * (age - 20))) * clamp(Math.exp((60 - p.stats.health) / 25), 0.4, 6) * plague;
  if (!survivesAll(s, p) && (p.stats.health <= 0 || rng.chance(Math.min(0.6, q)))) { playerDies(s, war ? 'Killed in the war' : famine ? 'Hunger, in the great famine' : cholera ? 'Cholera' : age > 60 ? 'Old age' : rng.pick(['Fever', 'Typhus', 'Consumption', 'Smallpox'])); return; }
  if (survivesAll(s, p) && p.stats.health <= 0) p.stats.health = 1;
}

function purge(s: GameState, p: Person): boolean {
  const g = JS(s);
  const rng = R(s);
  g.standing = clamp(g.standing - 12);
  const rank = g.career?.track === 'civil' ? g.career.rank : -1;
  if (g.career?.track === 'civil') { delete g.career; p.trade = occupation(s, p); news(s, 'Your faction has fallen. You have been dismissed from office.', 'bad'); }
  if (rank >= 3 && rng.chance(0.25)) { if (banish(s, p, 'Given the poison cup by royal order', 0.6, rng.int(3, 6))) return true; }
  else if (rank >= 0 && rng.chance(0.4)) { if (banish(s, p, 'Given the poison cup by royal order', 0.03, rng.int(2, 5))) return true; }
  return false;
}
function reward(s: GameState, p: Person): void {
  const g = JS(s);
  g.standing = clamp(g.standing + 10);
  const next = g.career?.track === 'civil' ? JS_TRACKS.civil[g.career.rank + 1] : undefined;
  if (g.career && next) { g.career.rank += 1; g.career.since = s.year; p.trade = occupation(s, p); news(s, `Your faction is in power: you are ${next.title} now.`, 'big'); }
  else news(s, 'Your faction is in power.', 'good');
}

function chronicle(s: GameState, p: Person): void {
  const g = JS(s);
  if (!hist(s)) return;
  const rng = R(s);
  for (const c of JS_CHRONICLE) {
    if (c.y !== s.year || g.seen.includes(c.id)) continue;
    g.seen.push(c.id);
    news(s, c.text, c.tone);
    if (g.exile) continue;
    switch (c.fx) {
      case 'imjin':
        if (g.place === SEOUL) {
          g.hard = Math.max(g.hard ?? 0, 2);
          const h = head(s, p); if (h.cash > 0) { const lost = Math.round(h.cash * 0.3); h.cash -= lost; news(s, `In the flight from the city you lost ${money(s, lost)}.`, 'bad'); }
          if (g.cls === 'nobi' && rng.chance(0.4)) makeFree(s, p, 'The slave registers burned with the palace. Nobody can prove you belong to anyone now.');
        }
        break;
      case 'famine': g.hard = Math.max(g.hard ?? 0, 1); break;
      case 'injo': if (g.faction === 'northerners') { if (purge(s, p)) return; } else if (g.faction === 'westerners') reward(s, p); break;
      case 'gyeongsin': if (g.faction === 'southerners') { if (purge(s, p)) return; } else if (g.faction === 'westerners') reward(s, p); break;
      case 'gisa': if (g.faction === 'westerners') { if (purge(s, p)) return; } else if (g.faction === 'southerners') reward(s, p); break;
      case 'gapsul': if (g.faction === 'southerners') { if (purge(s, p)) return; } else if (g.faction === 'westerners') reward(s, p); break;
      case 'sinim': if (g.faction === 'westerners') { if (purge(s, p)) return; } break;
      case 'yeongjo': if (g.faction === 'westerners') reward(s, p); break;
      case 'persecution': case 'sinyu': case 'byeongin':
        if (c.fx === 'sinyu' && g.faction) delete g.faction;
        if (g.faith === 'catholic' && rng.chance(c.fx === 'byeongin' ? 0.35 : 0.25)) {
          news(s, 'Arrested as a Catholic. They beat you and told you to curse the Lord of Heaven.', 'bad');
          if (rng.chance(0.5)) { if (!survivesAll(s, p)) { playerDies(s, 'Beheaded for the Catholic faith'); return; } }
          if (banish(s, p, 'Beheaded for the Catholic faith', 0, rng.int(3, 6))) return;
        }
        break;
      case 'nobi1886': break;
      case 'gabo':
        if (g.cls === 'nobi') makeFree(s, p, 'Slavery is abolished. Your master has no more claim on you.');
        if (g.cls === 'yangban') { g.standing = clamp(g.standing - 8); news(s, 'The yangban are no longer a privileged order — in law, at least.', 'neutral'); }
        break;
      case 'eulmi':
        if (g.irregular === 'donghak') { delete g.career; delete g.irregular; if (banish(s, p, 'Hanged after the Donghak war', 0.3, rng.int(3, 5))) return; }
        if (man(p) && ageOf(s, p) >= 16) news(s, '“I may lose my head, but not my hair,” say the old scholars. Police are cutting topknots in the street.', 'bad');
        break;
      case 'army': if (g.career?.track === 'army' && !g.irregular) { delete g.career; p.trade = occupation(s, p); news(s, 'The army is disbanded. You are a soldier no longer.', 'bad'); } break;
      case 'annex': if (g.career?.track === 'civil' || g.career?.track === 'palace' || g.career?.track === 'technical') { delete g.career; p.trade = occupation(s, p); news(s, 'There is no kingdom to serve.', 'bad'); } break;
      default: break;
    }
  }
}

function rollAlt(s: GameState): void {
  const g = JS(s);
  const rng = R(s);
  g.altWar ??= {};
  if (rng.chance(0.06)) g.altWar[s.year] = rng.pick(['Japanese pirates', 'the Jurchens', 'a rebel in the north', 'the Ming']);
  for (const k of Object.keys(g.altWar)) if (Number(k) < s.year - 3) delete g.altWar[Number(k)];
}

/** Plain numbers for the screen. */
export function jsView(s: GameState) {
  const g = JS(s);
  const p = player(s);
  const w = warFor(s);
  const r = careerRank(g);
  return {
    year: yearLabel(s.year), ruler: rulerOf(s.year), cls: JS_CLASS_NAME[g.cls], faith: JS_FAITH_NAME[g.faith], place: placeName(s, g),
    learned: !!g.learned, studying: g.studyUntil, exile: g.exile, faction: g.faction ? FACTION_NAME[g.faction] : undefined, nobi: g.cls === 'nobi', bought: !!g.bought,
    irregular: g.irregular, standing: Math.round(g.standing), trade: g.trade ? { ...g.trade, name: JS_TRADE_BY_ID[g.trade.id]!.name } : undefined,
    career: r ? rankTitle(r, p) : undefined, war: w ? { name: w.name, where: w.where } : undefined, hard: hard(s), exam: examsOpen(s) && examYear(s),
    campaigns: g.campaigns, markets: g.markets, news: g.news, purse: purse(s, p),
  };
}

export function jsHeir(s: GameState, h: Person): void {
  const g = JS(s);
  delete g.career; delete g.studyUntil; delete g.oldTrade; delete g.faction; delete g.irregular;
  if (g.exile || g.place === EXILE || g.place === TEMPLE) { delete g.exile; g.place = g.home && g.home !== EXILE && g.home !== TEMPLE ? g.home : SEOUL; h.city = g.place; }
  delete g.home;
  if (g.trade && JS_TRADE_BY_ID[g.trade.id]!.who === 'men' && !man(h)) delete g.trade;
  if (g.trade && JS_TRADE_BY_ID[g.trade.id]!.who === 'women' && man(h)) delete g.trade;
  if (g.trade && JS_TRADE_BY_ID[g.trade.id]!.learned) delete g.trade;
  if (!(g.cls === 'yangban' && man(h) && ageOf(s, h) >= 16)) delete g.learned;
  g.campaigns = 0; g.markets = 0;
  g.standing = Math.round(g.standing * 0.7);
  h.trade = occupation(s, h);
}
ERA_HOOKS.jsHeir = jsHeir;
