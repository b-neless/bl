// Conversation engine: memories, knowledge boundaries and promises.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, advanceYear } from '../src/engine/sim.js';
import { player, remember } from '../src/engine/core.js';
import { openTalk, talkTurn, talkOptions } from '../src/engine/talk.js';
import { addFact, knows } from '../src/engine/worldtick.js';
import { autoResolve } from '../src/engine/events.js';
import type { GameState, Person } from '../src/engine/types.js';

function friendOf(s: GameState): Person {
  const p = player(s);
  const id = Object.keys(p.rels).find((x) => s.people[x]?.alive && s.people[x]!.rels[p.id])!;
  return s.people[id]!;
}

test('conversations reference genuine shared memories', () => {
  const s = newGame({ seed: 501, startAge: 30 });
  const p = player(s);
  const o = friendOf(s);
  remember(s, o, p.id, 'drove me to hospital the night my waters broke', 14);
  const sess = openTalk(s, p, o.id);
  talkTurn(s, p, sess, 'reminisce');
  assert.ok(sess.lines.some((l) => l.who === 'me' && l.text.includes('drove me to hospital the night my waters broke')));
});

test('NPCs only know what they have discovered', () => {
  const s = newGame({ seed: 502, startAge: 30 });
  const p = player(s);
  const o = friendOf(s);
  const f = addFact(s, p.id, 'crime', 'got away with shoplifting', false, [], 8);
  assert.equal(knows(s, o, f), false);
  const sess = openTalk(s, p, o.id);
  assert.ok(!sess.lines.some((l) => /shoplifting/.test(l.text)), 'they cannot mention what they do not know');
  talkTurn(s, p, sess, 'confide');
  assert.equal(knows(s, o, f), true);
  // a stranger with no link to anyone who knows never finds out
  const stranger = Object.values(s.people).find((x) => x.id !== p.id && x.id !== o.id && !x.rels[o.id] && !x.rels[p.id]);
  if (stranger) { for (let i = 0; i < 5; i++) { autoResolve(s, true); advanceYear(s); } assert.equal(knows(s, stranger, f), false); }
});

test('public facts reach the people who know you; they raise it in conversation', () => {
  const s = newGame({ seed: 503, startAge: 30 });
  const p = player(s);
  const o = friendOf(s);
  addFact(s, p.id, 'crime', 'was arrested for vandalism', true, [], 9);
  const sess = openTalk(s, p, o.id);
  assert.ok(sess.lines[0]!.text.includes('were arrested for vandalism'));
});

test('broken promises are remembered and come up later', () => {
  const s = newGame({ seed: 504, startAge: 30 });
  const p = player(s);
  const o = friendOf(s);
  const sess = openTalk(s, p, o.id);
  talkTurn(s, p, sess, 'promise_visit');
  talkTurn(s, p, sess, 'end');
  const trust = o.rels[p.id]!.trust;
  for (let i = 0; i < 2; i++) { autoResolve(s, true); advanceYear(s); }
  if (!player(s).alive || !o.alive) return;
  const pl = s.world.pledges.find((x) => x.from === p.id && x.to === o.id)!;
  assert.equal(pl.state, 'broken');
  assert.ok(o.rels[p.id]!.trust < trust);
  assert.ok(o.rels[p.id]!.mem.some((m) => /broke their promise/.test(m.t)));
  const again = openTalk(s, p, o.id);
  assert.match(again.lines[0]!.text, /promise|promised/i);
  assert.ok(!talkOptions(s, p, again).find((x) => x.id === 'apologise')!.locked, 'you can apologise for it');
  talkTurn(s, p, again, 'apologise');
  assert.ok(again.lines.some((l) => l.who === 'me' && /breaking my promise/.test(l.text)));
});

test('flirting is never offered with family or children', () => {
  const s = newGame({ seed: 505, startAge: 30 });
  const p = player(s);
  const parent = p.parents.map((id) => s.people[id]).find((x) => x?.alive);
  if (parent) {
    const sess = openTalk(s, p, parent.id);
    assert.ok(talkOptions(s, p, sess).find((x) => x.id === 'flirt')!.locked);
  }
  const kid = newGame({ seed: 506, startAge: 10 });
  const kp = player(kid);
  const f = friendOf(kid);
  assert.ok(talkOptions(kid, kp, openTalk(kid, kp, f.id)).find((x) => x.id === 'flirt')!.locked);
});
