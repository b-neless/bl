// Song China from AD 1100: the examinations, the Imperial Army, the monasteries;
// the fall of Kaifeng in 1127 and the flight south; Yue Fei; Caishi; the Mongols.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newSongGame, GS, songActions, songAct, songYear, songView, warFor, careerRank, yearLabel, nextExam } from '../src/engine/song/life.js';
import { shiftView, shiftChoose, finishShift } from '../src/engine/shifts.js';
import { player, ageOf, money, fullName, person } from '../src/engine/core.js';
import { applyPreset } from '../src/engine/cheats.js';
import { eligibleHeirs, continueAs } from '../src/engine/sim.js';
import { STR, SONG_WARS, SONG_CHRONICLE, SONG_START, CERTIFICATE_PRICE, examYear } from '../src/content/song.js';
import { SHIFT_CARDS } from '../src/content/shifts.js';
import { ACHIEVEMENTS } from '../src/content/achievements.js';
import type { GameState } from '../src/engine/types.js';

const play = (s: GameState) => {
  const p = player(s);
  for (let i = 0; i < 8 && s.shift; i++) { const v = shiftView(s, p); if (!v || v.done || !v.card) break; shiftChoose(s, p, 0); }
  return s.shift ? finishShift(s, p) : '';
};

test('a life in Song China begins in Kaifeng in 1100, counted in cash and strings, family name first', () => {
  const s = newSongGame({ seed: 1, cls: 'artisan', start: 'youth', gender: 'female' });
  const p = player(s);
  assert.equal(s.era, 'song');
  assert.equal(s.year, SONG_START);
  assert.equal(yearLabel(s.year), 'AD 1100');
  assert.equal(ageOf(s, p), 16);
  assert.equal(GS(s).trade?.id, 'weaver');
  assert.match(money(s, 650), /650 cash/);
  assert.match(money(s, STR(3) + 400), /3 strings 400 cash/);
  assert.match(money(s, STR(120)), /^120 strings$/);
  assert.equal(fullName(p), `${p.last} ${p.first}`);
  const mother = person(s, p.parents[1]!)!;
  assert.notEqual(mother.last, p.last, 'a married woman keeps her own family name');
  assert.ok(GS(s).news.some((n) => /Huizong/.test(n)));
});

test('every war has its battle card; the chronicle stays in the period; the decks are real', () => {
  for (const w of SONG_WARS) assert.ok(SHIFT_CARDS.some((c) => c.id === `sg_named.${w.card}`), w.id);
  for (const c of SONG_CHRONICLE) assert.ok(c.y >= 1100 && c.y <= 1400, c.id);
  assert.ok(SHIFT_CARDS.filter((c) => c.deck === 'sg_exam').length >= 6);
  assert.ok(ACHIEVEMENTS.filter((a) => a.cat === 'Song').length >= 9);
  assert.ok(examYear(1103) && examYear(1142) && !examYear(1127) && !examYear(1290) && examYear(1315));
});

test('who may do what: the examinations, the army and the monasteries', () => {
  const w = newSongGame({ seed: 2, cls: 'gentry', start: 'adult', gender: 'female' });
  const wa = songActions(w, player(w));
  assert.match(wa.find((a) => a.id === 'g_exam')!.locked ?? '', /Women could not sit/);
  assert.match(wa.find((a) => a.id === 'g_army')!.locked ?? '', /Women did not serve/);
  assert.equal(wa.find((a) => a.id === 'g_yin'), undefined, 'protection was for sons');
  const j = newSongGame({ seed: 3, cls: 'merchant', start: 'adult', gender: 'male', faith: 'jewish' });
  songAct(j, player(j), 'g_quit');
  assert.match(songActions(j, player(j)).find((a) => a.id === 'g_cloister')!.locked ?? '', /Buddhists and Daoists/);
  const sd = newSongGame({ seed: 4, cls: 'soldier', start: 'adult', gender: 'male' });
  assert.equal(GS(sd).career?.track, 'army');
  const g = newSongGame({ seed: 5, cls: 'gentry', start: 'adult', gender: 'male' });
  assert.equal(songAct(g, player(g), 'g_yin').includes('registrar'), true);
  assert.equal(careerRank(GS(g))?.id, 'registrar');
  assert.ok(GS(g).career?.protected);
});

test('the examinations: three-yearly, played as cards, and a jinshi becomes an official', () => {
  let passed = false;
  for (let seed = 10; seed < 60 && !passed; seed++) {
    const s = newSongGame({ seed, cls: 'gentry', start: 'adult', gender: 'male' });
    applyPreset(s, 'Immortal Life');
    const p = player(s);
    p.stats.smarts = 90; GS(s).study = 20;
    assert.match(songActions(s, p).find((a) => a.id === 'g_exam')!.locked ?? '', /next examinations are in AD 1103/);
    assert.equal(nextExam(s), 1103);
    while (s.year < 1103) songYear(s);
    for (let i = 0; i < 6 && GS(s).exam < 2 && s.year < 1125; i++) {
      assert.equal(songAct(s, p, 'g_exam'), 'KEJU');
      assert.ok(shiftView(s, p)?.card, 'the examination opens on a real card');
      play(s);
      for (let k = 0; k < 3; k++) songYear(s);
    }
    passed = GS(s).exam === 2;
    if (passed) { assert.equal(p.flags.sgJinshi, 1); assert.equal(GS(s).career?.track, 'civil'); assert.ok(!GS(s).career?.protected); }
  }
  assert.ok(passed);
});

test('a monastery: the certificate, and vows', () => {
  const s = newSongGame({ seed: 6, cls: 'merchant', start: 'adult', gender: 'female', faith: 'daoist' });
  const p = player(s);
  songAct(s, p, 'g_quit');
  p.cash = STR(CERTIFICATE_PRICE + 10);
  songAct(s, p, 'g_cloister');
  assert.equal(GS(s).career?.track, 'cloister');
  assert.equal(p.cash, STR(10));
  assert.equal(songActions(s, p).find((a) => a.id === 'g_marry'), undefined, 'no matchmaker for a priestess');
  GS(s).standing = 30; p.stats.smarts = 80;
  for (let i = 0; i < 20 && careerRank(GS(s))?.id === 'novice'; i++) { songAct(s, p, 'g_promote'); songYear(s); }
  assert.equal(songView(s).career, 'Daoist priestess');
});

test('1127: Kaifeng falls and the family flees south to Hangzhou; later, Caishi', () => {
  const s = newSongGame({ seed: 7, cls: 'soldier', start: 'adult', gender: 'male' });
  applyPreset(s, 'Immortal Life');
  const p = player(s);
  p.cash = STR(1000);
  while (s.year < 1128) songYear(s);
  for (const id of ['huizong', 'fangla', 'yanjing', 'siege1', 'jingkang']) assert.ok(GS(s).seen.includes(id), id);
  assert.ok(GS(s).fled);
  assert.equal(p.flags.sgFled, 1);
  assert.equal(p.city, 'Lin’an');
  assert.match(songView(s).capital, /Lin’an/);
  assert.match(songActions(s, p).find((a) => a.id === 'g_stroll')!.label, /West Lake/);
  while (s.year < 1161) songYear(s);
  assert.equal(warFor(s)?.id, 'caishi');
  if (GS(s).career?.track !== 'army') songAct(s, p, 'g_army');
  assert.equal(songAct(s, p, 'g_campaign'), 'ZHANYI');
  assert.ok(shiftView(s, p)?.card);
  assert.match(play(s), /Back from the war/);
  assert.equal(p.flags.sgCaishi, 1);
});

test('1276: the Mongols take Lin’an; no examinations until 1315', () => {
  const s = newSongGame({ seed: 8, cls: 'farmer', start: 'born', gender: 'male' });
  applyPreset(s, 'Immortal Life');
  const p = player(s);
  s.year = 1275; GS(s).fled = true;
  songYear(s); songYear(s);
  assert.ok(GS(s).seen.includes('surrender'));
  assert.ok(songView(s).yuan);
  GS(s).study = 10;
  assert.match(songActions(s, p).find((a) => a.id === 'g_exam')!.locked ?? '', /abolished/);
});

test('eighty years run cleanly in every family and faith, and an heir carries on', () => {
  for (const cls of ['farmer', 'artisan', 'merchant', 'gentry', 'soldier'] as const) {
    for (const faith of ['buddhist', 'daoist', 'jewish'] as const) {
      const g = newSongGame({ seed: 9, cls, faith, start: 'adult', gender: 'male' });
      songAct(g, player(g), 'g_marry');
      for (let i = 0; i < 80 && player(g).alive; i++) {
        const me = player(g);
        const acts = songActions(g, me).filter((a) => !a.locked && !a.id.startsWith('g_trade') && a.id !== 'g_continue' && a.id !== 'g_leavecareer' && a.id !== 'g_quit' && a.id !== 'g_cloister');
        for (const a of acts.slice(0, 6)) { const r = songAct(g, me, a.id); if (r === 'ZHANYI' || r === 'KEJU') play(g); }
        songYear(g);
        assert.ok(Number.isFinite(player(g).cash), `${cls} ${faith} money`);
      }
      const heirs = eligibleHeirs(g);
      if (!player(g).alive && heirs.length) { continueAs(g, heirs[0]!.id); assert.equal(g.era, 'song'); assert.ok(player(g).alive); }
    }
  }
});
