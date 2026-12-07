import { cheatOn } from './cheatflags.js';
// Jobs: listings, applications, interviews, performance, promotions, retirement.
import { Rng, seedState, clamp } from './rng.js';
import type { GameState, Person, Job } from './types.js';
import { R, ageOf, log, stat, ext, mod, wage, relate, feel, fullName, remember, person, hasTrait, diffMul } from './core.js';
import { makeNPC, companyName } from './people.js';
import { meetsReq, reqText } from './education.js';
import { repHireMod } from './reputation.js';
import { TRACKS, track, trackExists, type Track } from '../content/careers.js';
import { country } from '../content/world.js';

export interface Listing {
  trackId: string;
  level: number;
  title: string;
  employer: string;
  salary: number;
  family: string;
  locked?: string;
  hours: number;
  partTime: boolean;
}

export function jobTitle(p: Person): string {
  if (p.fameCareer && !(p.fameCareer.kind === 'creator' && p.job)) return p.fameCareer.title;
  if (!p.job) return '';
  const tr = track(p.job.trackId);
  return tr.levels[p.job.level]?.title ?? tr.name;
}

function hashStr(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

export function experienceIn(p: Person, trackId: string): number {
  let y = p.jobs.filter((j) => j.trackId === trackId).reduce((a, j) => a + Math.max(0, j.to - j.from), 0);
  if (p.job?.trackId === trackId) y += p.job.totalYears;
  return y;
}

export function whyLocked(s: GameState, p: Person, tr: Track, level = 0): string | undefined {
  const age = ageOf(s, p);
  if (p.home.kind === 'prison') return 'You are in prison.';
  if (tr.from !== undefined && s.year < tr.from) return 'Nobody does this job yet.';
  if (tr.until !== undefined && s.year > tr.until) return 'Nobody hires for this any more.';
  const ban = professionBan(p, tr.family, tr.id);
  if (ban) return ban;
  if (age < tr.minAge) return `Minimum age ${tr.minAge}.`;
  if (!tr.partTime && age < 18) return 'Full-time jobs are available from age 18.';
  if (!meetsReq(p, tr.req)) return `Requires: ${reqText(tr.req)}.`;
  if (tr.license && !p.licenses.includes(tr.license)) return tr.license === 'driver' ? "Requires a driving licence." : `Requires a ${tr.license} licence.`;
  if (p.stats.smarts < tr.smarts) return `Requires smarts of at least ${tr.smarts}.`;
  if (p.stats.looks < tr.looks) return `Requires looks of at least ${tr.looks}.`;
  if (p.ext.fitness < tr.fitness) return `Requires fitness of at least ${tr.fitness}.`;
  if (p.job && p.job.trackId === tr.id) return 'You already work in this role.';
  if (p.fameCareer && p.fameCareer.kind !== 'creator') return 'You are pursuing a special career. Leave it first.';
  if (level > 0 && experienceIn(p, tr.id) < level * tr.promoYears) return 'Not enough experience for this level.';
  if (p.job && !track(p.job.trackId).partTime && !tr.partTime) return 'Quit your current full-time job first.';
  return undefined;
}

/** Deterministic listings for the current year (the job board does not change if you reopen it). */
export function listings(s: GameState, p: Person): Listing[] {
  const rng = new Rng(seedState(hashStr(`${s.seed}:${s.year}:${p.id}:jobs`)));
  const out: Listing[] = [];
  for (const tr of TRACKS) {
    if (!trackExists(tr, s.year)) continue; // the board only shows jobs that exist this year
    const exp = experienceIn(p, tr.id);
    const level = Math.max(0, Math.min(tr.levels.length - 2, Math.floor(exp / Math.max(1, tr.promoYears + 1))));
    const lv = tr.levels[level]!;
    const locked = whyLocked(s, p, tr, level);
    out.push({
      trackId: tr.id, level, title: lv.title, family: tr.family,
      employer: tr.family === 'military' ? `${country(p.country).name} Armed Forces` : tr.family === 'safety' && tr.id === 'police' ? `${p.city} Police Service` : `${rng.pick(['', '', 'The '])}${companyNameFrom(rng)}`,
      salary: wage(s, p.country, lv.salary * rng.float(0.92, 1.1)), hours: tr.hours, partTime: tr.partTime,
      ...(locked ? { locked } : {}),
    });
  }
  return out;
}
function companyNameFrom(rng: Rng): string {
  const A = ['Apex', 'Bright', 'Cedar', 'Delta', 'Ember', 'Falcon', 'Granite', 'Harbor', 'Horizon', 'Juniper', 'Keystone', 'Meridian', 'Nimbus', 'Orbit', 'Summit', 'Vista', 'Willow', 'Zenith', 'Copper', 'Beacon'];
  const B = ['Group', 'Holdings', 'Labs', 'Works', 'Systems', 'Solutions', 'Industries', 'Health', 'Foods', 'Media', 'Partners', 'Services', 'Trust', 'Co-op'];
  return `${rng.pick(A)} ${rng.pick(B)}`;
}

/** Probability of being hired. interview: optional minigame score 0-1. */
export function hireChance(s: GameState, p: Person, tr: Track, level: number, interview?: number): number {
  let c = 0.45;
  c += (p.stats.smarts - Math.max(40, tr.smarts)) / 150;
  c += (p.stats.looks - 50) / 300;
  c += (p.ext.confidence - 50) / 250;
  c += Math.min(0.2, experienceIn(p, tr.id) * 0.03);
  if (p.justice.record.length) c -= 0.12 * Math.min(3, p.justice.record.length);
  if (p.id === s.playerId) c += repHireMod(s, p); // employers look you up
  if (tr.partTime) c += 0.25;
  c -= level * 0.05;
  if (p.ext.fame > 50) c += 0.05;
  if (interview !== undefined) c += (interview - 0.5) * 0.5;
  if (s.econ.phase === 'recession') c -= 0.12;
  if (s.econ.phase === 'boom') c += 0.06;
  return clamp(c, 0.04, 0.96);
}

export function applyForJob(s: GameState, p: Person, trackId: string, interview?: number): { ok: boolean; text: string } {
  const list = listings(s, p);
  const L = list.find((l) => l.trackId === trackId);
  if (!L) return { ok: false, text: 'That position does not exist.' };
  if (L.locked) return { ok: false, text: L.locked };
  const key = 'apply:' + trackId;
  if ((s.yearUse[key] ?? 0) >= 1) return { ok: false, text: `${L.employer} already reviewed your application this year.` };
  s.yearUse[key] = 1;
  const tr = track(trackId);
  const rng = R(s);
  if (!(p.id === s.playerId && cheatOn(s, 'alwaysHired')) && !rng.chance(hireChance(s, p, tr, L.level, interview))) {
    return { ok: false, text: `${L.employer} decided not to hire me as a ${L.title}.` };
  }
  hire(s, p, tr, L.level, L.employer, L.salary);
  return { ok: true, text: `I was hired as a ${L.title} at ${L.employer}!` };
}

export function hire(s: GameState, p: Person, tr: Track, level: number, employer: string, salary: number): void {
  if (p.job && !track(p.job.trackId).partTime && tr.partTime) {
    // keep full-time job; part-time jobs only replace part-time jobs
  }
  if (p.job) endJob(s, p, 'Changed jobs');
  const job: Job = { trackId: tr.id, level, salary, perf: 55, years: 0, totalYears: experienceIn(p, tr.id), employer, started: s.year, hours: tr.hours };
  p.job = job;
  if (p.id === s.playerId) {
    const rng = R(s);
    const boss = makeNPC(s, { minAge: 30, maxAge: 60, country: p.country, city: p.city });
    relate(s, p, boss, 'boss', 'coworker', rng.int(40, 60), rng.int(40, 60));
    job.bossId = boss.id;
    if (!tr.partTime || rng.chance(0.6)) {
      for (let i = 0; i < (tr.partTime ? 1 : 2); i++) {
        const cw = makeNPC(s, { minAge: Math.max(16, ageOf(s, p) - 8), maxAge: ageOf(s, p) + 15, country: p.country, city: p.city });
        relate(s, p, cw, 'coworker', 'coworker', rng.int(35, 60), rng.int(35, 60));
      }
    }
    p.flags.jobsHeld = (p.flags.jobsHeld ?? 0) + 1;
  }
}

export function endJob(s: GameState, p: Person, reason: string): void {
  const j = p.job;
  if (!j) return;
  const tr = track(j.trackId);
  p.jobs.push({ title: tr.levels[j.level]?.title ?? tr.name, employer: j.employer, trackId: j.trackId, level: j.level, from: s.year - j.years, to: s.year, reason });
  if (p.id === s.playerId) {
    for (const [id, r] of Object.entries(p.rels)) {
      if (r.kind === 'boss' || (r.kind === 'coworker' && r.aff < 70)) {
        delete p.rels[id];
        const o = person(s, id);
        if (o) delete o.rels[p.id];
      } else if (r.kind === 'coworker') r.kind = 'friend';
    }
  }
  p.job = undefined;
}

export function quitJob(s: GameState, p: Person): string {
  if (!p.job) return 'You do not have a job.';
  const title = jobTitle(p);
  const emp = p.job.employer;
  endJob(s, p, 'Resigned');
  stat(p, 'happiness', 3);
  return `I resigned from my position as ${title} at ${emp}.`;
}

export function retire(s: GameState, p: Person): string {
  const age = ageOf(s, p);
  const c = country(p.country);
  if (!p.job) return 'You do not have a job to retire from.';
  if (age < c.retireAge - 10) return `You can retire from age ${c.retireAge - 10}.`;
  const tr = track(p.job.trackId);
  const yearsWorked = p.jobs.reduce((a, j) => a + (j.to - j.from), 0) + p.job.years;
  const early = age < c.retireAge;
  const pension = Math.round(p.job.salary * Math.min(0.6, yearsWorked * 0.015) * (early ? 0.7 : 1));
  const title = jobTitle(p);
  endJob(s, p, 'Retired');
  p.flags.pension = Math.max(p.flags.pension ?? 0, pension);
  p.flags.retired = 1;
  stat(p, 'happiness', 10);
  ext(p, 'stress', -25);
  return `I retired as ${title}${tr.partTime ? '' : ` after ${yearsWorked} years of work`}. My workplace pension will pay out every year.`;
}

export function workHarder(s: GameState, p: Person, factor: number): string {
  const j = p.job;
  if (!j) return 'You are not employed.';
  const rng = R(s);
  const gain = Math.round((5 + rng.int(0, 6) + mod(p, 'career') * 6) * factor);
  j.perf = Math.round(clamp(j.perf + gain));
  ext(p, 'stress', 3);
  if (gain <= 1) return 'I tried to work harder but I was running on fumes.';
  return rng.pick([`I stayed late every night this month. My manager noticed.`, `I took on extra responsibilities at work.`, `I volunteered for the toughest project on the team.`, `I put my head down and worked harder than ever.`]);
}

export function askRaise(s: GameState, p: Person, negotiation?: number): string {
  const j = p.job;
  if (!j) return 'You are not employed.';
  if ((s.yearUse['raise'] ?? 0) > 0) return 'You already asked for a raise this year.';
  s.yearUse['raise'] = 1;
  const rng = R(s);
  const boss = person(s, j.bossId);
  const bossAff = boss?.rels[p.id]?.aff ?? 50;
  const chance = clamp((j.perf - 45) / 80 + (bossAff - 50) / 200 + (p.ext.confidence - 50) / 300 + (negotiation !== undefined ? (negotiation - 0.5) * 0.4 : 0), 0.03, 0.9);
  if (rng.chance(chance)) {
    const pct = negotiation !== undefined ? 0.02 + negotiation * 0.13 : rng.float(0.03, 0.12);
    j.salary = Math.round(j.salary * (1 + pct));
    if (boss) feel(s, boss, p, -2);
    return `My boss agreed to a ${(pct * 100).toFixed(0)}% raise!`;
  }
  if (boss) feel(s, boss, p, -6, -3, 0, { t: 'asked for a raise they had not earned', w: -3 });
  j.perf = Math.round(clamp(j.perf - 3));
  return 'My boss turned down my request for a raise.';
}

export function askPromotion(s: GameState, p: Person): string {
  const j = p.job;
  if (!j) return 'You are not employed.';
  const tr = track(j.trackId);
  if (j.level >= tr.levels.length - 1) return 'You are already at the top of this career ladder.';
  if ((s.yearUse['promo'] ?? 0) > 0) return 'You already asked for a promotion this year.';
  s.yearUse['promo'] = 1;
  const rng = R(s);
  const ready = j.years >= Math.max(1, tr.promoYears - 1);
  const boss = person(s, j.bossId);
  const bossAff = boss?.rels[p.id]?.aff ?? 50;
  const chance = ready ? clamp((j.perf - 55) / 50 + (bossAff - 50) / 250, 0.02, 0.8) : 0.03;
  if (rng.chance(chance)) {
    promote(s, p);
    return `I was promoted to ${jobTitle(p)}!`;
  }
  if (boss) feel(s, boss, p, -4);
  return ready ? 'I was passed over for promotion this time.' : `My boss said I need more experience first (typically ${tr.promoYears} years in role).`;
}

export function promote(s: GameState, p: Person): void {
  const j = p.job;
  if (!j) return;
  const tr = track(j.trackId);
  if (j.level >= tr.levels.length - 1) return;
  j.level += 1;
  j.years = 0;
  j.perf = Math.round(clamp(j.perf - 15, 35));
  const newBase = wage(s, p.country, tr.levels[j.level]!.salary);
  j.salary = Math.max(Math.round(j.salary * 1.08), newBase);
  if (p.id === s.playerId) {
    p.flags.promotions = (p.flags.promotions ?? 0) + 1;
    stat(p, 'happiness', 8);
    ext(p, 'confidence', 4);
  }
}

/** Returns gross yearly salary earned. */
export function jobTick(s: GameState, p: Person): number {
  const j = p.job;
  if (!j) return 0;
  const rng = R(s);
  const tr = track(j.trackId);
  const isPlayer = p.id === s.playerId;
  const effort = isPlayer ? (s.yearUse['work'] ?? 0) : rng.int(0, 2);
  const target = 40 + p.stats.smarts * 0.15 + p.ext.discipline * 0.15 + mod(p, 'career') * 15 + effort * 6 - p.ext.stress * 0.15 - (p.conditions.length ? 6 : 0);
  j.perf = Math.round(clamp(j.perf + (target - j.perf) * 0.3 + rng.normal(0, 6)));
  j.years += 1;
  j.totalYears += 1;
  ext(p, 'stress', (tr.stress - 4) * (isPlayer ? 1 : 0.5) + (j.hours > 50 ? 3 : 0));
  // annual cost-of-living raise
  j.salary = Math.round(j.salary * (1 + Math.max(0, s.econ.inflation) * 0.9 + (j.perf > 70 ? 0.01 : 0)));
  const earned = j.salary;
  if (!isPlayer) {
    if (j.perf > 70 && j.years >= tr.promoYears && rng.chance(0.3)) promote(s, p);
    if (!(p.id === s.playerId && cheatOn(s, 'noFiring')) && rng.chance(0.03)) endJob(s, p, 'Laid off');
    return earned;
  }
  // automatic promotion
  if (j.perf >= 78 && j.years >= tr.promoYears && j.level < tr.levels.length - 1 && rng.chance(0.4)) {
    promote(s, p);
    log(s, `My hard work paid off — I was promoted to ${jobTitle(p)}!`, 'big');
  } else if (j.perf < 18 * diffMul(s, p, 0.7, 1.35) && !(p.id === s.playerId && cheatOn(s, 'noFiring')) && rng.chance(0.5)) {
    const t = jobTitle(p);
    endJob(s, p, 'Fired');
    p.flags.fired = (p.flags.fired ?? 0) + 1;
    stat(p, 'happiness', -12);
    log(s, `I was fired from my job as ${t} for poor performance.`, 'bad');
  } else if (s.econ.phase === 'recession' && !tr.partTime && !(p.id === s.playerId && cheatOn(s, 'noFiring')) && rng.chance(0.06 * diffMul(s, p, 0.6, 1.5))) {
    const t = jobTitle(p);
    endJob(s, p, 'Made redundant');
    stat(p, 'happiness', -10);
    log(s, `The recession hit my employer hard and I was made redundant from my role as ${t}.`, 'bad');
  } else if (j.perf > 85 && rng.chance(0.25)) {
    const bonus = Math.round(j.salary * rng.float(0.03, 0.15));
    p.flags.bonus = (p.flags.bonus ?? 0) + bonus;
    log(s, `I earned a performance bonus at work.`, 'good');
  }
  // relationships at work drift
  for (const [id, r] of Object.entries(p.rels)) {
    if (r.kind !== 'coworker' && r.kind !== 'boss') continue;
    const o = person(s, id);
    if (!o) continue;
    const back = o.rels[p.id];
    if (back && hasTrait(o, 'jealous') && j.perf > 75 && rng.chance(0.2)) {
      back.aff = Math.round(clamp(back.aff - 6));
      remember(s, o, p.id, 'felt overshadowed at work', -3);
    }
  }
  return earned;
}

export function coworkerName(s: GameState, id: string): string {
  const o = person(s, id);
  return o ? fullName(o) : 'a coworker';
}

export { companyName };

/** Case work for investigative jobs, scored by the whodunnit mini-game. */
export function investigateCase(s: GameState, p: Person, score: number): string {
  const j = p.job;
  if (!j) return 'You are not employed.';
  if ((s.yearUse['case'] ?? 0) >= 2) return 'You have closed enough cases this year.';
  s.yearUse['case'] = (s.yearUse['case'] ?? 0) + 1;
  j.perf = Math.round(clamp(j.perf + (score >= 1 ? 10 : -4)));
  if (score >= 1) { p.flags.casesSolved = (p.flags.casesSolved ?? 0) + 1; return 'I solved the case. My superiors were impressed.'; }
  return 'I pointed the finger at the wrong person. The case went cold.';
}

/** Banned from a profession because of what happened at work? */
export function professionBan(p: Person, family: string, trackId: string): string | undefined {
  if (family === 'health' && p.flags.struckOff !== undefined) return 'You were struck off the medical register.';
  if (['lawyer', 'defender', 'prosecutor', 'judge', 'paralegal'].includes(trackId) && p.flags.disbarred !== undefined) return 'You were disbarred.';
  if (['police', 'detective', 'corrections'].includes(trackId) && p.flags.policeBanned !== undefined) return 'You were dismissed from the police for misconduct.';
  return undefined;
}
