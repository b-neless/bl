// Schooling, further and higher education.
import { clamp } from './rng.js';
import type { GameState, Person, Enrollment, Degree } from './types.js';
import { R, ageOf, log, stat, ext, mod, price, pay, relate, newId, person, player } from './core.js';
import { makeNPC } from './people.js';
import { country, SCHOOL_PREFIX, UNI_NAMES } from '../content/world.js';
import { MAJOR_BY_ID, TRADE_PROGRAMMES, GRAD_SCHOOLS, DEGREE_RANK, DEGREE_LABEL } from '../content/education.js';

export function gradeLabel(perf: number): string {
  if (perf >= 90) return 'A*';
  if (perf >= 80) return 'A';
  if (perf >= 68) return 'B';
  if (perf >= 55) return 'C';
  if (perf >= 42) return 'D';
  if (perf >= 30) return 'E';
  return 'F';
}

export function gpaFromPerf(perf: number): number {
  return Math.round(clamp(perf / 100 * 4.0 + 0.2, 0, 4) * 100);
}

export function enrollmentName(e: Enrollment): string {
  if (e.kind === 'primary') return 'Primary School';
  if (e.kind === 'secondary') return 'Secondary School';
  if (e.kind === 'trade' || e.kind === 'community') return (TRADE_PROGRAMMES.find((t) => t.id === e.major)?.name ?? 'College Programme');
  if (e.kind === 'grad') {
    const g = GRAD_SCHOOLS.find((x) => x.id === e.degree);
    const mj = e.major ? MAJOR_BY_ID[e.major]?.name : undefined;
    return (g?.name ?? 'Graduate School') + (mj && (e.degree === 'master' || e.degree === 'phd') ? ` — ${mj}` : '');
  }
  return `University — ${MAJOR_BY_ID[e.major ?? '']?.name ?? 'Undeclared'}`;
}

export function highestDegree(p: Person): Degree | undefined {
  let best: Degree | undefined;
  for (const d of p.edu.degrees) if (!best || (DEGREE_RANK[d.kind] ?? 0) > (DEGREE_RANK[best.kind] ?? 0)) best = d;
  return best;
}

export function degreeText(d: Degree): string {
  const mj = d.major ? (MAJOR_BY_ID[d.major]?.name ?? TRADE_PROGRAMMES.find((t) => t.id === d.major)?.name) : undefined;
  return (DEGREE_LABEL[d.kind] ?? d.kind) + (mj ? ` in ${mj}` : '');
}

/** Does this person satisfy a requirement string such as "bachelor:cs,math|vocational:coding"? */
export function meetsReq(p: Person, req: string): boolean {
  return req.split('|').some((alt) => meetsOne(p, alt.trim()));
}
function meetsOne(p: Person, alt: string): boolean {
  const [kind, majorsStr] = alt.split(':') as [string, string | undefined];
  if (kind === 'none') return true;
  const majors = majorsStr ? majorsStr.split(',') : undefined;
  const degs = p.edu.degrees;
  if (kind === 'secondary') return degs.some((d) => (DEGREE_RANK[d.kind] ?? 0) >= 2);
  if (kind === 'bachelor') {
    return degs.some((d) => (d.kind === 'bachelor' || d.kind === 'master' || d.kind === 'phd') && (!majors || (d.major && majors.includes(d.major))))
      || (!majors && degs.some((d) => (DEGREE_RANK[d.kind] ?? 0) >= 4));
  }
  if (kind === 'master') return degs.some((d) => (d.kind === 'master' || d.kind === 'phd') && (!majors || (d.major && majors.includes(d.major))));
  if (kind === 'phd') return degs.some((d) => d.kind === 'phd' && (!majors || (d.major && majors.includes(d.major))));
  if (kind === 'vocational' || kind === 'associate') return degs.some((d) => (d.kind === 'vocational' || d.kind === 'associate') && (!majors || (d.major && majors.includes(d.major))));
  return degs.some((d) => d.kind === kind);
}

export function reqText(req: string): string {
  return req.split('|').map((alt) => {
    const [kind, mj] = alt.split(':') as [string, string | undefined];
    if (kind === 'none') return 'No formal qualifications';
    const label = DEGREE_LABEL[kind] ?? kind;
    if (!mj) return label;
    const names = mj.split(',').map((m) => MAJOR_BY_ID[m]?.name ?? TRADE_PROGRAMMES.find((t) => t.id === m)?.name ?? m);
    return `${label} (${names.join(' / ')})`;
  }).join(' — or — ');
}

function schoolName(s: GameState, p: Person, kind: string): string {
  const rng = R(s);
  if (kind === 'university' || kind === 'grad') return `${rng.pick(UNI_NAMES)} University`;
  if (kind === 'trade' || kind === 'community') return `${p.city} ${rng.pick(['Technical College', 'College of Further Education', 'Community College', 'Institute'])}`;
  return `${rng.pick(SCHOOL_PREFIX)} ${p.city.split(' ')[0]} ${kind === 'primary' ? 'Primary School' : rng.pick(['High School', 'Academy', 'Secondary School'])}`;
}

function addClassmates(s: GameState, p: Person, n: number): void {
  const rng = R(s);
  const age = ageOf(s, p);
  for (let i = 0; i < n; i++) {
    const c = makeNPC(s, { minAge: Math.max(4, age - 1), maxAge: age + (age >= 18 ? 4 : 0), country: p.country, city: p.city });
    relate(s, p, c, 'classmate', 'classmate', rng.int(30, 60), rng.int(30, 60));
  }
}

export function startSchool(s: GameState, p: Person, kind: 'primary' | 'secondary'): void {
  const prev = p.edu.current?.perf;
  p.edu.current = {
    kind, school: schoolName(s, p, kind), done: 0, length: kind === 'primary' ? 6 : 7,
    perf: Math.round(clamp(prev ?? (p.stats.smarts * 0.6 + 20))), loan: 0, scholarship: false, clubs: [], partTime: false,
  };
  if (p.id === s.playerId) {
    addClassmates(s, p, kind === 'primary' ? 3 : 4);
    log(s, `I started at ${p.edu.current.school}.`, 'neutral');
  }
}

/** Yearly school progression. Called for the player and for significant NPC children. */
export function educationTick(s: GameState, p: Person): void {
  const age = ageOf(s, p);
  const isPlayer = p.id === s.playerId;
  if (p.home.kind === 'prison') return;
  if (!p.edu.current) {
    if (age === 5 && !p.edu.degrees.length) startSchool(s, p, 'primary');
    else if (age === 11 && p.edu.degrees.some((d) => d.kind === 'primary') && !p.edu.droppedOut && !p.edu.degrees.some((d) => d.kind === 'secondary')) startSchool(s, p, 'secondary');
    return;
  }
  const e = p.edu.current;
  const rng = R(s);
  const major = e.major ? MAJOR_BY_ID[e.major] : undefined;
  const difficulty = major?.difficulty ?? (e.kind === 'grad' ? 4 : 3);
  const target = p.stats.smarts * 0.55 + p.ext.discipline * 0.3 + 18 - difficulty * 3 + mod(p, 'study') * 20 - p.ext.stress * 0.1;
  e.perf = Math.round(clamp(e.perf + (target - e.perf) * 0.35 + rng.normal(0, 5)));
  if (p.job && !e.partTime && e.kind !== 'primary' && e.kind !== 'secondary') e.perf = Math.round(clamp(e.perf - 6));
  e.done += 1;
  // tuition for paid programmes
  if (e.kind === 'university' || e.kind === 'grad' || e.kind === 'trade' || e.kind === 'community') {
    stat(p, 'smarts', rng.int(1, 3));
  } else {
    stat(p, 'smarts', rng.int(0, 2));
  }
  if (e.done >= e.length) graduate(s, p);
  else if (isPlayer && e.perf < 20 && e.kind !== 'primary' && rng.chance(0.25)) {
    if (e.kind === 'secondary') {
      log(s, `My grades were so poor that I had to repeat the year at ${e.school}.`, 'bad');
      e.done -= 1;
      stat(p, 'happiness', -8);
    } else {
      log(s, `I was dismissed from ${enrollmentName(e)} for poor academic performance.`, 'bad');
      p.edu.current = undefined;
      stat(p, 'happiness', -12);
    }
  }
}

export function graduate(s: GameState, p: Person): void {
  const e = p.edu.current;
  if (!e) return;
  const isPlayer = p.id === s.playerId;
  const kind = e.kind === 'primary' ? 'primary' : e.kind === 'secondary' ? 'secondary' : e.kind === 'university' ? 'bachelor' : (e.degree ?? 'vocational');
  const honors = e.perf >= 85;
  p.edu.degrees.push({ kind, ...(e.major ? { major: e.major } : {}), school: e.school, year: s.year, gpa: gpaFromPerf(e.perf), honors });
  p.edu.current = undefined;
  if (isPlayer) {
    const d = p.edu.degrees[p.edu.degrees.length - 1]!;
    log(s, `I graduated from ${e.school} with ${kind === 'primary' || kind === 'secondary' ? `final grade ${gradeLabel(e.perf)}` : `a ${degreeText(d)}`}${honors ? ' — with honours!' : '.'}`, kind === 'primary' ? 'good' : 'big');
    stat(p, 'happiness', 6);
    if (kind !== 'primary') p.flags.graduations = (p.flags.graduations ?? 0) + 1;
    // drop classmates who never became friends
    for (const [id, r] of Object.entries(p.rels)) {
      if (r.kind === 'classmate' && r.aff < 75) dropRel(s, p, id);
      else if (r.kind === 'classmate') r.kind = 'friend';
    }
    if (kind === 'primary') startSchool(s, p, 'secondary');
  } else if (kind === 'primary') startSchool(s, p, 'secondary');
}

export function dropRel(s: GameState, p: Person, otherId: string): void {
  delete p.rels[otherId];
  const o = person(s, otherId);
  if (o) delete o.rels[p.id];
}

// ------------------------------------------------------------ enrolment options
export interface EnrolOption { id: string; label: string; detail: string; locked?: string; cost: number; years: number }

export function tuitionCost(s: GameState, p: Person, usdYearly: number, kind: string): number {
  const c = country(p.country);
  const factor = kind === 'university' ? c.tuition / 26000 : kind === 'grad' ? Math.max(0.05, c.tuition / 26000) : 1;
  return price(s, p.country, usdYearly * factor * (c.price > 0 ? 1 / c.price : 1));
}

export function universityOptions(s: GameState, p: Person): EnrolOption[] {
  const age = ageOf(s, p);
  const hasSec = p.edu.degrees.some((d) => d.kind === 'secondary');
  const sec = p.edu.degrees.find((d) => d.kind === 'secondary');
  const lock = p.edu.current ? 'You are already enrolled somewhere.' : !hasSec ? 'Requires a secondary school diploma.' : age < 17 ? 'Too young.' : p.home.kind === 'prison' ? 'Not available in prison.' : undefined;
  const yearly = tuitionCost(s, p, 26000, 'university');
  return Object.values(MAJOR_BY_ID).map((m) => {
    const need = 30 + m.difficulty * 7;
    const ok = (sec ? sec.gpa / 4 : 0) + p.stats.smarts * 0.5 >= need;
    return {
      id: 'uni:' + m.id, label: m.name, detail: `${m.field.toUpperCase()} · difficulty ${'★'.repeat(m.difficulty)}`, cost: yearly, years: 4,
      ...(lock ? { locked: lock } : !ok ? { locked: `Grades/smarts too low for ${m.name} (needs a stronger academic record).` } : {}),
    };
  });
}

export function tradeOptions(s: GameState, p: Person): EnrolOption[] {
  const age = ageOf(s, p);
  const lock = p.edu.current ? 'You are already enrolled somewhere.' : age < 16 ? 'Available from age 16.' : p.home.kind === 'prison' ? 'Not available in prison.' : undefined;
  return TRADE_PROGRAMMES.map((t) => ({
    id: 'trade:' + t.id, label: t.name, detail: `${t.kind === 'associate' ? 'Associate degree' : 'Vocational certificate'} · ${t.years} yr`, cost: price(s, p.country, t.cost), years: t.years,
    ...(lock ? { locked: lock } : t.kind === 'associate' && !p.edu.degrees.some((d) => d.kind === 'secondary') ? { locked: 'Requires a secondary school diploma.' } : {}),
  }));
}

export function gradOptions(s: GameState, p: Person): EnrolOption[] {
  const bach = p.edu.degrees.filter((d) => d.kind === 'bachelor');
  const best = bach.reduce((a, d) => Math.max(a, d.gpa), 0);
  const out: EnrolOption[] = [];
  for (const g of GRAD_SCHOOLS) {
    const majors = g.id === 'master' || g.id === 'phd' ? [...new Set(bach.map((d) => d.major ?? ''))].filter(Boolean) : [''];
    for (const mj of majors.length ? majors : ['']) {
      let locked: string | undefined;
      if (p.edu.current) locked = 'You are already enrolled somewhere.';
      else if (!bach.length) locked = "Requires a bachelor's degree.";
      else if (g.needMajors && !bach.some((d) => d.major && g.needMajors!.includes(d.major))) locked = `Requires a relevant bachelor's degree (${g.needMajors.map((x) => MAJOR_BY_ID[x]?.name).join(', ')}).`;
      else if (g.id === 'phd' && !p.edu.degrees.some((d) => d.kind === 'master' && d.major === mj) && best < 340) locked = "Requires a master's in this subject or a first-class bachelor's (GPA 3.4+).";
      else if (best / 4 < g.minPerf || p.stats.smarts < g.minSmarts) locked = `Your academic record is not strong enough (needs GPA ≈ ${(g.minPerf / 25).toFixed(1)} and smarts ${g.minSmarts}).`;
      if (p.home.kind === 'prison') locked = 'Not available in prison.';
      out.push({
        id: `grad:${g.id}:${mj}`, label: g.name + (mj ? ` — ${MAJOR_BY_ID[mj]?.name}` : ''), detail: `${g.years} yr`,
        cost: tuitionCost(s, p, g.cost, 'grad'), years: g.years, ...(locked ? { locked } : {}),
      });
    }
  }
  return out;
}

/** Enrol the player. payment: 'parents' | 'loan' | 'cash' | 'scholarship' */
export function enroll(s: GameState, p: Person, optId: string, payment: string): string {
  const all = [...universityOptions(s, p), ...tradeOptions(s, p), ...gradOptions(s, p)];
  const opt = all.find((o) => o.id === optId);
  if (!opt) return 'That programme does not exist.';
  if (opt.locked) return opt.locked;
  const rng = R(s);
  const [kind, a, b] = optId.split(':') as [string, string, string | undefined];
  const total = opt.cost * opt.years;
  let scholarship = false;
  let loan = 0;
  if (payment === 'scholarship') {
    const best = Math.max(...p.edu.degrees.map((d) => d.gpa), 0);
    const chance = clamp((best - 300) / 100 * 0.6 + (p.stats.smarts - 60) / 100, 0.02, 0.8);
    if (!rng.chance(chance)) return 'Your scholarship application was rejected. Try another way to pay.';
    scholarship = true;
  } else if (payment === 'parents') {
    const parents = p.parents.map((id) => s.people[id]).filter((x): x is Person => !!x && x.alive);
    const payer = parents.find((x) => x.cash >= total && (x.rels[p.id]?.aff ?? 0) >= 45);
    if (!payer) return 'Your parents cannot (or will not) pay for this.';
    payer.cash -= total;
    log(s, `My ${payer.gender === 'female' ? 'mother' : payer.gender === 'male' ? 'father' : 'parent'} agreed to pay my tuition.`, 'good');
  } else if (payment === 'cash') {
    if (p.cash < total) return 'You cannot afford to pay the full tuition up front.';
    pay(s, p, -total, 'Education', `Tuition: ${opt.label}`);
  } else {
    loan = total;
  }
  const enr: Enrollment = {
    kind: kind === 'uni' ? 'university' : kind === 'trade' ? 'trade' : 'grad',
    ...(kind === 'grad' ? { degree: a } : kind === 'trade' ? { degree: TRADE_PROGRAMMES.find((t) => t.id === a)?.kind ?? 'vocational' } : { degree: 'bachelor' }),
    ...(kind === 'uni' ? { major: a } : kind === 'trade' ? { major: a } : b ? { major: b } : {}),
    school: schoolName(s, p, kind === 'uni' ? 'university' : kind === 'trade' ? 'trade' : 'grad'),
    done: 0, length: opt.years, perf: Math.round(clamp(p.stats.smarts * 0.6 + 15)), loan, scholarship, clubs: [], partTime: false,
  };
  p.edu.current = enr;
  if (loan > 0) {
    p.loans.push({ id: newId(s, 'l'), kind: 'student', desc: `Student loan — ${opt.label}`, balance: loan, rate: 0.045, payment: Math.max(1, Math.round(loan / 15)) });
  }
  if (p.id === s.playerId) addClassmates(s, p, 3);
  return `I enrolled at ${enr.school} to study ${opt.label}${scholarship ? ' on a full scholarship' : loan ? ' with a student loan' : ''}.`;
}

export function dropOut(s: GameState, p: Person): string {
  const e = p.edu.current;
  if (!e) return 'You are not enrolled anywhere.';
  const age = ageOf(s, p);
  if ((e.kind === 'primary' || e.kind === 'secondary') && age < 16) return 'You are too young to leave school.';
  p.edu.current = undefined;
  if (e.kind === 'secondary') p.edu.droppedOut = true;
  stat(p, 'happiness', -3);
  for (const pid of p.parents) {
    const par = s.people[pid];
    if (par?.alive && p.id === s.playerId) {
      const r = par.rels[p.id];
      if (r) { r.aff = Math.round(clamp(r.aff - 12)); r.respect = Math.round(clamp(r.respect - 10)); r.mem.push({ y: s.year, t: 'dropped out of school', w: -10 }); }
    }
  }
  return `I dropped out of ${e.school}.`;
}

export function studyHarder(s: GameState, p: Person, factor: number): string {
  const e = p.edu.current;
  if (!e) return 'You are not in school.';
  const rng = R(s);
  const gain = Math.round((4 + rng.int(0, 5) + mod(p, 'study') * 5) * factor);
  e.perf = Math.round(clamp(e.perf + gain));
  ext(p, 'discipline', factor > 0.5 ? 1 : 0);
  ext(p, 'stress', 2);
  stat(p, 'smarts', factor >= 0.6 && rng.chance(0.5) ? 1 : 0);
  return gain > 0 ? `I studied harder. My grades improved (now ${gradeLabel(e.perf)}).` : 'I tried to study, but my mind kept wandering.';
}

export function playerEdu(s: GameState): Enrollment | undefined {
  return player(s).edu.current;
}

export function ensureSchoolForChild(s: GameState, p: Person): void {
  const age = ageOf(s, p);
  if (age >= 5 && age <= 17 && !p.edu.current && !p.edu.droppedOut) {
    if (!p.edu.degrees.some((d) => d.kind === 'primary')) {
      if (age <= 10) { startSchool(s, p, 'primary'); p.edu.current!.done = age - 5; }
      else p.edu.degrees.push({ kind: 'primary', school: 'Local Primary School', year: s.year - (age - 11), gpa: 300, honors: false });
    }
    if (age >= 11 && !p.edu.degrees.some((d) => d.kind === 'secondary') && !p.edu.current) {
      startSchool(s, p, 'secondary');
      p.edu.current!.done = age - 11;
    }
  }
}
