// Roman Life: Imperial Rome from AD 54, a year at a time.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newRomanGame, RS, romeActions, romeAct, romeYear, warFor, yearLabel, romeView } from '../src/engine/rome/life.js';
import { shiftView, shiftChoose, finishShift } from '../src/engine/shifts.js';
import { player, ageOf, money, fullName } from '../src/engine/core.js';
import { applyPreset } from '../src/engine/cheats.js';
import { eligibleHeirs, continueAs } from '../src/engine/sim.js';
import { HS, ROME_WARS, ROME_CHRONICLE } from '../src/content/rome.js';
import { SHIFT_CARDS } from '../src/content/shifts.js';
import type { GameState } from '../src/engine/types.js';

const play = (s: GameState, pick: (n: number) => number) => {
  const p = player(s);
  for (let i = 0; i < 8 && s.shift; i++) { const v = shiftView(s, p); if (!v || v.done || !v.card) break; shiftChoose(s, p, pick(v.choices.length)); }
  return s.shift ? finishShift(s, p) : '';
};

test('a Roman life begins in AD 54 with a family, a patron, a home and Roman names', () => {
  const s = newRomanGame({ seed: 1, cls: 'plebs', start: 'youth', gender: 'female' });
  const p = player(s);
  assert.equal(s.era, 'roman');
  assert.equal(yearLabel(s.year), 'AD 54');
  assert.equal(ageOf(s, p), 16);
  assert.equal(p.gender, 'female');
  assert.match(p.first, /a$/, 'a Roman woman takes the feminine of the family name');
  assert.ok(RS(s).patron && s.people[RS(s).patron!]);
  assert.equal(RS(s).home, 'garret');
  assert.match(money(s, HS(1250)), /1,250 HS/);
  assert.ok(RS(s).news.length > 0, 'the news of the year: Nero');
});

test('every war has its decisive card and every chronicle year is in range', () => {
  for (const w of ROME_WARS) assert.ok(SHIFT_CARDS.some((c) => c.id === `leg_named.${w.card}`), w.id);
  for (const c of ROME_CHRONICLE) assert.ok(c.y >= 54 && c.y < 220, c.id);
});

test('a trade earns a living; rent and bread cost money; debts come from moneylenders', () => {
  const s = newRomanGame({ seed: 2, cls: 'plebs', start: 'adult', gender: 'male' });
  const p = player(s);
  assert.ok(RS(s).trade, 'starts with the family trade');
  const cash0 = p.cash;
  romeAct(s, p, 'r_work');
  romeYear(s);
  assert.equal(s.year, 55);
  assert.ok(p.cash !== cash0 || RS(s).debt > 0);
  // a garret in a tenement costs 350 HS, bread for one about 450
  romeAct(s, p, 'r_quit');
  p.cash = 0;
  romeYear(s);
  if (p.alive) assert.ok(RS(s).debt > 0, 'no trade and no money: the moneylender');
});

test('the grain dole, the patron’s salutatio and the city', () => {
  const s = newRomanGame({ seed: 3, cls: 'plebs', start: 'adult', gender: 'male' });
  const p = player(s);
  const ids = romeActions(s, p).map((a) => a.id);
  for (const id of ['r_dole', 'r_salutatio', 'r_baths', 'r_games', 'r_temple', 'r_marry', 'r_enlist']) assert.ok(ids.includes(id), id);
  romeAct(s, p, 'r_dole');
  assert.ok(RS(s).dole);
  romeAct(s, p, 'r_salutatio');
  assert.equal(romeActions(s, p).find((a) => a.id === 'r_salutatio')!.locked, 'Done for this year.');
  romeAct(s, p, 'r_marry');
  assert.ok(p.spouseId);
  assert.equal(romeActions(s, p).find((a) => a.id === 'r_enlist')!.locked, undefined);
});

test('the legions: enlist, campaign in a real war, pay, promotion and discharge', () => {
  const s = newRomanGame({ seed: 4, cls: 'plebs', start: 'adult', gender: 'male' });
  const p = player(s);
  applyPreset(s, 'Immortal Life');
  p.stats.health = 90;
  romeAct(s, p, 'r_enlist');
  const r = RS(s);
  assert.ok(r.legion);
  assert.equal(r.home, 'barracks');
  r.legion!.province = 'Britannia';
  s.year = 60;
  assert.equal(warFor(s, 'Britannia')?.id, 'boudica');
  assert.equal(romeAct(s, p, 'r_campaign'), 'LEGION');
  assert.equal(s.shift?.kind, 'legion');
  assert.ok(s.shift!.cards.includes('leg_named.boudica'));
  play(s, (n) => n - 1);
  assert.equal(s.shift, undefined);
  assert.equal(r.legion!.campaigns, 1);
  r.legion!.years = 24;
  const cash = p.cash;
  romeYear(s);
  assert.equal(r.legion, undefined, 'discharged after 25 years');
  assert.ok(r.veteran);
  assert.ok(p.cash > cash, 'the praemia');
});

test('the arena: a gladiator fights, wins, loses — and may be spared', () => {
  let wins = 0, losses = 0, deaths = 0;
  for (let seed = 10; seed < 40; seed++) {
    const s = newRomanGame({ seed, cls: 'plebs', start: 'adult', gender: 'male' });
    const p = player(s);
    p.stats.health = 90;
    romeAct(s, p, 'r_ludus:murmillo');
    assert.ok(RS(s).ludus);
    assert.equal(romeAct(s, p, 'r_fight'), 'ARENA');
    play(s, (n) => (seed % 2 ? 0 : n - 1));
    if (!p.alive) deaths++;
    else { wins += RS(s).ludus!.wins; losses += RS(s).ludus!.losses; }
  }
  assert.ok(wins > 0, 'someone won');
  assert.ok(wins + losses + deaths > 0);
  assert.ok(deaths < 15, `deaths ${deaths}`);
});

test('the senatorial career: offices in order, and the danger of the emperor', () => {
  const s = newRomanGame({ seed: 5, cls: 'senatorial', start: 'adult', gender: 'male' });
  const p = player(s);
  applyPreset(s, 'Immortal Life');
  const r = RS(s);
  r.favour = 90; r.dignitas = 90;
  p.cash = HS(5000000);
  const before = romeActions(s, p).find((a) => a.id.startsWith('r_office:'))!;
  assert.equal(before.id, 'r_office:vigintivir');
  let tries = 0;
  while (!r.offices.length && tries++ < 10) { romeAct(s, p, 'r_office:vigintivir'); if (!r.offices.length) romeYear(s); }
  assert.ok(r.offices.some((o) => o.id === 'vigintivir'));
  romeYear(s);
  const next = romeActions(s, p).find((a) => a.id.startsWith('r_office:'))!;
  assert.equal(next.id, 'r_office:quaestor');
  assert.match(next.locked ?? '', /minimum age/);
});

test('an heir continues the family; sixty years run cleanly', () => {
  const s = newRomanGame({ seed: 6, cls: 'libertine', start: 'adult', gender: 'male', history: 'historical' });
  const p = player(s);
  romeAct(s, p, 'r_marry');
  let guard = 0;
  while (p.alive && guard++ < 80) {
    for (const a of romeActions(s, p)) if (!a.locked && ['r_work', 'r_salutatio', 'r_baths', 'r_dole', 'r_games'].includes(a.id)) romeAct(s, p, a.id);
    romeYear(s);
  }
  assert.ok(!p.alive, 'everyone dies');
  assert.ok(s.death);
  const heirs = eligibleHeirs(s);
  if (heirs.length) {
    const msg = continueAs(s, heirs[0]!.id);
    assert.match(msg, /Now playing/);
    assert.equal(player(s).id, heirs[0]!.id);
    for (let i = 0; i < 5 && player(s).alive; i++) romeYear(s);
  }
  assert.ok(Number.isSafeInteger(player(s).cash));
  assert.ok(romeView(s).emperor.length > 0);
  void fullName;
});

test('immortal Romans see the fire of 64, the year of four emperors and Vesuvius', () => {
  const s = newRomanGame({ seed: 7, cls: 'plebs', start: 'adult', gender: 'male' });
  applyPreset(s, 'Immortal Life');
  while (s.year < 81) romeYear(s);
  const r = RS(s);
  for (const id of ['fire', 'fouremperors', 'vesuvius', 'games80']) assert.ok(r.seen.includes(id), id);
  assert.ok(player(s).alive);
});
