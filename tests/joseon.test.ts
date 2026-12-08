// Joseon Korea from 1592: nyang and pun, names surname-first, the status
// system, slavery and the flight to freedom, the markets and the wars played as
// cards, the examinations, the factions, Catholics and the Donghak, and 1894.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newJsGame, JS, jsActions, jsAct, jsYear, careerRank } from '../src/engine/joseon/life.js';
import { shiftView, shiftChoose, finishShift } from '../src/engine/shifts.js';
import { player, ageOf, money, fullName } from '../src/engine/core.js';
import { applyPreset } from '../src/engine/cheats.js';
import { eligibleHeirs, continueAs } from '../src/engine/sim.js';
import { NYG, JS_WARS, JS_CHRONICLE, JS_START, SEOUL, EXILE, TEMPLE } from '../src/content/joseon.js';
import { SHIFT_CARDS } from '../src/content/shifts.js';
import { ACHIEVEMENTS } from '../src/content/achievements.js';
import type { GameState } from '../src/engine/types.js';

const play = (s: GameState, pick = 0) => {
  const p = player(s);
  for (let i = 0; i < 8 && s.shift; i++) { const v = shiftView(s, p); if (!v || v.done || !v.card) break; shiftChoose(s, p, pick); }
  return s.shift ? finishShift(s, p) : '';
};
const lock = (s: GameState, id: string) => jsActions(s, player(s)).find((a) => a.id === id)?.locked ?? '';
const has = (s: GameState, id: string) => jsActions(s, player(s)).some((a) => a.id === id);
const turn = (s: GameState, to: number) => { while (s.year < to && player(s).alive) { jsYear(s); s.pending = []; } };

test('a Joseon life begins in 1592, counted in nyang and pun, with the surname first', () => {
  const s = newJsGame({ seed: 1, cls: 'farmer', start: 'youth', gender: 'male' });
  assert.equal(s.era, 'joseon');
  assert.equal(s.year, JS_START);
  assert.equal(ageOf(s, player(s)), 16);
  assert.equal(JS(s).place, 'a village in Gyeonggi');
  const p = player(s);
  assert.equal(fullName(p), `${p.last} ${p.first}`);
  assert.equal(money(s, 45), '45 pun');
  assert.equal(money(s, 350), '3.5 nyang');
  assert.equal(money(s, NYG(1200)), '1,200 nyang');
  assert.ok(JS(s).news.some((n) => /Busan/.test(n)));
  const j = newJsGame({ seed: 2, cls: 'jungin', start: 'adult', gender: 'male' });
  assert.equal(careerRank(JS(j))?.id, 'apprentice');
  const y = newJsGame({ seed: 3, cls: 'yangban', start: 'adult', gender: 'male' });
  assert.equal(JS(y).learned, true);
});

test('every war has its battle card; the chronicle stays in the period; the decks are real', () => {
  for (const w of JS_WARS) assert.ok(SHIFT_CARDS.some((c) => c.id === `js_named.${w.card}`), w.id);
  assert.ok(SHIFT_CARDS.some((c) => c.id === 'js_named.alt'));
  for (const c of JS_CHRONICLE) assert.ok(c.y >= 1592 && c.y <= 1910, c.id);
  assert.ok(SHIFT_CARDS.filter((c) => c.deck === 'js_market').length >= 6);
  assert.ok(SHIFT_CARDS.filter((c) => c.deck === 'js_flight').length >= 6);
  assert.equal(ACHIEVEMENTS.filter((a) => a.cat === 'Joseon').length, 10);
});

test('birth decides: the examinations, the slaves, the palace, the temple', () => {
  const f = newJsGame({ seed: 4, cls: 'farmer', start: 'adult', gender: 'male' });
  f.year = 1594;
  assert.match(lock(f, 'j_munkwa'), /next examination/);
  f.year = 1596;
  assert.match(lock(f, 'j_munkwa'), /yangban/);
  assert.equal(lock(f, 'j_mukwa'), '');
  const n = newJsGame({ seed: 5, cls: 'nobi', start: 'adult', gender: 'male' });
  assert.match(lock(n, 'j_quit'), /belong/);
  assert.ok(has(n, 'j_flee'));
  assert.ok(has(n, 'j_redeem'));
  const w = newJsGame({ seed: 6, cls: 'merchant', start: 'born', gender: 'female' });
  turn(w, 1604);
  assert.ok(has(w, 'j_palace'));
  jsAct(w, player(w), 'j_palace');
  assert.equal(careerRank(JS(w))?.id, 'nain');
  w.year = 1608;
  assert.match(lock(w, 'j_marry'), /King/);
  const m = newJsGame({ seed: 7, cls: 'farmer', start: 'adult', gender: 'male' });
  jsAct(m, player(m), 'j_monk');
  assert.equal(JS(m).place, TEMPLE);
  m.year = 1650;
  assert.match(lock(m, 'j_tocity'), /Monks may not enter/);
});

test('the market and the flight, played as cards; freedom', () => {
  const s = newJsGame({ seed: 8, cls: 'merchant', start: 'adult', gender: 'male' });
  applyPreset(s, 'Immortal Life');
  assert.equal(jsAct(s, player(s), 'j_market'), 'JANGTEO');
  assert.ok(shiftView(s, player(s))?.card);
  play(s);
  assert.equal(JS(s).markets, 1);
  let freed = false;
  for (let seed = 9; seed < 40 && !freed; seed++) {
    const n = newJsGame({ seed, cls: 'nobi', start: 'adult', gender: 'male' });
    applyPreset(n, 'Immortal Life');
    turn(n, 1600);
    if (JS(n).cls !== 'nobi') continue;
    assert.equal(jsAct(n, player(n), 'j_flee'), 'DOMANG');
    play(n);
    if (JS(n).cls === 'farmer') { freed = true; assert.equal(player(n).flags.jsFree, 1); }
  }
  assert.ok(freed, 'somebody got away');
  const g = newJsGame({ seed: 41, cls: 'nobi', start: 'born', gender: 'female' });
  applyPreset(g, 'Immortal Life');
  turn(g, 1893);
  if (JS(g).cls === 'nobi') { delete JS(g).exile; turn(g, 1894); assert.equal(JS(g).cls, 'farmer', 'slavery abolished in 1894'); }
});

test('the war, the factions and the poison cup, the Catholics', () => {
  const s = newJsGame({ seed: 42, cls: 'farmer', start: 'adult', gender: 'male' });
  applyPreset(s, 'Immortal Life');
  jsAct(s, player(s), 'j_army');
  turn(s, 1597);
  if (JS(s).career?.track !== 'army') JS(s).career = { track: 'army', rank: 0, since: 1597 };
  assert.equal(jsAct(s, player(s), 'j_campaign'), 'JEONJAENG');
  play(s);
  assert.equal(player(s).flags.jsYi, 1);
  let purged = false;
  for (let seed = 43; seed < 70 && !purged; seed++) {
    const y = newJsGame({ seed, cls: 'yangban', start: 'born', gender: 'male' });
    applyPreset(y, 'Immortal Life');
    turn(y, 1688);
    delete JS(y).exile; JS(y).place = SEOUL;
    JS(y).career = { track: 'civil', rank: 2, since: 1680 }; JS(y).faction = 'westerners';
    turn(y, 1689);
    assert.ok(JS(y).career?.track !== 'civil', 'the Westerners are purged in 1689');
    if (JS(y).place === EXILE) { purged = true; assert.ok(has(y, 'j_write')); }
  }
  assert.ok(purged, 'somebody was exiled in 1689');
  const c = newJsGame({ seed: 71, cls: 'jungin', start: 'born', gender: 'male' });
  applyPreset(c, 'Immortal Life');
  turn(c, 1790);
  delete JS(c).exile; JS(c).place = SEOUL;
  assert.ok(has(c, 'j_catholic'));
  jsAct(c, player(c), 'j_catholic');
  assert.equal(JS(c).faith, 'catholic');
});

test('sixty years run cleanly for every family and faith, and an heir carries on', () => {
  for (const cls of ['yangban', 'jungin', 'farmer', 'merchant', 'nobi'] as const) {
    for (const faith of ['confucian', 'buddhist'] as const) {
      const g = newJsGame({ seed: 16, cls, faith, start: 'adult', gender: 'male' });
      jsAct(g, player(g), 'j_marry');
      for (let i = 0; i < 60 && player(g).alive; i++) {
        const me = player(g);
        const acts = jsActions(g, me).filter((a) => !a.locked && !a.id.startsWith('j_trade') && a.id !== 'j_continue' && a.id !== 'j_leavecareer' && a.id !== 'j_quit' && a.id !== 'j_touiju');
        for (const a of acts.slice(0, 7)) { const r = jsAct(g, me, a.id); if (r === 'JANGTEO' || r === 'DOMANG' || r === 'JEONJAENG') play(g); }
        jsYear(g);
        g.pending = [];
        assert.ok(Number.isFinite(player(g).cash), `${cls} ${faith} money`);
      }
      const heirs = eligibleHeirs(g);
      if (!player(g).alive && heirs.length) { continueAs(g, heirs[0]!.id); assert.equal(g.era, 'joseon'); assert.ok(player(g).alive); }
    }
  }
});
