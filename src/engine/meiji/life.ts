// Meiji Japan: a life from 1868, lived a year at a time, through the Restoration,
// the end of the samurai, the new schools, railways and mills, the Diet, three
// wars and an empire, the Taishō years and the great earthquake. Reel silk or pull
// a rickshaw (both played as situations); be conscripted or go to the Military
// Academy and fight (campaigns played as situations); rise in the ministries, the
// Diet or a company; emigrate to Hawaii or California. The rules of the time
// apply: only samurai bore arms before 1873; men wore topknots until they chose
// to cut them; the vote went only to men who paid fifteen yen in tax, then ten,
// then three, then (1925) to every man; women could not vote, hold office, or
// even attend a political meeting until 1922. Deterministic: R(s) only.
import type { GameState, Person, Gender, ActiveShift } from '../types.js';
import type { MjState } from './mjtypes.js';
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
  YEN, MJ_START, MJ_C, MJ_CLASS_NAME, MJ_HOME_NAME, MJ_HOME_PLACE, MJ_FAITH_NAME, eraName, pmOf, ELECTIONS, MJ_CHRONICLE, mjWarIn, MJ_TRADES, MJ_TRADE_BY_ID,
  MJ_TRACKS, priceLevel, riceLevel, LAND_YIELD, LAND_PRICE, KEEP_ADULT, PASSAGE, UNIVERSITY,
  type MjClass, type MjHome, type MjFaith, type MjWar, type MjRank,
} from '../../content/meiji.js';

export function MS(s: GameState): MjState { if (!s.meiji) throw new Error('Not a Meiji game'); return s.meiji; }
export const yearLabel = (y: number): string => `${y}`;
const man = (p: Person) => p.gender === 'male';
export function careerRank(g: MjState): MjRank | undefined { return g.career ? MJ_TRACKS[g.career.track][g.career.rank] : undefined; }
const hist = (s: GameState) => MS(s).history === 'historical';
const abroad = (g: MjState) => g.place === 'Hawaii' || g.place === 'California';
const SURNAMES: Record<'samurai' | 'common', readonly string[]> = {
  samurai: ['Ōyama', 'Kawamura', 'Ijichi', 'Murata', 'Nire', 'Shinohara', 'Kirino', 'Yamakawa', 'Saigō', 'Akiyama', 'Hirose', 'Kodama', 'Nogi', 'Takeda', 'Ōtori', 'Kuroda'],
  common: ['Satō', 'Suzuki', 'Takahashi', 'Tanaka', 'Watanabe', 'Itō', 'Yamamoto', 'Nakamura', 'Kobayashi', 'Katō', 'Yoshida', 'Yamada', 'Sasaki', 'Yamaguchi', 'Matsumoto', 'Inoue', 'Kimura', 'Hayashi'],
};
const GIVEN: Record<'samurai' | 'common', { male: readonly string[]; female: readonly string[] }> = {
  samurai: { male: ['Naoyuki', 'Tadashi', 'Hisashi', 'Masayoshi', 'Shigenobu', 'Tomomi', 'Kōichirō', 'Yoshinori', 'Kiyotaka', 'Tsunenori', 'Morihiro', 'Takanori'], female: ['Yae', 'Take', 'Teru', 'Nao', 'Michi', 'Sumi', 'Kayo', 'Shizu', 'Tose', 'Mitsu'] },
  common: { male: ['Tarō', 'Jirō', 'Saburō', 'Kumakichi', 'Sakichi', 'Seiichi', 'Heikichi', 'Genzō', 'Tokujirō', 'Kōtarō', 'Yasujirō', 'Toshio', 'Kichibei', 'Matsugorō'], female: ['Hana', 'Kiku', 'Haru', 'Tome', 'Matsu', 'Ume', 'Yoshi', 'Fuku', 'Kane', 'Tsuru', 'Chiyo', 'Sada', 'Kin', 'Fumi'] },
};
const stock = (cls: MjClass): 'samurai' | 'common' => (cls === 'shizoku' || cls === 'daimyo' ? 'samurai' : 'common');
function birth(s: GameState, o: { birthYear: number; gender?: Gender; parents?: Person[]; place: string; first?: string; last?: string; cls: MjClass }): Person {
  const x = makePerson(s, { birthYear: o.birthYear, country: MJ_C, city: o.place, wealthClass: 1, ...(o.parents ? { parents: o.parents } : {}), ...(o.gender ? { gender: o.gender } : {}), ...(o.first ? { first: o.first } : {}) });
  const given = GIVEN[stock(o.cls)];
  if (!o.first) { const taken = takenNames(s, o.parents ?? []); const pool = (x.gender === 'male' ? given.male : given.female).filter((n) => !taken.has(n)); x.first = R(s).pick(pool.length ? pool : x.gender === 'male' ? given.male : given.female); }
  x.last = o.last ?? R(s).pick(SURNAMES[stock(o.cls)]);
  x.flags.sf = 1;
  if (!o.parents?.length) { const rng = R(s); x.look.skin = rng.int(1, 2); x.look.hairColor = 0; x.look.eyes = rng.pick([4, 4, 0]); }
  return x;
}

// ------------------------------------------------------------ a new life
export interface MjStart { seed?: number; first?: string; gender?: Gender; cls?: MjClass; home?: MjHome; faith?: MjFaith; start?: 'born' | 'youth' | 'adult'; history?: 'historical' | 'alternate' }
const RETAINER: Record<MjHome, string> = { tokyo: 'A retainer of the shogun', osaka: 'A samurai of the Osaka garrison', satsuma: 'A samurai of Satsuma', choshu: 'A samurai of Chōshū', aizu: 'A samurai of Aizu', shinshu: 'A samurai of the Takashima domain' };
const START: Record<MjClass, { cash: number; standing: number; trade?: string; land: number; stipend?: number }> = {
  daimyo: { cash: 20000, standing: 70, land: 0, stipend: 4000 },
  shizoku: { cash: 30, standing: 35, land: 0, stipend: 80 },
  merchant: { cash: 400, standing: 25, trade: 'merchant', land: 0 },
  artisan: { cash: 25, standing: 15, trade: 'carpenter', land: 0 },
  farmer: { cash: 20, standing: 15, trade: 'farmer', land: 2 },
};

export function newMjGame(o: MjStart = {}): GameState {
  const seed = (o.seed ?? Math.floor(Math.random() * 2 ** 31)) >>> 0;
  const s = emptyState(seed, MJ_START);
  s.era = 'meiji';
  const rng = R(s);
  const cls = o.cls ?? 'shizoku';
  const home: MjHome = o.home ?? (cls === 'farmer' ? 'shinshu' : cls === 'merchant' ? 'osaka' : 'tokyo');
  const faith: MjFaith = o.faith ?? 'buddhist';
  const st = START[cls];
  const place = faith === 'christian' ? 'Urakami' : MJ_HOME_PLACE[home];
  const myAge = o.start === 'born' ? 0 : o.start === 'adult' ? 20 : 16;
  const fam = rng.pick(SURNAMES[stock(cls)]);
  const father = birth(s, { birthYear: MJ_START - myAge - rng.int(24, 36), gender: 'male', place, last: fam, cls });
  const mother = birth(s, { birthYear: MJ_START - myAge - rng.int(18, 26), gender: 'female', place, last: fam, cls });
  relate(s, father, mother, 'spouse', 'spouse', rng.int(40, 75)); father.spouseId = mother.id; mother.spouseId = father.id;
  const me = birth(s, { birthYear: MJ_START - myAge, parents: [father, mother], place, last: fam, cls, ...(o.gender ? { gender: o.gender } : {}), ...(o.first ? { first: o.first } : {}) });
  s.playerId = me.id; me.wasPlayer = true; me.sig = true;
  relate(s, me, father, 'parent', 'child', 70, 80);
  relate(s, me, mother, 'parent', 'child', 80, 85);
  for (let i = 0; i < rng.int(1, 4); i++) {
    const sb = birth(s, { birthYear: Math.max(mother.birthYear + 15, MJ_START - rng.int(Math.max(0, myAge - 8), myAge + 8)), parents: [father, mother], place, last: fam, cls });
    if (ageOf(s, sb) < 0) continue;
    relate(s, me, sb, 'sibling', 'sibling', rng.int(45, 80)); sb.sig = true; sb.flags.keep = 1;
  }
  for (const x of [father, mother]) { x.sig = true; x.flags.keep = 1; }
  father.trade = cls === 'daimyo' ? 'Lord of the domain' : cls === 'shizoku' ? RETAINER[home] : MJ_TRADE_BY_ID[st.trade!]!.name;
  mother.trade = cls === 'farmer' ? 'Farmer and silkworm-raiser' : 'Keeping house';
  const patron = birth(s, { birthYear: MJ_START - rng.int(40, 58), gender: 'male', place, cls: cls === 'farmer' || cls === 'artisan' || cls === 'merchant' ? 'merchant' : 'shizoku' });
  patron.trade = cls === 'farmer' ? 'The village headman' : cls === 'merchant' || cls === 'artisan' ? 'The wholesaler your family deals with' : 'An elder of the domain'; patron.sig = true; patron.flags.keep = 1; patron.cash = YEN(5000);
  relate(s, me, patron, 'boss', 'coworker', 40, 35);
  for (let i = 0; i < 5; i++) {
    const n = birth(s, { birthYear: MJ_START - myAge - rng.int(-4, 10), place, cls: rng.chance(0.7) ? cls : 'artisan' });
    n.trade = ageOf(s, n) < 12 ? 'Child' : rng.pick(['Farmer', 'Carpenter', 'Merchant', 'Rickshaw puller', 'Keeping house', 'Shop apprentice']);
    n.sig = true; n.flags.keep = 1;
    if (myAge >= 6) relate(s, me, n, 'friend', 'friend', rng.int(35, 65));
  }
  const tradeId = st.trade && !man(me) && MJ_TRADE_BY_ID[st.trade]!.who === 'men' ? 'maid' : st.trade;
  s.meiji = {
    cls, home, faith, history: o.history ?? 'historical', place, land: st.land, bonds: 0, topknot: true, standing: st.standing, campaigns: 0, votes: 0, seen: [], news: [],
    ...(st.stipend ? { stipend: st.stipend } : {}),
    ...(tradeId && myAge >= 14 ? { trade: { id: tradeId, skill: 30, since: MJ_START } } : {}),
  };
  if (myAge >= 16) me.cash = YEN(st.cash); else father.cash = YEN(st.cash);
  me.trade = occupation(s, me);
  log(s, `I was ${myAge ? `born ${myAge} years ago` : 'born'} in ${faith === 'christian' ? 'Urakami, by Nagasaki, to a family that has kept the faith in secret for two hundred years' : MJ_HOME_NAME[home].split(' (')[0]!.split(' — ')[0]}. ${MJ_CLASS_NAME[cls]}.`, 'big');
  if (myAge > 0) log(s, `It is ${s.year}, the first year of Meiji. I am ${fullName(me)}, ${myAge} years old.`, 'neutral');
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
function news(s: GameState, t: string, tone: 'good' | 'bad' | 'neutral' | 'big' = 'neutral'): void { log(s, t, tone); MS(s).news.push(t); }
const P$ = (s: GameState, n: number) => Math.round(YEN(n) * (hist(s) ? priceLevel(s.year) : 1));
const studying = (s: GameState) => (MS(s).studyUntil ?? 0) > s.year;
export function occupation(s: GameState, p: Person): string {
  const g = MS(s);
  const age = ageOf(s, p);
  if (age < 6) return 'Child';
  if (age < 12) return hist(s) && s.year < 1872 ? 'At the temple school' : 'At school';
  if (studying(s)) return g.studyFor === 'academy' ? 'Cadet at the Military Academy' : 'University student';
  const r = careerRank(g);
  if (r) return r.title;
  if (g.trade) return MJ_TRADE_BY_ID[g.trade.id]!.name;
  if (g.cls === 'daimyo') return man(p) ? (hist(s) && s.year >= 1884 ? 'A peer of the realm' : 'Heir to the domain') : 'A lady of the house';
  if (g.cls === 'shizoku' && man(p) && hist(s) && s.year < 1876) return 'Samurai';
  return g.land > 0 ? 'Farmer' : 'Day labourer';
}
export function warFor(s: GameState, y = s.year): MjWar | undefined {
  const g = MS(s);
  if (g.history === 'historical') return mjWarIn(y);
  const c = g.altWar?.[y];
  return c ? { id: `alt${y}`, from: y, to: y, name: `War with ${c}`, where: c, card: 'alt', won: true } : undefined;
}
const hard = (s: GameState) => (MS(s).hard ?? 0) > 0;
/** Who could vote, by the law of each year. */
export function canVote(s: GameState, p: Person): string | undefined {
  const g = MS(s);
  if (!hist(s)) return ageOf(s, p) < 25 ? 'You must be twenty-five.' : undefined;
  if (!man(p)) return s.year < 1922 ? 'Women cannot vote — and the law forbids them even to attend a political meeting.' : 'Women cannot vote. Since 1922 they may at least attend political meetings.';
  if (ageOf(s, p) < 25) return 'You must be twenty-five.';
  if (abroad(g)) return 'You are abroad.';
  if (s.year >= 1925) return undefined;
  const [tax, land, cash] = s.year >= 1919 ? [3, 1, 300] : s.year >= 1900 ? [10, 2, 1000] : [15, 3, 1500];
  return g.land >= land || purse(s, p) >= YEN(cash) || g.cls === 'daimyo' ? undefined : `Only men who pay ${tax} yen a year in direct tax may vote — about ${land} chō of land, or a business to match.`;
}

// ------------------------------------------------------------ actions
export interface MjAction { id: string; label: string; group: string; locked?: string; hint?: string }
export function mjActions(s: GameState, p: Person): MjAction[] {
  const out: MjAction[] = [];
  const add = (id: string, label: string, group: string, locked?: string, hint?: string) => out.push({ id, label, group, ...(locked ? { locked } : {}), ...(hint ? { hint } : {}) });
  if (!p.alive) return out;
  const g = MS(s);
  const age = ageOf(s, p);
  if (s.shift?.kind === 'mill' || s.shift?.kind === 'rickshaw' || s.shift?.kind === 'heitai') { add('m_continue', s.shift.kind === 'mill' ? 'Back to the mill' : s.shift.kind === 'rickshaw' ? 'Back to the shafts' : 'Back to the regiment', 'Now'); return out; }
  const once = (k: string, n = 1) => (useCount(s, k) >= n ? 'Done this year.' : undefined);
  const cash = purse(s, p);
  const y = s.year;
  const W = 'Work';
  if (age < 6) add('m_play', 'Play in the lane', W, once('m_play', 2));
  else if (age < 12) {
    add('m_school', hist(s) && y < 1872 ? 'Learn to read at the temple school' : 'Go to elementary school', W, once('m_school'), hist(s) && y < 1872 ? 'Brush, ink and the Thousand Character Classic.' : 'Slates, the abacus, and the Emperor’s portrait in its shrine.');
    add('m_chores', g.cls === 'farmer' ? 'Help in the paddies and with the silkworms' : 'Help at home', W, once('m_chores'));
  } else if (studying(s)) {
    add('m_study', g.studyFor === 'academy' ? 'Drill, tactics and German' : 'Study', W, once('m_study'), `Until ${g.studyUntil}.`);
  } else {
    if (g.trade && !(g.career && g.career.track !== 'diet')) {
      const t = MJ_TRADE_BY_ID[g.trade.id]!;
      add('m_work', `Work from dark to dark as a ${t.name.toLowerCase()} (skill ${Math.round(g.trade.skill)})`, W, once('m_work'), 'More money and skill, at a cost to your health.');
      if (t.id === 'silk' || t.id === 'cotton') add('m_mill', 'Work the long shift at the mill', W, once('m_mill', 2), 'The whistle blows at half past four.');
      if (t.id === 'rickshaw') add('m_rick', 'Take fares through the city', W, once('m_rick', 2));
      add('m_quit', 'Give up your work', W, g.contract && g.contract > y ? `Your contract runs until ${g.contract}.` : undefined);
    } else if (!g.career) {
      for (const t of MJ_TRADES) {
        const lock = t.place && !t.place.includes(g.place) ? `Only in ${t.place.join(' or ')}.` : !t.place && abroad(g) && t.id !== 'merchant' ? 'Not here.'
          : t.who === 'men' && !man(p) ? 'Men’s work, in these years.' : t.who === 'women' && man(p) ? 'Women’s work, in these years.'
          : t.degree && !g.degree ? 'You need a university degree.' : t.min && p.stats.smarts < t.min ? `Needs smarts ${t.min}.` : t.from && hist(s) && y < t.from ? `Not until ${t.from}.` : undefined;
        add(`m_trade:${t.id}`, `Take up work: ${t.name.toLowerCase()}`, 'Find work', lock, t.desc);
      }
    }
    if (man(p) && g.topknot && age >= 12) add('m_zangiri', 'Cut off your topknot', W, hist(s) && y < 1871 ? 'Not yet: a man without a topknot is a priest, a criminal or a madman.' : undefined, 'A cropped head, Western style — “the sound of civilisation and enlightenment”.');
    if (!g.degree && age >= 16 && age <= 28 && !abroad(g)) add('m_university', `Go to university (${money(s, P$(s, UNIVERSITY))})`, W, hist(s) && y < 1877 ? 'The University of Tokyo opens in 1877.' : !man(p) && hist(s) && y < 1901 ? 'No college in Japan admits women until the women’s colleges of 1900 and 1901.' : p.stats.smarts < 55 ? 'Needs smarts 55.' : cash < P$(s, UNIVERSITY) ? `You need ${money(s, P$(s, UNIVERSITY))}.` : undefined, !man(p) && hist(s) && y < 1913 ? 'A women’s college; the Imperial Universities admit their first women in 1913.' : 'Three years in Hongō, behind the Red Gate.');
    if (man(p) && age >= 16 && age <= 22 && !g.career && !abroad(g)) add('m_academy', 'Enter the Military Academy', W, hist(s) && y < 1875 ? 'The Military Academy opens in 1875.' : p.stats.smarts < 50 ? 'Needs smarts 50.' : undefined, 'Three years, then a commission as second lieutenant.');
    if (age >= 18 && !abroad(g) && g.place !== 'Urakami') add('m_buyland', `Buy a chō of rice land (${money(s, P$(s, LAND_PRICE))})`, W, cash < P$(s, LAND_PRICE) ? `You need ${money(s, P$(s, LAND_PRICE))}.` : undefined, `About ${money(s, P$(s, LAND_YIELD))} a year clear — less when rice is cheap, and the tax is due in cash all the same.`);
    if (age >= 18 && g.land > 0) add('m_sellland', `Sell a chō of land (${money(s, P$(s, LAND_PRICE * (hist(s) ? riceLevel(y) : 1)))})`, W);
  }
  // --- moving and emigrating
  const G = 'Moving on';
  if (age >= 16 && !g.exile) {
    if (!abroad(g)) {
      for (const dest of ['Tokyo', 'Osaka'] as const) if (g.place !== dest) add(`m_move:${dest}`, `Move to ${dest}`, G, once('m_moveyear'));
      if (g.place !== 'Hokkaidō') add('m_hokkaido', man(p) && g.cls === 'shizoku' && hist(s) && y >= 1875 && y <= 1904 ? 'Go to Hokkaidō as a soldier-settler' : 'Settle in Hokkaidō', G, once('m_moveyear') ?? (hist(s) && y < 1869 ? 'The island is still called Ezo, and the shogun’s last men hold Hakodate.' : undefined), man(p) && g.cls === 'shizoku' ? 'The tondenhei: a house, a rifle, and land to clear in the north. The land was the Ainu’s.' : 'Cleared land, cold winters, and herring by the boatload. The land was the Ainu’s.');
      if (age <= 40) add('m_hawaii', 'Sign a three-year contract for the sugar plantations of Hawaii', G, once('m_moveyear') ?? (g.career ? 'Not while you hold a post.' : undefined) ?? (hist(s) && (y < 1885 || y > 1907) ? (y < 1885 ? 'The emigration to Hawaii begins in 1885.' : 'Since 1908, only wives may go.') : undefined), 'The planters pay the passage; you pay it back from your wages.');
      if (man(p) && age >= 18 && age <= 35) add('m_america', `Sail for California (${money(s, P$(s, PASSAGE * 3))})`, G, once('m_moveyear') ?? (g.career ? 'Not while you hold a post.' : undefined) ?? (hist(s) && (y < 1890 || y > 1907) ? (y < 1890 ? 'Not yet — the labourers go to Hawaii first.' : 'The Gentlemen’s Agreement of 1908 has closed America to labourers.') : cash < P$(s, PASSAGE * 3) ? `You need ${money(s, P$(s, PASSAGE * 3))}.` : undefined), 'Farm work in the Sacramento delta, and a hope of land of your own.');
      if (!man(p) && age >= 18 && age <= 30 && !p.spouseId) add('m_picturebride', 'Go to America as a picture bride', G, once('m_moveyear') ?? (hist(s) && (y < 1908 || y > 1920) ? 'Picture brides sailed between 1908 and 1920.' : undefined), 'A husband you have seen only in a photograph, waiting on the dock in San Francisco.');
    } else add('m_gohome', 'Go home to Japan', G, g.contract && g.contract > y ? `Your contract runs until ${g.contract}.` : undefined);
  }
  // --- careers
  const C = 'Careers';
  const r = careerRank(g);
  if (g.career && r) {
    const t = g.career.track;
    const next = MJ_TRACKS[t][g.career.rank + 1];
    if (next && (t !== 'army' || g.career.rank >= 3)) {
      const lock = once('m_promote') ?? (g.standing < next.standing ? `You need standing ${next.standing}.` : next.smarts && p.stats.smarts < next.smarts ? `Needs smarts ${next.smarts}.`
        : (t === 'office' || t === 'company') && g.career.rank >= 1 && !g.degree && hist(s) && y >= 1894 ? 'The higher posts go to university men now.'
        : t === 'diet' && next.id === 'premier' && hist(s) && y < 1898 ? 'The genrō choose the prime ministers from among themselves.' : undefined);
      add('m_promote', `Seek promotion: ${next.title}`, C, lock);
    }
    add('m_leavecareer', t === 'army' ? 'Leave the army' : t === 'diet' ? 'Retire from the Diet' : 'Resign', C, t === 'army' && g.career.until && g.career.until > y ? `Your service runs until ${g.career.until}.` : t === 'army' && warFor(s) ? 'Not in wartime.' : undefined);
  } else if (age >= 16 && !abroad(g)) {
    add('m_army', 'Volunteer for the army', C, !man(p) ? 'Women did not serve.' : hist(s) && y < 1873 && g.cls !== 'shizoku' && g.cls !== 'daimyo' ? 'Before conscription, only samurai bear arms.' : age > 40 ? 'Too old.' : undefined, hist(s) && y < 1873 ? 'Your domain’s troops, under the new government.' : 'The conscript army: three years, French drill and later German.');
    add('m_office', 'Enter government service', C, !man(p) ? 'No woman held a government post.' : p.stats.smarts < 50 ? 'Needs smarts 50.' : hist(s) && y < 1887 && g.home !== 'satsuma' && g.home !== 'choshu' && g.standing < 35 ? 'In these years the ministries are run by Satsuma and Chōshū men and those they know. You need standing 35.' : undefined, hist(s) && y >= 1887 ? 'By examination, since 1887.' : 'The new ministries need men who can read.');
    add('m_company', 'Join a company — Mitsubishi, Mitsui, the Nippon Yūsen', C, !man(p) && hist(s) && y < 1910 ? 'The companies hire women as clerks only from about 1910.' : hist(s) && y < 1870 ? 'Not yet.' : p.stats.smarts < 50 ? 'Needs smarts 50.' : undefined, 'A desk, a ledger, a Western suit.');
    if (isElection(s) && age >= 30) add('m_stand', `Stand for the Diet (${money(s, P$(s, 300))})`, C, !man(p) ? 'Women could not stand for the Diet until 1946.' : canVote(s, p) ? 'You must be a voter yourself.' : g.standing < 40 ? 'You need standing 40.' : cash < P$(s, 300) ? `You need ${money(s, P$(s, 300))}.` : undefined, 'Speeches, sake for the voters, and a seat in the new Diet building.');
  }
  const w = warFor(s);
  if (g.career?.track === 'army' && w) add('m_campaign', `March to war: ${w.where}`, 'War', useCount(s, 'm_campaign') ? 'You have been in action this year.' : undefined);
  else if (g.career?.track === 'army') add('m_drill', 'Drill and stand inspection', 'War', once('m_drill'));
  if (w?.id === 'boshin' && hist(s) && man(p) && age >= 14 && !g.career && (g.cls === 'shizoku' || g.cls === 'daimyo')) add('m_boshin', g.home === 'aizu' ? 'Defend Aizu' : 'Take up your swords for the Emperor', 'War', useCount(s, 'm_campaign') ? 'You have fought this year.' : undefined, g.home === 'aizu' ? 'The imperial army is coming over the mountains to Wakamatsu.' : 'North, against the domains that still hold for the shogun.');
  if (w?.id === 'seinan' && hist(s) && man(p) && age >= 15 && g.home === 'satsuma' && g.cls === 'shizoku' && g.career?.track !== 'army') add('m_saigo', 'Join Saigō', 'War', useCount(s, 'm_campaign') ? 'You have fought this year.' : undefined, 'Thirty thousand Satsuma men, swords against rifles.');
  // --- votes
  if (isElection(s) && age >= 20) add('m_vote', 'Vote in the general election', 'Votes', once('m_vote') ?? canVote(s, p));
  // --- the town
  const T = 'The town';
  if (!abroad(g)) {
    add('m_bath', 'Go to the bathhouse', T, once('m_bath'));
    add('m_shrine', g.faith === 'christian' ? (hist(s) && y < 1873 ? 'Pray in secret' : 'Go to mass at the Ōura church') : 'Visit the shrine and the temple', T, once('m_shrine'));
    if (!hist(s) || y >= 1869) add('m_gyunabe', `Eat beef at a gyūnabe house (${money(s, P$(s, 0.1))})`, T, once('m_gyunabe'), 'Beef stewed with leeks in a pot — the taste of civilisation and enlightenment.');
    if (!hist(s) || y >= 1872) add('m_train', 'Ride the train', T, once('m_train'));
    if (!hist(s) || (y >= 1883 && y <= 1889)) add('m_rokumeikan', 'Dance at the Rokumeikan', T, once('m_rokumeikan') ?? (g.cls !== 'daimyo' && g.standing < 50 ? 'You need standing 50 — or a title.' : undefined), 'A Western ball in Hibiya: tailcoats, bustles and the waltz.');
    add('m_kabuki', 'See kabuki', T, once('m_kabuki'));
  }
  // --- home
  const H = 'Home & family';
  if (age >= 16 && !p.spouseId) add('m_marry', 'Ask a go-between to arrange a match', H, once('m_marry'));
  return out;
}
const isElection = (s: GameState) => !hist(s) ? s.year % 4 === 0 && s.year >= 1890 : ELECTIONS.includes(s.year);

export function mjAct(s: GameState, p: Person, id: string): string {
  const a = mjActions(s, p).find((x) => x.id === id);
  if (!a) return 'Not now.';
  if (a.locked) return a.locked;
  const g = MS(s);
  const rng = R(s);
  const [verb, arg] = id.split(':');
  switch (verb) {
    case 'm_continue': return 'CONTINUE';
    case 'm_play': use(s, 'm_play'); stat(p, 'happiness', 3); return rng.pick(['You flew a kite from the bridge.', 'You played tag in the temple yard until the priest chased you out.', 'You caught dragonflies by the river.']);
    case 'm_school': use(s, 'm_school'); stat(p, 'smarts', 3); return hist(s) && s.year < 1872 ? 'You copied characters until your arm ached.' : 'Reading, writing, arithmetic, and songs about the Emperor.';
    case 'm_chores': use(s, 'm_chores'); ext(p, 'fitness', 2); return g.cls === 'farmer' ? 'You fed the silkworms mulberry leaves day and night until they spun.' : 'Water from the well, the floors swept, the little ones minded.';
    case 'm_study': use(s, 'm_study'); stat(p, 'smarts', 4); return g.studyFor === 'academy' ? 'Drill at dawn, Clausewitz at night.' : 'English, German, law and the lecture halls.';
    case 'm_trade': {
      const t = MJ_TRADE_BY_ID[arg!]!;
      g.trade = { id: t.id, skill: 15, since: s.year }; p.trade = t.name;
      if ((t.id === 'silk' || t.id === 'cotton') && ageOf(s, p) < 18) { const adv = P$(s, 15); pay(s, head(s, p) === p ? person(s, p.parents[0]) ?? p : head(s, p), adv, 'Work', 'An advance on a daughter’s wages'); }
      return `You have taken up work: ${t.name.toLowerCase()}. ${t.desc}`;
    }
    case 'm_work': use(s, 'm_work'); stat(p, 'health', -3); g.trade!.skill = Math.min(100, g.trade!.skill + 4); return 'From before dawn to after dark.';
    case 'm_quit': delete g.trade; p.trade = occupation(s, p); return 'You have given it up.';
    case 'm_mill': return startShift(s, p, 'mill', 'mj_mill', 'the overseer');
    case 'm_rick': return startShift(s, p, 'rickshaw', 'mj_rick', 'the rickshaw-stand boss');
    case 'm_zangiri': g.topknot = false; p.flags.mjZangiri = 1; return 'Snip. Your father would not look at you for a week.';
    case 'm_university': spend(s, p, P$(s, UNIVERSITY), 'University fees'); g.studyUntil = s.year + 3; g.studyFor = 'university'; delete g.trade; p.trade = occupation(s, p); return man(p) ? 'You have passed the entrance examination. Three years in Hongō.' : 'A women’s college: English, literature, and a new kind of life.';
    case 'm_academy': g.studyUntil = s.year + 3; g.studyFor = 'academy'; delete g.trade; p.trade = occupation(s, p); return 'You have entered the Military Academy at Ichigaya.';
    case 'm_buyland': spend(s, p, P$(s, LAND_PRICE), 'Rice land'); g.land += 1; return 'A chō of paddy, registered in your name, and the land tax due on it every year.';
    case 'm_sellland': g.land -= 1; pay(s, head(s, p), P$(s, LAND_PRICE * (hist(s) ? riceLevel(s.year) : 1)), 'Property', 'Land sold'); return 'Sold. You will rent it back as a tenant, if the buyer lets you.';
    case 'm_move': use(s, 'm_moveyear'); g.place = arg!; p.city = g.place; return `You moved to ${arg}.`;
    case 'm_hokkaido': {
      use(s, 'm_moveyear'); g.place = 'Hokkaidō'; p.city = g.place; g.land += 2; p.flags.mjHokkaido = 1;
      return man(p) && g.cls === 'shizoku' && hist(s) && s.year >= 1875 && s.year <= 1904 ? 'A wooden house in a row of identical houses, a rifle, and five acres of forest to clear by spring. Drill in the mornings.' : 'Two chō of land to clear, in a country where the snow lies for five months.';
    }
    case 'm_hawaii': use(s, 'm_moveyear'); g.place = 'Hawaii'; p.city = g.place; g.contract = s.year + 3; g.oldTrade = g.trade; g.trade = { id: 'plantation', skill: 10, since: s.year }; p.trade = occupation(s, p); p.flags.mjHawaii = 1; return 'Two weeks in steerage to Honolulu, a number on a brass tag, and a plantation camp on Maui.';
    case 'm_america': use(s, 'm_moveyear'); spend(s, p, P$(s, PASSAGE * 3), 'Passage to San Francisco'); g.place = 'California'; p.city = g.place; g.oldTrade = g.trade; g.trade = { id: 'farmhand', skill: 10, since: s.year }; p.trade = occupation(s, p); return 'San Francisco, and a labour contractor who speaks Japanese, and the delta.';
    case 'm_picturebride': { use(s, 'm_moveyear'); g.place = 'California'; p.city = g.place; const r = marry(s, p, 'California'); return `You sailed to San Francisco with his photograph in your sleeve. ${r}`; }
    case 'm_gohome': { g.place = MJ_HOME_PLACE[g.home]; p.city = g.place; delete g.contract; if (g.trade && MJ_TRADE_BY_ID[g.trade.id]!.place) { if (g.oldTrade) g.trade = g.oldTrade; else delete g.trade; } delete g.oldTrade; g.standing = clamp(g.standing + 4); p.trade = occupation(s, p); return 'Home, with savings sewn into your coat, and stories nobody in the village quite believes.'; }
    case 'm_army': g.oldTrade = g.trade; g.career = { track: 'army', rank: 0, since: s.year, until: s.year + 3 }; delete g.trade; p.flags.mjServed = 1; p.trade = occupation(s, p); return 'A uniform, a rifle, and a sergeant who has never been to the city you came from.';
    case 'm_office': g.career = { track: 'office', rank: 0, since: s.year }; delete g.trade; p.trade = occupation(s, p); return 'A desk in the ministry, ink, seals and endless documents.';
    case 'm_company': g.career = { track: 'company', rank: 0, since: s.year }; delete g.trade; p.trade = occupation(s, p); return 'A desk in a brick office in Marunouchi.';
    case 'm_stand': {
      use(s, 'm_stand'); spend(s, p, P$(s, 300), 'An election campaign');
      if (rng.chance(clamp(0.25 + (g.standing - 40) / 80, 0.1, 0.7))) { g.career = { track: 'diet', rank: 0, since: s.year }; p.flags.mjDiet = 1; p.trade = occupation(s, p); ext(p, 'fame', 6); log(s, 'I was elected to the House of Representatives.', 'big'); return 'Elected! You take your seat in the Imperial Diet.'; }
      g.standing = clamp(g.standing - 2); return 'You lost. The other man had more sake and more friends.';
    }
    case 'm_promote': return promote(s, p);
    case 'm_leavecareer': { const was = g.career?.track; delete g.career; if (was === 'army' && g.oldTrade) { g.trade = g.oldTrade; delete g.oldTrade; } p.trade = occupation(s, p); return 'You have left.'; }
    case 'm_campaign': return startCampaign(s, p);
    case 'm_boshin': return startCampaign(s, p, g.home === 'aizu' ? 'aizu' : 'boshin');
    case 'm_saigo': return startCampaign(s, p, 'shiroyama');
    case 'm_drill': use(s, 'm_drill'); ext(p, 'fitness', 3); p.skills.arms = Math.min(100, (p.skills.arms ?? 0) + 2); return 'Drill, bayonet practice, and a long march in the rain.';
    case 'm_vote': use(s, 'm_vote'); g.votes += 1; p.flags.mjVote = g.votes; return 'You wrote the candidate’s name and your own on the ballot, and set your seal to it.';
    case 'm_bath': use(s, 'm_bath'); ext(p, 'stress', -4); stat(p, 'happiness', 2); return rng.pick(['Hot water up to your chin, and all the gossip of the ward.', 'The old men in the bath were arguing about the new tax.']);
    case 'm_shrine': use(s, 'm_shrine'); ext(p, 'stress', -3); stat(p, 'happiness', 2); return g.faith === 'christian' ? (hist(s) && s.year < 1873 ? 'Prayers whispered before a statue of Kannon that is really the Virgin.' : 'Mass in the open, for the first time in your family’s memory.') : 'A coin in the box, two claps, a bow — and a fortune slip tied to the tree.';
    case 'm_gyunabe': use(s, 'm_gyunabe'); spend(s, p, Math.min(P$(s, 0.1), Math.max(0, purse(s, p))), 'Beef'); stat(p, 'happiness', 3); return 'The pot bubbled, the beef was tough, and you felt very modern.';
    case 'm_train': use(s, 'm_train'); spend(s, p, Math.min(P$(s, 0.3), Math.max(0, purse(s, p))), 'A train ticket'); stat(p, 'happiness', 3); return 'You took off your geta on the platform, as some people do, and stepped aboard in your socks.';
    case 'm_rokumeikan': use(s, 'm_rokumeikan'); p.flags.mjRokumeikan = 1; stat(p, 'happiness', 4); g.standing = clamp(g.standing + 2); return 'Gaslight, a German band, and a quadrille you learned last week. A foreign diplomat stepped on your foot.';
    case 'm_kabuki': use(s, 'm_kabuki'); stat(p, 'happiness', 4); return 'Danjūrō in a history play. The audience shouted his name at the great pose.';
    case 'm_marry': return marry(s, p);
    default: return 'Not now.';
  }
}

function promote(s: GameState, p: Person): string {
  const g = MS(s);
  const rng = R(s);
  use(s, 'm_promote');
  const t = g.career!.track;
  const next = MJ_TRACKS[t][g.career!.rank + 1]!;
  const clan = hist(s) && s.year < 1900 && (g.home === 'satsuma' || g.home === 'choshu') && (t === 'army' || t === 'office') ? 0.12 : 0;
  const chance = clamp(0.3 + clan + (g.standing - next.standing) / 60 + (p.stats.smarts - (next.smarts ?? 40)) / 150, 0.06, 0.75);
  if (!rng.chance(chance)) { g.standing = clamp(g.standing - 1); return clan ? 'Somebody else got it — a man from another clan, for once.' : 'Somebody from Satsuma or Chōshū got it.'; }
  g.career!.rank += 1; g.career!.since = s.year; delete g.career!.until;
  g.standing = clamp(g.standing + 5);
  p.trade = occupation(s, p);
  if (next.id === 'minister') { p.flags.mjMinister = 1; ext(p, 'fame', 15); addFact(s, p.id, 'fame', 'became a Minister of State', true, [], 9); }
  if (next.id === 'premier') { p.flags.mjPremier = 1; ext(p, 'fame', 25); addFact(s, p.id, 'fame', 'became Prime Minister of Japan', true, [], 10); }
  if (next.id === 'president') { p.flags.mjPresident = 1; ext(p, 'fame', 10); addFact(s, p.id, 'fame', 'became president of a great company', true, [], 8); }
  if (next.id === 'general') { p.flags.mjGeneral = 1; ext(p, 'fame', 12); }
  log(s, `I became ${next.title}.`, 'big');
  return `You are ${next.title} now.`;
}

function marry(s: GameState, p: Person, where?: string): string {
  const g = MS(s);
  const rng = R(s);
  use(s, 'm_marry');
  const sp = birth(s, { birthYear: s.year - (man(p) ? rng.int(16, 22) : rng.int(20, 30)), gender: man(p) ? 'female' : 'male', place: where ?? g.place, cls: rng.chance(0.8) ? g.cls : g.cls === 'daimyo' ? 'shizoku' : 'artisan' });
  sp.sig = true; sp.flags.keep = 1;
  if (man(p)) sp.last = p.last; else p.last = sp.last;
  sp.trade = man(p) ? (g.cls === 'farmer' ? 'Farmer and silkworm-raiser' : 'Keeping house') : where ? 'Farm labourer in California' : rng.pick(['Farmer', 'Carpenter', 'Merchant', 'Rickshaw puller', 'Railway man']);
  relate(s, p, sp, 'spouse', 'spouse', rng.int(35, 70), rng.int(35, 70)); p.spouseId = sp.id; sp.spouseId = p.id;
  stat(p, 'happiness', 5);
  return `You married ${fullName(sp)}${where ? ' at the immigration station' : ''}. ${where ? 'He was older than his photograph.' : 'The go-between arranged a meeting, the families agreed, and three cups of sake were drunk three times.'}`;
}

// ------------------------------------------------------------ the mill and the rickshaw (played as situations)
function startShift(s: GameState, p: Person, kind: 'mill' | 'rickshaw', deck: string, boss: string): string {
  const g = MS(s);
  const rng = R(s);
  use(s, kind === 'mill' ? 'm_mill' : 'm_rick');
  const cards = rng.shuffle([...deckCards(s, deck)]).slice(0, 3).map((c) => c.id);
  const names = shiftNames(s, p);
  names.boss = boss;
  s.shift = {
    kind, track: g.trade?.id ?? kind, decks: [deck], cards, step: 0, score: 0, ok: 0, perf: 0, earned: 0, names, notes: [],
    tier: Math.round(clamp(25 + (g.trade?.skill ?? 0) / 2 + p.ext.fitness / 6)),
    camp: { id: `${kind}${s.year}`, name: kind === 'mill' ? 'The long shift' : 'A day between the shafts', where: g.place, days: 1, kind, won: true, role: 'soldier', how: 'volunteer', valour: 0, plunder: 0, ransom: 0 },
  };
  return kind === 'mill' ? 'MILL' : 'RICKSHAW';
}
function finishWorkShift(s: GameState, p: Person, sh: ActiveShift): string {
  const g = MS(s);
  const camp = sh.camp!;
  if (g.trade) g.trade.skill = Math.min(100, g.trade.skill + 1 + camp.valour);
  const extra = Math.round(P$(s, sh.kind === 'mill' ? 0.5 : 1) * (1 + camp.valour / 2));
  pay(s, p, extra, 'Work', sh.kind === 'mill' ? 'A bonus for good thread' : 'Fares and tips');
  if (sh.kind === 'mill' && camp.valour < 1) stat(p, 'health', -2);
  return sh.kind === 'mill' ? `The whistle blew at last. ${camp.valour >= 3 ? 'Your thread was graded first class: a bonus.' : 'Your fingers are raw.'}` : `A long day. ${money(s, extra)} in fares and tips.`;
}
SHIFT_HOOKS.mill = finishWorkShift;
SHIFT_HOOKS.rickshaw = finishWorkShift;

// ------------------------------------------------------------ war (played as situations)
function startCampaign(s: GameState, p: Person, named?: string): string {
  const g = MS(s);
  const rng = R(s);
  const w = warFor(s)!;
  use(s, 'm_campaign');
  const pick = (deck: string, taken: string[]) => { const pool = deckCards(s, deck).filter((c) => !taken.includes(c.id)); return pool.length ? rng.pick(pool).id : undefined; };
  const decks = ['mj_march', 'mj_battle', 'mj_named', 'mj_after'];
  const cards: string[] = [];
  for (const d of decks) { const id = d === 'mj_named' ? `mj_named.${named ?? w.card}` : pick(d, cards); if (id) cards.push(id); }
  const names = shiftNames(s, p);
  names.boss = named === 'shiroyama' ? 'Saigō' : named === 'aizu' ? 'the lord of Aizu' : 'the company commander';
  const won = named === 'aizu' || named === 'shiroyama' ? false : w.won;
  s.shift = {
    kind: 'heitai', track: careerRank(g)?.id ?? 'samurai', decks, cards, step: 0, score: 0, ok: 0, perf: 0, earned: 0, names, notes: named ? [named] : [],
    tier: Math.round(clamp(25 + g.campaigns * 4 + (p.skills.arms ?? 0) / 2 + (g.career?.rank ?? 0) * 5 + (g.cls === 'shizoku' ? 8 : 0))),
    camp: { id: `${w.id}${s.year}`, name: w.name, where: named === 'aizu' ? 'Aizu-Wakamatsu' : named === 'shiroyama' ? 'Shiroyama' : w.where, days: 0, kind: 'soldier', won, role: 'soldier', how: 'levy', valour: 0, plunder: 0, ransom: 0 },
  };
  return 'HEITAI';
}
function finishCampaign(s: GameState, p: Person, sh: ActiveShift): string {
  const camp = sh.camp!;
  const g = MS(s);
  const rng = R(s);
  const w = warFor(s);
  const named = sh.notes[0];
  const deadly = named === 'shiroyama' ? 4 : named === 'aizu' ? 2.5 : w?.deadly ?? 1;
  if (camp.fell || p.stats.health <= 0 || (rng.chance(0.03 * deadly) && !survivesAll(s, p))) {
    if (survivesAll(s, p)) p.stats.health = Math.max(15, p.stats.health);
    else { playerDies(s, named === 'shiroyama' ? 'Died with Saigō at Shiroyama' : `Killed in action ${/^(the |Korea|Kyūshū|Siberia)/.test(camp.where) ? 'in' : 'at'} ${camp.where}`); return named === 'shiroyama' ? 'You fell on the hill with the last of Saigō’s men.' : 'Your name will be enshrined at the Shōkonsha in Kudan.'; }
  }
  g.campaigns += 1;
  p.flags.mjCampaigns = (p.flags.mjCampaigns ?? 0) + 1;
  const lines: string[] = [];
  if (named === 'aizu') { p.flags.mjAizu = 1; g.standing = clamp(g.standing - 5); lines.push('The castle has surrendered. The Aizu clan is to be exiled to the cold north at Tonami.'); }
  if (named === 'shiroyama') { p.flags.mjSaigo = 1; g.standing = clamp(g.standing - 10); lines.push('You were taken alive, tried, and pardoned with thousands of others. Saigō is dead.'); }
  if (w?.id === 'portarthur') p.flags.mjPortArthur = 1;
  if (!named && camp.valour >= 4 && rng.chance(0.15)) { p.flags.mjKite = 1; ext(p, 'fame', 6); g.standing = clamp(g.standing + 8); lines.push('You have been awarded the Order of the Golden Kite.'); }
  p.skills.arms = Math.min(100, (p.skills.arms ?? 0) + 3);
  if (!named || named === 'boshin') g.standing = clamp(g.standing + Math.min(6, camp.valour * 2));
  const next = MJ_TRACKS.army[(g.career?.rank ?? 0) + 1];
  if (g.career?.track === 'army' && next && g.career.rank < 2 && g.standing >= next.standing && rng.chance(0.3 + camp.valour * 0.08)) {
    g.career.rank += 1; g.career.since = s.year; p.trade = occupation(s, p);
    lines.push(`You have been made ${next.title.toLowerCase()}.`);
  }
  log(s, `I came back from ${camp.where}.`, camp.won ? 'good' : 'neutral');
  return [named === 'shiroyama' || named === 'aizu' ? 'It is over.' : 'You came back.', ...lines].join(' ');
}
SHIFT_HOOKS.heitai = finishCampaign;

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
export function mjYear(s: GameState): string[] {
  const p = player(s);
  if (!p.alive) return [];
  const g = MS(s);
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
    const was = g.studyFor;
    delete g.studyUntil; delete g.studyFor;
    if (was === 'academy') { g.career = { track: 'army', rank: 3, since: s.year }; p.flags.mjServed = 1; news(s, 'You have graduated from the Military Academy. Second lieutenant.', 'big'); }
    else { g.degree = true; if (man(p)) p.flags.mjTeidai = 1; else p.flags.mjCollege = 1; news(s, man(p) ? 'You have graduated from the Imperial University. The Red Gate is behind you, and the ministries and the companies are courting.' : 'You have graduated — one of the first women in Japan with a degree.', 'big'); }
    p.trade = occupation(s, p);
  }
  if (g.career?.track === 'army' && g.career.until && s.year >= g.career.until && g.career.rank < 3 && !warFor(s)) {
    delete g.career; if (g.oldTrade) { g.trade = g.oldTrade; delete g.oldTrade; } p.trade = occupation(s, p);
    news(s, 'Your three years are up. You have gone home a reservist.', 'neutral');
  }
  if (g.contract && s.year >= g.contract) { delete g.contract; news(s, 'Your plantation contract is finished. You can stay, or go home.', 'good'); }
  // conscription
  const age = ageOf(s, p);
  const w = warFor(s);
  if (hist(s) && man(p) && !g.career && !studying(s) && !abroad(g) && s.year >= 1873) {
    const fresh = age === 20 && rng.chance(s.year < 1889 ? 0.12 : 0.25);
    const recall = !!w && w.id !== 'boshin' && age >= 21 && age <= 32 && !!p.flags.mjServed && rng.chance(0.5);
    if (fresh || recall) {
      g.oldTrade = g.trade; delete g.trade;
      g.career = { track: 'army', rank: 0, since: s.year, until: s.year + (recall ? 1 : 3) }; p.flags.mjServed = 1; p.trade = occupation(s, p);
      news(s, recall ? 'You have been recalled to the colours as a reservist.' : 'You passed the conscription examination: Class A. Three years in the army.', 'big');
    }
  }
  if (rng.chance(0.05)) { g.hard = 1; news(s, rng.pick(['A typhoon flattened the rice just before the harvest.', 'Cholera came through the town in the summer heat.', 'The silkworms sickened and died on the trays.', 'A great fire burned three thousand houses.']), 'bad'); }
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
  const g = MS(s);
  const rng = R(s);
  const h = head(s, p);
  const hh = household(s, h).reduce((n, x) => n + (ageOf(s, x) < 12 ? 0.4 : 1), 0);
  const notes: string[] = [];
  const pl = hist(s) ? priceLevel(s.year) : 1;
  const lean = hard(s) ? 0.6 : 1;
  let income = 0;
  if (g.stipend) { const st = YEN(g.stipend); pay(s, h, st, 'Property', 'The rice stipend'); income += st; }
  if (g.bonds > 0) { const i = Math.round(g.bonds * (g.cls === 'daimyo' ? 0.05 : 0.07)); pay(s, h, i, 'Property', 'Interest on the stipend bonds'); income += i; }
  if (g.exile) notes.push('In exile at Tsuwano.');
  if (g.land > 0 && !abroad(g) && !g.exile) { const crop = Math.round(YEN(g.land * LAND_YIELD) * pl * (hist(s) ? riceLevel(s.year) : 1) * rng.float(0.75, 1.15) * lean); pay(s, h, crop, 'Farm', 'Rice and silk cocoons sold, after the land tax'); income += crop; }
  if (g.cls === 'daimyo' && hist(s) && s.year >= 1877) { const r = Math.round(YEN(1200) * pl); pay(s, h, r, 'Property', 'Rents and shares in the Fifteenth Bank'); income += r; }
  if (g.trade && !studying(s) && ageOf(s, p) >= 12 && !(g.career && g.career.track !== 'diet')) {
    const t = MJ_TRADE_BY_ID[g.trade.id]!;
    const earn = Math.round(YEN(t.pay * (0.55 + g.trade.skill / 120) * (useCount(s, 'm_work') ? 1.2 : 1)) * pl * (g.exile ? 0.2 : 1) * (t.id === 'farmer' ? lean : 1) * (hist(s) && s.year >= 1915 && s.year <= 1919 && (t.id === 'merchant' || t.id === 'silk' || t.id === 'cotton') ? 1.3 : 1));
    pay(s, h, earn, 'Work', `A year as a ${t.name.toLowerCase()}`); income += earn;
    g.trade.skill = Math.min(100, g.trade.skill + 1);
  }
  const r = careerRank(g);
  if (r) { const earn = Math.round(YEN(r.pay) * pl); pay(s, h, earn, 'Work', `As ${r.title}`); income += earn; }
  else if (!g.trade && !studying(s) && ageOf(s, p) >= 16 && g.land < 1 && !g.stipend && g.bonds < YEN(800) && g.cls !== 'daimyo') { const earn = Math.round(YEN(rng.int(35, 55)) * pl * lean); pay(s, h, earn, 'Work', 'Day labour'); income += earn; }
  const sp = person(s, h.spouseId);
  if (sp?.alive && ageOf(s, sp) >= 16 && ageOf(s, sp) <= 60 && g.cls !== 'daimyo') {
    const [lo, hi] = man(sp) ? (abroad(g) ? [200, 300] : ({ farmer: [40, 55], artisan: [70, 95], merchant: [140, 200], shizoku: [60, 120] } as Record<string, [number, number]>)[g.cls] ?? [50, 80]) : g.cls === 'farmer' ? [15, 30] : [12, 30];
    const add = Math.round(YEN(rng.int(lo, hi)) * pl); pay(s, h, add, 'Work', `${sp.first}’s ${man(sp) ? 'earnings' : g.cls === 'farmer' ? 'silkworms and weaving' : 'piecework at home'}`); income += add;
  }
  const kidsAtMill = household(s, h).filter((x) => x !== p && !man(x) && ageOf(s, x) >= 12 && ageOf(s, x) < 16).length;
  if (kidsAtMill && g.cls === 'farmer' && hist(s) && s.year >= 1872) { const m = Math.round(YEN(15) * pl * kidsAtMill); pay(s, h, m, 'Work', 'A daughter’s wages from the silk mill'); income += m; }
  const boys = household(s, h).filter((x) => x !== p && ageOf(s, x) >= 12 && ageOf(s, x) < 16 && (man(x) || g.cls !== 'farmer')).length;
  if (boys && g.cls !== 'daimyo') { const m = Math.round(YEN(10) * pl * boys); pay(s, h, m, 'Work', 'The older children’s earnings'); income += m; }
  const living = Math.round(YEN(10 + hh * KEEP_ADULT * (abroad(g) ? 2.2 : 1) + (g.cls === 'daimyo' ? 1500 : g.cls === 'shizoku' && hist(s) && s.year < 1876 ? 10 : 0)) * pl);
  pay(s, h, -living, 'Living', `Rice, fuel, clothes and the doctor for ${s.year}`);
  if (hard(s)) notes.push('A hard year.');
  if (h.cash < 0) {
    notes.push('We borrowed from the pawnbroker.');
    if (h.cash < -YEN(60) * pl && g.land > 0) { g.land -= 1; pay(s, h, Math.round(YEN(LAND_PRICE) * pl * (hist(s) ? riceLevel(s.year) : 1)), 'Property', 'Land sold to pay debts'); notes.push('We had to sell a chō of land to the moneylender, and farm it now as his tenants.'); }
  }
  for (const t of notes) log(s, t, 'neutral');
  return [`${s.year}: ${money(s, income)} came in; the household cost ${money(s, living)}.`, ...notes].join(' ');
}

function people(s: GameState, p: Person): void {
  const g = MS(s);
  const rng = R(s);
  const plague = !hist(s) ? 1 : [1877, 1879, 1886, 1890].includes(s.year) ? 1.4 : s.year >= 1918 && s.year <= 1920 ? 1.6 : 1;
  for (const o of Object.values(s.people)) {
    if (!o.alive || o.id === p.id || o.country !== MJ_C) continue;
    const a = ageOf(s, o);
    const q = (a < 1 ? 0.15 : a < 5 ? 0.03 : a < 15 ? 0.005 : 0.008 * Math.exp(0.06 * (a - 20))) * plague;
    const fam = p.rels[o.id] && ['parent', 'child', 'spouse', 'sibling'].includes(p.rels[o.id]!.kind);
    if (rng.chance(Math.min(0.6, q)) && !(fam && cheatOn(s, 'protectFamily'))) {
      o.alive = false; o.deathYear = s.year;
      o.deathCause = plague > 1 ? (s.year >= 1918 ? 'Influenza' : 'Cholera') : a < 5 ? rng.pick(['Measles', 'Smallpox', 'Dysentery']) : a > 65 ? 'Old age' : rng.pick(['Tuberculosis', 'Tuberculosis', 'Beriberi', 'Typhoid', 'A stroke', 'Pneumonia', 'Childbirth']);
      if (o.deathCause === 'Childbirth' && o.gender !== 'female') o.deathCause = 'A stroke';
      if (p.rels[o.id]) news(s, `${fullName(o)} died (${o.deathCause.toLowerCase()}).`, fam ? 'bad' : 'neutral');
      if (fam) stat(p, 'happiness', -12);
      if (fam && p.parents.includes(o.id) && o.cash > 0) { pay(s, p, o.cash, 'Inheritance', `From ${fullName(o)}`); o.cash = 0; }
    }
  }
  const sp = person(s, p.spouseId);
  const mother = p.gender === 'female' ? p : sp?.gender === 'female' ? sp : undefined;
  const father = mother === p ? sp : p;
  if (sp?.alive && mother && father && ageOf(s, mother) >= 17 && ageOf(s, mother) <= 42 && rng.chance(0.25)) {
    const kid = birth(s, { birthYear: s.year, parents: [father, mother], place: g.place, last: father.last, cls: g.cls });
    kid.sig = true; kid.trade = 'Child'; kid.flags.keep = 1;
    relate(s, p, kid, 'child', 'parent', 90, 90);
    relate(s, sp, kid, 'child', 'parent', 90, 90);
    news(s, `${kid.first} was born.`, 'big');
    if (mother === p && !survivesAll(s, p) && rng.chance(0.012)) { playerDies(s, 'Childbirth'); return; }
  }
  const age = ageOf(s, p);
  applyYearCheats(s, p);
  stat(p, 'health', ((86 - Math.max(0, age - 25) * 0.85) - p.stats.health) * 0.25);
  if (age > 30) stat(p, 'looks', -rng.float(0, 1.1));
  const q = (age < 1 ? 0.1 : age < 5 ? 0.025 : age < 15 ? 0.004 : 0.007 * Math.exp(0.06 * (age - 20))) * clamp(Math.exp((60 - p.stats.health) / 25), 0.4, 6) * Math.min(plague, 1.4);
  if (!survivesAll(s, p) && (p.stats.health <= 0 || rng.chance(Math.min(0.6, q)))) { playerDies(s, plague > 1 ? (s.year >= 1918 ? 'Influenza' : 'Cholera') : age > 65 ? 'Old age' : rng.pick(['Tuberculosis', 'Tuberculosis', 'Beriberi', 'Typhoid', 'A stroke', 'Pneumonia'])); return; }
  if (survivesAll(s, p) && p.stats.health <= 0) p.stats.health = 1;
}

function chronicle(s: GameState, p: Person): void {
  const g = MS(s);
  if (!hist(s)) return;
  for (const c of MJ_CHRONICLE) {
    if (c.y !== s.year || g.seen.includes(c.id)) continue;
    g.seen.push(c.id);
    news(s, c.text, c.tone);
    switch (c.fx) {
      case 'christians':
        if (g.faith === 'christian') { g.exile = true; g.place = 'Tsuwano'; p.city = g.place; stat(p, 'happiness', -15); stat(p, 'health', -10); news(s, 'Your family has been taken from Urakami and sent to a prison camp at Tsuwano, to be made to renounce the faith. You have not.', 'bad'); }
        break;
      case 'swords': if (g.cls === 'shizoku' || g.cls === 'daimyo') news(s, 'You have put the swords away in a chest.', 'neutral'); break;
      case 'stipends': break;
      case 'deflation': g.hard = Math.max(g.hard ?? 0, 3); break;
      case 'ricecrash': g.hard = Math.max(g.hard ?? 0, 1); break;
      case 'kanto': if (g.place === 'Tokyo') { p.flags.mjKanto = 1; const lost = Math.round(Math.max(0, purse(s, p)) * 0.4); if (lost) spend(s, p, lost, 'Lost in the fire'); news(s, `The house is gone, and ${money(s, lost)} with it. You spent two nights in the open in Ueno Park.`, 'bad'); if (!survivesAll(s, p) && R(s).chance(0.02)) { playerDies(s, 'The Great Kantō earthquake'); return; } } break;
      default: break;
    }
    if (c.id === 'christianity' && g.exile) { delete g.exile; g.place = 'Urakami'; p.city = g.place; news(s, 'You have come home to Urakami. A third of the village did not.', 'big'); }
    if (c.id === 'haitorei' && g.stipend) {
      g.bonds = YEN(g.stipend * (g.cls === 'daimyo' ? 6 : 6)); delete g.stipend;
      news(s, `Your stipend has been turned into government bonds worth ${money(s, g.bonds)}, paying ${g.cls === 'daimyo' ? 'five' : 'seven'} per cent.`, 'bad');
    }
  }
}

function rollAlt(s: GameState): void {
  const g = MS(s);
  const rng = R(s);
  g.altWar ??= {};
  if (rng.chance(0.06)) g.altWar[s.year] = rng.pick(['a rebellion in the west', 'China', 'Russia', 'a rising in the north']);
  for (const k of Object.keys(g.altWar)) if (Number(k) < s.year - 3) delete g.altWar[Number(k)];
}

/** Plain numbers for the screen. */
export function mjView(s: GameState) {
  const g = MS(s);
  const p = player(s);
  const w = warFor(s);
  const r = careerRank(g);
  return {
    year: yearLabel(s.year), era: eraName(s.year), pm: hist(s) ? pmOf(s.year) : undefined, cls: MJ_CLASS_NAME[g.cls], home: MJ_HOME_NAME[g.home].split(' (')[0]!.split(' — ')[0]!, place: g.place, faith: MJ_FAITH_NAME[g.faith].split(' (')[0]!,
    land: g.land, stipend: g.stipend, bonds: g.bonds, topknot: man(p) && g.topknot, degree: !!g.degree, studying: g.studyUntil, studyFor: g.studyFor, contract: g.contract,
    standing: Math.round(g.standing), trade: g.trade ? { ...g.trade, name: MJ_TRADE_BY_ID[g.trade.id]!.name } : undefined,
    career: r?.title, war: w ? { name: w.name, where: w.where } : undefined, hard: hard(s), vote: !canVote(s, p), election: isElection(s),
    campaigns: g.campaigns, news: g.news, purse: purse(s, p),
  };
}

export function mjHeir(s: GameState, h: Person): void {
  const g = MS(s);
  delete g.career; delete g.studyUntil; delete g.studyFor; delete g.oldTrade; delete g.contract;
  if (g.trade && MJ_TRADE_BY_ID[g.trade.id]!.who === 'men' && !man(h)) delete g.trade;
  if (g.trade && MJ_TRADE_BY_ID[g.trade.id]!.who === 'women' && man(h)) delete g.trade;
  if (g.trade && MJ_TRADE_BY_ID[g.trade.id]!.degree) delete g.trade;
  delete g.degree;
  g.topknot = !hist(s) || s.year < 1880;
  g.campaigns = 0; g.votes = 0;
  g.standing = Math.round(g.standing * 0.7);
  h.trade = occupation(s, h);
}
ERA_HOOKS.mjHeir = mjHeir;
