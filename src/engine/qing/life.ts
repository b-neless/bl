// Qing Canton: a life from 1840, lived a year at a time, through two opium wars,
// the Taiping Heavenly Kingdom, the clan wars, emigration, the end of the
// examinations, the revolution of 1911, the Republic and the war with Japan.
// Sit the civil examinations in their cells (played as situations) and climb
// from county magistrate to viceroy — or buy the degree and the office; work the
// Pearl River from a sampan (played as situations); go to war (played as
// situations), join the Taipings or the revolution; sail for Gold Mountain or the
// Nanyang. The rules of the time apply: the Tanka boat people and women were
// barred from the examinations; men wore the queue on pain of death until 1911;
// many girls had their feet bound; Manchu bannermen lived on stipends that
// stopped with the dynasty. Deterministic: R(s) only.
import type { GameState, Person, Gender, ActiveShift } from '../types.js';
import type { QgState, QgDegree } from './qgtypes.js';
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
  TAEL, QG_START, QG_C, QG_CLASS_NAME, QG_PEOPLE_NAME, QG_HOOD, rulerOf, provincialYear, metropolitanYear, QG_CHRONICLE, qgWarIn, QG_TRADES, QG_TRADE_BY_ID,
  QG_TRACKS, priceLevel, LAND_YIELD, LAND_PRICE, KEEP_ADULT, PASSAGE, DEGREE_PRICE, OFFICE_PRICE,
  type QgClass, type QgPeople, type QgWar, type QgRank,
} from '../../content/qing.js';

export function QS(s: GameState): QgState { if (!s.qing) throw new Error('Not a Qing game'); return s.qing; }
export const yearLabel = (y: number): string => `${y}`;
const man = (p: Person) => p.gender === 'male';
export function careerRank(g: QgState): QgRank | undefined { return g.career ? QG_TRACKS[g.career.track][g.career.rank] : undefined; }
export function rankTitle(s: GameState, r: QgRank): string { return r.republic && hist(s) && s.year >= 1912 ? r.republic : r.title; }
const hist = (s: GameState) => QS(s).history === 'historical';
const abroad = (g: QgState) => g.place !== 'Canton';
const DEGREE_NAME: Record<QgDegree, string> = { none: '', jiansheng: 'a purchased degree (jiansheng)', xiucai: 'licentiate (xiucai)', juren: 'provincial graduate (juren)', jinshi: 'metropolitan graduate (jinshi)' };
const SURNAMES: Record<QgPeople, readonly string[]> = {
  punti: ['Chan', 'Wong', 'Lee', 'Leung', 'Lau', 'Cheung', 'Ho', 'Lam', 'Kwan', 'Tse', 'Fung', 'Ng', 'Mak', 'Yip'],
  hakka: ['Hong', 'Fung', 'Yeung', 'Lai', 'Chong', 'Liew', 'Tsang', 'Hew', 'Phang', 'Thong'],
  manchu: ['Gūwalgiya', 'Niohuru', 'Tunggiya', 'Fuca', 'Sumuru', 'Hešeri', 'Irgen Gioro', 'Šumuru'],
};
const GIVEN: Record<QgPeople, { male: readonly string[]; female: readonly string[] }> = {
  punti: { male: ['Sing', 'Kwok-wai', 'Wing', 'Shing', 'Hon', 'Kam', 'Ping', 'Tak', 'Yiu', 'Chi-keung', 'Man-hing', 'Sai-chuen'], female: ['Lan', 'Siu-ying', 'Mui', 'Yuk', 'Kam-fung', 'Lai', 'Sum', 'Yuet', 'Fong', 'Ngan', 'Kiu'] },
  hakka: { male: ['Siu-chuen', 'Fook', 'Yan', 'Kong', 'Tin-sang', 'Choi', 'Hin', 'Wai'], female: ['Moi', 'Yin', 'Fah', 'Lin', 'Ngoon', 'Siu-moi'] },
  manchu: { male: ['Fulin', 'Duanfang', 'Tieliang', 'Ronglu', 'Changshou', 'Wenxiang', 'Shanqi', 'Zaifeng'], female: ['Yulan', 'Huizhen', 'Shuying', 'Jingfen', 'Ruixue', 'Wanrong'] },
};
const TINT = { skin: [1, 3] as [number, number], hair: [0, 0] as [number, number], eyes: [4, 4, 0] };
function birth(s: GameState, o: { birthYear: number; gender?: Gender; parents?: Person[]; hood: string; first?: string; last?: string; people: QgPeople }): Person {
  const x = makePerson(s, { birthYear: o.birthYear, country: QG_C, city: o.hood, wealthClass: 1, ...(o.parents ? { parents: o.parents } : {}), ...(o.gender ? { gender: o.gender } : {}), ...(o.first ? { first: o.first } : {}) });
  const given = GIVEN[o.people];
  if (!o.first) { const taken = takenNames(s, o.parents ?? []); const pool = (x.gender === 'male' ? given.male : given.female).filter((n) => !taken.has(n)); x.first = R(s).pick(pool.length ? pool : x.gender === 'male' ? given.male : given.female); }
  x.last = o.last ?? R(s).pick(SURNAMES[o.people]);
  x.flags.sf = 1;
  if (!o.parents?.length) { const rng = R(s); x.look.skin = rng.int(TINT.skin[0], TINT.skin[1]); x.look.hairColor = 0; x.look.eyes = rng.pick(TINT.eyes); }
  return x;
}
const bindsFeet = (g: { people: QgPeople; cls: QgClass }) => g.people === 'punti' && (g.cls === 'artisan' || g.cls === 'merchant' || g.cls === 'gentry');

// ------------------------------------------------------------ a new life
export interface QgStart { seed?: number; first?: string; gender?: Gender; cls?: QgClass; people?: QgPeople; start?: 'born' | 'youth' | 'adult'; history?: 'historical' | 'alternate' }
const START: Record<QgClass, { cash: number; standing: number; trade?: string; land: number }> = {
  boat: { cash: 3, standing: 5, trade: 'boatman', land: 0 },
  peasant: { cash: 6, standing: 15, trade: 'farmer', land: 8 },
  artisan: { cash: 10, standing: 20, trade: 'weaver', land: 0 },
  merchant: { cash: 150, standing: 30, trade: 'shop', land: 0 },
  gentry: { cash: 400, standing: 50, land: 150 },
};

export function newQgGame(o: QgStart = {}): GameState {
  const seed = (o.seed ?? Math.floor(Math.random() * 2 ** 31)) >>> 0;
  const s = emptyState(seed, QG_START);
  s.era = 'qing';
  const rng = R(s);
  const people: QgPeople = o.people ?? 'punti';
  const cls: QgClass = people === 'manchu' ? (o.cls === 'gentry' ? 'gentry' : 'artisan') : o.cls ?? 'artisan';
  const st = START[cls];
  const hood = people === 'manchu' ? 'the Manchu quarter' : QG_HOOD[cls];
  const myAge = o.start === 'born' ? 0 : o.start === 'adult' ? 20 : 16;
  const fam = rng.pick(SURNAMES[people]);
  const father = birth(s, { birthYear: QG_START - myAge - rng.int(24, 38), gender: 'male', hood, last: fam, people });
  const mother = birth(s, { birthYear: QG_START - myAge - rng.int(17, 26), gender: 'female', hood, last: fam, people });
  relate(s, father, mother, 'spouse', 'spouse', rng.int(40, 75)); father.spouseId = mother.id; mother.spouseId = father.id;
  const me = birth(s, { birthYear: QG_START - myAge, parents: [father, mother], hood, last: fam, people, ...(o.gender ? { gender: o.gender } : {}), ...(o.first ? { first: o.first } : {}) });
  s.playerId = me.id; me.wasPlayer = true; me.sig = true;
  relate(s, me, father, 'parent', 'child', 70, 80);
  relate(s, me, mother, 'parent', 'child', 80, 85);
  for (let i = 0; i < rng.int(1, 4); i++) {
    const sb = birth(s, { birthYear: Math.max(mother.birthYear + 15, QG_START - rng.int(Math.max(0, myAge - 8), myAge + 8)), parents: [father, mother], hood, last: fam, people });
    if (ageOf(s, sb) < 0) continue;
    relate(s, me, sb, 'sibling', 'sibling', rng.int(45, 80)); sb.sig = true; sb.flags.keep = 1;
  }
  for (const x of [father, mother]) { x.sig = true; x.flags.keep = 1; }
  father.trade = people === 'manchu' ? 'A bannerman of the Canton garrison' : cls === 'gentry' ? 'A licentiate, and landlord' : QG_TRADE_BY_ID[st.trade!]!.name;
  mother.trade = cls === 'boat' ? 'Sampan rower' : cls === 'peasant' ? 'Farmer and silkworm-raiser' : 'Keeping house';
  const patron = birth(s, { birthYear: QG_START - rng.int(40, 58), gender: 'male', hood, people });
  patron.trade = cls === 'gentry' ? 'A juren of the lineage, head of the ancestral hall' : cls === 'merchant' ? 'Master of the merchants’ guild' : cls === 'boat' ? 'Headman of the boat people' : 'Elder of the lineage'; patron.sig = true; patron.flags.keep = 1; patron.cash = TAEL(3000);
  relate(s, me, patron, 'boss', 'coworker', 40, 35);
  for (let i = 0; i < 5; i++) {
    const n = birth(s, { birthYear: QG_START - myAge - rng.int(-4, 10), hood, people: rng.chance(0.8) ? people : 'punti' });
    n.trade = ageOf(s, n) < 12 ? 'Child' : rng.pick(['Coolie', 'Silk weaver', 'Farmer', 'Shopkeeper', 'Sampan rower', 'Carpenter']);
    n.sig = true; n.flags.keep = 1;
    if (myAge >= 6) relate(s, me, n, 'friend', 'friend', rng.int(35, 65));
  }
  const tradeId = st.trade && !man(me) && QG_TRADE_BY_ID[st.trade]!.who === 'men' ? 'weaver' : st.trade;
  const bound = !man(me) && myAge >= 6 && bindsFeet({ people, cls });
  s.qing = {
    cls, people, history: o.history ?? 'historical', hood, place: 'Canton', land: st.land, degree: cls === 'gentry' && man(me) && myAge >= 20 ? 'xiucai' : 'none', queue: man(me), opium: 0,
    standing: st.standing + (people === 'manchu' ? 10 : 0), campaigns: 0, exams: 0, seen: [], news: [],
    ...(bound ? { bound: true } : {}),
    ...(people === 'manchu' ? { stipend: 24 } : {}),
    ...(people === 'manchu' && man(me) && myAge >= 16 ? { career: { track: 'army' as const, rank: 0, since: QG_START } } : tradeId && myAge >= 14 && people !== 'manchu' ? { trade: { id: tradeId, skill: 30, since: QG_START } } : {}),
  };
  if (myAge >= 16) me.cash = TAEL(st.cash); else father.cash = TAEL(st.cash);
  me.trade = occupation(s, me);
  log(s, `I was ${myAge ? `born ${myAge} years ago` : 'born'} in Canton, ${hood === 'the river at Shamian' ? 'on a boat on the river' : `in ${hood}`}, to a ${QG_PEOPLE_NAME[people]} family. ${QG_CLASS_NAME[cls]}.`, 'big');
  if (myAge > 0) log(s, `It is ${s.year}, the twentieth year of ${rulerOf(s.year)}. I am ${fullName(me)}, ${myAge} years old.${bound ? ' My feet were bound when I was six.' : ''}`, 'neutral');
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
function news(s: GameState, t: string, tone: 'good' | 'bad' | 'neutral' | 'big' = 'neutral'): void { log(s, t, tone); QS(s).news.push(t); }
const P$ = (s: GameState, n: number) => Math.round(TAEL(n) * (hist(s) ? priceLevel(s.year) : 1));
const studying = (s: GameState) => (QS(s).studyUntil ?? 0) > s.year;
function wageLevel(s: GameState): number { if (!hist(s)) return 1; const p = priceLevel(s.year); return s.year >= 1937 ? p * 0.6 : p; }
const examsOpen = (s: GameState) => !hist(s) || s.year < 1905;
export function occupation(s: GameState, p: Person): string {
  const g = QS(s);
  const age = ageOf(s, p);
  if (age < 6) return 'Child';
  if (age < 12) return man(p) || g.cls === 'gentry' ? 'Learning the Classics' : 'Helping at home';
  if (studying(s)) return g.studyFor === 'whampoa' ? 'Cadet at Whampoa' : 'Medical student';
  const r = careerRank(g);
  if (g.taiping) return 'A soldier of the Heavenly Kingdom';
  if (r) return rankTitle(s, r);
  if (g.trade) return QG_TRADE_BY_ID[g.trade.id]!.name;
  if (g.cls === 'gentry') return man(p) ? (g.degree !== 'none' ? 'Scholar and landlord' : 'Student of the Classics') : 'A lady of the gentry';
  return g.land > 0 ? 'Farmer' : 'Day labourer';
}
export function warFor(s: GameState, y = s.year): QgWar | undefined {
  const g = QS(s);
  if (g.history === 'historical') return qgWarIn(y);
  const c = g.altWar?.[y];
  return c ? { id: `alt${y}`, from: y, to: y, name: `War with ${c}`, where: c, card: 'alt', won: true } : undefined;
}
const hard = (s: GameState) => (QS(s).hard ?? 0) > 0;
function nextExam(s: GameState, g: QgState): { id: 'county' | 'provincial' | 'metropolitan'; label: string } | undefined {
  if (g.degree === 'none' || g.degree === 'jiansheng') return { id: 'county', label: 'Sit the county examination' };
  if (g.degree === 'xiucai') return { id: 'provincial', label: 'Sit the provincial examination in the Canton examination hall' };
  if (g.degree === 'juren') return { id: 'metropolitan', label: 'Travel to Beijing for the metropolitan examination' };
  return undefined;
}

// ------------------------------------------------------------ actions
export interface QgAction { id: string; label: string; group: string; locked?: string; hint?: string }
export function qgActions(s: GameState, p: Person): QgAction[] {
  const out: QgAction[] = [];
  const add = (id: string, label: string, group: string, locked?: string, hint?: string) => out.push({ id, label, group, ...(locked ? { locked } : {}), ...(hint ? { hint } : {}) });
  if (!p.alive) return out;
  const g = QS(s);
  const age = ageOf(s, p);
  const y = s.year;
  if (s.shift?.kind === 'kaoshi' || s.shift?.kind === 'chuan' || s.shift?.kind === 'bing') { add('q_continue', s.shift.kind === 'kaoshi' ? 'Back to your cell' : s.shift.kind === 'chuan' ? 'Back to the boat' : 'Back to the ranks', 'Now'); return out; }
  const once = (k: string, n = 1) => (useCount(s, k) >= n ? 'Done this year.' : undefined);
  const cash = purse(s, p);
  const W = 'Work';
  const E = 'The examinations';
  if (age < 6) add('q_play', 'Play on the riverbank', W, once('q_play', 2));
  else if (age < 12) {
    add('q_school', man(p) || g.cls === 'gentry' ? 'Recite the Three Character Classic' : 'Help your mother', W, once('q_school'), man(p) ? 'At the lineage school in the ancestral hall.' : 'Few girls are taught to read.');
    add('q_chores', g.cls === 'boat' ? 'Help on the boat' : g.cls === 'peasant' ? 'Mind the water buffalo' : 'Run errands', W, once('q_chores'));
  } else if (studying(s)) {
    add('q_study', g.studyFor === 'whampoa' ? 'Drill and political lectures' : 'Anatomy and surgery', W, once('q_study'), `Until ${g.studyUntil}.`);
  } else {
    if (g.trade && !g.career && !g.taiping) {
      const t = QG_TRADE_BY_ID[g.trade.id]!;
      add('q_work', `Work from dawn to dusk as a ${t.name.toLowerCase()} (skill ${Math.round(g.trade.skill)})`, W, once('q_work'), 'More money and skill, at a cost to your health.');
      if (t.id === 'boatman' || t.id === 'fisher') add('q_river', 'Work the river', W, once('q_river', 2), 'Typhoons, pirates and the customs cruiser.');
      add('q_quit', 'Give up your work', W);
    } else if (!g.career && !g.taiping) {
      for (const t of QG_TRADES) {
        const lock = (t.abroad ?? 'Canton') !== g.place ? (t.abroad ? `Only in ${t.abroad}.` : 'Not here.') : t.who === 'men' && !man(p) ? 'Men’s work, in these years.' : t.who === 'women' && man(p) ? 'Women’s work, in these years.'
          : g.bound && t.heavy ? 'Not on bound feet.' : g.people === 'manchu' && hist(s) && y < 1865 && ['shop', 'teahouse', 'comprador', 'hong'].includes(t.id) ? 'Bannermen may not engage in trade.'
          : t.id === 'hong' && g.cls !== 'merchant' ? 'The thirteen licences belong to the great merchant houses.'
          : t.degree && !g.diploma ? 'You need a medical diploma.' : t.min && p.stats.smarts < t.min ? `Needs smarts ${t.min}.` : t.from && hist(s) && y < t.from ? `Not until ${t.from}.` : t.until && hist(s) && y > t.until ? 'The Hong merchants are no more.' : undefined;
        add(`q_trade:${t.id}`, `Take up work: ${t.name.toLowerCase()}`, 'Find work', lock, t.desc);
      }
    }
    // the examinations
    const ex = nextExam(s, g);
    if (ex && age >= 12 && !abroad(g)) {
      const lock = !examsOpen(s) ? 'The examinations were abolished in 1905.' : !man(p) ? 'Women may not sit the examinations.' : g.cls === 'boat' && hist(s) ? 'The Tanka boat people are barred from the examinations.'
        : once('q_exam') ?? (ex.id === 'provincial' && hist(s) && !provincialYear(y) ? `The next provincial examination is in ${y + ((3 - ((y - 1840) % 3)) % 3 || 3)}.` : ex.id === 'metropolitan' && hist(s) && !metropolitanYear(y) ? `The next metropolitan examination is in ${y + ((3 - ((y - 1841) % 3)) % 3 || 3)}.` : ex.id === 'metropolitan' && cash < P$(s, 25) ? `The journey costs ${money(s, P$(s, 25))}.` : undefined);
      add('q_exam', ex.label, E, lock, ex.id === 'county' ? `Pass, and you are a licentiate: exempt from beatings, and a member of the gentry. Sittings: ${g.exams}.` : ex.id === 'provincial' ? 'Three days and two nights in a cell, three times over. One in a hundred passes.' : 'Three thousand provincial graduates competing for three hundred places.');
    }
    if (g.degree === 'none' && age >= 16 && !abroad(g)) add('q_buydegree', `Buy a jiansheng degree (${money(s, P$(s, DEGREE_PRICE))})`, E, !man(p) ? 'Only men may hold degrees.' : !examsOpen(s) ? 'The degrees mean nothing now.' : cash < P$(s, DEGREE_PRICE) ? `You need ${money(s, P$(s, DEGREE_PRICE))}.` : undefined, 'A degree of the Imperial Academy, for silver. The real scholars despise it; the treasury needs the money.');
    if (g.degree !== 'none' && !g.career && age >= 20 && !abroad(g) && man(p)) {
      if (g.degree === 'jiansheng' || g.degree === 'xiucai') add('q_buyoffice', `Buy a magistracy (${money(s, P$(s, OFFICE_PRICE))})`, E, hist(s) && (y < 1851 || y > 1905) ? 'Offices are only for sale in the war years after 1851.' : cash < P$(s, OFFICE_PRICE) ? `You need ${money(s, P$(s, OFFICE_PRICE))}.` : undefined, 'The Taiping war has to be paid for somehow.');
      if (g.degree === 'juren') add('q_wait', 'Wait at the Board of Civil Office for a posting', E, once('q_wait'), 'A juren may be appointed a magistrate — eventually.');
    }
    if (!g.diploma && age >= 16 && age <= 30 && !abroad(g)) add('q_medicine', `Study Western medicine (${money(s, P$(s, 40))})`, W, hist(s) && y < 1866 ? 'The Canton Hospital’s school opens in 1866.' : !man(p) && hist(s) && y < 1879 ? 'The school takes its first women students in 1879.' : p.stats.smarts < 55 ? 'Needs smarts 55.' : cash < P$(s, 40) ? `You need ${money(s, P$(s, 40))}.` : undefined, 'Four years, in English.');
    if (man(p) && age >= 17 && age <= 26 && !g.career && !abroad(g) && (!hist(s) || (y >= 1924 && y <= 1927))) add('q_whampoa', 'Enter the Whampoa Military Academy', W, p.stats.smarts < 50 ? 'Needs smarts 50.' : undefined, 'Six months of training, and a commission in the National Revolutionary Army.');
    if (age >= 18 && !abroad(g)) {
      add('q_buyland', `Buy five mu of rice land (${money(s, P$(s, LAND_PRICE * 5))})`, W, cash < P$(s, LAND_PRICE * 5) ? `You need ${money(s, P$(s, LAND_PRICE * 5))}.` : undefined, `About ${money(s, P$(s, LAND_YIELD * 5))} a year clear.`);
      if (g.land >= 5) add('q_sellland', `Sell five mu (${money(s, P$(s, LAND_PRICE * 5))})`, W);
    }
  }
  // --- the body
  const B = 'Yourself';
  if (man(p) && g.queue && age >= 12) add('q_queue', 'Cut off your queue', B, hist(s) && y < 1911 && !abroad(g) && !g.revolutionary ? 'Cutting the queue is rebellion against the dynasty. Men have been beheaded for it.' : undefined, 'The braid every man has worn since the Manchus came.');
  if (g.bound) add('q_unbind', 'Unbind your feet', B, hist(s) && y < 1895 ? 'Not yet: the anti-footbinding societies begin in the 1890s.' : undefined, 'The bones will never be straight again, but you could walk farther than the door.');
  if (!man(p) && !p.spouseId && !g.vow && age >= 16 && age <= 32 && g.trade?.id === 'reeler') add('q_vow', 'Comb up your hair and vow never to marry', B, undefined, 'The self-combed women of Shunde: your own wages, your own life, and a sisterhood house for your old age.');
  if (age >= 16 && g.opium < 3) add('q_opium', 'Smoke a pipe of opium', B, once('q_opium'), 'Everyone from coolies to officials does. Many cannot stop.');
  if (g.opium >= 3) add('q_quitopium', 'Try to break the opium habit', B, once('q_quitopium'), 'Weeks of agony.');
  // --- going abroad and rebellion
  const G = 'Going abroad';
  if (age >= 16) {
    if (!abroad(g)) {
      add('q_goldmountain', `Sail for Gold Mountain (${money(s, P$(s, PASSAGE))})`, G, once('q_moveyear') ?? (!man(p) ? 'Few women made the crossing — and from 1875 American law kept them out.' : g.career ? 'Not while you hold a post.' : hist(s) && (y < 1849 || y > 1882) ? (y < 1849 ? 'Nobody has heard of the gold yet.' : 'America has shut its doors to Chinese labourers.') : cash < P$(s, PASSAGE) ? `You need ${money(s, P$(s, PASSAGE))} — or a broker who will advance it against your wages.` : undefined), 'Two months in steerage to San Francisco — the Gold Mountain.');
      add('q_nanyang', `Sail for the Nanyang (${money(s, P$(s, PASSAGE / 2))})`, G, once('q_moveyear') ?? (g.career ? 'Not while you hold a post.' : g.bound ? 'Not on bound feet.' : cash < P$(s, PASSAGE / 2) ? `You need ${money(s, P$(s, PASSAGE / 2))}.` : undefined), 'Singapore, Penang and the tin mines of Malaya, where half the Chinese speak Cantonese or Hakka.');
    } else if (!g.taiping) add('q_return', 'Go home to Canton', G, once('q_moveyear'));
  }
  const RV = 'Rebellion';
  if (age >= 15 && age <= 45 && hist(s) && y >= 1851 && y <= 1863 && !g.taiping && g.cls !== 'gentry' && g.people !== 'manchu' && !abroad(g)) add('q_taiping', 'Go north and join the Heavenly Kingdom', RV, g.bound ? 'The Taipings would unbind your feet — but you could not walk to Nanjing.' : undefined, 'No opium, no queue, no foot-binding, women in the ranks, and the end of the Manchus — so the preachers say.');
  if (age >= 16 && hist(s) && y >= 1895 && y <= 1911 && !g.revolutionary && g.people !== 'manchu') add('q_revolution', 'Join the revolutionaries', RV, undefined, 'Sun Yat-sen’s society: overthrow the Manchus, restore China, found a republic. The viceroy beheads those he catches.');
  if (g.revolutionary && hist(s) && y === 1911 && !abroad(g)) add('q_huanghuagang', 'Join the attack on the viceroy’s yamen', RV, useCount(s, 'q_campaign') ? 'You have fought this year.' : undefined, 'April 27th. Bombs, pistols, and white armbands.');
  if (hist(s) && y === 1841 && man(p) && age >= 15 && age <= 60 && !g.career && !abroad(g)) add('q_militia', 'Turn out with the militia of Sanyuanli', RV, useCount(s, 'q_campaign') ? 'You have fought this year.' : undefined, 'The British are plundering the villages north of the city.');
  // --- careers
  const C = 'Careers';
  const r = careerRank(g);
  if (g.career && r && !g.taiping) {
    const t = g.career.track;
    const next = QG_TRACKS[t][g.career.rank + 1];
    if (next && (t !== 'army' || g.career.rank >= 2)) add('q_promote', `Seek promotion: ${rankTitle(s, next)}`, C, once('q_promote') ?? (g.standing < next.standing ? `You need standing ${next.standing}.` : next.smarts && p.stats.smarts < next.smarts ? `Needs smarts ${next.smarts}.` : t === 'official' && g.career.rank >= 2 && g.degree !== 'jinshi' && hist(s) && y < 1905 ? 'The high posts go to metropolitan graduates.' : undefined));
    add('q_leavecareer', t === 'army' ? 'Leave the army' : 'Resign your office', C, t === 'army' && warFor(s) ? 'Not in wartime.' : g.people === 'manchu' && t === 'army' && hist(s) && y < 1912 ? 'A bannerman is a soldier for life.' : undefined);
  } else if (!g.career && age >= 16 && !abroad(g)) {
    add('q_army', 'Enlist as a soldier', C, !man(p) ? 'Women did not serve — except in the Taiping armies.' : age > 40 ? 'Too old.' : undefined, '“Good iron is not made into nails; good men do not become soldiers,” the proverb says. The pay is regular, at least.');
    if (hist(s) && y >= 1906) add('q_office', 'Enter the new government service', C, !man(p) && y < 1928 ? 'No woman held office yet.' : !(g.diploma || g.degree !== 'none' || g.standing >= 45) ? 'You need a degree, a diploma or standing 45.' : undefined, 'The new ministries need men who know the modern world.');
  }
  const w = warFor(s);
  if (g.career?.track === 'army' && w && !g.taiping) add('q_campaign', `March to war: ${w.where}`, 'War', useCount(s, 'q_campaign') ? 'You have been in action this year.' : undefined);
  else if (g.taiping) add('q_campaign', 'Fight for the Heavenly Kingdom', 'War', useCount(s, 'q_campaign') ? 'You have been in action this year.' : undefined);
  else if (g.career?.track === 'army') add('q_drill', 'Drill and stand guard', 'War', once('q_drill'));
  // --- the town
  const T = 'The town';
  if (!abroad(g) && !g.taiping) {
    add('q_teahouse', 'Yum cha at the teahouse', T, once('q_teahouse'));
    add('q_temple', g.people === 'manchu' ? 'Burn incense at the Manchu temple' : 'Burn incense at the temple', T, once('q_temple'));
    add('q_opera', 'Watch Cantonese opera', T, once('q_opera'), 'The troupes travel the Delta on their red boats.');
    if (man(p) && age >= 18) add('q_flowerboats', `Spend an evening on the flower boats (${money(s, P$(s, 2))})`, T, once('q_flowerboats') ?? (cash < P$(s, 2) ? `You need ${money(s, P$(s, 2))}.` : undefined), 'Lanterns, wine, songs to the pipa, and courtesans, moored by the Pearl River.');
  }
  // --- home
  const H = 'Home & family';
  if (age >= 16 && !p.spouseId && !g.vow) add('q_marry', 'Let the matchmaker arrange a match', H, once('q_marry'));
  return out;
}

export function qgAct(s: GameState, p: Person, id: string): string {
  const a = qgActions(s, p).find((x) => x.id === id);
  if (!a) return 'Not now.';
  if (a.locked) return a.locked;
  const g = QS(s);
  const rng = R(s);
  const [verb, arg] = id.split(':');
  switch (verb) {
    case 'q_continue': return 'CONTINUE';
    case 'q_play': use(s, 'q_play'); stat(p, 'happiness', 3); return rng.pick(['You flew a kite shaped like a centipede.', 'You caught crickets and made them fight.', 'You watched the foreign ships from the riverbank.']);
    case 'q_school': use(s, 'q_school'); stat(p, 'smarts', 3); return man(p) || g.cls === 'gentry' ? '“Men at their birth are naturally good” — by heart, a hundred times.' : 'Sewing, cooking and the younger children.';
    case 'q_chores': use(s, 'q_chores'); ext(p, 'fitness', 2); return 'Up before dawn, and to bed after dark.';
    case 'q_study': use(s, 'q_study'); stat(p, 'smarts', 4); return 'Long days and longer nights.';
    case 'q_trade': { const t = QG_TRADE_BY_ID[arg!]!; g.trade = { id: t.id, skill: 15, since: s.year }; p.trade = t.name; return `You have taken up work: ${t.name.toLowerCase()}. ${t.desc}`; }
    case 'q_work': use(s, 'q_work'); stat(p, 'health', -3); g.trade!.skill = Math.min(100, g.trade!.skill + 4); return 'From dawn to dusk.';
    case 'q_quit': delete g.trade; p.trade = occupation(s, p); return 'You have given it up.';
    case 'q_river': return startShift(s, p, 'chuan', 'qg_river', 'the boat headman');
    case 'q_exam': { use(s, 'q_exam'); const ex = nextExam(s, g)!; if (ex.id === 'metropolitan') spend(s, p, P$(s, 25), 'The journey to Beijing'); return startShift(s, p, 'kaoshi', 'qg_exam', 'the examiner', ex.id); }
    case 'q_buydegree': spend(s, p, P$(s, DEGREE_PRICE), 'A jiansheng degree'); g.degree = 'jiansheng'; g.standing = clamp(g.standing + 4); return 'You are a jiansheng of the Imperial Academy. You may wear the gilt button on your hat.';
    case 'q_buyoffice': spend(s, p, P$(s, OFFICE_PRICE), 'A magistracy'); g.career = { track: 'official', rank: 0, since: s.year }; delete g.trade; p.flags.qgMagistrate = 1; p.trade = occupation(s, p); return 'You have bought a magistracy, and been posted to a county in Hunan — the law of avoidance keeps officials out of their home provinces. You mean to get your silver back.';
    case 'q_wait': { use(s, 'q_wait'); if (rng.chance(clamp(0.12 + g.standing / 400, 0.1, 0.35))) { g.career = { track: 'official', rank: 0, since: s.year }; delete g.trade; p.flags.qgMagistrate = 1; p.trade = occupation(s, p); return 'A posting at last: magistrate of a county in Guangxi.'; } return 'Another year in the capital, waiting, and paying the clerks.'; }
    case 'q_medicine': spend(s, p, P$(s, 40), 'Medical school'); g.studyUntil = s.year + 4; g.studyFor = 'medicine'; delete g.trade; p.trade = occupation(s, p); return 'You have entered the medical school of the Canton Hospital.';
    case 'q_whampoa': g.studyUntil = s.year + 1; g.studyFor = 'whampoa'; delete g.trade; p.trade = occupation(s, p); return 'Whampoa island: Soviet rifles, Russian instructors, and “Do not seek promotion or wealth; do not fear death.”';
    case 'q_buyland': spend(s, p, P$(s, LAND_PRICE * 5), 'Rice land'); g.land += 5; return 'Five mu of paddy, entered in the land register in your name.';
    case 'q_sellland': g.land -= 5; pay(s, head(s, p), P$(s, LAND_PRICE * 5), 'Property', 'Land sold'); return 'Sold.';
    case 'q_queue': g.queue = false; p.flags.qgQueue = 1; return hist(s) && s.year >= 1911 ? 'Snip — in the street, with a crowd cheering. Your grandfather wept.' : 'You cut it off, and wear a false one when you must.';
    case 'q_unbind': delete g.bound; stat(p, 'health', -8); p.flags.qgUnbound = 1; return 'Weeks of pain as the bindings came off. You will never walk easily, but you can walk.';
    case 'q_vow': g.vow = true; p.flags.qgSorHei = 1; g.standing = clamp(g.standing + 2); return 'Before the sisters of the house, you combed your hair up into a bun, as married women do, and vowed never to marry.';
    case 'q_opium': use(s, 'q_opium'); g.opium += 1; stat(p, 'happiness', 3); stat(p, 'health', -2); return g.opium >= 3 ? 'You need the pipe now. Every day.' : 'A dream of floating, and a dry mouth in the morning.';
    case 'q_quitopium': use(s, 'q_quitopium'); stat(p, 'health', -6); if (rng.chance(0.4)) { g.opium = 0; return 'Weeks of sweating, cramps and vomiting — and you are free of it.'; } return 'You lasted nine days.';
    case 'q_goldmountain': use(s, 'q_moveyear'); spend(s, p, P$(s, PASSAGE), 'Passage to San Francisco'); g.place = 'Gold Mountain'; p.city = g.place; g.oldTrade = g.trade; g.trade = { id: 'goldmountain', skill: 15, since: s.year }; p.trade = occupation(s, p); p.flags.qgGoldMountain = 1; return 'Sixty days in steerage, and San Francisco: Chinatown, the Six Companies, and the foothills where the white miners have given up the claims.';
    case 'q_nanyang': use(s, 'q_moveyear'); spend(s, p, P$(s, PASSAGE / 2), 'Passage to Singapore'); g.place = 'the Nanyang'; p.city = g.place; g.oldTrade = g.trade; g.trade = { id: 'nanyang', skill: 15, since: s.year }; p.trade = occupation(s, p); return 'A junk to Singapore, and a kongsi house in the tin fields of Perak.';
    case 'q_return': use(s, 'q_moveyear'); g.place = 'Canton'; p.city = g.place; if (g.trade && QG_TRADE_BY_ID[g.trade.id]!.abroad) { if (g.oldTrade) g.trade = g.oldTrade; else delete g.trade; } delete g.oldTrade; g.standing = clamp(g.standing + 5); p.trade = occupation(s, p); return 'Home, with gold sewn into your clothes, and a new house to build in the village.';
    case 'q_taiping': g.taiping = true; g.place = 'the Heavenly Capital'; p.city = g.place; g.queue = false; delete g.bound; g.oldTrade = g.trade; delete g.trade; g.career = { track: 'army', rank: 0, since: s.year }; p.flags.qgTaiping = 1; p.trade = occupation(s, p); return 'You cut your queue, let your hair grow, and walked north to Nanjing. Men and women live in separate camps; everything goes into the Sacred Treasury.';
    case 'q_revolution': g.revolutionary = true; p.flags.qgRevolutionary = 1; return 'An oath sworn by candlelight in a back room in the western suburbs: “Expel the Manchus, restore China, establish a republic, equalise land.”';
    case 'q_huanghuagang': return startCampaign(s, p, 'huanghuagang');
    case 'q_militia': return startCampaign(s, p, 'sanyuanli');
    case 'q_army': g.oldTrade = g.trade; g.career = { track: 'army', rank: 0, since: s.year }; delete g.trade; p.trade = occupation(s, p); return 'A tunic with a big character on the back, a musket — or, after the 1890s, a German rifle.';
    case 'q_office': g.career = { track: 'official', rank: 0, since: s.year }; delete g.trade; p.trade = occupation(s, p); return 'An office in the new ministry, a Western suit, and files.';
    case 'q_promote': return promote(s, p);
    case 'q_leavecareer': { const was = g.career?.track; delete g.career; if (was === 'army' && g.oldTrade) { g.trade = g.oldTrade; delete g.oldTrade; } p.trade = occupation(s, p); return 'You have left.'; }
    case 'q_campaign': return startCampaign(s, p, g.taiping ? 'tianjing' : undefined);
    case 'q_drill': use(s, 'q_drill'); ext(p, 'fitness', 3); p.skills.arms = Math.min(100, (p.skills.arms ?? 0) + 2); return 'Drill on the parade ground, and guard on the city wall.';
    case 'q_teahouse': use(s, 'q_teahouse'); stat(p, 'happiness', 3); return rng.pick(['Shrimp dumplings, a pot of pu’er, and the songbirds in their cages on the rafters.', 'Two old men argued about the examinations all morning.', 'You heard three rumours and started a fourth.']);
    case 'q_temple': use(s, 'q_temple'); ext(p, 'stress', -3); stat(p, 'happiness', 2); return 'Incense, a bow to the god, and a fortune shaken out of the bamboo cylinder.';
    case 'q_opera': use(s, 'q_opera'); stat(p, 'happiness', 4); return 'Gongs and cymbals, painted faces, and a general who sang for an hour before he died.';
    case 'q_flowerboats': use(s, 'q_flowerboats'); spend(s, p, P$(s, 2), 'The flower boats'); stat(p, 'happiness', 4); return 'A lantern-lit evening of songs, dice and wine on the river.';
    case 'q_marry': return marry(s, p);
    default: return 'Not now.';
  }
}

function promote(s: GameState, p: Person): string {
  const g = QS(s);
  const rng = R(s);
  use(s, 'q_promote');
  const t = g.career!.track;
  const next = QG_TRACKS[t][g.career!.rank + 1]!;
  const chance = clamp(0.3 + (g.standing - next.standing) / 60 + (p.stats.smarts - (next.smarts ?? 40)) / 150 + (g.people === 'manchu' && hist(s) && s.year < 1912 ? 0.1 : 0), 0.06, 0.75);
  if (!rng.chance(chance)) { g.standing = clamp(g.standing - 1); return 'Somebody with a bigger gift for the Board of Civil Office got it.'; }
  g.career!.rank += 1; g.career!.since = s.year;
  g.standing = clamp(g.standing + 5);
  p.trade = occupation(s, p);
  const title = rankTitle(s, next);
  if (next.id === 'viceroy') { p.flags.qgViceroy = 1; ext(p, 'fame', 20); addFact(s, p.id, 'fame', `became ${title}`, true, [], 10); }
  if (next.id === 'general') { p.flags.qgGeneral = 1; ext(p, 'fame', 10); }
  log(s, `I became ${title}.`, 'big');
  return `You are ${title} now.`;
}

function marry(s: GameState, p: Person): string {
  const g = QS(s);
  const rng = R(s);
  use(s, 'q_marry');
  const sp = birth(s, { birthYear: s.year - (man(p) ? rng.int(16, 21) : rng.int(19, 30)), gender: man(p) ? 'female' : 'male', hood: g.hood, people: g.people });
  sp.sig = true; sp.flags.keep = 1;
  if (man(p)) sp.last = p.last;
  sp.trade = man(p) ? (g.cls === 'boat' ? 'Sampan rower' : g.cls === 'peasant' ? 'Farmer and silkworm-raiser' : 'Keeping house') : rng.pick(['Coolie', 'Carpenter', 'Shopkeeper', 'Farmer', 'Silk weaver']);
  relate(s, p, sp, 'spouse', 'spouse', rng.int(35, 70), rng.int(35, 70)); p.spouseId = sp.id; sp.spouseId = p.id;
  stat(p, 'happiness', 5);
  return `You married ${fullName(sp)}. ${g.cls === 'boat' ? 'The wedding was on the boats, with the whole river singing.' : 'The horoscopes matched, the betrothal gifts were sent, and the bride was carried to the house in a red sedan chair.'}`;
}

// ------------------------------------------------------------ the examinations and the river (played as situations)
function startShift(s: GameState, p: Person, kind: 'kaoshi' | 'chuan', deck: string, boss: string, note?: string): string {
  const g = QS(s);
  const rng = R(s);
  if (kind === 'chuan') use(s, 'q_river');
  const cards = rng.shuffle([...deckCards(s, deck)]).slice(0, 3).map((c) => c.id);
  const names = shiftNames(s, p);
  names.boss = boss;
  s.shift = {
    kind, track: g.trade?.id ?? kind, decks: [deck], cards, step: 0, score: 0, ok: 0, perf: 0, earned: 0, names, notes: note ? [note] : [],
    tier: Math.round(clamp(kind === 'kaoshi' ? 20 + p.stats.smarts / 2 + g.exams * 2 : 25 + (g.trade?.skill ?? 0) / 2 + p.ext.fitness / 6)),
    camp: { id: `${kind}${s.year}`, name: kind === 'kaoshi' ? (note === 'county' ? 'The county examination' : note === 'provincial' ? 'The provincial examination' : 'The metropolitan examination') : 'A day on the river', where: note === 'metropolitan' ? 'Beijing' : 'Canton', days: 1, kind, won: true, role: 'soldier', how: 'volunteer', valour: 0, plunder: 0, ransom: 0 },
  };
  return kind === 'kaoshi' ? 'KAOSHI' : 'CHUAN';
}
function finishExam(s: GameState, p: Person, sh: ActiveShift): string {
  const g = QS(s);
  const rng = R(s);
  const camp = sh.camp!;
  const level = sh.notes[0] as 'county' | 'provincial' | 'metropolitan';
  g.exams += 1;
  const odds = level === 'county' ? clamp(0.1 + p.stats.smarts / 300 + g.exams * 0.02, 0.05, 0.6) : level === 'provincial' ? clamp(0.03 + p.stats.smarts / 600 + g.exams * 0.01, 0.02, 0.3) : clamp(0.12 + p.stats.smarts / 500, 0.1, 0.4);
  const need = level === 'county' ? 2 : 3;
  if (camp.valour >= need && rng.chance(odds)) {
    if (level === 'county') { g.degree = 'xiucai'; g.standing = clamp(g.standing + 8); log(s, 'I passed the county examination. I am a licentiate.', 'big'); return 'Your name is on the list posted at the yamen gate! You are a licentiate — a xiucai — and may wear the scholar’s robe.'; }
    if (level === 'provincial') { g.degree = 'juren'; g.standing = clamp(g.standing + 15); p.flags.qgJuren = 1; ext(p, 'fame', 6); log(s, 'I passed the provincial examination. I am a juren.', 'big'); return 'The messengers came running to your house with the red announcement. You are a juren! The lineage has hung a placard over the ancestral hall.'; }
    g.degree = 'jinshi'; g.standing = clamp(g.standing + 20); p.flags.qgJinshi = 1; ext(p, 'fame', 12); addFact(s, p.id, 'fame', 'passed the metropolitan examination', true, [], 8);
    g.career = { track: 'official', rank: 0, since: s.year }; delete g.trade; p.flags.qgMagistrate = 1; p.trade = occupation(s, p);
    log(s, 'I passed the metropolitan examination. I am a jinshi.', 'big');
    return 'Jinshi! You knelt in the palace before the Emperor himself. You are appointed magistrate of a county in Jiangxi.';
  }
  stat(p, 'happiness', -4);
  return rng.pick(['Your name was not on the list.', 'Your name was not on the list. The old man in the next cell has failed for the thirtieth time.', 'Failed. Your essay was “unbalanced in its fourth leg,” the examiner wrote.']);
}
function finishRiver(s: GameState, p: Person, sh: ActiveShift): string {
  const g = QS(s);
  const camp = sh.camp!;
  if (camp.fell || p.stats.health <= 0) {
    if (survivesAll(s, p)) p.stats.health = Math.max(15, p.stats.health);
    else { playerDies(s, 'Drowned in the Pearl River'); return 'The river took you.'; }
  }
  if (g.trade) g.trade.skill = Math.min(100, g.trade.skill + 1 + camp.valour);
  const extra = Math.round(P$(s, 0.6) * (1 + camp.valour / 2));
  pay(s, p, extra, 'Work', 'Fares and the catch');
  return `A long day on the river. ${money(s, extra)}.`;
}
SHIFT_HOOKS.kaoshi = finishExam;
SHIFT_HOOKS.chuan = finishRiver;

// ------------------------------------------------------------ war (played as situations)
function startCampaign(s: GameState, p: Person, named?: string): string {
  const g = QS(s);
  const rng = R(s);
  const w = warFor(s);
  use(s, 'q_campaign');
  const pick = (deck: string, taken: string[]) => { const pool = deckCards(s, deck).filter((c) => !taken.includes(c.id)); return pool.length ? rng.pick(pool).id : undefined; };
  const decks = ['qg_march', 'qg_battle', 'qg_named', 'qg_after'];
  const cards: string[] = [];
  const card = named ?? w?.card ?? 'alt';
  for (const d of decks) { const id = d === 'qg_named' ? `qg_named.${card}` : pick(d, cards); if (id) cards.push(id); }
  const names = shiftNames(s, p);
  names.boss = card === 'tianjing' ? 'the Heavenly King’s general' : card === 'huanghuagang' ? 'Huang Xing' : card === 'sanyuanli' ? 'the village elders' : 'the officer';
  const won = card === 'tianjing' || card === 'huanghuagang' ? false : card === 'sanyuanli' ? true : w?.won ?? true;
  const where = card === 'tianjing' ? 'the Heavenly Capital' : card === 'huanghuagang' ? 'the viceroy’s yamen' : card === 'sanyuanli' ? 'Sanyuanli' : w?.where ?? 'the frontier';
  s.shift = {
    kind: 'bing', track: careerRank(g)?.id ?? 'brave', decks, cards, step: 0, score: 0, ok: 0, perf: 0, earned: 0, names, notes: named ? [named] : [],
    tier: Math.round(clamp(25 + g.campaigns * 4 + (p.skills.arms ?? 0) / 2 + (g.career?.rank ?? 0) * 5)),
    camp: { id: `${card}${s.year}`, name: w?.name ?? 'A fight', where, days: 0, kind: 'soldier', won, role: 'soldier', how: 'levy', valour: 0, plunder: 0, ransom: 0 },
  };
  return 'BING';
}
function finishCampaign(s: GameState, p: Person, sh: ActiveShift): string {
  const camp = sh.camp!;
  const g = QS(s);
  const rng = R(s);
  const w = warFor(s);
  const named = sh.notes[0];
  const deadly = named === 'huanghuagang' ? 5 : named === 'tianjing' ? 2 : w?.deadly ?? 1;
  if (camp.fell || p.stats.health <= 0 || (rng.chance(0.035 * deadly) && !survivesAll(s, p))) {
    if (survivesAll(s, p)) p.stats.health = Math.max(15, p.stats.health);
    else { playerDies(s, named === 'huanghuagang' ? 'Killed in the Huanghuagang uprising' : `Killed in action at ${camp.where}`); return named === 'huanghuagang' ? 'You are buried on Yellow Flower Mound with the others.' : 'Your name is in the lineage book with a red mark beside it.'; }
  }
  g.campaigns += 1;
  p.flags.qgCampaigns = (p.flags.qgCampaigns ?? 0) + 1;
  const lines: string[] = [];
  if (named === 'sanyuanli') { p.flags.qgSanyuanli = 1; g.standing = clamp(g.standing + 6); lines.push('The British had to send for help to get their men out. The villages will tell the story for a hundred years.'); }
  if (named === 'huanghuagang') { p.flags.qgHuanghuagang = 1; g.standing = clamp(g.standing + 10); lines.push('You escaped over the roofs and hid on a boat on the river. Seventy-two of your comrades did not.'); }
  if (!named && camp.valour >= 4 && rng.chance(0.15)) { p.flags.qgMedal = 1; ext(p, 'fame', 6); g.standing = clamp(g.standing + 8); lines.push('You have been given a peacock feather for your cap.'); }
  p.skills.arms = Math.min(100, (p.skills.arms ?? 0) + 3);
  g.standing = clamp(g.standing + Math.min(6, camp.valour * 2));
  const next = QG_TRACKS.army[(g.career?.rank ?? 0) + 1];
  if (g.career?.track === 'army' && next && g.career.rank < 1 && g.standing >= next.standing && rng.chance(0.3 + camp.valour * 0.08)) {
    g.career.rank += 1; g.career.since = s.year; p.trade = occupation(s, p);
    lines.push(`You have been made ${next.title.toLowerCase()}.`);
  }
  log(s, `I came back from ${camp.where}.`, camp.won ? 'good' : 'neutral');
  return ['You came back.', ...lines].join(' ');
}
SHIFT_HOOKS.bing = finishCampaign;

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
export function qgYear(s: GameState): string[] {
  const p = player(s);
  if (!p.alive) return [];
  const g = QS(s);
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
    if (was === 'whampoa') { g.career = { track: 'army', rank: 2, since: s.year }; p.flags.qgWhampoa = 1; news(s, 'You have graduated from Whampoa. Lieutenant in the National Revolutionary Army.', 'big'); }
    else { g.diploma = true; news(s, 'You have your diploma in Western medicine.', 'big'); }
    p.trade = occupation(s, p);
  }
  // girls' feet
  if (!man(p) && ageOf(s, p) === 6 && bindsFeet(g) && hist(s) && s.year < 1912 && !g.bound) { g.bound = true; news(s, 'This year your mother bound your feet: the toes folded under, the bindings pulled tighter every week. You cried every night for a year.', 'bad'); }
  // the revolutionaries are hunted
  if (g.revolutionary && hist(s) && s.year < 1911 && !abroad(g) && rng.chance(0.04)) {
    if (!survivesAll(s, p)) { playerDies(s, 'Beheaded as a revolutionary'); return g.news; }
    news(s, 'The viceroy’s men raided your meeting house. You got away across the rooftops.', 'bad');
  }
  // opium
  if (g.opium >= 3) { stat(p, 'health', -4); const c = P$(s, 5); spend(s, p, c, 'Opium'); news(s, 'The pipe costs more every year, and your hands shake without it.', 'bad'); }
  // the press gangs of the war with Japan
  const age = ageOf(s, p);
  if (hist(s) && man(p) && !g.career && !abroad(g) && s.year >= 1937 && s.year <= 1945 && age >= 18 && age <= 45 && rng.chance(0.25)) {
    g.oldTrade = g.trade; delete g.trade; g.career = { track: 'army', rank: 0, since: s.year }; p.trade = occupation(s, p);
    news(s, 'The press gang came through the market: men roped together at the neck and marched off to the army.', 'bad');
  }
  if (rng.chance(0.05)) { g.hard = 1; news(s, rng.pick(['A typhoon came up the river and smashed the boats against the waterfront.', 'The West River flooded the whole Delta.', 'Cholera in the city in the summer heat.']), 'bad'); }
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
  const g = QS(s);
  const rng = R(s);
  const h = head(s, p);
  const hh = household(s, h).reduce((n, x) => n + (ageOf(s, x) < 12 ? 0.4 : 1), 0);
  const notes: string[] = [];
  const pl = hist(s) ? priceLevel(s.year) : 1;
  const wl = wageLevel(s);
  const lean = hard(s) ? 0.65 : 1;
  let income = 0;
  if (g.stipend) { const st = Math.round(TAEL(g.stipend) * pl); pay(s, h, st, 'Property', 'The banner stipend in silver and rice'); income += st; }
  if (g.land > 0 && !abroad(g)) { const crop = Math.round(TAEL(g.land * LAND_YIELD) * pl * rng.float(0.75, 1.15) * lean); pay(s, h, crop, 'Farm', g.land >= 30 ? 'Rents from the tenants' : 'Rice, fish and silk cocoons sold'); income += crop; }
  if (g.trade && !studying(s) && ageOf(s, p) >= 12 && !g.career && !g.taiping) {
    const t = QG_TRADE_BY_ID[g.trade.id]!;
    const earn = Math.round(TAEL(t.pay * (0.55 + g.trade.skill / 120) * (useCount(s, 'q_work') ? 1.2 : 1)) * (t.abroad ? 1 : wl) * (t.id === 'farmer' || t.id === 'fisher' ? lean : 1));
    pay(s, h, earn, 'Work', `A year as a ${t.name.toLowerCase()}`); income += earn;
    g.trade.skill = Math.min(100, g.trade.skill + 1);
  }
  const r = careerRank(g);
  if (r && !g.taiping) { const earn = Math.round(TAEL(r.pay) * wl); pay(s, h, earn, 'Work', `As ${rankTitle(s, r)}${g.career!.track === 'official' ? ', with the customary fees' : ''}`); income += earn; }
  else if (!g.trade && !studying(s) && !g.taiping && ageOf(s, p) >= 16 && g.land < 10 && !g.stipend && g.cls !== 'gentry') { const earn = Math.round(TAEL(rng.int(16, 22)) * wl * lean); pay(s, h, earn, 'Work', 'Day labour'); income += earn; }
  const sp = person(s, h.spouseId);
  if (sp?.alive && ageOf(s, sp) >= 16 && ageOf(s, sp) <= 60 && g.cls !== 'gentry' && !g.taiping) {
    const [lo, hi] = man(sp) ? (abroad(g) ? [80, 120] : ({ boat: [18, 22], peasant: [14, 18], artisan: [22, 28], merchant: [35, 50] } as Record<string, [number, number]>)[g.cls] ?? [18, 24]) : g.cls === 'boat' || g.cls === 'peasant' ? [12, 18] : [8, 14];
    const add = Math.round(TAEL(rng.int(lo, hi)) * wl); pay(s, h, add, 'Work', `${sp.first}’s ${man(sp) ? 'earnings' : g.cls === 'boat' ? 'fares rowing the sampan' : g.cls === 'peasant' ? 'silkworms and the fish ponds' : 'embroidery'}`); income += add;
  }
  const kids = household(s, h).filter((x) => x !== p && ageOf(s, x) >= 12 && ageOf(s, x) < 16).length;
  if (kids && g.cls !== 'gentry') { const m = Math.round(TAEL(5) * wl * kids); pay(s, h, m, 'Work', 'The older children’s earnings'); income += m; }
  const living = g.taiping ? 0 : Math.round(TAEL((2 + hh * KEEP_ADULT) * (abroad(g) ? 3 : 1) + (g.cls === 'gentry' ? 60 : 0)) * (abroad(g) ? 1 : pl));
  if (living) pay(s, h, -living, 'Living', `Rice, oil, fuel and rent for ${s.year}`);
  if (g.taiping) notes.push('Everything goes to the Sacred Treasury, and the Treasury feeds you.');
  if (hard(s)) notes.push('A hard year.');
  if (h.cash < 0) {
    notes.push('We pawned our winter clothes.');
    if (h.cash < -TAEL(20) * pl && g.land >= 5) { g.land -= 5; pay(s, h, Math.round(TAEL(LAND_PRICE * 5) * pl * 0.8), 'Property', 'Land sold to pay debts'); notes.push('We had to sell land to the moneylender.'); }
  }
  for (const t of notes) log(s, t, 'neutral');
  return [`${s.year}: ${money(s, income)} came in; the household cost ${money(s, living)}.`, ...notes].join(' ');
}

function people(s: GameState, p: Person): void {
  const g = QS(s);
  const rng = R(s);
  const plague = !hist(s) ? 1 : s.year === 1894 ? 1.8 : [1902, 1919].includes(s.year) ? 1.3 : s.year >= 1938 && s.year <= 1945 ? 1.3 : 1;
  for (const o of Object.values(s.people)) {
    if (!o.alive || o.id === p.id || o.country !== QG_C) continue;
    const a = ageOf(s, o);
    const q = (a < 1 ? 0.15 : a < 5 ? 0.03 : a < 15 ? 0.005 : 0.008 * Math.exp(0.06 * (a - 20))) * plague;
    const fam = p.rels[o.id] && ['parent', 'child', 'spouse', 'sibling'].includes(p.rels[o.id]!.kind);
    if (rng.chance(Math.min(0.6, q)) && !(fam && cheatOn(s, 'protectFamily'))) {
      o.alive = false; o.deathYear = s.year;
      o.deathCause = s.year === 1894 && hist(s) ? 'Plague' : a < 5 ? rng.pick(['Smallpox', 'Measles', 'Dysentery']) : a > 65 ? 'Old age' : rng.pick(['Tuberculosis', 'Tuberculosis', 'Malaria', 'Cholera', 'A stroke', 'Childbirth']);
      if (o.deathCause === 'Childbirth' && o.gender !== 'female') o.deathCause = 'A stroke';
      if (p.rels[o.id]) news(s, `${fullName(o)} died (${o.deathCause.toLowerCase()}).`, fam ? 'bad' : 'neutral');
      if (fam) stat(p, 'happiness', -12);
      if (fam && p.parents.includes(o.id) && o.cash > 0) { pay(s, p, o.cash, 'Inheritance', `From ${fullName(o)}`); o.cash = 0; }
    }
  }
  const sp = person(s, p.spouseId);
  const mother = p.gender === 'female' ? p : sp?.gender === 'female' ? sp : undefined;
  const father = mother === p ? sp : p;
  if (sp?.alive && mother && father && !g.taiping && ageOf(s, mother) >= 16 && ageOf(s, mother) <= 42 && rng.chance(0.25)) {
    const kid = birth(s, { birthYear: s.year, parents: [father, mother], hood: g.hood, last: father.last, people: g.people });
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
  const q = (age < 1 ? 0.1 : age < 5 ? 0.025 : age < 15 ? 0.004 : 0.007 * Math.exp(0.06 * (age - 20))) * clamp(Math.exp((60 - p.stats.health) / 25), 0.4, 6) * Math.min(plague, 1.5);
  if (!survivesAll(s, p) && (p.stats.health <= 0 || rng.chance(Math.min(0.6, q)))) { playerDies(s, s.year === 1894 && hist(s) ? 'Plague' : age > 65 ? 'Old age' : rng.pick(['Tuberculosis', 'Malaria', 'Cholera', 'A stroke'])); return; }
  if (survivesAll(s, p) && p.stats.health <= 0) p.stats.health = 1;
}

function chronicle(s: GameState, p: Person): void {
  const g = QS(s);
  if (!hist(s)) return;
  const rng = R(s);
  for (const c of QG_CHRONICLE) {
    if (c.y !== s.year || g.seen.includes(c.id)) continue;
    g.seen.push(c.id);
    news(s, c.text, c.tone);
    switch (c.fx) {
      case 'redturban': if (!abroad(g) && man(p) && g.cls !== 'gentry' && rng.chance(0.05) && !survivesAll(s, p)) { playerDies(s, 'Beheaded as a suspected Red Turban'); return; } break;
      case 'clanwar': if (g.people === 'hakka' && !abroad(g)) { stat(p, 'happiness', -8); news(s, 'Your Hakka cousins in Taishan have been driven out of their village.', 'bad'); } break;
      case 'taipingfall':
        if (g.taiping) {
          if (!survivesAll(s, p) && rng.chance(0.6)) { playerDies(s, 'Killed when the Heavenly Capital fell'); return; }
          delete g.taiping; delete g.career; g.place = 'the Nanyang'; p.city = g.place; g.trade = { id: 'nanyang', skill: 15, since: s.year }; p.trade = occupation(s, p);
          news(s, 'You escaped through the burning city, made your way south in disguise, and took a junk to Singapore. You can never go home.', 'bad');
        }
        break;
      case 'plague': g.hard = Math.max(g.hard ?? 0, 1); break;
      case 'examsend': if (g.degree !== 'none') { stat(p, 'happiness', -6); news(s, 'Your degree is an honour now, and nothing more.', 'neutral'); } break;
      case 'revolution': if (g.people === 'manchu' && !abroad(g)) { stat(p, 'happiness', -10); news(s, 'The Manchu garrison of Canton has laid down its arms without a fight. In Xi’an and Wuchang, the bannermen were massacred.', 'bad'); } break;
      case 'republic':
        if (g.stipend) { delete g.stipend; news(s, 'The banner stipends have stopped. The bannermen must find work, and hide that they are Manchus.', 'bad'); }
        if (g.career?.track === 'army' && g.people === 'manchu') { delete g.career; p.trade = occupation(s, p); }
        break;
      case 'japan': if (!abroad(g)) { g.hard = Math.max(g.hard ?? 0, 3); const lost = Math.round(Math.max(0, purse(s, p)) * 0.3); if (lost) spend(s, p, lost, 'Lost when Canton fell'); } break;
      case 'liberation': break;
      default: break;
    }
  }
  if (s.year === 1950 && !g.seen.includes('landreform') && hist(s)) {
    g.seen.push('landreform');
    news(s, 'Land reform: every village is holding struggle meetings against its landlords. Their land is divided among the tenants, and many landlords are beaten or shot.', 'bad');
    if (g.land >= 30 && !abroad(g)) {
      g.land = 0; g.standing = 0; spend(s, p, Math.round(Math.max(0, purse(s, p)) * 0.8), 'Confiscated in land reform');
      if (!survivesAll(s, p) && rng.chance(0.15)) { playerDies(s, 'Killed at a struggle meeting in the land reform'); return; }
      news(s, 'Your family’s land and house have been taken. You were made to kneel before the village and confess.', 'bad');
    }
  }
}

function rollAlt(s: GameState): void {
  const g = QS(s);
  const rng = R(s);
  g.altWar ??= {};
  if (rng.chance(0.06)) g.altWar[s.year] = rng.pick(['pirates on the coast', 'a rebellion in Guangxi', 'the British', 'a warlord to the north']);
  for (const k of Object.keys(g.altWar)) if (Number(k) < s.year - 3) delete g.altWar[Number(k)];
}

/** Plain numbers for the screen. */
export function qgView(s: GameState) {
  const g = QS(s);
  const p = player(s);
  const w = warFor(s);
  const r = careerRank(g);
  return {
    year: yearLabel(s.year), ruler: rulerOf(s.year), cls: QG_CLASS_NAME[g.cls], people: QG_PEOPLE_NAME[g.people], hood: g.hood, place: g.place,
    land: g.land, stipend: g.stipend, degree: g.degree === 'none' ? undefined : DEGREE_NAME[g.degree], diploma: !!g.diploma, studying: g.studyUntil, studyFor: g.studyFor,
    queue: man(p) && g.queue, bound: !!g.bound, vow: !!g.vow, opium: g.opium >= 3, taiping: !!g.taiping, revolutionary: !!g.revolutionary,
    standing: Math.round(g.standing), trade: g.trade ? { ...g.trade, name: QG_TRADE_BY_ID[g.trade.id]!.name } : undefined,
    career: g.taiping ? undefined : r ? rankTitle(s, r) : undefined, war: w ? { name: w.name, where: w.where } : undefined, hard: hard(s),
    examYear: hist(s) && provincialYear(s.year) ? 'provincial' : hist(s) && metropolitanYear(s.year) ? 'metropolitan' : undefined,
    campaigns: g.campaigns, exams: g.exams, news: g.news, purse: purse(s, p),
  };
}

export function qgHeir(s: GameState, h: Person): void {
  const g = QS(s);
  delete g.career; delete g.studyUntil; delete g.studyFor; delete g.oldTrade; delete g.taiping; delete g.revolutionary; delete g.vow; delete g.diploma;
  if (g.trade && QG_TRADE_BY_ID[g.trade.id]!.who === 'men' && !man(h)) delete g.trade;
  if (g.trade && QG_TRADE_BY_ID[g.trade.id]!.who === 'women' && man(h)) delete g.trade;
  if (g.trade && QG_TRADE_BY_ID[g.trade.id]!.degree) delete g.trade;
  g.degree = 'none'; g.queue = man(h) && (!hist(s) || s.year < 1912); g.opium = 0; g.campaigns = 0; g.exams = 0;
  if (man(h)) delete g.bound; else if (bindsFeet(g) && hist(s) && s.year < 1912 && ageOf(s, h) >= 6) g.bound = true; else delete g.bound;
  g.standing = Math.round(g.standing * 0.7);
  h.trade = occupation(s, h);
}
ERA_HOOKS.qgHeir = qgHeir;
