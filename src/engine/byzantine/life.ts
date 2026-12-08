// Late Antiquity: a life in Constantinople from AD 527, lived a year at a time.
// Earn a living in a guild trade, from estates or from trade; join the Blues or
// the Greens and cheer — or race — in the Hippodrome; rise through the imperial
// service, the army (campaigns are played as situations) or the Church. The
// history arrives in its year: the Nika riot, Hagia Sophia, the plague, the
// wars of reconquest and the long struggle with Persia. Women could own property,
// run workshops and become deaconesses or nuns, but not hold office or serve in
// the army; the game says so where it matters. Deterministic: R(s) only.
import type { GameState, Person, Gender, ActiveShift } from '../types.js';
import type { ByzState } from './btypes.js';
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
import { deckCards, substancesOn } from '../content.js';
import {
  SOL, BYZ_START, BYZ_C, BYZ_CLASS_NAME, FACTION_NAME, rulerOf, PLAGUE_YEARS, BYZ_CHRONICLE, byzWarIn, BYZ_TRADES, BYZ_TRADE_BY_ID,
  OFFICES, ARMY, CHURCH, ESTATE_YIELD, ESTATE_PRICE, QUARTERS, type ByzClass, type ByzWar, type Faction, type Rank,
} from '../../content/byzantine.js';

export function BS(s: GameState): ByzState { if (!s.byz) throw new Error('Not a Constantinople game'); return s.byz; }
export const isByzantine = (s: GameState) => s.era === 'byzantine' && !!s.byz;
export const yearLabel = (y: number): string => (y > 0 ? `AD ${y}` : `${1 - y} BC`);
const man = (p: Person) => p.gender === 'male';
const TRACK_RANKS: Record<'civil' | 'army' | 'church', Rank[]> = { civil: OFFICES, army: ARMY, church: CHURCH };
export function careerRank(g: ByzState): Rank | undefined { return g.career ? TRACK_RANKS[g.career.track][g.career.rank] : undefined; }

function birth(s: GameState, o: { birthYear: number; gender?: Gender; parents?: Person[]; quarter: string; first?: string; last?: string }): Person {
  const x = makePerson(s, { birthYear: o.birthYear, country: BYZ_C, city: o.quarter, wealthClass: 1, ...(o.parents ? { parents: o.parents } : {}), ...(o.gender ? { gender: o.gender } : {}), ...(o.first ? { first: o.first } : {}) });
  if (o.last) x.last = o.last;
  if (o.first) x.first = o.first;
  return x;
}

// ------------------------------------------------------------ a new life
export interface ByzStart { seed?: number; first?: string; gender?: Gender; cls?: ByzClass; start?: 'born' | 'youth' | 'adult'; faction?: Faction; history?: 'historical' | 'alternate' }
const START: Record<ByzClass, { estates: number; cash: number; standing: number; trade?: string }> = {
  poor: { estates: 0, cash: 2, standing: 10 },
  artisan: { estates: 0, cash: 15, standing: 20, trade: 'baker' },
  merchant: { estates: 2, cash: 150, standing: 30, trade: 'merchant' },
  official: { estates: 6, cash: 90, standing: 40 },
  senator: { estates: 70, cash: 3000, standing: 60 },
};

export function newByzGame(o: ByzStart = {}): GameState {
  const seed = (o.seed ?? Math.floor(Math.random() * 2 ** 31)) >>> 0;
  const s = emptyState(seed, BYZ_START);
  s.era = 'byzantine';
  const rng = R(s);
  const cls = o.cls ?? 'artisan';
  const st = START[cls];
  const quarter = cls === 'senator' ? rng.pick(['Hormisdas', 'the Strategion', 'Blachernae']) : rng.pick(QUARTERS);
  const myAge = o.start === 'born' ? 0 : o.start === 'adult' ? 20 : 16;
  const father = birth(s, { birthYear: BYZ_START - myAge - rng.int(26, 38), gender: 'male', quarter });
  const sur = father.last;
  const mother = birth(s, { birthYear: BYZ_START - myAge - rng.int(18, 28), gender: 'female', quarter, last: sur });
  relate(s, father, mother, 'spouse', 'spouse', rng.int(45, 80)); father.spouseId = mother.id; mother.spouseId = father.id;
  const me = birth(s, { birthYear: BYZ_START - myAge, parents: [father, mother], quarter, last: sur, ...(o.gender ? { gender: o.gender } : {}), ...(o.first ? { first: o.first } : {}) });
  s.playerId = me.id; me.wasPlayer = true; me.sig = true;
  relate(s, me, father, 'parent', 'child', 70, 80);
  relate(s, me, mother, 'parent', 'child', 80, 85);
  for (let i = 0; i < rng.int(1, 3); i++) {
    const sb = birth(s, { birthYear: Math.max(mother.birthYear + 15, BYZ_START - rng.int(Math.max(0, myAge - 8), myAge + 8)), parents: [father, mother], quarter, last: sur });
    if (ageOf(s, sb) < 0) continue;
    relate(s, me, sb, 'sibling', 'sibling', rng.int(45, 80)); sb.sig = true; sb.flags.keep = 1;
  }
  for (const x of [father, mother]) { x.sig = true; x.flags.keep = 1; }
  father.trade = cls === 'poor' ? rng.pick(['Porter at the harbour', 'Labourer', 'Fisherman']) : cls === 'artisan' ? 'Baker' : cls === 'merchant' ? 'Merchant' : cls === 'official' ? 'Notary in the imperial offices' : 'Senator';
  mother.trade = cls === 'artisan' ? 'Silk weaver' : 'Mistress of the household';
  // a patron: someone with influence at the palace
  const patron = birth(s, { birthYear: BYZ_START - rng.int(40, 58), gender: 'male', quarter: rng.pick(QUARTERS), first: rng.pick(['Hypatius', 'Probus', 'Germanus', 'Tribonian', 'Phocas', 'Anastasius', 'Peter', 'Narses']) });
  patron.trade = 'A man with friends at the palace'; patron.sig = true; patron.flags.keep = 1; patron.cash = SOL(20000);
  relate(s, me, patron, 'boss', 'coworker', 40, 35);
  for (let i = 0; i < 5; i++) {
    const n = birth(s, { birthYear: BYZ_START - myAge - rng.int(-4, 10), quarter });
    n.trade = ageOf(s, n) < 12 ? 'Child' : rng.pick(['Baker', 'Silk weaver', 'Porter', 'Shoemaker', 'Fisherman', 'Monk', 'Shopkeeper on the Mese', 'Soldier of the guard']);
    n.sig = true; n.flags.keep = 1;
    if (myAge >= 6) relate(s, me, n, 'friend', 'friend', rng.int(35, 65));
  }
  const faction = o.faction ?? (myAge >= 14 ? rng.pick(['blue', 'green'] as Faction[]) : undefined);
  s.byz = { cls, history: o.history ?? 'historical', quarter, estates: st.estates, standing: st.standing, races: 0, wins: 0, campaigns: 0, study: cls === 'official' || cls === 'senator' ? 4 : 0, seen: [], news: [],
    ...(faction ? { faction } : {}),
    ...(st.trade && myAge >= 16 ? { trade: { id: st.trade === 'baker' && !man(me) ? 'silk' : st.trade === 'merchant' && !man(me) ? 'perfumer' : st.trade, skill: 30, since: BYZ_START } } : {}),
    ...(cls === 'official' && myAge >= 18 && man(me) ? { career: { track: 'civil' as const, rank: 0, since: BYZ_START } } : {}) };
  if (myAge >= 16) me.cash = SOL(st.cash); else father.cash = SOL(st.cash);
  me.trade = myAge < 7 ? 'Child' : myAge < 14 ? (man(me) ? 'At school' : 'At home') : occupation(s, me);
  log(s, `I was ${myAge ? `born ${myAge} years ago` : 'born'} in Constantinople, in the quarter of ${quarter}. ${BYZ_CLASS_NAME[cls]}.`, 'big');
  if (myAge > 0) log(s, `It is ${yearLabel(s.year)}, in the reign of ${rulerOf(s.year)}. I am ${fullName(me)}, ${myAge} years old${faction ? `, and my family are ${FACTION_NAME[faction]}` : ''}.`, 'neutral');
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
function news(s: GameState, t: string, tone: 'good' | 'bad' | 'neutral' | 'big' = 'neutral'): void { log(s, t, tone); BS(s).news.push(t); }
export function occupation(s: GameState, p: Person): string {
  const g = BS(s);
  const age = ageOf(s, p);
  if (age < 7) return 'Child';
  if (age < 14) return man(p) ? 'At school' : 'At home';
  const r = careerRank(g);
  if (g.monk) return man(p) ? 'Monk' : 'Nun';
  if (r) return g.career!.track === 'church' && !man(p) ? 'Deaconess' : r.title.split(' — ')[0]!;
  if (g.trade) return BYZ_TRADE_BY_ID[g.trade.id]!.name;
  if (g.estates >= 20) return man(p) ? 'Landowner' : 'Lady of the household';
  return man(p) ? 'Labourer' : 'At home';
}
export function warFor(s: GameState, y = s.year): ByzWar | undefined {
  const g = BS(s);
  if (g.history === 'historical') return byzWarIn(y);
  const c = g.altWar?.[y];
  if (!c) return undefined;
  return { id: `alt${y}`, from: y, to: y, name: `War with ${c}`, where: c, card: 'alt', won: true };
}
const plagueNow = (s: GameState) => (BS(s).plague ?? 0) > 0;
const away = (s: GameState) => { const g = BS(s); return g.exile && g.exile.until >= s.year ? `You are banished to ${g.exile.where} until ${yearLabel(g.exile.until)}.` : undefined; };

// ------------------------------------------------------------ actions
export interface ByzAction { id: string; label: string; group: string; locked?: string; hint?: string }
export function byzActions(s: GameState, p: Person): ByzAction[] {
  const out: ByzAction[] = [];
  const add = (id: string, label: string, group: string, locked?: string, hint?: string) => out.push({ id, label, group, ...(locked ? { locked } : {}), ...(hint ? { hint } : {}) });
  if (!p.alive) return out;
  const g = BS(s);
  const age = ageOf(s, p);
  if (s.shift?.kind === 'tagma' || s.shift?.kind === 'circus') { add('b_continue', s.shift.kind === 'tagma' ? 'Back to the campaign' : 'Back to the race', 'Now'); return out; }
  const once = (k: string, n = 1) => (useCount(s, k) >= n ? 'Done this year.' : undefined);
  const cash = purse(s, p);
  const gone = away(s);
  const W = 'Work';
  if (age < 7) add('b_play', 'Play in the colonnades of the Mese', W, once('b_play', 2));
  else if (age < 14) {
    add('b_school', man(p) ? `Go to the grammarian: Homer, letters and arithmetic (${money(s, SOL(1))})` : `Learn your letters at home (${money(s, SOL(1))})`, W, once('b_school') ?? (cash < SOL(1) ? `The fees are ${money(s, SOL(1))}.` : undefined));
    if (!man(p)) add('b_weave', 'Learn to spin and weave', W, once('b_weave'));
    add('b_errands', 'Run errands in the market for a few folles', W, once('b_errands'));
  } else if (!g.monk) {
    if (g.trade) {
      const t = BYZ_TRADE_BY_ID[g.trade.id]!;
      add('b_work', `Work hard as a ${t.name.toLowerCase()} this year (skill ${Math.round(g.trade.skill)})`, W, gone ?? once('b_work'), 'More money and skill, at a cost to your health.');
      if (!g.trade.shop && g.trade.skill >= 40) add('b_shop', `Open your own workshop on the Mese (${money(s, SOL(60))})`, W, cash < SOL(60) ? `You need ${money(s, SOL(60))}.` : undefined, 'Join the guild as a master; earn more.');
      add('b_quit', 'Give up your trade', W);
    } else if (!g.career) {
      for (const t of BYZ_TRADES) {
        const lock = t.who === 'men' && !man(p) ? (t.id === 'advocate' ? 'Women could not plead in the courts.' : 'A men’s guild.') : t.who === 'women' && man(p) ? 'Women’s work.' : t.min && p.stats.smarts < t.min ? `Needs smarts ${t.min}.` : t.looks && p.stats.looks < t.looks ? `Needs looks ${t.looks}.` : t.id === 'advocate' && g.study < 4 ? 'Advocates need years of schooling and law first.' : g.cls === 'senator' && !['merchant', 'advocate', 'physician'].includes(t.id) ? 'Beneath a senatorial family — you live from your estates.' : undefined;
        add(`b_trade:${t.id}`, `Learn a trade: ${t.name.toLowerCase()}`, 'Choose a trade', lock, t.desc);
      }
    }
    if (age >= 18) {
      add('b_buyestate', `Buy an estate in Thrace (${money(s, SOL(ESTATE_PRICE))})`, W, cash < SOL(ESTATE_PRICE) ? `You need ${money(s, SOL(ESTATE_PRICE))}.` : undefined, `About ${ESTATE_YIELD} solidi a year in rents.`);
      if (g.estates > 0) add('b_sellestate', `Sell an estate (${money(s, SOL(ESTATE_PRICE))})`, W);
      if (cash >= SOL(60)) add('b_venture', `Put ${money(s, SOL(50))} into a ship sailing for Alexandria`, W, once('b_venture'), 'A third back on top if she comes home — nothing if she sinks.');
    }
  }
  // --- careers
  const C = 'Careers';
  if (age >= 16 && !g.monk) {
    const r = careerRank(g);
    if (g.career && r) {
      const next = TRACK_RANKS[g.career.track][g.career.rank + 1];
      const trackName = g.career.track === 'civil' ? 'the imperial service' : g.career.track === 'army' ? 'the army' : 'the Church';
      if (next && g.career.track !== 'army') {
        const lock = gone ?? once('b_promote') ?? (g.career.track === 'church' && !man(p) ? 'Women could serve as deaconesses, but not as priests or bishops.' : g.standing < next.standing ? `You need standing ${next.standing}.` : next.smarts && p.stats.smarts < next.smarts ? `Needs smarts ${next.smarts}.` : next.cost && cash < SOL(next.cost) ? `The fees and gifts come to ${money(s, SOL(next.cost))}.` : undefined);
        add('b_promote', `Seek promotion: ${next.title}${next.cost ? ` (${money(s, SOL(next.cost))} in fees and gifts)` : ''}`, C, lock, g.career.track === 'civil' ? 'Offices are bought as well as earned; your patron helps.' : 'The bishop decides — and the people sometimes shout for a man.');
      }
      add('b_leavecareer', `Leave ${trackName}`, C);
    } else if (!g.career) {
      const civilLock = !man(p) ? 'Women could not hold office in the imperial service.' : age < 18 ? 'From eighteen.' : p.stats.smarts < 45 ? 'Needs smarts 45 — and your letters.' : g.study < 2 ? 'You need schooling first (two years with a grammarian).' : cash < SOL(OFFICES[0]!.cost!) ? `The fees for a clerkship come to ${money(s, SOL(OFFICES[0]!.cost!))}.` : undefined;
      add('b_civil', `Buy a clerkship in the offices of the Praetorian Prefect (${money(s, SOL(OFFICES[0]!.cost!))})`, C, civilLock, 'Pay, fees from the public, and a ladder to climb.');
      add('b_enlist', 'Enlist in the field army', C, !man(p) ? 'Women did not serve in the army.' : age < 18 || age > 40 ? 'Recruits were taken between eighteen and forty.' : p.ext.fitness < 30 ? 'You need to be fit (fitness 30).' : undefined, 'Nine solidi a year with your rations, and campaigns from Africa to Persia.');
      add('b_ordain', man(p) ? 'Be ordained a reader in the church' : 'Become a deaconess', C, !man(p) && age < 40 ? 'Deaconesses were women of forty and over (Justinian’s law).' : once('b_ordain'), man(p) ? 'The first step: from reader to deacon, priest, perhaps bishop.' : 'Women deacons served at women’s baptisms and in the care of the sick.');
    }
    if (!g.career && !p.spouseId && age >= 16) add('b_monk', man(p) ? 'Become a monk' : 'Become a nun', C, once('b_monk'), 'Leave the world: prayer, work and silence, in a monastery of the city.');
  }
  // --- the Hippodrome
  const Hp = 'The Hippodrome';
  if (age >= 10) {
    if (!g.faction && age >= 14) for (const f of ['blue', 'green'] as Faction[]) add(`b_faction:${f}`, `Join ${FACTION_NAME[f]}`, Hp, undefined, f === 'blue' ? 'The emperor’s favourites — for now.' : 'Theodora never forgave the Greens; they never forgave her.');
    add('b_races', 'Go to the chariot races', Hp, gone ?? once('b_races'), 'Twenty-four races in a day. Forty thousand people on the stands.');
    if (g.faction && man(p) && age >= 14 && age <= 35) add('b_partisans', `Run with the partisans of ${FACTION_NAME[g.faction]}`, Hp, gone ?? once('b_partisans'), 'Hunnish haircuts, puffed sleeves, knives at night. The city watch looks the other way — until it doesn’t.');
    if (man(p) && age >= 16 && age <= 40) add('b_race', g.races ? `Drive in the races for ${g.faction ? FACTION_NAME[g.faction] : 'a faction'}` : 'Try out as a charioteer', Hp, gone ?? once('b_race') ?? (!g.faction ? 'You need a faction to drive for.' : p.ext.fitness < 50 ? 'You need to be strong and quick (fitness 50).' : undefined), 'Four horses, seven laps, the turning posts — and a statue if you’re good enough.');
  }
  // --- war
  const Wr = 'War';
  const w = warFor(s);
  if (g.career?.track === 'army') {
    if (w) add('b_campaign', `March with the army: ${w.name}`, Wr, useCount(s, 'b_campaign') ? 'You have been on campaign this year.' : undefined, w.sea ? 'The fleet sails with the army aboard.' : 'Cavalry and infantry, the general’s guardsmen and the allied Huns.');
    else add('b_drill', 'Garrison duty and drill', Wr, once('b_drill'));
  }
  // --- faith
  const F = 'Faith';
  add('b_pray', s.year >= 537 ? 'Pray in Hagia Sophia' : s.year >= 532 ? 'Pray in the church of Saint Irene (Hagia Sophia is being rebuilt)' : 'Pray in the old church of Holy Wisdom', F, once('b_pray'));
  if (age >= 14) add('b_alms', `Give alms to the poor (${money(s, SOL(1))})`, F, once('b_alms') ?? (cash < SOL(1) ? `You need ${money(s, SOL(1))}.` : undefined));
  if (age >= 16) add('b_theology', 'Argue about the nature of Christ in the market', F, once('b_theology'), 'Ask the price of bread and you’re told the Father is greater than the Son.');
  if (age >= 18 && !g.pilgrim) add('b_pilgrim', `Go on pilgrimage to Jerusalem (${money(s, SOL(20))})`, F, gone ?? (cash < SOL(20) ? `You need ${money(s, SOL(20))}.` : undefined), 'The Holy Sepulchre, the Jordan, and the monks of the desert.');
  // --- home
  const H = 'Home & family';
  if (age >= 14) add('b_baths', 'Spend an afternoon at the baths of Zeuxippus', H, once('b_baths'));
  if (age >= 18) add('b_dinner', substancesOn(s) ? 'Give a dinner: wine, fish and music' : 'Give a dinner: fish, sweets and music', H, once('b_dinner') ?? (cash < SOL(2) ? `It costs ${money(s, SOL(2))}.` : undefined));
  if (age >= 16 && !p.spouseId && !g.monk) add('b_marry', 'Arrange a marriage', H, once('b_marry'), man(p) ? 'Your family finds a bride; her dowry comes with her.' : 'Your family finds a husband; your dowry stays yours by law.');
  add('b_walls', 'Walk the Theodosian Walls at sunset', H, once('b_walls'));
  return out;
}

export function byzAct(s: GameState, p: Person, id: string): string {
  const a = byzActions(s, p).find((x) => x.id === id);
  if (!a) return 'Not now.';
  if (a.locked) return a.locked;
  const g = BS(s);
  const rng = R(s);
  const [verb, arg] = id.split(':');
  switch (verb) {
    case 'b_continue': return 'CONTINUE';
    case 'b_play': use(s, 'b_play'); stat(p, 'happiness', 3); return rng.pick(['You chased pigeons round the Forum of Constantine until a guard shouted.', 'Knucklebones on the steps of a church.', 'You watched the bear-keepers training their bears.']);
    case 'b_school': use(s, 'b_school'); spend(s, p, SOL(1), 'School fees'); stat(p, 'smarts', 3); g.study += 1; return man(p) ? 'Homer, the Psalms and sums, beaten into you by a grammarian with a cane.' : 'Your mother taught you to read from the Psalter.';
    case 'b_weave': use(s, 'b_weave'); ext(p, 'discipline', 2); return 'The spindle, then the loom.';
    case 'b_errands': use(s, 'b_errands'); pay(s, head(s, p), 60, 'Work', 'Errands in the market'); return 'Messages and parcels all over the city. A handful of folles for your trouble.';
    case 'b_trade': {
      const t = BYZ_TRADE_BY_ID[arg!]!;
      g.trade = { id: t.id, skill: 15, since: s.year };
      p.trade = t.name;
      return `You are apprenticed: ${t.name.toLowerCase()}. ${t.desc}`;
    }
    case 'b_work': { use(s, 'b_work'); stat(p, 'health', -2); g.trade!.skill = Math.min(100, g.trade!.skill + 4); return 'Dawn to dark, six days a week. The guild masters have noticed you.'; }
    case 'b_shop': spend(s, p, SOL(60), 'A workshop on the Mese'); g.trade!.shop = true; g.standing = clamp(g.standing + 4); return 'You are a master of your guild, with your own workshop and two apprentices.';
    case 'b_quit': delete g.trade; p.trade = occupation(s, p); return 'You have given up your trade.';
    case 'b_buyestate': spend(s, p, SOL(ESTATE_PRICE), 'An estate in Thrace'); g.estates += 1; g.standing = clamp(g.standing + 1); return 'A farm in Thrace with tenants, vines and a few fields of wheat.';
    case 'b_sellestate': g.estates -= 1; pay(s, head(s, p), SOL(ESTATE_PRICE), 'Property', 'An estate sold'); return 'Sold.';
    case 'b_venture': use(s, 'b_venture'); spend(s, p, SOL(50), 'A share in a ship for Alexandria'); g.venture = SOL(50); return 'Your gold has sailed with the grain fleet. You will know by winter.';
    case 'b_civil': {
      spend(s, p, SOL(OFFICES[0]!.cost!), 'Fees for a clerkship'); g.career = { track: 'civil', rank: 0, since: s.year }; delete g.trade; p.trade = OFFICES[0]!.title;
      return 'You have bought a place in the offices of the Praetorian Prefect: a clerk, copying tax registers in a cold room off the Chalke. The fees the public pay you are worth more than the salary.';
    }
    case 'b_enlist': g.career = { track: 'army', rank: 0, since: s.year }; delete g.trade; p.trade = ARMY[0]!.title; ext(p, 'fitness', 2); return 'You have taken the oath and the brand. Nine solidi a year, rations, a mail shirt, and a long way from home.';
    case 'b_ordain': use(s, 'b_ordain'); g.career = { track: 'church', rank: man(p) ? 0 : 1, since: s.year }; delete g.trade; p.trade = man(p) ? CHURCH[0]!.title : 'Deaconess'; ext(p, 'karma', 3); return man(p) ? 'The bishop laid his hand on you: a reader, chanting the lessons in church.' : 'You were ordained a deaconess: the care of women, the sick and the poor.';
    case 'b_monk': use(s, 'b_monk'); g.monk = true; delete g.trade; delete g.career; p.trade = man(p) ? 'Monk' : 'Nun'; ext(p, 'karma', 5); stat(p, 'smarts', 2); return man(p) ? 'Your hair was cut and you took the habit at the monastery of Studios. You will not marry now.' : 'You took the veil in a convent by the sea walls. You will not marry now.';
    case 'b_promote': return promote(s, p);
    case 'b_leavecareer': { const tr = g.career!.track; delete g.career; p.trade = occupation(s, p); return tr === 'army' ? 'You have been discharged, with a little land and your back pay.' : tr === 'church' ? 'You have left holy orders.' : 'You have left the imperial service.'; }
    case 'b_faction': { g.faction = arg as Faction; return `You wear the ${arg === 'blue' ? 'blue' : 'green'} now. Your friends will be ${FACTION_NAME[g.faction]} for life — and so will your enemies.`; }
    case 'b_races': { use(s, 'b_races'); stat(p, 'happiness', 4); const win = rng.chance(0.5); return win && g.faction ? `${FACTION_NAME[g.faction]} won the last race of the day. You sang all the way home.` : g.faction ? `${FACTION_NAME[g.faction === 'blue' ? 'green' : 'blue']} won almost everything. Someone threw a stone.` : 'Forty thousand people roaring. You bet on the wrong colour.'; }
    case 'b_partisans': {
      use(s, 'b_partisans'); stat(p, 'happiness', 2); ext(p, 'karma', -2);
      if (rng.chance(0.12) && !survivesAll(s, p)) { stat(p, 'health', -20); return 'A fight with the other faction in a dark street. You were knifed — not badly, but you will carry the scar.'; }
      if (rng.chance(0.08)) { const fine = Math.min(Math.max(0, purse(s, p)), SOL(rng.int(2, 10))); if (fine) spend(s, p, fine, 'A fine from the city prefect'); return `The prefect’s men caught you after a brawl. ${money(s, fine)} to get out of the cells.`; }
      g.standing = clamp(g.standing + 1); return 'A night of shouting slogans and smashing the other side’s shop shutters. Nobody was caught.';
    }
    case 'b_race': return startRace(s, p);
    case 'b_campaign': return startCampaign(s, p);
    case 'b_drill': use(s, 'b_drill'); ext(p, 'fitness', 3); p.skills.arms = Math.min(100, (p.skills.arms ?? 0) + 2); return 'Archery from horseback, the long spear, and marching in mail.';
    case 'b_pray': use(s, 'b_pray'); stat(p, 'happiness', 2); ext(p, 'stress', -3); return s.year >= 537 ? 'Under the dome, which seems to hang from heaven on a golden chain, you prayed and felt very small.' : 'You lit a candle and prayed.';
    case 'b_alms': use(s, 'b_alms'); spend(s, p, SOL(1), 'Alms'); ext(p, 'karma', 4); return 'You gave to the poor at the church doors.';
    case 'b_theology': {
      use(s, 'b_theology'); stat(p, 'smarts', 1);
      return rng.pick(['You argued for an hour with a baker about whether Christ has one nature or two. You both left angrier than you came.', 'A monk from Syria called you a heretic. You called him one back.', 'You won the argument, you think. The money-changer says the bread is still dearer.']);
    }
    case 'b_pilgrim': spend(s, p, SOL(20), 'Pilgrimage to Jerusalem'); g.pilgrim = true; ext(p, 'karma', 6); stat(p, 'happiness', 6); p.flags.pilgrim = 1; return 'Months on the road and the sea. You stood in the Holy Sepulchre, bathed in the Jordan, and brought home oil from the lamps of the holy places in a little flask.';
    case 'b_baths': use(s, 'b_baths'); ext(p, 'stress', -4); stat(p, 'happiness', 2); return 'Hot rooms, cold plunge and the gossip of half the city.';
    case 'b_dinner': use(s, 'b_dinner'); spend(s, p, SOL(2), 'A dinner'); stat(p, 'happiness', 4); g.standing = clamp(g.standing + 1); for (const r of Object.values(p.rels)) if (r.kind === 'friend') r.aff = Math.min(100, r.aff + 3); return 'Fish from the Bosporus, honey cakes and a lyre player. Everyone stayed late.';
    case 'b_marry': return marry(s, p);
    case 'b_walls': use(s, 'b_walls'); stat(p, 'happiness', 2); return 'From the land walls you can see Thrace going gold in the evening, and the sea on both sides.';
    default: return 'Not now.';
  }
}

function promote(s: GameState, p: Person): string {
  const g = BS(s);
  const rng = R(s);
  use(s, 'b_promote');
  const track = g.career!.track;
  const next = TRACK_RANKS[track][g.career!.rank + 1]!;
  if (next.cost) spend(s, p, SOL(next.cost), `Fees and gifts towards ${next.title}`);
  const patron = Object.entries(p.rels).find(([id, r]) => r.kind === 'boss' && person(s, id)?.alive)?.[1];
  const chance = clamp(0.35 + (g.standing - next.standing) / 60 + (p.stats.smarts - (next.smarts ?? 40)) / 150 + (patron ? patron.aff / 400 : 0), 0.08, 0.85);
  if (!rng.chance(chance)) { g.standing = clamp(g.standing - 1); return track === 'church' ? 'Another man was chosen. The people did not shout your name this time.' : 'Another man got the post. Your fees are not coming back.'; }
  g.career!.rank += 1; g.career!.since = s.year;
  g.standing = clamp(g.standing + 4);
  p.trade = occupation(s, p);
  if (next.id === 'prefect') { p.flags.prefect = 1; ext(p, 'fame', 10); }
  if (next.id === 'bishop' || next.id === 'patriarch') p.flags.bishop = 1;
  log(s, `I became ${next.title.split(' — ')[0]}.`, 'big');
  return `You are ${next.title.split(' — ')[0]} now. ${track === 'civil' ? 'A higher salary, larger fees, and more enemies.' : 'More responsibility, more income, and more people who want something from you.'}`;
}

function marry(s: GameState, p: Person): string {
  const g = BS(s);
  const rng = R(s);
  use(s, 'b_marry');
  const sp = birth(s, { birthYear: s.year - (man(p) ? rng.int(15, 22) : rng.int(22, 32)), gender: man(p) ? 'female' : 'male', quarter: rng.pick(QUARTERS) });
  sp.sig = true; sp.flags.keep = 1;
  sp.trade = man(p) ? 'Mistress of the household' : rng.pick(['Baker', 'Silk merchant', 'Notary', 'Goldsmith', 'Shipwright']);
  relate(s, p, sp, 'spouse', 'spouse', rng.int(45, 75), rng.int(45, 75)); p.spouseId = sp.id; sp.spouseId = p.id;
  const dowry = SOL(g.cls === 'senator' ? rng.int(300, 1500) : g.cls === 'official' || g.cls === 'merchant' ? rng.int(30, 150) : rng.int(3, 20));
  if (man(p)) pay(s, p, dowry, 'Family', 'Dowry');
  stat(p, 'happiness', 6);
  return man(p) ? `You married ${fullName(sp)} in church, with crowns held over your heads. Her dowry is ${money(s, dowry)} — by law it stays hers if the marriage ends.` : `You married ${fullName(sp)}. Your dowry of ${money(s, dowry)} is still yours by law.`;
}

// ------------------------------------------------------------ war (played as situations)
function startCampaign(s: GameState, p: Person): string {
  const g = BS(s);
  const rng = R(s);
  const w = warFor(s)!;
  use(s, 'b_campaign');
  const pick = (deck: string, taken: string[]) => { const pool = deckCards(s, deck).filter((c) => !taken.includes(c.id)); return pool.length ? rng.pick(pool).id : undefined; };
  const decks = ['bz_march', 'bz_battle', 'bz_named', 'bz_after'];
  const cards: string[] = [];
  for (const d of decks) { const id = d === 'bz_named' ? `bz_named.${w.card}` : pick(d, cards); if (id) cards.push(id); }
  const names = shiftNames(s, p);
  names.boss = w.from < 560 ? rng.pick(['Belisarius', 'Belisarius', 'Mundus', 'Sittas', 'Narses', 'John the nephew of Vitalian']) : w.from < 603 ? rng.pick(['Maurice', 'Philippicus', 'Priscus', 'Comentiolus']) : rng.pick(['Heraclius', 'Theodore', 'Vahan']);
  s.shift = {
    kind: 'tagma', track: careerRank(g)?.id ?? 'soldier', decks, cards, step: 0, score: 0, ok: 0, perf: 0, earned: 0, names, notes: [],
    tier: Math.round(clamp(25 + g.campaigns * 4 + (p.skills.arms ?? 0) / 2 + (g.career?.rank ?? 0) * 6)),
    camp: { id: `${w.id}${s.year}`, name: w.name, where: w.where, days: 0, kind: 'soldier', won: w.won, role: 'soldier', how: 'volunteer', valour: 0, plunder: 0, ransom: 0 },
  };
  return 'TAGMA';
}

function finishCampaign(s: GameState, p: Person, sh: ActiveShift): string {
  const camp = sh.camp!;
  const g = BS(s);
  const rng = R(s);
  const w = warFor(s);
  const deadly = w?.deadly ?? 1;
  if (camp.fell || p.stats.health <= 0 || (!camp.won && rng.chance(0.05 * deadly) && !survivesAll(s, p))) {
    if (survivesAll(s, p)) p.stats.health = Math.max(15, p.stats.health);
    else { playerDies(s, `Killed in battle at ${camp.where}`); return 'You fell. Your comrades buried you where you fell and sang the psalm for the dead.'; }
  }
  g.campaigns += 1;
  p.flags.bzCampaigns = (p.flags.bzCampaigns ?? 0) + 1;
  if (w?.id === 'vandal') p.flags.vandalWar = 1;
  const donative = SOL(rng.int(2, 5) * ((g.career?.rank ?? 0) + 1));
  pay(s, p, donative, 'War', 'A donative from the emperor');
  const loot = camp.won ? SOL(camp.plunder * rng.int(2, 8)) : 0;
  if (loot) pay(s, p, loot, 'War', `Your share of the spoils at ${camp.where}`);
  p.skills.arms = Math.min(100, (p.skills.arms ?? 0) + 3);
  g.standing = clamp(g.standing + Math.min(6, camp.valour * 2));
  const lines = [`You were paid a donative of ${money(s, donative)}${loot ? ` and took ${money(s, loot)} in spoils` : ''}.`];
  // valour and campaigns win promotion in the army
  const next = ARMY[(g.career?.rank ?? 0) + 1];
  if (g.career?.track === 'army' && next && g.standing >= next.standing && rng.chance(0.25 + camp.valour * 0.1)) {
    g.career.rank += 1; g.career.since = s.year; p.trade = occupation(s, p);
    lines.push(`For your conduct you have been made ${next.title.split(' — ')[0]}.`);
    if (next.id === 'magister') { p.flags.magister = 1; ext(p, 'fame', 10); }
  }
  if (camp.valour >= 3) { ext(p, 'fame', 2); lines.push('The general mentioned you by name.'); }
  log(s, `I came back from ${camp.where}${camp.won ? ', victorious' : ''}.`, camp.won ? 'good' : 'neutral');
  return [camp.won ? 'Back from the war, victorious.' : 'Back from the war — not everyone is.', ...lines].join(' ');
}
SHIFT_HOOKS.tagma = finishCampaign;

// ------------------------------------------------------------ the races (played as situations)
function startRace(s: GameState, p: Person): string {
  const g = BS(s);
  const rng = R(s);
  use(s, 'b_race');
  const cards = rng.shuffle([...deckCards(s, 'bz_race')]).slice(0, 3).map((c) => c.id);
  const names = shiftNames(s, p);
  names.opp = rng.pick(['Porphyrius', 'Julianus of Tyre', 'Constantine the Green', 'Uranius', 'Anastasius the Red']);
  s.shift = {
    kind: 'circus', track: g.faction ?? 'blue', decks: ['bz_race'], cards, step: 0, score: 0, ok: 0, perf: 0, earned: 0, names, notes: [],
    tier: Math.round(clamp(20 + p.ext.fitness / 2 + g.races * 3)),
    camp: { id: `race${s.year}`, name: `The races of ${yearLabel(s.year)}`, where: 'the Hippodrome', days: 1, kind: 'race', won: true, role: 'charioteer', how: 'volunteer', valour: 0, plunder: 0, ransom: 0 },
  };
  return 'CIRCUS';
}
function finishRace(s: GameState, p: Person, sh: ActiveShift): string {
  const g = BS(s);
  const rng = R(s);
  if (sh.camp?.fell || p.stats.health <= 0) {
    if (!survivesAll(s, p)) { playerDies(s, 'Killed in a crash at the turning post'); return 'The chariot overturned at the turning post. You were dragged by the reins.'; }
    p.stats.health = Math.max(15, p.stats.health);
  }
  g.races += 1;
  const strength = (p.ext.fitness - 50) / 120 + sh.ok * 0.14 + Math.min(0.15, g.races * 0.01);
  const won = rng.chance(clamp(strength, 0.05, 0.7));
  if (won) {
    g.wins += 1; p.flags.charioteer = (p.flags.charioteer ?? 0) + 1;
    const prize = SOL(rng.int(10, 40));
    pay(s, p, prize, 'Work', 'Prize money from the races');
    ext(p, 'fame', 8); g.standing = clamp(g.standing + 5); stat(p, 'happiness', 8);
    if (g.wins >= 10 && !p.flags.statue) { p.flags.statue = 1; addFact(s, p.id, 'fame', 'has a statue in the Hippodrome', true, [], 9); news(s, `${FACTION_NAME[g.faction ?? 'blue']} have set up a bronze statue of me on the spina of the Hippodrome.`, 'big'); }
    log(s, `I won at the Hippodrome for ${FACTION_NAME[g.faction ?? 'blue']}.`, 'big');
    return `You won! Forty thousand people on their feet, chanting your name. ${money(s, prize)} in prize money and a silk robe from the faction.`;
  }
  return rng.pick(['You came third, a length behind.', 'A wheel came loose on the fifth lap. You limped home last.', 'The other faction’s driver cut you off at the turn. Second — so close.']);
}
SHIFT_HOOKS.circus = finishRace;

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
export function byzYear(s: GameState): string[] {
  const p = player(s);
  if (!p.alive) return [];
  const g = BS(s);
  if (s.shift) autoShift(s);
  if (!p.alive) return g.news;
  const accounts = yearMoney(s, p);
  snapshot(s, s.year % 10 === 0 ? 'decade' : 'year', `New year ${yearLabel(s.year + 1)}`);
  s.prevUse = s.yearUse; s.yearUse = {};
  s.year += 1;
  s.journal.push({ year: s.year, age: ageOf(s, p), lines: [] });
  g.news = accounts ? [accounts] : [];
  if (g.history === 'alternate') rollAlt(s);
  else if (PLAGUE_YEARS.includes(s.year) && s.year !== 542) { g.plague = 1; news(s, 'The plague is back in the city.', 'bad'); }
  people(s, p);
  if (!p.alive) return g.news;
  chronicle(s, p);
  if (!p.alive) return g.news;
  politics(s, p);
  if (!p.alive) return g.news;
  if (g.exile && g.exile.until < s.year) { news(s, 'My banishment is over. I am home in the City.', 'good'); delete g.exile; }
  milestones(s, p);
  rollEraEvents(s);
  checkAchievements(s);
  return g.news;
}

function yearMoney(s: GameState, p: Person): string {
  const g = BS(s);
  const rng = R(s);
  const h = head(s, p);
  const hh = household(s, h).length;
  const notes: string[] = [];
  let income = 0;
  const historical = g.history === 'historical';
  const boom = historical && ((s.year >= 532 && s.year <= 537) || (s.year >= 558 && s.year <= 562));
  const dear = historical && (s.year === 536 || s.year === 537) ? 1.5 : 1;
  if (g.estates > 0) {
    const rents = Math.round(SOL(g.estates * ESTATE_YIELD) * rng.float(0.75, 1.15) * (dear > 1 ? 0.6 : 1) * (plagueNow(s) ? 0.6 : 1));
    if (rents > 0) { pay(s, h, rents, 'Farm', 'Rents from the estates'); income += rents; }
  }
  if (g.trade && !g.monk && ageOf(s, p) >= 14) {
    const t = BYZ_TRADE_BY_ID[g.trade.id]!;
    const mult = (boom && (t.id === 'builder' || t.id === 'mosaicist') ? 1.5 : 1) * (historical && t.id === 'silk' && s.year >= 553 ? 1.3 : 1);
    const earn = Math.round(SOL(t.pay * (0.4 + g.trade.skill / 80) * (useCount(s, 'b_work') ? 1.25 : 1) * (g.trade.shop ? 1.6 : 1) * mult * (g.exile ? 0.5 : 1)));
    pay(s, h, earn, 'Work', `A year as a ${t.name.toLowerCase()}`); income += earn;
    g.trade.skill = Math.min(100, g.trade.skill + 1);
  }
  const r = careerRank(g);
  if (r && g.career) {
    const fees = g.career.track === 'civil' ? Math.round(r.pay * rng.float(0.3, 1.2)) : 0;
    const earn = SOL(r.pay + fees);
    pay(s, h, earn, 'Work', g.career.track === 'civil' ? `Salary and fees as ${r.title.split(' — ')[0]}` : g.career.track === 'army' ? 'Army pay and rations' : 'Your share of the church’s income');
    income += earn;
  } else if (!g.trade && !g.monk && ageOf(s, p) >= 16 && g.estates < 3) {
    const earn = man(p) ? SOL(rng.int(5, 9) * (boom ? 1.4 : 1)) : SOL(rng.int(4, 7));
    pay(s, h, earn, 'Work', man(p) ? 'Day labour at the harbour and on the building sites' : 'Spinning, laundry and selling in the market'); income += earn;
  }
  if (g.venture) {
    if (rng.chance(0.8)) { const back = Math.round(g.venture * 1.33); pay(s, h, back, 'Interest', 'Your share of a voyage to Alexandria'); notes.push('The ship came home from Alexandria; your share came back with a third on top.'); }
    else notes.push('The ship went down off Crete. Your gold went with her.');
    delete g.venture;
  }
  // living: the poor have the bread dole until 618
  const dole = historical && s.year < 618 && (g.cls === 'poor' || g.cls === 'artisan') ? 0.75 : 1;
  const living = Math.round(SOL(hh * 3.5 * dole * dear + (g.cls === 'senator' ? 120 : g.cls === 'official' ? 15 : g.cls === 'merchant' ? 10 : 0)));
  if (!g.monk) pay(s, h, -living, 'Living', `Bread, wine, oil, rent and clothes for ${yearLabel(s.year)}`);
  if (g.estates > 0) pay(s, h, -Math.round(SOL(g.estates * 1.2)), 'Tax', 'The land tax');
  if (dear > 1) notes.push('Bread has been dear all year.');
  if (h.cash < 0) {
    notes.push('We had to borrow to eat this year.');
    if (h.cash < -SOL(40) && g.estates > 0) { g.estates -= 1; pay(s, h, SOL(ESTATE_PRICE), 'Property', 'An estate sold to pay debts'); notes.push('We sold an estate to pay our debts.'); }
  }
  for (const t of notes) log(s, t, 'neutral');
  return [`${yearLabel(s.year)} in money: ${money(s, income)} came in; living cost ${money(s, g.monk ? 0 : living)}.`, ...notes].join(' ');
}

function people(s: GameState, p: Person): void {
  const g = BS(s);
  const rng = R(s);
  const plague = plagueNow(s);
  const q0 = plague ? (s.year === 542 ? 5 : 2.5) : 1;
  for (const o of Object.values(s.people)) {
    if (!o.alive || o.id === p.id || o.country !== BYZ_C) continue;
    const a = ageOf(s, o);
    const q = (a < 1 ? 0.15 : a < 5 ? 0.035 : a < 15 ? 0.008 : 0.01 * Math.exp(0.055 * (a - 20))) * q0;
    const fam = p.rels[o.id] && ['parent', 'child', 'spouse', 'sibling'].includes(p.rels[o.id]!.kind);
    if (rng.chance(Math.min(0.6, q)) && !(fam && cheatOn(s, 'protectFamily'))) {
      o.alive = false; o.deathYear = s.year;
      o.deathCause = plague && rng.chance(0.7) ? 'The plague' : a < 5 ? 'A childhood fever' : a > 60 ? 'Old age' : rng.pick(['A fever', 'Drowned in the Bosporus', 'A fall from scaffolding', 'Childbirth', 'A winter sickness']);
      if (o.deathCause === 'Childbirth' && o.gender !== 'female') o.deathCause = 'A fever';
      if (p.rels[o.id]) news(s, `${fullName(o)} died (${o.deathCause.toLowerCase()}).`, fam ? 'bad' : 'neutral');
      if (fam) stat(p, 'happiness', -12);
      if (fam && p.parents.includes(o.id) && o.cash > 0) { pay(s, p, o.cash, 'Inheritance', `From ${fullName(o)}`); o.cash = 0; }
    }
  }
  if (plague) g.plague! -= 1;
  const sp = person(s, p.spouseId);
  const mother = p.gender === 'female' ? p : sp?.gender === 'female' ? sp : undefined;
  const father = mother === p ? sp : p;
  if (sp?.alive && mother && father && ageOf(s, mother) >= 16 && ageOf(s, mother) <= 42 && rng.chance(0.3)) {
    const kid = birth(s, { birthYear: s.year, parents: [father, mother], quarter: g.quarter, last: p.last });
    kid.sig = true; kid.trade = 'Child'; kid.flags.keep = 1;
    relate(s, p, kid, 'child', 'parent', 90, 90);
    relate(s, sp, kid, 'child', 'parent', 90, 90);
    news(s, `${kid.first} was born, and baptised in the font at ${s.year >= 537 ? 'Hagia Sophia' : 'the local church'}.`, 'big');
    if (mother === p && !survivesAll(s, p) && rng.chance(0.015)) { playerDies(s, 'Childbirth'); return; }
  }
  const age = ageOf(s, p);
  applyYearCheats(s, p);
  stat(p, 'health', ((86 - Math.max(0, age - 25) * 0.9) - p.stats.health) * 0.25);
  if (age > 30) stat(p, 'looks', -rng.float(0, 1.2));
  const q = (age < 1 ? 0.08 : age < 5 ? 0.02 : age < 15 ? 0.006 : 0.01 * Math.exp(0.055 * (age - 20))) * clamp(Math.exp((60 - p.stats.health) / 25), 0.4, 6) * (plague ? (s.year === 542 ? 4 : 2) : 1);
  if (!survivesAll(s, p) && (p.stats.health <= 0 || rng.chance(Math.min(0.6, q)))) { playerDies(s, plague ? 'The plague' : age > 60 ? 'Old age' : rng.pick(['A fever', 'A winter sickness', 'An infected wound', 'A fall'])); return; }
  if (plague && p.alive) { p.flags.plagueSurvivor = 1; }
  if (survivesAll(s, p) && p.stats.health <= 0) p.stats.health = 1;
}

function chronicle(s: GameState, p: Person): void {
  const g = BS(s);
  if (g.history !== 'historical') return;
  const rng = R(s);
  for (const c of BYZ_CHRONICLE) {
    if (c.y !== s.year || g.seen.includes(c.id)) continue;
    g.seen.push(c.id);
    news(s, c.text, c.tone);
    switch (c.fx) {
      case 'riot': {
        const lost = Math.round(Math.max(0, purse(s, p)) * 0.1);
        if (lost) spend(s, p, lost, 'Lost when the city burned in the Nika riot');
        if (g.faction && man(p) && ageOf(s, p) >= 14 && ageOf(s, p) <= 50) {
          if (rng.chance(0.2) && !survivesAll(s, p)) { playerDies(s, 'Killed in the Hippodrome when the soldiers came in'); return; }
          p.flags.nika = 1;
          news(s, 'I was in the Hippodrome when the soldiers came in. I got out over the bodies, through the gate of the Dead.', 'bad');
          stat(p, 'happiness', -15);
        } else news(s, 'We barred the door and listened to the city burning for five nights.', 'bad');
        break;
      }
      case 'plague': g.plague = 2; break;
      case 'building': if (g.trade && ['builder', 'mosaicist'].includes(g.trade.id)) { news(s, 'There is more work than you can take on.', 'good'); if (c.id === 'hagia_begin' || c.id === 'hagia_done') p.flags.hagiaSophia = 1; } if (c.id === 'hagia_done') p.flags.dedication = 1; break;
      case 'darkness': stat(p, 'happiness', -4); break;
      case 'quake': if (rng.chance(0.25)) { const lost = Math.round(Math.max(0, purse(s, p)) * 0.1); if (lost) spend(s, p, lost, 'Repairs after the earthquake'); news(s, 'Our house was badly damaged in the earthquake.', 'bad'); } break;
      case 'silk': if (g.trade?.id === 'silk') news(s, 'Silk weavers will be busier than ever.', 'good'); break;
      case 'triumph': stat(p, 'happiness', 4); break;
      case 'dole': if (c.id === 'tiberius' && (g.cls === 'poor' || g.cls === 'artisan')) { pay(s, head(s, p), SOL(1), 'Gifts', 'The new emperor’s largesse'); } break;
      case 'purge': if (g.career?.track === 'civil' && g.career.rank >= 1 && rng.chance(0.3)) { const fine = Math.min(Math.max(0, p.cash), SOL(rng.int(20, 200))); if (fine) pay(s, p, -fine, 'Disaster', 'Fined in the purge of the Cappadocian’s men'); g.career.rank = Math.max(0, g.career.rank - 1); p.trade = occupation(s, p); news(s, `I was one of the Cappadocian’s men. I have been demoted and fined ${money(s, fine)}.`, 'bad'); } break;
      case 'terror': {
        if ((g.career && g.career.track !== 'church' && g.career.rank >= 2) || g.cls === 'senator') {
          if (rng.chance(0.15) && !survivesAll(s, p)) { playerDies(s, c.id === 'phocas' ? 'Executed on the orders of Phocas' : 'Killed in the fall of Phocas'); return; }
          const take = Math.round(Math.max(0, purse(s, p)) * 0.25);
          if (take) spend(s, p, take, 'Seized in the change of regime');
          news(s, `Men like me are in danger this year. We lost ${money(s, take)} and kept our heads down.`, 'bad');
        }
        break;
      }
      default: break;
    }
  }
}

function politics(s: GameState, p: Person): void {
  const g = BS(s);
  const rng = R(s);
  // banishment for those who make enemies at court
  if (g.career?.track === 'civil' && g.career.rank >= 3 && !g.exile && rng.chance(0.04)) {
    g.exile = { until: s.year + rng.int(2, 5), where: rng.pick(['Egypt', 'Cyzicus', 'Antioch', 'the Crimea']), why: 'disgrace' };
    g.career.rank = Math.max(0, g.career.rank - 2); p.trade = occupation(s, p);
    p.flags.banished = 1;
    news(s, `Accused of extortion by enemies at court, I have been stripped of office and banished to ${g.exile.where}.`, 'big');
    return;
  }
  // church promotion by acclamation
  if (g.career?.track === 'church' && man(p) && g.career.rank <= 2 && g.standing >= 30 && rng.chance(0.08)) {
    g.career.rank += 1; p.trade = occupation(s, p);
    news(s, `The bishop has made me ${CHURCH[g.career.rank]!.title.toLowerCase()}.`, 'good');
  }
  // faction violence
  if (g.faction && man(p) && ageOf(s, p) >= 14 && ageOf(s, p) <= 35 && useCount(s, 'b_partisans') === 0 && rng.chance(0.04)) {
    news(s, `There was a riot after the races; ${FACTION_NAME[g.faction === 'blue' ? 'green' : 'blue']} burned shops in our street.`, 'bad');
  }
}

function rollAlt(s: GameState): void {
  const g = BS(s);
  const rng = R(s);
  g.altWar ??= {};
  if (rng.chance(0.3)) g.altWar[s.year] = rng.pick(['Persia', 'the Avars', 'the Goths', 'the Slavs', 'the Vandals', 'the Lombards']);
  if (rng.chance(0.03)) { g.plague = 2; news(s, 'A sickness has come in on the grain ships.', 'bad'); }
  for (const k of Object.keys(g.altWar)) if (Number(k) < s.year - 3) delete g.altWar[Number(k)];
}

function milestones(s: GameState, p: Person): void {
  const age = ageOf(s, p);
  if (age === 7 || age === 14) p.trade = occupation(s, p);
}

/** Plain numbers for the City screen. */
export function byzView(s: GameState) {
  const g = BS(s);
  const p = player(s);
  const w = warFor(s);
  const r = careerRank(g);
  return {
    year: yearLabel(s.year), ruler: rulerOf(s.year), cls: BYZ_CLASS_NAME[g.cls], quarter: g.quarter, faction: g.faction ? FACTION_NAME[g.faction] : undefined,
    estates: g.estates, standing: Math.round(g.standing), trade: g.trade ? { ...g.trade, name: BYZ_TRADE_BY_ID[g.trade.id]!.name } : undefined,
    career: r ? r.title.split(' — ')[0] : g.monk ? (man(p) ? 'Monk' : 'Nun') : undefined,
    war: w ? { name: w.name, where: w.where } : undefined, plague: plagueNow(s), exile: g.exile && g.exile.until >= s.year ? g.exile : undefined,
    campaigns: g.campaigns, races: g.races, wins: g.wins, news: g.news, purse: purse(s, p), dole: g.history === 'historical' && s.year < 618 && (g.cls === 'poor' || g.cls === 'artisan'),
  };
}

export function byzHeir(s: GameState, h: Person): void {
  const g = BS(s);
  delete g.exile; delete g.trade; delete g.venture; delete g.career; delete g.monk;
  g.races = 0; g.wins = 0; g.campaigns = 0; g.study = 0; g.pilgrim = false;
  g.standing = Math.round(g.standing * 0.6);
  h.trade = occupation(s, h);
}
ERA_HOOKS.byzHeir = byzHeir;
