// Cusco: a life in the Inca capital from 1500, lived a year at a time. Farm the
// terraces, herd llamas, weave, work metal or stone; serve the Sapa Inca in war
// (campaigns played as situations) or as a quipu-keeper; run messages as a chasqui
// on the royal road (played as situations); be chosen as an aclla. There was no
// money: the household owed labour and the storehouses fed the people in bad
// years. Then the plague, the war of the brothers, Cajamarca, the siege of Cusco,
// and the colonial world — baptism, the new towns, the mine draft to Potosí.
// Women farmed, wove, brewed and could be chosen as aclla, but did not go to war
// or keep the quipus; the game says so where it matters. Deterministic: R(s) only.
import type { GameState, Person, Gender, ActiveShift } from '../types.js';
import type { IncaState } from './ctypes.js';
import { clamp } from '../rng.js';
import { R, player, person, ageOf, log, fullName, relate, pay, stat, ext, money, use, useCount } from '../core.js';
import { makePerson } from '../people.js';
import { emptyState, playerDies, checkAchievements, ERA_HOOKS } from '../sim.js';
import { snapshot } from '../chrono.js';
import { survivesAll, applyYearCheats } from '../cheats.js';
import { cheatOn } from '../cheatflags.js';
import { shiftNames, shiftView, shiftChoose, finishShift, SHIFT_HOOKS } from '../shifts.js';
import { rollEraEvents } from '../events.js';
import { deckCards } from '../content.js';
import {
  CL, INCA_START, INCA_C, INCA_CLASS_NAME, incaRulerOf, conquered, INCA_CHRONICLE, incaWarIn, INCA_TRADES, INCA_TRADE_BY_ID, COLONIAL_TRADES,
  INCA_ARMY, INCA_QUIPU, INCA_ACLLA, CHASQUI_PAY, LAND_YIELD, LAND_PRICE, AYLLU,
  type IncaClass, type IncaWar, type IncaRank,
} from '../../content/inca.js';

export function IS(s: GameState): IncaState { if (!s.inca) throw new Error('Not a Cusco game'); return s.inca; }
export const yearLabel = (y: number): string => `${y}`;
const man = (p: Person) => p.gender === 'male';
const TRACKS: Record<'army' | 'quipu' | 'aclla', IncaRank[]> = { army: INCA_ARMY, quipu: INCA_QUIPU, aclla: INCA_ACLLA };
export function careerRank(g: IncaState): IncaRank | undefined { return g.career ? TRACKS[g.career.track][g.career.rank] : undefined; }
const short = (r: IncaRank) => r.title.replace(/ \(.*\)$/, '');
const CHRISTIAN = { male: ['Francisco', 'Diego', 'Juan', 'Pedro', 'Martín', 'Felipe', 'Cristóbal'], female: ['Inés', 'María', 'Beatriz', 'Juana', 'Catalina', 'Isabel'] } as const;

// Quechua names were personal names; people belonged to an ayllu.
function birth(s: GameState, o: { birthYear: number; gender?: Gender; parents?: Person[]; ayllu: string; first?: string }): Person {
  const x = makePerson(s, { birthYear: o.birthYear, country: INCA_C, city: o.ayllu, wealthClass: 1, ...(o.parents ? { parents: o.parents } : {}), ...(o.gender ? { gender: o.gender } : {}), ...(o.first ? { first: o.first } : {}) });
  x.last = `of ${o.ayllu}`;
  if (o.first) x.first = o.first;
  return x;
}

// ------------------------------------------------------------ a new life
export interface IncaStart { seed?: number; first?: string; gender?: Gender; cls?: IncaClass; start?: 'born' | 'youth' | 'adult'; history?: 'historical' | 'alternate' }
const START: Record<IncaClass, { land: number; cash: number; standing: number; trade?: string }> = {
  farmer: { land: 2, cash: 3, standing: 15, trade: 'farmer' },
  herder: { land: 0, cash: 4, standing: 12, trade: 'herder' },
  artisan: { land: 1, cash: 6, standing: 20, trade: 'weaver' },
  kuraka: { land: 10, cash: 30, standing: 40 },
  noble: { land: 18, cash: 60, standing: 55 },
};

export function newIncaGame(o: IncaStart = {}): GameState {
  const seed = (o.seed ?? Math.floor(Math.random() * 2 ** 31)) >>> 0;
  const s = emptyState(seed, INCA_START);
  s.era = 'inca';
  const rng = R(s);
  const cls = o.cls ?? 'farmer';
  const st = START[cls];
  const ayllu = cls === 'noble' ? rng.pick(['Hanan Cusco', 'Hurin Cusco']) : rng.pick(AYLLU.slice(2));
  const myAge = o.start === 'born' ? 0 : o.start === 'adult' ? 20 : 16;
  const father = birth(s, { birthYear: INCA_START - myAge - rng.int(26, 38), gender: 'male', ayllu });
  const mother = birth(s, { birthYear: INCA_START - myAge - rng.int(18, 28), gender: 'female', ayllu });
  relate(s, father, mother, 'spouse', 'spouse', rng.int(45, 80)); father.spouseId = mother.id; mother.spouseId = father.id;
  const me = birth(s, { birthYear: INCA_START - myAge, parents: [father, mother], ayllu, ...(o.gender ? { gender: o.gender } : {}), ...(o.first ? { first: o.first } : {}) });
  s.playerId = me.id; me.wasPlayer = true; me.sig = true;
  relate(s, me, father, 'parent', 'child', 70, 80);
  relate(s, me, mother, 'parent', 'child', 80, 85);
  for (let i = 0; i < rng.int(1, 3); i++) {
    const sb = birth(s, { birthYear: Math.max(mother.birthYear + 15, INCA_START - rng.int(Math.max(0, myAge - 8), myAge + 8)), parents: [father, mother], ayllu });
    if (ageOf(s, sb) < 0) continue;
    relate(s, me, sb, 'sibling', 'sibling', rng.int(45, 80)); sb.sig = true; sb.flags.keep = 1;
  }
  for (const x of [father, mother]) { x.sig = true; x.flags.keep = 1; }
  father.trade = cls === 'noble' ? 'An Inca lord' : cls === 'kuraka' ? 'Kuraka of the ayllu' : INCA_TRADE_BY_ID[st.trade ?? 'farmer']!.name;
  mother.trade = cls === 'noble' ? 'A lady of the royal kin' : 'Weaver';
  const patron = birth(s, { birthYear: INCA_START - rng.int(40, 58), gender: 'male', ayllu });
  patron.trade = cls === 'noble' ? 'A lord of the Sapa Inca’s council' : 'Kuraka of the ayllu'; patron.sig = true; patron.flags.keep = 1; patron.cash = CL(2000);
  relate(s, me, patron, 'boss', 'coworker', 40, 35);
  for (let i = 0; i < 5; i++) {
    const n = birth(s, { birthYear: INCA_START - myAge - rng.int(-4, 10), ayllu });
    n.trade = ageOf(s, n) < 12 ? 'Child' : rng.pick(['Farmer', 'Llama herder', 'Weaver', 'Stonemason', 'Potter', 'Chasqui']);
    n.sig = true; n.flags.keep = 1;
    if (myAge >= 6) relate(s, me, n, 'friend', 'friend', rng.int(35, 65));
  }
  const tradeId = st.trade && !man(me) && INCA_TRADE_BY_ID[st.trade]!.who === 'men' ? 'weaver' : st.trade;
  s.inca = { cls, history: o.history ?? 'historical', ayllu, land: st.land, standing: st.standing, campaigns: 0, runs: 0, seen: [], news: [],
    ...(tradeId && myAge >= 14 ? { trade: { id: tradeId, skill: 30, since: INCA_START } } : {}) };
  if (myAge >= 16) me.cash = CL(st.cash); else father.cash = CL(st.cash);
  me.trade = occupation(s, me);
  log(s, `I was ${myAge ? `born ${myAge} years ago` : 'born'} in Cusco, in the ayllu of ${ayllu}. ${INCA_CLASS_NAME[cls]}.`, 'big');
  if (myAge > 0) log(s, `It is ${s.year}, in the time of ${incaRulerOf(s.year)}. I am ${fullName(me)}, ${myAge} years old.`, 'neutral');
  chronicle(s, me);
  snapshot(s, 'year', `Start · ${s.year}`);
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
function news(s: GameState, t: string, tone: 'good' | 'bad' | 'neutral' | 'big' = 'neutral'): void { log(s, t, tone); IS(s).news.push(t); }
const spanish = (s: GameState) => IS(s).history === 'historical' && conquered(s.year);
export function occupation(s: GameState, p: Person): string {
  const g = IS(s);
  const age = ageOf(s, p);
  if (age < 7) return 'Child';
  if (age < 14) return man(p) ? 'Herding the llamas' : 'Learning to spin and weave';
  const r = careerRank(g);
  if (r) return short(r);
  if (g.trade) return INCA_TRADE_BY_ID[g.trade.id]!.name;
  if (g.cls === 'noble') return man(p) ? 'Inca lord' : 'Lady of the royal kin';
  if (g.cls === 'kuraka') return man(p) ? 'Kuraka' : 'Lady of the kuraka’s house';
  return 'Labourer';
}
export function warFor(s: GameState, y = s.year): IncaWar | undefined {
  const g = IS(s);
  if (g.history === 'historical') return incaWarIn(y);
  const c = g.altWar?.[y];
  return c ? { id: `alt${y}`, from: y, to: y, name: `War with ${c}`, where: c, card: 'alt', won: true } : undefined;
}
const hungry = (s: GameState) => (IS(s).famine ?? 0) > 0;

// ------------------------------------------------------------ actions
export interface IncaAction { id: string; label: string; group: string; locked?: string; hint?: string }
export function incaActions(s: GameState, p: Person): IncaAction[] {
  const out: IncaAction[] = [];
  const add = (id: string, label: string, group: string, locked?: string, hint?: string) => out.push({ id, label, group, ...(locked ? { locked } : {}), ...(hint ? { hint } : {}) });
  if (!p.alive) return out;
  const g = IS(s);
  const age = ageOf(s, p);
  if (s.shift?.kind === 'awqa' || s.shift?.kind === 'chasqui') { add('i_continue', s.shift.kind === 'awqa' ? 'Back to the battle' : 'Back to the road', 'Now'); return out; }
  const once = (k: string, n = 1) => (useCount(s, k) >= n ? 'Done this year.' : undefined);
  const cash = purse(s, p);
  const W = 'Work';
  if (age < 7) add('i_play', 'Play in the kancha with the other children', W, once('i_play', 2));
  else if (age < 14) {
    add('i_school', man(p) ? (g.cls === 'noble' ? 'Learn at the yachaywasi: Quechua, the quipus, the history of the Incas' : 'Herd the llamas and scare birds from the fields') : 'Learn to spin and weave', W, once('i_school'));
    add('i_help', 'Help the family', W, once('i_help'));
    if (!man(p) && !g.career && !spanish(s) && age >= 10) add('i_aclla', 'Be chosen as an aclla', W, undefined, 'The Inca’s officials choose the most gifted girls to live in the house of the chosen women: weaving fine cloth and brewing chicha for the state and the sun.');
  } else {
    if (g.trade) {
      const t = INCA_TRADE_BY_ID[g.trade.id]!;
      add('i_work', `Work hard as a ${t.name.toLowerCase()} this year (skill ${Math.round(g.trade.skill)})`, W, once('i_work'), 'More goods and skill, at a cost to your health.');
      add('i_quit', 'Give up your trade', W);
    } else if (!g.career) {
      for (const t of INCA_TRADES) {
        const lock = t.who === 'men' && !man(p) ? 'Men’s work.' : t.who === 'women' && man(p) ? 'Women’s work.' : t.min && p.stats.smarts < t.min ? `Needs smarts ${t.min}.` : COLONIAL_TRADES.includes(t.id) && !spanish(s) ? 'Not yet — there are no mules, and no markets for money.' : undefined;
        add(`i_trade:${t.id}`, `Take up a trade: ${t.name.toLowerCase()}`, 'Choose a trade', lock, t.desc);
      }
    }
    if (age >= 18) add('i_buyland', `Build a new terrace (${money(s, CL(LAND_PRICE))})`, W, cash < CL(LAND_PRICE) ? `You need ${money(s, CL(LAND_PRICE))}.` : undefined, `Stone walls, gravel, earth carried up from the valley. About ${LAND_YIELD} bolts a year.`);
    if (age >= 18 && g.land > 0) add('i_sellland', spanish(s) ? `Sell a terrace (${money(s, CL(LAND_PRICE))})` : `Give a terrace back to the ayllu (${money(s, CL(LAND_PRICE))} in goods)`, W);
  }
  // --- careers
  const C = 'Serving the Inca';
  if (age >= 15) {
    const r = careerRank(g);
    if (g.career && r) {
      const t = g.career.track;
      const next = TRACKS[t][g.career.rank + 1];
      if (next) {
        const lock = once('i_promote') ?? (t === 'army' && warFor(s) ? 'There is a war on — promotion comes in the field.' : t === 'army' && next.id === 'apu' ? 'Generals are made in the field.' : t === 'quipu' && spanish(s) && s.year >= 1583 ? 'The Church has ordered the quipus burned.' : g.standing < next.standing ? `You need standing ${next.standing}.` : next.smarts && p.stats.smarts < next.smarts ? `Needs smarts ${next.smarts}.` : undefined);
        add('i_promote', `Seek advancement: ${short(next)}`, C, lock);
      }
      add('i_leavecareer', t === 'army' ? 'Go home to your ayllu' : t === 'aclla' ? 'Ask to leave the house of the chosen women' : 'Give up the quipus', C, t === 'aclla' && !spanish(s) ? 'An aclla does not leave — unless the Inca gives her in marriage.' : undefined);
    } else if (!g.career) {
      add('i_army', 'March with the Inca’s army', C, !man(p) ? 'Women followed the army to cook and carry, but did not fight.' : spanish(s) && s.year > 1536 ? 'There is no Inca army any more — except in Vilcabamba.' : age > 45 ? 'Too old.' : undefined, 'Every man serves his turn. A brave one may be raised up.');
      add('i_quipu', 'Learn to keep the quipus', C, !man(p) ? 'The quipu-keepers were men.' : p.stats.smarts < 45 ? 'Needs smarts 45.' : undefined, 'Knotted cords that record everything: people, llamas, storehouses, tribute, history.');
    }
  }
  // --- war and the road
  const Wr = 'War and the road';
  const w = warFor(s);
  if (g.career?.track === 'army') {
    if (w) add('i_campaign', `March with the army: ${w.name}`, Wr, useCount(s, 'i_campaign') ? 'You have been on campaign this year.' : undefined);
    else add('i_drill', 'Practise with the sling and the star-headed mace', Wr, once('i_drill'));
  }
  if (age >= 16 && man(p)) add('i_chasqui', 'Run your turn as a chasqui on the royal road', Wr, once('i_chasqui') ?? (age > 40 ? 'Too old to run.' : spanish(s) && s.year >= 1570 ? 'The chasqui posts have been abandoned.' : undefined), `Relays of runners, a few miles each, carrying quipus and messages a hundred and fifty miles a day. Runs: ${g.runs}.`);
  // --- the city
  const F = 'Cusco';
  add('i_festival', spanish(s) ? 'Watch the procession of Corpus Christi' : 'Join the feast of the sun at Inti Raymi', F, once('i_festival'));
  add('i_pray', spanish(s) ? (g.baptised ? 'Hear mass in the new church' : 'Leave offerings at a huaca, quietly') : 'Leave offerings at a huaca', F, once('i_pray'), 'Coca leaves, chicha, a little fat, at a stone or spring that is sacred.');
  if (age >= 14) add('i_ayni', 'Work a day in your neighbour’s fields, as they will in yours', F, once('i_ayni'), 'Ayni: help given and returned.');
  if (age >= 8) add('i_coca', 'Chew coca and talk under the eaves', F, once('i_coca'));
  if (spanish(s) && !g.baptised && age >= 8) add('i_baptism', 'Be baptised', F, undefined, 'The priests give you a Christian name.');
  // --- home
  const H = 'Home & family';
  if (age >= 18) add('i_feast', `Give a feast with chicha (${money(s, CL(1))})`, H, once('i_feast') ?? (cash < CL(1) ? `It costs ${money(s, CL(1))}.` : undefined));
  if (age >= 16 && !p.spouseId && g.career?.track !== 'aclla') add('i_marry', 'Marry', H, once('i_marry'), 'The kuraka or the Inca’s inspector sees to it that young people of the ayllu are married.');
  return out;
}

export function incaAct(s: GameState, p: Person, id: string): string {
  const a = incaActions(s, p).find((x) => x.id === id);
  if (!a) return 'Not now.';
  if (a.locked) return a.locked;
  const g = IS(s);
  const rng = R(s);
  const [verb, arg] = id.split(':');
  switch (verb) {
    case 'i_continue': return 'CONTINUE';
    case 'i_play': use(s, 'i_play'); stat(p, 'happiness', 3); return rng.pick(['You chased a guinea pig round the kancha.', 'You threw stones at the birds in the maize.', 'You watched the llama trains come into the square.']);
    case 'i_school': use(s, 'i_school'); stat(p, 'smarts', g.cls === 'noble' || !man(p) ? 3 : 1); if (man(p) && g.cls !== 'noble') ext(p, 'fitness', 2); return man(p) ? (g.cls === 'noble' ? 'The amautas taught you the history of the Incas, told on the quipus, and you were beaten when you forgot.' : 'Long days in the cold with the llamas.') : 'Spinning as you walk, weaving at the backstrap loom.';
    case 'i_help': use(s, 'i_help'); ext(p, 'fitness', 2); return 'A long day of work.';
    case 'i_aclla': g.career = { track: 'aclla', rank: 0, since: s.year }; p.trade = occupation(s, p); return 'The Inca’s inspector chose you. You have gone to live in the house of the chosen women, behind a high wall, to weave and brew for the sun and the Sapa Inca.';
    case 'i_trade': { const t = INCA_TRADE_BY_ID[arg!]!; g.trade = { id: t.id, skill: 15, since: s.year }; p.trade = t.name; return `You have taken up a trade: ${t.name.toLowerCase()}. ${t.desc}`; }
    case 'i_work': use(s, 'i_work'); stat(p, 'health', -2); g.trade!.skill = Math.min(100, g.trade!.skill + 4); return 'Dawn to dark.';
    case 'i_quit': delete g.trade; p.trade = occupation(s, p); return 'You have given up your trade.';
    case 'i_buyland': spend(s, p, CL(LAND_PRICE), 'A new terrace'); g.land += 1; if (g.land >= 10) p.flags.icTerraces = 1; return 'A new terrace on the hillside, walled with stone, levelled with gravel and earth.';
    case 'i_sellland': g.land -= 1; pay(s, head(s, p), CL(LAND_PRICE), 'Property', 'A terrace given up'); return 'Done.';
    case 'i_army': g.career = { track: 'army', rank: 0, since: s.year }; delete g.trade; p.trade = occupation(s, p); ext(p, 'fitness', 2); return 'You have joined your province’s company: a sling, a club, a quilted cotton tunic, and food from the storehouses all along the road.';
    case 'i_quipu': g.career = { track: 'quipu', rank: 0, since: s.year }; delete g.trade; p.trade = occupation(s, p); return 'Colours, knots and the distance between them — numbers in tens, hundreds and thousands, and the stories that go with them.';
    case 'i_promote': return promote(s, p);
    case 'i_leavecareer': delete g.career; p.trade = occupation(s, p); return 'You have gone home.';
    case 'i_campaign': return startCampaign(s, p);
    case 'i_drill': use(s, 'i_drill'); ext(p, 'fitness', 3); p.skills.archery = Math.min(100, (p.skills.archery ?? 0) + 2); return 'The sling, whirled and loosed, until you can hit a llama’s ear at fifty paces.';
    case 'i_chasqui': return startRun(s, p);
    case 'i_festival': use(s, 'i_festival'); stat(p, 'happiness', 5); return spanish(s) ? 'The saints carried through the square, with dancers in the old costumes in front of them.' : 'The Sapa Inca in the square at dawn, the sun greeted with chicha in golden cups, and the mummies of the old kings brought out to feast with everyone.';
    case 'i_pray': use(s, 'i_pray'); ext(p, 'stress', -3); stat(p, 'happiness', 2); return spanish(s) && g.baptised ? 'The mass in Latin, the sermon in Quechua.' : 'Coca leaves blown towards the mountain, and a little chicha poured for the earth.';
    case 'i_ayni': use(s, 'i_ayni'); ext(p, 'fitness', 2); for (const r of Object.values(p.rels)) if (r.kind === 'friend') r.aff = Math.min(100, r.aff + 2); g.standing = clamp(g.standing + 1); return 'Singing in the fields, chicha at midday. They will come to yours next week.';
    case 'i_coca': use(s, 'i_coca'); ext(p, 'stress', -3); return 'A wad of leaves in your cheek with a little lime, and the news of the ayllu.';
    case 'i_baptism': {
      g.baptised = true; p.flags.icBaptised = 1;
      const nm = rng.pick(man(p) ? CHRISTIAN.male : CHRISTIAN.female);
      if (!p.first.includes(' ')) p.first = `${nm} ${p.first}`;
      return `Water on your head, words in Latin. You are ${p.first} now.`;
    }
    case 'i_feast': use(s, 'i_feast'); spend(s, p, CL(1), 'A feast'); stat(p, 'happiness', 4); g.standing = clamp(g.standing + 1); for (const r of Object.values(p.rels)) if (r.kind === 'friend') r.aff = Math.min(100, r.aff + 3); return 'Great jars of chicha, roast guinea pig, and dancing.';
    case 'i_marry': return marry(s, p);
    default: return 'Not now.';
  }
}

function promote(s: GameState, p: Person): string {
  const g = IS(s);
  const rng = R(s);
  use(s, 'i_promote');
  const next = TRACKS[g.career!.track][g.career!.rank + 1]!;
  const chance = clamp(0.3 + (g.standing - next.standing) / 60 + (p.stats.smarts - (next.smarts ?? 40)) / 150, 0.06, 0.75);
  if (!rng.chance(chance)) { g.standing = clamp(g.standing - 1); return 'Another was preferred.'; }
  g.career!.rank += 1; g.career!.since = s.year;
  g.standing = clamp(g.standing + 5);
  p.trade = occupation(s, p);
  if (next.id === 'royal') { p.flags.icQuipu = 1; ext(p, 'fame', 8); }
  if (next.id === 'mamacona') p.flags.icMamacona = 1;
  log(s, `I became ${short(next)}.`, 'big');
  return `You are ${short(next)} now.`;
}

function marry(s: GameState, p: Person): string {
  const g = IS(s);
  const rng = R(s);
  use(s, 'i_marry');
  const sp = birth(s, { birthYear: s.year - (man(p) ? rng.int(16, 21) : rng.int(20, 26)), gender: man(p) ? 'female' : 'male', ayllu: g.ayllu });
  sp.sig = true; sp.flags.keep = 1;
  sp.trade = man(p) ? (g.cls === 'noble' ? 'A lady of the royal kin' : 'Weaver') : g.cls === 'noble' ? 'An Inca lord' : rng.pick(['Farmer', 'Llama herder', 'Stonemason', 'Potter']);
  relate(s, p, sp, 'spouse', 'spouse', rng.int(45, 75), rng.int(45, 75)); p.spouseId = sp.id; sp.spouseId = p.id;
  stat(p, 'happiness', 6);
  return spanish(s) ? `You married ${fullName(sp)} in the church, and then again, the old way, with the families.` : `You married ${fullName(sp)}. The ayllu built you a house in a few days, and the kuraka gave you a field to work.`;
}

// ------------------------------------------------------------ war (played as situations)
function startCampaign(s: GameState, p: Person): string {
  const g = IS(s);
  const rng = R(s);
  const w = warFor(s)!;
  use(s, 'i_campaign');
  const pick = (deck: string, taken: string[]) => { const pool = deckCards(s, deck).filter((c) => !taken.includes(c.id)); return pool.length ? rng.pick(pool).id : undefined; };
  const decks = ['ic_march', 'ic_battle', 'ic_named', 'ic_after'];
  const cards: string[] = [];
  for (const d of decks) { const id = d === 'ic_named' ? `ic_named.${w.card}` : pick(d, cards); if (id) cards.push(id); }
  const names = shiftNames(s, p);
  names.boss = w.id === 'siege' ? 'Manco Inca' : w.id === 'brothers' ? 'Atoc, Huáscar’s general' : 'Huayna Capac';
  s.shift = {
    kind: 'awqa', track: careerRank(g)?.id ?? 'warrior', decks, cards, step: 0, score: 0, ok: 0, perf: 0, earned: 0, names, notes: [],
    tier: Math.round(clamp(25 + g.campaigns * 4 + (p.skills.archery ?? 0) / 2 + (g.career?.rank ?? 0) * 6)),
    camp: { id: `${w.id}${s.year}`, name: w.name, where: w.where, days: 0, kind: 'soldier', won: w.won, role: 'archer', how: 'levy', valour: 0, plunder: 0, ransom: 0 },
  };
  return 'AWQA';
}
function finishCampaign(s: GameState, p: Person, sh: ActiveShift): string {
  const camp = sh.camp!;
  const g = IS(s);
  const rng = R(s);
  const w = warFor(s);
  const deadly = w?.deadly ?? 1;
  if (camp.fell || p.stats.health <= 0 || (!camp.won && rng.chance(0.06 * deadly) && !survivesAll(s, p))) {
    if (survivesAll(s, p)) p.stats.health = Math.max(15, p.stats.health);
    else { playerDies(s, `Killed in battle at ${camp.where}`); return 'You fell, far from your ayllu.'; }
  }
  g.campaigns += 1;
  p.flags.icCampaigns = (p.flags.icCampaigns ?? 0) + 1;
  if (w?.id === 'carangui') p.flags.icYahuarcocha = 1;
  if (w?.id === 'siege') p.flags.icSiege = 1;
  const reward = camp.won ? CL(camp.plunder * rng.int(1, 3) + 1) : 0;
  if (reward) pay(s, p, reward, 'War', 'Cloth from the Inca’s storehouses for your service');
  p.skills.archery = Math.min(100, (p.skills.archery ?? 0) + 3);
  g.standing = clamp(g.standing + Math.min(6, camp.valour * 2));
  const lines = reward ? [`The Sapa Inca rewarded the army with cloth: ${money(s, reward)} for you.`] : [];
  const next = INCA_ARMY[(g.career?.rank ?? 0) + 1];
  // a general (apu) was nearly always of the royal kin; a commoner needed many campaigns and great deeds
  const odds = next?.id === 'apu' ? (g.campaigns >= 5 ? (g.cls === 'noble' ? 0.15 : 0.04) + camp.valour * 0.03 : 0) : 0.25 + camp.valour * 0.1;
  if (g.career?.track === 'army' && next && g.standing >= next.standing && rng.chance(odds)) {
    g.career.rank += 1; g.career.since = s.year; p.trade = occupation(s, p);
    lines.push(`You have been made ${short(next).toLowerCase()}.`);
    if (next.id === 'apu') { p.flags.icApu = 1; ext(p, 'fame', 10); }
  }
  log(s, `I came back from ${camp.where}${camp.won ? ', victorious' : ''}.`, camp.won ? 'good' : 'neutral');
  return [camp.won ? 'Back from the war, victorious.' : 'Back from the war — not everyone is.', ...lines].join(' ');
}
SHIFT_HOOKS.awqa = finishCampaign;

// ------------------------------------------------------------ the chasqui (played as situations)
function startRun(s: GameState, p: Person): string {
  const g = IS(s);
  const rng = R(s);
  use(s, 'i_chasqui');
  const cards = rng.shuffle([...deckCards(s, 'ic_chasqui')]).slice(0, 3).map((c) => c.id);
  const names = shiftNames(s, p);
  names.boss = 'the runner before you';
  s.shift = {
    kind: 'chasqui', track: 'chasqui', decks: ['ic_chasqui'], cards, step: 0, score: 0, ok: 0, perf: 0, earned: 0, names, notes: [],
    tier: Math.round(clamp(25 + g.runs * 3 + p.ext.fitness / 4)),
    camp: { id: `run${s.year}`, name: 'The royal road', where: 'the royal road', days: 1, kind: 'chasqui', won: true, role: 'soldier', how: 'volunteer', valour: 0, plunder: 0, ransom: 0 },
  };
  return 'CHASQUI';
}
function finishRun(s: GameState, p: Person, sh: ActiveShift): string {
  const g = IS(s);
  const camp = sh.camp!;
  g.runs += 1; p.flags.icChasqui = g.runs;
  const goods = CL(CHASQUI_PAY * (camp.valour >= 3 ? 1.5 : 1));
  pay(s, p, goods, 'Work', 'Food and cloth from the storehouse at your post');
  g.standing = clamp(g.standing + (camp.valour >= 3 ? 2 : 1));
  ext(p, 'fitness', 2);
  return camp.valour >= 3 ? 'The message reached Cusco in record time. The overseer of the road knows your name.' : 'You handed on the quipu and the message, and walked home.';
}
SHIFT_HOOKS.chasqui = finishRun;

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
export function incaYear(s: GameState): string[] {
  const p = player(s);
  if (!p.alive) return [];
  const g = IS(s);
  if (s.shift) autoShift(s);
  if (!p.alive) return g.news;
  const accounts = yearMoney(s, p);
  snapshot(s, s.year % 10 === 0 ? 'decade' : 'year', `New year ${s.year + 1}`);
  s.prevUse = s.yearUse; s.yearUse = {};
  s.year += 1;
  s.journal.push({ year: s.year, age: ageOf(s, p), lines: [] });
  g.news = accounts ? [accounts] : [];
  if (g.famine) g.famine -= 1;
  if (R(s).chance(0.03)) { g.famine = 1; news(s, R(s).pick(['Frost in the night killed the maize before it ripened.', 'Hail flattened the fields.', 'The rains did not come.']), 'bad'); }
  if (g.history === 'alternate') rollAlt(s);
  people(s, p);
  if (!p.alive) return g.news;
  chronicle(s, p);
  if (!p.alive) return g.news;
  potosiDraft(s, p);
  if (!p.alive) return g.news;
  if (ageOf(s, p) === 7 || ageOf(s, p) === 14) p.trade = occupation(s, p);
  rollEraEvents(s);
  checkAchievements(s);
  return g.news;
}

/** From 1573, one man in seven from every village was sent to the silver mines at Potosí for a year. */
function potosiDraft(s: GameState, p: Person): void {
  const g = IS(s);
  const age = ageOf(s, p);
  if (g.history !== 'historical' || s.year < 1574 || !man(p) || age < 18 || age > 50 || g.cls === 'noble' || g.cls === 'kuraka') return;
  const rng = R(s);
  if (!rng.chance(1 / 7)) return;
  news(s, 'Your turn has come for the mita at Potosí: a year in the silver mines, a month’s walk to the south.', 'bad');
  if (!survivesAll(s, p) && rng.chance(0.04)) { playerDies(s, 'Killed in the mines at Potosí'); return; }
  stat(p, 'health', -12);
  const lost = Math.round(Math.max(0, purse(s, p)) * 0.3);
  if (lost) spend(s, p, lost, 'A year away at Potosí');
  p.flags.icPotosi = 1;
  news(s, `You came back from Potosí coughing, with your wages spent on food and the journey. The household lost ${money(s, lost)} while you were away.`, 'bad');
}

function yearMoney(s: GameState, p: Person): string {
  const g = IS(s);
  const rng = R(s);
  const h = head(s, p);
  const hh = household(s, h).reduce((n, x) => n + (ageOf(s, x) < 14 ? 0.5 : 1), 0);
  const notes: string[] = [];
  let income = 0;
  const lean = hungry(s) ? 0.5 : 1;
  const war = g.history === 'historical' && [1531, 1532, 1536].includes(s.year) ? 0.5 : 1;
  if (g.land > 0) {
    const crop = Math.round(CL(g.land * LAND_YIELD) * rng.float(0.75, 1.15) * lean * war);
    if (crop > 0) { pay(s, h, crop, 'Farm', spanish(s) ? 'Maize and potatoes, after tribute to the encomendero' : 'Maize and potatoes, after the Inca’s and the sun’s fields are worked'); income += crop; }
  }
  if (g.trade && ageOf(s, p) >= 14) {
    const t = INCA_TRADE_BY_ID[g.trade.id]!;
    const earn = Math.round(CL(t.pay * (0.4 + g.trade.skill / 80) * (useCount(s, 'i_work') ? 1.25 : 1) * war * (t.id === 'farmer' ? lean : 1)));
    pay(s, h, earn, 'Work', `A year as a ${t.name.toLowerCase()}`); income += earn;
    g.trade.skill = Math.min(100, g.trade.skill + 1);
  }
  const r = careerRank(g);
  if (r && r.pay > 0) { const earn = CL(r.pay); pay(s, h, earn, 'Work', `As ${short(r)}`); income += earn; }
  else if (!g.trade && !g.career && ageOf(s, p) >= 16 && g.land < 4) { const earn = Math.round(CL(rng.float(7, 9)) * lean); pay(s, h, earn, 'Work', spanish(s) ? 'Labour for the Spaniards' : 'Work on the ayllu’s fields and the state’s'); income += earn; }
  if (g.cls === 'kuraka' || g.cls === 'noble') { const gift = Math.round(CL(g.cls === 'noble' ? 12 : 6) * (spanish(s) ? 0.5 : 1)); pay(s, h, gift, 'Work', spanish(s) ? 'Your due as a native lord' : 'Gifts of cloth and service from the Inca'); income += gift; }
  const sp = person(s, h.spouseId);
  if (sp?.alive && ageOf(s, sp) >= 16 && ageOf(s, sp) <= 62 && g.cls !== 'noble') {
    const [lo, hi] = man(sp) ? ({ farmer: [8, 10], herder: [8, 10], artisan: [11, 14], kuraka: [8, 12] } as Record<string, [number, number]>)[g.cls] ?? [8, 10] : [3.5, 5];
    const add = Math.round(CL(rng.float(lo, hi)) * lean); pay(s, h, add, 'Work', `${sp.first}’s work`); income += add;
  }
  // before the conquest, the storehouses fed the people in a bad year
  const relief = hungry(s) && !spanish(s) && g.history === 'historical';
  const living = Math.round(CL(hh * 3.5 * (hungry(s) ? (relief ? 1.1 : 1.5) : 1) * (spanish(s) ? 1.15 : 1) + (g.cls === 'noble' ? 12 : g.cls === 'kuraka' ? 4 : 0)));
  pay(s, h, -living, 'Living', spanish(s) ? `Food, cloth and tribute for ${s.year}` : `Food and cloth for ${s.year}`);
  if (hungry(s)) notes.push(relief ? 'It was a hungry year — but the Inca’s storehouses were opened.' : 'It was a hungry year.');
  if (h.cash < 0) {
    notes.push('We had to ask the kuraka for help.');
    if (h.cash < -CL(20) && g.land > 0) { g.land -= 1; pay(s, h, CL(LAND_PRICE), 'Property', 'A terrace given up'); notes.push('We gave up a terrace.'); }
  }
  for (const t of notes) log(s, t, 'neutral');
  return [`${s.year}: ${money(s, income)} came in; the household used ${money(s, living)}.`, ...notes].join(' ');
}

function people(s: GameState, p: Person): void {
  const g = IS(s);
  const rng = R(s);
  const hunger = hungry(s) ? 1.6 : 1;
  const plague = g.history !== 'historical' ? 1 : s.year === 1527 ? 4 : s.year === 1546 || s.year === 1558 ? 2.5 : 1;
  for (const o of Object.values(s.people)) {
    if (!o.alive || o.id === p.id || o.country !== INCA_C) continue;
    const a = ageOf(s, o);
    const q = (a < 1 ? 0.13 : a < 5 ? 0.03 : a < 15 ? 0.006 : 0.009 * Math.exp(0.055 * (a - 20))) * hunger * plague;
    const fam = p.rels[o.id] && ['parent', 'child', 'spouse', 'sibling'].includes(p.rels[o.id]!.kind);
    if (rng.chance(Math.min(0.6, q)) && !(fam && cheatOn(s, 'protectFamily')))
    {
      o.alive = false; o.deathYear = s.year;
      o.deathCause = plague > 1 ? (s.year === 1527 ? 'Smallpox' : 'An epidemic') : a < 5 ? 'A fever' : a > 60 ? 'Old age' : rng.pick(['A fever', 'A cough', 'Childbirth', 'A fall in the mountains', 'Dysentery']);
      if (o.deathCause === 'Childbirth' && o.gender !== 'female') o.deathCause = 'A fever';
      if (p.rels[o.id]) news(s, `${fullName(o)} died (${o.deathCause.toLowerCase()}).`, fam ? 'bad' : 'neutral');
      if (fam) stat(p, 'happiness', -12);
      if (fam && p.parents.includes(o.id) && o.cash > 0) { pay(s, p, o.cash, 'Inheritance', `From ${fullName(o)}`); o.cash = 0; }
    }
  }
  const sp = person(s, p.spouseId);
  const mother = p.gender === 'female' ? p : sp?.gender === 'female' ? sp : undefined;
  const father = mother === p ? sp : p;
  if (sp?.alive && mother && father && ageOf(s, mother) >= 15 && ageOf(s, mother) <= 42 && rng.chance(0.28)) {
    const kid = birth(s, { birthYear: s.year, parents: [father, mother], ayllu: g.ayllu });
    kid.sig = true; kid.trade = 'Child'; kid.flags.keep = 1;
    if (spanish(s) && g.baptised) kid.first = `${rng.pick(kid.gender === 'male' ? CHRISTIAN.male : CHRISTIAN.female)} ${kid.first}`;
    relate(s, p, kid, 'child', 'parent', 90, 90);
    relate(s, sp, kid, 'child', 'parent', 90, 90);
    news(s, spanish(s) && g.baptised ? `${kid.first} was born, and baptised in the church.` : `${kid.first} was born. At two the hair will be cut for the first time, and the child given a name.`, 'big');
    if (mother === p && !survivesAll(s, p) && rng.chance(0.015)) { playerDies(s, 'Childbirth'); return; }
  }
  const age = ageOf(s, p);
  applyYearCheats(s, p);
  stat(p, 'health', ((86 - Math.max(0, age - 25) * 0.9) - p.stats.health) * 0.25);
  if (age > 30) stat(p, 'looks', -rng.float(0, 1.2));
  const q = (age < 1 ? 0.08 : age < 5 ? 0.02 : age < 15 ? 0.006 : 0.009 * Math.exp(0.055 * (age - 20))) * clamp(Math.exp((60 - p.stats.health) / 25), 0.4, 6) * hunger * Math.min(plague, 3);
  if (!survivesAll(s, p) && (p.stats.health <= 0 || rng.chance(Math.min(0.6, q)))) { playerDies(s, plague > 1 ? (s.year === 1527 ? 'Smallpox' : 'An epidemic') : age > 60 ? 'Old age' : rng.pick(['A fever', 'A fall in the mountains', 'Dysentery'])); return; }
  if (survivesAll(s, p) && p.stats.health <= 0) p.stats.health = 1;
}

function chronicle(s: GameState, p: Person): void {
  const g = IS(s);
  if (g.history !== 'historical') return;
  const rng = R(s);
  for (const c of INCA_CHRONICLE) {
    if (c.y !== s.year || g.seen.includes(c.id)) continue;
    g.seen.push(c.id);
    news(s, c.text, c.tone);
    switch (c.fx) {
      case 'civilwar': { const lost = Math.round(Math.max(0, purse(s, p)) * 0.15); if (lost) spend(s, p, lost, 'Taken in the war of the brothers'); break; }
      case 'cusco': {
        const lost = Math.round(Math.max(0, purse(s, p)) * 0.4);
        if (lost) spend(s, p, lost, 'Taken by the strangers');
        if (g.career?.track === 'aclla') { delete g.career; p.trade = occupation(s, p); news(s, 'The house of the chosen women has been broken open. The strangers took some of the women; you got away and went home.', 'bad'); }
        if (g.career?.track === 'army' && s.year > 1536) { delete g.career; p.trade = occupation(s, p); }
        p.flags.icConquest = 1;
        stat(p, 'happiness', -15);
        news(s, `The strangers took ${money(s, lost)} of our goods. ${g.cls === 'noble' ? 'Our house in the city has been given to a Spaniard.' : 'Our ayllu has been given to a Spaniard in encomienda: we owe him tribute now.'}`, 'bad');
        break;
      }
      case 'siege': if (rng.chance(0.06) && !survivesAll(s, p)) { playerDies(s, 'Killed in the siege of Cusco'); return; } break;
      case 'ash': g.famine = 2; break;
      case 'quake': { const lost = Math.round(Math.max(0, purse(s, p)) * 0.15); if (lost) spend(s, p, lost, 'Lost in the earthquake'); stat(p, 'health', -5); break; }
      default: break;
    }
  }
  if (s.year === 1537 && g.career?.track === 'army') { delete g.career; p.trade = occupation(s, p); news(s, 'The army has scattered. You have gone home to your ayllu.', 'neutral'); }
}

function rollAlt(s: GameState): void {
  const g = IS(s);
  const rng = R(s);
  g.altWar ??= {};
  if (rng.chance(0.2)) g.altWar[s.year] = rng.pick(['the peoples of the forest', 'the Mapuche', 'the northern chiefdoms', 'rebels in the Collao']);
  for (const k of Object.keys(g.altWar)) if (Number(k) < s.year - 3) delete g.altWar[Number(k)];
}

/** Plain numbers for the screen. */
export function incaView(s: GameState) {
  const g = IS(s);
  const p = player(s);
  const w = warFor(s);
  const r = careerRank(g);
  return {
    year: yearLabel(s.year), ruler: g.history === 'historical' ? incaRulerOf(s.year) : 'the Sapa Inca', cls: INCA_CLASS_NAME[g.cls], ayllu: g.ayllu,
    land: g.land, standing: Math.round(g.standing), trade: g.trade ? { ...g.trade, name: INCA_TRADE_BY_ID[g.trade.id]!.name } : undefined,
    career: r ? short(r) : undefined, war: w ? { name: w.name, where: w.where } : undefined, famine: hungry(s), spanish: spanish(s),
    runs: g.runs, campaigns: g.campaigns, baptised: !!g.baptised, news: g.news, purse: purse(s, p),
  };
}

export function incaHeir(s: GameState, h: Person): void {
  const g = IS(s);
  delete g.career;
  if (g.trade && INCA_TRADE_BY_ID[g.trade.id]!.who === 'men' && !man(h)) delete g.trade;
  if (g.trade && INCA_TRADE_BY_ID[g.trade.id]!.who === 'women' && man(h)) delete g.trade;
  g.runs = 0; g.campaigns = 0;
  if (h.first.includes(' ')) g.baptised = true; else delete g.baptised;
  g.standing = Math.round(g.standing * 0.6);
  h.trade = occupation(s, h);
}
ERA_HOOKS.incaHeir = incaHeir;
