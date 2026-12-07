// The third batch of written events: every choice of every event runs cleanly on
// real lives, people bind correctly, year-specific events come in their year, and
// the content switches and prison keep the right ones away.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, advanceYear } from '../src/engine/sim.js';
import { player } from '../src/engine/core.js';
import { allEvents, queueEvent, resolveEvent, isEligible } from '../src/engine/events.js';
import { EVENTS3 } from '../src/content/events3.js';
import { playYear } from './autoplayer.js';
import type { GameState } from '../src/engine/types.js';

const lives = new Map<number, GameState>();
/** A lived-in life at a given age: family, school or work, friends and a home. */
function lifeAt(age: number, seed: number): GameState {
  const key = age * 1000 + seed;
  const had = lives.get(key);
  if (had) return had;
  const s = newGame({ seed: seed * 31 + age, birthYear: 2026 - age - 40 + (seed % 3) * 20, startAge: Math.max(0, age - 6) });
  for (let i = 0; i < 6 && player(s).alive; i++) { playYear(s, seed + i); advanceYear(s); s.pending = []; }
  lives.set(key, s);
  return s;
}
const clone = (s: GameState): GameState => structuredClone(s);

test('the batch is registered: unique ids, two choices or more, ordinary categories', () => {
  const ids = new Set(allEvents().map((e) => e.id));
  assert.ok(EVENTS3.length >= 110, `${EVENTS3.length} events`);
  for (const e of EVENTS3) {
    assert.ok(ids.has(e.id), e.id);
    assert.ok(e.choices.length >= 2, `${e.id} has a real choice`);
    assert.ok(e.id.startsWith('e3_'));
  }
});

test('every choice of every event resolves on a real life without breaking anything', () => {
  let ran = 0;
  const missed: string[] = [];
  for (const d of EVENTS3) {
    const age = Math.min(d.max ?? 90, Math.max(d.min ?? 0, ((d.min ?? 0) + (d.max ?? (d.min ?? 0) + 20)) >> 1));
    let fired = false;
    for (let seed = 1; seed <= 4 && !fired; seed++) {
      const base = lifeAt(age, seed);
      if (!player(base).alive) continue;
      for (let i = 0; i < d.choices.length; i++) {
        const s = clone(base);
        s.pending = [];
        if (!queueEvent(s, d)) break;
        const ev = s.pending.at(-1)!;
        assert.ok(ev.text.length > 10 && !/undefined|NaN|\[object/.test(ev.text), `${d.id}: ${ev.text}`);
        for (const ch of ev.choices) assert.ok(!/undefined|NaN/.test(ch.label), `${d.id}: ${ch.label}`);
        if (ev.choices[i]!.locked) { fired = true; continue; }
        const r = resolveEvent(s, ev.uid, i);
        assert.ok(r && r.text.length > 5 && !/undefined|NaN|\[object/.test(r.text), `${d.id} choice ${i}: ${r?.text}`);
        const p = player(s);
        assert.ok(Number.isFinite(p.cash) && Number.isFinite(p.savings), `${d.id} money`);
        for (const k of ['happiness', 'health', 'smarts', 'looks'] as const) assert.ok(p.stats[k] >= 0 && p.stats[k] <= 100, `${d.id} ${k}`);
        ran++;
        fired = true;
      }
    }
    if (!fired) missed.push(d.id);
  }
  assert.ok(ran > 250, `${ran} choices played`);
  assert.ok(missed.length < EVENTS3.length * 0.15, `couldn’t set up: ${missed.join(', ')}`);
});

test('history comes in its year: lockdown in 2020, the Moon in 1969, nothing before its technology', () => {
  const s = newGame({ seed: 5, birthYear: 1990, startAge: 30 });
  const d = (id: string) => EVENTS3.find((e) => e.id === id)!;
  assert.equal(s.year, 2020);
  assert.ok(s.cooldowns.e3_lockdown === 2020 || isEligible(s, d('e3_lockdown')), 'lockdown comes in 2020');
  assert.ok(!isEligible(s, d('e3_moon_landing')));
  const m = newGame({ seed: 6, birthYear: 1950, startAge: 19 });
  assert.equal(m.year, 1969);
  assert.equal(m.cooldowns.e3_moon_landing, 1969, 'it already came, in 1969');
  delete m.cooldowns.e3_moon_landing;
  assert.ok(isEligible(m, d('e3_moon_landing')));
  for (const id of ['e3_group_chat', 'e3_dating_app_fail', 'e3_smartphone_arrives', 'e3_kid_screen_time', 'e3_subscription_creep']) assert.ok(!isEligible(m, d(id)), `${id} in 1969`);
});

test('the content switches and prison keep the right events away', () => {
  const d = (id: string) => EVENTS3.find((e) => e.id === id)!;
  const teen = newGame({ seed: 7, birthYear: 2010, startAge: 16, opts: { substances: false } });
  assert.ok(!isEligible(teen, d('e3_teen_party_drink')));
  const teen2 = newGame({ seed: 7, birthYear: 2010, startAge: 16 });
  assert.ok(isEligible(teen2, d('e3_teen_party_drink')));
  const old = newGame({ seed: 8, birthYear: 1950, startAge: 70, opts: { hard: false } });
  assert.ok(!isEligible(old, d('e3_old_friend_funeral')));
  const jail = newGame({ seed: 9, birthYear: 1990, startAge: 30 });
  player(jail).home = { kind: 'prison', rent: 0, label: 'Prison' };
  for (const e of EVENTS3) assert.ok(!isEligible(jail, e), `${e.id} in prison`);
});

test('a hundred years of lives still run, with the new events turning up', () => {
  const seen = new Set<string>();
  for (let seed = 1; seed <= 6; seed++) {
    const s = newGame({ seed });
    for (let y = 0; y < 90 && player(s).alive; y++) {
      playYear(s, seed * 100 + y);
      advanceYear(s);
      for (const e of s.pending) if (e.tid.startsWith('e3_')) seen.add(e.tid);
    }
  }
  assert.ok(seen.size >= 25, `${seen.size} different new events met`);
});
