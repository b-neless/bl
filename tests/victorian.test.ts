// Victorian London from 1840: £sd, the beat and the army played as cards, the
// widening vote, Parliament, the workhouse, and 1918.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newVicGame, VS, vicActions, vicAct, vicYear, careerRank, canVote } from '../src/engine/victorian/life.js';
import { shiftView, shiftChoose, finishShift } from '../src/engine/shifts.js';
import { player, ageOf, money } from '../src/engine/core.js';
import { applyPreset } from '../src/engine/cheats.js';
import { eligibleHeirs, continueAs } from '../src/engine/sim.js';
import { GBP, VIC_WARS, VIC_CHRONICLE, VIC_START } from '../src/content/victorian.js';
import { SHIFT_CARDS } from '../src/content/shifts.js';
import { ACHIEVEMENTS } from '../src/content/achievements.js';
import type { GameState } from '../src/engine/types.js';

const play = (s: GameState) => {
  const p = player(s);
  for (let i = 0; i < 8 && s.shift; i++) { const v = shiftView(s, p); if (!v || v.done || !v.card) break; shiftChoose(s, p, 0); }
  return s.shift ? finishShift(s, p) : '';
};
const lock = (s: GameState, id: string) => vicActions(s, player(s)).find((a) => a.id === id)?.locked ?? '';

test('a life in London begins in 1840, counted in pounds, shillings and pence', () => {
  const s = newVicGame({ seed: 1, cls: 'labourer', start: 'youth', gender: 'female' });
  assert.equal(s.era, 'victorian');
  assert.equal(s.year, VIC_START);
  assert.equal(ageOf(s, player(s)), 16);
  assert.equal(VS(s).trade?.id, 'coster');
  assert.equal(money(s, GBP(1)), '£1');
  assert.equal(money(s, 5 * 48 + 6 * 4), '5s 6d');
  assert.equal(money(s, GBP(150)), '£150');
  assert.ok(VS(s).news.some((n) => /Albert/.test(n)));
});

test('every war has its battle card; the chronicle stays in the period; the decks are real', () => {
  for (const w of VIC_WARS) assert.ok(SHIFT_CARDS.some((c) => c.id === `vc_named.${w.card}`), w.id);
  for (const c of VIC_CHRONICLE) assert.ok(c.y >= 1840 && c.y <= 1925, c.id);
  assert.ok(SHIFT_CARDS.filter((c) => c.deck === 'lo_beat').length >= 6);
  assert.ok(ACHIEVEMENTS.filter((a) => a.cat === 'Victorian').length >= 10);
});

test('who may do what: women, the vote, Jews in Parliament, the £10 householder', () => {
  const w = newVicGame({ seed: 2, cls: 'artisan', start: 'adult', gender: 'female' });
  assert.match(lock(w, 'v_police'), /1919/);
  assert.match(lock(w, 'v_army'), /Nightingale/);
  w.year = 1841;
  assert.match(lock(w, 'v_vote'), /Women do not have the vote/);
  const j = newVicGame({ seed: 3, cls: 'gentry', faith: 'jewish', start: 'adult', gender: 'male' });
  j.year = 1841;
  assert.match(lock(j, 'v_stand'), /1858/);
  const l = newVicGame({ seed: 4, cls: 'labourer', start: 'adult', gender: 'male' });
  l.year = 1841;
  assert.match(canVote(l, player(l)) ?? '', /ten pounds/);
  l.year = 1868; player(l).birthYear = 1840; for (const id of player(l).parents) { const x = l.people[id]; if (x) x.alive = false; }
  assert.equal(canVote(l, player(l)), undefined, 'a householder votes after 1867');
});

test('the beat and the army, played as cards', () => {
  const s = newVicGame({ seed: 5, cls: 'artisan', start: 'adult', gender: 'male' });
  applyPreset(s, 'Immortal Life');
  const p = player(s);
  vicAct(s, p, 'v_quit');
  vicAct(s, p, 'v_police');
  assert.equal(careerRank(VS(s))?.id, 'constable');
  assert.equal(vicAct(s, p, 'v_beat'), 'BEAT');
  assert.ok(shiftView(s, p)?.card);
  play(s);
  assert.equal(VS(s).beats, 1);
  vicAct(s, p, 'v_leavecareer');
  vicAct(s, p, 'v_army');
  while (s.year < 1854) { vicYear(s); s.pending = []; }
  assert.equal(vicAct(s, p, 'v_campaign'), 'REDCOAT');
  assert.ok(shiftView(s, p)?.card);
  play(s);
  assert.equal(p.flags.vcCrimea, 1);
});

test('Parliament, the workhouse, and women voting in 1918', () => {
  let elected = false;
  for (let seed = 10; seed < 40 && !elected; seed++) {
    const g = newVicGame({ seed, cls: 'gentry', start: 'adult', gender: 'male' });
    g.year = 1841;
    vicAct(g, player(g), 'v_stand');
    elected = VS(g).career?.track === 'commons';
  }
  assert.ok(elected);
  const poor = newVicGame({ seed: 6, cls: 'labourer', start: 'adult', gender: 'male' });
  applyPreset(poor, 'Immortal Life');
  player(poor).cash = -GBP(40);
  vicYear(poor);
  assert.equal(player(poor).flags.vcWorkhouse, 1);
  const w = newVicGame({ seed: 7, cls: 'shopkeeper', start: 'adult', gender: 'female' });
  w.year = 1918; player(w).birthYear = 1880;
  assert.equal(canVote(w, player(w)), undefined);
  assert.equal(lock(w, 'v_vote'), '');
});

test('eighty years run cleanly in every family and faith, and an heir carries on', () => {
  for (const cls of ['labourer', 'artisan', 'shopkeeper', 'professional', 'gentry'] as const) {
    for (const faith of ['anglican', 'catholic', 'jewish'] as const) {
      const g = newVicGame({ seed: 9, cls, faith, start: 'adult', gender: 'male' });
      vicAct(g, player(g), 'v_marry');
      for (let i = 0; i < 80 && player(g).alive; i++) {
        const me = player(g);
        const acts = vicActions(g, me).filter((a) => !a.locked && !a.id.startsWith('v_trade') && a.id !== 'v_continue' && a.id !== 'v_leavecareer' && a.id !== 'v_quit');
        for (const a of acts.slice(0, 6)) { const r = vicAct(g, me, a.id); if (r === 'REDCOAT' || r === 'BEAT') play(g); }
        vicYear(g);
        g.pending = [];
        assert.ok(Number.isFinite(player(g).cash), `${cls} ${faith} money`);
      }
      const heirs = eligibleHeirs(g);
      if (!player(g).alive && heirs.length) { continueAs(g, heirs[0]!.id); assert.equal(g.era, 'victorian'); assert.ok(player(g).alive); }
    }
  }
});
