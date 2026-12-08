// Song China: a life in Kaifeng from AD 1100, lived a year at a time. Farm, work
// a craft or trade tea and salt; study the classics and sit the examinations
// (played as situations) to become a scholar-official; serve in the Imperial Army
// (campaigns played as situations); or buy an ordination certificate and enter a
// monastery. Live through the splendour of Huizong’s capital, the Jurchen
// conquest of 1127 and the flight south to Lin’an (Hangzhou), Yue Fei, Caishi,
// paper money, the Mongol conquest, and the Yuan. Women worked, owned their
// dowries, ran teahouses and wrote poetry, but could not sit the examinations or
// hold office; the game says so where it matters. Deterministic: R(s) only.
import type { GameState, Person, Gender, ActiveShift } from '../types.js';
import type { SongState } from './stypes.js';
import { clamp } from '../rng.js';
import { R, player, person, ageOf, log, fullName, relate, pay, stat, ext, money, use, useCount } from '../core.js';
import { makePerson } from '../people.js';
import { emptyState, playerDies, checkAchievements, ERA_HOOKS } from '../sim.js';
import { snapshot } from '../chrono.js';
import { addFact } from '../worldtick.js';
import { survivesAll, applyYearCheats } from '../cheats.js';
import { cheatOn } from '../cheatflags.js';
import { shiftNames, shiftView, shiftChoose, finishShift, SHIFT_HOOKS } from '../shifts.js';
import { rollEraEvents } from '../events.js';
import { deckCards } from '../content.js';
import {
  STR, SONG_START, SONG_C, SONG_CLASS_NAME, SONG_FAITH_NAME, emperorOf, songCapital, songRules, examYear, SONG_CHRONICLE, songWarIn,
  SONG_TRADES, SONG_TRADE_BY_ID, SONG_ARMY, SONG_CIVIL, SONG_CLOISTER, LAND_YIELD, LAND_PRICE, CERTIFICATE_PRICE, KAIFENG_QUARTERS, LINAN_QUARTERS,
  type SongClass, type SongWar, type SongFaith, type SongRank,
} from '../../content/song.js';

export function GS(s: GameState): SongState { if (!s.song) throw new Error('Not a Song China game'); return s.song; }
export const isSong = (s: GameState) => s.era === 'song' && !!s.song;
export const yearLabel = (y: number): string => `AD ${y}`;
const man = (p: Person) => p.gender === 'male';
const TRACKS: Record<'army' | 'civil' | 'cloister', SongRank[]> = { army: SONG_ARMY, civil: SONG_CIVIL, cloister: SONG_CLOISTER };
export function careerRank(g: SongState): SongRank | undefined { return g.career ? TRACKS[g.career.track][g.career.rank] : undefined; }
/** The title of a rank as this person holds it: nuns, abbesses and Daoist priests have their own words. */
export function rankTitle(g: SongState, p: Person, r: SongRank): string {
  if (g.career?.track !== 'cloister') return r.title;
  const f = !man(p);
  if (g.faith === 'daoist') return r.id === 'novice' ? 'Daoist novice' : r.id === 'monk' ? (f ? 'Daoist priestess' : 'Daoist priest') : r.id === 'abbot' ? (f ? 'Abbess of a Daoist temple' : 'Abbot of a Daoist temple') : 'Head of a great Daoist temple';
  return r.id === 'monk' ? (f ? 'Ordained nun' : 'Ordained monk') : r.id === 'abbot' ? (f ? 'Abbess' : 'Abbot') : r.id === 'fivemountains' ? (f ? 'Abbess of a great convent' : r.title) : r.title;
}

// Chinese names put the family name first; married women keep their own family name.
const JEWISH_SURNAMES = ['Ai', 'Li', 'Zhao', 'Jin', 'Gao', 'Zhang', 'Shi'];
function birth(s: GameState, o: { birthYear: number; gender?: Gender; parents?: Person[]; quarter: string; first?: string; last?: string }): Person {
  const x = makePerson(s, { birthYear: o.birthYear, country: SONG_C, city: o.quarter, wealthClass: 1, ...(o.parents ? { parents: o.parents } : {}), ...(o.gender ? { gender: o.gender } : {}), ...(o.first ? { first: o.first } : {}) });
  x.flags.sf = 1;
  if (o.last) x.last = o.last;
  if (o.first) x.first = o.first;
  return x;
}
function pickSurname(s: GameState, not?: string): string {
  const rng = R(s);
  const pool = ['Zhao', 'Wang', 'Li', 'Zhang', 'Liu', 'Chen', 'Yang', 'Huang', 'Zhou', 'Wu', 'Xu', 'Sun', 'Ma', 'Zhu', 'Hu', 'Lin', 'Guo', 'He', 'Gao', 'Luo', 'Zheng', 'Liang', 'Xie', 'Song', 'Tang', 'Han', 'Cao', 'Deng', 'Feng', 'Shen', 'Su', 'Lu', 'Fan', 'Ouyang', 'Sima'];
  let n = rng.pick(pool);
  for (let i = 0; i < 6 && n === not; i++) n = rng.pick(pool);
  return n;
}

// ------------------------------------------------------------ a new life
export interface SongStart { seed?: number; first?: string; gender?: Gender; cls?: SongClass; faith?: SongFaith; start?: 'born' | 'youth' | 'adult'; history?: 'historical' | 'alternate' }
const START: Record<SongClass, { land: number; cash: number; standing: number; trade?: string; study: number }> = {
  farmer: { land: 3, cash: 12, standing: 15, trade: 'farmer', study: 0 },
  artisan: { land: 0, cash: 32, standing: 20, trade: 'weaver', study: 1 },
  merchant: { land: 1, cash: 480, standing: 25, trade: 'teamerchant', study: 3 },
  gentry: { land: 30, cash: 600, standing: 45, study: 8 },
  soldier: { land: 0, cash: 20, standing: 10, study: 0 },
};

export function newSongGame(o: SongStart = {}): GameState {
  const seed = (o.seed ?? Math.floor(Math.random() * 2 ** 31)) >>> 0;
  const s = emptyState(seed, SONG_START);
  s.era = 'song';
  const rng = R(s);
  const cls = o.cls ?? 'farmer';
  const faith: SongFaith = o.faith ?? 'buddhist';
  const st = START[cls];
  const quarter = faith === 'jewish' ? 'the lane of the synagogue' : cls === 'gentry' ? 'the inner city near the palace' : cls === 'farmer' ? 'outside the Song Gate' : rng.pick(KAIFENG_QUARTERS.slice(0, 5));
  const myAge = o.start === 'born' ? 0 : o.start === 'adult' ? 20 : 16;
  const fam = faith === 'jewish' ? rng.pick(JEWISH_SURNAMES) : pickSurname(s);
  const father = birth(s, { birthYear: SONG_START - myAge - rng.int(26, 38), gender: 'male', quarter, last: fam });
  const mother = birth(s, { birthYear: SONG_START - myAge - rng.int(18, 28), gender: 'female', quarter, last: pickSurname(s, fam) });
  relate(s, father, mother, 'spouse', 'spouse', rng.int(45, 80)); father.spouseId = mother.id; mother.spouseId = father.id;
  const me = birth(s, { birthYear: SONG_START - myAge, parents: [father, mother], quarter, last: fam, ...(o.gender ? { gender: o.gender } : {}), ...(o.first ? { first: o.first } : {}) });
  s.playerId = me.id; me.wasPlayer = true; me.sig = true;
  relate(s, me, father, 'parent', 'child', 70, 80);
  relate(s, me, mother, 'parent', 'child', 80, 85);
  for (let i = 0; i < rng.int(1, 3); i++) {
    const sb = birth(s, { birthYear: Math.max(mother.birthYear + 15, SONG_START - rng.int(Math.max(0, myAge - 8), myAge + 8)), parents: [father, mother], quarter, last: fam });
    if (ageOf(s, sb) < 0) continue;
    relate(s, me, sb, 'sibling', 'sibling', rng.int(45, 80)); sb.sig = true; sb.flags.keep = 1;
  }
  for (const x of [father, mother]) { x.sig = true; x.flags.keep = 1; }
  father.trade = cls === 'gentry' ? 'A retired prefect' : cls === 'soldier' ? 'Soldier of the Imperial Army' : SONG_TRADE_BY_ID[st.trade ?? 'farmer']!.name;
  mother.trade = cls === 'artisan' ? 'Silk weaver' : cls === 'farmer' ? 'Farmer' : cls === 'soldier' ? 'Spinner and seamstress' : 'Mistress of the household';
  const patron = birth(s, { birthYear: SONG_START - rng.int(40, 58), gender: 'male', quarter: 'the inner city near the palace', last: pickSurname(s, fam) });
  patron.trade = 'An official at the Secretariat'; patron.sig = true; patron.flags.keep = 1; patron.cash = STR(20000);
  relate(s, me, patron, 'boss', 'coworker', 40, 35);
  for (let i = 0; i < 5; i++) {
    const n = birth(s, { birthYear: SONG_START - myAge - rng.int(-4, 10), quarter });
    n.trade = ageOf(s, n) < 12 ? 'Child' : rng.pick(['Farmer', 'Silk weaver', 'Potter', 'Canal boatman', 'Teahouse keeper', 'Pedlar', 'Soldier']);
    n.sig = true; n.flags.keep = 1;
    if (myAge >= 6) relate(s, me, n, 'friend', 'friend', rng.int(35, 65));
  }
  const tradeId = st.trade && !man(me) && SONG_TRADE_BY_ID[st.trade]!.who === 'men' ? 'weaver' : st.trade;
  s.song = { cls, faith, history: o.history ?? 'historical', quarter, land: st.land, standing: st.standing, study: myAge >= 14 ? st.study : 0, exam: 0, fails: 0, poetry: 0, campaigns: 0, cuju: 0, seen: [], news: [],
    ...(tradeId && myAge >= 14 ? { trade: { id: tradeId, skill: 30, since: SONG_START } } : {}),
    ...(cls === 'soldier' && myAge >= 18 && man(me) ? { career: { track: 'army' as const, rank: 0, since: SONG_START } } : {}) };
  if (myAge >= 16) me.cash = STR(st.cash); else father.cash = STR(st.cash);
  me.trade = occupation(s, me);
  log(s, `I was ${myAge ? `born ${myAge} years ago` : 'born'} in Kaifeng, the Eastern Capital, ${quarter === 'outside the Song Gate' ? 'in the villages outside the Song Gate' : `near ${quarter}`}, to a ${SONG_FAITH_NAME[faith].toLowerCase()} family. ${SONG_CLASS_NAME[cls]}.`, 'big');
  if (myAge > 0) log(s, `It is ${yearLabel(s.year)}, in the reign of ${emperorOf(s.year)}. I am ${fullName(me)}, ${myAge} years old.`, 'neutral');
  chronicle(s, me);
  snapshot(s, 'year', `Start · ${yearLabel(s.year)}`);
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
function news(s: GameState, t: string, tone: 'good' | 'bad' | 'neutral' | 'big' = 'neutral'): void { log(s, t, tone); GS(s).news.push(t); }
const inSouth = (s: GameState) => !!GS(s).fled;
export function occupation(s: GameState, p: Person): string {
  const g = GS(s);
  const age = ageOf(s, p);
  if (age < 7) return 'Child';
  if (age < 14) return man(p) ? (g.cls === 'gentry' ? 'Learning the classics' : 'At the village school') : 'Helping at home';
  const r = careerRank(g);
  if (r) return rankTitle(g, p, r);
  if (g.trade) return SONG_TRADE_BY_ID[g.trade.id]!.name;
  if (g.exam === 1) return 'Candidate for the metropolitan examination';
  if (g.cls === 'gentry') return man(p) ? (g.study >= 4 ? 'Scholar' : 'Landowner') : 'Lady of the household';
  if (g.land >= 10) return man(p) ? 'Landowner' : 'Lady of the household';
  return 'Labourer';
}
export function warFor(s: GameState, y = s.year): SongWar | undefined {
  const g = GS(s);
  if (g.history === 'historical') return songWarIn(y);
  const c = g.altWar?.[y];
  return c ? { id: `alt${y}`, from: y, to: y, name: `War with ${c}`, where: c, card: 'alt', won: true } : undefined;
}
const hungry = (s: GameState) => (GS(s).famine ?? 0) > 0;
const yuan = (s: GameState) => GS(s).history === 'historical' && !songRules(s.year);
export function nextExam(s: GameState): number { for (let y = s.year; y < s.year + 60; y++) if (examYear(y) || (GS(s).history === 'alternate' && y % 3 === 0)) return y; return 0; }
const isExamYear = (s: GameState) => GS(s).history === 'alternate' ? s.year % 3 === 0 : examYear(s.year);

// ------------------------------------------------------------ actions
export interface SongAction { id: string; label: string; group: string; locked?: string; hint?: string }
export function songActions(s: GameState, p: Person): SongAction[] {
  const out: SongAction[] = [];
  const add = (id: string, label: string, group: string, locked?: string, hint?: string) => out.push({ id, label, group, ...(locked ? { locked } : {}), ...(hint ? { hint } : {}) });
  if (!p.alive) return out;
  const g = GS(s);
  const age = ageOf(s, p);
  if (s.shift?.kind === 'zhanyi' || s.shift?.kind === 'keju') { add('g_continue', s.shift.kind === 'zhanyi' ? 'Back to the campaign' : 'Back to the examination hall', 'Now'); return out; }
  const once = (k: string, n = 1) => (useCount(s, k) >= n ? 'Done this year.' : undefined);
  const cash = purse(s, p);
  const W = 'Work';
  if (age < 7) add('g_play', 'Fly kites and kick the shuttlecock', W, once('g_play', 2));
  else if (age < 14) {
    add('g_school', man(p) ? 'Learn the Thousand Character Classic at school' : 'Learn characters and needlework at home', W, once('g_school'));
    add('g_help', man(p) ? 'Help in the fields or the workshop' : 'Help at home and at the loom', W, once('g_help'));
  } else {
    if (g.trade) {
      const t = SONG_TRADE_BY_ID[g.trade.id]!;
      add('g_work', `Work hard as a ${t.name.toLowerCase()} this year (skill ${Math.round(g.trade.skill)})`, W, once('g_work'), 'More money and skill, at a cost to your health.');
      if (!g.trade.shop && g.trade.skill >= 40) add('g_shop', `Open a shop on the street (${money(s, STR(200))})`, W, cash < STR(200) ? `You need ${money(s, STR(200))}.` : undefined);
      add('g_quit', 'Give up your trade', W);
    } else if (!g.career) {
      for (const t of SONG_TRADES) {
        const lock = t.who === 'men' && !man(p) ? 'Men’s work.' : t.who === 'women' && man(p) ? 'Women’s work.' : t.min && p.stats.smarts < t.min ? `Needs smarts ${t.min}.` : undefined;
        add(`g_trade:${t.id}`, `Take up a trade: ${t.name.toLowerCase()}`, 'Choose a trade', lock, t.desc);
      }
    }
    if (age >= 18) add('g_buyland', `Buy ten mu of rice land (${money(s, STR(LAND_PRICE))})`, W, cash < STR(LAND_PRICE) ? `You need ${money(s, STR(LAND_PRICE))}.` : undefined, `About ${LAND_YIELD} strings a year after rent, tax and seed.`);
    if (age >= 18 && g.land > 0) add('g_sellland', `Sell ten mu (${money(s, STR(LAND_PRICE))})`, W);
  }
  // --- the examinations
  const E = 'The examinations';
  if (age >= 14) {
    const notMan = !man(p) ? 'Women could not sit the examinations — though Li Qingzhao out-wrote most men who did.' : undefined;
    if (man(p) && g.exam < 2 && g.career?.track !== 'army' && g.career?.track !== 'cloister') {
      add('g_study', 'Study the classics for the examinations', E, once('g_study'), `Years of study: ${Math.round(g.study)}. Most candidates study for ten years or more.`);
      add('g_academy', `Study a year at a private academy (${money(s, STR(20))})`, E, once('g_academy') ?? (cash < STR(20) ? `It costs ${money(s, STR(20))}.` : undefined), 'Lectures on the classics, and the commentaries the examiners like.');
    } else if (!man(p)) add('g_read', 'Read the classics, history and poetry', E, once('g_read'), 'Girls of good families learned to read and write — some brilliantly.');
    if (g.exam < 2) {
      const ne = nextExam(s);
      const lock = notMan ?? (yuan(s) && s.year < 1315 ? 'The Yuan have abolished the examinations.' : !isExamYear(s) ? (ne ? `The next examinations are in ${yearLabel(ne)}.` : 'There are no more examinations.') : age < 16 ? 'Too young.' : once('g_exam') ?? (g.study < 6 ? `You need six years of study (you have ${Math.round(g.study)}).` : g.career?.track === 'army' || g.career?.track === 'cloister' ? 'Not while you are a soldier, monk or priest.' : undefined));
      add('g_exam', g.exam === 1 ? 'Sit the metropolitan and palace examinations' : 'Sit the prefectural examination', E, lock, g.exam === 1 ? 'Only one candidate in ten or so passes. The emperor himself sets the final question.' : 'Thousands of candidates, each in his own cell, for three days.');
    }
  }
  // --- careers
  const C = 'Serving the state';
  if (age >= 16) {
    const r = careerRank(g);
    if (g.career && r) {
      const next = TRACKS[g.career.track][g.career.rank + 1];
      if (next) {
        const t = g.career.track;
        const lock = once('g_promote') ?? (t === 'army' && next.id === 'general' ? 'Generals are made in the field.' : t === 'army' && warFor(s) ? 'There is a war on — promotion comes in the field.' : t === 'civil' && g.career.protected && g.career.rank >= 2 ? 'Without the jinshi degree, men who entered by protection rarely rose higher.' : t === 'civil' && yuan(s) && g.career.rank >= 1 ? 'Under the Yuan, southerners rarely rose above county posts.' : g.standing < next.standing ? `You need standing ${next.standing}.` : next.smarts && p.stats.smarts < next.smarts ? `Needs smarts ${next.smarts}.` : undefined);
        add('g_promote', t === 'civil' ? `Seek a new posting: ${next.title}` : `Seek advancement: ${rankTitle(g, p, next)}`, C, lock);
      }
      add('g_leavecareer', t2(g), C);
    } else if (!g.career) {
      add('g_army', 'Enlist in the Imperial Army', C, !man(p) ? 'Women did not serve in the army — though Liang Hongyu beat the drums at Huangtiandang.' : age > 40 ? 'Too old to enlist.' : yuan(s) ? 'The Song army is no more.' : undefined, 'Paid in cash and grain. Your face will be tattooed with the name of your unit.');
      if (man(p) && g.cls === 'gentry') add('g_yin', 'Take a minor post through your family’s privilege', C, yuan(s) ? 'The Yuan do not honour the privileges of Song officials.' : age < 18 ? 'Too young.' : undefined, 'The sons and grandsons of officials could be given posts without the examinations — though rarely good ones.');
      add('g_cloister', g.faith === 'daoist' ? `Buy an ordination certificate and enter a Daoist temple (${money(s, STR(CERTIFICATE_PRICE))})` : `Buy an ordination certificate and enter a ${man(p) ? 'monastery' : 'convent'} (${money(s, STR(CERTIFICATE_PRICE))})`, C,
        g.faith === 'jewish' ? 'For Buddhists and Daoists.' : person(s, p.spouseId)?.alive ? 'Monks and nuns leave their families: you are married.' : cash < STR(CERTIFICATE_PRICE) ? `The certificate costs ${money(s, STR(CERTIFICATE_PRICE))} — the government sells them to raise money.` : undefined, 'No tax, no labour service, and a life of study and ritual.');
    }
  }
  // --- war
  const Wr = 'War';
  const w = warFor(s);
  if (g.career?.track === 'army') {
    if (w) add('g_campaign', `March with the army: ${w.name}`, Wr, useCount(s, 'g_campaign') ? 'You have been on campaign this year.' : undefined);
    else add('g_drill', 'Drill with the crossbow', Wr, once('g_drill'));
  }
  // --- the city
  const F = 'The city';
  if (age >= 4) add('g_lantern', 'See the lanterns on the fifteenth night of the New Year', F, once('g_lantern'), 'The whole city lit up, and the curfew lifted for three nights.');
  add('g_pray', g.faith === 'jewish' ? (inSouth(s) ? 'Keep the Sabbath at home' : 'Pray at the synagogue') : g.faith === 'daoist' ? 'Make offerings at a Daoist temple' : inSouth(s) ? 'Burn incense at the Lingyin temple' : 'Burn incense at the Xiangguo temple', F, once('g_pray'));
  if (age >= 10) add('g_wazi', 'Go to the pleasure quarters', F, once('g_wazi'), 'Storytellers, puppet shows, acrobats and opera, all day and all night.');
  if (age >= 14) add('g_teahouse', 'Spend an afternoon in a teahouse', F, once('g_teahouse'));
  if (age >= 10) add('g_cuju', 'Play cuju', F, once('g_cuju'), `Football with a stuffed leather ball — the emperor’s favourite Gao Qiu rose by his feet. Your skill: ${Math.round(g.cuju)}.`);
  if (age >= 10) add('g_crickets', 'Watch the cricket fights', F, once('g_crickets'));
  if (age >= 14) add('g_poem', 'Write a ci poem to a popular tune', F, once('g_poem'), `Your skill: ${Math.round(g.poetry)}.`);
  if (age >= 16) add('g_gathering', 'Join a poetry gathering', F, once('g_gathering') ?? (g.poetry < 25 && p.stats.smarts < 60 ? 'You need to be a poet (skill 25) or a sharp mind (smarts 60).' : undefined), 'Wine, a theme, and a stick of incense to time each poem.');
  add('g_stroll', inSouth(s) ? 'Take a boat on West Lake' : 'Walk along the Bian canal at the Qingming festival', F, once('g_stroll'));
  // --- home
  const H = 'Home & family';
  if (age >= 16) add('g_feast', `Hold a banquet at a restaurant (${money(s, STR(6))})`, H, once('g_feast') ?? (cash < STR(6) ? `It costs ${money(s, STR(6))}.` : undefined));
  if (age >= 16 && !p.spouseId && g.career?.track !== 'cloister') add('g_marry', 'Ask a matchmaker to find a match', H, once('g_marry'), 'Horoscopes, betrothal gifts and a dowry — and a family of a different surname.');
  return out;
}
const t2 = (g: SongState) => g.career?.track === 'cloister' ? 'Return to lay life' : g.career?.track === 'civil' ? 'Resign your post' : 'Leave the army';

export function songAct(s: GameState, p: Person, id: string): string {
  const a = songActions(s, p).find((x) => x.id === id);
  if (!a) return 'Not now.';
  if (a.locked) return a.locked;
  const g = GS(s);
  const rng = R(s);
  const [verb, arg] = id.split(':');
  switch (verb) {
    case 'g_continue': return 'CONTINUE';
    case 'g_play': use(s, 'g_play'); stat(p, 'happiness', 3); return rng.pick(['Your kite went higher than anyone’s on the street.', 'You kept the shuttlecock up for a hundred kicks.', 'You watched the camel trains come in through the gate.']);
    case 'g_school': use(s, 'g_school'); stat(p, 'smarts', 3); g.study += man(p) ? 1 : 0.5; return man(p) ? 'Heaven is dark, earth is yellow… a thousand characters, none repeated.' : 'Characters, and the stitches for a pair of shoes.';
    case 'g_help': use(s, 'g_help'); ext(p, 'fitness', 2); return 'A long day of work.';
    case 'g_trade': { const t = SONG_TRADE_BY_ID[arg!]!; g.trade = { id: t.id, skill: 15, since: s.year }; p.trade = t.name; return `You have taken up a trade: ${t.name.toLowerCase()}. ${t.desc}`; }
    case 'g_work': use(s, 'g_work'); stat(p, 'health', -2); g.trade!.skill = Math.min(100, g.trade!.skill + 4); return 'Dawn to dark. Your work is getting known on the street.';
    case 'g_shop': spend(s, p, STR(200), 'A shop on the street'); g.trade!.shop = true; g.standing = clamp(g.standing + 4); return 'Your own shopfront, with a banner hanging over the street.';
    case 'g_quit': delete g.trade; p.trade = occupation(s, p); return 'You have given up your trade.';
    case 'g_buyland': spend(s, p, STR(LAND_PRICE), 'Ten mu of rice land'); g.land += 1; return 'Ten mu of good land, with a tenant to farm it.';
    case 'g_sellland': g.land -= 1; pay(s, head(s, p), STR(LAND_PRICE), 'Property', 'Land sold'); return 'Sold.';
    case 'g_study': use(s, 'g_study'); g.study += 1.5; stat(p, 'smarts', 2); ext(p, 'stress', 4); return rng.pick(['The Analects, the Mencius, and the commentaries, until you can recite them backwards.', 'A year of policy essays on the salt monopoly, the frontier and the grain tax.', 'Poems in the regulated forms, and the classics by lamplight.']);
    case 'g_academy': use(s, 'g_academy'); spend(s, p, STR(20), 'A year at an academy'); g.study += 3; stat(p, 'smarts', 3); return 'A year at an academy in the hills, with a famous teacher and a hundred other students.';
    case 'g_read': use(s, 'g_read'); stat(p, 'smarts', 3); g.poetry = Math.min(100, g.poetry + 2); return rng.pick(['The Book of Songs and the Admonitions for Women — and then, secretly, the histories.', 'You copied out Su Shi’s poems and learned them by heart.']);
    case 'g_exam': return startExam(s, p);
    case 'g_yin': g.career = { track: 'civil', rank: 0, since: s.year, protected: true }; delete g.trade; p.trade = occupation(s, p); return 'Through your family’s privilege you have been given a post as a county registrar. The jinshi men look down on you.';
    case 'g_army': g.career = { track: 'army', rank: 0, since: s.year }; delete g.trade; p.trade = occupation(s, p); ext(p, 'fitness', 2); p.flags.sgTattoo = 1; return 'Your face has been tattooed with the name of your unit. You draw cash and grain every month — when the paymaster is honest.';
    case 'g_cloister': spend(s, p, STR(CERTIFICATE_PRICE), 'An ordination certificate'); g.career = { track: 'cloister', rank: 0, since: s.year }; delete g.trade; p.trade = occupation(s, p); ext(p, 'stress', -8); return g.faith === 'daoist' ? 'You have taken vows at a Daoist temple: scriptures, rituals and breathing exercises.' : `Your head has been shaved. You are a novice in a ${man(p) ? 'monastery' : 'convent'}.`;
    case 'g_promote': return promote(s, p);
    case 'g_leavecareer': { const was = g.career?.track; delete g.career; p.trade = occupation(s, p); return was === 'cloister' ? 'You have returned to lay life.' : 'You have left.'; }
    case 'g_campaign': return startCampaign(s, p);
    case 'g_drill': use(s, 'g_drill'); ext(p, 'fitness', 3); p.skills.archery = Math.min(100, (p.skills.archery ?? 0) + 2); return 'Crossbow drill all day: span, load, loose, in three ranks.';
    case 'g_lantern': use(s, 'g_lantern'); stat(p, 'happiness', 6); return inSouth(s) ? 'Lanterns shaped like fish, dragons and lotus flowers all the way down the Imperial Way.' : 'A mountain of lanterns before the palace gate, and the emperor watching from the tower.';
    case 'g_pray': use(s, 'g_pray'); stat(p, 'happiness', 2); ext(p, 'stress', -3); return g.faith === 'jewish' ? (inSouth(s) ? 'Candles, bread and the old prayers, far from Kaifeng.' : 'The scrolls of the Law, read in Hebrew in the synagogue.') : g.faith === 'daoist' ? 'Incense, paper money for the spirits, and a fortune stick.' : 'Incense smoke, chanting, and the great Buddha in the hall.';
    case 'g_wazi': use(s, 'g_wazi'); stat(p, 'happiness', 4); return rng.pick(['A storyteller told the tale of the Three Kingdoms and stopped at the most exciting moment — come back tomorrow.', 'Puppets on strings, puppets on sticks, and shadow puppets made of donkey skin.', 'An acrobat balanced on a pole on another man’s head.']);
    case 'g_teahouse': use(s, 'g_teahouse'); stat(p, 'happiness', 2); ext(p, 'stress', -2); return 'Tea whisked to a white froth, and all the gossip of the street.';
    case 'g_cuju': {
      use(s, 'g_cuju'); ext(p, 'fitness', 2); g.cuju = Math.min(100, g.cuju + rng.int(2, 6));
      if (rng.chance(clamp(0.2 + (g.cuju - 40) / 150 + (p.ext.fitness - 50) / 200, 0.05, 0.6))) { p.flags.sgCuju = (p.flags.sgCuju ?? 0) + 1; g.standing = clamp(g.standing + 1); return 'You kept the ball up through the goal in the net. Your side won.'; }
      return 'The ball dropped at your feet. Your side lost.';
    }
    case 'g_crickets': use(s, 'g_crickets'); stat(p, 'happiness', 2); return 'Two crickets in a clay pot, the crowd shouting. The general with the black head won.';
    case 'g_poem': use(s, 'g_poem'); g.poetry = Math.min(100, g.poetry + rng.int(3, 8) + p.stats.smarts / 40); return `You wrote ${rng.pick(['a ci to the tune “Butterflies Love Flowers”', 'a lament for the north', 'a poem about plum blossom in the snow', 'a drinking song'])}. Your skill: ${Math.round(g.poetry)}.`;
    case 'g_gathering': return gathering(s, p);
    case 'g_stroll': use(s, 'g_stroll'); ext(p, 'stress', -3); stat(p, 'happiness', 2); return inSouth(s) ? 'Willows, lotus, the causeways, and the pagodas on the hills.' : 'Boats, camels, sedan chairs and the crowd on the Rainbow Bridge.';
    case 'g_feast': use(s, 'g_feast'); spend(s, p, STR(6), 'A banquet'); stat(p, 'happiness', 4); g.standing = clamp(g.standing + 1); for (const r of Object.values(p.rels)) if (r.kind === 'friend') r.aff = Math.min(100, r.aff + 3); return 'Forty dishes, warm wine, and singing girls from the next street.';
    case 'g_marry': return marry(s, p);
    default: return 'Not now.';
  }
}

function promote(s: GameState, p: Person): string {
  const g = GS(s);
  const rng = R(s);
  use(s, 'g_promote');
  const next = TRACKS[g.career!.track][g.career!.rank + 1]!;
  const patron = Object.entries(p.rels).find(([id, r]) => r.kind === 'boss' && person(s, id)?.alive)?.[1];
  const chance = clamp(0.3 + (g.standing - next.standing) / 60 + (p.stats.smarts - (next.smarts ?? 40)) / 150 + (g.exam >= 2 ? 0.1 : 0) + (patron ? patron.aff / 400 : 0), 0.06, 0.8);
  if (!rng.chance(chance)) { g.standing = clamp(g.standing - 1); return g.career!.track === 'civil' ? 'The Ministry of Personnel sent someone else.' : 'Another was preferred.'; }
  g.career!.rank += 1; g.career!.since = s.year;
  g.standing = clamp(g.standing + 5);
  p.trade = occupation(s, p);
  const title = rankTitle(g, p, next);
  if (next.id === 'councillor') { p.flags.sgCouncillor = 1; ext(p, 'fame', 12); }
  if (next.id === 'fivemountains') p.flags.sgFiveMountains = 1;
  log(s, `I became ${title}.`, 'big');
  return `You are ${title} now.`;
}

function gathering(s: GameState, p: Person): string {
  const g = GS(s);
  const rng = R(s);
  use(s, 'g_gathering');
  if (rng.chance(clamp((g.poetry - 20) / 100 + (p.stats.smarts - 50) / 200, 0.05, 0.7))) {
    g.standing = clamp(g.standing + 3); ext(p, 'fame', 3); p.flags.sgPoet = (p.flags.sgPoet ?? 0) + 1;
    return rng.pick(['Your poem was copied out by everyone there. By next week it was being sung in the teahouses.', 'The others put down their brushes when they heard your poem.']);
  }
  return rng.pick(['The incense burned down before you finished.', 'A polite silence. Someone else’s poem was the one they copied.']);
}

function marry(s: GameState, p: Person): string {
  const g = GS(s);
  const rng = R(s);
  use(s, 'g_marry');
  const sp = birth(s, { birthYear: s.year - (man(p) ? rng.int(15, 20) : rng.int(19, 28)), gender: man(p) ? 'female' : 'male', quarter: g.quarter, last: g.faith === 'jewish' ? rng.pick(JEWISH_SURNAMES.filter((x) => x !== p.last)) : pickSurname(s, p.last) });
  sp.sig = true; sp.flags.keep = 1;
  sp.trade = man(p) ? (g.cls === 'farmer' ? 'Farmer' : g.cls === 'artisan' ? 'Silk weaver' : 'Mistress of the household') : g.cls === 'gentry' ? 'Scholar' : rng.pick(['Farmer', 'Carpenter', 'Teahouse keeper', 'Tea merchant', 'Soldier']);
  relate(s, p, sp, 'spouse', 'spouse', rng.int(45, 75), rng.int(45, 75)); p.spouseId = sp.id; sp.spouseId = p.id;
  // a bride’s dowry stayed her own property; betrothal gifts went the other way
  const dowry = STR(g.cls === 'gentry' ? rng.int(200, 1000) : g.cls === 'merchant' ? rng.int(80, 300) : rng.int(4, 24));
  if (man(p)) { const gifts = Math.round(dowry * 0.4); spend(s, p, Math.min(gifts, Math.max(0, purse(s, p))), 'Betrothal gifts'); pay(s, p, dowry, 'Family', 'Your wife’s dowry'); }
  else spend(s, p, Math.min(dowry, Math.max(0, purse(s, p))), 'Your dowry — still yours, in your husband’s house');
  stat(p, 'happiness', 6);
  return `You married ${fullName(sp)}. The bride came in a red sedan chair, with her dowry carried behind in chests.`;
}

// ------------------------------------------------------------ the examinations (played as situations)
function startExam(s: GameState, p: Person): string {
  const g = GS(s);
  const rng = R(s);
  use(s, 'g_exam');
  const cards = rng.shuffle([...deckCards(s, 'sg_exam')]).slice(0, 3).map((c) => c.id);
  const names = shiftNames(s, p);
  names.boss = g.exam === 1 ? emperorOf(s.year).replace(/^the /, 'The ') : 'The chief examiner';
  names.opp = rng.pick(['a candidate from Fujian', 'an old man on his ninth attempt', 'a prefect’s son', 'a boy of seventeen']);
  const stage = g.exam === 1 ? 'The metropolitan and palace examinations' : 'The prefectural examination';
  s.shift = {
    kind: 'keju', track: 'keju', decks: ['sg_exam'], cards, step: 0, score: 0, ok: 0, perf: 0, earned: 0, names, notes: [],
    tier: Math.round(clamp(20 + g.study * 3 + p.stats.smarts / 4)),
    camp: { id: `exam${s.year}`, name: stage, where: songCapital(s.year), days: 3, kind: 'keju', won: true, role: 'soldier', how: 'volunteer', valour: 0, plunder: 0, ransom: 0 },
  };
  return 'KEJU';
}
function finishExam(s: GameState, p: Person, sh: ActiveShift): string {
  const g = GS(s);
  const rng = R(s);
  // years of study help up to a point; after that it is the man and the day
  const strength = (Math.min(g.study, 24) - 6) / 30 + (p.stats.smarts - 55) / 120 + sh.ok * 0.1 + g.poetry / 400 - (yuan(s) ? 0.05 : 0);
  if (g.exam === 0) {
    if (rng.chance(clamp(strength, 0.03, 0.4))) { g.exam = 1; g.standing = clamp(g.standing + 5); stat(p, 'happiness', 8); log(s, 'I passed the prefectural examination.', 'big'); return 'Your name is on the list posted at the prefecture. Next: the capital.'; }
    stat(p, 'happiness', -5);
    return rng.pick(['Your name was not on the list.', 'You searched the list three times. Your name was not there.']);
  }
  if (rng.chance(clamp(strength - 0.15, 0.02, 0.25))) {
    g.exam = 2; g.standing = clamp(g.standing + 15); ext(p, 'fame', 5); stat(p, 'happiness', 15); p.flags.sgJinshi = 1;
    const first = rng.chance(0.04 + sh.ok * 0.015);
    if (first) { p.flags.sgZhuangyuan = 1; ext(p, 'fame', 15); addFact(s, p.id, 'fame', 'came first in the palace examination', true, [], 9); }
    if (!g.career || g.career.track === 'civil') {
      const was = g.career?.rank ?? -1;
      g.career = { track: 'civil', rank: Math.max(was, first ? 1 : 0), since: s.year };
      delete g.trade; p.trade = occupation(s, p);
    }
    log(s, first ? 'I came first in the palace examination — zhuangyuan, first in the empire.' : 'I passed the palace examination. I am a jinshi, a presented scholar.', 'big');
    return first ? 'First in the empire! You rode through the capital on a horse with a red sash, and every family with a daughter sent a matchmaker.' : `You are a jinshi — a presented scholar. ${g.career?.track === 'civil' ? `Your first posting: ${occupation(s, p).toLowerCase()}.` : ''}`.trim();
  }
  g.fails += 1;
  stat(p, 'happiness', -8);
  if (g.fails >= 4 && ageOf(s, p) >= 45 && !g.career) {
    g.exam = 2; p.flags.sgFacilitated = 1; g.career = { track: 'civil', rank: 0, since: s.year, protected: true }; delete g.trade; p.trade = occupation(s, p);
    log(s, 'After failing again and again, I was given a facilitated degree by special grace.', 'big');
    return 'Failed again — but the emperor grants degrees by special grace to men who have failed many times. You have a post at last.';
  }
  return rng.pick(['Failed. Three more years.', `Failed — your ${g.fails === 1 ? 'first' : g.fails === 2 ? 'second' : 'latest'} time at the capital. Some men try twenty times.`]);
}
SHIFT_HOOKS.keju = finishExam;

// ------------------------------------------------------------ war (played as situations)
function startCampaign(s: GameState, p: Person): string {
  const g = GS(s);
  const rng = R(s);
  const w = warFor(s)!;
  use(s, 'g_campaign');
  const pick = (deck: string, taken: string[]) => { const pool = deckCards(s, deck).filter((c) => !taken.includes(c.id)); return pool.length ? rng.pick(pool).id : undefined; };
  const decks = ['sg_march', 'sg_battle', 'sg_named', 'sg_after'];
  const cards: string[] = [];
  for (const d of decks) { const id = d === 'sg_named' ? `sg_named.${w.card}` : pick(d, cards); if (id) cards.push(id); }
  const names = shiftNames(s, p);
  names.boss = w.id === 'yuefei' ? 'Yue Fei' : w.id === 'caishi' ? 'Yu Yunwen' : w.id === 'jingkang' ? 'Li Gang' : w.id === 'xiangyang' ? 'Lü Wenhuan' : w.id === 'diaoyu' ? 'Wang Jian' : w.from < 1127 ? rng.pick(['Tong Guan', 'Zhong Shidao', 'Liu Yanqing']) : rng.pick(['Han Shizhong', 'Wu Jie', 'Meng Gong']);
  s.shift = {
    kind: 'zhanyi', track: careerRank(g)?.id ?? 'soldier', decks, cards, step: 0, score: 0, ok: 0, perf: 0, earned: 0, names, notes: [],
    tier: Math.round(clamp(25 + g.campaigns * 4 + (p.skills.archery ?? 0) / 2 + (g.career?.rank ?? 0) * 6)),
    camp: { id: `${w.id}${s.year}`, name: w.name, where: w.where, days: 0, kind: 'soldier', won: w.won, role: 'archer', how: 'levy', valour: 0, plunder: 0, ransom: 0 },
  };
  return 'ZHANYI';
}
function finishCampaign(s: GameState, p: Person, sh: ActiveShift): string {
  const camp = sh.camp!;
  const g = GS(s);
  const rng = R(s);
  const w = warFor(s);
  const deadly = w?.deadly ?? 1;
  if (camp.fell || p.stats.health <= 0 || (!camp.won && rng.chance(0.06 * deadly) && !survivesAll(s, p))) {
    if (survivesAll(s, p)) p.stats.health = Math.max(15, p.stats.health);
    else { playerDies(s, `Killed in battle at ${camp.where}`); return 'You fell. Your family will burn paper money for you at the Qingming festival.'; }
  }
  g.campaigns += 1;
  p.flags.sgCampaigns = (p.flags.sgCampaigns ?? 0) + 1;
  if (w?.id === 'yuefei') p.flags.sgYueFei = 1;
  if (w?.id === 'caishi') p.flags.sgCaishi = 1;
  const loot = camp.won ? STR(camp.plunder * rng.int(2, 8)) : 0;
  if (loot) pay(s, p, loot, 'War', `Rewards after ${camp.where}`);
  p.skills.archery = Math.min(100, (p.skills.archery ?? 0) + 3);
  g.standing = clamp(g.standing + Math.min(6, camp.valour * 2));
  const lines = loot ? [`You were rewarded with ${money(s, loot)}.`] : [];
  const next = SONG_ARMY[(g.career?.rank ?? 0) + 1];
  if (g.career?.track === 'army' && next && g.standing >= next.standing && rng.chance(0.25 + camp.valour * 0.1)) {
    g.career.rank += 1; g.career.since = s.year; p.trade = occupation(s, p);
    lines.push(`You have been made ${next.title}.`);
    if (next.id === 'general') { p.flags.sgGeneral = 1; ext(p, 'fame', 10); }
  }
  log(s, `I came back from ${camp.where}${camp.won ? ', victorious' : ''}.`, camp.won ? 'good' : 'neutral');
  return [camp.won ? 'Back from the war, victorious.' : 'Back from the war — not everyone is.', ...lines].join(' ');
}
SHIFT_HOOKS.zhanyi = finishCampaign;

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
export function songYear(s: GameState): string[] {
  const p = player(s);
  if (!p.alive) return [];
  const g = GS(s);
  if (s.shift) autoShift(s);
  if (!p.alive) return g.news;
  const accounts = yearMoney(s, p);
  snapshot(s, s.year % 10 === 0 ? 'decade' : 'year', `New year ${yearLabel(s.year + 1)}`);
  s.prevUse = s.yearUse; s.yearUse = {};
  s.year += 1;
  s.journal.push({ year: s.year, age: ageOf(s, p), lines: [] });
  g.news = accounts ? [accounts] : [];
  if (g.famine) g.famine -= 1;
  if (R(s).chance(0.03)) { g.famine = 1; news(s, R(s).pick(['The rains failed. Rice is dear in the markets.', 'Locusts came over the fields like smoke.', 'The river flooded the fields before the harvest.']), 'bad'); }
  if (g.history === 'alternate') rollAlt(s);
  people(s, p);
  if (!p.alive) return g.news;
  chronicle(s, p);
  if (!p.alive) return g.news;
  if (ageOf(s, p) === 7 || ageOf(s, p) === 14) p.trade = occupation(s, p);
  rollEraEvents(s);
  checkAchievements(s);
  return g.news;
}

function yearMoney(s: GameState, p: Person): string {
  const g = GS(s);
  const rng = R(s);
  const h = head(s, p);
  const hh = household(s, h).length;
  const notes: string[] = [];
  let income = 0;
  const lean = hungry(s) ? 0.5 : 1;
  const ruin = g.history === 'historical' && (s.year === 1126 || s.year === 1127) && !g.fled ? 0.4 : 1;
  if (g.land > 0) {
    const crop = Math.round(STR(g.land * LAND_YIELD) * rng.float(0.75, 1.15) * lean * ruin);
    if (crop > 0) { pay(s, h, crop, 'Farm', 'Rice and rents from your land, after the tax'); income += crop; }
  }
  if (g.trade && ageOf(s, p) >= 14) {
    const t = SONG_TRADE_BY_ID[g.trade.id]!;
    const earn = Math.round(STR(t.pay * (0.4 + g.trade.skill / 80) * (useCount(s, 'g_work') ? 1.25 : 1) * (g.trade.shop ? 1.6 : 1) * ruin * (t.id === 'farmer' ? lean : 1)));
    pay(s, h, earn, 'Work', `A year as a ${t.name.toLowerCase()}`); income += earn;
    g.trade.skill = Math.min(100, g.trade.skill + 1);
  }
  const r = careerRank(g);
  if (r && r.pay > 0) { const earn = STR(r.pay); pay(s, h, earn, 'Work', `As ${rankTitle(g, p, r)}`); income += earn; }
  else if (!g.trade && !g.career && ageOf(s, p) >= 16 && g.land < 5) { const earn = Math.round(STR(rng.int(12, 20)) * lean); pay(s, h, earn, 'Work', g.cls === 'gentry' ? 'Fees for tutoring and copying' : 'Day labour on the canal wharves and building sites'); income += earn; }
  const sp = person(s, h.spouseId);
  if (sp?.alive && ageOf(s, sp) >= 16 && ageOf(s, sp) <= 62 && g.cls !== 'gentry') {
    // a husband earns at his family’s station; a wife spins, weaves, sews or keeps a stall
    const [lo, hi] = man(sp) ? ({ farmer: [16, 24], artisan: [24, 36], merchant: [60, 120], soldier: [24, 30] } as Record<string, [number, number]>)[g.cls] ?? [16, 24] : [10, 16];
    const add = Math.round(STR(rng.int(lo, hi)) * lean); pay(s, h, add, 'Work', `${sp.first}’s work`); income += add;
  }
  const monk = g.career?.track === 'cloister';
  const living = Math.round(STR((monk ? 3 : hh * 10) * (hungry(s) ? 1.5 : 1) + (monk ? 0 : g.cls === 'gentry' ? 60 : g.cls === 'merchant' ? 24 : 0)));
  pay(s, h, -living, 'Living', monk ? 'Your share of the monastery’s keep' : `Rice, oil, cloth, charcoal and the house for ${yearLabel(s.year)}`);
  if (hungry(s)) notes.push('It was a hungry year.');
  if (h.cash < 0) {
    notes.push('We had to borrow from the pawnbroker.');
    if (h.cash < -STR(80) && g.land > 0) { g.land -= 1; pay(s, h, STR(LAND_PRICE), 'Property', 'Land sold to pay debts'); notes.push('We sold ten mu to pay our debts.'); }
  }
  for (const t of notes) log(s, t, 'neutral');
  return [`${yearLabel(s.year)}: ${money(s, income)} came in; the household cost ${money(s, living)}.`, ...notes].join(' ');
}

function people(s: GameState, p: Person): void {
  const g = GS(s);
  const rng = R(s);
  const hunger = hungry(s) ? 1.6 : 1;
  for (const o of Object.values(s.people)) {
    if (!o.alive || o.id === p.id || o.country !== SONG_C) continue;
    const a = ageOf(s, o);
    const q = (a < 1 ? 0.14 : a < 5 ? 0.03 : a < 15 ? 0.007 : 0.009 * Math.exp(0.055 * (a - 20))) * hunger;
    const fam = p.rels[o.id] && ['parent', 'child', 'spouse', 'sibling'].includes(p.rels[o.id]!.kind);
    if (rng.chance(Math.min(0.6, q)) && !(fam && cheatOn(s, 'protectFamily'))) {
      o.alive = false; o.deathYear = s.year;
      o.deathCause = a < 5 ? 'Smallpox' : a > 60 ? 'Old age' : rng.pick(['A fever', 'Dysentery', 'A cough that would not stop', 'Childbirth', 'A hungry season']);
      if (o.deathCause === 'Childbirth' && o.gender !== 'female') o.deathCause = 'A fever';
      if (p.rels[o.id]) news(s, `${fullName(o)} died (${o.deathCause.toLowerCase()}).`, fam ? 'bad' : 'neutral');
      if (fam) stat(p, 'happiness', -12);
      if (fam && p.parents.includes(o.id) && o.cash > 0) { pay(s, p, o.cash, 'Inheritance', `From ${fullName(o)}`); o.cash = 0; }
    }
  }
  const sp = person(s, p.spouseId);
  const mother = p.gender === 'female' ? p : sp?.gender === 'female' ? sp : undefined;
  const father = mother === p ? sp : p;
  if (sp?.alive && mother && father && ageOf(s, mother) >= 15 && ageOf(s, mother) <= 42 && rng.chance(0.3)) {
    const kid = birth(s, { birthYear: s.year, parents: [father, mother], quarter: g.quarter, last: father.last });
    kid.sig = true; kid.trade = 'Child'; kid.flags.keep = 1;
    relate(s, p, kid, 'child', 'parent', 90, 90);
    relate(s, sp, kid, 'child', 'parent', 90, 90);
    news(s, `${kid.first} was born. A month later there was a feast, and the baby’s head was shaved for the first time.`, 'big');
    if (mother === p && !survivesAll(s, p) && rng.chance(0.015)) { playerDies(s, 'Childbirth'); return; }
  }
  const age = ageOf(s, p);
  applyYearCheats(s, p);
  stat(p, 'health', ((86 - Math.max(0, age - 25) * 0.9) - p.stats.health) * 0.25);
  if (age > 30) stat(p, 'looks', -rng.float(0, 1.2));
  const q = (age < 1 ? 0.08 : age < 5 ? 0.02 : age < 15 ? 0.006 : 0.009 * Math.exp(0.055 * (age - 20))) * clamp(Math.exp((60 - p.stats.health) / 25), 0.4, 6) * hunger;
  if (!survivesAll(s, p) && (p.stats.health <= 0 || rng.chance(Math.min(0.6, q)))) { playerDies(s, age > 60 ? 'Old age' : rng.pick(['A fever', 'Dysentery', 'An infected wound', 'Smallpox'])); return; }
  if (survivesAll(s, p) && p.stats.health <= 0) p.stats.health = 1;
}

function chronicle(s: GameState, p: Person): void {
  const g = GS(s);
  if (g.history !== 'historical') return;
  const rng = R(s);
  for (const c of SONG_CHRONICLE) {
    if (c.y !== s.year || g.seen.includes(c.id)) continue;
    g.seen.push(c.id);
    if (c.fx === 'synagogue' && g.faith !== 'jewish') continue;
    news(s, c.text, c.tone);
    switch (c.fx) {
      case 'building': if (g.trade && ['carpenter', 'smith', 'potter'].includes(g.trade.id)) news(s, 'There is more work than you can take on.', 'good'); break;
      case 'jingkang': {
        if (g.fled) break;
        const lost = Math.round(Math.max(0, purse(s, p)) * 0.6);
        if (lost) spend(s, p, lost, 'Lost when Kaifeng fell');
        const landLost = g.land - Math.floor(g.land / 4); g.land -= landLost;
        if (rng.chance(man(p) ? 0.08 : 0.05) && !survivesAll(s, p)) { playerDies(s, 'Killed when the Jurchens took Kaifeng'); return; }
        g.fled = true; g.quarter = rng.pick(LINAN_QUARTERS); p.flags.sgFled = 1; p.city = 'Lin’an';
        stat(p, 'happiness', -20);
        news(s, `We fled south with what we could carry, across the Huai and the Yangtze, with half the north on the roads. We lost ${money(s, lost)}${landLost ? ` and our land in the north` : ''}. We are starting again in Hangzhou.`, 'bad');
        break;
      }
      case 'raid': if (g.fled) { const lost = Math.round(Math.max(0, purse(s, p)) * 0.2); if (lost) { spend(s, p, lost, 'Plundered by the Jurchens'); news(s, `We hid in the hills while they plundered the city. We lost ${money(s, lost)}.`, 'bad'); } } break;
      case 'paper': if (ageOf(s, p) >= 14) news(s, 'You held a huizi note for the first time: a printed sheet with the emperor’s seal, worth a whole string of cash.', 'neutral'); break;
      case 'inflation': { const lost = Math.round(Math.max(0, purse(s, p)) * 0.15); if (lost) { spend(s, p, lost, 'Savings lost to the falling paper money'); news(s, `Our savings in paper notes lost ${money(s, lost)} of their value.`, 'bad'); } break; }
      case 'visitor': if (ageOf(s, p) >= 14) { p.flags.sgPolo = 1; news(s, 'I saw the Venetian on the Imperial Way, with the Khan’s tablet of authority on his belt.', 'neutral'); } break;
      case 'yuan': {
        if (g.career?.track === 'civil' && g.career.rank >= 2) { delete g.career; p.trade = occupation(s, p); news(s, 'The new government has no place for a Song official of your rank. You have gone home.', 'bad'); }
        else if (g.career?.track === 'army') { delete g.career; p.trade = occupation(s, p); news(s, 'The army has been disbanded. You have gone home.', 'bad'); }
        break;
      }
      default: break;
    }
  }
}

function rollAlt(s: GameState): void {
  const g = GS(s);
  const rng = R(s);
  g.altWar ??= {};
  if (rng.chance(0.22)) g.altWar[s.year] = rng.pick(['the Jurchens', 'the Western Xia', 'rebels in the south', 'the Mongols', 'pirates on the coast']);
  for (const k of Object.keys(g.altWar)) if (Number(k) < s.year - 3) delete g.altWar[Number(k)];
}

/** Plain numbers for the screen. */
export function songView(s: GameState) {
  const g = GS(s);
  const p = player(s);
  const w = warFor(s);
  const r = careerRank(g);
  return {
    year: yearLabel(s.year), emperor: emperorOf(s.year), capital: songCapital(s.year), cls: SONG_CLASS_NAME[g.cls], faith: SONG_FAITH_NAME[g.faith], quarter: g.quarter,
    land: g.land, standing: Math.round(g.standing), trade: g.trade ? { ...g.trade, name: SONG_TRADE_BY_ID[g.trade.id]!.name } : undefined,
    career: r ? rankTitle(g, p, r) : undefined, war: w ? { name: w.name, where: w.where } : undefined, famine: hungry(s), fled: !!g.fled,
    study: Math.round(g.study), exam: g.exam === 2 ? 'Jinshi' : g.exam === 1 ? 'Passed the prefectural examination' : undefined, nextExam: g.exam < 2 && man(p) ? nextExam(s) : 0,
    poetry: Math.round(g.poetry), campaigns: g.campaigns, news: g.news, purse: purse(s, p), yuan: yuan(s),
  };
}

export function songHeir(s: GameState, h: Person): void {
  const g = GS(s);
  delete g.career;
  if (g.trade && SONG_TRADE_BY_ID[g.trade.id]!.who === 'men' && !man(h)) delete g.trade;
  g.poetry = 0; g.campaigns = 0; g.cuju = 0; g.exam = 0; g.fails = 0; g.study = Math.min(g.study, 2);
  g.standing = Math.round(g.standing * 0.6);
  h.trade = occupation(s, h);
}
ERA_HOOKS.songHeir = songHeir;
