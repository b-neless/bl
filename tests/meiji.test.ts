// Meiji Japan from 1868: yen and sen, the end of the samurai, the silk mills and
// the rickshaw and the wars played as cards, conscription, the tax vote, emigration.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newMjGame, MS, mjActions, mjAct, mjYear, careerRank, canVote } from '../src/engine/meiji/life.js';
import { shiftView, shiftChoose, finishShift } from '../src/engine/shifts.js';
import { player, ageOf, money, fullName } from '../src/engine/core.js';
import { applyPreset } from '../src/engine/cheats.js';
import { eligibleHeirs, continueAs } from '../src/engine/sim.js';
import { YEN, MJ_WARS, MJ_CHRONICLE, MJ_START, eraName } from '../src/content/meiji.js';
import { SHIFT_CARDS } from '../src/content/shifts.js';
import { ACHIEVEMENTS } from '../src/content/achievements.js';
import type { GameState } from '../src/engine/types.js';

const play = (s: GameState) => {
  const p = player(s);
  for (let i = 0; i < 8 && s.shift; i++) { const v = shiftView(s, p); if (!v || v.done || !v.card) break; shiftChoose(s, p, 0); }
  return s.shift ? finishShift(s, p) : '';
};
const lock = (s: GameState, id: string) => mjActions(s, player(s)).find((a) => a.id === id)?.locked ?? '';
const turn = (s: GameState, to: number) => { while (s.year < to && player(s).alive) { mjYear(s); s.pending = []; } };

test('a Meiji life begins in 1868, counted in yen and sen, family name first', () => {
  const s = newMjGame({ seed: 1, cls: 'shizoku', home: 'satsuma', start: 'youth', gender: 'male' });
  assert.equal(s.era, 'meiji');
  assert.equal(s.year, MJ_START);
  assert.equal(ageOf(s, player(s)), 16);
  assert.equal(MS(s).place, 'Kagoshima');
  assert.equal(MS(s).stipend, 80);
  assert.equal(money(s, YEN(1200)), '¥1,200');
  assert.equal(money(s, 350), '¥3.50');
  assert.equal(fullName(player(s)), `${player(s).last} ${player(s).first}`);
  assert.equal(eraName(1868), 'Meiji 1');
  assert.equal(eraName(1912), 'Taishō 1');
  assert.ok(MS(s).news.some((n) => /Toba/.test(n)));
});

test('every war has its battle cards; the chronicle stays in the period; the decks are real', () => {
  for (const w of MJ_WARS) assert.ok(SHIFT_CARDS.some((c) => c.id === `mj_named.${w.card}`), w.id);
  for (const id of ['aizu', 'shiroyama', 'alt']) assert.ok(SHIFT_CARDS.some((c) => c.id === `mj_named.${id}`), id);
  for (const c of MJ_CHRONICLE) assert.ok(c.y >= 1868 && c.y <= 1930, c.id);
  assert.ok(SHIFT_CARDS.filter((c) => c.deck === 'mj_mill').length >= 6);
  assert.ok(SHIFT_CARDS.filter((c) => c.deck === 'mj_rick').length >= 6);
  assert.ok(ACHIEVEMENTS.filter((a) => a.cat === 'Meiji').length >= 10);
});

test('the rules of the time: arms, topknots, the tax vote, women and the Diet', () => {
  const f = newMjGame({ seed: 2, cls: 'farmer', start: 'adult', gender: 'male' });
  assert.match(lock(f, 'm_army'), /only samurai/);
  assert.match(lock(f, 'm_zangiri'), /topknot is a priest/);
  f.year = 1871;
  assert.equal(lock(f, 'm_zangiri'), '');
  f.year = 1890;
  MS(f).land = 1; player(f).cash = 0;
  assert.match(canVote(f, player(f)) ?? '', /15 yen/);
  MS(f).land = 3;
  assert.equal(canVote(f, player(f)), undefined);
  MS(f).land = 0; f.year = 1925;
  assert.equal(canVote(f, player(f)), undefined, 'every man from 1925');
  const w = newMjGame({ seed: 3, cls: 'merchant', start: 'adult', gender: 'female' });
  w.year = 1890;
  assert.match(canVote(w, player(w)) ?? '', /political meeting/);
  assert.match(lock(w, 'm_office'), /No woman/);
  player(w).birthYear = 1870; player(w).stats.smarts = 80; player(w).cash = YEN(1000);
  assert.match(lock(w, 'm_university'), /women’s colleges/);
});

test('the samurai lose their stipends; the Christians of Urakami are exiled and come home', () => {
  const s = newMjGame({ seed: 4, cls: 'shizoku', home: 'tokyo', start: 'adult', gender: 'male' });
  applyPreset(s, 'Immortal Life');
  turn(s, 1877);
  assert.equal(MS(s).stipend, undefined);
  assert.ok(MS(s).bonds > 0);
  const c = newMjGame({ seed: 5, cls: 'farmer', faith: 'christian', start: 'adult', gender: 'female' });
  applyPreset(c, 'Immortal Life');
  assert.equal(MS(c).exile, true);
  turn(c, 1874);
  assert.equal(MS(c).exile, undefined);
  assert.equal(MS(c).place, 'Urakami');
});

test('the mill, the rickshaw and the wars, played as cards; the Academy; Hawaii', () => {
  const g = newMjGame({ seed: 6, cls: 'farmer', start: 'youth', gender: 'female' });
  const q = player(g);
  g.year = 1880;
  mjAct(g, q, 'm_quit');
  mjAct(g, q, 'm_trade:silk');
  assert.equal(mjAct(g, q, 'm_mill'), 'MILL');
  assert.ok(shiftView(g, q)?.card);
  play(g);
  const r = newMjGame({ seed: 7, cls: 'artisan', home: 'tokyo', start: 'adult', gender: 'male' });
  r.year = 1875;
  mjAct(r, player(r), 'm_quit');
  mjAct(r, player(r), 'm_trade:rickshaw');
  assert.equal(mjAct(r, player(r), 'm_rick'), 'RICKSHAW');
  play(r);
  const a = newMjGame({ seed: 8, cls: 'shizoku', home: 'aizu', start: 'youth', gender: 'male' });
  applyPreset(a, 'Immortal Life');
  assert.equal(mjAct(a, player(a), 'm_boshin'), 'HEITAI');
  play(a);
  assert.equal(player(a).flags.mjAizu, 1);
  const sg = newMjGame({ seed: 12, cls: 'shizoku', home: 'satsuma', start: 'youth', gender: 'male' });
  applyPreset(sg, 'Immortal Life');
  turn(sg, 1877);
  if (MS(sg).career?.track === 'army') { delete MS(sg).career; }
  assert.equal(mjAct(sg, player(sg), 'm_saigo'), 'HEITAI');
  play(sg);
  assert.equal(player(sg).flags.mjSaigo, 1);
  const o = newMjGame({ seed: 9, cls: 'shizoku', home: 'choshu', start: 'born', gender: 'male' });
  applyPreset(o, 'Immortal Life');
  const p = player(o);
  p.stats.smarts = 80;
  turn(o, 1885);
  if (o.meiji!.career) mjAct(o, p, 'm_leavecareer');
  turn(o, 1886);
  mjAct(o, p, 'm_academy');
  turn(o, 1890);
  assert.equal(careerRank(MS(o))?.id, 'lieutenant');
  turn(o, 1904);
  assert.equal(mjAct(o, p, 'm_campaign'), 'HEITAI');
  play(o);
  assert.equal(p.flags.mjPortArthur, 1);
  const h = newMjGame({ seed: 10, cls: 'farmer', start: 'adult', gender: 'male' });
  h.year = 1886;
  assert.equal(lock(h, 'm_hawaii'), '');
  mjAct(h, player(h), 'm_hawaii');
  assert.equal(MS(h).place, 'Hawaii');
  assert.match(lock(h, 'm_gohome'), /contract/);
});

test('sixty years run cleanly for every family, and an heir carries on', () => {
  for (const cls of ['daimyo', 'shizoku', 'merchant', 'artisan', 'farmer'] as const) {
    for (const home of ['tokyo', 'satsuma', 'shinshu'] as const) {
      const g = newMjGame({ seed: 11, cls, home, start: 'adult', gender: 'male' });
      mjAct(g, player(g), 'm_marry');
      for (let i = 0; i < 60 && player(g).alive; i++) {
        const me = player(g);
        const acts = mjActions(g, me).filter((a) => !a.locked && !a.id.startsWith('m_trade') && a.id !== 'm_continue' && a.id !== 'm_leavecareer' && a.id !== 'm_quit' && a.id !== 'm_sellland');
        for (const a of acts.slice(0, 7)) { const r = mjAct(g, me, a.id); if (r === 'MILL' || r === 'RICKSHAW' || r === 'HEITAI') play(g); }
        mjYear(g);
        g.pending = [];
        assert.ok(Number.isFinite(player(g).cash), `${cls} ${home} money`);
      }
      const heirs = eligibleHeirs(g);
      if (!player(g).alive && heirs.length) { continueAs(g, heirs[0]!.id); assert.equal(g.era, 'meiji'); assert.ok(player(g).alive); }
    }
  }
});
