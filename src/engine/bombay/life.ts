// Bombay: a life from 1896, lived a year at a time, from the plague through the
// swadeshi years, the Great War and the influenza, Gandhi's campaigns, the great
// strikes, the talkies, Quit India and the docks explosion, to freedom in 1947.
// Work a mill shift and act in the films (both played as situations); join the
// movement's campaigns (played as situations); rise from jobber to mill manager, or
// from volunteer to minister. The rules of the time apply: the weaving sheds are
// closed to Dalits; women are kept to the reeling sheds; the good jobs need English;
// a satyagrahi goes to jail. Deterministic: R(s) only.
import type { GameState, Person, Gender, ActiveShift } from '../types.js';
import type { BoState } from './botypes.js';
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
  RS, BO_START, BO_C, GIRANGAON, FORT, KALBADEVI, KONKAN, BO_CLASS_NAME, BO_FAITH_NAME, rulerOf, BO_CHRONICLE, boCampaignIn,
  BO_TRADES, BO_TRADE_BY_ID, BO_TRACKS, priceLevel, KEEP_ADULT,
  type BoClass, type BoFaith, type BoCampaign, type BoRank,
} from '../../content/bombay.js';

export function BOS(s: GameState): BoState { if (!s.bom) throw new Error('Not a Bombay game'); return s.bom; }
export const yearLabel = (y: number): string => `${y}`;
const man = (p: Person) => p.gender === 'male';
const hist = (s: GameState) => BOS(s).history === 'historical';
export function careerRank(g: BoState): BoRank | undefined { return g.career ? BO_TRACKS[g.career.track][g.career.rank] : undefined; }
const inTown = (g: BoState) => g.place !== KONKAN;
const rich = (g: BoState) => g.cls === 'parsi' || g.cls === 'bania';

const NAMES: Record<'marathi' | 'parsi' | 'gujarati' | 'muslim' | 'goan', { m: readonly string[]; f: readonly string[] }> = {
  marathi: { m: ['Ganpat', 'Vithal', 'Tukaram', 'Dattaram', 'Shankar', 'Baburao', 'Pandurang', 'Maruti', 'Narayan', 'Sakharam'], f: ['Laxmi', 'Sakhubai', 'Tara', 'Yamuna', 'Parvati', 'Kashibai', 'Godavari', 'Anusaya', 'Chandrabhaga'] },
  parsi: { m: ['Jamshed', 'Dinshaw', 'Pherozeshah', 'Rustom', 'Cursetjee', 'Nowroji', 'Sorabji', 'Jehangir', 'Ardeshir'], f: ['Bhikaiji', 'Dinbai', 'Hilla', 'Shirin', 'Avabai', 'Meherbai', 'Perin', 'Goolbai'] },
  gujarati: { m: ['Mulji', 'Premchand', 'Nanji', 'Hirji', 'Govindji', 'Ratilal', 'Chunilal', 'Jivanlal', 'Manilal'], f: ['Kashiben', 'Jivi', 'Maniben', 'Champa', 'Shardaben', 'Kanta', 'Lilavati', 'Savita'] },
  muslim: { m: ['Abdul', 'Yusuf', 'Rahim', 'Karim', 'Ismail', 'Hasan', 'Ibrahim', 'Gulam', 'Sulaiman'], f: ['Fatima', 'Zainab', 'Amina', 'Hajra', 'Khatija', 'Ruksana', 'Zohra', 'Mariam'] },
  goan: { m: ['Joaquim', 'Francis', 'Anthony', 'Lawrence', 'Caetano', 'Sebastian', 'Peter', 'Jose', 'Domingo'], f: ['Maria', 'Rosa', 'Philomena', 'Esperança', 'Clara', 'Natalia', 'Agnes', 'Lucy'] },
};
const SURNAMES: Record<BoClass, readonly string[]> = {
  girangaon: ['Sawant', 'Parab', 'Shinde', 'Kadam', 'Rane', 'More', 'Gawde', 'Chavan', 'Nikam'],
  mahar: ['Gaikwad', 'Kamble', 'Jadhav', 'Bhalerao', 'Sonawane', 'Pawar', 'Salve'],
  parsi: ['Wadia', 'Readymoney', 'Mistry', 'Engineer', 'Contractor', 'Patel', 'Batliwala', 'Cama', 'Dubash'],
  bania: ['Shah', 'Mehta', 'Parekh', 'Desai', 'Gandhi', 'Sheth', 'Kapadia', 'Doshi'],
  muslim: ['Ansari', 'Shaikh', 'Khan', 'Memon', 'Qureshi', 'Siddiqui', 'Momin'],
  goan: ['D’Souza', 'Fernandes', 'Pereira', 'Rodrigues', 'Gomes', 'Menezes', 'D’Costa', 'Pinto'],
};
const pool = (cls: BoClass) => (cls === 'parsi' ? NAMES.parsi : cls === 'bania' ? NAMES.gujarati : cls === 'muslim' ? NAMES.muslim : cls === 'goan' ? NAMES.goan : NAMES.marathi);
function birth(s: GameState, o: { birthYear: number; gender?: Gender; parents?: Person[]; place: string; first?: string; last?: string; cls: BoClass }): Person {
  const x = makePerson(s, { birthYear: o.birthYear, country: BO_C, city: o.place, wealthClass: 1, ...(o.parents ? { parents: o.parents } : {}), ...(o.gender ? { gender: o.gender } : {}), ...(o.first ? { first: o.first } : {}) });
  if (!o.first) {
    const taken = takenNames(s, o.parents ?? []);
    const base = x.gender === 'male' ? pool(o.cls).m : pool(o.cls).f;
    const free = base.filter((n) => !taken.has(n));
    x.first = R(s).pick(free.length ? free : base);
  }
  x.last = o.last ?? R(s).pick(SURNAMES[o.cls]);
  if (!o.parents?.length) { const rng = R(s); x.look.skin = o.cls === 'parsi' ? rng.int(1, 2) : rng.int(2, 4); x.look.hairColor = 0; x.look.eyes = 0; }
  return x;
}
function distinct(s: GameState, x: Person, me: Person, cls: BoClass): void {
  if (x.first !== me.first) return;
  x.first = R(s).pick((x.gender === 'male' ? pool(cls).m : pool(cls).f).filter((n) => n !== me.first));
}

// ------------------------------------------------------------ a new life
export interface BoStart { seed?: number; first?: string; gender?: Gender; cls?: BoClass; faith?: BoFaith; start?: 'born' | 'youth' | 'adult'; history?: 'historical' | 'alternate' }
const START: Record<BoClass, { cash: number; standing: number; trade?: string; womanTrade?: string; father: string; mother: string; place: string; faith: BoFaith; english?: boolean }> = {
  girangaon: { cash: 20, standing: 5, trade: 'weaver', womanTrade: 'reeler', father: 'Weaver at the Elphinstone mill', mother: 'Reeler in the mill', place: GIRANGAON, faith: 'hindu' },
  mahar: { cash: 10, standing: 0, trade: 'spinner', womanTrade: 'reeler', father: 'Spinner at a Parel mill', mother: 'Reeler, and the family’s washing', place: GIRANGAON, faith: 'hindu' },
  parsi: { cash: 3000, standing: 45, trade: 'doctor', womanTrade: 'teacher', father: 'A doctor with a dispensary in the Fort', mother: 'Keeping house, and the Parsi ladies’ committees', place: FORT, faith: 'zoroastrian', english: true },
  bania: { cash: 2500, standing: 35, trade: 'broker', womanTrade: 'tailor', father: 'A cotton broker', mother: 'Keeping house, and the family accounts', place: KALBADEVI, faith: 'hindu' },
  muslim: { cash: 60, standing: 10, trade: 'tailor', womanTrade: 'tailor', father: 'A tailor of Bhendi Bazaar', mother: 'Embroidery, for the shops', place: KALBADEVI, faith: 'muslim' },
  goan: { cash: 150, standing: 15, trade: 'musician', womanTrade: 'nurse', father: 'A bandsman at the Taj — or soon to be', mother: 'A nurse', place: KALBADEVI, faith: 'catholic', english: true },
};

export function newBoGame(o: BoStart = {}): GameState {
  const seed = (o.seed ?? Math.floor(Math.random() * 2 ** 31)) >>> 0;
  const s = emptyState(seed, BO_START);
  s.era = 'bombay';
  const rng = R(s);
  const cls: BoClass = o.cls ?? 'girangaon';
  const st = START[cls];
  const faith: BoFaith = o.faith ?? st.faith;
  const place = st.place;
  const myAge = o.start === 'born' ? 0 : o.start === 'adult' ? 20 : 16;
  const fam = rng.pick(SURNAMES[cls]);
  const father = birth(s, { birthYear: BO_START - myAge - rng.int(20, 34), gender: 'male', place, last: fam, cls });
  const mother = birth(s, { birthYear: BO_START - myAge - rng.int(16, 26), gender: 'female', place, last: fam, cls });
  relate(s, father, mother, 'spouse', 'spouse', rng.int(40, 75)); father.spouseId = mother.id; mother.spouseId = father.id;
  const me = birth(s, { birthYear: BO_START - myAge, parents: [father, mother], place, last: fam, cls, ...(o.gender ? { gender: o.gender } : {}), ...(o.first ? { first: o.first } : {}) });
  s.playerId = me.id; me.wasPlayer = true; me.sig = true;
  relate(s, me, father, 'parent', 'child', 70, 80);
  relate(s, me, mother, 'parent', 'child', 80, 85);
  for (let i = 0; i < rng.int(1, 4); i++) {
    const sb = birth(s, { birthYear: Math.max(mother.birthYear + 15, BO_START - rng.int(Math.max(0, myAge - 8), myAge + 8)), parents: [father, mother], place, last: fam, cls });
    if (ageOf(s, sb) < 0) continue;
    relate(s, me, sb, 'sibling', 'sibling', rng.int(45, 80)); sb.sig = true; sb.flags.keep = 1;
  }
  for (const x of [father, mother]) { x.sig = true; x.flags.keep = 1; }
  father.trade = st.father; mother.trade = st.mother;
  const patron = birth(s, { birthYear: BO_START - rng.int(36, 55), gender: 'male', place, cls: cls === 'girangaon' || cls === 'mahar' ? 'girangaon' : cls });
  patron.trade = cls === 'girangaon' || cls === 'mahar' ? 'The jobber who hires at your mill gate' : cls === 'goan' ? 'The bandmaster, from your village in Goa' : 'A seth with a seat in the Municipal Corporation';
  distinct(s, patron, me, cls);
  patron.sig = true; patron.flags.keep = 1; patron.cash = RS(20000);
  relate(s, me, patron, 'boss', 'coworker', 40, 35);
  for (let i = 0; i < 5; i++) {
    const n = birth(s, { birthYear: BO_START - myAge - rng.int(-4, 10), place, cls });
    distinct(s, n, me, cls);
    n.trade = ageOf(s, n) < 12 ? 'Child' : cls === 'girangaon' || cls === 'mahar' ? rng.pick(['Mill weaver', 'Mill spinner', 'Docker', 'Reeler in the mill']) : rng.pick(['Clerk', 'Hawker', 'Tailor', 'Schoolteacher', 'Shopkeeper']);
    n.sig = true; n.flags.keep = 1;
    if (myAge >= 6) relate(s, me, n, 'friend', 'friend', rng.int(35, 65));
  }
  const adult = myAge >= 14;
  const tradeId = !adult ? undefined : man(me) ? st.trade : st.womanTrade;
  s.bom = {
    cls, faith, history: o.history ?? 'historical', place, standing: st.standing, films: 0, shifts: 0, campaigns: 0, seen: [], news: [],
    ...(tradeId ? { trade: { id: tradeId, skill: 30, since: BO_START } } : {}),
    ...(myAge >= 12 && cls !== 'girangaon' && cls !== 'mahar' ? { literate: true } : {}),
    ...(myAge >= 16 && st.english ? { english: true } : {}),
  };
  if (myAge >= 16) me.cash = RS(st.cash); else father.cash = RS(st.cash);
  me.trade = occupation(s, me);
  log(s, `I was ${myAge ? `born ${myAge} years ago` : 'born'} ${place === GIRANGAON ? 'in one room of a chawl in Girangaon, with the mill chimneys at the end of the lane' : place === FORT ? 'in the Fort, among the offices, the banks and the Gothic buildings' : 'in Kalbadevi, above the shops'}. ${BO_CLASS_NAME[cls]}.`, 'big');
  if (myAge > 0) log(s, `It is ${s.year}. I am ${fullName(me)}, ${myAge} years old.`, 'neutral');
  chronicle(s, me);
  snapshot(s, 'year', `Start · ${s.year}`);
  return s;
}

// ------------------------------------------------------------ helpers
function household(s: GameState, p: Person): Person[] {
  const out = [p];
  const sp = person(s, p.spouseId);
  if (sp?.alive) out.push(sp);
  for (const id of p.children) { const c = person(s, id); if (c?.alive && ageOf(s, c) < 15) out.push(c); }
  for (const id of p.parents) { const c = person(s, id); if (c?.alive && ageOf(s, c) >= 60) out.push(c); }
  return out;
}
function supported(s: GameState, p: Person): boolean { return ageOf(s, p) < 15 && p.parents.some((id) => person(s, id)?.alive); }
function head(s: GameState, p: Person): Person { if (!supported(s, p)) return p; return p.parents.map((id) => person(s, id)).find((x) => x?.alive) ?? p; }
function spend(s: GameState, p: Person, f: number, what: string): void { const h = head(s, p); if (h === p) pay(s, p, -f, 'Living', what); else h.cash -= f; }
function purse(s: GameState, p: Person): number { return head(s, p).cash; }
function news(s: GameState, t: string, tone: 'good' | 'bad' | 'neutral' | 'big' = 'neutral'): void { log(s, t, tone); BOS(s).news.push(t); }
const P$ = (s: GameState, n: number) => Math.round(RS(n) * (hist(s) ? priceLevel(s.year) : 1));
const studying = (s: GameState) => (BOS(s).studyUntil ?? 0) > s.year;
const jailed = (s: GameState) => (BOS(s).jailUntil ?? 0) > s.year;
const dalit = (g: BoState) => g.cls === 'mahar';
export function placeName(_s: GameState, g: BoState): string { return g.place; }
export function occupation(s: GameState, p: Person): string {
  const g = BOS(s);
  const age = ageOf(s, p);
  if (age < 5) return 'Child';
  if (jailed(s)) return `In Yerawada jail until ${g.jailUntil}`;
  if (studying(s)) return g.english ? 'At college' : 'At school';
  if (age < 12) return g.place === KONKAN ? 'Minding the buffalo' : 'Child';
  const r = careerRank(g);
  if (r) return r.title;
  if (g.trade) return BO_TRADE_BY_ID[g.trade.id]!.name;
  return man(p) ? 'Looking for work' : 'Keeping house';
}
export function campaignFor(s: GameState, y = s.year): BoCampaign | undefined {
  const g = BOS(s);
  if (g.history === 'historical') return boCampaignIn(y);
  const c = g.altWar?.[y];
  return c ? { id: `alt${y}`, from: y, to: y, name: `A campaign against ${c}`, where: c, card: 'alt', won: true } : undefined;
}
const hard = (s: GameState) => (BOS(s).hard ?? 0) > 0;

// ------------------------------------------------------------ actions
export interface BoAction { id: string; label: string; group: string; locked?: string; hint?: string }
export function boActions(s: GameState, p: Person): BoAction[] {
  const out: BoAction[] = [];
  const add = (id: string, label: string, group: string, locked?: string, hint?: string) => out.push({ id, label, group, ...(locked ? { locked } : {}), ...(hint ? { hint } : {}) });
  if (!p.alive) return out;
  const g = BOS(s);
  const age = ageOf(s, p);
  const y = s.year;
  const H$ = hist(s);
  if (s.shift?.kind === 'girni' || s.shift?.kind === 'studio' || s.shift?.kind === 'satyagraha') { add('bo_continue', s.shift.kind === 'girni' ? 'Back to the loom' : s.shift.kind === 'studio' ? 'Back on set' : 'Back to the movement', 'Now'); return out; }
  const once = (k: string, n = 1) => (useCount(s, k) >= n ? 'Done this year.' : undefined);
  const cash = purse(s, p);
  const jail = jailed(s) ? `You are in jail until ${g.jailUntil}.` : undefined;
  const W = 'Work';
  if (age < 5) add('bo_play', 'Play in the chawl gallery', W, once('bo_play', 2));
  else if (age < 14 && !studying(s)) {
    add('bo_kite', 'Fly kites from the roof', W, once('bo_kite'));
    if (!g.literate) add('bo_school', 'Go to the municipal school', W, undefined, 'Free: reading, writing and sums in Marathi, Gujarati or Urdu.');
    else if (!g.english && age >= 8) add('bo_english', `Go to an English high school (${money(s, P$(s, 30))} a year)`, W, cash < P$(s, 30) ? `The fees are ${money(s, P$(s, 30))}.` : undefined, 'Elphinstone, St Xavier’s, or the Bharda school — and then matriculation, the key to every office.');
  }
  if (!g.english && g.literate && age >= 14 && age <= 30 && !studying(s)) add('bo_night', `Study English at a night school (${money(s, P$(s, 10))})`, W, cash < P$(s, 10) ? `You need ${money(s, P$(s, 10))}.` : jail, 'After a ten-hour shift, by a kerosene lamp.');
  if (studying(s)) add('bo_study', 'Study for your examinations', W, once('bo_study'), `Until ${g.studyUntil}.`);
  else if (age >= 12) {
    const r = careerRank(g);
    if (g.trade && !r) {
      const t = BO_TRADE_BY_ID[g.trade.id]!;
      add('bo_work', `Work every hour as a ${t.name.toLowerCase()} (skill ${Math.round(g.trade.skill)})`, W, once('bo_work') ?? jail ?? (g.strike ? 'You are on strike.' : undefined), 'More money and skill, at a cost to your health.');
      if (t.kind === 'girni') add('bo_girni', 'Work a shift in the mill', W, once('bo_girni') ?? jail ?? (g.strike ? 'You are on strike.' : undefined), `Shifts played: ${g.shifts}.`);
      if (t.kind === 'studio') add('bo_studio', 'Make a film', W, once('bo_studio') ?? jail, `Films so far: ${g.films}.`);
      if (t.kind === 'girni' && man(p) && g.trade.skill >= 40) add('bo_jobber', 'Become a jobber — hire for the mill', 'Careers', jail ?? (g.standing < 10 ? 'You need standing 10: the hands must know you.' : undefined), 'The jobber hires, fires, lends money and takes a cut of every wage.');
      add('bo_quit', 'Give up your work', W);
    } else if (!r) {
      for (const t of BO_TRADES) {
        const lock = t.town && !inTown(g) ? 'Only in the city.' : t.village && inTown(g) ? 'Only back in the village.' : t.who === 'men' && !man(p) ? (t.weaving ? 'Women are kept to the reeling and winding sheds.' : 'Men’s work.') : t.who === 'women' && man(p) ? 'Women’s work.'
          : t.weaving && dalit(g) ? 'The weaving sheds are closed to Dalits: the caste weavers will not work beside you.' : t.cls && !t.cls.includes(g.cls) ? 'Not for your family.' : t.english && !g.english ? 'You need English and matriculation.'
            : t.min && p.stats.smarts < t.min ? `Needs smarts ${t.min}.` : t.from && H$ && y < t.from ? `Not until ${t.from}.` : undefined;
        add(`bo_trade:${t.id}`, `Take up work: ${t.name.toLowerCase()}`, 'Find work', lock, t.desc);
      }
    }
  }
  // --- moving
  const G = 'Moving';
  if (age >= 16) {
    const move = once('bo_moveyear') ?? jail;
    if (g.place !== GIRANGAON) add('bo_togirangaon', 'Move to a chawl in Girangaon', G, move, 'Parel, Lalbaug and Worli: mill chimneys, one room per family, and the whole lane your relatives.');
    if (g.place !== FORT) add('bo_tofort', 'Move to a flat near the Fort', G, move ?? (cash < P$(s, 400) ? `The deposit is ${money(s, P$(s, 400))}.` : undefined), 'Offices, banks, the High Court and the University — and rents to match.');
    if (g.place !== KALBADEVI) add('bo_tokalbadevi', 'Move to Kalbadevi', G, move, 'The bazaars: cloth, gold, grain, and every community of Bombay on one street.');
    if (g.place !== KONKAN) add('bo_tokonkan', 'Go back to the village in the Konkan', G, move, 'Rice fields, the monsoon, and the money orders from Bombay.');
  }
  // --- the city
  const T = 'The city';
  if (age >= 10) {
    add('bo_pray', g.faith === 'zoroastrian' ? 'Pray at the fire temple' : g.faith === 'muslim' ? 'Pray at the mosque' : g.faith === 'catholic' ? 'Go to mass at Gloria Church' : 'Go to the temple at Mumbadevi', T, once('bo_pray'));
    add('bo_chowpatty', 'Walk on Chowpatty sands in the evening', T, once('bo_chowpatty'), 'Bhel puri, kulfi, and the sea breeze.');
    if (H$ && y >= 1913) add('bo_cinema', `Go to the cinema (${money(s, P$(s, 0.25))})`, T, once('bo_cinema') ?? (cash < P$(s, 0.25) ? 'You cannot spare the money.' : undefined));
  }
  // --- careers
  const C = 'Careers';
  const r = careerRank(g);
  if (g.career && r) {
    const t = g.career.track;
    const next = BO_TRACKS[t][g.career.rank + 1];
    if (next) add('bo_promote', `Seek promotion: ${next.title}`, C, once('bo_promote') ?? jail
      ?? (y - g.career.since < 3 ? `You have been ${r.title.split(' — ')[0].toLowerCase()} only since ${g.career.since}.` : undefined)
      ?? (t === 'mill' && next.id === 'master' && !g.english ? 'Spinning and weaving masters are trained men: you need English.' : undefined)
      ?? (t === 'public' && next.id === 'minister' && H$ && !((y >= 1937 && y <= 1939) || y >= 1946) ? 'There is no Indian ministry now.' : undefined)
      ?? (g.standing < next.standing ? `You need standing ${next.standing}.` : next.smarts && p.stats.smarts < next.smarts ? `Needs smarts ${next.smarts}.` : undefined));
    add('bo_leavecareer', t === 'mill' ? 'Go back to the loom' : 'Leave public life', C);
  } else if (age >= 16) add('bo_public', 'Join the Congress as a volunteer', C, jail ?? (H$ && y < 1905 ? 'The Congress is a club of lawyers in frock coats, for now.' : undefined), 'Khadi, meetings at the Congress House, and a cause.');
  const w = campaignFor(s);
  if (w && age >= 16) add('bo_campaign', `Join the movement: ${w.name}`, 'The movement', useCount(s, 'bo_campaign') ? 'You have done your part this year.' : jail, 'Processions, picketing, lathis and jail.');
  // --- home
  if (age >= 15 && !p.spouseId) add('bo_marry', 'Marry', 'Home & family', once('bo_marry') ?? jail);
  return out;
}

export function boAct(s: GameState, p: Person, id: string): string {
  const a = boActions(s, p).find((x) => x.id === id);
  if (!a) return 'Not now.';
  if (a.locked) return a.locked;
  const g = BOS(s);
  const rng = R(s);
  const [verb, arg] = id.split(':');
  switch (verb) {
    case 'bo_continue': return 'CONTINUE';
    case 'bo_play': use(s, 'bo_play'); stat(p, 'happiness', 3); return rng.pick(['Gilli-danda in the lane.', 'Marbles in the gallery of the chawl.', 'Chasing the paper boats in the monsoon gutters.']);
    case 'bo_kite': use(s, 'bo_kite'); stat(p, 'happiness', 3); return rng.pick(['You cut three kites before yours was cut.', 'Glass-coated string, and a cut finger.', 'The whole roof of the chawl shouting at once.']);
    case 'bo_school': g.studyUntil = s.year + 4; p.trade = occupation(s, p); return 'A slate, a primer, and forty boys chanting the tables.';
    case 'bo_english': spend(s, p, P$(s, 30), 'School fees'); g.studyUntil = s.year + 5; g.englishNext = true; p.trade = occupation(s, p); return 'A uniform, English grammar, Shakespeare, and the matriculation examination at the end of it.';
    case 'bo_night': spend(s, p, P$(s, 10), 'Night-school fees'); g.studyUntil = s.year + 3; g.englishNext = true; p.trade = occupation(s, p); return 'Three nights a week at the Social Service League’s night school, after the shift.';
    case 'bo_study': use(s, 'bo_study'); stat(p, 'smarts', 4); return 'By the light of the kerosene lamp, with the neighbours’ radio through the wall.';
    case 'bo_trade': { const t = BO_TRADE_BY_ID[arg!]!; g.trade = { id: t.id, skill: 15, since: s.year }; p.trade = occupation(s, p); return `You have taken up work: ${t.name.toLowerCase()}. ${t.desc}`; }
    case 'bo_work': use(s, 'bo_work'); stat(p, 'health', -3); g.trade!.skill = Math.min(100, g.trade!.skill + 4); return 'Double shifts, and the whole family asleep when you come home.';
    case 'bo_quit': delete g.trade; p.trade = occupation(s, p); return 'You have given it up.';
    case 'bo_girni': use(s, 'bo_girni'); return startShift(s, p, 'girni');
    case 'bo_studio': use(s, 'bo_studio'); return startShift(s, p, 'studio');
    case 'bo_jobber': g.oldTrade = g.trade; delete g.trade; g.career = { track: 'mill', rank: 0, since: s.year }; p.trade = occupation(s, p); return 'At the gate at dawn, you choose who works today. They bring you their wages, their quarrels and their daughters’ weddings.';
    case 'bo_togirangaon': moveTo(s, p, GIRANGAON); return 'One room, a shared tap, a shared latrine, and the mill siren at half past five.';
    case 'bo_tofort': spend(s, p, P$(s, 400), 'A deposit on a flat'); moveTo(s, p, FORT); g.standing = clamp(g.standing + 3); return 'A flat with a balcony, near the Flora Fountain.';
    case 'bo_tokalbadevi': moveTo(s, p, KALBADEVI); return 'Above a cloth shop, with the bazaar noise all day.';
    case 'bo_tokonkan': moveTo(s, p, KONKAN); return 'The coastal steamer to Ratnagiri, and the walk inland to the village.';
    case 'bo_pray': use(s, 'bo_pray'); ext(p, 'stress', -3); stat(p, 'happiness', 2); return g.faith === 'zoroastrian' ? 'The sacred fire, sandalwood, and the priests in white.' : g.faith === 'muslim' ? 'Friday prayers at the Minara mosque, and kebabs after.' : g.faith === 'catholic' ? 'The Latin mass, and the band practising in the parish hall.' : 'Flowers, coconut and the goddess of the island who gave the city its name.';
    case 'bo_chowpatty': use(s, 'bo_chowpatty'); stat(p, 'happiness', 3); return rng.pick(['Bhel puri in a leaf, and the sunset over Malabar Hill.', 'A political meeting on the sands — someone always is speaking at Chowpatty.', 'Kulfi, and the whole city out for the breeze.']);
    case 'bo_cinema': use(s, 'bo_cinema'); spend(s, p, P$(s, 0.25), 'The cinema'); stat(p, 'happiness', 4); return hist(s) && s.year < 1931 ? 'A silent film, a harmonium player, and a man reading out the titles for those who could not.' : rng.pick(['A stunt picture: a masked heroine on a train roof.', 'A mythological, and the whole audience folding their hands when the god appeared.', 'A social picture about a village girl in the city, with seven songs.']);
    case 'bo_public': g.career = { track: 'public', rank: 0, since: s.year }; p.trade = occupation(s, p); return 'A white khadi cap, a Congress membership of four annas, and meetings every evening.';
    case 'bo_promote': return promote(s, p);
    case 'bo_leavecareer': { const was = g.career?.track; delete g.career; if (was === 'mill' && g.oldTrade) { g.trade = g.oldTrade; delete g.oldTrade; } p.trade = occupation(s, p); return 'You have stepped down.'; }
    case 'bo_campaign': return startCampaign(s, p);
    case 'bo_marry': return marry(s, p);
    default: return 'Not now.';
  }
}

function moveTo(s: GameState, p: Person, place: string): void {
  const g = BOS(s);
  use(s, 'bo_moveyear');
  g.place = place; p.city = place;
  if (g.trade) { const t = BO_TRADE_BY_ID[g.trade.id]!; if ((t.town && place === KONKAN) || (t.village && place !== KONKAN)) delete g.trade; }
  p.trade = occupation(s, p);
}

function promote(s: GameState, p: Person): string {
  const g = BOS(s);
  const rng = R(s);
  use(s, 'bo_promote');
  const t = g.career!.track;
  const next = BO_TRACKS[t][g.career!.rank + 1]!;
  const chance = clamp(0.3 + (g.standing - next.standing) / 60 + (p.stats.smarts - (next.smarts ?? 40)) / 150 + (rich(g) ? 0.06 : 0), 0.06, 0.75);
  if (!rng.chance(chance)) { g.standing = clamp(g.standing - 1); return t === 'mill' ? 'The owner gave it to his nephew.' : 'The party chose someone else.'; }
  g.career!.rank += 1; g.career!.since = s.year;
  g.standing = clamp(g.standing + 5);
  p.trade = occupation(s, p);
  if (next.id === 'manager') { p.flags.boManager = 1; ext(p, 'fame', 8); addFact(s, p.id, 'fame', 'rose from the mill floor to manage a Bombay mill', true, [], 8); }
  if (next.id === 'minister') { p.flags.boMinister = 1; ext(p, 'fame', 14); addFact(s, p.id, 'fame', 'was a minister of the Bombay government', true, [], 9); }
  log(s, `I became ${next.title}.`, 'big');
  return `You are ${next.title} now.`;
}

function marry(s: GameState, p: Person): string {
  const g = BOS(s);
  const rng = R(s);
  use(s, 'bo_marry');
  const sp = birth(s, { birthYear: s.year - (man(p) ? rng.int(15, 22) : rng.int(20, 30)), gender: man(p) ? 'female' : 'male', place: g.place, cls: g.cls });
  sp.sig = true; sp.flags.keep = 1;
  sp.trade = man(p) ? (rich(g) ? 'Keeping house' : g.cls === 'goan' ? 'Nurse' : 'Reeler in the mill') : rich(g) ? 'A broker' : g.cls === 'goan' ? 'A clerk' : 'Mill spinner';
  relate(s, p, sp, 'spouse', 'spouse', rng.int(35, 70), rng.int(35, 70)); p.spouseId = sp.id; sp.spouseId = p.id;
  spend(s, p, P$(s, rich(g) ? 800 : 40), 'The wedding');
  stat(p, 'happiness', 5);
  return `You married ${fullName(sp)}. ${g.faith === 'zoroastrian' ? 'The lagan at the Allbless Baug: the priests, the rice thrown at every vow, and a dinner on banana leaves.' : g.faith === 'muslim' ? 'The nikah before the qazi, and a feast of biryani for the whole street.' : g.faith === 'catholic' ? 'A white wedding at Gloria Church, the band playing, and a dance at the village club.' : 'A pandal in the chawl courtyard, the band, the feast, and seven steps round the fire.'}`;
}

// ------------------------------------------------------------ the mill and the studio (played as situations)
function startShift(s: GameState, p: Person, kind: 'girni' | 'studio'): string {
  const g = BOS(s);
  const rng = R(s);
  const deck = kind === 'girni' ? 'bo_girni' : 'bo_studio';
  const cards = rng.shuffle([...deckCards(s, deck)]).slice(0, 3).map((c) => c.id);
  const names = shiftNames(s, p);
  names.boss = kind === 'girni' ? 'the jobber' : 'the director';
  s.shift = {
    kind, track: g.trade?.id ?? kind, decks: [deck], cards, step: 0, score: 0, ok: 0, perf: 0, earned: 0, names, notes: [],
    tier: Math.round(clamp(25 + (g.trade?.skill ?? 0) / 2 + (kind === 'girni' ? g.shifts : g.films * 3 + p.stats.looks / 8))),
    camp: { id: `${kind}${s.year}`, name: kind === 'girni' ? 'A shift at the mill' : 'A picture', where: kind === 'girni' ? 'the mill' : 'the studio', days: 1, kind, won: true, role: 'soldier', how: 'volunteer', valour: 0, plunder: 0, ransom: 0 },
  };
  return kind === 'girni' ? 'GIRNI' : 'STUDIO';
}
function finishWork(s: GameState, p: Person, sh: ActiveShift): string {
  const g = BOS(s);
  const rng = R(s);
  const camp = sh.camp!;
  if (sh.kind === 'girni') {
    g.shifts += 1;
    if (g.trade) g.trade.skill = Math.min(100, g.trade.skill + 1 + camp.valour);
    if (camp.fell || p.stats.health <= 0) { if (!survivesAll(s, p) && rng.chance(0.3)) { playerDies(s, 'Caught in the machinery'); return 'The belt caught your sleeve.'; } p.stats.health = Math.max(15, p.stats.health); }
    const bonus = Math.round(P$(s, 2 + camp.valour * 3));
    pay(s, p, bonus, 'Work', 'Piece-work over the standard');
    g.standing = clamp(g.standing + (camp.valour >= 3 ? 1 : 0));
    return camp.valour >= 3 ? `A good shift: ${money(s, bonus)} over the standard, and the jobber noticed.` : `Ten hours, and ${money(s, bonus)} over the standard.`;
  }
  g.films += 1;
  if (g.trade) g.trade.skill = Math.min(100, g.trade.skill + 1 + camp.valour);
  const fee = Math.round(P$(s, 40 + camp.valour * 60));
  pay(s, p, fee, 'Work', 'Your fee for a picture');
  const lines = [`The picture is finished: ${money(s, fee)}.`];
  if (camp.valour >= 3) { ext(p, 'fame', 3); g.standing = clamp(g.standing + 2); lines.push('It ran for twenty-five weeks — a silver jubilee.'); }
  if (g.films >= 6 && camp.valour >= 2 && !p.flags.boStar) { p.flags.boStar = 1; ext(p, 'fame', 10); addFact(s, p.id, 'fame', 'was a star of the Bombay films', true, [], 8); lines.push('Your face is on the posters at every cinema in the city. You are a star.'); }
  return lines.join(' ');
}
SHIFT_HOOKS.girni = finishWork;
SHIFT_HOOKS.studio = finishWork;

// ------------------------------------------------------------ the movement (played as situations)
function startCampaign(s: GameState, p: Person): string {
  const g = BOS(s);
  const rng = R(s);
  const w = campaignFor(s)!;
  use(s, 'bo_campaign');
  const pick = (deck: string, taken: string[]) => { const pl = deckCards(s, deck).filter((c) => !taken.includes(c.id)); return pl.length ? rng.pick(pl).id : undefined; };
  const decks = ['bo_march', 'bo_clash', 'bo_named', 'bo_after'];
  const cards: string[] = [];
  for (const d of decks) { const id = d === 'bo_named' ? `bo_named.${w.card}` : pick(d, cards); if (id) cards.push(id); }
  const names = shiftNames(s, p);
  names.boss = 'the volunteer captain';
  s.shift = {
    kind: 'satyagraha', track: careerRank(g)?.id ?? 'volunteer', decks, cards, step: 0, score: 0, ok: 0, perf: 0, earned: 0, names, notes: [],
    tier: Math.round(clamp(25 + g.campaigns * 4 + g.standing / 4)),
    camp: { id: `${w.id}${s.year}`, name: w.name, where: w.where, days: 0, kind: 'soldier', won: w.won, role: 'soldier', how: 'volunteer', valour: 0, plunder: 0, ransom: 0 },
  };
  return 'SATYAGRAHA';
}
function finishCampaign(s: GameState, p: Person, sh: ActiveShift): string {
  const camp = sh.camp!;
  const g = BOS(s);
  const rng = R(s);
  const w = campaignFor(s);
  const deadly = w?.deadly ?? 1;
  if (camp.fell || p.stats.health <= 0 || (rng.chance(0.015 * deadly) && !survivesAll(s, p))) {
    if (survivesAll(s, p)) p.stats.health = Math.max(15, p.stats.health);
    else { playerDies(s, w?.id === 'tilak' || w?.id === 'quit' || w?.id === 'mutiny' ? 'Shot when the police fired on the crowd' : 'Beaten by the police, and never recovered'); return 'A martyr of the movement. Your name is on a plaque in the lane.'; }
  }
  g.campaigns += 1;
  if (w?.id === 'salt') p.flags.boSalt = 1;
  if (w?.id === 'quit') p.flags.boQuit = 1;
  const lines: string[] = [];
  g.standing = clamp(g.standing + 3 + Math.min(6, camp.valour * 2));
  if (camp.valour >= 2 && rng.chance(0.35 + camp.valour * 0.05)) {
    const yrs = w?.id === 'quit' ? 2 : 1;
    g.jailUntil = s.year + yrs + 1; p.flags.boJail = 1; p.trade = occupation(s, p);
    lines.push(`Arrested, and sentenced to ${yrs === 1 ? 'a year' : `${yrs} years`} in Yerawada — where Gandhi is, or will be. In the movement, jail is a badge.`);
  }
  if (g.career?.track === 'public' && g.career.rank === 0 && g.standing >= 30 && rng.chance(0.25)) { g.career.rank = 1; g.career.since = s.year; p.trade = occupation(s, p); lines.push('The ward has asked you to stand for the Municipal Corporation — and you won.'); }
  log(s, `I joined the movement: ${camp.name}.`, 'good');
  return ['You did your part.', ...lines].join(' ');
}
SHIFT_HOOKS.satyagraha = finishCampaign;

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
export function boYear(s: GameState): string[] {
  const p = player(s);
  if (!p.alive) return [];
  const g = BOS(s);
  if (s.shift) autoShift(s);
  if (!p.alive) return g.news;
  const accounts = yearMoney(s, p);
  snapshot(s, s.year % 10 === 0 ? 'decade' : 'year', `New year ${s.year + 1}`);
  s.prevUse = s.yearUse; s.yearUse = {};
  s.year += 1;
  s.journal.push({ year: s.year, age: ageOf(s, p), lines: [] });
  g.news = accounts ? [accounts] : [];
  if (g.hard) g.hard -= 1;
  delete g.strike;
  if (g.jailUntil !== undefined && s.year >= g.jailUntil) { delete g.jailUntil; p.trade = occupation(s, p); news(s, 'Released from Yerawada. The whole lane came to the station with garlands.', 'good'); }
  if (g.studyUntil && s.year >= g.studyUntil) { delete g.studyUntil; g.literate = true; if (g.englishNext) { g.english = true; delete g.englishNext; news(s, 'You have passed the matriculation examination. The offices of the Fort are open to you now.', 'big'); } else news(s, 'You can read and write now.', 'big'); stat(p, 'smarts', 3); }
  if (g.career && g.career.rank >= 1) g.standing = clamp(g.standing + 1);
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
  const g = BOS(s);
  const rng = R(s);
  const h = head(s, p);
  const house = household(s, h);
  const hh = house.reduce((n, x) => n + (ageOf(s, x) < 12 ? 0.4 : 1), 0);
  const notes: string[] = [];
  const pl = hist(s) ? priceLevel(s.year) : 1;
  const lean = hard(s) ? 0.8 : 1;
  let income = 0;
  const away = jailed(s) ? 0 : g.strike ? 0.5 : 1;
  if (g.trade && !studying(s) && ageOf(s, p) >= 12 && !g.career) {
    const t = BO_TRADE_BY_ID[g.trade.id]!;
    const earn = Math.round(RS(t.pay * (0.55 + g.trade.skill / 120) * (useCount(s, 'bo_work') ? 1.2 : 1) * away) * pl * lean);
    if (earn > 0) { pay(s, h, earn, 'Work', `A year as a ${t.name.toLowerCase()}`); income += earn; }
    g.trade.skill = Math.min(100, g.trade.skill + 1);
  }
  const r = careerRank(g);
  if (r && r.pay && !jailed(s)) { const earn = Math.round(RS(r.pay) * pl); pay(s, h, earn, 'Work', `As ${r.title.split(' — ')[0]}`); income += earn; }
  if (rich(g) && ageOf(s, h) >= 16) { const rent = Math.round(RS(g.cls === 'parsi' ? 800 : 600) * pl * lean); pay(s, h, rent, 'Property', 'Rents from property, and dividends'); income += rent; }
  if (!r && !g.trade && !studying(s) && ageOf(s, p) >= 15 && !jailed(s)) { const earn = Math.round(RS(man(p) ? rng.int(140, 170) : rng.int(80, 100)) * pl * lean); pay(s, h, earn, 'Work', man(p) ? 'Casual work at the docks and the markets' : 'Piecework at home: rolling bidis, sewing'); income += earn; }
  const sp = person(s, h.spouseId);
  if (sp?.alive && ageOf(s, sp) >= 15 && ageOf(s, sp) <= 60) {
    const [lo, hi] = man(sp) ? (rich(g) ? [1500, 2500] : g.cls === 'goan' ? [350, 450] : [200, 240]) : rich(g) ? [0, 0] : g.cls === 'goan' ? [300, 380] : [100, 130];
    if (hi > 0) { const add = Math.round(RS(rng.int(lo, hi)) * pl * lean); pay(s, h, add, 'Work', `${sp.first}’s ${man(sp) ? 'earnings' : 'wages'}`); income += add; }
  }
  let tax = 0;
  if (ageOf(s, h) >= 16 && rich(g)) { tax = Math.round(income * 0.04); pay(s, h, -tax, 'Tax', 'Income tax'); }
  const rent = g.place === FORT ? 300 : g.place === KALBADEVI ? 80 : g.place === GIRANGAON ? 50 : 0;
  const keep = g.place === KONKAN ? 0.6 : 1;
  const extra = (g.cls === 'parsi' ? 600 : g.cls === 'bania' ? 400 : 0) * (man(h) ? 1 : 0.5);
  const living = Math.round(RS(hh * KEEP_ADULT * keep + rent + extra) * pl);
  pay(s, h, -living, 'Living', `Rice, dal, kerosene, cloth${rent ? ', the rent' : ''} and the rest for ${s.year}`);
  if (hard(s)) notes.push('A hard year.');
  if (h.cash < 0) notes.push(g.place === GIRANGAON ? 'We owe the Pathan moneylender — at seventy-five per cent.' : 'We are in debt to the marwari.');
  for (const t of notes) log(s, t, 'neutral');
  return [`${s.year}: ${money(s, income)} came in; the household cost ${money(s, living + tax)}.`, ...notes].join(' ');
}

function people(s: GameState, p: Person): void {
  const g = BOS(s);
  const rng = R(s);
  const y = s.year;
  const H$ = hist(s);
  const plague = H$ && y >= 1896 && y <= 1902 && inTown(g) ? (y <= 1899 ? 2 : 1.4) : 1;
  const flu = H$ && y === 1918 ? 2.5 : 1;
  const m = plague * flu;
  for (const o of Object.values(s.people)) {
    if (!o.alive || o.id === p.id || o.country !== BO_C) continue;
    const a = ageOf(s, o);
    const q = (a < 1 ? 0.15 : a < 5 ? 0.03 : a < 15 ? 0.005 : 0.007 * Math.exp(0.06 * (a - 20))) * m;
    const fam = p.rels[o.id] && ['parent', 'child', 'spouse', 'sibling'].includes(p.rels[o.id]!.kind);
    if (rng.chance(Math.min(0.6, q)) && !(fam && cheatOn(s, 'protectFamily'))) {
      o.alive = false; o.deathYear = y;
      o.deathCause = flu > 1 ? 'The influenza' : plague > 1 ? 'The plague' : a < 5 ? rng.pick(['Cholera', 'Smallpox', 'Fever']) : a > 60 ? 'Old age' : rng.pick(['Tuberculosis', 'Cholera', 'Malaria', 'Typhoid']);
      if (p.rels[o.id]) news(s, `${fullName(o)} died (${o.deathCause.toLowerCase()}).`, fam ? 'bad' : 'neutral');
      if (fam) stat(p, 'happiness', -12);
      if (fam && p.parents.includes(o.id) && o.cash > 0) { pay(s, p, o.cash, 'Inheritance', `From ${fullName(o)}`); o.cash = 0; }
    }
  }
  const sp = person(s, p.spouseId);
  const mother = p.gender === 'female' ? p : sp?.gender === 'female' ? sp : undefined;
  const father = mother === p ? sp : p;
  if (sp?.alive && mother && father && ageOf(s, mother) >= 15 && ageOf(s, mother) <= 42 && rng.chance(0.23)) {
    const kid = birth(s, { birthYear: y, parents: [father, mother], place: g.place, last: father.last, cls: g.cls });
    kid.sig = true; kid.trade = 'Child'; kid.flags.keep = 1;
    relate(s, p, kid, 'child', 'parent', 90, 90);
    relate(s, sp, kid, 'child', 'parent', 90, 90);
    news(s, `${kid.first} was born${g.faith === 'hindu' ? ', and named on the twelfth day, with the baby in a cradle and the women singing' : ''}.`, 'big');
    if (mother === p && !survivesAll(s, p) && rng.chance(0.01)) { playerDies(s, 'Childbed'); return; }
  }
  const age = ageOf(s, p);
  applyYearCheats(s, p);
  stat(p, 'health', ((85 - Math.max(0, age - 25) * 0.9) - p.stats.health) * 0.25 - (g.trade && BO_TRADE_BY_ID[g.trade.id]!.kind === 'girni' ? 1 : 0));
  if (age > 30) stat(p, 'looks', -rng.float(0, 1.1));
  const q = (age < 1 ? 0.1 : age < 5 ? 0.02 : age < 15 ? 0.004 : 0.006 * Math.exp(0.06 * (age - 20))) * clamp(Math.exp((60 - p.stats.health) / 25), 0.4, 6) * m;
  if (!survivesAll(s, p) && (p.stats.health <= 0 || rng.chance(Math.min(0.6, q)))) { playerDies(s, flu > 1 ? 'The influenza of 1918' : plague > 1 ? 'The plague' : age > 60 ? 'Old age' : rng.pick(['Tuberculosis', 'Cholera', 'Malaria'])); return; }
  if (survivesAll(s, p) && p.stats.health <= 0) p.stats.health = 1;
}

function chronicle(s: GameState, p: Person): void {
  const g = BOS(s);
  if (!hist(s)) return;
  for (const c of BO_CHRONICLE) {
    if (c.y !== s.year || g.seen.includes(c.id)) continue;
    g.seen.push(c.id);
    news(s, c.text, c.tone);
    switch (c.fx) {
      case 'plague': if (inTown(g)) { g.hard = Math.max(g.hard ?? 0, 1); stat(p, 'happiness', -4); } break;
      case 'tilak': if (g.trade && BO_TRADE_BY_ID[g.trade.id]!.kind === 'girni') g.strike = true; break;
      case 'film': if (inTown(g)) stat(p, 'happiness', 2); break;
      case 'war': g.hard = Math.max(g.hard ?? 0, 1); break;
      case 'flu': g.hard = Math.max(g.hard ?? 0, 1); break;
      case 'strike': if (g.trade && BO_TRADE_BY_ID[g.trade.id]!.kind === 'girni') { g.strike = true; g.hard = Math.max(g.hard ?? 0, 1); p.flags.boStrike = 1; news(s, 'You are out with everyone else. The union’s soup kitchens, the pawnshop, and the red flag over the mill gate.', 'bad'); } break;
      case 'docks': if (g.place === FORT || g.trade?.id === 'docker') { g.hard = Math.max(g.hard ?? 0, 1); stat(p, 'happiness', -6); } break;
      case 'freedom': stat(p, 'happiness', 10); if (inTown(g)) p.flags.boMidnight = 1; break;
      default: break;
    }
  }
  if (s.year === 1898 && inTown(g) && !g.seen.includes('plagueyears')) { g.seen.push('plagueyears'); p.flags.boPlague = 1; }
}

function rollAlt(s: GameState): void {
  const g = BOS(s);
  const rng = R(s);
  g.altWar ??= {};
  if (rng.chance(0.07)) g.altWar[s.year] = rng.pick(['the salt tax', 'the mill owners', 'the new press law', 'the land revenue', 'the tram fares']);
  for (const k of Object.keys(g.altWar)) if (Number(k) < s.year - 3) delete g.altWar[Number(k)];
}

/** Plain numbers for the screen. */
export function boView(s: GameState) {
  const g = BOS(s);
  const p = player(s);
  const w = campaignFor(s);
  const r = careerRank(g);
  return {
    year: yearLabel(s.year), ruler: rulerOf(s.year), cls: BO_CLASS_NAME[g.cls], faith: BO_FAITH_NAME[g.faith], place: placeName(s, g),
    literate: !!g.literate, english: !!g.english, studying: g.studyUntil, standing: Math.round(g.standing), jail: jailed(s) ? g.jailUntil : undefined, strike: !!g.strike,
    trade: g.trade ? { ...g.trade, name: BO_TRADE_BY_ID[g.trade.id]!.name } : undefined, career: r?.title, campaign: w ? { name: w.name, where: w.where } : undefined, hard: hard(s),
    films: g.films, shifts: g.shifts, campaigns: g.campaigns, news: g.news, purse: purse(s, p),
  };
}

export function boHeir(s: GameState, h: Person): void {
  const g = BOS(s);
  delete g.career; delete g.studyUntil; delete g.oldTrade; delete g.jailUntil; delete g.strike; delete g.englishNext;
  if (g.trade && BO_TRADE_BY_ID[g.trade.id]!.who === 'men' && !man(h)) delete g.trade;
  if (g.trade && BO_TRADE_BY_ID[g.trade.id]!.who === 'women' && man(h)) delete g.trade;
  if (g.trade && BO_TRADE_BY_ID[g.trade.id]!.english) delete g.trade;
  if (g.cls === 'girangaon' || g.cls === 'mahar') delete g.literate;
  delete g.english;
  g.films = 0; g.shifts = 0; g.campaigns = 0;
  g.standing = Math.round(g.standing * 0.7);
  h.trade = occupation(s, h);
}
ERA_HOOKS.boHeir = boHeir;
