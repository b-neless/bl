// Person generation: genetics, families, NPCs.
import { clamp } from './rng.js';
import type { GameState, Person, Gender, Appearance, Job } from './types.js';
import { R, newId, relate, wage, ageOf, price } from './core.js';
import { country, NAME_POOLS, COMPANY_WORDS_A, COMPANY_WORDS_B } from '../content/world.js';
import type { Country } from '../content/world.js';
import { TRAITS, TRAIT_BY_ID } from '../content/catalog.js';
import { TRACKS, track, trackExists } from '../content/careers.js';

export interface PersonOpts {
  first?: string;
  last?: string;
  gender?: Gender;
  birthYear: number;
  country: string;
  city?: string;
  parents?: Person[];
  wealthClass?: number;
  sig?: boolean;
  traits?: string[];
}

export function pickName(s: GameState, countryId: string, gender: Gender): string {
  const pool = NAME_POOLS[country(countryId).pool] ?? NAME_POOLS.anglo!;
  const rng = R(s);
  if (gender === 'nonbinary') return rng.pick(rng.chance(0.5) ? pool.m : pool.f);
  return rng.pick(gender === 'male' ? pool.m : pool.f);
}
/** a child is not given the name of a parent or of a living brother or sister */
export function takenNames(s: GameState, parents: readonly Person[]): Set<string> {
  const taken = new Set<string>();
  for (const par of parents) { taken.add(par.first); for (const cid of par.children) { const c = s.people[cid]; if (c?.alive) taken.add(c.first); } }
  return taken;
}
function babyName(s: GameState, countryId: string, gender: Gender, parents: readonly Person[]): string {
  let n = pickName(s, countryId, gender);
  if (!parents.length) return n;
  const taken = takenNames(s, parents);
  for (let i = 0; i < 8 && taken.has(n); i++) n = pickName(s, countryId, gender);
  return n;
}
export function pickSurname(s: GameState, countryId: string): string {
  const pool = NAME_POOLS[country(countryId).pool] ?? NAME_POOLS.anglo!;
  return R(s).pick(pool.last);
}

export function randomTraits(s: GameState, n: number, inherit: string[] = []): string[] {
  const rng = R(s);
  const out: string[] = [];
  for (const t of inherit) if (out.length < n && rng.chance(0.35) && !out.includes(t)) out.push(t);
  let guard = 0;
  while (out.length < n && guard++ < 100) {
    const t = rng.pick(TRAITS);
    if (out.includes(t.id)) continue;
    if (t.opp && out.includes(t.opp)) continue;
    if (out.some((o) => TRAIT_BY_ID[o]?.opp === t.id)) continue;
    out.push(t.id);
  }
  return out;
}

function appearance(s: GameState, parents: Person[], where?: Country['look']): Appearance {
  const rng = R(s);
  const fromParent = <K extends keyof Appearance>(k: K, fallback: () => Appearance[K]): Appearance[K] => {
    if (parents.length && rng.chance(0.85)) {
      const v = rng.pick(parents).look[k];
      // dyed or greyed hair is not inherited
      if (k === 'hairColor' && (v as number) > 4) return fallback();
      return v;
    }
    return fallback();
  };
  let skin = where ? rng.int(where.skin[0], where.skin[1]) : rng.int(0, 7);
  if (parents.length === 2) {
    const a = parents[0]!.look.skin, b = parents[1]!.look.skin;
    skin = Math.round(clamp((a + b) / 2 + rng.float(-0.6, 0.6), 0, 7));
  } else if (parents.length === 1) skin = parents[0]!.look.skin;
  return {
    skin,
    hairStyle: rng.int(0, 7),
    hairColor: fromParent('hairColor', () => where ? rng.int(where.hair[0], where.hair[1]) : rng.int(0, 4)),
    eyes: fromParent('eyes', () => where ? rng.pick(where.eyes) : rng.int(0, 4)),
    face: rng.int(0, 3),
    glasses: rng.chance(0.15),
    freckles: fromParent('freckles', () => rng.chance(0.12)),
    height: 0,
    balding: false,
  };
}

export function makePerson(s: GameState, o: PersonOpts): Person {
  const rng = R(s);
  const parents = o.parents ?? [];
  const gender: Gender = o.gender ?? (rng.chance(0.5) ? 'male' : 'female');
  const c = country(o.country);
  const gen = (k: 'smarts' | 'looks' | 'health') => {
    if (parents.length) {
      const avg = parents.reduce((a, p) => a + p.stats[k], 0) / parents.length;
      return Math.round(clamp(avg * 0.45 + rng.float(0, 55) + (k === 'health' ? 25 : 0)));
    }
    return Math.round(clamp(k === 'health' ? rng.int(65, 100) : rng.normal(55, 18)));
  };
  const inherit = parents.flatMap((p) => p.traits);
  const id = newId(s);
  const p: Person = {
    id,
    first: o.first ?? babyName(s, o.country, gender, parents),
    last: o.last ?? (parents[0]?.last ?? pickSurname(s, o.country)),
    gender,
    birthYear: o.birthYear,
    alive: true,
    country: o.country,
    city: o.city ?? rng.pick(c.cities),
    stats: { happiness: rng.int(60, 100), health: gen('health'), smarts: gen('smarts'), looks: gen('looks') },
    ext: { fitness: rng.int(20, 55), stress: rng.int(5, 25), fame: 0, karma: rng.int(40, 70), discipline: rng.int(25, 70), confidence: rng.int(30, 70) },
    traits: o.traits ?? randomTraits(s, 3, inherit),
    look: appearance(s, parents, c.look),
    rels: {},
    parents: parents.map((x) => x.id),
    children: [],
    edu: { degrees: [], droppedOut: false },
    jobs: [],
    cash: 0,
    savings: 0,
    loans: [],
    assets: [],
    shares: {},
    conditions: [],
    justice: { record: [], heat: 0, probation: 0 },
    licenses: [],
    skills: {},
    home: { kind: 'parents', rent: 0, label: 'Family home' },
    flags: {},
    wealthClass: o.wealthClass ?? (parents[0]?.wealthClass ?? 2),
    sig: o.sig ?? true,
  };
  p.look.height = Math.round(gender === 'male' ? rng.normal(177, 7) : gender === 'female' ? rng.normal(164, 7) : rng.normal(170, 8));
  for (const par of parents) par.children.push(id);
  s.people[id] = p;
  return p;
}

export function companyName(s: GameState): string {
  const rng = R(s);
  return `${rng.pick(COMPANY_WORDS_A)} ${rng.pick(COMPANY_WORDS_B)}`;
}

/** Give an adult NPC a plausible job for their background. */
export function assignNpcJob(s: GameState, p: Person): void {
  const rng = R(s);
  const age = ageOf(s, p);
  if (age < 18 || age >= country(p.country).retireAge + 3) return;
  const byClass: string[][] = [
    ['retail', 'cleaner', 'construction', 'waiter', 'careworker', 'security', 'taxi', 'farmer', 'baker', 'landscaper', 'housekeeper', 'kitchenporter', 'forklift', 'supportworker', 'porter', 'customerservice', 'docker', 'windowcleaner'],
    ['retail', 'sales', 'mechanic', 'chef', 'ta', 'trucker', 'police', 'hairdresser', 'logistics', 'banking', 'cabin', 'nursery', 'admin', 'receptionist', 'butcher', 'plasterer', 'barber', 'claims', 'nursingassistant', 'callcentre', 'typist', 'switchboard'],
    ['teacher', 'nurse', 'electrician', 'plumber', 'accountant', 'itsupport', 'marketing', 'civilservant', 'firefighter', 'paramedic', 'hr', 'journalist', 'graphic', 'projectmgr', 'recruiter', 'sysadmin', 'gasengineer', 'probation', 'labtech', 'socialmedia', 'customs', 'computerop'],
    ['software', 'civileng', 'pharmacist', 'architect', 'analyst', 'physio', 'consultant', 'pilot', 'vet', 'datasci', 'professor', 'productmgr', 'statistician', 'taxadviser', 'speechtherapist', 'networkeng', 'editor', 'artdirector', 'opsmgr'],
    ['lawyer', 'physician', 'surgeon', 'ibanker', 'executive', 'dentist', 'techexec', 'judge', 'aieng', 'anaesthetist', 'radiologist', 'fundmanager', 'trader', 'patentattorney', 'vc'],
  ];
  const opts = byClass[Math.max(0, Math.min(4, p.wealthClass))]!.filter((id) => trackExists(track(id), s.year));
  if (!opts.length) return;
  const tr = track(rng.pick(opts));
  if (age < tr.minAge) return;
  const level = Math.min(tr.levels.length - 1, Math.max(0, Math.floor((age - 22) / Math.max(3, tr.promoYears + 1)) + rng.int(-1, 0)));
  const job: Job = {
    trackId: tr.id, level, salary: wage(s, p.country, tr.levels[level]!.salary * rng.float(0.9, 1.1)), perf: rng.int(40, 80),
    years: rng.int(0, 3), totalYears: Math.max(0, age - 22), employer: companyName(s), started: s.year - rng.int(0, 5), hours: tr.hours,
  };
  p.job = job;
  // NPC education consistent with job (simplified)
  if (!p.edu.degrees.length) {
    p.edu.degrees.push({ kind: 'secondary', school: 'Local School', year: p.birthYear + 18, gpa: 280, honors: false });
    const needsDegree = /bachelor|medical|law|dental|vet|pharmacy|phd|mba|master/.test(tr.req);
    if (needsDegree) {
      const kind = tr.req.split('|')[0]!.split(':')[0]!;
      const major = tr.req.split('|')[0]!.split(':')[1]?.split(',')[0];
      if (kind !== 'bachelor') p.edu.degrees.push({ kind: 'bachelor', major: major ?? 'business', school: 'State University', year: p.birthYear + 22, gpa: 320, honors: false });
      p.edu.degrees.push({ kind, ...(major ? { major } : {}), school: 'State University', year: p.birthYear + 22 + (kind === 'bachelor' ? 0 : 3), gpa: 330, honors: false });
    }
  }
}

export function setWealth(s: GameState, p: Person): void {
  const rng = R(s);
  const age = ageOf(s, p);
  const base = [800, 6000, 25000, 120000, 1500000][Math.max(0, Math.min(4, p.wealthClass))]!;
  const scale = Math.max(0.1, Math.min(1.6, (age - 16) / 30));
  p.cash = Math.max(0, price(s, p.country, base * scale * rng.float(0.5, 1.5)));
}

export function makeNPC(s: GameState, opts: { minAge: number; maxAge: number; country: string; city?: string; gender?: Gender; wealthClass?: number; last?: string }): Person {
  const rng = R(s);
  const age = rng.int(opts.minAge, opts.maxAge);
  const p = makePerson(s, {
    birthYear: s.year - age, country: opts.country, ...(opts.city ? { city: opts.city } : {}),
    ...(opts.gender ? { gender: opts.gender } : {}), wealthClass: opts.wealthClass ?? rng.int(0, 4), ...(opts.last ? { last: opts.last } : {}),
  });
  assignNpcJob(s, p);
  setWealth(s, p);
  if (age >= 18) p.home = { kind: 'rent', rent: 0, label: 'Own place' };
  return p;
}

/** Build a newborn's family: parents, older siblings, grandparents, maybe a pet. */
export function generateFamily(s: GameState, countryId: string, city: string, wealthClass: number, last?: string): { mother?: Person; father?: Person; siblings: Person[] } {
  const rng = R(s);
  const single = rng.chance(0.13);
  const singleMother = single && rng.chance(0.75);
  const surname = last ?? pickSurname(s, countryId);
  let mother: Person | undefined;
  let father: Person | undefined;
  const momAge = rng.int(19, 41);
  const dadAge = Math.max(18, momAge + rng.int(-3, 7));
  if (!single || singleMother) {
    mother = makePerson(s, { gender: 'female', birthYear: s.year - momAge, country: countryId, city, wealthClass, last: surname });
  }
  if (!single || !singleMother) {
    father = makePerson(s, { gender: 'male', birthYear: s.year - dadAge, country: countryId, city, wealthClass, last: surname });
  }
  const parents = [mother, father].filter(Boolean) as Person[];
  for (const par of parents) {
    assignNpcJob(s, par);
    setWealth(s, par);
    par.home = { kind: wealthClass >= 2 ? 'owned' : 'rent', rent: 0, label: 'Family home' };
  }
  if (mother && father) {
    relate(s, mother, father, 'spouse', 'spouse', rng.int(45, 95), rng.int(45, 95));
    mother.spouseId = father.id;
    father.spouseId = mother.id;
  }
  // older siblings
  const siblings: Person[] = [];
  const youngest = Math.min(...parents.map((p) => ageOf(s, p)));
  const maxOlder = Math.max(0, Math.min(3, Math.floor((youngest - 19) / 3)));
  const n = rng.weighted([0, 1, 2, 3].filter((x) => x <= maxOlder), (x) => [40, 35, 18, 7][x]!) ?? 0;
  for (let i = 0; i < n; i++) {
    const sib = makePerson(s, { birthYear: s.year - rng.int(1, Math.max(1, youngest - 19)), country: countryId, city, parents, wealthClass, last: surname });
    siblings.push(sib);
    for (const par of parents) relate(s, par, sib, 'child', 'parent', rng.int(55, 95), rng.int(55, 95));
  }
  for (let i = 0; i < siblings.length; i++) for (let j = i + 1; j < siblings.length; j++) relate(s, siblings[i]!, siblings[j]!, 'sibling', 'sibling', rng.int(40, 90), rng.int(40, 90));
  // grandparents
  for (const par of parents) {
    for (const g of ['female', 'male'] as Gender[]) {
      const gAge = ageOf(s, par) + rng.int(20, 38);
      if (gAge > 95 || !rng.chance(gAge > 80 ? 0.35 : 0.75)) continue;
      const gp = makePerson(s, { gender: g, birthYear: s.year - gAge, country: countryId, city: rng.chance(0.6) ? city : rng.pick(country(countryId).cities), wealthClass: Math.max(0, wealthClass + rng.int(-1, 1)), last: g === 'male' || rng.chance(0.6) ? par.last : pickSurname(s, countryId) });
      gp.stats.health = rng.int(35, 85);
      setWealth(s, gp);
      par.parents.push(gp.id);
      gp.children.push(par.id);
      relate(s, par, gp, 'parent', 'child', rng.int(40, 90), rng.int(50, 95));
      for (const sib of siblings) relate(s, sib, gp, 'grandparent', 'grandchild', rng.int(50, 90), rng.int(55, 95));
    }
  }
  return { ...(mother ? { mother } : {}), ...(father ? { father } : {}), siblings };
}

export function linkNewbornToFamily(s: GameState, baby: Person): void {
  const rng = R(s);
  for (const pid of baby.parents) {
    const par = s.people[pid];
    if (!par) continue;
    relate(s, par, baby, 'child', 'parent', rng.int(70, 100), rng.int(70, 100));
    for (const gpId of par.parents) {
      const gp = s.people[gpId];
      if (gp && gp.alive) relate(s, gp, baby, 'grandchild', 'grandparent', rng.int(70, 100), rng.int(65, 95));
    }
    for (const sibId of par.children) {
      if (sibId === baby.id) continue;
      const sib = s.people[sibId];
      if (sib && !baby.rels[sib.id]) relate(s, sib, baby, 'sibling', 'sibling', rng.int(45, 90), rng.int(50, 90));
    }
  }
}

export const STARTER_TRACKS = TRACKS.filter((t) => t.partTime).map((t) => t.id);
