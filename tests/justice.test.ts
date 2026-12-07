// Crime that follows you: investigations, trials in court, prison days, and being a victim.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, advanceYear } from '../src/engine/sim.js';
import { player, price } from '../src/engine/core.js';
import { autoResolve, resolveEvent } from '../src/engine/events.js';
import { CRIMES, trial, imprison } from '../src/engine/justice.js';
import { openInvestigation, investigationsYearTick, casesAgainst, crimesAgainst, coverTracks, reportCrime } from '../src/engine/investigations.js';
import { shiftView, shiftChoose, finishShift, startPrisonDay } from '../src/engine/shifts.js';
import { spawn, ownedBy } from '../src/engine/items.js';
import { homePlace } from '../src/engine/places.js';
import { checkInvariants } from './invariants.js';
import type { GameState, Person } from '../src/engine/types.js';

function adult(seed: number) {
  const s = newGame({ seed, startAge: 28, country: 'gb', opts: { mode: 'classic', difficulty: 'normal', gambling: true, crime: true } });
  autoResolve(s, true);
  const p = player(s);
  p.cash += price(s, p.country, 200_000);
  if (p.home.kind === 'prison') p.home = { kind: 'rent', rent: 0, label: 'Flat' };
  return { s, p };
}
const play = (s: GameState, p: Person, pick = 0) => { for (let i = 0; i < 8 && s.shift && s.shift.step < s.shift.cards.length; i++) shiftChoose(s, p, Math.min(pick, shiftView(s, p)!.choices.length - 1)); return finishShift(s, p); };

test('getting away with it opens a case that builds until you are charged — or it goes cold', () => {
  let charged = false, cold = false;
  for (let seed = 1; seed <= 30 && !(charged && cold); seed++) {
    const { s, p } = adult(seed);
    const inc = openInvestigation(s, p, CRIMES.findIndex((c) => c.id === 'burglary'));
    if (!inc) continue;
    for (let y = 0; y < 8 && inc.state === 'open'; y++) { s.year += 1; investigationsYearTick(s, p); }
    if (inc.state === 'solved') { charged = true; assert.ok(p.flags.pendingTrial); assert.ok((p.justice.case?.evidence ?? 0) >= 65); }
    if (inc.state === 'cold') cold = true;
  }
  assert.ok(charged, 'some cases end in charges');
  assert.ok(cold, 'some go cold');
});

test('covering your tracks can help — or backfire', () => {
  const { s, p } = adult(40);
  const inc = openInvestigation(s, p, CRIMES.findIndex((c) => c.id === 'fraud')) ?? openInvestigation(s, p, CRIMES.findIndex((c) => c.id === 'fraud'))!;
  if (!inc) return;
  inc.witnesses.push(...inc.witnesses);
  const e0 = inc.evidence;
  const r = coverTracks(s, p, inc.id, 'destroy');
  assert.ok(r.length > 10);
  assert.notEqual(inc.evidence === e0 && !/couldn’t/.test(r), true);
  assert.match(coverTracks(s, p, inc.id, 'destroy'), /already/);
});

test('a not-guilty plea goes to a real trial; evidence and your lawyer shape the verdict', () => {
  let acquitted = 0, convicted = 0;
  for (let seed = 50; seed < 80; seed++) {
    const { s, p } = adult(seed);
    p.flags.pendingTrial = CRIMES.findIndex((c) => c.id === 'burglary') + 1;
    p.justice.case = { crime: p.flags.pendingTrial - 1, evidence: seed % 2 ? 30 : 90 };
    const r = trial(s, p, seed % 2 ? 'elite' : 'public');
    assert.match(r, /trial begins/);
    assert.equal(s.shift?.kind, 'trial');
    assert.equal(s.shift!.cards.length, 6);
    const v = play(s, p, 0);
    if (/NOT GUILTY/.test(v)) acquitted++; else { convicted++; assert.ok(p.justice.record.length > 0); }
    for (const e of checkInvariants(s)) assert.fail(e);
  }
  assert.ok(acquitted > 0 && convicted > 0, `${acquitted} acquitted, ${convicted} convicted`);
});

test('pleading guilty is quicker and lighter; the court event still works headless', () => {
  const { s, p } = adult(90);
  p.flags.pendingTrial = CRIMES.findIndex((c) => c.id === 'shoplift') + 1;
  const r = trial(s, p, 'guilty');
  assert.match(r, /pleaded guilty/);
  assert.equal(s.shift, undefined);
  // an unplayed trial is settled when the year turns
  const g = adult(91);
  g.p.flags.pendingTrial = CRIMES.findIndex((c) => c.id === 'fraud') + 1;
  trial(g.s, g.p, 'lawyer');
  autoResolve(g.s, true); advanceYear(g.s);
  assert.equal(g.s.shift, undefined);
  void resolveEvent;
});

test('a day inside: respect, gangs, behaviour and extra years', () => {
  const { s, p } = adult(100);
  imprison(s, p, 'Burglary', 4);
  for (let d = 0; d < 6; d++) { assert.match(startPrisonDay(s, p), /day/i); play(s, p, d % 3); }
  const pr = p.justice.prison;
  if (pr) { assert.ok(pr.respect !== undefined); assert.match(startPrisonDay(s, p), /next year/); }
});

test('burglaries take real things you own, and reporting can bring them back', () => {
  let recovered = false, burgled = false;
  for (let seed = 110; seed < 200 && !recovered; seed++) {
    const { s, p } = adult(seed);
    const room = homePlace(s, p).rooms[0]!;
    for (let i = 0; i < 4; i++) spawn(s, 'laptop_pro', 1, p.id, `r:${room}`, { q: 70, cond: 100, force: true });
    const mine0 = ownedBy(s, p.id).length;
    for (let y = 0; y < 40 && !burgled; y++) { investigationsYearTick(s, p); burgled = crimesAgainst(s, p).some((x) => x.kind === 'burglary' && x.items.length); if (!burgled) s.year += 1; }
    if (!burgled) continue;
    const inc = crimesAgainst(s, p).find((x) => x.kind === 'burglary')!;
    assert.ok(ownedBy(s, p.id).length < mine0, 'the stolen things are no longer yours');
    reportCrime(s, p, inc.id);
    for (let y = 0; y < 4 && inc.state === 'open'; y++) { s.year += 1; investigationsYearTick(s, p); }
    if (inc.state === 'convicted') { recovered = true; assert.equal(ownedBy(s, p.id).length, mine0); }
    for (const e of checkInvariants(s)) assert.fail(e);
    burgled = false;
  }
  assert.ok(recovered, 'the police eventually caught a burglar and returned the goods');
  void casesAgainst;
});
