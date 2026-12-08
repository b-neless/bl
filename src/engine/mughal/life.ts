// Mughal Agra: a life from 1600, lived a year at a time, from the last years of
// Akbar through Jahangir's chain of justice, the Taj Mahal and the new city at
// Delhi, the war of succession and Aurangzeb's long reign, the Marathas, Nadir
// Shah, the East India Company, and the rising of 1857 that ended the dynasty.
// Work in the imperial workshops and travel with the caravans to Surat (both
// played as situations); go to war (played as situations); rise as a mansabdar,
// in the Persian chancery, as a qazi — or as a sepoy of the Company. The rules of
// the time apply: women of good family kept purdah and held no office; the qazis
// were Sunni scholars; Aurangzeb taxed non-Muslims with the jizya from 1679 to
// 1720; when a noble died, the Emperor's officers seized his estate. Deterministic:
// R(s) only.
import type { GameState, Person, Gender, ActiveShift } from '../types.js';
import type { MgState, MgPrince } from './mgtypes.js';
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
  RUP, MG_START, MG_C, DELHI, VILLAGE, MG_CLASS_NAME, MG_FAITH_NAME, muslim, rulerOf, MG_CHRONICLE, mgWarIn, MG_TRADES, MG_TRADE_BY_ID,
  MG_TRACKS, priceLevel, LAND_YIELD, KEEP_ADULT, PASSAGE, MADRASA, HAJJ,
  type MgClass, type MgFaith, type MgWar, type MgRank,
} from '../../content/mughal.js';

export function MS(s: GameState): MgState { if (!s.mug) throw new Error('Not a Mughal game'); return s.mug; }
export const yearLabel = (y: number): string => `${y}`;
const man = (p: Person) => p.gender === 'male';
export function careerRank(g: MgState): MgRank | undefined { return g.career ? MG_TRACKS[g.career.track][g.career.rank] : undefined; }
const hist = (s: GameState) => MS(s).history === 'historical';
/** Where the Emperor holds court: Agra, then the new city at Delhi from 1648. */
export const courtCity = (s: GameState): string => (hist(s) && s.year >= 1648 ? DELHI : 'Agra');
const city = (g: MgState) => g.place === 'Agra' || g.place === DELHI;
const PRISONS = ['Gwalior fort', 'the Andaman Islands'];
const PRINCE_NAME: Record<MgPrince, string> = { dara: 'Prince Dara Shikoh', shuja: 'Prince Shuja', aurangzeb: 'Prince Aurangzeb', murad: 'Prince Murad Bakhsh' };

const SURNAMES: Record<string, readonly string[]> = {
  sunni: ['Ansari', 'Qureshi', 'Siddiqui', 'Shaikh', 'Faruqi', 'Usmani', 'Abbasi', 'Malik'],
  sunniScholar: ['Bukhari', 'Gilani', 'Thanesari', 'Sirhindi', 'Dehlavi', 'Badauni'],
  sunniNoble: ['Khan', 'Beg', 'Mirza'],
  shia: ['Tehrani', 'Isfahani', 'Shirazi', 'Mashhadi', 'Naqvi', 'Rizvi', 'Jafri', 'Kazmi'],
  shiaNoble: ['Mirza', 'Khan'],
  hindu: ['Yadav', 'Kushwaha', 'Lodhi', 'Baghel', 'Saini', 'Chaudhary'],
  hinduArtisan: ['Prajapati', 'Vishwakarma', 'Soni', 'Kori', 'Kasera'],
  hinduMerchant: ['Agarwal', 'Gupta', 'Khatri', 'Mahajan', 'Seth', 'Goel'],
  hinduScholar: ['Mathur', 'Saxena', 'Srivastava', 'Nigam', 'Mishra', 'Tiwari', 'Shukla', 'Pandey'],
  hinduNoble: ['Rathore', 'Kachhwaha', 'Chauhan', 'Sisodia', 'Hada', 'Bundela'],
  jain: ['Jain', 'Shah', 'Mehta', 'Kothari', 'Bothra', 'Lodha', 'Shrimal'],
};
const GIVEN: Record<MgFaith, { male: readonly string[]; female: readonly string[] }> = {
  sunni: { male: ['Muhammad', 'Ahmad', 'Abdullah', 'Yusuf', 'Karim', 'Rahim', 'Salim', 'Hasan', 'Ibrahim', 'Inayat', 'Nizam', 'Fazl'], female: ['Fatima', 'Ayesha', 'Khadija', 'Zainab', 'Hamida', 'Ruqaiya', 'Salima', 'Mehrunnisa', 'Zubaida', 'Amina', 'Gulbadan', 'Roshan'] },
  shia: { male: ['Ali', 'Husain', 'Abbas', 'Jafar', 'Reza', 'Mahdi', 'Taqi', 'Qasim', 'Ghiyas', 'Kazim'], female: ['Fatima', 'Zahra', 'Masuma', 'Sakina', 'Zainab', 'Nargis', 'Shirin', 'Asmat'] },
  hindu: { male: ['Ram', 'Gopal', 'Mohan', 'Kishan', 'Shyam', 'Hari', 'Govind', 'Madho', 'Sundar', 'Bhagwan', 'Tulsi', 'Kesho'], female: ['Sita', 'Radha', 'Ganga', 'Parvati', 'Kamla', 'Lakshmi', 'Savitri', 'Durga', 'Jamuna', 'Champa', 'Meera', 'Rukmini'] },
  jain: { male: ['Banarasi', 'Hiranand', 'Shantidas', 'Virji', 'Kharag', 'Mulchand', 'Manik', 'Rupchand'], female: ['Rajul', 'Chandana', 'Sushila', 'Kesar', 'Mohini', 'Jaywanti', 'Padma'] },
};
function stockOf(cls: MgClass, faith: MgFaith): string {
  if (faith === 'jain') return 'jain';
  if (faith === 'shia') return cls === 'noble' ? 'shiaNoble' : 'shia';
  if (faith === 'sunni') return cls === 'noble' ? 'sunniNoble' : cls === 'scholar' ? 'sunniScholar' : 'sunni';
  return cls === 'noble' ? 'hinduNoble' : cls === 'scholar' ? 'hinduScholar' : cls === 'merchant' ? 'hinduMerchant' : cls === 'artisan' ? 'hinduArtisan' : 'hindu';
}
/** Women were known by their own name and a title: Begum, Bibi, Kanwar, Devi, Bai. */
export function womanName(stock: string): string {
  return stock === 'sunniNoble' || stock.startsWith('shia') ? 'Begum' : stock.startsWith('sunni') ? 'Bibi' : stock === 'hinduNoble' ? 'Kanwar' : stock === 'jain' ? 'Bai' : 'Devi';
}
function birth(s: GameState, o: { birthYear: number; gender?: Gender; parents?: Person[]; place: string; first?: string; last?: string; cls: MgClass; faith: MgFaith }): Person {
  const x = makePerson(s, { birthYear: o.birthYear, country: MG_C, city: o.place, wealthClass: 1, ...(o.parents ? { parents: o.parents } : {}), ...(o.gender ? { gender: o.gender } : {}), ...(o.first ? { first: o.first } : {}) });
  const given = GIVEN[o.faith];
  if (!o.first) { const taken = takenNames(s, o.parents ?? []); const pool = (x.gender === 'male' ? given.male : given.female).filter((n) => !taken.has(n)); x.first = R(s).pick(pool.length ? pool : x.gender === 'male' ? given.male : given.female); }
  const stock = stockOf(o.cls, o.faith);
  x.last = x.gender === 'female' ? womanName(stock) : o.last ?? R(s).pick(SURNAMES[stock]!);
  if (!o.parents?.length) { const rng = R(s); x.look.skin = o.faith === 'shia' ? rng.int(1, 4) : rng.int(2, 5); x.look.hairColor = rng.pick([0, 0, 0, 1]); x.look.eyes = rng.pick([4, 4, 4, 0, 2]); }
  return x;
}

// ------------------------------------------------------------ a new life
export interface MgStart { seed?: number; first?: string; gender?: Gender; cls?: MgClass; faith?: MgFaith; start?: 'born' | 'youth' | 'adult'; history?: 'historical' | 'alternate' }
const START: Record<MgClass, { cash: number; standing: number; trade?: string; land: number; father: string }> = {
  peasant: { cash: 8, standing: 10, trade: 'farmer', land: 10, father: 'Peasant farmer' },
  artisan: { cash: 20, standing: 15, trade: 'weaver', land: 0, father: 'Weaver' },
  merchant: { cash: 800, standing: 30, trade: 'trader', land: 0, father: 'Merchant' },
  scholar: { cash: 100, standing: 30, land: 0, father: 'Clerk in the imperial offices' },
  noble: { cash: 3000, standing: 55, land: 0, father: 'Mansabdar of 500' },
};

export function newMgGame(o: MgStart = {}): GameState {
  const seed = (o.seed ?? Math.floor(Math.random() * 2 ** 31)) >>> 0;
  const s = emptyState(seed, MG_START);
  s.era = 'mughal';
  const rng = R(s);
  const faith: MgFaith = o.faith ?? 'sunni';
  const cls: MgClass = faith === 'jain' && (o.cls === 'peasant' || o.cls === 'noble') ? 'merchant' : faith === 'shia' && o.cls === 'peasant' ? 'artisan' : o.cls ?? 'artisan';
  const st = START[cls];
  const place = cls === 'peasant' ? VILLAGE : 'Agra';
  const myAge = o.start === 'born' ? 0 : o.start === 'adult' ? 20 : 16;
  const fam = rng.pick(SURNAMES[stockOf(cls, faith)]!);
  const father = birth(s, { birthYear: MG_START - myAge - rng.int(22, 36), gender: 'male', place, last: fam, cls, faith });
  const mother = birth(s, { birthYear: MG_START - myAge - rng.int(16, 25), gender: 'female', place, cls, faith });
  relate(s, father, mother, 'spouse', 'spouse', rng.int(40, 75)); father.spouseId = mother.id; mother.spouseId = father.id;
  const me = birth(s, { birthYear: MG_START - myAge, parents: [father, mother], place, last: fam, cls, faith, ...(o.gender ? { gender: o.gender } : {}), ...(o.first ? { first: o.first } : {}) });
  s.playerId = me.id; me.wasPlayer = true; me.sig = true;
  relate(s, me, father, 'parent', 'child', 70, 80);
  relate(s, me, mother, 'parent', 'child', 80, 85);
  for (let i = 0; i < rng.int(1, 4); i++) {
    const sb = birth(s, { birthYear: Math.max(mother.birthYear + 15, MG_START - rng.int(Math.max(0, myAge - 8), myAge + 8)), parents: [father, mother], place, last: fam, cls, faith });
    if (ageOf(s, sb) < 0) continue;
    relate(s, me, sb, 'sibling', 'sibling', rng.int(45, 80)); sb.sig = true; sb.flags.keep = 1;
  }
  for (const x of [father, mother]) { x.sig = true; x.flags.keep = 1; }
  father.trade = st.father;
  mother.trade = cls === 'peasant' ? 'Peasant farmer' : cls === 'artisan' ? 'Spinner' : 'Keeping house';
  const patron = birth(s, { birthYear: MG_START - rng.int(40, 58), gender: 'male', place, cls: cls === 'peasant' ? 'noble' : cls, faith: cls === 'peasant' ? rng.pick(['sunni', 'hindu'] as MgFaith[]) : faith });
  patron.trade = cls === 'peasant' ? 'The zamindar' : cls === 'noble' ? 'A great amir, your father’s patron' : cls === 'scholar' ? (muslim(faith) ? 'The qazi of the city' : 'The head clerk of the diwan’s office') : cls === 'merchant' ? (faith === 'jain' ? 'A great Jain banker' : 'The head of the merchants') : 'The master of the karkhana';
  distinct(s, patron, me, fam);
  patron.sig = true; patron.flags.keep = 1; patron.cash = RUP(3000);
  relate(s, me, patron, 'boss', 'coworker', 40, 35);
  for (let i = 0; i < 5; i++) {
    const nf: MgFaith = rng.chance(0.7) ? faith : rng.pick(['sunni', 'hindu'] as MgFaith[]);
    const n = birth(s, { birthYear: MG_START - myAge - rng.int(-4, 10), place, cls: cls === 'noble' ? 'artisan' : cls, faith: nf });
    distinct(s, n, me, fam);
    n.trade = ageOf(s, n) < 12 ? 'Child' : rng.pick(cls === 'peasant' ? ['Peasant farmer', 'Peasant farmer', 'Potter'] : ['Weaver', 'Water-carrier', 'Potter', 'Stonemason', 'Palanquin bearer', 'Cook']);
    n.sig = true; n.flags.keep = 1;
    if (myAge >= 6) relate(s, me, n, 'friend', 'friend', rng.int(35, 65));
  }
  const tradeId = st.trade && !man(me) && MG_TRADE_BY_ID[st.trade]!.who === 'men' ? 'embroiderer' : st.trade;
  s.mug = {
    cls, faith, history: o.history ?? 'historical', place, land: st.land, standing: st.standing, campaigns: 0, caravans: 0, shifts: 0, seen: [], news: [],
    ...(cls === 'scholar' && myAge >= 16 ? { learned: true } : {}),
    ...(tradeId && myAge >= 14 ? { trade: { id: tradeId, skill: 30, since: MG_START } } : {}),
    ...(cls === 'noble' && myAge >= 16 && man(me) ? { career: { track: 'army' as const, rank: 3, since: MG_START } } : {}),
  };
  if (myAge >= 16) me.cash = RUP(st.cash); else father.cash = RUP(st.cash);
  me.trade = occupation(s, me);
  log(s, `I was ${myAge ? `born ${myAge} years ago` : 'born'} ${place === VILLAGE ? 'in a village near Agra' : 'in Agra'}, to a ${MG_FAITH_NAME[faith].split(' (')[0]} family. ${MG_CLASS_NAME[cls]}.`, 'big');
  if (myAge > 0) log(s, `It is ${s.year}. ${cap(rulerOf(s.year))} reigns. I am ${fullName(me)}, ${myAge} years old.`, 'neutral');
  chronicle(s, me);
  snapshot(s, 'year', `Start · ${s.year}`);
  return s;
}
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
/** Strangers should not share your name, or your family’s. */
function distinct(s: GameState, x: Person, me: Person, fam: string): void {
  const rng = R(s);
  const pools = Object.values(GIVEN).map((g) => (x.gender === 'male' ? g.male : g.female));
  const pool = pools.find((q) => q.includes(x.first)) ?? pools[0]!;
  if (x.first === me.first) x.first = rng.pick(pool.filter((n) => n !== me.first));
  if (x.gender === 'male' && x.last === fam) { const stock = Object.values(SURNAMES).find((q) => q.includes(fam)); const alt = stock?.filter((n) => n !== fam) ?? []; if (alt.length) x.last = rng.pick(alt); }
}

// ------------------------------------------------------------ helpers
function household(s: GameState, p: Person): Person[] {
  const out = [p];
  const sp = person(s, p.spouseId);
  if (sp?.alive) out.push(sp);
  for (const id of p.children) { const c = person(s, id); if (c?.alive && ageOf(s, c) < 16) out.push(c); }
  for (const id of p.parents) { const c = person(s, id); if (c?.alive && ageOf(s, c) >= 55) out.push(c); }
  return out;
}
function supported(s: GameState, p: Person): boolean { return ageOf(s, p) < 16 && p.parents.some((id) => person(s, id)?.alive); }
function head(s: GameState, p: Person): Person { if (!supported(s, p)) return p; return p.parents.map((id) => person(s, id)).find((x) => x?.alive) ?? p; }
function spend(s: GameState, p: Person, f: number, what: string): void { const h = head(s, p); if (h === p) pay(s, p, -f, 'Living', what); else h.cash -= f; }
function purse(s: GameState, p: Person): number { return head(s, p).cash; }
function news(s: GameState, t: string, tone: 'good' | 'bad' | 'neutral' | 'big' = 'neutral'): void { log(s, t, tone); MS(s).news.push(t); }
const P$ = (s: GameState, n: number) => Math.round(RUP(n) * (hist(s) ? priceLevel(s.year) : 1));
const studying = (s: GameState) => (MS(s).studyUntil ?? 0) > s.year;
export function placeName(_s: GameState, g: MgState): string { return g.place; }
/** The years the Emperor and the court were away in the Deccan. */
const courtAway = (s: GameState) => hist(s) && s.year >= 1681 && s.year < 1707;
const noEmperor = (s: GameState) => hist(s) && s.year >= 1858;
export const jizyaYear = (s: GameState) => hist(s) && s.year >= 1679 && s.year < 1720;
const tajYears = (s: GameState) => hist(s) && s.year >= 1632 && s.year <= 1653;
export function occupation(s: GameState, p: Person): string {
  const g = MS(s);
  const age = ageOf(s, p);
  if (g.prison) return g.place === 'Gwalior fort' ? 'A state prisoner in Gwalior fort' : 'A convict in the Andaman Islands';
  if (age < 6) return 'Child';
  if (age < 12) return 'At school';
  if (studying(s)) return man(p) ? 'Student of Persian and accounts' : 'Studying with a tutor';
  const r = careerRank(g);
  if (r) return r.title;
  if (g.trade) return MG_TRADE_BY_ID[g.trade.id]!.name;
  if (g.cls === 'noble') return man(p) ? 'A young nobleman at court' : 'A lady of the zenana';
  if (g.cls === 'scholar' && man(p)) return 'A young scholar';
  if (!man(p) && (g.cls === 'merchant' || g.cls === 'scholar')) return 'Keeping house';
  return 'Day labourer';
}
export function warFor(s: GameState, y = s.year): MgWar | undefined {
  const g = MS(s);
  const side = g.career?.track === 'sepoy' ? 'company' : 'mughal';
  if (g.history === 'historical') return mgWarIn(y, side);
  const c = g.altWar?.[y];
  return c && side === 'mughal' ? { id: `alt${y}`, from: y, to: y, name: `War with ${c}`, where: c, card: 'alt', won: true, side: 'mughal' } : undefined;
}
const hard = (s: GameState) => (MS(s).hard ?? 0) > 0;

// ------------------------------------------------------------ actions
export interface MgAction { id: string; label: string; group: string; locked?: string; hint?: string }
export function mgActions(s: GameState, p: Person): MgAction[] {
  const out: MgAction[] = [];
  const add = (id: string, label: string, group: string, locked?: string, hint?: string) => out.push({ id, label, group, ...(locked ? { locked } : {}), ...(hint ? { hint } : {}) });
  if (!p.alive) return out;
  const g = MS(s);
  const age = ageOf(s, p);
  const y = s.year;
  if (s.shift?.kind === 'karkhana' || s.shift?.kind === 'kafila' || s.shift?.kind === 'lashkar') { add('m_continue', s.shift.kind === 'karkhana' ? 'Back to the workshop' : s.shift.kind === 'kafila' ? 'Back to the caravan' : 'Back to the army', 'Now'); return out; }
  const once = (k: string, n = 1) => (useCount(s, k) >= n ? 'Done this year.' : undefined);
  const cash = purse(s, p);
  if (g.prison) {
    const X = 'Prison';
    add('m_endure', g.place === 'Gwalior fort' ? 'Pray, read and write verses' : 'Clear the jungle and survive', X, once('m_endure'));
    add('m_escape', 'Try to escape', X, once('m_escape'), g.place === 'Gwalior fort' ? 'The fort stands on a cliff three hundred feet high.' : 'The sea all around, and the jungle full of the islanders’ arrows.');
    return out;
  }
  const W = 'Work';
  if (age < 6) add('m_play', 'Play in the courtyard', W, once('m_play', 2));
  else if (age < 12) {
    add('m_school', muslim(g.faith) ? 'Go to the maktab at the mosque' : g.faith === 'jain' ? 'Go to the Jain school' : 'Go to the pathshala', W, once('m_school'), muslim(g.faith) ? 'The Qur’an by heart, the Persian alphabet, and the Gulistan of Saadi.' : 'Letters, sums and multiplication tables chanted aloud.');
    add('m_chores', g.place === VILLAGE ? 'Mind the buffaloes and scare the birds from the crop' : 'Fetch water and run errands in the bazaar', W, once('m_chores'));
  } else if (studying(s)) {
    add('m_study', 'Persian, Arabic and accounts', W, once('m_study'), `Until ${g.studyUntil}.`);
  } else {
    if (g.trade && !g.career) {
      const t = MG_TRADE_BY_ID[g.trade.id]!;
      add('m_work', `Work every hour as a ${t.name.toLowerCase()} (skill ${Math.round(g.trade.skill)})`, W, once('m_work'), 'More money and skill, at a cost to your health.');
      if (t.kind === 'karkhana') add('m_shift', tajYears(s) && g.place === 'Agra' ? 'Work a day on the Taj Mahal' : 'Work a day in the imperial workshops', W, once('m_shift', 2) ?? (city(g) ? undefined : 'The imperial workshops are in Agra and Delhi.'), `Days worked: ${g.shifts}.`);
      if (t.kind === 'kafila') add('m_caravan', g.place === 'Surat' ? 'Send a caravan up-country to Agra' : 'Go with a caravan to Surat', W, once('m_caravan') ?? (g.place === VILLAGE ? 'Not from the village.' : undefined), `Caravans: ${g.caravans}.`);
      add('m_quit', 'Give up your work', W);
    } else if (!g.career) {
      for (const t of MG_TRADES) {
        const lock = t.port && g.place !== 'Surat' ? 'Only in Surat.' : t.village && g.place !== VILLAGE ? 'Only in the village.' : !t.village && g.place === VILLAGE && t.id !== 'potter' && t.id !== 'weaver' && t.id !== 'spinner' ? 'You must go to the city for that.'
          : t.who === 'men' && !man(p) ? (g.cls === 'noble' || g.cls === 'scholar' || g.cls === 'merchant' ? 'A woman of your family keeps purdah.' : 'Men’s work, in these years.') : t.who === 'women' && man(p) ? 'Women’s work, in these years.'
          : t.cls && t.cls !== g.cls ? 'Sarrafs come from banking families.' : t.learned && !g.learned ? 'You must study first.' : t.persian && !g.learned && g.cls !== 'scholar' ? 'You need Persian letters.'
          : t.min && p.stats.smarts < t.min ? `Needs smarts ${t.min}.` : t.from && hist(s) && y < t.from ? `Not until ${t.from}.` : t.until && hist(s) && y >= t.until ? 'The Emperor no longer keeps an atelier.' : undefined;
        add(`m_trade:${t.id}`, `Take up work: ${t.name.toLowerCase()}`, 'Find work', lock, t.desc);
      }
    }
    if (!g.learned && age >= 12 && age <= 26 && g.place !== VILLAGE) {
      if (man(p)) add('m_madrasa', `${muslim(g.faith) ? 'Study at a madrasa' : 'Study Persian and accounts with a munshi'} (${money(s, P$(s, MADRASA))})`, W, p.stats.smarts < 45 ? 'Needs smarts 45.' : cash < P$(s, MADRASA) ? `You need ${money(s, P$(s, MADRASA))}.` : undefined, 'Three years: Persian prose and poetry, letter-writing, arithmetic and accounts — the keys to the empire’s offices.');
      else add('m_tutor', `Study with a tutor at home (${money(s, P$(s, MADRASA))})`, W, g.cls === 'peasant' || g.cls === 'artisan' ? 'Only the daughters of great or learned families were taught.' : p.stats.smarts < 45 ? 'Needs smarts 45.' : cash < P$(s, MADRASA) ? `You need ${money(s, P$(s, MADRASA))}.` : undefined, 'Persian poetry behind the screens of the zenana — like the princesses Jahanara and Zeb-un-Nissa.');
    }
  }
  // --- moving
  const G = 'Moving';
  if (age >= 16) {
    if (g.place === VILLAGE) add('m_tocity', `Move to ${courtCity(s)}`, G, once('m_moveyear'));
    if (city(g) && g.cls === 'peasant' && g.land > 0) add('m_tovillage', 'Go back to the village', G, once('m_moveyear'));
    if (g.place === 'Agra' && hist(s) && y >= 1648) add('m_todelhi', 'Follow the court to Shahjahanabad, the new city at Delhi', G, once('m_moveyear'));
    if (g.place === DELHI) add('m_toagra', 'Go back to Agra', G, once('m_moveyear'));
    if (g.place !== 'Surat') add('m_tosurat', `Go to Surat, the great port (${money(s, P$(s, PASSAGE))})`, G, once('m_moveyear') ?? (g.career ? 'Not while you hold a post.' : cash < P$(s, PASSAGE) ? `You need ${money(s, P$(s, PASSAGE))}.` : undefined), 'Six weeks by caravan, to the port where the pilgrim ships sail for Mecca and the English, the Dutch and the French keep their factories.');
    else add('m_return', `Go back to ${courtCity(s)}`, G, once('m_moveyear'));
  }
  // --- the court
  const C2 = 'The court';
  if (g.place === courtCity(s) && age >= 12 && !noEmperor(s)) {
    const away = courtAway(s) ? 'The Emperor and the whole court are in the Deccan.' : undefined;
    add('m_jharokha', 'See the Emperor at the jharokha window', C2, once('m_jharokha') ?? away ?? (hist(s) && y >= 1679 && y < 1707 ? 'The Emperor no longer shows himself at the window.' : undefined), 'Every morning at sunrise the Emperor shows himself at a window of the fort, and the crowd below bows.');
    if (hist(s) && y >= 1605 && y <= 1627 && g.place === 'Agra') add('m_chain', 'Ring the chain of justice', C2, once('m_chain'), 'Jahangir’s golden chain, with its sixty bells, from the fort down to the river.');
    add('m_darbar', 'Attend the darbar in the Hall of Public Audience', C2, once('m_darbar') ?? away ?? (!man(p) ? 'Women watch from behind the screens of the zenana.' : g.career && g.career.track !== 'sepoy' && (g.career.track !== 'army' || g.career.rank >= 3) ? undefined : g.standing < 40 ? 'Only nobles, officials and men of standing 40.' : undefined), 'The nobles stand in rows by rank, behind silver and gold rails; the Emperor sits above.');
    add('m_nazr', `Present a gift to a great noble (${money(s, P$(s, 20))})`, C2, once('m_nazr') ?? (cash < P$(s, 20) ? `You need ${money(s, P$(s, 20))}.` : undefined), 'Nothing is done at court without a patron, and no patron without a gift.');
  }
  if (hist(s) && y === 1657 && age >= 16 && man(p) && !g.prince && (g.career || g.standing >= 30) && g.place !== 'Surat') {
    for (const k of ['dara', 'aurangzeb', 'shuja', 'murad'] as MgPrince[]) add(`m_prince:${k}`, `Back ${PRINCE_NAME[k]}${k === 'dara' ? ', the heir' : ''}`, C2, undefined, k === 'dara' ? 'The Emperor’s favourite: a scholar and a mystic, who calls Hinduism and Islam two oceans meeting.' : k === 'aurangzeb' ? 'A soldier and a strict Sunni, hardened by the Deccan.' : k === 'shuja' ? 'Governor of Bengal, far to the east.' : 'Governor of Gujarat, brave and reckless.');
  }
  // --- the rising
  if (hist(s) && y === 1857 && age >= 16 && !g.rebel && (g.place === DELHI || g.career?.track === 'sepoy')) add('m_rebel', 'Join the rebels', 'The rising', undefined, 'The sepoys say the new cartridges are greased with the fat of cows and pigs, and that the Company means to make them all Christians.');
  // --- careers
  const C = 'Careers';
  const r = careerRank(g);
  if (g.career && r) {
    const t = g.career.track;
    const next = MG_TRACKS[t][g.career.rank + 1];
    if (next && ((t !== 'army' && t !== 'sepoy') || g.career.rank >= 2)) add('m_promote', `Seek promotion: ${next.title}`, C, once('m_promote') ?? (t === 'pen' && hist(s) && y >= 1803 && g.career.rank >= 2 ? 'The Emperor rules only the Red Fort now.' : g.standing < next.standing ? `You need standing ${next.standing}.` : next.smarts && p.stats.smarts < next.smarts ? `Needs smarts ${next.smarts}.` : undefined));
    add('m_leavecareer', t === 'army' || t === 'sepoy' ? 'Leave the army' : 'Give up your post', C, (t === 'army' || t === 'sepoy') && g.career.until && g.career.until > y ? `You signed on until ${g.career.until}.` : (t === 'army' || t === 'sepoy') && warFor(s) ? 'Not in wartime.' : undefined);
  } else if (age >= 16 && g.place !== 'Surat') {
    const old = hist(s) && y >= 1803;
    add('m_army', 'Enlist as a foot soldier', C, !man(p) ? 'Women did not serve.' : age > 40 ? 'Too old.' : old ? 'The Emperor has no army now.' : undefined, 'A sword, a shield, a matchlock if you are lucky, and pay that is always months late.');
    add('m_mansab', `Seek a mansab at court (a gift of ${money(s, P$(s, 300))})`, C, !man(p) ? 'Women hold no mansab.' : age > 35 ? 'Too old.' : old ? 'The Emperor has no mansabs left to give.' : g.place !== courtCity(s) ? `You must be at court in ${courtCity(s)}.` : courtAway(s) ? 'The court is in the Deccan.' : g.cls !== 'noble' && g.standing < 45 ? 'Mansabs go to the sons of nobles — or to men of standing 45.' : cash < P$(s, 300) ? `You need ${money(s, P$(s, 300))}.` : undefined, 'A rank of a hundred horse, and a jagir to pay for them.');
    add('m_pen', 'Enter the imperial offices as a clerk', C, !man(p) ? 'Women hold no office.' : !g.learned && g.cls !== 'scholar' ? 'You need Persian letters: study first.' : p.stats.smarts < 45 ? 'Needs smarts 45.' : g.place !== courtCity(s) ? `The offices are at court in ${courtCity(s)}.` : courtAway(s) ? 'The offices have gone to the Deccan with the court.' : undefined, 'Revenue returns, pay warrants and petitions, in Persian, in triplicate.');
    add('m_qazi', 'Become a mufti', C, !man(p) ? 'Women hold no office.' : g.faith !== 'sunni' ? 'The qazis judge by Hanafi law; they are Sunni scholars.' : !g.learned ? 'You must study at a madrasa first.' : p.stats.smarts < 50 ? 'Needs smarts 50.' : undefined, 'Opinions on the holy law for the qazi’s court — and, one day, a court of your own.');
    add('m_sepoy', 'Enlist in the Company’s army as a sepoy', C, !hist(s) ? 'There is no Company army in this history.' : y < 1765 ? 'Not until 1765.' : !man(p) ? 'Women did not serve.' : age > 30 ? 'Too old.' : undefined, 'A red coat, a musket, English drill, and pay that comes every month.');
  }
  const w = warFor(s);
  if ((g.career?.track === 'army' || g.career?.track === 'sepoy') && w) add('m_campaign', `Go to war: ${w.where}`, 'War', useCount(s, 'm_campaign') ? 'You have been in action this year.' : undefined);
  else if (g.career?.track === 'army' || g.career?.track === 'sepoy') add('m_drill', 'Drill and stand guard', 'War', once('m_drill'));
  // --- faith
  const F = 'Faith';
  if (age >= 18) {
    const cost = P$(s, muslim(g.faith) ? HAJJ : 40);
    add('m_pilgrim', `${muslim(g.faith) ? 'Make the Hajj, on the pilgrim ship from Surat' : g.faith === 'jain' ? 'Go on pilgrimage to Mount Shatrunjaya' : 'Go on pilgrimage to Benares and Prayag'} (${money(s, cost)})`, F, p.flags.mgPilgrim ? 'You have made your pilgrimage.' : g.career ? 'Not while you hold a post.' : cash < cost ? `You need ${money(s, cost)}.` : undefined, muslim(g.faith) ? 'A year away: the ship to Jeddah, Mecca, Medina, and the long way home.' : g.faith === 'jain' ? 'Three thousand steps up the holy mountain, past the temples of the Tirthankaras.' : 'A bath in the Ganges at Benares, and at the meeting of the rivers at Prayag.');
  }
  // --- the town
  const T = 'The town';
  add('m_worship', muslim(g.faith) ? (g.faith === 'shia' ? 'Go to a majlis for Imam Husain' : 'Go to the Friday prayers') : g.faith === 'jain' ? 'Go to the Jain temple' : 'Go to the temple', T, once('m_worship'));
  if (g.place !== VILLAGE) {
    add('m_hammam', 'Go to the hammam', T, once('m_hammam'));
    add('m_bazaar', g.place === DELHI ? 'Walk in the Chandni Chowk' : g.place === 'Surat' ? 'Walk down to the harbour' : 'Walk in the Kinari Bazaar', T, once('m_bazaar'));
    if (age >= 16) add('m_mushaira', 'Go to a mushaira', T, once('m_mushaira') ?? (!man(p) ? 'The mushaira is a gathering of men — though some women write poetry behind the screens.' : undefined), 'Poets reciting by candlelight, one after another, and the audience crying “Wah! Wah!”');
    if (age >= 16) add('m_nautch', `Watch the dancers at a nautch (${money(s, P$(s, 1))})`, T, once('m_nautch') ?? (cash < P$(s, 1) ? `You need ${money(s, P$(s, 1))}.` : undefined));
    if (g.place === 'Agra') add('m_garden', hist(s) && y >= 1653 ? 'Visit the Taj Mahal' : 'Walk in a garden on the Yamuna', T, once('m_garden'));
  } else add('m_fair', 'Go to the fair at the shrine', T, once('m_fair'));
  add('m_kite', 'Fly kites from the rooftop', T, once('m_kite'));
  // --- home
  const H = 'Home & family';
  if (age >= 15 && !p.spouseId) add('m_marry', 'Let the families arrange a match', H, once('m_marry'));
  return out;
}

export function mgAct(s: GameState, p: Person, id: string): string {
  const a = mgActions(s, p).find((x) => x.id === id);
  if (!a) return 'Not now.';
  if (a.locked) return a.locked;
  const g = MS(s);
  const rng = R(s);
  const [verb, arg] = id.split(':');
  switch (verb) {
    case 'm_continue': return 'CONTINUE';
    case 'm_endure': use(s, 'm_endure'); ext(p, 'stress', 4); stat(p, 'smarts', 1); return g.place === 'Gwalior fort' ? 'A cell in the old Hindu palace on the cliff, and the poppy-water the guards bring the princes they want to die slowly.' : 'Felling trees on Ross Island in the heat, in irons.';
    case 'm_escape': {
      use(s, 'm_escape');
      if (rng.chance(g.place === 'Gwalior fort' ? 0.06 : 0.03)) { release(s, p, 'You went over the wall on a rope of knotted turbans one moonless night, and walked home by back roads.'); return 'You are free.'; }
      stat(p, 'health', -10); if (!survivesAll(s, p) && rng.chance(0.1)) { playerDies(s, g.place === 'Gwalior fort' ? 'Fell from the walls of Gwalior fort' : 'Drowned escaping from the Andaman Islands'); return 'You did not make it.'; }
      return 'You were caught and brought back.';
    }
    case 'm_play': use(s, 'm_play'); stat(p, 'happiness', 3); return rng.pick(['You played gilli-danda in the lane.', 'You chased a monkey off the roof.', 'You watched an elephant go by with a howdah of silver.']);
    case 'm_school': use(s, 'm_school'); stat(p, 'smarts', 3); return 'Swaying over your slate, chanting with the others.';
    case 'm_chores': use(s, 'm_chores'); ext(p, 'fitness', 2); return g.place === VILLAGE ? 'A day on the buffalo’s back, and a sling for the parrots.' : 'Water from the well, and errands to the bazaar.';
    case 'm_study': use(s, 'm_study'); stat(p, 'smarts', 4); return rng.pick(['Saadi’s Gulistan, Hafiz, and the forms of a petition to a noble.', 'Accounts: the revenue of a village, worked out to the dam.', 'Copying letters until your nastaliq is as neat as your teacher’s.']);
    case 'm_trade': { const t = MG_TRADE_BY_ID[arg!]!; g.trade = { id: t.id, skill: 15, since: s.year }; p.trade = t.name; return `You have taken up work: ${t.name.toLowerCase()}. ${t.desc}`; }
    case 'm_work': use(s, 'm_work'); stat(p, 'health', -3); g.trade!.skill = Math.min(100, g.trade!.skill + 4); return 'From the call to prayer at dawn to the lamps at dusk.';
    case 'm_quit': delete g.trade; p.trade = occupation(s, p); return 'You have given it up.';
    case 'm_shift': return startShift(s, p, 'karkhana');
    case 'm_caravan': use(s, 'm_caravan'); return startShift(s, p, 'kafila');
    case 'm_madrasa': case 'm_tutor': spend(s, p, P$(s, MADRASA), 'Fees and books'); g.studyUntil = s.year + 3; delete g.trade; p.trade = occupation(s, p); return verb === 'm_tutor' ? 'An old scholar comes to the house three mornings a week, and teaches you from behind a curtain.' : muslim(g.faith) ? 'You have joined the students at a madrasa by the great mosque.' : 'You have joined the boys learning Persian with a munshi — the language of every office in the empire.';
    case 'm_tocity': use(s, 'm_moveyear'); g.place = courtCity(s); p.city = g.place; if (g.trade?.id === 'farmer') delete g.trade; p.trade = occupation(s, p); return `You have come to ${g.place}: dust, noise, elephants, and a room in a lane behind the bazaar.`;
    case 'm_tovillage': use(s, 'm_moveyear'); g.place = VILLAGE; p.city = g.place; g.trade = { id: 'farmer', skill: 30, since: s.year }; p.trade = occupation(s, p); return 'Back to the village, the well and the fields.';
    case 'm_todelhi': use(s, 'm_moveyear'); g.place = DELHI; p.city = g.place; return 'You have followed the court to Shahjahanabad: the Red Fort on the river, the Jama Masjid on its rock, and the Chandni Chowk with a canal running down the middle.';
    case 'm_toagra': use(s, 'm_moveyear'); g.place = 'Agra'; p.city = g.place; return 'Back to Agra, quieter now, with the Taj Mahal on the river.';
    case 'm_tosurat': use(s, 'm_moveyear'); spend(s, p, P$(s, PASSAGE), 'The road to Surat'); g.place = 'Surat'; p.city = g.place; p.trade = occupation(s, p); return 'Six weeks by caravan, through Gwalior and the Malwa plateau, down to the sea: ships from Mocha, Basra, Aceh and London in the river.';
    case 'm_return': use(s, 'm_moveyear'); g.place = courtCity(s); p.city = g.place; if (g.trade?.id === 'dalal') delete g.trade; p.trade = occupation(s, p); return `Back to ${g.place}.`;
    case 'm_jharokha': use(s, 'm_jharokha'); stat(p, 'happiness', 3); g.standing = clamp(g.standing + 1); return 'At sunrise the Emperor appeared at the window. The crowd bowed to the ground. A man near you would not eat until he had seen him — some say there are many like that.';
    case 'm_chain': {
      use(s, 'm_chain'); p.flags.mgChain = 1;
      if (rng.chance(0.3 + p.stats.smarts / 300)) { g.standing = clamp(g.standing + 4); log(s, 'I rang the chain of justice, and the Emperor heard me.', 'big'); return 'The bells rang in the palace. A chamberlain came down, took your petition — and a week later the official who had wronged you was dismissed.'; }
      return 'The bells rang. A chamberlain came down, wrote your name in a book, and you heard nothing more.';
    }
    case 'm_darbar': {
      use(s, 'm_darbar'); g.standing = clamp(g.standing + 2);
      if (hist(s) && s.year >= 1635 && s.year < 1739) { p.flags.mgPeacock = 1; return 'You stood in your place in the rows of nobles, before the Peacock Throne: gold, rubies, emeralds, and the jewelled peacocks above the Emperor’s head.'; }
      return 'You stood in your place in the rows of nobles, and bowed three times to the ground when the Emperor came in.';
    }
    case 'm_nazr': use(s, 'm_nazr'); spend(s, p, P$(s, 20), 'A gift to a patron'); g.standing = clamp(g.standing + 4); return rng.pick(['A Persian horse, a shawl from Kashmir, and a compliment on his verses.', 'A tray of gold mohurs, received without a glance.', 'A pair of hunting hawks. He was pleased.']);
    case 'm_prince': { g.prince = arg as MgPrince; return `You have thrown in your lot with ${PRINCE_NAME[g.prince]}. There is no going back.`; }
    case 'm_rebel': g.rebel = true; p.flags.mgRebel = 1; g.standing = clamp(g.standing + 5); log(s, 'I joined the rising of 1857.', 'big'); return 'You have joined the rebels in Delhi: sepoys in their red coats, jihadis from Tonk, and the old Emperor’s seal on their orders.';
    case 'm_army': g.oldTrade = g.trade; g.career = { track: 'army', rank: 0, since: s.year, until: s.year + 3 }; delete g.trade; p.trade = occupation(s, p); return 'A sword, a shield, and a place in some noble’s contingent.';
    case 'm_mansab': spend(s, p, P$(s, 300), 'A gift to the Emperor'); g.oldTrade = g.trade; g.career = { track: 'army', rank: 3, since: s.year }; delete g.trade; p.trade = occupation(s, p); g.standing = clamp(g.standing + 5); log(s, 'I was given a mansab of a hundred horse.', 'big'); return 'You bowed three times, presented your gift, and were given a mansab of a hundred horse, a robe of honour, and a jagir in the Doab to pay for it all.';
    case 'm_pen': g.career = { track: 'pen', rank: 0, since: s.year }; delete g.trade; p.trade = occupation(s, p); return 'A low desk, a reed pen, an inkwell, and a mountain of revenue returns.';
    case 'm_qazi': g.career = { track: 'qazi', rank: 0, since: s.year }; delete g.trade; p.trade = occupation(s, p); return 'You give opinions on the holy law for the qazi’s court.';
    case 'm_sepoy': g.oldTrade = g.trade; g.career = { track: 'sepoy', rank: 0, since: s.year, until: s.year + 5 }; delete g.trade; p.trade = occupation(s, p); return 'You took the oath on the Ganges water — or the Qur’an — and put on the red coat.';
    case 'm_promote': return promote(s, p);
    case 'm_leavecareer': { const was = g.career?.track; delete g.career; if ((was === 'army' || was === 'sepoy') && g.oldTrade) { g.trade = g.oldTrade; delete g.oldTrade; } p.trade = occupation(s, p); return 'You have left.'; }
    case 'm_campaign': return startCampaign(s, p);
    case 'm_drill': use(s, 'm_drill'); ext(p, 'fitness', 3); p.skills.arms = Math.min(100, (p.skills.arms ?? 0) + 2); return g.career?.track === 'sepoy' ? 'English drill on the parade ground, in English words of command.' : 'Archery, swordplay and the matchlock, in the dust outside the camp.';
    case 'm_pilgrim': {
      const cost = P$(s, muslim(g.faith) ? HAJJ : 40);
      spend(s, p, cost, 'Pilgrimage');
      p.flags.mgPilgrim = 1; stat(p, 'happiness', 10); ext(p, 'stress', -8); ext(p, 'karma', 3); g.standing = clamp(g.standing + (muslim(g.faith) ? 8 : 4));
      if (muslim(g.faith)) {
        if (!survivesAll(s, p) && rng.chance(0.04)) { playerDies(s, rng.chance(0.5) ? 'Lost at sea on the way to Mecca' : 'Fever, on the Hajj'); return 'You never came home.'; }
        p.flags.mgHajj = 1; log(s, 'I made the Hajj.', 'big');
        return 'The pilgrim ship from Surat to Jeddah, the walk to Mecca in white, the Kaaba — and a year later, home. They call you Haji now.';
      }
      log(s, 'I made the pilgrimage.', 'big');
      return g.faith === 'jain' ? 'Barefoot up the three thousand steps of Shatrunjaya at dawn, past nine hundred temples.' : 'You bathed in the Ganges at Benares at dawn, and at Prayag where the rivers meet.';
    }
    case 'm_worship': use(s, 'm_worship'); ext(p, 'stress', -3); stat(p, 'happiness', 2); return muslim(g.faith) ? (g.faith === 'shia' ? 'The story of Karbala told again, and the whole room weeping.' : 'Rows of men bowing together, and the sermon in the Emperor’s name.') : g.faith === 'jain' ? 'You bathed the image of the Tirthankara with milk, and swept the floor so as not to hurt an ant.' : 'Bells, lamps, flowers and sweets for the god.';
    case 'm_hammam': use(s, 'm_hammam'); ext(p, 'stress', -4); stat(p, 'happiness', 2); return 'Steam, a massage that cracked every joint, and rosewater.';
    case 'm_bazaar': use(s, 'm_bazaar'); stat(p, 'happiness', 3); return g.place === DELHI ? rng.pick(['The Chandni Chowk: the canal down the middle, the moonlight on it, and every shop in the world.', 'A noble went by on an elephant, with men running ahead to clear the street.', 'Kebabs by the Jama Masjid steps.']) : g.place === 'Surat' ? 'English sailors, Armenian merchants, Arab horses, and pilgrims waiting for the Mecca ship.' : rng.pick(['Silver thread, gold lace, and a man selling parrots.', 'A juggler, a snake-charmer, and a crowd round a storyteller.', 'You haggled for an hour over a turban cloth.']);
    case 'm_mushaira': use(s, 'm_mushaira'); stat(p, 'happiness', 4); stat(p, 'smarts', 1); return hist(s) && s.year >= 1837 && s.year < 1858 && g.place === DELHI ? 'Mirza Ghalib read a ghazal, and the room went silent, then roared.' : 'The candle passed from poet to poet, and you said “Wah!” in all the right places.';
    case 'm_nautch': use(s, 'm_nautch'); spend(s, p, P$(s, 1), 'A nautch'); stat(p, 'happiness', 5); return 'Kathak by lamplight: bells on her ankles, spins too fast to see, and a singer who made the old men weep.';
    case 'm_garden': use(s, 'm_garden'); stat(p, 'happiness', 4); return hist(s) && s.year >= 1653 ? 'The Taj at sunset, pink, then white, then gold — and its reflection in the long pool.' : 'Fountains, cypresses and fruit trees in four quarters, like paradise in the Qur’an.';
    case 'm_fair': use(s, 'm_fair'); stat(p, 'happiness', 4); return 'Swings, sweets, a wrestling match and a travelling puppet show.';
    case 'm_kite': use(s, 'm_kite'); stat(p, 'happiness', 3); return rng.pick(['You cut three kites with your glass-coated string.', 'Your kite was cut by a boy two roofs away. He shouted “Bo-kata!”', 'Every roof in the city was full of kites.']);
    case 'm_marry': return marry(s, p);
    default: return 'Not now.';
  }
}

function promote(s: GameState, p: Person): string {
  const g = MS(s);
  const rng = R(s);
  use(s, 'm_promote');
  const t = g.career!.track;
  const next = MG_TRACKS[t][g.career!.rank + 1]!;
  const chance = clamp(0.3 + (g.standing - next.standing) / 60 + (p.stats.smarts - (next.smarts ?? 40)) / 150 + (g.cls === 'noble' ? 0.08 : 0), 0.06, 0.75);
  if (!rng.chance(chance)) { g.standing = clamp(g.standing - 1); return 'Somebody else got it — somebody with a better patron.'; }
  g.career!.rank += 1; g.career!.since = s.year; delete g.career!.until;
  g.standing = clamp(g.standing + 5);
  p.trade = occupation(s, p);
  if (next.id === 'm5000') { p.flags.mgAmir = 1; ext(p, 'fame', 12); addFact(s, p.id, 'fame', 'became a commander of five thousand', true, [], 8); }
  if (next.id === 'wazir') { p.flags.mgWazir = 1; ext(p, 'fame', 15); addFact(s, p.id, 'fame', 'became wazir of the Mughal empire', true, [], 9); }
  log(s, `I became ${next.title}.`, 'big');
  return `You are ${next.title} now${next.id === 'm5000' ? ': one of the great amirs of the empire.' : '.'}`;
}

function marry(s: GameState, p: Person): string {
  const g = MS(s);
  const rng = R(s);
  use(s, 'm_marry');
  const sp = birth(s, { birthYear: s.year - (man(p) ? rng.int(14, 20) : rng.int(18, 30)), gender: man(p) ? 'female' : 'male', place: g.place, cls: g.cls, faith: rng.chance(0.95) ? g.faith : g.faith === 'shia' ? 'sunni' : g.faith });
  sp.sig = true; sp.flags.keep = 1;
  sp.trade = man(p) ? (g.place === VILLAGE ? 'Peasant farmer' : g.cls === 'artisan' ? 'Spinner' : 'Keeping house') : g.cls === 'noble' ? 'Mansabdar of 100' : g.cls === 'scholar' ? 'Scribe (munshi)' : g.cls === 'merchant' ? 'Merchant' : g.place === VILLAGE ? 'Peasant farmer' : rng.pick(['Weaver', 'Stonemason', 'Potter', 'Water-carrier']);
  relate(s, p, sp, 'spouse', 'spouse', rng.int(35, 70), rng.int(35, 70)); p.spouseId = sp.id; sp.spouseId = p.id;
  spend(s, p, P$(s, g.cls === 'noble' ? 150 : g.cls === 'merchant' ? 40 : 6), 'The wedding');
  stat(p, 'happiness', 5);
  return `You married ${fullName(sp)}. ${muslim(g.faith) ? 'The nikah before the qazi, henna on the bride’s hands, and pulao for the whole mohalla.' : 'Seven rounds of the sacred fire, a procession with drums and a horse, and sweets for the whole street.'}`;
}

// ------------------------------------------------------------ the workshops and the caravans (played as situations)
function startShift(s: GameState, p: Person, kind: 'karkhana' | 'kafila'): string {
  const g = MS(s);
  const rng = R(s);
  if (kind === 'karkhana') use(s, 'm_shift');
  const deck = kind === 'karkhana' ? 'mg_karkhana' : 'mg_kafila';
  const cards = rng.shuffle([...deckCards(s, deck)]).slice(0, 3).map((c) => c.id);
  const names = shiftNames(s, p);
  names.boss = kind === 'karkhana' ? 'the daroga of the workshop' : 'the caravan-master';
  const taj = kind === 'karkhana' && tajYears(s) && g.place === 'Agra';
  s.shift = {
    kind, track: g.trade?.id ?? kind, decks: [deck], cards, step: 0, score: 0, ok: 0, perf: 0, earned: 0, names, notes: [],
    tier: Math.round(clamp(25 + (g.trade?.skill ?? 0) / 2 + (kind === 'kafila' ? g.caravans * 2 : 0))),
    camp: { id: `${kind}${s.year}`, name: taj ? 'A day on the Taj Mahal' : kind === 'karkhana' ? 'A day in the imperial workshops' : g.place === 'Surat' ? 'A caravan up-country' : 'A caravan to Surat', where: g.place, days: 1, kind, won: true, role: 'soldier', how: 'volunteer', valour: 0, plunder: 0, ransom: 0 },
  };
  return kind === 'karkhana' ? 'KARKHANA' : 'KAFILA';
}
function finishWork(s: GameState, p: Person, sh: ActiveShift): string {
  const g = MS(s);
  const camp = sh.camp!;
  if (camp.fell || p.stats.health <= 0) {
    if (survivesAll(s, p)) p.stats.health = Math.max(15, p.stats.health);
    else { playerDies(s, sh.kind === 'karkhana' ? 'Fell from the scaffolding' : 'Killed by dacoits on the road'); return sh.kind === 'karkhana' ? 'The bamboo scaffolding gave way.' : 'The dacoits came out of the ravines at dawn.'; }
  }
  if (sh.kind === 'karkhana') {
    g.shifts += 1;
    if (g.trade) g.trade.skill = Math.min(100, g.trade.skill + 1 + camp.valour);
    const extra = Math.round(P$(s, 0.5) * (0.5 + camp.valour / 2));
    pay(s, p, extra, 'Work', 'A reward from the daroga');
    if (tajYears(s) && g.place === 'Agra') { p.flags.mgTaj = 1; return `The sun went down behind the dome. ${money(s, extra)} for the day’s work — on the Taj Mahal.`; }
    return `The day’s work is done. ${money(s, extra)} from the daroga.`;
  }
  g.caravans += 1;
  if (g.trade) g.trade.skill = Math.min(100, g.trade.skill + 1);
  if (camp.valour >= 2) {
    const gain = Math.round(P$(s, 12) * camp.valour * (0.6 + (g.trade?.skill ?? 30) / 100));
    pay(s, p, gain, 'Trade', 'Profit on a caravan');
    g.standing = clamp(g.standing + (camp.valour >= 3 ? 2 : 1));
    return `The goods sold well. ${money(s, gain)} clear profit.`;
  }
  const loss = P$(s, 10);
  pay(s, p, -loss, 'Trade', 'A loss on a caravan');
  return `Prices were down, the tolls were up, and you lost ${money(s, loss)}.`;
}
SHIFT_HOOKS.karkhana = finishWork;
SHIFT_HOOKS.kafila = finishWork;

// ------------------------------------------------------------ war (played as situations)
function startCampaign(s: GameState, p: Person): string {
  const g = MS(s);
  const rng = R(s);
  const w = warFor(s)!;
  use(s, 'm_campaign');
  const pick = (deck: string, taken: string[]) => { const pool = deckCards(s, deck).filter((c) => !taken.includes(c.id)); return pool.length ? rng.pick(pool).id : undefined; };
  const decks = ['mg_march', 'mg_battle', 'mg_named', 'mg_after'];
  const cards: string[] = [];
  for (const d of decks) { const id = d === 'mg_named' ? `mg_named.${w.card}` : pick(d, cards); if (id) cards.push(id); }
  const names = shiftNames(s, p);
  names.boss = g.career?.track === 'sepoy' ? (g.rebel ? 'the rebel subedar' : 'the colonel sahib') : 'your commander';
  s.shift = {
    kind: 'lashkar', track: careerRank(g)?.id ?? 'soldier', decks, cards, step: 0, score: 0, ok: 0, perf: 0, earned: 0, names, notes: [],
    tier: Math.round(clamp(25 + g.campaigns * 4 + (p.skills.arms ?? 0) / 2 + (g.career?.rank ?? 0) * 5)),
    camp: { id: `${w.id}${s.year}`, name: w.name, where: w.where, days: 0, kind: 'soldier', won: w.id === 'delhi' ? !g.rebel : w.won, role: 'soldier', how: 'levy', valour: 0, plunder: 0, ransom: 0 },
  };
  return 'LASHKAR';
}
function finishCampaign(s: GameState, p: Person, sh: ActiveShift): string {
  const camp = sh.camp!;
  const g = MS(s);
  const rng = R(s);
  const w = warFor(s);
  const deadly = w?.deadly ?? 1;
  if (camp.fell || p.stats.health <= 0 || (rng.chance(0.035 * deadly) && !survivesAll(s, p))) {
    if (survivesAll(s, p)) p.stats.health = Math.max(15, p.stats.health);
    else { playerDies(s, rng.chance(0.3) ? 'Fever, in camp' : `Killed in battle at ${camp.where}`); return 'Your name is in a muster roll somewhere.'; }
  }
  g.campaigns += 1;
  p.flags.mgCampaigns = (p.flags.mgCampaigns ?? 0) + 1;
  const lines: string[] = [];
  if (camp.valour >= 4 && rng.chance(0.15)) { p.flags.mgKhilat = 1; ext(p, 'fame', 6); g.standing = clamp(g.standing + 8); lines.push(g.career?.track === 'sepoy' ? (hist(s) && s.year >= 1837 ? 'You have been given the Order of Merit.' : 'You have been given a medal and a gold-laced turban.') : 'The Emperor has sent you a robe of honour, a jewelled dagger and a horse.'); }
  p.skills.arms = Math.min(100, (p.skills.arms ?? 0) + 3);
  g.standing = clamp(g.standing + Math.min(6, camp.valour * 2));
  const track = g.career?.track;
  const next = track ? MG_TRACKS[track][(g.career?.rank ?? 0) + 1] : undefined;
  if ((track === 'army' || track === 'sepoy') && next && g.career!.rank < 2 && g.standing >= next.standing && rng.chance(0.3 + camp.valour * 0.08)) {
    g.career!.rank += 1; g.career!.since = s.year; p.trade = occupation(s, p);
    lines.push(`You have been made ${next.title.toLowerCase()}.`);
  }
  log(s, `I came back from ${camp.where}.`, camp.won ? 'good' : 'neutral');
  return ['You came back.', ...lines].join(' ');
}
SHIFT_HOOKS.lashkar = finishCampaign;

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

/** State prison: Gwalior fort for princes' men; the Andaman Islands for the rebels of 1857. */
function imprison(s: GameState, p: Person, why: string, kill: number, yrs: number): boolean {
  const g = MS(s);
  const rng = R(s);
  if (!survivesAll(s, p) && rng.chance(kill)) { playerDies(s, why); return true; }
  g.home = city(g) || g.place === 'Surat' ? g.place : courtCity(s);
  g.prison = yrs; g.oldTrade = g.oldTrade ?? g.trade; delete g.trade; delete g.career;
  g.place = s.year >= 1858 ? 'the Andaman Islands' : 'Gwalior fort'; p.city = g.place; p.flags.mgPrison = 1; p.trade = occupation(s, p);
  news(s, g.place === 'Gwalior fort' ? `Arrested, and sent to the state prison in Gwalior fort for ${yrs} years — or until the Emperor remembers you.` : `Sentenced to transportation for ${yrs} years: the black water, and the convict settlement in the Andaman Islands.`, 'bad');
  return false;
}
function release(s: GameState, p: Person, text: string): void {
  const g = MS(s);
  delete g.prison;
  g.place = g.home && !PRISONS.includes(g.home) ? g.home : courtCity(s); delete g.home; p.city = g.place;
  if (g.oldTrade) { g.trade = g.oldTrade; delete g.oldTrade; }
  p.flags.mgReleased = 1; p.trade = occupation(s, p);
  news(s, text, 'big');
}

// ------------------------------------------------------------ the year turns
export function mgYear(s: GameState): string[] {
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
  if (g.prison) {
    g.prison -= 1;
    if (!survivesAll(s, p) && rng.chance(g.place === 'Gwalior fort' ? 0.05 : 0.1)) { playerDies(s, g.place === 'Gwalior fort' ? 'Died a prisoner in Gwalior fort' : 'Fever, in the Andaman Islands'); return g.news; }
    if (!g.prison) release(s, p, g.place === 'Gwalior fort' ? 'Released from Gwalior fort by the Emperor’s order. You came down the long ramp into the sunlight, blinking.' : 'Your sentence is served. A ship to Calcutta, and the long road home across Hindustan.');
  }
  if (g.studyUntil && s.year >= g.studyUntil) {
    delete g.studyUntil; g.learned = true; stat(p, 'smarts', 3);
    news(s, 'Your studies are finished: you can read and write Persian like a munshi.', 'big');
    p.trade = occupation(s, p);
  }
  if ((g.career?.track === 'army' || g.career?.track === 'sepoy') && g.career.until && s.year >= g.career.until && g.career.rank < 3 && !warFor(s)) {
    delete g.career; if (g.oldTrade) { g.trade = g.oldTrade; delete g.oldTrade; } p.trade = occupation(s, p);
    news(s, 'Your term of service is over. You have gone home.', 'neutral');
  }
  if (rng.chance(0.05)) { g.hard = 1; news(s, rng.pick(['The monsoon failed. Wheat is three times its price in the bazaar.', 'The Yamuna flooded the lower town.', 'A summer of terrible heat: a hundred and fifteen in the shade, and cholera after.']), 'bad'); }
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
  const house = household(s, h);
  const hh = house.reduce((n, x) => n + (ageOf(s, x) < 12 ? 0.4 : 1), 0);
  const notes: string[] = [];
  const pl = hist(s) ? priceLevel(s.year) : 1;
  const lean = hard(s) ? 0.7 : 1;
  const elite = g.cls === 'noble' || g.cls === 'merchant' || g.cls === 'scholar';
  const sp0 = person(s, h.spouseId);
  let income = 0;
  if (g.prison) { notes.push(g.place === 'Gwalior fort' ? 'A year in Gwalior fort.' : 'A year in the Andaman Islands.'); }
  else {
    if (g.land > 0 && g.place === VILLAGE) { const crop = Math.round(RUP(g.land * LAND_YIELD) * pl * rng.float(0.7, 1.2) * lean); pay(s, h, crop, 'Farm', 'The harvest, after the Emperor’s third'); income += crop; }
    if (g.trade && !studying(s) && ageOf(s, p) >= 12 && !g.career) {
      const t = MG_TRADE_BY_ID[g.trade.id]!;
      const earn = Math.round(RUP(t.pay * (0.55 + g.trade.skill / 120) * (useCount(s, 'm_work') ? 1.2 : 1)) * pl * (t.id === 'farmer' ? lean : 1));
      pay(s, h, earn, 'Work', `A year as a ${t.name.toLowerCase()}`); income += earn;
      g.trade.skill = Math.min(100, g.trade.skill + 1);
    }
    const r = careerRank(g);
    if (r) { const earn = Math.round(RUP(r.pay) * pl); pay(s, h, earn, 'Work', `As ${r.title}`); income += earn; }
    else if (!g.trade && !studying(s) && ageOf(s, p) >= 16 && g.cls !== 'noble' && !(g.cls === 'scholar' && man(p)) && !(elite && !man(p))) { const earn = Math.round(RUP(man(p) ? rng.int(18, 25) : rng.int(10, 15)) * pl * lean); pay(s, h, earn, 'Work', man(p) ? 'Day labour' : 'Spinning and odd work'); income += earn; }
  }
  if (g.cls === 'noble' && !g.career) { const r2 = Math.round(RUP(rng.int(300, 500)) * pl * (hist(s) && s.year >= 1739 ? 0.5 : 1)); pay(s, h, r2, 'Property', 'An allowance from the family’s jagir and gardens'); income += r2; }
  if (g.cls === 'scholar' && man(p) && !g.trade && !g.career && !g.prison) { const r2 = Math.round(RUP(rng.int(50, 70)) * pl); pay(s, h, r2, 'Work', 'Fees, gifts, and a grant of land for scholars'); income += r2; }
  if (elite && !man(p) && !g.trade && !g.prison && !(sp0?.alive && ageOf(s, sp0) >= 15) && ageOf(s, p) >= 16) { const r2 = Math.round(RUP(rng.int(16, 22)) * pl); pay(s, h, r2, 'Gifts', 'Support from the family, and a little embroidery'); income += r2; }
  const sp = person(s, h.spouseId);
  if (sp?.alive && ageOf(s, sp) >= 15 && ageOf(s, sp) <= 60 && !g.prison && (man(sp) || !elite)) {
    const [lo, hi] = man(sp) ? (g.place === VILLAGE ? [15, 25] : ({ artisan: [35, 50], merchant: [150, 250], scholar: [80, 120], noble: [600, 900], peasant: [20, 30] } as Record<string, [number, number]>)[g.cls] ?? [30, 45]) : g.place === VILLAGE ? [8, 12] : [8, 15];
    const add = Math.round(RUP(rng.int(lo, hi)) * pl); pay(s, h, add, 'Work', `${sp.first}’s ${man(sp) ? 'earnings' : 'spinning and embroidery'}`); income += add;
  }
  const kids = house.filter((x) => x !== p && ageOf(s, x) >= 12 && ageOf(s, x) < 16).length;
  if (kids && !elite) { const m = Math.round(RUP(6) * pl * kids); pay(s, h, m, 'Work', 'The older children’s earnings'); income += m; }
  let jizya = 0;
  if (jizyaYear(s) && !muslim(g.faith) && !g.prison) {
    const men = house.filter((x) => man(x) && ageOf(s, x) >= 16).length;
    const rate = g.cls === 'noble' || g.cls === 'merchant' || h.cash > RUP(2000) ? 13 : g.cls === 'scholar' || h.cash > RUP(200) ? 6.5 : 3.25;
    jizya = Math.round(RUP(rate) * men);
    if (jizya) { pay(s, h, -jizya, 'Tax', 'The jizya'); notes.push(`The jizya: ${money(s, jizya)}.`); }
  }
  const living = g.prison ? Math.round(RUP(2) * pl) : Math.round(RUP((2 + hh * KEEP_ADULT * (g.place === VILLAGE ? 0.7 : g.place === 'Surat' ? 1.2 : 1)) * pl + (g.cls === 'noble' ? 400 * pl * (hist(s) && s.year >= 1739 ? 0.6 : 1) : 0)));
  pay(s, h, -living, 'Living', `Wheat, ghee, firewood, cloth and rent for ${s.year}${g.cls === 'noble' ? ', and the household’s servants, horses and elephants' : ''}`);
  if (hard(s)) notes.push('A hard year.');
  if (h.cash < 0) {
    notes.push('We borrowed from the moneylender, at two per cent a month.');
    if (h.cash < -RUP(30) * pl && g.land > 0 && g.place === VILLAGE) { g.land -= 1; notes.push('The zamindar took a bigha of our land for the arrears.'); h.cash = Math.max(h.cash, -RUP(15) * pl); }
  }
  for (const t of notes) log(s, t, 'neutral');
  return [`${s.year}: ${money(s, income)} came in; the household cost ${money(s, living + jizya)}.`, ...notes].join(' ');
}

function people(s: GameState, p: Person): void {
  const g = MS(s);
  const rng = R(s);
  const y = s.year;
  const plagueYr = hist(s) && y >= 1616 && y <= 1618;
  const famineYr = hist(s) && y >= 1630 && y <= 1632;
  const plague = plagueYr ? 1.6 : famineYr ? 1.25 : 1;
  for (const o of Object.values(s.people)) {
    if (!o.alive || o.id === p.id || o.country !== MG_C) continue;
    const a = ageOf(s, o);
    const q = (a < 1 ? 0.22 : a < 5 ? 0.04 : a < 15 ? 0.006 : 0.009 * Math.exp(0.06 * (a - 20))) * plague;
    const fam = p.rels[o.id] && ['parent', 'child', 'spouse', 'sibling'].includes(p.rels[o.id]!.kind);
    if (rng.chance(Math.min(0.6, q)) && !(fam && cheatOn(s, 'protectFamily'))) {
      o.alive = false; o.deathYear = y;
      o.deathCause = plagueYr ? 'Plague' : famineYr && rng.chance(0.5) ? 'Hunger' : a < 5 ? rng.pick(['Smallpox', 'Fever', 'Dysentery']) : a > 60 ? 'Old age' : rng.pick(['Fever', 'Fever', 'Cholera', 'Dysentery', 'Smallpox', 'Consumption']);
      if (p.rels[o.id]) news(s, `${fullName(o)} died (${o.deathCause.toLowerCase()}).`, fam ? 'bad' : 'neutral');
      if (fam) stat(p, 'happiness', -12);
      if (fam && p.parents.includes(o.id) && o.cash > 0) {
        if (g.cls === 'noble' && hist(s) && y < 1739 && o.gender === 'male') {
          const back = Math.round(o.cash * 0.4);
          pay(s, p, back, 'Inheritance', `What the treasury gave back of ${fullName(o)}’s estate`);
          news(s, `The Emperor’s officers sealed ${o.first}’s house and listed everything in it, as they do when a noble dies. The treasury kept most of it; the family was given back ${money(s, back)}.`, 'bad');
        } else pay(s, p, o.cash, 'Inheritance', `From ${fullName(o)}`);
        o.cash = 0;
      }
    }
  }
  const sp = person(s, p.spouseId);
  const mother = p.gender === 'female' ? p : sp?.gender === 'female' ? sp : undefined;
  const father = mother === p ? sp : p;
  if (sp?.alive && mother && father && !g.prison && ageOf(s, mother) >= 15 && ageOf(s, mother) <= 42 && rng.chance(0.27)) {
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
  const q = (age < 1 ? 0.12 : age < 5 ? 0.028 : age < 15 ? 0.005 : 0.008 * Math.exp(0.06 * (age - 20))) * clamp(Math.exp((60 - p.stats.health) / 25), 0.4, 6) * plague;
  if (!survivesAll(s, p) && (p.stats.health <= 0 || rng.chance(Math.min(0.6, q)))) { playerDies(s, plagueYr ? 'Plague' : age > 60 ? 'Old age' : rng.pick(['Fever', 'Cholera', 'Dysentery', 'Smallpox'])); return; }
  if (survivesAll(s, p) && p.stats.health <= 0) p.stats.health = 1;
}

function chronicle(s: GameState, p: Person): void {
  const g = MS(s);
  if (!hist(s)) return;
  const rng = R(s);
  for (const c of MG_CHRONICLE) {
    if (c.y !== s.year || g.seen.includes(c.id)) continue;
    g.seen.push(c.id);
    news(s, c.text, c.tone);
    if (g.prison) continue;
    switch (c.fx) {
      case 'famine': g.hard = Math.max(g.hard ?? 0, 1); break;
      case 'capital':
        if (g.place === 'Agra' && g.career && g.career.track !== 'sepoy') { g.place = DELHI; p.city = g.place; news(s, 'Your post goes where the court goes: you have moved to Shahjahanabad.', 'neutral'); }
        break;
      case 'samugarh': {
        if (!g.prince) break;
        if (g.prince === 'aurangzeb') {
          g.standing = clamp(g.standing + 15); p.flags.mgKingmaker = 1;
          const next = g.career ? MG_TRACKS[g.career.track][g.career.rank + 1] : undefined;
          if (g.career && next && (g.career.track !== 'army' || g.career.rank >= 3)) { g.career.rank += 1; g.career.since = s.year; p.trade = occupation(s, p); news(s, `Aurangzeb remembers his friends: you are ${next.title} now.`, 'big'); }
          else news(s, 'Aurangzeb remembers his friends.', 'big');
        } else {
          news(s, `You backed ${PRINCE_NAME[g.prince]}, and lost.`, 'bad');
          g.standing = clamp(g.standing - 15);
          if (g.career && g.career.track !== 'sepoy') { delete g.career; if (g.oldTrade) { g.trade = g.oldTrade; delete g.oldTrade; } p.trade = occupation(s, p); }
          if (rng.chance(0.45)) { if (imprison(s, p, `Executed for backing ${PRINCE_NAME[g.prince]}`, 0.12, rng.int(3, 6))) return; }
        }
        break;
      }
      case 'deccan': if (g.career?.track === 'army') news(s, 'Your contingent has marched south with the Emperor.', 'neutral'); break;
      case 'nadir':
        if (g.place === DELHI) {
          const h = head(s, p);
          if (h.cash > 0) { const lost = Math.round(h.cash / 2); h.cash -= lost; news(s, `Nadir Shah’s officers have levied a ransom on every house in Delhi. ${money(s, lost)} of yours is gone.`, 'bad'); }
          if (!survivesAll(s, p) && rng.chance(0.06)) { playerDies(s, 'Killed in Nadir Shah’s massacre in Delhi'); return; }
          p.flags.mgNadir = 1; stat(p, 'happiness', -10); news(s, 'You hid on the roof behind the parapet from morning until the afternoon, when the Emperor went to beg for the city and Nadir Shah put up his sword.', 'big');
        }
        break;
      case 'british':
        if (g.career?.track === 'army') { delete g.career; if (g.oldTrade) { g.trade = g.oldTrade; delete g.oldTrade; } p.trade = occupation(s, p); news(s, 'The Emperor can no longer pay an army. Your service is over.', 'bad'); }
        break;
      case 'rising':
        if (g.place === DELHI) news(s, 'The city belongs to the rebels now. The old Emperor has given them his blessing — and his seal.', 'big');
        if (g.career?.track === 'sepoy') news(s, 'Your regiment is on the edge of mutiny. Every man must choose.', 'big');
        break;
      case 'reckoning':
        if (g.rebel) { if (imprison(s, p, 'Hanged after the fall of Delhi', 0.3, rng.int(6, 10))) return; }
        else if (g.place === DELHI) {
          const h = head(s, p);
          if (h.cash > 0) { const lost = Math.round(h.cash / 2); h.cash -= lost; news(s, `The prize agents and the soldiers went through every house. ${money(s, lost)} of yours is gone.`, 'bad'); }
          stat(p, 'happiness', -10);
          if (muslim(g.faith)) news(s, 'The Muslims of Delhi have been driven out of the city. You are living in the ruins outside the walls until they let you back.', 'bad');
        }
        if (g.career && g.career.track !== 'sepoy' && g.career.track !== 'qazi') { delete g.career; p.trade = occupation(s, p); news(s, 'There is no court, and no post.', 'bad'); }
        break;
      default: break;
    }
  }
}

function rollAlt(s: GameState): void {
  const g = MS(s);
  const rng = R(s);
  g.altWar ??= {};
  if (rng.chance(0.06)) g.altWar[s.year] = rng.pick(['the Deccan sultans', 'the Persians', 'the Uzbeks', 'a rebel prince', 'the Rajputs']);
  for (const k of Object.keys(g.altWar)) if (Number(k) < s.year - 3) delete g.altWar[Number(k)];
}

/** Plain numbers for the screen. */
export function mgView(s: GameState) {
  const g = MS(s);
  const p = player(s);
  const w = warFor(s);
  const r = careerRank(g);
  return {
    year: yearLabel(s.year), ruler: rulerOf(s.year), cls: MG_CLASS_NAME[g.cls], faith: MG_FAITH_NAME[g.faith].split(' (')[0]!, place: placeName(s, g),
    land: g.land, learned: !!g.learned, studying: g.studyUntil, prison: g.prison, prince: g.prince ? PRINCE_NAME[g.prince] : undefined, rebel: !!g.rebel,
    standing: Math.round(g.standing), trade: g.trade ? { ...g.trade, name: MG_TRADE_BY_ID[g.trade.id]!.name } : undefined,
    career: r?.title, war: w ? { name: w.name, where: w.where } : undefined, hard: hard(s), jizya: jizyaYear(s) && !muslim(g.faith),
    campaigns: g.campaigns, shifts: g.shifts, caravans: g.caravans, news: g.news, purse: purse(s, p),
  };
}

export function mgHeir(s: GameState, h: Person): void {
  const g = MS(s);
  delete g.career; delete g.studyUntil; delete g.oldTrade; delete g.prince; delete g.rebel; delete g.prison;
  if (PRISONS.includes(g.place)) { g.place = g.home && !PRISONS.includes(g.home) ? g.home : courtCity(s); h.city = g.place; }
  delete g.home;
  if (g.trade && MG_TRADE_BY_ID[g.trade.id]!.who === 'men' && !man(h)) delete g.trade;
  if (g.trade && MG_TRADE_BY_ID[g.trade.id]!.who === 'women' && man(h)) delete g.trade;
  if (g.trade && MG_TRADE_BY_ID[g.trade.id]!.learned) delete g.trade;
  if (g.cls !== 'scholar') delete g.learned;
  g.campaigns = 0; g.caravans = 0; g.shifts = 0;
  g.standing = Math.round(g.standing * 0.7);
  h.trade = occupation(s, h);
}
ERA_HOOKS.mgHeir = mgHeir;
