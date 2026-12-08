// The Classic Maya at Tikal from AD 682: cacao and cloaks, the Long Count and the
// katun endings, the milpa and the brush and the raids played as cards, captives,
// the noble monopoly of office, the droughts and the emptying of the city.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newMyGame, MYS, myActions, myAct, myYear, careerRank, warFor } from '../src/engine/maya/life.js';
import { shiftView, shiftChoose, finishShift } from '../src/engine/shifts.js';
import { player, ageOf, money } from '../src/engine/core.js';
import { applyPreset } from '../src/engine/cheats.js';
import { eligibleHeirs, continueAs } from '../src/engine/sim.js';
import { CB, MY_WARS, MY_CHRONICLE, MY_START, TIKAL, HAMLET, longCount, katunEnd } from '../src/content/maya.js';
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
const lock = (s: GameState, id: string) => myActions(s, player(s)).find((a) => a.id === id)?.locked ?? '';
const at = (s: GameState, y: number, age = 25) => { s.year = y; player(s).birthYear = y - age; };
const ev = (id: string) => HIST_EVENTS.find((d) => d.id === id)!;

test('a Maya life begins at Tikal in AD 682, counted in cacao and the Long Count', () => {
  const s = newMyGame({ seed: 1, cls: 'farmer', start: 'youth', gender: 'male' });
  assert.equal(s.era, 'maya');
  assert.equal(s.year, MY_START);
  assert.equal(ageOf(s, player(s)), 16);
  assert.equal(MYS(s).place, HAMLET);
  assert.equal(money(s, 30), '30 cacao beans');
  assert.equal(money(s, CB(3)), '3 cloaks');
  assert.match(longCount(682), /^9\.12\.10\./);
  assert.equal(katunEnd(692), '9.13.0.0.0');
  assert.equal(katunEnd(830), '10.0.0.0.0');
  assert.equal(katunEnd(869), '10.2.0.0.0');
  assert.equal(katunEnd(700), undefined);
  const n = newMyGame({ seed: 2, cls: 'ajaw', start: 'adult', gender: 'female' });
  assert.equal(MYS(n).place, TIKAL);
  assert.equal(MYS(n).literate, true);
});

test('every war has its battle card; the chronicle stays in the period; the decks are real', () => {
  for (const w of MY_WARS) assert.ok(SHIFT_CARDS.some((c) => c.id === `my_named.${w.card}`), w.id);
  assert.ok(SHIFT_CARDS.some((c) => c.id === 'my_named.alt'));
  for (const c of MY_CHRONICLE) assert.ok(c.y >= 682 && c.y <= 910, c.id);
  assert.ok(SHIFT_CARDS.filter((c) => c.deck === 'my_kol').length >= 6);
  assert.ok(SHIFT_CARDS.filter((c) => c.deck === 'my_tzib').length >= 6);
  assert.equal(ACHIEVEMENTS.filter((a) => a.cat === 'Maya').length, 10);
});

test('the rules: writing, office, women and war', () => {
  const f = newMyGame({ seed: 3, cls: 'farmer', start: 'born', gender: 'male' });
  applyPreset(f, 'Immortal Life');
  while (ageOf(f, player(f)) < 7) { myYear(f); f.pending = []; }
  assert.match(lock(f, 'my_glyphs'), /noble and the scribal/);
  const a = newMyGame({ seed: 4, cls: 'farmer', start: 'adult', gender: 'male' });
  assert.match(lock(a, 'my_court'), /noble and scribal/);
  myAct(a, player(a), 'my_war');
  MYS(a).career!.rank = 2; MYS(a).career!.since = 600; MYS(a).standing = 99; player(a).stats.smarts = 90;
  assert.match(lock(a, 'my_promote'), /noble lineages/);
  const w = newMyGame({ seed: 5, cls: 'ajaw', start: 'adult', gender: 'female' });
  assert.match(lock(w, 'my_war'), /Women/);
  assert.equal(lock(w, 'my_court'), '');
});

test('the milpa, the brush and the temple', () => {
  const s = newMyGame({ seed: 6, cls: 'farmer', start: 'adult', gender: 'male' });
  applyPreset(s, 'Immortal Life');
  for (let i = 0; i < 40 && !player(s).flags.myHarvests; i++) { if (myActions(s, player(s)).some((x) => x.id === 'my_kol' && !x.locked)) { assert.equal(myAct(s, player(s), 'my_kol'), 'KOL'); play(s); } MYS(s).trade!.skill = 100; myYear(s); s.pending = []; }
  assert.equal(player(s).flags.myHarvests, 1);
  at(s, 727, 40); s.yearUse = {};
  myAct(s, player(s), 'my_temple');
  assert.equal(player(s).flags.myTemple, 1);
  const p = newMyGame({ seed: 7, cls: 'tzib', start: 'adult', gender: 'female' });
  applyPreset(p, 'Immortal Life');
  myAct(p, player(p), 'my_quit');
  myAct(p, player(p), 'my_trade:scribe');
  for (let i = 0; i < 14 && !player(p).flags.myPainter; i++) { assert.equal(myAct(p, player(p), 'my_tzib'), 'TZIB'); play(p); p.yearUse = {}; }
  assert.equal(player(p).flags.myPainter, 1);
});

test('the wars: Calakmul, Naranjo, and captives', () => {
  const k = newMyGame({ seed: 8, cls: 'ajaw', start: 'adult', gender: 'male' });
  applyPreset(k, 'Immortal Life');
  at(k, 695);
  myAct(k, player(k), 'my_war');
  assert.equal(careerRank(MYS(k))?.id, 'yajawte');
  assert.match(lock(k, 'my_leavecareer'), /drums/);
  assert.equal(myAct(k, player(k), 'my_campaign'), 'BAAK');
  play(k);
  assert.equal(player(k).flags.myCalakmul, 1);
  k.year = 744; k.yearUse = {};
  assert.equal(myAct(k, player(k), 'my_campaign'), 'BAAK');
  play(k);
  assert.equal(player(k).flags.myNaranjo, 1);
  for (let i = 0; i < 40 && MYS(k).captives < 5; i++) { k.year = 744; k.yearUse = {}; myAct(k, player(k), 'my_campaign'); play(k); }
  assert.equal(player(k).flags.myFiveCaptives, 1);
  const r = newMyGame({ seed: 9, cls: 'farmer', start: 'adult', gender: 'male' });
  let raids = 0;
  for (let i = 0; i < 60; i++) { myYear(r); r.pending = []; if (!player(r).alive) break; if (warFor(r)) raids++; }
  assert.ok(raids > 0, 'small wars between the great ones');
});

test('from court scribe to lord of the fire, and from war captain to sajal', () => {
  const c = newMyGame({ seed: 10, cls: 'ajaw', start: 'adult', gender: 'male' });
  applyPreset(c, 'Immortal Life');
  myAct(c, player(c), 'my_court');
  MYS(c).standing = 99; player(c).stats.smarts = 90;
  for (let i = 0; i < 60 && !player(c).flags.myFire; i++) { MYS(c).career!.since = c.year - 10; myAct(c, player(c), 'my_promote'); c.yearUse = {}; }
  assert.equal(player(c).flags.myFire, 1);
  const w = newMyGame({ seed: 11, cls: 'ajaw', start: 'adult', gender: 'male' });
  applyPreset(w, 'Immortal Life');
  myAct(w, player(w), 'my_war');
  MYS(w).standing = 99; player(w).stats.smarts = 90;
  for (let i = 0; i < 60 && !player(w).flags.mySajal; i++) { MYS(w).career!.since = w.year - 10; myAct(w, player(w), 'my_promote'); w.yearUse = {}; }
  assert.equal(player(w).flags.mySajal, 1);
});

test('the katun endings, the drought years, and the last stela', () => {
  const s = newMyGame({ seed: 12, cls: 'artisan', start: 'adult', gender: 'male' });
  at(s, 692, 30);
  assert.equal(isEligible(s, ev('my_katun')), true);
  s.year = 693;
  assert.equal(isEligible(s, ev('my_katun')), false);
  const d = newMyGame({ seed: 13, cls: 'artisan', start: 'born', gender: 'female' });
  applyPreset(d, 'Immortal Life');
  at(d, 860, 20);
  let dry = 0;
  for (let i = 0; i < 12; i++) { myYear(d); d.pending = []; if (MYS(d).drought) dry++; }
  assert.equal(player(d).flags.myLast, 1);
  assert.ok(dry >= 1);
});

test('sixty years run cleanly for every family, and an heir carries on', () => {
  for (const cls of ['ajaw', 'tzib', 'ppolom', 'farmer', 'artisan'] as const) {
    for (const gender of ['male', 'female'] as const) {
      const g = newMyGame({ seed: 21, cls, start: 'adult', gender });
      myAct(g, player(g), 'my_marry');
      for (let i = 0; i < 60 && player(g).alive; i++) {
        const me = player(g);
        const acts = myActions(g, me).filter((a) => !a.locked && !a.id.startsWith('my_trade') && !['my_continue', 'my_leavecareer', 'my_quit'].includes(a.id) && !a.id.startsWith('my_to'));
        for (const a of acts.slice(0, 8)) { const r = myAct(g, me, a.id); if (r === 'KOL' || r === 'TZIB' || r === 'BAAK') play(g); }
        myYear(g);
        g.pending = [];
        assert.ok(Number.isFinite(player(g).cash), `${cls} money`);
      }
      const heirs = eligibleHeirs(g);
      if (!player(g).alive && heirs.length) { continueAs(g, heirs[0]!.id); assert.equal(g.era, 'maya'); assert.ok(player(g).alive); }
    }
  }
});
