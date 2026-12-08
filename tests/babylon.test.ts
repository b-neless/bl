// Old Babylon from 1792 BC: silver by the grain and the shekel, the tablet house, the
// caravan and the king's wars played as cards, the laws of debt and the misharum,
// slavery and freedom, the naditu of Shamash.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newBbGame, BBS, bbActions, bbAct, bbYear, careerRank, yearLabel } from '../src/engine/babylon/life.js';
import { shiftView, shiftChoose, finishShift } from '../src/engine/shifts.js';
import { player, ageOf, money } from '../src/engine/core.js';
import { applyPreset } from '../src/engine/cheats.js';
import { eligibleHeirs, continueAs } from '../src/engine/sim.js';
import { BC, SH, BB_WARS, BB_CHRONICLE, BB_START, BABYLON, SIPPAR, LARSA, VILLAGE } from '../src/content/babylon.js';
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
const lock = (s: GameState, id: string) => bbActions(s, player(s)).find((a) => a.id === id)?.locked ?? '';
const at = (s: GameState, y: number, age = 25) => { s.year = y; player(s).birthYear = y - age; };
const ev = (id: string) => HIST_EVENTS.find((d) => d.id === id)!;

test('a Babylonian life begins in 1792 BC, counted in grains and shekels of silver', () => {
  const s = newBbGame({ seed: 1, cls: 'mushkenum', start: 'youth', gender: 'male' });
  assert.equal(s.era, 'babylon');
  assert.equal(s.year, BB_START);
  assert.equal(yearLabel(s.year), '1792 BC');
  assert.equal(ageOf(s, player(s)), 16);
  assert.equal(BBS(s).place, VILLAGE);
  assert.equal(money(s, 30), '30 grains');
  assert.equal(money(s, SH(3.5)), '3.5 shekels');
  assert.equal(money(s, SH(90)), '1.5 minas');
  assert.match(player(s).last, /^son of /);
  const w = newBbGame({ seed: 2, cls: 'wardum', start: 'adult', gender: 'female' });
  assert.equal(BBS(w).slave, true);
  assert.equal(BBS(w).place, BABYLON);
  const m = newBbGame({ seed: 3, cls: 'tamkarum', start: 'adult', gender: 'male' });
  assert.equal(BBS(m).place, SIPPAR);
  assert.equal(BBS(m).literate, true);
});

test('every war has its battle card; the chronicle stays in the period; the decks are real', () => {
  for (const w of BB_WARS) assert.ok(SHIFT_CARDS.some((c) => c.id === `bb_named.${w.card}`), w.id);
  assert.ok(SHIFT_CARDS.some((c) => c.id === 'bb_named.alt'));
  for (const c of BB_CHRONICLE) assert.ok(c.y >= BC(1792) && c.y <= BC(1590), c.id);
  assert.ok(SHIFT_CARDS.filter((c) => c.deck === 'bb_edubba').length >= 6);
  assert.ok(SHIFT_CARDS.filter((c) => c.deck === 'bb_harranum').length >= 6);
  assert.equal(ACHIEVEMENTS.filter((a) => a.cat === 'Babylon').length, 10);
});

test('the tablet house makes a scribe; slaves are not sent', () => {
  const s = newBbGame({ seed: 4, cls: 'scribe', start: 'born', gender: 'male' });
  applyPreset(s, 'Immortal Life');
  while (ageOf(s, player(s)) < 7) { bbYear(s); s.pending = []; }
  for (let i = 0; i < 8 && !BBS(s).literate; i++) { for (const id of player(s).parents) s.people[id]!.cash = SH(20); assert.equal(bbAct(s, player(s), 'bb_edubba'), 'EDUBBA'); play(s); bbYear(s); s.pending = []; }
  assert.equal(BBS(s).literate, true);
  const w = newBbGame({ seed: 5, cls: 'wardum', start: 'born', gender: 'male' });
  applyPreset(w, 'Immortal Life');
  while (ageOf(w, player(w)) < 8) { bbYear(w); w.pending = []; }
  assert.match(lock(w, 'bb_edubba'), /Slaves/);
});

test('slavery: a slave keeps a little, cannot leave, and can buy freedom', () => {
  const s = newBbGame({ seed: 6, cls: 'wardum', start: 'adult', gender: 'male' });
  applyPreset(s, 'Immortal Life');
  assert.match(lock(s, 'bb_tosippar'), /slave/);
  assert.match(lock(s, 'bb_army'), /slave/);
  assert.match(lock(s, 'bb_freedom'), /asks/);
  player(s).cash = SH(40);
  bbAct(s, player(s), 'bb_freedom');
  assert.equal(BBS(s).slave, false);
  assert.equal(player(s).flags.bbFree, 1);
  assert.equal(lock(s, 'bb_tosippar'), '');
});

test('the law of debt: three years in a creditor’s house — and the misharum', () => {
  const s = newBbGame({ seed: 7, cls: 'mushkenum', start: 'adult', gender: 'male' });
  applyPreset(s, 'Immortal Life');
  at(s, BC(1700));
  player(s).cash = -SH(30);
  bbYear(s); s.pending = [];
  const g = BBS(s);
  assert.ok(g.bondUntil !== undefined && g.bondUntil > s.year);
  assert.equal(player(s).cash >= 0, true);
  assert.match(lock(s, 'bb_tobabylon'), /creditor/);
  for (let i = 0; i < 4; i++) { bbYear(s); s.pending = []; }
  assert.equal(BBS(s).bondUntil, undefined);
  const m = newBbGame({ seed: 8, cls: 'mushkenum', start: 'adult', gender: 'male' });
  applyPreset(m, 'Immortal Life');
  player(m).cash = -SH(3);
  bbYear(m); m.pending = [];
  assert.equal(m.year, BC(1791));
  assert.equal(player(m).flags.bbMisharum, 1);
  assert.ok(player(m).cash >= 0);
});

test('the rules: women, the naditu, Larsa before the conquest', () => {
  const w = newBbGame({ seed: 9, cls: 'awilum', start: 'adult', gender: 'female' });
  assert.match(lock(w, 'bb_army'), /Women/);
  bbAct(w, player(w), 'bb_quit');
  assert.match(lock(w, 'bb_trade:naditu'), /Sippar/);
  bbAct(w, player(w), 'bb_tosippar');
  player(w).cash = SH(50);
  w.yearUse = {};
  bbAct(w, player(w), 'bb_trade:naditu');
  assert.equal(player(w).flags.bbNaditu, 1);
  assert.match(lock(w, 'bb_marry'), /naditu/);
  const l = newBbGame({ seed: 10, cls: 'awilum', start: 'adult', gender: 'male' });
  assert.match(lock(l, 'bb_tolarsa'), /Rim-Sin/);
  at(l, BC(1760));
  assert.equal(lock(l, 'bb_tolarsa'), '');
  bbAct(l, player(l), 'bb_tolarsa');
  assert.equal(BBS(l).place, LARSA);
});

test('the caravan and the war, played as cards', () => {
  const s = newBbGame({ seed: 11, cls: 'tamkarum', start: 'adult', gender: 'male' });
  applyPreset(s, 'Immortal Life');
  for (let i = 0; i < 6; i++) { assert.equal(bbAct(s, player(s), 'bb_caravan'), 'HARRANUM'); play(s); s.yearUse = {}; }
  assert.equal(BBS(s).caravans, 6);
  assert.equal(player(s).flags.bbMerchant, 1);
  const k = newBbGame({ seed: 12, cls: 'mushkenum', start: 'adult', gender: 'male' });
  applyPreset(k, 'Immortal Life');
  at(k, BC(1763));
  bbAct(k, player(k), 'bb_army');
  assert.match(lock(k, 'bb_leavecareer'), /hireling/);
  assert.equal(bbAct(k, player(k), 'bb_campaign'), 'REDUM');
  play(k);
  assert.equal(player(k).flags.bbLarsa, 1);
  k.year = BC(1761); k.yearUse = {};
  assert.equal(bbAct(k, player(k), 'bb_campaign'), 'REDUM');
  play(k);
  assert.equal(player(k).flags.bbMari, 1);
});

test('from palace scribe to sukkal', () => {
  const c = newBbGame({ seed: 13, cls: 'scribe', start: 'adult', gender: 'male' });
  applyPreset(c, 'Immortal Life');
  bbAct(c, player(c), 'bb_quit');
  bbAct(c, player(c), 'bb_palace');
  assert.equal(careerRank(BBS(c))?.id, 'dubsar');
  BBS(c).standing = 99; player(c).stats.smarts = 90;
  for (let i = 0; i < 60 && !player(c).flags.bbSukkal; i++) { BBS(c).career!.since = c.year - 10; bbAct(c, player(c), 'bb_promote'); c.yearUse = {}; }
  assert.equal(player(c).flags.bbSukkal, 1);
});

test('the life events: the stele, the river ordeal', () => {
  const s = newBbGame({ seed: 14, cls: 'scribe', start: 'adult', gender: 'male' });
  at(s, BC(1754), 40);
  assert.equal(isEligible(s, ev('bb_stele')), true);
  BBS(s).literate = false;
  assert.equal(isEligible(s, ev('bb_stele')), false);
  assert.equal(isEligible(s, ev('bb_ordeal')), true);
});

test('sixty years run cleanly for every family, and an heir carries on', () => {
  for (const cls of ['awilum', 'mushkenum', 'wardum', 'tamkarum', 'scribe'] as const) {
    for (const gender of ['male', 'female'] as const) {
      const g = newBbGame({ seed: 21, cls, start: 'adult', gender });
      bbAct(g, player(g), 'bb_marry');
      for (let i = 0; i < 60 && player(g).alive; i++) {
        const me = player(g);
        const acts = bbActions(g, me).filter((a) => !a.locked && !a.id.startsWith('bb_trade') && !['bb_continue', 'bb_leavecareer', 'bb_quit'].includes(a.id) && !a.id.startsWith('bb_to'));
        for (const a of acts.slice(0, 8)) { const r = bbAct(g, me, a.id); if (r === 'EDUBBA' || r === 'HARRANUM' || r === 'REDUM') play(g); }
        bbYear(g);
        g.pending = [];
        assert.ok(Number.isFinite(player(g).cash), `${cls} money`);
      }
      const heirs = eligibleHeirs(g);
      if (!player(g).alive && heirs.length) { continueAs(g, heirs[0]!.id); assert.equal(g.era, 'babylon'); assert.ok(player(g).alive); }
    }
  }
});
