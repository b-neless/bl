// Game creation, yearly simulation, death, inheritance and generational play.
import { seedState, clamp } from './rng.js';
import type { GameState, Person, Gender, GameOptions, DeathSummary, ActiveChallenge } from './types.js';
import { R, player, person, ageOf, log, netWorth, fullName, money, pay, relLabel, price, toUsd, hisHer, currencyOf } from './core.js';
import { makePerson, generateFamily, linkNewbornToFamily, assignNpcJob, setWealth, randomTraits } from './people.js';
import { educationTick, ensureSchoolForChild, highestDegree, degreeText } from './education.js';
import { jobTick, jobTitle } from './career.js';
import { financeTick, newEconomy, economyTick, settleOverdraft } from './finance.js';
import { ageingTick, conditionTick, annualDeathChance, deathCause, insuranceTick } from './health.js';
import { relationsTick, npcLifeTick, birth, setChildSchoolHook, cleanupCandidates, killPerson } from './relationships.js';
import { prisonTick } from './justice.js';
import { fameTick, startRoyal, nextInLine, royalTitle } from './fame.js';
import { businessesTick, inheritBusinesses } from './business.js';
import { phoneYearTick } from './phone.js';
import { shiftYearTick } from './shifts.js';
import { autoTrip, finishTrip } from './trip.js';
import { buildYearTick } from './build.js';
import { investigationsYearTick } from './investigations.js';
import { habitsYearTick } from './habits.js';
import { celebYear } from './celebrity.js';
import { auctionsYearTick } from './auctions.js';
import { weatherYearTick } from './weather.js';
import { businessWorth } from './core.js';
import { petsTick } from './pets.js';
import { rollEvents, registerEvents, allEvents, queueById, resolveEvent, type EventDef } from './events.js';
import { adoptPet } from './pets.js';
import { trialOptions, trial } from './justice.js';
import { EVENTS } from '../content/events.js';
import { EVENTS2 } from '../content/events2.js';
import { EVENTS3 } from '../content/events3.js';
import { HIST_EVENTS } from '../content/histevents.js';
import { ACHIEVEMENTS } from '../content/achievements.js';
import { country, COUNTRIES } from '../content/world.js';
import { track } from '../content/careers.js';
import { emptyWorld, emptyCheats, emptyChrono } from './init.js';
import { applyYearCheats, survivesAll } from './cheats.js';
import { autoYearSnapshot, onGenerationChange } from './chrono.js';
import { inheritItems } from './items.js';
import { shopsTick } from './shops.js';
import { worldYearTick } from './worldtick.js';

export const SAVE_VERSION = 3;

const SYSTEM_EVENTS: EventDef[] = [
  { id: 'sys_trial', title: 'Your Day in Court', cat: 'system', weight: 0, cooldown: 0,
    text: (c) => `I stand accused. How will I face the court? ${c.p.cash > 0 ? '' : '(I cannot afford a private lawyer.)'}`,
    choices: [0, 1, 2, 3].map((i) => ({
      label: (c) => { const o = trialOptions(c.s, c.p)[i]!; return o.cost ? `${o.label} (${money(c.s, o.cost)})` : o.label; },
      lock: (c) => trialOptions(c.s, c.p)[i]!.locked,
      run: (c) => trial(c.s, c.p, trialOptions(c.s, c.p)[i]!.id),
    })),
  },
];
if (!allEvents().length) registerEvents([...EVENTS, ...EVENTS2, ...EVENTS3, ...SYSTEM_EVENTS, ...HIST_EVENTS]);
setChildSchoolHook(ensureSchoolForChild);

export interface NewLifeOpts {
  seed?: number;
  first?: string;
  last?: string;
  gender?: Gender;
  country?: string;
  city?: string;
  birthYear?: number;
  wealth?: number;   // 0..4, undefined = random
  startAge?: number;
  traits?: string[];
  opts?: Partial<GameOptions>;
  royal?: boolean;
  challenge?: ActiveChallenge;
}

export function emptyState(seed: number, year: number): GameState {
  return {
    v: SAVE_VERSION, seed, rng: seedState(seed), year, startYear: year, playerId: '', people: {}, pets: {}, journal: [], pending: [],
    econ: newEconomy(year), lineage: [], achievements: {}, nextId: 0,
    opts: { mode: 'classic', difficulty: 'normal', gambling: true, crime: true }, yearUse: {}, cooldowns: {}, ledger: [], headlinesSeen: 0, sandboxUsed: false, generation: 1, businesses: {}, mods: [],
    era: 'modern', world: emptyWorld(), cheats: emptyCheats(), chrono: emptyChrono(), sandboxAch: {}, ledgerCount: 0,
  };
}

export function newGame(o: NewLifeOpts = {}): GameState {
  const seed = (o.seed ?? Math.floor(Math.random() * 2 ** 31)) >>> 0;
  // a life that starts at a chosen age must start alive: the skipped years are re-rolled if they would have killed you
  let s = newGameOnce({ ...o, seed });
  for (let i = 1; i <= 25 && !player(s).alive; i++) s = newGameOnce({ ...o, seed: (seed + i * 7919) >>> 0 });
  return s;
}

function newGameOnce(o: NewLifeOpts): GameState {
  const seed = o.seed! >>> 0;
  const birthYear = o.birthYear ?? 2026;
  const s = emptyState(seed, birthYear);
  Object.assign(s.opts, o.opts ?? {});
  const rng = R(s);
  let cid = o.country && COUNTRIES.some((c) => c.id === o.country) ? o.country : rng.pick(COUNTRIES).id;
  if (o.royal && !country(cid).monarchy) cid = rng.pick(COUNTRIES.filter((c) => c.monarchy)).id;
  const city = o.city && country(cid).cities.includes(o.city) ? o.city : rng.pick(country(cid).cities);
  const wealth = o.royal ? 4 : o.wealth ?? (rng.weighted([0, 1, 2, 3, 4], (x) => [18, 28, 32, 16, 6][x]!) ?? 2);
  const fam = generateFamily(s, cid, city, wealth, o.last);
  const parents = [fam.mother, fam.father].filter((x): x is Person => !!x);
  const me = makePerson(s, {
    birthYear, country: cid, city, parents, wealthClass: wealth,
    ...(o.first ? { first: o.first } : {}), ...(o.gender ? { gender: o.gender } : {}),
    ...(o.last ? { last: o.last } : {}), ...(o.traits?.length ? { traits: o.traits.slice(0, 4) } : {}),
  });
  if (!o.traits?.length) me.traits = randomTraits(s, 3, parents.flatMap((x) => x.traits));
  s.playerId = me.id;
  me.wasPlayer = true;
  linkNewbornToFamily(s, me);
  if (o.royal && parents.length) {
    const monarch = parents.find((x) => x.gender === 'female' && x.parents.length === 0 && false) ?? parents[0]!;
    monarch.flags.monarch = 1;
    monarch.job = undefined;
    monarch.cash = Math.max(monarch.cash, price(s, cid, 50_000_000));
    startRoyal(s, me, monarch.id, 0);
    for (const sib of fam.siblings) sib.flags.royal = 1;
  }
  if (o.challenge) s.challenge = o.challenge;
  const c = country(cid);
  const parentText = parents.map((par) => `my ${par.gender === 'female' ? 'mother' : 'father'} is ${fullName(par)}${par.job ? `, ${withArticle(jobTitle(par))}` : ''}`).join('; ');
  log(s, `I was born a ${me.gender === 'male' ? 'boy' : me.gender === 'female' ? 'girl' : 'baby'} in ${city}, ${c.name}. ${parentText ? parentText.charAt(0).toUpperCase() + parentText.slice(1) + '.' : ''}`, 'big');
  if (parents.length === 1) log(s, `I am being raised by a single ${parents[0]!.gender === 'female' ? 'mother' : 'father'}.`);
  const sibs = fam.siblings.length;
  if (sibs) log(s, `I have ${sibs} older sibling${sibs > 1 ? 's' : ''}: ${fam.siblings.map((x) => x.first).join(', ')}.`);
  if (o.royal) log(s, `I was born into the royal family of ${c.name}. My ${parents[0]?.gender === 'female' ? 'mother is the Queen' : 'father is the King'}.`, 'big');
  else if (wealth >= 4) log(s, 'My family is extremely wealthy.', 'good');
  else if (wealth === 0) log(s, 'My family struggles to make ends meet.', 'bad');
  if (rng.chance(0.25)) {
    const pet = rng.pick(['Dog', 'Cat']);
    log(s, adoptPet(s, me, pet, 'free').replace('I took in', 'My family has'));
  }
  checkAchievements(s);
  if (o.startAge && o.startAge > 0) fastForward(s, Math.min(80, o.startAge));
  return s;
}

export function fastForward(s: GameState, years: number): void {
  for (let i = 0; i < years; i++) {
    if (!player(s).alive) break;
    autoResolveAll(s);
    advanceYear(s);
  }
  autoResolveAll(s);
}

function autoResolveAll(s: GameState): void {
  let guard = 0;
  while (s.pending.length && guard++ < 30) {
    const ev = s.pending[0]!;
    const open = ev.choices.map((c, i) => ({ c, i })).filter((x) => !x.c.locked);
    if (!open.length) { s.pending.shift(); continue; }
    resolveEvent(s, ev.uid, open[R(s).int(0, open.length - 1)]!.i);
  }
}

export function canAdvance(s: GameState): string | undefined {
  const p = player(s);
  if (!p.alive) return 'This life has ended.';
  if (s.pending.length) return 'Respond to the events first.';
  return undefined;
}

/** Advance the whole world by one year. */
export function advanceYear(s: GameState): void {
  // a trip still in progress plays out by itself before the year turns
  if (s.trip) { const tp = player(s); if (tp.alive) { autoTrip(s, tp); finishTrip(s, tp); } else delete s.trip; }
  const why = canAdvance(s);
  if (why) throw new Error(why);
  const p = player(s);
  autoYearSnapshot(s);
  s.year += 1;
  s.prevUse = s.yearUse;
  s.yearUse = {};
  s.doy = 1; s.slot = 0; s.today = [];
  const rng = R(s);
  const age = ageOf(s, p);
  // start this year's journal block
  s.journal.push({ year: s.year, age, lines: [] });
  economyTick(s);
  businessesTick(s);
  shopsTick(s);
  worldYearTick(s);
  // ---- player
  birth(s, p);
  educationTick(s, p);
  const salary = jobTick(s, p);
  fameTick(s, p);
  celebYear(s, p);
  financeTick(s, p, salary);
  insuranceTick(s, p);
  ageingTick(s, p);
  conditionTick(s, p);
  prisonTick(s, p);
  relationsTick(s, p);
  petsTick(s, p);
  milestones(s, p, age);
  settleOverdraft(s, p);
  // ---- world: significant NPCs
  for (const o of Object.values(s.people)) {
    if (!o.alive || o.id === p.id) continue;
    npcLifeTick(s, o);
    if (!o.alive) continue;
    const oa = ageOf(s, o);
    if (oa <= 24 && (o.parents.length || o.edu.current)) educationTick(s, o);
    if (oa >= 18 && oa <= 23 && !o.job && rng.chance(0.4)) { assignNpcJob(s, o); if (!o.cash) setWealth(s, o); }
    const sal = jobTick(s, o);
    financeTick(s, o, sal);
    if (o.job && oa >= country(o.country).retireAge + rng.int(-2, 4)) { o.flags.retired = 1; o.job = undefined; }
  }
  shiftYearTick(s, p);
  buildYearTick(s, p);
  investigationsYearTick(s, p);
  auctionsYearTick(s);
  habitsYearTick(s, p);
  weatherYearTick(s, p);
  phoneYearTick(s, p);
  if (p.cash < 0) settleOverdraft(s, p); // damages and fines from work land on debt like any other shortfall
  applyYearCheats(s, p);
  // ---- player death check (Infinity Mode can protect against every cause)
  if (survivesAll(s, p)) { if (p.stats.health <= 0) p.stats.health = 1; }
  else if (p.stats.health <= 0 || rng.chance(annualDeathChance(s, p))) {
    playerDies(s, p.stats.health <= 0 ? deathCause(s, p) : deathCause(s, p));
    return;
  }
  settleOverdraft(s, p);
  // ---- events
  if (p.flags.pendingTrial) queueById(s, 'sys_trial');
  const n = age < 3 ? (rng.chance(0.5) ? 1 : 0) : age < 13 ? rng.int(1, 2) : rng.int(1, 3);
  rollEvents(s, n);
  if (s.year % 5 === 0) cleanupWorld(s);
  cleanupCandidates(s);
  checkAchievements(s);
}

function milestones(s: GameState, p: Person, prevAge: number): void {
  const a = prevAge + 1;
  const c = country(p.country);
  if (a === c.driveAge) log(s, `I am now old enough to learn to drive.`);
  if (a === 18) log(s, 'I am officially an adult!', 'big');
  if (a === c.drinkAge && c.drinkAge !== 18) log(s, `I reached the legal drinking age in ${c.name}.`);
  if (a === c.retireAge) log(s, `I reached the state pension age.`, 'good');
  if (a > 0 && a % 10 === 0 && a >= 30) log(s, `I turned ${a}.`, 'neutral');
  if (a === 18 && p.home.kind === 'parents') p.flags.credit = p.flags.credit ?? 650;
}

// ------------------------------------------------------------ death & legacy
function legacyOf(s: GameState, p: Person, worthUsd: number): { legacy: string; medals: string[] } {
  const medals: string[] = [];
  const age = ageOf(s, p);
  if (age >= 90) medals.push('Long Life');
  if (age < 30) medals.push('Gone Too Soon');
  if (worthUsd >= 1e9) medals.push('Billionaire');
  else if (worthUsd >= 1e7) medals.push('Tycoon');
  else if (worthUsd >= 1e6) medals.push('Millionaire');
  if (worthUsd < 0) medals.push('In the Red');
  if (p.ext.fame >= 70) medals.push('Celebrity');
  if (p.ext.karma >= 85) medals.push('Saint');
  if (p.ext.karma <= 15) medals.push('Rogue');
  if (p.children.length >= 3) medals.push('Family Matriarch/Patriarch');
  if (p.edu.degrees.some((d) => ['phd', 'medical', 'law'].includes(d.kind))) medals.push('Scholar');
  if (p.justice.record.length >= 3) medals.push('Career Criminal');
  if ((p.flags.marriages ?? 0) >= 1 && !(p.flags.divorces ?? 0) && p.spouseId) medals.push('Devoted Partner');
  if (Object.values(p.rels).filter((r) => r.kind === 'friend' || r.kind === 'bestfriend').length >= 8) medals.push('Social Butterfly');
  if (p.fameCareer?.kind === 'politician' && p.fameCareer.level >= 4) medals.push('Statesperson');
  if (p.job && p.job.level >= track(p.job.trackId).levels.length - 1) medals.push('Top of Their Field');
  const happy = p.stats.happiness;
  let legacy = 'An Ordinary Life, Well Lived';
  if (medals.includes('Billionaire')) legacy = 'Titan of Wealth';
  else if (medals.includes('Statesperson')) legacy = 'Leader of a Nation';
  else if (medals.includes('Celebrity')) legacy = 'A Famous Name';
  else if (medals.includes('Career Criminal')) legacy = 'Infamous Outlaw';
  else if (medals.includes('Saint')) legacy = 'Beloved Benefactor';
  else if (medals.includes('Scholar') && medals.includes('Top of Their Field')) legacy = 'Distinguished Professional';
  else if (medals.includes('Family Matriarch/Patriarch')) legacy = 'Heart of the Family';
  else if (medals.includes('Gone Too Soon')) legacy = 'A Life Cut Short';
  else if (happy >= 80) legacy = 'A Joyful Soul';
  else if (happy <= 25) legacy = 'A Troubled Life';
  return { legacy, medals };
}

/** Era modules register what happens when a life continues through an heir (avoids import cycles). */
export const ERA_HOOKS: { romeHeir?: (s: GameState, h: Person) => void; norseHeir?: (s: GameState, h: Person) => void; greekHeir?: (s: GameState, h: Person) => void; byzHeir?: (s: GameState, h: Person) => void; abbHeir?: (s: GameState, h: Person) => void; maliHeir?: (s: GameState, h: Person) => void; vijHeir?: (s: GameState, h: Person) => void; songHeir?: (s: GameState, h: Person) => void; edoHeir?: (s: GameState, h: Person) => void; azHeir?: (s: GameState, h: Person) => void; incaHeir?: (s: GameState, h: Person) => void; vicHeir?: (s: GameState, h: Person) => void; westHeir?: (s: GameState, h: Person) => void; chiHeir?: (s: GameState, h: Person) => void; mjHeir?: (s: GameState, h: Person) => void; otHeir?: (s: GameState, h: Person) => void; qgHeir?: (s: GameState, h: Person) => void; ruHeir?: (s: GameState, h: Person) => void; mgHeir?: (s: GameState, h: Person) => void; flHeir?: (s: GameState, h: Person) => void; jsHeir?: (s: GameState, h: Person) => void; prHeir?: (s: GameState, h: Person) => void; tdHeir?: (s: GameState, h: Person) => void; egHeir?: (s: GameState, h: Person) => void; bsHeir?: (s: GameState, h: Person) => void; paHeir?: (s: GameState, h: Person) => void; rjHeir?: (s: GameState, h: Person) => void; mnHeir?: (s: GameState, h: Person) => void; amHeir?: (s: GameState, h: Person) => void; bbHeir?: (s: GameState, h: Person) => void; myHeir?: (s: GameState, h: Person) => void; boHeir?: (s: GameState, h: Person) => void; hnHeir?: (s: GameState, h: Person) => void } = {};

export function playerDies(s: GameState, cause: string): void {
  const p = player(s);
  const worth = netWorth(s, p);
  const usd = s.era === 'modern' ? toUsd(s, p.country, worth) : 0;
  const { legacy, medals } = legacyOf(s, p, usd);
  const lastJob = jobTitle(p) || p.jobs[p.jobs.length - 1]?.title || 'None';
  killPerson(s, p, cause);
  log(s, `I died at the age of ${ageOf(s, p)}. Cause of death: ${cause.toLowerCase()}.`, 'big');
  // estate
  const heirs = (p.will?.heirs ?? [...(p.spouseId ? [p.spouseId] : []), ...p.children]).map((id) => person(s, id)).filter((x): x is Person => !!x && x.alive);
  const bizWorth = businessWorth(s, p);
  inheritBusinesses(s, p, heirs);
  inheritItems(s, p, heirs);
  let estate = Math.max(0, worth - bizWorth);
  if (p.flags.charityBequest) estate = Math.round(estate * 0.75);
  const taxFree = price(s, p.country, 500000);
  if (s.era === 'modern' && estate > taxFree) estate = Math.round(taxFree + (estate - taxFree) * 0.7); // no modern death duties in historical lives
  const share = heirs.length ? Math.floor(estate / heirs.length) : 0;
  for (const h of heirs) { h.cash += share; h.flags.inherited = (h.flags.inherited ?? 0) + share; }
  // shares/holdings dissolve into the estate value already
  const summary: DeathSummary = { personId: p.id, age: ageOf(s, p), cause, netWorth: worth, legacy, medals, heirs: heirs.map((h) => h.id), inheritance: share };
  s.death = summary;
  s.lineage.push({ id: p.id, name: fullName(p), born: p.birthYear, died: s.year, age: ageOf(s, p), cause, netWorth: worth, currency: currencyOf(p), job: lastJob, legacy });
  s.pending = [];
  checkAchievements(s);
}

export function eligibleHeirs(s: GameState): Person[] {
  const dead = person(s, s.death?.personId ?? s.playerId);
  if (!dead) return [];
  const ids = new Set<string>(dead.children);
  for (const cid of dead.children) for (const g of person(s, cid)?.children ?? []) ids.add(g);
  return [...ids].map((id) => person(s, id)).filter((x): x is Person => !!x && x.alive);
}

export function continueAs(s: GameState, heirId: string): string {
  const h = person(s, heirId);
  const prev = person(s, s.death?.personId ?? s.playerId);
  if (!h || !h.alive || !eligibleHeirs(s).some((x) => x.id === heirId)) return 'That person cannot continue the lineage.';
  s.playerId = h.id;
  h.wasPlayer = true;
  h.sig = true;
  s.generation += 1;
  onGenerationChange(s, s.journal, s.ledger);
  s.journal = [];
  s.ledger = [];
  s.pending = [];
  delete s.death;
  const age = ageOf(s, h);
  if (s.era === 'heian') {
    ERA_HOOKS.hnHeir?.(s, h);
    log(s, `I am ${fullName(h)}, age ${age}. I am the head of the family now.`, 'big');
    checkAchievements(s);
    return `Now playing as ${fullName(h)}.`;
  }
  if (s.era === 'bombay') {
    ERA_HOOKS.boHeir?.(s, h);
    log(s, `I am ${fullName(h)}, age ${age}. I am the head of the family now.`, 'big');
    checkAchievements(s);
    return `Now playing as ${fullName(h)}.`;
  }
  if (s.era === 'maya') {
    ERA_HOOKS.myHeir?.(s, h);
    log(s, `I am ${fullName(h)}, age ${age}. I am the head of the family now.`, 'big');
    checkAchievements(s);
    return `Now playing as ${fullName(h)}.`;
  }
  if (s.era === 'babylon') {
    ERA_HOOKS.bbHeir?.(s, h);
    log(s, `I am ${fullName(h)}, age ${age}. I am the head of the family now.`, 'big');
    checkAchievements(s);
    return `Now playing as ${fullName(h)}.`;
  }
  if (s.era === 'amsterdam') {
    ERA_HOOKS.amHeir?.(s, h);
    log(s, `I am ${fullName(h)}, age ${age}. I am the head of the family now.`, 'big');
    checkAchievements(s);
    return `Now playing as ${fullName(h)}.`;
  }
  if (s.era === 'mongol') {
    ERA_HOOKS.mnHeir?.(s, h);
    log(s, `I am ${fullName(h)}, age ${age}. I am the head of the family now.`, 'big');
    checkAchievements(s);
    return `Now playing as ${fullName(h)}.`;
  }
  if (s.era === 'rio') {
    ERA_HOOKS.rjHeir?.(s, h);
    log(s, `I am ${fullName(h)}, age ${age}. I am the head of the family now.`, 'big');
    checkAchievements(s);
    return `Now playing as ${fullName(h)}.`;
  }
  if (s.era === 'paris') {
    ERA_HOOKS.paHeir?.(s, h);
    log(s, `I am ${fullName(h)}, age ${age}. I am the head of the family now.`, 'big');
    checkAchievements(s);
    return `Now playing as ${fullName(h)}.`;
  }
  if (s.era === 'boston') {
    ERA_HOOKS.bsHeir?.(s, h);
    log(s, `I am ${fullName(h)}, age ${age}. I am the head of the family now.`, 'big');
    checkAchievements(s);
    return `Now playing as ${fullName(h)}.`;
  }
  if (s.era === 'egypt') {
    ERA_HOOKS.egHeir?.(s, h);
    log(s, `I am ${fullName(h)}, age ${age}. I am the head of the family now.`, 'big');
    checkAchievements(s);
    return `Now playing as ${fullName(h)}.`;
  }
  if (s.era === 'tudor') {
    ERA_HOOKS.tdHeir?.(s, h);
    log(s, `I am ${fullName(h)}, age ${age}. I am the head of the family now.`, 'big');
    checkAchievements(s);
    return `Now playing as ${fullName(h)}.`;
  }
  if (s.era === 'persia') {
    ERA_HOOKS.prHeir?.(s, h);
    log(s, `I am ${fullName(h)}, age ${age}. I am the head of the family now.`, 'big');
    checkAchievements(s);
    return `Now playing as ${fullName(h)}.`;
  }
  if (s.era === 'joseon') {
    ERA_HOOKS.jsHeir?.(s, h);
    log(s, `I am ${fullName(h)}, age ${age}. I am the head of the family now.`, 'big');
    checkAchievements(s);
    return `Now playing as ${fullName(h)}.`;
  }
  if (s.era === 'florence') {
    ERA_HOOKS.flHeir?.(s, h);
    log(s, `I am ${fullName(h)}, age ${age}. I am the head of the family now.`, 'big');
    checkAchievements(s);
    return `Now playing as ${fullName(h)}.`;
  }
  if (s.era === 'mughal') {
    ERA_HOOKS.mgHeir?.(s, h);
    log(s, `I am ${fullName(h)}, age ${age}. I am the head of the family now.`, 'big');
    checkAchievements(s);
    return `Now playing as ${fullName(h)}.`;
  }
  if (s.era === 'russia') {
    ERA_HOOKS.ruHeir?.(s, h);
    log(s, `I am ${fullName(h)}, age ${age}. I am the head of the family now.`, 'big');
    checkAchievements(s);
    return `Now playing as ${fullName(h)}.`;
  }
  if (s.era === 'qing') {
    ERA_HOOKS.qgHeir?.(s, h);
    log(s, `I am ${fullName(h)}, age ${age}. I am the head of the household now.`, 'big');
    checkAchievements(s);
    return `Now playing as ${fullName(h)}.`;
  }
  if (s.era === 'ottoman') {
    ERA_HOOKS.otHeir?.(s, h);
    log(s, `I am ${fullName(h)}, age ${age}. I am the head of the house now.`, 'big');
    checkAchievements(s);
    return `Now playing as ${fullName(h)}.`;
  }
  if (s.era === 'meiji') {
    ERA_HOOKS.mjHeir?.(s, h);
    log(s, `I am ${fullName(h)}, age ${age}. I am the head of the house now.`, 'big');
    checkAchievements(s);
    return `Now playing as ${fullName(h)}.`;
  }
  if (s.era === 'chicago') {
    ERA_HOOKS.chiHeir?.(s, h);
    log(s, `I am ${fullName(h)}, age ${age}. I am the head of the family now.`, 'big');
    checkAchievements(s);
    return `Now playing as ${fullName(h)}.`;
  }
  if (s.era === 'frontier') {
    ERA_HOOKS.westHeir?.(s, h);
    log(s, `I am ${fullName(h)}, age ${age}. I am the head of the family now.`, 'big');
    checkAchievements(s);
    return `Now playing as ${fullName(h)}.`;
  }
  if (s.era === 'victorian') {
    ERA_HOOKS.vicHeir?.(s, h);
    log(s, `I am ${fullName(h)}, age ${age}. I am the head of the family now.`, 'big');
    checkAchievements(s);
    return `Now playing as ${fullName(h)}.`;
  }
  if (s.era === 'inca') {
    ERA_HOOKS.incaHeir?.(s, h);
    log(s, `I am ${fullName(h)}, age ${age}. I am the head of the household now.`, 'big');
    checkAchievements(s);
    return `Now playing as ${fullName(h)}.`;
  }
  if (s.era === 'aztec') {
    ERA_HOOKS.azHeir?.(s, h);
    log(s, `I am ${fullName(h)}, age ${age}. I am the head of the family now.`, 'big');
    checkAchievements(s);
    return `Now playing as ${fullName(h)}.`;
  }
  if (s.era === 'edo') {
    ERA_HOOKS.edoHeir?.(s, h);
    log(s, `I am ${fullName(h)}, age ${age}. I am the head of the house now.`, 'big');
    checkAchievements(s);
    return `Now playing as ${fullName(h)}.`;
  }
  if (s.era === 'song') {
    ERA_HOOKS.songHeir?.(s, h);
    log(s, `I am ${fullName(h)}, age ${age}. I am the head of the family now, and I keep the ancestors’ tablets.`, 'big');
    checkAchievements(s);
    return `Now playing as ${fullName(h)}.`;
  }
  if (s.era === 'vijayanagara') {
    ERA_HOOKS.vijHeir?.(s, h);
    log(s, `I am ${fullName(h)}, age ${age}. The household is mine now.`, 'big');
    checkAchievements(s);
    return `Now playing as ${fullName(h)}.`;
  }
  if (s.era === 'mali') {
    ERA_HOOKS.maliHeir?.(s, h);
    log(s, `I am ${fullName(h)}, age ${age}. I am the head of the family now.`, 'big');
    checkAchievements(s);
    return `Now playing as ${fullName(h)}.`;
  }
  if (s.era === 'abbasid') {
    ERA_HOOKS.abbHeir?.(s, h);
    log(s, `I am ${fullName(h)}, age ${age}. The household is mine now.`, 'big');
    checkAchievements(s);
    return `Now playing as ${fullName(h)}.`;
  }
  if (s.era === 'byzantine') {
    ERA_HOOKS.byzHeir?.(s, h);
    log(s, `I am ${fullName(h)}, age ${age}. The household is mine now.`, 'big');
    checkAchievements(s);
    return `Now playing as ${fullName(h)}.`;
  }
  if (s.era === 'greek') {
    ERA_HOOKS.greekHeir?.(s, h);
    log(s, `I am ${fullName(h)}, age ${age}. I am the head of the household now.`, 'big');
    checkAchievements(s);
    return `Now playing as ${fullName(h)}.`;
  }
  if (s.era === 'viking') {
    ERA_HOOKS.norseHeir?.(s, h);
    log(s, `I am ${fullName(h)}, ${age} winters old. The farm is mine now.`, 'big');
    checkAchievements(s);
    return `Now playing as ${fullName(h)}.`;
  }
  if (s.era === 'roman') {
    ERA_HOOKS.romeHeir?.(s, h);
    log(s, `I am ${fullName(h)}, age ${age}. I am the head of the family now.`, 'big');
    checkAchievements(s);
    return `Now playing as ${fullName(h)}.`;
  }
  if (s.era === 'medieval') {
    if (prev) s.world.homeOf[h.id] = s.world.homeOf[prev.id] ?? s.world.homeOf[h.id]!;
    h.needs ??= { food: 70, drink: 70, energy: 80, warmth: 70, clean: 60 };
    h.trade = age >= 14 ? 'Husbandman' : 'Child';
    for (const b of Object.values(s.med?.beasts ?? {})) if (prev && b.owner === prev.id) b.owner = h.id;
    const best = Object.values(s.med?.beasts ?? {}).filter((b) => b.owner === h.id && b.sp !== 'hen').sort((a, b) => b.prod - a.prod)[0];
    if (best && s.med?.status === 'villein') { delete s.med.beasts[best.id]; log(s, `The lord took ${best.name} as heriot when the holding passed to me.`); }
    (s.med as unknown as { at: string }).at = 'home';
    log(s, `I am ${fullName(h)}, age ${age}. The holding is mine now.`, 'big');
    checkAchievements(s);
    return `Now playing as ${fullName(h)}.`;
  }
  ensureSchoolForChild(s, h);
  if (age < 18) {
    const guardians = h.parents.map((id) => person(s, id)).filter((x): x is Person => !!x && x.alive);
    h.home = { kind: 'parents', rent: 0, label: guardians.length ? 'Family home' : "Guardian's home" };
  } else if (h.home.kind === 'parents' && !h.parents.some((id) => person(s, id)?.alive)) {
    h.home = { kind: 'rent', rent: price(s, h.country, 13200), label: 'Studio Apartment' };
  }
  if (age >= 18 && h.flags.credit === undefined) h.flags.credit = 650;
  if (prev?.fameCareer?.kind === 'royal' && !h.fameCareer) {
    const wasMonarch = prev.fameCareer.level === 3;
    const monarchId = wasMonarch ? (nextInLine(s, prev.id)?.id ?? h.id) : String(prev.fameCareer.extra.monarchId ?? prev.id);
    startRoyal(s, h, monarchId, monarchId === h.id ? 3 : age >= 18 ? 1 : 0);
    if (monarchId === h.id) { h.fameCareer!.title = royalTitle(h, 3); log(s, `I acceded to the throne as ${h.fameCareer!.title}.`, 'big'); }
  }
  // the heir knows their family members
  for (const id of [...h.parents, ...h.children]) {
    const o = person(s, id);
    if (o && !h.rels[id]) h.rels[id] = { kind: h.parents.includes(id) ? 'parent' : 'child', aff: 60, trust: 60, respect: 60, since: s.year, last: s.year, mem: [] };
  }
  log(s, `I am ${fullName(h)}, age ${age}. ${prev ? `My ${relLabel(h, prev, h.parents.includes(prev.id) ? 'parent' : 'grandparent').toLowerCase()}, ${prev.first}, has passed away.` : ''}${h.flags.inherited ? ` I inherited ${money(s, h.flags.inherited, h)} from the family estate.` : ''}`, 'big');
  if (!h.edu.degrees.length && age > 5 && !h.edu.current) ensureSchoolForChild(s, h);
  checkAchievements(s);
  return `Now playing as ${fullName(h)}.`;
}

// ------------------------------------------------------------ world hygiene
export function cleanupWorld(s: GameState): void {
  const keep = new Set<string>();
  const stack: string[] = [s.playerId, ...s.lineage.map((l) => l.id)];
  for (const o of Object.values(s.people)) if (o.flags.keep) stack.push(o.id);
  for (const sh of Object.values(s.world.shops)) if (!sh.closed) stack.push(sh.ownerId);
  for (const it of Object.values(s.world.items)) if (s.people[it.owner]) stack.push(it.owner);
  for (const pl of s.world.pledges) if (pl.state === 'open') stack.push(pl.from, pl.to);
  const dating = s.phone?.[s.playerId]?.dating; // people you are swiping on or talking to in the dating app
  if (dating) stack.push(...dating.deck, ...Object.keys(dating.matches));
  while (stack.length) {
    const id = stack.pop()!;
    if (keep.has(id)) continue;
    const o = s.people[id];
    if (!o) continue;
    keep.add(id);
    for (const x of [...o.parents, ...o.children, ...(o.spouseId ? [o.spouseId] : [])]) if (!keep.has(x)) stack.push(x);
  }
  const pl = s.people[s.playerId];
  if (pl) for (const id of Object.keys(pl.rels)) keep.add(id);
  for (const id of Object.keys(s.people)) {
    if (keep.has(id)) continue;
    delete s.people[id];
  }
  for (const o of Object.values(s.people)) {
    for (const id of Object.keys(o.rels)) if (!s.people[id]) delete o.rels[id];
    if (o.spouseId && !s.people[o.spouseId]) delete o.spouseId;
    if (o.partnerId && !s.people[o.partnerId]) delete o.partnerId;
  }
  for (const pet of Object.values(s.pets)) if (!s.people[pet.ownerId] && pet.ownerId !== 'rehomed') pet.ownerId = 'rehomed';
}

// ------------------------------------------------------------ achievements
export function checkAchievements(s: GameState): string[] {
  const p = s.people[s.playerId];
  if (!p) return [];
  // Infinity Mode never takes anything away: medals still count, in a separate sandbox record
  const book = s.sandboxUsed ? (s.sandboxAch ??= {}) : s.achievements;
  const out: string[] = [];
  for (const a of ACHIEVEMENTS) {
    if (book[a.id] !== undefined || s.achievements[a.id] !== undefined) continue;
    let ok = false;
    try { ok = a.check(s, p); } catch { ok = false; }
    if (ok) { book[a.id] = s.year; if (!s.sandboxUsed) out.push(a.id); }
  }
  return out;
}

// ------------------------------------------------------------ sandbox
export function sandboxEdit(s: GameState, key: string, value: number): string {
  const p = player(s);
  s.sandboxUsed = true;
  const v = clamp(value, -1e15, 1e15);
  if (['happiness', 'health', 'smarts', 'looks'].includes(key)) p.stats[key as 'happiness'] = Math.round(clamp(v));
  else if (['fitness', 'stress', 'fame', 'karma', 'discipline', 'confidence'].includes(key)) p.ext[key as 'fitness'] = Math.round(clamp(v));
  else if (key === 'cash') p.cash = Math.round(v);
  else if (key === 'econ') s.econ.phase = (['boom', 'growth', 'slowdown', 'recession'] as const)[Math.max(0, Math.min(3, Math.round(v)))]!;
  else return 'Unknown field.';
  return `Sandbox: set ${key} to ${key === 'cash' ? money(s, p.cash) : v}. (Achievements are disabled for this run.)`;
}

export function lifeSummaryLines(s: GameState, p: Person): string[] {
  const lines: string[] = [];
  const hd = highestDegree(p);
  if (hd) lines.push(`Education: ${degreeText(hd)}`);
  const jobs = p.jobs.map((j) => j.title);
  if (p.job) jobs.push(jobTitle(p));
  if (jobs.length) lines.push(`Career: ${[...new Set(jobs)].slice(-4).join(' → ')}`);
  lines.push(`Lifetime earnings: ${money(s, p.flags.lifetimeEarnings ?? 0, p)}`);
  const kids = p.children.map((id) => person(s, id)).filter((x): x is Person => !!x);
  if (kids.length) lines.push(`Children: ${kids.map((k) => k.first).join(', ')}`);
  if (p.justice.record.length) lines.push(`Criminal record: ${p.justice.record.map((r) => r.crime).join(', ')}`);
  const sp = Object.entries(p.rels).filter(([, r]) => r.kind === 'spouse').map(([id]) => person(s, id)?.first).filter(Boolean);
  if (sp.length) lines.push(`Married to: ${sp.join(', ')}`);
  lines.push(`Final stats — Happiness ${p.stats.happiness}, Health ${p.stats.health}, Smarts ${p.stats.smarts}, Looks ${p.stats.looks}`);
  void hisHer;
  return lines;
}

export function lastPayLine(s: GameState): string {
  const p = player(s);
  return money(s, p.flags.lastNet ?? 0) + ' net income last year';
}

export { pay };

/** 'an HR assistant', 'a nurse', 'an engineer' */
export function withArticle(title: string): string {
  const t = title.split(' ').map((w) => (/^[A-Z]{2,}$/.test(w) ? w : w.toLowerCase())).join(' ');
  const vowel = /^[aeiou]/i.test(t) || /^[FHLMNRSX][A-Z]/.test(t);
  return (vowel ? 'an ' : 'a ') + t;
}
