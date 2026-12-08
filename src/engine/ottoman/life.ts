// Ottoman Istanbul: a life from 1850, lived a year at a time, through the
// Tanzimat reforms, the Crimean War, the constitution and Abdülhamid, the Young
// Turks, the Balkan Wars, the Great War, the occupation and the Republic. Run
// with the tulumbacı fire brigades through a city of wooden houses, and bargain
// in the Grand Bazaar (both played as situations); be conscripted and fight
// (campaigns played as situations); rise at the Sublime Porte, in the army or in
// parliament; emigrate to New York. Each community lived by its own rules and
// suffered its own catastrophes: Christians and Jews paid an exemption tax
// instead of serving until 1909; the Armenians of Istanbul were massacred in
// 1896 and their leaders deported in 1915; women could not vote until 1930.
// Deterministic: R(s) only.
import type { GameState, Person, Gender, ActiveShift } from '../types.js';
import type { OtState } from './ottypes.js';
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
  LIRA, OT_START, OT_C, OT_CLASS_NAME, OT_MILLET_NAME, OT_HOOD, OT_GRAND_HOOD, rulerOf, ELECTIONS, OT_CHRONICLE, otWarIn, OT_TRADES, OT_TRADE_BY_ID,
  OT_TRACKS, priceLevel, KEEP_ADULT, HOUSE_WOOD, HOUSE_STONE, SCHOOL, PASSAGE,
  type OtClass, type OtMillet, type OtWar, type OtRank,
} from '../../content/ottoman.js';

export function OS(s: GameState): OtState { if (!s.otto) throw new Error('Not an Ottoman game'); return s.otto; }
export const yearLabel = (y: number): string => `${y}`;
const man = (p: Person) => p.gender === 'male';
export function careerRank(g: OtState): OtRank | undefined { return g.career ? OT_TRACKS[g.career.track][g.career.rank] : undefined; }
export function rankTitle(s: GameState, r: OtRank): string { return r.republic && hist(s) && s.year >= 1923 ? r.republic : r.title; }
const hist = (s: GameState) => OS(s).history === 'historical';
const abroad = (g: OtState) => g.place !== 'Istanbul';
const muslim = (g: OtState) => g.millet === 'muslim';
/** Wages against the 1850s: in the Great War they rose far more slowly than prices. */
function wageLevel(s: GameState): number {
  if (!hist(s)) return 1;
  const y = s.year;
  if (y < 1914) return priceLevel(y);
  const t: Record<number, number> = { 1914: 1.3, 1915: 1.6, 1916: 2.5, 1917: 4, 1918: 7, 1919: 8, 1920: 9, 1921: 10, 1922: 10 };
  return t[y] ?? 11;
}
const SURNAMES: Record<OtMillet, readonly string[]> = {
  muslim: ['Hacıoğlu', 'Kalaycıoğlu', 'Bostancıoğlu', 'Tellioğlu', 'Karaosmanoğlu', 'Kuyumcuoğlu', 'Demircioğlu', 'Terzioğlu', 'Arabacıoğlu', 'Kasapoğlu'],
  greek: ['Papadopoulos', 'Georgiou', 'Dimitriou', 'Konstantinidis', 'Ioannidis', 'Vasileiadis', 'Antoniadis', 'Pappas', 'Nikolaidis', 'Christodoulou'],
  armenian: ['Kazanjian', 'Boyajian', 'Demirjian', 'Hagopian', 'Manoogian', 'Kouyoumjian', 'Sarafian', 'Terzian', 'Arslanian', 'Bedrosian'],
  jewish: ['Levi', 'Cohen', 'Behar', 'Franco', 'Benveniste', 'Alhadeff', 'Saporta', 'Eskenazi', 'Navaro', 'Nahum'],
};
const GRAND: Record<OtMillet, readonly string[]> = { muslim: ['Reşidzade', 'Fuadzade', 'Ahmedzade', 'Selimzade'], greek: ['Karatheodoris', 'Zarifis', 'Mavrogordatos', 'Musurus'], armenian: ['Dadian', 'Duzian', 'Balian', 'Bezjian'], jewish: ['Camondo', 'Fernandez', 'Gabay', 'Carmona'] };
const GIVEN: Record<OtMillet, { male: readonly string[]; female: readonly string[] }> = {
  muslim: { male: ['Mehmed', 'Ahmed', 'Mustafa', 'Ali', 'Hasan', 'Hüseyin', 'İbrahim', 'Osman', 'Halil', 'Süleyman', 'İsmail', 'Yusuf'], female: ['Fatma', 'Ayşe', 'Emine', 'Hatice', 'Zeynep', 'Hafize', 'Şerife', 'Saliha', 'Naciye', 'Rukiye'] },
  greek: { male: ['Konstantinos', 'Georgios', 'Ioannis', 'Dimitrios', 'Nikolaos', 'Panagiotis', 'Vasileios', 'Christos', 'Athanasios', 'Stavros'], female: ['Maria', 'Eleni', 'Aikaterini', 'Sofia', 'Anna', 'Despina', 'Evangelia', 'Kalliopi', 'Zoi', 'Theodora'] },
  armenian: { male: ['Hagop', 'Krikor', 'Garabed', 'Mihran', 'Sarkis', 'Hovhannes', 'Bedros', 'Aram', 'Haroutioun', 'Mardiros'], female: ['Mariam', 'Anahid', 'Zabel', 'Arshaluys', 'Takouhi', 'Hripsime', 'Nevart', 'Siranoush', 'Lucine', 'Araksi'] },
  jewish: { male: ['Avram', 'Moshe', 'Yaakov', 'Haim', 'Shabetay', 'Yosef', 'Eliezer', 'Nissim', 'Isaac', 'David'], female: ['Rebeka', 'Sara', 'Rachel', 'Esther', 'Luna', 'Reyna', 'Djoya', 'Sultana', 'Mazaltov', 'Allegra'] },
};
function birth(s: GameState, o: { birthYear: number; gender?: Gender; parents?: Person[]; hood: string; first?: string; last?: string; millet: OtMillet; grand?: boolean }): Person {
  const x = makePerson(s, { birthYear: o.birthYear, country: OT_C, city: o.hood, wealthClass: 1, ...(o.parents ? { parents: o.parents } : {}), ...(o.gender ? { gender: o.gender } : {}), ...(o.first ? { first: o.first } : {}) });
  const given = GIVEN[o.millet];
  if (!o.first) { const taken = takenNames(s, o.parents ?? []); const pool = (x.gender === 'male' ? given.male : given.female).filter((n) => !taken.has(n)); x.first = R(s).pick(pool.length ? pool : x.gender === 'male' ? given.male : given.female); }
  x.last = o.last ?? R(s).pick(o.grand ? GRAND[o.millet] : SURNAMES[o.millet]);
  if (!o.parents?.length) { const rng = R(s); x.look.skin = rng.int(0, 3); x.look.hairColor = rng.pick([0, 0, 1, 1, 2]); x.look.eyes = rng.pick([0, 0, 4, 4, 2, 3]); }
  return x;
}

// ------------------------------------------------------------ a new life
export interface OtStart { seed?: number; first?: string; gender?: Gender; cls?: OtClass; millet?: OtMillet; start?: 'born' | 'youth' | 'adult'; history?: 'historical' | 'alternate' }
const START: Record<OtClass, { cash: number; standing: number; trade?: string; house?: 'wood' | 'stone' }> = {
  porter: { cash: 3, standing: 10, trade: 'hamal' },
  artisan: { cash: 15, standing: 20, trade: 'coppersmith', house: 'wood' },
  merchant: { cash: 120, standing: 30, trade: 'bazaar', house: 'wood' },
  official: { cash: 40, standing: 30, house: 'wood' },
  grandee: { cash: 3000, standing: 60, house: 'stone' },
};

export function newOtGame(o: OtStart = {}): GameState {
  const seed = (o.seed ?? Math.floor(Math.random() * 2 ** 31)) >>> 0;
  const s = emptyState(seed, OT_START);
  s.era = 'ottoman';
  const rng = R(s);
  const cls = o.cls ?? 'artisan';
  const millet: OtMillet = o.millet ?? 'muslim';
  const st = START[cls];
  const hood = cls === 'grandee' ? OT_GRAND_HOOD[millet] : OT_HOOD[millet];
  const myAge = o.start === 'born' ? 0 : o.start === 'adult' ? 20 : 16;
  const grand = cls === 'grandee';
  const fam = rng.pick(grand ? GRAND[millet] : SURNAMES[millet]);
  const father = birth(s, { birthYear: OT_START - myAge - rng.int(24, 38), gender: 'male', hood, last: fam, millet });
  const mother = birth(s, { birthYear: OT_START - myAge - rng.int(17, 26), gender: 'female', hood, last: fam, millet });
  relate(s, father, mother, 'spouse', 'spouse', rng.int(40, 75)); father.spouseId = mother.id; mother.spouseId = father.id;
  const me = birth(s, { birthYear: OT_START - myAge, parents: [father, mother], hood, last: fam, millet, ...(o.gender ? { gender: o.gender } : {}), ...(o.first ? { first: o.first } : {}) });
  s.playerId = me.id; me.wasPlayer = true; me.sig = true;
  relate(s, me, father, 'parent', 'child', 70, 80);
  relate(s, me, mother, 'parent', 'child', 80, 85);
  for (let i = 0; i < rng.int(1, 4); i++) {
    const sb = birth(s, { birthYear: Math.max(mother.birthYear + 15, OT_START - rng.int(Math.max(0, myAge - 8), myAge + 8)), parents: [father, mother], hood, last: fam, millet });
    if (ageOf(s, sb) < 0) continue;
    relate(s, me, sb, 'sibling', 'sibling', rng.int(45, 80)); sb.sig = true; sb.flags.keep = 1;
  }
  for (const x of [father, mother]) { x.sig = true; x.flags.keep = 1; }
  father.trade = grand ? (millet === 'muslim' ? 'A pasha of the Sublime Porte' : millet === 'jewish' ? 'A banker in Galata' : millet === 'armenian' ? 'An amira, banker to the palace' : 'A Phanariot, dragoman of the Porte') : cls === 'official' ? 'Clerk of the Sublime Porte' : OT_TRADE_BY_ID[st.trade!]!.name;
  mother.trade = cls === 'porter' ? 'Seamstress' : 'Keeping house';
  const patron = birth(s, { birthYear: OT_START - rng.int(40, 58), gender: 'male', hood, millet, grand: true });
  patron.trade = millet === 'muslim' ? 'The guild steward' : millet === 'jewish' ? 'An elder of the community' : millet === 'armenian' ? 'A trustee of the Patriarchate' : 'A notable of Fener'; patron.sig = true; patron.flags.keep = 1; patron.cash = LIRA(2000);
  relate(s, me, patron, 'boss', 'coworker', 40, 35);
  for (let i = 0; i < 5; i++) {
    const n = birth(s, { birthYear: OT_START - myAge - rng.int(-4, 10), hood, millet: rng.chance(0.75) ? millet : rng.pick(['muslim', 'greek', 'armenian', 'jewish'] as const) });
    n.trade = ageOf(s, n) < 12 ? 'Child' : rng.pick(['Porter', 'Boatman', 'Baker', 'Tailor', 'Grocer', 'Coppersmith', 'Seamstress']);
    n.sig = true; n.flags.keep = 1;
    if (myAge >= 6) relate(s, me, n, 'friend', 'friend', rng.int(35, 65));
  }
  const tradeId = st.trade && !man(me) && OT_TRADE_BY_ID[st.trade]!.who === 'men' ? 'seamstress' : st.trade;
  s.otto = {
    cls, millet, history: o.history ?? 'historical', hood, place: 'Istanbul', standing: st.standing, campaigns: 0, fires: 0, votes: 0, seen: [], news: [],
    ...(st.house ? { house: st.house } : {}),
    ...(tradeId && myAge >= 14 ? { trade: { id: tradeId, skill: 30, since: OT_START } } : {}),
    ...(cls === 'official' && myAge >= 16 && man(me) ? { career: { track: 'porte' as const, rank: 0, since: OT_START } } : {}),
  };
  if (myAge >= 16) me.cash = LIRA(st.cash); else father.cash = LIRA(st.cash);
  me.trade = occupation(s, me);
  log(s, `I was ${myAge ? `born ${myAge} years ago` : 'born'} in Istanbul, in ${hood}, to a ${OT_MILLET_NAME[millet]} family. ${OT_CLASS_NAME[cls]}.`, 'big');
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
function news(s: GameState, t: string, tone: 'good' | 'bad' | 'neutral' | 'big' = 'neutral'): void { log(s, t, tone); OS(s).news.push(t); }
const P$ = (s: GameState, n: number) => Math.round(LIRA(n) * (hist(s) ? priceLevel(s.year) : 1));
const studying = (s: GameState) => (OS(s).studyUntil ?? 0) > s.year;
export function occupation(s: GameState, p: Person): string {
  const g = OS(s);
  const age = ageOf(s, p);
  if (age < 6) return 'Child';
  if (age < 12) return 'At school';
  if (studying(s)) return g.studyFor === 'harbiye' ? 'Cadet at the War College' : 'Medical student';
  const r = careerRank(g);
  if (r) return rankTitle(s, r);
  if (g.trade) return OT_TRADE_BY_ID[g.trade.id]!.name;
  if (g.cls === 'grandee') return man(p) ? 'A gentleman of the great house' : 'A lady of the great house';
  return 'Day labourer';
}
export function warFor(s: GameState, y = s.year): OtWar | undefined {
  const g = OS(s);
  if (g.history === 'historical') return otWarIn(y);
  const c = g.altWar?.[y];
  return c ? { id: `alt${y}`, from: y, to: y, name: `War with ${c}`, where: c, card: 'alt', won: true } : undefined;
}
const hard = (s: GameState) => (OS(s).hard ?? 0) > 0;
const isElection = (s: GameState) => (!hist(s) ? s.year % 4 === 0 && s.year >= 1877 : ELECTIONS.includes(s.year));
/** Who could vote, by the law of each year. */
export function canVote(s: GameState, p: Person): string | undefined {
  const g = OS(s);
  if (abroad(g)) return 'You are abroad.';
  if (ageOf(s, p) < 25) return 'You must be twenty-five.';
  if (!man(p) && hist(s) && s.year < 1934) return 'Women cannot vote — not until 1930 in local elections, and 1934 for parliament.';
  return undefined;
}
const servesBefore1909 = (s: GameState, g: OtState) => !hist(s) || s.year >= 1909 || muslim(g);

// ------------------------------------------------------------ actions
export interface OtAction { id: string; label: string; group: string; locked?: string; hint?: string }
export function otActions(s: GameState, p: Person): OtAction[] {
  const out: OtAction[] = [];
  const add = (id: string, label: string, group: string, locked?: string, hint?: string) => out.push({ id, label, group, ...(locked ? { locked } : {}), ...(hint ? { hint } : {}) });
  if (!p.alive) return out;
  const g = OS(s);
  const age = ageOf(s, p);
  const y = s.year;
  if (s.shift?.kind === 'yangin' || s.shift?.kind === 'pazar' || s.shift?.kind === 'asker') { add('o_continue', s.shift.kind === 'yangin' ? 'Back to the fire' : s.shift.kind === 'pazar' ? 'Back to the shop' : 'Back to the regiment', 'Now'); return out; }
  const once = (k: string, n = 1) => (useCount(s, k) >= n ? 'Done this year.' : undefined);
  const cash = purse(s, p);
  const W = 'Work';
  if (age < 6) add('o_play', 'Play in the street', W, once('o_play', 2));
  else if (age < 12) {
    add('o_school', muslim(g) ? 'Go to the mahalle school' : g.millet === 'greek' ? 'Go to the Greek school in Fener' : g.millet === 'armenian' ? 'Go to the Armenian school' : 'Go to the Alliance school', W, once('o_school'), muslim(g) ? 'The Qur’an by heart, and now arithmetic too.' : 'Your community’s language, French, and arithmetic.');
    add('o_chores', 'Run errands for the family', W, once('o_chores'));
  } else if (studying(s)) {
    add('o_study', g.studyFor === 'harbiye' ? 'Drill, tactics and French' : 'Anatomy, in French', W, once('o_study'), `Until ${g.studyUntil}.`);
  } else {
    if (g.trade && !(g.career && g.career.track !== 'meclis')) {
      const t = OT_TRADE_BY_ID[g.trade.id]!;
      add('o_work', `Work every hour as a ${t.name.toLowerCase()} (skill ${Math.round(g.trade.skill)})`, W, once('o_work'), 'More money and skill, at a cost to your health.');
      if (['bazaar', 'bakkal', 'sarraf'].includes(t.id)) add('o_bargain', t.id === 'sarraf' ? 'Make the rounds of your clients' : 'Haggle over a deal', W, once('o_bargain', 2));
      add('o_quit', 'Give up your work', W);
    } else if (!g.career) {
      for (const t of OT_TRADES) {
        const lock = t.abroad !== abroad(g) ? (t.abroad ? 'Only in America.' : 'Not here.') : t.who === 'men' && !man(p) ? 'Men’s work, in these years.' : t.who === 'women' && man(p) ? 'Women’s work, in these years.'
          : t.degree && !g.degree ? 'You need a medical diploma.' : t.min && p.stats.smarts < t.min ? `Needs smarts ${t.min}.` : t.from && hist(s) && y < t.from ? `Not until ${t.from}.` : undefined;
        add(`o_trade:${t.id}`, `Take up work: ${t.name.toLowerCase()}`, 'Find work', lock, t.desc);
      }
    }
    if (man(p) && age >= 16 && age <= 40 && !abroad(g) && (!hist(s) || y < 1923)) add('o_tulumba', 'Run with the tulumbacı fire brigade', W, once('o_tulumba', 2), `Barefoot, shouting, with a hand pump on your shoulders. Fires fought: ${g.fires}.`);
    if (!g.degree && age >= 16 && age <= 28 && !abroad(g)) add('o_medicine', `Study at the Imperial School of Medicine (${money(s, P$(s, SCHOOL))})`, W, !man(p) && hist(s) && y < 1914 ? 'Women may attend university lectures from 1914.' : p.stats.smarts < 55 ? 'Needs smarts 55.' : cash < P$(s, SCHOOL) ? `You need ${money(s, P$(s, SCHOOL))}.` : undefined, 'Four years, in French, at the school founded by Mahmud II.');
    if (man(p) && age >= 15 && age <= 22 && !g.career && !abroad(g)) add('o_harbiye', 'Enter the War College', W, hist(s) && !muslim(g) && y < 1909 ? 'The military schools take only Muslims.' : p.stats.smarts < 50 ? 'Needs smarts 50.' : undefined, 'Three years at Pangaltı, then a lieutenant’s commission.');
    if (age >= 18 && !abroad(g) && !g.house) {
      add('o_buywood', `Buy a wooden house (${money(s, P$(s, HOUSE_WOOD))})`, W, cash < P$(s, HOUSE_WOOD) ? `You need ${money(s, P$(s, HOUSE_WOOD))}.` : undefined, 'Three storeys of painted timber with latticed windows — and nothing burns like it.');
      add('o_buystone', `Buy a stone house in Pera (${money(s, P$(s, HOUSE_STONE))})`, W, cash < P$(s, HOUSE_STONE) ? `You need ${money(s, P$(s, HOUSE_STONE))}.` : undefined, 'Brick and stone, European style. It will not burn.');
    }
  }
  // --- moving on
  const G = 'Moving on';
  if (age >= 16) {
    if (!abroad(g)) add('o_emigrate', `Emigrate to America (${money(s, P$(s, PASSAGE))})`, G, once('o_moveyear') ?? (g.career ? 'Not while you hold a post.' : hist(s) && y < 1880 ? 'Not many go yet.' : cash < P$(s, PASSAGE) ? `You need ${money(s, P$(s, PASSAGE))}.` : undefined), 'Steerage to Ellis Island, like so many Greeks, Armenians, Jews and Syrians.');
    else add('o_return', 'Go home to Istanbul', G, once('o_moveyear'));
    if (hist(s) && y >= 1920 && y <= 1922 && muslim(g) && man(p) && age >= 18 && age <= 45 && !abroad(g) && !g.nationalist) add('o_ankara', 'Slip out of occupied Istanbul to join the nationalists', G, undefined, 'A boat across the Black Sea, a false name, and a train to Ankara.');
  }
  // --- careers
  const C = 'Careers';
  const r = careerRank(g);
  if (g.career && r) {
    const t = g.career.track;
    const next = OT_TRACKS[t][g.career.rank + 1];
    if (next && (t !== 'army' || g.career.rank >= 3)) {
      const lock = once('o_promote') ?? (g.standing < next.standing ? `You need standing ${next.standing}.` : next.smarts && p.stats.smarts < next.smarts ? `Needs smarts ${next.smarts}.`
        : next.id === 'sadrazam' && !muslim(g) && hist(s) && y < 1923 ? 'The Grand Vizier was always a Muslim.' : undefined);
      add('o_promote', `Seek promotion: ${rankTitle(s, next)}`, C, lock);
    }
    add('o_leavecareer', t === 'army' ? 'Leave the army' : t === 'meclis' ? 'Leave parliament' : 'Resign', C, t === 'army' && g.career.until && g.career.until > y ? `Your service runs until ${g.career.until}.` : t === 'army' && warFor(s) ? 'Not in wartime.' : undefined);
  } else if (age >= 16 && !abroad(g)) {
    add('o_army', 'Volunteer for the army', C, !man(p) ? 'Women did not serve — though a few fought in the War of Independence.' : !servesBefore1909(s, g) ? 'Christians and Jews do not serve: they pay a tax to be excused, the bedel.' : age > 40 ? 'Too old.' : undefined, 'The new army: a fez, a rifle and a drill book in Turkish.');
    add('o_porte', 'Enter the service of the Sublime Porte', C, !man(p) && hist(s) && y < 1923 ? 'No woman served at the Porte.' : p.stats.smarts < 45 ? 'Needs smarts 45.' : undefined, muslim(g) ? 'A clerk’s desk, an inkwell, and the long climb.' : 'Christians and Jews are welcome now at the Porte — the foreign ministry especially needs their languages.');
    if (isElection(s) && age >= 30) add('o_stand', `Stand for parliament (${money(s, P$(s, 50))})`, C, !man(p) && hist(s) && y < 1935 ? 'No woman sat in parliament until 1935.' : g.standing < 40 ? 'You need standing 40.' : cash < P$(s, 50) ? `You need ${money(s, P$(s, 50))}.` : undefined, 'The electors of your district choose the deputies.');
  }
  const w = warFor(s);
  if (g.career?.track === 'army' && w) add('o_campaign', `March to war: ${w.where}`, 'War', useCount(s, 'o_campaign') ? 'You have been in action this year.' : undefined);
  else if (g.career?.track === 'army') add('o_drill', 'Drill and stand inspection', 'War', once('o_drill'));
  // --- votes
  if (isElection(s) && age >= 20) add('o_vote', 'Vote', 'Votes', once('o_vote') ?? canVote(s, p));
  // --- the town
  const T = 'The town';
  if (!abroad(g)) {
    if (man(p) || !hist(s) || y >= 1923) add('o_coffee', 'Sit in the coffeehouse', T, once('o_coffee'));
    add('o_hamam', 'Go to the hamam', T, once('o_hamam'));
    add('o_worship', muslim(g) ? 'Go to Friday prayers' : g.millet === 'jewish' ? 'Go to the synagogue' : g.millet === 'armenian' ? 'Go to the Patriarchal church in Kumkapı' : 'Go to the Patriarchal church in Fener', T, once('o_worship'));
    add('o_karagoz', 'Watch the Karagöz shadow play', T, once('o_karagoz'));
    if (!hist(s) || y >= 1851) add('o_ferry', 'Take the ferry up the Bosphorus', T, once('o_ferry'));
    add('o_pera', 'Promenade on the Grande Rue de Péra', T, once('o_pera'));
    if (!hist(s) || y >= 1889) add('o_orient', `Take the Orient Express to Paris (${money(s, P$(s, 30))})`, T, once('o_orient') ?? (cash < P$(s, 30) ? `You need ${money(s, P$(s, 30))}.` : undefined), 'Three days to the Gare de l’Est, in a sleeping car with mahogany panelling.');
  }
  // --- home
  const H = 'Home & family';
  if (age >= 16 && !p.spouseId) add('o_marry', muslim(g) ? 'Let the matchmakers find you a match' : 'Let the families arrange a match', H, once('o_marry'));
  return out;
}

export function otAct(s: GameState, p: Person, id: string): string {
  const a = otActions(s, p).find((x) => x.id === id);
  if (!a) return 'Not now.';
  if (a.locked) return a.locked;
  const g = OS(s);
  const rng = R(s);
  const [verb, arg] = id.split(':');
  switch (verb) {
    case 'o_continue': return 'CONTINUE';
    case 'o_play': use(s, 'o_play'); stat(p, 'happiness', 3); return rng.pick(['You flew a kite from the city walls.', 'You fed the street dogs and the cats of the mosque courtyard.', 'You swam off the rocks at Sarayburnu.']);
    case 'o_school': use(s, 'o_school'); stat(p, 'smarts', 3); return 'Lessons by rote, and a teacher with a long stick.';
    case 'o_chores': use(s, 'o_chores'); ext(p, 'fitness', 2); return 'Water from the fountain, bread from the baker, and messages all over the mahalle.';
    case 'o_study': use(s, 'o_study'); stat(p, 'smarts', 4); return g.studyFor === 'harbiye' ? 'Drill at dawn, artillery tables at night, and forbidden newspapers passed round the dormitory.' : 'Lectures in French, and the dissecting room.';
    case 'o_trade': { const t = OT_TRADE_BY_ID[arg!]!; g.trade = { id: t.id, skill: 15, since: s.year }; p.trade = t.name; return `You have taken up work: ${t.name.toLowerCase()}. ${t.desc}`; }
    case 'o_work': use(s, 'o_work'); stat(p, 'health', -3); g.trade!.skill = Math.min(100, g.trade!.skill + 4); return 'From the morning call to prayer to the evening one.';
    case 'o_quit': delete g.trade; p.trade = occupation(s, p); return 'You have given it up.';
    case 'o_bargain': return startShift(s, p, 'pazar', 'ot_bazaar', 'the guild steward');
    case 'o_tulumba': return startShift(s, p, 'yangin', 'ot_fire', 'the brigade chief');
    case 'o_medicine': spend(s, p, P$(s, SCHOOL), 'School fees'); g.studyUntil = s.year + 4; g.studyFor = 'medicine'; delete g.trade; p.trade = occupation(s, p); return 'You have entered the Imperial School of Medicine.';
    case 'o_harbiye': g.studyUntil = s.year + 3; g.studyFor = 'harbiye'; delete g.trade; p.trade = occupation(s, p); return 'You have entered the War College at Pangaltı.';
    case 'o_buywood': spend(s, p, P$(s, HOUSE_WOOD), 'A wooden house'); g.house = 'wood'; return 'Three storeys of painted timber with a little garden and a fig tree. Pray it does not burn.';
    case 'o_buystone': spend(s, p, P$(s, HOUSE_STONE), 'A stone house'); g.house = 'stone'; return 'A stone house in Pera, with iron balconies and a view of the Golden Horn.';
    case 'o_emigrate': use(s, 'o_moveyear'); spend(s, p, P$(s, PASSAGE), 'Passage to New York'); g.place = 'New York'; p.city = g.place; g.oldTrade = g.trade; g.trade = { id: 'factory', skill: 15, since: s.year }; delete g.house; p.trade = occupation(s, p); p.flags.otAmerica = 1; return 'Three weeks in steerage from Piraeus, and Ellis Island, where a clerk wrote down your name the way he heard it.';
    case 'o_return': use(s, 'o_moveyear'); g.place = 'Istanbul'; p.city = g.place; if (g.trade?.id === 'factory') { if (g.oldTrade) g.trade = g.oldTrade; else delete g.trade; } delete g.oldTrade; p.trade = occupation(s, p); return 'Home, with a gramophone and an American accent.';
    case 'o_ankara': g.nationalist = true; g.oldTrade = g.oldTrade ?? g.trade; delete g.trade; g.career = g.career?.track === 'army' ? g.career : { track: 'army', rank: 0, since: s.year }; p.flags.otNationalist = 1; p.trade = occupation(s, p); return 'A fishing boat to Inebolu at night, three days on a bullock cart, and Ankara: a dusty town of mud houses where the Assembly meets in a schoolhouse.';
    case 'o_army': g.oldTrade = g.trade; g.career = { track: 'army', rank: 0, since: s.year, until: s.year + 4 }; delete g.trade; p.flags.otServed = 1; p.trade = occupation(s, p); return 'A fez, a rifle, and a sergeant from Anatolia who has never seen the sea.';
    case 'o_porte': g.career = { track: 'porte', rank: 0, since: s.year }; delete g.trade; p.trade = occupation(s, p); return 'A desk at the Sublime Porte, reed pens and a bowl of sand to blot the ink.';
    case 'o_stand': {
      use(s, 'o_stand'); spend(s, p, P$(s, 50), 'An election');
      if (rng.chance(clamp(0.25 + (g.standing - 40) / 80, 0.1, 0.7))) { g.career = { track: 'meclis', rank: 0, since: s.year }; p.flags.otMebus = 1; p.trade = occupation(s, p); ext(p, 'fame', 6); log(s, 'I was elected to parliament.', 'big'); return 'Elected! You take your seat in the parliament.'; }
      g.standing = clamp(g.standing - 2); return 'The electors chose another man.';
    }
    case 'o_promote': return promote(s, p);
    case 'o_leavecareer': { const was = g.career?.track; delete g.career; if (was === 'army' && g.oldTrade) { g.trade = g.oldTrade; delete g.oldTrade; } p.trade = occupation(s, p); return 'You have left.'; }
    case 'o_campaign': return startCampaign(s, p);
    case 'o_drill': use(s, 'o_drill'); ext(p, 'fitness', 3); p.skills.arms = Math.min(100, (p.skills.arms ?? 0) + 2); return 'Drill on the parade ground at Selimiye.';
    case 'o_vote': use(s, 'o_vote'); g.votes += 1; p.flags.otVote = g.votes; return hist(s) && s.year < 1946 ? 'You cast your vote for the electors — and, in these years, there is really only one party to vote for.' : 'You voted.';
    case 'o_coffee': use(s, 'o_coffee'); stat(p, 'happiness', 3); return rng.pick(['Coffee, a water pipe, backgammon, and talk of the war.', 'A storyteller held the room for an hour with the tale of Ferhad and Şirin.', 'Someone read the newspaper aloud. Someone else said the Sultan’s spies were listening.']);
    case 'o_hamam': use(s, 'o_hamam'); ext(p, 'stress', -4); stat(p, 'happiness', 2); return man(p) ? 'Steam, the marble slab, and a scrubbing that took your skin off.' : 'An afternoon at the women’s hamam with your mother and aunts — and, you suspect, a mother looking you over for her son.';
    case 'o_worship': use(s, 'o_worship'); ext(p, 'stress', -3); stat(p, 'happiness', 2); return muslim(g) ? 'Shoulder to shoulder in the great mosque.' : g.millet === 'jewish' ? 'The Ladino prayers your family brought from Spain four hundred years ago.' : 'Incense, candles and the old chants.';
    case 'o_karagoz': use(s, 'o_karagoz'); stat(p, 'happiness', 4); return 'Karagöz and Hacivat argued behind the lit screen, and the whole room laughed until midnight.';
    case 'o_ferry': use(s, 'o_ferry'); spend(s, p, Math.min(P$(s, 0.05), Math.max(0, purse(s, p))), 'A ferry ticket'); stat(p, 'happiness', 3); return 'Up the Bosphorus past the palaces and the fortresses, with the dolphins alongside.';
    case 'o_pera': use(s, 'o_pera'); stat(p, 'happiness', 3); return rng.pick(['Pastry shops, Levantine ladies in Paris hats, and an embassy carriage.', 'A French play at the Concordia theatre.', 'Cakes at Lebon’s, and a band playing waltzes.']);
    case 'o_orient': use(s, 'o_orient'); spend(s, p, P$(s, 30), 'The Orient Express'); p.flags.otOrient = 1; stat(p, 'happiness', 8); return 'Sofia, Belgrade, Budapest, Vienna, Munich, Paris. You came home with a trunk of books and a hat.';
    case 'o_marry': return marry(s, p);
    default: return 'Not now.';
  }
}

function promote(s: GameState, p: Person): string {
  const g = OS(s);
  const rng = R(s);
  use(s, 'o_promote');
  const t = g.career!.track;
  const next = OT_TRACKS[t][g.career!.rank + 1]!;
  const chance = clamp(0.3 + (g.standing - next.standing) / 60 + (p.stats.smarts - (next.smarts ?? 40)) / 150, 0.06, 0.75);
  if (!rng.chance(chance)) { g.standing = clamp(g.standing - 1); return 'Somebody with better connections at the palace got it.'; }
  g.career!.rank += 1; g.career!.since = s.year; delete g.career!.until;
  g.standing = clamp(g.standing + 5);
  p.trade = occupation(s, p);
  const title = rankTitle(s, next);
  if (next.id === 'pasa') { p.flags.otPasha = 1; ext(p, 'fame', 12); addFact(s, p.id, 'fame', 'was made a pasha', true, [], 8); }
  if (next.id === 'sadrazam') { p.flags.otVizier = 1; ext(p, 'fame', 25); addFact(s, p.id, 'fame', `became ${title}`, true, [], 10); }
  log(s, `I became ${title}.`, 'big');
  return `You are ${title} now.`;
}

function marry(s: GameState, p: Person): string {
  const g = OS(s);
  const rng = R(s);
  use(s, 'o_marry');
  const sp = birth(s, { birthYear: s.year - (man(p) ? rng.int(16, 22) : rng.int(20, 32)), gender: man(p) ? 'female' : 'male', hood: g.hood, millet: g.millet });
  sp.sig = true; sp.flags.keep = 1;
  if (man(p)) sp.last = p.last; else p.last = sp.last;
  sp.trade = man(p) ? 'Keeping house' : rng.pick(['Porter', 'Baker', 'Tailor', 'Grocer', 'Coppersmith', 'Boatman']);
  relate(s, p, sp, 'spouse', 'spouse', rng.int(35, 70), rng.int(35, 70)); p.spouseId = sp.id; sp.spouseId = p.id;
  stat(p, 'happiness', 5);
  return `You married ${fullName(sp)}. ${muslim(g) ? 'Henna night, the imam’s blessing, and a procession carrying the bride’s trousseau through the streets.' : g.millet === 'jewish' ? 'Under the canopy, with Ladino wedding songs.' : 'Crowns held over your heads in the church, and dancing until morning.'}`;
}

// ------------------------------------------------------------ fire brigades and the bazaar (played as situations)
function startShift(s: GameState, p: Person, kind: 'yangin' | 'pazar', deck: string, boss: string): string {
  const g = OS(s);
  const rng = R(s);
  use(s, kind === 'yangin' ? 'o_tulumba' : 'o_bargain');
  const cards = rng.shuffle([...deckCards(s, deck)]).slice(0, 3).map((c) => c.id);
  const names = shiftNames(s, p);
  names.boss = boss;
  s.shift = {
    kind, track: g.trade?.id ?? kind, decks: [deck], cards, step: 0, score: 0, ok: 0, perf: 0, earned: 0, names, notes: [],
    tier: Math.round(clamp(25 + (kind === 'yangin' ? g.fires * 3 + p.ext.fitness / 4 : (g.trade?.skill ?? 0) / 2))),
    camp: { id: `${kind}${s.year}`, name: kind === 'yangin' ? 'Yangın var!' : 'A day in the bazaar', where: g.hood, days: 1, kind, won: true, role: 'soldier', how: 'volunteer', valour: 0, plunder: 0, ransom: 0 },
  };
  return kind === 'yangin' ? 'YANGIN' : 'PAZAR';
}
function finishWorkShift(s: GameState, p: Person, sh: ActiveShift): string {
  const g = OS(s);
  const camp = sh.camp!;
  if (camp.fell || p.stats.health <= 0) {
    if (survivesAll(s, p)) p.stats.health = Math.max(15, p.stats.health);
    else { playerDies(s, 'Killed fighting a fire'); return 'A burning beam came down.'; }
  }
  if (sh.kind === 'yangin') {
    g.fires += 1; p.flags.otFires = g.fires;
    g.standing = clamp(g.standing + Math.min(4, camp.valour));
    const tip = Math.round(P$(s, 0.5) * (1 + camp.valour / 2));
    pay(s, p, tip, 'Work', 'What the householders paid the brigade');
    return `The fire is out. ${camp.valour >= 3 ? 'The whole mahalle is talking about your brigade.' : 'Your shoulders ache.'} ${money(s, tip)} from grateful householders.`;
  }
  if (g.trade) g.trade.skill = Math.min(100, g.trade.skill + 1 + camp.valour);
  const profit = Math.round(P$(s, g.trade?.id === 'sarraf' ? 6 : 2) * (0.5 + camp.valour / 2));
  pay(s, p, profit, 'Work', 'Profit on the deal');
  return `${camp.valour >= 3 ? 'A fine piece of business.' : 'An ordinary day.'} ${money(s, profit)} profit.`;
}
SHIFT_HOOKS.yangin = finishWorkShift;
SHIFT_HOOKS.pazar = finishWorkShift;

// ------------------------------------------------------------ war (played as situations)
function startCampaign(s: GameState, p: Person): string {
  const g = OS(s);
  const rng = R(s);
  const w = warFor(s)!;
  use(s, 'o_campaign');
  const pick = (deck: string, taken: string[]) => { const pool = deckCards(s, deck).filter((c) => !taken.includes(c.id)); return pool.length ? rng.pick(pool).id : undefined; };
  const decks = ['ot_march', 'ot_battle', 'ot_named', 'ot_after'];
  const cards: string[] = [];
  for (const d of decks) { const id = d === 'ot_named' ? `ot_named.${w.card}` : pick(d, cards); if (id) cards.push(id); }
  const names = shiftNames(s, p);
  names.boss = w.id === 'plevna' ? 'Osman Pasha' : w.id === 'gallipoli' ? 'the lieutenant colonel' : 'the company commander';
  s.shift = {
    kind: 'asker', track: careerRank(g)?.id ?? 'nefer', decks, cards, step: 0, score: 0, ok: 0, perf: 0, earned: 0, names, notes: [],
    tier: Math.round(clamp(25 + g.campaigns * 4 + (p.skills.arms ?? 0) / 2 + (g.career?.rank ?? 0) * 5)),
    camp: { id: `${w.id}${s.year}`, name: w.name, where: w.where, days: 0, kind: 'soldier', won: w.won, role: 'soldier', how: 'levy', valour: 0, plunder: 0, ransom: 0 },
  };
  return 'ASKER';
}
function finishCampaign(s: GameState, p: Person, sh: ActiveShift): string {
  const camp = sh.camp!;
  const g = OS(s);
  const rng = R(s);
  const w = warFor(s);
  const deadly = w?.deadly ?? 1;
  if (camp.fell || p.stats.health <= 0 || (rng.chance(0.035 * deadly) && !survivesAll(s, p))) {
    if (survivesAll(s, p)) p.stats.health = Math.max(15, p.stats.health);
    else { playerDies(s, rng.chance(0.4) ? 'Typhus, in the army' : `Killed in action at ${camp.where}`); return 'The news came to your family months later.'; }
  }
  g.campaigns += 1;
  p.flags.otCampaigns = (p.flags.otCampaigns ?? 0) + 1;
  if (w?.id === 'plevna') p.flags.otPlevna = 1;
  if (w?.id === 'gallipoli') p.flags.otGallipoli = 1;
  if (w?.id === 'sakarya' && s.year === 1921) p.flags.otSakarya = 1;
  const lines: string[] = [];
  if (camp.valour >= 4 && rng.chance(0.15)) { p.flags.otMedal = 1; ext(p, 'fame', 6); g.standing = clamp(g.standing + 8); lines.push('You have been awarded the Medal of Distinction.'); }
  p.skills.arms = Math.min(100, (p.skills.arms ?? 0) + 3);
  g.standing = clamp(g.standing + Math.min(6, camp.valour * 2));
  const next = OT_TRACKS.army[(g.career?.rank ?? 0) + 1];
  if (g.career?.track === 'army' && next && g.career.rank < 2 && g.standing >= next.standing && rng.chance(0.3 + camp.valour * 0.08)) {
    g.career.rank += 1; g.career.since = s.year; p.trade = occupation(s, p);
    lines.push(`You have been made ${next.title.toLowerCase()}.`);
  }
  log(s, `I came back from ${camp.where}.`, camp.won ? 'good' : 'neutral');
  return ['You came back.', ...lines].join(' ');
}
SHIFT_HOOKS.asker = finishCampaign;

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
export function otYear(s: GameState): string[] {
  const p = player(s);
  if (!p.alive) return [];
  const g = OS(s);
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
    if (was === 'harbiye') { g.career = { track: 'army', rank: 3, since: s.year }; p.flags.otServed = 1; news(s, 'You have graduated from the War College. Lieutenant.', 'big'); }
    else { g.degree = true; p.flags.otDoctor = 1; news(s, 'You have your diploma from the Imperial School of Medicine.', 'big'); }
    p.trade = occupation(s, p);
  }
  if (g.career?.track === 'army' && g.career.until && s.year >= g.career.until && g.career.rank < 3 && !warFor(s)) {
    delete g.career; if (g.oldTrade) { g.trade = g.oldTrade; delete g.oldTrade; } p.trade = occupation(s, p);
    news(s, 'Your years of service are done. You have gone home.', 'neutral');
  }
  // conscription
  const age = ageOf(s, p);
  const w = warFor(s);
  if (hist(s) && man(p) && !g.career && !studying(s) && !abroad(g) && servesBefore1909(s, g) && s.year < 1923) {
    const fresh = age === 20 && rng.chance(0.25);
    const war = !!w && w.id !== 'sakarya' && w.id !== 'dumlupinar' && age >= 20 && age <= 45 && rng.chance(0.35);
    if (fresh || war) {
      g.oldTrade = g.trade; delete g.trade;
      g.career = { track: 'army', rank: 0, since: s.year, until: s.year + (war ? 2 : 4) }; p.flags.otServed = 1; p.trade = occupation(s, p);
      news(s, war ? 'The call-up has come for your age class. You report to the barracks at Selimiye.' : 'The conscription lottery drew your name: four years in the army.', 'big');
    }
  }
  // the wooden city burns
  if (g.house === 'wood' && !abroad(g) && rng.chance(0.025)) { delete g.house; stat(p, 'happiness', -10); news(s, 'Yangın var! The fire came down your street in the night. The house is gone; you got out with the bedding and the Qur’an box, or the icons, or the candlesticks.', 'bad'); }
  if (rng.chance(0.04)) { g.hard = 1; news(s, rng.pick(['Cholera in the city: the ferries are empty and the cemeteries full.', 'A hard winter: snow on the domes and the Golden Horn frozen at the edges.', 'Bread has doubled in price.']), 'bad'); }
  if (g.history === 'alternate') rollAlt(s);
  people(s, p);
  if (!p.alive) return g.news;
  chronicle(s, p);
  if (!p.alive) return g.news;
  if (ageOf(s, p) === 6 || ageOf(s, p) === 12) p.trade = occupation(s, p);
  if (g.trade?.id === 'sarraf' && g.trade.skill >= 80) p.flags.otSarraf = 1;
  rollEraEvents(s);
  checkAchievements(s);
  return g.news;
}

function yearMoney(s: GameState, p: Person): string {
  const g = OS(s);
  const rng = R(s);
  const h = head(s, p);
  const hh = household(s, h).reduce((n, x) => n + (ageOf(s, x) < 12 ? 0.4 : 1), 0);
  const notes: string[] = [];
  const pl = hist(s) ? priceLevel(s.year) : 1;
  const wl = wageLevel(s);
  const lean = hard(s) ? 0.7 : 1;
  let income = 0;
  if (g.trade && !studying(s) && ageOf(s, p) >= 12 && !(g.career && g.career.track !== 'meclis')) {
    const t = OT_TRADE_BY_ID[g.trade.id]!;
    const earn = Math.round(LIRA(t.pay * (0.55 + g.trade.skill / 120) * (useCount(s, 'o_work') ? 1.2 : 1)) * (abroad(g) ? 1 : wl) * lean);
    pay(s, h, earn, 'Work', `A year as a ${t.name.toLowerCase()}`); income += earn;
    g.trade.skill = Math.min(100, g.trade.skill + 1);
  }
  const r = careerRank(g);
  if (r) { const earn = Math.round(LIRA(r.pay) * (hist(s) && s.year >= 1914 && s.year <= 1922 ? wl * 0.6 : wl) * (hist(s) && s.year >= 1875 && s.year <= 1878 && g.career!.track !== 'meclis' ? 0.6 : 1)); pay(s, h, earn, 'Work', `As ${rankTitle(s, r)}`); income += earn; }
  else if (!g.trade && !studying(s) && ageOf(s, p) >= 16 && g.cls !== 'grandee') { const earn = Math.round(LIRA(rng.int(12, 18)) * wl * lean); pay(s, h, earn, 'Work', 'Day labour'); income += earn; }
  if (g.cls === 'grandee') { const r2 = Math.round(LIRA(rng.int(250, 350)) * wl); pay(s, h, r2, 'Property', 'Rents, tax farms and the family’s endowments'); income += r2; }
  const sp = person(s, h.spouseId);
  if (sp?.alive && ageOf(s, sp) >= 16 && ageOf(s, sp) <= 60 && g.cls !== 'grandee') {
    const [lo, hi] = man(sp) ? ({ porter: [16, 20], artisan: [22, 28], merchant: [45, 65], official: [30, 40] } as Record<string, [number, number]>)[g.cls] ?? [18, 24] : [5, 10];
    const add = Math.round(LIRA(rng.int(lo, hi)) * (abroad(g) ? 3 : wl)); pay(s, h, add, 'Work', `${sp.first}’s ${man(sp) ? 'earnings' : 'needlework and embroidery'}`); income += add;
  }
  const kids = household(s, h).filter((x) => x !== p && ageOf(s, x) >= 12 && ageOf(s, x) < 16).length;
  if (kids && g.cls !== 'grandee') { const m = Math.round(LIRA(3) * wl * kids); pay(s, h, m, 'Work', 'The older children’s earnings'); income += m; }
  const bedel = hist(s) && !muslim(g) && man(h) && s.year >= 1856 && s.year < 1909 && !abroad(g) ? 1 : 0;
  const living = Math.round(LIRA((2 + hh * KEEP_ADULT) * (abroad(g) ? 3.5 : 1) - (g.house ? 2 : 0) + bedel + (g.cls === 'grandee' ? 180 : 0)) * (abroad(g) ? 1 : pl));
  pay(s, h, -living, 'Living', `Bread, oil, charcoal, rent and the doctor for ${s.year}${bedel ? ', and the bedel' : ''}`);
  if (hard(s)) notes.push('A hard year.');
  if (h.cash < 0) {
    notes.push('We borrowed from the moneylender.');
    if (h.cash < -LIRA(20) * pl && g.house) { const sale = Math.round(LIRA(g.house === 'stone' ? HOUSE_STONE : HOUSE_WOOD) * pl * 0.7); delete g.house; pay(s, h, sale, 'Property', 'The house, sold to pay debts'); notes.push('We had to sell the house.'); }
  }
  for (const t of notes) log(s, t, 'neutral');
  return [`${s.year}: ${money(s, income)} came in; the household cost ${money(s, living)}.`, ...notes].join(' ');
}

function people(s: GameState, p: Person): void {
  const g = OS(s);
  const rng = R(s);
  const plague = !hist(s) ? 1 : [1865, 1893, 1912].includes(s.year) ? 1.4 : s.year >= 1916 && s.year <= 1918 ? 1.5 : 1;
  for (const o of Object.values(s.people)) {
    if (!o.alive || o.id === p.id || o.country !== OT_C) continue;
    const a = ageOf(s, o);
    const q = (a < 1 ? 0.14 : a < 5 ? 0.028 : a < 15 ? 0.005 : 0.0075 * Math.exp(0.06 * (a - 20))) * plague;
    const fam = p.rels[o.id] && ['parent', 'child', 'spouse', 'sibling'].includes(p.rels[o.id]!.kind);
    if (rng.chance(Math.min(0.6, q)) && !(fam && cheatOn(s, 'protectFamily'))) {
      o.alive = false; o.deathYear = s.year;
      o.deathCause = plague > 1 ? (s.year >= 1916 ? rng.pick(['Typhus', 'Influenza', 'Hunger']) : 'Cholera') : a < 5 ? rng.pick(['Smallpox', 'Measles', 'Diphtheria']) : a > 65 ? 'Old age' : rng.pick(['Tuberculosis', 'Tuberculosis', 'Typhoid', 'Malaria', 'A stroke', 'Childbirth']);
      if (o.deathCause === 'Childbirth' && o.gender !== 'female') o.deathCause = 'A stroke';
      if (p.rels[o.id]) news(s, `${fullName(o)} died (${o.deathCause.toLowerCase()}).`, fam ? 'bad' : 'neutral');
      if (fam) stat(p, 'happiness', -12);
      if (fam && p.parents.includes(o.id) && o.cash > 0) { pay(s, p, o.cash, 'Inheritance', `From ${fullName(o)}`); o.cash = 0; }
    }
  }
  const sp = person(s, p.spouseId);
  const mother = p.gender === 'female' ? p : sp?.gender === 'female' ? sp : undefined;
  const father = mother === p ? sp : p;
  if (sp?.alive && mother && father && ageOf(s, mother) >= 16 && ageOf(s, mother) <= 42 && rng.chance(0.24)) {
    const kid = birth(s, { birthYear: s.year, parents: [father, mother], hood: g.hood, last: father.last, millet: g.millet });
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
  const q = (age < 1 ? 0.1 : age < 5 ? 0.022 : age < 15 ? 0.004 : 0.0065 * Math.exp(0.06 * (age - 20))) * clamp(Math.exp((60 - p.stats.health) / 25), 0.4, 6) * Math.min(plague, 1.4);
  if (!survivesAll(s, p) && (p.stats.health <= 0 || rng.chance(Math.min(0.6, q)))) { playerDies(s, plague > 1 ? (s.year >= 1916 ? 'Typhus' : 'Cholera') : age > 65 ? 'Old age' : rng.pick(['Tuberculosis', 'Typhoid', 'Malaria', 'A stroke'])); return; }
  if (survivesAll(s, p) && p.stats.health <= 0) p.stats.health = 1;
}

function chronicle(s: GameState, p: Person): void {
  const g = OS(s);
  if (!hist(s)) return;
  const rng = R(s);
  for (const c of OT_CHRONICLE) {
    if (c.y !== s.year || g.seen.includes(c.id)) continue;
    g.seen.push(c.id);
    news(s, c.text, c.tone);
    if (abroad(g) && c.fx !== 'republic') continue;
    switch (c.fx) {
      case 'fire': if (g.house === 'wood' && rng.chance(0.25)) { delete g.house; stat(p, 'happiness', -10); news(s, 'Your house was among those that burned.', 'bad'); } break;
      case 'bankrupt': g.hard = Math.max(g.hard ?? 0, 2); break;
      case 'famine': g.hard = Math.max(g.hard ?? 0, 3); break;
      case 'occupation': if (muslim(g)) stat(p, 'happiness', -6); break;
      case 'hurriyet': stat(p, 'happiness', 6); break;
      case 'massacre1896':
        if (g.millet === 'armenian') {
          stat(p, 'happiness', -18);
          if (!survivesAll(s, p) && rng.chance(0.05)) { playerDies(s, 'Killed in the massacre of 1896'); return; }
          const kin = [...p.parents, ...p.children, p.spouseId].map((id) => person(s, id)).filter((x): x is Person => !!x && x.alive && man(x) && ageOf(s, x) >= 16);
          if (kin.length && rng.chance(0.3) && !cheatOn(s, 'protectFamily')) { const o = rng.pick(kin); o.alive = false; o.deathYear = s.year; o.deathCause = 'Killed in the massacre of 1896'; news(s, `${o.first} was caught in the street by the mob and killed.`, 'bad'); }
          else news(s, 'Your Turkish neighbour hid your family in his cellar for two days.', 'neutral');
        }
        break;
      case 'genocide':
        if (g.millet === 'armenian') {
          stat(p, 'happiness', -25);
          if (man(p) && (g.standing >= 45 || g.degree || g.career?.track === 'meclis')) {
            if (!survivesAll(s, p)) { playerDies(s, 'Deported from Istanbul on April 24th, 1915, and murdered'); return; }
            news(s, 'You were arrested on the night of April 24th with the others. A friend at the Porte had you released at Çankırı. Most of the others were murdered on the road.', 'bad');
          } else if (g.career?.track === 'army') {
            if (!survivesAll(s, p) && rng.chance(0.7)) { playerDies(s, 'Killed in a labour battalion in 1915'); return; }
            news(s, 'Armenian soldiers were disarmed and put into labour battalions; most of the men in yours were taken away and shot. You escaped.', 'bad');
          } else news(s, 'Most Armenians in Istanbul were not deported, as those in the provinces were. Your relatives in Sivas and Erzurum have not written since spring, and will not write again.', 'bad');
        }
        break;
      case 'republic':
        if (g.millet === 'greek') news(s, 'As Greeks of Istanbul, your family is exempt from the exchange. Your cousins in Cappadocia must leave for Greece.', 'neutral');
        if (g.career?.track === 'army' && g.nationalist) p.flags.otNationalist = 1;
        break;
      case 'varlik': if (!muslim(g) && purse(s, p) > LIRA(100) * priceLevel(s.year)) { const tax = Math.round(purse(s, p) * 0.6); spend(s, p, tax, 'The Capital Tax'); news(s, `Your assessment was ${money(s, tax)}. You paid it by selling almost everything.`, 'bad'); } else if (purse(s, p) > LIRA(300) * priceLevel(s.year)) { const tax = Math.round(purse(s, p) * 0.1); spend(s, p, tax, 'The Capital Tax'); } break;
      case 'pogrom': if (g.millet === 'greek') { const lost = Math.round(Math.max(0, purse(s, p)) * 0.4); spend(s, p, lost, 'Lost in the riots'); stat(p, 'happiness', -20); if (g.trade) g.trade.skill = Math.max(10, g.trade.skill - 20); news(s, 'Your shop was smashed and looted, and the church where you were married was burned.', 'bad'); } else if (!muslim(g)) stat(p, 'happiness', -8); break;
      default: break;
    }
  }
}

function rollAlt(s: GameState): void {
  const g = OS(s);
  const rng = R(s);
  g.altWar ??= {};
  if (rng.chance(0.06)) g.altWar[s.year] = rng.pick(['Russia', 'Persia', 'a rebellion in the Balkans', 'Egypt']);
  for (const k of Object.keys(g.altWar)) if (Number(k) < s.year - 3) delete g.altWar[Number(k)];
}

/** Plain numbers for the screen. */
export function otView(s: GameState) {
  const g = OS(s);
  const p = player(s);
  const w = warFor(s);
  const r = careerRank(g);
  return {
    year: yearLabel(s.year), ruler: rulerOf(s.year), cls: OT_CLASS_NAME[g.cls], millet: OT_MILLET_NAME[g.millet], hood: g.hood, place: g.place,
    house: g.house, degree: !!g.degree, studying: g.studyUntil, studyFor: g.studyFor,
    standing: Math.round(g.standing), trade: g.trade ? { ...g.trade, name: OT_TRADE_BY_ID[g.trade.id]!.name } : undefined,
    career: r ? rankTitle(s, r) : undefined, war: w ? { name: w.name, where: w.where } : undefined, hard: hard(s), vote: !canVote(s, p), election: isElection(s),
    campaigns: g.campaigns, fires: g.fires, news: g.news, purse: purse(s, p),
  };
}

export function otHeir(s: GameState, h: Person): void {
  const g = OS(s);
  delete g.career; delete g.studyUntil; delete g.studyFor; delete g.oldTrade; delete g.nationalist;
  if (g.trade && OT_TRADE_BY_ID[g.trade.id]!.who === 'men' && !man(h)) delete g.trade;
  if (g.trade && OT_TRADE_BY_ID[g.trade.id]!.who === 'women' && man(h)) delete g.trade;
  if (g.trade && OT_TRADE_BY_ID[g.trade.id]!.degree) delete g.trade;
  delete g.degree;
  g.campaigns = 0; g.fires = 0; g.votes = 0;
  g.standing = Math.round(g.standing * 0.7);
  h.trade = occupation(s, h);
}
ERA_HOOKS.otHeir = otHeir;
