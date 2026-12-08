// Bombay from 1896: rupees, annas and pice; the plague and the influenza; the mill
// shift, the film studio and the movement played as cards; the weaving sheds closed
// to Dalits and women; English as the key to the offices; jail for the satyagrahi.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newBoGame, BOS, boActions, boAct, boYear, careerRank } from '../src/engine/bombay/life.js';
import { shiftView, shiftChoose, finishShift } from '../src/engine/shifts.js';
import { player, ageOf, money } from '../src/engine/core.js';
import { applyPreset } from '../src/engine/cheats.js';
import { eligibleHeirs, continueAs } from '../src/engine/sim.js';
import { RS, BO_CAMPAIGNS, BO_CHRONICLE, BO_START, GIRANGAON, FORT, KALBADEVI } from '../src/content/bombay.js';
import { SHIFT_CARDS } from '../src/content/shifts.js';
import { HIST_EVENTS } from '../src/content/histevents.js';
import { isEligible } from '../src/engine/events.js';
import { ACHIEVEMENTS } from '../src/content/achievements.js';
import type { GameState } from '../src/engine/types.js';

const play = (s: GameState) => {
  const p = player(s);
  for (let i = 0; i < 8 && s.shift; i++) { const v = shiftView(s, p); if (!v || v.done || !v.card) break; shiftChoose(s, p, 0); }
  return s.shift ? finishShift(s, p) : '';
};
const lock = (s: GameState, id: string) => boActions(s, player(s)).find((a) => a.id === id)?.locked ?? '';
const at = (s: GameState, y: number, age = 25) => { s.year = y; player(s).birthYear = y - age; };
const ev = (id: string) => HIST_EVENTS.find((d) => d.id === id)!;

test('a Bombay life begins in 1896, counted in rupees, annas and pice', () => {
  const s = newBoGame({ seed: 1, cls: 'girangaon', start: 'youth', gender: 'male' });
  assert.equal(s.era, 'bombay');
  assert.equal(s.year, BO_START);
  assert.equal(ageOf(s, player(s)), 16);
  assert.equal(BOS(s).place, GIRANGAON);
  assert.equal(money(s, 3), '3 pice');
  assert.equal(money(s, 22), '5 annas 2 pice');
  assert.equal(money(s, RS(12.5)), '12 rupees 8 annas');
  assert.equal(money(s, RS(125000)), '1,25,000 rupees');
  const p = newBoGame({ seed: 2, cls: 'parsi', start: 'adult', gender: 'female' });
  assert.equal(BOS(p).place, FORT);
  assert.equal(BOS(p).english, true);
  assert.equal(BOS(p).faith, 'zoroastrian');
  const b = newBoGame({ seed: 3, cls: 'bania', start: 'adult' });
  assert.equal(BOS(b).place, KALBADEVI);
});

test('every campaign has its card; the chronicle stays in the period; the decks are real', () => {
  for (const w of BO_CAMPAIGNS) assert.ok(SHIFT_CARDS.some((c) => c.id === `bo_named.${w.card}`), w.id);
  assert.ok(SHIFT_CARDS.some((c) => c.id === 'bo_named.alt'));
  for (const c of BO_CHRONICLE) assert.ok(c.y >= 1896 && c.y <= 1950, c.id);
  assert.ok(SHIFT_CARDS.filter((c) => c.deck === 'bo_girni').length >= 6);
  assert.ok(SHIFT_CARDS.filter((c) => c.deck === 'bo_studio').length >= 6);
  assert.equal(ACHIEVEMENTS.filter((a) => a.cat === 'Bombay').length, 10);
});

test('the rules: the weaving sheds, English, the films before 1913', () => {
  const d = newBoGame({ seed: 4, cls: 'mahar', start: 'adult', gender: 'male' });
  boAct(d, player(d), 'bo_quit');
  assert.match(lock(d, 'bo_trade:weaver'), /Dalits/);
  assert.equal(lock(d, 'bo_trade:spinner'), '');
  assert.match(lock(d, 'bo_trade:clerk'), /English/);
  assert.match(lock(d, 'bo_trade:actor'), /1913/);
  const w = newBoGame({ seed: 5, cls: 'girangaon', start: 'adult', gender: 'female' });
  boAct(w, player(w), 'bo_quit');
  assert.match(lock(w, 'bo_trade:weaver'), /reeling/);
});

test('school and English: the key to the offices', () => {
  const s = newBoGame({ seed: 6, cls: 'girangaon', start: 'born', gender: 'male' });
  applyPreset(s, 'Immortal Life');
  while (ageOf(s, player(s)) < 6) { boYear(s); s.pending = []; }
  boAct(s, player(s), 'bo_school');
  while (!BOS(s).literate) { boYear(s); s.pending = []; }
  for (const id of player(s).parents) s.people[id]!.cash = RS(200);
  assert.equal(lock(s, 'bo_english'), '');
  boAct(s, player(s), 'bo_english');
  for (let i = 0; i < 6; i++) { boYear(s); s.pending = []; }
  assert.equal(BOS(s).english, true);
});

test('the mill shift, the films, and the jobber', () => {
  const s = newBoGame({ seed: 7, cls: 'girangaon', start: 'adult', gender: 'male' });
  applyPreset(s, 'Immortal Life');
  assert.equal(boAct(s, player(s), 'bo_girni'), 'GIRNI');
  play(s);
  assert.equal(BOS(s).shifts, 1);
  BOS(s).trade!.skill = 60; BOS(s).standing = 20; s.yearUse = {};
  boAct(s, player(s), 'bo_jobber');
  assert.equal(careerRank(BOS(s))?.id, 'jobber');
  BOS(s).standing = 99; player(s).stats.smarts = 90;
  for (let i = 0; i < 10; i++) { BOS(s).career!.since = s.year - 10; boAct(s, player(s), 'bo_promote'); s.yearUse = {}; }
  assert.match(lock(s, 'bo_promote'), /English/);
  BOS(s).english = true;
  for (let i = 0; i < 60 && !player(s).flags.boManager; i++) { BOS(s).career!.since = s.year - 10; boAct(s, player(s), 'bo_promote'); s.yearUse = {}; }
  assert.equal(player(s).flags.boManager, 1);
  const a = newBoGame({ seed: 8, cls: 'goan', start: 'adult', gender: 'female' });
  applyPreset(a, 'Immortal Life');
  at(a, 1925, 22);
  boAct(a, player(a), 'bo_quit');
  boAct(a, player(a), 'bo_trade:actor');
  for (let i = 0; i < 14 && !player(a).flags.boStar; i++) { assert.equal(boAct(a, player(a), 'bo_studio'), 'STUDIO'); play(a); a.yearUse = {}; }
  assert.equal(player(a).flags.boStar, 1);
});

test('the movement: salt, Quit India, and jail', () => {
  const s = newBoGame({ seed: 9, cls: 'girangaon', start: 'adult', gender: 'female' });
  applyPreset(s, 'Immortal Life');
  at(s, 1930, 30);
  assert.equal(boAct(s, player(s), 'bo_campaign'), 'SATYAGRAHA');
  play(s);
  assert.equal(player(s).flags.boSalt, 1);
  let jailed = !!BOS(s).jailUntil;
  for (let i = 0; i < 20 && !jailed; i++) { s.yearUse = {}; delete BOS(s).jailUntil; boAct(s, player(s), 'bo_campaign'); play(s); jailed = !!BOS(s).jailUntil; }
  assert.ok(jailed, 'a satyagrahi goes to jail sooner or later');
  assert.match(lock(s, 'bo_work'), /jail/);
  s.year = 1942; delete BOS(s).jailUntil; s.yearUse = {};
  assert.equal(boAct(s, player(s), 'bo_campaign'), 'SATYAGRAHA');
  play(s);
  assert.equal(player(s).flags.boQuit, 1);
});

test('from volunteer to minister — only when there is an Indian ministry', () => {
  const c = newBoGame({ seed: 10, cls: 'parsi', start: 'adult', gender: 'male' });
  applyPreset(c, 'Immortal Life');
  at(c, 1925, 40);
  boAct(c, player(c), 'bo_public');
  BOS(c).standing = 99; player(c).stats.smarts = 90;
  for (let i = 0; i < 40; i++) { BOS(c).career!.since = c.year - 10; boAct(c, player(c), 'bo_promote'); c.yearUse = {}; }
  assert.equal(careerRank(BOS(c))?.id, 'legislator');
  assert.match(lock(c, 'bo_promote'), /ministry/);
  c.year = 1937;
  for (let i = 0; i < 40 && !player(c).flags.boMinister; i++) { BOS(c).career!.since = c.year - 10; boAct(c, player(c), 'bo_promote'); c.yearUse = {}; }
  assert.equal(player(c).flags.boMinister, 1);
});

test('the great strike, the plague years, Mahad and midnight', () => {
  const s = newBoGame({ seed: 11, cls: 'girangaon', start: 'adult', gender: 'male' });
  applyPreset(s, 'Immortal Life');
  for (let i = 0; i < 3; i++) { boYear(s); s.pending = []; }
  assert.equal(player(s).flags.boPlague, 1);
  at(s, 1927, 40);
  assert.equal(isEligible(s, ev('bo_mahad')), true);
  boYear(s); s.pending = [];
  assert.equal(s.year, 1928);
  assert.equal(player(s).flags.boStrike, 1);
  assert.equal(BOS(s).strike, true);
  assert.match(lock(s, 'bo_girni'), /strike/);
  at(s, 1946, 50);
  boYear(s); s.pending = [];
  assert.equal(player(s).flags.boMidnight, 1);
});

test('sixty years run cleanly for every family, and an heir carries on', () => {
  for (const cls of ['girangaon', 'mahar', 'parsi', 'bania', 'muslim', 'goan'] as const) {
    for (const gender of ['male', 'female'] as const) {
      const g = newBoGame({ seed: 21, cls, start: 'adult', gender });
      boAct(g, player(g), 'bo_marry');
      for (let i = 0; i < 55 && player(g).alive; i++) {
        const me = player(g);
        const acts = boActions(g, me).filter((a) => !a.locked && !a.id.startsWith('bo_trade') && !['bo_continue', 'bo_leavecareer', 'bo_quit'].includes(a.id) && !a.id.startsWith('bo_to'));
        for (const a of acts.slice(0, 8)) { const r = boAct(g, me, a.id); if (r === 'GIRNI' || r === 'STUDIO' || r === 'SATYAGRAHA') play(g); }
        boYear(g);
        g.pending = [];
        assert.ok(Number.isFinite(player(g).cash), `${cls} money`);
      }
      const heirs = eligibleHeirs(g);
      if (!player(g).alive && heirs.length) { continueAs(g, heirs[0]!.id); assert.equal(g.era, 'bombay'); assert.ok(player(g).alive); }
    }
  }
});
