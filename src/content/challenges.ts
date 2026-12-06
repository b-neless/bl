// Challenges: goal templates plus deterministic daily/weekly generation.
// Challenges are generated locally from the date, so they work offline and never expire.
import type { GameState, Person, ActiveChallenge } from '../engine/types.js';
import { ageOf, netWorth, toUsd } from '../engine/core.js';
import { Rng, seedState } from '../engine/rng.js';
import { TRACKS, track } from './careers.js';

export interface GoalDef { key: string; text: (arg: number) => string; args: number[]; check: (s: GameState, p: Person, arg: number) => boolean; hard?: boolean }

const f = (p: Person, k: string) => p.flags[k] ?? 0;
const worthUsd = (s: GameState, p: Person) => toUsd(s, p.country, netWorth(s, p));
const LADDER_TOPS = TRACKS.filter((t) => !t.partTime && t.levels.length >= 3);

export const GOALS: GoalDef[] = [
  { key: 'age', text: (a) => `Live to ${a}`, args: [80, 90, 100], check: (s, p, a) => ageOf(s, p) >= a },
  { key: 'worth', text: (a) => `Reach a net worth of $${(a / 1e6).toLocaleString()}m (USD-equivalent)`, args: [1e6, 5e6, 20e6], check: (s, p, a) => worthUsd(s, p) >= a, hard: true },
  { key: 'youngrich', text: () => 'Become a millionaire before 35', args: [0], check: (s, p) => ageOf(s, p) < 35 && worthUsd(s, p) >= 1e6, hard: true },
  { key: 'top', text: (a) => `Reach the top of the ladder as ${LADDER_TOPS[a % LADDER_TOPS.length]!.levels.slice(-1)[0]!.title}`, args: Array.from({ length: LADDER_TOPS.length }, (_, i) => i), check: (_s, p, a) => { const t = LADDER_TOPS[a % LADDER_TOPS.length]!; return p.job?.trackId === t.id && p.job.level === t.levels.length - 1; }, hard: true },
  { key: 'work', text: (a) => `Work as a ${LADDER_TOPS[a % LADDER_TOPS.length]!.name.toLowerCase()}`, args: Array.from({ length: LADDER_TOPS.length }, (_, i) => i), check: (_s, p, a) => { const t = LADDER_TOPS[a % LADDER_TOPS.length]!; return p.job?.trackId === t.id || p.jobs.some((j) => j.trackId === t.id); } },
  { key: 'degree', text: (a) => `Earn a ${['doctorate (PhD)', 'medical degree', 'law degree', "master's degree", 'MBA'][a]}`, args: [0, 1, 2, 3, 4], check: (_s, p, a) => p.edu.degrees.some((d) => d.kind === ['phd', 'medical', 'law', 'master', 'mba'][a]) },
  { key: 'honours', text: () => 'Graduate from university with honours', args: [0], check: (_s, p) => p.edu.degrees.some((d) => d.honors && ['bachelor', 'master', 'phd'].includes(d.kind)) },
  { key: 'kids', text: (a) => `Have ${a} children`, args: [2, 3, 5], check: (s, p, a) => p.children.filter((id) => s.people[id]).length >= a },
  { key: 'married', text: (a) => (a === 1 ? 'Get married' : `Get married ${a} times`), args: [1, 2, 3], check: (_s, p, a) => f(p, 'marriages') >= a },
  { key: 'golden', text: () => 'Stay married to the same person for 40 years', args: [0], check: (s, p) => !!p.spouseId && s.year - (p.rels[p.spouseId]?.since ?? s.year) >= 40, hard: true },
  { key: 'homes', text: (a) => `Own ${a} properties at once`, args: [2, 3, 5], check: (_s, p, a) => p.assets.filter((x) => x.kind === 'home').length >= a },
  { key: 'landlord', text: () => 'Have two tenants paying you rent', args: [0], check: (_s, p) => p.assets.filter((x) => !!x.tenant).length >= 2 },
  { key: 'business', text: (a) => `Build a business worth $${(a / 1e6).toLocaleString()}m (USD-equivalent)`, args: [1e6, 10e6], check: (s, p, a) => Object.values(s.businesses).some((b) => b.ownerId === p.id && !b.closed && toUsd(s, p.country, b.valuation) >= a), hard: true },
  { key: 'branches', text: (a) => `Run a business with ${a} branches`, args: [3, 5], check: (s, p, a) => Object.values(s.businesses).some((b) => b.ownerId === p.id && !b.closed && b.branches >= a) },
  { key: 'zoo', text: () => 'Own a zoo with at least 6 animal groups', args: [0], check: (s, p) => Object.values(s.businesses).some((b) => b.ownerId === p.id && !b.closed && b.industry === 'zoo' && b.collection.length >= 6), hard: true },
  { key: 'emigrate', text: () => 'Emigrate to another country', args: [0], check: (_s, p) => f(p, 'emigrated') >= 1 },
  { key: 'elected', text: (a) => (a === 5 ? 'Become head of government' : 'Win an election'), args: [1, 5], check: (_s, p, a) => (a === 5 ? p.fameCareer?.kind === 'politician' && p.fameCareer.level >= 5 : f(p, 'electionsWon') >= 1), hard: true },
  { key: 'star', text: () => 'Become a film star', args: [0], check: (_s, p) => p.fameCareer?.kind === 'actor' && p.fameCareer.level >= 5, hard: true },
  { key: 'fans', text: (a) => `Gain ${a.toLocaleString()} fans or followers`, args: [100000, 1000000], check: (_s, p, a) => (p.fameCareer?.fans ?? 0) >= a },
  { key: 'pro', text: () => 'Sign a professional sports contract', args: [0], check: (_s, p) => f(p, 'proContracts') >= 1 },
  { key: 'fit', text: () => 'Reach 90 fitness', args: [0], check: (_s, p) => p.ext.fitness >= 90 },
  { key: 'genius', text: () => 'Reach 100 smarts', args: [0], check: (_s, p) => p.stats.smarts >= 100 },
  { key: 'saint', text: () => 'Reach 95 karma', args: [0], check: (_s, p) => p.ext.karma >= 95 },
  { key: 'redemption', text: () => 'Serve time in prison, then reach 80 karma', args: [0], check: (_s, p) => f(p, 'prisonTerms') >= 1 && p.ext.karma >= 80, hard: true },
  { key: 'pets', text: (a) => `Adopt ${a} pets in one life`, args: [3, 5], check: (_s, p, a) => f(p, 'petsAdopted') >= a },
  { key: 'friends', text: (a) => `Have ${a} friends at the same time`, args: [6, 10], check: (_s, p, a) => Object.values(p.rels).filter((r) => r.kind === 'friend' || r.kind === 'bestfriend').length >= a },
  { key: 'novel', text: () => 'Get a novel published', args: [0], check: (_s, p) => f(p, 'novels') >= 1 },
  { key: 'skill', text: (a) => `Reach ${a} in any skill`, args: [80, 100], check: (_s, p, a) => Object.values(p.skills).some((v) => v >= a) },
  { key: 'trips', text: (a) => `Go on ${a} holidays`, args: [5, 10], check: (_s, p, a) => f(p, 'trips') >= a },
  { key: 'driver', text: () => 'Pass your driving test first time', args: [0], check: (s, p) => p.licenses.includes('driver') && (s.yearUse['act:drivetest'] ?? 0) <= 1 },
  { key: 'pilot', text: () => 'Earn a private pilot licence', args: [0], check: (_s, p) => p.licenses.includes('pilot') },
  { key: 'debtfree', text: () => 'Be completely debt-free at 40 while owning a home', args: [0], check: (s, p) => ageOf(s, p) >= 40 && p.loans.length === 0 && p.assets.some((a) => a.kind === 'home') },
  { key: 'grandkids', text: (a) => `Have ${a} grandchildren`, args: [1, 3], check: (_s, p, a) => Object.values(p.rels).filter((r) => r.kind === 'grandchild').length >= a, hard: true },
  { key: 'generation', text: (a) => `Reach generation ${a} of your family`, args: [2, 3], check: (s, _p, a) => s.generation >= a, hard: true },
  { key: 'crowned', text: () => 'Become the reigning monarch', args: [0], check: (_s, p) => p.fameCareer?.kind === 'royal' && p.fameCareer.level === 3, hard: true },
];
export const GOAL_BY_KEY: Record<string, GoalDef> = Object.fromEntries(GOALS.map((g) => [g.key, g]));

function hash(str: string): number { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

export function buildChallenge(id: string, title: string, seedText: string, count: number, allowHard: boolean): ActiveChallenge {
  const rng = new Rng(seedState(hash(seedText)));
  const pool = GOALS.filter((g) => allowHard || !g.hard);
  const goals: ActiveChallenge['goals'] = [];
  const used = new Set<string>();
  let guard = 0;
  while (goals.length < count && guard++ < 200) {
    const g = rng.pick(pool);
    if (used.has(g.key)) continue;
    used.add(g.key);
    const arg = rng.pick(g.args);
    goals.push({ key: g.key, arg, text: g.text(arg) });
  }
  return { id, title, goals, done: [], started: 0 };
}

export function dateKey(d: Date): string { return d.toISOString().slice(0, 10); }
export function dailyChallenge(d: Date): ActiveChallenge {
  const k = dateKey(d);
  return buildChallenge('daily-' + k, `Daily challenge — ${d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}`, 'd' + k, 3, false);
}
export function weeklyChallenge(d: Date): ActiveChallenge {
  const monday = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - ((d.getUTCDay() + 6) % 7)));
  const k = dateKey(monday);
  return buildChallenge('weekly-' + k, `Weekly challenge — week of ${monday.toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })}`, 'w' + k, 4, true);
}

export const CLASSIC_CHALLENGES: ActiveChallenge[] = [
  { id: 'c-doctor', title: 'The Good Doctor', goals: [{ key: 'degree', arg: 1, text: GOALS[5]!.text(1) }, { key: 'kids', arg: 2, text: 'Have 2 children' }, { key: 'age', arg: 80, text: 'Live to 80' }], done: [], started: 0 },
  { id: 'c-mogul', title: 'Self-Made Mogul', goals: [{ key: 'business', arg: 1e6, text: GOAL_BY_KEY.business!.text(1e6) }, { key: 'branches', arg: 3, text: 'Run a business with 3 branches' }, { key: 'homes', arg: 3, text: 'Own 3 properties at once' }], done: [], started: 0 },
  { id: 'c-family', title: 'Family First', goals: [{ key: 'married', arg: 1, text: 'Get married' }, { key: 'kids', arg: 3, text: 'Have 3 children' }, { key: 'grandkids', arg: 3, text: 'Have 3 grandchildren' }, { key: 'golden', arg: 0, text: GOAL_BY_KEY.golden!.text(0) }], done: [], started: 0 },
  { id: 'c-redemption', title: 'Second Chances', goals: [{ key: 'redemption', arg: 0, text: GOAL_BY_KEY.redemption!.text(0) }, { key: 'degree', arg: 3, text: "Earn a master's degree" }, { key: 'age', arg: 80, text: 'Live to 80' }], done: [], started: 0 },
  { id: 'c-zookeeper', title: 'Wild at Heart', goals: [{ key: 'pets', arg: 5, text: 'Adopt 5 pets in one life' }, { key: 'zoo', arg: 0, text: GOAL_BY_KEY.zoo!.text(0) }], done: [], started: 0 },
  { id: 'c-star', title: 'Lights, Camera, Legend', goals: [{ key: 'star', arg: 0, text: 'Become a film star' }, { key: 'fans', arg: 1000000, text: 'Gain 1,000,000 fans or followers' }, { key: 'novel', arg: 0, text: 'Get a novel published' }], done: [], started: 0 },
  { id: 'c-dynasty', title: 'Dynasty', goals: [{ key: 'generation', arg: 3, text: 'Reach generation 3 of your family' }, { key: 'worth', arg: 5e6, text: GOAL_BY_KEY.worth!.text(5e6) }], done: [], started: 0 },
  { id: 'c-crown', title: 'Heavy Is the Head', goals: [{ key: 'crowned', arg: 0, text: 'Become the reigning monarch' }, { key: 'saint', arg: 0, text: 'Reach 95 karma' }], done: [], started: 0 },
];

/** Check progress. Returns goal keys that were newly completed. */
export function checkChallenge(s: GameState, p: Person): string[] {
  const c = s.challenge;
  if (!c || c.completed) return [];
  const out: string[] = [];
  for (const g of c.goals) {
    const id = g.key + ':' + (g.arg ?? 0);
    if (c.done.includes(id)) continue;
    const def = GOAL_BY_KEY[g.key];
    let ok = false;
    try { ok = !!def?.check(s, p, g.arg ?? 0); } catch { ok = false; }
    if (ok) { c.done.push(id); out.push(g.text); }
  }
  if (c.done.length >= c.goals.length) c.completed = s.year;
  return out;
}

export function goalIdFor(g: { key: string; arg?: number }): string { return g.key + ':' + (g.arg ?? 0); }
export { track };
