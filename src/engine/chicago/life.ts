// Chicago from 1920: a life lived a year at a time through Prohibition and jazz,
// the Crash, the Depression and the New Deal, the Second World War and after.
// Work the killing floor or a desk in the Loop; play jazz on the South Side
// (gigs played as situations); run beer for the Outfit (runs played as
// situations); walk a beat; climb the machine from precinct captain to mayor;
// buy stocks, and watch them in 1929; go to war (campaigns played as situations).
// The neighbourhoods matter, as they did: Black families were last hired and
// first fired, kept to the Black Belt by covenants and the bank’s red lines,
// and only Black men were hired as Pullman porters. Women could vote from 1920;
// no woman sat on the City Council until 1971. Deterministic: R(s) only.
import type { GameState, Person, Gender, ActiveShift } from '../types.js';
import type { ChiState } from './chtypes.js';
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
  USD, CHI_START, CHI_C, CHI_CLASS_NAME, CHI_ORIGIN_NAME, CHI_HOOD, presidentOf, mayorOf, isMayoral, isPresidential, CHI_CHRONICLE, chiWarIn, CHI_TRADES, CHI_TRADE_BY_ID,
  CHI_TRACKS, marketReturn, layoffRisk, wageLevel, priceLevel, KEEP_ADULT, BUNGALOW, COLLEGE,
  type ChiClass, type ChiOrigin, type ChiWar, type ChiRank,
} from '../../content/chicago.js';

export function CS(s: GameState): ChiState { if (!s.chi) throw new Error('Not a Chicago game'); return s.chi; }
export const yearLabel = (y: number): string => `${y}`;
const man = (p: Person) => p.gender === 'male';
export function careerRank(g: ChiState): ChiRank | undefined { return g.career ? CHI_TRACKS[g.career.track][g.career.rank] : undefined; }
export function rankTitle(p: Person, r: ChiRank): string { return !man(p) && r.female ? r.female : r.title; }
const hist = (s: GameState) => CS(s).history === 'historical';
const dry = (s: GameState) => !hist(s) || (s.year >= 1920 && s.year <= 1933);
const SURNAMES: Record<ChiOrigin, readonly string[]> = {
  american: ['Smith', 'Johnson', 'Miller', 'Anderson', 'Wilson', 'Taylor', 'Moore', 'Clark', 'Lewis', 'Hall', 'Young', 'Wright'],
  irish: ['Kelly', 'Murphy', 'O’Brien', 'Sullivan', 'Daley', 'Ryan', 'Walsh', 'Kennedy', 'Brennan', 'Quinn', 'Flynn', 'Hogan'],
  polish: ['Kowalski', 'Nowak', 'Wiśniewski', 'Lewandowski', 'Zieliński', 'Kamiński', 'Wójcik', 'Mazur', 'Dąbrowski', 'Pawlak'],
  italian: ['Russo', 'Esposito', 'Romano', 'Colombo', 'Ricci', 'Marino', 'Greco', 'Bruno', 'Gallo', 'Conti', 'Lombardi', 'Rizzo'],
  black: ['Johnson', 'Williams', 'Jackson', 'Brown', 'Davis', 'Harris', 'Robinson', 'Thomas', 'Walker', 'Washington', 'Jones', 'Lee'],
  jewish: ['Cohen', 'Levin', 'Goldberg', 'Rosen', 'Katz', 'Shapiro', 'Friedman', 'Weiss', 'Kaplan', 'Bernstein'],
};
const GIVEN: Record<ChiOrigin, { male: readonly string[]; female: readonly string[] }> = {
  american: { male: ['John', 'William', 'James', 'Robert', 'Charles', 'George', 'Frank', 'Edward', 'Harold', 'Walter', 'Raymond', 'Richard'], female: ['Mary', 'Dorothy', 'Helen', 'Margaret', 'Ruth', 'Mildred', 'Virginia', 'Elizabeth', 'Frances', 'Evelyn', 'Alice', 'Betty'] },
  irish: { male: ['Patrick', 'John', 'Michael', 'James', 'Thomas', 'Edward', 'Daniel', 'Joseph', 'Francis', 'Martin'], female: ['Mary', 'Margaret', 'Catherine', 'Helen', 'Anne', 'Rose', 'Nora', 'Eileen', 'Bridget', 'Kathleen'] },
  polish: { male: ['Stanisław', 'Józef', 'Jan', 'Władysław', 'Kazimierz', 'Antoni', 'Franciszek', 'Stefan', 'Tadeusz', 'Walter'], female: ['Maria', 'Helena', 'Stanisława', 'Józefa', 'Anna', 'Jadwiga', 'Zofia', 'Wanda', 'Genowefa', 'Irena'] },
  italian: { male: ['Giuseppe', 'Antonio', 'Salvatore', 'Giovanni', 'Francesco', 'Vincenzo', 'Luigi', 'Angelo', 'Carmine', 'Dominic'], female: ['Maria', 'Rosa', 'Giuseppina', 'Concetta', 'Angela', 'Carmela', 'Lucia', 'Teresa', 'Antonietta', 'Filomena'] },
  black: { male: ['James', 'John', 'Robert', 'William', 'Willie', 'Charles', 'Joseph', 'George', 'Henry', 'Louis', 'Earl', 'Clarence'], female: ['Mary', 'Annie', 'Mattie', 'Bessie', 'Lillian', 'Ruby', 'Hattie', 'Ida', 'Mamie', 'Pearl', 'Viola', 'Ethel'] },
  jewish: { male: ['Morris', 'Samuel', 'Abraham', 'Isadore', 'Max', 'Harry', 'Louis', 'Jacob', 'Benjamin', 'Nathan'], female: ['Sarah', 'Rose', 'Ida', 'Fannie', 'Esther', 'Anna', 'Rebecca', 'Bessie', 'Pearl', 'Lillian'] },
};
/** How people of each origin looked, for those whose parents the game does not know. */
const TINT: Record<ChiOrigin, { skin: [number, number]; hair: [number, number]; eyes: number[] }> = {
  american: { skin: [0, 1], hair: [0, 4], eyes: [0, 1, 2, 3, 4] }, irish: { skin: [0, 0], hair: [1, 4], eyes: [1, 1, 2, 3] }, polish: { skin: [0, 1], hair: [1, 4], eyes: [1, 1, 2, 3, 0] },
  italian: { skin: [1, 3], hair: [0, 1], eyes: [0, 4, 4] }, black: { skin: [4, 7], hair: [0, 0], eyes: [4, 4, 0] }, jewish: { skin: [0, 2], hair: [0, 2], eyes: [0, 4, 4, 1] },
};
function birth(s: GameState, o: { birthYear: number; gender?: Gender; parents?: Person[]; hood: string; first?: string; last?: string; origin: ChiOrigin }): Person {
  const x = makePerson(s, { birthYear: o.birthYear, country: CHI_C, city: o.hood, wealthClass: 1, ...(o.parents ? { parents: o.parents } : {}), ...(o.gender ? { gender: o.gender } : {}), ...(o.first ? { first: o.first } : {}) });
  const given = GIVEN[o.origin];
  if (!o.first) { const taken = takenNames(s, o.parents ?? []); const pool = (x.gender === 'male' ? given.male : given.female).filter((n) => !taken.has(n)); x.first = R(s).pick(pool.length ? pool : x.gender === 'male' ? given.male : given.female); }
  x.last = o.last ?? R(s).pick(SURNAMES[o.origin]);
  if (!o.parents?.length) { const t = TINT[o.origin]; const rng = R(s); x.look.skin = rng.int(t.skin[0], t.skin[1]); x.look.hairColor = rng.int(t.hair[0], t.hair[1]); x.look.eyes = rng.pick(t.eyes); }
  return x;
}

// ------------------------------------------------------------ a new life
export interface ChiStart { seed?: number; first?: string; gender?: Gender; cls?: ChiClass; origin?: ChiOrigin; start?: 'born' | 'youth' | 'adult'; history?: 'historical' | 'alternate' }
const START: Record<ChiClass, { cash: number; standing: number; trade?: string; stocks: number; house?: 'bungalow' | 'mansion' }> = {
  worker: { cash: 80, standing: 10, trade: 'packing', stocks: 0 },
  clerk: { cash: 300, standing: 20, trade: 'clerk', stocks: 0 },
  shopkeeper: { cash: 1200, standing: 30, trade: 'shop', stocks: 0 },
  professional: { cash: 3000, standing: 40, trade: 'clerk', stocks: 2000, house: 'bungalow' },
  rich: { cash: 10000, standing: 60, stocks: 40000, house: 'mansion' },
};

export function newChiGame(o: ChiStart = {}): GameState {
  const seed = (o.seed ?? Math.floor(Math.random() * 2 ** 31)) >>> 0;
  const s = emptyState(seed, CHI_START);
  s.era = 'chicago';
  const rng = R(s);
  const origin: ChiOrigin = o.origin ?? 'american';
  const cls = o.cls ?? 'worker';
  const st = START[cls];
  const hood = cls === 'rich' && origin !== 'black' ? 'the Gold Coast' : CHI_HOOD[origin];
  const myAge = o.start === 'born' ? 0 : o.start === 'adult' ? 20 : 16;
  const fam = rng.pick(SURNAMES[origin]);
  const father = birth(s, { birthYear: CHI_START - myAge - rng.int(26, 38), gender: 'male', hood, last: fam, origin });
  const mother = birth(s, { birthYear: CHI_START - myAge - rng.int(19, 28), gender: 'female', hood, last: fam, origin });
  relate(s, father, mother, 'spouse', 'spouse', rng.int(45, 80)); father.spouseId = mother.id; mother.spouseId = father.id;
  const me = birth(s, { birthYear: CHI_START - myAge, parents: [father, mother], hood, last: fam, origin, ...(o.gender ? { gender: o.gender } : {}), ...(o.first ? { first: o.first } : {}) });
  s.playerId = me.id; me.wasPlayer = true; me.sig = true;
  relate(s, me, father, 'parent', 'child', 70, 80);
  relate(s, me, mother, 'parent', 'child', 80, 85);
  for (let i = 0; i < rng.int(1, 4); i++) {
    const sb = birth(s, { birthYear: Math.max(mother.birthYear + 15, CHI_START - rng.int(Math.max(0, myAge - 8), myAge + 8)), parents: [father, mother], hood, last: fam, origin });
    if (ageOf(s, sb) < 0) continue;
    relate(s, me, sb, 'sibling', 'sibling', rng.int(45, 80)); sb.sig = true; sb.flags.keep = 1;
  }
  for (const x of [father, mother]) { x.sig = true; x.flags.keep = 1; }
  father.trade = cls === 'rich' ? 'A banker on LaSalle Street' : cls === 'professional' ? 'A doctor' : cls === 'shopkeeper' ? 'Shopkeeper' : cls === 'clerk' ? 'Office clerk' : origin === 'black' ? 'Pullman porter' : origin === 'polish' || origin === 'irish' ? 'Packinghouse worker' : origin === 'italian' ? 'Labourer' : origin === 'jewish' ? 'Garment worker' : 'Steelworker';
  mother.trade = cls === 'rich' ? 'Lady of the house' : origin === 'black' && cls === 'worker' ? 'Domestic work' : 'Keeping house';
  const boss = birth(s, { birthYear: CHI_START - rng.int(40, 58), gender: 'male', hood, origin: origin === 'black' ? 'black' : origin === 'jewish' ? 'jewish' : 'irish' });
  boss.trade = 'The ward alderman'; boss.sig = true; boss.flags.keep = 1; boss.cash = USD(30000);
  relate(s, me, boss, 'boss', 'coworker', 40, 35);
  for (let i = 0; i < 5; i++) {
    const n = birth(s, { birthYear: CHI_START - myAge - rng.int(-4, 10), hood, origin: rng.chance(0.8) ? origin : 'american' });
    n.trade = ageOf(s, n) < 12 ? 'Child' : rng.pick(['Packinghouse worker', 'Steelworker', 'Typist', 'Streetcar motorman', 'Shop clerk', 'Labourer', 'Garment worker']);
    n.sig = true; n.flags.keep = 1;
    if (myAge >= 6) relate(s, me, n, 'friend', 'friend', rng.int(35, 65));
  }
  const tradeId = st.trade && !man(me) && CHI_TRADE_BY_ID[st.trade]!.who === 'men' ? 'shopclerk' : st.trade;
  s.chi = {
    cls, origin, history: o.history ?? 'historical', hood, stocks: USD(st.stocks), standing: st.standing, heat: 0, runs: 0, gigs: 0, campaigns: 0, votes: 0, seen: [], news: [],
    ...(st.house ? { house: st.house } : {}),
    ...((cls === 'professional' || cls === 'rich') && myAge >= 20 ? { degree: true } : {}),
    ...(tradeId && myAge >= 14 ? { trade: { id: tradeId, skill: 30, since: CHI_START } } : {}),
  };
  if (myAge >= 16) me.cash = USD(st.cash); else father.cash = USD(st.cash);
  me.trade = occupation(s, me);
  log(s, `I was ${myAge ? `born ${myAge} years ago` : 'born'} ${origin === 'black' && myAge >= 4 ? 'in Mississippi; we came north on the Illinois Central to' : 'in'} Chicago${hood === 'the Gold Coast' ? ', on the Gold Coast' : `, in ${hood}`}, to a${origin === 'american' || origin === 'irish' || origin === 'italian' ? 'n' : ''} ${CHI_ORIGIN_NAME[origin]} family. ${CHI_CLASS_NAME[cls]}.`, 'big');
  if (myAge > 0) log(s, `It is ${s.year}. ${presidentOf(s.year)} is in the White House and ${mayorOf(s.year)} is in City Hall. I am ${fullName(me)}, ${myAge} years old.`, 'neutral');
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
  for (const id of p.parents) { const c = person(s, id); if (c?.alive && ageOf(s, c) >= 65) out.push(c); }
  return out;
}
function supported(s: GameState, p: Person): boolean { return ageOf(s, p) < 18 && p.parents.some((id) => person(s, id)?.alive); }
function head(s: GameState, p: Person): Person { if (!supported(s, p)) return p; return p.parents.map((id) => person(s, id)).find((x) => x?.alive) ?? p; }
function spend(s: GameState, p: Person, f: number, what: string): void { const h = head(s, p); if (h === p) pay(s, p, -f, 'Living', what); else h.cash -= f; }
function purse(s: GameState, p: Person): number { return head(s, p).cash; }
function news(s: GameState, t: string, tone: 'good' | 'bad' | 'neutral' | 'big' = 'neutral'): void { log(s, t, tone); CS(s).news.push(t); }
const P$ = (s: GameState, n: number) => Math.round(USD(n) * (hist(s) ? priceLevel(s.year) : 1));
const studying = (s: GameState) => (CS(s).studyUntil ?? 0) > s.year;
export function occupation(s: GameState, p: Person): string {
  const g = CS(s);
  const age = ageOf(s, p);
  if (g.prison) return 'In Joliet prison';
  if (age < 6) return 'Child';
  if (age < 14) return 'At school';
  if (studying(s)) return 'College student';
  const r = careerRank(g);
  if (r) return rankTitle(p, r);
  if (g.trade) return g.idle ? `Out of work (${CHI_TRADE_BY_ID[g.trade.id]!.name.toLowerCase()})` : CHI_TRADE_BY_ID[g.trade.id]!.name;
  if (g.cls === 'rich') return man(p) ? 'A gentleman of leisure' : 'A society lady';
  return 'Looking for work';
}
export function warFor(s: GameState, y = s.year): ChiWar | undefined {
  const g = CS(s);
  if (g.history === 'historical') return chiWarIn(y);
  const c = g.altWar?.[y];
  return c ? { id: `alt${y}`, from: y, to: y, name: `War with ${c}`, where: c, card: 'alt', won: true } : undefined;
}
const hard = (s: GameState) => (CS(s).hard ?? 0) > 0;
export function canVote(s: GameState, p: Person): string | undefined {
  if (ageOf(s, p) < 21) return 'You must be twenty-one.';
  if (CS(s).prison) return 'Not from a prison cell.';
  return undefined;
}
function gibill(s: GameState): boolean { const g = CS(s); return (!hist(s) || s.year >= 1945) && (g.campaigns > 0 || !!player(s).flags.cgVet); }

// ------------------------------------------------------------ actions
export interface ChiAction { id: string; label: string; group: string; locked?: string; hint?: string }
export function chiActions(s: GameState, p: Person): ChiAction[] {
  const out: ChiAction[] = [];
  const add = (id: string, label: string, group: string, locked?: string, hint?: string) => out.push({ id, label, group, ...(locked ? { locked } : {}), ...(hint ? { hint } : {}) });
  if (!p.alive) return out;
  const g = CS(s);
  const age = ageOf(s, p);
  if (s.shift?.kind === 'run' || s.shift?.kind === 'gig' || s.shift?.kind === 'gi') { add('c_continue', s.shift.kind === 'run' ? 'Back to the run' : s.shift.kind === 'gig' ? 'Back to the bandstand' : 'Back to your outfit', 'Now'); return out; }
  const once = (k: string, n = 1) => (useCount(s, k) >= n ? 'Done this year.' : undefined);
  const cash = purse(s, p);
  if (g.prison) {
    add('c_yard', 'Keep your head down in the yard', 'Joliet', once('c_yard'));
    add('c_library', 'Read in the prison library', 'Joliet', once('c_library'));
    return out;
  }
  const W = 'Work';
  if (age < 6) add('c_play', 'Play on the stoop', W, once('c_play', 2));
  else if (age < 14) {
    add('c_school', 'Go to school', W, once('c_school'), g.origin === 'black' ? 'Two shifts a day at the overcrowded South Side schools — and a teacher who believes in you.' : 'Arithmetic, penmanship and the pledge of allegiance.');
    if (age >= 9) add('c_newsboy', 'Sell newspapers on the corner', W, once('c_newsboy'), '“Extra! Extra!”');
  } else if (studying(s)) {
    add('c_study', 'Hit the books', W, once('c_study'), `At college until ${g.studyUntil}.`);
  } else {
    if (g.trade && !g.career) {
      const t = CHI_TRADE_BY_ID[g.trade.id]!;
      if (g.idle) {
        add('c_lookwork', 'Look for work', W, once('c_lookwork'), 'The line at the factory gate starts at four in the morning.');
        if (!hist(s) || s.year >= 1930) add('c_relief', `Go on relief (${money(s, P$(s, 250))})`, W, once('c_relief'), 'A grocery order and the rent, from the relief office — and everybody on the block knows.');
        if (!hist(s) || (s.year >= 1935 && s.year <= 1942)) add('c_wpa', `Work for the WPA (${money(s, P$(s, 600))} a year)`, W, once('c_wpa'), 'Roads, schools, parks — and the Federal Music Project for musicians.');
        if (man(p) && age >= 18 && age <= 25 && (!hist(s) || (s.year >= 1933 && s.year <= 1942))) add('c_ccc', 'Join the Civilian Conservation Corps', W, once('c_ccc'), `Planting forests in Wisconsin for $30 a month, $25 of it sent home.${g.origin === 'black' ? ' The camps are segregated.' : ''}`);
      } else {
        add('c_work', `Work overtime as a ${t.name.toLowerCase()} (skill ${Math.round(g.trade.skill)})`, W, once('c_work'), 'More money and skill, at a cost to your health.');
        if (t.id === 'musician') add('c_gig', 'Play a night on the South Side', W, once('c_gig', 2), `Gigs played: ${g.gigs}.`);
      }
      add('c_quit', 'Give up your job', W);
    } else if (!g.career) {
      for (const t of CHI_TRADES) {
        const lock = t.who === 'men' && !man(p) ? 'Men only, in these years.' : t.who === 'women' && man(p) ? 'Women only, in these years.'
          : t.only && t.only !== g.origin && hist(s) ? 'The Pullman Company hired only Black men as porters.'
          : t.degree && !g.degree ? 'You need a college degree.' : t.min && p.stats.smarts < t.min ? `Needs smarts ${t.min}.` : t.from && hist(s) && s.year < t.from ? `Not until ${t.from}.` : undefined;
        add(`c_trade:${t.id}`, `Take a job: ${t.name.toLowerCase()}`, 'Find a job', lock, t.desc);
      }
    }
    if (!g.degree && age >= 17 && age <= 35) add('c_college', gibill(s) ? 'Go to college on the GI Bill' : `Go to college (${money(s, P$(s, COLLEGE))})`, W, p.stats.smarts < 50 ? 'Needs smarts 50.' : !gibill(s) && cash < P$(s, COLLEGE) ? `You need ${money(s, P$(s, COLLEGE))}.` : undefined, 'Four years. Law and medicine need a degree.');
  }
  // --- money
  const M = 'Money & home';
  if (age >= 18) {
    add('c_stocks', `Buy stocks (${money(s, P$(s, 500))})`, M, cash < P$(s, 500) ? `You need ${money(s, P$(s, 500))}.` : undefined, `Your stocks are worth ${money(s, g.stocks)}. Everybody’s getting rich in the market — aren’t they?`);
    if (g.stocks > 0) add('c_sellstocks', `Sell your stocks (${money(s, g.stocks)})`, M);
    if (!g.house) {
      add('c_buyhouse', `Buy a brick bungalow (${money(s, P$(s, BUNGALOW))})`, M, cash < P$(s, BUNGALOW) ? `You need ${money(s, P$(s, BUNGALOW))}.` : undefined, g.origin === 'black' && hist(s) && s.year < 1948 ? 'Restrictive covenants keep you to the Black Belt. The bungalow will be in Bronzeville or nowhere.' : 'No more rent.');
      if (!hist(s) || s.year >= 1934) add('c_mortgage', `Buy a bungalow with an FHA mortgage (${money(s, P$(s, BUNGALOW / 5))} down)`, M, g.origin === 'black' && hist(s) ? 'The FHA will not insure a mortgage in a neighbourhood its maps shade red — and every Black neighbourhood is shaded red.' : cash < P$(s, BUNGALOW / 5) ? `You need ${money(s, P$(s, BUNGALOW / 5))} down.` : undefined, 'Twenty years of payments, and the house is yours.');
    }
  }
  // --- careers
  const C = 'Careers';
  const r = careerRank(g);
  if (g.career && r) {
    const t = g.career.track;
    const next = CHI_TRACKS[t][g.career.rank + 1];
    if (next && t !== 'army') {
      const lock = once('c_promote') ?? (g.standing < next.standing ? `You need standing ${next.standing}.` : next.smarts && p.stats.smarts < next.smarts ? `Needs smarts ${next.smarts}.`
        : t === 'machine' && !man(p) && next.id !== 'committeeman' && hist(s) ? 'No woman sat on the City Council until 1971.'
        : t === 'machine' && next.id === 'mayor' && hist(s) && !isMayoral(s.year) ? `The next mayoral election is in ${s.year + ((4 - ((s.year - 1923) % 4)) % 4 || 4)}.` : undefined);
      add('c_promote', t === 'machine' ? (next.id === 'mayor' ? 'Run for mayor' : next.id === 'alderman' ? 'Run for alderman' : `Ask the boss for ${next.title.toLowerCase()}`) : `Seek promotion: ${next.title}`, C, lock);
    }
    if (t === 'police' && dry(s)) add('c_graft', `Take the bootleggers’ envelope (${money(s, USD(500))})`, C, once('c_graft'), 'Half the department does.');
    if (t === 'machine') add('c_getvote', 'Work your precinct: get out the vote', C, once('c_getvote'), 'Coal in winter, a job for a nephew, a turkey at Christmas — and every vote counted, at least once.');
    if (t === 'outfit') add(dry(s) ? 'c_run' : 'c_collect', dry(s) ? 'Make a beer run' : 'Make the rounds of the bookies', C, once(dry(s) ? 'c_run' : 'c_collect'), dry(s) ? `Runs made: ${g.runs}. The heat on you: ${Math.round(g.heat)}.` : 'Prohibition is over; the Outfit is in gambling, the unions and the slot machines now.');
    add('c_leavecareer', t === 'army' ? 'Leave the army' : t === 'police' ? 'Hand in your star' : t === 'outfit' ? 'Get out of the rackets' : 'Leave politics', C, t === 'army' && warFor(s) && hist(s) ? 'Not while there is a war on.' : t === 'outfit' && g.career.rank >= 3 ? 'Nobody walks away from the Outfit at your level.' : undefined);
  } else if (age >= 16) {
    add('c_police', 'Join the Chicago Police', C, age < 21 ? 'You must be twenty-one.' : undefined, man(p) ? 'A star, a nightstick and a beat.' : 'The department has had policewomen since 1913: runaways, dance halls and the women’s court.');
    add('c_machine', 'Become a precinct captain for the machine', C, age < 21 ? 'You must be twenty-one.' : g.standing < 20 ? 'You need standing 20.' : undefined, 'Deliver the precinct on election day and the ward will find you a job.');
    add('c_outfit', 'Go to work for the Outfit', C, !man(p) ? 'The Outfit did not take women.' : undefined, 'Easy money, while it lasts.');
    if (age >= 18) add('c_army', man(p) ? 'Enlist in the army' : 'Join the Women’s Army Corps', C, !man(p) && hist(s) && s.year < 1942 ? 'The Women’s Army Corps begins in 1942.' : age > 40 ? 'Too old.' : undefined, g.origin === 'black' ? 'The army is segregated: Black soldiers serve in separate units, most of them in supply.' : 'Three square meals and a uniform.');
  }
  const w = warFor(s);
  if (g.career?.track === 'army' && w) add('c_campaign', `Ship out: ${w.where}`, 'War', useCount(s, 'c_campaign') ? 'You have been in action this year.' : !man(p) ? 'WACs did not serve in combat — they ran the switchboards, motor pools and offices that the army ran on.' : undefined);
  else if (g.career?.track === 'army') add('c_drill', 'Drill and stand inspection', 'War', once('c_drill'));
  // --- votes
  if (age >= 18 && (isPresidential(s.year) || isMayoral(s.year))) add('c_vote', isPresidential(s.year) ? 'Vote for President' : 'Vote for mayor', 'Votes', once('c_vote') ?? canVote(s, p));
  // --- the town
  const T = 'The town';
  if (age >= 18) add('c_speak', dry(s) ? 'Go to a speakeasy (“Joe sent me”)' : 'Go to the corner tavern', T, once('c_speak'));
  add('c_church', g.origin === 'jewish' ? 'Go to shul' : g.origin === 'black' ? 'Go to Olivet Baptist on Sunday' : g.origin === 'american' ? 'Go to church on Sunday' : 'Go to mass', T, once('c_church'));
  if (age >= 8) add('c_ballgame', g.hood === 'Bridgeport' || g.hood === 'Bronzeville' || g.hood === 'Back of the Yards' ? 'Watch the White Sox at Comiskey Park' : 'Watch the Cubs at Wrigley Field', T, once('c_ballgame'));
  if (age >= 16) add('c_jazz', 'Hear jazz at the Sunset Café', T, once('c_jazz'));
  add('c_movies', 'See a picture at the Chicago Theatre', T, once('c_movies'));
  if (!hist(s) || s.year === 1933 || s.year === 1934) add('c_fair', 'Go to the world’s fair', T, once('c_fair'));
  // --- home
  const H = 'Home & family';
  if (age >= 18 && !p.spouseId) add('c_marry', 'Go steady and get married', H, once('c_marry'));
  return out;
}

export function chiAct(s: GameState, p: Person, id: string): string {
  const a = chiActions(s, p).find((x) => x.id === id);
  if (!a) return 'Not now.';
  if (a.locked) return a.locked;
  const g = CS(s);
  const rng = R(s);
  const [verb, arg] = id.split(':');
  switch (verb) {
    case 'c_continue': return 'CONTINUE';
    case 'c_yard': use(s, 'c_yard'); ext(p, 'stress', 4); return rng.pick(['You kept to yourself and nobody bothered you.', 'A fight broke out by the wall. You were nowhere near it, as far as anyone knows.']);
    case 'c_library': use(s, 'c_library'); stat(p, 'smarts', 3); return 'Dickens, a law book, and a dictionary you read cover to cover.';
    case 'c_play': use(s, 'c_play'); stat(p, 'happiness', 3); return rng.pick(['Stickball in the alley until the streetlights came on.', 'You opened the fire hydrant with the bigger kids.', 'Hopscotch chalked on the sidewalk.']);
    case 'c_school': use(s, 'c_school'); stat(p, 'smarts', 3); return 'Times tables, penmanship and the pledge of allegiance.';
    case 'c_newsboy': use(s, 'c_newsboy'); pay(s, head(s, p), USD(30), 'Work', 'Selling newspapers'); return 'A season on the corner, and thirty dollars for the family.';
    case 'c_study': use(s, 'c_study'); stat(p, 'smarts', 4); return 'Lectures, the library till it closed, and coffee by the gallon.';
    case 'c_trade': { const t = CHI_TRADE_BY_ID[arg!]!; g.trade = { id: t.id, skill: 15, since: s.year }; delete g.idle; p.trade = t.name; if (t.id === 'warplant' && !man(p)) p.flags.cgRiveter = 1; return `You have a job: ${t.name.toLowerCase()}. ${t.desc}`; }
    case 'c_work': use(s, 'c_work'); stat(p, 'health', -3); g.trade!.skill = Math.min(100, g.trade!.skill + 4); return 'Double shifts and Saturdays.';
    case 'c_quit': delete g.trade; delete g.idle; p.trade = occupation(s, p); return 'You have quit.';
    case 'c_lookwork': {
      use(s, 'c_lookwork');
      const odds = clamp(0.75 - (hist(s) ? layoffRisk(s.year) : 0.05) * 2.2 - (g.origin === 'black' && hist(s) ? 0.1 : 0), 0.15, 0.85);
      if (rng.chance(odds)) { delete g.idle; p.trade = occupation(s, p); return 'The foreman pointed at you. You are back at work Monday.'; }
      return rng.pick(['Three hundred men at the gate for twenty jobs. You were not one of the twenty.', 'The sign on the gate said NO HELP WANTED.', g.origin === 'black' ? 'They were hiring — but not, the foreman said, “your kind”.' : 'The foreman’s cousin got the job.']);
    }
    case 'c_relief': use(s, 'c_relief'); pay(s, head(s, p), P$(s, 250), 'Benefits', 'Relief'); g.standing = clamp(g.standing - 2); return 'A grocery order and the rent paid to the landlord. The investigator from the relief office looked in every cupboard.';
    case 'c_wpa': use(s, 'c_wpa'); pay(s, head(s, p), P$(s, 600), 'Work', 'The WPA'); p.flags.cgWPA = 1; ext(p, 'fitness', 2); return g.trade?.id === 'musician' ? 'The Federal Music Project: free concerts in the parks, and a paycheck.' : 'A year on a WPA crew, building a field house in the park. It is honest work, whatever the newspapers say.';
    case 'c_ccc': use(s, 'c_ccc'); pay(s, head(s, p), P$(s, 300), 'Work', 'CCC wages sent home'); p.flags.cgWPA = 1; ext(p, 'fitness', 5); stat(p, 'health', 3); return 'A year in a camp in the North Woods: planting pine seedlings, building firebreaks, three meals a day — and twenty-five dollars a month sent home to the family.';
    case 'c_gig': return startGig(s, p);
    case 'c_college': {
      if (!gibill(s)) spend(s, p, P$(s, COLLEGE), 'College');
      else p.flags.cgGIBill = 1;
      g.studyUntil = s.year + 4; delete g.trade; delete g.idle; p.trade = occupation(s, p);
      return gibill(s) ? 'The GI Bill pays your tuition and forty dollars a month. The campus is full of veterans.' : 'You are going to college: four years, and the first in the family.';
    }
    case 'c_stocks': spend(s, p, P$(s, 500), 'Stocks'); g.stocks += P$(s, 500); return hist(s) && s.year >= 1925 && s.year <= 1929 ? 'The shoeshine boy on LaSalle Street gave you a tip on Radio. Everybody’s buying.' : 'Bought.';
    case 'c_sellstocks': pay(s, head(s, p), g.stocks, 'Property', 'Stocks sold'); g.stocks = 0; return 'Sold.';
    case 'c_buyhouse': spend(s, p, P$(s, BUNGALOW), 'A bungalow'); g.house = 'bungalow'; p.flags.cgHouse = 1; return 'A brick bungalow with a porch, a basement and a patch of lawn. It is yours.';
    case 'c_mortgage': spend(s, p, P$(s, BUNGALOW / 5), 'Down payment'); g.house = 'bungalow'; g.mortgage = 20; p.flags.cgHouse = 1; return 'Twenty years of payments, and a brick bungalow with a porch.';
    case 'c_police': g.career = { track: 'police', rank: 0, since: s.year }; delete g.trade; delete g.idle; p.trade = occupation(s, p); return man(p) ? 'A star, a nightstick and a beat on Maxwell Street.' : 'You are one of the department’s few policewomen.';
    case 'c_machine': g.career = { track: 'machine', rank: 0, since: s.year }; p.trade = occupation(s, p); return 'The ward committeeman shook your hand and gave you a precinct of eight hundred voters. Deliver them.';
    case 'c_outfit': g.career = { track: 'outfit', rank: 0, since: s.year }; delete g.trade; delete g.idle; p.trade = occupation(s, p); return 'A man in a good coat said you could start by watching the street outside a place in Cicero.';
    case 'c_army': g.oldTrade = g.trade; g.career = { track: 'army', rank: g.degree ? 3 : 0, since: s.year }; delete g.trade; delete g.idle; p.trade = occupation(s, p); p.flags.cgVet = 1; if (!man(p)) p.flags.cgWac = 1; return g.degree ? 'With your degree, you went to officer candidate school. Second lieutenant.' : 'Basic training: twelve weeks, and a haircut you did not ask for.';
    case 'c_promote': return promote(s, p);
    case 'c_graft': { use(s, 'c_graft'); pay(s, p, USD(500), 'Work', 'An envelope'); p.flags.cgGraft = 1; if (rng.chance(0.1)) { delete g.career; p.trade = occupation(s, p); g.standing = clamp(g.standing - 10); return 'The new reform chief made an example of you. You have been thrown off the force.'; } return 'An envelope on the first of the month, and you do not see the trucks.'; }
    case 'c_getvote': use(s, 'c_getvote'); g.standing = clamp(g.standing + (isPresidential(s.year) || isMayoral(s.year) ? 5 : 2)); return 'You knew every family on every block, and they knew you.';
    case 'c_run': return startRun(s, p);
    case 'c_collect': { use(s, 'c_collect'); g.standing = clamp(g.standing + 2); g.heat = clamp(g.heat + 3); pay(s, p, USD(rng.int(200, 600)), 'Work', 'The Outfit'); return 'Bookies, slot machines and a union local. Everybody paid.'; }
    case 'c_leavecareer': { const was = g.career?.track; delete g.career; if (was === 'army' && g.oldTrade) { g.trade = g.oldTrade; delete g.oldTrade; } p.trade = occupation(s, p); return 'You have left.'; }
    case 'c_campaign': return startCampaign(s, p);
    case 'c_drill': use(s, 'c_drill'); ext(p, 'fitness', 3); p.skills.arms = Math.min(100, (p.skills.arms ?? 0) + 2); return 'Drill, inspection, and KP.';
    case 'c_vote': use(s, 'c_vote'); g.votes += 1; p.flags.cgVote = g.votes; return g.career?.track === 'machine' ? 'You voted, and so did everyone in your precinct — some of them twice.' : 'You voted at the barbershop on the corner, under the precinct captain’s eye.';
    case 'c_speak': use(s, 'c_speak'); stat(p, 'happiness', 3); if (dry(s)) { p.flags.cgSpeak = 1; if (rng.chance(0.08)) { pay(s, p, -Math.min(USD(25), Math.max(0, p.cash)), 'Fines', 'Caught in a raid'); return 'Prohibition agents came through the door with axes. You spent the night in the lockup and paid a fine.'; } return rng.pick(['A peephole, a password, bathtub gin in teacups, and a piano player who knew every song.', 'The beer was needled and the band was hot.']); } return 'A beer and the ballgame on the radio.';
    case 'c_church': use(s, 'c_church'); ext(p, 'stress', -3); stat(p, 'happiness', 2); return g.origin === 'black' ? 'The choir, the sermon, and the whole of Bronzeville in its Sunday best.' : g.origin === 'jewish' ? 'The old men davening, and news from the old country.' : 'Hymns, a long sermon, and coffee after.';
    case 'c_ballgame': use(s, 'c_ballgame'); stat(p, 'happiness', 4); return rng.pick(['A hot dog, a scorecard, and the bleachers in the sun.', 'They lost in the ninth. They always lose in the ninth.', 'A foul ball came right to you — and bounced off your hands.']);
    case 'c_jazz': use(s, 'c_jazz'); stat(p, 'happiness', 5); return 'Black and white together on the dance floor, and a cornet that made the walls shake.';
    case 'c_movies': use(s, 'c_movies'); stat(p, 'happiness', 3); return hist(s) && s.year < 1928 ? 'A silent picture, a Wurlitzer organ, and a palace with chandeliers.' : 'A talking picture, and newsreels before it.';
    case 'c_fair': use(s, 'c_fair'); spend(s, p, Math.min(USD(1), Math.max(0, purse(s, p))), 'The world’s fair'); p.flags.cgFair = 1; stat(p, 'happiness', 6); return 'The Sky Ride, the Hall of Science, the Travel and Transport building, and the fan dancer everyone talks about.';
    case 'c_marry': return marry(s, p);
    default: return 'Not now.';
  }
}

function promote(s: GameState, p: Person): string {
  const g = CS(s);
  const rng = R(s);
  use(s, 'c_promote');
  const t = g.career!.track;
  const next = CHI_TRACKS[t][g.career!.rank + 1]!;
  const chance = clamp(0.3 + (g.standing - next.standing) / 60 + (p.stats.smarts - (next.smarts ?? 40)) / 150, 0.06, 0.75);
  if (!rng.chance(chance)) { g.standing = clamp(g.standing - 1); return t === 'machine' && (next.id === 'alderman' || next.id === 'mayor') ? 'You lost the election.' : 'Somebody else got it.'; }
  g.career!.rank += 1; g.career!.since = s.year;
  g.standing = clamp(g.standing + 5);
  p.trade = occupation(s, p);
  if (next.id === 'captain' && t === 'police') p.flags.cgCaptain = 1;
  if (next.id === 'mayor') { p.flags.cgMayor = 1; ext(p, 'fame', 20); addFact(s, p.id, 'fame', 'became mayor of Chicago', true, [], 10); }
  if (next.id === 'boss') { p.flags.cgBoss = 1; ext(p, 'fame', 15); addFact(s, p.id, 'fame', 'ran the Chicago Outfit', true, [], 9); }
  log(s, `I became ${rankTitle(p, next)}.`, 'big');
  return `You are ${rankTitle(p, next)} now.`;
}

function marry(s: GameState, p: Person): string {
  const g = CS(s);
  const rng = R(s);
  use(s, 'c_marry');
  const sp = birth(s, { birthYear: s.year - (man(p) ? rng.int(18, 25) : rng.int(21, 30)), gender: man(p) ? 'female' : 'male', hood: g.hood, origin: g.origin === 'black' || rng.chance(0.8) ? g.origin : 'american' });
  sp.sig = true; sp.flags.keep = 1;
  if (man(p)) sp.last = p.last; else p.last = sp.last;
  sp.trade = man(p) ? (g.origin === 'black' && g.cls === 'worker' ? 'Domestic work' : 'Keeping house') : rng.pick(['Packinghouse worker', 'Steelworker', 'Streetcar motorman', 'Office clerk', 'Labourer']);
  relate(s, p, sp, 'spouse', 'spouse', rng.int(45, 75), rng.int(45, 75)); p.spouseId = sp.id; sp.spouseId = p.id;
  stat(p, 'happiness', 6);
  return `You married ${fullName(sp)}. ${g.origin === 'jewish' ? 'Under the chuppah, and the glass broken underfoot.' : g.origin === 'black' ? 'At Olivet Baptist, with the whole congregation.' : g.origin === 'american' ? 'At the church, and cake in the parlour after.' : 'At the parish church, and a wedding party in the hall that went on till morning.'}`;
}

// ------------------------------------------------------------ the Outfit (beer runs played as situations)
function startRun(s: GameState, p: Person): string {
  const g = CS(s);
  const rng = R(s);
  use(s, 'c_run');
  const cards = rng.shuffle([...deckCards(s, 'cg_run')]).slice(0, 3).map((c) => c.id);
  const names = shiftNames(s, p);
  names.boss = 'the boss';
  s.shift = {
    kind: 'run', track: careerRank(g)?.id ?? 'lookout', decks: ['cg_run'], cards, step: 0, score: 0, ok: 0, perf: 0, earned: 0, names, notes: [],
    tier: Math.round(clamp(25 + g.runs * 3 + (g.career?.rank ?? 0) * 6)),
    camp: { id: `run${s.year}`, name: 'A beer run', where: 'Cicero', days: 1, kind: 'run', won: true, role: 'soldier', how: 'volunteer', valour: 0, plunder: 0, ransom: 0 },
  };
  return 'RUN';
}
function finishRun(s: GameState, p: Person, sh: ActiveShift): string {
  const g = CS(s);
  const rng = R(s);
  const camp = sh.camp!;
  if (camp.fell || p.stats.health <= 0) {
    if (survivesAll(s, p)) p.stats.health = Math.max(15, p.stats.health);
    else { playerDies(s, 'Shot in a beer war'); return 'They found the truck by the drainage canal.'; }
  }
  g.runs += 1;
  g.standing = clamp(g.standing + Math.min(6, camp.valour * 2));
  g.heat = clamp(g.heat + 4 + (camp.valour < 2 ? 4 : 0));
  const cut = USD(150 + camp.valour * 100) * (1 + (g.career?.rank ?? 0) * 0.5);
  pay(s, p, Math.round(cut), 'Work', 'Your cut');
  return `The beer got through. Your cut: ${money(s, Math.round(cut))}.${rng.chance(0.2) ? ' The boss remembered your name.' : ''}`;
}
SHIFT_HOOKS.run = finishRun;

// ------------------------------------------------------------ jazz (gigs played as situations)
function startGig(s: GameState, p: Person): string {
  const g = CS(s);
  const rng = R(s);
  use(s, 'c_gig');
  const cards = rng.shuffle([...deckCards(s, 'cg_gig')]).slice(0, 3).map((c) => c.id);
  const names = shiftNames(s, p);
  names.boss = 'the bandleader';
  s.shift = {
    kind: 'gig', track: 'musician', decks: ['cg_gig'], cards, step: 0, score: 0, ok: 0, perf: 0, earned: 0, names, notes: [],
    tier: Math.round(clamp(25 + g.gigs * 2 + (g.trade?.skill ?? 0) / 3)),
    camp: { id: `gig${s.year}`, name: 'A night on the South Side', where: 'the Sunset Café', days: 1, kind: 'gig', won: true, role: 'soldier', how: 'volunteer', valour: 0, plunder: 0, ransom: 0 },
  };
  return 'GIG';
}
function finishGig(s: GameState, p: Person, sh: ActiveShift): string {
  const g = CS(s);
  const camp = sh.camp!;
  g.gigs += 1;
  p.flags.cgGigs = g.gigs;
  if (g.trade) g.trade.skill = Math.min(100, g.trade.skill + 1 + camp.valour);
  const tips = USD(5 + camp.valour * 8);
  pay(s, p, tips, 'Work', 'Tips and a share of the door');
  if (camp.valour >= 4) { ext(p, 'fame', 3); g.standing = clamp(g.standing + 2); }
  return `A night to remember. ${money(s, tips)} in tips.${camp.valour >= 4 ? ' People are talking about you on the Stroll.' : ''}`;
}
SHIFT_HOOKS.gig = finishGig;

// ------------------------------------------------------------ war (played as situations)
function startCampaign(s: GameState, p: Person): string {
  const g = CS(s);
  const rng = R(s);
  const w = warFor(s)!;
  use(s, 'c_campaign');
  const pick = (deck: string, taken: string[]) => { const pool = deckCards(s, deck).filter((c) => !taken.includes(c.id)); return pool.length ? rng.pick(pool).id : undefined; };
  const decks = ['gi_march', 'gi_battle', 'gi_named', 'gi_after'];
  const cards: string[] = [];
  for (const d of decks) { const id = d === 'gi_named' ? `gi_named.${w.card}` : pick(d, cards); if (id) cards.push(id); }
  const names = shiftNames(s, p);
  names.boss = 'the lieutenant';
  s.shift = {
    kind: 'gi', track: careerRank(g)?.id ?? 'private', decks, cards, step: 0, score: 0, ok: 0, perf: 0, earned: 0, names, notes: [],
    tier: Math.round(clamp(25 + g.campaigns * 4 + (p.skills.arms ?? 0) / 2 + (g.career?.rank ?? 0) * 5)),
    camp: { id: `${w.id}${s.year}`, name: w.name, where: w.where, days: 0, kind: 'soldier', won: w.won, role: 'soldier', how: 'levy', valour: 0, plunder: 0, ransom: 0 },
  };
  return 'GI';
}
function finishCampaign(s: GameState, p: Person, sh: ActiveShift): string {
  const camp = sh.camp!;
  const g = CS(s);
  const rng = R(s);
  const w = warFor(s);
  const deadly = w?.deadly ?? 1;
  if (camp.fell || p.stats.health <= 0 || (rng.chance(0.03 * deadly) && !survivesAll(s, p))) {
    if (survivesAll(s, p)) p.stats.health = Math.max(15, p.stats.health);
    else { playerDies(s, `Killed in action in ${camp.where}`); return 'The telegram came to your mother’s door: “The Secretary of War desires me to express his deep regret…”'; }
  }
  g.campaigns += 1;
  p.flags.cgCampaigns = (p.flags.cgCampaigns ?? 0) + 1;
  if (w?.id === 'normandy') p.flags.cgNormandy = 1;
  const lines: string[] = [];
  if (camp.valour >= 4 && rng.chance(0.15)) { p.flags.cgMedal = 1; ext(p, 'fame', 6); g.standing = clamp(g.standing + 8); lines.push('You have been awarded the Silver Star.'); }
  else if (camp.valour >= 2 && rng.chance(0.3)) lines.push('You have the Bronze Star.');
  if (rng.chance(0.15)) { stat(p, 'health', -10); p.flags.cgPurple = 1; lines.push('A Purple Heart, too: shrapnel, and a month in a field hospital.'); }
  p.skills.arms = Math.min(100, (p.skills.arms ?? 0) + 3);
  g.standing = clamp(g.standing + Math.min(6, camp.valour * 2));
  const next = CHI_TRACKS.army[(g.career?.rank ?? 0) + 1];
  if (g.career?.track === 'army' && next && !next.smarts && g.standing >= next.standing && rng.chance(0.3 + camp.valour * 0.08)) {
    g.career.rank += 1; g.career.since = s.year; p.trade = occupation(s, p);
    lines.push(`You have made ${next.title.toLowerCase()}.`);
  }
  log(s, `I came through ${camp.where}.`, camp.won ? 'good' : 'neutral');
  return ['You came through.', ...lines].join(' ');
}
SHIFT_HOOKS.gi = finishCampaign;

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
export function chiYear(s: GameState): string[] {
  const p = player(s);
  if (!p.alive) return [];
  const g = CS(s);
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
  if (g.prison) { g.prison -= 1; if (!g.prison) { delete g.prison; news(s, 'You walked out of the gate at Joliet with a cardboard suitcase and ten dollars.', 'big'); } }
  if (g.studyUntil && s.year >= g.studyUntil) { delete g.studyUntil; g.degree = true; p.flags.cgDegree = 1; news(s, 'Commencement: cap, gown, and a diploma with your name on it.', 'big'); }
  if (g.mortgage) { g.mortgage -= 1; if (!g.mortgage) { delete g.mortgage; news(s, 'The last mortgage payment. The bungalow is yours, free and clear.', 'good'); } }
  // the market
  if (g.stocks > 0) {
    const before = g.stocks;
    g.stocks = Math.round(g.stocks * (hist(s) ? marketReturn(s.year - 1) : rng.float(0.8, 1.25)));
    if (before - g.stocks > USD(100) && hist(s) && s.year - 1 === 1929) { p.flags.cgCrash = 1; news(s, `Your stocks have lost ${money(s, before - g.stocks)}.`, 'bad'); }
  }
  // the Depression: layoffs
  if (g.trade && !g.idle && !g.career && hist(s) && s.year >= 1930 && s.year <= 1940 && !['doctor', 'lawyer', 'shop'].includes(g.trade.id)) {
    if (rng.chance(layoffRisk(s.year) * (g.origin === 'black' ? 1.5 : 1))) { g.idle = true; p.trade = occupation(s, p); news(s, g.origin === 'black' ? 'Laid off. Last hired, first fired — the foreman did not even pretend otherwise.' : 'Laid off. The foreman read the names off a list at the gate.', 'bad'); }
  } else if (g.idle && rng.chance(hist(s) ? clamp(0.5 - layoffRisk(s.year), 0.15, 0.5) : 0.4)) { delete g.idle; p.trade = occupation(s, p); news(s, 'You have been taken back on at work.', 'good'); }
  // the draft
  const w = warFor(s);
  const age = ageOf(s, p);
  if (w && hist(s) && man(p) && !g.career && !g.prison && !studying(s) && age >= 18 && age <= (s.year >= 1950 ? 26 : 37) && g.trade?.id !== 'warplant' && rng.chance(0.45)) {
    g.oldTrade = g.trade; delete g.trade; delete g.idle;
    g.career = { track: 'army', rank: g.degree ? 3 : 0, since: s.year }; p.flags.cgVet = 1; p.trade = occupation(s, p);
    news(s, '“Greetings”: your draft notice has come. You report to the induction center next week.', 'big');
  }
  // the Outfit: the law, and the other gangs
  if (g.career?.track === 'outfit') {
    const r = g.career.rank;
    if (!survivesAll(s, p) && rng.chance((hist(s) && s.year >= 1924 && s.year <= 1930 ? 0.025 : 0.01) + r * 0.005)) { playerDies(s, 'Shot in a gang war'); return g.news; }
    if (rng.chance(g.heat / 300)) {
      const yrs = 1 + rng.int(0, 2);
      g.prison = yrs; g.heat = 0; p.flags.cgJoliet = 1; g.standing = clamp(g.standing + 3);
      news(s, `Arrested and convicted — ${yrs} year${yrs > 1 ? 's' : ''} in Joliet. You kept your mouth shut, and the Outfit will remember it.`, 'bad');
    }
    g.heat = clamp(g.heat - 3);
  }
  if (rng.chance(0.04)) { g.hard = 1; news(s, rng.pick(['The winter of the big snow: the streetcars stopped and the coal ran out.', 'A heat wave: families slept in the parks and on the beaches to escape the flats.', 'Influenza went through the block.']), 'bad'); }
  if (g.history === 'alternate') rollAlt(s);
  people(s, p);
  if (!p.alive) return g.news;
  chronicle(s, p);
  if (!p.alive) return g.news;
  if (ageOf(s, p) === 6 || ageOf(s, p) === 14) p.trade = occupation(s, p);
  if (g.trade?.id === 'warplant' && !man(p)) p.flags.cgRiveter = 1;
  rollEraEvents(s);
  checkAchievements(s);
  return g.news;
}

function yearMoney(s: GameState, p: Person): string {
  const g = CS(s);
  const rng = R(s);
  const h = head(s, p);
  const hh = household(s, h).reduce((n, x) => n + (ageOf(s, x) < 14 ? 0.4 : 1), 0);
  const notes: string[] = [];
  const wl = hist(s) ? wageLevel(s.year) : 1;
  let income = 0;
  if (g.prison) notes.push('A year in Joliet.');
  else {
    if (g.trade && !g.idle && !studying(s) && ageOf(s, p) >= 14) {
      const t = CHI_TRADE_BY_ID[g.trade.id]!;
      const earn = Math.round(USD(t.pay * (0.55 + g.trade.skill / 120) * (useCount(s, 'c_work') ? 1.2 : 1) * wl * (hard(s) ? 0.85 : 1)));
      pay(s, h, earn, 'Work', `A year as a ${t.name.toLowerCase()}`); income += earn;
      g.trade.skill = Math.min(100, g.trade.skill + 1);
    }
    const r = careerRank(g);
    if (r) {
      const earn = Math.round(USD(r.pay) * (g.career!.track === 'outfit' ? (dry(s) ? 1 : 0.5) : g.career!.track === 'army' ? 1 : wl));
      pay(s, h, earn, 'Work', `As ${rankTitle(p, r)}`); income += earn;
    } else if (!g.trade && !studying(s) && ageOf(s, p) >= 16 && g.cls !== 'rich' && rng.chance(hist(s) && s.year >= 1930 && s.year <= 1939 ? 0.45 : 0.85)) {
      const earn = Math.round(USD(rng.int(450, 650)) * wl); pay(s, h, earn, 'Work', 'Odd jobs and day labour'); income += earn;
    }
  }
  if (g.cls === 'rich' || g.cls === 'professional') { const div = Math.round(g.stocks * 0.05) + USD(g.cls === 'rich' ? 2500 : 0); if (div > 0) { pay(s, h, div, 'Property', 'Dividends and rents'); income += div; } }
  const sp = person(s, h.spouseId);
  if (sp?.alive && ageOf(s, sp) >= 16 && ageOf(s, sp) <= 65 && g.cls !== 'rich') {
    const laid = hist(s) && rng.chance(layoffRisk(s.year) * (g.origin === 'black' ? 1.5 : 1));
    const [lo, hi] = man(sp) ? ({ worker: [1000, 1200], clerk: [1200, 1400], shopkeeper: [1400, 1800], professional: [3500, 4500] } as Record<string, [number, number]>)[g.cls] ?? [1000, 1200] : g.origin === 'black' && g.cls === 'worker' ? [400, 600] : [150, 400];
    const add = Math.round(USD(rng.int(lo, hi)) * wl * (laid ? 0.3 : 1)); pay(s, h, add, 'Work', `${sp.first}’s ${man(sp) ? 'wages' : sp.trade === 'Domestic work' ? 'wages in service' : 'boarders and sewing'}${laid ? ' (laid off most of the year)' : ''}`); income += add;
  }
  const teens = household(s, h).filter((x) => x !== p && ageOf(s, x) >= 14 && ageOf(s, x) < 18);
  if (teens.length && g.cls !== 'rich' && g.cls !== 'professional') { const t = Math.round(USD(220) * wl * teens.length); pay(s, h, t, 'Work', 'The older children’s wages'); income += t; }
  const old = household(s, h).filter((x) => ageOf(s, x) >= 65 && x !== h);
  if (old.length && hist(s) && s.year >= 1940) { const ss = USD(250) * old.length; pay(s, h, ss, 'Benefits', 'Social Security'); income += ss; }
  const soldier = g.career?.track === 'army' && h === p && !p.spouseId;
  const pl = hist(s) ? priceLevel(s.year) : 1;
  const living = Math.round(USD((soldier || g.prison ? 30 : 150 + hh * KEEP_ADULT) * pl + (g.cls === 'rich' ? 3000 : 0) * pl - (g.house && !soldier && !g.prison ? 250 * pl : 0)));
  pay(s, h, -living, 'Living', soldier ? 'Cigarettes and the PX' : g.prison ? 'Commissary' : `Rent, coal, groceries and the doctor for ${s.year}`);
  if (g.mortgage) { const m = Math.round(USD(380) * pl); pay(s, h, -m, 'Living', 'The mortgage'); }
  if (hard(s)) notes.push('A hard year.');
  if (h.cash < 0) {
    notes.push('We fell behind with the rent and the grocer.');
    if (h.cash < -USD(800) && g.house === 'bungalow' && g.mortgage) { delete g.house; delete g.mortgage; notes.push('The bank has foreclosed on the bungalow.'); p.flags.cgForeclosed = 1; }
    else if (h.cash < -USD(1000)) { h.cash = -USD(300); g.standing = clamp(g.standing - 5); stat(p, 'happiness', -10); notes.push('Evicted. The bailiffs put the furniture out on the sidewalk; the neighbours carried it to a cousin’s flat, and the landlord wrote off what he could not get.'); }
  }
  for (const t of notes) log(s, t, 'neutral');
  return [`${s.year}: ${money(s, income)} came in; living cost ${money(s, living)}.`, ...notes].join(' ');
}

function people(s: GameState, p: Person): void {
  const g = CS(s);
  const rng = R(s);
  const flu = !hist(s) ? 1 : s.year === 1920 ? 1.3 : 1;
  const better = hist(s) && s.year >= 1945 ? 0.75 : 1; // penicillin
  for (const o of Object.values(s.people)) {
    if (!o.alive || o.id === p.id || o.country !== CHI_C) continue;
    const a = ageOf(s, o);
    const q = (a < 1 ? 0.08 : a < 5 ? 0.012 : a < 15 ? 0.003 : 0.005 * Math.exp(0.07 * (a - 25))) * flu * better;
    const fam = p.rels[o.id] && ['parent', 'child', 'spouse', 'sibling'].includes(p.rels[o.id]!.kind);
    if (rng.chance(Math.min(0.6, q)) && !(fam && cheatOn(s, 'protectFamily'))) {
      o.alive = false; o.deathYear = s.year;
      o.deathCause = flu > 1 ? 'Influenza' : a < 5 ? rng.pick(['Diphtheria', 'Scarlet fever', 'Whooping cough']) : a > 70 ? 'Old age' : rng.pick(['Tuberculosis', 'Pneumonia', 'A heart attack', 'An accident at work', 'A streetcar accident', 'Cancer']);
      if (p.rels[o.id]) news(s, `${fullName(o)} died (${o.deathCause.toLowerCase()}).`, fam ? 'bad' : 'neutral');
      if (fam) stat(p, 'happiness', -12);
      if (fam && p.parents.includes(o.id) && o.cash > 0) { pay(s, p, o.cash, 'Inheritance', `From ${fullName(o)}`); o.cash = 0; }
    }
  }
  const sp = person(s, p.spouseId);
  const mother = p.gender === 'female' ? p : sp?.gender === 'female' ? sp : undefined;
  const father = mother === p ? sp : p;
  const boom = hist(s) && s.year >= 1946 ? 1.3 : hist(s) && s.year >= 1931 && s.year <= 1939 ? 0.7 : 1;
  if (sp?.alive && mother && father && ageOf(s, mother) >= 18 && ageOf(s, mother) <= 42 && !(g.career?.track === 'army' && warFor(s)) && !g.prison && rng.chance(0.2 * boom)) {
    const kid = birth(s, { birthYear: s.year, parents: [father, mother], hood: g.hood, last: father.last, origin: g.origin });
    kid.sig = true; kid.trade = 'Child'; kid.flags.keep = 1;
    relate(s, p, kid, 'child', 'parent', 90, 90);
    relate(s, sp, kid, 'child', 'parent', 90, 90);
    news(s, `${kid.first} was born${hist(s) && s.year >= 1946 ? ' — one of the baby boom' : ''}.`, 'big');
    if (mother === p && !survivesAll(s, p) && rng.chance(0.006)) { playerDies(s, 'Childbirth'); return; }
  }
  const age = ageOf(s, p);
  applyYearCheats(s, p);
  stat(p, 'health', ((88 - Math.max(0, age - 28) * 0.8) - p.stats.health) * 0.25);
  if (age > 30) stat(p, 'looks', -rng.float(0, 1));
  const q = (age < 1 ? 0.06 : age < 5 ? 0.01 : age < 15 ? 0.003 : 0.005 * Math.exp(0.07 * (age - 25))) * clamp(Math.exp((60 - p.stats.health) / 25), 0.4, 6) * better;
  if (!survivesAll(s, p) && (p.stats.health <= 0 || rng.chance(Math.min(0.6, q)))) { playerDies(s, age > 70 ? 'Old age' : rng.pick(['Tuberculosis', 'Pneumonia', 'A heart attack', 'Cancer', 'A streetcar accident'])); return; }
  if (survivesAll(s, p) && p.stats.health <= 0) p.stats.health = 1;
}

function chronicle(s: GameState, p: Person): void {
  const g = CS(s);
  if (!hist(s)) return;
  for (const c of CHI_CHRONICLE) {
    if (c.y !== s.year || g.seen.includes(c.id)) continue;
    g.seen.push(c.id);
    news(s, c.text, c.tone);
    switch (c.fx) {
      case 'banks': if (purse(s, p) > USD(50) && R(s).chance(0.4)) { const lost = Math.round(purse(s, p) * 0.4); spend(s, p, lost, 'Lost when the bank failed'); news(s, `Your bank has closed its doors for good. You got back sixty cents on the dollar — ${money(s, lost)} is gone.`, 'bad'); } g.hard = Math.max(g.hard ?? 0, 1); break;
      case 'repeal': if (g.career?.track === 'outfit') news(s, 'The beer business is legal now. The Outfit is moving into gambling, the unions and the slot machines.', 'neutral'); break;
      case 'peace': if (g.career?.track === 'army' && g.career.since >= 1940) { delete g.career; if (g.oldTrade) { g.trade = g.oldTrade; delete g.oldTrade; } p.trade = occupation(s, p); news(s, 'You have been discharged — the “ruptured duck” on your lapel, and a train home to Union Station.', 'big'); } break;
      case 'war': if (g.career?.track === 'army') news(s, 'Your unit is on alert.', 'neutral'); break;
      default: break;
    }
  }
}

function rollAlt(s: GameState): void {
  const g = CS(s);
  const rng = R(s);
  g.altWar ??= {};
  if (rng.chance(0.06)) g.altWar[s.year] = rng.pick(['Mexico', 'Japan', 'a European alliance', 'a rebellion in the South']);
  for (const k of Object.keys(g.altWar)) if (Number(k) < s.year - 3) delete g.altWar[Number(k)];
}

/** Plain numbers for the screen. */
export function chiView(s: GameState) {
  const g = CS(s);
  const p = player(s);
  const w = warFor(s);
  const r = careerRank(g);
  return {
    year: yearLabel(s.year), president: presidentOf(s.year), mayor: mayorOf(s.year), cls: CHI_CLASS_NAME[g.cls], origin: CHI_ORIGIN_NAME[g.origin], hood: g.hood,
    house: g.house, mortgage: g.mortgage, stocks: g.stocks, degree: !!g.degree, studying: g.studyUntil, idle: !!g.idle, prison: g.prison, heat: g.career?.track === 'outfit' ? Math.round(g.heat) : undefined,
    standing: Math.round(g.standing), trade: g.trade ? { ...g.trade, name: CHI_TRADE_BY_ID[g.trade.id]!.name } : undefined,
    career: r ? rankTitle(p, r) : undefined, war: w ? { name: w.name, where: w.where } : undefined, hard: hard(s), dry: hist(s) && dry(s),
    election: isPresidential(s.year) ? 'presidential' : isMayoral(s.year) ? 'mayoral' : undefined,
    campaigns: g.campaigns, gigs: g.gigs, runs: g.runs, news: g.news, purse: purse(s, p),
  };
}

export function chiHeir(s: GameState, h: Person): void {
  const g = CS(s);
  delete g.career; delete g.prison; delete g.idle; delete g.studyUntil; delete g.oldTrade;
  g.heat = 0;
  if (g.trade && CHI_TRADE_BY_ID[g.trade.id]!.who === 'men' && !man(h)) delete g.trade;
  if (g.trade && CHI_TRADE_BY_ID[g.trade.id]!.who === 'women' && man(h)) delete g.trade;
  if (g.trade && CHI_TRADE_BY_ID[g.trade.id]!.degree) delete g.trade;
  delete g.degree;
  g.campaigns = 0; g.gigs = 0; g.runs = 0; g.votes = 0;
  g.standing = Math.round(g.standing * 0.7);
  h.trade = occupation(s, h);
}
ERA_HOOKS.chiHeir = chiHeir;
