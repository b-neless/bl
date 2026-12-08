// Roman Life: a life in Imperial Rome from AD 54, lived a year at a time.
// A trade or a patron, the grain dole, rent for a garret in a tenement that
// may burn or fall down, the legions and their wars, the arena, the senatorial
// career under emperors who may turn on you — and the news of the city.
// Money is counted in asses (4 to the sestertius). Deterministic: R(s) only.
import type { GameState, Person, Gender, ActiveShift } from '../types.js';
import type { RomeState, RomeClass, RomeHome } from './rtypes.js';
import { clamp } from '../rng.js';
import { R, player, person, ageOf, log, fullName, relate, pay, stat, ext, feel, money, use, useCount } from '../core.js';
import { makePerson } from '../people.js';
import { emptyState, playerDies, checkAchievements, ERA_HOOKS } from '../sim.js';
import { rollEraEvents } from '../events.js';
import { snapshot } from '../chrono.js';
import { addFact } from '../worldtick.js';
import { survivesAll, applyYearCheats } from '../cheats.js';
import { cheatOn } from '../cheatflags.js';
import { shiftNames, shiftView, shiftChoose, finishShift, SHIFT_HOOKS } from '../shifts.js';
import { deckCards } from '../content.js';
import {
  HS, ROME_START, terrorYear, ROME_CHRONICLE as IMPERIAL_CHRONICLE, ROME_WARS as IMPERIAL_WARS, ALT_WAR_CARDS, LEGIONS, RANKS, RANK_PAY,
  REPUBLIC_START, REPUBLIC_CHRONICLE, REPUBLIC_WARS, REPUBLIC_LEGIONS, REPUBLIC_OFFICES, rulerIn, isRepublic,
  TRADES, TRADE_BY_ID, HOMES, OFFICES, OFFICE_BY_ID, EQUES_CENSUS, SENATOR_CENSUS, GLADIATOR_STYLES, LUDI, type RomeWar,
} from '../../content/rome.js';

export const ROME_C = 'rome54';
export const CITY = 'Rome';

export function RS(s: GameState): RomeState { if (!s.rome) throw new Error('Not a Roman game'); return s.rome; }
export function isRoman(s: GameState): boolean { return s.era === 'roman' && !!s.rome; }
/** One history from the Gracchi to the Severans: each life sees the part it lives through. */
const ROME_CHRONICLE = [...REPUBLIC_CHRONICLE, ...IMPERIAL_CHRONICLE];
const ROME_WARS = [...REPUBLIC_WARS, ...IMPERIAL_WARS];
const ANY_OFFICE: Record<string, (typeof OFFICES)[number]> = { ...OFFICE_BY_ID, ...Object.fromEntries(REPUBLIC_OFFICES.map((o) => [o.id, o])) };
/** The ladder of offices in this year: the Republic’s, or the emperors’. */
function officesNow(year: number) { return isRepublic(year) ? REPUBLIC_OFFICES : OFFICES; }
/** AD years (Roman Life starts in AD 54, or 133 BC in the Republic). */
export function yearLabel(y: number): string { return y > 0 ? `AD ${y}` : `${1 - y} BC`; }

// ------------------------------------------------------------ names
const fem = (w: string) => (w.endsWith('ius') ? w.slice(0, -3) + 'ia' : w.endsWith('us') ? w.slice(0, -2) + 'a' : w);
/** Roman women take the feminine of the family name (Cornelius Lentulus → Cornelia Lentula). */
function romanize(p: Person, family: string): void {
  if (p.gender !== 'female') { p.last = family; return; }
  const [nomen, cog] = family.split(' ');
  p.first = fem(nomen ?? p.first);
  p.last = fem(cog ?? '');
  p.flags.gens = 1;
  (p as Person & { family?: string }).family = family;
}
function familyOf(p: Person): string { return (p as Person & { family?: string }).family ?? p.last; }
function birth(s: GameState, o: { birthYear: number; gender?: Gender; parents?: Person[]; family: string; first?: string }): Person {
  const x = makePerson(s, { birthYear: o.birthYear, country: ROME_C, city: CITY, wealthClass: 1, ...(o.parents ? { parents: o.parents } : {}), ...(o.gender ? { gender: o.gender } : {}), ...(o.first ? { first: o.first } : {}), last: o.family });
  romanize(x, o.family);
  if (o.first && x.gender === 'male') x.first = o.first;
  return x;
}

// ------------------------------------------------------------ a new life
export interface RomeStart { seed?: number; first?: string; gender?: Gender; cls?: RomeClass; start?: 'born' | 'youth' | 'adult'; history?: 'historical' | 'alternate'; period?: 'empire' | 'republic' }
const CLASS_START: Record<RomeClass, { cash: number; estate: number; dignitas: number; favour: number; home: RomeHome }> = {
  plebs: { cash: HS(250), estate: 0, dignitas: 15, favour: 20, home: 'garret' },
  libertine: { cash: HS(1500), estate: 0, dignitas: 20, favour: 25, home: 'flat' },
  equestrian: { cash: HS(60000), estate: HS(450000), dignitas: 45, favour: 35, home: 'domus' },
  senatorial: { cash: HS(200000), estate: HS(1400000), dignitas: 60, favour: 40, home: 'domus' },
};
export const CLASS_NAME: Record<RomeClass, string> = { plebs: 'Plebeian', libertine: 'Son or daughter of a freedman', equestrian: 'Equestrian', senatorial: 'Senatorial family' };

export function newRomanGame(o: RomeStart = {}): GameState {
  const seed = (o.seed ?? Math.floor(Math.random() * 2 ** 31)) >>> 0;
  const START = o.period === 'republic' ? REPUBLIC_START : ROME_START;
  const s = emptyState(seed, START);
  s.era = 'roman';
  const rng = R(s);
  const cls = o.cls ?? 'plebs';
  const cs = CLASS_START[cls];
  const myAge = o.start === 'born' ? 0 : o.start === 'adult' ? 20 : 16;
  // a freedman father carries his former master’s family name, with his own old name as cognomen
  const patronFamily = rng.pick(['Claudius Nero', 'Cornelius Lentulus', 'Valerius Flaccus', 'Calpurnius Piso', 'Junius Silanus', 'Licinius Crassus', 'Sulpicius Galba']);
  const family = cls === 'libertine' ? `${patronFamily.split(' ')[0]} ${rng.pick(['Felix', 'Philo', 'Eros', 'Hermes', 'Primus', 'Faustus', 'Onesimus'])}` : rng.pick(['Julius Rufus', 'Tullius Longus', 'Antonius Felix', 'Domitius Celer', 'Caecilius Niger', 'Octavius Balbus', 'Vibius Pansa', 'Petronius Secundus', 'Annius Verus', 'Sergius Priscus', 'Aemilius Paullus', 'Fabius Maximus']);
  const fatherAge = myAge + rng.int(24, 34);
  const father = birth(s, { birthYear: START - fatherAge, gender: 'male', family });
  const mother = birth(s, { birthYear: START - myAge - rng.int(18, 26), gender: 'female', family: rng.pick(['Terentius Varro', 'Pomponius Atticus', 'Servilius Caepio', 'Marcius Rex', 'Fulvius Flaccus']) });
  relate(s, father, mother, 'spouse', 'spouse', rng.int(45, 80)); father.spouseId = mother.id; mother.spouseId = father.id;
  const me = birth(s, { birthYear: START - myAge, parents: [father, mother], family, ...(o.gender ? { gender: o.gender } : {}), ...(o.first ? { first: o.first } : {}) });
  if (o.first) me.first = o.first;
  s.playerId = me.id; me.wasPlayer = true; me.sig = true;
  relate(s, me, father, 'parent', 'child', 70, 80);
  relate(s, me, mother, 'parent', 'child', 80, 85);
  const sibs: Person[] = [];
  for (let i = 0; i < rng.int(0, 3); i++) {
    const sb = birth(s, { birthYear: Math.max(mother.birthYear + 15, START - rng.int(Math.max(0, myAge - 6), myAge + 6)), parents: [father, mother], family });
    if (ageOf(s, sb) < 0) continue;
    relate(s, me, sb, 'sibling', 'sibling', rng.int(45, 75)); sibs.push(sb);
  }
  for (const x of [father, mother, ...sibs]) { x.sig = true; x.flags.keep = 1; }
  // father’s trade (or estate) — the family’s place in the city
  const ftrade = rng.pick(TRADES.filter((t) => !t.min));
  father.trade = cls === 'senatorial' ? 'Senator' : cls === 'equestrian' ? 'Equestrian landowner' : ftrade.name;
  mother.trade = 'Mistress of the household';
  // a patron: the great man whose clients the family are (or, for the rich, a powerful friend)
  const patron = birth(s, { birthYear: START - rng.int(40, 60), gender: 'male', family: patronFamily, first: rng.pick(['Lucius', 'Gnaeus', 'Publius', 'Marcus', 'Quintus']) });
  patron.trade = cls === 'senatorial' ? 'Consular senator' : 'Senator and patron'; patron.cash = HS(3000000); patron.sig = true; patron.flags.keep = 1;
  relate(s, me, patron, 'boss', 'coworker', cls === 'libertine' ? 55 : 45, 40);
  // neighbours in the insula (or friends of the family)
  for (let i = 0; i < 5; i++) {
    const n = birth(s, { birthYear: START - myAge - rng.int(-4, 8), family: rng.pick(['Vettius Bolanus', 'Seius Strabo', 'Arruntius Stella', 'Popillius Laenas', 'Lollius Urbicus', 'Statilius Taurus', 'Rutilius Gallicus', 'Volusius Saturninus']) });
    n.trade = ageOf(s, n) < 14 ? 'Child' : rng.pick(TRADES.filter((t) => !t.min)).name; n.sig = true; n.flags.keep = 1;
    if (myAge >= 6) relate(s, me, n, 'friend', 'friend', rng.int(35, 65));
  }
  s.rome = {
    ...(o.period === 'republic' ? { period: 'republic' as const } : {}), cls, history: o.history ?? 'historical', home: cs.home, dignitas: cs.dignitas, favour: cs.favour, estate: cs.estate, debt: 0, dole: false,
    offices: [], seen: [], news: [], patron: patron.id,
  };
  me.cash = myAge >= 16 ? cs.cash : 0;
  if (myAge < 16) father.cash = cs.cash;
  if (myAge >= 16 && cls !== 'senatorial' && cls !== 'equestrian') {
    s.rome.trade = { id: TRADES.find((t) => t.name === father.trade)?.id ?? 'porter', skill: myAge >= 20 ? 35 : 20, since: START };
    me.trade = TRADE_BY_ID[s.rome.trade.id]!.name;
  } else me.trade = myAge < 7 ? 'Child' : myAge < 16 ? 'At school' : cls === 'senatorial' ? 'Young senator’s son' : 'Young equestrian';
  if (me.gender === 'female' && myAge >= 16 && (cls === 'equestrian' || cls === 'senatorial')) me.trade = 'Lady of the household';
  log(s, `I was ${myAge ? `born ${myAge} years ago` : 'born'} in Rome, ${rulerIn(s.year).emperor ? 'in the reign of' : 'in the days of'} ${rulerIn(s.year).name}. ${CLASS_NAME[cls]}; we live in ${HOMES.find((h) => h.id === cs.home)?.name.toLowerCase() ?? 'a house'}.`, 'big');
  if (myAge > 0) log(s, `It is ${yearLabel(s.year)}. I am ${fullName(me)}, ${myAge} years old.`, 'neutral');
  // historical news for the first year
  chronicle(s, me);
  snapshot(s, 'year', `Start · ${yearLabel(s.year)}`);
  return s;
}

// ------------------------------------------------------------ helpers
const isCitizenMale = (s: GameState, p: Person) => p.gender === 'male';
function household(s: GameState, p: Person): Person[] {
  const out = [p];
  const sp = person(s, p.spouseId);
  if (sp?.alive) out.push(sp);
  for (const id of p.children) { const c = person(s, id); if (c?.alive && ageOf(s, c) < 16) out.push(c); }
  return out;
}
export function homeOf(s: GameState): { name: string; desc: string } {
  const h = RS(s).home;
  if (h === 'barracks') return { name: 'The legion’s barracks', desc: 'Eight men to a room, and a shared hearth.' };
  if (h === 'ludus') return { name: 'Cells in the gladiator school', desc: 'Locked in at night, trained all day.' };
  return HOMES.find((x) => x.id === h)!;
}
export function warFor(s: GameState, province: string, year = s.year): RomeWar | undefined {
  const r = RS(s);
  if (r.history === 'historical') return ROME_WARS.find((w) => year >= w.from && year <= w.to && (w.province === province || w.province === '*'));
  const card = r.altWars?.[year];
  if (!card) return undefined;
  const [prov, c] = card.split(':');
  return prov === province ? { id: `alt${year}`, from: year, to: year, province, name: `A war on the ${province} frontier`, card: c!, won: true } : undefined;
}
/** A legionary’s pay: 450 sesterces until Caesar doubled it, 1,200 after Domitian’s rise. */
export function legionPay(s: GameState, rank: number): number { return HS((s.year >= 84 ? 1200 : s.year >= -48 ? 900 : 450) * (RANK_PAY[rank] ?? 1)); }
function supported(s: GameState, p: Person): boolean {
  // children (and wives of the rich) are kept by the head of the household
  if (ageOf(s, p) >= 16) return false;
  return p.parents.some((id) => person(s, id)?.alive);
}

// ------------------------------------------------------------ actions
export interface RomeAction { id: string; label: string; group: string; locked?: string; hint?: string }

export function romeActions(s: GameState, p: Person): RomeAction[] {
  const out: RomeAction[] = [];
  const add = (id: string, label: string, group: string, locked?: string, hint?: string) => out.push({ id, label, group, ...(locked ? { locked } : {}), ...(hint ? { hint } : {}) });
  if (!p.alive) return out;
  const r = RS(s);
  const age = ageOf(s, p);
  const rich = r.cls === 'equestrian' || r.cls === 'senatorial';
  if (s.shift?.kind === 'legion' || s.shift?.kind === 'arena') { add('r_continue', s.shift.kind === 'legion' ? 'Continue the campaign' : 'Back into the arena', 'Now'); return out; }
  const once = (k: string, n = 1) => (useCount(s, k) >= n ? 'Done for this year.' : undefined);
  const busy = r.legion ? 'Not while you serve in the legions.' : r.ludus ? 'Not while you belong to a gladiator school.' : undefined;
  // --- work
  const W = 'Work';
  if (age < 7) add('r_play', 'Play in the street with the other children', W, once('r_play', 2));
  else if (age < 12) add('r_school', 'Go to the schoolmaster (ludus litterarius)', W, once('r_school') ?? (p.cash < HS(10) && !supported(s, p) ? 'You need 10 HS for the fees.' : undefined), 'Reading, writing, arithmetic — and the cane.');
  else {
    if (r.trade) {
      const t = TRADE_BY_ID[r.trade.id]!;
      add('r_work', `Work hard as a ${t.name.toLowerCase()} this year (skill ${Math.round(r.trade.skill)})`, W, busy ?? once('r_work'), 'More pay and skill, at a cost to your health.');
      if (!r.trade.shop) add('r_shop', `Open your own ${t.name.toLowerCase()}’s shop (${money(s, HS(6000))})`, W, busy ?? (r.trade.skill < 40 ? 'Learn your trade first (skill 40).' : p.cash < HS(6000) ? `You need ${money(s, HS(6000))}.` : undefined), 'A taberna of your own on a busy street: more income, more risk.');
      add('r_quit', 'Give up your trade', W, busy);
    }
    if (!r.trade && !busy) for (const t of TRADES) add(`r_trade:${t.id}`, `Learn a trade: ${t.name.toLowerCase()}`, 'Choose a trade', t.min && p.stats.smarts < t.min ? `Needs smarts ${t.min}.` : rich ? 'Beneath the dignity of your family — but nobody can stop you.' : undefined, t.desc);
    if (age >= 14 && age <= 30) add('r_rhetor', `Study rhetoric with a Greek rhetor (${money(s, HS(2000))})`, W, once('r_rhetor') ?? (p.cash < HS(2000) && !supported(s, p) ? 'You can’t afford the fees.' : undefined), 'The road to the law courts and the Senate.');
  }
  // --- patron & public life
  const P = 'Patron & public life';
  const patron = person(s, r.patron);
  if (patron?.alive && !rich && age >= 14) {
    add('r_salutatio', `Attend ${patron.first} ${patron.last.split(' ')[0]}’s morning salutatio`, P, once('r_salutatio') ?? busy, 'Stand in the queue at dawn in your toga; the sportula is paid to faithful clients.');
    add('r_favour', `Ask ${patron.first} for a favour`, P, once('r_favour') ?? ((p.rels[patron.id]?.aff ?? 0) < 60 ? 'You are not close enough to him yet.' : undefined));
  }
  if (age >= 20) add('r_advocate', 'Plead a case in the courts', P, once('r_advocate') ?? busy ?? (useCount(s, 'rhetor_years') < 2 && (p.flags.rhetor ?? 0) < 2 && p.stats.smarts < 70 ? 'You need training in rhetoric (two years with a rhetor).' : undefined), 'Win, and your name is made.');
  if (age >= 18 && r.cls !== 'equestrian' && r.cls !== 'senatorial') add('r_equites', 'Apply to be enrolled among the equites', P, p.cash + r.estate < EQUES_CENSUS ? `You need property of ${money(s, EQUES_CENSUS)} (you have ${money(s, p.cash + r.estate)}).` : once('r_equites'), 'Wealth of 400,000 sesterces and free birth.');
  if (r.cls === 'equestrian' && age >= 18 && p.gender === 'male' && !isRepublic(s.year)) add('r_laticlave', 'Ask the emperor for the broad stripe (a senatorial career)', P, p.cash + r.estate < SENATOR_CENSUS ? `You need ${money(s, SENATOR_CENSUS)} in property.` : r.favour < 55 ? 'The palace does not know your name (favour 55 needed).' : once('r_laticlave'));
  // in the Republic a rich outsider could stand for election as a “new man”, like Marius and Cicero
  if ((r.cls === 'senatorial' || (r.cls === 'equestrian' && isRepublic(s.year))) && p.gender === 'male') {
    const next = nextOffice(s);
    if (next) add(`r_office:${next.id}`, `Stand for ${next.name}${next.cost ? ` (${money(s, HS(next.cost))} in expenses)` : ''}`, P, r.office && r.office.y === s.year ? 'You hold office this year.' : age < next.age ? `The minimum age is ${next.age}.` : p.cash < HS(next.cost) ? `You need ${money(s, HS(next.cost))}.` : once('r_office') ?? busy, next.desc);
    if (r.office?.id === 'governor' && r.office.y === s.year) add('r_extort', 'Squeeze the provincials for a fortune', P, once('r_extort'), 'Every governor does it. Some are prosecuted.');
  }
  if (rich && age >= 18) {
    add('r_court', rulerIn(s.year).emperor ? `Cultivate the emperor’s freedmen (${money(s, HS(20000))})` : `Cultivate the friends of ${rulerIn(s.year).name} (${money(s, HS(20000))})`, P, once('r_court') ?? (p.cash < HS(20000) ? 'You can’t afford the gifts.' : undefined), `${rulerIn(s.year).emperor ? 'Favour with the palace' : 'Favour with the men who matter'}: ${Math.round(r.favour)}/100.`);
    add('r_clients', 'Receive your own clients at dawn', P, once('r_clients'), 'Dignitas grows with the crowd at your door.');
  }
  if (age >= 18) add('r_land', `Buy farmland in Italy (${money(s, HS(50000))})`, P, p.cash < HS(50000) ? `You need ${money(s, HS(50000))}.` : undefined, 'Land pays about 5% a year and counts towards your census.');
  if (r.estate >= HS(50000)) add('r_sell_land', `Sell farmland (${money(s, HS(50000))})`, P);
  // --- the city
  const C = 'The city';
  if (isCitizenMale(s, p) && age >= 14 && !rich && !r.dole && s.year >= -122) add('r_dole', s.year >= -57 ? 'Register for the free grain dole' : 'Register for the cheap grain (Gaius Gracchus’s law)', C, undefined, s.year >= -57 ? 'Five modii of grain a month for citizen men of Rome.' : 'Five modii a month at a fixed low price.');
  add('r_baths', 'Spend the afternoon at the baths', C, once('r_baths', 3));
  add('r_games', 'Watch the games in the amphitheatre', C, once('r_games', 2) ?? (age < 6 ? 'Too young.' : undefined));
  if (s.opts.gambling && age >= 14) add('r_races', 'Bet on the chariot races at the Circus Maximus', C, once('r_races', 2) ?? (p.cash < HS(20) ? 'You need at least 20 HS.' : undefined), 'Greens, Blues, Reds or Whites.');
  add('r_temple', `Offer a sacrifice at the temple (${money(s, HS(20))})`, C, once('r_temple') ?? (p.cash < HS(20) && !supported(s, p) ? 'You can’t afford a victim.' : undefined));
  if (age >= 16 && !busy) for (const h of HOMES) if (h.id !== r.home) add(`r_move:${h.id}`, `Move to ${h.name.toLowerCase()} (${money(s, HS(h.rent))} a year)`, 'Home', once('r_move'), h.desc);
  if (r.debt > 0) add('r_repay', `Repay your debts (${money(s, r.debt)} owed at 12%)`, 'Home', p.cash <= 0 ? 'You have nothing to repay with.' : undefined);
  // --- family
  const F = 'Family';
  const minAge = p.gender === 'female' ? 14 : 18;
  if (!p.spouseId && age >= minAge) add('r_marry', 'Arrange a marriage', F, r.legion ? 'Serving soldiers may not marry.' : once('r_marry'), rich ? 'A good match brings a dowry and allies.' : 'Your families will agree a small dowry.');
  if (p.spouseId) add('r_divorce', 'Divorce your spouse', F, once('r_divorce'), 'Easy in Rome: the dowry goes back with her.');
  // --- the legions
  const L = 'The legions';
  if (p.gender === 'male' && !r.legion && !r.ludus && !r.veteran && age >= 17 && age <= 35 && r.cls !== 'senatorial') add('r_enlist', 'Enlist in the legions (25 years)', L, p.stats.health < 50 ? 'The recruiting officer turned you away as unfit.' : p.stats.smarts < 15 ? 'You must be able to understand orders.' : undefined, `Pay ${money(s, legionPay(s, 0))} a year, a bonus on discharge — and no legal marriage while you serve.`);
  if (r.legion) {
    const w = warFor(s, r.legion.province);
    add('r_campaign', w ? `Go on campaign: ${w.name}` : 'No campaign this year', L, !w ? `${r.legion.province} is quiet.` : useCount(s, 'r_campaign') ? 'You have done this year’s campaigning.' : p.stats.health < 25 ? 'You are in the hospital.' : undefined);
  }
  // --- the arena
  const A = 'The arena';
  if (p.gender === 'male' && !r.legion && !r.ludus && age >= 17 && age <= 35) for (const g of GLADIATOR_STYLES) add(`r_ludus:${g.id}`, `Sell yourself to a gladiator school as a ${g.name.toLowerCase()}`, A, p.stats.health < 50 ? 'The lanista won’t buy a sick man.' : undefined, `${g.desc} A ${money(s, HS(2000))} signing fee, three years, and infamy.`);
  if (r.ludus) add('r_fight', `Fight in the arena (${useCount(s, 'r_fight')}/3 this year)`, A, useCount(s, 'r_fight') >= 3 ? 'No more games for you this year.' : p.stats.health < 30 ? 'You are still healing.' : undefined, `${r.ludus.wins} wins, ${r.ludus.losses} losses.`);
  return out;
}

export function nextOffice(s: GameState): typeof OFFICES[number] | undefined {
  const held = new Set(RS(s).offices.map((o) => o.id));
  // offices held under one system count under the other
  if (held.has('tribmil')) held.add('vigintivir');
  if (held.has('quaestor')) { held.add('vigintivir'); held.add('tribmil'); held.add('tribplebs'); }
  return officesNow(s.year).find((o) => !held.has(o.id) && (!o.after || held.has(o.after)));
}

/** How high a citizen of each class can stand in public esteem. */
const DIGNITAS_CAP: Record<RomeClass, number> = { plebs: 60, libertine: 55, equestrian: 85, senatorial: 100 };
function capDignitas(s: GameState): void { const r = RS(s); r.dignitas = Math.min(r.dignitas, DIGNITAS_CAP[r.cls]); }

export function romeAct(s: GameState, p: Person, id: string): string {
  const out = romeAct_(s, p, id);
  capDignitas(s);
  return out;
}
function romeAct_(s: GameState, p: Person, id: string): string {
  const a = romeActions(s, p).find((x) => x.id === id);
  if (!a) return 'You can’t do that now.';
  if (a.locked) return a.locked;
  const r = RS(s);
  const rng = R(s);
  const [verb, arg] = id.split(':');
  const spend = (asses: number, what: string) => { if (supported(s, p)) { const par = p.parents.map((x) => person(s, x)).find((x) => x?.alive); if (par) { par.cash -= asses; return; } } pay(s, p, -asses, 'Living', what); };
  switch (verb) {
    case 'r_continue': return s.shift?.kind === 'legion' ? 'LEGION' : 'ARENA';
    case 'r_play': use(s, 'r_play'); stat(p, 'happiness', 4); ext(p, 'fitness', 1); return rng.pick(['Knucklebones in the dust outside the bakery.', 'You played soldiers with sticks and a dog that wanted to be Hannibal.', 'A chariot race with a goat cart. You lost.']);
    case 'r_school': use(s, 'r_school'); spend(HS(10), 'School fees'); stat(p, 'smarts', 3); return 'A year with the schoolmaster under an awning by the Forum: letters, numbers and plenty of caning.';
    case 'r_trade': {
      const t = TRADE_BY_ID[arg!]!;
      r.trade = { id: t.id, skill: 10, since: s.year };
      p.trade = t.name;
      if (r.cls === 'equestrian' || r.cls === 'senatorial') r.dignitas = clamp(r.dignitas - 10);
      log(s, `I was apprenticed as a ${t.name.toLowerCase()}.`, 'neutral');
      return `You start learning the trade. ${t.desc}`;
    }
    case 'r_work': use(s, 'r_work'); ext(p, 'stress', 6); stat(p, 'health', -2); r.trade!.skill = clamp(r.trade!.skill + 3); return 'Long days, every day but the festivals. Your hands know the work better.';
    case 'r_shop': pay(s, p, -HS(6000), 'Business', 'Fitting out a shop'); r.trade!.shop = true; r.dignitas = clamp(r.dignitas + 3); log(s, `I opened my own ${TRADE_BY_ID[r.trade!.id]!.name.toLowerCase()}’s shop.`, 'good'); return 'You signed a lease on a shop on the ground floor of an insula and painted your name over the counter.';
    case 'r_quit': { const t = TRADE_BY_ID[r.trade!.id]!.name; delete r.trade; p.trade = 'Without a trade'; return `You gave up being a ${t.toLowerCase()}.`; }
    case 'r_rhetor': use(s, 'r_rhetor'); spend(HS(2000), 'A rhetor’s fees'); stat(p, 'smarts', 3); ext(p, 'confidence', 3); p.flags.rhetor = (p.flags.rhetor ?? 0) + 1; return 'Declamations on imaginary cases: the disinherited son, the pirate’s daughter, the poisoned stepmother. You are getting good at it.';
    case 'r_salutatio': {
      use(s, 'r_salutatio');
      const pt = person(s, r.patron)!;
      feel(s, pt, p, 5);
      p.flags.sportula = s.year;
      return `Before dawn you queued in your toga in ${pt.first}’s atrium with the other clients. He knew your name this time.`;
    }
    case 'r_favour': {
      use(s, 'r_favour');
      const pt = person(s, r.patron)!;
      const roll = rng.float(0, 1);
      if (roll < 0.25) { feel(s, pt, p, -6); return `${pt.first} was busy. His steward sent you away.`; }
      if (r.debt > 0 && roll < 0.55) { const d = Math.min(r.debt, HS(5000)); r.debt -= d; return `${pt.first} paid ${money(s, d)} of your debts. You owe him now — in a different way.`; }
      if (roll < 0.8) { const g = HS(rng.int(500, 2000)); pay(s, p, g, 'Gifts', 'A gift from your patron'); return `${pt.first} pressed ${money(s, g)} into your hand.`; }
      r.favour = clamp(r.favour + 6); r.dignitas = clamp(r.dignitas + 3); return isRepublic(s.year) ? `${pt.first} mentioned your name to friends of ${rulerIn(s.year).name}.` : `${pt.first} mentioned your name to a friend at the palace.`;
    }
    case 'r_advocate': {
      use(s, 'r_advocate');
      const win = rng.chance(clamp(0.3 + (p.stats.smarts - 50) / 100 + (p.flags.rhetor ?? 0) * 0.05 + (p.ext.confidence - 50) / 300, 0.1, 0.9));
      if (win) { r.dignitas = clamp(r.dignitas + 5 * (1 - r.dignitas / 120)); r.favour = clamp(r.favour + 1); ext(p, 'fame', 1); const g = HS(rng.int(1000, 8000)); pay(s, p, g, 'Work', 'A grateful client’s gift'); log(s, 'I won a case in the Basilica Julia. People are talking.', 'good'); return `The jurors were with you from your first sentence. Your client sent ${money(s, g)} — a “gift”, since lawyers may not charge fees.`; }
      r.dignitas = clamp(r.dignitas - 2);
      return 'You lost. The other advocate was better, and the claque he hired was louder.';
    }
    case 'r_equites': use(s, 'r_equites'); r.cls = 'equestrian'; r.dignitas = clamp(r.dignitas + 15); log(s, 'I was enrolled among the equites. I may wear the narrow purple stripe and the gold ring.', 'big'); addFact(s, p.id, 'rank', 'was enrolled among the equites', true, [], 6); return 'The censors’ clerks checked your property and enrolled you among the knights of Rome.';
    case 'r_laticlave': {
      use(s, 'r_laticlave');
      if (rng.chance(clamp(0.3 + (r.favour - 55) / 60, 0.1, 0.85))) { r.cls = 'senatorial'; r.dignitas = clamp(r.dignitas + 10); log(s, 'The emperor granted me the broad stripe. I may stand for the Senate’s offices.', 'big'); return 'The emperor granted you the latus clavus. The senatorial career is open to you — a new man.'; }
      r.favour = clamp(r.favour - 5); return 'The palace was silent. Perhaps next year.';
    }
    case 'r_office': return standForOffice(s, p, arg!);
    case 'r_extort': {
      use(s, 'r_extort');
      const g = HS(rng.int(200000, 600000));
      pay(s, p, g, 'Office', 'From the provincials');
      ext(p, 'karma', -12);
      p.flags.extorted = s.year;
      return `Requisitions, “gifts”, a little judicious favour in the courts: ${money(s, g)} by the end of your year. The provincials will complain to Rome.`;
    }
    case 'r_court': use(s, 'r_court'); pay(s, p, -HS(20000), 'Gifts', isRepublic(s.year) ? 'Gifts and dinners for the powerful' : 'Gifts to the palace freedmen'); r.favour = clamp(r.favour + 8); if (isRepublic(s.year)) return `Dinners, loans and a vote delivered at the right moment: the friends of ${rulerIn(s.year).name} know your name now.`; return 'A silver dinner service for the emperor’s secretary, a slave-boy’s weight in gold for his assistant. Doors open.';
    case 'r_clients': use(s, 'r_clients'); r.dignitas = clamp(r.dignitas + 2); pay(s, p, -HS(3000), 'Gifts', 'Sportula for your clients'); return 'A crowd of clients in your atrium at dawn. They will walk behind you to the Forum.';
    case 'r_land': pay(s, p, -HS(50000), 'Property', 'Farmland in Italy'); r.estate += HS(50000); return 'You bought vineyards and olive groves in Campania. Your bailiff will send the income.';
    case 'r_sell_land': r.estate -= HS(50000); pay(s, p, HS(50000), 'Property', 'Sale of farmland'); return 'You sold some land.';
    case 'r_dole': r.dole = true; log(s, 'I was entered on the grain list: five modii a month.', 'good'); return s.year >= -57 ? 'You were enrolled for the free grain. Once a month you collect five modii of wheat with your bronze token.' : 'You were enrolled for the cheap grain. Once a month you buy five modii of wheat at the fixed price.';
    case 'r_baths': use(s, 'r_baths'); stat(p, 'health', 3); stat(p, 'happiness', 3); return rng.pick(['Hot room, warm room, cold plunge — and an hour of gossip in between.', 'Someone stole your tunic from the changing room. You went home in a borrowed one.', 'Exercise in the palaestra, then the hot pool. Bliss.']);
    case 'r_games': {
      use(s, 'r_games');
      stat(p, 'happiness', 5);
      const where = s.year >= 80 ? 'the Flavian Amphitheatre' : s.year >= -28 ? 'the amphitheatre of Statilius Taurus' : 'the wooden stands put up in the Forum';
      const great = rulerIn(s.year).emperor ? `The emperor himself was at ${where}. You saw him, a small figure in purple.` : `${rulerIn(s.year).name.split(',')[0]} was at ${where}, and the crowd cheered him for an age.`;
      return rng.pick([`A day at ${where}: beast hunts in the morning, then the gladiators.`, `At ${where} a gladiator was spared after a brave fight; the crowd roared for him.`, great]);
    }
    case 'r_races': {
      use(s, 'r_races');
      const stake = Math.max(HS(20), Math.round(p.cash * 0.05 / 4) * 4);
      const team = rng.pick(['Greens', 'Blues', 'Reds', 'Whites']);
      if (rng.chance(0.27)) { pay(s, p, Math.round(stake * 2.6), 'Gambling', `Won on the ${team}`); return `You backed the ${team} — and they won by a length on the last lap!`; }
      pay(s, p, -stake, 'Gambling', `Lost on the ${team}`); return `You backed the ${team}. A crash at the turning post finished them.`;
    }
    case 'r_temple': use(s, 'r_temple'); spend(HS(20), 'A sacrifice'); stat(p, 'happiness', 2); ext(p, 'karma', 1); return 'A lamb at the altar; the haruspex read the liver and pronounced it favourable.';
    case 'r_move': { use(s, 'r_move'); r.home = arg as RomeHome; const h = HOMES.find((x) => x.id === arg)!; log(s, `I moved to ${h.name.toLowerCase()}.`, 'neutral'); return `You moved to ${h.name.toLowerCase()}. ${h.desc}`; }
    case 'r_repay': { const d = Math.min(r.debt, p.cash); pay(s, p, -d, 'Debt', 'Repaid to the moneylender'); r.debt -= d; return r.debt ? `You repaid ${money(s, d)}. ${money(s, r.debt)} is still owed.` : 'You are free of debt.'; }
    case 'r_marry': return arrangeMarriage(s, p);
    case 'r_divorce': {
      use(s, 'r_divorce');
      const sp = person(s, p.spouseId)!;
      const dowry = (p.flags.dowry ?? 0) * 4;
      if (p.gender === 'male' && dowry > 0) pay(s, p, -Math.min(dowry, Math.max(0, p.cash)), 'Family', 'The dowry returned');
      sp.spouseId = undefined; p.spouseId = undefined;
      if (p.rels[sp.id]) p.rels[sp.id]!.kind = 'ex';
      if (sp.rels[p.id]) sp.rels[p.id]!.kind = 'ex';
      log(s, `I divorced ${fullName(sp)}.`, 'bad');
      return 'A few words before witnesses, and it was done. The dowry went back with her.';
    }
    case 'r_enlist': return enlist(s, p);
    case 'r_campaign': return startLegionCampaign(s, p);
    case 'r_ludus': return joinLudus(s, p, arg!);
    case 'r_fight': return startBout(s, p);
  }
  return 'Nothing happened.';
}

function arrangeMarriage(s: GameState, p: Person): string {
  use(s, 'r_marry');
  const r = RS(s);
  const rng = R(s);
  const gender: Gender = p.gender === 'male' ? 'female' : 'male';
  const age = ageOf(s, p);
  const sp = birth(s, { birthYear: s.year - (gender === 'female' ? rng.int(Math.max(14, age - 15), Math.max(15, age - 3)) : rng.int(age + 2, age + 15)), gender, family: rng.pick(['Aemilius Lepidus', 'Fabius Valens', 'Licinius Mucianus', 'Sulpicius Rufus', 'Vipsanius Celer', 'Marcius Turbo', 'Herennius Senecio', 'Plinius Secundus']) });
  sp.trade = gender === 'female' ? 'Mistress of the household' : r.trade ? TRADE_BY_ID[r.trade.id]!.name : 'Citizen';
  sp.sig = true; sp.flags.keep = 1;
  relate(s, p, sp, 'spouse', 'spouse', rng.int(40, 75), rng.int(40, 75));
  p.spouseId = sp.id; sp.spouseId = p.id;
  const dowry = r.cls === 'senatorial' ? rng.int(200000, 1000000) : r.cls === 'equestrian' ? rng.int(40000, 200000) : rng.int(500, 4000);
  if (p.gender === 'male') { pay(s, p, HS(dowry), 'Family', 'Dowry'); p.flags.dowry = dowry; }
  else { const give = Math.min(HS(dowry), Math.max(0, p.cash)); if (give) pay(s, p, -give, 'Family', 'Your dowry'); }
  log(s, `I married ${fullName(sp)}.${p.gender === 'male' ? ` The dowry was ${money(s, HS(dowry))}.` : ''}`, 'big');
  return `The families agreed terms. On an auspicious day ${p.gender === 'male' ? 'she was carried over your threshold' : 'you were carried over his threshold'} to cries of “Talassio!”`;
}

function standForOffice(s: GameState, p: Person, id: string): string {
  use(s, 'r_office');
  const r = RS(s);
  const rng = R(s);
  const o = ANY_OFFICE[id]!;
  const rep = isRepublic(s.year);
  const newMan = rep && r.cls === 'equestrian';
  const chance = clamp(0.35 + (r.favour - 50) / 90 + (r.dignitas - 50) / 140 + (o.id === 'vigintivir' || o.id === 'tribmil' ? 0.3 : 0) - (newMan ? 0.15 : 0), 0.08, 0.92);
  if (!rng.chance(chance)) {
    pay(s, p, -Math.round(HS(o.cost) / 3), 'Office', `A failed canvass for ${o.name}`);
    r.dignitas = clamp(r.dignitas - 3);
    return rep ? `The voters on the Campus Martius chose others for ${o.name.toLowerCase()}.${newMan ? ' The old families close ranks against a new man.' : ' Next time, more money.'}` : `The Senate passed you over for ${o.name.toLowerCase()} — the emperor’s candidates came first.`;
  }
  if (newMan && o.id === 'quaestor') { r.cls = 'senatorial'; news(s, 'I took my seat in the Senate — a new man, the first of my family, like Marius and Cicero before me.', 'big'); }
  if (o.id === 'tribplebs') { ext(p, 'fame', 6); r.favour = clamp(r.favour - 4); }
  pay(s, p, -HS(o.cost), 'Office', o.name);
  r.office = { id, y: s.year };
  r.offices.push({ id, y: s.year });
  r.dignitas = clamp(r.dignitas + 8);
  r.favour = clamp(r.favour + 3);
  if (id === 'aedile') { ext(p, 'fame', 5); stat(p, 'happiness', 6); }
  if (id === 'governor') pay(s, p, HS(200000), 'Office', 'A governor’s salary');
  p.trade = o.name;
  if (id === 'consul') p.flags.consul = 1;
  log(s, `I was elected ${o.name.toLowerCase()} for ${yearLabel(s.year)}.`, 'big');
  addFact(s, p.id, 'office', `served as ${o.name.toLowerCase()}`, true, [], 6);
  return id === 'governor' ? 'You sailed for your province with your lictors, your staff and a great deal of luggage.' : id === 'aedile' ? 'Elected! Your games will be talked about — you made sure of it.' : `Elected ${o.name.toLowerCase()}!`;
}

// ------------------------------------------------------------ the legions
function enlist(s: GameState, p: Person): string {
  const r = RS(s);
  const rng = R(s);
  // before the emperors, legions were numbered armies; under them, named legions on the frontiers (Britain only after the conquest)
  const lg = rng.pick(s.year < 0 ? REPUBLIC_LEGIONS : LEGIONS.filter((l) => l.province !== 'Britannia' || s.year >= 43));
  r.legion = { legion: lg.name, province: lg.province, rank: 0, since: s.year, years: 0, campaigns: 0, decorations: [] };
  r.home = 'barracks';
  p.trade = `Legionary, ${lg.name}`;
  log(s, `I took the military oath and joined ${lg.name}, stationed in ${lg.province}.`, 'big');
  addFact(s, p.id, 'army', `served with ${lg.name}`, true, [], 4);
  return `You swore the sacramentum and marched off with a draft of recruits to ${lg.name} in ${lg.province}. Four months of training: the march, the sword, the pilum and the spade.`;
}

function startLegionCampaign(s: GameState, p: Person): string {
  const r = RS(s);
  const w = warFor(s, r.legion!.province)!;
  const rng = R(s);
  use(s, 'r_campaign');
  const pick = (deck: string, taken: string[]) => { const pool = deckCards(s, deck).filter((c) => !taken.includes(c.id)); return pool.length ? rng.pick(pool).id : undefined; };
  const cards: string[] = [];
  for (const d of ['leg_march', 'leg_camp', 'leg_named', 'leg_after']) { const id = d === 'leg_named' ? `leg_named.${w.card}` : pick(d, cards); if (id) cards.push(id); }
  const names = shiftNames(s, p);
  names.boss = `the centurion ${rng.pick(['Lucilius', 'Pinarius', 'Cornelius', 'Petronius', 'Sextius'])}`;
  s.shift = {
    kind: 'legion', track: 'legion', decks: ['leg_march', 'leg_camp', 'leg_named', 'leg_after'], cards, step: 0, score: 0, ok: 0, perf: 0, earned: 0, names, notes: [],
    tier: Math.round(clamp(25 + r.legion!.years * 3 + r.legion!.rank * 8 + (p.skills.arms ?? 0) / 2)),
    camp: { id: w.id, name: w.name, where: r.legion!.province, days: 0, kind: 'legion', won: w.won, role: 'legionary', how: 'levy', valour: 0, plunder: 0, ransom: 0 },
  };
  return 'LEGION';
}

const DECORATIONS = ['silver phalerae', 'a golden torque', 'silver armbands', 'the mural crown', 'the civic crown of oak leaves'];
function finishLegion(s: GameState, p: Person, sh: ActiveShift): string {
  const camp = sh.camp!;
  const r = RS(s);
  const rng = R(s);
  const lg = r.legion;
  if (camp.fell || p.stats.health <= 0) {
    if (survivesAll(s, p)) { p.stats.health = Math.max(p.stats.health, 15); }
    else { playerDies(s, `Killed in battle — ${camp.name}`); return `You fell in ${camp.where}. Your comrades buried you and put up a stone with your name, your age and your years of service.`; }
  }
  if (!lg) return 'The campaign is over.';
  lg.campaigns += 1;
  const lines: string[] = [];
  if (camp.plunder) { const g = HS(camp.plunder * rng.int(150, 600)); pay(s, p, g, 'War', `Plunder from ${camp.name}`); lines.push(`Your share of the plunder came to ${money(s, g)}.`); }
  if (camp.valour >= 3 && rng.chance(0.5)) { const d = rng.pick(DECORATIONS.filter((x) => !lg.decorations.includes(x))) ?? DECORATIONS[0]!; lg.decorations.push(d); lines.push(`You were decorated: ${d}.`); log(s, `I was decorated with ${d} for ${camp.name}.`, 'good'); }
  if (camp.valour >= 2 && lg.rank < 3 && rng.chance(0.25 + camp.valour * 0.05)) { lg.rank += 1; lines.push(`Promoted: you are now ${RANKS[lg.rank]}.`); log(s, `I was promoted to ${RANKS[lg.rank]}.`, 'good'); p.trade = `${cap(RANKS[lg.rank]!)}, ${lg.legion}`; }
  ext(p, 'confidence', 3);
  p.flags.campaigns = (p.flags.campaigns ?? 0) + 1;
  log(s, `I came back from ${camp.name}. ${camp.won ? 'Rome had the victory.' : 'It was a bitter business.'}`, camp.won ? 'good' : 'neutral');
  return [`${camp.won ? 'Victory.' : 'The campaign is over.'} You marched back to winter quarters.`, ...lines].join(' ');
}
SHIFT_HOOKS.legion = finishLegion;
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

// ------------------------------------------------------------ the arena
function joinLudus(s: GameState, p: Person, style: string): string {
  const r = RS(s);
  const rng = R(s);
  const g = GLADIATOR_STYLES.find((x) => x.id === style)!;
  r.ludus = { school: rng.pick(LUDI), style, since: s.year, term: 3, fights: 0, wins: 0, losses: 0, spared: 0 };
  r.home = 'ludus';
  delete r.trade;
  r.dignitas = Math.min(r.dignitas, 8);
  pay(s, p, HS(2000), 'Arena', 'A gladiator’s signing fee');
  p.trade = `Gladiator (${g.name.toLowerCase()})`;
  p.skills.gladiator = Math.max(p.skills.gladiator ?? 0, 15);
  log(s, `I swore the gladiator’s oath at ${r.ludus.school} — to be burned, bound, beaten and killed by the sword — and became a ${g.name.toLowerCase()}.`, 'big');
  addFact(s, p.id, 'arena', 'sold himself to a gladiator school', true, [], 7);
  return `You signed away three years for ${money(s, HS(2000))}. The doctore looked you over like a horse and sent you to the training posts.`;
}

function startBout(s: GameState, p: Person): string {
  const r = RS(s);
  const rng = R(s);
  use(s, 'r_fight');
  const lu = r.ludus!;
  const mine = GLADIATOR_STYLES.find((x) => x.id === lu.style)!;
  const opp = rng.pick(GLADIATOR_STYLES.filter((x) => x.id !== lu.style));
  const names = shiftNames(s, p);
  names.name = rng.pick(['Celadus', 'Flamma', 'Priscus', 'Verus', 'Spiculus', 'Carpophorus', 'Tetraites', 'Hermes', 'Crescens', 'Columbus', 'Marcus Attilius']);
  names.opp = opp.name.toLowerCase();
  names.boss = 'your lanista';
  const cards: string[] = [];
  for (const d of ['arena_r1', 'arena_r2', 'arena_r3']) { const pool = deckCards(s, d); cards.push(rng.pick(pool).id); }
  s.shift = {
    kind: 'arena', track: 'arena', decks: ['arena_r1', 'arena_r2', 'arena_r3'], cards, step: 0, score: 0, ok: 0, perf: 0, earned: 0, names, notes: [],
    tier: Math.round(clamp((p.skills.gladiator ?? 15) + lu.wins * 3)),
    opp: { name: names.name, rating: rng.int(35, 65) + lu.wins * 2 },
    camp: { id: `bout${s.year}${lu.fights}`, name: `The games · ${mine.name} vs ${opp.name} ${names.name}`, where: 'the arena', days: 0, kind: 'arena', won: false, role: 'gladiator', how: 'levy', valour: 0, plunder: 0, ransom: 0, opp: opp.name },
  };
  return 'ARENA';
}

function finishBout(s: GameState, p: Person, sh: ActiveShift): string {
  const r = RS(s);
  const rng = R(s);
  const lu = r.ludus;
  const camp = sh.camp!;
  if (!lu) return 'The games are over.';
  lu.fights += 1;
  p.skills.gladiator = Math.min(100, (p.skills.gladiator ?? 15) + 2);
  const won = sh.ko === 'win' || (!sh.ko && sh.score >= 3);
  const lost = sh.ko === 'loss' || (!sh.ko && sh.score <= -3);
  if (camp.fell) {
    if (!survivesAll(s, p)) { playerDies(s, `Killed in the arena by ${sh.names.name}`); return `${sh.names.name} struck before the referee could step in. You died on the sand.`; }
    p.stats.health = Math.max(15, p.stats.health);
  }
  if (won) {
    lu.wins += 1;
    const prize = HS(rng.int(1000, 3000) + lu.wins * 300);
    pay(s, p, prize, 'Arena', 'Prize money and the victor’s palm');
    ext(p, 'fame', 3 + Math.max(0, sh.score));
    stat(p, 'happiness', 8);
    p.flags.arenaWins = (p.flags.arenaWins ?? 0) + 1;
    log(s, `I won a fight in the arena against ${sh.names.name}.`, 'good');
    return `Victory! The palm branch and ${money(s, prize)}. The crowd chanted your name all the way to the Gate of Life.`;
  }
  if (lost) {
    lu.losses += 1;
    // the editor asks the crowd: spare him (missio) — or not
    const spared = survivesAll(s, p) || rng.chance(clamp(0.72 + sh.score * 0.06 + p.ext.fame / 300 + (s.year < 150 ? 0.06 : 0), 0.35, 0.96));
    if (!spared) { playerDies(s, `Killed in the arena — the crowd denied mercy`); return 'You raised a finger for mercy. The editor looked at the crowd, and the crowd turned their thumbs. You knelt and took the blade as you had been taught.'; }
    lu.spared += 1;
    p.flags.missio = (p.flags.missio ?? 0) + 1;
    stat(p, 'happiness', -6);
    log(s, `I lost a fight in the arena to ${sh.names.name}, but the crowd spared me.`, 'bad');
    return 'You lost — but you had fought well, and the crowd waved their handkerchiefs: “Mitte!” Let him go. You walked out alive.';
  }
  lu.spared += 1;
  ext(p, 'fame', 1);
  log(s, `I fought ${sh.names.name} to a standstill; we were both sent away standing.`, 'neutral');
  return 'Neither of you would yield. The editor sent you both away standing — stantes missi — to applause.';
}
SHIFT_HOOKS.arena = finishBout;

/** If the year turns mid-fight or mid-campaign, play it out on the safest choices. */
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
export function romeYear(s: GameState): string[] {
  const p = player(s);
  if (!p.alive) return [];
  const r = RS(s);
  const rng = R(s);
  if (s.shift) autoShift(s);
  if (!p.alive) return r.news;
  // unplayed campaigns and fights happen anyway
  if (r.legion) { const w = warFor(s, r.legion.province); if (w && !useCount(s, 'r_campaign') && rng.chance(0.7)) { startLegionCampaign(s, p); autoShift(s); if (!p.alive) return r.news; } }
  if (r.ludus) for (let i = useCount(s, 'r_fight'); i < 2 && p.alive && r.ludus; i++) { startBout(s, p); autoShift(s); }
  if (!p.alive) return r.news;
  const accounts = yearMoney(s, p);
  snapshot(s, s.year % 10 === 9 ? 'decade' : 'year', `New year ${yearLabel(s.year + 1)}`);
  s.prevUse = s.yearUse;
  s.yearUse = {};
  s.year += 1;
  s.journal.push({ year: s.year, age: ageOf(s, p), lines: [] });
  r.news = accounts ? [accounts] : [];
  if (r.history === 'alternate') rollAltYear(s);
  people(s, p);
  if (!p.alive) return r.news;
  chronicle(s, p);
  if (!p.alive) return r.news;
  cityEvents(s, p);
  if (!p.alive) return r.news;
  legionYear(s, p);
  ludusYear(s, p);
  if (r.office && r.office.y < s.year) { const o = ANY_OFFICE[r.office.id]!; log(s, `My year as ${o.name.toLowerCase()} ended.`, 'neutral'); delete r.office; p.trade = 'Senator'; }
  if (p.flags.extorted === s.year - 1) extortionTrial(s, p);
  treason(s, p);
  if (!p.alive) return r.news;
  milestones(s, p);
  capDignitas(s);
  rollEraEvents(s);
  checkAchievements(s);
  return r.news;
}

function news(s: GameState, t: string, tone: 'good' | 'bad' | 'neutral' | 'big' = 'neutral'): void { log(s, t, tone); RS(s).news.push(t); }

function yearMoney(s: GameState, p: Person): string {
  const r = RS(s);
  const age = ageOf(s, p);
  let income = 0;
  let summary = '';
  const notes: string[] = [];
  if (r.trade && !r.legion && !r.ludus && age >= 12) {
    const t = TRADE_BY_ID[r.trade.id]!;
    const worked = useCount(s, 'r_work') > 0;
    const statV = t.stat === 'smarts' ? p.stats.smarts : t.stat === 'looks' ? p.stats.looks : t.stat === 'fitness' ? p.ext.fitness : p.ext.discipline;
    const apprentice = age < 16 ? 0.35 : 1;
    income += Math.round(HS(t.pay) * (0.45 + r.trade.skill / 90) * (0.85 + statV / 330) * (worked ? 1.2 : 1) * (r.trade.shop ? 1.7 : 1) * apprentice);
    r.trade.skill = clamp(r.trade.skill + (worked ? 4 : 2.5));
    if (r.trade.shop && R(s).chance(0.08)) { const loss = HS(R(s).int(1500, 5000)); income -= loss; notes.push(`A bad year for the shop cost ${money(s, loss)}.`); }
  }
  if (r.legion) income += Math.round(legionPay(s, r.legion.rank) * 2 / 3); // a third went on food, kit and the burial club
  if (r.estate > 0) income += Math.round(r.estate * 0.05);
  if (p.flags.sportula === s.year) income += HS(600);
  if (income > 0) pay(s, p, income, 'Income', `Earnings for ${yearLabel(s.year)}`);
  // costs of living
  if (!supported(s, p)) {
    const hh = household(s, p);
    const famine = r.history === 'historical' && ROME_CHRONICLE.some((c) => c.y === s.year && c.fx === 'famine');
    let food = hh.reduce((t, h) => t + (ageOf(s, h) >= 16 ? HS(450) : HS(200)), 0) * (famine ? 1.6 : 1);
    if (r.dole && s.year >= -122) food -= s.year >= -57 ? HS(180) : HS(90);
    if (r.legion || r.ludus) food = hh.length > 1 ? food - HS(450) : 0; // the army or the school feeds you
    const rent = r.home === 'barracks' || r.home === 'ludus' ? 0 : HS(HOMES.find((h) => h.id === r.home)!.rent);
    const costs = Math.max(0, Math.round(food)) + rent + hh.length * HS(100);
    pay(s, p, -costs, 'Living', `Rent, food and clothes for ${yearLabel(s.year)}`);
    summary = (`${yearLabel(s.year)} in money: ${income > 0 ? `${money(s, income)} came in` : 'nothing came in'}; rent, bread and clothes cost ${money(s, costs)}.`);
  }
  // debt: the moneylenders charge 12%
  if (r.debt > 0) r.debt = Math.round(r.debt * 1.12);
  if (p.cash < 0) { r.debt += -p.cash; p.cash = 0; notes.push('You had to borrow from a moneylender to get through the year.'); }
  if (r.debt > HS(20000) && r.estate > 0) { const take = Math.min(r.estate, r.debt); r.estate -= take; r.debt -= take; notes.push(`Your creditors seized ${money(s, take)} of land.`); }
  if (r.debt > HS(15000) && r.trade?.shop) { r.trade.shop = false; r.debt = Math.max(0, r.debt - HS(5000)); notes.push('Your creditors took the shop.'); }
  for (const n of notes) log(s, n, 'bad');
  return [summary, ...notes].filter(Boolean).join(' ');
}

function people(s: GameState, p: Person): void {
  const r = RS(s);
  const rng = R(s);
  const plague = (r.plague ?? 0) > 0 ? 2.5 : 1;
  for (const o of Object.values(s.people)) {
    if (!o.alive || o.id === p.id || o.country !== ROME_C) continue;
    const a = ageOf(s, o);
    const q = (a < 1 ? 0.18 : a < 5 ? 0.04 : a < 15 ? 0.008 : 0.012 * Math.exp(0.055 * (a - 20))) * plague;
    const fam = p.rels[o.id] && ['parent', 'child', 'spouse', 'sibling'].includes(p.rels[o.id]!.kind);
    if (rng.chance(Math.min(0.6, q)) && !(fam && cheatOn(s, 'protectFamily'))) {
      o.alive = false; o.deathYear = s.year;
      o.deathCause = plague > 1 && rng.chance(0.5) ? 'The pestilence' : a < 5 ? 'A childhood fever' : a > 60 ? 'Old age' : rng.pick(['The Roman fever', 'A fever', 'An accident', 'Childbirth', 'A wasting sickness']);
      if (o.deathCause === 'Childbirth' && o.gender !== 'female') o.deathCause = 'A fever';
      if (p.rels[o.id]) news(s, `${fullName(o)} died (${o.deathCause.toLowerCase()}).`, fam ? 'bad' : 'neutral');
      if (fam) stat(p, 'happiness', -12);
      if (o.id === r.patron) { const heir = o.children.map((id) => person(s, id)).find((x) => x?.alive && x.gender === 'male'); if (heir) { r.patron = heir.id; relate(s, p, heir, 'boss', 'coworker', 40, 35); } else delete r.patron; }
      // a father’s estate passes to his children
      if (fam && p.parents.includes(o.id) && o.cash > 0) { pay(s, p, o.cash, 'Inheritance', `From ${fullName(o)}`); o.cash = 0; }
      continue;
    }
  }
  // births in the player’s marriage
  const sp = person(s, p.spouseId);
  const mother = p.gender === 'female' ? p : sp?.gender === 'female' ? sp : undefined;
  const father = mother === p ? sp : p;
  if (sp?.alive && mother && father && ageOf(s, mother) >= 15 && ageOf(s, mother) <= 42 && rng.chance(0.32)) {
    const kid = birth(s, { birthYear: s.year, parents: [father, mother], family: familyOf(father) });
    kid.sig = true; kid.trade = 'Child'; kid.flags.keep = 1;
    relate(s, p, kid, 'child', 'parent', 90, 90);
    relate(s, sp, kid, 'child', 'parent', 90, 90);
    news(s, `${kid.first} was born. On the ninth day we gave ${kid.gender === 'male' ? 'him' : 'her'} a name and a bulla to wear.`, 'big');
    if (mother === p && rng.chance(survivesAll(s, p) ? 0 : 0.015)) { playerDies(s, 'Childbirth'); return; }
  }
  // the player
  const age = ageOf(s, p);
  applyYearCheats(s, p);
  const target = 86 - Math.max(0, age - 25) * 0.9;
  stat(p, 'health', (target - p.stats.health) * 0.25);
  if (age > 30) stat(p, 'looks', -rng.float(0, 1.2));
  if (rng.chance(0.1)) { stat(p, 'health', -12); news(s, 'The Roman fever came with the late summer: days of burning and shaking. You lived through it.', 'bad'); }
  const q = (age < 1 ? 0.1 : age < 5 ? 0.025 : age < 15 ? 0.006 : 0.01 * Math.exp(0.055 * (age - 20))) * clamp(Math.exp((60 - p.stats.health) / 25), 0.4, 6) * plague;
  if (!survivesAll(s, p) && (p.stats.health <= 0 || rng.chance(Math.min(0.6, q)))) {
    const cause = plague > 1 && rng.chance(0.6) ? 'The pestilence' : age > 60 ? 'Old age' : rng.pick(['The Roman fever', 'A fever', 'A wasting sickness', 'An infected wound']);
    playerDies(s, cause);
    return;
  }
  if (survivesAll(s, p) && p.stats.health <= 0) p.stats.health = 1;
  if (r.plague) r.plague -= 1;
}

function chronicle(s: GameState, p: Person): void {
  const r = RS(s);
  if (r.history !== 'historical') return;
  const rng = R(s);
  for (const c of ROME_CHRONICLE) {
    if (c.y !== s.year || r.seen.includes(c.id)) continue;
    r.seen.push(c.id);
    news(s, c.text, c.tone);
    switch (c.fx) {
      case 'fire':
        if (r.home !== 'barracks' && r.home !== 'ludus' && rng.chance(r.home === 'domus' ? 0.3 : 0.65)) {
          const lost = Math.round(p.cash * 0.4 / 4) * 4;
          if (lost) pay(s, p, -lost, 'Disaster', 'Lost in the Great Fire');
          stat(p, 'happiness', -12);
          if (r.home === 'domus') r.estate = Math.round(r.estate * 0.9);
          else r.home = 'garret';
          if (rng.chance(0.15)) stat(p, 'health', -15);
          news(s, `Our ${r.home === 'domus' ? 'house' : 'building'} burned in the fire. We lost ${money(s, lost)} and nearly everything we owned.`, 'bad');
        }
        break;
      case 'civilwar': if (rng.chance(0.12)) { stat(p, 'health', -12); news(s, isRepublic(s.year) ? 'You were caught up in the fighting in the streets.' : 'You were caught in the street fighting when Vespasian’s troops stormed the city.', 'bad'); } break;
      case 'plague': r.plague = 3; break;
      case 'games': stat(p, 'happiness', 5); break;
      case 'congiarium': if (r.dole || (p.gender === 'male' && ageOf(s, p) >= 14 && r.cls !== 'senatorial')) { pay(s, p, HS(400), 'Gifts', rulerIn(s.year).emperor ? 'The emperor’s gift (congiarium)' : `${rulerIn(s.year).name.split(',')[0]}’s gift to the people`); } break;
      default: break;
    }
  }
}

function rollAltYear(s: GameState): void {
  const r = RS(s);
  const rng = R(s);
  r.altWars ??= {};
  const fronts = s.year < 0 ? ['Gallia', 'Hispania', 'Asia', 'Africa', 'Macedonia', 'Syria', 'Italia'] : ['Britannia', 'Germania', 'Moesia', 'Syria'];
  if (rng.chance(0.35)) r.altWars[s.year] = `${rng.pick(fronts)}:${rng.pick(ALT_WAR_CARDS)}`;
  if (rng.chance(0.03)) { r.plague = 2; news(s, 'A pestilence has come to the city.', 'bad'); }
  for (const k of Object.keys(r.altWars)) if (Number(k) < s.year - 3) delete r.altWars[Number(k)];
}

function cityEvents(s: GameState, p: Person): void {
  const r = RS(s);
  const rng = R(s);
  const home = HOMES.find((h) => h.id === r.home);
  if (home && rng.chance(home.fire)) {
    const lost = Math.round(p.cash * 0.25 / 4) * 4;
    if (lost) pay(s, p, -lost, 'Disaster', 'Lost in a fire');
    news(s, `A fire started in a bakery on the ground floor and ran up the building. We got out${lost ? `, but ${money(s, lost)} burned with our things` : ''}.`, 'bad');
    if (rng.chance(0.2)) stat(p, 'health', -10);
  } else if (home && rng.chance(home.collapse)) {
    stat(p, 'health', -rng.int(8, 25));
    news(s, 'With a groan and a roar the tenement next door collapsed into ours. You were pulled from the rubble.', 'bad');
  }
  if (p.cash > HS(400) && rng.chance(0.04)) { const lost = Math.round(p.cash * 0.15 / 4) * 4; pay(s, p, -lost, 'Crime', 'Robbed in the street'); news(s, `Footpads caught you in a dark alley on the way home and took ${money(s, lost)}.`, 'bad'); }
  if (rng.chance(0.025)) { const g = HS(rng.int(1000, r.cls === 'senatorial' ? 200000 : 20000)); pay(s, p, g, 'Inheritance', 'A legacy'); news(s, `An old friend of the family remembered you in his will: ${money(s, g)}.`, 'good'); }
  const patron = person(s, r.patron);
  if (patron?.alive && (p.rels[patron.id]?.aff ?? 0) > 70 && rng.chance(0.15)) { const g = HS(rng.int(200, 1500)); pay(s, p, g, 'Gifts', 'A gift from your patron'); news(s, `${patron.first} sent a gift for the Saturnalia: ${money(s, g)}.`, 'good'); }
}

function legionYear(s: GameState, p: Person): void {
  const r = RS(s);
  const lg = r.legion;
  if (!lg) return;
  const rng = R(s);
  lg.years += 1;
  if (rng.chance(0.06)) { stat(p, 'health', -rng.int(5, 15)); news(s, 'An injury in training put you in the fortress hospital for a month.', 'bad'); }
  if (lg.rank === 0 && lg.years >= 3 && rng.chance(0.3)) { lg.rank = 1; news(s, 'You were made an immunis — a specialist, excused the worst fatigues.', 'good'); }
  else if (lg.rank === 1 && lg.years >= 8 && rng.chance(0.15 + lg.decorations.length * 0.05)) { lg.rank = 2; news(s, 'You were promoted optio, the centurion’s second-in-command.', 'good'); }
  else if (lg.rank === 2 && lg.years >= 12 && p.stats.smarts >= 45 && rng.chance(0.08 + lg.decorations.length * 0.04)) { lg.rank = 3; news(s, 'You were promoted CENTURION — a vine stick, a transverse crest and fifteen times the pay.', 'big'); }
  else if (lg.rank === 3 && lg.years >= 20 && rng.chance(0.06)) { lg.rank = 4; news(s, 'You became primus pilus, the senior centurion of the legion — and will retire an equestrian.', 'big'); }
  p.trade = `${cap(RANKS[lg.rank]!)}, ${lg.legion}`;
  if (lg.years >= 25 || (p.stats.health < 25 && lg.years >= 5)) {
    const praemia = HS(lg.rank >= 4 ? 600000 : lg.rank >= 3 ? 60000 : 12000);
    pay(s, p, praemia, 'War', 'Discharge bonus (praemia)');
    r.veteran = { y: s.year, legion: lg.legion, praemia };
    p.flags.legionVet = 1;
    if (lg.rank >= 4) r.cls = 'equestrian';
    r.dignitas = clamp(r.dignitas + 10 + lg.rank * 5);
    delete r.legion;
    r.home = 'flat';
    p.trade = 'Veteran';
    news(s, `After ${lg.years} years I received my honourable discharge from ${lg.legion}, a bronze diploma, and ${money(s, praemia)}.`, 'big');
    addFact(s, p.id, 'army', `retired as a veteran of ${lg.legion}`, true, [], 5);
  }
}

function ludusYear(s: GameState, p: Person): void {
  const r = RS(s);
  const lu = r.ludus;
  if (!lu) return;
  if (s.year - lu.since >= lu.term) {
    const freed = lu.wins >= 5 && R(s).chance(0.6);
    if (freed) { r.rudis = s.year; p.flags.rudis = 1; }
    delete r.ludus;
    r.home = 'garret';
    p.trade = freed ? 'Retired gladiator' : 'Former gladiator';
    news(s, freed ? `My contract with the gladiators is over. I was given the wooden sword, the rudis — a free man, and a famous one.` : 'My three years at the gladiator school are over. I walked out with my life.', 'big');
  }
}

function extortionTrial(s: GameState, p: Person): void {
  const r = RS(s);
  const rng = R(s);
  if (!rng.chance(0.35)) return;
  if (rng.chance(clamp(0.6 - r.favour / 200, 0.15, 0.7))) {
    const fine = Math.min(p.cash + r.estate, HS(500000));
    const fromCash = Math.min(p.cash, fine);
    pay(s, p, -fromCash, 'Office', 'Restitution to the provincials');
    r.estate = Math.max(0, r.estate - (fine - fromCash));
    r.dignitas = clamp(r.dignitas - 25);
    news(s, `The provincials prosecuted me for extortion before the Senate, and won. I had to repay ${money(s, fine)}.`, 'bad');
  } else news(s, 'The provincials’ envoys accused me of extortion. My friends in the Senate saw to it that nothing came of it.', 'neutral');
}

function treason(s: GameState, p: Person): void {
  const r = RS(s);
  if (r.cls !== 'senatorial' && r.cls !== 'equestrian' && r.dignitas < 60) return;
  const rng = R(s);
  const purge = r.history === 'historical' && ROME_CHRONICLE.some((c) => c.y === s.year && c.fx === 'purge');
  const base = (r.history === 'historical' ? terrorYear(s.year) : rng.chance(0.15)) ? 0.03 : 0.004;
  const chance = base * (purge ? 3 : 1) * (r.favour < 40 ? 1.6 : r.favour > 70 ? 0.5 : 1) * (r.cls === 'senatorial' ? 1.5 : 1);
  if (!rng.chance(chance)) return;
  const rep = isRepublic(s.year);
  news(s, rep ? (terrorYear(s.year) ? 'My name is on the proscription list posted in the Forum. Anyone who kills me will be paid, and my property will be sold.' : 'My political enemies have brought me to trial on a trumped-up charge.') : `An informer has accused me of treason (maiestas) against ${rulerIn(s.year).name}.`, 'big');
  const roll = rng.float(0, 1) - (r.favour - 50) / 200;
  if (roll < 0.45) { r.favour = clamp(r.favour - 10); news(s, rep ? (terrorYear(s.year) ? 'A friend with influence had my name struck off the list. I have never been so frightened.' : 'The jury acquitted me.') : 'The charge collapsed. The informer’s evidence was too thin even for this emperor.', 'good'); return; }
  if (roll < 0.8 || survivesAll(s, p)) {
    const keep = Math.round(r.estate / 3);
    r.estate = keep;
    pay(s, p, -Math.round(p.cash * 2 / 3 / 4) * 4, 'Disaster', 'Confiscated by the treasury');
    r.dignitas = clamp(r.dignitas - 30);
    r.favour = 0;
    news(s, 'Condemned. Two-thirds of my property went to the treasury, and I was exiled to an island for years before I was allowed home.', 'bad');
    return;
  }
  playerDies(s, rep ? (terrorYear(s.year) ? 'Killed in the proscriptions' : 'Condemned, and dead in exile') : `Ordered to take ${p.gender === 'female' ? 'her' : 'his'} own life by the emperor`);
}

function milestones(s: GameState, p: Person): void {
  const r = RS(s);
  const age = ageOf(s, p);
  if (age === 15 && p.gender === 'male') news(s, 'At the Liberalia I took off the bulla and the boy’s toga, and put on the plain white toga of a man.', 'big');
  if (age === 7) p.trade = 'At school';
  if (age === 16 && !r.trade && r.cls !== 'equestrian' && r.cls !== 'senatorial' && p.trade === 'At school') p.trade = 'Without a trade';
  if (age === 16 && (r.cls === 'equestrian' || r.cls === 'senatorial')) p.trade = p.gender === 'female' ? 'Lady of the household' : 'Young gentleman';
  // the household’s money becomes yours when you come of age, if your father is gone
  if (age === 16 && !p.parents.some((id) => person(s, id)?.alive) && r.estate === 0 && r.cls !== 'plebs') r.estate = 0;
}

/** Summary for the Forum screen. */
export function romeView(s: GameState) {
  const r = RS(s);
  const p = player(s);
  return {
    year: yearLabel(s.year),
    emperor: rulerIn(s.year).name,
    republic: isRepublic(s.year),
    cls: CLASS_NAME[r.cls],
    home: homeOf(s),
    worth: p.cash + r.estate - r.debt,
    estate: r.estate,
    debt: r.debt,
    dignitas: Math.round(r.dignitas),
    favour: Math.round(r.favour),
    news: r.news,
    legion: r.legion,
    ludus: r.ludus,
    veteran: r.veteran,
    trade: r.trade ? { ...r.trade, name: TRADE_BY_ID[r.trade.id]!.name } : undefined,
    offices: r.offices.map((o) => `${ANY_OFFICE[o.id]!.name} (${yearLabel(o.y)})`),
    patron: person(s, r.patron),
    war: r.legion ? warFor(s, r.legion.province) : undefined,
  };
}

/** Continue as an heir: the new head of the family takes over the house. */
export function romeHeir(s: GameState, h: Person): void {
  const r = RS(s);
  delete r.legion; delete r.ludus; delete r.office; delete r.trade;
  r.offices = []; // offices belong to the man who held them, not to his heir
  r.home = r.cls === 'equestrian' || r.cls === 'senatorial' ? 'domus' : r.home === 'barracks' || r.home === 'ludus' ? 'garret' : r.home;
  r.dole = false;
  h.trade = ageOf(s, h) < 7 ? 'Child' : ageOf(s, h) < 16 ? 'At school' : 'Citizen';
}
ERA_HOOKS.romeHeir = romeHeir;
