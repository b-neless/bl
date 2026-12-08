// Life events with choices in the year-by-year historical eras (0.31.0).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame } from '../src/engine/sim.js';
import { allEvents, isEligible, resolveEvent } from '../src/engine/events.js';
import { player } from '../src/engine/core.js';
import { applyPreset } from '../src/engine/cheats.js';
import { HIST_EVENTS } from '../src/content/histevents.js';
import { newGreekGame, greekYear } from '../src/engine/greek/life.js';
import { newByzGame, byzYear } from '../src/engine/byzantine/life.js';
import { newAbbGame, abbYear } from '../src/engine/abbasid/life.js';
import { newMaliGame, maliYear } from '../src/engine/mali/life.js';
import { newVijGame, vijYear } from '../src/engine/vijayanagara/life.js';
import { newSongGame, songYear } from '../src/engine/song/life.js';
import { newEdoGame, edoYear } from '../src/engine/edo/life.js';
import { newAztecGame, azYear } from '../src/engine/aztec/life.js';
import { newIncaGame, incaYear } from '../src/engine/inca/life.js';
import { newVicGame, vicYear } from '../src/engine/victorian/life.js';
import { newWestGame, westYear } from '../src/engine/frontier/life.js';
import { newChiGame, chiYear } from '../src/engine/chicago/life.js';
import { newMjGame, mjYear } from '../src/engine/meiji/life.js';
import { newOtGame, otYear } from '../src/engine/ottoman/life.js';
import { newQgGame, qgYear } from '../src/engine/qing/life.js';
import { newRuGame, ruYear } from '../src/engine/russia/life.js';
import { newMgGame, mgYear } from '../src/engine/mughal/life.js';
import { newFlGame, flYear } from '../src/engine/florence/life.js';
import { newJsGame, jsYear } from '../src/engine/joseon/life.js';
import { newPrGame, prYear } from '../src/engine/persia/life.js';
import { newTdGame, tdYear } from '../src/engine/tudor/life.js';
import { newEgGame, egYear } from '../src/engine/egypt/life.js';
import { newBsGame, bsYear } from '../src/engine/boston/life.js';
import { newPaGame, paYear } from '../src/engine/paris/life.js';
import { newRjGame, rjYear } from '../src/engine/rio/life.js';
import { newMnGame, mnYear } from '../src/engine/mongol/life.js';
import { newAmGame, amYear } from '../src/engine/amsterdam/life.js';
import { newBbGame, bbYear } from '../src/engine/babylon/life.js';
import { newMyGame, myYear } from '../src/engine/maya/life.js';
import { newBoGame, boYear } from '../src/engine/bombay/life.js';
import { newHnGame, hnYear } from '../src/engine/heian/life.js';
import { newRomanGame, romeYear } from '../src/engine/rome/life.js';
import { newNorseGame, norseYear } from '../src/engine/norse/life.js';
import type { GameState } from '../src/engine/types.js';

test('historical events are registered, belong to their eras, and never happen in modern life', () => {
  const ids = new Set(allEvents().map((d) => d.id));
  for (const d of HIST_EVENTS) { assert.ok(ids.has(d.id), d.id); assert.ok(d.era, d.id); assert.ok(d.choices.length >= 2, d.id); }
  const s = newGame({ seed: 1 });
  for (const d of HIST_EVENTS) assert.equal(isEligible(s, d), false, d.id);
});

const ERAS: [string, () => GameState, (s: GameState) => string[]][] = [
  ['greek', () => newGreekGame({ seed: 3, start: 'adult' }), greekYear],
  ['byzantine', () => newByzGame({ seed: 3, start: 'adult' }), byzYear],
  ['abbasid', () => newAbbGame({ seed: 3, start: 'adult' }), abbYear],
  ['mali', () => newMaliGame({ seed: 3, start: 'adult' }), maliYear],
  ['vijayanagara', () => newVijGame({ seed: 3, start: 'adult' }), vijYear],
  ['song', () => newSongGame({ seed: 3, start: 'adult' }), songYear],
  ['edo', () => newEdoGame({ seed: 3, start: 'adult' }), edoYear],
  ['aztec', () => newAztecGame({ seed: 3, start: 'adult' }), azYear],
  ['inca', () => newIncaGame({ seed: 3, start: 'adult' }), incaYear],
  ['victorian', () => newVicGame({ seed: 3, start: 'adult' }), vicYear],
  ['frontier', () => newWestGame({ seed: 3, start: 'adult' }), westYear],
  ['frontier, Chinese', () => newWestGame({ seed: 4, start: 'adult', origin: 'chinese' }), westYear],
  ['chicago', () => newChiGame({ seed: 3, start: 'adult' }), chiYear],
  ['chicago, Black', () => newChiGame({ seed: 4, start: 'adult', origin: 'black' }), chiYear],
  ['meiji', () => newMjGame({ seed: 3, start: 'adult' }), mjYear],
  ['ottoman', () => newOtGame({ seed: 3, start: 'adult' }), otYear],
  ['ottoman, born 1850', () => newOtGame({ seed: 4, start: 'born', millet: 'greek' }), otYear],
  ['qing', () => newQgGame({ seed: 3, start: 'adult' }), qgYear],
  ['qing, born 1840', () => newQgGame({ seed: 4, start: 'born', cls: 'boat' }), qgYear],
  ['russia', () => newRuGame({ seed: 3, start: 'adult' }), ruYear],
  ['russia, born 1861', () => newRuGame({ seed: 4, start: 'born', faith: 'jewish' }), ruYear],
  ['mughal', () => newMgGame({ seed: 3, start: 'adult' }), mgYear],
  ['mughal, born 1600', () => newMgGame({ seed: 4, start: 'born', faith: 'hindu', cls: 'peasant' }), mgYear],
  ['florence', () => newFlGame({ seed: 3, start: 'adult' }), flYear],
  ['florence, born 1490', () => newFlGame({ seed: 4, start: 'born', faith: 'jewish', cls: 'merchant' }), flYear],
  ['joseon', () => newJsGame({ seed: 3, start: 'adult' }), jsYear],
  ['joseon, born 1592', () => newJsGame({ seed: 4, start: 'born', cls: 'nobi' }), jsYear],
  ['persia', () => newPrGame({ seed: 3, start: 'adult' }), prYear],
  ['persia, born 1598', () => newPrGame({ seed: 4, start: 'born', faith: 'armenian', cls: 'merchant' }), prYear],
  ['tudor', () => newTdGame({ seed: 3, start: 'adult' }), tdYear],
  ['tudor, born 1530', () => newTdGame({ seed: 4, start: 'born', faith: 'protestant', cls: 'labourer' }), tdYear],
  ['egypt', () => newEgGame({ seed: 3, start: 'adult' }), egYear],
  ['egypt, born 1350 BC', () => newEgGame({ seed: 4, start: 'born', cls: 'farmer' }), egYear],
  ['boston', () => newBsGame({ seed: 3, start: 'adult' }), bsYear],
  ['boston, born 1760', () => newBsGame({ seed: 4, start: 'born', cls: 'enslaved' }), bsYear],
  ['paris', () => newPaGame({ seed: 3, start: 'adult' }), paYear],
  ['paris, born 1780', () => newPaGame({ seed: 4, start: 'born', cls: 'noble', faith: 'protestant' }), paYear],
  ['rio', () => newRjGame({ seed: 3, start: 'adult' }), rjYear],
  ['rio, born 1850', () => newRjGame({ seed: 4, start: 'born', cls: 'enslaved' }), rjYear],
  ['mongol', () => newMnGame({ seed: 3, start: 'adult' }), mnYear],
  ['mongol, born 1206', () => newMnGame({ seed: 4, start: 'born', cls: 'merchant' }), mnYear],
  ['amsterdam', () => newAmGame({ seed: 3, start: 'adult' }), amYear],
  ['amsterdam, born 1620', () => newAmGame({ seed: 4, start: 'born', cls: 'regent' }), amYear],
  ['babylon', () => newBbGame({ seed: 3, start: 'adult' }), bbYear],
  ['babylon, born 1792 BC', () => newBbGame({ seed: 4, start: 'born', cls: 'scribe' }), bbYear],
  ['maya', () => newMyGame({ seed: 3, start: 'adult' }), myYear],
  ['maya, born 682', () => newMyGame({ seed: 4, start: 'born', cls: 'ajaw' }), myYear],
  ['bombay', () => newBoGame({ seed: 3, start: 'adult' }), boYear],
  ['bombay, born 1896', () => newBoGame({ seed: 4, start: 'born', cls: 'parsi' }), boYear],
  ['heian', () => newHnGame({ seed: 3, start: 'adult' }), hnYear],
  ['heian, born 990', () => newHnGame({ seed: 4, start: 'born', cls: 'kuge' }), hnYear],
  ['meiji, silk mill', () => { const g = newMjGame({ seed: 4, start: 'youth', cls: 'farmer', gender: 'female' }); g.meiji!.trade = { id: 'silk', skill: 20, since: 1868 }; return g; }, mjYear],
  ['roman empire', () => newRomanGame({ seed: 3, start: 'adult' }), romeYear],
  ['roman republic', () => newRomanGame({ seed: 3, start: 'adult', period: 'republic' }), romeYear],
  ['viking', () => newNorseGame({ seed: 3, start: 'adult' }), norseYear],
];

for (const [name, make, year] of ERAS) {
  test(`${name}: forty years of choices, every one resolves cleanly`, () => {
    const s = make();
    applyPreset(s, 'Immortal Life');
    const seen = new Set<string>();
    for (let i = 0; i < 40; i++) {
      year(s);
      for (let k = 0; k < 6 && s.pending.length; k++) {
        const ev = s.pending[0]!;
        seen.add(ev.tid);
        assert.ok(ev.text.length > 10 && !/undefined|NaN/.test(ev.text), `${ev.tid}: ${ev.text}`);
        const open = ev.choices.map((c, j) => (c.locked ? -1 : j)).filter((j) => j >= 0);
        const r = resolveEvent(s, ev.uid, open.length ? open[i % open.length]! : 0);
        if (r) assert.ok(!/undefined|NaN/.test(r.text), `${ev.tid}: ${r.text}`);
        if (s.pending[0]?.uid === ev.uid) s.pending.shift();
      }
      assert.ok(Number.isFinite(player(s).cash));
    }
    assert.ok(seen.size >= 8, `${name}: only ${seen.size} different events in forty years`);
    for (const id of seen) assert.ok(HIST_EVENTS.some((d) => d.id === id) || !id.startsWith('h_'), id);
  });
}
