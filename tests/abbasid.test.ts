// Abbasid Baghdad from AD 786: the souk, the Sawad and the sea trade; study, the
// House of Wisdom and the majlis; the diwans, the army and the law; the Mihna;
// and the communities of the city under the caliphate’s rules.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newAbbGame, AS, abbActions, abbAct, abbYear, abbView, warFor, careerRank, yearLabel } from '../src/engine/abbasid/life.js';
import { shiftView, shiftChoose, finishShift } from '../src/engine/shifts.js';
import { player, ageOf, money } from '../src/engine/core.js';
import { applyPreset } from '../src/engine/cheats.js';
import { eligibleHeirs, continueAs } from '../src/engine/sim.js';
import { DIRH, ABB_WARS, ABB_CHRONICLE, ABB_START } from '../src/content/abbasid.js';
import { SHIFT_CARDS } from '../src/content/shifts.js';
import { ACHIEVEMENTS } from '../src/content/achievements.js';
import type { GameState } from '../src/engine/types.js';

const play = (s: GameState) => {
  const p = player(s);
  for (let i = 0; i < 8 && s.shift; i++) { const v = shiftView(s, p); if (!v || v.done || !v.card) break; shiftChoose(s, p, 0); }
  return s.shift ? finishShift(s, p) : '';
};

test('a life in Baghdad begins in AD 786, counted in dirhams, danaqs and dinars', () => {
  const s = newAbbGame({ seed: 1, cls: 'artisan', start: 'youth', gender: 'male', faith: 'muslim' });
  const p = player(s);
  assert.equal(s.era, 'abbasid');
  assert.equal(s.year, ABB_START);
  assert.equal(yearLabel(s.year), 'AD 786');
  assert.equal(ageOf(s, p), 16);
  assert.equal(AS(s).trade?.id, 'baker');
  assert.match(money(s, DIRH(12) + 3), /12 dirhams 3 dq/);
  assert.match(money(s, DIRH(40000)), /2,000 dinars/);
  assert.ok(AS(s).news.some((n) => /Harun/.test(n)));
});

test('every war has its battle card; the chronicle stays in the period; the decks are real', () => {
  for (const w of ABB_WARS) assert.ok(SHIFT_CARDS.some((c) => c.id === `ab_named.${w.card}`), w.id);
  assert.ok(SHIFT_CARDS.some((c) => c.id === 'ab_named.alt'));
  for (const c of ABB_CHRONICLE) assert.ok(c.y >= 786 && c.y <= 945, c.id);
  assert.ok(SHIFT_CARDS.filter((c) => c.deck === 'ab_majlis').length >= 5);
  assert.ok(ACHIEVEMENTS.filter((a) => a.cat === 'Abbasid').length >= 8);
});

test('the rules of the time: the jizya, the army, the courts, and women and office', () => {
  const c = newAbbGame({ seed: 2, cls: 'katib', start: 'adult', gender: 'male', faith: 'christian' });
  const cp = player(c);
  assert.ok(AS(c).career?.track === 'diwan', 'Christian secretaries served in the diwans');
  const art = newAbbGame({ seed: 12, cls: 'artisan', start: 'adult', gender: 'male', faith: 'christian' });
  const acts = abbActions(art, player(art));
  assert.match(acts.find((a) => a.id === 'a_enlist')?.locked ?? '', /jizya/);
  assert.match(acts.find((a) => a.id === 'a_law')?.locked ?? '', /Islamic law/);
  const c0 = cp.cash;
  abbYear(c);
  assert.ok(c.ledger.some((e) => /jizya/.test(e.d)) || cp.cash !== c0);
  const w = newAbbGame({ seed: 3, cls: 'katib', start: 'adult', gender: 'female', faith: 'muslim' });
  const wa = abbActions(w, player(w));
  assert.match(wa.find((a) => a.id === 'a_diwan')!.locked ?? '', /Women did not serve/);
  assert.match(wa.find((a) => a.id === 'a_law')!.locked ?? '', /teach hadith/);
  assert.equal(wa.find((a) => a.id === 'a_trade:physician')?.locked?.includes('Women') ?? false, false, 'women could be physicians');
});

test('al-Mutawakkil’s decree of 850 dismisses Christians and Jews from the diwans', () => {
  const s = newAbbGame({ seed: 4, cls: 'katib', start: 'born', gender: 'male', faith: 'jewish' });
  applyPreset(s, 'Immortal Life');
  const p = player(s);
  while (s.year < 840) abbYear(s);
  p.stats.smarts = 80; AS(s).study = 6;
  abbAct(s, p, 'a_quit');
  assert.equal(abbAct(s, p, 'a_diwan').length > 10, true);
  assert.equal(AS(s).career?.track, 'diwan');
  while (s.year < 850) abbYear(s);
  assert.equal(AS(s).career, undefined, 'dismissed in 850');
  assert.match(abbActions(s, p).find((a) => a.id === 'a_diwan')!.locked ?? '', /dismissed/);
  while (s.year < 862) abbYear(s);
  assert.equal(abbActions(s, p).find((a) => a.id === 'a_diwan')!.locked, undefined, 'the ban ended with him');
});

test('the House of Wisdom and the majlis pay the learned', () => {
  const s = newAbbGame({ seed: 5, cls: 'notable', start: 'adult', gender: 'male', faith: 'christian' });
  applyPreset(s, 'Immortal Life');
  const p = player(s);
  p.stats.smarts = 85; AS(s).study = 6; AS(s).poetry = 70;
  while (s.year < 814) abbYear(s);
  const c0 = p.cash;
  assert.match(abbAct(s, p, 'a_translate'), /Arabic/);
  assert.ok(p.cash > c0);
  assert.equal(p.flags.translator, 1);
  let won = false;
  for (let i = 0; i < 12 && !won; i++) {
    assert.equal(abbAct(s, p, 'a_majlis'), 'MAJLIS');
    assert.ok(shiftView(s, p)?.card, 'the majlis opens on a real card');
    play(s);
    won = AS(s).majlis > 0;
    abbYear(s);
  }
  assert.ok(won, 'a gift at the majlis');
});

test('the Mihna: a jurist must answer, and refusing means prison and honour', () => {
  const s = newAbbGame({ seed: 6, cls: 'katib', start: 'born', gender: 'male', faith: 'muslim' });
  applyPreset(s, 'Immortal Life');
  const p = player(s);
  while (s.year < 825) abbYear(s);
  p.stats.smarts = 80; AS(s).study = 8;
  delete AS(s).career;
  abbAct(s, p, 'a_law');
  AS(s).career!.rank = 1;
  while (s.year < 833) abbYear(s);
  const st0 = AS(s).standing;
  assert.ok(abbActions(s, p).some((a) => a.id === 'a_mihna:refused'));
  abbAct(s, p, 'a_mihna:refused');
  assert.equal(AS(s).mihna, 'refused');
  assert.ok(AS(s).prison && AS(s).standing > st0);
  assert.equal(p.flags.mihnaRefused, 1);
  assert.ok(abbView(s).prison);
});

test('Amorium: enlist and march with the caliph', () => {
  const s = newAbbGame({ seed: 7, cls: 'poor', start: 'born', gender: 'male', faith: 'muslim' });
  applyPreset(s, 'Immortal Life');
  const p = player(s);
  while (s.year < 820) abbYear(s);
  p.ext.fitness = 70;
  abbAct(s, p, 'a_enlist');
  assert.equal(careerRank(AS(s))?.id, 'jundi');
  while (s.year < 838) abbYear(s);
  assert.equal(warFor(s)?.id, 'amorium');
  assert.equal(abbAct(s, p, 'a_campaign'), 'GHAZWA');
  assert.ok(shiftView(s, p)?.card);
  assert.match(play(s), /Back from the war/);
  assert.equal(p.flags.amorium, 1);
});

test('the history arrives in its year, and eighty years run cleanly in every family and faith', () => {
  const s = newAbbGame({ seed: 8, cls: 'artisan', start: 'youth', gender: 'female', faith: 'muslim' });
  applyPreset(s, 'Immortal Life');
  while (s.year < 836) abbYear(s);
  for (const id of ['paper', 'barmakids', 'siege', 'wisdom', 'mihna', 'samarra']) assert.ok(AS(s).seen.includes(id), id);
  assert.equal(player(s).flags.siege812, 1);
  for (const cls of ['poor', 'artisan', 'merchant', 'katib', 'notable'] as const) {
    for (const faith of ['muslim', 'christian', 'jewish'] as const) {
      const g = newAbbGame({ seed: 9, cls, faith, start: 'adult', gender: 'male' });
      abbAct(g, player(g), 'a_marry');
      for (let i = 0; i < 80 && player(g).alive; i++) {
        const me = player(g);
        const acts = abbActions(g, me).filter((a) => !a.locked && !a.id.startsWith('a_trade') && a.id !== 'a_continue' && a.id !== 'a_leavecareer' && a.id !== 'a_quit' && !a.id.startsWith('a_mihna'));
        for (const a of acts.slice(0, 5)) { const r = abbAct(g, me, a.id); if (r === 'GHAZWA' || r === 'MAJLIS') play(g); }
        abbYear(g);
        assert.ok(Number.isFinite(player(g).cash), `${cls} ${faith} money`);
      }
      const heirs = eligibleHeirs(g);
      if (!player(g).alive && heirs.length) { continueAs(g, heirs[0]!.id); assert.equal(g.era, 'abbasid'); assert.ok(player(g).alive); }
    }
  }
});
