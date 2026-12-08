// Classical Athens: a life from 480 BC, lived a year at a time. Earn a living
// at a trade or from your land; as a citizen man, sit in the Assembly, serve on
// juries and the Council when the lot falls on you, stand for general — and
// risk ostracism. Row or stand in the phalanx when the city goes to war (played
// as situations). Festivals, the theatre, the Olympic Games, philosophy in the
// agora and the oracle at Delphi. Women and metics live by the city’s rules of
// the time, which the game states plainly. Deterministic: R(s) only.
import type { GameState, Person, Gender, ActiveShift } from '../types.js';
import type { GreekState } from './gtypes.js';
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
  DR, TALENT, GREEK_START, ATHENS_C, bcLabel, olympicYear, greatPanathenaia, GREEK_CLASS_NAME, leaderIn, ostracismYear, oligarchy,
  GREEK_CHRONICLE, warIn, GREEK_TRADES, GREEK_TRADE_BY_ID, DEMES, METIC_HOMES, FIELD_YIELD, FIELD_PRICE, PANOPLY, METIC_TAX, ORACLES,
  type GreekClass, type GreekWar,
} from '../../content/greek.js';

export function GS(s: GameState): GreekState { if (!s.greek) throw new Error('Not an Athenian game'); return s.greek; }
export const isGreek = (s: GameState) => s.era === 'greek' && !!s.greek;
export const yearLabel = bcLabel;
const citizen = (s: GameState) => GS(s).cls !== 'metic';
const man = (p: Person) => p.gender === 'male';
const citizenMan = (s: GameState, p: Person) => citizen(s) && man(p);

function birth(s: GameState, o: { birthYear: number; gender?: Gender; parents?: Person[]; deme: string; first?: string; last?: string }): Person {
  const x = makePerson(s, { birthYear: o.birthYear, country: ATHENS_C, city: o.deme, wealthClass: 1, ...(o.parents ? { parents: o.parents } : {}), ...(o.gender ? { gender: o.gender } : {}), ...(o.first ? { first: o.first } : {}) });
  x.last = o.last ?? `of ${o.deme}`;
  if (o.first) x.first = o.first;
  return x;
}

// ------------------------------------------------------------ a new life
export interface GreekStart { seed?: number; first?: string; gender?: Gender; cls?: GreekClass; start?: 'born' | 'youth' | 'adult'; history?: 'historical' | 'alternate' }
const START: Record<GreekClass, { land: number; cash: number; standing: number; trade?: string }> = {
  thete: { land: 0, cash: 30, standing: 15 },
  zeugite: { land: 8, cash: 150, standing: 30 },
  hippeus: { land: 25, cash: 2000, standing: 45 },
  penta: { land: 60, cash: 12000, standing: 60 },
  metic: { land: 0, cash: 400, standing: 20, trade: 'potter' },
};

export function newGreekGame(o: GreekStart = {}): GameState {
  const seed = (o.seed ?? Math.floor(Math.random() * 2 ** 31)) >>> 0;
  const s = emptyState(seed, GREEK_START);
  s.era = 'greek';
  const rng = R(s);
  const cls = o.cls ?? 'zeugite';
  const st = START[cls];
  const deme = cls === 'metic' ? 'Piraeus' : cls === 'thete' ? rng.pick(['Piraeus', 'Kollytos', 'Melite', 'Kerameikos']) : rng.pick(DEMES);
  const origin = cls === 'metic' ? rng.pick(METIC_HOMES) : undefined;
  const sur = origin ? `of ${origin}` : `of ${deme}`;
  const myAge = o.start === 'born' ? 0 : o.start === 'adult' ? 20 : 16;
  const father = birth(s, { birthYear: GREEK_START - myAge - rng.int(28, 38), gender: 'male', deme, last: sur });
  const mother = birth(s, { birthYear: GREEK_START - myAge - rng.int(18, 26), gender: 'female', deme, last: sur });
  relate(s, father, mother, 'spouse', 'spouse', rng.int(45, 80)); father.spouseId = mother.id; mother.spouseId = father.id;
  const me = birth(s, { birthYear: GREEK_START - myAge, parents: [father, mother], deme, last: sur, ...(o.gender ? { gender: o.gender } : {}), ...(o.first ? { first: o.first } : {}) });
  s.playerId = me.id; me.wasPlayer = true; me.sig = true;
  relate(s, me, father, 'parent', 'child', 70, 80);
  relate(s, me, mother, 'parent', 'child', 80, 85);
  for (let i = 0; i < rng.int(1, 3); i++) {
    const sb = birth(s, { birthYear: Math.max(mother.birthYear + 15, GREEK_START - rng.int(Math.max(0, myAge - 8), myAge + 8)), parents: [father, mother], deme, last: sur });
    if (ageOf(s, sb) < 0) continue;
    relate(s, me, sb, 'sibling', 'sibling', rng.int(45, 80)); sb.sig = true; sb.flags.keep = 1;
  }
  for (const x of [father, mother]) { x.sig = true; x.flags.keep = 1; }
  father.trade = cls === 'metic' ? 'Potter' : cls === 'thete' ? rng.pick(['Rower', 'Labourer', 'Fisherman']) : cls === 'penta' || cls === 'hippeus' ? 'Landowner' : 'Farmer';
  mother.trade = 'Mistress of the household';
  // a man of influence in the neighbourhood
  const great = birth(s, { birthYear: GREEK_START - rng.int(38, 55), gender: 'male', deme: rng.pick(DEMES), first: rng.pick(['Kallias', 'Hipponikos', 'Megakles', 'Kimon', 'Xanthippos', 'Aristides']) });
  great.trade = 'A rich and famous citizen'; great.sig = true; great.flags.keep = 1; great.cash = DR(30000);
  relate(s, me, great, 'boss', 'coworker', 40, 35);
  for (let i = 0; i < 5; i++) {
    const n = birth(s, { birthYear: GREEK_START - myAge - rng.int(-4, 10), deme });
    n.trade = ageOf(s, n) < 12 ? 'Child' : rng.pick(['Farmer', 'Potter', 'Rower', 'Shoemaker', 'Fisherman', 'Market seller']);
    n.sig = true; n.flags.keep = 1;
    if (myAge >= 6) relate(s, me, n, 'friend', 'friend', rng.int(35, 65));
  }
  s.greek = { cls, history: o.history ?? 'historical', deme, ...(origin ? { origin } : {}), land: st.land, standing: st.standing, poetry: 0, plays: [], study: 0, council: [], generalships: [], juries: 0, campaigns: 0, olympics: [], liturgies: 0, seen: [], news: [],
    ...(cls === 'zeugite' || cls === 'hippeus' || cls === 'penta' ? { panoply: true } : {}), ...(cls === 'hippeus' || cls === 'penta' ? { horse: true } : {}),
    ...(st.trade && myAge >= 16 ? { trade: { id: st.trade, skill: 30, since: GREEK_START } } : {}) };
  if (myAge >= 16) me.cash = DR(st.cash); else father.cash = DR(st.cash);
  me.trade = myAge < 7 ? 'Child' : myAge < 16 ? (man(me) ? 'At school' : 'At home') : cls === 'metic' ? 'Potter' : man(me) ? (st.land ? 'Farmer' : 'Labourer') : 'At home';
  log(s, `I was ${myAge ? `born ${myAge} years ago` : 'born'} ${origin ? `in Athens, to a family from ${origin}` : `in the deme of ${deme}`}, in the age of ${leaderIn(s.year)}. ${GREEK_CLASS_NAME[cls]}.`, 'big');
  if (myAge > 0) log(s, `It is ${yearLabel(s.year)}. I am ${fullName(me)}, ${myAge} years old.`, 'neutral');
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
function spend(s: GameState, p: Person, ob: number, what: string): void { const h = head(s, p); if (h === p) pay(s, p, -ob, 'Living', what); else h.cash -= ob; }
function purse(s: GameState, p: Person): number { return head(s, p).cash; }
function news(s: GameState, t: string, tone: 'good' | 'bad' | 'neutral' | 'big' = 'neutral'): void { log(s, t, tone); GS(s).news.push(t); }
export function warFor(s: GameState, y = s.year): GreekWar | undefined {
  const g = GS(s);
  if (g.history === 'historical') return warIn(y);
  const c = g.altWar?.[y];
  if (!c) return undefined;
  const [sea, where] = c.split(':');
  return { id: `alt${y}`, from: y, to: y, sea: sea === 'sea', name: `War with ${where}`, where: where!, card: sea === 'sea' ? 'altsea' : 'altland', won: true };
}
/** How a man of this class serves when the city goes to war. */
export function warRole(s: GameState, p: Person, w: GreekWar): 'hoplite' | 'rower' | 'cavalry' | 'trierarch' {
  const g = GS(s);
  if (g.cls === 'penta' && w.sea) return 'trierarch';
  if ((g.cls === 'hippeus' || g.cls === 'penta') && g.horse && !w.sea) return 'cavalry';
  if (g.panoply && !w.sea) return 'hoplite';
  return 'rower';
}

// ------------------------------------------------------------ actions
export interface GreekAction { id: string; label: string; group: string; locked?: string; hint?: string }

export function greekActions(s: GameState, p: Person): GreekAction[] {
  const out: GreekAction[] = [];
  const add = (id: string, label: string, group: string, locked?: string, hint?: string) => out.push({ id, label, group, ...(locked ? { locked } : {}), ...(hint ? { hint } : {}) });
  if (!p.alive) return out;
  const g = GS(s);
  const age = ageOf(s, p);
  if (s.shift?.kind === 'phalanx' || s.shift?.kind === 'polis') { add('g_continue', s.shift.kind === 'phalanx' ? 'Back to the campaign' : 'Carry on', 'Now'); return out; }
  const once = (k: string, n = 1) => (useCount(s, k) >= n ? 'Done this year.' : undefined);
  const cash = purse(s, p);
  const away = g.exile && g.exile.until >= s.year ? `You are in exile in ${g.exile.where} until ${yearLabel(g.exile.until)}.` : undefined;
  const noPolis = !citizen(s) ? 'Only citizens took part — metics could not vote, speak or sit on juries.' : !man(p) ? 'Only citizen men took part in the Assembly, the juries and the Council.' : undefined;
  const W = 'Work';
  if (age < 7) add('g_play', 'Play knucklebones in the street', W, once('g_play', 2));
  else if (age < 14) {
    if (man(p)) add('g_school', 'Go to the schoolmaster: letters, Homer and the lyre', W, once('g_school') ?? (purse(s, p) < DR(10) ? 'The fees are 10 drachmas.' : undefined));
    else add('g_spin', 'Learn to spin and weave at home', W, once('g_spin'));
    add('g_palaestra', man(p) ? 'Wrestle at the palaestra' : 'Run races with the other girls at the festival', W, once('g_palaestra'));
  } else {
    if (g.trade) {
      const t = GREEK_TRADE_BY_ID[g.trade.id]!;
      add('g_work', `Work hard as a ${t.name.toLowerCase()} this year (skill ${Math.round(g.trade.skill)})`, W, away ?? once('g_work'), 'More money and skill, at a cost to your health.');
      if (!g.trade.shop && g.trade.skill >= 40) add('g_shop', `Open your own workshop (${money(s, DR(500))})`, W, cash < DR(500) ? `You need ${money(s, DR(500))}.` : undefined, 'Hire a few hands; earn more.');
      add('g_quit', 'Give up your trade', W);
    } else {
      for (const t of GREEK_TRADES) {
        const lock = t.who === 'men' && !man(p) ? 'Men’s work in Athens.' : t.who === 'women' && man(p) ? 'Women’s work in Athens.' : t.min && p.stats.smarts < t.min ? `Needs smarts ${t.min}.` : g.cls === 'penta' && t.id !== 'merchant' && t.id !== 'sculptor' ? 'Beneath your family — you live from your land.' : undefined;
        add(`g_trade:${t.id}`, `Learn a trade: ${t.name.toLowerCase()}`, 'Choose a trade', lock, t.desc);
      }
    }
    if (g.land > 0 && citizen(s)) add('g_farm', 'Work your land yourself this year', W, away ?? once('g_farm'), 'Olives, grain and vines: more from the land if you sweat for it.');
    if (citizen(s) && age >= 18) add('g_buyland', `Buy a field (${money(s, DR(FIELD_PRICE))})`, W, cash < DR(FIELD_PRICE) ? `You need ${money(s, DR(FIELD_PRICE))}.` : undefined, `About ${FIELD_YIELD} drachmas a year.`);
    if (!citizen(s)) add('g_buyland', 'Buy farmland', W, 'Only citizens can own land in Attica.');
    if (g.land > 0) add('g_sellland', `Sell a field (${money(s, DR(FIELD_PRICE))})`, W);
    if (age >= 18 && cash >= DR(600)) add('g_seaLoan', `Lend ${money(s, DR(500))} on a grain ship (sea loan)`, W, once('g_seaLoan'), 'About 25% back if the ship comes home — nothing if it sinks.');
  }
  // --- the polis
  const P = 'The polis';
  if (age >= 18) {
    add('g_assembly', 'Attend the Assembly on the Pnyx', P, noPolis ?? away ?? (oligarchy(s.year) ? 'There is no Assembly under the oligarchs.' : once('g_assembly')), s.year >= -395 ? 'Three obols for coming.' : 'Vote on war, peace, taxes and everything else.');
    add('g_speak', 'Speak in the Assembly', P, noPolis ?? away ?? (oligarchy(s.year) ? 'There is no Assembly under the oligarchs.' : age < 20 ? 'Wait until you are twenty.' : once('g_speak')), 'Win them over and your standing rises. Fail and they shout you down.');
  }
  if (age >= 30) {
    add('g_lot_council', 'Put your name forward for the Council of 500', P, noPolis ?? away ?? (oligarchy(s.year) ? 'Not under the oligarchs.' : g.council.length >= 2 ? 'No one may serve on the Council more than twice.' : g.council.includes(s.year) ? 'You are serving this year.' : once('g_lot_council')), 'Chosen by lot: a year running the city’s business, five obols a day.');
    add('g_jury', 'Volunteer for jury service', P, noPolis ?? away ?? (oligarchy(s.year) ? 'Not under the oligarchs.' : once('g_jury')), `Juries of hundreds, chosen by lot each morning. ${s.year >= -424 ? 'Three' : 'Two'} obols a day.`);
    add('g_general', 'Stand for election as one of the ten generals', P, noPolis ?? away ?? (oligarchy(s.year) ? 'Not under the oligarchs.' : g.standing < 50 && g.cls !== 'penta' && g.cls !== 'hippeus' ? 'You need more standing (50) or a great family.' : g.generalships.includes(s.year) ? 'You are a general this year.' : once('g_general')), 'Generals command in war — and answer for defeats.');
  }
  if ((g.cls === 'penta' || g.cls === 'hippeus') && age >= 25 && man(p)) add('g_choregia', `Pay for a chorus at the Dionysia (${money(s, DR(1500))})`, P, away ?? once('g_choregia') ?? (cash < DR(1500) ? `You need ${money(s, DR(1500))}.` : undefined), 'A liturgy: the rich pay for the city’s festivals, and win honour by it.');
  // --- war
  const Wr = 'War';
  const w = warFor(s);
  if (age >= 16 && (citizen(s) || man(p))) {
    if (!g.panoply && g.cls !== 'thete') add('g_panoply', `Buy a hoplite’s armour: helmet, shield, spear (${money(s, DR(PANOPLY))})`, Wr, cash < DR(PANOPLY) ? `You need ${money(s, DR(PANOPLY))}.` : undefined);
    if ((g.cls === 'hippeus' || g.cls === 'penta') && !g.horse) add('g_horse', `Buy a horse for the cavalry (${money(s, DR(500))})`, Wr, cash < DR(500) ? `You need ${money(s, DR(500))}.` : undefined);
  }
  if (w && man(p) && age >= 18 && age <= 59) add('g_campaign', `Answer the call-up: ${w.name}`, Wr, away ?? (useCount(s, 'g_campaign') ? 'You have served this year.' : undefined), w.sea ? 'The fleet sails. Every trireme needs 170 rowers.' : 'The hoplites march.');
  else if (age >= 18 && age <= 59 && man(p)) add('g_drill', 'Drill with the other hoplites of your tribe', Wr, once('g_drill'));
  // --- the gods, the games and the mind
  const G = 'The gods & the games';
  add('g_temple', 'Sacrifice at the altar of Athena', G, once('g_temple'));
  if (age >= 14) add('g_theatre', 'Go to the theatre at the Dionysia', G, away ?? once('g_theatre'), 'Three tragedies and a satyr play in a day, comedies the next.');
  if (age >= 18 && !g.mysteries) add('g_mysteries', 'Be initiated into the Mysteries at Eleusis', G, away ?? (cash < DR(15) ? 'The initiation costs 15 drachmas.' : undefined), 'Men and women, citizens, metics and slaves alike. What happens there is secret.');
  if (age >= 16) add('g_delphi', `Consult the oracle at Delphi (${money(s, DR(50))})`, G, once('g_delphi') ?? ((p.flags.delphi ?? -9999) > s.year - 5 ? 'Once every few years is enough.' : cash < DR(50) ? `You need ${money(s, DR(50))}.` : undefined));
  if (age >= 14) add('g_gymnasium', man(p) ? 'Exercise at the gymnasium' : 'Walk out to the shrines in the hills', G, once('g_gymnasium'));
  if (age >= 14) {
    if (s.year >= -440 && s.year <= -399 && man(p)) add('g_socrates', 'Listen to Socrates arguing in the agora', G, away ?? once('g_socrates'), 'He asks questions until you realise you know nothing.');
    if (cash >= DR(1000) && s.year >= -450) add('g_sophist', `Pay a sophist to teach you rhetoric (${money(s, DR(1000))})`, G, away ?? once('g_sophist'), 'Protagoras charged a hundred minas. This one is cheaper.');
    if (s.year >= -386 && man(p)) add('g_academy', s.year >= -334 && useCount(s, 'lyceum') === 0 ? 'Study at Plato’s Academy (or Aristotle’s Lyceum)' : 'Study at Plato’s Academy', G, away ?? once('g_academy'));
  }
  if (age >= 16 && man(p)) add('g_write', 'Write a tragedy', G, once('g_write'), `Your skill: ${Math.round(g.poetry)}.`);
  if (age >= 18 && man(p) && g.poetry >= 30) add('g_dionysia', 'Ask the archon for a chorus at the Dionysia', G, away ?? once('g_dionysia'), 'Three poets are chosen each year to compete.');
  if (olympicYear(s.year) && age >= 16) {
    if (man(p)) for (const e of ['stadion', 'wrestling', 'pankration'] as const) add(`g_olympia:${e}`, `Compete at Olympia: ${e === 'stadion' ? 'the stadion sprint' : e}`, G, away ?? (useCount(s, 'g_olympia') ? 'Once per Games.' : p.ext.fitness < 60 ? 'You need to be in top condition (fitness 60).' : undefined));
    if (age >= 16 && age <= 25 && !man(p) && !p.spouseId) add('g_olympia:heraia', 'Run in the girls’ race at the Heraia at Olympia', G, away ?? (useCount(s, 'g_olympia') ? 'Once per Games.' : undefined));
    if (cash >= DR(3000)) add('g_olympia:chariot', `Enter a four-horse chariot at Olympia (${money(s, DR(3000))})`, G, useCount(s, 'g_olympia') ? 'Once per Games.' : undefined, 'Owners win, not drivers — women too: Kyniska of Sparta did.');
  }
  if (greatPanathenaia(s.year) && age >= 16 && man(p)) add('g_panathenaia', 'Compete in the games of the Great Panathenaia', G, away ?? once('g_panathenaia'), 'The prize: amphorae of olive oil from Athena’s sacred trees.');
  // --- home
  const H = 'Home & family';
  if (age >= 18) add('g_symposium', substancesOn(s) ? 'Hold a symposium for your friends' : 'Hold a dinner for your friends', H, !man(p) ? 'Symposia were for men (and the women hired to entertain them).' : once('g_symposium') ?? (cash < DR(30) ? 'It costs 30 drachmas.' : undefined), substancesOn(s) ? 'Wine mixed with water, songs and arguments until dawn.' : 'Food, songs and arguments until dawn.');
  if (age >= 18 && !man(p)) add('g_thesmophoria', 'Keep the Thesmophoria with the other women', H, once('g_thesmophoria'), 'Three days on the Pnyx, for Demeter — no men allowed.');
  if (age >= 18 && !p.spouseId) add('g_marry', 'Arrange a marriage', H, once('g_marry'), man(p) ? 'Your family finds a bride; her dowry comes with her.' : 'Your family finds a husband; your dowry goes with you.');
  add('g_tomb', 'Leave offerings at the family tombs in the Kerameikos', H, once('g_tomb'));
  return out;
}

export function greekAct(s: GameState, p: Person, id: string): string {
  const act = greekActions(s, p).find((a) => a.id === id);
  if (!act) return 'Not now.';
  if (act.locked) return act.locked;
  const g = GS(s);
  const rng = R(s);
  const [verb, arg] = id.split(':');
  switch (verb) {
    case 'g_continue': return 'CONTINUE';
    case 'g_play': use(s, 'g_play'); stat(p, 'happiness', 3); return rng.pick(['Knucklebones in the dust; you won the whole bag.', 'You chased a goose through the agora until a man threw a sandal at you.', 'A game of blind man’s buff by the fountain house.']);
    case 'g_school': use(s, 'g_school'); spend(s, p, DR(10), 'School fees'); stat(p, 'smarts', 3); return 'Letters on a wax tablet, a hundred lines of Homer, and the lyre — with a slave to walk you there and back.';
    case 'g_spin': use(s, 'g_spin'); ext(p, 'discipline', 2); return 'The distaff and spindle, then the loom. A good weaver is admired in every house.';
    case 'g_palaestra': use(s, 'g_palaestra'); ext(p, 'fitness', 3); return man(p) ? 'Oiled, dusted and thrown on your back twenty times. Your trainer says you are getting better.' : 'You won the race to the shrine.';
    case 'g_trade': {
      const t = GREEK_TRADE_BY_ID[arg!]!;
      g.trade = { id: t.id, skill: 15, since: s.year };
      p.trade = t.name;
      return `You were taken on as an apprentice ${t.name.toLowerCase()}.`;
    }
    case 'g_work': {
      use(s, 'g_work');
      const t = GREEK_TRADE_BY_ID[g.trade!.id]!;
      g.trade!.skill = Math.min(100, g.trade!.skill + rng.int(3, 7));
      stat(p, 'health', -2); ext(p, 'stress', 4);
      p.flags.worked = s.year;
      return rng.pick([`Long days at the ${t.name.toLowerCase()}’s work. Your hands are getting surer.`, 'A big order, finished on time. People are starting to ask for you by name.', 'Up before the cock crows, home after dark.']);
    }
    case 'g_shop': spend(s, p, DR(500), 'A workshop'); g.trade!.shop = true; return 'Your own workshop, with two hired hands and a sign over the door.';
    case 'g_quit': delete g.trade; p.trade = 'Without a trade'; return 'You gave up your trade.';
    case 'g_farm': use(s, 'g_farm'); ext(p, 'fitness', 2); stat(p, 'health', -1); return 'Pruning the olives, ploughing behind the oxen, and the vintage in the autumn heat.';
    case 'g_buyland': spend(s, p, DR(FIELD_PRICE), 'A field'); g.land += 1; classCheck(s, p); return 'You bought a field with forty olive trees on it.';
    case 'g_sellland': g.land -= 1; pay(s, head(s, p), DR(FIELD_PRICE), 'Property', 'Sale of a field'); return 'You sold a field.';
    case 'g_seaLoan': use(s, 'g_seaLoan'); spend(s, p, DR(500), 'A sea loan'); g.seaLoan = DR(500); return 'The ship sails for the Black Sea with your money in her cargo. If she comes home, you will be paid with interest.';
    case 'g_assembly': {
      use(s, 'g_assembly');
      if (s.year >= -395) pay(s, p, 3, 'Work', 'Assembly pay');
      g.standing = clamp(g.standing + 1);
      return rng.pick(['Six thousand men on the Pnyx at dawn. You voted with your hand.', 'The herald asked “Who wishes to speak?” and twenty men did. You voted for the motion.', 'A long day on the hill. The vote went the way you wanted.']);
    }
    case 'g_speak': {
      use(s, 'g_speak');
      const chance = clamp(0.25 + (p.stats.smarts - 50) / 120 + g.study * 0.04 + (g.standing - 40) / 150 + (p.flags.rhetor ? 0.1 : 0), 0.08, 0.85);
      if (rng.chance(chance)) { g.standing = clamp(g.standing + 6); ext(p, 'fame', 3); stat(p, 'happiness', 4); return 'You spoke, they listened — and your motion passed. Men stopped you in the agora afterwards.'; }
      g.standing = clamp(g.standing - 3); stat(p, 'happiness', -4); return 'They shouted you down. The archers of the Scythian police led you off the platform.';
    }
    case 'g_lot_council': {
      use(s, 'g_lot_council');
      if (!rng.chance(0.3)) return 'The lot fell on other men of your deme this year.';
      g.council.push(s.year);
      g.standing = clamp(g.standing + 5);
      p.trade = 'Councillor';
      log(s, `The lot chose me for the Council of 500 for ${yearLabel(s.year)}.`, 'big');
      return 'The lot fell on you. For a year you sit in the Council house preparing the Assembly’s business — and for a day and a night you may even preside over Athens.';
    }
    case 'g_jury': return startPolis(s, p, 'jury');
    case 'g_general': {
      use(s, 'g_general');
      const chance = clamp(0.12 + (g.standing - 50) / 100 + (g.cls === 'penta' ? 0.15 : g.cls === 'hippeus' ? 0.08 : 0) + p.ext.fame / 300, 0.03, 0.75);
      if (!rng.chance(chance)) return 'The people elected others. Generals are chosen by vote, not by lot — and they wanted men they knew.';
      g.generalships.push(s.year);
      g.standing = clamp(g.standing + 8);
      p.flags.strategos = 1;
      log(s, `I was elected one of the ten generals for ${yearLabel(s.year)}.`, 'big');
      addFact(s, p.id, 'office', 'was elected general', true, [], 6);
      return 'Elected strategos! If there is war this year, you will command.';
    }
    case 'g_choregia': {
      use(s, 'g_choregia');
      spend(s, p, DR(1500), 'A chorus for the Dionysia (liturgy)');
      g.liturgies += 1;
      const won = rng.chance(0.33);
      g.standing = clamp(g.standing + (won ? 8 : 3));
      if (won) { ext(p, 'fame', 3); return 'Your chorus won! You set up a bronze tripod on the Street of Tripods for everyone to see.'; }
      return 'Your chorus was fine; the prize went to another. The city thanks you all the same.';
    }
    case 'g_panoply': spend(s, p, DR(PANOPLY), 'Hoplite armour'); g.panoply = true; return 'A bronze helmet, a round shield painted with your family’s sign, a spear and a sword. You will stand in the phalanx.';
    case 'g_horse': spend(s, p, DR(500), 'A cavalry horse'); g.horse = true; return 'A fine bay horse — and the cost of feeding him for ever.';
    case 'g_campaign': return startCampaign(s, p);
    case 'g_drill': use(s, 'g_drill'); ext(p, 'fitness', 2); p.skills.arms = Math.min(100, (p.skills.arms ?? 0) + 2); return 'Drill with spear and shield on the plain, until the line moves as one.';
    case 'g_temple': use(s, 'g_temple'); spend(s, p, 6, 'A sacrifice'); stat(p, 'happiness', 2); ext(p, 'karma', 1); return 'A cake and a little incense at the altar. The smoke went straight up — a good sign.';
    case 'g_theatre': use(s, 'g_theatre'); stat(p, 'happiness', 5); stat(p, 'smarts', 1); return rng.pick(['Seventeen thousand people on the slope of the Acropolis, weeping at the same moment.', 'The comedy mocked the most powerful man in Athens to his face. He laughed loudest.', 'A tragedy about a king who blinds himself. You did not sleep that night.']);
    case 'g_mysteries': spend(s, p, DR(15), 'Initiation at Eleusis'); g.mysteries = true; stat(p, 'happiness', 8); ext(p, 'karma', 3); p.flags.initiated = 1; return 'The procession along the Sacred Way, the fasting, the torches — and then the hall at Eleusis. You may never tell what you saw. You are not afraid of death any more.';
    case 'g_delphi': {
      use(s, 'g_delphi'); p.flags.delphi = s.year;
      spend(s, p, DR(50), 'The oracle at Delphi');
      const o = rng.pick(ORACLES);
      if (o.fx === 'good') stat(p, 'happiness', 4); else if (o.fx === 'bad') { spend(s, p, DR(20), 'A bull for the god'); ext(p, 'karma', 2); }
      return `Four days’ walk to Delphi, a goat sacrificed, a long queue. You asked: “${o.q}” The Pythia answered: ${o.a}`;
    }
    case 'g_gymnasium': use(s, 'g_gymnasium'); ext(p, 'fitness', 3); stat(p, 'health', 1); return man(p) ? 'Running, wrestling and the discus at the Academy gymnasium, then a long talk under the plane trees.' : 'A walk up Hymettos to the shrine, with the whole city below.';
    case 'g_socrates': use(s, 'g_socrates'); stat(p, 'smarts', 2); g.study += 1; return rng.pick(['He asked you what courage is. An hour later you could not say, and neither could the general he asked next.', 'A barefoot old man with a snub nose made a famous sophist look like a fool. The young men loved it.', '“The unexamined life is not worth living,” he said, and asked what you had examined lately.']);
    case 'g_sophist': use(s, 'g_sophist'); spend(s, p, DR(1000), 'Lessons from a sophist'); stat(p, 'smarts', 2); g.study += 2; p.flags.rhetor = 1; return 'How to make the weaker argument the stronger: a year of rhetoric. Your father says it is a scandal. You are sure you could beat him in court.';
    case 'g_academy': use(s, 'g_academy'); if (s.year >= -334) use(s, 'lyceum'); stat(p, 'smarts', 3); g.study += 1; return s.year >= -334 ? 'Geometry with the Platonists in the grove, or walking the covered paths of the Lyceum with Aristotle’s pupils — you tried both.' : 'Geometry, mathematics and the Forms. Over the door: “Let no one ignorant of geometry enter.”';
    case 'g_write': use(s, 'g_write'); g.poetry = Math.min(100, g.poetry + rng.int(4, 9) + Math.round(p.stats.smarts / 30)); return rng.pick(['A tragedy of a king and his doomed house — in verse, with choral odes.', 'You rewrote the messenger’s speech nine times.', 'Your friends say the chorus is beautiful and the plot is a mess.']);
    case 'g_dionysia': return dionysia(s, p);
    case 'g_olympia': return startPolis(s, p, 'olympia', arg);
    case 'g_panathenaia': {
      use(s, 'g_panathenaia');
      const win = rng.chance(clamp((p.ext.fitness - 40) / 120, 0.03, 0.5));
      if (win) { pay(s, p, DR(rng.int(300, 800)), 'Prize', 'Prize oil from the Panathenaia'); ext(p, 'fame', 3); g.standing = clamp(g.standing + 4); return 'You won! Your prize: amphorae of sacred olive oil, painted with Athena — worth a fortune.'; }
      return 'You ran well and came nowhere. There is always the next Great Panathenaia.';
    }
    case 'g_symposium': {
      use(s, 'g_symposium'); spend(s, p, DR(30), 'A symposium');
      stat(p, 'happiness', 6); ext(p, 'stress', -5);
      for (const [oid, r] of Object.entries(p.rels)) if (r.kind === 'friend' && rng.chance(0.5)) { const o = person(s, oid); if (o) r.aff = clamp(r.aff + 4); }
      return substancesOn(s) ? rng.pick(['Garlands, wine mixed three to one, and a long argument about love. Nobody went home before dawn.', 'Someone recited Simonides; someone else fell asleep on the couch. A good night.']) : rng.pick(['Garlands, music and a long argument about love. Nobody went home before dawn.', 'Someone recited Simonides; someone else fell asleep on the couch. A good night.']);
    }
    case 'g_thesmophoria': use(s, 'g_thesmophoria'); stat(p, 'happiness', 5); ext(p, 'stress', -4); return 'Three days camped on the Pnyx with the women of Athens, fasting and feasting for Demeter. The men keep well away.';
    case 'g_marry': return marry(s, p);
    case 'g_tomb': use(s, 'g_tomb'); ext(p, 'karma', 1); stat(p, 'happiness', 1); return 'Oil, honey and a ribbon on the white lekythos at your grandparents’ grave.';
  }
  return 'Nothing happened.';
}

function classCheck(s: GameState, p: Person): void {
  const g = GS(s);
  if (!citizen(s)) return;
  const wealth = g.land * FIELD_PRICE * 6 + Math.max(0, p.cash);
  const next: GreekClass = g.land >= 50 || wealth >= TALENT * 3 ? 'penta' : g.land >= 20 || wealth >= TALENT ? 'hippeus' : g.land >= 5 || wealth >= DR(2000) ? 'zeugite' : 'thete';
  const order: GreekClass[] = ['thete', 'zeugite', 'hippeus', 'penta'];
  if (order.indexOf(next) > order.indexOf(g.cls)) { g.cls = next; news(s, `The registrars have entered me in a higher census class: ${GREEK_CLASS_NAME[next].split(' — ')[0]}.`, 'good'); }
}

function marry(s: GameState, p: Person): string {
  use(s, 'g_marry');
  const g = GS(s);
  const rng = R(s);
  const age = ageOf(s, p);
  const sp = birth(s, { birthYear: s.year - (man(p) ? Math.max(18, age - rng.int(6, 12)) : age + rng.int(4, 12)), gender: man(p) ? 'female' : 'male', deme: rng.pick(DEMES) });
  sp.sig = true; sp.flags.keep = 1; sp.trade = man(p) ? 'Mistress of the household' : rng.pick(['Farmer', 'Potter', 'Landowner', 'Merchant']);
  relate(s, p, sp, 'spouse', 'spouse', rng.int(45, 75));
  p.spouseId = sp.id; sp.spouseId = p.id;
  const dowry = DR(g.cls === 'penta' ? rng.int(3000, 10000) : g.cls === 'hippeus' ? rng.int(1000, 3000) : g.cls === 'zeugite' ? rng.int(200, 800) : rng.int(20, 200));
  if (man(p)) pay(s, p, dowry, 'Family', 'Dowry'); else { const give = Math.min(dowry, Math.max(0, purse(s, p))); if (give) spend(s, p, give, 'Your dowry'); }
  log(s, `I married ${fullName(sp)}.`, 'big');
  return man(p) ? `The families agreed. At dusk ${sp.first} was brought to your house in a cart, by torchlight, with flutes playing. The dowry was ${money(s, dowry)}.` : `The families agreed. At dusk you were taken to ${sp.first}’s house in a cart, by torchlight, with flutes playing.`;
}

function dionysia(s: GameState, p: Person): string {
  use(s, 'g_dionysia');
  const g = GS(s);
  const rng = R(s);
  const chosen = rng.chance(clamp(g.poetry / 120 + g.standing / 300, 0.05, 0.8));
  if (!chosen) return 'The archon chose three other poets this year.';
  const score = g.poetry + rng.int(-25, 25) + (p.stats.smarts - 50) / 5;
  const place = score >= 85 ? 1 : score >= 60 ? 2 : 3;
  g.plays.push({ y: s.year, place });
  g.poetry = Math.min(100, g.poetry + 4);
  if (place === 1) { ext(p, 'fame', 8); g.standing = clamp(g.standing + 8); p.flags.dionysiaWins = (p.flags.dionysiaWins ?? 0) + 1; log(s, `My tragedies won first prize at the City Dionysia of ${yearLabel(s.year)}.`, 'big'); return 'First prize! The judges’ urns were opened in front of seventeen thousand people, and your name was read out. Ivy crown, a feast for the whole cast — and your name on the victory list for ever.'; }
  ext(p, 'fame', 2);
  return place === 2 ? 'Second place. Respectable — Sophocles has come second too.' : 'Third of three. Even Euripides came last, often.';
}

// ------------------------------------------------------------ war
function startCampaign(s: GameState, p: Person): string {
  const g = GS(s);
  const rng = R(s);
  const w = warFor(s)!;
  use(s, 'g_campaign');
  const role = warRole(s, p, w);
  if (role === 'trierarch') spend(s, p, DR(3000), 'Fitting out a trireme (trierarchy)');
  const pick = (deck: string, taken: string[]) => { const pool = deckCards(s, deck).filter((c) => !taken.includes(c.id)); return pool.length ? rng.pick(pool).id : undefined; };
  const decks = w.sea ? ['gk_sea', 'gk_sea', 'gk_named', 'gk_after'] : ['gk_land', 'gk_land', 'gk_named', 'gk_after'];
  const cards: string[] = [];
  for (const d of decks) { const id = d === 'gk_named' ? `gk_named.${w.card}` : pick(d, cards); if (id) cards.push(id); }
  const names = shiftNames(s, p);
  names.boss = g.generalships.includes(s.year) ? 'you, the general' : rng.pick(['Myronides', 'Tolmides', 'Phormio', 'Lamachos', 'Demosthenes', 'Konon', 'Chabrias', 'Iphikrates']);
  s.shift = {
    kind: 'phalanx', track: role, decks, cards, step: 0, score: 0, ok: 0, perf: 0, earned: 0, names, notes: [],
    tier: Math.round(clamp(25 + g.campaigns * 4 + (p.skills.arms ?? 0) / 2 + (g.generalships.includes(s.year) ? 10 : 0))),
    camp: { id: `${w.id}${s.year}`, name: w.name, where: w.where, days: 0, kind: role, won: w.won, role, how: 'levy', valour: 0, plunder: 0, ransom: 0 },
  };
  return 'PHALANX';
}

function finishCampaign(s: GameState, p: Person, sh: ActiveShift): string {
  const camp = sh.camp!;
  const g = GS(s);
  const rng = R(s);
  const w = warFor(s);
  const deadly = w?.deadly ?? 1;
  if (camp.fell || p.stats.health <= 0 || (!camp.won && rng.chance(0.04 * deadly) && !survivesAll(s, p))) {
    if (survivesAll(s, p)) p.stats.health = Math.max(15, p.stats.health);
    else {
      playerDies(s, camp.role === 'rower' || camp.role === 'trierarch' ? `Drowned when the fleet was lost at ${camp.where}` : `Fell in battle at ${camp.where}`);
      return camp.won ? 'You fell in the victory. Your name will be carved on the casualty list in the Kerameikos, and Pericles — or someone like him — will speak over the city’s dead.' : 'You fell. Your name is on the long casualty list in the Kerameikos.';
    }
  }
  g.campaigns += 1;
  p.flags.gkCampaigns = (p.flags.gkCampaigns ?? 0) + 1;
  if (camp.where === 'Salamis' && camp.role === 'rower') p.flags.salamis = 1;
  if (camp.where === 'Salamis') p.flags.salamisAny = 1;
  const days = w?.sea ? rng.int(60, 200) : rng.int(20, 90);
  const pay1 = camp.role === 'rower' ? DR(days * (s.year < -413 ? 1 : 0.5)) : camp.role === 'trierarch' ? 0 : DR(days);
  if (pay1) pay(s, head(s, p), pay1, 'War', `Pay for ${days} days on campaign`);
  const loot = camp.won ? DR(camp.plunder * rng.int(10, 40)) : 0;
  if (loot) pay(s, head(s, p), loot, 'War', `Your share of the spoils from ${camp.where}`);
  g.standing = clamp(g.standing + Math.min(6, camp.valour * 2) + (camp.role === 'trierarch' ? 4 : 0));
  p.skills.arms = Math.min(100, (p.skills.arms ?? 0) + 3);
  const lines = [`${days} days away; you were paid ${money(s, pay1)}${loot ? ` and took ${money(s, loot)} in spoils` : ''}.`];
  // a general answers for his campaign
  if (g.generalships.includes(s.year)) {
    if (camp.won) { g.standing = clamp(g.standing + 8); ext(p, 'fame', 5); lines.push('As general, you share the credit. The Assembly voted you a crown.'); }
    else if (rng.chance(0.35)) {
      const fine = Math.min(Math.max(0, p.cash), DR(rng.int(1000, 5000)));
      if (fine) pay(s, p, -fine, 'Disaster', 'Fined after the defeat');
      g.standing = clamp(g.standing - 15);
      lines.push('The defeat was laid at your door. You were tried before the people and fined heavily.');
    }
  }
  if (camp.valour >= 3) { ext(p, 'fame', 2); lines.push('Men in your tribe are telling stories about you.'); }
  log(s, `I came home from ${camp.where}${camp.won ? ', victorious' : ''}.`, camp.won ? 'good' : 'neutral');
  return [camp.won ? 'Home again, victorious.' : 'Home again — not everyone is.', ...lines].join(' ');
}
SHIFT_HOOKS.phalanx = finishCampaign;

// ------------------------------------------------------------ the jury and the Games (played as situations)
function startPolis(s: GameState, p: Person, track: 'jury' | 'olympia', event?: string): string {
  const g = GS(s);
  const rng = R(s);
  if (track === 'jury') {
    use(s, 'g_jury');
    if (!rng.chance(0.75)) return 'You queued at the allotment machine at dawn, but the coloured ball fell for other men today.';
  } else use(s, 'g_olympia');
  const deck = track === 'jury' ? 'gk_jury' : 'gk_games';
  const pool = deckCards(s, deck);
  const cards = rng.shuffle([...pool]).slice(0, 3).map((c) => c.id);
  const names = shiftNames(s, p);
  names.opp = track === 'olympia' ? rng.pick(['a Spartan', 'a man from Croton', 'a Rhodian', 'a Thessalian', 'an Argive', 'a Syracusan']) : rng.pick(['a rich man', 'a metic banker', 'a general', 'a young aristocrat', 'a sycophant']);
  s.shift = {
    kind: 'polis', track: track === 'olympia' ? `olympia:${event ?? 'stadion'}` : 'jury', decks: [deck], cards, step: 0, score: 0, ok: 0, perf: 0, earned: 0, names, notes: [],
    tier: Math.round(clamp(track === 'olympia' ? 20 + p.ext.fitness / 2 + (p.skills.arms ?? 0) / 4 : 30 + p.stats.smarts / 3 + g.study * 2)),
    camp: { id: `${track}${s.year}`, name: track === 'olympia' ? `The Olympic Games of ${yearLabel(s.year)}` : 'A day on the jury', where: track === 'olympia' ? 'Olympia' : 'the courts', days: 1, kind: track, won: true, role: 'hoplite', how: 'volunteer', valour: 0, plunder: 0, ransom: 0 },
  };
  return 'POLIS';
}
function finishPolis(s: GameState, p: Person, sh: ActiveShift): string {
  const g = GS(s);
  const rng = R(s);
  if (sh.track === 'jury') {
    g.juries += 1;
    const days = rng.int(60, 180);
    const ob = days * (s.year >= -424 ? 3 : 2);
    pay(s, p, ob, 'Work', `Jury pay (${days} days)`);
    g.standing = clamp(g.standing + 1);
    return `You sat on juries on ${days} days this year and were paid ${money(s, ob)}.`;
  }
  const event = sh.track.split(':')[1] ?? 'stadion';
  const chariot = event === 'chariot';
  if (chariot) spend(s, p, DR(3000), 'Horses, a chariot and a driver for Olympia');
  const strength = chariot ? 0.15 + sh.ok * 0.1 : (p.ext.fitness - 50) / 120 + sh.ok * 0.12;
  const won = rng.chance(clamp(strength, 0.02, 0.6));
  g.olympics.push({ y: s.year, event, won });
  if (won) {
    ext(p, 'fame', 15); g.standing = clamp(g.standing + 15); stat(p, 'happiness', 15);
    p.flags.olympian = (p.flags.olympian ?? 0) + 1;
    log(s, `I won the ${event === 'heraia' ? 'girls’ race at the Heraia' : event} at the Olympic Games of ${yearLabel(s.year)}.`, 'big');
    addFact(s, p.id, 'fame', 'won at Olympia', true, [], 8);
    return `An Olympic victor! A crown of wild olive from Zeus’s sacred tree${event === 'heraia' ? ', and the right to set up your statue at Olympia' : ', free meals in the Prytaneion for the rest of your life'}, and a poet commissioned to write your victory ode.`;
  }
  return chariot ? 'Your team crashed at the turning post in the eleventh lap.' : 'You did not win. Only the winner is remembered at Olympia — there are no second prizes.';
}
SHIFT_HOOKS.polis = finishPolis;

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
export function greekYear(s: GameState): string[] {
  const p = player(s);
  if (!p.alive) return [];
  const g = GS(s);
  if (s.shift) autoShift(s);
  if (!p.alive) return g.news;
  const accounts = yearMoney(s, p);
  snapshot(s, (1 - s.year) % 10 === 0 ? 'decade' : 'year', `New year ${yearLabel(s.year + 1)}`);
  s.prevUse = s.yearUse; s.yearUse = {};
  s.year += 1;
  s.journal.push({ year: s.year, age: ageOf(s, p), lines: [] });
  g.news = accounts ? [accounts] : [];
  if (g.history === 'alternate') rollAlt(s);
  people(s, p);
  if (!p.alive) return g.news;
  chronicle(s, p);
  if (!p.alive) return g.news;
  politics(s, p);
  if (!p.alive) return g.news;
  if (g.exile && g.exile.until < s.year) { news(s, `My years of exile are over. I am home in Athens.`, 'good'); delete g.exile; }
  milestones(s, p);
  classCheck(s, p);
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
  // the land (unless the Spartans are burning it)
  const ravaged = g.history === 'historical' && ((s.year >= -430 && s.year <= -424) || (s.year >= -412 && s.year <= -404));
  if (g.land > 0 && citizen(s)) {
    const crop = Math.round(DR(g.land * FIELD_YIELD) * (useCount(s, 'g_farm') ? 1.3 : 1) * (ravaged ? 0.25 : rng.float(0.7, 1.2)) * (g.exile ? 0.6 : 1));
    if (crop > 0) { pay(s, h, crop, 'Farm', ravaged ? 'What the Spartans left of the harvest' : 'Olives, grain and wine'); income += crop; }
    if (ravaged) notes.push('The Spartans burned our crops and cut our vines again.');
  }
  // a trade
  if (g.trade && ageOf(s, p) >= 14) {
    const t = GREEK_TRADE_BY_ID[g.trade.id]!;
    const boom = t.id === 'mason' || t.id === 'carpenter' ? (s.year >= -446 && s.year <= -432 ? 1.4 : 1) : 1;
    const earn = Math.round(DR(t.pay * (0.4 + g.trade.skill / 80) * (useCount(s, 'g_work') ? 1.25 : 1) * (g.trade.shop ? 1.6 : 1) * boom * (g.exile ? 0.5 : 1)));
    pay(s, h, earn, 'Work', `A year as a ${t.name.toLowerCase()}`); income += earn;
    g.trade.skill = Math.min(100, g.trade.skill + 1);
  } else if (man(p) && ageOf(s, p) >= 18 && !g.land && citizen(s)) {
    const earn = DR(rng.int(120, 200));
    pay(s, h, earn, 'Work', 'Day labour, and rowing in the fleet'); income += earn;
  }
  // council pay
  if (g.council.includes(s.year)) { const ob = 5 * 300; pay(s, h, ob, 'Work', 'Council pay'); income += ob; }
  // the sea loan comes home, or doesn’t
  if (g.seaLoan) {
    if (rng.chance(0.82)) { const back = Math.round(g.seaLoan * 1.25); pay(s, h, back, 'Interest', 'A sea loan repaid with interest'); notes.push('The grain ship came home; your loan was repaid with a quarter on top.'); }
    else notes.push('The grain ship went down off Euboea. Your money went with it.');
    delete g.seaLoan;
  }
  // living
  const living = DR(hh * 70 + (g.cls === 'penta' ? 600 : g.cls === 'hippeus' ? 250 : 0));
  pay(s, h, -living, 'Living', `Bread, oil, wine and clothes for ${yearLabel(s.year)}`);
  if (!citizen(s) && ageOf(s, p) >= 18) pay(s, h, -DR(man(p) ? METIC_TAX : METIC_TAX / 2), 'Tax', 'The metic tax');
  if (g.horse) pay(s, h, -DR(60), 'Living', 'Feeding your horse');
  if (h.cash < 0) {
    notes.push('We had to borrow to eat this year.');
    if (h.cash < -DR(500) && g.land > 0) { g.land -= 1; pay(s, h, DR(FIELD_PRICE), 'Property', 'A field sold to pay debts'); notes.push('We sold a field to pay our debts.'); }
  }
  for (const t of notes) log(s, t, 'neutral');
  return [`${yearLabel(s.year)} in money: ${money(s, income)} came in; living cost ${money(s, living)}.`, ...notes].join(' ');
}

function people(s: GameState, p: Person): void {
  const g = GS(s);
  const rng = R(s);
  const plague = (g.plague ?? 0) > 0;
  const q0 = plague ? 2.4 : 1;
  for (const o of Object.values(s.people)) {
    if (!o.alive || o.id === p.id || o.country !== ATHENS_C) continue;
    const a = ageOf(s, o);
    const q = (a < 1 ? 0.15 : a < 5 ? 0.035 : a < 15 ? 0.008 : 0.01 * Math.exp(0.055 * (a - 20))) * q0;
    const fam = p.rels[o.id] && ['parent', 'child', 'spouse', 'sibling'].includes(p.rels[o.id]!.kind);
    if (rng.chance(Math.min(0.6, q)) && !(fam && cheatOn(s, 'protectFamily'))) {
      o.alive = false; o.deathYear = s.year;
      o.deathCause = plague && rng.chance(0.6) ? 'The plague' : a < 5 ? 'A childhood fever' : a > 60 ? 'Old age' : rng.pick(['A fever', 'Drowned at sea', 'A fall', 'Childbirth', 'A winter sickness']);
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
    const kid = birth(s, { birthYear: s.year, parents: [father, mother], deme: g.deme, last: p.last });
    kid.sig = true; kid.trade = 'Child'; kid.flags.keep = 1;
    relate(s, p, kid, 'child', 'parent', 90, 90);
    relate(s, sp, kid, 'child', 'parent', 90, 90);
    news(s, `${kid.first} was born. On the fifth day the family carried the baby round the hearth, and on the tenth gave ${kid.gender === 'female' ? 'her' : 'him'} a name.`, 'big');
    if (mother === p && !survivesAll(s, p) && rng.chance(0.015)) { playerDies(s, 'Childbirth'); return; }
  }
  const age = ageOf(s, p);
  applyYearCheats(s, p);
  stat(p, 'health', ((86 - Math.max(0, age - 25) * 0.9) - p.stats.health) * 0.25);
  if (age > 30) stat(p, 'looks', -rng.float(0, 1.2));
  const q = (age < 1 ? 0.08 : age < 5 ? 0.02 : age < 15 ? 0.006 : 0.01 * Math.exp(0.055 * (age - 20))) * clamp(Math.exp((60 - p.stats.health) / 25), 0.4, 6) * (plague ? 3 : 1);
  if (!survivesAll(s, p) && (p.stats.health <= 0 || rng.chance(Math.min(0.6, q)))) { playerDies(s, plague ? 'The plague' : age > 60 ? 'Old age' : rng.pick(['A fever', 'A winter sickness', 'An infected wound', 'A fall'])); return; }
  if (survivesAll(s, p) && p.stats.health <= 0) p.stats.health = 1;
}

function chronicle(s: GameState, p: Person): void {
  const g = GS(s);
  if (g.history !== 'historical') return;
  const rng = R(s);
  for (const c of GREEK_CHRONICLE) {
    if (c.y !== s.year || g.seen.includes(c.id)) continue;
    g.seen.push(c.id);
    news(s, c.text, c.tone);
    switch (c.fx) {
      case 'evacuate': { const lost = Math.round(Math.max(0, purse(s, p)) * 0.2); if (lost) spend(s, p, lost, 'Lost when the Persians burned Athens'); stat(p, 'happiness', -10); news(s, 'We carried what we could to the ships. When we came back, our house was ash.', 'bad'); break; }
      case 'plague': g.plague = 3; break;
      case 'terror':
        if ((citizen(s) && g.standing >= 60 && man(p)) || (!citizen(s) && purse(s, p) > DR(5000))) {
          if (rng.chance(0.35) && !survivesAll(s, p)) { playerDies(s, 'Put to death by the Thirty'); return; }
          const take = Math.round(Math.max(0, purse(s, p)) * 0.4);
          if (take) spend(s, p, take, 'Seized by the Thirty');
          news(s, `The Thirty seized ${money(s, take)} of our property. We fled to the Piraeus until it was over.`, 'bad');
        }
        break;
      case 'coup': if (citizen(s) && man(p) && g.standing >= 50) { g.standing = clamp(g.standing - 5); news(s, 'Democrats like me keep our heads down this year.', 'neutral'); } break;
      case 'building': if (g.trade && ['mason', 'carpenter', 'sculptor', 'smith'].includes(g.trade.id)) news(s, 'There is more work than you can take on.', 'good'); break;
      default: break;
    }
  }
}

function politics(s: GameState, p: Person): void {
  const g = GS(s);
  const rng = R(s);
  if (!citizenMan(s, p) || ageOf(s, p) < 25) return;
  // ostracism: the prominent risk ten years abroad
  if (ostracismYear(s.year) && g.standing >= 70 && !g.exile && rng.chance(0.06 + (g.standing - 70) / 200)) {
    g.exile = { until: s.year + 10, where: rng.pick(['Argos', 'Corinth', 'Megara', 'Euboea']), why: 'ostracism' };
    g.standing = clamp(g.standing - 20);
    p.flags.ostracised = 1;
    news(s, `Six thousand potsherds with my name scratched on them were counted in the agora. I have been ostracised: ten years abroad. My property is still mine; Athens is not. I am going to ${g.exile.where}.`, 'big');
    return;
  }
  // malicious prosecutors (sycophants) go after the rich
  if ((g.cls === 'penta' || g.cls === 'hippeus') && rng.chance(0.07)) {
    const won = rng.chance(clamp(0.45 + (p.stats.smarts - 50) / 150 + g.study * 0.04 + (p.flags.rhetor ? 0.1 : 0), 0.2, 0.9));
    if (won) news(s, 'A sycophant prosecuted me on an absurd charge. I spoke in my own defence and the jury threw it out.', 'good');
    else { const fine = Math.min(Math.max(0, p.cash), DR(rng.int(300, 2000))); if (fine) pay(s, p, -fine, 'Disaster', 'A fine in the courts'); news(s, `A sycophant took me to court, and the jury believed him: ${money(s, fine)}.`, 'bad'); }
  }
  // the rich pay for the fleet in wartime
  const w = warFor(s);
  if (g.cls === 'penta' && w?.sea && rng.chance(0.4) && !useCount(s, 'g_campaign')) {
    const cost = Math.min(Math.max(0, p.cash), DR(rng.int(2000, 6000)));
    if (cost) pay(s, p, -cost, 'Liturgy', 'Trierarchy: fitting out a warship for the fleet');
    g.liturgies += 1; g.standing = clamp(g.standing + 4);
    news(s, `I was named trierarch: a warship to fit out and crew for a year (${money(s, cost)}).`, 'neutral');
  }
}

function rollAlt(s: GameState): void {
  const g = GS(s);
  const rng = R(s);
  g.altWar ??= {};
  if (rng.chance(0.35)) g.altWar[s.year] = `${rng.chance(0.5) ? 'sea' : 'land'}:${rng.pick(['Sparta', 'Thebes', 'Corinth', 'Persia', 'Megara', 'Aegina'])}`;
  if (rng.chance(0.03)) { g.plague = 2; news(s, 'A sickness has come in on the ships.', 'bad'); }
  for (const k of Object.keys(g.altWar)) if (Number(k) < s.year - 3) delete g.altWar[Number(k)];
}

function milestones(s: GameState, p: Person): void {
  const g = GS(s);
  const age = ageOf(s, p);
  if (age === 18 && citizenMan(s, p)) news(s, `I was entered in the register of the deme of ${g.deme}: a citizen of Athens. Two years of training as an ephebe on the frontier forts.`, 'big');
  if (age === 7 && man(p)) p.trade = 'At school';
  if (age === 14 && !g.trade) p.trade = man(p) ? (g.land ? 'Farmer' : 'Labourer') : 'At home';
}

/** Plain numbers for the Agora screen. */
export function greekView(s: GameState) {
  const g = GS(s);
  const p = player(s);
  const w = warFor(s);
  return {
    year: yearLabel(s.year), leader: leaderIn(s.year), cls: GREEK_CLASS_NAME[g.cls], deme: g.origin ? `Piraeus (from ${g.origin})` : g.deme, metic: !citizen(s),
    land: g.land, standing: Math.round(g.standing), trade: g.trade ? { ...g.trade, name: GREEK_TRADE_BY_ID[g.trade.id]!.name } : undefined,
    war: w ? { name: w.name, where: w.where, sea: w.sea } : undefined, plague: (g.plague ?? 0) > 0, exile: g.exile && g.exile.until >= s.year ? g.exile : undefined,
    olympics: olympicYear(s.year), panathenaia: greatPanathenaia(s.year), oligarchy: oligarchy(s.year),
    council: g.council, generalships: g.generalships, campaigns: g.campaigns, plays: g.plays, poetry: Math.round(g.poetry), wins: g.olympics.filter((o) => o.won).length,
    news: g.news, purse: purse(s, p),
  };
}

export function greekHeir(s: GameState, h: Person): void {
  const g = GS(s);
  delete g.exile; delete g.trade; delete g.seaLoan;
  g.council = []; g.generalships = []; g.plays = []; g.olympics = [];
  g.poetry = 0; g.study = 0; g.juries = 0; g.campaigns = 0;
  g.standing = Math.round(g.standing * 0.6);
  h.trade = ageOf(s, h) < 14 ? 'Child' : g.land ? 'Farmer' : 'Labourer';
}
ERA_HOOKS.greekHeir = greekHeir;
