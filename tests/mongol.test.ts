// The Mongol Empire from 1206: silver by weight, the herd and the dzud, the decimal
// army and the Yassa, the yam and the naadam and the tümen played as cards, the
// court and the Yuan order of peoples.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newMnGame, MNS, mnActions, mnAct, mnYear, careerRank } from '../src/engine/mongol/life.js';
import { shiftView, shiftChoose, finishShift } from '../src/engine/shifts.js';
import { player, ageOf, money } from '../src/engine/core.js';
import { applyPreset } from '../src/engine/cheats.js';
import { eligibleHeirs, continueAs } from '../src/engine/sim.js';
import { LG, MN_WARS, MN_CHRONICLE, MN_START, STEPPE, KARAKORUM, KHANBALIQ, SAMARKAND, capital, yuan } from '../src/content/mongol.js';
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
const lock = (s: GameState, id: string) => mnActions(s, player(s)).find((a) => a.id === id)?.locked ?? '';
const at = (s: GameState, y: number, age = 25) => { s.year = y; player(s).birthYear = y - age; };
const ev = (id: string) => HIST_EVENTS.find((d) => d.id === id)!;

test('a Mongol life begins on the Onon in 1206, counted in silver', () => {
  const s = newMnGame({ seed: 1, cls: 'arat', start: 'youth', gender: 'male' });
  assert.equal(s.era, 'mongol');
  assert.equal(s.year, MN_START);
  assert.equal(ageOf(s, player(s)), 16);
  assert.equal(MNS(s).place, STEPPE);
  assert.equal(MNS(s).herd, 80);
  assert.equal(money(s, 6), '6 qian');
  assert.equal(money(s, LG(3.5)), '3.5 liang');
  assert.equal(money(s, LG(1000)), '2 sükhe');
  assert.equal(capital(1240), KARAKORUM);
  assert.equal(capital(1280), KHANBALIQ);
  assert.ok(yuan(1300) && !yuan(1260));
  const n = newMnGame({ seed: 2, cls: 'noyan', start: 'adult', gender: 'male' });
  assert.equal(careerRank(MNS(n))?.id, 'jaghun');
  const m = newMnGame({ seed: 3, cls: 'merchant', start: 'adult' });
  assert.equal(MNS(m).place, SAMARKAND);
  assert.equal(MNS(m).literate, true);
  assert.equal(isEligible(s, ev('mn_kurultai')), true);
});

test('every war has its battle card; the chronicle stays in the period; the decks are real', () => {
  for (const w of MN_WARS) assert.ok(SHIFT_CARDS.some((c) => c.id === `mn_named.${w.card}`), w.id);
  assert.ok(SHIFT_CARDS.some((c) => c.id === 'mn_named.alt'));
  for (const c of MN_CHRONICLE) assert.ok(c.y >= 1206 && c.y <= 1370, c.id);
  assert.ok(SHIFT_CARDS.filter((c) => c.deck === 'mn_yam').length >= 6);
  assert.ok(SHIFT_CARDS.filter((c) => c.deck === 'mn_bokh').length >= 6);
  assert.equal(ACHIEVEMENTS.filter((a) => a.cat === 'Mongol').length, 10);
});

test('the herd: selling, buying, lambing and the dzud', () => {
  const s = newMnGame({ seed: 4, cls: 'arat', start: 'adult', gender: 'female' });
  applyPreset(s, 'Immortal Life');
  const before = player(s).cash;
  mnAct(s, player(s), 'mn_sell');
  assert.equal(MNS(s).herd, 70);
  assert.ok(player(s).cash > before);
  let dzud = false;
  for (let i = 0; i < 40 && !dzud; i++) { const h = MNS(s).herd; mnYear(s); s.pending = []; if (MNS(s).herd < h) dzud = true; }
  assert.ok(dzud, 'a dzud comes sooner or later');
});

test('the rules: women and the army, the Yassa, the Yuan order of peoples', () => {
  const w = newMnGame({ seed: 5, cls: 'arat', start: 'adult', gender: 'female' });
  assert.match(lock(w, 'mn_army'), /Women/);
  const a = newMnGame({ seed: 6, cls: 'arat', start: 'adult', gender: 'male' });
  at(a, 1220);
  mnAct(a, player(a), 'mn_army');
  assert.match(lock(a, 'mn_leavecareer'), /Yassa/);
  const h = newMnGame({ seed: 7, cls: 'han', start: 'adult', gender: 'male' });
  at(h, 1280);
  mnAct(h, player(h), 'mn_quit');
  mnAct(h, player(h), 'mn_scribe');
  assert.equal(careerRank(MNS(h))?.id, 'bichigchi');
  MNS(h).career!.since = 1200; MNS(h).standing = 99; player(h).stats.smarts = 90;
  assert.match(lock(h, 'mn_promote'), /Han/);
});

test('the yam, the naadam and the tümen, played as cards', () => {
  const s = newMnGame({ seed: 8, cls: 'arat', start: 'adult', gender: 'male' });
  applyPreset(s, 'Immortal Life');
  at(s, 1240);
  mnAct(s, player(s), 'mn_quit');
  mnAct(s, player(s), 'mn_trade:yamrider');
  for (let i = 0; i < 10; i++) { assert.equal(mnAct(s, player(s), 'mn_yam'), 'YAM'); play(s); s.yearUse = {}; }
  assert.equal(player(s).flags.mnYam, 1);
  assert.equal(mnAct(s, player(s), 'mn_bokh'), 'BOKH');
  play(s);
  assert.equal(MNS(s).bouts, 1);
  const k = newMnGame({ seed: 9, cls: 'arat', start: 'adult', gender: 'male' });
  applyPreset(k, 'Immortal Life');
  at(k, 1241);
  mnAct(k, player(k), 'mn_army');
  assert.equal(mnAct(k, player(k), 'mn_campaign'), 'TUMEN');
  play(k);
  assert.equal(player(k).flags.mnMohi, 1);
  k.year = 1258; k.yearUse = {};
  assert.equal(mnAct(k, player(k), 'mn_campaign'), 'TUMEN');
  play(k);
  assert.equal(player(k).flags.mnBaghdad, 1);
});

test('from horse archer to tümen, and from scribe to chancellor', () => {
  const s = newMnGame({ seed: 10, cls: 'arat', start: 'adult', gender: 'male' });
  applyPreset(s, 'Immortal Life');
  mnAct(s, player(s), 'mn_army');
  MNS(s).career!.rank = 2; MNS(s).standing = 99; player(s).stats.smarts = 90;
  for (let i = 0; i < 60 && !player(s).flags.mnTumen; i++) { MNS(s).career!.since = s.year - 10; mnAct(s, player(s), 'mn_promote'); s.yearUse = {}; }
  assert.equal(player(s).flags.mnTumen, 1);
  const c = newMnGame({ seed: 11, cls: 'merchant', start: 'adult', gender: 'male' });
  applyPreset(c, 'Immortal Life');
  mnAct(c, player(c), 'mn_quit');
  mnAct(c, player(c), 'mn_scribe');
  MNS(c).standing = 99; player(c).stats.smarts = 90;
  for (let i = 0; i < 60 && !player(c).flags.mnChancellor; i++) { MNS(c).career!.since = c.year - 10; mnAct(c, player(c), 'mn_promote'); c.yearUse = {}; }
  assert.equal(player(c).flags.mnChancellor, 1);
});

test('sixty years run cleanly for every family, and an heir carries on', () => {
  for (const cls of ['arat', 'noyan', 'smith', 'merchant', 'han'] as const) {
    for (const gender of ['male', 'female'] as const) {
      const g = newMnGame({ seed: 21, cls, start: 'adult', gender });
      mnAct(g, player(g), 'mn_marry');
      for (let i = 0; i < 60 && player(g).alive; i++) {
        const me = player(g);
        const acts = mnActions(g, me).filter((a) => !a.locked && !a.id.startsWith('mn_trade') && a.id !== 'mn_continue' && a.id !== 'mn_leavecareer' && a.id !== 'mn_quit' && !a.id.startsWith('mn_to'));
        for (const a of acts.slice(0, 8)) { const r = mnAct(g, me, a.id); if (r === 'YAM' || r === 'BOKH' || r === 'TUMEN') play(g); }
        mnYear(g);
        g.pending = [];
        assert.ok(Number.isFinite(player(g).cash), `${cls} money`);
        assert.ok(MNS(g).herd >= 0, `${cls} herd`);
      }
      const heirs = eligibleHeirs(g);
      if (!player(g).alive && heirs.length) { continueAs(g, heirs[0]!.id); assert.equal(g.era, 'mongol'); assert.ok(player(g).alive); }
    }
  }
});
