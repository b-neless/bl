// The Time Machine. Snapshots hold the complete simulation state (people,
// money, items, businesses, pregnancies, the economy, the RNG…) so rewinding
// restores the actual world, not just the age. The journal and ledger are
// append-only and are cut back to the snapshot's markers instead of copied.
import type { GameState } from './types.js';
import type { Snapshot } from './itypes.js';
import { ageOf } from './core.js';

const KEEP: Record<Snapshot['kind'], number> = { year: 30, decade: 60, day: 14, named: 30, auto: 5 };

function serialise(s: GameState): string {
  const { chrono: _c, journal: _j, ledger: _l, ...rest } = s;
  void _c; void _j; void _l;
  return JSON.stringify({ ...rest, cheats: { ...rest.cheats, undo: [] } });
}

export function snapshot(s: GameState, kind: Snapshot['kind'], label?: string): Snapshot {
  const p = s.people[s.playerId];
  const age = p ? ageOf(s, p) : 0;
  const last = s.journal[s.journal.length - 1];
  s.chrono.seq += 1;
  const snap: Snapshot = {
    id: 't' + s.chrono.seq.toString(36), kind, branch: s.chrono.branch, gen: s.generation, year: s.year,
    ...(s.era === 'medieval' && s.med ? { day: s.med.doy } : {}),
    age, label: label ?? (s.era === 'medieval' && s.med ? `${dateLabel(s)}` : `Age ${age} · ${s.year}`),
    data: serialise(s), jb: s.journal.length, jl: last?.lines.length ?? 0, led: JSON.stringify(s.ledger.slice(-300)),
  };
  s.chrono.snaps.push(snap);
  prune(s, kind);
  return snap;
}

function prune(s: GameState, kind: Snapshot['kind']): void {
  const same = s.chrono.snaps.filter((x) => x.kind === kind);
  const extra = same.length - KEEP[kind];
  if (extra <= 0) return;
  const drop = new Set(same.slice(0, extra).map((x) => x.id));
  s.chrono.snaps = s.chrono.snaps.filter((x) => !drop.has(x.id));
}

function cutJournal(j: GameState['journal'], blocks: number, lines: number): GameState['journal'] {
  const out = j.slice(0, blocks).map((y) => ({ ...y, lines: [...y.lines] }));
  const last = out[out.length - 1];
  if (last) last.lines = last.lines.slice(0, lines);
  return out;
}

/** Called at the start of every year: keep a rolling window plus one per decade forever (up to the cap). */
export function autoYearSnapshot(s: GameState): void {
  const p = s.people[s.playerId];
  if (!p || !p.alive) return;
  snapshot(s, s.year % 10 === 0 ? 'decade' : 'year');
}

function dateLabel(s: GameState): string {
  const doy = s.med?.doy ?? 0;
  const months = [['January', 31], ['February', 28], ['March', 31], ['April', 30], ['May', 31], ['June', 30], ['July', 31], ['August', 31], ['September', 30], ['October', 31], ['November', 30], ['December', 31]] as const;
  let d = doy;
  for (const [m, n] of months) { if (d < n) return `${d + 1} ${m} ${s.year}`; d -= n; }
  return `${s.year}`;
}

export function snapshotsFor(s: GameState): Snapshot[] {
  return [...s.chrono.snaps].sort((a, b) => (b.year - a.year) || ((b.day ?? 0) - (a.day ?? 0)) || b.id.localeCompare(a.id));
}

/**
 * Restore a snapshot. Returns the restored state; the caller replaces the
 * live state with it. The Time Machine itself (all snapshots and branches)
 * survives the jump, and a new timeline branch begins.
 */
export function restore(s: GameState, snapId: string, opts: { newBranch?: boolean } = {}): GameState {
  const snap = s.chrono.snaps.find((x) => x.id === snapId);
  if (!snap) throw new Error('That moment is no longer in the Time Machine.');
  const back = JSON.parse(snap.data) as GameState;
  // Snapshots without their own journal copy point into the current journal.
  // Any of them that is not part of the destination's past must take a copy
  // now, or it could not be restored correctly later (alternate timelines).
  const seq = (x: { id: string }) => parseInt(x.id.slice(1), 36);
  for (const x of s.chrono.snaps) {
    if (x.journal || x.id === snap.id) continue;
    if (snap.journal || seq(x) > seq(snap)) x.journal = JSON.stringify(cutJournal(s.journal, x.jb, x.jl));
  }
  // journal & ledger: cut back to the markers (or use the saved copy from an earlier generation)
  if (snap.journal) {
    const j = JSON.parse(snap.journal) as GameState['journal'];
    back.journal = j.slice(0, snap.jb);
  } else {
    back.journal = s.journal.slice(0, snap.jb).map((y) => ({ ...y, lines: [...y.lines] }));
  }
  const lastBlock = back.journal[back.journal.length - 1];
  if (lastBlock) lastBlock.lines = lastBlock.lines.slice(0, snap.jl);
  back.ledger = JSON.parse(snap.led) as GameState['ledger'];
  // the Time Machine travels with you
  back.chrono = s.chrono;
  if (opts.newBranch !== false) {
    s.chrono.branch = Math.max(...s.chrono.branches.map((b) => b.id)) + 1;
    s.chrono.branches.push({ id: s.chrono.branch, from: snap.id, y: snap.year, label: `Rewound to ${snap.label}` });
  }
  back.cheats.undo = [];
  return back;
}

/** Name the present moment so you can always come back to it. */
export function checkpoint(s: GameState, name: string): Snapshot {
  return snapshot(s, 'named', name.trim().slice(0, 60) || `Checkpoint ${s.year}`);
}

export function deleteSnapshot(s: GameState, id: string): void {
  s.chrono.snaps = s.chrono.snaps.filter((x) => x.id !== id);
}

/** When the story moves to an heir, earlier snapshots keep their own journal copy. */
export function onGenerationChange(s: GameState, oldJournal: GameState['journal'], oldLedger: GameState['ledger']): void {
  void oldLedger;
  const j = JSON.stringify(oldJournal);
  const old = s.chrono.snaps.filter((x) => x.gen < s.generation && !x.journal);
  const keep = new Set<string>();
  for (const x of old) if (x.kind === 'named' || x.kind === 'decade') keep.add(x.id);
  const latest = old[old.length - 1];
  if (latest) keep.add(latest.id);
  s.chrono.snaps = s.chrono.snaps.filter((x) => x.gen >= s.generation || x.journal || keep.has(x.id));
  for (const x of s.chrono.snaps) if (keep.has(x.id)) x.journal = j;
}

/** One-line summary of a snapshot's life for comparing timelines. */
export function summarise(snap: Snapshot): { name: string; age: number; year: number; cash: number; job: string; spouse: string; kids: number; alive: boolean; currency: string } {
  const st = JSON.parse(snap.data) as GameState;
  const p = st.people[st.playerId]!;
  const sp = p.spouseId ? st.people[p.spouseId] : undefined;
  return { name: `${p.first} ${p.last}`, age: snap.age, year: snap.year, cash: p.cash + p.savings, job: p.job ? p.job.trackId : p.trade ?? '—', spouse: sp ? sp.first : '—', kids: p.children.length, alive: p.alive, currency: '' };
}

/** Copy the life into a brand-new, independent save (an alternate timeline). */
export function duplicateLife(s: GameState): GameState {
  const copy = JSON.parse(JSON.stringify(s)) as GameState;
  copy.chrono.branches = [{ id: 1, y: s.year, label: 'Copied from another life' }];
  copy.chrono.branch = 1;
  return copy;
}
