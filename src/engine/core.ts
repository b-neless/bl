// Shared helpers used by every system: ids, lookups, stats, journal, money.
import { Rng, clamp } from './rng.js';
import type { GameState, Person, Rel, RelKind, StatKey, ExtKey, Tone, Memory } from './types.js';
import { country } from '../content/world.js';
import { TRAIT_BY_ID, type ModKey } from '../content/catalog.js';

export function R(s: GameState): Rng {
  return new Rng(s.rng);
}

export function newId(s: GameState, prefix = 'p'): string {
  s.nextId += 1;
  return prefix + s.nextId.toString(36);
}

export function player(s: GameState): Person {
  const p = s.people[s.playerId];
  if (!p) throw new Error('Player missing');
  return p;
}

export function person(s: GameState, id: string | undefined): Person | undefined {
  return id ? s.people[id] : undefined;
}

export function ageOf(s: GameState, p: { birthYear: number; alive?: boolean; deathYear?: number }): number {
  const end = p.alive === false && p.deathYear !== undefined ? p.deathYear : s.year;
  return Math.max(0, end - p.birthYear);
}

/** Biological age: chronological age minus years skipped by Infinity Mode. */
export function bioAgeOf(s: GameState, p: Person): number {
  return Math.max(0, ageOf(s, p) - (p.bio ?? 0));
}

/** Chinese names (flag sf) put the family name first. */
export function fullName(p: Person): string {
  return p.flags?.sf ? `${p.last} ${p.first}` : `${p.first} ${p.last}`;
}

export function heShe(p: Person): string {
  return p.gender === 'male' ? 'he' : p.gender === 'female' ? 'she' : 'they';
}
export function himHer(p: Person): string {
  return p.gender === 'male' ? 'him' : p.gender === 'female' ? 'her' : 'them';
}
export function hisHer(p: Person): string {
  return p.gender === 'male' ? 'his' : p.gender === 'female' ? 'her' : 'their';
}
export function cap(t: string): string {
  return t.charAt(0).toUpperCase() + t.slice(1);
}

// ------------------------------------------------------------ stats
// a stat locked in Infinity Mode (flag `lock:<stat>`) can rise but never fall below its locked value
export function stat(p: Person, k: StatKey, d: number): void {
  const v = Math.round(clamp(p.stats[k] + d)); const lk = p.flags['lock:' + k];
  p.stats[k] = lk !== undefined && v < lk ? Math.max(p.stats[k], lk) : v;
}
export function ext(p: Person, k: ExtKey, d: number): void {
  const v = Math.round(clamp(p.ext[k] + d)); const lk = p.flags['lock:' + k];
  p.ext[k] = lk !== undefined && v < lk ? Math.max(p.ext[k], lk) : v;
}
export function mod(p: Person, key: ModKey): number {
  let m = 0;
  for (const t of p.traits) m += TRAIT_BY_ID[t]?.mods[key] ?? 0;
  return m;
}
export function hasTrait(p: Person, t: string): boolean {
  return p.traits.includes(t);
}

// ------------------------------------------------------------ journal
export function log(s: GameState, t: string, tone: Tone = 'neutral'): void {
  let y = s.journal[s.journal.length - 1];
  const p = player(s);
  const age = ageOf(s, p);
  if (!y || y.year !== s.year) {
    y = { year: s.year, age, lines: [] };
    s.journal.push(y);
  }
  y.lines.push({ t, tone });
}

// ------------------------------------------------------------ money
/** Convert a US-level price into local minor units for a person's country. */
export function price(s: GameState, countryId: string, usd: number): number {
  const c = country(countryId);
  return Math.round(usd * c.fx * c.price * s.econ.priceLevel * 100);
}
/** Convert a US-level wage into local minor units. */
export function wage(s: GameState, countryId: string, usd: number): number {
  const c = country(countryId);
  return Math.round(usd * c.fx * c.wage * s.econ.priceLevel * 100);
}
export function toUsd(s: GameState, countryId: string, cents: number): number {
  const c = country(countryId);
  return cents / 100 / c.fx / s.econ.priceLevel;
}
export function currencyOf(p: Person): string {
  return country(p.country).currency;
}

/** Move money in or out of a person's cash. Records a transaction for the player. */
export function pay(s: GameState, p: Person, amount: number, cat: string, desc: string): void {
  const amt = Math.round(amount);
  if (!Number.isFinite(amt)) throw new Error('Non-finite money: ' + desc);
  p.cash += amt;
  if (p.id === s.playerId && amt !== 0) {
    s.ledger.push({ y: s.year, amt, cat, d: desc });
    s.ledgerCount = (s.ledgerCount ?? 0) + 1;
    if (s.ledger.length > 4000) s.ledger.splice(0, s.ledger.length - 4000);
    if (amt > 0 && (cat === 'Salary' || cat === 'Business' || cat === 'Royalties' || cat === 'Fame')) {
      p.flags.lifetimeEarnings = (p.flags.lifetimeEarnings ?? 0) + amt;
    }
  }
}

export function canAfford(p: Person, amount: number): boolean {
  return p.cash >= amount;
}

export function netWorth(s: GameState, p: Person): number {
  let w = p.cash + p.savings;
  for (const a of p.assets) w += a.value;
  for (const l of p.loans) w -= l.balance;
  w += businessWorth(s, p);
  for (const [id, n] of Object.entries(p.shares)) {
    const co = s.econ.companies.find((c) => c.id === id);
    if (co && co.alive) w += Math.round((co.price * n * localFxFactor(s, p)));
  }
  return Math.round(w);
}

/** Value of the family's stakes in businesses owned by this person. */
export function businessWorth(s: GameState, p: Person): number {
  let w = 0;
  for (const b of Object.values(s.businesses ?? {})) if (b.ownerId === p.id && !b.closed) w += Math.round(b.valuation * b.stake / 100);
  return w;
}

/** Securities are priced in US cents; convert to the holder's local units. */
export function localFxFactor(s: GameState, p: Person): number {
  return country(p.country).fx;
}

// ------------------------------------------------------------ relationships
export function relate(s: GameState, a: Person, b: Person, kindAtoB: RelKind, kindBtoA: RelKind, aff = 60, aff2 = aff): void {
  a.rels[b.id] = mkRel(s, kindAtoB, aff);
  b.rels[a.id] = mkRel(s, kindBtoA, aff2);
}
export function mkRel(s: GameState, kind: RelKind, aff: number): Rel {
  return { kind, aff: Math.round(clamp(aff)), trust: 55, respect: 55, since: s.year, last: s.year, mem: [] };
}

/** b's feelings about a: b.rels[a] */
export function feel(s: GameState, b: Person, a: Person, dAff: number, dTrust = 0, dRespect = 0, memory?: { t: string; w: number }): void {
  const r = b.rels[a.id];
  if (!r) return;
  const warm = 1 + mod(b, 'affGain');
  r.aff = Math.round(clamp(r.aff + (dAff > 0 ? dAff * warm : dAff)));
  r.trust = Math.round(clamp(r.trust + dTrust));
  r.respect = Math.round(clamp(r.respect + dRespect));
  r.last = s.year;
  if (memory) remember(s, b, a.id, memory.t, memory.w);
}

export function remember(s: GameState, who: Person, aboutId: string, t: string, w: number): void {
  const r = who.rels[aboutId];
  if (!r) return;
  r.mem.push({ y: s.year, t, w });
  if (r.mem.length > 40) {
    // keep the most significant memories
    r.mem.sort((x, y) => Math.abs(y.w) - Math.abs(x.w) || y.y - x.y);
    r.mem.length = 30;
    r.mem.sort((x, y) => x.y - y.y);
  }
}

/** Remaining emotional weight of memories (negative = grudge). Grudges fade slowly. */
export function memoryWeight(s: GameState, who: Person, aboutId: string): number {
  const r = who.rels[aboutId];
  if (!r) return 0;
  const forgive = 1 + mod(who, 'grudgeDecay');
  let total = 0;
  for (const m of r.mem) total += decayed(s, m, forgive);
  return total;
}
export function decayed(s: GameState, m: Memory, forgive: number): number {
  const years = Math.max(0, s.year - m.y);
  const half = m.w < 0 ? Math.max(2, 12 / Math.max(0.3, forgive)) : 6;
  return m.w * Math.pow(0.5, years / half);
}

export function relLabel(p: Person, other: Person, kind: RelKind): string {
  const g = other.gender;
  const pick = (m: string, f: string, n: string) => (g === 'male' ? m : g === 'female' ? f : n);
  switch (kind) {
    case 'parent': return pick('Father', 'Mother', 'Parent');
    case 'child': return pick('Son', 'Daughter', 'Child');
    case 'sibling': return pick('Brother', 'Sister', 'Sibling');
    case 'grandparent': return pick('Grandfather', 'Grandmother', 'Grandparent');
    case 'grandchild': return pick('Grandson', 'Granddaughter', 'Grandchild');
    case 'spouse': return pick('Husband', 'Wife', 'Spouse');
    case 'partner': return pick('Boyfriend', 'Girlfriend', 'Partner');
    case 'fiance': return pick('Fiancé', 'Fiancée', 'Fiancé');
    case 'ex': return pick('Ex-Boyfriend', 'Ex-Girlfriend', 'Ex-Partner');
    case 'bestfriend': return 'Best Friend';
    case 'friend': return 'Friend';
    case 'rival': return 'Rival';
    case 'coworker': return 'Coworker';
    case 'boss': return 'Boss';
    case 'classmate': return 'Classmate';
    case 'cellmate': return 'Cellmate';
  }
  return kind;
}

export const FAMILY_KINDS: RelKind[] = ['parent', 'child', 'sibling', 'grandparent', 'grandchild', 'spouse'];

export function useCount(s: GameState, key: string): number {
  return s.yearUse[key] ?? 0;
}
export function use(s: GameState, key: string): number {
  s.yearUse[key] = (s.yearUse[key] ?? 0) + 1;
  return s.yearUse[key]!;
}
/** Diminishing returns for repeating the same action within a year. */
export function diminish(n: number): number {
  return n <= 1 ? 1 : n === 2 ? 0.6 : n === 3 ? 0.3 : 0.1;
}

export function counter(s: GameState, key: string, d = 1): void {
  const p = player(s);
  p.flags[key] = (p.flags[key] ?? 0) + d;
}

/** Pounds, shillings and pence from farthings: £1 = 20s = 240d = 960 farthings. */
export function fmtLsd(farthings: number): string {
  const neg = farthings < 0;
  let f = Math.round(Math.abs(farthings));
  const L = Math.floor(f / 960); f -= L * 960;
  const sh = Math.floor(f / 48); f -= sh * 48;
  const d = Math.floor(f / 4); const q = f - d * 4;
  const frac = q === 0 ? '' : q === 1 ? '¼' : q === 2 ? '½' : '¾';
  const parts: string[] = [];
  if (L) parts.push(`£${L.toLocaleString('en-GB')}`);
  if (sh) parts.push(`${sh}s`);
  if (d || frac || !parts.length) parts.push(`${d || (frac ? '' : '0')}${frac}d`);
  return (neg ? '−' : '') + parts.join(' ');
}

/** Roman money: asses, shown as sestertii (HS) — four asses to the sestertius. */
export function fmtHs(asses: number): string {
  const neg = asses < 0;
  const a = Math.round(Math.abs(asses));
  const hs = Math.floor(a / 4);
  const r = a - hs * 4;
  const frac = r === 0 ? '' : r === 1 ? '¼' : r === 2 ? '½' : '¾';
  return `${neg ? '−' : ''}${hs || !frac ? hs.toLocaleString('en-GB') : ''}${frac} HS`;
}

/** Viking-age money: grams of hack-silver; a mark is about 200 g. */
export function fmtSilver(g: number): string {
  const neg = g < 0 ? '−' : '';
  const a = Math.abs(Math.round(g));
  if (a < 200) return `${neg}${a} g silver`;
  const marks = a / 200;
  return `${neg}${marks >= 10 ? Math.round(marks).toLocaleString('en-GB') : marks.toFixed(1).replace(/\.0$/, '')} mark${marks >= 1.05 ? 's' : ''} of silver`;
}

/** Athenian money, counted in obols: 6 to the drachma, 6,000 drachmas to the talent. */
export function fmtDrachma(ob: number): string {
  const neg = ob < 0 ? '−' : '';
  const a = Math.abs(Math.round(ob));
  if (a < 6) return `${neg}${a} obol${a === 1 ? '' : 's'}`;
  const dr = Math.floor(a / 6); const o = a % 6;
  if (dr >= 6000) { const t = dr / 6000; return `${neg}${t >= 10 ? Math.round(t).toLocaleString('en-GB') : t.toFixed(1).replace(/\.0$/, '')} talent${t >= 1.05 ? 's' : ''}`; }
  return `${neg}${dr.toLocaleString('en-GB')} dr${dr < 100 && o ? ` ${o} ob` : ''}`;
}
/** Constantinople's money, counted in copper folles: 180 to the gold solidus, 72 solidi to the pound of gold. */
export function fmtSolidus(f: number): string {
  const neg = f < 0 ? '−' : '';
  const a = Math.abs(Math.round(f));
  if (a < 180) return `${neg}${a} folles`;
  const sol = Math.floor(a / 180); const fo = a % 180;
  if (sol >= 7200) { const lb = sol / 72; return `${neg}${Math.round(lb).toLocaleString('en-GB')} lb of gold`; }
  return `${neg}${sol.toLocaleString('en-GB')} sol${sol < 20 && fo ? ` ${fo} f` : ''}`;
}
/** Abbasid money, counted in danaqs: 6 to the silver dirham, about 20 dirhams to the gold dinar. */
export function fmtDirham(d: number): string {
  const neg = d < 0 ? '−' : '';
  const a = Math.abs(Math.round(d));
  if (a < 6) return `${neg}${a} danaq${a === 1 ? '' : 's'}`;
  const dh = Math.floor(a / 6); const dq = a % 6;
  if (dh >= 400) return `${neg}${Math.round(dh / 20).toLocaleString('en-GB')} dinars`;
  return `${neg}${dh.toLocaleString('en-GB')} dirham${dh === 1 ? '' : 's'}${dh < 50 && dq ? ` ${dq} dq` : ''}`;
}
/** Mali’s money: cowrie shells for the market, gold dust (about 1,000 cowries to the mithqal) for everything else. */
export function fmtCowrie(c: number): string {
  const neg = c < 0 ? '−' : '';
  const a = Math.abs(Math.round(c));
  if (a < 1000) return `${neg}${a.toLocaleString('en-GB')} cowries`;
  const mq = a / 1000;
  return `${neg}${mq >= 100 ? Math.round(mq).toLocaleString('en-GB') : mq.toFixed(1).replace(/\.0$/, '')} mithqal${mq >= 1.05 ? 's' : ''} of gold`;
}
/** Vijayanagara’s money, counted in fanams: 10 to the gold varaha (the Portuguese “pagoda”). */
export function fmtVaraha(f: number): string {
  const neg = f < 0 ? '−' : '';
  const a = Math.abs(Math.round(f));
  if (a < 10) return `${neg}${a} fanam${a === 1 ? '' : 's'}`;
  const v = Math.floor(a / 10); const fn = a % 10;
  return `${neg}${v.toLocaleString('en-GB')} varaha${v === 1 ? '' : 's'}${v < 20 && fn ? ` ${fn} fn` : ''}`;
}
/** Song China’s money: bronze cash, strung a thousand to the string (guan). */
export function fmtCash(w: number): string {
  const neg = w < 0 ? '−' : '';
  const a = Math.abs(Math.round(w));
  if (a < 1000) return `${neg}${a.toLocaleString('en-GB')} cash`;
  const v = Math.floor(a / 1000); const rest = Math.floor((a % 1000) / 100) * 100;
  return `${neg}${v.toLocaleString('en-GB')} string${v === 1 ? '' : 's'}${v < 10 && rest ? ` ${rest} cash` : ''}`;
}
/** Edo money: copper mon, about four thousand to the gold ryō (four bu to the ryō). */
export function fmtRyo(m: number): string {
  const neg = m < 0 ? '−' : '';
  const a = Math.abs(Math.round(m));
  if (a < 1000) return `${neg}${a.toLocaleString('en-GB')} mon`;
  if (a < 4000) { const bu = Math.floor(a / 1000); const rest = Math.floor((a % 1000) / 100) * 100; return `${neg}${bu} bu${rest ? ` ${rest} mon` : ''}`; }
  const ryo = Math.floor(a / 4000); const bu = Math.floor((a % 4000) / 1000);
  return `${neg}${ryo.toLocaleString('en-GB')} ryō${ryo < 10 && bu ? ` ${bu} bu` : ''}`;
}
/** Mexica money: cacao beans, about a hundred to the quachtli (a standard cotton cloak). */
export function fmtCacao(b: number): string {
  const neg = b < 0 ? '−' : '';
  const a = Math.abs(Math.round(b));
  if (a < 100) return `${neg}${a} cacao bean${a === 1 ? '' : 's'}`;
  const q = Math.floor(a / 100); const rest = a % 100;
  return `${neg}${q.toLocaleString('en-GB')} cloak${q === 1 ? '' : 's'}${q < 10 && rest >= 10 ? ` ${Math.floor(rest / 10) * 10} beans` : ''}`;
}
/** Inca wealth (there was no money): measures of maize, twenty to the bolt of cloth. */
export function fmtCloth(m: number): string {
  const neg = m < 0 ? '−' : '';
  const a = Math.abs(Math.round(m));
  if (a < 20) return `${neg}${a} measure${a === 1 ? '' : 's'} of maize`;
  const b = Math.floor(a / 20); const rest = a % 20;
  return b < 10 && rest ? `${neg}${b} bolt${b === 1 ? '' : 's'}, ${rest} measures` : `${neg}${b.toLocaleString('en-GB')} bolt${b === 1 ? '' : 's'} of cloth`;
}
/** Nineteenth-century American dollars and cents: $3.50, $1,200. */
export function fmtDollar(cents: number): string {
  const neg = cents < 0; const c = Math.abs(Math.round(cents));
  const d = Math.floor(c / 100), r = c % 100;
  const ds = d.toLocaleString('en-US');
  return `${neg ? '−' : ''}${d >= 1000 || r === 0 ? `$${ds}` : `$${ds}.${String(r).padStart(2, '0')}`}`;
}

/** Meiji yen and sen: ¥3.50, ¥1,200. */
export function fmtYen(sen: number): string {
  const neg = sen < 0; const c = Math.abs(Math.round(sen));
  const y = Math.floor(c / 100), r = c % 100;
  const ys = y.toLocaleString('en-US');
  return `${neg ? '−' : ''}${y >= 1000 || r === 0 ? `¥${ys}` : `¥${ys}.${String(r).padStart(2, '0')}`}`;
}

/** Ottoman kuruş, a hundred to the lira: 45 kuruş, 12 lira 50 kuruş, 1,200 lira. */
export function fmtKurus(k: number): string {
  const neg = k < 0; const c = Math.abs(Math.round(k));
  const l = Math.floor(c / 100), r = c % 100;
  const body = l === 0 ? `${r} kuruş` : r && l < 100 ? `${l.toLocaleString('en-US')} lira ${r} kuruş` : `${l.toLocaleString('en-US')} lira`;
  return `${neg ? '−' : ''}${body}`;
}

/** Silver taels of a hundred fen: 0.45 taels, 3.5 taels, 1 tael, 1,200 taels. */
export function fmtTael(fen: number): string {
  const neg = fen < 0; const t = Math.abs(Math.round(fen)) / 100;
  const body = t >= 10 ? Math.round(t).toLocaleString('en-US') : String(Math.round(t * 100) / 100);
  return `${neg ? '−' : ''}${body} ${t === 1 ? 'tael' : 'taels'}`;
}

/** Rubles of a hundred kopecks: 45 kopecks, 3.5 rubles, 1 ruble, 1,200 rubles. */
export function fmtRuble(k: number): string {
  const neg = k < 0; const c = Math.abs(Math.round(k));
  if (c < 100) return `${neg ? '−' : ''}${c} kopeck${c === 1 ? '' : 's'}`;
  const r = c / 100;
  const body = r >= 10 ? Math.round(r).toLocaleString('en-US') : String(Math.round(r * 100) / 100);
  return `${neg ? '−' : ''}${body} ${r === 1 ? 'ruble' : 'rubles'}`;
}

/** Silver rupees of forty copper dams (counted in hundredths): 10 dams, 3.5 rupees, 1 rupee, 1,200 rupees, 2.5 lakh rupees. */
export function fmtRupee(c: number): string {
  const neg = c < 0; const a = Math.abs(Math.round(c));
  if (a < 100) { const d = Math.max(1, Math.round(a * 0.4)); return `${neg ? '−' : ''}${a === 0 ? 0 : d} dam${d === 1 && a ? '' : 's'}`; }
  const r = a / 100;
  if (r >= 100000) return `${neg ? '−' : ''}${String(Math.round(r / 10000) / 10)} lakh rupees`;
  const body = r >= 10 ? Math.round(r).toLocaleString('en-US') : String(Math.round(r * 100) / 100);
  return `${neg ? '−' : ''}${body} ${r === 1 ? 'rupee' : 'rupees'}`;
}

/** Lire of twenty soldi (counted in hundredths): 15 soldi, 3.5 lire, 1 lira, 1,200 lire. */
export function fmtLira(c: number): string {
  const neg = c < 0; const a = Math.abs(Math.round(c));
  if (a < 100) { const d = Math.round(a / 5); return `${neg ? '−' : ''}${d} sold${d === 1 ? 'o' : 'i'}`; }
  const r = a / 100;
  const body = r >= 10 ? Math.round(r).toLocaleString('en-US') : String(Math.round(r * 100) / 100);
  return `${neg ? '−' : ''}${body} ${r === 1 ? 'lira' : 'lire'}`;
}

/** Nyang of a hundred pun: 45 pun, 3.5 nyang, 1,200 nyang. */
export function fmtNyang(c: number): string {
  const neg = c < 0; const a = Math.abs(Math.round(c));
  if (a < 100) return `${neg ? '−' : ''}${a} pun`;
  const r = a / 100;
  const body = r >= 10 ? Math.round(r).toLocaleString('en-US') : String(Math.round(r * 100) / 100);
  return `${neg ? '−' : ''}${body} nyang`;
}

/** Tumans of fifty silver abbasis (counted in hundredths of a tuman): 12 abbasis, 3.5 tumans, 1 tuman, 1,200 tumans. */
export function fmtTuman(c: number): string {
  const neg = c < 0; const a = Math.abs(Math.round(c));
  if (a < 100) { const ab = Math.max(a ? 1 : 0, Math.round(a / 2)); return `${neg ? '−' : ''}${ab} abbasi${ab === 1 ? '' : 's'}`; }
  const r = a / 100;
  const body = r >= 10 ? Math.round(r).toLocaleString('en-US') : String(Math.round(r * 100) / 100);
  return `${neg ? '−' : ''}${body} ${r === 1 ? 'tuman' : 'tumans'}`;
}

/** Deben of copper, counted in tenths (kite): 6 kite, 3.5 deben, 1,200 deben. */
export function fmtDeben(k: number): string {
  const neg = k < 0; const a = Math.abs(Math.round(k));
  if (a < 10) return `${neg ? '−' : ''}${a} kite`;
  const r = a / 10;
  const body = r >= 10 ? Math.round(r).toLocaleString('en-US') : String(Math.round(r * 10) / 10);
  return `${neg ? '−' : ''}${body} deben`;
}

/** Livres of twenty sous (counted in sous): 12 sous, 3 livres 5 sous, 1,200 livres. */
export function fmtLivre(k: number): string {
  const neg = k < 0 ? '−' : ''; const a = Math.abs(Math.round(k));
  if (a < 20) return `${neg}${a} sou${a === 1 ? '' : 's'}`;
  const l = Math.floor(a / 20); const so = a % 20;
  if (a < 200) return `${neg}${l} livre${l === 1 ? '' : 's'}${so ? ` ${so} sou${so === 1 ? '' : 's'}` : ''}`;
  return `${neg}${Math.round(a / 20).toLocaleString('en-US')} livres`;
}

/** Francs (counted in sous of five centimes): 12 sous, 3.25 francs, 1,200 francs. */
export function fmtFranc(k: number): string {
  const neg = k < 0 ? '−' : ''; const a = Math.abs(Math.round(k));
  if (a < 20) return `${neg}${a} sou${a === 1 ? '' : 's'}`;
  const r = a / 20;
  const body = r >= 10 ? Math.round(r).toLocaleString('en-US') : String(Math.round(r * 100) / 100);
  return `${neg}${body} franc${r === 1 ? '' : 's'}`;
}

/** Réis: 400 réis, 3.5 mil-réis, 2 contos (a conto is a thousand mil-réis). */
export function fmtReis(r: number): string {
  const neg = r < 0 ? '−' : ''; const a = Math.abs(Math.round(r));
  if (a < 1000) return `${neg}${a} réis`;
  if (a < 1000000) { const m = a / 1000; return `${neg}${m >= 10 ? Math.round(m).toLocaleString('en-US') : String(Math.round(m * 10) / 10)} mil-réis`; }
  const c = a / 1000000;
  return `${neg}${c >= 10 ? Math.round(c).toLocaleString('en-US') : String(Math.round(c * 10) / 10)} conto${c === 1 ? '' : 's'}`;
}

/** Silver by weight, counted in qian: 6 qian, 3.5 liang, 2 sükhe (an ingot of 500 liang). */
export function fmtSukhe(q: number): string {
  const neg = q < 0 ? '−' : ''; const a = Math.abs(Math.round(q));
  if (a < 10) return `${neg}${a} qian`;
  if (a < 5000) { const l = a / 10; return `${neg}${l >= 10 ? Math.round(l).toLocaleString('en-US') : String(Math.round(l * 10) / 10)} liang`; }
  const k = a / 5000;
  return `${neg}${k >= 10 ? Math.round(k).toLocaleString('en-US') : String(Math.round(k * 10) / 10)} sükhe`;
}

/** Guilders of twenty stuivers: 6 stuivers, 3 guilders 10 stuivers, 1,200 guilders. */
export function fmtGulden(st: number): string {
  const neg = st < 0 ? '−' : ''; const a = Math.abs(Math.round(st));
  if (a < 20) return `${neg}${a} stuiver${a === 1 ? '' : 's'}`;
  const gl = Math.floor(a / 20); const so = a % 20;
  if (a < 200) return `${neg}${gl} guilder${gl === 1 ? '' : 's'}${so ? ` ${so} stuiver${so === 1 ? '' : 's'}` : ''}`;
  return `${neg}${Math.round(a / 20).toLocaleString('en-US')} guilders`;
}

/** Silver by weight, counted in grains: 30 grains, 3.5 shekels, 1.5 minas (a mina is sixty shekels of 180 grains). */
export function fmtShekel(g: number): string {
  const neg = g < 0 ? '−' : ''; const a = Math.abs(Math.round(g));
  if (a < 180) return `${neg}${a} grain${a === 1 ? '' : 's'}`;
  if (a < 10800) { const sh = Math.round((a / 180) * 10) / 10; return `${neg}${sh} shekel${sh === 1 ? '' : 's'}`; }
  const m = a / 10800;
  return `${neg}${m >= 10 ? Math.round(m).toLocaleString('en-US') : String(Math.round(m * 10) / 10)} mina${m === 1 ? '' : 's'}`;
}

/** Rupees of sixteen annas, each of four pice: 3 pice, 5 annas 2 pice, 12 rupees 8 annas, 1,25,000 rupees. */
export function fmtRupeeAnna(pc: number): string {
  const neg = pc < 0 ? '−' : ''; const a = Math.abs(Math.round(pc));
  if (a < 4) return `${neg}${a} pice`;
  if (a < 64) { const an = Math.floor(a / 4); const pi = a % 4; return `${neg}${an} anna${an === 1 ? '' : 's'}${pi ? ` ${pi} pice` : ''}`; }
  const r = Math.floor(a / 64); const an = Math.floor((a % 64) / 4);
  if (a < 6400) return `${neg}${r} rupee${r === 1 ? '' : 's'}${an ? ` ${an} anna${an === 1 ? '' : 's'}` : ''}`;
  return `${neg}${Math.round(a / 64).toLocaleString('en-IN')} rupees`;
}

/** Rice, counted in shō: 6 shō, 3.5 to, 12 koku (a koku is ten to, a to ten shō). */
export function fmtKoku(sho: number): string {
  const neg = sho < 0 ? '−' : ''; const a = Math.abs(Math.round(sho));
  if (a < 10) return `${neg}${a} shō`;
  if (a < 100) { const t = Math.round(a / 10 * 10) / 10; return `${neg}${t} to`; }
  const k = a / 100;
  return `${neg}${k >= 10 ? Math.round(k).toLocaleString('en-US') : String(Math.round(k * 10) / 10)} koku`;
}

export function fmtMoney(cents: number, currency: string): string {
  if (currency === 'LSD') return fmtLsd(cents);
  if (currency === 'SILVER') return fmtSilver(cents);
  if (currency === 'HS') return fmtHs(cents);
  if (currency === 'DRACHMA') return fmtDrachma(cents);
  if (currency === 'SOLIDUS') return fmtSolidus(cents);
  if (currency === 'DIRHAM') return fmtDirham(cents);
  if (currency === 'COWRIE') return fmtCowrie(cents);
  if (currency === 'VARAHA') return fmtVaraha(cents);
  if (currency === 'CASH') return fmtCash(cents);
  if (currency === 'RYO') return fmtRyo(cents);
  if (currency === 'CACAO') return fmtCacao(cents);
  if (currency === 'CLOTH') return fmtCloth(cents);
  if (currency === 'DOLLAR') return fmtDollar(cents);
  if (currency === 'YEN') return fmtYen(cents);
  if (currency === 'KURUS') return fmtKurus(cents);
  if (currency === 'TAEL') return fmtTael(cents);
  if (currency === 'RUBLE') return fmtRuble(cents);
  if (currency === 'MRUPEE') return fmtRupee(cents);
  if (currency === 'LIRA') return fmtLira(cents);
  if (currency === 'NYANG') return fmtNyang(cents);
  if (currency === 'TUMAN') return fmtTuman(cents);
  if (currency === 'DEBEN') return fmtDeben(cents);
  if (currency === 'LIVRE') return fmtLivre(cents);
  if (currency === 'FRANC') return fmtFranc(cents);
  if (currency === 'REIS') return fmtReis(cents);
  if (currency === 'SUKHE') return fmtSukhe(cents);
  if (currency === 'GULDEN') return fmtGulden(cents);
  if (currency === 'SHEKEL') return fmtShekel(cents);
  if (currency === 'ANNA') return fmtRupeeAnna(cents);
  if (currency === 'KOKU') return fmtKoku(cents);
  const v = cents / 100;
  try {
    const big = Math.abs(v) >= 1e6;
    return new Intl.NumberFormat('en-GB', {
      style: 'currency', currency, maximumFractionDigits: big ? 1 : Math.abs(v) >= 1000 ? 0 : 2,
      notation: big ? 'compact' : 'standard',
    }).format(v);
  } catch {
    return currency + ' ' + v.toFixed(0);
  }
}

export function money(s: GameState, cents: number, p?: Person): string {
  return fmtMoney(cents, currencyOf(p ?? player(s)));
}

/** Difficulty scaling for the player only: `easy` and `hard` are multipliers (normal = 1). NPCs always live on normal. */
export function diffMul(s: GameState, p: Person, easy: number, hard: number): number {
  if (p.id !== s.playerId) return 1;
  return s.opts.difficulty === 'hard' ? hard : s.opts.difficulty === 'easy' ? easy : 1;
}
