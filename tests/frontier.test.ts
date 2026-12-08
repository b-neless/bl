// The American frontier from 1850: dollars and cents, the trail and the claim and
// the Civil War played as cards, homesteads, the land run, origins, and the vote.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newWestGame, WS, westActions, westAct, westYear, careerRank, canVote } from '../src/engine/frontier/life.js';
import { shiftView, shiftChoose, finishShift } from '../src/engine/shifts.js';
import { player, ageOf, money } from '../src/engine/core.js';
import { applyPreset } from '../src/engine/cheats.js';
import { eligibleHeirs, continueAs } from '../src/engine/sim.js';
import { USD, WEST_WARS, WEST_CHRONICLE, WEST_START } from '../src/content/frontier.js';
import { SHIFT_CARDS } from '../src/content/shifts.js';
import { ACHIEVEMENTS } from '../src/content/achievements.js';
import type { GameState } from '../src/engine/types.js';

const play = (s: GameState) => {
  const p = player(s);
  for (let i = 0; i < 8 && s.shift; i++) { const v = shiftView(s, p); if (!v || v.done || !v.card) break; shiftChoose(s, p, 0); }
  return s.shift ? finishShift(s, p) : '';
};
const lock = (s: GameState, id: string) => westActions(s, player(s)).find((a) => a.id === id)?.locked ?? '';

test('a frontier life begins in St. Louis in 1850, counted in dollars and cents', () => {
  const s = newWestGame({ seed: 1, cls: 'farmer', start: 'youth', gender: 'male' });
  assert.equal(s.era, 'frontier');
  assert.equal(s.year, WEST_START);
  assert.equal(ageOf(s, player(s)), 16);
  assert.equal(WS(s).region, 'St. Louis');
  assert.equal(WS(s).trade?.id, 'farmer');
  assert.equal(money(s, USD(1)), '$1');
  assert.equal(money(s, 350), '$3.50');
  assert.equal(money(s, USD(1200)), '$1,200');
  assert.ok(WS(s).news.some((n) => /California is a state/.test(n)));
  const c = newWestGame({ seed: 2, origin: 'chinese', cls: 'gentleman', start: 'adult' });
  assert.equal(WS(c).region, 'California');
  assert.equal(WS(c).cls, 'laborer', 'no Chinese family started among the rich in 1850');
});

test('every war has its battle card; the chronicle stays in the period; the decks are real', () => {
  for (const w of WEST_WARS) assert.ok(SHIFT_CARDS.some((c) => c.id === `fw_named.${w.card}`), w.id);
  assert.ok(SHIFT_CARDS.some((c) => c.id === 'fw_named.alt'));
  for (const c of WEST_CHRONICLE) assert.ok(c.y >= 1850 && c.y <= 1925, c.id);
  assert.ok(SHIFT_CARDS.filter((c) => c.deck === 'fw_trail').length >= 6);
  assert.ok(SHIFT_CARDS.filter((c) => c.deck === 'fw_claim').length >= 4);
  assert.ok(ACHIEVEMENTS.filter((a) => a.cat === 'Frontier').length >= 9);
});

test('who may do what: women, the Chinese, the vote and the homestead', () => {
  const w = newWestGame({ seed: 3, cls: 'farmer', start: 'adult', gender: 'female' });
  assert.match(lock(w, 'w_army'), /disguised/);
  assert.match(lock(w, 'w_law'), /no women deputies/);
  w.year = 1852;
  assert.match(lock(w, 'w_vote'), /Women cannot vote/);
  w.year = 1920; player(w).birthYear = 1880;
  assert.equal(canVote(w, player(w)), undefined, 'the Nineteenth Amendment');
  const c = newWestGame({ seed: 4, origin: 'chinese', start: 'adult', gender: 'male' });
  c.year = 1852;
  assert.match(canVote(c, player(c)) ?? '', /cannot become citizens/);
  c.year = 1862;
  assert.match(lock(c, 'w_homestead'), /Chinese cannot/);
  assert.match(lock(c, 'w_law'), /Chinese man/);
  const m = newWestGame({ seed: 5, cls: 'farmer', start: 'adult', gender: 'male' });
  assert.match(lock(m, 'w_homestead') || 'missing', /missing/, 'no homesteads before 1862');
  m.year = 1862;
  assert.match(lock(m, 'w_homestead'), /out west/);
  WS(m).region = 'Kansas';
  assert.equal(lock(m, 'w_homestead'), '');
});

test('the trail west and a claim in the gold fields, played as cards', () => {
  const s = newWestGame({ seed: 6, cls: 'farmer', start: 'adult', gender: 'male' });
  applyPreset(s, 'Immortal Life');
  const p = player(s);
  p.cash = USD(500);
  assert.equal(westAct(s, p, 'w_west:California'), 'TRAIL');
  assert.ok(shiftView(s, p)?.card);
  play(s);
  assert.equal(WS(s).region, 'California');
  assert.equal(p.flags.wsTrail, 1);
  westYear(s); s.pending = [];
  const before = p.cash;
  assert.equal(westAct(s, p, 'w_claim'), 'CLAIM');
  play(s);
  assert.equal(WS(s).claims, 1);
  assert.ok(p.cash > before - USD(100), 'a season on a claim');
});

test('the homestead proves up after five years; the war is played as cards', () => {
  const s = newWestGame({ seed: 7, cls: 'farmer', start: 'adult', gender: 'male' });
  applyPreset(s, 'Immortal Life');
  const p = player(s);
  WS(s).region = 'Kansas';
  while (s.year < 1862) { westYear(s); s.pending = []; }
  westAct(s, p, 'w_homestead');
  const land = WS(s).land;
  for (let i = 0; i < 5; i++) { westYear(s); s.pending = []; }
  assert.equal(WS(s).land, land + 1);
  assert.equal(p.flags.wsHomestead, 1);
  const a = newWestGame({ seed: 8, cls: 'laborer', start: 'adult', gender: 'male' });
  applyPreset(a, 'Immortal Life');
  const q = player(a);
  westAct(a, q, 'w_quit');
  westAct(a, q, 'w_army');
  assert.equal(careerRank(WS(a))?.id, 'private');
  while (a.year < 1863) { westYear(a); a.pending = []; }
  assert.equal(westAct(a, q, 'w_campaign'), 'BLUECOAT');
  assert.ok(shiftView(a, q)?.card);
  play(a);
  assert.equal(q.flags.wsGettysburg, 1);
});

test('the Pony Express and the golden spike', () => {
  const s = newWestGame({ seed: 11, cls: 'laborer', start: 'youth', gender: 'male' });
  applyPreset(s, 'Immortal Life');
  const p = player(s);
  while (s.year < 1860) { westYear(s); s.pending = []; }
  assert.equal(lock(s, 'w_pony'), '');
  westAct(s, p, 'w_pony');
  assert.equal(p.flags.wsPony, 1);
  westAct(s, p, 'w_quit');
  while (s.year < 1863) { westYear(s); s.pending = []; }
  westAct(s, p, 'w_trade:railroad');
  while (s.year < 1869) { westYear(s); s.pending = []; }
  assert.equal(p.flags.wsSpike, 1);
  assert.ok(ACHIEVEMENTS.find((x) => x.id === 'golden_spike')!.check(s, p));
});

test('fifty years run cleanly for every family and origin, and an heir carries on', () => {
  for (const cls of ['farmer', 'laborer', 'storekeeper', 'rancher', 'gentleman'] as const) {
    for (const origin of ['american', 'irish', 'chinese', 'californio'] as const) {
      const g = newWestGame({ seed: 9, cls, origin, start: 'adult', gender: 'male' });
      westAct(g, player(g), 'w_marry');
      for (let i = 0; i < 70 && player(g).alive; i++) {
        const me = player(g);
        const acts = westActions(g, me).filter((a) => !a.locked && !a.id.startsWith('w_trade') && a.id !== 'w_continue' && a.id !== 'w_leavecareer' && a.id !== 'w_quit' && a.id !== 'w_sellland');
        for (const a of acts.slice(0, 7)) { const r = westAct(g, me, a.id); if (r === 'TRAIL' || r === 'CLAIM' || r === 'BLUECOAT') play(g); }
        westYear(g);
        g.pending = [];
        assert.ok(Number.isFinite(player(g).cash), `${cls} ${origin} money`);
      }
      const heirs = eligibleHeirs(g);
      if (!player(g).alive && heirs.length) { continueAs(g, heirs[0]!.id); assert.equal(g.era, 'frontier'); assert.ok(player(g).alive); }
    }
  }
});
