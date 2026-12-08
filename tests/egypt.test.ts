// New Kingdom Egypt from 1350 BC: deben of copper, the flood and the corvée, the
// Aten and the restoration, the tomb-builders of Set Maat, the river, the wars
// played as cards, the scribes and the priests, tomb robbers, and eternity.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newEgGame, EGS, egActions, egAct, egYear, careerRank, yearLabel } from '../src/engine/egypt/life.js';
import { shiftView, shiftChoose, finishShift } from '../src/engine/shifts.js';
import { player, ageOf, money } from '../src/engine/core.js';
import { applyPreset } from '../src/engine/cheats.js';
import { eligibleHeirs, continueAs } from '../src/engine/sim.js';
import { DBN, BC, EG_WARS, EG_CHRONICLE, EG_START, THEBES, DEIR, VILLAGE, AMARNA, PIRAMESSE, capital, atenYears, amunClosed } from '../src/content/egypt.js';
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
const lock = (s: GameState, id: string) => egActions(s, player(s)).find((a) => a.id === id)?.locked ?? '';
const has = (s: GameState, id: string) => egActions(s, player(s)).some((a) => a.id === id);
const turn = (s: GameState, to: number) => { while (s.year < to && player(s).alive) { egYear(s); s.pending = []; } };
const at = (s: GameState, y: number, age = 25) => { s.year = y; player(s).birthYear = y - age; };

test('an Egyptian life begins at Thebes in 1350 BC, counted in deben of copper', () => {
  const s = newEgGame({ seed: 1, cls: 'craftsman', start: 'youth', gender: 'male' });
  assert.equal(s.era, 'egypt');
  assert.equal(s.year, EG_START);
  assert.equal(yearLabel(s.year), '1350 BC');
  assert.equal(ageOf(s, player(s)), 16);
  assert.equal(EGS(s).place, DEIR);
  assert.equal(EGS(s).trade?.id, 'stonecutter');
  assert.match(player(s).last, /^son of /);
  assert.equal(money(s, 6), '6 kite');
  assert.equal(money(s, DBN(3.5)), '3.5 deben');
  assert.equal(money(s, DBN(1200)), '1,200 deben');
  assert.equal(capital(BC(1340)), AMARNA);
  assert.equal(capital(BC(1250)), PIRAMESSE);
  assert.ok(atenYears(BC(1340)) && !atenYears(BC(1330)));
  assert.ok(amunClosed(BC(1340)) && !amunClosed(BC(1345)));
  const f = newEgGame({ seed: 2, cls: 'farmer', start: 'adult', gender: 'female' });
  assert.equal(EGS(f).place, VILLAGE);
  assert.match(player(f).last, /^daughter of /);
  const n = newEgGame({ seed: 3, cls: 'noble', start: 'adult', gender: 'male' });
  assert.equal(EGS(n).learned, true);
  assert.equal(EGS(n).tomb, true);
  const pr = newEgGame({ seed: 4, cls: 'priest', start: 'adult', gender: 'male' });
  assert.equal(careerRank(EGS(pr))?.id, 'wab');
});

test('every war has its battle card; the chronicle stays in the period; the decks are real', () => {
  for (const w of EG_WARS) assert.ok(SHIFT_CARDS.some((c) => c.id === `eg_named.${w.card}`), w.id);
  assert.ok(SHIFT_CARDS.some((c) => c.id === 'eg_named.alt'));
  for (const c of EG_CHRONICLE) assert.ok(c.y >= BC(1350) && c.y <= BC(1070), c.id);
  assert.ok(SHIFT_CARDS.filter((c) => c.deck === 'eg_tomb').length >= 6);
  assert.ok(SHIFT_CARDS.filter((c) => c.deck === 'eg_barge').length >= 6);
  assert.equal(ACHIEVEMENTS.filter((a) => a.cat === 'Egypt').length, 10);
});

test('the rules of the time: the scribes’ school, women’s work, the gang of the tomb', () => {
  const g = newEgGame({ seed: 5, cls: 'scribe', start: 'born', gender: 'female' });
  applyPreset(g, 'Immortal Life');
  turn(g, EG_START + 7);
  assert.match(lock(g, 'e_school'), /Girls/);
  const b = newEgGame({ seed: 6, cls: 'farmer', start: 'born', gender: 'male' });
  applyPreset(b, 'Immortal Life');
  turn(b, EG_START + 7);
  for (const id of player(b).parents) b.people[id]!.cash = DBN(500);
  assert.equal(lock(b, 'e_school'), '');
  egAct(b, player(b), 'e_school');
  assert.ok(EGS(b).studyUntil);
  applyPreset(b, 'Immortal Life');
  turn(b, EGS(b).studyUntil!);
  assert.equal(EGS(b).learned, true);
  const w = newEgGame({ seed: 7, cls: 'farmer', start: 'adult', gender: 'female' });
  egAct(w, player(w), 'e_quit');
  assert.match(lock(w, 'e_trade:herdsman'), /Men/);
  assert.match(lock(w, 'e_scribecareer'), /Women/);
  assert.match(lock(w, 'e_trade:stonecutter'), /Set Maat/);
  const t = newEgGame({ seed: 8, cls: 'farmer', start: 'adult', gender: 'male' });
  egAct(t, player(t), 'e_tothebes');
  assert.equal(EGS(t).place, THEBES);
  t.yearUse = {};
  assert.match(lock(t, 'e_todeir'), /foreman/);
});

test('the Aten: Akhetaten, the shut temples and the restoration', () => {
  const s = newEgGame({ seed: 9, cls: 'priest', start: 'adult', gender: 'male' });
  applyPreset(s, 'Immortal Life');
  turn(s, BC(1344));
  assert.equal(EGS(s).career, undefined, 'the priests of Amun are sent home');
  assert.match(lock(s, 'e_temple'), /shut/);
  assert.ok(has(s, 'e_aten'));
  egAct(s, player(s), 'e_aten');
  assert.equal(EGS(s).faith, 'aten');
  s.yearUse = {};
  egAct(s, player(s), 'e_toamarna');
  assert.equal(EGS(s).place, AMARNA);
  assert.equal(player(s).flags.egAten, 1);
  turn(s, BC(1332));
  assert.equal(EGS(s).place, THEBES, 'the court left Akhetaten');
  assert.ok(has(s, 'e_amun'));
});

test('the tomb, the river and the wars, played as cards', () => {
  const s = newEgGame({ seed: 10, cls: 'craftsman', start: 'adult', gender: 'male' });
  applyPreset(s, 'Immortal Life');
  for (let i = 0; i < 10; i++) { assert.equal(egAct(s, player(s), 'e_tomb'), 'TOMB'); play(s); s.yearUse = {}; }
  assert.equal(EGS(s).seasons, 10);
  assert.equal(player(s).flags.egTombBuilder, 1);
  const r = newEgGame({ seed: 11, cls: 'scribe', start: 'adult', gender: 'male' });
  applyPreset(r, 'Immortal Life');
  at(r, BC(1170));
  egAct(r, player(r), 'e_quit');
  player(r).stats.smarts = 80;
  egAct(r, player(r), 'e_trade:shuty');
  assert.equal(egAct(r, player(r), 'e_barge'), 'BARGE');
  play(r);
  assert.equal(EGS(r).voyages, 1);
  assert.equal(player(r).flags.egPunt, 1);
  const k = newEgGame({ seed: 12, cls: 'farmer', start: 'adult', gender: 'male' });
  applyPreset(k, 'Immortal Life');
  at(k, BC(1274));
  egAct(k, player(k), 'e_army');
  assert.equal(egAct(k, player(k), 'e_campaign'), 'MESHA');
  play(k);
  assert.equal(player(k).flags.egKadesh, 1);
  const n = newEgGame({ seed: 13, cls: 'noble', start: 'adult', gender: 'male' });
  applyPreset(n, 'Immortal Life');
  at(n, BC(1177));
  egAct(n, player(n), 'e_navy');
  assert.equal(careerRank(EGS(n))?.id, 'standard');
  assert.equal(egAct(n, player(n), 'e_campaign'), 'MESHA');
  play(n);
  assert.equal(player(n).flags.egSeaPeoples, 1);
});

test('the scribe’s road to vizier, the tomb robber, and eternity', () => {
  const s = newEgGame({ seed: 14, cls: 'scribe', start: 'adult', gender: 'male' });
  applyPreset(s, 'Immortal Life');
  egAct(s, player(s), 'e_scribecareer');
  assert.equal(careerRank(EGS(s))?.id, 'clerk');
  assert.match(lock(s, 'e_promote'), /only since/);
  EGS(s).standing = 99; player(s).stats.smarts = 90;
  for (let i = 0; i < 80 && !player(s).flags.egVizier; i++) { EGS(s).career!.since = s.year - 10; egAct(s, player(s), 'e_promote'); s.yearUse = {}; }
  assert.equal(player(s).flags.egVizier, 1);
  assert.equal(careerRank(EGS(s))?.id, 'vizier');
  const r = newEgGame({ seed: 15, cls: 'craftsman', start: 'adult', gender: 'male' });
  applyPreset(r, 'Immortal Life');
  for (let i = 0; i < 40 && !player(r).flags.egRobber && !EGS(r).quarry; i++) { egAct(r, player(r), 'e_rob'); r.yearUse = {}; }
  assert.ok(player(r).flags.egRobber || EGS(r).quarry);
  if (EGS(r).quarry) { assert.ok(has(r, 'e_haul')); assert.match(egActions(r, player(r))[0]!.group, /quarries/); }
  const e = newEgGame({ seed: 16, cls: 'noble', start: 'adult', gender: 'male' });
  player(e).birthYear -= 10;
  egAct(e, player(e), 'e_coffin');
  egAct(e, player(e), 'e_book');
  assert.equal(player(e).flags.egJustified, 1);
});

test('the strike of 1157 BC is a choice for the gang', () => {
  const s = newEgGame({ seed: 17, cls: 'craftsman', start: 'adult', gender: 'male' });
  at(s, BC(1157));
  assert.equal(isEligible(s, HIST_EVENTS.find((d) => d.id === 'eg_strike')!), true);
  EGS(s).place = THEBES;
  assert.equal(isEligible(s, HIST_EVENTS.find((d) => d.id === 'eg_strike')!), false);
});

test('sixty years run cleanly for every family, and an heir carries on', () => {
  for (const cls of ['farmer', 'craftsman', 'scribe', 'priest', 'noble'] as const) {
    for (const gender of ['male', 'female'] as const) {
      for (const start of [EG_START, BC(1200)]) {
        const g = newEgGame({ seed: 21, cls, start: 'adult', gender });
        if (start !== EG_START) at(g, start, 20);
        egAct(g, player(g), 'e_marry');
        for (let i = 0; i < 60 && player(g).alive; i++) {
          const me = player(g);
          const acts = egActions(g, me).filter((a) => !a.locked && !a.id.startsWith('e_trade') && a.id !== 'e_continue' && a.id !== 'e_leavecareer' && a.id !== 'e_quit' && a.id !== 'e_escape');
          for (const a of acts.slice(0, 7)) { const r = egAct(g, me, a.id); if (r === 'TOMB' || r === 'BARGE' || r === 'MESHA') play(g); }
          egYear(g);
          g.pending = [];
          assert.ok(Number.isFinite(player(g).cash), `${cls} money`);
        }
        const heirs = eligibleHeirs(g);
        if (!player(g).alive && heirs.length) { continueAs(g, heirs[0]!.id); assert.equal(g.era, 'egypt'); assert.ok(player(g).alive); }
      }
    }
  }
});
