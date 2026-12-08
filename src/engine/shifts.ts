// Doing the job yourself: shifts for every career and matches/fights for
// professional athletes. A shift is a handful of situations drawn from your
// job's decks; your stats, your job skill and your choices decide what happens.
// Consequences that take time (lawsuits, inquiries, reviews) are settled when
// the year turns.
import { clamp } from './rng.js';
import type { GameState, Person, ActiveShift, WorkCase } from './types.js';
import { R, log, stat, ext, pay, price, money, feel, use, useCount, counter } from './core.js';
import { pickName, pickSurname } from './people.js';
import { track } from '../content/careers.js';
import { SHIFT_CARDS, shiftCard, decksFor, sportDeck, DECK_EMOJI, type Fx, type ShiftCard, type StatUse } from '../content/shifts.js';
import { endJob, jobTitle } from './career.js';
import { CRIMES, convict } from './justice.js';
import { addFact } from './worldtick.js';
import { deckCards } from './content.js';

/** Shifts that are finished by an era module’s hook rather than a job: campaigns, races, juries… */
export const CAMP_KINDS: ActiveShift['kind'][] = ['campaign', 'legion', 'arena', 'venue', 'raid', 'phalanx', 'polis', 'tagma', 'circus', 'ghazwa', 'majlis', 'kele', 'audience', 'yuddha', 'sabha', 'zhanyi', 'keju', 'hikeshi', 'butai', 'yaoyotl', 'ollama', 'awqa', 'chasqui', 'redcoat', 'beat', 'trail', 'claim', 'bluecoat', 'run', 'gig', 'gi', 'mill', 'rickshaw', 'heitai', 'yangin', 'pazar', 'asker', 'kaoshi', 'chuan', 'bing', 'zavod', 'podpolye', 'soldat', 'karkhana', 'kafila', 'lashkar', 'bottega', 'banco', 'guerra', 'jangteo', 'domang', 'jeonjaeng', 'zurkhaneh', 'abrisham', 'jang', 'playhouse', 'voyage', 'muster', 'tomb', 'barge', 'mesha', 'whaler', 'loom', 'regiment', 'barricade', 'cuisine', 'grognard', 'ganho', 'roda', 'voluntario', 'yam', 'bokh', 'tumen', 'retour', 'schilder', 'vloot', 'edubba', 'harranum', 'redum', 'kol', 'tzib', 'baak', 'girni', 'studio', 'satyagraha', 'utaawase', 'kemari', 'yumiya'];

export const SHIFTS_PER_YEAR = 6;
export const MATCHES_PER_YEAR = 8;

const STAT_LABEL: Record<StatUse, string> = { smarts: 'Smarts', fitness: 'Fitness', looks: 'Looks', confidence: 'Confidence', discipline: 'Discipline', skill: 'Skill', none: '' };

function statValue(s: GameState, p: Person, use: StatUse): number {
  switch (use) {
    case 'smarts': return p.stats.smarts;
    case 'looks': return p.stats.looks;
    case 'fitness': return p.ext.fitness;
    case 'confidence': return p.ext.confidence;
    case 'discipline': return p.ext.discipline;
    case 'skill': return skillOf(s, p);
    case 'none': return 100;
  }
}

/** Job skill (0-100): grows with shifts and experience. For athletes it is their sporting skill. */
export function skillOf(s: GameState, p: Person): number {
  if (s.shift?.kind === 'trial' || (s.shift && CAMP_KINDS.includes(s.shift.kind))) return s.shift.tier ?? 35;
  if (s.shift?.kind === 'prison') return p.justice.prison?.respect ?? 30;
  if (s.shift?.kind === 'match' || (!p.job && p.fameCareer?.kind === 'athlete')) return p.fameCareer?.skill ?? 0;
  const j = p.job;
  if (!j) return 0;
  return j.skill ?? Math.round(clamp(20 + j.totalYears * 4 + j.level * 6));
}

/** Chance that a choice succeeds, shown to the player as rough odds. */
export function chanceOf(s: GameState, p: Person, use: StatUse, dc: number): number {
  if (use === 'none') return 1;
  const v = statValue(s, p, use);
  const sk = use === 'skill' ? 0 : (skillOf(s, p) - 40) / 250;
  const tired = p.ext.stress > 80 ? 0.1 : 0;
  const opp = s.shift?.opp ? (s.shift.opp.rating - 50) / 120 : 0;
  return clamp(0.55 + (v - dc) / 60 + sk - tired - opp, 0.05, 0.95);
}
export function oddsLabel(c: number): string {
  return c >= 1 ? 'Certain' : c >= 0.75 ? 'Likely' : c >= 0.5 ? 'Even odds' : c >= 0.3 ? 'Risky' : 'Long shot';
}

// ------------------------------------------------------------ locks
export function shiftLock(s: GameState, p: Person): string | undefined {
  if (s.era !== 'modern') return 'Not in this era.';
  if (!p.alive) return 'Not possible.';
  if (p.home.kind === 'prison') return 'You are in prison.';
  if (!p.job) return 'You don’t have a job.';
  if (s.shift && s.shift.kind === 'job') return undefined; // resume
  if (s.shift) return 'Finish what you are doing first.';
  if (p.flags.pendingTrial) return 'You have a court case to deal with first.';
  if (useCount(s, 'shift') >= (track(p.job.trackId).partTime ? SHIFTS_PER_YEAR + 2 : SHIFTS_PER_YEAR)) return 'You have worked all the shifts you can play this year.';
  if (p.ext.stress >= 95) return 'You are too burnt out to face a shift. Rest first.';
  if (p.conditions.some((c) => (c.id === 'brokenleg' || c.id === 'concussion') && c.since >= s.year)) return 'You are signed off sick with an injury.';
  return undefined;
}

export function matchLock(s: GameState, p: Person): string | undefined {
  if (s.era !== 'modern') return 'Not in this era.';
  const fc = p.fameCareer;
  if (!fc || fc.kind !== 'athlete') return 'You are not a professional athlete.';
  if (p.home.kind === 'prison') return 'You are in prison.';
  if (s.shift && s.shift.kind === 'match') return undefined;
  if (s.shift) return 'Finish what you are doing first.';
  if (useCount(s, 'match') >= MATCHES_PER_YEAR) return 'Your season’s fixtures are done for this year.';
  if (p.conditions.some((c) => ['brokenleg', 'brokenarm', 'concussion'].includes(c.id) && c.since >= s.year - 0)) return 'You are injured and out of the squad.';
  return undefined;
}

// ------------------------------------------------------------ starting
/** Hooks for shift kinds that live outside this module (Medieval Life’s campaigns). */
export const SHIFT_HOOKS: Partial<Record<ActiveShift['kind'], (s: GameState, p: Person, sh: ActiveShift) => string>> = {};
/** Extra effects of a choice for shift kinds that live elsewhere (a day at your zoo or museum). */
export const SHIFT_FX: Partial<Record<ActiveShift['kind'], (s: GameState, sh: ActiveShift, fx: Fx) => string[]>> = {};

export function shiftNames(s: GameState, p: Person): Record<string, string> { return names(s, p); }
function names(s: GameState, p: Person): Record<string, string> {
  const rng = R(s);
  const stranger = `${pickName(s, p.country, rng.chance(0.5) ? 'male' : 'female')} ${pickSurname(s, p.country)}`;
  const coId = Object.entries(p.rels).find(([id, r]) => r.kind === 'coworker' && s.people[id]?.alive)?.[0];
  const bossId = p.job?.bossId && s.people[p.job.bossId]?.alive ? p.job.bossId : undefined;
  return {
    name: stranger,
    co: coId ? s.people[coId]!.first : pickName(s, p.country, rng.chance(0.5) ? 'male' : 'female'),
    boss: bossId ? s.people[bossId]!.first : pickName(s, p.country, rng.chance(0.5) ? 'male' : 'female'),
    city: p.city,
    ...(coId ? { coId } : {}),
    ...(bossId ? { bossId } : {}),
  };
}

function draw(s: GameState, decks: string[], level: number, n: number, ordered = false): string[] {
  const rng = R(s);
  const recent = new Set(s.shiftSeen ?? []);
  const pool = (d: string) => deckCards(s, d).filter((c) => (c.minLevel ?? 0) <= level);
  if (ordered) return pool(decks[0]!).filter((c) => /^r\d/.test(c.id.split('.')[1]!)).map((c) => c.id);
  const main = pool(decks[0]!);
  const extra = decks.slice(1).flatMap(pool);
  const out: string[] = [];
  const take = (arr: ShiftCard[]) => {
    const fresh = arr.filter((c) => !out.includes(c.id) && !recent.has(c.id));
    const any = arr.filter((c) => !out.includes(c.id));
    const from = fresh.length ? fresh : any;
    if (from.length) out.push(rng.pick(from).id);
  };
  for (let i = 0; i < n; i++) take(i === n - 1 && extra.length && rng.chance(0.5) ? extra : main);
  return out;
}

export function startShift(s: GameState, p: Person): string {
  const lock = shiftLock(s, p);
  if (lock) return lock;
  if (s.shift?.kind === 'job') return 'Back to work.';
  const j = p.job!;
  const tr = track(j.trackId);
  const decks = decksFor(tr.id, tr.family);
  const n = tr.partTime ? 3 : 4;
  use(s, 'shift');
  s.shift = { kind: 'job', track: tr.id, decks, cards: draw(s, decks, j.level, n), step: 0, score: 0, ok: 0, perf: 0, earned: 0, names: names(s, p), notes: [] };
  return `I started a shift as ${jobTitle(p)}.`;
}

const OPP_TEAMS = ['United', 'City', 'Rovers', 'Athletic', 'Wanderers', 'Rangers', 'Dynamo', 'Olympic'];
export function startMatch(s: GameState, p: Person): string {
  const lock = matchLock(s, p);
  if (lock) return lock;
  if (s.shift?.kind === 'match') return 'Back to the game.';
  const fc = p.fameCareer!;
  const rng = R(s);
  const sport = String(fc.extra.sport ?? 'Athletics');
  const deck = sportDeck(sport);
  use(s, 'match');
  use(s, 'fame:train');
  const team = ['football', 'basketball', 'cricket'].includes(deck);
  const opp = team ? `${pickSurname(s, p.country)} ${rng.pick(OPP_TEAMS)}` : `${pickName(s, p.country, p.gender === 'female' ? 'female' : 'male')} ${pickSurname(s, p.country)}`;
  const rating = Math.round(clamp(30 + fc.level * 12 + rng.int(-10, 10)));
  const nm = names(s, p);
  nm.name = opp;
  s.shift = { kind: 'match', track: sport, decks: [deck], cards: deck === 'combat' ? draw(s, [deck], 0, 3, true) : draw(s, [deck], 0, 3), step: 0, score: 0, ok: 0, perf: 0, earned: 0, names: nm, notes: [], opp: { name: opp, rating } };
  return team ? `Match day: ${fc.extra.team ?? 'my team'} vs ${opp}.` : `I stepped out to face ${opp}.`;
}

// ------------------------------------------------------------ playing
const fill = (t: string, nm: Record<string, string>) => t.replace(/\{(\w+)\}/g, (_, k: string) => nm[k] ?? k);

export interface ShiftView {
  kind: ActiveShift['kind'];
  title: string;
  emoji: string;
  step: number;
  total: number;
  card?: { title: string; text: string };
  choices: { label: string; stat: string; odds: string; chance: number }[];
  last?: { text: string; ok: boolean; fx: string[] };
  done: boolean;
  scoreLine?: string;
}

export function shiftView(s: GameState, p: Person): ShiftView | undefined {
  const sh = s.shift;
  if (!sh) return undefined;
  const card = shiftCard(sh.cards[sh.step] ?? '');
  const title = sh.kind === 'venue' ? s.businesses[sh.track]?.name ?? 'Your place' : CAMP_KINDS.includes(sh.kind) ? sh.camp?.name ?? 'The war' : sh.kind === 'match' ? `${p.fameCareer?.extra.sport ?? 'Match'} · vs ${sh.opp?.name}` : sh.kind === 'trial' ? `R v ${p.last} · ${CRIMES[sh.crime ?? 0]?.name ?? 'the charge'}` : sh.kind === 'prison' ? `${p.justice.prison?.facility ?? 'Prison'} · year ${(p.justice.prison?.served ?? 0) + 1} of ${p.justice.prison?.sentence ?? '?'}` : `${jobTitle(p)} · ${p.job?.employer ?? ''}`;
  return {
    kind: sh.kind,
    title,
    emoji: DECK_EMOJI[sh.decks[0]!] ?? '💼',
    step: sh.step,
    total: sh.cards.length,
    ...(card ? { card: { title: card.title, text: fill(card.text, sh.names) } } : {}),
    choices: card ? card.choices.map((c) => { const ch = chanceOf(s, p, c.use, c.dc); return { label: fill(c.label, sh.names), stat: STAT_LABEL[c.use], odds: oddsLabel(ch), chance: ch }; }) : [],
    ...(sh.last ? { last: sh.last } : {}),
    done: sh.step >= sh.cards.length,
    ...(sh.kind === 'arena' ? { scoreLine: `The crowd ${sh.score > 0 ? 'is with you' : sh.score < 0 ? 'is against you' : 'is undecided'} · health ${Math.round(p.stats.health)}` } : (sh.kind === 'campaign' || sh.kind === 'legion' || sh.kind === 'raid' || sh.kind === 'phalanx') && sh.camp ? { scoreLine: `Valour ${sh.camp.valour} · plunder ${sh.camp.plunder}${sh.camp.ransom ? ` · ${sh.camp.ransom} prisoner${sh.camp.ransom > 1 ? 's' : ''}` : ''} · health ${Math.round(p.stats.health)}` } : sh.kind === 'match' ? { scoreLine: `You ${sh.score >= 0 ? '+' : ''}${sh.score}` } : sh.kind === 'trial' ? { scoreLine: sh.score >= 3 ? 'The jury looks doubtful' : sh.score <= -3 ? 'It’s going badly' : 'It could go either way' } : {}),
  };
}

function injure(s: GameState, p: Person, id: string, sev: number): void {
  const c = p.conditions.find((x) => x.id === id);
  if (c) { c.severity = Math.min(100, c.severity + sev); c.since = s.year; return; }
  p.conditions.push({ id, since: s.year, severity: sev, diagnosed: true });
}

function applyFx(s: GameState, p: Person, sh: ActiveShift, fx: Fx, ok: boolean): string[] {
  const out: string[] = [];
  const j = p.job;
  const fc = p.fameCareer;
  const sign = (n: number) => (n > 0 ? `+${n}` : `${n}`);
  if (fx.perf && j && sh.kind === 'job') {
    const d = fx.perf;
    j.perf = Math.round(clamp(j.perf + d));
    sh.perf += d;
    out.push(`Performance ${sign(d)}`);
  }
  if (fx.st) { ext(p, 'stress', fx.st); out.push(`Stress ${sign(fx.st)}`); }
  if (fx.hap) { stat(p, 'happiness', fx.hap); out.push(`Happiness ${sign(fx.hap)}`); }
  if (fx.hp) { stat(p, 'health', fx.hp); out.push(`Health ${sign(fx.hp)}`); }
  if (fx.karma) ext(p, 'karma', fx.karma);
  if (fx.fame) { ext(p, 'fame', fx.fame); out.push('Fame ↑'); }
  const camp = sh.camp;
  if (fx.cash) {
    // campaign cards are priced in pence; the medieval purse counts farthings
    const amt = camp ? Math.abs(fx.cash) * (s.era === 'viking' ? 1 : s.era === 'greek' ? 6 : s.era === 'byzantine' ? 30 : s.era === 'abbasid' ? 60 : s.era === 'mali' ? 100 : s.era === 'vijayanagara' ? 2 : s.era === 'song' ? 600 : s.era === 'edo' ? 300 : s.era === 'aztec' ? 120 : s.era === 'inca' ? 4 : s.era === 'victorian' ? 960 : s.era === 'mughal' ? 50 : s.era === 'florence' ? 100 : s.era === 'joseon' ? 20 : s.era === 'persia' ? 10 : s.era === 'tudor' ? 48 : s.era === 'egypt' ? 30 : s.era === 'boston' ? 240 : s.era === 'paris' ? 100 : s.era === 'rio' ? 2500 : s.era === 'mongol' ? 5 : s.era === 'amsterdam' ? 100 : s.era === 'babylon' ? 180 : s.era === 'maya' ? 100 : s.era === 'bombay' ? 320 : s.era === 'heian' ? 50 : s.era === 'frontier' || s.era === 'chicago' || s.era === 'meiji' || s.era === 'ottoman' || s.era === 'qing' || s.era === 'russia' ? 100 : 4) : price(s, p.country, Math.abs(fx.cash));
    if (fx.cash > 0) { pay(s, p, amt, camp ? 'War' : 'Job', camp ? 'Earned on campaign' : sh.kind === 'match' ? 'Match bonus' : /kitchen|service/.test(sh.decks.join()) ? 'Tips' : 'Bonus & commission'); sh.earned += amt; out.push(`+${money(s, amt)}`); }
    else { const take = Math.min(amt, Math.max(0, p.cash)); if (take) pay(s, p, -take, 'Job', 'Out of my own pocket at work'); sh.earned -= take; out.push(`−${money(s, take)}`); }
  }
  const sk = fx.skill ?? (ok ? 1 : 0);
  if (sk) {
    if (sh.kind === 'job' && j) j.skill = Math.round(clamp(skillOf(s, p) + sk));
    if (sh.kind === 'match' && fc) fc.skill = Math.round(clamp(fc.skill + (sk > 0 ? 1 : 0)));
    if (camp && sk > 0 && camp.role !== 'sutler') { const k = camp.role === 'archer' ? 'archery' : camp.role === 'gladiator' ? 'gladiator' : 'arms'; p.skills[k] = Math.min(100, Math.round(((p.skills[k] ?? 0) + 0.8) * 10) / 10); }
  }
  if (camp) {
    if (fx.valour) { camp.valour += fx.valour; out.push(`Valour +${fx.valour}`); }
    if (fx.plunder) { camp.plunder += fx.plunder; out.push(`Plunder +${fx.plunder}`); }
    if (fx.ransom) { camp.ransom += 1; out.push('A prisoner for ransom'); }
    if (fx.slain && R(s).chance(fx.slain)) { camp.fell = true; sh.ko = 'loss'; out.push('Struck down'); }
    if (p.stats.health <= 0) { camp.fell = true; sh.ko = 'loss'; }
  }
  const rel = (id: string | undefined, d: number | undefined) => { if (!id || !d) return; const o = s.people[id]; if (o?.alive) feel(s, o, p, d); };
  rel(sh.names.bossId, fx.boss);
  rel(sh.names.coId, fx.co);
  if (fx.boss && sh.names.bossId) out.push(`${sh.names.boss} ${fx.boss > 0 ? '👍' : '👎'}`);
  if (fx.n) { const k = `w_${fx.n}`; p.flags[k] = (p.flags[k] ?? 0) + 1; }
  if (fx.injury) { injure(s, p, fx.injury, fx.injury === 'concussion' ? 35 : 45); out.push(`Injury: ${fx.injury.replace('broken', 'broken ')}`); counter(s, 'workInjuries'); }
  if (fx.case) {
    const wc: WorkCase = { kind: fx.case, y: s.year, sev: fx.sev ?? 0.5, track: sh.track, text: '' };
    (p.cases ??= []).push(wc);
    out.push(fx.case === 'commendation' ? 'Commendation pending' : fx.case === 'review' ? 'Review coming' : 'This will have consequences');
  }
  if (SHIFT_FX[sh.kind]) out.push(...SHIFT_FX[sh.kind]!(s, sh, fx));
  if (fx.pts) sh.score += fx.pts;
  if (fx.remorse) sh.remorse = true;
  if (fx.pts !== undefined && fx.pts <= -10) sh.deal = true;
  const pr = p.justice.prison;
  if (pr) {
    if (fx.beh) { pr.behaviour = Math.round(clamp(pr.behaviour + fx.beh)); out.push(`Behaviour ${sign(fx.beh)}`); }
    if (fx.resp) { pr.respect = Math.round(clamp((pr.respect ?? 30) + fx.resp)); out.push(`Respect ${sign(fx.resp)}`); }
    if (fx.gang === 'join') { pr.gang = true; out.push('Joined a gang'); }
    if (fx.gang === 'leave') { pr.gang = false; out.push('Out of the gang'); }
    if (fx.years) { pr.sentence += fx.years; out.push(`+${fx.years} year${fx.years > 1 ? 's' : ''} on your sentence`); }
  }
  return out;
}

export function shiftChoose(s: GameState, p: Person, idx: number): { text: string; ok: boolean; fx: string[]; done: boolean } {
  const sh = s.shift;
  if (!sh) return { text: 'Not working right now.', ok: false, fx: [], done: true };
  const card = shiftCard(sh.cards[sh.step] ?? '');
  const choice = card?.choices[idx];
  if (!card || !choice) return { text: 'Not possible.', ok: false, fx: [], done: sh.step >= sh.cards.length };
  const ok = R(s).chance(chanceOf(s, p, choice.use, choice.dc));
  const [t, fx] = ok || !choice.fail ? choice.ok : choice.fail;
  const text = fill(t, sh.names);
  const fxs = applyFx(s, p, sh, fx, ok || !choice.fail);
  if (ok || !choice.fail) sh.ok += 1;
  sh.notes.push(`${card.title}: ${text}`);
  s.shiftSeen = [...(s.shiftSeen ?? []), card.id].slice(-24);
  sh.step += 1;
  if (fx.ko) sh.ko = fx.ko;
  if (sh.ko) sh.step = sh.cards.length;
  sh.last = { text, ok: ok || !choice.fail, fx: fxs };
  return { text, ok: ok || !choice.fail, fx: fxs, done: sh.step >= sh.cards.length };
}

/** Wrap up: the summary, the effort it counts as, and the journal line. */
export function finishShift(s: GameState, p: Person, walkedOut = false): string {
  const sh = s.shift;
  if (!sh) return 'Not working right now.';
  delete s.shift;
  const rng = R(s);
  if (sh.kind === 'match') return finishMatch(s, p, sh, walkedOut);
  if (sh.kind === 'trial') return finishTrial(s, p, sh);
  if (sh.kind === 'prison') return finishPrisonDay(s, p, sh);
  if (CAMP_KINDS.includes(sh.kind)) { const hook = SHIFT_HOOKS[sh.kind]; return hook ? hook(s, p, sh) : 'It is over.'; }
  const j = p.job;
  if (!j) return 'The shift ended.';
  if (walkedOut) {
    j.perf = Math.round(clamp(j.perf - 8));
    log(s, 'I walked out in the middle of a shift.', 'bad');
    return 'I walked out of my shift. That will not be forgotten.';
  }
  const total = sh.cards.length;
  const good = sh.ok >= Math.ceil(total / 2);
  if (good) use(s, 'work'); // a good shift counts as working hard this year
  j.shifts = (j.shifts ?? 0) + 1;
  ext(p, 'stress', 2);
  const verdict = sh.perf >= 15 ? 'an outstanding shift' : sh.perf >= 6 ? 'a good shift' : sh.perf >= 0 ? 'an ordinary shift' : sh.perf > -10 ? 'a rough shift' : 'a disastrous shift';
  log(s, `I worked ${verdict} as ${jobTitle(p)}${sh.earned > 0 ? ` and took home ${money(s, sh.earned)} extra` : ''}.`, sh.perf >= 6 ? 'good' : sh.perf < 0 ? 'bad' : 'neutral');
  if (sh.perf >= 15 && rng.chance(0.4)) { const bonus = Math.round(j.salary * rng.float(0.005, 0.02)); if (bonus > 0) { pay(s, p, bonus, 'Job', 'Spot bonus'); return `${cap(verdict)} — ${sh.ok}/${total} went well. My manager gave me a ${money(s, bonus)} spot bonus.`; } }
  return `${cap(verdict)} — ${sh.ok}/${total} went well. Performance ${sh.perf >= 0 ? '+' : ''}${sh.perf}.`;
}
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

function finishMatch(s: GameState, p: Person, sh: ActiveShift, walkedOut: boolean): string {
  const fc = p.fameCareer;
  if (!fc) return 'The match ended.';
  const rng = R(s);
  const opp = sh.opp!;
  let win: boolean;
  if (walkedOut) win = false;
  else if (sh.ko) win = sh.ko === 'win';
  else win = sh.score > 0 || (sh.score === 0 && rng.chance(0.5));
  const team = ['football', 'basketball', 'cricket'].includes(sh.decks[0]!);
  fc.extra.wins = Number(fc.extra.wins ?? 0) + (win ? 1 : 0);
  fc.extra.losses = Number(fc.extra.losses ?? 0) + (win ? 0 : 1);
  fc.extra.form = Math.round(clamp(Number(fc.extra.form ?? 0) + (win ? 8 : -6), -40, 40));
  let money_ = 0;
  if (win) {
    const purse = team ? Math.round(Number(fc.extra.salary ?? 0) * 0.015) : price(s, p.country, 400 * Math.pow(fc.level + 1, 2.3));
    if (purse > 0) { pay(s, p, purse, 'Fame', team ? `Win bonus vs ${opp.name}` : `Prize money vs ${opp.name}`); money_ = purse; }
    fc.fans += Math.round((fc.level + 1) * (fc.level + 1) * rng.int(40, 400) * (sh.ko ? 2 : 1));
    stat(p, 'happiness', sh.ko ? 8 : 5);
    counter(s, 'matchesWon');
  } else {
    stat(p, 'happiness', -4);
    if (sh.decks[0] === 'combat' && !team) { const purse = price(s, p.country, 120 * Math.pow(fc.level + 1, 2)); pay(s, p, purse, 'Fame', `Fight purse vs ${opp.name}`); money_ = purse; }
  }
  // repeated blows to the head add up
  if (sh.decks[0] === 'combat') { p.flags.headHits = (p.flags.headHits ?? 0) + (sh.ko === 'loss' ? 3 : win ? 1 : 2); if ((p.flags.headHits ?? 0) > 25) stat(p, 'smarts', -1); }
  const result = sh.ko ? (win ? `won by knockout` : `was knocked out`) : win ? 'won' : 'lost';
  log(s, `${team ? `We ${result === 'won' ? 'beat' : 'lost to'} ${opp.name}` : `I ${result} against ${opp.name}`}${money_ ? ` (${money(s, money_)})` : ''}.`, win ? 'good' : 'bad');
  if (win && sh.ko) addFact(s, p.id, 'news', `knocked out ${opp.name}`, true, [], 2);
  return `${win ? '🏆 Victory!' : 'Defeat.'} ${team ? `${fc.extra.team ?? 'We'} ${win ? 'beat' : 'lost to'} ${opp.name}` : `You ${result} against ${opp.name}`}.${money_ ? ` ${money(s, money_)}.` : ''} Record ${fc.extra.wins}–${fc.extra.losses}.`;
}

// ------------------------------------------------------------ consequences, settled when the year turns
export function shiftYearTick(s: GameState, p: Person): void {
  if (s.era !== 'modern' || !p.alive) return;
  if (s.shift) { const out = finishShift(s, p, s.shift.kind === 'job' || s.shift.kind === 'match'); void out; }
  const cases = p.cases;
  if (!cases?.length) return;
  const rng = R(s);
  const keep: WorkCase[] = [];
  for (const wc of cases) {
    if (wc.y >= s.year) { keep.push(wc); continue; }
    const tr = (() => { try { return track(wc.track); } catch { return undefined; } })();
    const fam = tr?.family ?? '';
    const still = p.job?.trackId === wc.track;
    switch (wc.kind) {
      case 'suit': {
        const lose = rng.chance(clamp(0.25 + wc.sev * 0.55 - skillOf(s, p) / 400, 0.05, 0.95));
        if (!lose) { log(s, 'The claim against me over something that happened at work was dismissed.', 'good'); break; }
        const damages = price(s, p.country, 4000 + wc.sev * 160000);
        const insured = fam === 'health' || fam === 'law';
        const mine = insured ? Math.round(damages * (wc.sev >= 0.8 ? 0.4 : 0.1)) : damages;
        pay(s, p, -mine, 'Legal', insured ? 'Professional negligence claim (insurance excess)' : 'Negligence claim damages');
        p.flags.suitsLost = (p.flags.suitsLost ?? 0) + 1;
        log(s, `I lost a negligence claim from my work and had to pay ${money(s, mine)}.`, 'bad');
        stat(p, 'happiness', -6); ext(p, 'stress', 8);
        if (still && p.job) p.job.perf = Math.round(clamp(p.job.perf - 10));
        if ((p.flags.suitsLost ?? 0) >= 3 && (fam === 'health' || fam === 'law')) {
          p.flags[fam === 'health' ? 'struckOff' : 'disbarred'] = s.year;
          if (p.job && track(p.job.trackId).family === fam) endJob(s, p, fam === 'health' ? 'Struck off' : 'Disbarred');
          log(s, fam === 'health' ? 'After repeated negligence findings I was struck off the medical register.' : 'After repeated findings against me I was disbarred.', 'bad');
          addFact(s, p.id, 'scandal', fam === 'health' ? 'was struck off as a medic' : 'was disbarred', true, [], 7);
        }
        break;
      }
      case 'inquiry': {
        const r = rng.next();
        const sev = wc.sev + (p.ext.karma < 30 ? 0.15 : 0);
        if (r < 0.1 + sev * 0.35) {
          if (still) endJob(s, p, 'Dismissed for misconduct');
          p.flags.policeBanned = s.year;
          log(s, 'A misconduct inquiry found against me. I was dismissed.', 'bad');
          addFact(s, p.id, 'scandal', 'was dismissed for misconduct', true, [], 7);
          if (sev >= 0.8 && rng.chance(0.35)) {
            p.justice.record.push({ crime: 'Misconduct in public office', year: s.year, outcome: 'Suspended sentence' });
            log(s, 'I was convicted of misconduct in public office and given a suspended sentence.', 'bad');
          }
          stat(p, 'happiness', -14);
        } else if (r < 0.35 + sev * 0.3) {
          if (still && p.job) p.job.perf = Math.round(clamp(p.job.perf - 22));
          log(s, 'A misconduct inquiry gave me a final written warning.', 'bad');
          ext(p, 'stress', 8);
        } else log(s, 'An inquiry into my conduct at work cleared me.', 'good');
        break;
      }
      case 'ethics': {
        if (wc.sev >= 0.8 && rng.chance(0.45)) {
          if (still) endJob(s, p, 'Disbarred');
          p.flags.disbarred = s.year;
          log(s, 'The regulator found I had acted dishonestly. I was struck off and can no longer practise law.', 'bad');
          addFact(s, p.id, 'scandal', 'was disbarred for dishonesty', true, [], 7);
          stat(p, 'happiness', -15);
        } else if (rng.chance(0.3 + wc.sev * 0.4)) {
          if (still && p.job) p.job.perf = Math.round(clamp(p.job.perf - 14));
          pay(s, p, -price(s, p.country, 1500 + wc.sev * 8000), 'Legal', 'Regulator’s fine');
          log(s, 'The professional regulator reprimanded and fined me.', 'bad');
        } else log(s, 'A professional complaint against me was not upheld.', 'good');
        break;
      }
      case 'inspection': {
        if (rng.chance(clamp(wc.sev, 0.05, 0.95))) {
          if (still && p.job) { p.job.perf = Math.round(clamp(p.job.perf - 12)); if (p.job.level >= 2 && rng.chance(0.3)) { endJob(s, p, 'Fired'); log(s, 'After a failed hygiene inspection, the owners let me go.', 'bad'); break; } }
          log(s, 'The kitchen failed its hygiene inspection. It was on the local news.', 'bad');
        } else log(s, 'The kitchen passed its inspection.', 'good');
        break;
      }
      case 'complaint': {
        if (still && p.job) p.job.perf = Math.round(clamp(p.job.perf - Math.round(4 + wc.sev * 10)));
        if (wc.sev >= 0.5) log(s, 'A complaint about me at work was upheld.', 'bad');
        break;
      }
      case 'commendation': {
        if (still && p.job) p.job.perf = Math.round(clamp(p.job.perf + 6));
        ext(p, 'fame', 1 + Math.round(wc.sev * 4)); ext(p, 'karma', 3);
        counter(s, 'commendations');
        log(s, `I received a ${wc.sev >= 0.4 ? 'bravery award' : 'commendation'} for my work.`, 'big');
        break;
      }
      case 'review': {
        if (wc.sev >= 0.6) { if (still && p.job) p.job.perf = Math.round(clamp(p.job.perf + 6)); ext(p, 'fame', 2); log(s, 'A glowing review of my cooking brought queues out of the door.', 'good'); }
        else { if (still && p.job) p.job.perf = Math.round(clamp(p.job.perf - 5)); log(s, 'A critic’s bad review of my cooking hit bookings hard.', 'bad'); }
        break;
      }
    }
  }
  p.cases = keep;
}

// ------------------------------------------------------------ your own trial
/** Start the trial itself (after you've chosen your lawyer). tier: how good your lawyer is. */
export function startTrial(s: GameState, p: Person, crimeIdx: number, tier: number): string {
  const rng = R(s);
  const ev = p.justice.case?.evidence ?? 70;
  const all = SHIFT_CARDS.filter((c) => c.deck === 'court');
  const pick = (id: string) => all.find((c) => c.id === `court.${id}`)!.id;
  const middle = rng.shuffle(['witness', 'character', 'deal']).slice(0, 2);
  const cards = [pick('bail'), pick('evidence'), ...middle.map(pick), pick('testify'), pick('closing')];
  s.shift = { kind: 'trial', track: 'court', decks: ['court'], cards, step: 0, score: 0, ok: 0, perf: 0, earned: 0, names: names(s, p), notes: [], opp: { name: 'the Crown', rating: ev }, tier, crime: crimeIdx };
  return 'My trial began.';
}

function finishTrial(s: GameState, p: Person, sh: ActiveShift): string {
  const rng = R(s);
  const c = CRIMES[sh.crime ?? 0] ?? CRIMES[0]!;
  const ev = sh.opp?.rating ?? 70;
  delete p.justice.case;
  if (sh.deal) {
    const years = Math.max(0, Math.round(rng.int(c.sentence[0], c.sentence[1]) * 0.45));
    const out = convict(s, p, c, years, 'I took the plea deal');
    log(s, out, 'bad');
    return out;
  }
  const lawyer = sh.tier ?? 35;
  const z = (lawyer * 0.45 + sh.score * 7 - ev * 0.85 - p.justice.heat * 0.15 + 8) / 12;
  const acquit = clamp(1 / (1 + Math.exp(-z)), 0.02, 0.92);
  if (rng.chance(acquit)) {
    p.justice.heat = Math.round(p.justice.heat * 0.5);
    p.flags.acquittals = (p.flags.acquittals ?? 0) + 1;
    stat(p, 'happiness', 12);
    log(s, `The jury found me NOT GUILTY of ${c.name.toLowerCase()}.`, 'big');
    return `NOT GUILTY. I walked out of court a free person.`;
  }
  let years = rng.int(c.sentence[0], c.sentence[1]) + Math.min(4, p.justice.record.length);
  if (sh.remorse) years = Math.round(years * 0.8);
  if (sh.score <= -4) years += 1;
  const out = convict(s, p, c, years, 'GUILTY');
  log(s, out, 'bad');
  return out;
}

// ------------------------------------------------------------ a day inside
export const PRISON_DAYS_PER_YEAR = 6;
export function prisonDayLock(s: GameState, p: Person): string | undefined {
  if (!p.justice.prison) return 'You are not in prison.';
  if (s.shift && s.shift.kind === 'prison') return undefined;
  if (s.shift) return 'Finish what you are doing first.';
  if (useCount(s, 'prisonday') >= PRISON_DAYS_PER_YEAR) return 'The days blur together. Wait for next year.';
  return undefined;
}
export function startPrisonDay(s: GameState, p: Person): string {
  const lock = prisonDayLock(s, p);
  if (lock) return lock;
  if (s.shift?.kind === 'prison') return 'Back to it.';
  use(s, 'prisonday');
  const pr = p.justice.prison!;
  pr.respect ??= 30;
  s.shift = { kind: 'prison', track: 'prison', decks: ['prison'], cards: draw(s, ['prison'], 0, 3), step: 0, score: 0, ok: 0, perf: 0, earned: 0, names: names(s, p), notes: [] };
  return 'Another day inside.';
}
function finishPrisonDay(s: GameState, p: Person, sh: ActiveShift): string {
  const pr = p.justice.prison;
  if (!pr) return 'The day ended.';
  // standing matters: low respect invites trouble, a gang brings both protection and heat
  const rng = R(s);
  if ((pr.respect ?? 30) < 15 && rng.chance(0.3)) { stat(p, 'health', -rng.int(4, 10)); log(s, 'With no one watching my back, I was jumped in the showers.', 'bad'); }
  if (pr.gang && rng.chance(0.15)) { pr.behaviour = Math.round(clamp(pr.behaviour - 8)); log(s, 'My gang dragged me into trouble with the guards.', 'bad'); }
  log(s, `A day in ${pr.facility}: ${sh.ok}/${sh.cards.length} went my way.`, sh.ok >= 2 ? 'neutral' : 'bad');
  return `Day done. Behaviour ${pr.behaviour}/100 · respect ${pr.respect ?? 30}/100${pr.gang ? ' · in a gang' : ''}.`;
}
