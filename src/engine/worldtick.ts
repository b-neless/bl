// Yearly upkeep of the persistent world: how news and secrets spread, whether
// promises were kept, and the long-run housekeeping that lets lives (and
// immortals) run for centuries without numbers overflowing.
import type { GameState, Person } from './types.js';
import { R, log, fullName, feel, remember, person } from './core.js';

const MONEY_FLAGS = ['pension', 'lifetimeEarnings', 'inherited', 'lastNet', 'bonus', 'embezzled'];

/** Currency reform: divide every nominal amount by `factor` (like real redenominations). */
export function redenominate(s: GameState, factor: number): void {
  const d = (v: number) => Math.round(v / factor);
  for (const p of Object.values(s.people)) {
    p.cash = d(p.cash); p.savings = d(p.savings);
    for (const l of p.loans) { l.balance = d(l.balance); l.payment = d(l.payment); }
    for (const a of p.assets) { a.value = d(a.value); a.paid = d(a.paid); a.upkeep = d(a.upkeep); if (a.tenant) a.tenant.rent = d(a.tenant.rent); }
    p.home.rent = d(p.home.rent);
    if (p.job) p.job.salary = d(p.job.salary);
    for (const k of MONEY_FLAGS) if (p.flags[k]) p.flags[k] = d(p.flags[k]!);
    if (p.fameCareer) for (const w of p.fameCareer.works) w.earned = d(w.earned);
  }
  for (const b of Object.values(s.businesses)) {
    b.cash = d(b.cash); b.debt = d(b.debt); b.valuation = d(b.valuation); b.invested = d(b.invested);
    for (const h of b.history) { h.revenue = d(h.revenue); h.profit = d(h.profit); }
  }
  for (const co of s.econ.companies) { co.price = Math.max(1, d(co.price)); co.hist = co.hist.map((x) => Math.max(1, d(x))); }
  for (const sh of Object.values(s.world.shops)) { sh.cash = d(sh.cash); sh.sales = d(sh.sales); }
  for (const it of Object.values(s.world.items)) if (it.appraised) it.appraised = d(it.appraised);
  for (const t of s.world.trades) t.amt = d(t.amt);
  for (const tx of s.ledger) tx.amt = d(tx.amt);
  for (const pl of s.world.pledges) if (pl.amount) pl.amount = d(pl.amount);
  s.econ.priceLevel /= factor;
  s.econ.headlines.push({ y: s.year, t: `Currency reform: a new currency replaces the old at 1 new unit to ${factor.toLocaleString('en-GB')} old. Prices, wages and savings were all converted.` });
  if (s.people[s.playerId]?.alive) log(s, `After decades of inflation the government introduced a new currency: every ${factor.toLocaleString('en-GB')} old units became 1 new unit. My savings were converted at the same rate.`);
}

function splitShares(s: GameState): void {
  for (const co of s.econ.companies) {
    if (!co.alive || co.price < 5_000_000) continue;
    co.price = Math.round(co.price / 10);
    co.hist = co.hist.map((x) => Math.max(1, Math.round(x / 10)));
    for (const p of Object.values(s.people)) if (p.shares[co.id]) p.shares[co.id] = p.shares[co.id]! * 10;
    s.econ.headlines.push({ y: s.year, t: `${co.name} announced a 10-for-1 share split.` });
  }
  const idx = s.econ.index;
  if ((idx[idx.length - 1] ?? 0) > 1e9) s.econ.index = idx.map((x) => Math.round(x / 1000));
}

/** Very long lives keep every year, but old years keep only their biggest moments. */
function compactJournal(s: GameState): void {
  if (s.journal.length <= 320) return;
  const keepFrom = s.journal.length - 150;
  for (let i = 0; i < keepFrom; i++) {
    const y = s.journal[i]!;
    if (y.lines.length <= 3) continue;
    const big = y.lines.filter((l) => l.tone === 'big');
    y.lines = (big.length ? big : y.lines.filter((l) => l.tone === 'bad' || l.tone === 'good')).slice(0, 3);
  }
}

/** Secrets travel along real relationships; public facts are known to everyone who knows the person. */
function spreadFacts(s: GameState): void {
  const rng = R(s);
  for (const f of s.world.facts) {
    if (f.pub) continue;
    const knowers = [...f.knownBy];
    for (const kid of knowers) {
      if (kid === f.about) continue;
      const k = s.people[kid];
      if (!k || !k.alive) continue;
      const loose = (k.traits.includes('sly') || k.traits.includes('outgoing') ? 0.45 : k.traits.includes('loyal') || k.traits.includes('honest') ? 0.05 : 0.15) * (f.w / 10);
      // loyal friends of the person protect their secrets
      const loyalty = (k.rels[f.about]?.aff ?? 40) / 100;
      for (const [oid, r] of Object.entries(k.rels)) {
        if (oid === f.about || f.knownBy.includes(oid) || !s.people[oid]?.alive) continue;
        if (r.aff < 40) continue;
        if (rng.chance(loose * (1 - loyalty * 0.8))) f.knownBy.push(oid);
      }
    }
  }
  if (s.world.facts.length > 400) s.world.facts.splice(0, s.world.facts.length - 400);
}

/** Who knows a fact about someone: everyone if public, otherwise only those who learned it. */
export function knows(s: GameState, who: Person, factId: string): boolean {
  const f = s.world.facts.find((x) => x.id === factId);
  if (!f) return false;
  if (f.about === who.id) return true;
  if (f.pub) return !!who.rels[f.about] || f.knownBy.includes(who.id);
  return f.knownBy.includes(who.id);
}

/** Record something that happened to/by a person, known initially to `knownBy`. */
export function addFact(s: GameState, aboutId: string, kind: string, text: string, pub: boolean, knownBy: string[], w = 5): string {
  const id = 'f' + (s.nextId += 1).toString(36);
  s.world.facts.push({ id, about: aboutId, kind, text, y: s.year, pub, knownBy: [...new Set([aboutId, ...knownBy])], w });
  return id;
}

function judgePledges(s: GameState): void {
  for (const pl of s.world.pledges) {
    if (pl.state !== 'open' || s.year < pl.due) continue;
    const from = person(s, pl.from);
    const to = person(s, pl.to);
    if (!from || !to) { pl.state = 'broken'; continue; }
    const r = to.rels[from.id];
    let kept = false;
    if (pl.kind === 'visit' || pl.kind === 'time') kept = !!r && r.last >= pl.made + 1 && (s.world.talk[to.id]?.n ?? 0) > 0 && (s.world.talk[to.id]?.last ?? 0) > pl.made;
    else if (pl.kind === 'money') kept = (from.flags['repaid:' + to.id] ?? 0) >= (pl.amount ?? 0);
    else if (pl.kind === 'quit') kept = !from.flags.smoker && !from.flags.drinker;
    else if (pl.kind === 'secret') kept = !s.world.facts.some((f) => f.kind === 'secret' && f.about === to.id && f.knownBy.length > 2 && f.y >= pl.made);
    pl.state = kept ? 'kept' : 'broken';
    if (!to.alive || !to.rels[from.id]) continue;
    if (kept) feel(s, to, from, 4, 6, 3, { t: `kept their promise ${pl.what}`, w: 6 });
    else feel(s, to, from, -6, -12, -4, { t: `broke their promise ${pl.what}`, w: -9 });
    if (from.id === s.playerId) log(s, kept ? `I kept my promise to ${to.first} ${pl.what}.` : `I broke my promise to ${to.first} ${pl.what}. ${to.first} noticed.`, kept ? 'good' : 'bad');
    void remember; void fullName;
  }
  if (s.world.pledges.length > 200) s.world.pledges = s.world.pledges.filter((p) => p.state === 'open' || p.made > s.year - 60);
}

export function worldYearTick(s: GameState): void {
  if (s.econ.priceLevel > 1000) redenominate(s, 1000);
  splitShares(s);
  spreadFacts(s);
  judgePledges(s);
  compactJournal(s);
}
