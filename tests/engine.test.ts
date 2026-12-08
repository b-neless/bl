import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, advanceYear, continueAs, eligibleHeirs, checkAchievements, fastForward } from '../src/engine/sim.js';
import { migrate } from '../src/engine/migrate.js';
import { player, ageOf, price, netWorth } from '../src/engine/core.js';
import { Rng, seedState } from '../src/engine/rng.js';
import { meetsReq } from '../src/engine/education.js';
import { taxOn, annuity, livingCost } from '../src/engine/finance.js';
import { allEvents, queueEvent, resolveEvent, isEligible } from '../src/engine/events.js';
import { ACTIVITIES, activityLock, runActivity } from '../src/engine/activities.js';
import { interactionsFor, interact, killPerson } from '../src/engine/relationships.js';
import { ACHIEVEMENTS } from '../src/content/achievements.js';
import { TRACKS } from '../src/content/careers.js';
import { playYear } from './autoplayer.js';
import { checkInvariants } from './invariants.js';
import type { GameState } from '../src/engine/types.js';

function runLife(seed: number, years = 130, auto = true): GameState {
  const s = newGame({ seed });
  for (let y = 0; y < years; y++) {
    if (auto) playYear(s, seed + y);
    if (!player(s).alive) break;
    advanceYear(s);
  }
  return s;
}

test('RNG is deterministic and serialisable', () => {
  const a = new Rng(seedState(42)), b = new Rng(seedState(42));
  for (let i = 0; i < 1000; i++) assert.equal(a.next(), b.next());
  const st = [...a.s];
  const c = new Rng(st);
  assert.equal(c.next(), a.next());
});

test('same seed produces the same life', () => {
  const x = runLife(1234, 40), y = runLife(1234, 40);
  assert.equal(JSON.stringify(x), JSON.stringify(y));
});

test('save → load → continue is identical to never saving', () => {
  const a = runLife(777, 30);
  const b = migrate(JSON.parse(JSON.stringify(a)) as GameState);
  for (let i = 0; i < 20; i++) {
    for (const s of [a, b]) { playYear(s, 99 + i); if (player(s).alive) advanceYear(s); }
  }
  assert.equal(JSON.stringify(a), JSON.stringify(b));
});

test('education requirements resolve correctly', () => {
  const s = newGame({ seed: 5 });
  const p = player(s);
  assert.equal(meetsReq(p, 'none'), true);
  assert.equal(meetsReq(p, 'secondary'), false);
  p.edu.degrees.push({ kind: 'secondary', school: 'x', year: 1, gpa: 300, honors: false });
  p.edu.degrees.push({ kind: 'bachelor', major: 'cs', school: 'x', year: 1, gpa: 300, honors: false });
  assert.equal(meetsReq(p, 'bachelor:cs,math'), true);
  assert.equal(meetsReq(p, 'bachelor:nursing'), false);
  assert.equal(meetsReq(p, 'bachelor'), true);
  assert.equal(meetsReq(p, 'medical|bachelor:cs'), true);
  assert.equal(meetsReq(p, 'medical'), false);
});

test('taxes are progressive and loans amortise', () => {
  const s = newGame({ seed: 9, country: 'gb' });
  const low = taxOn(s, 'gb', price(s, 'gb', 20000)), high = taxOn(s, 'gb', price(s, 'gb', 200000));
  assert.ok(low / price(s, 'gb', 20000) < high / price(s, 'gb', 200000));
  const pay = annuity(100000, 0.05, 25);
  let bal = 100000;
  for (let i = 0; i < 25; i++) bal = bal * 1.05 - pay;
  assert.ok(Math.abs(bal) < 25, 'loan should be repaid after its term');
});

test('every career track is well formed', () => {
  const ids = new Set<string>();
  for (const t of TRACKS) {
    assert.ok(!ids.has(t.id), 'duplicate track ' + t.id); ids.add(t.id);
    assert.ok(t.levels.length >= 1);
    for (const l of t.levels) assert.ok(l.salary > 0 && Number.isFinite(l.salary), `${t.id} salary`);
  }
});

test('every event and every choice runs safely on varied lives', () => {
  const seeds = [11, 22, 33, 44, 55, 66, 77, 88];
  let ran = 0;
  for (const seed of seeds) {
    for (const age of [3, 9, 15, 22, 35, 50, 72]) {
      const base = newGame({ seed });
      fastForward(base, age);
      if (!player(base).alive) continue;
      for (const d of allEvents()) {
        for (let ci = 0; ci < d.choices.length; ci++) {
          const s = structuredClone(base);
          s.pending = [];
          delete s.cooldowns[d.id];
          if (!isEligible(s, d) && !d.id.startsWith('sys_')) break;
          if (d.id === 'sys_trial') player(s).flags.pendingTrial = 1;
          if (!queueEvent(s, d)) break;
          const ev = s.pending[s.pending.length - 1]!;
          if (ev.choices[ci]?.locked) continue;
          resolveEvent(s, ev.uid, ci);
          ran++;
          const errs = checkInvariants(s).filter((e) => !e.includes('negative cash'));
          assert.deepEqual(errs, [], `event ${d.id} choice ${ci}`);
        }
      }
    }
  }
  assert.ok(ran > 500, 'ran ' + ran);
});

test('every activity and interaction runs safely', () => {
  for (const seed of [3, 4, 5]) {
    for (const age of [6, 17, 30, 66]) {
      const base = newGame({ seed });
      fastForward(base, age);
      if (!player(base).alive) continue;
      for (const a of ACTIVITIES) {
        const s = structuredClone(base);
        const p = player(s);
        if (activityLock(s, p, a)) continue;
        const opt = a.options?.(s, p).find((o) => !o.locked);
        runActivity(s, p, a.id, opt?.id, 0.7);
        assert.deepEqual(checkInvariants(s).filter((e) => !e.includes('negative cash')), [], 'activity ' + a.id);
      }
      for (const id of Object.keys(player(base).rels)) {
        for (const it of interactionsFor(base, player(base), base.people[id]!)) {
          if (it.locked) continue;
          const s = structuredClone(base);
          interact(s, player(s), s.people[id]!, it.id, 1000);
          assert.deepEqual(checkInvariants(s).filter((e) => !e.includes('negative cash')), [], 'interaction ' + it.id);
        }
      }
    }
  }
});

test('mass simulation: 400 full lives keep every invariant', () => {
  const unlocked = new Set<string>();
  const ages: number[] = [];
  for (let seed = 1; seed <= 400; seed++) {
    const s = newGame({ seed });
    for (let y = 0; y < 130; y++) {
      playYear(s, seed * 1000 + y);
      if (!player(s).alive) break;
      advanceYear(s);
      const errs = checkInvariants(s);
      if (errs.length) assert.fail(`seed ${seed} year ${s.year}: ${errs.slice(0, 5).join('; ')}`);
    }
    for (const id of Object.keys(s.achievements)) unlocked.add(id);
    ages.push(ageOf(s, player(s)));
  }
  ages.sort((a, b) => a - b);
  const median = ages[Math.floor(ages.length / 2)]!;
  assert.ok(median >= 55 && median <= 95, 'median lifespan ' + median);
  // random play lives modern lives only, so the historical eras' achievements are out of its reach
  const modern = ACHIEVEMENTS.filter((x) => !['Medieval', 'Roman', 'Viking', 'Greek', 'Byzantine', 'Abbasid', 'Mali', 'Vijayanagara', 'Song', 'Edo', 'Aztec', 'Inca', 'Victorian', 'Frontier', 'Chicago', 'Meiji', 'Ottoman', 'Qing', 'Russia', 'Mughal', 'Florence', 'Joseon', 'Persia', 'Tudor', 'Egypt', 'Boston', 'Paris', 'Rio', 'Mongol', 'Amsterdam', 'Babylon', 'Maya', 'Bombay', 'Heian'].includes(x.cat));
  const got = modern.filter((x) => unlocked.has(x.id)).length;
  assert.ok(got >= modern.length * 0.5, `only ${got}/${modern.length} modern achievements reached by random play`);
});

test('dynasties: lives continue through heirs for several generations', () => {
  let maxGen = 0;
  for (let seed = 500; seed < 540 && maxGen < 3; seed++) {
    const s = newGame({ seed });
    for (let y = 0; y < 400; y++) {
      const p = player(s);
      if (!p.alive) {
        const h = eligibleHeirs(s);
        if (!h.length) break;
        const before = netWorth(s, h[0]!);
        assert.equal(continueAs(s, h[0]!.id).startsWith('Now playing'), true);
        assert.ok(netWorth(s, player(s)) >= before - 1);
        continue;
      }
      // encourage having children
      if (ageOf(s, p) === 30 && !p.children.length) p.pregnancy = { due: s.year + 1 };
      playYear(s, seed + y);
      if (player(s).alive) advanceYear(s);
      const errs = checkInvariants(s);
      if (errs.length) assert.fail(`seed ${seed}: ${errs.slice(0, 3).join('; ')}`);
    }
    maxGen = Math.max(maxGen, s.generation);
    checkAchievements(s);
  }
  assert.ok(maxGen >= 3, 'reached generation ' + maxGen);
});

test('dead players cannot act and corrupted saves are rejected', () => {
  const s = runLife(42, 200);
  assert.equal(player(s).alive, false);
  assert.throws(() => advanceYear(s));
  const bad = JSON.parse(JSON.stringify(s)) as GameState;
  bad.v = 999;
  assert.throws(() => migrate(bad));
});

import { foundBusiness, bizAction, ownedBusinesses, bizTick } from '../src/engine/business.js';
import { buildChallenge, checkChallenge, dailyChallenge, weeklyChallenge, GOALS } from '../src/content/challenges.js';
import { validateMod, applyMod, EXAMPLE_MOD } from '../src/engine/mods.js';
import { ACTIVITY_BY_ID } from '../src/engine/activities.js';
import { TRACK_BY_ID } from '../src/content/careers.js';

test('businesses: found, run, inherit and sell', () => {
  const s = newGame({ seed: 4242, startAge: 30, wealth: 4 });
  const p = player(s);
  p.cash += price(s, p.country, 2_000_000);
  const r = foundBusiness(s, p, 'cafe', 'cash', 'Test Café');
  assert.match(r, /founded/);
  const b = ownedBusinesses(s, p)[0]!;
  bizAction(s, p, b, 'hire5');
  bizAction(s, p, b, 'mkt:2');
  for (let i = 0; i < 10; i++) { bizTick(s, b); }
  assert.ok(b.history.length === 10);
  for (const e of checkInvariants(s)) assert.fail(e);
  // inheritance passes the business to the heir
  p.pregnancy = { due: s.year };
  advanceYear(s);
  const kid = s.people[p.children[p.children.length - 1]!];
  assert.ok(kid);
  if (!b.closed) {
    for (let i = 0; i < 80 && player(s).alive; i++) { p.conditions = [{ id: 'cancer_lung', since: s.year, severity: 100, diagnosed: true }]; p.stats.health = 1; s.pending = []; advanceYear(s); }
    if (!player(s).alive && eligibleHeirs(s).length) {
      const heir = eligibleHeirs(s)[0]!;
      continueAs(s, heir.id);
      if (!b.closed) assert.equal(b.ownerId, heir.id);
    }
  }
  for (const e of checkInvariants(s)) assert.fail(e);
});

test('royal lives: born royal, succession on the monarch\'s death', () => {
  const s = newGame({ seed: 777, royal: true });
  const p = player(s);
  assert.equal(p.fameCareer?.kind, 'royal');
  const monarch = s.people[String(p.fameCareer!.extra.monarchId)]!;
  assert.ok(monarch.flags.monarch);
  // make the player the eldest child and kill the monarch
  for (const id of monarch.children) if (id !== p.id) s.people[id]!.birthYear = p.birthYear + 1;
  for (let i = 0; i < 20; i++) { s.pending = []; advanceYear(s); }
  monarch.alive = false; monarch.deathYear = s.year;
  s.pending = []; advanceYear(s);
  if (player(s).alive) assert.equal(player(s).fameCareer?.level, 3);
});

test('challenges are deterministic and detect completion', () => {
  const d = new Date('2026-12-06T12:00:00Z');
  assert.deepEqual(dailyChallenge(d), dailyChallenge(d));
  assert.notDeepEqual(dailyChallenge(d).goals, dailyChallenge(new Date('2026-12-07T12:00:00Z')).goals);
  assert.equal(weeklyChallenge(d).goals.length, 4);
  const c = buildChallenge('t', 'Test', 'seed', 3, true);
  assert.equal(c.goals.length, 3);
  const s = newGame({ seed: 5, challenge: { id: 'x', title: 'Live to 80', goals: [{ key: 'age', arg: 80, text: 'Live to 80' }], done: [], started: 0 } });
  player(s).birthYear -= 81;
  assert.deepEqual(checkChallenge(s, player(s)), ['Live to 80']);
  assert.ok(s.challenge!.completed);
  // every goal check runs safely
  for (const g of GOALS) for (const a of g.args.slice(0, 3)) g.check(s, player(s), a);
});

test('mods: validation rejects bad data, example mod loads and plays', () => {
  assert.ok(validateMod({ id: 'Bad Id', name: '', version: '1', bl: 9 }).errors.length >= 3);
  assert.ok(validateMod({ id: 'x', name: 'X', version: '1', bl: 1, activities: [{ id: 'a', cat: 'c', label: 'l', desc: 'd', min: 5, effects: { health: 999 }, results: ['r'] }] }).errors.some((e) => e.includes('out of range')));
  assert.ok(validateMod({ id: 'x', name: 'X', version: '1', bl: 1, requires: ['nope'] }).errors[0]!.includes('nope'));
  const v = validateMod(EXAMPLE_MOD);
  assert.deepEqual(v.errors, []);
  applyMod(v.mod!);
  assert.ok(TRACK_BY_ID['mod-coffee-culture-coffee']);
  const s = newGame({ seed: 8, startAge: 20 });
  const out = runActivity(s, player(s), 'mod-coffee-culture-cupping');
  assert.ok(out.text.length > 0);
  assert.ok(ACTIVITY_BY_ID['mod-coffee-culture-cupping']);
  for (const e of checkInvariants(s)) assert.fail(e);
});

test('supernatural mode: vampires stop ageing and the mode stays opt-in', () => {
  const s = newGame({ seed: 31337, startAge: 25, opts: { supernatural: true } });
  const d = allEvents().find((e) => e.id === 'v_stranger')!;
  s.pending = [];
  queueEvent(s, d);
  resolveEvent(s, s.pending[0]!.uid, 0);
  const p = player(s);
  assert.equal(p.flags.vampire, 25);
  for (let i = 0; i < 120 && player(s).alive; i++) { runActivity(s, p, 'feed'); playYear(s, 9000 + i); if (player(s).alive) advanceYear(s); for (const e of checkInvariants(s)) assert.fail(e); }
  // (the random player may find the cure and become mortal again — only judge lives that stayed vampires)
  if (p.flags.vampire !== undefined) assert.ok(ageOf(s, p) > 100 || !/old age|cancer|heart|dementia/i.test(p.deathCause ?? ''), `vampire died of ${p.deathCause} at ${ageOf(s, p)}`);
  const normal = newGame({ seed: 31337, startAge: 25 });
  assert.equal(isEligible(normal, d), false);
});

test('mass simulation in supernatural and royal worlds', () => {
  for (let seed = 1; seed <= 60; seed++) {
    const s = newGame({ seed: 70000 + seed, royal: seed % 2 === 0, opts: { supernatural: true } });
    for (let y = 0; y < 150; y++) {
      playYear(s, seed * 31 + y);
      if (!player(s).alive) break;
      advanceYear(s);
      const errs = checkInvariants(s);
      if (errs.length) assert.fail(`seed ${seed}: ${errs.slice(0, 3).join('; ')}`);
    }
  }
});

test('children at home never pay pet upkeep, and jobless adults at home owe no household contribution', async () => {
  const { adoptPet } = await import('../src/engine/pets.js');
  // a childhood that survives to 14 (children can die young in this game)
  let s = newGame({ seed: 4242, country: 'gb' });
  let before = 0;
  for (let seed = 4242; seed < 4262; seed++) {
    s = newGame({ seed, country: 'gb' });
    for (let y = 0; y < 6 && player(s).alive; y++) advanceYear(s), (s.pending = []);
    if (!player(s).alive) continue;
    adoptPet(s, player(s), 'Dog', 'free');
    before = s.ledger.length;
    for (let y = 0; y < 8 && player(s).alive; y++) { advanceYear(s); s.pending = []; }
    if (player(s).alive) break;
  }
  const p = player(s);
  assert.ok(p.alive && ageOf(s, p) < 18);
  assert.equal(s.ledger.slice(before).filter((x) => x.cat === 'Pets' && x.amt < 0).length, 0, 'a child was charged for pet care');
  assert.ok(!p.loans.some((l) => l.kind === 'debt'), 'a child fell into debt');
  // adult with no income living at home
  let s2 = newGame({ seed: 777, startAge: 18 });
  for (let seed = 778; !player(s2).alive && seed < 800; seed++) s2 = newGame({ seed, startAge: 18 });
  const q = player(s2);
  q.home = { kind: 'parents', rent: 0, label: 'Family home' };
  delete q.job; delete q.edu.current;
  const b2 = s2.ledger.length;
  advanceYear(s2);
  assert.equal(s2.ledger.slice(b2).filter((x) => x.cat === 'Living costs').length, 0, 'jobless adult at home was charged a household contribution');
});

test('harsh difficulty: living costs more for the player only', () => {
  const mk = (difficulty: 'easy' | 'normal' | 'hard') => newGame({ seed: 991, startAge: 25, opts: { mode: 'classic', difficulty, gambling: true, crime: true } });
  const [e, n, h] = (['easy', 'normal', 'hard'] as const).map((d) => { const s = mk(d); const p = player(s); p.home = { ...p.home, kind: 'owned' }; return livingCost(s, p); });
  assert.ok(e! < n! && n! < h!, `${e} < ${n} < ${h}`);
});

test('a choice that became unaffordable is re-locked, and the event passes if nothing is left', () => {
  const s = newGame({ seed: 77, startAge: 30 });
  const p = player(s);
  const d = allEvents().find((x) => x.id === 'busker')!;
  p.cash = price(s, p.country, 1000);
  assert.ok(queueEvent(s, d));
  const ev = s.pending[s.pending.length - 1]!;
  const tip = ev.choices.findIndex((c) => /tip/i.test(c.label));
  assert.ok(tip >= 0 && !ev.choices[tip]!.locked);
  p.cash = 0; // spent the money before answering
  const r = resolveEvent(s, ev.uid, tip);
  assert.match(r!.text, /need/i);
  const again = s.pending.find((x) => x.uid === ev.uid);
  if (again) assert.ok(again.choices[tip]!.locked, 'the tip is now shown as locked');
  assert.equal(p.cash, 0);
});

test('an NPC business owner’s death passes the business to family', () => {
  const s = newGame({ seed: 4243, startAge: 30, wealth: 4 });
  const p = player(s);
  const mum = s.people[p.parents[0]!]!;
  mum.cash += price(s, mum.country, 3_000_000);
  p.cash += price(s, p.country, 2_000_000);
  foundBusiness(s, p, 'cafe', 'cash', 'Family Café');
  const b = ownedBusinesses(s, p)[0]!;
  b.ownerId = mum.id; // the café belongs to mum
  killPerson(s, mum, 'Old age');
  assert.equal(b.ownerId, p.id);
  for (const e of checkInvariants(s)) assert.fail(e);
});

test('a life that starts at a chosen age always starts alive', () => {
  for (let seed = 1; seed <= 150; seed++) assert.ok(player(newGame({ seed, startAge: 30 })).alive, `seed ${seed}`);
});
