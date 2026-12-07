// The phone: messages & calls, the social feed, the video channel and the dating app.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, advanceYear } from '../src/engine/sim.js';
import { player, ageOf, price, relate } from '../src/engine/core.js';
import { spawn } from '../src/engine/items.js';
import { makeNPC } from '../src/engine/people.js';
import { autoResolve } from '../src/engine/events.js';
import {
  phoneLock, appLock, phoneOf, textOptions, sendText, phoneCall, answerAsk, phoneYearTick, makePost, postOptions, likePost,
  startChannel, makeVideo, channelTopics, videoLock, gear, datingSetup, swipe, matchChat, appDate, sendScamMoney, SLOTS_PER_YEAR,
} from '../src/engine/phone.js';
import { playYear } from './autoplayer.js';
import { checkInvariants } from './invariants.js';
import type { GameState, Person } from '../src/engine/types.js';

function adult(seed: number, age = 25): { s: GameState; p: Person } {
  const s = newGame({ seed, startAge: age });
  autoResolve(s);
  const p = player(s);
  p.cash += price(s, p.country, 50_000);
  if (phoneLock(s, p)) spawn(s, 'phone_mid', 1, p.id, 'p:' + p.id, { q: 60, cond: 100 });
  return { s, p };
}
function friend(s: GameState, p: Person, aff = 60): Person {
  const o = makeNPC(s, { minAge: ageOf(s, p) - 2, maxAge: ageOf(s, p) + 2, country: p.country, city: p.city });
  relate(s, p, o, 'friend', 'friend', aff, aff);
  return o;
}
const year = (s: GameState) => { autoResolve(s); advanceYear(s); autoResolve(s); };

test('no phone, no apps; and nothing before smartphones exist', () => {
  const s = newGame({ seed: 5, startAge: 25 });
  const p = player(s);
  for (const it of Object.values(s.world.items)) if (it.owner === p.id && it.def.startsWith('phone_')) it.cond = 0;
  assert.match(phoneLock(s, p)!, /don’t own a phone/);
  const old = newGame({ seed: 5, startAge: 25, birthYear: 1960 });
  assert.match(phoneLock(old, player(old))!, /2007/);
  const kid = newGame({ seed: 6, startAge: 15 });
  const k = player(kid);
  if (!phoneLock(kid, k)) assert.match(appLock(kid, k, 'dating')!, /adults/);
});

test('texting and calling keep people close — with diminishing returns and a yearly limit', () => {
  const { s, p } = adult(101);
  const o = friend(s, p, 60);
  p.rels[o.id]!.last = s.year - 4;
  const before = o.rels[p.id]!.aff;
  sendText(s, p, o, 'hey');
  assert.equal(p.rels[o.id]!.last, s.year, 'a reply counts as being in touch');
  assert.ok(o.rels[p.id]!.aff > before);
  for (let i = 0; i < 3; i++) sendText(s, p, o, 'hey');
  assert.ok(textOptions(s, p, o).find((x) => x.id === 'hey')!.locked);
  const t = phoneOf(s, p).threads[o.id]!;
  assert.ok(t.some((m) => m.from === 'me') && t.length >= 4);
  const a2 = o.rels[p.id]!.aff;
  phoneCall(s, p, o);
  assert.ok(o.rels[p.id]!.aff >= a2);
  // someone who can't stand you leaves you on read and declines calls
  const foe = friend(s, p, 10);
  sendText(s, p, foe, 'hey');
  assert.equal(phoneOf(s, p).threads[foe.id]!.at(-1)!.t, 'Read');
  assert.match(phoneCall(s, p, foe), /declined/);
});

test('scam texts cost real money only if you fall for them', () => {
  const { s, p } = adult(102);
  const ph = phoneOf(s, p);
  const amt = price(s, p.country, 250);
  ph.threads['x:a'] = [{ y: s.year, from: 'them', t: 'Pay now', ask: { kind: 'scam', amt, open: true, opts: ['Tap', 'Delete'] } }];
  ph.threads['x:b'] = [{ y: s.year, from: 'them', t: 'Pay now', ask: { kind: 'scam', amt, open: true, opts: ['Tap', 'Delete'] } }];
  const c0 = p.cash;
  answerAsk(s, p, 'x:b', 0, 1);
  assert.equal(p.cash, c0);
  answerAsk(s, p, 'x:a', 0, 0);
  assert.ok(p.cash <= c0 - amt);
  assert.ok(s.ledger.some((e) => e.cat === 'Fraud'));
  assert.match(answerAsk(s, p, 'x:a', 0, 0), /already/);
});

test('the feed reports what really happened to people you know', () => {
  const { s, p } = adult(103);
  const o = friend(s, p, 70);
  phoneOf(s, p); // snapshot
  phoneYearTick(s, p);
  const n0 = phoneOf(s, p).feed.length;
  const sp = makeNPC(s, { minAge: 25, maxAge: 30, country: p.country });
  relate(s, o, sp, 'spouse', 'spouse', 80, 80);
  o.spouseId = sp.id; sp.spouseId = o.id;
  o.job = { trackId: 'nurse', level: 0, years: 0, perf: 60, employer: 'City Hospital', salary: 30000 } as Person['job'];
  phoneYearTick(s, p);
  const mine = phoneOf(s, p).feed.slice(0, phoneOf(s, p).feed.length - n0).filter((x) => x.who === o.id);
  assert.ok(mine.some((x) => x.kind === 'wedding' && x.t.includes(sp.first)), 'wedding post names the real spouse');
  assert.ok(mine.some((x) => x.kind === 'job' && x.t.includes('City Hospital')), 'job post names the real employer');
  const post = mine[0]!;
  likePost(s, p, post.id);
  assert.ok(post.liked);
  assert.equal(likePost(s, p, post.id), 'Not possible.');
});

test('your own posts get likes and comments from real contacts', () => {
  const { s, p } = adult(104);
  for (let i = 0; i < 12; i++) friend(s, p, 85);
  const r = makePost(s, p, 'selfie');
  assert.match(r, /likes/);
  const mine = phoneOf(s, p).feed.find((x) => x.mine)!;
  assert.ok(mine.likes >= 0);
  for (const c of mine.comments) assert.ok(s.people[c.who], 'commenters are real people');
  for (let i = 0; i < 6; i++) makePost(s, p, 'food');
  assert.ok(postOptions(s, p).every((x) => x.locked), 'six posts a year at most');
});

test('video channel: gear matters, money only after 1,000 subscribers, old videos keep paying', () => {
  const { s, p } = adult(105);
  assert.match(startChannel(s, p, 'Cooking'), /channel/);
  const topic = channelTopics(s, p)[0]!;
  const ledger0 = s.ledger.filter((e) => /Ad revenue/.test(e.d)).length;
  makeVideo(s, p, topic, 0);
  assert.equal(s.ledger.filter((e) => /Ad revenue/.test(e.d)).length, ledger0, 'no money below 1,000 subscribers');
  const g0 = gear(s, p).reduce((a, x) => a + x.bonus, 0);
  spawn(s, 'camera', 1, p.id, 'p:' + p.id, { q: 70, cond: 100 });
  spawn(s, 'microphone', 1, p.id, 'p:' + p.id, { q: 70, cond: 100 });
  assert.equal(gear(s, p).reduce((a, x) => a + x.bonus, 0), g0 + 14);
  p.fameCareer!.fans = 20_000;
  makeVideo(s, p, topic, 2);
  assert.ok(s.ledger.some((e) => /Ad revenue — /.test(e.d)), 'monetised videos earn');
  while (!videoLock(s, p, 0)) makeVideo(s, p, topic, 0);
  assert.match(videoLock(s, p, 0)!, /no time/);
  const used = s.yearUse['ph:slots']!;
  assert.ok(used <= SLOTS_PER_YEAR);
  year(s);
  if (player(s).alive) assert.ok(s.ledger.some((e) => e.d === 'Ad revenue from older videos'));
});

test('dating app: match, chat, date, and the scams and catfish are real', () => {
  const { s, p } = adult(106);
  for (const [id, r] of Object.entries(p.rels)) if (['partner', 'spouse', 'fiance'].includes(r.kind)) { delete p.rels[id]; delete s.people[id]?.rels[p.id]; }
  delete p.spouseId; delete p.partnerId;
  datingSetup(s, p, 'any');
  const d = phoneOf(s, p).dating!;
  assert.equal(d.deck.length, 6);
  p.stats.looks = 100;
  let matched: string | undefined;
  for (let i = 0; i < 25 && !matched; i++) { const id = d.deck[0]!; s.people[id]!.flags.scammer = 0; if (/match with/.test(swipe(s, p, id, true))) matched = id; }
  assert.ok(matched, 'someone matched');
  const o = s.people[matched!]!;
  delete o.flags.scammer; delete o.flags.catfish;
  o.traits = [...p.traits];
  d.matches[matched!]!.spark = 100;
  const r = appDate(s, p, matched!);
  assert.match(r, /dating|fine|disaster|great time/);
  if (/now dating/.test(r)) assert.ok(['partner'].includes(p.rels[o.id]!.kind));
  // a romance scammer asks for money once the chat warms up
  const sc = makeNPC(s, { minAge: 25, maxAge: 30, country: p.country });
  sc.flags.scammer = 1; sc.flags.candidate = s.year; sc.flags.app = s.year;
  d.matches[sc.id] = { y: s.year, spark: 40, msgs: [] };
  matchChat(s, p, sc.id, 'question');
  assert.ok(d.matches[sc.id]!.asked);
  const c0 = p.cash;
  sendScamMoney(s, p, sc.id, true);
  assert.ok(p.cash < c0);
  assert.ok(d.matches[sc.id]!.ghosted);
  // app people stay in the world while you are talking to them
  year(s);
  assert.ok(d.deck.every((id) => s.people[id]), 'profiles in the deck still exist');
});

test('lent money comes back from honest friends, and the phone keeps invariants over long lives', () => {
  const { s, p } = adult(107);
  const o = friend(s, p, 80);
  o.traits = ['honest'];
  o.cash = price(s, p.country, 10_000);
  const ph = phoneOf(s, p);
  const amt = price(s, p.country, 300);
  ph.threads[o.id] = [{ y: s.year, from: 'them', t: 'help', ask: { kind: 'lend', amt, open: true, opts: ['Send', 'No'] } }];
  answerAsk(s, p, o.id, 0, 0);
  assert.equal(o.flags.owes, amt);
  for (let i = 0; i < 4 && o.flags.owes; i++) { s.year += 1; phoneYearTick(s, p); }
  assert.ok(!o.flags.owes, 'the debt was settled one way or another');
  // long autoplayed lives that use every app
  for (let seed = 1; seed <= 6; seed++) {
    const g = newGame({ seed: 4400 + seed, startAge: 10 });
    for (let y = 0; y < 70; y++) {
      playYear(g, seed * 13 + y);
      if (!player(g).alive) break;
      advanceYear(g);
      const errs = checkInvariants(g);
      if (errs.length) assert.fail(`seed ${seed}: ${errs.slice(0, 3).join('; ')}`);
    }
  }
});

test('the phone is deterministic', () => {
  const run = () => { const g = newGame({ seed: 777, startAge: 12 }); for (let y = 0; y < 30; y++) { playYear(g, y); if (!player(g).alive) break; advanceYear(g); } return JSON.stringify(g.phone); };
  assert.equal(run(), run());
});
