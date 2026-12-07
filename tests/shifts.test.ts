// Doing the job yourself: shifts for every career, matches and fights for athletes,
// and the consequences that follow you.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, advanceYear } from '../src/engine/sim.js';
import { player, price } from '../src/engine/core.js';
import { autoResolve } from '../src/engine/events.js';
import { TRACKS, track } from '../src/content/careers.js';
import { shiftCard } from '../src/content/shifts.js';
import { hire, whyLocked, endJob } from '../src/engine/career.js';
import { startFame } from '../src/engine/fame.js';
import { shiftLock, startShift, shiftView, shiftChoose, finishShift, shiftYearTick, startMatch, matchLock, SHIFTS_PER_YEAR } from '../src/engine/shifts.js';
import { checkInvariants } from './invariants.js';
import { playYear } from './autoplayer.js';
import type { GameState, Person } from '../src/engine/types.js';

function worker(seed: number, trackId: string, level = 0): { s: GameState; p: Person } {
  const s = newGame({ seed, startAge: 30 });
  autoResolve(s);
  const p = player(s);
  if (p.job) endJob(s, p, 'Quit');
  delete p.fameCareer;
  const tr = track(trackId);
  hire(s, p, tr, level, 'Test Employer', price(s, p.country, 40000));
  p.home = { ...p.home, kind: p.home.kind === 'prison' ? 'rent' : p.home.kind };
  return { s, p };
}
function playThrough(s: GameState, p: Person, pick = 0): string {
  for (let i = 0; i < 6 && s.shift && s.shift.step < s.shift.cards.length; i++) {
    const v = shiftView(s, p)!;
    shiftChoose(s, p, Math.min(pick, v.choices.length - 1));
  }
  return finishShift(s, p);
}

test('no job, no shifts; a shift is four situations from your own job', () => {
  const s = newGame({ seed: 1, startAge: 30 });
  const p = player(s);
  if (p.job) endJob(s, p, 'Quit');
  assert.match(shiftLock(s, p)!, /job/);
  for (const [id, deck] of [['nurse', 'med'], ['police', 'police'], ['lawyer', 'law'], ['chef', 'kitchen'], ['retail', 'shop'], ['accountant', 'office'], ['plumber', 'trades'], ['teacher', 'teach']] as const) {
    const w = worker(11, id);
    assert.match(startShift(w.s, w.p), /shift/);
    assert.equal(w.s.shift!.cards.length, track(id).partTime ? 3 : 4);
    assert.ok(w.s.shift!.cards.filter((c) => shiftCard(c)!.deck === deck).length >= 2, `${id} draws mostly from ${deck}`);
  }
});

test('choices move performance, stress and money, and the shift is logged', () => {
  const { s, p } = worker(21, 'nurse');
  const perf0 = p.job!.perf;
  startShift(s, p);
  let delta = 0;
  while (s.shift && s.shift.step < s.shift.cards.length) {
    const before = p.job!.perf;
    const r = shiftChoose(s, p, 0);
    assert.ok(r.text.length > 10);
    delta += p.job!.perf - before;
  }
  const out = finishShift(s, p);
  assert.match(out, /shift/i);
  assert.ok(Math.abs(p.job!.perf - perf0 - delta) <= 1);
  assert.equal(s.shift, undefined);
  assert.ok(s.journal.at(-1)!.lines.some((l) => /shift as/.test(l.t)));
  assert.equal(p.job!.shifts, 1);
});

test('a limited number of shifts a year, and walking out costs you', () => {
  const { s, p } = worker(31, 'accountant');
  for (let i = 0; i < SHIFTS_PER_YEAR; i++) { startShift(s, p); playThrough(s, p, 1); }
  assert.match(shiftLock(s, p)!, /all the shifts/);
  autoResolve(s); advanceYear(s); autoResolve(s);
  if (!p.job) return;
  startShift(s, p);
  const perf = p.job.perf;
  autoResolve(s); advanceYear(s);
  assert.equal(s.shift, undefined, 'the year turning ends the shift');
  if (p.job) assert.ok(s.journal.some((j) => j.lines.some((l) => /walked out/.test(l.t))) || p.job.perf !== perf);
});

test('every job in the game has a playable shift', () => {
  for (const tr of TRACKS) {
    const { s, p } = worker(41, tr.id);
    if (!p.job) continue;
    const r = startShift(s, p);
    assert.ok(s.shift, `${tr.id}: ${r}`);
    for (const id of s.shift!.cards) assert.ok(shiftCard(id), `${tr.id}: missing card ${id}`);
    playThrough(s, p, tr.id.length % 3);
    for (const e of checkInvariants(s)) assert.fail(`${tr.id}: ${e}`);
  }
});

test('negligence follows you: lost claims cost money and repeated ones end a medical career', () => {
  const { s, p } = worker(51, 'nurse');
  p.cash += price(s, p.country, 500_000);
  p.flags.suitsLost = 2;
  p.cases = Array.from({ length: 5 }, () => ({ kind: 'suit' as const, y: s.year - 1, sev: 1, track: 'nurse', text: '' }));
  const ledger0 = s.ledger.length;
  shiftYearTick(s, p);
  assert.ok(s.ledger.length > ledger0, 'damages were paid');
  assert.ok(p.flags.struckOff !== undefined, 'struck off');
  assert.equal(p.job, undefined);
  assert.match(whyLocked(s, p, track('physician'))!, /struck off/);
  assert.equal(p.cases!.length, 0);
});

test('misconduct can end a police career for good', () => {
  for (let seed = 60; seed < 90; seed++) {
    const { s, p } = worker(seed, 'police');
    p.ext.karma = 5;
    p.cases = [{ kind: 'inquiry', y: s.year - 1, sev: 0.95, track: 'police', text: '' }];
    shiftYearTick(s, p);
    if (p.flags.policeBanned !== undefined) {
      assert.equal(p.job, undefined);
      assert.match(whyLocked(s, p, track('detective'))!, /dismissed/);
      return;
    }
  }
  assert.fail('no inquiry ever led to dismissal');
});

test('athletes play matches; fighters fight three rounds; results change record, form and money', () => {
  const s = newGame({ seed: 71, startAge: 20 });
  autoResolve(s);
  const p = player(s);
  if (p.job) endJob(s, p, 'Quit');
  delete p.fameCareer;
  p.ext.fitness = 80;
  startFame(s, p, 'athlete', 'Boxing');
  assert.equal(matchLock(s, p), undefined);
  startMatch(s, p);
  assert.deepEqual(s.shift!.cards.map((c) => c.split('.')[1]), ['r1', 'r2', 'r3']);
  const out = playThrough(s, p, 0);
  assert.match(out, /Victory|Defeat/);
  const fc = p.fameCareer!;
  assert.equal(Number(fc.extra.wins ?? 0) + Number(fc.extra.losses ?? 0), 1);
  assert.notEqual(Number(fc.extra.form ?? 0), 0);
  delete p.fameCareer;
  startFame(s, p, 'athlete', 'Football');
  startMatch(s, p);
  assert.equal(s.shift!.decks[0], 'football');
  playThrough(s, p, 1);
});

test('shifts and matches are deterministic and keep the world consistent over long lives', () => {
  const run = (seed: number) => { const g = newGame({ seed, startAge: 16 }); for (let y = 0; y < 50; y++) { playYear(g, y * 3); if (!player(g).alive) break; advanceYear(g); const e = checkInvariants(g); if (e.length) assert.fail(`seed ${seed}: ${e.join('; ')}`); } return JSON.stringify([player(g).job, player(g).flags, player(g).cases]); };
  assert.equal(run(808), run(808));
  for (let seed = 1; seed <= 5; seed++) run(9100 + seed);
});
