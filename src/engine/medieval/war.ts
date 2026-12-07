// The realm beyond the village (Medieval Life): the king’s wars and the
// commissions of array that filled his armies, campaigns played as a run of
// situations, the news of the realm as it reached the village, the poll taxes
// and the great rising of 1381, the village office of reeve, and the rare
// knighthood won on a battlefield.
import type { GameState, Person, ActiveShift } from '../types.js';
import { clamp } from '../rng.js';
import { R, player, person, ageOf, log, pay, stat, ext, money, fullName } from '../core.js';
import { dayStamp } from '../items.js';
import { playerDies } from '../sim.js';
import { cheatOn } from '../cheatflags.js';
import { survivesAll } from '../cheats.js';
import { addFact } from '../worldtick.js';
import { pickName, pickSurname } from '../people.js';
import { SHIFT_CARDS } from '../../content/shifts.js';
import { shiftNames, shiftView, shiftChoose, finishShift, SHIFT_HOOKS } from '../shifts.js';
import { CAMPAIGNS, ALT_CAMPAIGNS, CHRONICLE, kingIn, atWar, type Campaign, type ChronEffect } from '../../content/realm.js';
import { CALENDAR } from '../../content/medieval.js';
import { M, ext_, gain, household, awayDays, medDate, here, canSpend, passHours, type MedAction } from './life.js';

export type WarRole = 'archer' | 'billman' | 'sutler' | 'knight';
export interface MedWar {
  /** chronicle entries already told */
  seen: string[];
  /** Alternate History: this year’s rolled campaign (if any) */
  alt?: { y: number; c?: Campaign };
  /** the commission of array has picked you; answer by the deadline */
  summons?: { id: string; y: number; by: number };
  /** campaigns you volunteered for (by id) */
  volunteered?: string;
  served: { y: number; id: string; name: string; role: WarRole; result: string }[];
  knight?: { y: number; manor: string; rent: number };
  reeve?: { from: number; to: number; skim: number; rounds?: number; skimmed?: number; prev?: string };
  reeveOffer?: number;
  /** terms served as reeve */
  reeves?: number;
  rising?: 'open' | 'joined' | 'stayed' | 'warned';
  plague2?: number;
  wageLaw?: boolean;
}

/** Daily wages on campaign, in pence. */
export const WAR_PAY: Record<WarRole, number> = { knight: 24, archer: 3, billman: 2, sutler: 0 };
const SUBSTITUTE = 160 * 4; // 13s 4d
const SCUTAGE = 480 * 4; // £2
const EXCUSE_REEVE = 60 * 4; // 5s
const MANORS = ['Little Wenham', 'Coldharbour', 'Thorncombe Parva', 'Fenby', 'Hatherleigh', 'Westcote'];

export function war(s: GameState): MedWar {
  const x = ext_(s);
  return (x.war ??= { seen: [], served: [] });
}

/** The campaign the king is raising this year, if any. Reads only — the roll happens in the day tick. */
export function campaignFor(s: GameState, year = s.year): Campaign | undefined {
  if (ext_(s).history === 'historical') return CAMPAIGNS.find((c) => c.y === year);
  const a = war(s).alt;
  return a && a.y === year ? a.c : undefined;
}
function campaignById(s: GameState, id: string): Campaign | undefined {
  return CAMPAIGNS.find((c) => c.id === id) ?? (war(s).alt?.c?.id === id ? war(s).alt!.c : undefined);
}

export function isKnight(s: GameState): boolean { return !!war(s).knight; }
export function reeveInOffice(s: GameState): boolean { const r = war(s).reeve; return !!r && dayStamp(s) <= r.to; }

/** Can you march with an army at all? */
export function canServe(s: GameState, p: Person): string | undefined {
  const a = ageOf(s, p);
  if (a < 16) return 'You are too young to go to war.';
  if (a > 55) return 'You are too old for campaigning now.';
  if (p.stats.health < 40) return 'You are not fit enough to march.';
  if (ext_(s).pregnancy && p.gender === 'female') return 'Not while you are with child.';
  if (s.shift) return 'You are already away.';
  return undefined;
}
export function roleFor(s: GameState, p: Person): WarRole {
  if (war(s).knight) return 'knight';
  if (p.gender !== 'male') return 'sutler';
  return (p.skills.archery ?? 0) >= 25 ? 'archer' : 'billman';
}
const ROLE_NAME: Record<WarRole, string> = { knight: 'a knight with your own small retinue', archer: 'an archer', billman: 'a foot soldier with a bill', sutler: 'a sutler following the army' };

/** Is the king recruiting right now? (from 40 days before the army sails until it does) */
export function recruiting(s: GameState): Campaign | undefined {
  const c = campaignFor(s);
  if (!c) return undefined;
  const d = M(s).doy;
  return d >= Math.max(0, c.start - 40) && d < c.start ? c : undefined;
}
function servedIn(s: GameState, id: string): boolean { return war(s).served.some((q) => q.id === id && q.y === s.year) || war(s).volunteered === `${s.year}:${id}`; }

// ------------------------------------------------------------ the campaign itself
function pickCard(s: GameState, deck: string, taken: string[]): string | undefined {
  const pool = SHIFT_CARDS.filter((c) => c.deck === deck && !taken.includes(c.id));
  return pool.length ? R(s).pick(pool).id : undefined;
}

export function startCampaign(s: GameState, p: Person, how: 'levy' | 'volunteer' | 'forced'): string {
  const c = campaignFor(s) ?? (war(s).summons ? campaignById(s, war(s).summons!.id) : undefined);
  if (!c) return 'There is no army being raised.';
  const why = canServe(s, p);
  if (why) return why;
  const rng = R(s);
  const w = war(s);
  const role = roleFor(s, p);
  const decks = role === 'sutler'
    ? ['war_march', 'war_sutler', 'war_sutler', 'war_baggage', 'war_sutler']
    : ['war_march', ...rng.shuffle(['war_raid', 'war_camp']), 'war_named', 'war_after'];
  const cards: string[] = [];
  for (const d of decks) {
    const id = d === 'war_named' ? `war_named.${c.card}` : pickCard(s, d, cards);
    if (id) cards.push(id);
  }
  const fit = p.ext.fitness ?? 50;
  const tier = role === 'knight' ? Math.max(55, p.skills.arms ?? 0) : role === 'archer' ? p.skills.archery ?? 0 : role === 'billman' ? Math.max(15, p.skills.arms ?? 0) : 35 + p.stats.smarts / 5;
  const names = shiftNames(s, p);
  names.boss = `Sir ${pickName(s, p.country, 'male')} ${pickSurname(s, p.country)}`;
  const comrade = Object.values(s.people).find((o) => o.alive && o.id !== p.id && o.gender === 'male' && o.city === p.city && ageOf(s, o) >= 18 && ageOf(s, o) <= 40 && !['parent', 'child', 'spouse', 'sibling'].includes(p.rels[o.id]?.kind ?? ''));
  if (comrade) { names.co = comrade.first; names.coId = comrade.id; }
  s.shift = {
    kind: 'campaign', track: 'war', decks, cards, step: 0, score: 0, ok: 0, perf: 0, earned: 0, names, notes: [],
    tier: Math.round(clamp(tier + (fit - 50) / 5 + w.served.length * 4)),
    camp: { id: c.id, name: c.name, where: c.where, days: c.days, kind: c.kind, won: c.won, role, how, valour: 0, plunder: 0, ransom: 0 },
  };
  delete w.summons;
  if (how === 'volunteer') w.volunteered = `${s.year}:${c.id}`;
  log(s, `I ${how === 'forced' ? 'was marched off in chains to join' : how === 'levy' ? 'answered the commission of array and marched with' : 'took service in'} ${c.name} as ${ROLE_NAME[role]}.`, 'neutral');
  return 'CAMPAIGN';
}

/** Plunder brought home: some in goods, some sold to the merchants who follow every army. */
const LOOT: [string, number][] = [['m_silver_spoon', 3], ['m_brooch', 3], ['m_gold_ring', 2], ['m_fine_cloth', 3], ['m_noble', 2], ['m_silver_cup', 1], ['m_captured_sword', 2], ['m_gilt_chalice', 1]];
function loot(s: GameState, p: Person, camp: NonNullable<ActiveShift['camp']>): string[] {
  const rng = R(s);
  const out: string[] = [];
  for (let i = 0; i < camp.plunder; i++) {
    if (rng.chance(0.45)) { const d = rng.int(10, 60); pay(s, p, d * 4, 'War', `Plunder sold in the camp market (${camp.name})`); out.push(`${d}d in coin`); continue; }
    const total = LOOT.reduce((t, [, w]) => t + w, 0);
    let r = rng.float(0, total);
    let id = LOOT[0]![0];
    for (const [k, w] of LOOT) { r -= w; if (r <= 0) { id = k; break; } }
    const n = id === 'm_noble' ? rng.int(1, 3) : 1;
    gain(s, p, id, n, `Brought home from ${camp.where}, ${s.year}`, 60);
    out.push(n > 1 ? `${n} gold nobles` : id.replace('m_', '').replace(/_/g, ' '));
  }
  return out;
}

function finishCampaign(s: GameState, p: Person, sh: ActiveShift): string {
  const camp = sh.camp! as NonNullable<ActiveShift['camp']> & { role: WarRole };
  const rng = R(s);
  const w = war(s);
  const m = M(s);
  if (camp.fell || p.stats.health <= 0) {
    w.served.push({ y: s.year, id: camp.id, name: camp.name, role: camp.role, result: 'fell' });
    if (survivesAll(s, p)) { p.stats.health = Math.max(p.stats.health, 15); camp.fell = false; }
    else {
      playerDies(s, `Killed in battle — ${camp.name}`);
      return `You fell in ${camp.where}. Your name was read out at Mass in ${m.village} when the survivors came home.`;
    }
  }
  // the long absence: the household keeps the holding going
  const notes = awayDays(s, camp.days);
  if (!p.alive) return `You never came home from ${camp.where}. ${notes.slice(-2).join(' ')}`.trim();
  const lines: string[] = [];
  // wages, often short-paid
  const share = camp.how === 'forced' ? 0.6 : rng.float(0.7, 1);
  const wages = Math.round(WAR_PAY[camp.role] * camp.days * share) * 4;
  if (wages > 0) { pay(s, p, wages, 'War', `Wages for ${camp.name}`); lines.push(`Wages: ${money(s, wages)}${share < 0.9 ? ' (the rest is still owed by the Exchequer)' : ''}.`); }
  const got = loot(s, p, camp);
  if (got.length) lines.push(`Plunder: ${got.join(', ')}.`);
  for (let i = 0; i < camp.ransom; i++) {
    const v = Math.round(rng.int(2, 20) * 240 * 4 * 2 / 3); // the captain takes his third
    pay(s, p, v, 'War', `Ransom of a French prisoner (${camp.name})`);
    lines.push(`A ransom of ${money(s, v)} for your prisoner.`);
  }
  gain(s, p, 'm_livery_badge', 1, `Worn on ${camp.name}, ${s.year}`, 60);
  m.rep.village = clamp(m.rep.village + 3);
  m.rep.lord = clamp(m.rep.lord + (camp.how === 'forced' ? 1 : 4));
  ext(p, 'confidence', 4);
  stat(p, 'happiness', camp.won ? 6 : -2);
  const result = camp.won ? 'victory' : 'came home';
  w.served.push({ y: s.year, id: camp.id, name: camp.name, role: camp.role, result });
  p.flags.campaigns = (p.flags.campaigns ?? 0) + 1;
  addFact(s, p.id, 'war', `served in ${camp.name}`, true, [], 4);
  // a knighthood on the field — rare, and only for deeds people saw
  if (camp.role !== 'sutler' && camp.role !== 'knight' && p.gender === 'male' && camp.won && camp.valour >= 4 && rng.chance(Math.min(0.25, 0.05 + (camp.valour - 4) * 0.05))) {
    const manor = rng.pick(MANORS);
    w.knight = { y: s.year, manor, rent: rng.int(6, 12) * 240 * 4 };
    m.status = 'free';
    ext_(s).owed = 0;
    p.flags.knight = 1;
    log(s, `For my deeds in ${camp.where} I was knighted on the field. I am Sir ${p.first} ${p.last} now, and the king has granted me the small manor of ${manor}.`, 'big');
    addFact(s, p.id, 'honour', `was knighted on the field in ${camp.where}`, true, [], 9);
    lines.push(`You were KNIGHTED for your valour and granted the manor of ${manor} (${money(s, w.knight.rent)} a year in rents). You are a free man.`);
  }
  log(s, `I came home from ${camp.name} after ${camp.days} days away. ${camp.won ? 'We had the victory.' : 'It was a hard, hungry business.'}`, camp.won ? 'good' : 'neutral');
  return [`After ${camp.days} days away, you came home from ${camp.where}.`, ...lines, ...notes.slice(-3)].join(' ');
}
SHIFT_HOOKS.campaign = finishCampaign;

/** Routine fallback: if the days are skipped mid-campaign, follow orders and take the safest course. */
export function autoCampaign(s: GameState): string {
  const p = player(s);
  let guard = 0;
  while (s.shift?.kind === 'campaign' && guard++ < 12) {
    const v = shiftView(s, p);
    if (!v || v.done || !v.card) break;
    let best = 0;
    v.choices.forEach((c, i) => { if (c.chance > v.choices[best]!.chance) best = i; });
    shiftChoose(s, p, best);
  }
  return s.shift?.kind === 'campaign' ? finishShift(s, p) : '';
}

// ------------------------------------------------------------ dodging the levy
function dodge(s: GameState, p: Person, unanswered: boolean): string {
  const w = war(s);
  const m = M(s);
  const rng = R(s);
  const sm = w.summons;
  delete w.summons;
  const r = rng.float(0, 1);
  if (r < 0.25 && !canServe(s, p) && sm && campaignById(s, sm.id)) {
    m.rep.lord = clamp(m.rep.lord - 10);
    log(s, 'The constable and two of the lord’s men found me and marched me off to join the levy in chains.', 'big');
    w.summons = sm; // startCampaign looks the campaign up from it
    const res = startCampaign(s, p, 'forced');
    if (res === 'CAMPAIGN') return 'CAMPAIGN';
    delete w.summons;
  }
  if (r < 0.7) {
    m.rep.lord = clamp(m.rep.lord - 8);
    m.obligations.push({ id: `ob${dayStamp(s)}lv`, kind: 'fine', label: 'Fine for failing to answer the commission of array', due: dayStamp(s) + 30, amount: SUBSTITUTE, done: 0, state: 'open' });
    log(s, `${unanswered ? 'I never answered the summons.' : 'I hid in the forest until the levy had gone.'} The commissioners fined me ${money(s, SUBSTITUTE)}.`, 'bad');
    return `The levy marched without you, but the commissioners noticed. You are fined ${money(s, SUBSTITUTE)}.`;
  }
  m.rep.lord = clamp(m.rep.lord - 3);
  log(s, 'The levy marched without me. Nobody came looking.', 'neutral');
  return 'You kept out of sight until the levy had marched. Nobody came looking.';
}

// ------------------------------------------------------------ the day’s news and duties
export function warDayTick(s: GameState, lines: string[]): void {
  const p = player(s);
  if (!p.alive) return;
  const m = M(s);
  const x = ext_(s);
  const w = war(s);
  const rng = R(s);
  const today = dayStamp(s);
  // Alternate History rolls its own wars
  if (x.history !== 'historical' && (!w.alt || w.alt.y !== s.year)) {
    let c: Campaign | undefined;
    if (rng.chance(atWar(s.year) ? 0.4 : 0.1)) { const a = rng.pick(ALT_CAMPAIGNS); c = { ...a, id: `${a.id}${s.year}`, y: s.year, start: rng.int(110, 220), won: rng.chance(0.6) }; }
    w.alt = { y: s.year, ...(c ? { c } : {}) };
  }
  // news of the realm (Historical Mode)
  if (x.history === 'historical') {
    for (const c of CHRONICLE) {
      if (c.y !== s.year || c.doy !== m.doy || w.seen.includes(c.id)) continue;
      w.seen.push(c.id);
      log(s, c.text, c.tone);
      lines.push(c.text);
      chronicleFx(s, p, c.fx);
    }
  }
  // the second pestilence, worst among the young
  if (w.plague2 === s.year && m.doy >= 120 && m.doy <= 300) {
    for (const o of Object.values(s.people)) {
      if (!o.alive || o.id === p.id || o.city !== m.village || ageOf(s, o) > 25) continue;
      const fam = p.rels[o.id] && ['parent', 'child', 'spouse', 'sibling'].includes(p.rels[o.id]!.kind);
      if (fam && cheatOn(s, 'protectFamily')) continue;
      if (rng.chance(0.0016)) {
        o.alive = false; o.deathYear = s.year; o.deathCause = 'The second pestilence';
        if (p.rels[o.id]) lines.push(`${fullName(o)} died of the pestilence.`);
        if (fam) { log(s, `My ${p.rels[o.id]!.kind} ${o.first} died in the second pestilence.`, 'bad'); stat(p, 'happiness', -20); }
      }
    }
  }
  // the king’s army: recruiting, and the commission of array
  const c = campaignFor(s);
  if (c && !s.shift) {
    if (m.doy === Math.max(0, c.start - 40)) {
      const t = `Captains are recruiting in Kingsford for ${c.name}. Archers are paid ${WAR_PAY.archer}d a day.`;
      lines.push(t);
      m.events.push({ d: today, t });
    }
    const issue = Math.max(1, c.start - 30);
    if (m.doy === issue && !servedIn(s, c.id)) {
      const eligible = !canServe(s, p) && p.gender === 'male' && !reeveInOffice(s);
      const chance = w.knight ? 1 : clamp(0.3 - (m.rep.lord - 50) / 250, 0.1, 0.55);
      if (eligible && rng.chance(chance)) {
        w.summons = { id: c.id, y: s.year, by: today + Math.max(5, c.start - m.doy - 2) };
        log(s, w.knight ? `The king’s writ came: as lord of ${w.knight.manor} I am summoned to serve in ${c.name} with my men, or pay scutage.` : `The commissioners of array came to ${m.village} to choose men for ${c.name}. The lot fell on me.`, 'big');
        lines.push('You are summoned to the war. Answer the commission before the levy marches.');
      } else lines.push(`The commissioners of array chose men from ${m.village} for ${c.name}.`);
    }
  }
  if (w.summons && today > w.summons.by && !s.shift) lines.push(dodge(s, p, true).replace('CAMPAIGN', 'The constable came for you.'));
  // Michaelmas: the reeve is chosen, the reeve’s accounts are audited, a knight’s rents come in
  if (m.doy === 271) michaelmas(s, p, lines);
  if (w.reeveOffer && today > w.reeveOffer) { delete w.reeveOffer; lines.push(takeReeve(s, p)); }
  // the rising of 1381
  if (w.rising === 'open' && s.year === 1381 && m.doy >= 166) { w.rising = 'stayed'; m.rep.lord = clamp(m.rep.lord + 3); log(s, 'I kept my head down through the rising.', 'neutral'); }
  if (w.rising === 'joined' && s.year === 1381 && m.doy === 200) reprisals(s, p, lines);
}

function chronicleFx(s: GameState, p: Person, fx: ChronEffect | undefined): void {
  const w = war(s);
  const m = M(s);
  if (!fx) return;
  if (fx === 'polltax4' || fx === 'polltax12') {
    const min = fx === 'polltax4' ? 14 : 15;
    const heads = household(s, p).filter((h) => ageOf(s, h) >= min).length;
    const per = fx === 'polltax4' ? 16 : 48;
    if (heads > 0) m.obligations.push({ id: `ob${dayStamp(s)}pt`, kind: 'fine', label: `The poll tax of ${s.year} (${heads} head${heads > 1 ? 's' : ''} at ${per / 4}d)`, due: dayStamp(s) + 45, amount: heads * per, done: 0, state: 'open' });
  }
  if (fx === 'plague2') w.plague2 = s.year;
  if (fx === 'labourers') w.wageLaw = true;
  if (fx === 'rising' && ageOf(s, p) >= 16) w.rising = 'open';
}

function michaelmas(s: GameState, p: Person, lines: string[]): void {
  const w = war(s);
  const m = M(s);
  const rng = R(s);
  const today = dayStamp(s);
  if (w.knight) { pay(s, p, w.knight.rent, 'Rents', `Rents from the manor of ${w.knight.manor}, ${s.year}`); lines.push(`Your steward brought the Michaelmas rents from ${w.knight.manor}: ${money(s, w.knight.rent)}.`); }
  const r = w.reeve;
  if (r && today >= r.to - 1) {
    // the steward audits the reeve’s account
    p.flags.reeve = (p.flags.reeve ?? 0) + 1;
    const caught = r.skim > 0 && rng.chance(clamp(0.2 + r.skim / 3000, 0, 0.8));
    if (caught) {
      m.rep.lord = clamp(m.rep.lord - 20);
      m.obligations.push({ id: `ob${today}ra`, kind: 'fine', label: 'Fine for false accounts as reeve', due: today + 30, amount: r.skim * 2, done: 0, state: 'open' });
      log(s, `The steward found the holes in my accounts as reeve. I was fined ${money(s, r.skim * 2)} and disgraced at the manor court.`, 'bad');
      lines.push('The steward found the holes in your accounts.');
    } else {
      m.rep.lord = clamp(m.rep.lord + 8);
      log(s, 'My year as reeve ended. The steward passed my account without a mark.', 'good');
      lines.push('Your year as reeve is over; the steward passed your account.');
    }
    const prev = r.prev && person(s, r.prev)?.alive ? r.prev : undefined;
    if (prev) m.reeve = prev;
    delete w.reeve;
    return;
  }
  if (!w.reeve && !w.knight && p.gender === 'male' && ageOf(s, p) >= 21 && ageOf(s, p) <= 60) {
    const chance = clamp(0.1 + (m.rep.village - 50) / 300, 0.03, 0.3) * (m.status === 'free' ? 0.4 : 1) * (w.reeves ? 0.5 : 1);
    if (rng.chance(chance)) {
      w.reeveOffer = today + 7;
      log(s, 'At the Michaelmas court the villagers chose me as reeve for the coming year.', 'big');
      lines.push('You have been chosen as reeve. Take the oath, or pay to be excused.');
    }
  }
}

function takeReeve(s: GameState, p: Person): string {
  const w = war(s);
  const m = M(s);
  const today = dayStamp(s);
  // the reeve’s year runs to the next Michaelmas court
  const toMichaelmas = m.doy <= 271 ? 271 - m.doy : 365 - (m.doy - 271);
  w.reeve = { from: today, to: today + Math.max(30, toMichaelmas), skim: 0, prev: m.reeve };
  w.reeves = (w.reeves ?? 0) + 1;
  m.reeve = p.id;
  ext_(s).owed = 0;
  m.rep.village = clamp(m.rep.village + 4);
  log(s, `I took the oath as reeve of ${m.manor} for the year. No week-work and no rent for me, but every shortfall in the dues is my problem now.`, 'good');
  addFact(s, p.id, 'office', `served as reeve of ${m.manor}`, true, [], 4);
  return 'You are the reeve for the year: excused week-work and rent, answerable for the manor’s dues.';
}

function reprisals(s: GameState, p: Person, lines: string[]): void {
  const m = M(s);
  const rng = R(s);
  const r = rng.float(0, 1);
  if (r < 0.08 && !survivesAll(s, p)) {
    log(s, 'The king’s justices named me as a ringleader of the rising.', 'bad');
    playerDies(s, 'Hanged after the rising of 1381');
    lines.push('You were hanged as a rebel.');
    return;
  }
  if (r < 0.45) {
    m.obligations.push({ id: `ob${dayStamp(s)}rv`, kind: 'fine', label: 'Fine for taking part in the rising', due: dayStamp(s) + 40, amount: 240 * 4, done: 0, state: 'open' });
    log(s, `The justices fined me ${money(s, 240 * 4)} for my part in the rising.`, 'bad');
    lines.push('The justices fined you for your part in the rising.');
    return;
  }
  log(s, 'The justices passed over me. I was lucky; others from the county were hanged.', 'neutral');
}

// ------------------------------------------------------------ actions
export function warActions(s: GameState, p: Person): MedAction[] {
  const out: MedAction[] = [];
  const add = (id: string, label: string, group: string, hours: number, locked?: string, hint?: string) => out.push({ id, label, group, hours, ...(locked ? { locked } : {}), ...(hint ? { hint } : {}) });
  const w = war(s);
  const m = M(s);
  const at = here(s);
  const G = 'The king’s war';
  if (s.shift?.kind === 'campaign') { add('w_continue', `Continue the campaign: ${s.shift.camp?.name ?? 'the war'}`, G, 0); return out; }
  if (w.summons) {
    const c = campaignById(s, w.summons.id);
    const name = c?.name ?? 'the king’s war';
    add('w_answer', `Answer the summons and march in ${name}`, G, 0, canServe(s, p), `As ${ROLE_NAME[roleFor(s, p)]}, ${WAR_PAY[roleFor(s, p)]}d a day, about ${c?.days ?? 90} days away.`);
    if (w.knight) add('w_scutage', `Pay scutage instead of serving (${money(s, SCUTAGE)})`, G, 0, p.cash < SCUTAGE ? `You need ${money(s, SCUTAGE)} in your purse.` : undefined);
    else add('w_substitute', `Pay a substitute to go in your place (${money(s, SUBSTITUTE)})`, G, 0, p.cash < SUBSTITUTE ? `You need ${money(s, SUBSTITUTE)} in your purse.` : undefined);
    add('w_hide', 'Hide in the forest until the levy has marched', G, 0, undefined, 'You may be fined — or dragged off in chains.');
  } else {
    const c = recruiting(s);
    if (c && !servedIn(s, c.id)) {
      const lock = canServe(s, p) ?? (at !== 'town' ? `The captains are recruiting in Kingsford for ${c.name}.` : undefined);
      if (p.gender === 'male' || w.knight) add('w_enlist', `Take service in ${c.name} as ${ROLE_NAME[roleFor(s, p)]}`, G, 0, lock, `${WAR_PAY[roleFor(s, p)]}d a day and a share of the plunder, about ${c.days} days away.`);
      else add('w_enlist', `Follow ${c.name} as a sutler, selling food and ale`, G, 0, lock ?? (p.cash < 240 ? 'You need 5s in your purse to stock a cart.' : undefined), `About ${c.days} days away. Profitable, and dangerous.`);
    }
  }
  // Sunday archery at the butts
  if (at === 'green' && ageOf(s, p) >= 10) {
    const d = medDate(s);
    const holy = d.wd === 0 || CALENDAR.find((q) => q.doy === m.doy && q.kind !== 'quarter');
    add('w_butts', `Practise archery at the butts${(p.skills.archery ?? 0) ? ` (skill ${Math.round(p.skills.archery ?? 0)})` : ''}`, 'Pastimes', 2, !holy ? 'Archery practice is for Sundays and holy days, after Mass.' : canSpend(s, p, 2, 'medium'), 'The parish keeps a few bows by the church; your own longbow helps more.');
  }
  // village office
  if (w.reeveOffer) {
    add('w_reeve_yes', 'Take the oath as reeve for the year', 'Village office', 0);
    add('w_reeve_no', `Pay the lord to be excused (${money(s, EXCUSE_REEVE)})`, 'Village office', 0, p.cash < EXCUSE_REEVE ? `You need ${money(s, EXCUSE_REEVE)}.` : undefined);
  }
  if (reeveInOffice(s) && at === 'manor') {
    const r = w.reeve!;
    add('w_rounds', 'Do the reeve’s rounds: oversee the week-work, collect the dues', 'Village office', 4, (r.rounds ?? -99) > dayStamp(s) - 7 ? 'You did your rounds this week.' : canSpend(s, p, 4, 'medium'));
    add('w_skim', 'Keep back a little of the dues for yourself (2s)', 'Village office', 0.5, (r.skimmed ?? -99) > dayStamp(s) - 30 ? 'You have kept enough back this month — any more would show.' : undefined, 'The steward audits the account at Michaelmas.');
  }
  // the rising of 1381
  if (w.rising === 'open') {
    add('w_rise_join', 'Join the rising and march on London', 'The rising', 0);
    add('w_rise_stay', 'Keep your head down', 'The rising', 0);
    add('w_rise_warn', 'Warn the lord’s steward who is plotting', 'The rising', 0);
  }
  return out;
}

export function warAct(s: GameState, p: Person, id: string): string {
  const w = war(s);
  const m = M(s);
  const rng = R(s);
  switch (id) {
    case 'w_continue': return 'CAMPAIGN';
    case 'w_answer': return startCampaign(s, p, w.knight ? 'volunteer' : 'levy');
    case 'w_enlist': return startCampaign(s, p, 'volunteer');
    case 'w_substitute': case 'w_scutage': {
      const fee = id === 'w_scutage' ? SCUTAGE : SUBSTITUTE;
      pay(s, p, -fee, 'War', id === 'w_scutage' ? 'Scutage in place of service' : 'A substitute for the levy');
      const sm = w.summons;
      delete w.summons;
      if (sm) w.served.push({ y: s.year, id: sm.id, name: campaignById(s, sm.id)?.name ?? 'the war', role: roleFor(s, p), result: 'paid' });
      log(s, id === 'w_scutage' ? `I paid ${money(s, fee)} scutage rather than go to war.` : `I paid ${money(s, fee)} for a landless lad to go to the war in my place.`, 'neutral');
      return id === 'w_scutage' ? 'The Exchequer took your scutage. The king will hire a soldier with it.' : 'A landless young man from the next village will go in your place. You hope he comes back.';
    }
    case 'w_hide': return dodge(s, p, false);
    case 'w_butts': {
      const bow = Object.values(s.world.items).some((it) => it.owner === p.id && it.def === 'm_longbow');
      const k = p.skills.archery ?? 0;
      p.skills.archery = Math.min(100, Math.round((k + (bow ? 2 : 1.2) * (1 - k / 120)) * 10) / 10);
      passHours(s, p, 2, 'medium', true);
      ext(p, 'fitness', 0.5);
      m.rep.village = clamp(m.rep.village + 0.5);
      return rng.pick(['An afternoon at the butts behind the churchyard. Your arm aches; your arrows are grouping closer.', 'You shot against the smith’s boy for a farthing and won.', 'Two hundred paces, then two hundred and twenty. The old archers nodded.']);
    }
    case 'w_reeve_yes': delete w.reeveOffer; return takeReeve(s, p);
    case 'w_reeve_no': {
      delete w.reeveOffer;
      pay(s, p, -EXCUSE_REEVE, 'Fines', 'Fine to be excused the office of reeve');
      m.rep.village = clamp(m.rep.village - 3);
      log(s, 'I paid the lord to be excused from serving as reeve.', 'neutral');
      return 'You paid to be excused. Someone else will have to do it.';
    }
    case 'w_rounds': {
      const r = w.reeve!;
      r.rounds = dayStamp(s);
      passHours(s, p, 4, 'medium', true);
      pay(s, p, 8, 'Wages', 'Reeve’s fee');
      m.rep.lord = clamp(m.rep.lord + 2);
      m.rep.village = clamp(m.rep.village - 0.5);
      p.skills.farming = Math.min(100, (p.skills.farming ?? 0) + 0.5);
      return rng.pick(['You walked the demesne with your tally sticks, chivvying the week-workers and counting sheaves.', 'You collected the hens and eggs owed at Easter and wrote them on the tally.', 'Old Walter swore he had done his three days. The tally said otherwise.']);
    }
    case 'w_skim': {
      const r = w.reeve!;
      r.skimmed = dayStamp(s);
      r.skim += 96;
      pay(s, p, 96, 'Other', 'Kept back from the manor’s dues');
      ext(p, 'karma', -4);
      return 'A few pence here, a hen there. Nobody will miss it — unless the steward counts carefully.';
    }
    case 'w_rise_join': {
      w.rising = 'joined';
      p.flags.rebel1381 = 1;
      m.rep.lord = clamp(m.rep.lord - 25);
      m.rep.village = clamp(m.rep.village + 15);
      // the manor’s court rolls burn: fines and arrears go up in smoke
      const burned = m.obligations.filter((o) => o.kind === 'fine' && o.state !== 'paid').length;
      m.obligations = m.obligations.filter((o) => o.kind !== 'fine' || o.state === 'paid');
      ext_(s).owed = 0;
      log(s, 'I joined the rising. We burned the manor’s court rolls on the green and marched for London.', 'big');
      addFact(s, p.id, 'rising', 'marched with the rebels in 1381', true, [], 8);
      const notes = awayDays(s, 14);
      return `You marched with the commons to London. ${burned ? 'The court rolls — and your fines with them — went up in smoke before you left. ' : ''}${p.alive ? 'You came home after a fortnight, full of the king’s promise of freedom.' : ''} ${notes.slice(-2).join(' ')}`.trim();
    }
    case 'w_rise_stay': w.rising = 'stayed'; m.rep.lord = clamp(m.rep.lord + 3); log(s, 'I kept my head down through the rising.', 'neutral'); return 'You stayed home and kept your head down.';
    case 'w_rise_warn': {
      w.rising = 'warned';
      m.rep.lord = clamp(m.rep.lord + 25);
      m.rep.village = clamp(m.rep.village - 30);
      ext(p, 'karma', -10);
      pay(s, p, 80 * 4, 'Other', 'The steward’s reward');
      log(s, 'I told the steward who was plotting. Some of my neighbours will hang for it.', 'bad');
      return `The steward paid you ${money(s, 80 * 4)} and wrote down the names. The village will not forget.`;
    }
  }
  return 'Nothing happened.';
}

/** Summary for the realm panel. */
export function realmView(s: GameState): { king: string; war: boolean; campaign?: Campaign; recruiting?: Campaign; summons?: string; served: MedWar['served']; knight?: MedWar['knight']; reeve: boolean; rising?: MedWar['rising']; news: string[] } {
  const w = war(s);
  const c = campaignFor(s);
  const sm = w.summons ? campaignById(s, w.summons.id) : undefined;
  const news = CHRONICLE.filter((q) => w.seen.includes(q.id)).slice(-5).reverse().map((q) => `${q.y}: ${q.text}`);
  return {
    king: kingIn(s.year).name,
    war: ext_(s).history === 'historical' ? atWar(s.year) : !!c,
    ...(c ? { campaign: c } : {}),
    ...(recruiting(s) ? { recruiting: recruiting(s)! } : {}),
    ...(sm ? { summons: sm.name } : {}),
    served: w.served,
    ...(w.knight ? { knight: w.knight } : {}),
    reeve: reeveInOffice(s),
    ...(w.rising ? { rising: w.rising } : {}),
    news,
  };
}

