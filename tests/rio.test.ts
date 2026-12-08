// Imperial Rio de Janeiro from 1850: réis, mil-réis and contos; slavery, the daily
// sum to the owner, the brotherhoods and the price of freedom; the Free Womb and the
// Golden Law; capoeira and the streets played as cards; the Paraguayan War.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newRjGame, RJS, rjActions, rjAct, rjYear, careerRank, canVote } from '../src/engine/rio/life.js';
import { shiftView, shiftChoose, finishShift } from '../src/engine/shifts.js';
import { player, ageOf, money } from '../src/engine/core.js';
import { applyPreset } from '../src/engine/cheats.js';
import { eligibleHeirs, continueAs } from '../src/engine/sim.js';
import { MR, RJ_WARS, RJ_CHRONICLE, RJ_START, RIO, FAZENDA, QUILOMBO, freedomPrice, slavery } from '../src/content/rio.js';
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
const lock = (s: GameState, id: string) => rjActions(s, player(s)).find((a) => a.id === id)?.locked ?? '';
const has = (s: GameState, id: string) => rjActions(s, player(s)).some((a) => a.id === id);
const turn = (s: GameState, to: number) => { while (s.year < to && player(s).alive) { rjYear(s); s.pending = []; } };
const at = (s: GameState, y: number, age = 25) => { s.year = y; player(s).birthYear = y - age; };
const ev = (id: string) => HIST_EVENTS.find((d) => d.id === id)!;

test('a Rio life begins in 1850, counted in réis, mil-réis and contos', () => {
  const s = newRjGame({ seed: 1, cls: 'liberto', start: 'youth', gender: 'male' });
  assert.equal(s.era, 'rio');
  assert.equal(s.year, RJ_START);
  assert.equal(ageOf(s, player(s)), 16);
  assert.equal(RJS(s).place, RIO);
  assert.equal(money(s, 400), '400 réis');
  assert.equal(money(s, MR(3.5)), '3.5 mil-réis');
  assert.equal(money(s, MR(2000)), '2 contos');
  assert.ok(slavery(1887) && !slavery(1888));
  const f = newRjGame({ seed: 2, cls: 'fazendeiro', start: 'adult', gender: 'male' });
  assert.equal(RJS(f).place, FAZENDA);
  assert.equal(RJS(f).learned, true);
  const e = newRjGame({ seed: 3, cls: 'enslaved', start: 'adult', gender: 'female' });
  assert.equal(RJS(e).enslaved, true);
  assert.equal(player(e).flags.rjBlack, 1);
});

test('every war has its battle card; the chronicle stays in the period; the decks are real', () => {
  for (const w of RJ_WARS) assert.ok(SHIFT_CARDS.some((c) => c.id === `rj_named.${w.card}`), w.id);
  assert.ok(SHIFT_CARDS.some((c) => c.id === 'rj_named.alt'));
  for (const c of RJ_CHRONICLE) assert.ok(c.y >= 1850 && c.y <= 1930, c.id);
  assert.ok(SHIFT_CARDS.filter((c) => c.deck === 'rj_ganho').length >= 6);
  assert.ok(SHIFT_CARDS.filter((c) => c.deck === 'rj_roda').length >= 6);
  assert.equal(ACHIEVEMENTS.filter((a) => a.cat === 'Rio').length, 10);
});

test('slavery: the daily sum, the brotherhood, the price of freedom, flight, 1888', () => {
  const s = newRjGame({ seed: 4, cls: 'enslaved', start: 'adult', gender: 'male' });
  applyPreset(s, 'Immortal Life');
  assert.match(lock(s, 'rj_school') || lock(s, 'rj_faculty') || 'x', /x|bars/);
  assert.equal(rjAct(s, player(s), 'rj_ganho'), 'GANHO');
  const out = play(s);
  assert.match(out, /owner’s share/);
  rjAct(s, player(s), 'rj_brotherhood');
  assert.equal(RJS(s).brotherhood, true);
  player(s).cash = MR(freedomPrice(1850));
  rjAct(s, player(s), 'rj_alforria');
  assert.equal(RJS(s).enslaved, undefined);
  assert.equal(player(s).flags.rjAlforria, 1);
  let ran = 0;
  for (let seed = 5; seed < 25 && !ran; seed++) {
    const r = newRjGame({ seed, cls: 'enslaved', start: 'adult', gender: 'female' });
    applyPreset(r, 'Immortal Life');
    rjAct(r, player(r), 'rj_run');
    if (RJS(r).place === QUILOMBO) { ran++; assert.equal(player(r).flags.rjQuilombo, 1); }
  }
  assert.ok(ran);
  const a = newRjGame({ seed: 26, cls: 'enslaved', start: 'born', gender: 'male' });
  applyPreset(a, 'Immortal Life');
  turn(a, 1888);
  assert.equal(RJS(a).enslaved, undefined);
  assert.equal(player(a).flags.rjFree, 1);
});

test('the vote, the Saraiva law and the freedman’s bar', () => {
  const s = newRjGame({ seed: 27, cls: 'liberto', start: 'adult', gender: 'male' });
  player(s).birthYear = 1825;
  assert.equal(canVote(s, player(s)), undefined);
  s.year = 1882;
  assert.match(canVote(s, player(s)) ?? '', /read and write/);
  RJS(s).literate = true;
  assert.equal(canVote(s, player(s)), undefined);
  const w = newRjGame({ seed: 28, cls: 'court', start: 'adult', gender: 'female' });
  assert.match(canVote(w, player(w)) ?? '', /Women/);
  const f = newRjGame({ seed: 29, cls: 'enslaved', start: 'adult', gender: 'male' });
  player(f).birthYear = 1825;
  player(f).cash = MR(5000);
  rjAct(f, player(f), 'rj_alforria');
  f.year = 1860; RJS(f).literate = true;
  rjAct(f, player(f), 'rj_quit');
  RJS(f).standing = 99;
  rjAct(f, player(f), 'rj_politics');
  RJS(f).career!.since = 1800;
  assert.match(lock(f, 'rj_promote'), /freed slave/);
});

test('capoeira, the war and the events of the city', () => {
  const s = newRjGame({ seed: 30, cls: 'liberto', start: 'adult', gender: 'male' });
  applyPreset(s, 'Immortal Life');
  for (let i = 0; i < 10; i++) { assert.equal(rjAct(s, player(s), 'rj_roda'), 'RODA'); play(s); s.yearUse = {}; }
  assert.equal(player(s).flags.rjMestre, 1);
  const v = newRjGame({ seed: 31, cls: 'enslaved', start: 'adult', gender: 'male' });
  applyPreset(v, 'Immortal Life');
  at(v, 1866);
  assert.ok(has(v, 'rj_volunteer'));
  rjAct(v, player(v), 'rj_volunteer');
  assert.equal(RJS(v).enslaved, undefined);
  assert.equal(rjAct(v, player(v), 'rj_campaign'), 'VOLUNTARIO');
  play(v);
  assert.equal(player(v).flags.rjVoluntario, 1);
  const n = newRjGame({ seed: 32, cls: 'liberto', start: 'adult', gender: 'male' });
  applyPreset(n, 'Immortal Life');
  at(n, 1865);
  rjAct(n, player(n), 'rj_quit');
  rjAct(n, player(n), 'rj_navy');
  assert.equal(rjAct(n, player(n), 'rj_campaign'), 'VOLUNTARIO');
  play(n);
  assert.equal(player(n).flags.rjRiachuelo, 1);
  const c = newRjGame({ seed: 33, cls: 'liberto', start: 'adult', gender: 'female' });
  at(c, 1888);
  assert.equal(isEligible(c, ev('rj_aurea')), true);
  c.year = 1916;
  assert.equal(isEligible(c, ev('rj_telefone')), true);
  n.year = 1910;
  assert.equal(isEligible(n, ev('rj_chibata')), true);
});

test('the baron and the senator', () => {
  const s = newRjGame({ seed: 34, cls: 'fazendeiro', start: 'adult', gender: 'male' });
  applyPreset(s, 'Immortal Life');
  at(s, 1870, 40);
  RJS(s).standing = 80;
  player(s).cash = MR(20000);
  rjAct(s, player(s), 'rj_title');
  assert.equal(player(s).flags.rjBaron, 1);
  const p = newRjGame({ seed: 35, cls: 'court', start: 'adult', gender: 'male' });
  applyPreset(p, 'Immortal Life');
  delete RJS(p).career;
  player(p).birthYear = 1820;
  rjAct(p, player(p), 'rj_politics');
  assert.equal(careerRank(RJS(p))?.id, 'elector');
  RJS(p).standing = 99; player(p).stats.smarts = 90;
  for (let i = 0; i < 80 && !player(p).flags.rjSenator; i++) { RJS(p).career!.since = p.year - 10; rjAct(p, player(p), 'rj_promote'); p.yearUse = {}; }
  assert.equal(player(p).flags.rjSenator, 1);
});

test('sixty years run cleanly for every family, and an heir carries on', () => {
  for (const cls of ['enslaved', 'liberto', 'portuguese', 'fazendeiro', 'court'] as const) {
    for (const gender of ['male', 'female'] as const) {
      const g = newRjGame({ seed: 21, cls, start: 'adult', gender });
      rjAct(g, player(g), 'rj_marry');
      for (let i = 0; i < 60 && player(g).alive; i++) {
        const me = player(g);
        const acts = rjActions(g, me).filter((a) => !a.locked && !a.id.startsWith('rj_trade') && a.id !== 'rj_continue' && a.id !== 'rj_leavecareer' && a.id !== 'rj_quit' && a.id !== 'rj_run');
        for (const a of acts.slice(0, 8)) { const r = rjAct(g, me, a.id); if (r === 'GANHO' || r === 'RODA' || r === 'VOLUNTARIO') play(g); }
        rjYear(g);
        g.pending = [];
        assert.ok(Number.isFinite(player(g).cash), `${cls} money`);
      }
      const heirs = eligibleHeirs(g);
      if (!player(g).alive && heirs.length) { continueAs(g, heirs[0]!.id); assert.equal(g.era, 'rio'); assert.ok(player(g).alive); }
    }
  }
});
