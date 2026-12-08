// The Mali empire from 1312: farming and crafts along the Niger, the castes, gold and
// salt, the scholars of Timbuktu, the Mansa’s army and court, and the Hajj of 1324.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newMaliGame, MS, maliActions, maliAct, maliYear, maliView, warFor, careerRank, yearLabel } from '../src/engine/mali/life.js';
import { shiftView, shiftChoose, finishShift } from '../src/engine/shifts.js';
import { player, ageOf, money } from '../src/engine/core.js';
import { applyPreset } from '../src/engine/cheats.js';
import { eligibleHeirs, continueAs } from '../src/engine/sim.js';
import { MQ, MALI_WARS, MALI_CHRONICLE, MALI_START } from '../src/content/mali.js';
import { SHIFT_CARDS } from '../src/content/shifts.js';
import { ACHIEVEMENTS } from '../src/content/achievements.js';
import type { GameState } from '../src/engine/types.js';

const play = (s: GameState) => {
  const p = player(s);
  for (let i = 0; i < 8 && s.shift; i++) { const v = shiftView(s, p); if (!v || v.done || !v.card) break; shiftChoose(s, p, 0); }
  return s.shift ? finishShift(s, p) : '';
};

test('a life in Mali begins in 1312, in cowries and mithqals of gold', () => {
  const s = newMaliGame({ seed: 1, cls: 'farmer', start: 'youth', gender: 'female', city: 'Djenné' });
  const p = player(s);
  assert.equal(s.era, 'mali');
  assert.equal(s.year, MALI_START);
  assert.equal(yearLabel(s.year), 'AD 1312');
  assert.equal(ageOf(s, p), 16);
  assert.equal(MS(s).city, 'Djenné');
  assert.equal(MS(s).trade?.id, 'farmer');
  assert.match(money(s, 750), /750 cowries/);
  assert.match(money(s, MQ(12.5)), /12\.5 mithqals of gold/);
  assert.ok(MS(s).news.some((n) => /Musa/.test(n)));
});

test('every war has its battle card; the chronicle stays in the period; the decks are real', () => {
  for (const w of MALI_WARS) assert.ok(SHIFT_CARDS.some((c) => c.id === `ml_named.${w.card}`), w.id);
  for (const c of MALI_CHRONICLE) assert.ok(c.y >= 1312 && c.y <= 1470, c.id);
  assert.ok(SHIFT_CARDS.filter((c) => c.deck === 'ml_court').length >= 5);
  assert.ok(ACHIEVEMENTS.filter((a) => a.cat === 'Mali').length >= 8);
});

test('the castes: nyamakala crafts are by birth, and only theirs', () => {
  const n = newMaliGame({ seed: 2, cls: 'nyamakala', start: 'adult', gender: 'male' });
  assert.ok(['smith', 'jeli', 'leather'].includes(MS(n).trade!.id));
  assert.equal(maliActions(n, player(n)).find((a) => a.id === 'm_quit'), undefined, 'a caste craft is not given up');
  const f = newMaliGame({ seed: 3, cls: 'trader', start: 'adult', gender: 'male' });
  maliAct(f, player(f), 'm_quit');
  assert.match(maliActions(f, player(f)).find((a) => a.id === 'm_trade:smith')!.locked ?? '', /nyamakala/);
  const w = newMaliGame({ seed: 4, cls: 'farmer', start: 'adult', gender: 'female' });
  const wa = maliActions(w, player(w));
  assert.match(wa.find((a) => a.id === 'm_army')!.locked ?? '', /Women did not serve/);
  assert.match(wa.find((a) => a.id === 'm_court')!.locked ?? '', /Women did not hold office/);
});

test('gold, salt and the Hajj with Mansa Musa in 1324', () => {
  const s = newMaliGame({ seed: 5, cls: 'trader', start: 'adult', gender: 'male', faith: 'muslim', city: 'Niani' });
  applyPreset(s, 'Immortal Life');
  const p = player(s);
  maliAct(s, p, 'm_salt');
  assert.ok(MS(s).salt);
  maliYear(s);
  assert.equal(MS(s).salt, undefined);
  assert.ok(MS(s).news.some((n) => /salt/.test(n)));
  let dug = false;
  for (let i = 0; i < 6; i++) { const c0 = p.cash; maliAct(s, p, 'm_gold'); if (p.cash > c0) dug = true; maliYear(s); }
  assert.ok(dug, 'some gold from Bure');
  while (s.year < 1324) maliYear(s);
  const h = maliActions(s, p).find((a) => a.id === 'm_hajj')!;
  assert.match(h.label, /Mansa Musa/);
  maliAct(s, p, 'm_hajj');
  assert.equal(p.flags.withMusa, 1);
  assert.ok(maliView(s).away);
  maliYear(s);
  assert.equal(MS(s).away, undefined, 'home again in 1325');
});

test('war: the conquest of Gao in 1325', () => {
  const s = newMaliGame({ seed: 6, cls: 'farmer', start: 'adult', gender: 'male' });
  applyPreset(s, 'Immortal Life');
  const p = player(s);
  maliAct(s, p, 'm_army');
  assert.equal(careerRank(MS(s))?.id, 'archer');
  while (s.year < 1325) maliYear(s);
  assert.equal(warFor(s)?.id, 'gao');
  assert.equal(maliAct(s, p, 'm_campaign'), 'KELE');
  assert.ok(shiftView(s, p)?.card);
  assert.match(play(s), /Back from the war/);
  assert.equal(p.flags.gao, 1);
});

test('the Mansa’s audience can be won', () => {
  let won = false;
  for (let seed = 10; seed < 30 && !won; seed++) {
    const s = newMaliGame({ seed, cls: 'noble', start: 'adult', gender: 'male' });
    const p = player(s);
    p.stats.smarts = 80;
    assert.equal(maliAct(s, p, 'm_audience'), 'AUDIENCE');
    assert.ok(shiftView(s, p)?.card, 'the audience opens on a real card');
    play(s);
    won = MS(s).audiences > 0;
  }
  assert.ok(won);
});

test('Timbuktu: the scholars, the raids and the history to 1470', () => {
  const s = newMaliGame({ seed: 7, cls: 'scholar', start: 'born', gender: 'male', faith: 'muslim', city: 'Timbuktu' });
  applyPreset(s, 'Immortal Life');
  while (s.year < 1353) maliYear(s);
  for (const id of ['hajj', 'gao', 'djinguereber', 'mossi', 'battuta']) assert.ok(MS(s).seen.includes(id), id);
  const y = newMaliGame({ seed: 8, cls: 'scholar', start: 'youth', gender: 'male', faith: 'muslim', city: 'Timbuktu' });
  assert.equal(MS(y).career?.track, 'learning', 'a scholar’s son studies at Sankore');
  while (s.year < 1469) maliYear(s);
  for (const id of ['tuareg', 'sunniali']) assert.ok(MS(s).seen.includes(id), id);
});

test('eighty years run cleanly in every family, faith and city, and an heir carries on', () => {
  for (const cls of ['farmer', 'nyamakala', 'trader', 'scholar', 'noble'] as const) {
    for (const faith of ['muslim', 'traditional'] as const) {
      const g = newMaliGame({ seed: 9, cls, faith, start: 'adult', gender: cls === 'nyamakala' ? 'female' : 'male', city: cls === 'trader' ? 'Gao' : 'Niani' });
      maliAct(g, player(g), 'm_marry');
      for (let i = 0; i < 80 && player(g).alive; i++) {
        const me = player(g);
        const acts = maliActions(g, me).filter((a) => !a.locked && !a.id.startsWith('m_trade') && a.id !== 'm_continue' && a.id !== 'm_leavecareer' && a.id !== 'm_quit');
        for (const a of acts.slice(0, 5)) { const r = maliAct(g, me, a.id); if (r === 'KELE' || r === 'AUDIENCE') play(g); }
        maliYear(g);
        assert.ok(Number.isFinite(player(g).cash), `${cls} ${faith} money`);
      }
      const heirs = eligibleHeirs(g);
      if (!player(g).alive && heirs.length) { continueAs(g, heirs[0]!.id); assert.equal(g.era, 'mali'); assert.ok(player(g).alive); }
    }
  }
});
