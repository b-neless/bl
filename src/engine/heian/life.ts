// Heian-kyō: a life from AD 990, lived a year at a time, from the reign of the boy
// emperor Ichijō through the age of Michinaga, the salons of the empresses, the wars
// in the north and the Latter Day of the Law, to the retired emperors. Compete in
// poetry contests and play kemari (both played as situations); go to war with the
// Minamoto (played as situations); climb the court ranks from the Sixth to Minister of
// the Right, or seek a provincial governorship at the Spring Appointments. The rules of
// the time apply: rank is birth — a family of the middle rank rarely rises above the
// Fourth; only men hold office, though the ladies-in-waiting write the books everyone
// reads; and the yin-yang masters close a direction every year. Deterministic: R(s) only.
import type { GameState, Person, Gender, ActiveShift } from '../types.js';
import type { HnState } from './hntypes.js';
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
  KK, HN_START, HN_C, SAKYO, UKYO, PROVINCE, ESTATE, HN_CLASS_NAME, HN_FAITH_NAME, rulerOf, HN_CHRONICLE, hnWarIn,
  HN_TRADES, HN_TRADE_BY_ID, HN_TRACKS, priceLevel, KEEP_ADULT,
  type HnClass, type HnFaith, type HnWar, type HnRank,
} from '../../content/heian.js';

export function HNS(s: GameState): HnState { if (!s.heian) throw new Error('Not a Heian game'); return s.heian; }
export const yearLabel = (y: number): string => `AD ${y}`;
const man = (p: Person) => p.gender === 'male';
const hist = (s: GameState) => HNS(s).history === 'historical';
export function careerRank(g: HnState): HnRank | undefined { return g.career ? HN_TRACKS[g.career.track][g.career.rank] : undefined; }
const inCapital = (g: HnState) => g.place === SAKYO || g.place === UKYO;
const noble = (g: HnState) => g.cls === 'kuge';
const gentle = (g: HnState) => g.cls === 'kuge' || g.cls === 'zuryo';
const PLACES = [SAKYO, UKYO, ESTATE, PROVINCE];

const NAMES: Record<'noble' | 'common', { m: readonly string[]; f: readonly string[] }> = {
  noble: { m: ['Michitsuna', 'Kintō', 'Yukinari', 'Tadanobu', 'Takaie', 'Sanesuke', 'Toshikata', 'Norimichi', 'Yorimune', 'Akimitsu'], f: ['Ukon', 'Saishō', 'Kodayū', 'Izumi', 'Akazome', 'Ise no Tayū', 'Koshikibu', 'Ben', 'Dainagon', 'Chūjō'] },
  common: { m: ['Tarō', 'Jirō', 'Hachirō', 'Matarō', 'Tōji', 'Kiyomaro', 'Yasumaro', 'Hiromaro', 'Inukai', 'Torimaro'], f: ['Tojime', 'Hime', 'Agame', 'Otome', 'Kome', 'Tamame', 'Iratsume', 'Kusame'] },
};
const SURNAMES: Record<HnClass, readonly string[]> = {
  kuge: ['Fujiwara', 'Fujiwara', 'Fujiwara', 'Minamoto', 'Fujiwara'],
  zuryo: ['Kiyohara', 'Ōe', 'Tachibana', 'Fujiwara', 'Sugawara', 'Takashina'],
  bushi: ['Minamoto', 'Taira', 'Fujiwara', 'Kiyohara', 'Ōba'],
  artisan: ['of the dyers’ street', 'of the lacquerers by the East Market', 'of the Shichijō paper-workers'],
  farmer: ['of the estate at Uji', 'of the estate in Yamashiro', 'of the paddies by the Katsura river'],
};
const pool = (cls: HnClass) => (gentle({ cls } as HnState) ? NAMES.noble : NAMES.common);
function birth(s: GameState, o: { birthYear: number; gender?: Gender; parents?: Person[]; place: string; first?: string; last?: string; cls: HnClass }): Person {
  const x = makePerson(s, { birthYear: o.birthYear, country: HN_C, city: o.place, wealthClass: 1, ...(o.parents ? { parents: o.parents } : {}), ...(o.gender ? { gender: o.gender } : {}), ...(o.first ? { first: o.first } : {}) });
  if (!o.first) {
    const taken = takenNames(s, o.parents ?? []);
    const base = x.gender === 'male' ? pool(o.cls).m : pool(o.cls).f;
    const free = base.filter((n) => !taken.has(n));
    x.first = R(s).pick(free.length ? free : base);
  }
  x.last = o.last ?? R(s).pick(SURNAMES[o.cls]);
  if (gentle({ cls: o.cls } as HnState) || o.cls === 'bushi') x.flags.sf = 1;
  if (!o.parents?.length) { const rng = R(s); x.look.skin = rng.int(0, 2); x.look.hairColor = 0; x.look.eyes = 0; }
  return x;
}
function distinct(s: GameState, x: Person, me: Person, cls: HnClass): void {
  if (x.first !== me.first) return;
  x.first = R(s).pick((x.gender === 'male' ? pool(cls).m : pool(cls).f).filter((n) => n !== me.first));
}

// ------------------------------------------------------------ a new life
export interface HnStart { seed?: number; first?: string; gender?: Gender; cls?: HnClass; faith?: HnFaith; start?: 'born' | 'youth' | 'adult'; history?: 'historical' | 'alternate' }
const START: Record<HnClass, { cash: number; standing: number; trade?: string; womanTrade?: string; father: string; mother: string; place: string; faith: HnFaith }> = {
  kuge: { cash: 300, standing: 45, father: 'A Middle Counsellor of the Fourth Rank', mother: 'A lady of the Fujiwara, in her own wing of the mansion', place: SAKYO, faith: 'tendai' },
  zuryo: { cash: 60, standing: 25, womanTrade: 'nyobo', father: 'A scholar of the Fifth Rank, waiting for a governorship', mother: 'A poet, who once served at court', place: SAKYO, faith: 'tendai' },
  bushi: { cash: 30, standing: 15, trade: 'retainer', womanTrade: 'paper', father: 'A mounted warrior in the service of the Minamoto', mother: 'Keeps the household and the horses', place: PROVINCE, faith: 'kami' },
  artisan: { cash: 8, standing: 5, trade: 'lacquer', womanTrade: 'dyer', father: 'Lacquerer', mother: 'Dyer', place: UKYO, faith: 'pureland' },
  farmer: { cash: 3, standing: 0, trade: 'farmer', womanTrade: 'farmer', father: 'Rice farmer on the estate', mother: 'Rice farmer, and silk-worms', place: ESTATE, faith: 'kami' },
};

export function newHnGame(o: HnStart = {}): GameState {
  const seed = (o.seed ?? Math.floor(Math.random() * 2 ** 31)) >>> 0;
  const s = emptyState(seed, HN_START);
  s.era = 'heian';
  const rng = R(s);
  const cls: HnClass = o.cls ?? 'zuryo';
  const st = START[cls];
  const faith: HnFaith = o.faith ?? st.faith;
  const place = st.place;
  const myAge = o.start === 'born' ? 0 : o.start === 'adult' ? 20 : 16;
  const fam = rng.pick(SURNAMES[cls]);
  const father = birth(s, { birthYear: HN_START - myAge - rng.int(20, 34), gender: 'male', place, last: fam, cls });
  const mother = birth(s, { birthYear: HN_START - myAge - rng.int(16, 26), gender: 'female', place, last: fam, cls });
  relate(s, father, mother, 'spouse', 'spouse', rng.int(40, 75)); father.spouseId = mother.id; mother.spouseId = father.id;
  const me = birth(s, { birthYear: HN_START - myAge, parents: [father, mother], place, last: fam, cls, ...(o.gender ? { gender: o.gender } : {}), ...(o.first ? { first: o.first } : {}) });
  s.playerId = me.id; me.wasPlayer = true; me.sig = true;
  relate(s, me, father, 'parent', 'child', 70, 80);
  relate(s, me, mother, 'parent', 'child', 80, 85);
  for (let i = 0; i < rng.int(1, 4); i++) {
    const sb = birth(s, { birthYear: Math.max(mother.birthYear + 15, HN_START - rng.int(Math.max(0, myAge - 8), myAge + 8)), parents: [father, mother], place, last: fam, cls });
    if (ageOf(s, sb) < 0) continue;
    relate(s, me, sb, 'sibling', 'sibling', rng.int(45, 80)); sb.sig = true; sb.flags.keep = 1;
  }
  for (const x of [father, mother]) { x.sig = true; x.flags.keep = 1; }
  father.trade = st.father; mother.trade = st.mother;
  const patron = birth(s, { birthYear: HN_START - rng.int(36, 55), gender: 'male', place: SAKYO, cls: cls === 'bushi' ? 'bushi' : 'kuge' });
  patron.trade = cls === 'bushi' ? 'Your lord, a Minamoto of the Fourth Rank' : cls === 'farmer' ? 'The estate’s proprietor, a great noble you have never seen' : cls === 'artisan' ? 'A noble who orders your work' : 'A great noble of the Fujiwara, your family’s patron';
  distinct(s, patron, me, cls);
  patron.sig = true; patron.flags.keep = 1; patron.cash = KK(2000);
  relate(s, me, patron, 'boss', 'coworker', 40, 35);
  for (let i = 0; i < 5; i++) {
    const n = birth(s, { birthYear: HN_START - myAge - rng.int(-4, 10), place, cls: cls === 'kuge' ? 'zuryo' : cls });
    distinct(s, n, me, cls);
    n.trade = ageOf(s, n) < 12 ? 'Child' : gentle(HNS0(cls)) ? rng.pick(['A courtier of the Sixth Rank', 'A lady-in-waiting', 'A scholar', 'A copyist']) : cls === 'bushi' ? rng.pick(['Mounted warrior', 'Retainer', 'Horse-breeder']) : rng.pick(['Rice farmer', 'Carpenter', 'Dyer', 'Ox-cart driver']);
    n.sig = true; n.flags.keep = 1;
    if (myAge >= 6) relate(s, me, n, 'friend', 'friend', rng.int(35, 65));
  }
  const adult = myAge >= 14;
  const tradeId = !adult ? undefined : man(me) ? st.trade : st.womanTrade;
  s.heian = {
    cls, faith, history: o.history ?? 'historical', place, standing: st.standing, poems: 0, kemari: 0, battles: 0, seen: [], news: [],
    ...(tradeId ? { trade: { id: tradeId, skill: 30, since: HN_START } } : {}),
    ...(gentle({ cls } as HnState) && myAge >= 10 ? { letters: true } : {}),
    ...(gentle({ cls } as HnState) && man(me) && myAge >= 15 ? { career: { track: 'court' as const, rank: cls === 'kuge' ? 1 : 0, since: HN_START } } : {}),
  };
  rollTaboo(s);
  if (myAge >= 16) me.cash = KK(st.cash); else father.cash = KK(st.cash);
  me.trade = occupation(s, me);
  log(s, `I was ${myAge ? `born ${myAge} years ago` : 'born'} ${place === PROVINCE ? 'in a warrior’s house behind a palisade, in the east, far from the capital' : place === ESTATE ? 'in a farmhouse on a noble’s estate, a day’s walk from the capital' : place === UKYO ? 'in the Right Capital, the poorer half of the city' : 'in a mansion in the Left Capital, with a garden and a pond'}. ${HN_CLASS_NAME[cls]}.`, 'big');
  if (myAge > 0) log(s, `It is ${yearLabel(s.year)}, in the reign of the Emperor Ichijō. I am ${fullName(me)}, ${myAge} years old.`, 'neutral');
  chronicle(s, me);
  snapshot(s, 'year', `Start · ${yearLabel(s.year)}`);
  return s;
}
function HNS0(cls: HnClass): HnState { return { cls } as HnState; }

// ------------------------------------------------------------ helpers
function household(s: GameState, p: Person): Person[] {
  const out = [p];
  const sp = person(s, p.spouseId);
  if (sp?.alive) out.push(sp);
  for (const id of p.children) { const c = person(s, id); if (c?.alive && ageOf(s, c) < 15) out.push(c); }
  for (const id of p.parents) { const c = person(s, id); if (c?.alive && ageOf(s, c) >= 55) out.push(c); }
  return out;
}
function supported(s: GameState, p: Person): boolean { return ageOf(s, p) < 15 && p.parents.some((id) => person(s, id)?.alive); }
function head(s: GameState, p: Person): Person { if (!supported(s, p)) return p; return p.parents.map((id) => person(s, id)).find((x) => x?.alive) ?? p; }
function spend(s: GameState, p: Person, f: number, what: string): void { const h = head(s, p); if (h === p) pay(s, p, -f, 'Living', what); else h.cash -= f; }
function purse(s: GameState, p: Person): number { return head(s, p).cash; }
function news(s: GameState, t: string, tone: 'good' | 'bad' | 'neutral' | 'big' = 'neutral'): void { log(s, t, tone); HNS(s).news.push(t); }
const P$ = (s: GameState, n: number) => Math.round(KK(n) * (hist(s) ? priceLevel(s.year) : 1));
const studying = (s: GameState) => (HNS(s).studyUntil ?? 0) > s.year;
const governing = (s: GameState) => (HNS(s).governorUntil ?? 0) > s.year;
function rollTaboo(s: GameState): void { const g = HNS(s); g.taboo = R(s).pick(PLACES.filter((x) => x !== g.place)); }
export function placeName(_s: GameState, g: HnState): string { return g.place; }
export function occupation(s: GameState, p: Person): string {
  const g = HNS(s);
  const age = ageOf(s, p);
  if (age < 5) return 'Child';
  if (g.tonsure) return man(p) ? 'A lay monk, retired from the world' : 'A nun, retired from the world';
  if (studying(s)) return man(p) ? 'Studying the Chinese classics' : 'Learning the poems and the brush';
  if (age < 12) return g.place === ESTATE ? 'Scaring birds off the paddies' : 'Child';
  const r = careerRank(g);
  if (governing(s)) return `Governor of a province, until ${yearLabel(g.governorUntil!)}`;
  if (r) return r.title;
  if (g.trade) return HN_TRADE_BY_ID[g.trade.id]!.name;
  if (noble(g)) return man(p) ? 'A young noble without office' : 'A lady of a great house, behind her screens';
  return man(p) ? 'Labourer' : 'Keeping the house';
}
export function warFor(s: GameState, y = s.year): HnWar | undefined {
  const g = HNS(s);
  if (g.history === 'historical') return hnWarIn(y);
  const c = g.altWar?.[y];
  return c ? { id: `alt${y}`, from: y, to: y, name: `War with ${c}`, where: c, card: 'alt', won: true } : undefined;
}
const hard = (s: GameState) => (HNS(s).hard ?? 0) > 0;

// ------------------------------------------------------------ actions
export interface HnAction { id: string; label: string; group: string; locked?: string; hint?: string }
export function hnActions(s: GameState, p: Person): HnAction[] {
  const out: HnAction[] = [];
  const add = (id: string, label: string, group: string, locked?: string, hint?: string) => out.push({ id, label, group, ...(locked ? { locked } : {}), ...(hint ? { hint } : {}) });
  if (!p.alive) return out;
  const g = HNS(s);
  const age = ageOf(s, p);
  const y = s.year;
  if (s.shift?.kind === 'utaawase' || s.shift?.kind === 'kemari' || s.shift?.kind === 'yumiya') { add('hn_continue', s.shift.kind === 'utaawase' ? 'Back to the contest' : s.shift.kind === 'kemari' ? 'Back to the game' : 'Back to the war', 'Now'); return out; }
  const once = (k: string, n = 1) => (useCount(s, k) >= n ? 'Done this year.' : undefined);
  const cash = purse(s, p);
  const W = 'Work';
  if (age < 5) add('hn_play', 'Play with shells and dolls', W, once('hn_play', 2));
  else if (age < 12 && !studying(s)) {
    add('hn_play2', g.place === ESTATE ? 'Catch dragonflies by the paddies' : 'Watch the festival processions', W, once('hn_play2'));
    if (!g.letters) add('hn_letters', man(p) ? `Study the Chinese classics (${money(s, P$(s, 2))})` : `Learn kana, the poems and the brush (${money(s, P$(s, 2))})`, W, !gentle(g) && g.cls !== 'bushi' ? 'Letters are for the families of rank.' : cash < P$(s, 2) ? `A tutor costs ${money(s, P$(s, 2))}.` : undefined, man(p) ? 'The Analects, the histories, and Chinese poems by heart.' : 'The Kokinshū by heart, and a hand that will be judged by every man who sees your letters.');
  }
  if (studying(s)) add('hn_study', 'Practise the brush', W, once('hn_study'), `Until ${yearLabel(g.studyUntil!)}.`);
  else if (age >= 12 && !g.tonsure) {
    const r = careerRank(g);
    if (g.trade && !r) {
      const t = HN_TRADE_BY_ID[g.trade.id]!;
      add('hn_work', `Work every hour as a ${t.name.toLowerCase()} (skill ${Math.round(g.trade.skill)})`, W, once('hn_work'), 'More rice and skill, at a cost to your health.');
      add('hn_quit', 'Give up your work', W);
    } else if (!r) {
      for (const t of HN_TRADES) {
        const lock = t.capital && !inCapital(g) ? 'Only in the capital.' : t.country && inCapital(g) ? 'Only out on an estate.' : t.who === 'men' && !man(p) ? 'Men’s work.' : t.who === 'women' && man(p) ? 'Women’s work.'
          : t.cls && !t.cls.includes(g.cls) ? 'Not for your family.' : t.letters && !g.letters ? 'You need your letters.' : t.min && p.stats.smarts < t.min ? `Needs smarts ${t.min}.` : undefined;
        add(`hn_trade:${t.id}`, `Take up work: ${t.name.toLowerCase()}`, 'Find work', lock, t.desc);
      }
    }
  }
  // --- the court
  const CT = 'The court';
  if (age >= 14 && !g.tonsure) {
    if (gentle(g) && inCapital(g)) add('hn_poetry', 'Compete in a poetry contest', CT, once('hn_poetry') ?? (!g.letters ? 'You need your letters.' : undefined), `Poems judged: ${g.poems}. Left against right, a topic — the moon, the cuckoo, love unrevealed — and a judge.`);
    if (man(p) && gentle(g) && inCapital(g)) add('hn_kemari', 'Play kemari in a noble’s garden', CT, once('hn_kemari'), 'A deerskin ball, eight players under four trees, and the ball must never touch the ground.');
    if (gentle(g) && inCapital(g)) add('hn_letter', 'Send a poem on coloured paper, tied to a spray of flowers', CT, once('hn_letter'), 'Everything is judged: the poem, the hand, the paper, the flower, how long you took to reply.');
    if (inCapital(g)) add('hn_festival', 'Watch the Kamo festival procession', CT, once('hn_festival'), 'Hollyhock leaves on everything, and the ox-carts fighting for a place on the avenue.');
  }
  // --- moving
  const G = 'Moving';
  if (age >= 16 && !governing(s)) {
    const move = (to: string) => once('hn_moveyear') ?? (g.taboo === to ? 'The yin-yang master says that direction is closed to you this year.' : undefined);
    if (g.place !== SAKYO) add('hn_tosakyo', 'Move to the Left Capital', G, move(SAKYO) ?? (!gentle(g) && cash < P$(s, 30) ? `A house there costs ${money(s, P$(s, 30))}.` : undefined), 'The mansions of the great, the palace, and the eastern hills.');
    if (g.place !== UKYO) add('hn_toukyo', 'Move to the Right Capital', G, move(UKYO), 'The western half of the city: marshy, half-empty, and cheap.');
    if (g.place !== ESTATE) add('hn_toestate', 'Move out to an estate', G, move(ESTATE), 'Paddies, a steward, and the capital on the horizon.');
    if (g.place !== PROVINCE) add('hn_toprovince', 'Go east to the provinces', G, move(PROVINCE), 'Wide plains, horses, warriors, and no one who has read a poem.');
  }
  // --- faith
  const F = 'Faith';
  if (age >= 10) {
    add('hn_pray', g.faith === 'pureland' ? 'Chant the name of Amida' : g.faith === 'kami' ? 'Pray at the Kamo shrine' : g.faith === 'shingon' ? 'Ask for a rite at Tōji' : 'Make a pilgrimage to Mount Hiei', F, once('hn_pray'));
    add('hn_pilgrim', `Go on retreat to Ishiyama temple (${money(s, P$(s, 1))})`, F, once('hn_pilgrim') ?? (cash < P$(s, 1) ? `You need ${money(s, P$(s, 1))}.` : undefined), 'Three days and nights before the Kannon, by the lake — where, they say, the lady Murasaki began her tale.');
    if (age >= 40 && !g.tonsure) add('hn_tonsure', man(p) ? 'Take the tonsure and leave the world' : 'Cut your hair and become a nun', F, undefined, 'Shave your head, put on the dark robes, and prepare for the Pure Land — as Michinaga did, and the Empress Teishi.');
  }
  // --- careers
  const C = 'Careers';
  const r = careerRank(g);
  if (!g.tonsure) {
    if (g.career && r) {
      const t = g.career.track;
      const next = HN_TRACKS[t][g.career.rank + 1];
      if (next && !(t === 'warrior' && g.career.rank < 2)) add('hn_promote', t === 'court' ? `Hope for promotion at the Spring Appointments: ${next.title.split(' — ')[0]}` : `Seek promotion: ${next.title}`, C, once('hn_promote')
        ?? (y - g.career.since < 3 ? `You have held your rank only since ${yearLabel(g.career.since)}.` : undefined)
        ?? (t === 'court' && g.cls !== 'kuge' && (next.id === 'third' || next.id === 'dainagon' || next.id === 'minister') ? 'Families of the middle rank do not rise above the Fourth Rank — the Third is for the great houses.' : undefined)
        ?? (g.standing < next.standing ? `You need standing ${next.standing}.` : next.smarts && p.stats.smarts < next.smarts ? `Needs smarts ${next.smarts}.` : undefined));
      if (t === 'court' && g.career.rank >= 1 && !governing(s)) add('hn_governor', 'Petition for a provincial governorship', C, once('hn_governor'), 'Four years in a province, and the taxes pass through your hands — a governor comes home rich.');
      add('hn_leavecareer', t === 'court' ? 'Resign your post' : 'Leave your lord’s service', C, t === 'warrior' && warFor(s) ? 'Not in the middle of a war — your lord would never forgive it.' : undefined);
    } else if (age >= 15) {
      add('hn_court', 'Enter the court service with the Sixth Rank', C, !man(p) ? 'Women do not hold office — they serve in the empresses’ salons instead.' : !gentle(g) ? 'Rank is for the families of rank.' : !g.letters ? 'You need your Chinese.' : undefined, 'A clerkship in one of the eight ministries, and a green robe.');
      add('hn_warrior', 'Ride with a warrior band', C, !man(p) ? 'Women do not go to war.' : g.cls === 'kuge' ? 'A Fujiwara does not ride with the warriors.' : age > 50 ? 'Too old.' : undefined, 'A horse, a bow taller than you, and a lord to follow.');
    }
  }
  const w = warFor(s);
  if (g.career?.track === 'warrior' && w && !g.tonsure) add('hn_campaign', `Go to war: ${w.where}`, 'War', useCount(s, 'hn_campaign') ? 'You have fought this year.' : undefined);
  else if (g.career?.track === 'warrior' && !g.tonsure) add('hn_hunt', 'Hunt deer from horseback', 'War', once('hn_hunt'));
  // --- home
  if (age >= 14 && !p.spouseId && !g.tonsure) add('hn_marry', man(p) ? 'Visit a lady three nights, and marry' : 'Receive a suitor three nights, and marry', 'Home & family', once('hn_marry') ?? (g.trade?.id === 'monk' ? 'A monk does not marry.' : undefined));
  return out;
}

export function hnAct(s: GameState, p: Person, id: string): string {
  const a = hnActions(s, p).find((x) => x.id === id);
  if (!a) return 'Not now.';
  if (a.locked) return a.locked;
  const g = HNS(s);
  const rng = R(s);
  const [verb, arg] = id.split(':');
  switch (verb) {
    case 'hn_continue': return 'CONTINUE';
    case 'hn_play': use(s, 'hn_play'); stat(p, 'happiness', 3); return rng.pick(['The shell-matching game: three hundred and sixty clam shells, painted inside.', 'Dolls, and a little paper house for them.', 'A kitten from the palace, they say.']);
    case 'hn_play2': use(s, 'hn_play2'); stat(p, 'happiness', 3); return g.place === ESTATE ? 'A dragonfly on a hair, flying in circles.' : 'The processions, the carts, the ladies’ sleeves hanging out of the blinds.';
    case 'hn_letters': spend(s, p, P$(s, 2), 'A tutor'); g.studyUntil = s.year + 4; p.trade = occupation(s, p); return man(p) ? 'A tutor from the University, and the Chinese classics read aloud until you know them.' : 'The Kokinshū, the brush, and your mother correcting every stroke.';
    case 'hn_study': use(s, 'hn_study'); stat(p, 'smarts', 4); return 'The brush, the ink-stone, and the same character a hundred times.';
    case 'hn_trade': { const t = HN_TRADE_BY_ID[arg!]!; g.trade = { id: t.id, skill: 15, since: s.year }; p.trade = occupation(s, p); return `You have taken up work: ${t.name.toLowerCase()}. ${t.desc}`; }
    case 'hn_work': use(s, 'hn_work'); stat(p, 'health', -3); g.trade!.skill = Math.min(100, g.trade!.skill + 4); return 'From dawn to dark.';
    case 'hn_quit': delete g.trade; p.trade = occupation(s, p); return 'You have given it up.';
    case 'hn_poetry': use(s, 'hn_poetry'); return startShift(s, p, 'utaawase');
    case 'hn_kemari': use(s, 'hn_kemari'); return startShift(s, p, 'kemari');
    case 'hn_letter': {
      use(s, 'hn_letter'); const good = rng.chance(clamp(0.3 + (p.stats.smarts - 40) / 100 + g.poems * 0.03, 0.1, 0.85));
      if (good) { g.standing = clamp(g.standing + 2); stat(p, 'happiness', 3); return 'A reply came the same evening, on paper of the same colour, with a poem that answered yours line for line. People are talking about it.'; }
      return 'No reply for nine days. Then a single line, in a careless hand.';
    }
    case 'hn_festival': use(s, 'hn_festival'); stat(p, 'happiness', 3); return rng.pick(['Two carts fought for the same place, and the servants tore the blinds off the weaker one.', 'The imperial messenger rode past in hollyhock leaves, and everyone sighed.', 'You saw a lady’s sleeves under a carriage blind — twelve colours, perfectly layered.']);
    case 'hn_tosakyo': if (!gentle(g)) spend(s, p, P$(s, 30), 'A house in the Left Capital'); moveTo(s, p, SAKYO); return 'A house in the Left Capital, near the avenue.';
    case 'hn_toukyo': moveTo(s, p, UKYO); return 'The Right Capital: fields inside the city walls, and foxes in the abandoned gardens.';
    case 'hn_toestate': moveTo(s, p, ESTATE); return 'The estate: paddies, a steward with a ledger, and quiet.';
    case 'hn_toprovince': moveTo(s, p, PROVINCE); return 'Fourteen days on the Tōkaidō, and the plain of the east opening out.';
    case 'hn_pray': use(s, 'hn_pray'); ext(p, 'stress', -3); stat(p, 'happiness', 2); return g.faith === 'pureland' ? 'Namu Amida Butsu, ten thousand times.' : g.faith === 'kami' ? 'A sprig of sakaki, a bow, a clap.' : g.faith === 'shingon' ? 'Mantras, a fire rite, and a fee.' : 'The long climb to Enryakuji, and the lamp that has burned since Saichō lit it.';
    case 'hn_pilgrim': use(s, 'hn_pilgrim'); spend(s, p, P$(s, 1), 'A retreat at Ishiyama'); stat(p, 'happiness', 4); ext(p, 'stress', -5); return 'Three nights in the hall, the moon on Lake Biwa, and a dream that you will not tell anyone.';
    case 'hn_tonsure': { g.tonsure = true; p.flags.hnTonsure = 1; delete g.career; delete g.trade; delete g.governorUntil; g.faith = 'pureland'; ext(p, 'stress', -10); p.trade = occupation(s, p); return 'The razor, the dark robes, a new name in religion — and the world, which you watched for so long, goes on without you.'; }
    case 'hn_court': g.career = { track: 'court', rank: 0, since: s.year }; delete g.trade; p.trade = occupation(s, p); return 'A green robe, a clerk’s tablet, and the Ministry of Ceremonial at the hour of the dragon.';
    case 'hn_warrior': g.oldTrade = g.trade; delete g.trade; g.career = { track: 'warrior', rank: g.cls === 'bushi' ? 1 : 0, since: s.year }; p.trade = occupation(s, p); return 'You knelt before your lord, and he gave you a bow.';
    case 'hn_promote': return promote(s, p);
    case 'hn_governor': {
      use(s, 'hn_governor');
      if (!rng.chance(clamp(0.2 + (g.standing - 25) / 80 + (noble(g) ? 0.1 : 0), 0.08, 0.6))) { g.standing = clamp(g.standing - 1); return 'The Spring Appointments came and went, and your name was not on the list. The servants who had gathered at the gate drifted away before dawn.'; }
      g.governorUntil = s.year + 4; p.flags.hnZuryo = 1; g.standing = clamp(g.standing + 4); p.trade = occupation(s, p);
      return 'Your name was read out: governor of a province, for four years. The whole household is packing, and every relative has suddenly remembered you.';
    }
    case 'hn_leavecareer': { const was = g.career?.track; delete g.career; if (was === 'warrior' && g.oldTrade) { g.trade = g.oldTrade; delete g.oldTrade; } p.trade = occupation(s, p); return 'You have left.'; }
    case 'hn_campaign': return startCampaign(s, p);
    case 'hn_hunt': use(s, 'hn_hunt'); ext(p, 'fitness', 2); p.skills.arms = Math.min(100, (p.skills.arms ?? 0) + 2); return 'A stag at full gallop, and an arrow through both lungs.';
    case 'hn_marry': return marry(s, p);
    default: return 'Not now.';
  }
}

function moveTo(s: GameState, p: Person, place: string): void {
  const g = HNS(s);
  use(s, 'hn_moveyear');
  g.place = place; p.city = place;
  if (g.trade) { const t = HN_TRADE_BY_ID[g.trade.id]!; if ((t.capital && !inCapital(g)) || (t.country && inCapital(g))) delete g.trade; }
  p.trade = occupation(s, p);
}

function promote(s: GameState, p: Person): string {
  const g = HNS(s);
  const rng = R(s);
  use(s, 'hn_promote');
  const t = g.career!.track;
  const next = HN_TRACKS[t][g.career!.rank + 1]!;
  const chance = clamp(0.3 + (g.standing - next.standing) / 60 + (p.stats.smarts - (next.smarts ?? 40)) / 150 + (noble(g) ? 0.1 : 0) + g.poems * 0.01, 0.06, 0.75);
  if (!rng.chance(chance)) { g.standing = clamp(g.standing - 1); return t === 'court' ? 'The list was read out. A Fujiwara nephew of nineteen got the post.' : 'Your lord gave it to his own son.'; }
  g.career!.rank += 1; g.career!.since = s.year;
  g.standing = clamp(g.standing + 5);
  p.trade = occupation(s, p);
  if (next.id === 'third') { p.flags.hnKugyo = 1; ext(p, 'fame', 8); addFact(s, p.id, 'fame', 'rose to the Third Rank at the Heian court', true, [], 8); }
  if (next.id === 'minister') { p.flags.hnMinister = 1; ext(p, 'fame', 14); addFact(s, p.id, 'fame', 'was Minister of the Right', true, [], 9); }
  if (next.id === 'chinjufu') { p.flags.hnChinjufu = 1; ext(p, 'fame', 12); addFact(s, p.id, 'fame', 'was Pacification General of the North', true, [], 9); }
  log(s, `I became ${next.title}.`, 'big');
  return `You are ${next.title} now.`;
}

function marry(s: GameState, p: Person): string {
  const g = HNS(s);
  const rng = R(s);
  use(s, 'hn_marry');
  const sp = birth(s, { birthYear: s.year - (man(p) ? rng.int(14, 20) : rng.int(17, 28)), gender: man(p) ? 'female' : 'male', place: g.place, cls: g.cls });
  sp.sig = true; sp.flags.keep = 1;
  sp.trade = man(p) ? (gentle(g) ? 'A lady of good family' : g.place === ESTATE ? 'Rice farmer' : 'Dyer') : gentle(g) ? 'A courtier of the Fifth Rank' : g.cls === 'bushi' ? 'Mounted warrior' : g.place === ESTATE ? 'Rice farmer' : 'Carpenter';
  relate(s, p, sp, 'spouse', 'spouse', rng.int(35, 70), rng.int(35, 70)); p.spouseId = sp.id; sp.spouseId = p.id;
  spend(s, p, P$(s, gentle(g) ? 10 : 1), 'The wedding');
  stat(p, 'happiness', 5);
  return `You married ${fullName(sp)}. ${gentle(g) ? (man(p) ? 'Three nights you visited her, leaving before dawn, and wrote a poem each morning; on the third night her family served the rice-cakes, and you were husband and wife. You will live in her family’s house.' : 'Three nights he came, and left before dawn, and his morning-after poems were good; on the third night your parents served the rice-cakes.') : 'A simple feast, and the neighbours.'}`;
}

// ------------------------------------------------------------ the poetry contest and kemari (played as situations)
function startShift(s: GameState, p: Person, kind: 'utaawase' | 'kemari'): string {
  const g = HNS(s);
  const rng = R(s);
  const deck = kind === 'utaawase' ? 'hn_utaawase' : 'hn_kemari';
  const cards = rng.shuffle([...deckCards(s, deck)]).slice(0, 3).map((c) => c.id);
  const names = shiftNames(s, p);
  names.boss = kind === 'utaawase' ? 'the judge' : 'the host';
  s.shift = {
    kind, track: kind, decks: [deck], cards, step: 0, score: 0, ok: 0, perf: 0, earned: 0, names, notes: [],
    tier: Math.round(clamp(25 + (kind === 'utaawase' ? g.poems * 3 + p.stats.smarts / 4 : g.kemari * 3 + (p.ext.fitness ?? 50) / 4))),
    camp: { id: `${kind}${s.year}`, name: kind === 'utaawase' ? 'A poetry contest' : 'Kemari', where: kind === 'utaawase' ? 'a noble’s mansion' : 'the kemari ground', days: 1, kind, won: true, role: 'soldier', how: 'volunteer', valour: 0, plunder: 0, ransom: 0 },
  };
  return kind === 'utaawase' ? 'UTAAWASE' : 'KEMARI';
}
function finishWork(s: GameState, p: Person, sh: ActiveShift): string {
  const g = HNS(s);
  const camp = sh.camp!;
  if (sh.kind === 'utaawase') {
    g.poems += 1;
    g.standing = clamp(g.standing + Math.min(4, camp.valour));
    if (camp.valour >= 4) { p.flags.hnPoet = 1; ext(p, 'fame', 4); addFact(s, p.id, 'fame', 'won a poetry contest at court', true, [], 6); return 'The judge declared your poem the winner, and it is being copied out all over the capital. They say it may go into the next imperial anthology.'; }
    return camp.valour >= 2 ? 'A draw, the judge said — high praise against that opponent.' : 'The judge called your poem “not without interest”. You will not sleep tonight.';
  }
  g.kemari += 1;
  ext(p, 'fitness', 2);
  if (camp.valour >= 4) { p.flags.hnKemari = 1; g.standing = clamp(g.standing + 3); return 'A hundred kicks and the ball never touched the ground. The host sent you a robe.'; }
  return camp.valour >= 2 ? 'A good game — sixty kicks before it fell.' : 'The ball fell on your first kick, in front of the Middle Counsellor.';
}
SHIFT_HOOKS.utaawase = finishWork;
SHIFT_HOOKS.kemari = finishWork;

// ------------------------------------------------------------ war (played as situations)
function startCampaign(s: GameState, p: Person): string {
  const g = HNS(s);
  const rng = R(s);
  const w = warFor(s)!;
  use(s, 'hn_campaign');
  const pick = (deck: string, taken: string[]) => { const pl = deckCards(s, deck).filter((c) => !taken.includes(c.id)); return pl.length ? rng.pick(pl).id : undefined; };
  const decks = ['hn_march', 'hn_battle', 'hn_named', 'hn_after'];
  const cards: string[] = [];
  for (const d of decks) { const id = d === 'hn_named' ? `hn_named.${w.card}` : pick(d, cards); if (id) cards.push(id); }
  const names = shiftNames(s, p);
  names.boss = 'your lord';
  s.shift = {
    kind: 'yumiya', track: careerRank(g)?.id ?? 'retainer', decks, cards, step: 0, score: 0, ok: 0, perf: 0, earned: 0, names, notes: [],
    tier: Math.round(clamp(25 + g.battles * 4 + (p.skills.arms ?? 0) / 2 + (g.career?.rank ?? 0) * 5)),
    camp: { id: `${w.id}${s.year}`, name: w.name, where: w.where, days: 0, kind: 'soldier', won: w.won, role: 'soldier', how: 'levy', valour: 0, plunder: 0, ransom: 0 },
  };
  return 'YUMIYA';
}
function finishCampaign(s: GameState, p: Person, sh: ActiveShift): string {
  const camp = sh.camp!;
  const g = HNS(s);
  const rng = R(s);
  const w = warFor(s);
  const deadly = w?.deadly ?? 1;
  if (camp.fell || p.stats.health <= 0 || (rng.chance(0.04 * deadly) && !survivesAll(s, p))) {
    if (survivesAll(s, p)) p.stats.health = Math.max(15, p.stats.health);
    else { playerDies(s, w?.id === 'kawasaki' ? 'Killed in the snow at Kawasaki' : rng.chance(0.3) ? 'Fever, on campaign in the north' : `Killed at ${camp.where}`); return 'Your horse came back with an empty saddle.'; }
  }
  g.battles += 1;
  if (w?.id === 'kuriyagawa') p.flags.hnKuriyagawa = 1;
  const lines: string[] = [];
  if (w?.won) { const loot = P$(s, 2 + camp.plunder * 4 + camp.valour); pay(s, p, loot, 'Gifts', 'Your lord’s reward'); lines.push(`Your lord’s reward: ${money(s, loot)}.`); }
  if (camp.valour >= 4 && rng.chance(0.2)) { ext(p, 'fame', 6); g.standing = clamp(g.standing + 8); lines.push('Your name and your deeds were announced before the whole army — and your lord gave you a horse.'); }
  p.skills.arms = Math.min(100, (p.skills.arms ?? 0) + 3);
  g.standing = clamp(g.standing + Math.min(6, camp.valour * 2));
  const next = g.career?.track === 'warrior' ? HN_TRACKS.warrior[(g.career?.rank ?? 0) + 1] : undefined;
  if (next && g.career!.rank < 2 && g.standing >= next.standing && rng.chance(0.3 + camp.valour * 0.08)) {
    g.career!.rank += 1; g.career!.since = s.year; p.trade = occupation(s, p);
    lines.push(`You have been made ${next.title.toLowerCase()}.`);
  }
  log(s, `I came home from ${camp.where}.`, camp.won ? 'good' : 'neutral');
  return ['You came home.', ...lines].join(' ');
}
SHIFT_HOOKS.yumiya = finishCampaign;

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
export function hnYear(s: GameState): string[] {
  const p = player(s);
  if (!p.alive) return [];
  const g = HNS(s);
  if (s.shift) autoShift(s);
  if (!p.alive) return g.news;
  const accounts = yearMoney(s, p);
  snapshot(s, s.year % 10 === 0 ? 'decade' : 'year', `New year ${yearLabel(s.year + 1)}`);
  s.prevUse = s.yearUse; s.yearUse = {};
  s.year += 1;
  s.journal.push({ year: s.year, age: ageOf(s, p), lines: [] });
  g.news = accounts ? [accounts] : [];
  if (g.hard) g.hard -= 1;
  rollTaboo(s);
  if (g.governorUntil !== undefined && s.year >= g.governorUntil) { delete g.governorUntil; p.trade = occupation(s, p); news(s, 'Your four years in the province are over. You came home with carts of silk and rice, and a reputation the provincials will remember.', 'good'); }
  if (g.studyUntil && s.year >= g.studyUntil) { delete g.studyUntil; g.letters = true; stat(p, 'smarts', 3); news(s, 'Your hand is good enough now that no one will laugh at your letters.', 'big'); }
  if (g.career && g.career.rank >= 1 && g.career.track === 'court') g.standing = clamp(g.standing + 1);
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
  const g = HNS(s);
  const rng = R(s);
  const h = head(s, p);
  const house = household(s, h);
  const hh = house.reduce((n, x) => n + (ageOf(s, x) < 12 ? 0.4 : 1), 0);
  const notes: string[] = [];
  const pl = hist(s) ? priceLevel(s.year) : 1;
  const lean = hard(s) ? 0.8 : 1;
  let income = 0;
  if (g.trade && !studying(s) && ageOf(s, p) >= 12 && !g.career && !g.tonsure) {
    const t = HN_TRADE_BY_ID[g.trade.id]!;
    const earn = Math.round(KK(t.pay * (0.55 + g.trade.skill / 120) * (useCount(s, 'hn_work') ? 1.2 : 1)) * pl * lean);
    pay(s, h, earn, 'Work', `A year as a ${t.name.toLowerCase()}`); income += earn;
    g.trade.skill = Math.min(100, g.trade.skill + 1);
  }
  const r = careerRank(g);
  if (r && r.pay) { const earn = Math.round(KK(r.pay) * pl); pay(s, h, earn, 'Work', `Stipend: ${r.title.split(' — ')[0]}`); income += earn; }
  if (governing(s)) { const take = Math.round(KK(noble(g) ? 120 : 90) * pl); pay(s, h, take, 'Work', 'A governor’s share of the province’s taxes'); income += take; }
  if (noble(g) && ageOf(s, h) >= 15) { const est = Math.round(KK(40) * pl * lean); pay(s, h, est, 'Property', 'Rice and silk from the family’s estates'); income += est; }
  if (!r && !g.trade && !studying(s) && ageOf(s, p) >= 15 && !noble(g) && !g.tonsure) { const earn = Math.round(KK(man(p) ? rng.float(3, 4) : rng.float(2, 3)) * pl * lean); pay(s, h, earn, 'Work', man(p) ? 'Labour wherever it is wanted' : 'Spinning and weaving'); income += earn; }
  const sp = person(s, h.spouseId);
  if (sp?.alive && ageOf(s, sp) >= 15 && ageOf(s, sp) <= 60) {
    const [lo, hi] = man(sp) ? (noble(g) ? [0, 0] : g.cls === 'zuryo' ? [12, 20] : g.cls === 'bushi' ? [6, 9] : [3, 5]) : noble(g) ? [8, 12] : gentle(g) ? [4, 6] : [2, 3];
    if (hi > 0) { const add = Math.round(KK(rng.float(lo, hi)) * pl * lean); pay(s, h, add, 'Work', man(sp) ? `${sp.first}’s stipend and earnings` : noble(g) ? `Rice from ${sp.first}’s own estates` : `${sp.first}’s weaving`); income += add; }
  }
  let tax = 0;
  if (ageOf(s, h) >= 15 && (g.cls === 'farmer' || g.cls === 'artisan')) { tax = Math.round(KK(0.6) * pl); pay(s, h, -tax, 'Tax', g.cls === 'farmer' ? 'The estate’s share of the harvest, and silk' : 'Dues in kind to the market office'); }
  const keep = g.place === ESTATE || g.place === PROVINCE ? 0.8 : 1;
  const extra = g.cls === 'kuge' ? 30 : g.cls === 'zuryo' ? 3 : 0;
  const living = Math.round(KK(hh * KEEP_ADULT * keep + extra) * pl);
  pay(s, h, -living, 'Living', `Rice, fish, robes, oil and charcoal for ${yearLabel(s.year)}${extra ? ', and the servants' : ''}`);
  if (hard(s)) notes.push('A hard year.');
  if (h.cash < 0) notes.push(gentle(g) ? 'We have borrowed rice against the next appointments.' : 'We owe the estate steward rice, at interest.');
  for (const t of notes) log(s, t, 'neutral');
  return [`${yearLabel(s.year)}: ${money(s, income)} came in; the household cost ${money(s, living + tax)}.`, ...notes].join(' ');
}

function people(s: GameState, p: Person): void {
  const g = HNS(s);
  const rng = R(s);
  const y = s.year;
  const H$ = hist(s);
  const plague = H$ && (y === 994 || y === 995) && inCapital(g) ? 2.2 : 1;
  for (const o of Object.values(s.people)) {
    if (!o.alive || o.id === p.id || o.country !== HN_C) continue;
    const a = ageOf(s, o);
    const q = (a < 1 ? 0.15 : a < 5 ? 0.03 : a < 15 ? 0.006 : 0.009 * Math.exp(0.06 * (a - 20))) * plague;
    const fam = p.rels[o.id] && ['parent', 'child', 'spouse', 'sibling'].includes(p.rels[o.id]!.kind);
    if (rng.chance(Math.min(0.6, q)) && !(fam && cheatOn(s, 'protectFamily'))) {
      o.alive = false; o.deathYear = y;
      o.deathCause = plague > 1 ? 'The pestilence' : a < 5 ? rng.pick(['Smallpox', 'Fever', 'A spirit, the exorcists said']) : a > 60 ? 'Old age' : rng.pick(['Fever', 'Beriberi', 'A possessing spirit', 'Smallpox']);
      if (p.rels[o.id]) news(s, `${fullName(o)} died (${o.deathCause.toLowerCase()}).`, fam ? 'bad' : 'neutral');
      if (fam) stat(p, 'happiness', -12);
      if (fam && p.parents.includes(o.id) && o.cash > 0) { pay(s, p, o.cash, 'Inheritance', `From ${fullName(o)}`); o.cash = 0; }
    }
  }
  const sp = person(s, p.spouseId);
  const mother = p.gender === 'female' ? p : sp?.gender === 'female' ? sp : undefined;
  const father = mother === p ? sp : p;
  if (sp?.alive && mother && father && ageOf(s, mother) >= 15 && ageOf(s, mother) <= 42 && rng.chance(0.22)) {
    const kid = birth(s, { birthYear: y, parents: [father, mother], place: g.place, last: father.last, cls: g.cls });
    kid.sig = true; kid.trade = 'Child'; kid.flags.keep = 1;
    relate(s, p, kid, 'child', 'parent', 90, 90);
    relate(s, sp, kid, 'child', 'parent', 90, 90);
    news(s, `${kid.first} was born, with monks chanting and bowstrings twanged to frighten off the spirits.`, 'big');
    if (mother === p && !survivesAll(s, p) && rng.chance(0.015)) { playerDies(s, 'Childbed — a possessing spirit, the exorcists said'); return; }
  }
  const age = ageOf(s, p);
  applyYearCheats(s, p);
  stat(p, 'health', ((85 - Math.max(0, age - 25) * 0.9) - p.stats.health) * 0.25);
  if (age > 30) stat(p, 'looks', -rng.float(0, 1.1));
  const q = (age < 1 ? 0.1 : age < 5 ? 0.025 : age < 15 ? 0.005 : 0.0075 * Math.exp(0.06 * (age - 20))) * clamp(Math.exp((60 - p.stats.health) / 25), 0.4, 6) * plague;
  if (!survivesAll(s, p) && (p.stats.health <= 0 || rng.chance(Math.min(0.6, q)))) { playerDies(s, plague > 1 ? 'The pestilence of 995' : age > 60 ? 'Old age' : rng.pick(['Fever', 'Beriberi', 'Smallpox'])); return; }
  if (survivesAll(s, p) && p.stats.health <= 0) p.stats.health = 1;
}

function chronicle(s: GameState, p: Person): void {
  const g = HNS(s);
  if (!hist(s)) return;
  for (const c of HN_CHRONICLE) {
    if (c.y !== s.year || g.seen.includes(c.id)) continue;
    g.seen.push(c.id);
    news(s, c.text, c.tone);
    switch (c.fx) {
      case 'epidemic': if (inCapital(g)) { g.hard = Math.max(g.hard ?? 0, 1); stat(p, 'happiness', -4); } break;
      case 'fire': if (g.career?.track === 'court') g.standing = clamp(g.standing + 1); break;
      case 'mappo': if (g.faith !== 'pureland') news(s, 'People everywhere are turning to Amida. The temples are full.', 'neutral'); break;
      case 'monks': if (inCapital(g)) g.hard = Math.max(g.hard ?? 0, 1); break;
      default: break;
    }
  }
}

function rollAlt(s: GameState): void {
  const g = HNS(s);
  const rng = R(s);
  g.altWar ??= {};
  if (rng.chance(0.07)) g.altWar[s.year] = rng.pick(['the Emishi of the north', 'a rebel governor', 'pirates of the Inland Sea', 'the monks of Mount Hiei', 'a rival warrior band']);
  for (const k of Object.keys(g.altWar)) if (Number(k) < s.year - 3) delete g.altWar[Number(k)];
}

/** Plain numbers for the screen. */
export function hnView(s: GameState) {
  const g = HNS(s);
  const p = player(s);
  const w = warFor(s);
  const r = careerRank(g);
  return {
    year: yearLabel(s.year), ruler: rulerOf(s.year), cls: HN_CLASS_NAME[g.cls], faith: HN_FAITH_NAME[g.faith], place: placeName(s, g),
    letters: !!g.letters, studying: g.studyUntil ? yearLabel(g.studyUntil) : undefined, standing: Math.round(g.standing), taboo: g.taboo, governing: governing(s) ? yearLabel(g.governorUntil!) : undefined, tonsure: !!g.tonsure,
    trade: g.trade ? { ...g.trade, name: HN_TRADE_BY_ID[g.trade.id]!.name } : undefined, career: r?.title, war: w ? { name: w.name, where: w.where } : undefined, hard: hard(s),
    poems: g.poems, kemari: g.kemari, battles: g.battles, news: g.news, purse: purse(s, p),
  };
}

export function hnHeir(s: GameState, h: Person): void {
  const g = HNS(s);
  delete g.career; delete g.studyUntil; delete g.oldTrade; delete g.governorUntil; delete g.tonsure;
  if (g.trade && HN_TRADE_BY_ID[g.trade.id]!.who === 'men' && !man(h)) delete g.trade;
  if (g.trade && HN_TRADE_BY_ID[g.trade.id]!.who === 'women' && man(h)) delete g.trade;
  if (g.trade && HN_TRADE_BY_ID[g.trade.id]!.letters) delete g.trade;
  if (!gentle(g)) delete g.letters;
  if (gentle(g) && man(h) && ageOf(s, h) >= 15) g.career = { track: 'court', rank: noble(g) ? 1 : 0, since: s.year };
  g.poems = 0; g.kemari = 0; g.battles = 0;
  g.standing = Math.round(g.standing * 0.7);
  h.trade = occupation(s, h);
}
ERA_HOOKS.hnHeir = hnHeir;
