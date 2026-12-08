// Chicago from 1920: Prohibition, jazz and the Outfit played as cards, the machine,
// the Crash and the Depression, the New Deal, redlining, the war and the GI Bill.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newChiGame, CS, chiActions, chiAct, chiYear, careerRank } from '../src/engine/chicago/life.js';
import { shiftView, shiftChoose, finishShift } from '../src/engine/shifts.js';
import { player, ageOf, money } from '../src/engine/core.js';
import { applyPreset } from '../src/engine/cheats.js';
import { eligibleHeirs, continueAs } from '../src/engine/sim.js';
import { USD, CHI_WARS, CHI_CHRONICLE, CHI_START, marketReturn } from '../src/content/chicago.js';
import { SHIFT_CARDS } from '../src/content/shifts.js';
import { ACHIEVEMENTS } from '../src/content/achievements.js';
import type { GameState } from '../src/engine/types.js';

const play = (s: GameState) => {
  const p = player(s);
  for (let i = 0; i < 8 && s.shift; i++) { const v = shiftView(s, p); if (!v || v.done || !v.card) break; shiftChoose(s, p, 0); }
  return s.shift ? finishShift(s, p) : '';
};
const lock = (s: GameState, id: string) => chiActions(s, player(s)).find((a) => a.id === id)?.locked ?? '';
const turn = (s: GameState, to: number) => { while (s.year < to && player(s).alive) { chiYear(s); s.pending = []; } };

test('a Chicago life begins in 1920, counted in dollars and cents', () => {
  const s = newChiGame({ seed: 1, cls: 'worker', origin: 'polish', start: 'youth', gender: 'male' });
  assert.equal(s.era, 'chicago');
  assert.equal(s.year, CHI_START);
  assert.equal(ageOf(s, player(s)), 16);
  assert.equal(CS(s).hood, 'Back of the Yards');
  assert.equal(CS(s).trade?.id, 'packing');
  assert.equal(money(s, USD(1100)), '$1,100');
  assert.ok(CS(s).news.some((n) => /Prohibition/.test(n)));
  const b = newChiGame({ seed: 2, cls: 'rich', origin: 'black', start: 'adult' });
  assert.equal(CS(b).hood, 'Bronzeville', 'a rich Black family still lives in Bronzeville');
  const r = newChiGame({ seed: 2, cls: 'rich', origin: 'irish', start: 'adult' });
  assert.equal(CS(r).hood, 'the Gold Coast');
  assert.ok(CS(r).degree);
});

test('the wars have their battle cards; the chronicle stays in the period; the decks are real', () => {
  for (const w of CHI_WARS) assert.ok(SHIFT_CARDS.some((c) => c.id === `gi_named.${w.card}`), w.id);
  assert.ok(SHIFT_CARDS.some((c) => c.id === 'gi_named.alt'));
  for (const c of CHI_CHRONICLE) assert.ok(c.y >= 1920 && c.y <= 1960, c.id);
  assert.ok(SHIFT_CARDS.filter((c) => c.deck === 'cg_run').length >= 6);
  assert.ok(SHIFT_CARDS.filter((c) => c.deck === 'cg_gig').length >= 6);
  assert.ok(ACHIEVEMENTS.filter((a) => a.cat === 'Chicago').length >= 10);
  assert.ok(marketReturn(1929) < 1 && marketReturn(1927) > 1);
});

test('who may do what: porters, the Outfit, the WAC, the council and the red line', () => {
  const w = newChiGame({ seed: 3, cls: 'clerk', start: 'adult', gender: 'female' });
  assert.match(lock(w, 'c_outfit'), /did not take women/);
  assert.match(lock(w, 'c_army'), /1942/);
  player(w).birthYear = 1898;
  assert.equal(lock(w, 'c_police'), '', 'Chicago had policewomen');
  const a = newChiGame({ seed: 4, cls: 'worker', origin: 'american', start: 'adult', gender: 'male' });
  chiAct(a, player(a), 'c_quit');
  assert.match(lock(a, 'c_trade:porter'), /only Black men/);
  const b = newChiGame({ seed: 4, cls: 'worker', origin: 'black', start: 'adult', gender: 'male' });
  chiAct(b, player(b), 'c_quit');
  assert.equal(lock(b, 'c_trade:porter'), '');
  assert.match(lock(b, 'c_trade:lawyer'), /degree/);
  b.year = 1934; player(b).cash = USD(5000);
  assert.match(lock(b, 'c_mortgage'), /shaded red/);
  a.year = 1934; player(a).cash = USD(5000);
  assert.equal(lock(a, 'c_mortgage'), '');
  const m = newChiGame({ seed: 5, cls: 'shopkeeper', start: 'adult', gender: 'female' });
  const pm = player(m);
  CS(m).career = { track: 'machine', rank: 1, since: 1920 }; CS(m).standing = 90; pm.stats.smarts = 90;
  assert.match(lock(m, 'c_promote'), /1971/);
});

test('the Crash, the Depression and the New Deal', () => {
  const s = newChiGame({ seed: 6, cls: 'clerk', start: 'adult', gender: 'male' });
  applyPreset(s, 'Immortal Life');
  const p = player(s);
  turn(s, 1928);
  p.cash = USD(3000);
  chiAct(s, p, 'c_stocks');
  const before = CS(s).stocks;
  turn(s, 1930);
  assert.ok(CS(s).stocks < before, 'the stocks fell in the Crash');
  assert.equal(p.flags.cgCrash, 1);
  CS(s).idle = true;
  s.year = 1935;
  assert.equal(lock(s, 'c_wpa'), '');
  chiAct(s, p, 'c_wpa');
  assert.equal(p.flags.cgWPA, 1);
});

test('the Outfit and jazz, played as cards; prison; the draft and Normandy', () => {
  const s = newChiGame({ seed: 7, cls: 'worker', origin: 'italian', start: 'adult', gender: 'male' });
  applyPreset(s, 'Immortal Life');
  const p = player(s);
  chiAct(s, p, 'c_outfit');
  assert.equal(careerRank(CS(s))?.id, 'lookout');
  assert.equal(chiAct(s, p, 'c_run'), 'RUN');
  assert.ok(shiftView(s, p)?.card);
  play(s);
  assert.equal(CS(s).runs, 1);
  CS(s).heat = 100;
  let jailed = false;
  for (let i = 0; i < 12 && !jailed; i++) { chiYear(s); s.pending = []; jailed = !!CS(s).prison; CS(s).heat = 100; }
  assert.ok(jailed, 'heat leads to Joliet');
  assert.ok(chiActions(s, p).every((a) => a.group === 'Joliet'));
  const j = newChiGame({ seed: 8, cls: 'worker', origin: 'black', start: 'adult', gender: 'female' });
  const q = player(j);
  chiAct(j, q, 'c_quit');
  chiAct(j, q, 'c_trade:musician');
  assert.equal(chiAct(j, q, 'c_gig'), 'GIG');
  play(j);
  assert.equal(CS(j).gigs, 1);
  const d = newChiGame({ seed: 9, cls: 'worker', origin: 'polish', start: 'born', gender: 'male' });
  applyPreset(d, 'Immortal Life');
  const r = player(d);
  CS(d).trade = { id: 'packing', skill: 30, since: 1938 };
  turn(d, 1944);
  if (CS(d).career?.track !== 'army') { chiAct(d, r, 'c_quit'); chiAct(d, r, 'c_army'); }
  assert.equal(CS(d).career?.track, 'army');
  assert.equal(chiAct(d, r, 'c_campaign'), 'GI');
  play(d);
  assert.equal(r.flags.cgNormandy, 1);
  turn(d, 1946);
  assert.notEqual(CS(d).career?.track, 'army', 'discharged after the war');
  assert.match(chiActions(d, r).find((a) => a.id === 'c_college')?.label ?? '', /GI Bill/);
});

test('forty years run cleanly for every family and origin, and an heir carries on', () => {
  for (const cls of ['worker', 'clerk', 'shopkeeper', 'professional', 'rich'] as const) {
    for (const origin of ['american', 'irish', 'black', 'jewish'] as const) {
      const g = newChiGame({ seed: 10, cls, origin, start: 'adult', gender: 'male' });
      chiAct(g, player(g), 'c_marry');
      for (let i = 0; i < 60 && player(g).alive; i++) {
        const me = player(g);
        const acts = chiActions(g, me).filter((a) => !a.locked && !a.id.startsWith('c_trade') && a.id !== 'c_continue' && a.id !== 'c_leavecareer' && a.id !== 'c_quit' && a.id !== 'c_sellstocks');
        for (const a of acts.slice(0, 7)) { const r = chiAct(g, me, a.id); if (r === 'RUN' || r === 'GIG' || r === 'GI') play(g); }
        chiYear(g);
        g.pending = [];
        assert.ok(Number.isFinite(player(g).cash), `${cls} ${origin} money`);
      }
      const heirs = eligibleHeirs(g);
      if (!player(g).alive && heirs.length) { continueAs(g, heirs[0]!.id); assert.equal(g.era, 'chicago'); assert.ok(player(g).alive); }
    }
  }
});
