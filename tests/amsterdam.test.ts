// Golden Age Amsterdam from 1620: guilders and stuivers, Company shares and tulips,
// the voyage to Batavia, the easel and the fleet played as cards, the guilds, the
// Reformed monopoly of office, and the women who went to sea in breeches.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newAmGame, AMS, amActions, amAct, amYear, careerRank, partPrice } from '../src/engine/amsterdam/life.js';
import { shiftView, shiftChoose, finishShift } from '../src/engine/shifts.js';
import { player, ageOf, money } from '../src/engine/core.js';
import { applyPreset } from '../src/engine/cheats.js';
import { eligibleHeirs, continueAs } from '../src/engine/sim.js';
import { GL, AM_WARS, AM_CHRONICLE, AM_START, JORDAAN, GRACHT, VLOOIENBURG, WATERLAND, vocPrice, tulipPrice } from '../src/content/amsterdam.js';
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
const lock = (s: GameState, id: string) => amActions(s, player(s)).find((a) => a.id === id)?.locked ?? '';
const has = (s: GameState, id: string) => amActions(s, player(s)).some((a) => a.id === id);
const at = (s: GameState, y: number, age = 25) => { s.year = y; player(s).birthYear = y - age; };
const ev = (id: string) => HIST_EVENTS.find((d) => d.id === id)!;

test('an Amsterdam life begins in 1620, counted in guilders and stuivers', () => {
  const s = newAmGame({ seed: 1, cls: 'jordaan', start: 'youth', gender: 'male' });
  assert.equal(s.era, 'amsterdam');
  assert.equal(s.year, AM_START);
  assert.equal(ageOf(s, player(s)), 16);
  assert.equal(AMS(s).place, JORDAAN);
  assert.equal(money(s, 6), '6 stuivers');
  assert.equal(money(s, 1), '1 stuiver');
  assert.equal(money(s, GL(3.5)), '3 guilders 10 stuivers');
  assert.equal(money(s, GL(1200)), '1,200 guilders');
  const r = newAmGame({ seed: 2, cls: 'regent', start: 'adult', gender: 'male' });
  assert.equal(AMS(r).place, GRACHT);
  assert.equal(AMS(r).shares, 4);
  assert.equal(AMS(r).literate, true);
  const j = newAmGame({ seed: 3, cls: 'sephardi', start: 'adult' });
  assert.equal(AMS(j).place, VLOOIENBURG);
  assert.equal(AMS(j).faith, 'jewish');
  const w = newAmGame({ seed: 4, cls: 'waterland', start: 'adult' });
  assert.equal(AMS(w).place, WATERLAND);
  assert.equal(AMS(w).faith, 'mennonite');
});

test('every naval battle has its card; the chronicle stays in the period; the decks are real', () => {
  for (const w of AM_WARS) assert.ok(SHIFT_CARDS.some((c) => c.id === `am_named.${w.card}`), w.id);
  assert.ok(SHIFT_CARDS.some((c) => c.id === 'am_named.alt'));
  for (const c of AM_CHRONICLE) assert.ok(c.y >= 1620 && c.y <= 1800, c.id);
  assert.ok(SHIFT_CARDS.filter((c) => c.deck === 'am_retour').length >= 6);
  assert.ok(SHIFT_CARDS.filter((c) => c.deck === 'am_schilder').length >= 6);
  assert.equal(ACHIEVEMENTS.filter((a) => a.cat === 'Amsterdam').length, 10);
  assert.ok(vocPrice(1720) > 1000 && vocPrice(1672) < vocPrice(1671) && vocPrice(1799) < 100);
  assert.ok(tulipPrice(1636) > 10 * tulipPrice(1637));
});

test('the Exchange: buying and selling Company shares, and the dividend', () => {
  const s = newAmGame({ seed: 5, cls: 'regent', start: 'adult', gender: 'male' });
  applyPreset(s, 'Immortal Life');
  const before = player(s).cash;
  const price = partPrice(s);
  assert.equal(amAct(s, player(s), 'am_buyshare').includes('ledger'), true);
  assert.equal(AMS(s).shares, 5);
  assert.ok(before - player(s).cash >= price);
  amAct(s, player(s), 'am_buyshare');
  assert.equal(player(s).flags.amShare, 1);
  amAct(s, player(s), 'am_sellshare');
  assert.equal(AMS(s).shares, 5);
  const cash = player(s).cash;
  amYear(s); s.pending = [];
  assert.ok(player(s).cash !== cash);
});

test('the tulips: buy on paper in 1634 and 1635, sell in 1636 — or be caught in 1637', () => {
  const s = newAmGame({ seed: 6, cls: 'craft', start: 'adult', gender: 'male' });
  applyPreset(s, 'Immortal Life');
  assert.equal(has(s, 'am_tulip'), false);
  at(s, 1634, 30);
  player(s).cash = GL(5000);
  for (let i = 0; i < 3; i++) amAct(s, player(s), 'am_tulip');
  assert.equal(AMS(s).bulbs, 3);
  s.year = 1635; s.yearUse = {};
  for (let i = 0; i < 3; i++) amAct(s, player(s), 'am_tulip');
  s.year = 1636; s.yearUse = {};
  amAct(s, player(s), 'am_selltulip');
  assert.equal(player(s).flags.amTulip, 1);
  assert.equal(AMS(s).bulbs, 0);
  const c = newAmGame({ seed: 7, cls: 'craft', start: 'adult', gender: 'male' });
  applyPreset(c, 'Immortal Life');
  at(c, 1636, 30);
  player(c).cash = GL(5000);
  amAct(c, player(c), 'am_tulip');
  amYear(c); c.pending = [];
  assert.equal(c.year, 1637);
  assert.ok(AMS(c).news.some((n) => /bulbs/.test(n)));
});

test('the rules: the guilds, office, the civic guard, the fleet and Mennonites', () => {
  const j = newAmGame({ seed: 8, cls: 'sephardi', start: 'adult', gender: 'male' });
  amAct(j, player(j), 'am_quit');
  assert.match(lock(j, 'am_trade:carpenter'), /guilds/);
  assert.equal(lock(j, 'am_trade:diamond').includes('guild'), false);
  assert.match(lock(j, 'am_klerk'), /Reformed/);
  AMS(j).standing = 50; player(j).cash = GL(500);
  assert.match(lock(j, 'am_schutter'), /Jews/);
  const m = newAmGame({ seed: 9, cls: 'waterland', start: 'adult', gender: 'male' });
  assert.match(lock(m, 'am_navy'), /Mennonites/);
  amAct(m, player(m), 'am_faith:reformed');
  assert.equal(lock(m, 'am_navy'), '');
  const w = newAmGame({ seed: 10, cls: 'jordaan', start: 'adult', gender: 'female' });
  assert.match(lock(w, 'am_navy'), /Women/);
  assert.match(lock(w, 'am_klerk'), /Women/);
  const n = newAmGame({ seed: 11, cls: 'craft', start: 'adult', gender: 'male' });
  at(n, 1665);
  amAct(n, player(n), 'am_navy');
  assert.match(lock(n, 'am_leavecareer'), /wartime/);
});

test('the voyage to Batavia, the easel and the fleet, played as cards', () => {
  const s = newAmGame({ seed: 12, cls: 'jordaan', start: 'adult', gender: 'male' });
  applyPreset(s, 'Immortal Life');
  amAct(s, player(s), 'am_quit');
  amAct(s, player(s), 'am_trade:sailor');
  for (let i = 0; i < 3; i++) { assert.equal(amAct(s, player(s), 'am_retour'), 'RETOUR'); play(s); s.yearUse = {}; }
  assert.equal(AMS(s).voyages, 3);
  assert.equal(player(s).flags.amIndies, 1);
  const pa = newAmGame({ seed: 13, cls: 'craft', start: 'adult', gender: 'female' });
  applyPreset(pa, 'Immortal Life');
  amAct(pa, player(pa), 'am_quit');
  player(pa).stats.smarts = 70;
  amAct(pa, player(pa), 'am_trade:painter');
  for (let i = 0; i < 12 && !AMS(pa).master; i++) { assert.equal(amAct(pa, player(pa), 'am_schilder'), 'SCHILDER'); play(pa); pa.yearUse = {}; }
  assert.equal(player(pa).flags.amMaster, 1);
  const k = newAmGame({ seed: 14, cls: 'regent', start: 'adult', gender: 'male' });
  applyPreset(k, 'Immortal Life');
  at(k, 1666);
  amAct(k, player(k), 'am_navy');
  assert.equal(careerRank(AMS(k))?.id, 'luitenant');
  assert.equal(amAct(k, player(k), 'am_campaign'), 'VLOOT');
  play(k);
  assert.equal(player(k).flags.amFourDays, 1);
  k.year = 1667; k.yearUse = {};
  assert.equal(amAct(k, player(k), 'am_campaign'), 'VLOOT');
  play(k);
  assert.equal(player(k).flags.amMedway, 1);
});

test('a woman in breeches', () => {
  let ok = false;
  for (let seed = 20; seed < 40 && !ok; seed++) {
    const s = newAmGame({ seed, cls: 'jordaan', start: 'adult', gender: 'female' });
    applyPreset(s, 'Immortal Life');
    amAct(s, player(s), 'am_quit');
    assert.equal(lock(s, 'am_breeches'), '');
    amAct(s, player(s), 'am_breeches');
    assert.equal(AMS(s).disguised, true);
    assert.match(lock(s, 'am_marry'), /passing/);
    amAct(s, player(s), 'am_retour'); play(s);
    if (player(s).flags.amBreeches) ok = true;
    else assert.equal(AMS(s).trade, undefined);
  }
  assert.ok(ok);
});

test('from lieutenant to rear-admiral, and from clerk to burgomaster', () => {
  const s = newAmGame({ seed: 15, cls: 'regent', start: 'adult', gender: 'male' });
  applyPreset(s, 'Immortal Life');
  amAct(s, player(s), 'am_navy');
  AMS(s).standing = 99; player(s).stats.smarts = 90;
  for (let i = 0; i < 60 && !player(s).flags.amFlag; i++) { AMS(s).career!.since = s.year - 10; amAct(s, player(s), 'am_promote'); s.yearUse = {}; }
  assert.equal(player(s).flags.amFlag, 1);
  const c = newAmGame({ seed: 16, cls: 'regent', start: 'adult', gender: 'male' });
  applyPreset(c, 'Immortal Life');
  amAct(c, player(c), 'am_quit');
  amAct(c, player(c), 'am_klerk');
  AMS(c).standing = 99; player(c).stats.smarts = 90;
  for (let i = 0; i < 60 && !player(c).flags.amBurgomaster; i++) { AMS(c).career!.since = c.year - 10; amAct(c, player(c), 'am_promote'); c.yearUse = {}; }
  assert.equal(player(c).flags.amBurgomaster, 1);
  const cr = newAmGame({ seed: 17, cls: 'craft', start: 'adult', gender: 'male' });
  amAct(cr, player(cr), 'am_quit');
  amAct(cr, player(cr), 'am_klerk');
  AMS(cr).standing = 99; AMS(cr).career!.since = 1600; player(cr).stats.smarts = 90; player(cr).cash = GL(100);
  assert.match(lock(cr, 'am_promote'), /vroedschap/);
});

test('the life events: the Night Watch, the cherem', () => {
  const s = newAmGame({ seed: 18, cls: 'craft', start: 'adult', gender: 'male' });
  at(s, 1642, 40);
  assert.equal(isEligible(s, ev('am_nightwatch')), false);
  AMS(s).standing = 30; player(s).cash = GL(500);
  amAct(s, player(s), 'am_schutter');
  assert.equal(AMS(s).schutter, true);
  assert.equal(isEligible(s, ev('am_nightwatch')), true);
  const j = newAmGame({ seed: 19, cls: 'sephardi', start: 'adult' });
  at(j, 1656, 30);
  assert.equal(isEligible(j, ev('am_cherem')), true);
});

test('sixty years run cleanly for every family, and an heir carries on', () => {
  for (const cls of ['jordaan', 'craft', 'regent', 'sephardi', 'waterland'] as const) {
    for (const gender of ['male', 'female'] as const) {
      const g = newAmGame({ seed: 21, cls, start: 'adult', gender });
      amAct(g, player(g), 'am_marry');
      for (let i = 0; i < 60 && player(g).alive; i++) {
        const me = player(g);
        const acts = amActions(g, me).filter((a) => !a.locked && !a.id.startsWith('am_trade') && !['am_continue', 'am_leavecareer', 'am_quit', 'am_breeches', 'am_sellshare', 'am_togracht'].includes(a.id) && !a.id.startsWith('am_to'));
        for (const a of acts.slice(0, 8)) { const r = amAct(g, me, a.id); if (r === 'RETOUR' || r === 'SCHILDER' || r === 'VLOOT') play(g); }
        amYear(g);
        g.pending = [];
        assert.ok(Number.isFinite(player(g).cash), `${cls} money`);
        assert.ok(AMS(g).shares >= 0 && AMS(g).bulbs >= 0, `${cls} holdings`);
      }
      const heirs = eligibleHeirs(g);
      if (!player(g).alive && heirs.length) { continueAs(g, heirs[0]!.id); assert.equal(g.era, 'amsterdam'); assert.ok(player(g).alive); }
    }
  }
});
