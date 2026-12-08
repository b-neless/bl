// Victorian London: a life in the capital from 1840, lived a year at a time, to
// the Great War and beyond. Barrow, dock, workshop, shop or office; the police on
// the beat (played as situations); the army in the Crimea, India, Africa and
// Flanders (campaigns played as situations); domestic service and nursing; the
// Commons. The vote widens from the £10 householder to every man and, in 1918,
// to women over thirty; the workhouse waits for those who fall too far. Women
// worked — as seamstresses, laundresses, servants, nurses and typists — but could
// not vote, sit in Parliament or join the police or army; the game says so where
// it matters. Deterministic: R(s) only.
import type { GameState, Person, Gender, ActiveShift } from '../types.js';
import type { VicState, VicTrack } from './vtypes.js';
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
import { deckCards } from '../content.js';
import {
  GBP, VIC_START, VIC_C, VIC_CLASS_NAME, VIC_FAITH_NAME, monarchOf, pmOf, ELECTIONS, VIC_CHRONICLE, vicWarIn, VIC_TRADES, VIC_TRADE_BY_ID,
  VIC_TRACKS, COMMISSION_PRICE, ELECTION_COST, DISTRICTS,
  type VicClass, type VicFaith, type VicWar, type VicRank,
} from '../../content/victorian.js';

export function VS(s: GameState): VicState { if (!s.vic) throw new Error('Not a Victorian London game'); return s.vic; }
export const yearLabel = (y: number): string => `${y}`;
const man = (p: Person) => p.gender === 'male';
export function careerRank(g: VicState): VicRank | undefined { return g.career ? VIC_TRACKS[g.career.track][g.career.rank] : undefined; }
export function rankTitle(p: Person, r: VicRank): string { return !man(p) && r.female ? r.female : r.title; }
const SURNAMES: Record<VicFaith, readonly string[]> = {
  anglican: ['Smith', 'Jones', 'Brown', 'Taylor', 'Wilson', 'Wright', 'Robinson', 'Thompson', 'White', 'Hughes', 'Green', 'Hall', 'Wood', 'Clarke', 'Jackson', 'Barnes', 'Fletcher'],
  nonconformist: ['Evans', 'Roberts', 'Hughes', 'Price', 'Wesley', 'Booth', 'Fox', 'Lambert', 'Pearce'],
  catholic: ['Murphy', 'O’Brien', 'Sullivan', 'Kelly', 'Ryan', 'Byrne', 'Doyle', 'Connolly', 'Walsh'],
  jewish: ['Cohen', 'Levy', 'Isaacs', 'Abrahams', 'Solomon', 'Moses', 'Hart', 'Jacobs', 'Mendoza'],
};
function birth(s: GameState, o: { birthYear: number; gender?: Gender; parents?: Person[]; district: string; first?: string; last?: string }): Person {
  const x = makePerson(s, { birthYear: o.birthYear, country: VIC_C, city: o.district, wealthClass: 1, ...(o.parents ? { parents: o.parents } : {}), ...(o.gender ? { gender: o.gender } : {}), ...(o.first ? { first: o.first } : {}) });
  if (o.last) x.last = o.last;
  if (o.first) x.first = o.first;
  return x;
}

// ------------------------------------------------------------ a new life
export interface VicStart { seed?: number; first?: string; gender?: Gender; cls?: VicClass; faith?: VicFaith; start?: 'born' | 'youth' | 'adult'; history?: 'historical' | 'alternate' }
const START: Record<VicClass, { cash: number; standing: number; trade?: string; estate: number }> = {
  labourer: { cash: 3, standing: 10, trade: 'coster', estate: 0 },
  artisan: { cash: 12, standing: 20, trade: 'carpenter', estate: 0 },
  shopkeeper: { cash: 80, standing: 30, trade: 'shop', estate: 0 },
  professional: { cash: 300, standing: 40, estate: 0 },
  gentry: { cash: 3000, standing: 60, estate: 1500 },
};

export function newVicGame(o: VicStart = {}): GameState {
  const seed = (o.seed ?? Math.floor(Math.random() * 2 ** 31)) >>> 0;
  const s = emptyState(seed, VIC_START);
  s.era = 'victorian';
  const rng = R(s);
  const cls = o.cls ?? 'labourer';
  const faith: VicFaith = o.faith ?? 'anglican';
  const st = START[cls];
  const district = faith === 'jewish' && (cls === 'labourer' || cls === 'artisan') ? 'Spitalfields' : faith === 'catholic' && cls === 'labourer' ? 'St Giles' : rng.pick(DISTRICTS[cls]);
  const myAge = o.start === 'born' ? 0 : o.start === 'adult' ? 20 : 16;
  const fam = rng.pick(SURNAMES[faith]);
  const father = birth(s, { birthYear: VIC_START - myAge - rng.int(26, 38), gender: 'male', district, last: fam });
  const mother = birth(s, { birthYear: VIC_START - myAge - rng.int(20, 30), gender: 'female', district, last: fam });
  relate(s, father, mother, 'spouse', 'spouse', rng.int(45, 80)); father.spouseId = mother.id; mother.spouseId = father.id;
  const me = birth(s, { birthYear: VIC_START - myAge, parents: [father, mother], district, last: fam, ...(o.gender ? { gender: o.gender } : {}), ...(o.first ? { first: o.first } : {}) });
  s.playerId = me.id; me.wasPlayer = true; me.sig = true;
  relate(s, me, father, 'parent', 'child', 70, 80);
  relate(s, me, mother, 'parent', 'child', 80, 85);
  for (let i = 0; i < rng.int(1, 4); i++) {
    const sb = birth(s, { birthYear: Math.max(mother.birthYear + 15, VIC_START - rng.int(Math.max(0, myAge - 8), myAge + 8)), parents: [father, mother], district, last: fam });
    if (ageOf(s, sb) < 0) continue;
    relate(s, me, sb, 'sibling', 'sibling', rng.int(45, 80)); sb.sig = true; sb.flags.keep = 1;
  }
  for (const x of [father, mother]) { x.sig = true; x.flags.keep = 1; }
  father.trade = cls === 'gentry' ? 'A country gentleman' : cls === 'professional' ? rng.pick(['A solicitor', 'A doctor', 'A bank clerk']) : VIC_TRADE_BY_ID[st.trade ?? 'coster']!.name;
  mother.trade = cls === 'labourer' ? 'Charwoman' : cls === 'artisan' ? 'Seamstress' : cls === 'shopkeeper' ? 'In the shop' : 'Mistress of the household';
  const patron = birth(s, { birthYear: VIC_START - rng.int(40, 58), gender: 'male', district: cls === 'gentry' ? 'Mayfair' : 'the City', last: rng.pick(SURNAMES.anglican) });
  patron.trade = cls === 'gentry' || cls === 'professional' ? 'A Member of Parliament' : cls === 'shopkeeper' ? 'A wholesaler in the City' : 'A master of the trade'; patron.sig = true; patron.flags.keep = 1; patron.cash = GBP(20000);
  relate(s, me, patron, 'boss', 'coworker', 40, 35);
  for (let i = 0; i < 5; i++) {
    const n = birth(s, { birthYear: VIC_START - myAge - rng.int(-4, 10), district, last: rng.pick(SURNAMES[rng.chance(0.7) ? faith : 'anglican']) });
    n.trade = ageOf(s, n) < 12 ? 'Child' : rng.pick(['Docker', 'Costermonger', 'Seamstress', 'Clerk', 'Cab driver', 'Laundress', 'Shop assistant']);
    n.sig = true; n.flags.keep = 1;
    if (myAge >= 6) relate(s, me, n, 'friend', 'friend', rng.int(35, 65));
  }
  const tradeId = st.trade && !man(me) && VIC_TRADE_BY_ID[st.trade]!.who === 'men' ? 'seamstress' : cls === 'professional' && !man(me) ? 'governess' : st.trade;
  s.vic = { cls, faith, history: o.history ?? 'historical', district, estate: GBP(st.estate), standing: st.standing, campaigns: 0, beats: 0, votes: 0, arrests: 0, schooling: 0, seen: [], news: [],
    ...(tradeId && myAge >= 14 ? { trade: { id: tradeId, skill: 30, since: VIC_START } } : {}),
    ...(cls === 'professional' && myAge >= 16 && man(me) ? { career: { track: 'office' as const, rank: 1, since: VIC_START } } : {}) };
  if (myAge >= 16) me.cash = GBP(st.cash); else father.cash = GBP(st.cash);
  me.trade = occupation(s, me);
  log(s, `I was ${myAge ? `born ${myAge} years ago` : 'born'} in London, in ${district}, to a ${VIC_FAITH_NAME[faith]} family. ${VIC_CLASS_NAME[cls]}.`, 'big');
  if (myAge > 0) log(s, `It is ${s.year}, in the reign of ${monarchOf(s.year)}. I am ${fullName(me)}, ${myAge} years old.`, 'neutral');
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
function news(s: GameState, t: string, tone: 'good' | 'bad' | 'neutral' | 'big' = 'neutral'): void { log(s, t, tone); VS(s).news.push(t); }
const hist = (s: GameState) => VS(s).history === 'historical';
export function occupation(s: GameState, p: Person): string {
  const g = VS(s);
  const age = ageOf(s, p);
  if (age < 5) return 'Child';
  if (age < 14) return g.cls === 'gentry' ? (man(p) ? 'At school' : 'With the governess') : g.schooling > 0 ? 'At school' : 'Running errands';
  const r = careerRank(g);
  if (r) return rankTitle(p, r);
  if (g.trade) return VIC_TRADE_BY_ID[g.trade.id]!.name;
  if (g.cls === 'gentry') return man(p) ? 'A gentleman' : 'A lady';
  if (g.cls === 'professional') return man(p) ? 'A gentleman of no profession' : 'A lady at home';
  return 'Casual labourer';
}
export function warFor(s: GameState, y = s.year): VicWar | undefined {
  const g = VS(s);
  if (g.history === 'historical') return vicWarIn(y);
  const c = g.altWar?.[y];
  return c ? { id: `alt${y}`, from: y, to: y, name: `War with ${c}`, where: c, card: 'alt', won: true } : undefined;
}
const hard = (s: GameState) => (VS(s).hard ?? 0) > 0;
/** Who may vote, by the law of the year. */
export function canVote(s: GameState, p: Person): string | undefined {
  const g = VS(s);
  const age = ageOf(s, p);
  if (!man(p)) return s.year >= 1918 && hist(s) ? (age >= 30 ? undefined : 'Women may vote from thirty.') : 'Women do not have the vote — yet.';
  if (age < 21) return 'You must be twenty-one.';
  if (!hist(s) || s.year >= 1918) return undefined;
  if (s.year < 1867) return ['shopkeeper', 'professional', 'gentry'].includes(g.cls) || purse(s, p) >= GBP(200) ? undefined : 'Only men in houses worth ten pounds a year have the vote.';
  return supported(s, p) || (p.parents.some((id) => person(s, id)?.alive) && age < 25) ? 'Only householders have the vote — you live under your father’s roof.' : undefined;
}

// ------------------------------------------------------------ actions
export interface VicAction { id: string; label: string; group: string; locked?: string; hint?: string }
export function vicActions(s: GameState, p: Person): VicAction[] {
  const out: VicAction[] = [];
  const add = (id: string, label: string, group: string, locked?: string, hint?: string) => out.push({ id, label, group, ...(locked ? { locked } : {}), ...(hint ? { hint } : {}) });
  if (!p.alive) return out;
  const g = VS(s);
  const age = ageOf(s, p);
  if (s.shift?.kind === 'redcoat' || s.shift?.kind === 'beat') { add('v_continue', s.shift.kind === 'redcoat' ? 'Back to the regiment' : 'Back to the beat', 'Now'); return out; }
  const once = (k: string, n = 1) => (useCount(s, k) >= n ? 'Done this year.' : undefined);
  const cash = purse(s, p);
  const W = 'Work';
  if (age < 5) add('v_play', 'Play in the street', W, once('v_play', 2));
  else if (age < 14) {
    const school = g.cls === 'gentry' ? (man(p) ? 'Go to school (Eton, Harrow or a prep school)' : 'Lessons with the governess') : g.cls === 'professional' ? 'Go to a grammar school' : hist(s) && s.year >= 1870 ? 'Go to the board school' : 'Go to the ragged school';
    add('v_school', school, W, once('v_school'));
    if ((g.cls === 'labourer' || g.cls === 'artisan') && age >= 8) add('v_childwork', man(p) ? 'Sweep crossings and hold horses for pennies' : 'Sell matches and watercress in the street', W, once('v_childwork') ?? (hist(s) && s.year >= 1880 ? 'School is compulsory now.' : undefined), 'Every penny helps.');
  } else {
    if (g.trade) {
      const t = VIC_TRADE_BY_ID[g.trade.id]!;
      add('v_work', `Work all hours as a ${t.name.toLowerCase()} (skill ${Math.round(g.trade.skill)})`, W, once('v_work'), 'More money and skill, at a cost to your health.');
      add('v_quit', 'Give up your trade', W);
    } else if (!g.career) {
      for (const t of VIC_TRADES) {
        const lock = t.who === 'men' && !man(p) ? 'Men’s work.' : t.who === 'women' && man(p) ? 'Women’s work.' : t.min && p.stats.smarts < t.min ? `Needs smarts ${t.min}.` : t.from && hist(s) && s.year < t.from ? `Not until the ${t.from}s.` : g.cls === 'gentry' && t.id !== 'governess' ? 'A gentleman — or a lady — does not go into trade.' : undefined;
        add(`v_trade:${t.id}`, `Take up a trade: ${t.name.toLowerCase()}`, 'Choose a trade', lock, t.desc);
      }
    }
  }
  // --- careers
  const C = 'Careers';
  if (age >= 14) {
    const r = careerRank(g);
    if (g.career && r) {
      const t = g.career.track;
      const next = VIC_TRACKS[t][g.career.rank + 1];
      if (next && t !== 'army') {
        const lock = once('v_promote') ?? (t === 'office' && !man(p) && g.career.rank >= 1 ? 'Women were not made chief clerks.' : t === 'commons' && !man(p) && next.id === 'pm' ? 'Not in this century.' : g.standing < next.standing ? `You need standing ${next.standing}.` : next.smarts && p.stats.smarts < next.smarts ? `Needs smarts ${next.smarts}.` : undefined);
        add('v_promote', `Seek promotion: ${rankTitle(p, next)}`, C, lock);
      }
      if (t === 'army' && next && next.id === 'lieutenant' && g.career.rank === 2) add('v_fromranks', 'Seek a commission from the ranks', C, once('v_promote') ?? (g.standing < 50 ? 'You need standing 50.' : undefined), 'Rare, but it happens to a sergeant who has done great things.');
      if (t === 'police') add('v_beat', 'Walk your beat', C, once('v_beat'), `Night and day, in all weathers. Beats walked: ${g.beats}.`);
      if (t === 'commons') add('v_speech', 'Speak in the Commons', C, once('v_speech'));
      add('v_leavecareer', t === 'army' ? 'Buy your discharge' : t === 'commons' ? 'Stand down at the next election' : 'Give notice', C);
    } else if (!g.career) {
      add('v_police', 'Join the Metropolitan Police', C, !man(p) ? 'The police took no women until 1919.' : age < 20 || age > 35 ? 'The police take men from twenty to thirty-five.' : g.cls === 'gentry' ? 'A gentleman in a constable’s helmet? Never.' : undefined, 'A blue coat, a top hat (later a helmet), a rattle and a truncheon — and a pension.');
      add('v_army', 'Take the Queen’s shilling', C, !man(p) ? 'Women did not serve — though Miss Nightingale’s nurses went to the Crimea.' : age < 18 || age > 40 ? 'The army takes men from eighteen.' : undefined, 'Enlist as a private: food, a red coat, and the world.');
      if (man(p) && (g.cls === 'gentry' || g.cls === 'professional')) add('v_commission', hist(s) && s.year >= 1871 ? 'Sit the Sandhurst examination for a commission' : `Buy a commission (${money(s, GBP(COMMISSION_PRICE))})`, C, age < 17 || age > 30 ? 'Officers start young.' : hist(s) && s.year >= 1871 ? (p.stats.smarts < 55 ? 'Needs smarts 55.' : undefined) : cash < GBP(COMMISSION_PRICE) ? `It costs ${money(s, GBP(COMMISSION_PRICE))}.` : undefined, 'Enter the army as an officer.');
      add('v_office', man(p) ? 'Start as an office boy in a firm in the City' : 'Learn the typewriter and take a post as a typist', C, man(p) ? (age > 20 ? 'Too old to start as an office boy.' : undefined) : hist(s) && s.year < 1885 ? 'Not until the typewriter comes, in the 1880s.' : undefined, 'Ledgers, letters and a high stool.');
      add('v_service', man(p) ? 'Go into service as a hall boy' : 'Go into service as a maid of all work', C, g.cls === 'gentry' || g.cls === 'professional' ? 'Your family keeps servants; it does not become them.' : age > 30 ? 'Too old to start in service.' : undefined, 'Up at five, in bed at eleven, one afternoon off a week — but fed, and a roof.');
      add('v_nursing', 'Train as a nurse', C, man(p) ? 'Nursing is women’s work now.' : hist(s) && s.year < 1860 ? 'Not until Miss Nightingale’s school opens in 1860.' : age > 35 ? 'Too old to begin.' : undefined, 'St Thomas’ Hospital: clean wards, fresh air, and discipline.');
      if (age >= 21 && ELECTIONS.includes(s.year)) add('v_stand', `Stand for Parliament (${money(s, GBP(ELECTION_COST))})`, C, !man(p) && (!hist(s) || s.year < 1918) ? 'Women may not stand for Parliament.' : g.faith === 'jewish' && hist(s) && s.year < 1858 ? 'A Jew cannot take the Christian oath — not until 1858.' : g.cls !== 'gentry' && g.cls !== 'professional' && g.standing < 50 ? 'You need standing 50, or a gentleman’s position.' : cash < GBP(ELECTION_COST) ? `An election costs ${money(s, GBP(ELECTION_COST))}.` : undefined, hist(s) && s.year < 1911 ? 'MPs are not paid.' : 'MPs are paid £400 a year.');
    }
  }
  // --- war
  const w = warFor(s);
  if (g.career?.track === 'army' && w) add('v_campaign', `Sail with your regiment: ${w.name}`, 'War', useCount(s, 'v_campaign') ? 'You have been on campaign this year.' : undefined);
  else if (g.career?.track === 'army') add('v_drill', 'Drill on the parade ground', 'War', once('v_drill'));
  if (hist(s) && w?.id === 'greatwar' && man(p) && !g.career && age >= 18 && age <= 41) add('v_enlist', s.year >= 1916 ? 'Answer your call-up papers' : 'Volunteer for Kitchener’s army', 'War', undefined, s.year >= 1916 ? 'Conscription: single men first, then everyone.' : 'Your country needs you.');
  // --- politics
  const P = 'Votes';
  if (ELECTIONS.includes(s.year) && age >= 18) add('v_vote', 'Vote in the general election', P, once('v_vote') ?? canVote(s, p), hist(s) && s.year < 1872 ? 'There is no secret ballot: you call out your vote at the hustings, in front of everyone.' : 'A secret ballot, since 1872.');
  if (!man(p) && hist(s) && s.year >= 1903 && s.year < 1918 && age >= 16) add('v_suffrage', 'March with the suffragettes', P, once('v_suffrage'), 'Deeds, not words.');
  // --- the city
  const F = 'London';
  if (age >= 12) add('v_musichall', hist(s) && s.year < 1850 ? 'Go to a penny gaff' : 'Go to the music hall', F, once('v_musichall'));
  add('v_church', g.faith === 'jewish' ? 'Go to synagogue' : g.faith === 'catholic' ? 'Go to mass' : g.faith === 'nonconformist' ? 'Go to chapel' : 'Go to church', F, once('v_church'));
  add('v_park', 'Walk in the park on Sunday', F, once('v_park'));
  if (age >= 8 && hist(s) && s.year === 1851) add('v_exhibition', 'Visit the Great Exhibition (a shilling)', F, p.flags.vcExhibition ? 'You have been.' : cash < 48 ? 'You need a shilling.' : undefined, 'The Crystal Palace in Hyde Park.');
  if (age >= 8 && (!hist(s) || s.year >= 1850)) add('v_seaside', `Take the train to the seaside (${money(s, GBP(1))})`, F, once('v_seaside') ?? (cash < GBP(1) ? `It costs ${money(s, GBP(1))}.` : undefined), 'Margate, Southend or Brighton.');
  if (age >= 16 && (!hist(s) || s.year >= 1850)) add('v_photo', `Have your photograph taken (${money(s, 240)})`, F, once('v_photo') ?? (cash < 240 ? 'It costs five shillings.' : undefined));
  if (age >= 16) add('v_pub', 'Go to the pub', F, once('v_pub'));
  // --- home
  const H = 'Home & family';
  if (age >= 18) add('v_dinner', `Give a Sunday dinner (${money(s, GBP(1))})`, H, once('v_dinner') ?? (cash < GBP(1) ? `It costs ${money(s, GBP(1))}.` : undefined));
  if (age >= 18 && !p.spouseId) add('v_marry', 'Court someone and marry', H, once('v_marry'), 'The banns read three Sundays in church — or chapel, or a synagogue, or the register office.');
  return out;
}

export function vicAct(s: GameState, p: Person, id: string): string {
  const a = vicActions(s, p).find((x) => x.id === id);
  if (!a) return 'Not now.';
  if (a.locked) return a.locked;
  const g = VS(s);
  const rng = R(s);
  const [verb, arg] = id.split(':');
  const join = (track: VicTrack, rank = 0) => { g.career = { track, rank, since: s.year }; delete g.trade; p.trade = occupation(s, p); };
  switch (verb) {
    case 'v_continue': return 'CONTINUE';
    case 'v_play': use(s, 'v_play'); stat(p, 'happiness', 3); return rng.pick(['Hopscotch chalked on the pavement.', 'You followed the organ grinder and his monkey for three streets.', 'You watched the lamplighter go up and down his ladder.']);
    case 'v_school': use(s, 'v_school'); g.schooling += 1; stat(p, 'smarts', 3); return g.cls === 'gentry' && man(p) ? 'Latin, Greek, cricket and cold baths.' : rng.pick(['Copybooks, slates and the three Rs, chanted in rows.', 'The Kings and Queens of England, and the cane when you forgot one.']);
    case 'v_childwork': { use(s, 'v_childwork'); const earn = GBP(rng.float(2, 4)); pay(s, head(s, p), earn, 'Work', 'Pennies from the street'); stat(p, 'health', -1); return `You brought home ${money(s, earn)} over the year, a penny at a time.`; }
    case 'v_trade': { const t = VIC_TRADE_BY_ID[arg!]!; g.trade = { id: t.id, skill: 15, since: s.year }; p.trade = t.name; return `You have taken up a trade: ${t.name.toLowerCase()}. ${t.desc}`; }
    case 'v_work': use(s, 'v_work'); stat(p, 'health', -3); g.trade!.skill = Math.min(100, g.trade!.skill + 4); return 'Sixteen-hour days, and Sundays too.';
    case 'v_quit': delete g.trade; p.trade = occupation(s, p); return 'You have given up your trade.';
    case 'v_police': join('police'); return 'You took the oath, and were given a number, a coat, a rattle and a truncheon. Your beat is twenty minutes round, and the sergeant will check you pass each point on time.';
    case 'v_army': join('army'); ext(p, 'fitness', 2); return 'The recruiting sergeant gave you a shilling and a pint. You are a private soldier now, for twelve years.';
    case 'v_commission': if (!(hist(s) && s.year >= 1871)) spend(s, p, GBP(COMMISSION_PRICE), 'A commission'); join('army', 3); g.standing = clamp(g.standing + 5); return hist(s) && s.year >= 1871 ? 'You passed for Sandhurst, and came out a lieutenant.' : 'Your commission as a lieutenant is gazetted. A new uniform from Savile Row, and a mess bill already.';
    case 'v_office': join('office'); return man(p) ? 'Copying letters, running errands, and sweeping out the office before the clerks arrive.' : 'A typewriter, a desk in a room full of other young women, and your own wages.';
    case 'v_service': join('service'); return man(p) ? 'Blacking boots, carrying coals, and running for the butler.' : 'Up at five to black the grates and light the fires; in bed at eleven after the last of the washing-up.';
    case 'v_nursing': join('nursing'); return 'A probationer at St Thomas’: scrubbing, bandaging, and Miss Nightingale’s rules.';
    case 'v_stand': return stand(s, p);
    case 'v_promote': return promote(s, p);
    case 'v_fromranks': { use(s, 'v_promote'); if (rng.chance(0.25)) { g.career!.rank = 3; g.standing = clamp(g.standing + 5); p.trade = occupation(s, p); p.flags.vcRanks = 1; return 'You have been commissioned from the ranks. The other officers are polite, and not much more.'; } return 'Not this year.'; }
    case 'v_beat': return startBeat(s, p);
    case 'v_speech': { use(s, 'v_speech'); if (rng.chance(clamp(0.25 + (p.stats.smarts - 50) / 120 + g.standing / 300, 0.05, 0.7))) { g.standing = clamp(g.standing + 4); ext(p, 'fame', 3); return 'The House was full, and listened. The papers printed your speech in full.'; } return rng.pick(['You spoke to empty benches at two in the morning.', 'You were shouted down.']); }
    case 'v_leavecareer': { const was = g.career?.track; if (was === 'army' && (g.career?.rank ?? 0) < 3) spend(s, p, Math.min(GBP(20), Math.max(0, purse(s, p))), 'Your discharge'); delete g.career; p.trade = occupation(s, p); return 'You have left.'; }
    case 'v_campaign': return startCampaign(s, p);
    case 'v_drill': use(s, 'v_drill'); ext(p, 'fitness', 3); p.skills.arms = Math.min(100, (p.skills.arms ?? 0) + 2); return 'Drill, musketry, pipeclay and polish.';
    case 'v_enlist': join('army'); ext(p, 'fitness', 2); return s.year >= 1916 ? 'Your papers came. A few weeks’ training, and then France.' : 'You queued outside the recruiting office with your pals from the street. You will all serve together.';
    case 'v_vote': use(s, 'v_vote'); g.votes += 1; p.flags.vcVote = g.votes; if (!man(p)) p.flags.vcWomanVote = 1; return hist(s) && s.year < 1872 ? 'You called out your vote at the hustings. Half the crowd cheered and the other half threw cabbages.' : 'A pencil, a cross in a box, and the ballot paper folded into the tin box.';
    case 'v_suffrage': {
      use(s, 'v_suffrage'); p.flags.vcSuffragette = 1; ext(p, 'stress', 4);
      if (rng.chance(0.35)) { g.arrests += 1; p.flags.vcArrests = g.arrests; stat(p, 'health', -8); g.standing = clamp(g.standing - 2); return rng.pick(['You were arrested in Parliament Square. In Holloway you went on hunger strike, and were let out under the Cat and Mouse Act to recover.', 'You threw a stone through a window in Whitehall, and got two months in Holloway.']); }
      return 'Thousands of women in purple, white and green, marching from the Embankment to the Albert Hall.';
    }
    case 'v_musichall': use(s, 'v_musichall'); stat(p, 'happiness', 5); return rng.pick(['A lion comique in a loud suit singing “Champagne Charlie”, and the whole gallery joining in.', 'A male impersonator in a top hat, a juggler, and a sad song that made everyone cry.']);
    case 'v_church': use(s, 'v_church'); ext(p, 'stress', -3); stat(p, 'happiness', 2); return g.faith === 'jewish' ? 'The Great Synagogue in Duke’s Place, and gossip afterwards in the street.' : g.faith === 'catholic' ? 'Mass, crowded with Irish families, and a priest who knows everyone by name.' : g.faith === 'nonconformist' ? 'Hymns sung loud enough to lift the roof, and a sermon against drink.' : 'Morning prayer, the rector, and the squire’s family in the front pew.';
    case 'v_park': use(s, 'v_park'); ext(p, 'stress', -3); stat(p, 'happiness', 2); return g.cls === 'gentry' ? 'Rotten Row in Hyde Park, on horseback, to see and be seen.' : 'Victoria Park, a band playing, and your Sunday best.';
    case 'v_exhibition': p.flags.vcExhibition = 1; spend(s, p, 48, 'The Great Exhibition'); stat(p, 'happiness', 8); stat(p, 'smarts', 2); return 'Steam hammers, the Koh-i-Noor, a fountain of glass, and people from every nation on earth under one glass roof.';
    case 'v_seaside': use(s, 'v_seaside'); spend(s, p, GBP(1), 'A day at the seaside'); stat(p, 'happiness', 6); ext(p, 'stress', -5); return 'Donkeys, cockles, the pier, and paddling with your skirts or trousers rolled up.';
    case 'v_photo': use(s, 'v_photo'); spend(s, p, 240, 'A photograph'); stat(p, 'happiness', 2); return 'You had to keep perfectly still for half a minute, with your head in a clamp. You look very serious.';
    case 'v_pub': use(s, 'v_pub'); stat(p, 'happiness', 3); return rng.pick(['Gin, gaslight and a piano.', 'A pint of porter and the news of the street.']);
    case 'v_dinner': use(s, 'v_dinner'); spend(s, p, GBP(1), 'Sunday dinner'); stat(p, 'happiness', 4); for (const r of Object.values(p.rels)) if (['parent', 'child', 'sibling', 'friend'].includes(r.kind)) r.aff = Math.min(100, r.aff + 2); return 'A joint of beef from the baker’s oven, and the whole family round the table.';
    case 'v_marry': return marry(s, p);
    default: return 'Not now.';
  }
}

function promote(s: GameState, p: Person): string {
  const g = VS(s);
  const rng = R(s);
  use(s, 'v_promote');
  const next = VIC_TRACKS[g.career!.track][g.career!.rank + 1]!;
  const patron = Object.entries(p.rels).find(([id, r]) => r.kind === 'boss' && person(s, id)?.alive)?.[1];
  const chance = clamp(0.3 + (g.standing - next.standing) / 60 + (p.stats.smarts - (next.smarts ?? 40)) / 150 + (patron ? patron.aff / 400 : 0), 0.05, 0.75);
  if (!rng.chance(chance)) { g.standing = clamp(g.standing - 1); return 'Another was preferred.'; }
  g.career!.rank += 1; g.career!.since = s.year;
  g.standing = clamp(g.standing + 5);
  p.trade = occupation(s, p);
  const title = rankTitle(p, next);
  if (next.id === 'inspector') p.flags.vcInspector = 1;
  if (next.id === 'partner') p.flags.vcPartner = 1;
  if (next.id === 'matron') p.flags.vcMatron = 1;
  if (next.id === 'pm') { p.flags.vcPM = 1; ext(p, 'fame', 20); addFact(s, p.id, 'fame', 'became Prime Minister', true, [], 10); }
  log(s, `I became ${title}.`, 'big');
  return `You are ${title} now.`;
}

function stand(s: GameState, p: Person): string {
  const g = VS(s);
  const rng = R(s);
  use(s, 'v_stand');
  spend(s, p, GBP(ELECTION_COST), 'An election campaign');
  if (rng.chance(clamp(0.25 + (g.standing - 40) / 100 + (g.cls === 'gentry' ? 0.15 : 0), 0.08, 0.7))) {
    g.career = { track: 'commons', rank: 0, since: s.year }; delete g.trade; p.trade = occupation(s, p);
    g.standing = clamp(g.standing + 8); ext(p, 'fame', 5); p.flags.vcMP = 1;
    log(s, 'I was elected to Parliament.', 'big');
    return 'Elected! You took your seat in the Commons, under the new Gothic roof.';
  }
  return rng.pick(['Defeated. Your opponent spent more on beer for the voters.', 'Defeated, by a hundred and twelve votes.']);
}

function marry(s: GameState, p: Person): string {
  const g = VS(s);
  const rng = R(s);
  use(s, 'v_marry');
  const sp = birth(s, { birthYear: s.year - (man(p) ? rng.int(19, 26) : rng.int(22, 30)), gender: man(p) ? 'female' : 'male', district: g.district, last: rng.pick(SURNAMES[g.faith]) });
  sp.sig = true; sp.flags.keep = 1;
  if (man(p)) sp.last = p.last; else p.last = sp.last;
  sp.trade = man(p) ? (g.cls === 'labourer' ? 'Charwoman' : g.cls === 'artisan' ? 'Seamstress' : g.cls === 'shopkeeper' ? 'In the shop' : 'Mistress of the household') : g.cls === 'gentry' ? 'A gentleman' : g.cls === 'professional' ? 'A clerk' : rng.pick(['Docker', 'Carpenter', 'Cab driver', 'Railwayman', 'Costermonger']);
  relate(s, p, sp, 'spouse', 'spouse', rng.int(45, 75), rng.int(45, 75)); p.spouseId = sp.id; sp.spouseId = p.id;
  const cost = GBP(g.cls === 'gentry' ? rng.int(200, 600) : g.cls === 'professional' ? rng.int(20, 60) : rng.int(1, 5));
  spend(s, p, Math.min(cost, Math.max(0, purse(s, p))), 'The wedding');
  stat(p, 'happiness', 6);
  return `You married ${fullName(sp)}. ${g.cls === 'gentry' ? 'St George’s, Hanover Square, and a notice in The Times.' : 'Rice thrown at the church door, and a wedding breakfast at the pub.'}`;
}

// ------------------------------------------------------------ the beat (played as situations)
function startBeat(s: GameState, p: Person): string {
  const g = VS(s);
  const rng = R(s);
  use(s, 'v_beat');
  const cards = rng.shuffle([...deckCards(s, 'lo_beat')]).slice(0, 3).map((c) => c.id);
  const names = shiftNames(s, p);
  names.boss = 'the sergeant';
  s.shift = {
    kind: 'beat', track: 'beat', decks: ['lo_beat'], cards, step: 0, score: 0, ok: 0, perf: 0, earned: 0, names, notes: [],
    tier: Math.round(clamp(25 + g.beats * 3 + (g.career?.rank ?? 0) * 6 + p.ext.fitness / 5)),
    camp: { id: `beat${s.year}`, name: `A beat in ${g.district}`, where: g.district, days: 1, kind: 'beat', won: true, role: 'soldier', how: 'volunteer', valour: 0, plunder: 0, ransom: 0 },
  };
  return 'BEAT';
}
function finishBeat(s: GameState, p: Person, sh: ActiveShift): string {
  const g = VS(s);
  const camp = sh.camp!;
  g.beats += 1; p.flags.vcBeats = g.beats;
  g.standing = clamp(g.standing + Math.min(4, camp.valour));
  if (camp.valour >= 4) { ext(p, 'fame', 2); return 'A commendation from the superintendent, read out at parade.'; }
  return camp.valour >= 2 ? 'A good year on the beat. The sergeant nodded at you.' : 'A long, cold year of plodding.';
}
SHIFT_HOOKS.beat = finishBeat;

// ------------------------------------------------------------ war (played as situations)
function startCampaign(s: GameState, p: Person): string {
  const g = VS(s);
  const rng = R(s);
  const w = warFor(s)!;
  use(s, 'v_campaign');
  const pick = (deck: string, taken: string[]) => { const pool = deckCards(s, deck).filter((c) => !taken.includes(c.id)); return pool.length ? rng.pick(pool).id : undefined; };
  const decks = ['vc_march', 'vc_battle', 'vc_named', 'vc_after'];
  const cards: string[] = [];
  for (const d of decks) { const id = d === 'vc_named' ? `vc_named.${w.card}` : pick(d, cards); if (id) cards.push(id); }
  const names = shiftNames(s, p);
  names.boss = w.id === 'crimea' ? 'Lord Raglan' : w.id === 'omdurman' || w.id === 'egypt' ? 'Sir Herbert Kitchener' : w.id === 'greatwar' ? 'your company commander' : w.id === 'boer' ? 'Lord Roberts' : 'the colonel';
  s.shift = {
    kind: 'redcoat', track: careerRank(g)?.id ?? 'private', decks, cards, step: 0, score: 0, ok: 0, perf: 0, earned: 0, names, notes: [],
    tier: Math.round(clamp(25 + g.campaigns * 4 + (p.skills.arms ?? 0) / 2 + (g.career?.rank ?? 0) * 5)),
    camp: { id: `${w.id}${s.year}`, name: w.name, where: w.where, days: 0, kind: 'soldier', won: w.won, role: 'soldier', how: 'levy', valour: 0, plunder: 0, ransom: 0 },
  };
  return 'REDCOAT';
}
function finishCampaign(s: GameState, p: Person, sh: ActiveShift): string {
  const camp = sh.camp!;
  const g = VS(s);
  const rng = R(s);
  const w = warFor(s);
  const deadly = w?.deadly ?? 1;
  if (camp.fell || p.stats.health <= 0 || rng.chance(0.03 * deadly + (camp.won ? 0 : 0.03)) && !survivesAll(s, p)) {
    if (survivesAll(s, p)) p.stats.health = Math.max(15, p.stats.health);
    else { playerDies(s, w?.id === 'crimea' && rng.chance(0.5) ? 'Cholera, in the Crimea' : `Killed in action, ${camp.where}`); return 'The telegram came to your family a month later.'; }
  }
  g.campaigns += 1;
  p.flags.vcCampaigns = (p.flags.vcCampaigns ?? 0) + 1;
  if (w?.id === 'crimea') p.flags.vcCrimea = 1;
  if (w?.id === 'greatwar') p.flags.vcGreatWar = 1;
  const lines: string[] = [];
  if (camp.valour >= 4 && rng.chance(0.2)) { p.flags.vcVC = 1; ext(p, 'fame', 12); g.standing = clamp(g.standing + 10); addFact(s, p.id, 'fame', 'won the Victoria Cross', true, [], 9); lines.push('You have been awarded the Victoria Cross, “For Valour”. The Queen pinned it on you herself.'); }
  const prize = camp.won ? GBP(camp.plunder * rng.int(1, 4)) : 0;
  if (prize) { pay(s, p, prize, 'War', 'Prize money and a campaign medal'); lines.push(`Prize money: ${money(s, prize)}.`); }
  p.skills.arms = Math.min(100, (p.skills.arms ?? 0) + 3);
  g.standing = clamp(g.standing + Math.min(6, camp.valour * 2));
  const next = VIC_TRACKS.army[(g.career?.rank ?? 0) + 1];
  // commoners rise to sergeant in the field; officers to colonel
  if (g.career?.track === 'army' && next && next.id !== 'lieutenant' && g.standing >= next.standing && rng.chance(0.25 + camp.valour * 0.08)) {
    g.career.rank += 1; g.career.since = s.year; p.trade = occupation(s, p);
    lines.push(`You have been made ${next.title.toLowerCase()}.`);
    if (next.id === 'colonel') p.flags.vcColonel = 1;
  }
  log(s, `I came back from ${camp.where}.`, camp.won ? 'good' : 'neutral');
  return [w?.id === 'greatwar' ? 'Home on leave — or home for good.' : 'Back from the war.', ...lines].join(' ');
}
SHIFT_HOOKS.redcoat = finishCampaign;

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
export function vicYear(s: GameState): string[] {
  const p = player(s);
  if (!p.alive) return [];
  const g = VS(s);
  if (s.shift) autoShift(s);
  if (!p.alive) return g.news;
  const accounts = yearMoney(s, p);
  snapshot(s, s.year % 10 === 0 ? 'decade' : 'year', `New year ${s.year + 1}`);
  s.prevUse = s.yearUse; s.yearUse = {};
  s.year += 1;
  s.journal.push({ year: s.year, age: ageOf(s, p), lines: [] });
  g.news = accounts ? [accounts] : [];
  if (g.hard) g.hard -= 1;
  if (R(s).chance(0.04)) { g.hard = 1; news(s, R(s).pick(['Hard times: a slump in trade, and men standing idle at every dock gate.', 'A bitter winter. The river froze, and there was no work for anyone who works outside.']), 'bad'); }
  if (g.history === 'alternate') rollAlt(s);
  people(s, p);
  if (!p.alive) return g.news;
  chronicle(s, p);
  if (!p.alive) return g.news;
  if (ageOf(s, p) === 5 || ageOf(s, p) === 14) p.trade = occupation(s, p);
  rollEraEvents(s);
  checkAchievements(s);
  return g.news;
}

function yearMoney(s: GameState, p: Person): string {
  const g = VS(s);
  const rng = R(s);
  const h = head(s, p);
  const hh = household(s, h).reduce((n, x) => n + (ageOf(s, x) < 14 ? 0.4 : 1), 0);
  const notes: string[] = [];
  let income = 0;
  const slump = hard(s) ? 0.7 : 1;
  if (g.estate > 0) { const rent = Math.round(g.estate * rng.float(0.85, 1.1) * (hist(s) && s.year >= 1875 && s.year <= 1900 ? 0.75 : 1)); pay(s, h, rent, 'Property', hist(s) && s.year >= 1875 && s.year <= 1900 ? 'Rents from the estate — down, with the agricultural depression' : 'Rents from the estate'); income += rent; }
  if (g.trade && ageOf(s, p) >= 14) {
    const t = VIC_TRADE_BY_ID[g.trade.id]!;
    const earn = Math.round(GBP(t.pay * (0.4 + g.trade.skill / 80) * (useCount(s, 'v_work') ? 1.25 : 1) * (['docker', 'coster', 'carpenter', 'cabman'].includes(t.id) ? slump : 1) * (t.id === 'docker' && hist(s) && s.year >= 1890 ? 1.2 : 1)));
    pay(s, h, earn, 'Work', `A year as a ${t.name.toLowerCase()}`); income += earn;
    g.trade.skill = Math.min(100, g.trade.skill + 1);
  }
  const r = careerRank(g);
  const mpPay = g.career?.track === 'commons' && g.career.rank === 0 && hist(s) && s.year >= 1911 ? GBP(400) : 0;
  if (r && (r.pay > 0 || mpPay)) { const earn = mpPay || GBP(r.pay); pay(s, h, earn, 'Work', `As ${rankTitle(p, r)}`); income += earn; }
  else if (!g.trade && !g.career && ageOf(s, p) >= 16 && g.cls !== 'gentry' && g.cls !== 'professional') { const earn = Math.round(GBP(rng.int(35, 45)) * slump); pay(s, h, earn, 'Work', 'Casual work — whatever there was'); income += earn; }
  if (hist(s) && s.year >= 1909 && ageOf(s, p) >= 70 && g.cls !== 'gentry') { const pen = GBP(13); pay(s, h, pen, 'Benefits', 'The old-age pension'); income += pen; }
  const sp = person(s, h.spouseId);
  if (sp?.alive && ageOf(s, sp) >= 16 && ageOf(s, sp) <= 65 && g.cls !== 'gentry') {
    const ranges: Record<VicClass, [number, number]> = man(sp) ? { labourer: [45, 55], artisan: [75, 95], shopkeeper: [110, 150], professional: [150, 300], gentry: [0, 0] } : { labourer: [15, 25], artisan: [12, 20], shopkeeper: [20, 40], professional: [0, 0], gentry: [0, 0] };
    const [lo, hi] = ranges[g.cls];
    if (hi > 0) { const add = Math.round(GBP(rng.int(lo, hi)) * (man(sp) ? slump : 1)); pay(s, h, add, 'Work', `${sp.first}’s ${man(sp) ? 'wages' : 'earnings'}`); income += add; }
  }
  // the old earned what they could, and the parish gave a little outdoor relief
  for (const id of h.parents) { const o = person(s, id); if (o?.alive && ageOf(s, o) >= 60 && g.cls !== 'gentry') { const bit = GBP(rng.int(5, 8)); pay(s, h, bit, 'Benefits', `${o.first}’s odd jobs and parish relief`); income += bit; } }
  const livesIn = g.career?.track === 'service' || (g.career?.track === 'army' && (g.career.rank ?? 0) < 3) || g.career?.track === 'nursing' || g.trade?.id === 'governess';
  const living = Math.round(GBP((livesIn && h === p && !p.spouseId ? 3 : hh * 18) + (g.cls === 'gentry' ? 900 : g.cls === 'professional' ? 25 : g.cls === 'shopkeeper' ? 10 : 0)));
  pay(s, h, -living, 'Living', livesIn && h === p && !p.spouseId ? 'Your keep and your Sunday clothes' : `Rent, bread, coal, gas and clothes for ${s.year}`);
  if (hard(s)) notes.push('Hard times.');
  if (h.cash < 0) {
    notes.push('We had to pawn things on a Monday and redeem them on Saturday.');
    if (h.cash < -GBP(15) && g.cls !== 'gentry') {
      // the workhouse
      h.cash = 0; g.standing = clamp(g.standing - 10); stat(p, 'health', -6); stat(p, 'happiness', -15); p.flags.vcWorkhouse = 1;
      notes.push('We could not pay. We went into the workhouse for the winter: men in one ward, women in another, children in a third, picking oakum and breaking stones. We came out with nothing, but owing nothing.');
    }
  }
  for (const t of notes) log(s, t, 'neutral');
  return [`${s.year}: ${money(s, income)} came in; the household cost ${money(s, living)}.`, ...notes].join(' ');
}

function people(s: GameState, p: Person): void {
  const g = VS(s);
  const rng = R(s);
  const poor = g.cls === 'labourer' ? 1.3 : 1;
  const plague = !hist(s) ? 1 : [1849, 1854, 1866].includes(s.year) ? 2 : s.year === 1918 ? 1.8 : 1;
  for (const o of Object.values(s.people)) {
    if (!o.alive || o.id === p.id || o.country !== VIC_C) continue;
    const a = ageOf(s, o);
    const q = (a < 1 ? 0.15 : a < 5 ? 0.03 : a < 15 ? 0.005 : 0.007 * Math.exp(0.06 * (a - 20))) * poor * plague * (hist(s) && s.year > 1880 ? 0.8 : 1);
    const fam = p.rels[o.id] && ['parent', 'child', 'spouse', 'sibling'].includes(p.rels[o.id]!.kind);
    if (rng.chance(Math.min(0.6, q)) && !(fam && cheatOn(s, 'protectFamily'))) {
      o.alive = false; o.deathYear = s.year;
      o.deathCause = plague > 1 ? (s.year === 1918 ? 'Influenza' : 'Cholera') : a < 5 ? rng.pick(['Scarlet fever', 'Measles', 'Diphtheria', 'Whooping cough']) : a > 65 ? 'Old age' : rng.pick(['Consumption', 'Typhoid', 'Bronchitis', 'Childbirth', 'An accident at work']);
      if (o.deathCause === 'Childbirth' && o.gender !== 'female') o.deathCause = 'Consumption';
      if (p.rels[o.id]) news(s, `${fullName(o)} died (${o.deathCause.toLowerCase()}).`, fam ? 'bad' : 'neutral');
      if (fam) stat(p, 'happiness', -12);
      if (fam && p.parents.includes(o.id) && o.cash > 0) { pay(s, p, o.cash, 'Inheritance', `From ${fullName(o)}`); o.cash = 0; }
    }
  }
  const sp = person(s, p.spouseId);
  const mother = p.gender === 'female' ? p : sp?.gender === 'female' ? sp : undefined;
  const father = mother === p ? sp : p;
  if (sp?.alive && mother && father && ageOf(s, mother) >= 18 && ageOf(s, mother) <= 43 && rng.chance(hist(s) && s.year > 1890 ? 0.2 : 0.28)) {
    const kid = birth(s, { birthYear: s.year, parents: [father, mother], district: g.district, last: father.last });
    kid.sig = true; kid.trade = 'Child'; kid.flags.keep = 1;
    relate(s, p, kid, 'child', 'parent', 90, 90);
    relate(s, sp, kid, 'child', 'parent', 90, 90);
    news(s, g.faith === 'jewish' ? `${kid.first} was born${kid.gender === 'male' ? ', and circumcised on the eighth day' : ', and named in the synagogue'}.` : `${kid.first} was born, and christened a month later.`, 'big');
    if (mother === p && !survivesAll(s, p) && rng.chance(0.012)) { playerDies(s, 'Childbirth'); return; }
  }
  const age = ageOf(s, p);
  applyYearCheats(s, p);
  stat(p, 'health', ((86 - Math.max(0, age - 25) * 0.85) - p.stats.health) * 0.25);
  if (age > 30) stat(p, 'looks', -rng.float(0, 1.1));
  const q = (age < 1 ? 0.08 : age < 5 ? 0.02 : age < 15 ? 0.004 : 0.007 * Math.exp(0.06 * (age - 20))) * clamp(Math.exp((60 - p.stats.health) / 25), 0.4, 6) * poor * Math.min(plague, 1.6);
  if (!survivesAll(s, p) && (p.stats.health <= 0 || rng.chance(Math.min(0.6, q)))) { playerDies(s, plague > 1 ? (s.year === 1918 ? 'Influenza' : 'Cholera') : age > 65 ? 'Old age' : rng.pick(['Consumption', 'Typhoid', 'Bronchitis', 'An accident'])); return; }
  if (survivesAll(s, p) && p.stats.health <= 0) p.stats.health = 1;
}

function chronicle(s: GameState, p: Person): void {
  const g = VS(s);
  if (!hist(s)) return;
  for (const c of VIC_CHRONICLE) {
    if (c.y !== s.year || g.seen.includes(c.id)) continue;
    g.seen.push(c.id);
    news(s, c.text, c.tone);
    switch (c.fx) {
      case 'exhibition': if (ageOf(s, p) >= 8) news(s, 'The Great Exhibition is open all year. Shilling days are coming for working people.', 'good'); break;
      case 'ripper': if (['Whitechapel', 'Spitalfields'].includes(g.district)) { ext(p, 'stress', 10); news(s, 'It is your streets. Vigilance committees patrol at night with lanterns.', 'bad'); } break;
      case 'dockstrike': if (g.trade?.id === 'docker') { g.trade.skill = Math.min(100, g.trade.skill + 5); news(s, 'You marched with the strikers, and you won.', 'good'); } break;
      case 'armistice': if (p.flags.vcGreatWar) news(s, 'You heard the church bells from the window. You did not go out.', 'neutral'); break;
      case 'property': if (!man(p) && p.spouseId) news(s, 'What you earn is yours now, in law.', 'good'); break;
      default: break;
    }
  }
}

function rollAlt(s: GameState): void {
  const g = VS(s);
  const rng = R(s);
  g.altWar ??= {};
  if (rng.chance(0.12)) g.altWar[s.year] = rng.pick(['Russia', 'France', 'rebels on the frontier', 'the Ashanti', 'Germany']);
  for (const k of Object.keys(g.altWar)) if (Number(k) < s.year - 3) delete g.altWar[Number(k)];
}

/** Plain numbers for the screen. */
export function vicView(s: GameState) {
  const g = VS(s);
  const p = player(s);
  const w = warFor(s);
  const r = careerRank(g);
  return {
    year: yearLabel(s.year), monarch: monarchOf(s.year), pm: hist(s) ? pmOf(s.year) : undefined, cls: VIC_CLASS_NAME[g.cls], faith: VIC_FAITH_NAME[g.faith], district: g.district,
    estate: g.estate, standing: Math.round(g.standing), trade: g.trade ? { ...g.trade, name: VIC_TRADE_BY_ID[g.trade.id]!.name } : undefined,
    career: r ? rankTitle(p, r) : undefined, war: w ? { name: w.name, where: w.where } : undefined, hard: hard(s), vote: !canVote(s, p), election: ELECTIONS.includes(s.year),
    campaigns: g.campaigns, beats: g.beats, votes: g.votes, news: g.news, purse: purse(s, p),
  };
}

export function vicHeir(s: GameState, h: Person): void {
  const g = VS(s);
  delete g.career;
  if (g.trade && VIC_TRADE_BY_ID[g.trade.id]!.who === 'men' && !man(h)) delete g.trade;
  if (g.trade && VIC_TRADE_BY_ID[g.trade.id]!.who === 'women' && man(h)) delete g.trade;
  g.campaigns = 0; g.beats = 0; g.votes = 0; g.arrests = 0; g.schooling = 0;
  g.standing = Math.round(g.standing * 0.7);
  h.trade = occupation(s, h);
}
ERA_HOOKS.vicHeir = vicHeir;
