// Medieval Life: the king’s war, the realm’s news, the poll taxes and the rising, the reeve.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newMedievalGame, M, ext_, medAct, medActions, travelTo, sleep, skipDays } from '../src/engine/medieval/life.js';
import { war, campaignFor, startCampaign, roleFor, realmView } from '../src/engine/medieval/war.js';
import { shiftView, shiftChoose, finishShift } from '../src/engine/shifts.js';
import { player, ageOf } from '../src/engine/core.js';
import { dayStamp } from '../src/engine/items.js';
import { applyPreset } from '../src/engine/cheats.js';
import { CAMPAIGNS } from '../src/content/realm.js';
import { SHIFT_CARDS } from '../src/content/shifts.js';
import type { GameState } from '../src/engine/types.js';

const at = (s: GameState, year: number, doy: number) => { s.year = year; M(s).doy = doy; M(s).hour = 7; };
const owns = (s: GameState, def: string) => Object.values(s.world.items).filter((it) => it.owner === s.playerId && it.def === def).reduce((t, it) => t + it.qty, 0);

test('every historical campaign has its decisive card', () => {
  for (const c of CAMPAIGNS) assert.ok(SHIFT_CARDS.some((x) => x.id === `war_named.${c.card}`), c.id);
  for (const id of ['skirmish', 'pitched', 'mine']) assert.ok(SHIFT_CARDS.some((x) => x.id === `war_named.${id}`), id);
});

test('a summons can be answered: a campaign of situations, time away, wages, plunder and a record', () => {
  const s = newMedievalGame({ seed: 11, gender: 'male', start: 'young' });
  const p = player(s);
  at(s, 1346, 150);
  assert.equal(campaignFor(s)?.id, 'crecy');
  war(s).summons = { id: 'crecy', y: 1346, by: dayStamp(s) + 20 };
  const acts = medActions(s, p).map((a) => a.id);
  for (const id of ['w_answer', 'w_substitute', 'w_hide']) assert.ok(acts.includes(id), id);
  assert.equal(medAct(s, p, 'w_answer'), 'CAMPAIGN');
  assert.equal(s.shift?.kind, 'campaign');
  assert.ok(s.shift!.cards.includes('war_named.crecy'));
  assert.equal(s.shift!.cards.length, 5);
  // nothing else can be done while away
  assert.deepEqual(medActions(s, p).map((a) => a.id), ['w_continue']);
  const cash0 = p.cash; const day0 = dayStamp(s);
  p.stats.health = 100;
  // keeping your head down every time: you come home, whatever the family had to eat
  for (let i = 0; i < 8 && shiftView(s, p) && !shiftView(s, p)!.done; i++) shiftChoose(s, p, shiftView(s, p)!.choices.length - 1);
  const out = finishShift(s, p);
  assert.ok(out.length > 10);
  assert.equal(s.shift, undefined);
  assert.ok(p.alive, p.deathCause ?? '');
  assert.ok(dayStamp(s) - day0 >= 85, 'the days passed while away');
  assert.ok(p.cash > cash0, 'wages paid');
  assert.equal(owns(s, 'm_livery_badge'), 1);
  assert.equal(war(s).served.length, 1);
  assert.equal(war(s).served[0]!.id, 'crecy');
  assert.equal(p.flags.campaigns, 1);
});

test('paying a substitute or hiding clears the summons', () => {
  const s = newMedievalGame({ seed: 12, gender: 'male', start: 'married' });
  const p = player(s);
  at(s, 1346, 150);
  war(s).summons = { id: 'crecy', y: 1346, by: dayStamp(s) + 20 };
  p.cash = 2000;
  medAct(s, p, 'w_substitute');
  assert.equal(war(s).summons, undefined);
  assert.equal(p.cash, 2000 - 640);
  assert.equal(war(s).served[0]?.result, 'paid');
  // hiding: a fine, a forced march, or nothing — but always an answer
  for (let seed = 20; seed < 30; seed++) {
    const t = newMedievalGame({ seed, gender: 'male', start: 'married' });
    at(t, 1346, 150);
    war(t).summons = { id: 'crecy', y: 1346, by: dayStamp(t) + 20 };
    const r = medAct(t, player(t), 'w_hide');
    assert.equal(war(t).summons, undefined);
    assert.ok(r === 'CAMPAIGN' ? t.shift?.kind === 'campaign' && t.shift.camp!.how === 'forced' : r.length > 10, r);
  }
});

test('an unanswered summons is settled when the levy marches, even on routine', () => {
  const s = newMedievalGame({ seed: 13, gender: 'male', start: 'married' });
  const p = player(s);
  at(s, 1346, 150);
  war(s).summons = { id: 'crecy', y: 1346, by: dayStamp(s) + 2 };
  for (let i = 0; i < 4; i++) sleep(s);
  assert.equal(war(s).summons, undefined);
  // a forced march may now be under way; routine days play it out
  if (s.shift?.kind === 'campaign') { s.shift.camp!.days = 5; skipDays(s, 1); assert.equal(s.shift, undefined); }
  assert.ok(p.alive || p.deathCause);
});

test('captains recruit in Kingsford; women can follow the army as sutlers', () => {
  const s = newMedievalGame({ seed: 14, gender: 'female', start: 'married' });
  const p = player(s);
  at(s, 1346, 160);
  p.cash = 2000;
  const away = medActions(s, p).find((a) => a.id === 'w_enlist')!;
  assert.match(away.locked ?? '', /Kingsford/);
  travelTo(s, p, 'town');
  const here = medActions(s, p).find((a) => a.id === 'w_enlist')!;
  assert.match(here.label, /sutler/);
  assert.equal(here.locked, undefined);
  assert.equal(roleFor(s, p), 'sutler');
  medAct(s, p, 'w_enlist');
  assert.equal(s.shift?.camp?.role, 'sutler');
  assert.ok(s.shift!.cards.some((c) => c.startsWith('war_sutler.')));
  assert.ok(!s.shift!.cards.some((c) => c.startsWith('war_named.')));
});

test('Sunday archery at the butts makes an archer', () => {
  const s = newMedievalGame({ seed: 15, gender: 'male', start: 'married' });
  const p = player(s);
  assert.equal(roleFor(s, p), 'billman');
  let tries = 0;
  while ((p.skills.archery ?? 0) < 25 && tries++ < 400) {
    sleep(s);
    travelTo(s, p, 'green');
    const a = medActions(s, p).find((q) => q.id === 'w_butts');
    if (a && !a.locked) medAct(s, p, 'w_butts');
    p.stats.health = 90;
  }
  assert.ok((p.skills.archery ?? 0) >= 25, `archery ${p.skills.archery}`);
  assert.equal(roleFor(s, p), 'archer');
});

test('the realm’s news reaches the village: the poll tax, and the rising of 1381', () => {
  const s = newMedievalGame({ seed: 16, gender: 'male', start: 'married', history: 'historical' });
  const p = player(s);
  at(s, 1377, 59);
  const before = M(s).obligations.length;
  sleep(s);
  assert.ok(M(s).obligations.length > before, 'the poll tax is owed');
  assert.match(M(s).obligations.at(-1)!.label, /poll tax/);
  assert.ok(realmView(s).news.length >= 1);
  // the rising
  at(s, 1381, 151);
  M(s).obligations.push({ id: 'x', kind: 'fine', label: 'Old fine', due: dayStamp(s) + 5, amount: 40, done: 0, state: 'open' });
  sleep(s);
  assert.equal(war(s).rising, 'open');
  const acts = medActions(s, p).map((a) => a.id);
  assert.ok(acts.includes('w_rise_join') && acts.includes('w_rise_warn'));
  const lord0 = M(s).rep.lord;
  medAct(s, p, 'w_rise_join');
  assert.equal(war(s).rising, 'joined');
  assert.ok(!M(s).obligations.some((o) => o.label === 'Old fine'), 'the court rolls burned');
  assert.ok(M(s).rep.lord < lord0);
});

test('the reeve is excused week-work and rent, and is audited at Michaelmas', () => {
  const s = newMedievalGame({ seed: 17, gender: 'male', start: 'married', status: 'villein' });
  const p = player(s);
  at(s, 1342, 160);
  war(s).reeveOffer = dayStamp(s) + 5;
  medAct(s, p, 'w_reeve_yes');
  assert.ok(war(s).reeve);
  assert.equal(M(s).reeve, p.id);
  for (let i = 0; i < 20; i++) { sleep(s); p.stats.health = 90; }
  assert.equal(ext_(s).owed, 0, 'no week-work for the reeve');
  assert.ok(!M(s).obligations.some((o) => o.kind === 'rent' && o.label.includes('Midsummer 1342')), 'Midsummer rent remitted');
  travelTo(s, p, 'manor');
  M(s).hour = 7;
  const rounds = medActions(s, p).find((a) => a.id === 'w_rounds')!;
  assert.equal(rounds.locked, undefined);
  medAct(s, p, 'w_rounds');
  medAct(s, p, 'w_skim');
  assert.equal(war(s).reeve!.skim, 96);
  // jump to the end of the term
  war(s).reeve!.to = dayStamp(s) + 1;
  at(s, 1342, 270);
  sleep(s);
  assert.equal(war(s).reeve, undefined, 'the term ended at Michaelmas');
});

test('valour can win a knighthood, a manor and freedom', () => {
  let knighted = 0;
  for (let seed = 1; seed <= 30 && !knighted; seed++) {
    const s = newMedievalGame({ seed: 100 + seed, gender: 'male', start: 'married', status: 'villein' });
    const p = player(s);
    applyPreset(s, 'Immortal Life');
    at(s, 1346, 160);
    assert.equal(startCampaign(s, p, 'volunteer'), 'CAMPAIGN');
    s.shift!.camp!.days = 3;
    s.shift!.camp!.valour = 12;
    s.shift!.step = s.shift!.cards.length;
    finishShift(s, p);
    if (war(s).knight) {
      knighted++;
      assert.equal(M(s).status, 'free');
      assert.ok(medActions(s, p).every((a) => a.id !== 'weekwork' || a.locked));
      // rents at Michaelmas
      const cash = p.cash;
      at(s, 1346, 270);
      sleep(s);
      assert.ok(p.cash >= cash + war(s).knight!.rent - 400);
    }
  }
  assert.ok(knighted, 'someone was knighted in thirty tries');
});

test('Alternate History raises its own armies; ten historical years run cleanly', () => {
  const alt = newMedievalGame({ seed: 18, history: 'alternate', start: 'married' });
  applyPreset(alt, 'Immortal Life');
  let seen = 0;
  while (alt.year < 1352) { skipDays(alt, 60); if (campaignFor(alt)) seen++; }
  assert.ok(seen > 0, 'some campaign was raised in twelve years');
  const s = newMedievalGame({ seed: 19, history: 'historical', start: 'married', gender: 'male' });
  applyPreset(s, 'Immortal Life');
  while (s.year < 1350) skipDays(s, 60);
  const p = player(s);
  assert.ok(p.alive);
  assert.ok(war(s).seen.includes('crecy') && war(s).seen.includes('calais'));
  assert.ok(Number.isSafeInteger(p.cash));
  assert.ok(ageOf(s, p) > 20);
  for (const it of Object.values(s.world.items)) assert.ok(Number.isInteger(it.qty) && it.qty > 0);
});
