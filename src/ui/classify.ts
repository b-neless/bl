// Presentation-only classification of journal lines and events: which category
// colour and icon an entry gets, and which entries are life milestones with
// their own illustration. The simulation itself is untouched.
import type { Tone } from '../engine/types.js';
import { I } from './icons.js';
import { CONDITIONS } from '../content/catalog.js';

// only serious diagnoses get a full milestone card; colds and sprains stay as ordinary lines
const SERIOUS = new Set(CONDITIONS.filter((c) => c.kind === 'terminal' || c.lethal >= 0.004 || c.healthHit >= 7).map((c) => c.name.toLowerCase()));

export type Cat = 'bday' | 'death' | 'birth' | 'love' | 'school' | 'work' | 'money' | 'health' | 'crime' | 'home' | 'travel' | 'pet' | 'fame' | 'business' | 'social' | 'royal' | 'super' | 'life';

export const CAT: Record<Cat, { c: string; icon: string; tag: string; art: string }> = {
  bday: { c: 'var(--sun-d)', icon: I.cake, tag: 'Birthday', art: 'birthday' },
  death: { c: 'var(--slate-d)', icon: I.tomb, tag: 'Loss', art: 'death' },
  birth: { c: 'var(--rose)', icon: I.baby, tag: 'Family', art: 'baby' },
  love: { c: 'var(--rose-d)', icon: I.heart, tag: 'Romance', art: 'love' },
  school: { c: 'var(--sky-d)', icon: I.cap, tag: 'School', art: 'school' },
  work: { c: 'var(--amber-d)', icon: I.work, tag: 'Career', art: 'job' },
  money: { c: 'var(--sun-d)', icon: I.coin, tag: 'Money', art: 'money' },
  health: { c: 'var(--tomato-d)', icon: I.health, tag: 'Medical', art: 'health' },
  crime: { c: '#3B5174', icon: I.police, tag: 'Police', art: 'crime' },
  home: { c: 'var(--teal-d)', icon: I.home, tag: 'Home', art: 'home' },
  travel: { c: 'var(--sky-d)', icon: I.plane, tag: 'Travel', art: 'travel' },
  pet: { c: 'var(--amber)', icon: I.paw, tag: 'Pets', art: 'pet' },
  fame: { c: 'var(--violet-d)', icon: I.star, tag: 'Fame', art: 'fame' },
  business: { c: 'var(--teal-d)', icon: I.store, tag: 'Business', art: 'business' },
  social: { c: 'var(--mint-d)', icon: I.people, tag: 'Encounter', art: 'social' },
  royal: { c: '#B8862F', icon: I.crown, tag: 'Royal', art: 'royal' },
  super: { c: '#5B3A8C', icon: I.fang, tag: 'Supernatural', art: 'vampire' },
  life: { c: 'var(--slate)', icon: I.spark, tag: 'Life', art: 'party' },
};

const RULES: [Cat, RegExp][] = [
  ['bday', /^I turned \d+|\bbirthday\b/i],
  ['super', /\b(vampire|undead|blood bag|bitten|immortal)\b/i],
  ['royal', /\b(throne|royal|monarch|coronation|crown|palace|heir)\b/i],
  ['death', /\b(died|passed away|funeral|death|deceased|grave)\b/i],
  ['birth', /\b(baby|born|pregnan|gave birth|expecting|twins|adopted)\b/i],
  ['love', /\b(married|wedding|engaged|propos\w*|dat(e|ed|ing)|kiss\w*|girlfriend|boyfriend|partner|romance|romantic|crush|divorc\w*|broke up|prom|valentine|anniversary|flirt\w*)\b/i],
  ['crime', /\b(arrest\w*|prison|jail|court|sentenced|police|stole|steal\w*|crime|convicted|probation|lawyer|escaped|burglar\w*|robbed|parole)\b/i],
  ['school', /\b(school|class(mates?)?|exam|grades?|graduat\w*|universit\w*|college|teacher|homework|stud(y|ied|ying)|degree|diploma|scholarship|club|lesson|tutor)\b/i],
  ['health', /\b(hospital|doctor|diagnos\w*|sick|illness|ill|injur\w*|surgery|disease|flu|health|therapy|therapist|vaccin\w*|jab|pain|dentist|cured|recover\w*|broke my|fracture|cancer|treatment|symptoms?|medication)\b/i],
  ['business', /\b(business|company|customers|staff|founded|startup|investors?|revenue|overdraft|competitor|profits?|branch(es)?|franchise)\b/i],
  ['work', /\b(job|hired|promot\w*|fired|boss|salary|raise|career|work(ed|ing)?|colleague|coworkers?|retire\w*|interview|shift|office|recruiter|manager|overtime)\b/i],
  ['money', /([$€£¥₹₩₺₦₱₫฿]|\b(money|cash|debts?|loans?|bank|savings|invest\w*|shares|stocks?|tax|inherit\w*|lottery|jackpot|bills|mortgage|bankrupt\w*|insolvency|wallet|bonus|prize)\b)/i],
  ['pet', /\b(dog|cat|puppy|kitten|pet|horse|hamster|parrot|rabbit|goldfish|tortoise|ferret|vet)\b/i],
  ['travel', /\b(holiday|vacation|trip|travel\w*|flew|flight|visited|abroad|emigrat\w*|airport|beach|cruise)\b/i],
  ['home', /\b(moved|house|home|flat|apartment|renovat\w*|landlord|tenant|neighbourhood|rent)\b/i],
  ['fame', /\b(fans|famous|album|film|movie|role|elected|election|followers|award|concert|tour|viral|celebrity|paparazzi|record deal|audition)\b/i],
  ['social', /\b(friends?|party|neighbou?rs?|met|chat\w*|hung out|selfie|stranger|community)\b/i],
];

export interface Milestone { art: string; tag: string; cat: Cat; sad?: boolean }

const MILESTONES: [RegExp, Milestone][] = [
  [/^I was born into the royal family/, { art: 'royal', tag: 'Born royal', cat: 'royal' }],
  [/^I was born\b/, { art: 'born', tag: 'Born', cat: 'birth' }],
  [/^I died at the age/, { art: 'death', tag: 'Farewell', cat: 'death', sad: true }],
  [/gave birth to a baby|^I adopted .*Welcome to the family/, { art: 'baby', tag: 'New arrival', cat: 'birth' }],
  [/we are expecting a baby/, { art: 'baby', tag: 'Expecting', cat: 'birth' }],
  [/\band I got married\b|^We got married/, { art: 'wedding', tag: 'Wedding day', cat: 'love' }],
  [/proposed to .*said YES/i, { art: 'engaged', tag: 'Engaged', cat: 'love' }],
  [/filed for divorce|^We (got )?divorced|^I divorced/, { art: 'heartbreak', tag: 'Divorce', cat: 'love', sad: true }],
  [/^I graduated from/, { art: 'graduate', tag: 'Graduation', cat: 'school' }],
  [/^I was hired as|^I accepted the offer and moved to/, { art: 'job', tag: 'New job', cat: 'work' }],
  [/I was promoted to (?!.* status)/, { art: 'promotion', tag: 'Promotion', cat: 'work' }],
  [/^I was fired from/, { art: 'fired', tag: 'Fired', cat: 'work', sad: true }],
  [/^I retired\b|I retired from/, { art: 'retire', tag: 'Retirement', cat: 'work' }],
  [/^My (mother|father|mum|dad|wife|husband|son|daughter|brother|sister|partner|fianc[ée]+|grandmother|grandfather|grandson|granddaughter|stepmother|stepfather|half-brother|half-sister|best friend) .* died at the age/, { art: 'death', tag: 'In memoriam', cat: 'death', sad: true }],
  [/^I was diagnosed with/, { art: 'illness', tag: 'Diagnosis', cat: 'health', sad: true }],
  [/insolvency arrangement|^I declared bankruptcy/, { art: 'broke', tag: 'Bankruptcy', cat: 'money', sad: true }],
  [/WON THE LOTTERY|jackpot/i, { art: 'lottery', tag: 'Jackpot', cat: 'money' }],
  [/^I inherited/, { art: 'money', tag: 'Inheritance', cat: 'money' }],
  [/sentenced to \d+ years?/, { art: 'prison', tag: 'Sentenced', cat: 'crime', sad: true }],
  [/^I escaped from prison/, { art: 'crime', tag: 'Escape', cat: 'crime' }],
  [/^I bought an? .+ in .+ for /, { art: 'home', tag: 'New home', cat: 'home' }],
  [/^I emigrated/, { art: 'travel', tag: 'New country', cat: 'travel' }],
  [/^I founded /, { art: 'business', tag: 'Business founded', cat: 'business' }],
  [/went into administration/, { art: 'broke', tag: 'Business closed', cat: 'business', sad: true }],
  [/acceded to the throne|heir to the throne/, { art: 'royal', tag: 'Royal', cat: 'royal' }],
  [/\b(won the election|was elected)\b/i, { art: 'election', tag: 'Elected', cat: 'fame' }],
  [/promoted to .* status/, { art: 'fame', tag: 'Fame', cat: 'fame' }],
  [/\b(became a vampire|turned into a vampire|was bitten)\b/i, { art: 'vampire', tag: 'Transformed', cat: 'super' }],
];

const cache = new Map<string, { cat: Cat; ms?: Milestone }>();

export function classifyLine(t: string, tone?: Tone): { cat: Cat; ms?: Milestone } {
  const key = t + '|' + (tone ?? '');
  const hit = cache.get(key);
  if (hit) return hit;
  let ms: Milestone | undefined;
  for (const [re, m] of MILESTONES) if (re.test(t)) { ms = m; break; }
  if (ms?.tag === 'Diagnosis') { const name = /diagnosed with (.+?)\.?$/.exec(t)?.[1]?.toLowerCase() ?? ''; if (!SERIOUS.has(name)) ms = undefined; }
  let cat: Cat = ms?.cat ?? 'life';
  if (!ms) for (const [c, re] of RULES) if (re.test(t)) { cat = c; break; }
  const out = ms ? { cat, ms } : { cat };
  if (cache.size > 4000) cache.clear();
  cache.set(key, out);
  return out;
}

/** Theme for a pending event or a result card. */
export function eventTheme(title: string, text: string): { cat: Cat; c: string; icon: string; tag: string; art: string } {
  const { cat, ms } = classifyLine(text);
  const byTitle = classifyLine(title).cat;
  const c2: Cat = cat === 'life' ? byTitle : cat;
  const base = CAT[c2 === 'life' ? 'social' : c2];
  return { cat: c2, ...base, art: ms?.art ?? base.art };
}

export interface Stage { name: string; from: number; to: number; icon: string; c: string; art: string }
export const STAGES: Stage[] = [
  { name: 'Early Years', from: 0, to: 4, icon: I.baby, c: 'var(--rose)', art: 'born' },
  { name: 'Childhood', from: 5, to: 12, icon: I.ball, c: 'var(--sky-d)', art: 'school' },
  { name: 'Teenage Years', from: 13, to: 19, icon: I.music, c: 'var(--violet-d)', art: 'party' },
  { name: 'Young Adult', from: 20, to: 34, icon: I.bolt, c: 'var(--coral)', art: 'job' },
  { name: 'Prime of Life', from: 35, to: 49, icon: I.star, c: 'var(--amber-d)', art: 'promotion' },
  { name: 'Middle Age', from: 50, to: 64, icon: I.coffee, c: 'var(--teal-d)', art: 'home' },
  { name: 'Golden Years', from: 65, to: 200, icon: I.sun, c: 'var(--sun-d)', art: 'retire' },
];
export function stageFor(age: number): Stage { return STAGES.find((x) => age >= x.from && age <= x.to) ?? STAGES[STAGES.length - 1]!; }

export const MILESTONE_BIRTHDAYS: Record<number, string> = { 1: 'First birthday!', 5: 'Big kid now', 13: 'Officially a teenager', 16: 'Sweet sixteen', 18: 'Welcome to adulthood', 21: 'Twenty-one!', 30: 'The big three-oh', 40: 'Life begins at forty', 50: 'Half a century', 60: 'Sixty and thriving', 65: 'Golden years begin', 70: 'Seventy years young', 80: 'Eighty candles', 90: 'Ninety!', 100: 'A CENTURY!' };
