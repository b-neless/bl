// Classical Athens from 480 BC: a year at a time — the fleet and the phalanx,
// the Assembly, juries and ostracism, the Olympic Games, and the city's history.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGreekGame, GS, greekActions, greekAct, greekYear, greekView, warFor, warRole, yearLabel } from '../src/engine/greek/life.js';
import { shiftView, shiftChoose, finishShift } from '../src/engine/shifts.js';
import { player, ageOf, money } from '../src/engine/core.js';
import { applyPreset } from '../src/engine/cheats.js';
import { eligibleHeirs, continueAs } from '../src/engine/sim.js';
import { DR, GREEK_WARS, GREEK_CHRONICLE, GREEK_START, olympicYear, greatPanathenaia, ostracismYear } from '../src/content/greek.js';
import { SHIFT_CARDS } from '../src/content/shifts.js';
import type { GameState } from '../src/engine/types.js';

const play = (s: GameState) => {
  const p = player(s);
  for (let i = 0; i < 8 && s.shift; i++) { const v = shiftView(s, p); if (!v || v.done || !v.card) break; shiftChoose(s, p, 0); }
  return s.shift ? finishShift(s, p) : '';
};

test('an Athenian life begins in 480 BC, with a deme, a class and money in drachmas', () => {
  const s = newGreekGame({ seed: 1, cls: 'zeugite', start: 'youth', gender: 'male' });
  const p = player(s);
  assert.equal(s.era, 'greek');
  assert.equal(s.year, GREEK_START);
  assert.equal(yearLabel(s.year), '480 BC');
  assert.equal(ageOf(s, p), 16);
  assert.match(p.last, /^of /, 'citizens are known by their deme');
  assert.ok(GS(s).panoply, 'a zeugite owns his armour');
  assert.match(money(s, DR(45) + 3), /45 dr 3 ob/);
  assert.match(money(s, DR(6000)), /1 talent/);
  assert.ok(GS(s).news.some((n) => /Xerxes/.test(n)), 'the news of 480 BC');
});

test('every war has its battle card; the calendar of games and ostracisms is right', () => {
  for (const w of GREEK_WARS) assert.ok(SHIFT_CARDS.some((c) => c.id === `gk_named.${w.card}`), w.id);
  for (const c of GREEK_CHRONICLE) assert.ok(c.y >= -479 && c.y <= -321, c.id);
  assert.ok(olympicYear(-479), '480 BC was an Olympic year');
  assert.ok(olympicYear(-431) && !olympicYear(-430), '432 BC yes, 431 BC no');
  assert.ok(greatPanathenaia(-477), '478 BC');
  assert.ok(ostracismYear(-470) && !ostracismYear(-400));
});

test('Salamis: a thete rows in the fleet, is paid, and comes home a hero', () => {
  const s = newGreekGame({ seed: 2, cls: 'thete', start: 'adult', gender: 'male' });
  const p = player(s);
  applyPreset(s, 'Immortal Life');
  const w = warFor(s)!;
  assert.equal(w.id, 'salamis');
  assert.equal(warRole(s, p, w), 'rower');
  const c0 = p.cash;
  assert.equal(greekAct(s, p, 'g_campaign'), 'PHALANX');
  assert.ok(s.shift?.cards.includes('gk_named.salamis'));
  const out = play(s);
  assert.match(out, /Home again/);
  assert.equal(p.flags.salamis, 1);
  assert.ok(p.cash > c0, 'paid for the days at sea');
  assert.equal(GS(s).campaigns, 1);
});

test('who may do what: women, metics and the young', () => {
  const w = newGreekGame({ seed: 3, cls: 'zeugite', start: 'adult', gender: 'female' });
  const wp = player(w);
  assert.match(greekActions(w, wp).find((a) => a.id === 'g_assembly')!.locked ?? '', /citizen men/);
  assert.ok(greekActions(w, wp).some((a) => a.id === 'g_thesmophoria' && !a.locked));
  const m = newGreekGame({ seed: 4, cls: 'metic', start: 'adult', gender: 'male' });
  const mp = player(m);
  assert.match(greekActions(m, mp).find((a) => a.id === 'g_assembly')!.locked ?? '', /metics/);
  assert.match(greekActions(m, mp).find((a) => a.id === 'g_buyland')!.locked ?? '', /Only citizens/);
  assert.ok(GS(m).trade, 'a metic family has a trade');
  const y = newGreekGame({ seed: 5, cls: 'zeugite', start: 'adult', gender: 'male' });
  assert.equal(greekActions(y, player(y)).find((a) => a.id === 'g_jury'), undefined, 'juries are for men over thirty');
});

test('a jury day pays obols; the Council is chosen by lot; generals by vote', () => {
  const s = newGreekGame({ seed: 6, cls: 'hippeus', start: 'adult', gender: 'male' });
  const p = player(s);
  applyPreset(s, 'Immortal Life');
  p.birthYear -= 15; // a man of 35
  const g = GS(s);
  let sat = false;
  for (let i = 0; i < 8 && !sat; i++) {
    const r = greekAct(s, p, 'g_jury');
    if (r === 'POLIS') { play(s); sat = true; } else greekYear(s);
  }
  assert.ok(sat, 'the lot fell on you in the end');
  assert.equal(g.juries, 1);
  g.standing = 90;
  let general = false;
  for (let i = 0; i < 12 && !general; i++) { greekAct(s, p, 'g_general'); general = g.generalships.length > 0; if (!general) greekYear(s); }
  assert.ok(general, 'elected general');
});

test('the prominent are ostracised: ten years abroad, then home', () => {
  const s = newGreekGame({ seed: 7, cls: 'penta', start: 'adult', gender: 'male' });
  const p = player(s);
  applyPreset(s, 'Immortal Life');
  p.birthYear -= 10;
  const g = GS(s);
  for (let i = 0; i < 40 && !g.exile; i++) { g.standing = 100; greekYear(s); }
  assert.ok(g.exile, 'ostracised');
  assert.equal(p.flags.ostracised, 1);
  assert.match(greekActions(s, p).find((a) => a.id === 'g_assembly')!.locked ?? '', /exile/);
  const back = g.exile!.until;
  while (s.year <= back) greekYear(s);
  assert.equal(g.exile, undefined, 'home again');
});

test('the Olympic Games: train, compete, and perhaps win the olive crown', () => {
  let won = false;
  for (let seed = 10; seed < 40 && !won; seed++) {
    const s = newGreekGame({ seed, cls: 'hippeus', start: 'adult', gender: 'male' });
    const p = player(s);
    p.ext.fitness = 95; p.stats.smarts = 80;
    const act = greekActions(s, p).find((a) => a.id === 'g_olympia:stadion')!;
    assert.equal(act.locked, undefined);
    assert.equal(greekAct(s, p, 'g_olympia:stadion'), 'POLIS');
    play(s);
    won = (p.flags.olympian ?? 0) > 0;
  }
  assert.ok(won, 'someone wins at Olympia');
});

test('the plague of 430 BC and the city’s history arrive in their years', () => {
  const s = newGreekGame({ seed: 8, cls: 'zeugite', start: 'born', gender: 'male' });
  applyPreset(s, 'Immortal Life');
  while (s.year < -429) greekYear(s);
  assert.equal(yearLabel(s.year), '430 BC');
  assert.ok(GS(s).seen.includes('plague'));
  assert.ok(greekView(s).plague);
  assert.ok(GS(s).seen.includes('parthenon') && GS(s).seen.includes('warbegins'));
});

test('an heir carries on the household; sixty years run cleanly', () => {
  const s = newGreekGame({ seed: 9, cls: 'zeugite', start: 'adult', gender: 'male' });
  const p = player(s);
  greekAct(s, p, 'g_marry');
  for (let i = 0; i < 60 && player(s).alive; i++) {
    const me = player(s);
    const acts = greekActions(s, me).filter((a) => !a.locked && !a.id.startsWith('g_trade') && a.id !== 'g_continue');
    for (const a of acts.slice(0, 4)) { const r = greekAct(s, me, a.id); if (r === 'PHALANX' || r === 'POLIS') play(s); }
    greekYear(s);
  }
  const heirs = eligibleHeirs(s);
  if (!player(s).alive && heirs.length) {
    continueAs(s, heirs[0]!.id);
    assert.equal(s.era, 'greek');
    assert.ok(player(s).alive);
  }
  assert.ok(Number.isFinite(player(s).cash));
});
