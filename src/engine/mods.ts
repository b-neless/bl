// Declarative JSON mods. Mods are data only — no code is ever executed.
// They can add careers, shop items, activities and events.
import type { GameState, Person, Outcome } from './types.js';
import { stat, ext, price, pay, money, R } from './core.js';
import { TRACKS, TRACK_BY_ID, FAMILIES, type Track } from '../content/careers.js';
import { ITEMS, ITEM_BY_ID } from '../content/catalog.js';
import { ACTIVITIES, ACTIVITY_BY_ID, type Activity } from './activities.js';
import { registerEvents, allEvents, type EventDef } from './events.js';

export const MOD_API = 1;
type Effects = Partial<Record<'happiness' | 'health' | 'smarts' | 'looks' | 'fitness' | 'stress' | 'karma' | 'fame' | 'confidence' | 'discipline' | 'money', number>>;

export interface ModFile {
  id: string; name: string; version: string; bl: number; author?: string; description?: string; requires?: string[];
  careers?: { id: string; name: string; family: string; req?: string; levels: { title: string; salary: number }[]; minAge?: number; smarts?: number; looks?: number; fitness?: number; hours?: number; stress?: number; partTime?: boolean }[];
  items?: { id: string; name: string; cat: string; price: number; dep?: number; happy?: number }[];
  activities?: { id: string; cat: string; label: string; desc: string; min: number; max?: number; cost?: number; effects: Effects; results: string[] }[];
  events?: { id: string; title: string; min?: number; max?: number; weight?: number; cooldown?: number; text: string; choices: { label: string; effects?: Effects; cost?: number; result: string }[] }[];
}

export interface ModReport { id: string; name: string; version: string; file: string; enabled: boolean; ok: boolean; errors: string[]; counts: string }

const EFFECT_KEYS = ['happiness', 'health', 'smarts', 'looks', 'fitness', 'stress', 'karma', 'fame', 'confidence', 'discipline', 'money'];
const isStr = (v: unknown, max = 200) => typeof v === 'string' && v.trim().length > 0 && v.length <= max;
const isNum = (v: unknown, lo: number, hi: number) => typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi;
const isId = (v: unknown) => typeof v === 'string' && /^[a-z0-9][a-z0-9_-]{0,40}$/.test(v);

function checkEffects(e: unknown, where: string, errs: string[]): void {
  if (e === undefined) return;
  if (!e || typeof e !== 'object') { errs.push(`${where}: effects must be an object`); return; }
  for (const [k, v] of Object.entries(e)) {
    if (!EFFECT_KEYS.includes(k)) errs.push(`${where}: unknown effect "${k}"`);
    else if (!isNum(v, k === 'money' ? -10_000_000 : -50, k === 'money' ? 10_000_000 : 50)) errs.push(`${where}: effect "${k}" is out of range`);
  }
}

export function validateMod(raw: unknown, known: string[] = []): { mod?: ModFile; errors: string[] } {
  const errs: string[] = [];
  if (!raw || typeof raw !== 'object') return { errors: ['Not a JSON object.'] };
  const m = raw as ModFile;
  if (!isId(m.id)) errs.push('"id" must be lowercase letters, digits, - or _ (max 41 chars).');
  if (!isStr(m.name, 60)) errs.push('"name" is required (max 60 chars).');
  if (!isStr(m.version, 20)) errs.push('"version" is required.');
  if (m.bl !== MOD_API) errs.push(`"bl" must be ${MOD_API} (mod API version). This mod targets ${String(m.bl)}.`);
  for (const r of m.requires ?? []) if (!known.includes(r)) errs.push(`Requires mod "${r}", which is not installed or enabled.`);
  const seen = new Set<string>();
  const uniq = (kind: string, id: string) => { const k = kind + ':' + id; if (seen.has(k)) errs.push(`Duplicate ${kind} id "${id}".`); seen.add(k); };
  for (const [i, c] of (m.careers ?? []).entries()) {
    const w = `careers[${i}]`;
    if (!isId(c.id)) errs.push(`${w}: bad id`); else uniq('career', c.id);
    if (!isStr(c.name, 60)) errs.push(`${w}: name required`);
    if (!isStr(c.family, 40)) errs.push(`${w}: family required`);
    if (!Array.isArray(c.levels) || !c.levels.length || c.levels.length > 10) errs.push(`${w}: 1–10 levels required`);
    else c.levels.forEach((l, k) => { if (!isStr(l.title, 60) || !isNum(l.salary, 0, 10_000_000)) errs.push(`${w}.levels[${k}]: title and salary (0–10,000,000) required`); });
    if (c.req !== undefined && !/^[a-z:,|]+$/.test(c.req)) errs.push(`${w}: req uses an invalid format`);
    for (const k of ['minAge', 'smarts', 'looks', 'fitness'] as const) if (c[k] !== undefined && !isNum(c[k], 0, 100)) errs.push(`${w}: ${k} must be 0–100`);
  }
  for (const [i, it] of (m.items ?? []).entries()) {
    const w = `items[${i}]`;
    if (!isId(it.id)) errs.push(`${w}: bad id`); else uniq('item', it.id);
    if (!isStr(it.name, 60) || !isStr(it.cat, 30)) errs.push(`${w}: name and cat required`);
    if (!isNum(it.price, 1, 100_000_000)) errs.push(`${w}: price must be 1–100,000,000`);
    if (it.happy !== undefined && !isNum(it.happy, 0, 20)) errs.push(`${w}: happy must be 0–20`);
  }
  for (const [i, a] of (m.activities ?? []).entries()) {
    const w = `activities[${i}]`;
    if (!isId(a.id)) errs.push(`${w}: bad id`); else uniq('activity', a.id);
    if (!isStr(a.cat, 30) || !isStr(a.label, 60) || !isStr(a.desc, 160)) errs.push(`${w}: cat, label and desc required`);
    if (!isNum(a.min, 0, 120)) errs.push(`${w}: min age 0–120`);
    if (a.cost !== undefined && !isNum(a.cost, 0, 1_000_000)) errs.push(`${w}: cost out of range`);
    if (!Array.isArray(a.results) || !a.results.length || a.results.some((x) => !isStr(x, 300))) errs.push(`${w}: results must be a list of sentences`);
    checkEffects(a.effects, w, errs);
  }
  for (const [i, e] of (m.events ?? []).entries()) {
    const w = `events[${i}]`;
    if (!isId(e.id)) errs.push(`${w}: bad id`); else uniq('event', e.id);
    if (!isStr(e.title, 60) || !isStr(e.text, 500)) errs.push(`${w}: title and text required`);
    if (!Array.isArray(e.choices) || e.choices.length < 1 || e.choices.length > 5) errs.push(`${w}: 1–5 choices required`);
    else e.choices.forEach((c, k) => { if (!isStr(c.label, 80) || !isStr(c.result, 300)) errs.push(`${w}.choices[${k}]: label and result required`); checkEffects(c.effects, `${w}.choices[${k}]`, errs); if (c.cost !== undefined && !isNum(c.cost, 0, 1_000_000)) errs.push(`${w}.choices[${k}]: cost out of range`); });
    if (e.weight !== undefined && !isNum(e.weight, 0, 10)) errs.push(`${w}: weight must be 0–10`);
  }
  return errs.length ? { errors: errs } : { mod: m, errors: [] };
}

function applyEffects(s: GameState, p: Person, e: Effects | undefined): void {
  if (!e) return;
  for (const [k, v] of Object.entries(e)) {
    if (k === 'money') { pay(s, p, price(s, p.country, v!), 'Other', 'Mod event'); continue; }
    if (k === 'happiness' || k === 'health' || k === 'smarts' || k === 'looks') stat(p, k, v!);
    else ext(p, k as 'fitness', v!);
  }
}

/** Register a validated mod's content. Returns a one-line summary. */
export function applyMod(m: ModFile): string {
  const pre = `mod-${m.id}-`;
  for (const c of m.careers ?? []) {
    const id = pre + c.id;
    if (TRACK_BY_ID[id]) continue;
    if (!FAMILIES[c.family]) FAMILIES[c.family] = c.family.charAt(0).toUpperCase() + c.family.slice(1);
    const t: Track = { id, name: c.name, family: c.family, req: c.req ?? 'none', levels: c.levels.map((l) => ({ ...l })), minAge: c.minAge ?? 18, smarts: c.smarts ?? 0, looks: c.looks ?? 0, fitness: c.fitness ?? 0, hours: c.hours ?? 40, stress: c.stress ?? 4, risk: 0, partTime: !!c.partTime, promoYears: 3 };
    TRACKS.push(t); TRACK_BY_ID[id] = t;
  }
  for (const it of m.items ?? []) {
    const id = pre + it.id;
    if (ITEM_BY_ID[id]) continue;
    const d = { id, name: it.name, cat: it.cat, price: it.price, dep: it.dep ?? 0.1, happy: it.happy ?? 2 };
    ITEMS.push(d); ITEM_BY_ID[id] = d;
  }
  for (const a of m.activities ?? []) {
    const id = pre + a.id;
    if (ACTIVITY_BY_ID[id]) continue;
    const act: Activity = {
      id, cat: a.cat, label: a.label, desc: `${a.desc} (mod: ${m.name})`, min: a.min, ...(a.max !== undefined ? { max: a.max } : {}),
      lock: (s, p) => (p.home.kind === 'prison' ? 'Not available in prison.' : a.cost && p.cash < price(s, p.country, a.cost) ? `Costs ${money(s, price(s, p.country, a.cost))}.` : undefined),
      run: (s, p): Outcome => { if (a.cost) pay(s, p, -price(s, p.country, a.cost), 'Leisure', a.label); applyEffects(s, p, a.effects); return { text: R(s).pick(a.results), tone: 'good' }; },
    };
    ACTIVITIES.push(act); ACTIVITY_BY_ID[id] = act;
  }
  const evs: EventDef[] = [];
  const have = new Set(allEvents().map((e) => e.id));
  for (const e of m.events ?? []) {
    const id = pre + e.id;
    if (have.has(id)) continue;
    evs.push({
      id, title: e.title, cat: 'mod', ...(e.min !== undefined ? { min: e.min } : {}), ...(e.max !== undefined ? { max: e.max } : {}), weight: e.weight ?? 1, cooldown: e.cooldown ?? 8,
      text: () => e.text,
      choices: e.choices.map((c) => ({
        label: c.label,
        ...(c.cost ? { lock: (ctx) => (ctx.p.cash < price(ctx.s, ctx.p.country, c.cost!) ? `Costs ${money(ctx.s, price(ctx.s, ctx.p.country, c.cost!))}.` : undefined) } : {}),
        run: (ctx) => { if (c.cost) pay(ctx.s, ctx.p, -price(ctx.s, ctx.p.country, c.cost), 'Other', e.title); applyEffects(ctx.s, ctx.p, c.effects); return c.result; },
      })),
    });
  }
  if (evs.length) registerEvents(evs);
  return `${m.careers?.length ?? 0} careers, ${m.items?.length ?? 0} items, ${m.activities?.length ?? 0} activities, ${m.events?.length ?? 0} events`;
}

export const EXAMPLE_MOD: ModFile = {
  id: 'coffee-culture', name: 'Coffee Culture', version: '1.0.0', bl: 1, author: 'BL', description: 'An example mod: a barista career ladder, a coffee activity and a coffee event.',
  careers: [{ id: 'coffee', name: 'Speciality Coffee', family: 'hospitality', req: 'none', minAge: 16, levels: [{ title: 'Trainee Barista', salary: 22000 }, { title: 'Head Barista', salary: 30000 }, { title: 'Coffee Roaster', salary: 42000 }, { title: 'Café Group Director', salary: 75000 }] }],
  items: [{ id: 'espresso', name: 'Home Espresso Machine', cat: 'Kitchen', price: 900, happy: 4 }],
  activities: [{ id: 'cupping', cat: 'Food & Hobbies', label: 'Go to a coffee cupping', desc: 'Taste single-origin coffees.', min: 14, cost: 15, effects: { happiness: 3, stress: -2 }, results: ['I tasted twelve coffees and can now say "notes of blueberry" with a straight face.', 'I learned to slurp coffee like a professional.'] }],
  events: [{ id: 'free-coffee', title: 'Free Coffee', min: 16, text: 'A new café is giving away free coffee all morning.', choices: [{ label: 'Grab one', effects: { happiness: 3 }, result: 'I enjoyed a free flat white.' }, { label: 'Buy a pastry too', cost: 5, effects: { happiness: 5 }, result: 'Free coffee and a croissant. Perfect morning.' }] }],
};
