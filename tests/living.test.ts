// Stage 4: habits & addiction, mental health, weather & seasons, reputation, and living day by day.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, advanceYear } from '../src/engine/sim.js';
import { player, price, ageOf, relate } from '../src/engine/core.js';
import { autoResolve } from '../src/engine/events.js';
import { addFact } from '../src/engine/worldtick.js';
import { track } from '../src/content/careers.js';
import { hire, endJob, hireChance } from '../src/engine/career.js';
import { useHabit, habitLevel, quitHabit, goToRehab, rehabLock, habitsYearTick, startMedication, medicationLock } from '../src/engine/habits.js';
import { weatherOn, seasonOf, weatherYearTick } from '../src/engine/weather.js';
import { reputationOf, repLabel } from '../src/engine/reputation.js';
import { dayView, dayAction, dateOf } from '../src/engine/day.js';
import { makeNPC } from '../src/engine/people.js';
import { spawn } from '../src/engine/items.js';
import { playYear } from './autoplayer.js';
import { checkInvariants } from './invariants.js';
import type { GameState, Person } from '../src/engine/types.js';

function adult(seed: number, age = 30): { s: GameState; p: Person } {
  const s = newGame({ seed, startAge: age, country: 'gb' });
  autoResolve(s);
  const p = player(s);
  p.cash += price(s, p.country, 100_000);
  if (p.home.kind === 'prison') p.home = { kind: 'rent', rent: 0, label: 'Flat' };
  return { s, p };
}
const year = (s: GameState) => { autoResolve(s, true); advanceYear(s); autoResolve(s, true); };

test('habits build into addiction, cost money every year, and sync the old flags', () => {
  const { s, p } = adult(1);
  for (let i = 0; i < 25; i++) useHabit(s, p, 'alcohol', 1, true);
  assert.ok(['addicted', 'severe'].includes(habitLevel(p.habits!.alcohol)), `dep ${p.habits!.alcohol!.dep}`);
  assert.equal(p.flags.drinker, 1);
  const n = s.ledger.length;
  habitsYearTick(s, p);
  assert.ok(s.ledger.slice(n).some((e) => e.cat === 'Habits'), 'a year of drinking was paid for');
});

test('quitting is hard; rehab is expensive and works better; relapse is real', () => {
  const { s, p } = adult(2);
  for (let i = 0; i < 20; i++) useHabit(s, p, 'nicotine', 1, true);
  const dep = p.habits!.nicotine!.dep;
  p.ext.discipline = 100;
  const r = quitHabit(s, p, 'nicotine');
  assert.match(r, /quit|tried/);
  assert.match(quitHabit(s, p, 'nicotine'), /already/);
  assert.equal(rehabLock(s, p) === undefined || /rehab|need/.test(rehabLock(s, p)!), true);
  if (!rehabLock(s, p)) {
    const c0 = p.cash;
    goToRehab(s, p);
    assert.ok(p.cash < c0 && p.habits!.nicotine!.dep < dep && p.habits!.nicotine!.recovering === s.year);
  }
  // after recovery, using again counts as a relapse
  useHabit(s, p, 'nicotine', 1);
  assert.ok((p.habits!.nicotine!.relapses ?? 0) >= (p.habits!.nicotine!.recovering === undefined ? 1 : 0));
});

test('an untreated addiction hurts work and the people who love you', () => {
  const { s, p } = adult(3);
  if (p.job) endJob(s, p, 'Quit');
  hire(s, p, track('accountant'), 0, 'Ledger & Co', price(s, p.country, 40000));
  const mum = makeNPC(s, { minAge: 55, maxAge: 60, country: p.country });
  relate(s, p, mum, 'parent', 'child', 80, 80);
  const aff0 = mum.rels[p.id]!.aff;
  p.job!.perf = 70;
  for (let y = 0; y < 3; y++) { for (let i = 0; i < 30; i++) useHabit(s, p, 'alcohol', 1, true); habitsYearTick(s, p); }
  assert.ok(mum.rels[p.id]!.aff < aff0, 'family worry');
  assert.ok(!p.job || p.job.perf < 70, 'work suffered');
});

test('mental health responds to life, and treatment helps', () => {
  let got = false;
  for (let seed = 10; seed < 40 && !got; seed++) {
    const { s, p } = adult(seed, 35);
    if (p.job) endJob(s, p, 'Quit');
    for (const id of Object.keys(p.rels)) { const r = p.rels[id]!; r.aff = 10; }
    p.ext.stress = 90;
    for (let y = 0; y < 6 && !got; y++) { habitsYearTick(s, p); got = p.conditions.some((c) => c.id === 'depression' || c.id === 'anxiety'); }
    if (got) {
      const c = p.conditions.find((x) => x.id === 'depression' || x.id === 'anxiety')!;
      assert.match(medicationLock(s, p) ?? '', c.diagnosed ? /^$/ : /doctor/);
      c.diagnosed = true;
      assert.match(startMedication(s, p), /prescribed/);
      const sev = c.severity;
      for (const id of Object.keys(p.rels)) p.rels[id]!.aff = 90;
      p.ext.stress = 20;
      s.year += 1; habitsYearTick(s, p);
      const after = p.conditions.find((x) => x.id === c.id);
      assert.ok(!after || after.severity < sev, 'treatment and support reduced it');
    }
  }
  assert.ok(got, 'isolation, unemployment and stress eventually took a toll');
});

test('weather is seasonal, deterministic, and never touches the game RNG', () => {
  const { s } = adult(4);
  const rng0 = JSON.stringify(s.rng);
  const a = weatherOn(s, 'gb', 2030, 10);
  assert.deepEqual(weatherOn(s, 'gb', 2030, 10), a);
  assert.equal(JSON.stringify(s.rng), rng0);
  assert.equal(seasonOf('gb', 15), 'Winter');
  assert.equal(seasonOf('au', 15), 'Summer');
  assert.equal(seasonOf('sg', 200), 'Wet season');
  let jan = 0, jul = 0;
  for (let d = 1; d <= 31; d++) { jan += weatherOn(s, 'de', 2030, d).temp; jul += weatherOn(s, 'de', 2030, 181 + d).temp; }
  assert.ok(jul > jan + 100, 'July is warmer than January');
});

test('floods and storms damage homes and belongings', () => {
  const { s, p } = adult(5);
  p.country = 'ph'; p.home = { kind: 'owned', rent: 0, label: 'House' };
  for (let i = 0; i < 6; i++) spawn(s, 'laptop_basic', 1, p.id, 'home:x', { q: 60, cond: 100 });
  let hit = false;
  for (let y = 0; y < 60 && !hit; y++) { weatherYearTick(s, p); hit = s.ledger.some((e) => /Flood damage|Storm damage/.test(e.d)); s.year += 1; }
  assert.ok(hit, 'sixty years in a typhoon belt brought damage');
});

test('reputation follows you: scandals hurt hiring, old news fades', () => {
  const { s, p } = adult(6);
  const tr = track('accountant');
  const r0 = reputationOf(s, p);
  const h0 = hireChance(s, p, tr, 0);
  addFact(s, p.id, 'scandal', 'was caught embezzling from a charity', true, [], 9);
  const r1 = reputationOf(s, p);
  assert.ok(r1 < r0 - 10, `${r0} → ${r1}`);
  assert.ok(hireChance(s, p, tr, 0) < h0);
  assert.match(repLabel(-60), /Notorious/);
  s.year += 25;
  addFact(s, p.id, 'news', 'won a local award', true, [], 2);
  assert.ok(reputationOf(s, p) > r1);
});

test('living a day: work takes two parts, needs move, the day ends and the year comes round', () => {
  const { s, p } = adult(7);
  if (p.job) endJob(s, p, 'Quit');
  hire(s, p, track('accountant'), 0, 'Ledger & Co', price(s, p.country, 40000));
  // find a weekday
  s.doy = 1; while (dateOf(s.year, s.doy).weekend || s.doy === 1) s.doy++;
  const v = dayView(s, p);
  assert.ok(v.options.some((o) => o.id === 'work'));
  const r = dayAction(s, p, 'work');
  assert.equal(s.slot, 2);
  assert.ok(r.text.length > 0);
  dayAction(s, p, 'cook');
  const doy = s.doy!;
  const end = dayAction(s, p, 'bed');
  assert.ok(end.dayOver);
  assert.equal(s.doy, doy + 1);
  assert.equal(s.slot, 0);
  // skipping meals all day leaves you hungry
  p.dayNeeds!.food = 20;
  dayAction(s, p, s.doy && dateOf(s.year, s.doy).weekend ? 'liein' : 'skip');
  if (s.slot! < 3) { while (s.slot! < 3) { const o = dayView(s, p).options.find((x) => ['read', 'tv', 'nap', 'chores'].includes(x.id)); if (!o) break; dayAction(s, p, o.id); } }
  const e2 = dayAction(s, p, 'bed');
  assert.match(e2.text, /hungry|exhausted|lonely|shower|good/i);
  // daily gains are capped per year
  const fit0 = p.ext.fitness;
  for (let d = 0; d < 120; d++) { const opts = dayView(s, p).options; if (opts.some((o) => o.id === 'run' && !o.locked)) dayAction(s, p, 'run'); dayAction(s, p, 'bedearly'); }
  assert.ok(p.ext.fitness - fit0 <= 10, `fitness +${p.ext.fitness - fit0}`);
  // the end of the year
  s.doy = 365; s.slot = 3;
  const last = dayAction(s, p, 'bed');
  assert.ok(last.yearOver);
  year(s);
  assert.equal(s.doy, 1);
});

test('long lives with vices, days and weather stay consistent and deterministic', () => {
  const run = (seed: number) => {
    const g = newGame({ seed, startAge: 14 });
    for (let y = 0; y < 60; y++) {
      playYear(g, seed + y);
      const p = player(g);
      if (!p.alive) break;
      for (let d = 0; d < 3 && !g.pending.length; d++) { const o = dayView(g, p).options.filter((x) => !x.locked); if (!o.length) break; dayAction(g, p, o[(seed + y + d) % o.length]!.id); }
      advanceYear(g);
      const e = checkInvariants(g);
      if (e.length) assert.fail(`seed ${seed} year ${g.year}: ${e.join('; ')}`);
    }
    return JSON.stringify([player(g).habits, player(g).conditions, g.year]);
  };
  assert.equal(run(321), run(321));
  for (let seed = 1; seed <= 5; seed++) run(5500 + seed);
  void ageOf;
});
