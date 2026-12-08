// Old Babylon: a life from 1792 BC, lived a year at a time, from Hammurabi's first
// year through his conquests, the stele of the laws, the revolt of the south, the
// Kassites and the Sealand, the misharum edicts, to the Hittite sack of 1595 BC. Go to
// the tablet house and lead caravans to Mari and Susa (both played as situations); go
// to war for the king (played as situations); rise from soldier to general, or from
// palace scribe to sukkal. The rules of the time apply — the king's laws: the awilum,
// the mushkenum and the slave are not equal before them; a man who falls into debt
// may be taken into his creditor's house for three years, until the king proclaims a
// misharum; a slave can save and buy freedom; a naditu of Shamash may not marry; a
// soldier who sends a hireling in his place is put to death. Deterministic: R(s) only.
import type { GameState, Person, Gender, ActiveShift } from '../types.js';
import type { BbState } from './bbtypes.js';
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
  BC, SH, BB_START, BB_C, BABYLON, SIPPAR, LARSA, VILLAGE, BB_CLASS_NAME, BB_FAITH_NAME, rulerOf, conquered, BB_CHRONICLE, bbWarIn,
  BB_TRADES, BB_TRADE_BY_ID, BB_TRACKS, SLAVE_PRICE, priceLevel, KEEP_ADULT,
  type BbClass, type BbFaith, type BbWar, type BbRank,
} from '../../content/babylon.js';

export function BBS(s: GameState): BbState { if (!s.bab) throw new Error('Not a Babylon game'); return s.bab; }
export const yearLabel = (y: number): string => (y > 0 ? `AD ${y}` : `${1 - y} BC`);
const man = (p: Person) => p.gender === 'male';
const hist = (s: GameState) => BBS(s).history === 'historical';
export function careerRank(g: BbState): BbRank | undefined { return g.career ? BB_TRACKS[g.career.track][g.career.rank] : undefined; }
const inTown = (g: BbState) => g.place !== VILLAGE;
const rich = (g: BbState) => g.cls === 'awilum' || g.cls === 'tamkarum';
const bonded = (s: GameState) => (BBS(s).bondUntil ?? -1e9) > s.year;

const NAMES = {
  m: ['Sin-iddinam', 'Awil-Marduk', 'Ibni-Amurrum', 'Shamash-hazir', 'Warad-Sin', 'Nur-Ilabrat', 'Ilshu-ibni', 'Ubar-Shamash', 'Etel-pi-Marduk', 'Ipiq-Adad', 'Belshunu', 'Apil-Sin', 'Mar-Amurrim', 'Lu-Ninurta'],
  f: ['Amat-Shamash', 'Beltani', 'Iltani', 'Lamassani', 'Erishti-Aya', 'Huzalatum', 'Tabni-Ishtar', 'Shat-Aya', 'Ahassunu', 'Ummi-waqrat', 'Nish-inishu', 'Bittinaya'],
};
const SLAVE_NAMES = { m: ['Ili-ippalsam', 'Sin-ishmeanni', 'Warad-Ishtar', 'Dadiya', 'Ana-pani-ili'], f: ['Shamash-nuri', 'Ishtar-ummi', 'Amat-Marduk', 'Bittum', 'Hunabatum'] };
/** Babylonians had no family names: a person was “son of” or “daughter of” their father. */
const SURNAMES: Record<BbClass, readonly string[]> = {
  awilum: ['son of Sin-magir', 'son of Ilshu-bani', 'son of Etel-pi-Shamash', 'son of Lipit-Ishtar', 'son of Ibbi-Ilabrat'],
  mushkenum: ['son of Ahuni', 'son of Ili-iqisham', 'son of Puzur-Akshak', 'son of Nabi-ilishu'],
  wardum: ['of the house of Balmunamhe', 'of the house of Sin-ahhu', 'of the house of Ilshu-ibnishu'],
  tamkarum: ['son of Balmunamhe', 'son of Ea-nasir', 'son of Sin-ahhu', 'son of Iddin-Lagamal'],
  scribe: ['son of Ku-Ningal', 'son of Nabi-Enlil', 'son of Ur-Utu', 'son of Lu-Inanna'],
};
function birth(s: GameState, o: { birthYear: number; gender?: Gender; parents?: Person[]; place: string; first?: string; last?: string; cls: BbClass; slave?: boolean }): Person {
  const x = makePerson(s, { birthYear: o.birthYear, country: BB_C, city: o.place, wealthClass: 1, ...(o.parents ? { parents: o.parents } : {}), ...(o.gender ? { gender: o.gender } : {}), ...(o.first ? { first: o.first } : {}) });
  if (!o.first) {
    const taken = takenNames(s, o.parents ?? []);
    const pool = o.slave ? SLAVE_NAMES : NAMES;
    const base = x.gender === 'male' ? pool.m : pool.f;
    const free = base.filter((n) => !taken.has(n));
    x.first = R(s).pick(free.length ? free : base);
  }
  const father = o.parents?.find((q) => q.gender === 'male');
  x.last = o.last ?? (father && !o.slave ? `${x.gender === 'male' ? 'son' : 'daughter'} of ${father.first}` : R(s).pick(SURNAMES[o.cls]));
  if (x.gender === 'female') x.last = x.last.replace(/^son of/, 'daughter of');
  if (!o.parents?.length) { const rng = R(s); x.look.skin = rng.int(1, 2); x.look.hairColor = 0; x.look.eyes = 0; }
  return x;
}
function distinct(s: GameState, x: Person, me: Person): void {
  if (x.first !== me.first) return;
  x.first = R(s).pick((x.gender === 'male' ? NAMES.m : NAMES.f).filter((n) => n !== me.first));
}

// ------------------------------------------------------------ a new life
export interface BbStart { seed?: number; first?: string; gender?: Gender; cls?: BbClass; faith?: BbFaith; start?: 'born' | 'youth' | 'adult'; history?: 'historical' | 'alternate' }
const START: Record<BbClass, { cash: number; standing: number; trade?: string; womanTrade?: string; father: string; mother: string; place: string; faith: BbFaith }> = {
  awilum: { cash: 40, standing: 35, trade: 'merchant', womanTrade: 'weaver', father: 'An awilum, with fields by the Arahtum canal', mother: 'Keeping the house', place: BABYLON, faith: 'marduk' },
  mushkenum: { cash: 4, standing: 10, trade: 'farmer', womanTrade: 'weaver', father: 'Farms the palace’s land', mother: 'Weaver', place: VILLAGE, faith: 'shamash' },
  wardum: { cash: 1, standing: 0, trade: 'potter', womanTrade: 'weaver', father: 'A slave of a merchant’s house', mother: 'A slave-woman, a weaver', place: BABYLON, faith: 'marduk' },
  tamkarum: { cash: 120, standing: 30, trade: 'merchant', womanTrade: 'tavern', father: 'A tamkarum of the king', mother: 'Keeping the accounts of the house', place: SIPPAR, faith: 'shamash' },
  scribe: { cash: 20, standing: 25, trade: 'scribe', womanTrade: 'weaver', father: 'A scribe of the temple', mother: 'Keeping the house', place: BABYLON, faith: 'enlil' },
};

export function newBbGame(o: BbStart = {}): GameState {
  const seed = (o.seed ?? Math.floor(Math.random() * 2 ** 31)) >>> 0;
  const s = emptyState(seed, BB_START);
  s.era = 'babylon';
  const rng = R(s);
  const cls: BbClass = o.cls ?? 'mushkenum';
  const st = START[cls];
  const faith: BbFaith = o.faith ?? st.faith;
  const place = st.place;
  const slave = cls === 'wardum';
  const myAge = o.start === 'born' ? 0 : o.start === 'adult' ? 20 : 16;
  const fam = rng.pick(SURNAMES[cls]);
  const father = birth(s, { birthYear: BB_START - myAge - rng.int(20, 34), gender: 'male', place, last: fam, cls, slave });
  const mother = birth(s, { birthYear: BB_START - myAge - rng.int(16, 26), gender: 'female', place, last: fam, cls, slave });
  relate(s, father, mother, 'spouse', 'spouse', rng.int(40, 75)); father.spouseId = mother.id; mother.spouseId = father.id;
  const me = birth(s, { birthYear: BB_START - myAge, parents: [father, mother], place, cls, slave, ...(slave ? { last: fam } : {}), ...(o.gender ? { gender: o.gender } : {}), ...(o.first ? { first: o.first } : {}) });
  s.playerId = me.id; me.wasPlayer = true; me.sig = true;
  relate(s, me, father, 'parent', 'child', 70, 80);
  relate(s, me, mother, 'parent', 'child', 80, 85);
  for (let i = 0; i < rng.int(1, 4); i++) {
    const sb = birth(s, { birthYear: Math.max(mother.birthYear + 15, BB_START - rng.int(Math.max(0, myAge - 8), myAge + 8)), parents: [father, mother], place, cls, slave, ...(slave ? { last: fam } : {}) });
    if (ageOf(s, sb) < 0) continue;
    relate(s, me, sb, 'sibling', 'sibling', rng.int(45, 80)); sb.sig = true; sb.flags.keep = 1;
  }
  for (const x of [father, mother]) { x.sig = true; x.flags.keep = 1; }
  father.trade = st.father; mother.trade = st.mother;
  const patron = birth(s, { birthYear: BB_START - rng.int(36, 55), gender: 'male', place, cls: 'tamkarum' });
  patron.trade = slave ? 'Your owner, a merchant' : cls === 'scribe' ? 'The ummia — the master of the tablet house' : cls === 'mushkenum' ? 'The overseer of the palace fields' : 'A merchant who lends silver at a fifth';
  distinct(s, patron, me);
  patron.sig = true; patron.flags.keep = 1; patron.cash = SH(600);
  relate(s, me, patron, 'boss', 'coworker', 40, 35);
  for (let i = 0; i < 5; i++) {
    const n = birth(s, { birthYear: BB_START - myAge - rng.int(-4, 10), place, cls: cls === 'wardum' ? 'mushkenum' : cls });
    distinct(s, n, me);
    n.trade = ageOf(s, n) < 12 ? 'Child' : place === VILLAGE ? rng.pick(['Tenant farmer', 'Shepherd', 'Weaver', 'Boatman']) : rng.pick(['Potter', 'Brewer', 'Builder', 'Weaver', 'Boatman', 'Barber']);
    n.sig = true; n.flags.keep = 1;
    if (myAge >= 6) relate(s, me, n, 'friend', 'friend', rng.int(35, 65));
  }
  const adult = myAge >= 14;
  const tradeId = !adult ? undefined : man(me) ? st.trade : st.womanTrade;
  s.bab = {
    cls, faith, history: o.history ?? 'historical', place, slave, standing: st.standing, edubba: 0, tablets: 0, caravans: 0, battles: 0, seen: [], news: [],
    ...(tradeId ? { trade: { id: tradeId, skill: 30, since: BB_START } } : {}),
    ...((cls === 'scribe' || cls === 'tamkarum' || (cls === 'awilum' && man(me))) && myAge >= 14 ? { literate: true } : {}),
  };
  if (myAge >= 16) me.cash = SH(st.cash); else father.cash = SH(st.cash);
  me.trade = occupation(s, me);
  log(s, `I was ${myAge ? `born ${myAge} years ago` : 'born'} ${place === VILLAGE ? 'in a reed-and-mud house in a village on the Euphrates' : place === SIPPAR ? 'in Sippar, the city of Shamash' : 'in Babylon, inside the walls'}${slave ? ', a slave' : ''}. ${BB_CLASS_NAME[cls]}.`, 'big');
  if (myAge > 0) log(s, `It is ${yearLabel(s.year)}, the first year of King ${rulerOf(s.year)}. I am ${fullName(me)}, ${myAge} years old.`, 'neutral');
  chronicle(s, me);
  snapshot(s, 'year', `Start · ${yearLabel(s.year)}`);
  return s;
}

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
function news(s: GameState, t: string, tone: 'good' | 'bad' | 'neutral' | 'big' = 'neutral'): void { log(s, t, tone); BBS(s).news.push(t); }
const P$ = (s: GameState, n: number) => Math.round(SH(n) * (hist(s) ? priceLevel(s.year) : 1));
export function placeName(_s: GameState, g: BbState): string { return g.place; }
export function occupation(s: GameState, p: Person): string {
  const g = BBS(s);
  const age = ageOf(s, p);
  if (age < 5) return 'Child';
  if (bonded(s)) return `In a creditor’s house for debt, until ${yearLabel(g.bondUntil!)}`;
  if (age < 12) return g.edubba ? 'At the tablet house' : g.place === VILLAGE ? 'Scaring birds off the barley' : 'Child';
  const r = careerRank(g);
  if (r) return r.title;
  const t = g.trade ? BB_TRADE_BY_ID[g.trade.id]!.name : undefined;
  if (g.slave) return t ? `${t} (a slave)` : 'A slave of the house';
  if (t) return t;
  return man(p) ? 'Hired man' : 'Keeping the house';
}
export function warFor(s: GameState, y = s.year): BbWar | undefined {
  const g = BBS(s);
  if (g.history === 'historical') return bbWarIn(y);
  const c = g.altWar?.[y];
  return c ? { id: `alt${y}`, from: y, to: y, name: `War with ${c}`, where: c, card: 'alt', won: true } : undefined;
}
const hard = (s: GameState) => (BBS(s).hard ?? 0) > 0;
const freedomPrice = (s: GameState) => P$(s, SLAVE_PRICE * (hist(s) && s.year >= BC(1720) ? 1.5 : 1));

// ------------------------------------------------------------ actions
export interface BbAction { id: string; label: string; group: string; locked?: string; hint?: string }
export function bbActions(s: GameState, p: Person): BbAction[] {
  const out: BbAction[] = [];
  const add = (id: string, label: string, group: string, locked?: string, hint?: string) => out.push({ id, label, group, ...(locked ? { locked } : {}), ...(hint ? { hint } : {}) });
  if (!p.alive) return out;
  const g = BBS(s);
  const age = ageOf(s, p);
  const y = s.year;
  const H$ = hist(s);
  if (s.shift?.kind === 'edubba' || s.shift?.kind === 'harranum' || s.shift?.kind === 'redum') { add('bb_continue', s.shift.kind === 'edubba' ? 'Back to the tablet' : s.shift.kind === 'harranum' ? 'Back on the road' : 'Back to the war', 'Now'); return out; }
  const once = (k: string, n = 1) => (useCount(s, k) >= n ? 'Done this year.' : undefined);
  const cash = purse(s, p);
  const bond = bonded(s) ? `You are in your creditor’s house until ${yearLabel(g.bondUntil!)}.` : undefined;
  const W = 'Work';
  if (age < 5) add('bb_play', 'Play with a clay rattle', W, once('bb_play', 2));
  else if (age < 12) add('bb_errand', g.place === VILLAGE ? 'Scare the birds off the barley' : 'Fetch water from the canal', W, once('bb_errand'));
  if (age >= 7 && age <= 17 && !g.literate) add('bb_edubba', `Spend a year at the tablet house (${money(s, P$(s, 1))} in gifts to the master)`, W, once('bb_edubba') ?? (g.slave ? 'Slaves are not sent to the tablet house.' : !man(p) && !['scribe', 'tamkarum', 'awilum'].includes(g.cls) ? 'Only a few daughters of scribes and rich houses learn to write.' : cash < P$(s, 1) ? `You need ${money(s, P$(s, 1))}.` : undefined), `Sumerian, the signs, the sums, and the master’s stick. Years so far: ${g.edubba}.`);
  if (age >= 12) {
    const r = careerRank(g);
    if (g.trade && !r) {
      const t = BB_TRADE_BY_ID[g.trade.id]!;
      add('bb_work', `Work every hour as a ${t.name.toLowerCase()} (skill ${Math.round(g.trade.skill)})`, W, once('bb_work') ?? bond, g.slave ? 'Most of it goes to your owner; some of it is yours to keep.' : 'More silver and skill, at a cost to your health.');
      if (t.kind === 'harranum') add('bb_caravan', `Lead a caravan to ${H$ && y >= BC(1759) ? 'Susa' : 'Mari'}`, W, once('bb_caravan') ?? bond ?? (age < 18 ? 'Too young to lead a caravan.' : undefined), `Caravans so far: ${g.caravans}.`);
      add('bb_quit', 'Give up your work', W, g.slave ? 'A slave works where his owner puts him.' : undefined);
    } else if (!r) {
      for (const t of BB_TRADES) {
        const lock = g.slave && t.free ? 'Not for a slave.' : t.town && !inTown(g) ? 'Only in a city.' : t.village && inTown(g) ? 'Only in a village.' : t.sippar && g.place !== SIPPAR ? 'Only at Sippar, in the cloister of Shamash.'
          : t.who === 'men' && !man(p) ? 'Men’s work.' : t.who === 'women' && man(p) ? 'Women’s work.' : t.cls && !t.cls.includes(g.cls) ? 'Not for your family.' : t.literate && !g.literate ? 'You need to read and write.'
            : t.min && p.stats.smarts < t.min ? `Needs smarts ${t.min}.` : t.id === 'naditu' && p.spouseId ? 'A married woman cannot enter the cloister.' : t.id === 'naditu' && cash < P$(s, 10) ? `Your dowry must be ${money(s, P$(s, 10))}.` : undefined;
        add(`bb_trade:${t.id}`, `Take up work: ${t.name.toLowerCase()}`, 'Find work', lock, t.desc);
      }
    }
  }
  // --- slavery and debt
  const D = 'Freedom and debt';
  if (g.slave && age >= 14) add('bb_freedom', `Buy your freedom from your owner (${money(s, freedomPrice(s))})`, D, cash < freedomPrice(s) ? `Your owner asks ${money(s, freedomPrice(s))}.` : undefined, 'A slave may own property, and buy himself free before witnesses.');
  if (!g.slave && age >= 16 && cash < 0) add('bb_plead', 'Ask your creditor for another year', D, once('bb_plead') ?? bond, 'Interest is a third on barley and a fifth on silver — and if you cannot pay, he may take you into his house for three years.');
  // --- moving
  const G = 'Moving';
  if (age >= 16) {
    const move = once('bb_moveyear') ?? bond ?? (g.slave ? 'A slave goes where his owner sends him.' : undefined);
    if (g.place !== BABYLON) add('bb_tobabylon', 'Move to Babylon', G, move, 'The Esagila, the Etemenanki rising, and the palace.');
    if (g.place !== SIPPAR) add('bb_tosippar', 'Move to Sippar', G, move, 'The city of Shamash: the Ebabbar temple, the cloister of the naditu, and the merchants’ quay.');
    if (g.place !== LARSA) add('bb_tolarsa', 'Move to Larsa', G, move ?? (H$ && !conquered(y) ? 'Larsa is Rim-Sin’s, and at war with us.' : H$ && y >= BC(1720) ? 'The south is emptying.' : undefined), 'The old capital of the south, with fields to give to settlers.');
    if (g.place !== VILLAGE) add('bb_tovillage', 'Move out to a village', G, move, 'Barley, dates, sheep, and the canal.');
  }
  // --- the temple and the town
  const T = 'The temple and the town';
  if (age >= 12) {
    add('bb_pray', `Make an offering to ${BB_FAITH_NAME[g.faith].split(',')[0]}`, T, once('bb_pray'));
    add('bb_diviner', `Ask a diviner to read a sheep’s liver (${money(s, P$(s, 0.5))})`, T, once('bb_diviner') ?? (cash < P$(s, 0.5) ? `You need ${money(s, P$(s, 0.5))}.` : undefined));
    if (age >= 16) add('bb_tavern', 'Drink beer in the tavern', T, once('bb_tavern'));
  }
  // --- careers
  const C = 'Careers';
  const r = careerRank(g);
  if (g.career && r) {
    const t = g.career.track;
    const next = BB_TRACKS[t][g.career.rank + 1];
    if (next && !(t === 'army' && g.career.rank < 2)) add('bb_promote', `Seek promotion: ${next.title}`, C, once('bb_promote')
      ?? (y - g.career.since < (t === 'army' ? 2 : 4) ? `You have been ${r.title.toLowerCase()} only since ${yearLabel(g.career.since)}.` : undefined)
      ?? (g.standing < next.standing ? `You need standing ${next.standing}.` : next.smarts && p.stats.smarts < next.smarts ? `Needs smarts ${next.smarts}.` : undefined));
    add('bb_leavecareer', t === 'army' ? 'Give back the king’s field and leave the army' : 'Leave the palace', C, t === 'army' && warFor(s) ? 'In wartime? A soldier who sends a hireling in his place is put to death, and the hireling takes his house.' : undefined);
  } else if (age >= 16) {
    add('bb_army', 'Serve the king as a soldier, for a field', C, g.slave ? 'Not for a slave.' : !man(p) ? 'Women do not serve in the army.' : bond ?? (age > 50 ? 'Too old.' : undefined), 'A redum: a field, a house and an orchard from the king, for as long as you serve. It cannot be sold.');
    add('bb_palace', 'Become a scribe of the palace', C, g.slave ? 'Not for a slave.' : !man(p) ? 'The palace scribes are men.' : !g.literate ? 'You need to read and write.' : bond, 'Letters to governors, lists of soldiers and fields, and the king’s judgements.');
  }
  const w = warFor(s);
  if (g.career?.track === 'army' && w) add('bb_campaign', `Go to war: ${w.where}`, 'War', useCount(s, 'bb_campaign') ? 'You have fought this year.' : undefined);
  else if (g.career?.track === 'army') add('bb_drill', 'Guard the canals and the fields', 'War', once('bb_drill'));
  // --- home
  if (age >= 15 && !p.spouseId) add('bb_marry', man(p) ? 'Pay the bride-price and marry' : 'Marry', 'Home & family', once('bb_marry') ?? (g.trade?.id === 'naditu' ? 'A naditu of Shamash does not marry.' : bond));
  return out;
}

export function bbAct(s: GameState, p: Person, id: string): string {
  const a = bbActions(s, p).find((x) => x.id === id);
  if (!a) return 'Not now.';
  if (a.locked) return a.locked;
  const g = BBS(s);
  const rng = R(s);
  const [verb, arg] = id.split(':');
  switch (verb) {
    case 'bb_continue': return 'CONTINUE';
    case 'bb_play': use(s, 'bb_play'); stat(p, 'happiness', 3); return rng.pick(['A clay rattle shaped like a pig.', 'Knucklebones in the courtyard.', 'A toy boat on the canal.']);
    case 'bb_errand': use(s, 'bb_errand'); ext(p, 'fitness', 2); return g.place === VILLAGE ? 'You threw clods at the crows all day.' : 'Two jars of water from the canal, on your head.';
    case 'bb_edubba': use(s, 'bb_edubba'); spend(s, p, P$(s, 1), 'Gifts to the master of the tablet house'); return startShift(s, p, 'edubba');
    case 'bb_trade': {
      const t = BB_TRADE_BY_ID[arg!]!;
      if (t.id === 'naditu') { spend(s, p, P$(s, 10), 'A dowry for the cloister'); p.flags.bbNaditu = 1; g.standing = clamp(g.standing + 5); }
      g.trade = { id: t.id, skill: 15, since: s.year }; p.trade = occupation(s, p);
      return t.id === 'naditu' ? 'Your father brought your dowry to the cloister of Shamash: you are a naditu now, a bride of the god, with your own house in the gagum and your own silver to lend.' : `You have taken up work: ${t.name.toLowerCase()}. ${t.desc}`;
    }
    case 'bb_work': use(s, 'bb_work'); stat(p, 'health', -3); g.trade!.skill = Math.min(100, g.trade!.skill + 4); return 'From dawn until the lamps.';
    case 'bb_quit': delete g.trade; p.trade = occupation(s, p); return 'You have given it up.';
    case 'bb_caravan': use(s, 'bb_caravan'); return startShift(s, p, 'harranum');
    case 'bb_freedom': {
      spend(s, p, freedomPrice(s), 'The price of freedom'); g.slave = false; p.flags.bbFree = 1; g.standing = clamp(g.standing + 8);
      if (g.trade && BB_TRADE_BY_ID[g.trade.id]!.free) delete g.trade;
      p.trade = occupation(s, p);
      return 'Before witnesses, your owner took the silver, broke the tablet of sale, and the barber shaved off the slave-mark. You are free. You turned your face to the sun, as the free do.';
    }
    case 'bb_plead': { use(s, 'bb_plead'); if (rng.chance(0.5)) { g.grace = s.year; g.standing = clamp(g.standing - 1); const h = head(s, p); h.cash -= Math.round(Math.abs(h.cash) * 0.2); return 'He agreed to wait another year — for a new tablet, with a fifth more on it.'; } return 'He said the law is the law.'; }
    case 'bb_tobabylon': moveTo(s, p, BABYLON); return 'Babylon: the Esagila of Marduk, and the bricks stamped with the king’s name.';
    case 'bb_tosippar': moveTo(s, p, SIPPAR); return 'Sippar, where the sun-god lives, and the naditu lend silver from behind the cloister wall.';
    case 'bb_tolarsa': moveTo(s, p, LARSA); return 'Larsa, the city of the sun in the south, and a field from the king’s governor.';
    case 'bb_tovillage': moveTo(s, p, VILLAGE); return 'A house of reed and mud, a field of barley, and the canal.';
    case 'bb_pray': use(s, 'bb_pray'); ext(p, 'stress', -3); stat(p, 'happiness', 2); return rng.pick(['Flour, beer and a little incense before the god’s statue.', 'A clay figurine of yourself praying, left in the temple to pray for you.', 'A lamb for the god — the priests ate it.']);
    case 'bb_diviner': { use(s, 'bb_diviner'); spend(s, p, P$(s, 0.5), 'A diviner'); return `The diviner read the liver square by square. ${rng.chance(0.5) ? 'The “path” was present and the “gate of the palace” was whole: a favourable omen.' : 'There was a hole in the “station”: be careful this year.'}`; }
    case 'bb_tavern': use(s, 'bb_tavern'); stat(p, 'happiness', 3); return rng.pick(['Sweet beer through a reed, and a song about Gilgamesh.', 'The tavern-keeper tried to sell you beer at the silver price instead of the barley price. You knew the law.', 'A man in the corner was talking about the king, quietly.']);
    case 'bb_army': g.oldTrade = g.trade; delete g.trade; g.career = { track: 'army', rank: 0, since: s.year }; p.trade = occupation(s, p); return 'A field of the king’s, a house and an orchard — yours for as long as you serve. Your name is on the list of the troops.';
    case 'bb_palace': g.career = { track: 'palace', rank: 0, since: s.year }; delete g.trade; p.trade = occupation(s, p); return 'A tablet of soft clay, a reed stylus, and the king’s letters to write: “To Sin-iddinam, say: thus says Hammurabi…”';
    case 'bb_promote': return promote(s, p);
    case 'bb_leavecareer': { const was = g.career?.track; delete g.career; if (was === 'army' && g.oldTrade) { g.trade = g.oldTrade; delete g.oldTrade; } p.trade = occupation(s, p); return was === 'army' ? 'You gave back the king’s field.' : 'You have left the palace.'; }
    case 'bb_campaign': return startCampaign(s, p);
    case 'bb_drill': use(s, 'bb_drill'); ext(p, 'fitness', 2); p.skills.arms = Math.min(100, (p.skills.arms ?? 0) + 1); return 'Guarding the canal against cattle thieves and Sutean raiders.';
    case 'bb_marry': return marry(s, p);
    default: return 'Not now.';
  }
}

function moveTo(s: GameState, p: Person, place: string): void {
  const g = BBS(s);
  use(s, 'bb_moveyear');
  g.place = place; p.city = place;
  if (g.trade) { const t = BB_TRADE_BY_ID[g.trade.id]!; if ((t.town && place === VILLAGE) || (t.village && place !== VILLAGE) || (t.sippar && place !== SIPPAR)) delete g.trade; }
  p.trade = occupation(s, p);
}

function promote(s: GameState, p: Person): string {
  const g = BBS(s);
  const rng = R(s);
  use(s, 'bb_promote');
  const t = g.career!.track;
  const next = BB_TRACKS[t][g.career!.rank + 1]!;
  const chance = clamp(0.3 + (g.standing - next.standing) / 60 + (p.stats.smarts - (next.smarts ?? 40)) / 150 + (rich(g) ? 0.06 : 0), 0.06, 0.75);
  if (!rng.chance(chance)) { g.standing = clamp(g.standing - 1); return 'The king gave it to someone else.'; }
  g.career!.rank += 1; g.career!.since = s.year;
  g.standing = clamp(g.standing + 5);
  p.trade = occupation(s, p);
  if (next.id === 'general') { ext(p, 'fame', 12); addFact(s, p.id, 'fame', 'was a general of the king of Babylon', true, [], 8); }
  if (next.id === 'sukkal') { p.flags.bbSukkal = 1; ext(p, 'fame', 14); addFact(s, p.id, 'fame', 'was sukkal to the king of Babylon', true, [], 9); }
  log(s, `I became ${next.title}.`, 'big');
  return `You are ${next.title} now.`;
}

function marry(s: GameState, p: Person): string {
  const g = BBS(s);
  const rng = R(s);
  use(s, 'bb_marry');
  const sp = birth(s, { birthYear: s.year - (man(p) ? rng.int(14, 20) : rng.int(18, 30)), gender: man(p) ? 'female' : 'male', place: g.place, cls: g.slave ? 'mushkenum' : g.cls });
  sp.sig = true; sp.flags.keep = 1;
  sp.trade = man(p) ? (g.place === VILLAGE ? 'Weaver' : 'Keeping the house') : g.place === VILLAGE ? 'Tenant farmer' : rng.pick(['Potter', 'Boatman', 'Builder', 'Brewer']);
  relate(s, p, sp, 'spouse', 'spouse', rng.int(35, 70), rng.int(35, 70)); p.spouseId = sp.id; sp.spouseId = p.id;
  if (man(p)) spend(s, p, P$(s, rich(g) ? 10 : 2), 'The bride-price');
  stat(p, 'happiness', 5);
  return `You married ${fullName(sp)}. ${man(p) ? 'The bride-price went to her father, her dowry came with her, and the marriage tablet was sealed before witnesses — without a tablet, the law says, she is not a wife.' : 'Your dowry went with you, and stays yours: if he divorces you, he must give it back.'}${g.slave && man(p) ? ' Your children by a free woman will be free.' : ''}`;
}

// ------------------------------------------------------------ the tablet house and the caravan (played as situations)
function startShift(s: GameState, p: Person, kind: 'edubba' | 'harranum'): string {
  const g = BBS(s);
  const rng = R(s);
  const deck = kind === 'edubba' ? 'bb_edubba' : 'bb_harranum';
  const cards = rng.shuffle([...deckCards(s, deck)]).slice(0, 3).map((c) => c.id);
  const names = shiftNames(s, p);
  names.boss = kind === 'edubba' ? 'the ummia' : 'your partner';
  s.shift = {
    kind, track: g.trade?.id ?? kind, decks: [deck], cards, step: 0, score: 0, ok: 0, perf: 0, earned: 0, names, notes: [],
    tier: Math.round(clamp(25 + (kind === 'edubba' ? g.edubba * 5 + p.stats.smarts / 4 : (g.trade?.skill ?? 0) / 2 + g.caravans * 3))),
    camp: { id: `${kind}${s.year}`, name: kind === 'edubba' ? 'A year at the tablet house' : 'A caravan', where: kind === 'edubba' ? 'the tablet house' : 'the road', days: 1, kind, won: true, role: 'soldier', how: 'volunteer', valour: 0, plunder: 0, ransom: 0 },
  };
  return kind === 'edubba' ? 'EDUBBA' : 'HARRANUM';
}
function finishWork(s: GameState, p: Person, sh: ActiveShift): string {
  const g = BBS(s);
  const rng = R(s);
  const camp = sh.camp!;
  if (sh.kind === 'edubba') {
    g.edubba += 1;
    g.tablets += camp.valour;
    stat(p, 'smarts', 2 + Math.min(3, camp.valour));
    if (g.edubba >= 4 && (g.tablets >= 8 || g.edubba >= 6)) {
      g.literate = true;
      if (g.tablets >= 8) { p.flags.bbEdubba = 1; g.standing = clamp(g.standing + 4); }
      p.trade = occupation(s, p);
      return g.tablets >= 8 ? 'The ummia has looked at your last tablet and said nothing, which is the highest praise there is. You are a scribe — a son of the tablet house.' : 'You can read and write now — not beautifully, but well enough.';
    }
    return camp.valour >= 3 ? 'A good year: the master kissed your tablet.' : camp.valour >= 1 ? 'Another year of signs.' : 'A bad year. You were beaten more than you wrote.';
  }
  if (camp.fell || p.stats.health <= 0 || rng.chance(0.03)) {
    if (survivesAll(s, p)) p.stats.health = Math.max(15, p.stats.health);
    else { playerDies(s, rng.pick(['Killed by robbers on the road to Mari', 'Fever, on the road', 'Drowned crossing the river'])); return 'The donkeys came home without you.'; }
  }
  g.caravans += 1;
  if (g.trade) g.trade.skill = Math.min(100, g.trade.skill + 2 + camp.valour);
  const profit = Math.round(P$(s, 4 + camp.valour * 3 + camp.plunder * 4));
  pay(s, p, profit, 'Trade', 'Profit on a caravan');
  const lines = [`Home, with ${money(s, profit)} of profit after your partner’s share.`];
  if (g.caravans >= 6 && !p.flags.bbMerchant) { p.flags.bbMerchant = 1; g.standing = clamp(g.standing + 8); lines.push('The merchants of the quay have made you their overseer: you settle their accounts with the palace, and their quarrels.'); }
  return lines.join(' ');
}
SHIFT_HOOKS.edubba = finishWork;
SHIFT_HOOKS.harranum = finishWork;

// ------------------------------------------------------------ war (played as situations)
function startCampaign(s: GameState, p: Person): string {
  const g = BBS(s);
  const rng = R(s);
  const w = warFor(s)!;
  use(s, 'bb_campaign');
  const pick = (deck: string, taken: string[]) => { const pl = deckCards(s, deck).filter((c) => !taken.includes(c.id)); return pl.length ? rng.pick(pl).id : undefined; };
  const decks = ['bb_march', 'bb_battle', 'bb_named', 'bb_after'];
  const cards: string[] = [];
  for (const d of decks) { const id = d === 'bb_named' ? `bb_named.${w.card}` : pick(d, cards); if (id) cards.push(id); }
  const names = shiftNames(s, p);
  names.boss = 'the laputtum';
  s.shift = {
    kind: 'redum', track: careerRank(g)?.id ?? 'redum', decks, cards, step: 0, score: 0, ok: 0, perf: 0, earned: 0, names, notes: [],
    tier: Math.round(clamp(25 + g.battles * 4 + (p.skills.arms ?? 0) / 2 + (g.career?.rank ?? 0) * 5)),
    camp: { id: `${w.id}${s.year}`, name: w.name, where: w.where, days: 0, kind: 'soldier', won: w.won, role: 'soldier', how: 'levy', valour: 0, plunder: 0, ransom: 0 },
  };
  return 'REDUM';
}
function finishCampaign(s: GameState, p: Person, sh: ActiveShift): string {
  const camp = sh.camp!;
  const g = BBS(s);
  const rng = R(s);
  const w = warFor(s);
  const deadly = w?.deadly ?? 1;
  if (camp.fell || p.stats.health <= 0 || (rng.chance(0.04 * deadly) && !survivesAll(s, p))) {
    if (survivesAll(s, p)) p.stats.health = Math.max(15, p.stats.health);
    else { playerDies(s, w?.id === 'hittites' ? 'Killed when the Hittites sacked Babylon' : rng.chance(0.3) ? 'Fever, on campaign' : `Killed at ${camp.where}`); return 'Your name was struck off the list of the troops.'; }
  }
  g.battles += 1;
  if (w?.id === 'larsa') p.flags.bbLarsa = 1;
  if (w?.id === 'mari') p.flags.bbMari = 1;
  if (w?.id === 'hittites') p.flags.bbHittites = 1;
  const lines: string[] = [];
  if (w?.won) { const loot = P$(s, 2 + camp.plunder * 4 + camp.valour); pay(s, p, loot, 'Gifts', 'Your share of the booty'); lines.push(`Your share of the booty: ${money(s, loot)}.`); }
  if (camp.valour >= 4 && rng.chance(0.2)) { ext(p, 'fame', 6); g.standing = clamp(g.standing + 8); lines.push('The king has sent you a silver ring and a garment, and your name was read out.'); }
  p.skills.arms = Math.min(100, (p.skills.arms ?? 0) + 3);
  g.standing = clamp(g.standing + Math.min(6, camp.valour * 2));
  const next = g.career?.track === 'army' ? BB_TRACKS.army[(g.career?.rank ?? 0) + 1] : undefined;
  if (next && g.career!.rank < 2 && g.standing >= next.standing && rng.chance(0.3 + camp.valour * 0.08)) {
    g.career!.rank += 1; g.career!.since = s.year; p.trade = occupation(s, p);
    lines.push(`You have been made ${next.title.toLowerCase()}.`);
  }
  log(s, `I came home from ${camp.where}.`, camp.won ? 'good' : 'neutral');
  return ['You came home.', ...lines].join(' ');
}
SHIFT_HOOKS.redum = finishCampaign;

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
export function bbYear(s: GameState): string[] {
  const p = player(s);
  if (!p.alive) return [];
  const g = BBS(s);
  if (s.shift) autoShift(s);
  if (!p.alive) return g.news;
  const accounts = yearMoney(s, p);
  snapshot(s, s.year % 10 === 0 ? 'decade' : 'year', `New year ${yearLabel(s.year + 1)}`);
  s.prevUse = s.yearUse; s.yearUse = {};
  s.year += 1;
  s.journal.push({ year: s.year, age: ageOf(s, p), lines: [] });
  g.news = accounts ? [accounts] : [];
  if (g.hard) g.hard -= 1;
  if (g.bondUntil !== undefined && s.year >= g.bondUntil) { delete g.bondUntil; p.trade = occupation(s, p); news(s, 'Three years: the law says that is enough. Your creditor has let you go home, and the debt is paid.', 'good'); }
  if (g.career && g.career.rank >= 1 && g.career.track === 'palace') g.standing = clamp(g.standing + (g.career.rank >= 2 ? 2 : 1));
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
  const g = BBS(s);
  const rng = R(s);
  const h = head(s, p);
  const house = household(s, h);
  const hh = house.reduce((n, x) => n + (ageOf(s, x) < 12 ? 0.4 : 1), 0);
  const notes: string[] = [];
  const pl = hist(s) ? priceLevel(s.year) : 1;
  const lean = hard(s) ? 0.75 : 1;
  let income = 0;
  if (bonded(s)) return `${yearLabel(s.year)}: you worked in your creditor’s house, for your keep.`;
  if (g.trade && ageOf(s, p) >= 12 && !g.career) {
    const t = BB_TRADE_BY_ID[g.trade.id]!;
    const share = g.slave ? 0.4 : 1;
    const earn = Math.round(SH(t.pay * (0.55 + g.trade.skill / 120) * (useCount(s, 'bb_work') ? 1.2 : 1) * share) * pl * lean);
    pay(s, h, earn, 'Work', g.slave ? 'What your owner lets you keep' : `A year as a ${t.name.toLowerCase()}`); income += earn;
    g.trade.skill = Math.min(100, g.trade.skill + 1);
  }
  const r = careerRank(g);
  if (r && r.pay) { const earn = Math.round(SH(r.pay) * pl); pay(s, h, earn, 'Work', `As ${r.title}`); income += earn; }
  if (g.career?.track === 'army') { const crop = Math.round(SH(5 + g.career.rank * 3) * pl * lean); pay(s, h, crop, 'Property', 'Barley and dates from the king’s field'); income += crop; }
  if (!r && !g.trade && ageOf(s, p) >= 15 && !g.slave) { const earn = Math.round(SH(man(p) ? rng.int(8, 10) : rng.int(4, 6)) * pl * lean); pay(s, h, earn, 'Work', 'Hired work at six grains a day'); income += earn; }
  if (rich(g) && ageOf(s, h) >= 15 && !g.slave) { const rent = Math.round(SH(g.cls === 'tamkarum' ? 15 : 10) * pl * lean); pay(s, h, rent, 'Property', 'Rent from fields and houses, and interest on silver'); income += rent; }
  const sp = person(s, h.spouseId);
  if (sp?.alive && ageOf(s, sp) >= 15 && ageOf(s, sp) <= 60) {
    const [lo, hi] = man(sp) ? (g.cls === 'tamkarum' ? [25, 35] : g.cls === 'awilum' ? [15, 25] : g.cls === 'scribe' ? [14, 18] : [8, 10]) : [4, 6];
    const add = Math.round(SH(rng.int(lo, hi)) * pl * lean); pay(s, h, add, 'Work', `${sp.first}’s ${man(sp) ? 'earnings' : 'weaving and brewing'}`); income += add;
  }
  // the palace takes its share: rent on palace land, or service
  let tax = 0;
  if (ageOf(s, h) >= 15 && !g.slave) { const crop = g.place === VILLAGE && (g.trade?.id === 'farmer' || g.trade?.id === 'shepherd'); tax = Math.round(SH(crop ? 2 : rich(g) ? 3 : 0.5) * pl); pay(s, h, -tax, 'Tax', crop ? 'The palace’s share of the harvest' : 'Dues to the palace and the temple'); }
  const keep = g.place === VILLAGE ? 0.8 : 1;
  const living = Math.round(SH(hh * KEEP_ADULT * keep * (g.slave ? 0.25 : 1) + (rich(g) ? 6 : 0)) * pl);
  pay(s, h, -living, 'Living', `Barley, oil, wool and beer for ${yearLabel(s.year)}${g.slave ? ' (your owner gives the rations)' : ''}`);
  if (hard(s)) notes.push('A hard year.');
  // the law of debt: a man who cannot pay may give himself, his wife or a child to his creditor, for three years
  if (h === p && h.cash < -P$(s, 12) && !g.slave && ageOf(s, p) >= 16 && g.grace !== s.year) {
    g.bondUntil = s.year + 4; h.cash = 0; g.standing = clamp(g.standing - 5); p.flags.bbBonded = 1;
    notes.push(`We could not pay. I have gone into my creditor’s house to work off the debt — three years, the law says, and then I go free.`);
  } else if (h.cash < 0) notes.push('We owe the merchant barley, at a third.');
  for (const t of notes) log(s, t, 'neutral');
  return [`${yearLabel(s.year)}: ${money(s, income)} came in; the household cost ${money(s, living + tax)}.`, ...notes].join(' ');
}

function people(s: GameState, p: Person): void {
  const g = BBS(s);
  const rng = R(s);
  const y = s.year;
  for (const o of Object.values(s.people)) {
    if (!o.alive || o.id === p.id || o.country !== BB_C) continue;
    const a = ageOf(s, o);
    const q = a < 1 ? 0.2 : a < 5 ? 0.04 : a < 15 ? 0.007 : 0.01 * Math.exp(0.06 * (a - 20));
    const fam = p.rels[o.id] && ['parent', 'child', 'spouse', 'sibling'].includes(p.rels[o.id]!.kind);
    if (rng.chance(Math.min(0.6, q)) && !(fam && cheatOn(s, 'protectFamily'))) {
      o.alive = false; o.deathYear = y;
      o.deathCause = a < 5 ? rng.pick(['Fever', 'The demon Lamashtu, the midwives said', 'The flux']) : a > 60 ? 'Old age' : rng.pick(['Fever', 'The hand of a god', 'A wasting sickness', 'Drowned in the canal']);
      if (p.rels[o.id]) news(s, `${fullName(o)} died (${o.deathCause.toLowerCase()}).`, fam ? 'bad' : 'neutral');
      if (fam) stat(p, 'happiness', -12);
      if (fam && p.parents.includes(o.id) && o.cash > 0) { pay(s, p, o.cash, 'Inheritance', `From ${fullName(o)}`); o.cash = 0; }
    }
  }
  const sp = person(s, p.spouseId);
  const mother = p.gender === 'female' ? p : sp?.gender === 'female' ? sp : undefined;
  const father = mother === p ? sp : p;
  if (sp?.alive && mother && father && ageOf(s, mother) >= 15 && ageOf(s, mother) <= 42 && rng.chance(0.25)) {
    const kid = birth(s, { birthYear: y, parents: [father, mother], place: g.place, cls: g.cls, slave: g.slave && !man(p) });
    kid.sig = true; kid.trade = 'Child'; kid.flags.keep = 1;
    relate(s, p, kid, 'child', 'parent', 90, 90);
    relate(s, sp, kid, 'child', 'parent', 90, 90);
    news(s, `${kid.first} was born, and the midwife hung an amulet of Pazuzu over the bed against Lamashtu.`, 'big');
    if (mother === p && !survivesAll(s, p) && rng.chance(0.015)) { playerDies(s, 'Childbed'); return; }
  }
  const age = ageOf(s, p);
  applyYearCheats(s, p);
  stat(p, 'health', ((85 - Math.max(0, age - 25) * 0.9) - p.stats.health) * 0.25);
  if (age > 30) stat(p, 'looks', -rng.float(0, 1.1));
  const q = (age < 1 ? 0.14 : age < 5 ? 0.03 : age < 15 ? 0.006 : 0.008 * Math.exp(0.06 * (age - 20))) * clamp(Math.exp((60 - p.stats.health) / 25), 0.4, 6);
  if (!survivesAll(s, p) && (p.stats.health <= 0 || rng.chance(Math.min(0.6, q)))) { playerDies(s, age > 60 ? 'Old age' : rng.pick(['Fever', 'The hand of a god', 'A wasting sickness'])); return; }
  if (survivesAll(s, p) && p.stats.health <= 0) p.stats.health = 1;
}

function chronicle(s: GameState, p: Person): void {
  const g = BBS(s);
  if (!hist(s)) return;
  for (const c of BB_CHRONICLE) {
    if (c.y !== s.year || g.seen.includes(c.id)) continue;
    g.seen.push(c.id);
    news(s, c.text, c.tone);
    switch (c.fx) {
      case 'misharum': {
        const h = head(s, p);
        if (bonded(s) || h.cash < 0) { p.flags.bbMisharum = 1; delete g.bondUntil; if (h.cash < 0) h.cash = 0; p.trade = occupation(s, p); news(s, 'Your debts are written off, and the tablets broken. You are free of them.', 'good'); }
        break;
      }
      case 'larsa': if (g.career?.track === 'army') g.standing = clamp(g.standing + 2); break;
      case 'stele': if (g.place === BABYLON) stat(p, 'happiness', 2); break;
      case 'revolt': if (g.place === LARSA) { g.hard = Math.max(g.hard ?? 0, 2); news(s, 'The city is in revolt around you; the king’s army is coming.', 'bad'); } break;
      case 'nippur': if (g.place === LARSA) { g.hard = Math.max(g.hard ?? 0, 2); news(s, 'Larsa is dying: the canals are dry, and half the houses are empty.', 'bad'); } break;
      case 'sack': if (g.place === BABYLON) { const h = head(s, p); const lost = Math.round(Math.max(0, h.cash) * 0.6); h.cash -= lost; g.hard = Math.max(g.hard ?? 0, 3); news(s, `The Hittites took everything they could carry: ${money(s, lost)} of yours.`, 'bad'); if (!survivesAll(s, p) && R(s).chance(0.08)) { playerDies(s, 'Killed when the Hittites sacked Babylon'); return; } p.flags.bbHittites = 1; } break;
      default: break;
    }
  }
}

function rollAlt(s: GameState): void {
  const g = BBS(s);
  const rng = R(s);
  g.altWar ??= {};
  if (rng.chance(0.07)) g.altWar[s.year] = rng.pick(['Larsa', 'Eshnunna', 'Elam', 'Mari', 'the Kassites', 'the Suteans']);
  for (const k of Object.keys(g.altWar)) if (Number(k) < s.year - 3) delete g.altWar[Number(k)];
}

/** Plain numbers for the screen. */
export function bbView(s: GameState) {
  const g = BBS(s);
  const p = player(s);
  const w = warFor(s);
  const r = careerRank(g);
  return {
    year: yearLabel(s.year), ruler: rulerOf(s.year), cls: BB_CLASS_NAME[g.cls], faith: BB_FAITH_NAME[g.faith], place: placeName(s, g),
    slave: g.slave, bonded: bonded(s) ? yearLabel(g.bondUntil!) : undefined, literate: !!g.literate, edubba: g.edubba, standing: Math.round(g.standing),
    trade: g.trade ? { ...g.trade, name: BB_TRADE_BY_ID[g.trade.id]!.name } : undefined, career: r?.title, war: w ? { name: w.name, where: w.where } : undefined, hard: hard(s),
    caravans: g.caravans, battles: g.battles, news: g.news, purse: purse(s, p),
  };
}

export function bbHeir(s: GameState, h: Person): void {
  const g = BBS(s);
  delete g.career; delete g.oldTrade; delete g.bondUntil;
  if (g.trade && BB_TRADE_BY_ID[g.trade.id]!.who === 'men' && !man(h)) delete g.trade;
  if (g.trade && BB_TRADE_BY_ID[g.trade.id]!.who === 'women' && man(h)) delete g.trade;
  if (g.trade && (BB_TRADE_BY_ID[g.trade.id]!.literate || g.trade.id === 'naditu')) delete g.trade;
  delete g.literate; g.edubba = 0; g.tablets = 0;
  g.caravans = 0; g.battles = 0;
  g.standing = Math.round(g.standing * 0.7);
  h.trade = occupation(s, h);
}
ERA_HOOKS.bbHeir = bbHeir;
