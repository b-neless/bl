// Imperial Rio de Janeiro: a life from 1850, lived a year at a time, through the end
// of the slave trade, yellow fever, the Paraguayan War, the Free Womb, the
// abolitionists and the Golden Law, the Republic, the demolitions and the Vaccine
// Revolt, the Revolt of the Lash, samba and the Revolution of 1930. Work the streets
// for hire and play capoeira in the roda (both played as situations); go to war
// (played as situations); rise to Senator, to the Supreme Court, to general or
// admiral. The rules of the time apply: slavery until 1888, with the enslaved paying
// their owners a daily sum and buying their freedom when they can; children free
// from 1871; freed men barred from election under the Empire; capoeira a crime from
// 1890; the vote for the literate. Deterministic: R(s) only.
import type { GameState, Person, Gender, ActiveShift } from '../types.js';
import type { RjState } from './rjtypes.js';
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
  MR, RJ_START, RJ_C, RIO, FAZENDA, QUILOMBO, PETROPOLIS, RJ_CLASS_NAME, RJ_FAITH_NAME, rulerOf, slavery, freedomPrice, capoeiraBanned, RJ_CHRONICLE, rjWarIn,
  RJ_TRADES, RJ_TRADE_BY_ID, RJ_TRACKS, priceLevel, KEEP_ADULT, SCHOOL, FACULTY, JORNAL,
  type RjClass, type RjFaith, type RjWar, type RjRank,
} from '../../content/rio.js';

export function RJS(s: GameState): RjState { if (!s.rio) throw new Error('Not a Rio game'); return s.rio; }
export const yearLabel = (y: number): string => `${y}`;
const man = (p: Person) => p.gender === 'male';
const hist = (s: GameState) => RJS(s).history === 'historical';
export function careerRank(g: RjState): RjRank | undefined { return g.career ? RJ_TRACKS[g.career.track][g.career.rank] : undefined; }
const inRio = (g: RjState) => g.place === RIO;
const black = (p: Person) => !!p.flags.rjBlack;
const rich = (g: RjState) => g.cls === 'fazendeiro' || g.cls === 'court';

const NAMES = {
  male: ['José', 'João', 'Antônio', 'Manuel', 'Francisco', 'Joaquim', 'Luís', 'Pedro', 'Domingos', 'Sebastião', 'Benedito', 'Raimundo'],
  female: ['Maria', 'Ana', 'Francisca', 'Joana', 'Rita', 'Luísa', 'Isabel', 'Rosa', 'Benedita', 'Teresa', 'Josefa', 'Hilária'],
  africanMale: ['Benedito', 'Cosme', 'Damião', 'Domingos', 'Antônio Mina', 'João Congo', 'Bento', 'Ciríaco'],
  africanFemale: ['Benedita', 'Rosa', 'Luísa Mahin', 'Ciata', 'Felicidade', 'Esperança', 'Maria Angola', 'Joaquina'],
};
const SURNAMES: Record<RjClass, readonly string[]> = {
  enslaved: ['da Conceição', 'do Rosário', 'de Jesus', 'dos Santos', 'do Nascimento', 'da Silva'],
  liberto: ['da Conceição', 'do Rosário', 'de Jesus', 'dos Santos', 'do Nascimento', 'da Silva', 'Pereira'],
  portuguese: ['Fernandes', 'Gonçalves', 'Rodrigues', 'Teixeira', 'Pinto', 'Ferreira', 'Carvalho', 'Moreira'],
  fazendeiro: ['Teixeira Leite', 'Werneck', 'Ribeiro de Avelar', 'Souza Breves', 'Faro', 'Gomes Leal'],
  court: ['Paranhos', 'Nabuco', 'Cavalcanti', 'Taunay', 'Ottoni', 'Saraiva', 'Andrada', 'Sodré'],
};
function birth(s: GameState, o: { birthYear: number; gender?: Gender; parents?: Person[]; place: string; first?: string; last?: string; cls: RjClass; black?: boolean }): Person {
  const x = makePerson(s, { birthYear: o.birthYear, country: RJ_C, city: o.place, wealthClass: 1, ...(o.parents ? { parents: o.parents } : {}), ...(o.gender ? { gender: o.gender } : {}), ...(o.first ? { first: o.first } : {}) });
  const blk = o.black ?? !!o.parents?.some((q) => q.flags.rjBlack);
  if (!o.first) {
    const taken = takenNames(s, o.parents ?? []);
    const base = x.gender === 'male' ? (blk && R(s).chance(0.5) ? NAMES.africanMale : NAMES.male) : (blk && R(s).chance(0.5) ? NAMES.africanFemale : NAMES.female);
    const pool = base.filter((n) => !taken.has(n));
    x.first = R(s).pick(pool.length ? pool : base);
  }
  x.last = o.last ?? R(s).pick(SURNAMES[o.cls]);
  if (blk) x.flags.rjBlack = 1;
  if (!o.parents?.length) { const rng = R(s); x.look.skin = blk ? rng.int(3, 5) : rng.int(0, 2); x.look.hairColor = blk ? 0 : rng.int(0, 3); x.look.eyes = blk ? 0 : rng.pick([0, 0, 1, 2]); }
  return x;
}
function distinct(s: GameState, x: Person, me: Person): void {
  if (x.first !== me.first) return;
  x.first = R(s).pick((x.gender === 'male' ? NAMES.male : NAMES.female).filter((n) => n !== me.first));
}

// ------------------------------------------------------------ a new life
export interface RjStart { seed?: number; first?: string; gender?: Gender; cls?: RjClass; faith?: RjFaith; start?: 'born' | 'youth' | 'adult'; history?: 'historical' | 'alternate' }
const START: Record<RjClass, { cash: number; standing: number; trade?: string; womanTrade?: string; father: string; place: string }> = {
  enslaved: { cash: 20, standing: 0, trade: 'carregador', womanTrade: 'quitandeira', father: 'A porter, enslaved', place: RIO },
  liberto: { cash: 60, standing: 10, trade: 'barbeiro', womanTrade: 'quitandeira', father: 'A freed barber', place: RIO },
  portuguese: { cash: 40, standing: 10, trade: 'caixeiro', womanTrade: 'costureira', father: 'A shopkeeper in Porto', place: RIO },
  fazendeiro: { cash: 40000, standing: 55, father: 'A coffee planter', place: FAZENDA },
  court: { cash: 15000, standing: 50, father: 'A counsellor of state', place: RIO },
};

export function newRjGame(o: RjStart = {}): GameState {
  const seed = (o.seed ?? Math.floor(Math.random() * 2 ** 31)) >>> 0;
  const s = emptyState(seed, RJ_START);
  s.era = 'rio';
  const rng = R(s);
  const cls: RjClass = o.cls ?? 'liberto';
  const faith: RjFaith = o.faith === 'candomble' ? 'candomble' : 'catholic';
  const st = START[cls];
  const place = st.place;
  const blk = cls === 'enslaved' || cls === 'liberto';
  const myAge = o.start === 'born' ? 0 : o.start === 'adult' ? 20 : 16;
  const fam = rng.pick(SURNAMES[cls]);
  const father = birth(s, { birthYear: RJ_START - myAge - rng.int(22, 36), gender: 'male', place, last: fam, cls, black: blk });
  const mother = birth(s, { birthYear: RJ_START - myAge - rng.int(17, 26), gender: 'female', place, last: fam, cls, black: blk });
  relate(s, father, mother, 'spouse', 'spouse', rng.int(40, 75)); father.spouseId = mother.id; mother.spouseId = father.id;
  const me = birth(s, { birthYear: RJ_START - myAge, parents: [father, mother], place, last: fam, cls, ...(o.gender ? { gender: o.gender } : {}), ...(o.first ? { first: o.first } : {}) });
  s.playerId = me.id; me.wasPlayer = true; me.sig = true;
  relate(s, me, father, 'parent', 'child', 70, 80);
  relate(s, me, mother, 'parent', 'child', 80, 85);
  for (let i = 0; i < rng.int(1, 4); i++) {
    const sb = birth(s, { birthYear: Math.max(mother.birthYear + 15, RJ_START - rng.int(Math.max(0, myAge - 8), myAge + 8)), parents: [father, mother], place, last: fam, cls });
    if (ageOf(s, sb) < 0) continue;
    relate(s, me, sb, 'sibling', 'sibling', rng.int(45, 80)); sb.sig = true; sb.flags.keep = 1;
  }
  for (const x of [father, mother]) { x.sig = true; x.flags.keep = 1; }
  father.trade = st.father;
  mother.trade = cls === 'enslaved' ? 'A street seller, enslaved' : cls === 'liberto' ? 'Street seller' : cls === 'portuguese' ? 'Keeping house in Porto' : 'Keeping house';
  const patron = birth(s, { birthYear: RJ_START - rng.int(40, 58), gender: 'male', place, cls: blk ? 'court' : cls === 'portuguese' ? 'portuguese' : cls });
  patron.trade = cls === 'enslaved' ? 'Your owner, a merchant' : cls === 'liberto' ? 'The judge of the brotherhood of the Rosary' : cls === 'portuguese' ? 'Your uncle, who owns the shop' : cls === 'fazendeiro' ? 'A baron, your father’s neighbour' : 'A minister of the Empire';
  distinct(s, patron, me);
  patron.sig = true; patron.flags.keep = 1; patron.cash = MR(50000);
  relate(s, me, patron, 'boss', 'coworker', cls === 'enslaved' ? 20 : 40, 35);
  for (let i = 0; i < 5; i++) {
    const n = birth(s, { birthYear: RJ_START - myAge - rng.int(-4, 10), place, cls: rich({ cls } as RjState) ? 'portuguese' : cls === 'portuguese' ? 'portuguese' : 'liberto', black: blk || (!rich({ cls } as RjState) && rng.chance(0.5)) });
    distinct(s, n, me);
    n.trade = ageOf(s, n) < 12 ? 'Child' : rng.pick(n.flags.rjBlack ? ['Porter', 'Street seller', 'Washerwoman', 'Barber', 'Stevedore'] : ['Shop clerk', 'Tailor', 'Shoemaker', 'Seamstress']);
    n.sig = true; n.flags.keep = 1;
    if (myAge >= 6) relate(s, me, n, 'friend', 'friend', rng.int(35, 65));
  }
  const adult = myAge >= 14;
  const tradeId = !adult ? undefined : man(me) ? st.trade : st.womanTrade;
  s.rio = {
    cls, faith, history: o.history ?? 'historical', place, standing: st.standing, campaigns: 0, rodas: 0, shifts: 0, seen: [], news: [],
    ...(cls === 'enslaved' ? { enslaved: true } : {}),
    ...(tradeId ? { trade: { id: tradeId, skill: 30, since: RJ_START } } : {}),
    ...(rich({ cls } as RjState) || cls === 'portuguese' ? { literate: true } : {}),
    ...(rich({ cls } as RjState) && man(me) && myAge >= 20 ? { learned: true } : {}),
    ...(cls === 'court' && man(me) && myAge >= 20 ? { career: { track: 'law' as const, rank: 1, since: RJ_START } } : {}),
  };
  if (myAge >= 16) me.cash = MR(st.cash); else father.cash = MR(st.cash);
  me.trade = occupation(s, me);
  log(s, `I was ${myAge ? `born ${myAge} years ago` : 'born'} ${place === FAZENDA ? 'on a coffee fazenda in the Paraíba valley' : 'in Rio de Janeiro, the capital of the Empire'}. ${RJ_CLASS_NAME[cls]}.`, 'big');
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
  for (const id of p.children) { const c = person(s, id); if (c?.alive && ageOf(s, c) < 14) out.push(c); }
  for (const id of p.parents) { const c = person(s, id); if (c?.alive && ageOf(s, c) >= 60) out.push(c); }
  return out;
}
function supported(s: GameState, p: Person): boolean { return ageOf(s, p) < 14 && p.parents.some((id) => person(s, id)?.alive); }
function head(s: GameState, p: Person): Person { if (!supported(s, p)) return p; return p.parents.map((id) => person(s, id)).find((x) => x?.alive) ?? p; }
function spend(s: GameState, p: Person, f: number, what: string): void { const h = head(s, p); if (h === p) pay(s, p, -f, 'Living', what); else h.cash -= f; }
function purse(s: GameState, p: Person): number { return head(s, p).cash; }
function news(s: GameState, t: string, tone: 'good' | 'bad' | 'neutral' | 'big' = 'neutral'): void { log(s, t, tone); RJS(s).news.push(t); }
const P$ = (s: GameState, n: number) => Math.round(MR(n) * (hist(s) ? priceLevel(s.year) : 1));
const studying = (s: GameState) => (RJS(s).studyUntil ?? 0) > s.year;
const enslaved = (s: GameState) => !!RJS(s).enslaved && (!hist(s) || slavery(s.year));
export function placeName(_s: GameState, g: RjState): string { return g.place; }
export function occupation(s: GameState, p: Person): string {
  const g = RJS(s);
  const age = ageOf(s, p);
  if (g.prison) return 'A prisoner on Fernando de Noronha';
  if (age < 6) return 'Child';
  if (studying(s)) return g.faculty ? (g.career?.track === 'law' ? 'Law student at São Paulo' : 'Student at the Faculty of Medicine') : 'At primary school';
  const r = careerRank(g);
  if (r) return r.title;
  if (enslaved(s)) return g.trade && RJ_TRADE_BY_ID[g.trade.id]!.kind === 'ganho' ? `Escravo de ganho — ${RJ_TRADE_BY_ID[g.trade.id]!.name.toLowerCase()}` : age < 12 ? 'An enslaved child' : 'Enslaved in the house';
  if (age < 12) return 'Child';
  if (g.trade) return RJ_TRADE_BY_ID[g.trade.id]!.name;
  if (g.place === QUILOMBO) return 'Quilombola';
  if (rich(g)) return man(p) ? (g.cls === 'fazendeiro' ? 'Coffee planter' : 'A gentleman') : 'Keeping house';
  return man(p) ? 'Day labourer' : 'Keeping house';
}
export function warFor(s: GameState, y = s.year): RjWar | undefined {
  const g = RJS(s);
  const navy = g.career?.track === 'navy';
  if (g.history === 'historical') return rjWarIn(y, navy);
  const c = g.altWar?.[y];
  return c ? { id: `alt${y}`, from: y, to: y, name: `War with ${c}`, where: c, card: 'alt', won: true } : undefined;
}
const hard = (s: GameState) => (RJS(s).hard ?? 0) > 0;
/** Who may vote: free men with an income under the Empire; the literate from 1881. */
export function canVote(s: GameState, p: Person): string | undefined {
  const g = RJS(s);
  if (enslaved(s)) return 'You are not free.';
  if (!man(p)) return 'Women may not vote.';
  if (ageOf(s, p) < 21) return 'You must be twenty-one.';
  if (g.prison) return 'You are in prison.';
  if (hist(s) && s.year >= 1881 && !g.literate) return 'Since the Saraiva law of 1881, only men who can read and write may vote.';
  return undefined;
}
function makeFree(s: GameState, p: Person, how: string): void {
  const g = RJS(s);
  delete g.enslaved;
  p.flags.rjFree = 1;
  g.standing = clamp(g.standing + 5);
  p.trade = occupation(s, p);
  news(s, how, 'big');
  log(s, 'I am free.', 'big');
}

// ------------------------------------------------------------ actions
export interface RjAction { id: string; label: string; group: string; locked?: string; hint?: string }
export function rjActions(s: GameState, p: Person): RjAction[] {
  const out: RjAction[] = [];
  const add = (id: string, label: string, group: string, locked?: string, hint?: string) => out.push({ id, label, group, ...(locked ? { locked } : {}), ...(hint ? { hint } : {}) });
  if (!p.alive) return out;
  const g = RJS(s);
  const age = ageOf(s, p);
  const y = s.year;
  const H$ = hist(s);
  if (s.shift?.kind === 'ganho' || s.shift?.kind === 'roda' || s.shift?.kind === 'voluntario') { add('rj_continue', s.shift.kind === 'ganho' ? 'Back to the streets' : s.shift.kind === 'roda' ? 'Back into the roda' : 'Back to the war', 'Now'); return out; }
  const once = (k: string, n = 1) => (useCount(s, k) >= n ? 'Done this year.' : undefined);
  const cash = purse(s, p);
  if (g.prison) {
    add('rj_wait', 'Break stones on the island', 'Prison', once('rj_wait'), `Years left: ${g.prison}.`);
    return out;
  }
  const W = 'Work';
  const unfree = enslaved(s);
  if (age < 6) add('rj_play', 'Play in the street', W, once('rj_play', 2));
  else if (age < 12 && !studying(s)) {
    if (!g.literate) add('rj_school', 'Go to primary school', W, unfree ? 'The law of 1854 bars enslaved children from public schools.' : cash < P$(s, SCHOOL) ? `You need ${money(s, P$(s, SCHOOL))}.` : undefined, 'Reading, writing, sums and the catechism — the key to the vote, after 1881.');
    add('rj_chores', unfree ? 'Fetch water from the fountain for the house' : g.place === FAZENDA ? 'Run errands on the fazenda' : 'Carry water and sell sweets', W, once('rj_chores'));
  }
  if (studying(s)) add('rj_study', g.faculty ? 'Study for your examinations' : 'Learn your letters', W, once('rj_study'), `Until ${g.studyUntil}.`);
  else if (age >= 16 && age <= 25 && man(p) && g.literate && !g.learned && !unfree) add('rj_faculty', `Go to a faculty of law or medicine (${money(s, P$(s, FACULTY))})`, W, cash < P$(s, FACULTY) ? `You need ${money(s, P$(s, FACULTY))}.` : undefined, 'Five years at São Paulo, Recife or Rio: the bacharel’s ring, and a career.');
  if (unfree && age >= 12) {
    const B = 'Bondage';
    add('rj_brotherhood', 'Join the brotherhood of Our Lady of the Rosary', B, g.brotherhood ? 'You are a brother already.' : undefined, 'The Black brotherhood: a church, a burial, feasts — and a fund that helps its members buy their freedom.');
    const price = Math.round(P$(s, freedomPrice(y)) * (g.brotherhood ? 0.7 : 1));
    add('rj_alforria', `Buy your freedom (${money(s, price)})`, B, cash < price ? `Your owner asks ${money(s, price)}.` : undefined, 'A carta de alforria, signed before a notary: the paper that makes you free.');
    if (age >= 16) add('rj_run', 'Run away to a quilombo', B, once('rj_run'), H$ && y >= 1886 ? 'The abolitionists are hiding runaways all over the city now.' : 'The capitães do mato hunt runaways for the reward.');
    if (H$ && man(p) && age >= 18 && y >= 1865 && y <= 1869) add('rj_volunteer', 'Go to war in your owner’s place, and be freed', B, undefined, 'Owners are freeing men to send as Volunteers of the Fatherland.');
  }
  if (!studying(s) && age >= 12) {
    const r = careerRank(g);
    if (g.trade && !r) {
      const t = RJ_TRADE_BY_ID[g.trade.id]!;
      add('rj_work', `Work every hour as a ${t.name.toLowerCase()} (skill ${Math.round(g.trade.skill)})`, W, once('rj_work'), unfree ? 'Your owner takes most of it.' : 'More money and skill, at a cost to your health.');
      if (t.kind === 'ganho') add('rj_ganho', unfree ? 'Work the streets for hire' : 'Work the streets', W, once('rj_ganho') ?? (inRio(g) ? undefined : 'The streets are in the city.'), `Days on the streets: ${g.shifts}.`);
      if (!unfree) add('rj_quit', 'Give up your work', W);
    } else if (!r && !unfree && g.place !== QUILOMBO) {
      for (const t of RJ_TRADES) {
        const lock = t.farm && g.place !== FAZENDA ? 'Only in the country.' : !t.farm && g.place === FAZENDA ? 'You must go to the city for that.' : t.who === 'men' && !man(p) ? 'Men’s work, in these years.' : t.who === 'women' && man(p) ? 'Women’s work, in these years.'
          : t.cls && !t.cls.includes(g.cls) ? (t.id === 'caixeiro' ? 'The Portuguese shops hire Portuguese boys.' : 'You need capital and connections.') : t.learned && !g.learned ? 'You need a degree.' : t.literate && !g.literate ? 'You need to read and write.' : t.min && p.stats.smarts < t.min ? `Needs smarts ${t.min}.` : t.from && H$ && y < t.from ? `Not until ${t.from}.` : rich(g) && t.pay < 800 ? 'Not for your family.' : undefined;
        add(`rj_trade:${t.id}`, `Take up work: ${t.name.toLowerCase()}`, 'Find work', lock, t.desc);
      }
    }
  }
  // --- moving
  const G = 'Moving';
  if (age >= 16 && !unfree) {
    const move = once('rj_moveyear');
    if (g.place !== RIO) add('rj_torio', g.place === QUILOMBO ? 'Come down from the quilombo to the city' : 'Go to the city', G, move ?? (g.place === QUILOMBO && H$ && slavery(y) ? 'Not while you could still be taken back.' : undefined));
    if (g.place !== FAZENDA && g.place !== QUILOMBO) add('rj_tofazenda', g.cls === 'fazendeiro' ? 'Go back to the fazenda' : 'Go to work on a coffee fazenda', G, move ?? (g.cls === 'fazendeiro' || (H$ && y >= 1888) ? undefined : 'The fazendas are worked by the enslaved.'));
    if (rich(g) && g.place !== PETROPOLIS) add('rj_topetropolis', 'Spend the summer at Petrópolis', G, move, 'The Emperor’s summer town in the mountains, away from the fever.');
  }
  // --- the city
  const CT = 'The city';
  if (inRio(g) && man(p) && age >= 12) add('rj_roda', 'Play capoeira in the roda', CT, once('rj_roda'), H$ && capoeiraBanned(y) ? 'A crime since 1890 — the police are watching.' : 'The berimbau, the ginga — and the maltas, the gangs of the parishes.');
  if (H$ && inRio(g) && age >= 16 && y >= 1880 && y < 1888) add('rj_abolition', 'Go to an abolitionist meeting', CT, once('rj_abolition'), 'Nabuco, Patrocínio, André Rebouças — speeches, collections, and runaways hidden in the back rooms.');
  if (age >= 21) add('rj_vote', 'Vote at the parish election', CT, once('rj_vote') ?? canVote(s, p), 'At the church door, out loud, with the police and the capangas watching.');
  if (rich(g) && age >= 30 && H$ && y < 1889) add('rj_title', `Petition the Emperor for a title (${money(s, P$(s, 2000))})`, CT, once('rj_title') ?? (g.standing < 75 ? 'You need standing 75.' : cash < P$(s, 2000) ? `A gift to the Treasury of ${money(s, P$(s, 2000))} is expected.` : p.flags.rjBaron ? 'You are a baron already.' : undefined), 'Barons of coffee, of cotton, of anything: the Emperor sells titles, and planters buy them.');
  // --- careers
  const C = 'Careers';
  const r = careerRank(g);
  if (g.career && r) {
    const t = g.career.track;
    const next = RJ_TRACKS[t][g.career.rank + 1];
    if (next && ((t !== 'army' && t !== 'navy') || g.career.rank >= 2) && !(t === 'law' && g.career.rank === 0)) add('rj_promote', `Seek promotion: ${next.title}`, C, once('rj_promote')
      ?? (y - g.career.since < (t === 'army' || t === 'navy' ? 2 : 4) ? `You have been ${r.title.toLowerCase()} only since ${g.career.since}.` : undefined)
      ?? (t === 'politics' && H$ && y < 1889 && p.flags.rjFree ? 'Under the Empire, a freed slave may vote but may not be elected.' : undefined)
      ?? (t === 'politics' ? canVote(s, p) : undefined)
      ?? ((t === 'army' || t === 'navy') && next.id === 'tenente' && !g.literate ? 'Officers must read and write.' : undefined)
      ?? (g.standing < next.standing ? `You need standing ${next.standing}.` : next.smarts && p.stats.smarts < next.smarts ? `Needs smarts ${next.smarts}.` : undefined));
    add('rj_leavecareer', t === 'army' ? 'Leave the army' : t === 'navy' ? 'Leave the navy' : t === 'politics' ? 'Retire from politics' : 'Leave the law', C, (t === 'army' || t === 'navy') && g.career.until && g.career.until > y ? `You serve until ${g.career.until}.` : (t === 'army' || t === 'navy') && warFor(s) ? 'Not in wartime.' : undefined);
  } else if (age >= 16 && !unfree && g.place !== QUILOMBO) {
    add('rj_politics', 'Stand for the municipal council', C, canVote(s, p) ?? (g.standing < 15 ? 'You need standing 15.' : undefined), 'An elector of the parish first; then the council, the Chamber, the Senate.');
    add('rj_army', 'Enlist in the army', C, !man(p) ? 'Women did not enlist.' : age > 40 ? 'Too old.' : undefined, 'Recruited, more often than enlisted: the army takes vagrants, the poor and the freed.');
    add('rj_navy', 'Join the navy', C, !man(p) ? 'Women did not go to sea.' : age > 40 ? 'Too old.' : undefined, 'Mostly Black sailors, white officers, and the lash for discipline.');
  }
  const w = warFor(s);
  if ((g.career?.track === 'army' || g.career?.track === 'navy') && w) add('rj_campaign', `Go to war: ${w.where}`, 'War', useCount(s, 'rj_campaign') ? 'You have fought this year.' : undefined);
  else if (g.career?.track === 'army' || g.career?.track === 'navy') add('rj_drill', g.career.track === 'navy' ? 'Gun drill on the ironclad' : 'Drill at the barracks', 'War', once('rj_drill'));
  // --- faith
  const F = 'Faith';
  add('rj_mass', g.faith === 'candomble' ? 'Go to the terreiro' : 'Go to Mass', F, once('rj_mass'), g.faith === 'candomble' ? 'The drums, the orixás, and the mãe de santo — and, often, a police raid.' : undefined);
  if (g.faith === 'catholic' && black(p)) add('rj_faith:candomble', 'Go to the terreiro, and be initiated', F, once('rj_faith'));
  if (g.faith === 'candomble') add('rj_faith:catholic', 'Be baptised a Catholic', F, once('rj_faith'));
  // --- the town
  const T = 'The town';
  if (inRio(g)) {
    add('rj_carnival', H$ && y < 1880 ? 'Throw water at the entrudo' : 'Dance with a carnival cordão', T, once('rj_carnival'));
    add('rj_ouvidor', 'Walk on the Rua do Ouvidor', T, once('rj_ouvidor') ?? (enslaved(s) ? 'Not with a tray on your head — the shopkeepers will chase you off.' : undefined), 'French dressmakers, cafés, booksellers, and everyone who matters.');
    if (!H$ || y >= 1902) add('rj_football', 'Play football', T, once('rj_football'));
    if (!H$ || y >= 1905) add('rj_beach', 'Bathe in the sea at Copacabana', T, once('rj_beach'));
  }
  if (g.place === FAZENDA) add('rj_harvest', g.cls === 'fazendeiro' ? 'Ride out to see the harvest' : 'Go to the festa of São João', T, once('rj_harvest'));
  // --- home
  if (age >= 16 && !p.spouseId) add('rj_marry', 'Marry', 'Home & family', once('rj_marry') ?? (unfree ? undefined : studying(s) ? 'Not while you are a student.' : undefined));
  return out;
}

export function rjAct(s: GameState, p: Person, id: string): string {
  const a = rjActions(s, p).find((x) => x.id === id);
  if (!a) return 'Not now.';
  if (a.locked) return a.locked;
  const g = RJS(s);
  const rng = R(s);
  const [verb, arg] = id.split(':');
  switch (verb) {
    case 'rj_continue': return 'CONTINUE';
    case 'rj_wait': use(s, 'rj_wait'); stat(p, 'health', -4); return 'Sun, stone, and the sea all round.';
    case 'rj_play': use(s, 'rj_play'); stat(p, 'happiness', 3); return rng.pick(['You flew a kite from the hill.', 'You swam off the beach at Santa Luzia.', 'You played at capoeira with the older boys.']);
    case 'rj_school': spend(s, p, P$(s, SCHOOL), 'Primary school'); g.studyUntil = s.year + 4; p.trade = occupation(s, p); return 'A primary school: a slate, a primer, and a teacher with a palmatória for slow learners.';
    case 'rj_chores': use(s, 'rj_chores'); ext(p, 'fitness', 2); return 'Water jars from the Carioca fountain, up the hill on your head.';
    case 'rj_study': use(s, 'rj_study'); stat(p, 'smarts', 4); return g.faculty ? rng.pick(['Roman law, and the republican students’ newspaper.', 'Anatomy, at the Santa Casa.', 'Poetry and politics at the students’ boarding house.']) : 'A, B, C — and the catechism.';
    case 'rj_faculty': spend(s, p, P$(s, FACULTY), 'The faculty'); g.studyUntil = s.year + 5; g.faculty = true; g.career = { track: 'law', rank: 0, since: s.year }; delete g.trade; p.trade = occupation(s, p); return 'São Paulo: the law faculty in the old convent of São Francisco, five years, and the bacharel’s ring at the end.';
    case 'rj_brotherhood': g.brotherhood = true; g.standing = clamp(g.standing + 3); spend(s, p, P$(s, 5), 'The brotherhood’s fee'); return 'You have been received into the brotherhood of the Rosary: the white robe on feast days, a decent burial — and the fund.';
    case 'rj_alforria': { const price = Math.round(P$(s, freedomPrice(s.year)) * (g.brotherhood ? 0.7 : 1)); spend(s, p, price, 'The price of your freedom'); p.flags.rjAlforria = 1; makeFree(s, p, 'Your owner counted the money, and the notary wrote out your carta de alforria. You are a liberto now — free.'); return 'Free.'; }
    case 'rj_run': {
      use(s, 'rj_run');
      const odds = hist(s) && s.year >= 1886 ? 0.7 : 0.4;
      if (rng.chance(odds)) { g.place = QUILOMBO; p.city = g.place; p.flags.rjQuilombo = 1; delete g.trade; makeFree(s, p, hist(s) && s.year >= 1886 ? 'The abolitionists passed you from house to house, and up the hill to the quilombo at Leblon, among the camellias.' : 'Through the forest at night, to a quilombo in the hills: huts, gardens, and people who will not go back.'); return 'Away.'; }
      stat(p, 'health', -15); g.standing = clamp(g.standing - 3); g.place = FAZENDA; p.city = g.place; delete g.trade; p.trade = occupation(s, p);
      return 'A capitão do mato caught you on the road. You were flogged, and your owner sold you to a coffee fazenda up the valley.';
    }
    case 'rj_volunteer': makeFree(s, p, 'Your owner has freed you, to go to Paraguay in his place.'); g.career = { track: 'army', rank: 0, since: s.year, until: s.year + 4 }; delete g.trade; p.trade = occupation(s, p); return 'A uniform, a rifle, and a ship to the south.';
    case 'rj_trade': { const t = RJ_TRADE_BY_ID[arg!]!; g.trade = { id: t.id, skill: 15, since: s.year }; p.trade = occupation(s, p); return `You have taken up work: ${t.name.toLowerCase()}. ${t.desc}`; }
    case 'rj_work': use(s, 'rj_work'); stat(p, 'health', -3); g.trade!.skill = Math.min(100, g.trade!.skill + 4); return 'From before dawn until the bells ring the Ave Maria.';
    case 'rj_quit': delete g.trade; p.trade = occupation(s, p); return 'You have given it up.';
    case 'rj_ganho': use(s, 'rj_ganho'); return startShift(s, p, 'ganho');
    case 'rj_roda': use(s, 'rj_roda'); return startShift(s, p, 'roda');
    case 'rj_torio': moveTo(s, p, RIO); return 'The city: trams, bells, the smell of coffee and the sea, and a quarter of a million people.';
    case 'rj_tofazenda': moveTo(s, p, FAZENDA); if (g.cls !== 'fazendeiro') { g.trade = { id: hist(s) && s.year >= 1888 ? 'colono' : 'lavrador', skill: 20, since: s.year }; p.trade = occupation(s, p); } return 'The coffee hills of the Paraíba valley.';
    case 'rj_topetropolis': moveTo(s, p, PETROPOLIS); return 'Petrópolis: German gardens, cool air, the Imperial palace, and balls every week of the summer.';
    case 'rj_abolition': use(s, 'rj_abolition'); g.standing = clamp(g.standing + 1); stat(p, 'happiness', 3); return 'Speeches at the Teatro Polytheama, a band, and a collection to buy someone’s freedom on the spot.';
    case 'rj_vote': use(s, 'rj_vote'); p.flags.rjVote = (p.flags.rjVote ?? 0) + 1; if (rng.chance(0.15)) { stat(p, 'health', -6); return 'The capangas of the other party broke heads at the church door. You voted anyway.'; } return 'You gave your vote, out loud, at the church door.';
    case 'rj_title': spend(s, p, P$(s, 2000), 'A gift to the Treasury'); p.flags.rjBaron = 1; g.standing = clamp(g.standing + 6); ext(p, 'fame', 8); addFact(s, p.id, 'fame', 'was made a baron of the Empire', true, [], 7); return `The decree has been signed: you are the Baron of ${rng.pick(['Vassouras', 'Rio Bonito', 'Santa Justa', 'Pirai', 'Ubá', 'Itaguaí'])}. Coats of arms are extra.`;
    case 'rj_politics': g.career = { track: 'politics', rank: 0, since: s.year }; g.standing = clamp(g.standing + 2); return 'You are an elector of your parish. It is a beginning.';
    case 'rj_army': g.oldTrade = g.trade; delete g.trade; g.career = { track: 'army', rank: 0, since: s.year, until: s.year + 4 }; p.trade = occupation(s, p); return 'A uniform, a rifle, and the barracks at São Cristóvão.';
    case 'rj_navy': g.oldTrade = g.trade; delete g.trade; g.career = { track: 'navy', rank: 0, since: s.year, until: s.year + 4 }; p.trade = occupation(s, p); return 'A hammock, a ration of rum, and the lash for the slightest fault.';
    case 'rj_promote': return promote(s, p);
    case 'rj_leavecareer': { const was = g.career?.track; delete g.career; if ((was === 'army' || was === 'navy') && g.oldTrade) { g.trade = g.oldTrade; delete g.oldTrade; } p.trade = occupation(s, p); return 'You have left.'; }
    case 'rj_campaign': return startCampaign(s, p);
    case 'rj_drill': use(s, 'rj_drill'); ext(p, 'fitness', 3); p.skills.arms = Math.min(100, (p.skills.arms ?? 0) + 2); return 'Drill, drill, and more drill.';
    case 'rj_mass': use(s, 'rj_mass'); ext(p, 'stress', -3); stat(p, 'happiness', 2); if (g.faith === 'candomble' && hist(s) && s.year >= 1890 && rng.chance(0.08)) { stat(p, 'health', -4); return 'The police raided the terreiro in the middle of the ceremony, and broke the drums.'; } return g.faith === 'candomble' ? 'The drums all night, and the orixás coming down among the dancers.' : 'The Candelária, incense, and the whole city in its best clothes.';
    case 'rj_faith': use(s, 'rj_faith'); g.faith = arg as RjFaith; return arg === 'candomble' ? 'Weeks of seclusion, the head shaved, and a new name: you are a daughter or son of the saint.' : 'Baptised, with a godparent of good standing.';
    case 'rj_carnival': use(s, 'rj_carnival'); stat(p, 'happiness', 5); return hist(s) && s.year < 1880 ? 'Wax lemons full of water, flour, and the whole city soaked for three days.' : rng.pick(['A cordão of masked devils and kings, drums and whistles, down the Rua do Ouvidor.', 'Three days and nights of dancing, and Ash Wednesday at the end.']);
    case 'rj_ouvidor': use(s, 'rj_ouvidor'); stat(p, 'happiness', 2); return 'The French milliners, the bookshops, the Confeitaria Colombo, and the news of the day passed from café to café.';
    case 'rj_football': use(s, 'rj_football'); ext(p, 'fitness', 3); stat(p, 'happiness', 3); return 'A ball, a dusty field, and goalposts made of shirts.';
    case 'rj_beach': use(s, 'rj_beach'); stat(p, 'happiness', 4); return 'The new tunnel to Copacabana, the waves, and the sand burning your feet.';
    case 'rj_harvest': use(s, 'rj_harvest'); stat(p, 'happiness', 2); return g.cls === 'fazendeiro' ? 'The coffee red on the bushes, the terreiros of drying beans, and the overseer’s accounts.' : 'Bonfires, quentão, quadrilha dancing, and fireworks for São João.';
    case 'rj_marry': return marry(s, p);
    default: return 'Not now.';
  }
}

function moveTo(s: GameState, p: Person, place: string): void {
  const g = RJS(s);
  use(s, 'rj_moveyear');
  g.place = place; p.city = place;
  if (g.trade && RJ_TRADE_BY_ID[g.trade.id]!.farm && place !== FAZENDA) delete g.trade;
  p.trade = occupation(s, p);
}

function promote(s: GameState, p: Person): string {
  const g = RJS(s);
  const rng = R(s);
  use(s, 'rj_promote');
  const t = g.career!.track;
  const next = RJ_TRACKS[t][g.career!.rank + 1]!;
  const chance = clamp(0.3 + (g.standing - next.standing) / 60 + (p.stats.smarts - (next.smarts ?? 40)) / 150 + (rich(g) ? 0.08 : 0), 0.06, 0.75);
  if (!rng.chance(chance)) { g.standing = clamp(g.standing - 1); return t === 'politics' ? 'The other party controlled the count.' : 'Somebody else got it — somebody with a padrinho.'; }
  g.career!.rank += 1; g.career!.since = s.year; delete g.career!.until;
  g.standing = clamp(g.standing + 5);
  p.trade = occupation(s, p);
  if (next.id === 'senador') { p.flags.rjSenator = 1; ext(p, 'fame', 14); addFact(s, p.id, 'fame', hist(s) && s.year < 1889 ? 'was a senator of the Empire' : 'was a senator of the Republic', true, [], 8); }
  if (next.id === 'supremo' || next.id === 'general' || next.id === 'almirante') { ext(p, 'fame', 10); addFact(s, p.id, 'fame', `was ${next.title.toLowerCase()}`, true, [], 7); }
  log(s, `I became ${next.title}.`, 'big');
  return next.id === 'senador' ? (hist(s) && s.year < 1889 ? 'The Emperor chose your name from the list of three: you are a senator of the Empire, for life.' : 'You are a senator of the Republic.') : `You are ${next.title} now.`;
}

function marry(s: GameState, p: Person): string {
  const g = RJS(s);
  const rng = R(s);
  use(s, 'rj_marry');
  const sp = birth(s, { birthYear: s.year - (man(p) ? rng.int(16, 24) : rng.int(20, 32)), gender: man(p) ? 'female' : 'male', place: g.place, cls: g.cls, black: black(p) });
  sp.sig = true; sp.flags.keep = 1;
  if (!man(p)) p.last = sp.last;
  sp.trade = enslaved(s) ? 'Enslaved in another house' : man(p) ? (rich(g) ? 'Keeping house' : rng.pick(['Street seller', 'Washerwoman', 'Seamstress'])) : rich(g) ? (g.cls === 'fazendeiro' ? 'Coffee planter' : 'Bacharel') : rng.pick(['Porter', 'Barber', 'Stevedore', 'Shoemaker', 'Shop clerk']);
  relate(s, p, sp, 'spouse', 'spouse', rng.int(35, 70), rng.int(35, 70)); p.spouseId = sp.id; sp.spouseId = p.id;
  spend(s, p, P$(s, rich(g) ? 2000 : 20), 'The wedding');
  stat(p, 'happiness', 5);
  return `You married ${fullName(sp)}. ${enslaved(s) ? 'Your owners gave their consent; the priest married you in the church of the Rosary.' : rich(g) ? 'The Candelária, the Bishop, and a reception for three hundred.' : 'A Mass, a feast in the courtyard of the cortiço, and dancing until morning.'}`;
}

// ------------------------------------------------------------ the streets and the roda (played as situations)
function startShift(s: GameState, p: Person, kind: 'ganho' | 'roda'): string {
  const g = RJS(s);
  const rng = R(s);
  const deck = kind === 'ganho' ? 'rj_ganho' : 'rj_roda';
  const cards = rng.shuffle([...deckCards(s, deck)]).slice(0, 3).map((c) => c.id);
  const names = shiftNames(s, p);
  names.boss = kind === 'ganho' ? 'the captain of the porters’ gang' : 'the mestre';
  s.shift = {
    kind, track: g.trade?.id ?? kind, decks: [deck], cards, step: 0, score: 0, ok: 0, perf: 0, earned: 0, names, notes: [],
    tier: Math.round(clamp(25 + (g.trade?.skill ?? 0) / 2 + (kind === 'roda' ? g.rodas * 3 : g.shifts))),
    camp: { id: `${kind}${s.year}`, name: kind === 'ganho' ? 'A day on the streets' : 'The roda', where: kind === 'ganho' ? 'the streets' : 'the roda', days: 1, kind, won: true, role: 'soldier', how: 'volunteer', valour: 0, plunder: 0, ransom: 0 },
  };
  return kind === 'ganho' ? 'GANHO' : 'RODA';
}
function finishWork(s: GameState, p: Person, sh: ActiveShift): string {
  const g = RJS(s);
  const rng = R(s);
  const camp = sh.camp!;
  if (camp.fell || p.stats.health <= 0) {
    if (survivesAll(s, p)) p.stats.health = Math.max(15, p.stats.health);
    else { playerDies(s, sh.kind === 'ganho' ? 'Crushed under a load on the docks' : 'A razor, in a fight between maltas'); return sh.kind === 'ganho' ? 'The load slipped.' : 'A razor in the dark.'; }
  }
  if (sh.kind === 'ganho') {
    g.shifts += 1;
    if (g.trade) g.trade.skill = Math.min(100, g.trade.skill + 1 + camp.valour);
    const gross = Math.round(P$(s, 25) * (0.5 + camp.valour / 2));
    const keep = enslaved(s) ? Math.round(gross * (1 - JORNAL)) : gross;
    pay(s, p, keep, 'Work', enslaved(s) ? 'What you kept after your owner’s share' : 'A good day’s takings');
    return enslaved(s) ? `${money(s, gross)} earned. Your owner’s share is ${money(s, gross - keep)}; you kept ${money(s, keep)}, hidden in your clothes.` : camp.valour >= 3 ? `A very good day: ${money(s, gross)}.` : `A day like any other: ${money(s, gross)}.`;
  }
  g.rodas += 1;
  ext(p, 'fitness', 2);
  if (g.rodas >= 10) p.flags.rjMestre = 1;
  g.standing = clamp(g.standing + (camp.valour >= 3 ? 1 : 0));
  if (hist(s) && capoeiraBanned(s.year) && rng.chance(0.12) && !survivesAll(s, p)) { g.prison = 2; delete g.career; p.trade = occupation(s, p); return 'The police broke up the roda with sabres. You were taken, and sent to the island of Fernando de Noronha for two years.'; }
  return camp.valour >= 3 ? `The roda sang your name. ${g.rodas >= 10 ? 'They call you mestre now.' : ''}`.trim() : 'The berimbau stopped, and you were still standing.';
}
SHIFT_HOOKS.ganho = finishWork;
SHIFT_HOOKS.roda = finishWork;

// ------------------------------------------------------------ war (played as situations)
function startCampaign(s: GameState, p: Person): string {
  const g = RJS(s);
  const rng = R(s);
  const w = warFor(s)!;
  use(s, 'rj_campaign');
  const pick = (deck: string, taken: string[]) => { const pool = deckCards(s, deck).filter((c) => !taken.includes(c.id)); return pool.length ? rng.pick(pool).id : undefined; };
  const decks = ['rj_march', 'rj_battle', 'rj_named', 'rj_after'];
  const cards: string[] = [];
  for (const d of decks) { const id = d === 'rj_named' ? `rj_named.${w.card}` : pick(d, cards); if (id) cards.push(id); }
  const names = shiftNames(s, p);
  names.boss = g.career?.track === 'navy' ? 'the captain' : 'your colonel';
  s.shift = {
    kind: 'voluntario', track: careerRank(g)?.id ?? 'soldado', decks, cards, step: 0, score: 0, ok: 0, perf: 0, earned: 0, names, notes: [],
    tier: Math.round(clamp(25 + g.campaigns * 4 + (p.skills.arms ?? 0) / 2 + (g.career?.rank ?? 0) * 5)),
    camp: { id: `${w.id}${s.year}`, name: w.name, where: w.where, days: 0, kind: 'soldier', won: w.won, role: 'soldier', how: 'levy', valour: 0, plunder: 0, ransom: 0 },
  };
  return 'VOLUNTARIO';
}
function finishCampaign(s: GameState, p: Person, sh: ActiveShift): string {
  const camp = sh.camp!;
  const g = RJS(s);
  const rng = R(s);
  const w = warFor(s);
  const deadly = w?.deadly ?? 1;
  if (camp.fell || p.stats.health <= 0 || (rng.chance(0.035 * deadly) && !survivesAll(s, p))) {
    if (survivesAll(s, p)) p.stats.health = Math.max(15, p.stats.health);
    else { playerDies(s, rng.chance(0.4) ? (w?.id === 'dnog' ? 'The Spanish flu, at Dakar' : 'Cholera, in camp') : `Killed at ${camp.where}`); return 'Your name was in the lists of the dead in the Jornal do Commercio.'; }
  }
  g.campaigns += 1;
  p.flags.rjCampaigns = (p.flags.rjCampaigns ?? 0) + 1;
  if (hist(s) && s.year >= 1865 && s.year <= 1870) p.flags.rjVoluntario = 1;
  if (w?.id === 'riachuelo') p.flags.rjRiachuelo = 1;
  const lines: string[] = [];
  if (camp.valour >= 4 && rng.chance(0.15)) { p.flags.rjMedal = 1; ext(p, 'fame', 6); g.standing = clamp(g.standing + 8); lines.push('You have been decorated with the Order of the Rose.'); }
  p.skills.arms = Math.min(100, (p.skills.arms ?? 0) + 3);
  g.standing = clamp(g.standing + Math.min(6, camp.valour * 2));
  const track = g.career?.track;
  const next = track ? RJ_TRACKS[track][(g.career?.rank ?? 0) + 1] : undefined;
  if ((track === 'army' || track === 'navy') && next && g.career!.rank < 2 && g.standing >= next.standing && rng.chance(0.3 + camp.valour * 0.08)) {
    g.career!.rank += 1; g.career!.since = s.year; p.trade = occupation(s, p);
    lines.push(`You have been made ${next.title.toLowerCase()}.`);
  }
  log(s, `I came back from ${camp.where}.`, camp.won ? 'good' : 'neutral');
  return ['You came back.', ...lines].join(' ');
}
SHIFT_HOOKS.voluntario = finishCampaign;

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
export function rjYear(s: GameState): string[] {
  const p = player(s);
  if (!p.alive) return [];
  const g = RJS(s);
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
  if (g.prison) { g.prison -= 1; if (!g.prison) { delete g.prison; p.trade = occupation(s, p); news(s, 'Your sentence is served. You have come back from the island.', 'big'); } }
  if (g.studyUntil && s.year >= g.studyUntil) {
    const fac = !!g.faculty;
    delete g.studyUntil; delete g.faculty; stat(p, 'smarts', 3);
    if (fac) { g.learned = true; if (g.career?.track === 'law' && g.career.rank === 0) { g.career.rank = 1; g.career.since = s.year; } p.trade = occupation(s, p); news(s, 'You have your degree, and the ring with the red stone of a bacharel.', 'big'); }
    else { g.literate = true; news(s, 'You can read and write — not one Brazilian in five can.', 'big'); }
  }
  if ((g.career?.track === 'army' || g.career?.track === 'navy') && g.career.until && s.year >= g.career.until && g.career.rank < 3 && !warFor(s)) {
    delete g.career; if (g.oldTrade) { g.trade = g.oldTrade; delete g.oldTrade; } p.trade = occupation(s, p);
    news(s, 'Your service is over. You have come home.', 'neutral');
  }
  if (g.career && g.career.rank >= 1 && g.career.track !== 'army' && g.career.track !== 'navy' && !g.prison) g.standing = clamp(g.standing + (g.career.rank >= 2 ? 2 : 1));
  if (rng.chance(0.04)) { g.hard = 1; news(s, rng.pick(['A drought in the north, and refugees in the streets.', 'The price of beans and dried meat has doubled.', 'Yellow fever again this summer.']), 'bad'); }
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
  const g = RJS(s);
  const rng = R(s);
  const h = head(s, p);
  const house = household(s, h);
  const hh = house.reduce((n, x) => n + (ageOf(s, x) < 12 ? 0.4 : 1), 0);
  const notes: string[] = [];
  const H$ = hist(s);
  const y = s.year;
  const pl = H$ ? priceLevel(y) : 1;
  const lean = hard(s) ? 0.75 : 1;
  const unfree = enslaved(s);
  let income = 0;
  if (g.prison) notes.push('A year on the island.');
  else {
    if (g.trade && !studying(s) && ageOf(s, p) >= 12 && !g.career) {
      const t = RJ_TRADE_BY_ID[g.trade.id]!;
      const gross = Math.round(MR(t.pay * (0.55 + g.trade.skill / 120) * (useCount(s, 'rj_work') ? 1.2 : 1)) * pl * lean);
      const earn = unfree ? Math.round(gross * (1 - JORNAL)) : gross;
      pay(s, h, earn, 'Work', unfree ? `What you kept of a year’s ${t.name.toLowerCase()} work` : `A year as a ${t.name.toLowerCase()}`); income += earn;
      if (unfree) notes.push(`You earned ${money(s, gross)}; your owner took ${money(s, gross - earn)}.`);
      g.trade.skill = Math.min(100, g.trade.skill + 1);
    }
    const r = careerRank(g);
    if (r && r.pay) { const earn = Math.round(MR(r.pay) * pl); pay(s, h, earn, 'Work', `As ${r.title}`); income += earn; }
    if (!r && !g.trade && !studying(s) && ageOf(s, p) >= 16 && !rich(g) && !unfree) { const earn = Math.round(MR(man(p) ? rng.int(180, 240) : rng.int(110, 150)) * pl * lean); pay(s, h, earn, 'Work', g.place === QUILOMBO ? 'Gardens, fish and charcoal sold in the city' : man(p) ? 'Day labour' : 'Washing and selling sweets'); income += earn; }
  }
  if (g.cls === 'fazendeiro' && ageOf(s, p) >= 16 && g.place !== QUILOMBO) {
    const crop = H$ ? (y < 1888 ? 1 : y < 1896 ? 0.55 : y < 1906 ? 0.35 : y < 1929 ? 0.5 : 0.25) : 1;
    const r2 = Math.round(MR(rng.int(25000, 40000)) * crop * pl * lean);
    pay(s, h, r2, 'Property', 'The coffee harvest'); income += r2;
  }
  if (g.cls === 'court' && ageOf(s, p) >= 16) { const r2 = Math.round(MR(man(p) ? rng.int(2500, 4000) : rng.int(1500, 2500)) * pl); pay(s, h, r2, 'Property', 'Rents and government bonds'); income += r2; }
  const sp = person(s, h.spouseId);
  if (!unfree && sp?.alive && ageOf(s, sp) >= 15 && ageOf(s, sp) <= 60 && (!rich(g) || (g.cls === 'court' && man(sp)))) {
    const [lo, hi] = man(sp) ? (g.cls === 'court' ? [3000, 5000] : g.cls === 'portuguese' ? [300, 500] : [220, 300]) : [110, 170];
    const add = Math.round(MR(rng.int(lo, hi)) * pl * lean); pay(s, h, add, 'Work', `${sp.first}’s ${man(sp) ? 'earnings' : 'washing and selling'}`); income += add;
  }
  const kids = house.filter((x) => x !== p && ageOf(s, x) >= 10 && ageOf(s, x) < 14).length;
  if (!unfree && kids && !rich(g)) { const m = Math.round(MR(50) * pl * kids); pay(s, h, m, 'Work', 'The older children’s earnings'); income += m; }
  const keep = g.place === FAZENDA || g.place === QUILOMBO ? 0.7 : 1;
  const living = (unfree && h === p) || g.prison ? Math.round(MR(20) * pl) : Math.round(MR(10 + hh * KEEP_ADULT * keep) * pl + (g.cls === 'fazendeiro' ? MR(12000) * pl : g.cls === 'court' ? MR(man(h) ? 3000 : 1500) * pl : 0));
  pay(s, h, -living, 'Living', unfree && h === p ? 'A little extra food and clothing — your owner keeps you, barely' : `Beans, rice, dried meat, coffee and rent for ${y}${g.cls === 'fazendeiro' ? ', and the house in Rio and the carriage' : g.cls === 'court' ? ', and servants, the opera and the summer at Petrópolis' : ''}`);
  if (hard(s)) notes.push('A hard year.');
  if (h.cash < 0) notes.push('We owe the Portuguese grocer on the corner, in his little book.');
  for (const t of notes) log(s, t, 'neutral');
  return [`${y}: ${money(s, income)} came in; the household cost ${money(s, living)}.`, ...notes].join(' ');
}

function people(s: GameState, p: Person): void {
  const g = RJS(s);
  const rng = R(s);
  const y = s.year;
  const H$ = hist(s);
  const epidemic = H$ && inRio(g) && [1850, 1855, 1873, 1876, 1891, 1918].includes(y) ? 1.7 : 1;
  for (const o of Object.values(s.people)) {
    if (!o.alive || o.id === p.id || o.country !== RJ_C) continue;
    const a = ageOf(s, o);
    const q = (a < 1 ? 0.2 : a < 5 ? 0.04 : a < 15 ? 0.006 : 0.009 * Math.exp(0.06 * (a - 20))) * epidemic;
    const fam = p.rels[o.id] && ['parent', 'child', 'spouse', 'sibling'].includes(p.rels[o.id]!.kind);
    if (rng.chance(Math.min(0.6, q)) && !(fam && cheatOn(s, 'protectFamily'))) {
      o.alive = false; o.deathYear = y;
      o.deathCause = epidemic > 1 ? (y === 1918 ? 'The Spanish flu' : y === 1855 ? 'Cholera' : 'Yellow fever') : a < 5 ? rng.pick(['Fever', 'Smallpox', 'Worms']) : a > 65 ? 'Old age' : rng.pick(['Consumption', 'Yellow fever', 'Smallpox', 'Fever', 'Beriberi']);
      if (p.rels[o.id]) news(s, `${fullName(o)} died (${o.deathCause.toLowerCase()}).`, fam ? 'bad' : 'neutral');
      if (fam) stat(p, 'happiness', -12);
      if (fam && p.parents.includes(o.id) && o.cash > 0) { pay(s, p, o.cash, 'Inheritance', `From ${fullName(o)}`); o.cash = 0; }
    }
  }
  const sp = person(s, p.spouseId);
  const mother = p.gender === 'female' ? p : sp?.gender === 'female' ? sp : undefined;
  const father = mother === p ? sp : p;
  if (sp?.alive && mother && father && !g.prison && ageOf(s, mother) >= 15 && ageOf(s, mother) <= 42 && rng.chance(0.27)) {
    const kid = birth(s, { birthYear: y, parents: [father, mother], place: g.place, last: father.last, cls: g.cls });
    kid.sig = true; kid.trade = 'Child'; kid.flags.keep = 1;
    relate(s, p, kid, 'child', 'parent', 90, 90);
    relate(s, sp, kid, 'child', 'parent', 90, 90);
    const freeWomb = enslaved(s) && H$ && y >= 1871;
    news(s, `${kid.first} was born${freeWomb ? ' — free, by the Law of the Free Womb' : enslaved(s) ? ', into slavery' : ''}.`, 'big');
    if (mother === p && !survivesAll(s, p) && rng.chance(0.012)) { playerDies(s, 'Childbed'); return; }
  }
  const age = ageOf(s, p);
  applyYearCheats(s, p);
  stat(p, 'health', ((85 - Math.max(0, age - 25) * 0.85) - p.stats.health) * 0.25 - (enslaved(s) ? 1.5 : 0));
  if (age > 30) stat(p, 'looks', -rng.float(0, 1.1));
  const q = (age < 1 ? 0.12 : age < 5 ? 0.028 : age < 15 ? 0.005 : 0.0075 * Math.exp(0.06 * (age - 20))) * clamp(Math.exp((60 - p.stats.health) / 25), 0.4, 6) * epidemic * (enslaved(s) ? 1.3 : 1);
  if (!survivesAll(s, p) && (p.stats.health <= 0 || rng.chance(Math.min(0.6, q)))) { playerDies(s, epidemic > 1 ? (y === 1918 ? 'The Spanish flu' : 'Yellow fever') : age > 65 ? 'Old age' : rng.pick(['Consumption', 'Yellow fever', 'Fever'])); return; }
  if (survivesAll(s, p) && p.stats.health <= 0) p.stats.health = 1;
}

function chronicle(s: GameState, p: Person): void {
  const g = RJS(s);
  if (!hist(s)) return;
  for (const c of RJ_CHRONICLE) {
    if (c.y !== s.year || g.seen.includes(c.id)) continue;
    g.seen.push(c.id);
    news(s, c.text, c.tone);
    switch (c.fx) {
      case 'sexagenarian': if (g.enslaved && ageOf(s, p) >= 60) makeFree(s, p, 'At sixty, you are free under the new law — after three more years for your owner, which he has, in the end, forgiven.'); break;
      case 'aurea':
        if (g.enslaved) makeFree(s, p, 'The Golden Law: you are free. No one owns you. No one owes you anything, either — not land, not wages, not a word of apology.');
        if (g.cls === 'fazendeiro') { g.hard = Math.max(g.hard ?? 0, 2); news(s, 'The slave quarters on the fazenda are empty. The coffee is rotting on the bushes, and the bank wants its loan.', 'bad'); }
        break;
      case 'republic': if (p.flags.rjBaron) { g.standing = clamp(g.standing - 5); news(s, 'Titles of nobility are abolished. You are plain Senhor again.', 'neutral'); } break;
      case 'encilhamento': if (rich(g) && purse(s, p) > P$(s, 5000)) { const h = head(s, p); const lost = Math.round(h.cash * 0.3); h.cash -= lost; news(s, `Your shares in the Encilhamento companies are worthless: ${money(s, lost)} lost.`, 'bad'); } break;
      case 'cortico': if ((g.cls === 'liberto' || g.cls === 'enslaved') && inRio(g) && !g.enslaved) news(s, 'You have built a shack on the hillside, out of the timbers of the cortiço.', 'neutral'); break;
      case 'armada': if (inRio(g)) g.hard = Math.max(g.hard ?? 0, 1); break;
      case 'demolition': if (!rich(g) && inRio(g)) { g.hard = Math.max(g.hard ?? 0, 1); news(s, 'Your street is being knocked down for the new avenue. You have moved up the hill, to the favela.', 'bad'); } break;
      case 'crash': if (g.cls === 'fazendeiro') { const h = head(s, p); const lost = Math.round(Math.max(0, h.cash) * 0.4); h.cash -= lost; news(s, `Coffee at half price: you have lost ${money(s, lost)}.`, 'bad'); } break;
      default: break;
    }
  }
}

function rollAlt(s: GameState): void {
  const g = RJS(s);
  const rng = R(s);
  g.altWar ??= {};
  if (rng.chance(0.05)) g.altWar[s.year] = rng.pick(['Argentina', 'Paraguay', 'Uruguay', 'rebels in the south']);
  for (const k of Object.keys(g.altWar)) if (Number(k) < s.year - 3) delete g.altWar[Number(k)];
}

/** Plain numbers for the screen. */
export function rjView(s: GameState) {
  const g = RJS(s);
  const p = player(s);
  const w = warFor(s);
  const r = careerRank(g);
  const price = Math.round(P$(s, freedomPrice(s.year)) * (g.brotherhood ? 0.7 : 1));
  return {
    year: yearLabel(s.year), ruler: rulerOf(s.year), cls: RJ_CLASS_NAME[g.cls], faith: RJ_FAITH_NAME[g.faith], place: placeName(s, g),
    enslaved: enslaved(s), freedom: enslaved(s) ? money(s, price) : undefined, brotherhood: !!g.brotherhood, prison: g.prison, literate: !!g.literate, learned: !!g.learned, studying: g.studyUntil,
    standing: Math.round(g.standing), trade: g.trade ? { ...g.trade, name: RJ_TRADE_BY_ID[g.trade.id]!.name } : undefined, baron: !!p.flags.rjBaron,
    career: r?.title, war: w ? { name: w.name, where: w.where } : undefined, hard: hard(s), vote: !canVote(s, p),
    campaigns: g.campaigns, rodas: g.rodas, shifts: g.shifts, news: g.news, purse: purse(s, p),
  };
}

export function rjHeir(s: GameState, h: Person): void {
  const g = RJS(s);
  delete g.career; delete g.studyUntil; delete g.faculty; delete g.oldTrade; delete g.prison; delete g.brotherhood;
  if (g.enslaved && hist(s) && h.birthYear >= 1871) { delete g.enslaved; news(s, 'Born after the Law of the Free Womb, you have never been anyone’s property.', 'neutral'); }
  if (g.trade && RJ_TRADE_BY_ID[g.trade.id]!.who === 'men' && !man(h)) delete g.trade;
  if (g.trade && RJ_TRADE_BY_ID[g.trade.id]!.who === 'women' && man(h)) delete g.trade;
  if (g.trade && (RJ_TRADE_BY_ID[g.trade.id]!.learned || RJ_TRADE_BY_ID[g.trade.id]!.literate)) delete g.trade;
  delete g.learned;
  if (!rich(g) && g.cls !== 'portuguese') delete g.literate;
  g.campaigns = 0; g.rodas = 0; g.shifts = 0;
  g.standing = Math.round(g.standing * 0.7);
  h.trade = occupation(s, h);
}
ERA_HOOKS.rjHeir = rjHeir;
