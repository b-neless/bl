// The phone: messages & calls, a social feed built from what really happens to
// the people you know, a video channel with a production loop, and a dating app.
// Everything here works on real people and real money; nothing is cosmetic.
import { clamp } from './rng.js';
import type { GameState, Person, PhoneState, PhoneMsg, PhonePost, PhoneVideo, RelKind } from './types.js';
import {
  R, ageOf, log, stat, ext, pay, price, money, fullName, hasTrait, feel, remember, use, useCount, diminish, counter, relLabel, heShe, cap,
} from './core.js';
import { featureLock } from './tech.js';
import { ownedBy, spawn } from './items.js';
import { addFact } from './worldtick.js';
import { interact, startDating, endRomance, isRomantic, compatibility, romanceLock } from './relationships.js';
import { makeNPC } from './people.js';
import { startFame, fameLock } from './fame.js';
import { track } from '../content/careers.js';
import { reputationOf } from './reputation.js';
import { affairsOn, OFF } from './content.js';

// ------------------------------------------------------------ access
export const PHONE_DEFS = ['phone_basic', 'phone_mid', 'phone_flagship'] as const;
export type PhoneApp = 'messages' | 'feed' | 'channel' | 'dating';

/** The best phone the person owns (and that is not broken). */
export function myPhone(s: GameState, p: Person): { def: string; q: number } | undefined {
  let best: { def: string; q: number } | undefined;
  for (const it of ownedBy(s, p.id)) {
    if (!(PHONE_DEFS as readonly string[]).includes(it.def) || it.cond <= 5) continue;
    const rank = PHONE_DEFS.indexOf(it.def as typeof PHONE_DEFS[number]);
    if (!best || rank > PHONE_DEFS.indexOf(best.def as typeof PHONE_DEFS[number])) best = { def: it.def, q: it.q };
  }
  return best;
}

export function phoneLock(s: GameState, p: Person): string | undefined {
  const t = featureLock(s, 'smartphone');
  if (t) return t;
  if (!p.alive) return 'Not possible.';
  if (p.home.kind === 'prison') return 'Phones are confiscated in prison.';
  if (ageOf(s, p) < 8) return 'You are too young for a phone.';
  if (!myPhone(s, p)) return 'You don’t own a phone. Phone shops in town sell them.';
  return undefined;
}

export function appLock(s: GameState, p: Person, a: PhoneApp): string | undefined {
  const l = phoneLock(s, p);
  if (l) return l;
  const age = ageOf(s, p);
  if (a === 'feed') return featureLock(s, 'social_media') ?? (age < 13 ? 'Social media is for 13 and over.' : undefined);
  if (a === 'channel') return featureLock(s, 'online_video') ?? (age < 13 ? 'Video sites are for 13 and over.' : undefined);
  if (a === 'dating') return featureLock(s, 'dating_app') ?? (age < 18 ? 'Dating apps are for adults only.' : undefined);
  return undefined;
}

export function phoneOf(s: GameState, p: Person): PhoneState {
  s.phone ??= {};
  let ph = s.phone[p.id];
  if (!ph) {
    ph = { threads: {}, names: {}, unread: 0, feed: [], seen: {}, followers: 0, calls: 0 };
    s.phone[p.id] = ph;
    snapshotContacts(s, p, ph); // nothing that happened before you got a phone shows up as news
  }
  return ph;
}

// ------------------------------------------------------------ contacts & threads
const CLOSE: RelKind[] = ['spouse', 'partner', 'fiance', 'parent', 'child', 'sibling', 'bestfriend', 'grandparent', 'grandchild', 'friend', 'ex', 'coworker', 'boss', 'classmate', 'rival'];

/** People you can text: alive, old enough for a phone, and someone you actually know. */
export function contacts(s: GameState, p: Person): Person[] {
  const out: Person[] = [];
  for (const [id, r] of Object.entries(p.rels)) {
    const o = s.people[id];
    if (!o || !o.alive || !CLOSE.includes(r.kind) || ageOf(s, o) < 8) continue;
    out.push(o);
  }
  const ph = s.phone?.[p.id];
  const lastMsg = (id: string) => { const t = ph?.threads[id]; return t?.length ? t[t.length - 1]!.y * 100 + t.length : -1; };
  return out.sort((a, b) => lastMsg(b.id) - lastMsg(a.id) || CLOSE.indexOf(p.rels[a.id]!.kind) - CLOSE.indexOf(p.rels[b.id]!.kind) || p.rels[b.id]!.aff - p.rels[a.id]!.aff);
}

function push(ph: PhoneState, id: string, m: PhoneMsg): void {
  const t = (ph.threads[id] ??= []);
  t.push(m);
  if (t.length > 60) t.splice(0, t.length - 60);
  if (m.from === 'them') ph.unread += 1;
}

export function threadName(s: GameState, ph: PhoneState, id: string): string {
  const o = s.people[id];
  return o ? fullName(o) : ph.names[id] ?? 'Unknown number';
}

export function markRead(s: GameState, p: Person, id: string): void {
  const ph = phoneOf(s, p);
  for (const m of ph.threads[id] ?? []) if (m.from === 'them' && !m.read) { m.read = true; ph.unread = Math.max(0, ph.unread - 1); }
}

function pick<T>(s: GameState, a: readonly T[]): T { return R(s).pick(a as T[]); }
const call = (o: Person) => o.first;

// ------------------------------------------------------------ texting
export interface PhoneOption { id: string; label: string; locked?: string }

export function textOptions(s: GameState, p: Person, o: Person): PhoneOption[] {
  const r = p.rels[o.id];
  if (!r) return [];
  const out: PhoneOption[] = [];
  const add = (id: string, label: string, locked?: string) => out.push({ id, label, ...(locked ? { locked } : {}) });
  const spent = (k: string, n: number) => (useCount(s, `ph:${k}:${o.id}`) >= n ? 'You have already done that this year.' : undefined);
  add('hey', 'Check in', spent('hey', 4));
  add('plans', 'Make plans to meet up', spent('plans', 3) ?? (p.home.kind === 'prison' ? 'You are in prison.' : undefined));
  if (!['parent', 'grandparent', 'boss'].includes(r.kind)) add('meme', 'Send a meme', spent('meme', 3));
  add('news', 'Share your news', spent('news', 1) ?? (recentNews(s, p).length ? undefined : 'Nothing new to share.'));
  if (isRomantic(r.kind) || ['friend', 'bestfriend', 'ex', 'coworker', 'classmate'].includes(r.kind)) add('flirt', isRomantic(r.kind) ? 'Send something sweet' : 'Flirt', spent('flirt', 2) ?? (ageOf(s, p) < 13 ? 'You are too young.' : !isRomantic(r.kind) && Math.abs(ageOf(s, o) - ageOf(s, p)) > 15 ? 'That would be strange.' : !isRomantic(r.kind) && !affairsOn(s) && Object.entries(p.rels).some(([pid, rr]) => isRomantic(rr.kind) && pid !== o.id && s.people[pid]?.alive) ? OFF.affairs : undefined));
  if (r.mem.some((m) => m.w < 0) || r.aff < 40) add('sorry', 'Apologise', spent('sorry', 1));
  if (['parent', 'grandparent', 'sibling', 'spouse', 'child', 'bestfriend', 'friend'].includes(r.kind)) add('money', 'Ask for money', spent('money', 1) ?? (ageOf(s, o) < 16 ? `${cap(heShe(o))} is too young to have money.` : undefined));
  add('angry', 'Tell them off', spent('angry', 1));
  return out;
}

function recentNews(s: GameState, p: Person): string[] {
  const lines: string[] = [];
  for (const j of s.journal.slice(-2)) for (const l of j.lines) if ((l.tone === 'big' || l.tone === 'good') && /^I /.test(l.t) && l.t.length < 140) lines.push(l.t);
  return lines.slice(-6);
}

function mood(r: { aff: number; trust: number }): 'warm' | 'ok' | 'cold' | 'ghost' {
  return r.aff >= 68 ? 'warm' : r.aff >= 42 ? 'ok' : r.aff >= 22 ? 'cold' : 'ghost';
}

/** Their reply, in character. */
function reply(s: GameState, o: Person, m: ReturnType<typeof mood>, kind: string): string | undefined {
  if (m === 'ghost') return undefined;
  const funny = hasTrait(o, 'funny'), warm = hasTrait(o, 'warm'), shy = hasTrait(o, 'shy'), hot = hasTrait(o, 'hotheaded');
  const lines: Record<string, Record<string, string[]>> = {
    hey: {
      warm: ['Hey you! I was literally just thinking about you 😊', 'Aww hi! All good here — how are YOU?', 'Hiii! Long time! Tell me everything', funny ? 'Who is this? 😂 jk, hi!!' : 'So good to hear from you ❤️'],
      ok: ['Hey, all good thanks. You?', 'Not bad, busy week. You?', 'Hi! Yeah fine 👍'],
      cold: ['ok', 'hey.', 'Fine.', shy ? '…hi' : 'what do you want'],
    },
    meme: {
      warm: ['😂😂😂 STOP', 'I’m crying 💀', 'Sending this to everyone', funny ? 'Ok that one actually got me 😂' : 'haha this is so you'],
      ok: ['lol', 'haha', '😂'],
      cold: ['?', 'k'],
    },
    news: {
      warm: ['NO WAY!! So proud of you 🎉', 'That’s amazing!! We have to celebrate', warm ? 'You deserve this so much ❤️' : 'Wow, congrats!!'],
      ok: ['Oh nice, congrats!', 'Good for you 👏'],
      cold: ['ok cool', 'congrats I guess'],
    },
    angry: {
      warm: ['Wow. Ok. I didn’t know you felt like that.', 'Where is this coming from??', 'That really hurt.'],
      ok: [hot ? 'Don’t you DARE talk to me like that' : 'Seriously? Fine.', 'Wow. Ok.'],
      cold: [hot ? 'Get lost.' : 'Blocked.', 'Don’t text me again.'],
    },
  };
  const set = lines[kind]?.[m === 'warm' ? 'warm' : m === 'ok' ? 'ok' : 'cold'];
  return set ? pick(s, set) : undefined;
}

export function sendText(s: GameState, p: Person, o: Person, id: string): string {
  const opt = textOptions(s, p, o).find((x) => x.id === id);
  if (!opt) return 'Not possible.';
  if (opt.locked) return opt.locked;
  const lock = appLock(s, p, 'messages');
  if (lock) return lock;
  const ph = phoneOf(s, p);
  const r = p.rels[o.id]!;
  const back = o.rels[p.id];
  const rng = R(s);
  const n = use(s, `ph:${id}:${o.id}`);
  const dm = diminish(use(s, `ph:any:${o.id}`));
  const m = mood(back ?? r);
  const me = (t: string) => push(ph, o.id, { y: s.year, from: 'me', t, read: true });
  const them = (t: string | undefined) => { if (t) push(ph, o.id, { y: s.year, from: 'them', t, read: true }); else push(ph, o.id, { y: s.year, from: 'sys', t: 'Read', read: true }); };
  switch (id) {
    case 'hey': {
      me(pick(s, ['Hey! How are you doing?', 'Hiya, how’s things?', 'Thinking of you — how are you?', 'Hey stranger 👋']));
      const t = reply(s, o, m, 'hey');
      them(t);
      if (!t) { stat(p, 'happiness', -2); return `${call(o)} left me on read.`; }
      feel(s, o, p, Math.round(rng.int(2, 5) * dm), 1);
      r.last = s.year;
      return m === 'warm' ? `${call(o)} was so happy to hear from me.` : `${call(o)} replied.`;
    }
    case 'meme': {
      me(pick(s, ['[sent a meme] this is literally you 😂', '[sent a video] WATCH THIS', '[sent a meme] us every Monday']));
      const t = reply(s, o, m, 'meme');
      them(t);
      if (!t) return `${call(o)} didn’t reply.`;
      feel(s, o, p, Math.round((hasTrait(o, 'funny') ? 4 : 2) * dm));
      return `${call(o)} ${m === 'warm' ? 'loved it' : 'replied'}.`;
    }
    case 'plans': {
      me(pick(s, ['Are you free this week? Let’s get a coffee', 'We need to catch up properly — drinks Friday?', 'Fancy meeting up at the weekend?']));
      const yes = m !== 'ghost' && rng.chance(clamp(0.25 + (back?.aff ?? r.aff) / 120 + (hasTrait(o, 'outgoing') ? 0.15 : 0) - (hasTrait(o, 'homebody') ? 0.15 : 0), 0.05, 0.95));
      if (!yes) {
        them(m === 'ghost' ? undefined : pick(s, ['Ah I can’t this week sorry! Another time?', 'Sooo busy at the moment 😩', 'Maybe! I’ll let you know', 'Can’t, sorry.']));
        return `${call(o)} couldn’t make it.`;
      }
      them(pick(s, ['YES. Finally!', 'Love that! Friday works', 'Go on then 😄 see you there', 'Perfect, I’ll book somewhere']));
      const cost = p.home.kind === 'parents' && ageOf(s, p) < 18 ? 0 : price(s, p.country, rng.int(12, 45));
      if (cost && p.cash >= cost) pay(s, p, -cost, 'Social', `Meeting up with ${o.first}`);
      feel(s, o, p, Math.round(rng.int(5, 9) * diminish(n)), 2, 0, n === 1 ? { t: 'made time to see me', w: 3 } : undefined);
      stat(p, 'happiness', rng.int(2, 5));
      ext(p, 'stress', -2);
      r.last = s.year;
      return `I met up with ${o.first}. ${pick(s, ['We talked for hours.', 'It was like no time had passed.', 'We laughed until our faces hurt.', 'It was nice — a bit awkward at first.'])}`;
    }
    case 'news': {
      const news = recentNews(s, p);
      const line = news[news.length - 1]!;
      me(`Guess what — ${line.replace(/^I /, 'I ').replace(/\.$/, '')}!`);
      them(reply(s, o, m, 'news'));
      addFact(s, p.id, 'news', line.replace(/^I /, '').replace(/\.$/, ''), false, [o.id], 3);
      if (m !== 'ghost') feel(s, o, p, 2, 1, 3);
      return `I told ${o.first} my news.`;
    }
    case 'flirt': {
      if (isRomantic(r.kind)) {
        me(pick(s, ['Miss you ❤️', 'Can’t stop thinking about you', 'Counting down till I see you tonight 😘', 'You looked amazing this morning']));
        them(m === 'ghost' || m === 'cold' ? (rng.chance(0.5) ? pick(s, ['ok', 'thanks.']) : undefined) : pick(s, ['Miss you more ❤️', 'Stop it, I’m blushing 🥰', '😘😘😘', 'Come home already']));
        if (m === 'warm' || m === 'ok') feel(s, o, p, Math.round(rng.int(3, 6) * dm), 1);
        return `I sent ${o.first} something sweet.`;
      }
      me(pick(s, ['Has anyone told you you’re really easy to talk to? 😏', 'Not gonna lie, I had a great time last time', 'You free sometime… just us? 👀']));
      const jealous = Object.entries(p.rels).find(([pid, rr]) => isRomantic(rr.kind) && pid !== o.id && s.people[pid]?.alive);
      if (jealous && rng.chance(0.25)) {
        const pt = s.people[jealous[0]]!;
        feel(s, pt, p, -18, -25, -5, { t: `caught me flirting with ${o.first}`, w: -12 });
        log(s, `${pt.first} saw my messages to ${o.first}. That did not go well.`, 'bad');
      }
      const into = (back?.aff ?? 40) / 100 * 0.5 + compatibility(o, p) / 200 + (p.stats.looks - o.stats.looks) / 300;
      if (r.kind === 'ex' ? rng.chance(into * 0.6) : rng.chance(into)) {
        them(pick(s, ['Haha maybe I am 😏', 'I was hoping you’d say that', 'Ok you’re making me blush', '👀 go on then']));
        feel(s, o, p, 4, 0, 0);
        const lockOut = romanceLock(s, p, o);
        if (!lockOut && !Object.values(p.rels).some((x) => isRomantic(x.kind))) return `${o.first} flirted back. ${interact(s, p, o, 'askout')}`;
        return `${o.first} flirted back.`;
      }
      them(m === 'ghost' ? undefined : pick(s, ['Haha… I think of you as a friend 😅', 'Uh, ok?', 'lol no', 'You’re sweet but no']));
      stat(p, 'happiness', -3);
      if (r.kind !== 'ex') feel(s, o, p, -2, -2);
      return `${o.first} wasn’t interested.`;
    }
    case 'sorry': {
      me(pick(s, ['I’m really sorry. I was out of order.', 'Can we talk? I owe you an apology.', 'I hate how we left things. I’m sorry.']));
      const forgive = rng.chance(clamp(0.35 + (back?.aff ?? 40) / 150 + (hasTrait(o, 'forgiving') ? 0.3 : 0) - (hasTrait(o, 'grudge') ? 0.3 : 0), 0.05, 0.95));
      if (forgive) {
        them(pick(s, ['Thank you for saying that. It means a lot.', 'I’m sorry too. Let’s move on ❤️', 'Ok. Apology accepted.']));
        feel(s, o, p, 8, 8, 0, { t: 'apologised to me', w: 6 });
        return `${o.first} accepted my apology.`;
      }
      them(m === 'ghost' ? undefined : pick(s, ['Bit late for that.', 'I need some time.', 'Words are cheap.']));
      return `${o.first} isn’t ready to forgive me.`;
    }
    case 'money': {
      me(pick(s, ['This is awkward, but could you lend me some money?', 'I’m in a bit of a hole this month… any chance you could help?']));
      const out = interact(s, p, o, 'askmoney');
      them(/gave|lent|sent|transferred|handed/i.test(out) ? pick(s, ['Sent. Don’t make it a habit 😉', 'Of course. Just sent it.', 'Here you go ❤️']) : m === 'ghost' ? undefined : pick(s, ['Sorry, I can’t right now.', 'I’m skint myself.', 'No.']));
      return out;
    }
    case 'angry': {
      me(pick(s, ['Honestly, you’re a terrible friend.', 'I’m done pretending everything is fine. You’ve been selfish.', 'Do you ever think about anyone but yourself?']));
      them(reply(s, o, m, 'angry'));
      feel(s, o, p, -rng.int(10, 18), -10, -4, { t: 'sent me a nasty message', w: -8 });
      ext(p, 'stress', -3);
      return `I told ${o.first} exactly what I thought.`;
    }
  }
  return 'Not possible.';
}

export function callLock(s: GameState, p: Person, o: Person): string | undefined {
  return appLock(s, p, 'messages') ?? (useCount(s, `ph:call:${o.id}`) >= 3 ? 'You have called them enough this year.' : undefined);
}

export function phoneCall(s: GameState, p: Person, o: Person): string {
  const lock = callLock(s, p, o);
  if (lock) return lock;
  const ph = phoneOf(s, p);
  const r = p.rels[o.id];
  if (!r) return 'Not possible.';
  const back = o.rels[p.id] ?? r;
  const rng = R(s);
  const n = use(s, `ph:call:${o.id}`);
  ph.calls += 1;
  if (back.aff < 20 || (back.aff < 40 && rng.chance(0.5))) {
    push(ph, o.id, { y: s.year, from: 'sys', t: '📞 Call declined', read: true });
    stat(p, 'happiness', -2);
    return `${o.first} declined my call.`;
  }
  const mins = rng.int(3, back.aff > 70 ? 95 : 25);
  push(ph, o.id, { y: s.year, from: 'sys', t: `📞 Call · ${mins} min`, read: true });
  const elder = ['parent', 'grandparent'].includes(r.kind);
  feel(s, o, p, Math.round(rng.int(elder ? 6 : 4, elder ? 11 : 8) * diminish(n)), 2, 0, n === 1 && elder ? { t: 'rings me', w: 3 } : undefined);
  stat(p, 'happiness', rng.int(1, 4));
  r.last = s.year;
  const topic = elder ? pick(s, ['how I was eating', 'the neighbours', 'family news', 'when I would visit next']) : pick(s, ['everything and nothing', 'work', 'old times', 'what everyone is up to', 'plans for the summer']);
  return `I called ${o.first} and we talked about ${topic} for ${mins} minutes.`;
}

// ------------------------------------------------------------ messages that arrive by themselves
function npcMessages(s: GameState, p: Person, ph: PhoneState): void {
  const rng = R(s);
  const age = ageOf(s, p);
  let n = 0;
  for (const o of contacts(s, p)) {
    if (n >= 8) break;
    const r = p.rels[o.id]!;
    const back = o.rels[p.id];
    if (!back) continue;
    const oa = ageOf(s, o);
    const gap = s.year - r.last;
    let m: PhoneMsg | undefined;
    if (r.kind === 'parent' && age >= 18 && p.home.kind !== 'parents' && back.aff > 30 && rng.chance(0.55)) {
      m = { y: s.year, from: 'them', t: pick(s, ['Are you eating properly? x', 'Call your mother/father once in a while 😒', 'Your dad/mum says hi. When are you visiting?', 'Saw this and thought of you x', 'Just checking in. Love you x']).replace('mother/father', o.gender === 'male' ? 'father' : 'mother').replace('dad/mum', o.gender === 'male' ? 'mum' : 'dad'),
        ask: { kind: 'visit', open: true, opts: ['Visit this weekend', 'Not this time'] } };
    } else if (isRomantic(r.kind) && back.aff > 45 && rng.chance(0.6)) {
      m = { y: s.year, from: 'them', t: pick(s, ['Miss you ❤️', 'Dinner tonight? My treat', 'Thinking about you 🥰', 'Can we talk tonight? Nothing bad x']), ask: { kind: 'love', open: true, opts: ['Reply with love', 'Leave it'] } };
    } else if (['friend', 'bestfriend'].includes(r.kind) && oa >= 16 && back.aff > 45 && rng.chance(0.35)) {
      m = { y: s.year, from: 'them', t: pick(s, ['Drinks Friday? A few of us are going 🍻', 'Party at mine Saturday!! You HAVE to come', 'Fancy a gym session tomorrow?', 'Movie night this week? 🍿']), ask: { kind: 'invite', open: true, opts: ['I’m in!', 'Can’t, sorry'] } };
    } else if (['friend', 'bestfriend', 'sibling'].includes(r.kind) && gap >= 2 && back.aff > 25 && rng.chance(0.4)) {
      m = { y: s.year, from: 'them', t: pick(s, ['We never talk anymore 😕', 'Did I do something wrong? You’ve gone quiet', 'Hey… it’s been ages. Are we ok?']), ask: { kind: 'neglect', open: true, opts: ['Sorry — let’s catch up', 'Ignore'] } };
    } else if (['sibling', 'child', 'friend', 'bestfriend'].includes(r.kind) && oa >= 18 && o.cash < price(s, o.country, 500) && back.aff > 40 && rng.chance(0.2)) {
      const amt = price(s, p.country, rng.int(2, 12) * 50);
      m = { y: s.year, from: 'them', t: `This is really embarrassing… could you lend me ${money(s, amt)}? I’ll pay you back, promise.`, ask: { kind: 'lend', amt, open: true, opts: [`Send ${money(s, amt)}`, 'Say no'] } };
    } else if (r.kind === 'ex' && back.aff > 35 && oa >= 18 && rng.chance(0.25)) {
      m = { y: s.year, from: 'them', t: pick(s, ['hey… u up?', 'I still think about us sometimes', 'Saw a photo of you today. You look happy.']), ask: { kind: 'ex', open: true, opts: ['Reply', 'Ignore'] } };
    } else if (r.kind === 'boss' && p.job && rng.chance(0.3)) {
      m = { y: s.year, from: 'them', t: pick(s, ['Can you come in on Saturday? We’re short-staffed.', 'Need that report by tonight, thanks.', 'Quick favour — can you cover the late shift?']), ask: { kind: 'boss', open: true, opts: ['Sure, I’ll do it', 'Sorry, I can’t'] } };
    }
    if (m) { push(ph, o.id, m); n += 1; }
  }
  // scams from unknown numbers
  if (age >= 14 && rng.chance(age >= 60 ? 0.45 : 0.3)) {
    const id = 'x:' + (s.nextId += 1).toString(36);
    const amt = price(s, p.country, rng.pick([2, 3, 50, 250, 900]));
    const scam = pick(s, [
      { who: 'Delivery Service', t: `Your parcel could not be delivered. Pay the ${money(s, price(s, p.country, 2))} redelivery fee here: dlvry-hold.co` },
      { who: 'Bank Security', t: `We detected unusual activity on your account. Confirm your details to avoid suspension: secure-bnk-verify.com` },
      { who: 'Unknown', t: `Hi Mum/Dad, I dropped my phone, this is my new number. Can you send ${money(s, amt)} for a bill? Urgent x` },
      { who: 'Tax Office', t: `You are owed a tax refund of ${money(s, price(s, p.country, 340))}. Claim now: tax-refund-claim.net` },
    ]);
    ph.names[id] = scam.who;
    push(ph, id, { y: s.year, from: 'them', t: scam.t, ask: { kind: 'scam', amt, open: true, opts: ['Tap the link / send it', 'Delete and block'] } });
  }
}

/** Answer a message that asked you something. Index 0 is always the "yes" option. */
export function answerAsk(s: GameState, p: Person, threadId: string, msgIndex: number, opt: number): string {
  const ph = phoneOf(s, p);
  const m = ph.threads[threadId]?.[msgIndex];
  if (!m?.ask?.open) return 'That has already been answered.';
  const lock = appLock(s, p, 'messages');
  if (lock) return lock;
  const rng = R(s);
  m.ask.open = false;
  m.ask.chosen = opt;
  if (!m.read) { m.read = true; ph.unread = Math.max(0, ph.unread - 1); }
  const o = s.people[threadId];
  const me = (t: string) => push(ph, threadId, { y: s.year, from: 'me', t, read: true });
  const yes = opt === 0;
  switch (m.ask.kind) {
    case 'scam': {
      if (!yes) { me('[Deleted and blocked]'); return 'I deleted the message. Definitely a scam.'; }
      const loss = Math.min(Math.max(0, p.cash), m.ask.amt ?? 0) + (rng.chance(0.4) ? Math.min(Math.max(0, p.cash), price(s, p.country, rng.int(100, 1500))) : 0);
      me('[Tapped the link]');
      if (loss > 0) pay(s, p, -loss, 'Fraud', 'Lost to a text-message scam');
      p.flags.scammed = (p.flags.scammed ?? 0) + 1;
      stat(p, 'happiness', -6); ext(p, 'stress', 6);
      log(s, `I fell for a text scam and lost ${money(s, loss)}.`, 'bad');
      return `It was a scam. I lost ${money(s, loss)}.`;
    }
    case 'visit': {
      if (!o) return 'They are no longer around.';
      if (!yes) { me('Can’t this time, sorry x'); feel(s, o, p, -2); return `I told ${o.first} I couldn’t visit.`; }
      me('I’ll come this weekend ❤️');
      const cost = price(s, p.country, rng.int(15, 80));
      if (p.cash >= cost) pay(s, p, -cost, 'Travel', `Visiting ${o.first}`);
      feel(s, o, p, rng.int(6, 10), 2, 0, { t: 'came to visit', w: 4 }); stat(p, 'happiness', 3);
      return `I visited ${o.first} at the weekend.`;
    }
    case 'love': {
      if (!o) return 'They are no longer around.';
      if (!yes) { feel(s, o, p, -3); return `I didn’t reply to ${o.first}.`; }
      me(pick(s, ['Love you ❤️', 'Can’t wait to see you 😘', 'Yes please! See you tonight']));
      feel(s, o, p, rng.int(3, 6), 1); stat(p, 'happiness', 2);
      return `I replied to ${o.first}.`;
    }
    case 'invite': {
      if (!o) return 'They are no longer around.';
      if (!yes) { me('Gutted, can’t make it 😩'); feel(s, o, p, -1); return 'I said I couldn’t come.'; }
      me('I’m in! 🙌');
      const cost = price(s, p.country, rng.int(20, 70));
      if (p.cash >= cost) pay(s, p, -cost, 'Social', `Night out with ${o.first}`);
      feel(s, o, p, rng.int(5, 9), 2, 0, { t: 'came out with us', w: 3 }); stat(p, 'happiness', rng.int(3, 7)); ext(p, 'stress', -4);
      if (rng.chance(0.15)) { stat(p, 'health', -2); return `I went out with ${o.first}. Great night — terrible hangover.`; }
      return `I went out with ${o.first}. ${pick(s, ['Brilliant night.', 'We stayed out far too late.', 'Exactly what I needed.'])}`;
    }
    case 'neglect': {
      if (!o) return 'They are no longer around.';
      if (!yes) { feel(s, o, p, -6, -4, 0, { t: 'ignored me when I reached out', w: -5 }); return `I ignored ${o.first}’s message.`; }
      me('I’m so sorry, life has been mad. Let’s catch up properly soon ❤️');
      feel(s, o, p, 6, 3); p.rels[o.id]!.last = s.year;
      return `I made up with ${o.first}.`;
    }
    case 'lend': {
      if (!o) return 'They are no longer around.';
      const amt = m.ask.amt ?? 0;
      if (!yes) { me('I’m really sorry, I can’t right now.'); feel(s, o, p, -4, -2); return `I said no to ${o.first}.`; }
      if (p.cash < amt) { m.ask.open = true; delete m.ask.chosen; return `I don’t have ${money(s, amt)}.`; }
      me(`Sent ${money(s, amt)} 👍`);
      pay(s, p, -amt, 'Gifts', `Lent to ${o.first}`);
      o.cash += Math.round(amt);
      feel(s, o, p, 10, 6, 2, { t: 'lent me money when I was desperate', w: 8 });
      o.flags.owes = (o.flags.owes ?? 0) + Math.round(amt);
      o.flags.owesY = s.year;
      return `I lent ${o.first} ${money(s, amt)}.`;
    }
    case 'ex': {
      if (!o) return 'They are no longer around.';
      if (!yes) return `I ignored ${o.first}.`;
      me(pick(s, ['I think about it too sometimes.', 'Hey. You ok?', 'We shouldn’t be doing this.']));
      feel(s, o, p, 5);
      const pt = Object.entries(p.rels).find(([pid, rr]) => isRomantic(rr.kind) && s.people[pid]?.alive);
      if (pt && rng.chance(0.3)) {
        const partner = s.people[pt[0]]!;
        feel(s, partner, p, -20, -25, -5, { t: `found my messages with ${o.first}`, w: -14 });
        log(s, `${partner.first} found my late-night messages with my ex ${o.first}.`, 'bad');
        return `${partner.first} saw the messages. Big mistake.`;
      }
      return `I replied to ${o.first}.`;
    }
    case 'boss': {
      if (!o) return 'They are no longer around.';
      if (!yes) { me('Sorry, I can’t this time.'); if (p.job) p.job.perf = Math.max(0, p.job.perf - 4); return 'I said no to my boss.'; }
      me('No problem, I’ll do it.');
      if (p.job) p.job.perf = Math.min(100, p.job.perf + 5);
      feel(s, o, p, 3, 0, 4); ext(p, 'stress', 5); stat(p, 'happiness', -2);
      return 'I gave up my free time for work. The boss noticed.';
    }
  }
  return 'Done.';
}

/** Messages nobody answered by the end of the year have consequences. */
function expireAsks(s: GameState, p: Person, ph: PhoneState): void {
  for (const [id, t] of Object.entries(ph.threads)) {
    const o = s.people[id];
    for (const m of t) {
      if (!m.ask?.open || m.y >= s.year) continue;
      m.ask.open = false;
      m.ask.expired = true;
      if (!o?.alive || !o.rels[p.id]) continue;
      if (m.ask.kind === 'invite' || m.ask.kind === 'visit') feel(s, o, p, -3, -1, 0);
      else if (m.ask.kind === 'neglect' || m.ask.kind === 'lend') feel(s, o, p, -5, -3, 0, { t: 'never answered my message', w: -4 });
      else if (m.ask.kind === 'love') feel(s, o, p, -3, -1, 0);
      else if (m.ask.kind === 'boss' && p.job) p.job.perf = Math.max(0, p.job.perf - 3);
    }
  }
}

// ------------------------------------------------------------ the feed
function signature(s: GameState, o: Person): string {
  const job = o.job ? `${o.job.trackId}:${o.job.level}:${o.job.employer}` : o.flags.retired ? 'retired' : '';
  return [o.alive ? 1 : 0, job, o.spouseId ?? '', o.children.length, o.city, o.home.label].join('|');
}

function snapshotContacts(s: GameState, p: Person, ph: PhoneState): void {
  for (const o of contacts(s, p)) ph.seen[o.id] = signature(s, o);
}

function post(s: GameState, ph: PhoneState, who: string, kind: string, t: string, emoji: string, likes: number): PhonePost {
  const pst: PhonePost = { id: 'pp' + (s.nextId += 1).toString(36), y: s.year, who, kind, t, emoji, likes: Math.max(0, Math.round(likes)), comments: [] };
  ph.feed.unshift(pst);
  if (ph.feed.length > 120) ph.feed.length = 120;
  return pst;
}

function npcReach(s: GameState, o: Person): number {
  const rng = R(s);
  const a = ageOf(s, o);
  return (a < 25 ? 120 : a < 45 ? 70 : 30) * (0.5 + o.stats.looks / 100) * rng.float(0.4, 1.6) + (o.fameCareer?.fans ?? 0) * 0.02;
}

/** Posts from the people you know — built from what actually changed in their lives. */
function feedTick(s: GameState, p: Person, ph: PhoneState): void {
  const rng = R(s);
  const pool = contacts(s, p).slice(0, 60);
  let filler = 0;
  for (const o of pool) {
    const before = ph.seen[o.id];
    const now = signature(s, o);
    ph.seen[o.id] = now;
    const oa = ageOf(s, o);
    if (oa < 13) continue;
    if (before && before !== now) {
      const [, job0, sp0, kids0, city0] = before.split('|');
      const [, job1, sp1, kids1, city1] = now.split('|');
      if (job1 && job1 !== 'retired' && job1 !== job0 && o.job) {
        const t = track(o.job.trackId).levels[o.job.level]?.title ?? track(o.job.trackId).name;
        const same = job0?.split(':')[2] === o.job.employer;
        post(s, ph, o.id, 'job', same ? `Promoted to ${t} at ${o.job.employer}! Hard work pays off 🙌` : `Excited to share that I’ve started a new position as ${t} at ${o.job.employer}!`, same ? '📈' : '💼', npcReach(s, o));
      } else if (job1 === 'retired' && job0 !== 'retired') post(s, ph, o.id, 'retired', pick(s, ['Last day at work today. Retirement, here I come! 🏖️', 'After all these years — I’m officially retired!']), '🏖️', npcReach(s, o) * 1.5);
      else if (!job1 && job0 && job0 !== 'retired' && rng.chance(0.4)) post(s, ph, o.id, 'jobless', pick(s, ['New chapter. Open to opportunities if anyone hears of anything.', 'Well, that job is over. Onwards.']), '🔍', npcReach(s, o) * 0.6);
      if (sp1 && sp1 !== sp0) { const sp = s.people[sp1]; post(s, ph, o.id, 'wedding', `Married my best friend${sp ? `, ${sp.first}` : ''}. Best day of my life 💍`, '💍', npcReach(s, o) * 3); }
      else if (!sp1 && sp0 && rng.chance(0.3)) post(s, ph, o.id, 'split', pick(s, ['Sometimes things don’t work out. Taking some time for me.', 'New beginnings.']), '🌱', npcReach(s, o) * 0.8);
      if (Number(kids1) > Number(kids0)) { const kid = s.people[o.children[o.children.length - 1]!]; post(s, ph, o.id, 'baby', `Welcome to the world${kid ? `, ${kid.first}` : ''}! Our hearts are full 👶`, '👶', npcReach(s, o) * 3); }
      if (city1 !== city0 && city1) post(s, ph, o.id, 'moved', `New city, new start. Hello ${city1}! 📦`, '🏙️', npcReach(s, o));
    }
    // ordinary days, true to who they are
    if (filler < 6 && rng.chance(oa < 30 ? 0.35 : oa < 55 ? 0.2 : 0.08)) {
      const opts: [string, string, string][] = [];
      if (hasTrait(o, 'adventurous') || hasTrait(o, 'outgoing')) opts.push(['travel', pick(s, ['Take me back ☀️', 'Weekend away with the best people', 'Can’t believe this view']), '✈️']);
      if (hasTrait(o, 'athletic') || hasTrait(o, 'healthconscious') || o.ext.fitness > 70) opts.push(['gym', pick(s, ['New personal best today 💪', '5am club. No excuses.', 'Ran my first half marathon!']), '🏃']);
      if (hasTrait(o, 'funny')) opts.push(['joke', pick(s, ['My diet starts tomorrow. It has said this since 2019.', 'Adulting is just googling how to do stuff.', 'Normalise cancelling plans and being happy about it.']), '😂']);
      if (hasTrait(o, 'materialistic')) opts.push(['haul', pick(s, ['Treated myself 🛍️', 'New car day!! 🚗', 'Retail therapy is cheaper than therapy']), '🛍️']);
      if (hasTrait(o, 'bookworm')) opts.push(['book', pick(s, ['Finished this in one sitting. Highly recommend 📚', 'Book club pick of the month!']), '📚']);
      if (hasTrait(o, 'pessimistic') || o.stats.happiness < 35) opts.push(['vague', pick(s, ['Some people really show you who they are.', 'Tired of everything tbh', 'Just one of those years.']), '😔']);
      if (oa > 20 && o.children.some((c) => { const k = s.people[c]; return !!k?.alive && ageOf(s, k) < 12; })) opts.push(['kids', pick(s, ['First day of school!! Where did the time go 🎒', 'Proud parent moment 🥹', 'Bedtime took two hours tonight. Send help.']), '👨‍👩‍👧']);
      opts.push(['food', pick(s, ['Sunday roast done right 🍗', 'Tried the new place in town — 10/10', 'Homemade pasta from scratch!']), '🍝']);
      const [kind, t, e] = rng.pick(opts);
      post(s, ph, o.id, kind, t, e, npcReach(s, o));
      filler += 1;
    }
    // milestone birthdays
    if ([18, 21, 30, 40, 50, 60].includes(oa) && rng.chance(0.6)) post(s, ph, o.id, 'birthday', `${oa} today! Thanks for all the birthday messages ❤️`, '🎂', npcReach(s, o) * 1.4);
  }
  // deaths are announced by family
  for (const [id, sig] of Object.entries(ph.seen)) {
    const o = s.people[id];
    if (!o || o.alive || !sig.startsWith('1')) continue;
    ph.seen[id] = '0' + sig.slice(1);
    if (o.deathYear !== undefined && o.deathYear >= s.year - 1) {
      const fam = [o.spouseId, ...o.children].map((x) => s.people[x ?? '']).find((x) => x?.alive && x.id !== p.id);
      post(s, ph, fam?.id ?? o.id, 'rip', `${fam ? 'Rest in peace' : 'In memory of'} ${fullName(o)}. Gone but never forgotten 🕊️`, '🕊️', 80 + rng.int(0, 200));
    }
  }
}

export function likePost(s: GameState, p: Person, postId: string): string {
  const ph = phoneOf(s, p);
  const ps = ph.feed.find((x) => x.id === postId);
  if (!ps || ps.liked || ps.who === p.id) return 'Not possible.';
  ps.liked = true;
  ps.likes += 1;
  const o = s.people[ps.who];
  const r = o?.rels[p.id];
  if (r) r.aff = Math.round(clamp(r.aff + (ps.kind === 'wedding' || ps.kind === 'baby' ? 2 : 1)));
  return 'Liked.';
}

export function commentPost(s: GameState, p: Person, postId: string, tone: 'nice' | 'funny' | 'mean'): string {
  const lock = appLock(s, p, 'feed');
  if (lock) return lock;
  const ph = phoneOf(s, p);
  const ps = ph.feed.find((x) => x.id === postId);
  if (!ps || ps.who === p.id) return 'Not possible.';
  if (ps.comments.some((c) => c.who === p.id)) return 'You already commented.';
  const o = s.people[ps.who];
  const t = tone === 'nice'
    ? pick(s, ps.kind === 'rip' ? ['So sorry for your loss ❤️', 'Thinking of you all 🕊️'] : ['Congratulations!! 🎉', 'Love this ❤️', 'So happy for you!', 'You deserve it 👏'])
    : tone === 'funny' ? pick(s, ['Who let you have this much fun 😂', 'Iconic behaviour', 'Ok but where was my invite']) : pick(s, ['Bit much tbh', 'Nobody asked 🙄', 'Cringe']);
  ps.comments.push({ who: p.id, t });
  if (!o?.alive) return 'Commented.';
  if (tone === 'mean') { feel(s, o, p, -10, -6, -2, { t: 'left a nasty comment on my post', w: -6 }); return `${o.first} saw my comment. They were hurt.`; }
  feel(s, o, p, ps.kind === 'rip' ? 6 : tone === 'nice' ? 3 : (hasTrait(o, 'funny') ? 4 : 2), 1);
  return `I commented on ${o.first}’s post.`;
}

export interface PostOption { id: string; label: string; emoji: string; locked?: string }

export function postOptions(s: GameState, p: Person): PostOption[] {
  const left = useCount(s, 'ph:post') >= 6 ? 'You have posted plenty this year.' : undefined;
  const out: PostOption[] = [];
  const add = (id: string, label: string, emoji: string, lock?: string) => out.push({ id, label, emoji, ...((left ?? lock) ? { locked: left ?? lock } : {}) });
  add('selfie', 'Post a selfie', '🤳');
  add('food', 'Post a food photo', '🍝');
  for (const [i, n] of recentNews(s, p).slice(-3).entries()) add('news:' + i, `Share: “${n.length > 60 ? n.slice(0, 58) + '…' : n}”`, '🎉');
  add('gym', 'Gym progress pic', '💪', p.ext.fitness < 50 ? 'You are not exactly gym-fit yet.' : undefined);
  const partner = Object.entries(p.rels).find(([id, r]) => isRomantic(r.kind) && s.people[id]?.alive);
  add('couple', 'Post a couple photo', '💑', partner ? undefined : 'You are single.');
  add('thirst', 'Post a thirst trap', '🔥', ageOf(s, p) < 18 ? 'Absolutely not.' : undefined);
  add('rant', 'Rant about your job', '😤', p.job ? undefined : 'You don’t have a job to rant about.');
  add('opinion', 'Share a hot take', '📢');
  return out;
}

export function makePost(s: GameState, p: Person, id: string): string {
  const lock = appLock(s, p, 'feed');
  if (lock) return lock;
  const opt = postOptions(s, p).find((x) => x.id === id);
  if (!opt) return 'Not possible.';
  if (opt.locked) return opt.locked;
  const ph = phoneOf(s, p);
  const rng = R(s);
  const n = use(s, 'ph:post');
  const friends = contacts(s, p).filter((o) => ageOf(s, o) >= 13);
  const fans = (p.fameCareer?.fans ?? 0) * 0.05;
  const base = (friends.length * 0.45 + ph.followers * 0.04 + fans) * diminish(n);
  let text = ''; let mult = 1; let emoji = opt.emoji; let note = '';
  switch (true) {
    case id === 'selfie': text = pick(s, ['Feeling cute, might delete later', 'Good hair day ✨', 'New year, same me']); mult = 0.6 + p.stats.looks / 70; break;
    case id === 'food': text = pick(s, ['Dinner is served 🍝', 'Made this from scratch!', 'Best brunch spot in town']); mult = 0.7; break;
    case id.startsWith('news:'): { const nn = recentNews(s, p).slice(-3)[Number(id.slice(5))] ?? ''; text = nn.replace(/^I /, 'I ') + ' 🎉'; mult = 1.6; addFact(s, p.id, 'news', nn.replace(/^I /, '').replace(/\.$/, ''), true, [], 3); break; }
    case id === 'gym': text = pick(s, ['Progress, not perfection 💪', 'Leg day survived']); mult = 0.6 + p.ext.fitness / 80; break;
    case id === 'couple': {
      const pt = s.people[Object.entries(p.rels).find(([pid, r]) => isRomantic(r.kind) && s.people[pid]?.alive)![0]]!;
      text = `Me and my favourite person ❤️ @${pt.first}`; mult = 1.3;
      feel(s, pt, p, 5, 2, 0, n === 1 ? { t: 'shows me off online', w: 3 } : undefined);
      break;
    }
    case id === 'thirst': {
      text = pick(s, ['👀', 'Summer body loading…', 'No caption needed']); mult = 0.4 + p.stats.looks / 45;
      const pt = Object.entries(p.rels).find(([pid, r]) => isRomantic(r.kind) && s.people[pid]?.alive);
      if (pt && rng.chance(0.4)) { const partner = s.people[pt[0]]!; feel(s, partner, p, -6, -4, 0, { t: 'posted thirst traps', w: -3 }); note = ` ${partner.first} was not impressed.`; }
      for (const o of friends) if (['parent', 'grandparent'].includes(p.rels[o.id]!.kind) && rng.chance(0.5)) { feel(s, o, p, -2, 0, -3); }
      break;
    }
    case id === 'rant': {
      text = pick(s, [`Another day at ${p.job!.employer}, another day of pure incompetence.`, 'Some managers should NOT be managers. That’s all.', 'Underpaid and overworked. Again.']); mult = 1.2;
      if (rng.chance(0.35)) {
        p.job!.perf = Math.max(0, p.job!.perf - 20);
        addFact(s, p.id, 'scandal', `complained about their employer online`, true, [], 6);
        log(s, 'Someone from work saw my rant online. My boss called me in.', 'bad');
        note = ' Someone at work saw it.';
        if (p.job!.perf < 15 && rng.chance(0.5)) note += ' I could lose my job over this.';
      }
      break;
    }
    case id === 'opinion': {
      text = pick(s, ['Pineapple belongs on pizza. Fight me.', 'Unpopular opinion: working from home is overrated.', 'Taxes should be simpler. That’s it. That’s the post.', 'Reality TV is the true art form of our time.']); mult = 1.1;
      if (rng.chance(0.3)) {
        const foe = friends.find((o) => hasTrait(o, 'hotheaded') || hasTrait(o, 'stubborn'));
        if (foe) { feel(s, foe, p, -6, 0, -2, { t: 'argued with me online', w: -4 }); note = ` ${foe.first} started an argument in the comments.`; ext(p, 'stress', 4); }
      }
      break;
    }
  }
  const viral = rng.chance(0.01 + p.ext.fame / 4000 + (id === 'opinion' ? 0.02 : 0));
  const likes = Math.round(base * mult * rng.float(0.5, 1.4) * (viral ? rng.int(30, 300) : 1) + rng.int(0, 4));
  const pst = post(s, ph, p.id, id.split(':')[0]!, text, emoji, likes);
  pst.mine = true;
  // real comments from real people
  for (const o of friends) {
    if (pst.comments.length >= 4) break;
    const r = o.rels[p.id];
    if (!r || !rng.chance(r.aff > 70 ? 0.3 : 0.08)) continue;
    const kind = p.rels[o.id]!.kind;
    pst.comments.push({ who: o.id, t: kind === 'parent' || kind === 'grandparent' ? pick(s, ['So proud of you! x', 'Lovely! Call me x', 'Is this the right place to comment? x']) : r.aff < 40 ? pick(s, ['🙄', 'ok']) : pick(s, ['Iconic 🔥', 'YES', 'Love this!!', 'Obsessed ❤️', '😂😂']) });
  }
  const gained = Math.max(0, Math.round(likes * (viral ? 0.4 : 0.05) * rng.float(0.5, 1.5) - (id === 'opinion' && !viral ? rng.int(0, 5) : 0)));
  ph.followers += gained;
  if (viral) { counter(s, 'viral'); ext(p, 'fame', 6); log(s, `My post went viral — ${likes.toLocaleString()} likes!`, 'big'); }
  stat(p, 'happiness', likes > base ? 3 : likes < base * 0.4 ? -2 : 1);
  ext(p, 'fame', Math.min(2, Math.log10(ph.followers + 1) / 4));
  return `I posted. ${likes.toLocaleString()} likes${gained ? `, +${gained.toLocaleString()} followers` : ''}.${note}`;
}

// ------------------------------------------------------------ the video channel
export const CHANNEL_NICHES = ['Gaming', 'Comedy', 'Education', 'Cooking', 'Fitness', 'Travel', 'Music', 'Tech Reviews', 'Lifestyle'];
const TOPICS: Record<string, string[]> = {
  Gaming: ['Let’s Play', 'Speedrun attempt', 'Top 10 hidden gems', 'Rage compilation'],
  Comedy: ['Sketch', 'Stand-up clip', 'Prank', 'Parody'],
  Education: ['Explainer', 'Study with me', 'History deep-dive', 'Science myths busted'],
  Cooking: ['Recipe tutorial', '£5 meal challenge', 'Restaurant copycat', 'Taste test'],
  Fitness: ['Full workout', 'What I eat in a day', '30-day transformation', 'Form check'],
  Travel: ['City guide', 'Budget travel tips', 'Hidden spots', 'Travel vlog'],
  Music: ['Cover song', 'Original song', 'Gear review', 'Reacting to my old songs'],
  'Tech Reviews': ['Unboxing', 'Honest review', 'Phone comparison', 'Setup tour'],
  Lifestyle: ['Day in my life', 'Room makeover', 'Storytime', 'Q&A'],
};
const TRENDS = ['24-hour challenge', 'Reacting to trends', 'Expensive vs cheap', 'Ranking everything', 'Drama/callout video', 'Prank'];
export const EFFORTS = [
  { id: 0, label: 'Quick', slots: 1, q: 0, stress: 1 },
  { id: 1, label: 'Standard', slots: 2, q: 9, stress: 3 },
  { id: 2, label: 'Polished', slots: 3, q: 18, stress: 7 },
] as const;
export const SLOTS_PER_YEAR = 8;

export function trendOf(s: GameState): string { return TRENDS[(s.year * 7 + 3) % TRENDS.length]!; }

export function channelTopics(s: GameState, p: Person): string[] {
  const niche = String(p.fameCareer?.kind === 'creator' ? p.fameCareer.extra.niche ?? 'Lifestyle' : 'Lifestyle');
  return [...(TOPICS[niche] ?? TOPICS.Lifestyle!), `Trending: ${trendOf(s)}`];
}

/** Equipment you own that improves your videos. */
export function gear(s: GameState, p: Person): { name: string; bonus: number }[] {
  const owned = new Set(ownedBy(s, p.id).filter((i) => i.cond > 5).map((i) => i.def));
  const out: { name: string; bonus: number }[] = [];
  const ph = myPhone(s, p);
  if (ph) out.push({ name: ph.def === 'phone_flagship' ? 'Flagship phone camera' : ph.def === 'phone_mid' ? 'Phone camera' : 'Budget phone camera', bonus: ph.def === 'phone_flagship' ? 6 : ph.def === 'phone_mid' ? 3 : 0 });
  if (owned.has('camera')) out.push({ name: 'Mirrorless camera', bonus: 9 });
  if (owned.has('microphone')) out.push({ name: 'USB microphone', bonus: 5 });
  if (owned.has('ring_light')) out.push({ name: 'Ring light', bonus: 3 });
  if (owned.has('drone') ) out.push({ name: 'Camera drone', bonus: 2 });
  if (owned.has('laptop_pro') || owned.has('desktop_pc')) out.push({ name: 'Editing computer', bonus: 6 });
  else if (owned.has('laptop_basic')) out.push({ name: 'Budget laptop for editing', bonus: 2 });
  return out;
}

export function channelLock(s: GameState, p: Person): string | undefined {
  const l = appLock(s, p, 'channel');
  if (l) return l;
  if (p.fameCareer && p.fameCareer.kind !== 'creator') return `You already have a career in ${p.fameCareer.kind === 'royal' ? 'the royal family' : p.fameCareer.title.toLowerCase()}.`;
  return undefined;
}

export function startChannel(s: GameState, p: Person, niche: string): string {
  const l = startChannelLock(s, p);
  if (l) return l;
  const out = startFame(s, p, 'creator', CHANNEL_NICHES.includes(niche) ? niche : 'Lifestyle');
  phoneOf(s, p).channel = { videos: [], lifetime: 0, strikes: 0 };
  return out.replace('I started pursuing', 'I started a channel about');
}

export function slotsUsed(s: GameState): number { return useCount(s, 'ph:slots'); }
/** Production days a year: fewer if the channel is a side hustle next to a job or studies. */
export function slotsFor(s: GameState, p: Person): number {
  if (p.job && !track(p.job.trackId).partTime) return 4;
  if (p.job || p.edu.current) return 6;
  return SLOTS_PER_YEAR;
}
/** Why you can't start a channel right now, if you can't. */
export function startChannelLock(s: GameState, p: Person): string | undefined {
  return channelLock(s, p) ?? (p.fameCareer ? 'You already have a channel.' : fameLock(s, p, 'creator'));
}

export function videoLock(s: GameState, p: Person, effort: number): string | undefined {
  const l = channelLock(s, p);
  if (l) return l;
  if (p.fameCareer?.kind !== 'creator') return 'Start a channel first.';
  const e = EFFORTS[effort];
  if (!e) return 'Not possible.';
  if (slotsUsed(s) + e.slots > slotsFor(s, p)) return p.job || p.edu.current ? 'Between work and everything else, you have no time left for videos this year.' : 'You have no time left for videos this year.';
  if (phoneOf(s, p).channel?.terminated) return 'Your channel was terminated.';
  return undefined;
}

export function makeVideo(s: GameState, p: Person, topic: string, effort: number): string {
  const lock = videoLock(s, p, effort);
  if (lock) return lock;
  const ph = phoneOf(s, p);
  const ch = (ph.channel ??= { videos: [], lifetime: 0, strikes: 0 });
  const fc = p.fameCareer!;
  const rng = R(s);
  const e = EFFORTS[effort]!;
  for (let i = 0; i < e.slots; i++) use(s, 'ph:slots');
  use(s, 'fame:post');
  const trending = topic.startsWith('Trending:');
  const risky = /Prank|Drama|callout|Rage/i.test(topic);
  const g = gear(s, p).reduce((a, x) => a + x.bonus, 0);
  const sameTopic = ch.videos.filter((v) => v.topic === topic && s.year - v.y <= 1).length;
  const q = Math.round(clamp(fc.skill * 0.45 + g + e.q + p.stats.smarts * 0.08 + (hasTrait(p, 'creative') ? 6 : 0) + (hasTrait(p, 'funny') && /Comedy|Prank|Sketch|Parody/.test(topic + fc.extra.niche) ? 6 : 0) - sameTopic * 6 + rng.int(-10, 12)));
  const viral = rng.chance(0.015 + q / 2500 + (trending ? 0.04 : 0) + (risky ? 0.03 : 0));
  const subs = fc.fans;
  const views = Math.round((subs * rng.float(0.12, 0.45) + rng.int(20, 160)) * Math.pow(Math.max(5, q) / 50, 1.6) * (trending ? 1.5 : 1) * (risky ? 1.4 : 1) * (viral ? rng.int(15, 70) : 1));
  const likes = Math.round(views * rng.float(0.02, 0.07) * (q / 60));
  const gainedSubs = Math.max(0, Math.round(views * rng.float(0.003, 0.012) * (q / 55)));
  fc.fans += gainedSubs;
  fc.skill = Math.round(clamp(fc.skill + rng.int(1, 3) + (effort === 2 ? 1 : 0)));
  const title = `${topic.replace(/^Trending: /, '')}${pick(s, [' (gone wrong)', ' — honest', '!!', ': part ' + (sameTopic + 1), '', ' 😱'])}`;
  const v: PhoneVideo = { id: 'v' + (s.nextId += 1).toString(36), y: s.year, title, topic, q, views, likes, earned: 0, ...(viral ? { viral: true } : {}) };
  // money only once the channel is in the partner programme
  const earn = subs + gainedSubs >= 1000 ? price(s, p.country, views / 1000 * rng.float(1.2, 3.5)) : 0;
  if (earn > 0) { pay(s, p, earn, 'Fame', `Ad revenue — “${title}”`); v.earned = earn; ch.lifetime += earn; }
  if (!ch.monetised && subs + gainedSubs >= 1000) { ch.monetised = s.year; log(s, 'My channel reached 1,000 subscribers and joined the partner programme — videos now earn money.', 'big'); }
  ext(p, 'stress', e.stress + (fc.fans > 100000 ? 2 : 0) + (p.job ? 2 : 0));
  // comments from people who know you, and strangers who don't
  v.comments = [];
  for (const o of contacts(s, p)) {
    if (v.comments.length >= 2) break;
    const r = o.rels[p.id];
    if (r && r.aff > 60 && rng.chance(0.25)) v.comments.push({ who: o.id, t: ['parent', 'grandparent'].includes(p.rels[o.id]!.kind) ? pick(s, ['Very good! How do I subscribe? x', 'Watched it 4 times! Proud of you x']) : pick(s, ['Lmao this is so good', 'Underrated channel fr', 'Ok I watched the whole thing 😂']) });
  }
  v.comments.push({ who: '', t: q >= 70 ? pick(s, ['This deserves way more views', 'Instant subscribe', 'The editing on this 🔥']) : q >= 40 ? pick(s, ['Not bad', 'Who’s watching this in 2am?', 'First!']) : pick(s, ['The audio is so bad', 'Clickbait', 'Unsubscribed', 'Did you film this on a potato?']) });
  // risky content can blow up in your face
  let extra = '';
  if (risky && rng.chance(0.18)) {
    ch.strikes += 1;
    fc.fans = Math.round(fc.fans * rng.float(0.75, 0.92));
    addFact(s, p.id, 'scandal', `got a strike on their video channel`, true, [], 6);
    extra = ` The video was reported and taken down — strike ${ch.strikes} of 3.`;
    if (ch.strikes >= 3) { ch.terminated = s.year; extra += ' My channel was terminated.'; log(s, 'My channel was terminated after three strikes.', 'bad'); }
  }
  ch.videos.unshift(v);
  if (ch.videos.length > 80) ch.videos.length = 80;
  if (viral) { counter(s, 'viral'); ext(p, 'fame', 8); log(s, `My video “${title}” went viral — ${views.toLocaleString()} views!`, 'big'); }
  stat(p, 'happiness', q >= 60 ? 3 : q < 30 ? -3 : 1);
  return `I uploaded “${title}” (quality ${q}). ${views.toLocaleString()} views, +${gainedSubs.toLocaleString()} subscribers${earn ? `, ${money(s, earn)} in ad revenue` : ''}.${extra}`;
}

/** Old videos keep getting views (and, once monetised, keep paying). */
function channelTick(s: GameState, p: Person, ph: PhoneState): void {
  const ch = ph.channel;
  const fc = p.fameCareer;
  if (!ch || fc?.kind !== 'creator' || ch.terminated) return;
  const rng = R(s);
  let total = 0;
  for (const v of ch.videos) {
    const age = s.year - v.y;
    if (age < 1 || age > 12) continue;
    const add = Math.round(v.views * 0.22 * Math.pow(0.55, age - 1) * (v.q / 60) * rng.float(0.6, 1.4));
    v.views += add;
    total += add;
  }
  if (total > 0 && fc.fans >= 1000) {
    const earn = price(s, p.country, total / 1000 * rng.float(1.2, 3.2));
    if (earn > 0) { pay(s, p, earn, 'Fame', 'Ad revenue from older videos'); ch.lifetime += earn; }
  }
}

// ------------------------------------------------------------ the dating app
export function datingLock(s: GameState, p: Person): string | undefined {
  return appLock(s, p, 'dating');
}

export function datingSetup(s: GameState, p: Person, pref: 'male' | 'female' | 'any'): string {
  const l = datingLock(s, p);
  if (l) return l;
  const ph = phoneOf(s, p);
  ph.dating = { pref, deck: [], matches: {}, swipes: 0 };
  refillDeck(s, p, ph);
  return 'I made a dating profile.';
}

function refillDeck(s: GameState, p: Person, ph: PhoneState): void {
  const d = ph.dating;
  if (!d) return;
  const rng = R(s);
  d.deck = d.deck.filter((id) => s.people[id]?.alive);
  const age = ageOf(s, p);
  while (d.deck.length < 6) {
    const g = d.pref === 'any' ? (rng.chance(0.5) ? 'male' : 'female') : d.pref;
    const o = makeNPC(s, { minAge: Math.max(18, age - 7), maxAge: Math.max(20, age + 7), country: p.country, city: p.city, gender: g });
    o.flags.candidate = s.year;
    o.flags.app = s.year;
    if (rng.chance(0.08)) o.flags.catfish = 1;
    if (rng.chance(0.05)) o.flags.scammer = 1;
    d.deck.push(o.id);
  }
}

/** What the profile shows (a catfish's photos are better than the real thing). */
export function profileLooks(o: Person): number { return Math.min(100, o.stats.looks + (o.flags.catfish ? 28 : 0)); }

export function profileBio(s: GameState, o: Person): string {
  const bits: string[] = [];
  if (hasTrait(o, 'adventurous')) bits.push('Always planning the next trip ✈️');
  if (hasTrait(o, 'funny')) bits.push('Will make you laugh or die trying');
  if (hasTrait(o, 'athletic')) bits.push('Gym, hikes, repeat');
  if (hasTrait(o, 'bookworm')) bits.push('Tell me your favourite book');
  if (hasTrait(o, 'homebody')) bits.push('Sofa + film + takeaway = perfect night');
  if (hasTrait(o, 'ambitious')) bits.push('Building something big');
  if (hasTrait(o, 'romantic')) bits.push('Looking for my person ❤️');
  if (hasTrait(o, 'outgoing')) bits.push('Never say no to a party');
  if (!bits.length) bits.push(pick(s, ['Just seeing where this goes', 'Dog person 🐶', 'Coffee first, then we talk']));
  const job = ageOf(s, o) < 22 ? (o.job ? undefined : 'Student') : o.job ? track(o.job.trackId).levels[o.job.level]?.title : undefined;
  return `${job ? job + ' · ' : ''}${bits.slice(0, 2).join(' · ')}`;
}

export function swipe(s: GameState, p: Person, id: string, right: boolean): string {
  const l = datingLock(s, p);
  if (l) return l;
  const ph = phoneOf(s, p);
  const d = ph.dating;
  if (!d) return 'Make a profile first.';
  if (!d.deck.includes(id)) return 'Not possible.';
  if (useCount(s, 'ph:swipe') >= 30) return 'You are out of swipes this year.';
  use(s, 'ph:swipe');
  d.deck = d.deck.filter((x) => x !== id);
  const o = s.people[id];
  if (!o) return 'Not possible.';
  if (!right) { refillDeck(s, p, ph); return `Passed on ${o.first}.`; }
  const rng = R(s);
  const chance = clamp(0.22 + (p.stats.looks - o.stats.looks) / 110 + compatibility(o, p) / 400 + reputationOf(s, p) / 500 + (o.flags.scammer ? 0.5 : 0) + (o.flags.catfish ? 0.25 : 0), 0.04, 0.95);
  refillDeck(s, p, ph);
  if (!rng.chance(chance)) return `No match with ${o.first}.`;
  d.matches[id] = { y: s.year, spark: rng.int(5, 25), msgs: [{ from: 'sys', t: 'You matched! Say hi 👋' }] };
  o.flags.app = s.year;
  stat(p, 'happiness', 2);
  return `It’s a match with ${o.first}!`;
}

export const OPENERS = [
  { id: 'funny', label: 'Open with a joke', text: 'On a scale of 1 to 10, how annoyed would you be if I said I’m a solid 6 at bowling?' },
  { id: 'compliment', label: 'Compliment their profile', text: 'Ok your bio is genuinely the best thing I’ve read all week' },
  { id: 'question', label: 'Ask about them', text: 'So what’s the best thing that happened to you this week?' },
  { id: 'direct', label: 'Be direct', text: 'Drink this week?' },
] as const;

export function matchChat(s: GameState, p: Person, id: string, opener: string): string {
  const l = datingLock(s, p);
  if (l) return l;
  const d = phoneOf(s, p).dating;
  const mt = d?.matches[id];
  const o = s.people[id];
  const op = OPENERS.find((x) => x.id === opener);
  if (!mt || !o || !op) return 'Not possible.';
  if (mt.ghosted) return `${o.first} has gone quiet.`;
  if (useCount(s, `ph:chat:${id}`) >= 3) return 'Give it a rest — you have messaged enough this year.';
  use(s, `ph:chat:${id}`);
  const rng = R(s);
  mt.msgs.push({ from: 'me', t: op.text });
  const fit = (op.id === 'funny' && (hasTrait(o, 'funny') || hasTrait(o, 'outgoing'))) || (op.id === 'question' && (hasTrait(o, 'warm') || hasTrait(o, 'curious'))) || (op.id === 'compliment' && hasTrait(o, 'romantic')) || (op.id === 'direct' && (hasTrait(o, 'adventurous') || hasTrait(o, 'impulsive')));
  const gain = rng.int(4, 12) + (fit ? 14 : 0) + Math.round((p.ext.confidence - 50) / 8) - (op.id === 'direct' && !fit ? 10 : 0);
  mt.spark = Math.round(clamp(mt.spark + gain));
  if (mt.spark < 12 && rng.chance(0.5)) { mt.ghosted = true; mt.msgs.push({ from: 'sys', t: `${o.first} unmatched you.` }); stat(p, 'happiness', -2); return `${o.first} unmatched me.`; }
  if (o.flags.scammer && mt.spark >= 30 && !mt.asked) {
    mt.asked = price(s, p.country, rng.int(4, 20) * 100);
    mt.msgs.push({ from: 'them', t: `I really want to meet you… but I’m stuck abroad and my card was blocked. Could you send ${money(s, mt.asked)} for my flight? I’ll pay you back the day I land ❤️` });
    return `${o.first} asked me for money.`;
  }
  mt.msgs.push({ from: 'them', t: fit ? pick(s, ['Haha ok you win, that’s a good one 😂', 'Aww that’s actually really sweet', 'Ooh, good question. Honestly? This conversation 😏', 'Bold. I like it. Thursday?']) : pick(s, ['haha', 'Hey 🙂', 'lol ok', 'Not much, you?']) });
  return fit ? `${o.first} loved that.` : `${o.first} replied.`;
}

export function sendScamMoney(s: GameState, p: Person, id: string, send: boolean): string {
  const d = phoneOf(s, p).dating;
  const mt = d?.matches[id];
  const o = s.people[id];
  if (!mt?.asked || !o) return 'Not possible.';
  const amt = mt.asked;
  delete mt.asked;
  if (!send) { mt.msgs.push({ from: 'me', t: 'Sorry, I don’t send money to people I haven’t met.' }); mt.msgs.push({ from: 'sys', t: `${o.first} unmatched you.` }); mt.ghosted = true; return 'I refused. They vanished — good riddance.'; }
  if (p.cash < amt) return `I don’t have ${money(s, amt)}.`;
  pay(s, p, -amt, 'Fraud', `Sent to ${o.first} (dating app)`);
  mt.msgs.push({ from: 'me', t: `Sent ${money(s, amt)} ❤️` });
  mt.msgs.push({ from: 'sys', t: 'This profile has been removed.' });
  mt.ghosted = true;
  p.flags.scammed = (p.flags.scammed ?? 0) + 1;
  stat(p, 'happiness', -10); ext(p, 'stress', 8);
  addFact(s, p.id, 'news', 'got scammed on a dating app', false, [], 4);
  log(s, `I was scammed out of ${money(s, amt)} by someone on a dating app.`, 'bad');
  return `${o.first} disappeared with ${money(s, amt)}. It was a romance scam.`;
}

export function askOutLock(s: GameState, p: Person, id: string): string | undefined {
  const mt = phoneOf(s, p).dating?.matches[id];
  if (!mt) return 'Not possible.';
  if (!s.people[id]?.alive) return 'They deleted their profile.';
  if (mt.ghosted) return 'They have gone quiet.';
  if (mt.asked) return 'They asked you for money first…';
  if (mt.spark < 30) return 'Chat a bit more first.';
  if (useCount(s, 'ph:appdate') >= 3) return 'Three first dates in one year is plenty.';
  return datingLock(s, p);
}

export function appDate(s: GameState, p: Person, id: string): string {
  const lock = askOutLock(s, p, id);
  if (lock) return lock;
  use(s, 'ph:appdate');
  const ph = phoneOf(s, p);
  const d = ph.dating!;
  const mt = d.matches[id]!;
  const o = s.people[id]!;
  const rng = R(s);
  const cost = price(s, p.country, rng.int(30, 110));
  if (p.cash >= cost) pay(s, p, -cost, 'Dating', `First date with ${o.first}`);
  // cheating has consequences
  const pt = Object.entries(p.rels).find(([pid, r]) => isRomantic(r.kind) && s.people[pid]?.alive);
  if (pt && rng.chance(0.3)) {
    const partner = s.people[pt[0]]!;
    feel(s, partner, p, -40, -50, -15, { t: 'used a dating app behind my back', w: -25 });
    log(s, `${partner.first} found out I was on a dating app.`, 'bad');
    if ((partner.rels[p.id]?.aff ?? 0) < 30) endRomance(s, p, partner, true);
  }
  let catfish = '';
  if (o.flags.catfish) {
    catfish = `${o.first} looked nothing like ${o.gender === 'male' ? 'his' : o.gender === 'female' ? 'her' : 'their'} photos. `;
    mt.spark = Math.max(0, mt.spark - 25);
    delete o.flags.catfish;
  }
  const chem = compatibility(p, o) * 0.6 + mt.spark * 0.4 + rng.int(-15, 15);
  if (chem >= 50 && !pt) {
    delete o.flags.candidate; delete o.flags.app;
    delete d.matches[id];
    startDating(s, p, o);
    feel(s, o, p, 8, 4, 0, { t: 'our first date', w: 6 });
    stat(p, 'happiness', 6);
    log(s, `I met ${o.first} on a dating app. We hit it off — we’re dating now!`, 'big');
    return `${catfish}The date went brilliantly. ${o.first} and I are now dating!`;
  }
  mt.msgs.push({ from: 'sys', t: chem >= 50 ? 'Great date — but you are already taken.' : 'The date was a bit awkward.' });
  if (chem < 35) { mt.ghosted = true; mt.msgs.push({ from: 'sys', t: `${o.first} unmatched you.` }); }
  stat(p, 'happiness', chem >= 35 ? 1 : -3);
  return `${catfish}${chem >= 50 ? `We had a great time, but I’m already with someone.` : chem >= 35 ? `The date with ${o.first} was fine, but no spark.` : `The date with ${o.first} was a disaster.`}`;
}

export function unmatch(s: GameState, p: Person, id: string): string {
  const d = phoneOf(s, p).dating;
  if (!d?.matches[id]) return 'Not possible.';
  delete d.matches[id];
  const o = s.people[id];
  if (o) delete o.flags.app;
  return 'Unmatched.';
}

function datingTick(s: GameState, p: Person, ph: PhoneState): void {
  const d = ph.dating;
  if (!d) return;
  for (const [id, mt] of Object.entries(d.matches)) {
    const o = s.people[id];
    if (!o || !o.alive || s.year - mt.y >= 2 || (mt.ghosted && s.year > mt.y)) { delete d.matches[id]; if (o) delete o.flags.app; continue; }
    o.flags.app = s.year; // keep active matches in the world
  }
  d.deck = d.deck.filter((id) => s.people[id]);
  for (const id of d.deck) { const o = s.people[id]; if (o) o.flags.app = s.year; }
  if (appLock(s, p, 'dating')) return;
  refillDeck(s, p, ph);
}

// ------------------------------------------------------------ yearly
/** Most children get their first phone from their parents somewhere between 11 and 17. */
function firstPhone(s: GameState, p: Person): void {
  const age = ageOf(s, p);
  if (age < 11 || age > 17 || myPhone(s, p) || featureLock(s, 'smartphone') || p.home.kind === 'prison' || p.flags.noPhone) return;
  const parents = p.parents.map((id) => s.people[id]).filter((x): x is Person => !!x?.alive);
  if (!parents.length) return;
  const rng = R(s);
  if (!rng.chance(clamp(0.25 + p.wealthClass * 0.1 + (age - 11) * 0.1, 0.1, 0.9))) return;
  const def = p.wealthClass >= 4 ? 'phone_flagship' : p.wealthClass >= 2 ? 'phone_mid' : 'phone_basic';
  try { spawn(s, def, 1, p.id, 'p:' + p.id, { q: rng.int(40, 80), cond: 100, made: s.year, prov: `A present from ${parents.map((x) => x.first).join(' and ')}` }); } catch { return; }
  stat(p, 'happiness', 8);
  log(s, `${parents[0]!.first} got me my first phone!`, 'good');
}

export function phoneYearTick(s: GameState, p: Person): void {
  if (s.era !== 'modern' || !p.alive) return;
  // phones of earlier generations are not needed any more
  for (const id of Object.keys(s.phone ?? {})) if (id !== p.id && !s.people[id]?.alive) delete s.phone![id];
  const ph = s.phone?.[p.id];
  // drop threads and posts about people who no longer exist in the world
  if (ph) {
    for (const [id, th] of Object.entries(ph.threads)) {
      if (!id.startsWith('x:') && !s.people[id]) delete ph.threads[id];
      else if (id.startsWith('x:') && th.every((m) => !m.ask?.open && m.y < s.year - 1)) { delete ph.threads[id]; delete ph.names[id]; }
    }
    ph.feed = ph.feed.filter((x) => s.people[x.who] || x.who === p.id);
    for (const id of Object.keys(ph.seen)) if (!s.people[id]) delete ph.seen[id];
    expireAsks(s, p, ph);
    channelTick(s, p, ph);
    datingTick(s, p, ph);
    repayments(s, p, ph);
  }
  firstPhone(s, p);
  if (phoneLock(s, p)) return;
  const st = phoneOf(s, p);
  npcMessages(s, p, st);
  if (!appLock(s, p, 'feed')) feedTick(s, p, st); else snapshotContacts(s, p, st);
  st.unread = Object.values(st.threads).reduce((a, t) => a + t.filter((m) => m.from === 'them' && !m.read).length, 0);
  // a big following is a kind of fame
  if (st.followers > 0) st.followers = Math.max(0, Math.round(st.followers * (useCount(s, 'ph:post') ? 1 : 0.93)));
}

export function relName(s: GameState, p: Person, o: Person): string {
  void s;
  const r = p.rels[o.id];
  return r ? relLabel(p, o, r.kind) : '';
}

/** Friends you lent money to pay it back — or don't. */
function repayments(s: GameState, p: Person, ph: PhoneState): void {
  const rng = R(s);
  for (const o of contacts(s, p)) {
    const owes = o.flags.owes;
    if (!owes) continue;
    const yrs = s.year - (o.flags.owesY ?? s.year);
    if (yrs < 1) continue;
    if (rng.chance(hasTrait(o, 'honest') ? 0.75 : hasTrait(o, 'sly') ? 0.15 : 0.4)) {
      const back = Math.min(owes, Math.max(0, o.cash));
      if (back <= 0) continue;
      o.cash -= back;
      pay(s, p, back, 'Gifts received', `${o.first} paid me back`);
      push(ph, o.id, { y: s.year, from: 'them', t: `Just sent back the ${money(s, back)} I owed you. Thank you so much ❤️` });
      delete o.flags.owes; delete o.flags.owesY;
      feel(s, o, p, 3, 2);
    } else if (yrs >= 3) {
      delete o.flags.owes; delete o.flags.owesY;
      const r = p.rels[o.id];
      if (r) { r.trust = Math.round(clamp(r.trust - 15)); remember(s, p, o.id, 'never paid back the money I lent', -6); }
      log(s, `${o.first} never paid back the money I lent ${o.gender === 'male' ? 'him' : o.gender === 'female' ? 'her' : 'them'}.`, 'bad');
    }
  }
}
