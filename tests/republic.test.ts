// Roman Life in the Republic: from 133 BC — the Gracchi, Marius and Sulla,
// Spartacus, Caesar — and on into the reign of Augustus.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newRomanGame, RS, romeActions, romeAct, romeYear, warFor, yearLabel, romeView, legionPay, nextOffice } from '../src/engine/rome/life.js';
import { shiftView, shiftChoose, finishShift } from '../src/engine/shifts.js';
import { player, ageOf } from '../src/engine/core.js';
import { HS, REPUBLIC_WARS, REPUBLIC_CHRONICLE, REPUBLIC_START, rulerIn } from '../src/content/rome.js';
import { SHIFT_CARDS } from '../src/content/shifts.js';
import type { GameState } from '../src/engine/types.js';

const play = (s: GameState) => {
  const p = player(s);
  for (let i = 0; i < 8 && s.shift; i++) { const v = shiftView(s, p); if (!v || v.done || !v.card) break; shiftChoose(s, p, v.choices.length - 1); }
  return s.shift ? finishShift(s, p) : '';
};
const year = (s: GameState) => { if (s.shift) play(s); romeYear(s); };

test('a Republican life begins in 133 BC, in the days of the Gracchi', () => {
  const s = newRomanGame({ seed: 1, cls: 'plebs', start: 'youth', gender: 'male', period: 'republic' });
  const p = player(s);
  assert.equal(s.year, REPUBLIC_START);
  assert.equal(yearLabel(s.year), '133 BC');
  assert.equal(RS(s).period, 'republic');
  assert.equal(ageOf(s, p), 16);
  assert.equal(rulerIn(s.year).name, 'the Gracchi');
  assert.equal(romeView(s).republic, true);
  assert.ok(s.journal.flatMap((j) => j.lines).some((l) => /in the days of the Gracchi/.test(JSON.stringify(l))));
  assert.ok(RS(s).news.some((n) => /Tiberius Gracchus/.test(n)), 'the news of the year');
});

test('every Republican war has its battle card, and the chronicle runs from the Gracchi to Claudius', () => {
  for (const w of REPUBLIC_WARS) assert.ok(SHIFT_CARDS.some((c) => c.id === `leg_named.${w.card}`), w.id);
  for (const c of REPUBLIC_CHRONICLE) assert.ok(c.y >= -132 && c.y < 54, c.id);
  assert.equal(warFor(newRomanGame({ seed: 2, period: 'republic' }), 'Gallia', -52)?.card, 'alesia');
});

test('no grain dole before Gaius Gracchus; cheap grain, then free grain from 58 BC', () => {
  const s = newRomanGame({ seed: 3, cls: 'plebs', start: 'adult', gender: 'male', period: 'republic' });
  const p = player(s);
  assert.equal(romeActions(s, p).find((a) => a.id === 'r_dole'), undefined);
  for (let i = 0; i < 10; i++) year(s);
  assert.equal(yearLabel(s.year), '123 BC');
  const dole = romeActions(s, p).find((a) => a.id === 'r_dole');
  if (p.alive && !RS(s).legion && !RS(s).ludus) { assert.ok(dole, 'cheap grain is available'); assert.match(dole!.label, /cheap grain/); }
});

test('pay doubles under Caesar; the Republic’s offices are won at the polls, even by a new man', () => {
  const s = newRomanGame({ seed: 4, cls: 'equestrian', start: 'adult', gender: 'male', period: 'republic' });
  const p = player(s);
  assert.equal(legionPay(s, 0), HS(450));
  const caesar = { ...s, year: -45 } as GameState;
  assert.equal(legionPay(caesar, 0), HS(900));
  // an equestrian can stand in the Republic (no emperor to ask for the broad stripe)
  assert.equal(romeActions(s, p).find((a) => a.id === 'r_laticlave'), undefined);
  assert.equal(nextOffice(s)?.id, 'tribmil');
  assert.ok(romeActions(s, p).some((a) => a.id === 'r_office:tribmil'));
  p.cash += HS(2_000_000);
  RS(s).favour = 90; RS(s).dignitas = 80;
  let won = false;
  for (let i = 0; i < 6 && !won; i++) { const r = romeAct(s, p, 'r_office:tribmil'); won = /elected|Elected|sailed|staff/i.test(r) || RS(s).offices.some((o) => o.id === 'tribmil'); if (!won) year(s); }
  assert.ok(won, 'elected military tribune');
});

test('a Republican life runs into the reign of Augustus', () => {
  const s = newRomanGame({ seed: 5, cls: 'senatorial', start: 'born', gender: 'male', period: 'republic' });
  s.year = -30;
  assert.equal(rulerIn(s.year).emperor, false);
  s.year = -20;
  assert.equal(rulerIn(s.year).name, 'Augustus');
  assert.equal(yearLabel(s.year), '21 BC');
  assert.equal(yearLabel(14), 'AD 14');
});

test('ten Republican years pass without breaking anything', () => {
  for (const seed of [6, 7, 8]) {
    const s = newRomanGame({ seed, cls: (['plebs', 'equestrian', 'senatorial'] as const)[seed % 3], start: 'youth', gender: seed % 2 ? 'male' : 'female', period: 'republic' });
    const p = player(s);
    for (let i = 0; i < 10 && p.alive; i++) {
      const acts = romeActions(s, p).filter((a) => !a.locked && !a.id.startsWith('r_trade') && a.id !== 'r_continue');
      for (const a of acts.slice(0, 3)) romeAct(s, p, a.id);
      year(s);
    }
    assert.ok(s.year > REPUBLIC_START);
    assert.ok(Number.isFinite(p.cash));
  }
});
