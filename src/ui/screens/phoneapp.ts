// The phone screen: Messages, Feed, Channel and Dating. Every button calls the
// engine (src/engine/phone.ts); nothing here decides an outcome.
import type { Person, PhoneMsg } from '../../engine/types.js';
import { ageOf, fullName, money } from '../../engine/core.js';
import {
  phoneLock, appLock, phoneOf, contacts, textOptions, sendText, phoneCall, callLock, answerAsk, markRead, threadName, myPhone,
  postOptions, makePost, likePost, commentPost, channelLock, startChannel, CHANNEL_NICHES, channelTopics, gear, makeVideo, videoLock, EFFORTS,
  slotsFor, startChannelLock, slotsUsed, trendOf, datingLock, datingSetup, swipe, profileBio, matchChat, OPENERS, askOutLock, appDate, unmatch, sendScamMoney, relName,
} from '../../engine/phone.js';
import { itemDef } from '../../content/items.js';
import { h, btn } from '../dom.js';
import { app, S, P, act, toast, go } from '../app.js';
import { avatarSvg } from '../avatar.js';

const view = (): string => app.tab.phone ?? 'home';
const open = (v: string) => { app.tab.phone = v; app.render(); const m = document.getElementById('main'); if (m) m.scrollTop = 0; };
const ago = (y: number) => { const d = S().year - y; return d <= 0 ? 'this year' : d === 1 ? 'last year' : `${d} years ago`; };
const face = (o: Person | undefined, size = 44) => o ? h('span', { class: 'pa-face', html: avatarSvg(o, ageOf(S(), o), { size }) }) : h('span', { class: 'pa-face unknown' }, '❔');

/** Run an action quietly and show the result as a short toast (texts shouldn't pop up dialogs). */
function quick(fn: () => string): void {
  let out = '';
  act(() => { out = fn(); return out; }, { quiet: true });
  if (out) toast(out, /scam|lost|declined|read|unmatched|wasn’t|disappeared|not interested|disaster|hurt/i.test(out) ? 'bad' : 'neutral');
}

function back(label = 'Phone', to = 'home'): HTMLElement {
  return h('button', { class: 'pa-back', type: 'button', onclick: () => open(to) }, '‹ ', label);
}

export function phoneScreen(): HTMLElement {
  const s = S(); const p = P();
  const lock = phoneLock(s, p);
  if (lock) {
    return h('div', { class: 'screen phone-app' },
      h('div', { class: 'pa-locked' }, h('div', { class: 'pa-big' }, '📵'), h('h3', null, 'No phone'), h('p', null, lock),
        !/exist|prison|young/i.test(lock) ? btn('Go to the shops', () => go('town'), { cls: 'primary' }) : null));
  }
  const v = view();
  if (v === 'messages') return messagesView();
  if (v.startsWith('t:')) return threadView(v.slice(2));
  if (v === 'feed') return feedView();
  if (v === 'channel') return channelView();
  if (v === 'dating') return datingView();
  return homeView();
}

function homeView(): HTMLElement {
  const s = S(); const p = P();
  const ph = phoneOf(s, p);
  const mp = myPhone(s, p)!;
  const feedNew = ph.feed.filter((x) => x.y === s.year && x.who !== p.id).length;
  const matches = Object.keys(ph.dating?.matches ?? {}).length;
  const tile = (id: string, emoji: string, name: string, sub: string, badge: number, lock?: string) =>
    h('button', { class: `pa-app ${lock ? 'locked' : ''}`, type: 'button', title: lock ?? '', 'data-app': id, onclick: () => { if (lock) toast(lock, 'neutral'); else open(id); } },
      h('span', { class: 'pa-ico' }, emoji, badge ? h('i', { class: 'pa-badge' }, String(badge)) : null), h('b', null, name), h('small', null, lock ? lockShort(lock) : sub));
  const recent = Object.entries(ph.threads).filter(([, t]) => t.length).sort((a, b) => (b[1].at(-1)!.y - a[1].at(-1)!.y) || b[1].length - a[1].length).slice(0, 4);
  return h('div', { class: 'screen phone-app' },
    h('div', { class: 'pa-status' }, h('span', null, itemDef(mp.def).name), h('span', null, `${s.year}`), h('span', null, `🔋 ${Math.max(5, 100 - (ph.calls % 20) * 4)}%`)),
    h('div', { class: 'pa-grid' },
      tile('messages', '💬', 'Messages', ph.unread ? `${ph.unread} unread` : 'Texts & calls', ph.unread),
      tile('feed', '📰', 'Feed', feedNew ? `${feedNew} new posts` : `${ph.followers.toLocaleString()} followers`, 0, appLock(s, p, 'feed')),
      tile('channel', '🎬', 'Channel', p.fameCareer?.kind === 'creator' ? `${p.fameCareer.fans.toLocaleString()} subscribers` : 'Start a video channel', 0, appLock(s, p, 'channel')),
      tile('dating', '💘', 'Dating', matches ? `${matches} match${matches > 1 ? 'es' : ''}` : 'Meet someone new', matches, appLock(s, p, 'dating'))),
    recent.length ? h('div', { class: 'pa-section' }, h('h4', null, 'Recent'), recent.map(([id, t]) => threadRow(id, t))) : null);
}
const lockShort = (l: string) => l.length > 38 ? l.slice(0, 36) + '…' : l;

function threadRow(id: string, t: PhoneMsg[]): HTMLElement {
  const s = S(); const p = P();
  const ph = phoneOf(s, p);
  const o = s.people[id];
  const last = t.at(-1);
  const unread = t.filter((m) => m.from === 'them' && !m.read).length;
  const ask = t.some((m) => m.ask?.open);
  return h('button', { class: `pa-thread ${unread ? 'unread' : ''}`, type: 'button', onclick: () => open('t:' + id) },
    face(o), h('span', { class: 'pa-tt' }, h('b', null, threadName(s, ph, id)), h('small', null, last ? `${last.from === 'me' ? 'You: ' : ''}${last.t}` : (o ? relName(s, p, o) : ''))),
    unread || ask ? h('i', { class: 'pa-dot' }, unread ? String(unread) : '!') : h('span', { class: 'pa-when' }, last ? ago(last.y) : ''));
}

function messagesView(): HTMLElement {
  const s = S(); const p = P();
  const ph = phoneOf(s, p);
  const q = (app.query.phq ?? '').toLowerCase();
  const unknown = Object.keys(ph.threads).filter((id) => id.startsWith('x:'));
  const people = contacts(s, p).filter((o) => !q || fullName(o).toLowerCase().includes(q));
  const search = h('input', { type: 'search', placeholder: 'Search contacts…', value: app.query.phq ?? '', oninput: (e: Event) => { app.query.phq = (e.target as HTMLInputElement).value; app.render(); (document.querySelector('.phone-app input[type=search]') as HTMLInputElement | null)?.focus(); } });
  return h('div', { class: 'screen phone-app' }, back(),
    h('div', { class: 'toolbar' }, search),
    unknown.length && !q ? h('div', { class: 'pa-section' }, h('h4', null, 'Unknown numbers'), unknown.map((id) => threadRow(id, ph.threads[id]!))) : null,
    h('div', { class: 'pa-section' }, h('h4', null, `Contacts · ${people.length}`), people.length ? people.map((o) => threadRow(o.id, ph.threads[o.id] ?? [])) : h('p', { class: 'muted' }, 'No contacts yet. Make some friends!')));
}

function threadView(id: string): HTMLElement {
  const s = S(); const p = P();
  const ph = phoneOf(s, p);
  if ((ph.threads[id] ?? []).some((m) => m.from === 'them' && !m.read)) markRead(s, p, id);
  const o = s.people[id];
  const t = ph.threads[id] ?? [];
  const bubbles = t.map((m, i) => {
    if (m.from === 'sys') return h('div', { class: 'bub sys' }, m.t);
    const el = h('div', { class: `bub ${m.from}` }, h('span', null, m.t), h('small', null, ago(m.y)));
    if (!m.ask) return el;
    const asks = m.ask.open
      ? h('div', { class: 'bub-asks' }, m.ask.opts.map((label, k) => h('button', { type: 'button', class: k === 0 ? 'yes' : 'no', onclick: () => quick(() => answerAsk(S(), P(), id, i, k)) }, label)))
      : h('div', { class: 'bub-done' }, m.ask.expired ? 'No reply' : `You chose: ${m.ask.opts[m.ask.chosen ?? 0]}`);
    return h('div', { class: 'bub-wrap' }, el, asks);
  });
  const opts = o?.alive ? textOptions(s, p, o) : [];
  const cl = o ? callLock(s, p, o) : 'Unknown number';
  return h('div', { class: 'screen phone-app' }, back('Messages', 'messages'),
    h('div', { class: 'pa-chathead' }, face(o, 52), h('span', { class: 'pa-tt' }, h('b', null, threadName(s, ph, id)), h('small', null, o ? `${relName(s, p, o)} · ${ageOf(s, o)}` : 'Not in your contacts')),
      o?.alive ? btn('📞 Call', () => quick(() => phoneCall(S(), P(), o)), { cls: 'small primary', disabled: cl ?? false }) : null),
    h('div', { class: 'msgs', 'aria-live': 'polite' }, bubbles.length ? bubbles : h('p', { class: 'muted center' }, 'No messages yet. Say hi!')),
    opts.length ? h('div', { class: 'pa-compose' }, opts.map((x) => btn(x.label, () => quick(() => sendText(S(), P(), o!, x.id)), { cls: 'small', disabled: x.locked ?? false }))) : null);
}

function feedView(): HTMLElement {
  const s = S(); const p = P();
  const ph = phoneOf(s, p);
  const opts = postOptions(s, p);
  const posts = ph.feed.slice(0, 40);
  return h('div', { class: 'screen phone-app' }, back(),
    h('div', { class: 'pa-me' }, face(p, 48), h('span', { class: 'pa-tt' }, h('b', null, fullName(p)), h('small', null, `${ph.followers.toLocaleString()} followers`))),
    h('div', { class: 'pa-section' }, h('h4', null, 'New post'), h('div', { class: 'pa-compose' }, opts.map((x) => btn(`${x.emoji} ${x.label}`, () => act(() => makePost(S(), P(), x.id), { title: 'Posted' }), { cls: 'small', disabled: x.locked ?? false })))),
    h('div', { class: 'pa-feed' }, posts.length ? posts.map((ps) => {
      const o = ps.who === p.id ? p : s.people[ps.who];
      const mine = ps.who === p.id;
      return h('article', { class: `post ${mine ? 'mine' : ''}` },
        h('header', null, face(o, 40), h('span', { class: 'pa-tt' }, h('b', null, o ? fullName(o) : 'Someone'), h('small', null, `${o && !mine ? relName(s, p, o) + ' · ' : ''}${ago(ps.y)}`)), h('span', { class: 'post-e' }, ps.emoji)),
        h('p', null, ps.t),
        h('div', { class: 'post-bar' },
          h('span', null, `❤️ ${ps.likes.toLocaleString()}`, ps.comments.length ? ` · 💬 ${ps.comments.length}` : ''),
          !mine ? h('span', { class: 'post-acts' },
            h('button', { type: 'button', class: ps.liked ? 'on' : '', disabled: ps.liked || undefined, onclick: () => quick(() => likePost(S(), P(), ps.id)) }, ps.liked ? 'Liked' : 'Like'),
            ps.comments.some((c) => c.who === p.id) ? null : h('button', { type: 'button', onclick: () => quick(() => commentPost(S(), P(), ps.id, 'nice')) }, ps.kind === 'rip' ? 'Condolences' : 'Nice comment'),
            ps.comments.some((c) => c.who === p.id) || ps.kind === 'rip' ? null : h('button', { type: 'button', onclick: () => quick(() => commentPost(S(), P(), ps.id, 'funny')) }, 'Funny'),
            ps.comments.some((c) => c.who === p.id) || ps.kind === 'rip' ? null : h('button', { type: 'button', class: 'mean', onclick: () => quick(() => commentPost(S(), P(), ps.id, 'mean')) }, 'Mean')) : null),
        ps.comments.length ? h('ul', { class: 'post-cm' }, ps.comments.map((c) => { const w = c.who === p.id ? p : s.people[c.who]; return h('li', null, h('b', null, w ? w.first : 'Someone'), ' ', c.t); })) : null);
    }) : h('p', { class: 'muted center' }, 'Nothing here yet. Posts appear as the people you know live their lives.')));
}

function channelView(): HTMLElement {
  const s = S(); const p = P();
  const ph = phoneOf(s, p);
  const lock = channelLock(s, p);
  if (lock) return h('div', { class: 'screen phone-app' }, back(), h('div', { class: 'pa-locked' }, h('div', { class: 'pa-big' }, '🎬'), h('p', null, lock)));
  const fc = p.fameCareer;
  if (fc?.kind !== 'creator') {
    return h('div', { class: 'screen phone-app' }, back(),
      h('div', { class: 'pa-locked' }, h('div', { class: 'pa-big' }, '🎬'), h('h3', null, 'Start a channel'), h('p', null, startChannelLock(s, p) ?? `Pick what your channel is about. Videos only earn money once you reach 1,000 subscribers.${p.job ? ' With a job, it will be a side hustle — less time to film.' : ''}`)),
      h('div', { class: 'pa-compose center' }, CHANNEL_NICHES.map((n) => btn(n, () => act(() => startChannel(S(), P(), n), { title: 'New channel' }), { cls: 'small', disabled: startChannelLock(s, p) ?? false }))));
  }
  const ch = ph.channel ?? { videos: [], lifetime: 0, strikes: 0 };
  const topics = channelTopics(s, p);
  const topic = topics.includes(app.query.vtopic ?? '') ? app.query.vtopic! : topics[0]!;
  const effort = Number(app.query.veffort ?? 1);
  const g = gear(s, p);
  const vl = videoLock(s, p, effort);
  const views = ch.videos.reduce((a, v) => a + v.views, 0);
  return h('div', { class: 'screen phone-app' }, back(),
    h('div', { class: 'pa-stats' },
      h('div', null, h('b', null, fc.fans.toLocaleString()), h('small', null, 'Subscribers')),
      h('div', null, h('b', null, views.toLocaleString()), h('small', null, 'Total views')),
      h('div', null, h('b', null, money(s, ch.lifetime)), h('small', null, fc.fans >= 1000 ? 'Earned' : 'Earning at 1,000 subs'))),
    ch.terminated ? h('p', { class: 'pa-warn' }, 'Your channel was terminated after three strikes.') : ch.strikes ? h('p', { class: 'pa-warn' }, `⚠️ ${ch.strikes} strike${ch.strikes > 1 ? 's' : ''} — three and the channel is gone.`) : null,
    h('div', { class: 'pa-section' }, h('h4', null, `Make a video · ${Math.max(0, slotsFor(s, p) - slotsUsed(s))} of ${slotsFor(s, p)} production days left this year`),
      h('div', { class: 'pa-compose' }, topics.map((tp) => h('button', { type: 'button', class: `chip ${tp === topic ? 'on' : ''}`, onclick: () => { app.query.vtopic = tp; app.render(); } }, tp))),
      h('div', { class: 'seg pa-seg' }, EFFORTS.map((e) => h('button', { type: 'button', class: e.id === effort ? 'on' : '', onclick: () => { app.query.veffort = String(e.id); app.render(); } }, `${e.label} · ${e.slots}d`))),
      h('p', { class: 'muted small' }, `Trending this year: ${trendOf(s)}. Risky topics (pranks, drama) get more views — and can get you strikes.`),
      btn('⬆️ Film, edit & upload', () => act(() => makeVideo(S(), P(), topic, effort), { title: 'Uploaded' }), { cls: 'primary block', disabled: vl ?? false })),
    h('div', { class: 'pa-section' }, h('h4', null, 'Your gear'), g.length ? h('ul', { class: 'pa-gear' }, g.map((x) => h('li', null, x.name, h('b', null, `+${x.bonus}`)))) : h('p', { class: 'muted' }, 'Just your phone. A camera, microphone or editing computer makes better videos.')),
    h('div', { class: 'pa-section' }, h('h4', null, `Videos · ${ch.videos.length}`),
      ch.videos.length ? ch.videos.slice(0, 30).map((v) => h('div', { class: 'pa-video' },
        h('span', { class: 'pa-thumb' }, v.viral ? '🔥' : v.q >= 70 ? '⭐' : '▶️'),
        h('span', { class: 'pa-tt' }, h('b', null, v.title), h('small', null, `${v.views.toLocaleString()} views · ${v.likes.toLocaleString()} likes · quality ${v.q} · ${ago(v.y)}${v.earned ? ` · ${money(s, v.earned)}` : ''}`),
          v.comments?.length ? h('em', null, `“${v.comments[0]!.t}”`) : null))) : h('p', { class: 'muted' }, 'No videos yet.')));
}

function datingView(): HTMLElement {
  const s = S(); const p = P();
  const ph = phoneOf(s, p);
  const lock = datingLock(s, p);
  if (lock) return h('div', { class: 'screen phone-app' }, back(), h('div', { class: 'pa-locked' }, h('div', { class: 'pa-big' }, '💘'), h('p', null, lock)));
  const d = ph.dating;
  if (!d) {
    return h('div', { class: 'screen phone-app' }, back(),
      h('div', { class: 'pa-locked' }, h('div', { class: 'pa-big' }, '💘'), h('h3', null, 'Make a profile'), h('p', null, 'Who are you looking for? Beware: not everyone online is who they say they are.')),
      h('div', { class: 'pa-compose center' },
        btn('Men', () => act(() => datingSetup(S(), P(), 'male'), { quiet: true }), { cls: 'small' }),
        btn('Women', () => act(() => datingSetup(S(), P(), 'female'), { quiet: true }), { cls: 'small' }),
        btn('Everyone', () => act(() => datingSetup(S(), P(), 'any'), { quiet: true }), { cls: 'small' })));
  }
  const cand = d.deck.map((id) => s.people[id]).find((x): x is Person => !!x);
  const partner = Object.entries(p.rels).find(([id, r]) => ['partner', 'fiance', 'spouse'].includes(r.kind) && s.people[id]?.alive);
  const matches = Object.entries(d.matches).map(([id, m]) => [s.people[id], m, id] as const).filter(([o]) => !!o);
  return h('div', { class: 'screen phone-app' }, back(),
    partner ? h('p', { class: 'pa-warn' }, `⚠️ You are with ${s.people[partner[0]]!.first}. If they find out you’re on here…`) : null,
    cand ? h('div', { class: 'pa-card' },
      h('div', { class: 'pa-photo', html: avatarSvg(cand, ageOf(s, cand), { size: 180 }) }),
      h('h3', null, `${cand.first}, ${ageOf(s, cand)}`),
      h('p', { class: 'muted' }, `${cand.city} · ${profileBio(s, cand)}`),
      h('div', { class: 'pa-swipe' },
        h('button', { type: 'button', class: 'no', 'aria-label': 'Pass', onclick: () => quick(() => swipe(S(), P(), cand.id, false)) }, '✖'),
        h('button', { type: 'button', class: 'yes', 'aria-label': 'Like', onclick: () => quick(() => swipe(S(), P(), cand.id, true)) }, '❤'))) : h('p', { class: 'muted center' }, 'No one new nearby. Try again next year.'),
    h('div', { class: 'pa-section' }, h('h4', null, `Matches · ${matches.length}`),
      matches.length ? matches.map(([o, m, id]) => {
        const al = askOutLock(s, p, id);
        return h('div', { class: 'pa-match' },
          h('div', { class: 'pa-chathead' }, face(o, 44), h('span', { class: 'pa-tt' }, h('b', null, `${o!.first}, ${ageOf(s, o!)}`), h('small', null, m.ghosted ? 'Gone quiet' : `Spark ${m.spark}%`)),
            h('div', { class: 'bar' }, h('i', { style: `width:${m.spark}%` }))),
          h('div', { class: 'msgs small' }, m.msgs.slice(-4).map((x) => h('div', { class: `bub ${x.from}` }, x.t))),
          m.asked ? h('div', { class: 'pa-compose' },
            btn(`Send ${money(s, m.asked)}`, () => act(() => sendScamMoney(S(), P(), id, true), { title: 'Sent' }), { cls: 'small' }),
            btn('Refuse', () => quick(() => sendScamMoney(S(), P(), id, false)), { cls: 'small primary' }))
            : m.ghosted ? h('div', { class: 'pa-compose' }, btn('Remove', () => quick(() => unmatch(S(), P(), id)), { cls: 'small' }))
            : h('div', { class: 'pa-compose' },
              OPENERS.map((x) => btn(x.label, () => quick(() => matchChat(S(), P(), id, x.id)), { cls: 'small' })),
              btn('🍷 Ask on a date', () => act(() => appDate(S(), P(), id), { title: 'First date' }), { cls: 'small primary', disabled: al ?? false }),
              btn('Unmatch', () => quick(() => unmatch(S(), P(), id)), { cls: 'small ghost' })));
      }) : h('p', { class: 'muted' }, 'No matches yet. Swipe right on people you like.')));
}

/** The unread badge for menus and the home screen. */
export function phoneBadge(): number {
  const s = S(); const p = P();
  if (!s || !p || phoneLock(s, p)) return 0;
  const ph = s.phone?.[p.id];
  return ph ? ph.unread + Object.values(ph.threads).reduce((a, t) => a + t.filter((m) => m.ask?.open && m.read).length, 0) : 0;
}
