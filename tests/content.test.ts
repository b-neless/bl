// Content settings: every switch really removes its content, and the presets
// bundle them. A Family life played for decades never meets what was switched off.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, advanceYear } from '../src/engine/sim.js';
import { player, price } from '../src/engine/core.js';
import { autoResolve } from '../src/engine/events.js';
import { RATINGS, prefsOf, applyPrefs, ratingOf, deckCards, GRAPHIC_CARDS, type Rating } from '../src/engine/content.js';
import { SHIFT_CARDS } from '../src/content/shifts.js';
import { ACTIVITY_BY_ID, activityLock, runActivity } from '../src/engine/activities.js';
import { useHabit, habitsYearTick } from '../src/engine/habits.js';
import { dayOptions } from '../src/engine/day.js';
import { textOptions } from '../src/engine/phone.js';
import { relate } from '../src/engine/core.js';
import { makeNPC } from '../src/engine/people.js';
import { playYear } from './autoplayer.js';
import { checkInvariants } from './invariants.js';

function life(seed: number, rating?: Rating, age = 25) {
  const s = newGame({ seed, startAge: age, country: 'gb' });
  autoResolve(s, true);
  if (rating) applyPrefs(s.opts, RATINGS[rating].prefs);
  const p = player(s);
  if (p.home.kind === 'prison') p.home = { kind: 'rent', rent: 0, label: 'Flat' };
  p.cash += price(s, 'gb', 50_000);
  return { s, p };
}

test('presets round-trip, and an untouched life is Mature', () => {
  for (const k of Object.keys(RATINGS) as Rating[]) {
    const { s } = life(1);
    applyPrefs(s.opts, RATINGS[k].prefs);
    assert.equal(ratingOf(prefsOf(s.opts)), k);
  }
  const { s } = life(2);
  assert.equal(ratingOf(prefsOf(s.opts)), 'mature');
  applyPrefs(s.opts, { affairs: false });
  assert.equal(ratingOf(prefsOf(s.opts)), 'custom');
});

test('alcohol, smoking and drugs switched off', () => {
  const { s, p } = life(3, 'teen');
  assert.match(activityLock(s, p, ACTIVITY_BY_ID.v_drink!) ?? '', /content settings/);
  assert.match(activityLock(s, p, ACTIVITY_BY_ID.v_smoke!) ?? '', /content settings/);
  useHabit(s, p, 'alcohol', 5);
  assert.equal(p.habits?.alcohol, undefined, 'no habit forms');
  // an old habit stops costing money and craving
  applyPrefs(s.opts, { substances: true });
  for (let i = 0; i < 12; i++) useHabit(s, p, 'alcohol', 2, true);
  applyPrefs(s.opts, { substances: false });
  const cash = p.cash;
  habitsYearTick(s, p);
  assert.equal(p.cash, cash);
  // an evening with friends is coffee, not the pub
  const pub = dayOptions(s, p).find((o) => o.id === 'pub');
  if (pub) assert.match(pub.label, /Coffee/);
});

test('graphic violence switched off: the bloodiest cards are left out, but no deck is emptied', () => {
  assert.ok(GRAPHIC_CARDS.size >= 8, `${GRAPHIC_CARDS.size} graphic cards found`);
  const { s } = life(4, 'family');
  const decks = [...new Set(SHIFT_CARDS.map((c) => c.deck))];
  for (const d of decks) {
    const cards = deckCards(s, d);
    assert.ok(cards.length > 0, `${d} still has cards`);
    if (SHIFT_CARDS.filter((c) => c.deck === d).some((c) => !GRAPHIC_CARDS.has(c.id))) assert.ok(cards.every((c) => !GRAPHIC_CARDS.has(c.id)), `${d} has no graphic cards`);
  }
  applyPrefs(s.opts, { violence: 'full' });
  assert.ok(decks.some((d) => deckCards(s, d).some((c) => GRAPHIC_CARDS.has(c.id))));
});

test('affairs switched off: no flirting behind your partner’s back', () => {
  const { s, p } = life(5, undefined, 30);
  const partner = makeNPC(s, { minAge: 28, maxAge: 32, country: 'gb' });
  relate(s, p, partner, 'partner', 'partner', 80, 80);
  const other = makeNPC(s, { minAge: 28, maxAge: 32, country: 'gb' });
  relate(s, p, other, 'friend', 'friend', 70, 70);
  const flirt = () => textOptions(s, p, other).find((a) => a.id === 'flirt');
  assert.equal(flirt()?.locked, undefined);
  applyPrefs(s.opts, { affairs: false });
  assert.match(flirt()?.locked ?? '', /content settings/);
});

test('a Family life played for decades never meets what was switched off', () => {
  const { s, p } = life(6, 'family', 0);
  for (let y = 0; y < 70 && p.alive; y++) {
    playYear(s, 6000 + y);
    if (!p.alive) break;
    advanceYear(s);
    const errs = checkInvariants(s);
    if (errs.length) assert.fail(errs.join('; '));
  }
  for (const k of ['alcohol', 'nicotine', 'cannabis', 'stimulants'] as const) assert.ok(!p.habits?.[k] || p.habits[k]!.dep === 0, `no ${k} habit`);
  assert.equal(s.cooldowns.affair_suspicion, undefined, 'no affair storyline');
  assert.equal(s.cooldowns.bully, undefined, 'no bullying event');
  assert.equal(p.justice.record.filter((r) => /Possession/.test(r.crime)).length, 0);
  assert.equal(s.ledger.filter((l) => /Gambling|Lottery|casino|roulette|blackjack/i.test(`${l.cat} ${l.d}`)).length, 0, 'no gambling');
  // one more check through the activity runner itself
  assert.match(runActivity(s, p, 'v_party').text, /content settings|too young|Not/i);
});
