// Infinity Mode — an optional, fully free sandbox control centre. Each switch
// is independent; every switch here is wired into the simulation (nothing is
// decorative). Using it moves achievements to a separate sandbox record but
// never takes anything away.
import type { GameState, Person, StatKey, ExtKey, Gender, RelKind } from './types.js';
import type { CheatValue } from './itypes.js';
import { cheatOn, cheatVal } from './cheatflags.js';
import { player, person, ageOf, bioAgeOf, price, pay, money, log, fullName, relate, mkRel, FAMILY_KINDS } from './core.js';
import { clamp } from './rng.js';
import { TRAITS } from '../content/catalog.js';
import { country, COUNTRIES } from '../content/world.js';
import { graduate } from './education.js';
import { promote, jobTitle } from './career.js';
import { track } from '../content/careers.js';
import { makePerson } from './people.js';
import { spawn } from './items.js';
import { itemDef } from '../content/items.js';
import { itemAllowed } from './tech.js';

export { cheatOn, cheatVal };

export type CheatCat = 'Life' | 'Health' | 'Money' | 'Career' | 'Luck & law' | 'Family' | 'Fame' | 'World';
export interface CheatDef {
  id: string;
  cat: CheatCat;
  name: string;
  desc: string;
  kind: 'toggle' | 'action' | 'value';
  /** for value/action inputs */
  input?: { min: number; max: number; step?: number; unit?: 'money-usd' | 'years' | 'age' | 'pct' | 'level'; def: number; label: string };
  era?: 'modern' | 'medieval';
  run?: (s: GameState, v: number) => string;
}

const T = (id: string, cat: CheatCat, name: string, desc: string, era?: 'modern' | 'medieval'): CheatDef => ({ id, cat, name, desc, kind: 'toggle', ...(era ? { era } : {}) });
const A = (id: string, cat: CheatCat, name: string, desc: string, run: (s: GameState, v: number) => string, input?: CheatDef['input'], era?: 'modern' | 'medieval'): CheatDef => ({ id, cat, name, desc, kind: 'action', run, ...(input ? { input } : {}), ...(era ? { era } : {}) });

const SKILLS_ALL = ['reading', 'study', 'cooking', 'languages', 'history', 'computing', 'finance', 'diy', 'gardening', 'music', 'painting', 'drawing', 'crafts', 'photography', 'gaming', 'chess', 'running', 'cycling', 'football', 'tennis', 'golf', 'yoga', 'weights', 'skiing', 'surfing', 'fishing', 'astronomy', 'farming', 'husbandry', 'brewing', 'dairy', 'spinning', 'weaving', 'sewing', 'carpentry', 'smithing', 'foraging', 'trading', 'haggling'];

export const CHEATS: CheatDef[] = [
  // ---- life & body
  T('immortal', 'Life', 'Immortality', 'You cannot die from any cause: old age, illness, accidents, starvation or violence. Lives can run for centuries.'),
  T('noAgeing', 'Life', 'Freeze biological age', 'Your body stops ageing while the calendar keeps moving. Chronological age still counts for school, retirement and laws.'),
  { id: 'lifespan', cat: 'Life', name: 'Guaranteed lifespan', desc: 'You will not die of natural causes before this biological age.', kind: 'value', input: { min: 1, max: 1000, unit: 'age', def: 100, label: 'Live until at least' } },
  A('setBioAge', 'Life', 'Set biological age', 'Make your body any age. Your birthday and legal age stay the same.', (s, v) => { const p = player(s); const age = ageOf(s, p); const target = Math.round(clamp(v, 0, age)); p.bio = age - target; return `Your body is now ${target} years old (you are ${age} by the calendar).`; }, { min: 0, max: 120, unit: 'age', def: 25, label: 'Biological age' }),
  A('rejuvenate', 'Life', 'Instant rejuvenation', 'Restore the body of a healthy 25-year-old.', (s) => { const p = player(s); const age = ageOf(s, p); p.bio = Math.max(0, age - 25); p.stats.health = Math.max(p.stats.health, 90); p.look.balding = false; return age > 25 ? 'Years fell away. You feel and look 25 again.' : 'You are already young.'; }),
  A('setAge', 'Life', 'Set chronological age', 'Change your birth year. Refused if it would make you older than your parents or younger than your children.', (s, v) => setChronoAge(s, Math.round(v)), { min: 0, max: 1000, unit: 'age', def: 30, label: 'Age' }),
  A('resurrect', 'Life', 'Resurrection', 'Bring yourself back to life after death. Heirs return the inheritance they received in cash.', (s) => resurrect(s)),
  T('perfectHealth', 'Health', 'Permanent perfect health', 'Health is restored to 100 and every condition cured each year.'),
  T('noDisease', 'Health', 'Immunity to disease', 'You never catch a new illness or develop a new condition.'),
  T('noStress', 'Health', 'No mental-health decline', 'Stress stays low and happiness never drops below 40.'),
  T('noAddiction', 'Health', 'No addictions', 'Habits like smoking are dropped automatically each year.'),
  T('noNeeds', 'Health', 'No hunger, thirst or fatigue', 'In Medieval Life your needs stay full.', 'medieval'),
  A('maxStats', 'Health', 'Max all stats', 'Happiness, health, smarts, looks, fitness, confidence and discipline to 100; stress to 0.', (s) => { const p = player(s); for (const k of ['happiness', 'health', 'smarts', 'looks'] as StatKey[]) p.stats[k] = 100; for (const k of ['fitness', 'confidence', 'discipline'] as ExtKey[]) p.ext[k] = 100; p.ext.stress = 0; return 'Every stat is now at its maximum.'; }),
  A('resetStats', 'Health', 'Reset stats', 'Set the main stats back to an average 50.', (s) => { const p = player(s); for (const k of ['happiness', 'health', 'smarts', 'looks'] as StatKey[]) p.stats[k] = 50; for (const k of ['fitness', 'confidence', 'discipline'] as ExtKey[]) p.ext[k] = 50; p.ext.stress = 20; return 'Stats reset to 50.'; }),
  A('randomise', 'Health', 'Randomise character', 'Random stats, traits and appearance.', (s) => randomise(s)),
  // ---- money
  T('infiniteMoney', 'Money', 'Infinite money', 'Your cash never falls below the equivalent of $1 billion.', 'modern'),
  A('addMoney', 'Money', 'Add money', 'Add (or remove, with a negative number) an amount in US dollars at today’s prices, converted to your currency.', (s, v) => { const p = player(s); const amt = s.era === 'medieval' ? Math.round(v * 4) : price(s, p.country, v); const room = 9e14 - p.cash; const add = Math.max(-p.cash, Math.min(amt, room)); pay(s, p, add, 'Infinity Mode', add >= 0 ? 'Money added' : 'Money removed'); return `${add >= 0 ? 'Added' : 'Removed'} ${money(s, Math.abs(add))}.`; }, { min: -1e9, max: 1e12, unit: 'money-usd', def: 100000, label: 'Amount (USD; pence in Medieval Life)' }),
  A('setCash', 'Money', 'Set cash balance', 'Set your cash to an exact amount (US dollars, converted).', (s, v) => { const p = player(s); const target = s.era === 'medieval' ? Math.round(v * 4) : price(s, p.country, Math.max(0, v)); pay(s, p, Math.min(9e14, target) - p.cash, 'Infinity Mode', 'Cash balance set'); return `Cash set to ${money(s, p.cash)}.`; }, { min: 0, max: 1e12, unit: 'money-usd', def: 1000000, label: 'Cash (USD; pence in Medieval Life)' }),
  A('setSavings', 'Money', 'Set bank balance', 'Set your savings account balance.', (s, v) => { const p = player(s); p.savings = Math.max(0, Math.min(9e14, price(s, p.country, v))); return `Savings set to ${money(s, p.savings)}.`; }, { min: 0, max: 1e12, unit: 'money-usd', def: 50000, label: 'Savings (USD)' }, 'modern'),
  A('clearDebt', 'Money', 'Remove all debt', 'Every loan, mortgage and debt is cleared.', (s) => { const p = player(s); const n = p.loans.length; p.loans = []; return n ? `${n} loan${n > 1 ? 's' : ''} written off.` : 'You have no debt.'; }, undefined, 'modern'),
  T('noBills', 'Money', 'No bills', 'No rent, living costs, upkeep, child or pet costs.', 'modern'),
  T('noTax', 'Money', 'No taxes', 'Income tax is never charged.', 'modern'),
  T('noInterest', 'Money', 'No interest on loans', 'Your loans stop growing.', 'modern'),
  T('freeShopping', 'Money', 'Free shopping', 'Shops and markets hand things over without charging you. (The shopkeeper is still paid — by the universe.)'),
  T('perfectCredit', 'Money', 'Perfect credit score', 'Credit score fixed at 850.', 'modern'),
  T('stablePrices', 'World', 'Freeze inflation', 'General prices stop rising; booms and recessions still happen.', 'modern'),
  T('noRecession', 'World', 'No recessions', 'The economy never enters recession.', 'modern'),
  // ---- career & education
  T('alwaysHired', 'Career', 'Guaranteed job offers', 'Every job you qualify for will hire you.', 'modern'),
  T('noFiring', 'Career', 'Never fired', 'You cannot be fired, laid off or made redundant.', 'modern'),
  T('maxPerformance', 'Career', 'Maximum performance', 'Your job performance is set to 100 every year.', 'modern'),
  A('promote', 'Career', 'Instant promotion', 'Move up one level in your current job.', (s) => { const p = player(s); if (!p.job) return 'You don’t have a job.'; const tr = track(p.job.trackId); if (p.job.level >= tr.levels.length - 1) return 'You are already at the top.'; promote(s, p); return `Promoted to ${jobTitle(p)}.`; }, undefined, 'modern'),
  A('setSalary', 'Career', 'Edit salary', 'Set your annual salary (US dollars, converted).', (s, v) => { const p = player(s); if (!p.job) return 'You don’t have a job.'; p.job.salary = Math.max(0, Math.min(9e13, price(s, p.country, v))); return `Salary set to ${money(s, p.job.salary)} a year.`; }, { min: 0, max: 1e9, unit: 'money-usd', def: 120000, label: 'Salary (USD/yr)' }, 'modern'),
  A('graduate', 'Career', 'Instant graduation', 'Finish your current school, course or degree now with top grades.', (s) => { const p = player(s); const e = p.edu.current; if (!e) return 'You are not enrolled anywhere.'; e.perf = 100; e.done = e.length; graduate(s, p); return 'Graduated.'; }, undefined, 'modern'),
  A('masterSkills', 'Career', 'Master every skill', 'Every skill to 100 and every licence granted.', (s) => { const p = player(s); for (const k of [...SKILLS_ALL, ...Object.keys(p.skills)]) p.skills[k] = 100; if (s.era === 'modern') for (const l of ['driver', 'boat', 'pilot', 'motorcycle']) if (!p.licenses.includes(l)) p.licenses.push(l); return 'You have mastered every skill.'; }),
  // ---- luck & law
  T('noArrest', 'Luck & law', 'Never arrested', 'Crimes always succeed and you are never caught.', 'modern'),
  A('pardon', 'Luck & law', 'Full pardon', 'Release from prison and clear your criminal record.', (s) => { const p = player(s); const was = !!p.justice.prison; delete p.justice.prison; p.justice.record = []; p.justice.heat = 0; p.justice.probation = 0; delete p.flags.pendingTrial; if (was) p.home = { kind: 'rent', rent: price(s, p.country, 13200), label: 'Studio Apartment' }; return was ? 'Pardoned and released. Your record is clean.' : 'Your record has been wiped clean.'; }, undefined, 'modern'),
  T('luckyLottery', 'Luck & law', 'Guaranteed lottery wins', 'Every lottery ticket wins the jackpot.', 'modern'),
  T('bountifulHarvest', 'Luck & law', 'Bountiful harvests', 'Your crops always yield as if in the best of years.', 'medieval'),
  // ---- family
  T('protectFamily', 'Family', 'Protect my family', 'Parents, partners, siblings, children and grandchildren never die of natural causes.'),
  A('createFriend', 'Family', 'Create a new friend', 'A new person moves to town and becomes your friend.', (s, v) => createFriend(s, Math.round(v)), { min: 18, max: 90, unit: 'age', def: 30, label: 'Their age' }),
  // ---- fame
  A('setFame', 'Fame', 'Set fame', 'Set how famous you are (0-100).', (s, v) => { player(s).ext.fame = Math.round(clamp(v)); return `Fame set to ${Math.round(clamp(v))}.`; }, { min: 0, max: 100, unit: 'pct', def: 90, label: 'Fame' }),
  T('freezeFame', 'Fame', 'Freeze fame', 'Your fame never decays.'),
  // ---- world items
  A('spawnItem', 'World', 'Spawn an item', 'Use the item spawner below.', () => 'Use the item spawner.'),
];
export const CHEAT_BY_ID: Record<string, CheatDef> = Object.fromEntries(CHEATS.map((c) => [c.id, c]));

export const PRESETS: { name: string; desc: string; on: Record<string, CheatValue>; run?: string[] }[] = [
  { name: 'Normal Life', desc: 'Every switch off.', on: {} },
  { name: 'Immortal Life', desc: 'Never die, never age, never get ill.', on: { immortal: true, noAgeing: true, perfectHealth: true, noDisease: true } },
  { name: 'Billionaire', desc: 'A billion dollars and no bills to pay.', on: { noBills: true }, run: ['billion'] },
  { name: 'Perfect Human', desc: 'Maximum stats, locked so they never fall.', on: { noStress: true }, run: ['maxStats', 'lockAll'] },
  { name: 'Unlimited Freedom', desc: 'A clean record, never arrested, never fired.', on: { noArrest: true, noFiring: true }, run: ['pardon'] },
  { name: 'Perfect Family', desc: 'Nobody you love dies of natural causes.', on: { protectFamily: true } },
  { name: 'Master of Every Skill', desc: 'Every skill and licence, instantly.', on: {}, run: ['masterSkills'] },
  { name: 'Eternal Dynasty', desc: 'You and your close family live on through the centuries.', on: { immortal: true, noAgeing: true, protectFamily: true, perfectHealth: true } },
  { name: 'Everything Unlocked', desc: 'Every job hires you, every shop is free, every skill mastered.', on: { alwaysHired: true, freeShopping: true }, run: ['masterSkills'] },
  { name: 'Creative Sandbox', desc: 'Free shopping, no bills, never die — build whatever life you like.', on: { freeShopping: true, noBills: true, immortal: true } },
];

// ------------------------------------------------------------ state changes
const LOCKABLE: string[] = ['happiness', 'health', 'smarts', 'looks', 'fitness', 'confidence', 'discipline', 'karma', 'fame'];
export function lockKey(k: string): string { return 'lock:' + k; }
export function isLocked(p: Person, k: string): boolean { return !!p.flags[lockKey(k)]; }

/** Save a restorable copy of the state before an Infinity Mode change. */
function pushUndo(s: GameState, label: string): void {
  const { chrono: _c, cheats, ...rest } = s;
  void _c;
  const data = JSON.stringify({ ...rest, cheats: { ...cheats, undo: [] } });
  s.cheats.undo.push({ label, data });
  if (s.cheats.undo.length > 8) s.cheats.undo.shift();
}
function mark(s: GameState, t: string): void {
  s.sandboxUsed = true;
  s.cheats.log.push({ y: s.year, t });
  if (s.cheats.log.length > 100) s.cheats.log.shift();
}

export function cheatLock(s: GameState, c: CheatDef): string | undefined {
  if (c.era && c.era !== s.era) return c.era === 'medieval' ? 'Only in Medieval Life.' : 'Not available in this period.';
  if (c.id === 'resurrect' && player(s).alive) return 'You are alive.';
  if (c.id !== 'resurrect' && !player(s).alive) return 'Resurrect first.';
  return undefined;
}

export function setCheat(s: GameState, id: string, v: CheatValue): string {
  const c = CHEAT_BY_ID[id];
  if (!c || c.kind === 'action') return 'Unknown switch.';
  const lock = cheatLock(s, c);
  if (lock) return lock;
  pushUndo(s, `${c.name}: ${String(s.cheats.on[id] ?? 'off')} → ${String(v)}`);
  if (v === false || v === 0) delete s.cheats.on[id];
  else s.cheats.on[id] = typeof v === 'number' ? Math.round(clamp(v, c.input?.min ?? 0, c.input?.max ?? 1e6)) : true;
  mark(s, `${c.name} ${v === false || v === 0 ? 'off' : 'on'}`);
  if (id === 'infiniteMoney' && v) topUp(s, player(s));
  if (id === 'perfectHealth' && v) heal(s, player(s));
  return `${c.name} ${v === false || v === 0 ? 'switched off' : typeof v === 'number' ? `set to ${v}` : 'switched on'}.`;
}

export function runCheat(s: GameState, id: string, v?: number): string {
  const c = CHEAT_BY_ID[id];
  if (!c || c.kind !== 'action' || !c.run) return 'Unknown action.';
  const lock = cheatLock(s, c);
  if (lock) return lock;
  const val = v ?? c.input?.def ?? 0;
  if (!Number.isFinite(val)) return 'Enter a number.';
  pushUndo(s, c.name);
  const out = c.run(s, val);
  mark(s, `${c.name}${c.input ? ` (${val})` : ''}`);
  return out;
}

export function toggleLock(s: GameState, k: string): string {
  if (!LOCKABLE.includes(k)) return 'That cannot be locked.';
  const p = player(s);
  pushUndo(s, `Lock ${k}`);
  if (p.flags[lockKey(k)]) { delete p.flags[lockKey(k)]; mark(s, `Unlocked ${k}`); return `${k} can change again.`; }
  p.flags[lockKey(k)] = statValue(p, k);
  mark(s, `Locked ${k}`);
  return `${k} is locked: it can rise but never fall below ${statValue(p, k)}.`;
}
function statValue(p: Person, k: string): number {
  return (p.stats as unknown as Record<string, number>)[k] ?? (p.ext as unknown as Record<string, number>)[k] ?? 0;
}

export function applyPreset(s: GameState, name: string): string {
  const pr = PRESETS.find((x) => x.name === name) ?? s.cheats.presets.find((x) => x.name === name);
  if (!pr) return 'No such preset.';
  pushUndo(s, `Preset: ${name}`);
  const keep: Record<string, CheatValue> = {};
  for (const [k, v] of Object.entries(pr.on)) { const c = CHEAT_BY_ID[k]; if (c && !cheatLock(s, c)) keep[k] = v; }
  s.cheats.on = keep;
  const runs = 'run' in pr ? (pr as { run?: string[] }).run ?? [] : [];
  const p = player(s);
  for (const r of runs) {
    if (r === 'billion') { if (s.era === 'modern') pay(s, p, Math.min(9e14, price(s, p.country, 1e9)) , 'Infinity Mode', 'Billionaire preset'); }
    else if (r === 'lockAll') { for (const k of LOCKABLE) p.flags[lockKey(k)] = statValue(p, k); }
    else { const c = CHEAT_BY_ID[r]; if (c?.run && !cheatLock(s, c)) c.run(s, c.input?.def ?? 0); }
  }
  if (name !== 'Normal Life') mark(s, `Preset ${name}`);
  if (cheatOn(s, 'infiniteMoney')) topUp(s, p);
  return name === 'Normal Life' ? 'Every switch is off. Life is back to normal rules.' : `${name} preset applied.`;
}

export function savePreset(s: GameState, name: string): string {
  const n = name.trim().slice(0, 40);
  if (!n) return 'Give the preset a name.';
  s.cheats.presets = s.cheats.presets.filter((x) => x.name !== n);
  s.cheats.presets.push({ name: n, on: { ...s.cheats.on } });
  return `Saved preset “${n}”.`;
}

export function toggleFav(s: GameState, id: string): void {
  const i = s.cheats.favs.indexOf(id);
  if (i >= 0) s.cheats.favs.splice(i, 1); else s.cheats.favs.push(id);
}

/** Undo the last Infinity Mode change: returns the restored state (the caller swaps it in). */
export function undoCheat(s: GameState): GameState | string {
  const u = s.cheats.undo.pop();
  if (!u) return 'Nothing to undo.';
  const back = JSON.parse(u.data) as GameState;
  back.chrono = s.chrono;
  back.cheats.undo = s.cheats.undo;
  back.cheats.favs = s.cheats.favs;
  back.cheats.presets = s.cheats.presets;
  return back;
}

// ------------------------------------------------------------ yearly effects
/** Can the player not die this year? (immortality, guaranteed lifespan) */
export function survivesAll(s: GameState, p: Person): boolean {
  if (p.id !== s.playerId) return false;
  if (cheatOn(s, 'immortal')) return true;
  const min = cheatVal(s, 'lifespan');
  return min !== undefined && bioAgeOf(s, p) < min;
}

export function applyYearCheats(s: GameState, p: Person): void {
  if (p.id !== s.playerId) return;
  if (cheatOn(s, 'noAgeing')) p.bio = (p.bio ?? 0) + 1;
  if (cheatOn(s, 'noDisease')) p.conditions = p.conditions.filter((c) => c.since < s.year);
  if (cheatOn(s, 'perfectHealth')) heal(s, p);
  if (cheatOn(s, 'noStress')) { p.ext.stress = Math.min(p.ext.stress, 10); p.stats.happiness = Math.max(p.stats.happiness, 40); p.conditions = p.conditions.filter((c) => !['depression', 'anxiety', 'burnout', 'insomnia'].includes(c.id)); }
  if (cheatOn(s, 'noAddiction')) { delete p.flags.smoker; delete p.flags.drinker; delete p.flags.gambler; }
  if (cheatOn(s, 'perfectCredit')) p.flags.credit = 850;
  if (cheatOn(s, 'maxPerformance') && p.job) p.job.perf = 100;
  if (cheatOn(s, 'infiniteMoney')) topUp(s, p);
  if (cheatOn(s, 'freezeFame')) { const f = p.flags.frozenFame ?? p.ext.fame; p.flags.frozenFame = Math.max(f, p.ext.fame); p.ext.fame = p.flags.frozenFame; } else delete p.flags.frozenFame;
  enforceLocks(p);
}

/** Locked stats can rise but never fall below the locked value. */
export function enforceLocks(p: Person): void {
  for (const k of LOCKABLE) {
    const v = p.flags[lockKey(k)];
    if (v === undefined) continue;
    if (k in p.stats) { const cur = p.stats[k as StatKey]; if (cur < v) p.stats[k as StatKey] = v; else p.flags[lockKey(k)] = cur; }
    else if (k in p.ext) { const cur = p.ext[k as ExtKey]; if (cur < v) p.ext[k as ExtKey] = v; else p.flags[lockKey(k)] = cur; }
  }
}

function heal(s: GameState, p: Person): void { p.stats.health = 100; p.conditions = []; }
function topUp(s: GameState, p: Person): void {
  if (s.era !== 'modern') return;
  const floor = Math.min(9e14, price(s, p.country, 1e9));
  if (p.cash < floor) pay(s, p, floor - p.cash, 'Infinity Mode', 'Infinite money top-up');
}

// ------------------------------------------------------------ editors
function setChronoAge(s: GameState, age: number): string {
  const p = player(s);
  const by = s.year - age;
  const parents = p.parents.map((id) => s.people[id]).filter((x): x is Person => !!x);
  const kids = p.children.map((id) => s.people[id]).filter((x): x is Person => !!x);
  const oldestParent = Math.max(...parents.map((x) => x.birthYear), -Infinity);
  const youngestChild = Math.min(...kids.map((x) => x.birthYear), Infinity);
  if (by < oldestParent + 12) return `Refused: you would be older than (or too close in age to) your parent ${parents.find((x) => x.birthYear === oldestParent)?.first}. The family tree must stay possible.`;
  if (by > youngestChild - 12) return `Refused: you would be too young to be ${kids.find((x) => x.birthYear === youngestChild)?.first}'s parent.`;
  const shift = p.birthYear - by;
  p.birthYear = by;
  p.bio = Math.max(0, (p.bio ?? 0));
  void shift;
  return `You are now ${age} by the calendar (born ${by}).`;
}

function resurrect(s: GameState): string {
  const p = player(s);
  if (p.alive) return 'You are alive.';
  const d = s.death;
  if (d) {
    for (const hid of d.heirs) {
      const h = s.people[hid];
      if (!h) continue;
      const back = Math.min(Math.max(0, h.cash), d.inheritance);
      h.cash -= back;
      if (h.flags.inherited) h.flags.inherited = Math.max(0, h.flags.inherited - back);
    }
  }
  p.alive = true;
  delete p.deathYear; delete p.deathCause;
  p.stats.health = Math.max(60, p.stats.health);
  p.conditions = p.conditions.filter((c) => (c.severity ?? 0) < 60);
  const li = s.lineage.findIndex((l) => l.id === p.id);
  if (li >= 0) s.lineage.splice(li, 1);
  delete s.death;
  log(s, 'Against all reason, I opened my eyes again. I was alive.', 'big');
  return 'You have been brought back to life.';
}

function randomise(s: GameState): string {
  const p = player(s);
  let x = (s.year * 7919 + s.nextId * 104729) >>> 0;
  const rnd = () => { x = (x * 1664525 + 1013904223) >>> 0; return x / 4294967296; };
  for (const k of ['happiness', 'health', 'smarts', 'looks'] as StatKey[]) p.stats[k] = Math.round(10 + rnd() * 90);
  for (const k of ['fitness', 'confidence', 'discipline'] as ExtKey[]) p.ext[k] = Math.round(rnd() * 100);
  const pool = TRAITS.map((t) => t.id);
  const picked: string[] = [];
  while (picked.length < 3) { const t = pool[Math.floor(rnd() * pool.length)]!; const opp = TRAITS.find((z) => z.id === t)?.opp; if (!picked.includes(t) && !(opp && picked.includes(opp))) picked.push(t); }
  p.traits = picked;
  p.look = { ...p.look, skin: Math.floor(rnd() * 6), hairStyle: Math.floor(rnd() * 12), hairColor: Math.floor(rnd() * 8), eyes: Math.floor(rnd() * 5), face: Math.floor(rnd() * 5), glasses: rnd() < 0.3, freckles: rnd() < 0.2 };
  return 'Your character has been randomised.';
}

function createFriend(s: GameState, age: number): string {
  const p = player(s);
  const o = makePerson(s, { birthYear: s.year - Math.round(clamp(age, 18, 100)), country: p.country, city: p.city, sig: true });
  o.flags.keep = 1;
  relate(s, p, o, 'friend', 'friend', 70, 70);
  o.rels[p.id]!.mem.push({ y: s.year, t: 'we met and hit it off straight away', w: 4 });
  return `${fullName(o)} (${ageOf(s, o)}) moved to ${p.city} and became your friend.`;
}

export interface PersonPatch {
  first?: string; last?: string; gender?: Gender;
  stats?: Partial<Record<StatKey, number>>; ext?: Partial<Record<ExtKey, number>>;
  traits?: string[]; skills?: Record<string, number>;
  look?: Partial<Person['look']>; country?: string; city?: string; alive?: boolean;
}

/** Validated edit of any person (the player or an NPC). */
export function editPerson(s: GameState, id: string, patch: PersonPatch): string {
  const o = person(s, id);
  if (!o) return 'No such person.';
  const errs: string[] = [];
  const name = (x: string | undefined) => x === undefined ? undefined : x.replace(/[<>]/g, '').trim().slice(0, 30);
  const first = name(patch.first);
  const last = name(patch.last);
  if (first !== undefined && !first) errs.push('First name cannot be empty.');
  if (last !== undefined && !last) errs.push('Surname cannot be empty.');
  if (patch.traits) {
    for (const t of patch.traits) if (!TRAITS.some((x) => x.id === t)) errs.push(`Unknown trait ${t}.`);
    for (const t of patch.traits) { const opp = TRAITS.find((x) => x.id === t)?.opp; if (opp && patch.traits.includes(opp)) errs.push(`${t} and ${opp} contradict each other.`); }
    if (patch.traits.length > 5) errs.push('At most 5 traits.');
  }
  if (patch.country && s.era === 'modern' && !COUNTRIES.some((c) => c.id === patch.country)) errs.push('Unknown country.');
  if (patch.city && !country(patch.country ?? o.country).cities.includes(patch.city)) errs.push('That city is not in that country.');
  if (patch.alive === false) errs.push('Use the normal game to end lives; Infinity Mode only resurrects.');
  if (errs.length) return errs.join(' ');
  pushUndo(s, `Edit ${fullName(o)}`);
  if (first) o.first = first;
  if (last) o.last = last;
  if (patch.gender) o.gender = patch.gender;
  for (const [k, v] of Object.entries(patch.stats ?? {})) o.stats[k as StatKey] = Math.round(clamp(Number(v)));
  for (const [k, v] of Object.entries(patch.ext ?? {})) o.ext[k as ExtKey] = Math.round(clamp(Number(v)));
  if (patch.traits) o.traits = [...patch.traits];
  for (const [k, v] of Object.entries(patch.skills ?? {})) o.skills[k] = Math.round(clamp(Number(v)));
  if (patch.look) o.look = { ...o.look, ...patch.look };
  if (patch.country) { o.country = patch.country; if (!patch.city) o.city = country(patch.country).cities[0]!; }
  if (patch.city) o.city = patch.city;
  if (patch.alive === true && !o.alive && o.id !== s.playerId) { o.alive = true; delete o.deathYear; delete o.deathCause; o.stats.health = Math.max(50, o.stats.health); log(s, `${fullName(o)} is alive again.`, 'big'); }
  mark(s, `Edited ${fullName(o)}`);
  return `${fullName(o)} updated.`;
}

const SETTABLE_KINDS: RelKind[] = ['friend', 'bestfriend', 'rival', 'partner', 'ex', 'coworker'];
export interface RelPatch { aff?: number; trust?: number; respect?: number; kind?: RelKind; theirAff?: number }

/** Validated relationship edit. Family links come from the family tree and can't be re-labelled. */
export function editRelationship(s: GameState, otherId: string, patch: RelPatch): string {
  const p = player(s);
  const o = person(s, otherId);
  if (!o) return 'No such person.';
  if (o.id === p.id) return 'That is you.';
  const mine = p.rels[o.id];
  const theirs = o.rels[p.id];
  if (patch.kind) {
    const fam = mine && FAMILY_KINDS.includes(mine.kind);
    if (fam && patch.kind !== mine!.kind) return `${o.first} is your ${mine!.kind}; family links come from the family tree and cannot be changed.`;
    if (!SETTABLE_KINDS.includes(patch.kind)) return 'That relationship type cannot be set directly.';
    if (patch.kind === 'partner') {
      if (ageOf(s, p) < 18 || ageOf(s, o) < 18) return 'Romantic relationships are only possible between adults.';
      if (p.spouseId || p.partnerId) return 'You already have a partner or spouse.';
      if (!o.alive) return 'They are no longer living.';
      if (o.spouseId) return `${o.first} is married to someone else.`;
    }
  }
  pushUndo(s, `Relationship with ${o.first}`);
  const r = mine ?? (p.rels[o.id] = mkRel(s, patch.kind ?? 'friend', 50));
  const t = theirs ?? (o.rels[p.id] = mkRel(s, patch.kind ?? 'friend', 50));
  if (patch.aff !== undefined) r.aff = Math.round(clamp(patch.aff));
  if (patch.theirAff !== undefined) t.aff = Math.round(clamp(patch.theirAff));
  if (patch.trust !== undefined) { r.trust = Math.round(clamp(patch.trust)); t.trust = Math.round(clamp(patch.trust)); }
  if (patch.respect !== undefined) { r.respect = Math.round(clamp(patch.respect)); t.respect = Math.round(clamp(patch.respect)); }
  if (patch.kind && (!mine || !FAMILY_KINDS.includes(mine.kind))) {
    r.kind = patch.kind; t.kind = patch.kind;
    if (patch.kind === 'partner') { p.partnerId = o.id; o.partnerId = p.id; }
    else if (p.partnerId === o.id) { delete p.partnerId; delete o.partnerId; }
  }
  mark(s, `Edited relationship with ${fullName(o)}`);
  return `Your relationship with ${o.first} was updated.`;
}

/** Spawn any item that can exist in this world and period (validated by the era registry). */
export function spawnItem(s: GameState, defId: string, qty: number): string {
  const d = itemDef(defId);
  const why = itemAllowed(s, d);
  if (why) return `Refused: ${why}`;
  const n = Math.max(1, Math.min(d.stack > 1 ? 999 : 20, Math.round(qty)));
  const p = player(s);
  pushUndo(s, `Spawn ${d.name}`);
  spawn(s, defId, n, p.id, 'p:' + p.id, { q: 80, prov: 'Conjured by Infinity Mode', force: false });
  mark(s, `Spawned ${n} × ${d.name}`);
  return `Spawned ${n} × ${d.name} into your inventory.`;
}
