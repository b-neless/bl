// Mughal Agra from 1600: rupees and dams, women's titles, the workshops, the
// caravans and the wars played as cards, purdah, the Persian offices, the war of
// succession, the jizya, escheat, Nadir Shah, the Company's sepoys and 1857.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newMgGame, MS, mgActions, mgAct, mgYear, careerRank, courtCity, womanName } from '../src/engine/mughal/life.js';
import { shiftView, shiftChoose, finishShift } from '../src/engine/shifts.js';
import { player, ageOf, money } from '../src/engine/core.js';
import { applyPreset } from '../src/engine/cheats.js';
import { eligibleHeirs, continueAs } from '../src/engine/sim.js';
import { RUP, MG_WARS, MG_CHRONICLE, MG_START, DELHI } from '../src/content/mughal.js';
import { SHIFT_CARDS } from '../src/content/shifts.js';
import { ACHIEVEMENTS } from '../src/content/achievements.js';
import type { GameState } from '../src/engine/types.js';

const play = (s: GameState) => {
  const p = player(s);
  for (let i = 0; i < 8 && s.shift; i++) { const v = shiftView(s, p); if (!v || v.done || !v.card) break; shiftChoose(s, p, 0); }
  return s.shift ? finishShift(s, p) : '';
};
const lock = (s: GameState, id: string) => mgActions(s, player(s)).find((a) => a.id === id)?.locked ?? '';
const has = (s: GameState, id: string) => mgActions(s, player(s)).some((a) => a.id === id);
const turn = (s: GameState, to: number) => { while (s.year < to && player(s).alive) { mgYear(s); s.pending = []; } };

test('a Mughal life begins in Agra in 1600, counted in rupees and dams', () => {
  const s = newMgGame({ seed: 1, cls: 'artisan', start: 'youth', gender: 'female' });
  assert.equal(s.era, 'mughal');
  assert.equal(s.year, MG_START);
  assert.equal(ageOf(s, player(s)), 16);
  assert.equal(MS(s).place, 'Agra');
  assert.equal(player(s).last, 'Bibi');
  assert.equal(womanName('hinduNoble'), 'Kanwar');
  assert.equal(money(s, 25), '10 dams');
  assert.equal(money(s, 350), '3.5 rupees');
  assert.equal(money(s, RUP(1)), '1 rupee');
  assert.equal(money(s, RUP(1200)), '1,200 rupees');
  assert.equal(money(s, RUP(250000)), '2.5 lakh rupees');
  assert.ok(MS(s).news.some((n) => /Ahmadnagar/.test(n)));
  const v = newMgGame({ seed: 2, cls: 'peasant', start: 'adult', faith: 'hindu' });
  assert.equal(MS(v).place, 'a village near Agra');
  assert.equal(MS(v).land, 10);
  const n = newMgGame({ seed: 3, cls: 'noble', start: 'adult', gender: 'male' });
  assert.equal(careerRank(MS(n))?.id, 'm100', 'a noble’s son starts with a mansab');
  const j = newMgGame({ seed: 4, cls: 'noble', faith: 'jain', start: 'adult' });
  assert.equal(MS(j).cls, 'merchant');
});

test('every war has its battle card; the chronicle stays in the period; the decks are real', () => {
  for (const w of MG_WARS) assert.ok(SHIFT_CARDS.some((c) => c.id === `mg_named.${w.card}`), w.id);
  assert.ok(SHIFT_CARDS.some((c) => c.id === 'mg_named.alt'));
  for (const c of MG_CHRONICLE) assert.ok(c.y >= 1600 && c.y <= 1858, c.id);
  assert.ok(SHIFT_CARDS.filter((c) => c.deck === 'mg_karkhana').length >= 6);
  assert.ok(SHIFT_CARDS.filter((c) => c.deck === 'mg_kafila').length >= 6);
  assert.equal(ACHIEVEMENTS.filter((a) => a.cat === 'Mughal').length, 10);
});

test('the rules of the time: purdah, the qazis, the Persian offices, the court', () => {
  const w = newMgGame({ seed: 5, cls: 'scholar', start: 'adult', gender: 'female' });
  assert.match(lock(w, 'm_trade:munshi'), /purdah/);
  assert.match(lock(w, 'm_pen'), /Women/);
  assert.match(lock(w, 'm_darbar'), /zenana/);
  const h = newMgGame({ seed: 6, cls: 'artisan', faith: 'hindu', start: 'adult', gender: 'male' });
  assert.match(lock(h, 'm_qazi'), /Sunni/);
  assert.match(lock(h, 'm_pen'), /Persian/);
  assert.match(lock(h, 'm_sepoy'), /1765/);
  const sc = newMgGame({ seed: 7, cls: 'scholar', faith: 'hindu', start: 'adult', gender: 'male' });
  assert.equal(lock(sc, 'm_pen'), '', 'a Kayastha scribe’s son can enter the offices');
  sc.year = 1610;
  assert.ok(has(sc, 'm_chain'), 'Jahangir’s chain of justice');
  sc.year = 1650;
  assert.equal(courtCity(sc), DELHI);
  assert.ok(has(sc, 'm_todelhi'));
  sc.year = 1690; MS(sc).place = DELHI;
  assert.match(lock(sc, 'm_jharokha'), /Deccan/);
});

test('the workshops, the caravans and the war, played as cards; the Taj Mahal', () => {
  const s = newMgGame({ seed: 8, cls: 'artisan', start: 'born', gender: 'male' });
  applyPreset(s, 'Immortal Life');
  turn(s, 1633);
  const p = player(s);
  MS(s).place = 'Agra'; MS(s).trade = { id: 'mason', skill: 30, since: 1630 }; delete MS(s).career; delete MS(s).studyUntil;
  assert.match(mgActions(s, p).find((a) => a.id === 'm_shift')?.label ?? '', /Taj Mahal/);
  assert.equal(mgAct(s, p, 'm_shift'), 'KARKHANA');
  assert.ok(shiftView(s, p)?.card);
  play(s);
  assert.equal(p.flags.mgTaj, 1);
  mgAct(s, p, 'm_quit');
  MS(s).trade = { id: 'trader', skill: 30, since: 1633 };
  assert.equal(mgAct(s, p, 'm_caravan'), 'KAFILA');
  play(s);
  assert.equal(MS(s).caravans, 1);
  MS(s).career = { track: 'army', rank: 0, since: 1646 };
  delete MS(s).trade;
  s.year = 1646;
  assert.equal(mgAct(s, p, 'm_campaign'), 'LASHKAR');
  play(s);
  assert.equal(MS(s).campaigns, 1);
});

test('the war of succession: backing the winner and the losers', () => {
  const pickSide = (prince: string, seed: number) => {
    const s = newMgGame({ seed, cls: 'noble', start: 'born', gender: 'male' });
    applyPreset(s, 'Immortal Life');
    turn(s, 1657);
    const p = player(s);
    MS(s).career = { track: 'pen', rank: 1, since: 1650 }; MS(s).standing = 40;
    assert.ok(has(s, `m_prince:${prince}`));
    mgAct(s, p, `m_prince:${prince}`);
    turn(s, 1658);
    return s;
  };
  const w = pickSide('aurangzeb', 9);
  assert.equal(player(w).flags.mgKingmaker, 1);
  assert.equal(careerRank(MS(w))?.id, 'mirmunshi');
  const l = pickSide('dara', 10);
  assert.ok(!MS(l).career, 'the losing side’s men lose their posts');
});

test('the jizya, Nadir Shah and the rising of 1857', () => {
  const s = newMgGame({ seed: 11, cls: 'merchant', faith: 'hindu', start: 'born', gender: 'male' });
  applyPreset(s, 'Immortal Life');
  turn(s, 1680);
  assert.ok(player(s).alive);
  assert.ok(s.ledger.some((l) => /jizya/i.test(l.d)) || MS(s).news.some((n) => /jizya/.test(n)), 'non-Muslims pay the jizya');
  const d = newMgGame({ seed: 12, cls: 'artisan', start: 'born', gender: 'male' });
  applyPreset(d, 'Immortal Life');
  turn(d, 1738);
  MS(d).place = DELHI; player(d).cash = RUP(1000);
  turn(d, 1739);
  assert.equal(player(d).flags.mgNadir, 1);
  assert.ok(player(d).cash < RUP(1000));
  const r = newMgGame({ seed: 13, cls: 'artisan', start: 'born', gender: 'male' });
  applyPreset(r, 'Immortal Life');
  turn(r, 1857);
  MS(r).place = DELHI; delete MS(r).prison;
  assert.ok(has(r, 'm_rebel'));
  mgAct(r, player(r), 'm_rebel');
  turn(r, 1858);
  assert.equal(MS(r).place, 'the Andaman Islands', 'transported after the fall of Delhi');
});

test('sixty years run cleanly for every family and faith, and an heir carries on', () => {
  for (const cls of ['peasant', 'artisan', 'merchant', 'scholar', 'noble'] as const) {
    for (const faith of ['sunni', 'hindu', 'shia'] as const) {
      const g = newMgGame({ seed: 14, cls, faith, start: 'adult', gender: 'male' });
      mgAct(g, player(g), 'm_marry');
      for (let i = 0; i < 60 && player(g).alive; i++) {
        const me = player(g);
        const acts = mgActions(g, me).filter((a) => !a.locked && !a.id.startsWith('m_trade') && a.id !== 'm_continue' && a.id !== 'm_leavecareer' && a.id !== 'm_quit' && a.id !== 'm_tosurat');
        for (const a of acts.slice(0, 7)) { const r = mgAct(g, me, a.id); if (r === 'KARKHANA' || r === 'KAFILA' || r === 'LASHKAR') play(g); }
        mgYear(g);
        g.pending = [];
        assert.ok(Number.isFinite(player(g).cash), `${cls} ${faith} money`);
      }
      const heirs = eligibleHeirs(g);
      if (!player(g).alive && heirs.length) { continueAs(g, heirs[0]!.id); assert.equal(g.era, 'mughal'); assert.ok(player(g).alive); }
    }
  }
});
