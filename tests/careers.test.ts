// The working world (0.24.0): every job's requirements make sense, pay rises up
// each ladder, jobs exist only in their own years — for you and for everyone else —
// and every job can be played as a shift.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, advanceYear } from '../src/engine/sim.js';
import { player } from '../src/engine/core.js';
import { listings, whyLocked } from '../src/engine/career.js';
import { TRACKS, TRACK_BY_ID, FAMILIES, trackExists } from '../src/content/careers.js';
import { MAJOR_BY_ID, TRADE_PROGRAMMES, DEGREE_LABEL } from '../src/content/education.js';
import { decksFor, SHIFT_CARDS } from '../src/content/shifts.js';

test('more than three hundred jobs and a thousand job titles, in the fifteen families', () => {
  assert.ok(TRACKS.length >= 330, `${TRACKS.length} tracks`);
  assert.ok(TRACKS.reduce((a, t) => a + t.levels.length, 0) >= 1000, 'a thousand distinct positions');
  assert.equal(new Set(TRACKS.map((t) => t.id)).size, TRACKS.length);
  for (const t of TRACKS) assert.ok(FAMILIES[t.family], `${t.id}: family ${t.family}`);
});

test('every requirement names real qualifications, and pay rises up every ladder', () => {
  const programmes = new Set(TRADE_PROGRAMMES.map((x) => x.id));
  for (const t of TRACKS) {
    for (const alt of t.req.split('|')) {
      const [kind, majors] = alt.split(':') as [string, string | undefined];
      assert.ok(kind === 'none' || DEGREE_LABEL[kind], `${t.id}: ${kind}`);
      for (const m of majors?.split(',') ?? []) {
        const ok = kind === 'vocational' || kind === 'associate' ? programmes.has(m) : !!MAJOR_BY_ID[m];
        assert.ok(ok, `${t.id}: ${kind}:${m}`);
      }
    }
    assert.ok(t.levels.length >= 1);
    for (let i = 1; i < t.levels.length; i++) assert.ok(t.levels[i]!.salary >= t.levels[i - 1]!.salary, `${t.id}: ${t.levels[i]!.title} pays less than the level below`);
    if (t.from !== undefined && t.until !== undefined) assert.ok(t.from < t.until, t.id);
  }
});

test('jobs exist only in their own years: no social media managers in 1965, no typing pools in 2020', () => {
  const old = newGame({ seed: 3, birthYear: 1940, startAge: 25 });
  assert.equal(old.year, 1965);
  const board1965 = listings(old, player(old)).map((l) => l.trackId);
  for (const id of ['socialmedia', 'mobiledev', 'cloud', 'datasci', 'drone', 'rideshare', 'webdev', 'evtech', 'blockchain']) assert.ok(!board1965.includes(id), `${id} in 1965`);
  for (const id of ['typist', 'switchboard', 'computerop', 'teacher', 'nurse']) assert.ok(board1965.includes(id), `${id} missing in 1965`);
  assert.match(whyLocked(old, player(old), TRACK_BY_ID.socialmedia!) ?? '', /Nobody does this job yet/);
  const now = newGame({ seed: 4, birthYear: 1995, startAge: 25 });
  const board2020 = listings(now, player(now)).map((l) => l.trackId);
  for (const id of ['typist', 'switchboard', 'computerop']) assert.ok(!board2020.includes(id), `${id} in 2020`);
  for (const id of ['socialmedia', 'mobiledev', 'cloud', 'rideshare', 'evtech']) assert.ok(board2020.includes(id), `${id} missing in 2020`);
  assert.match(whyLocked(now, player(now), TRACK_BY_ID.typist!) ?? '', /any more/);
});

test('nobody else has a job from the wrong decade either', () => {
  for (const [birth, age] of [[1925, 30], [1950, 30], [1990, 30]] as const) {
    const s = newGame({ seed: birth, birthYear: birth, startAge: age });
    for (let i = 0; i < 4; i++) { advanceYear(s); s.pending = []; }
    for (const o of Object.values(s.people)) {
      if (!o.job || !TRACK_BY_ID[o.job.trackId]) continue;
      const tr = TRACK_BY_ID[o.job.trackId]!;
      assert.ok(trackExists(tr, o.job.started) || trackExists(tr, s.year), `${o.first} is a ${tr.name} in ${s.year}`);
    }
  }
});

test('every job plays as a shift with real cards, and the new ones can be got', () => {
  const decks = new Set(SHIFT_CARDS.map((c) => c.deck));
  for (const t of TRACKS) for (const d of decksFor(t.id, t.family)) assert.ok(decks.has(d), `${t.id}: deck ${d}`);
  const s = newGame({ seed: 8, birthYear: 1995, startAge: 25 });
  const p = player(s);
  p.edu.degrees = [{ kind: 'secondary', school: 'School', year: 2013, gpa: 300, honors: false }];
  p.job = undefined;
  p.stats.smarts = 60; p.ext.fitness = 70; p.stats.looks = 60;
  for (const id of ['receptionist', 'handyman', 'butcher', 'forklift', 'nanny', 'coastguard', 'customs', 'payroll', 'admin', 'sysadmin']) {
    assert.equal(whyLocked(s, p, TRACK_BY_ID[id]!), undefined, id);
  }
  assert.match(whyLocked(s, p, TRACK_BY_ID.anaesthetist!) ?? '', /Requires/);
});
