// Heian-kyō screens: the year’s choices and the people you know.
// Rules live in src/engine/heian/life.ts; this only shows them.
import type { Person } from '../../engine/types.js';
import { ageOf, fullName, person } from '../../engine/core.js';
import { HNS, hnActions, hnAct, hnYear, hnView, newHnGame, yearLabel, placeName, type HnAction } from '../../engine/heian/life.js';
import { HN_CLASS_NAME, HN_FAITH_NAME, type HnClass, type HnFaith } from '../../content/heian.js';
import { h, btn, svg, ti, meter } from '../dom.js';
import { I } from '../icons.js';
import { app, S, P, act, modal, go, showPending } from '../app.js';
import { playShift } from './shift.js';
import { talkDialog } from './world2.js';
import { avatarSvg } from '../avatar.js';
import { startGame } from './meta.js';
import { phoneRomeHeader } from './phone.js';

const GROUP_ICON: Record<string, [string, string]> = {
  Now: [I.bolt, 'var(--tomato-d)'], Work: [I.hammer, 'var(--amber-d)'], 'Choose a trade': [I.work, 'var(--amber-d)'], 'Find work': [I.work, 'var(--amber-d)'], Moving: [I.forward, '#0E7490'], 'The court': [I.moon, '#6D28D9'], Faith: [I.sun, '#0F766E'], Careers: [I.badge, '#065F46'],
  War: [I.shield, '#991B1B'], 'The town': [I.building, '#92400E'], 'Home & family': [I.heart, 'var(--rose-d)'],
};

function doAct(a: HnAction): void {
  const s = S(); const p = P();
  let r = '';
  act(() => { r = hnAct(s, p, a.id); return ''; }, { quiet: true });
  if (r === 'UTAAWASE') { playShift('utaawase'); return; }
  if (r === 'KEMARI') { playShift('kemari'); return; }
  if (r === 'YUMIYA') { playShift('yumiya'); return; }
  if (r === 'CONTINUE') { playShift(s.shift?.kind === 'utaawase' ? 'utaawase' : s.shift?.kind === 'kemari' ? 'kemari' : 'yumiya'); return; }
  if (!P().alive) { go('death'); return; }
  modal({ title: a.label, body: h('p', { class: 'event-text' }, r), tone: /lost|died|Somebody|chose another/i.test(r) ? 'bad' : 'neutral', actions: [{ label: 'Continue', cls: 'primary' }] });
}

/** The year turns. */
export function hnAgeUI(): void {
  const s = S();
  // the year waits until this year’s choices are made
  if (s.pending.length) { showPending(); return; }
  let news: string[] = [];
  act(() => { news = hnYear(s); return ''; }, { quiet: true });
  if (!P().alive) { go('death'); return; }
  modal({
    title: `${yearLabel(s.year)} · age ${ageOf(s, P())}`,
    emoji: '🌸',
    body: news.length ? h('div', { class: 'stack' }, news.slice(0, 8).map((n) => h('p', { class: 'event-text' }, n))) : h('p', { class: 'event-text' }, 'A quiet year.'),
    actions: [{ label: 'Continue', cls: 'primary', onClick: () => setTimeout(() => { if (S().pending.length) showPending(); }, 80) }],
  });
}

function actionGrid(acts: HnAction[]): HTMLElement {
  const groups = [...new Set(acts.map((a) => a.group))];
  return h('div', { class: 'stack' }, groups.map((g) => {
    const [ic, c] = GROUP_ICON[g] ?? [I.star, 'var(--slate-d)'];
    return h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(ic, c), h('h3', null, g)),
      h('div', { class: 'act-grid' }, acts.filter((a) => a.group === g).map((a) => h('div', { class: `act-row ${a.locked ? 'locked' : ''}` },
        btn(a.label, () => doAct(a), { cls: `small block ${a.id === 'hn_continue' ? 'primary' : ''}`, disabled: a.locked ?? false, title: a.locked ?? a.hint }),
        a.locked && a.locked !== 'Done this year.' ? h('small', { class: 'muted' }, a.locked) : a.hint ? h('small', { class: 'muted' }, a.hint) : null))));
  }));
}

export function hnScreen(): HTMLElement {
  const s = S(); const p = P();
  if (!p.alive) { go('death'); return h('div'); }
  const v = hnView(s);
  return h('div', { class: 'screen stack' },
    ...(app.settings.ui === 'phone' ? phoneRomeHeader() : []),
    h('div', { class: 'panel hn-hero' },
      h('div', { class: 'panel-head' }, h('span', { class: 'rb-emo' }, '🌸'), h('div', { style: 'flex:1' }, h('h3', null, `${v.year} · ${v.place}`), h('div', { class: 'muted small' }, [v.ruler, v.cls.split(' — ')[0]].filter(Boolean).join(' · ')))),
      h('div', { class: 'row wrap' },
        h('span', { class: 'chip' }, `🙏 ${v.faith}`),
        v.taboo ? h('span', { class: 'chip' }, `🧭 closed direction: ${v.taboo}`) : null,
        v.governing ? h('span', { class: 'chip' }, `🏯 governor until ${v.governing}`) : null,
        v.tonsure ? h('span', { class: 'chip' }, '🪷 retired from the world') : null,
        v.studying ? h('span', { class: 'chip' }, `🖌️ studying until ${v.studying}`) : null,
        v.letters ? h('span', { class: 'chip' }, '📜 has letters') : null,
        v.trade ? h('span', { class: 'chip' }, `🔨 ${v.trade.name} · skill ${Math.round(v.trade.skill)}`) : null,
        v.career ? h('span', { class: 'chip' }, `⭐ ${v.career}`) : null,
        v.war ? h('span', { class: 'chip bad' }, `⚔️ ${v.war.name}`) : null,
        v.hard ? h('span', { class: 'chip bad' }, '🥀 hard times') : null),
      meter('Standing', v.standing, I.crown, 'var(--sun-d)'),
      h('p', { class: 'muted small' }, [v.poems ? `${v.poems} poetry contest${v.poems === 1 ? '' : 's'}` : '', v.kemari ? `${v.kemari} game${v.kemari === 1 ? '' : 's'} of kemari` : '', v.battles ? `${v.battles} campaign${v.battles === 1 ? '' : 's'}` : ''].filter(Boolean).join(' · '))),
    v.news.length ? h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.calendar, 'var(--violet-d)'), h('h3', null, 'This year')), ...v.news.slice(0, 6).map((n) => h('p', { class: 'small' }, n))) : null,
    actionGrid(hnActions(s, p)),
    h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.forward, 'var(--slate-d)'), h('h3', null, 'The year turns')),
      h('p', { class: 'muted small' }, 'When you are ready, let the year turn: the Spring Appointments, the Kamo festival, the cuckoo, the autumn moon, the first snow, and the purification at the year’s end.'),
      btn(`End ${yearLabel(s.year)}`, () => hnAgeUI(), { cls: 'primary', icon: svg(I.forward) })));
}

function personRow(o: Person, role?: string): HTMLElement {
  const s = S();
  const r = P().rels[o.id];
  return h('div', { class: 'li' }, h('span', { html: avatarSvg(o, ageOf(s, o), { size: 40, dead: !o.alive }) }),
    h('div', { style: 'flex:1;min-width:0' }, h('b', null, fullName(o)), h('div', { class: 'muted small' }, [role ?? r?.kind ?? '', o.alive ? `${ageOf(s, o)}` : `died ${yearLabel(o.deathYear ?? s.year)}`, o.trade ?? '', r ? `fondness ${Math.round(r.aff)}` : ''].filter(Boolean).join(' · '))),
    o.alive && ageOf(s, o) >= 4 ? btn('Talk', () => talkDialog(o.id), { cls: 'small dark', icon: svg(I.chat) }) : null);
}

export function hnPeopleScreen(): HTMLElement {
  const s = S(); const p = P();
  void HNS(s);
  const known = Object.keys(p.rels).map((id) => person(s, id)).filter((x): x is Person => !!x);
  const fam = known.filter((o) => ['parent', 'child', 'spouse', 'sibling', 'ex'].includes(p.rels[o.id]!.kind));
  const patron = known.filter((o) => p.rels[o.id]!.kind === 'boss');
  const others = known.filter((o) => !fam.includes(o) && !patron.includes(o));
  return h('div', { class: 'screen stack' },
    h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.heart, 'var(--rose-d)'), h('h3', null, 'The house')),
      fam.length ? h('div', { class: 'list' }, fam.filter((o) => o.alive).map((o) => personRow(o))) : h('p', { class: 'muted' }, 'You have no family left.')),
    patron.length ? h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.crown, 'var(--sun-d)'), h('h3', null, 'A patron')), h('div', { class: 'list' }, patron.map((o) => personRow(o, 'patron')))) : null,
    h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.people, 'var(--teal-d)'), h('h3', null, 'Neighbours and friends')),
      h('div', { class: 'list' }, others.filter((o) => o.alive).map((o) => personRow(o)))),
    h('details', { class: 'panel collapsible' }, h('summary', { class: 'panel-head', style: 'cursor:pointer;list-style:none' }, ti(I.tomb, 'var(--slate-d)'), h('h3', null, 'The cemetery')),
      h('div', { class: 'list' }, known.filter((o) => !o.alive).map((o) => personRow(o)))));
}

export function hnNewLifeDialog(): void {
  const f = { gender: 'female' as 'male' | 'female', cls: 'zuryo' as HnClass, faith: '' as HnFaith | '', start: 'youth' as 'born' | 'youth' | 'adult', history: 'historical' as 'historical' | 'alternate' };
  const sel = (label: string, opts: [string, string][], on: (v: string) => void, val?: string) => h('label', { class: 'field' }, h('span', null, label), (() => { const e = h('select', null, opts.map(([v, t]) => h('option', { value: v, selected: v === val || undefined }, t))) as HTMLSelectElement; e.onchange = () => on(e.value); return e; })());
  const nameIn = h('input', { type: 'text', placeholder: 'Leave blank for a name of the time', maxlength: '20' }) as HTMLInputElement;
  const body = h('div', { class: 'stack' },
    h('p', null, 'Heian-kyō, AD 990: the capital of peace and tranquillity, in the reign of the boy emperor Ichijō, with the Fujiwara regents behind the blinds. Ahead: the salons of the Empresses Teishi and Shōshi, The Pillow Book and The Tale of Genji, the epidemic of 995, Michinaga’s full moon, the wars in the north, the Latter Day of the Law, and the retired emperors.'),
    h('p', { class: 'muted small' }, 'A year at a time: a Fujiwara family, a family of the middle rank, a warrior family of the east, craftsmen of the capital, or farmers on an estate; compete in poetry contests and play kemari (both played as cards); ride with the Minamoto to war (played as cards); climb the court ranks, or win a provincial governorship at the Spring Appointments. Rank was birth; only men held office, though the ladies-in-waiting wrote the books everyone read; and the yin-yang masters closed a direction every year.'),
    h('label', { class: 'field' }, h('span', null, 'First name'), nameIn),
    sel('Gender', [['female', 'Woman'], ['male', 'Man']], (v) => { f.gender = v as 'male' | 'female'; }),
    sel('Family', (['kuge', 'zuryo', 'bushi', 'artisan', 'farmer'] as HnClass[]).map((c) => [c, HN_CLASS_NAME[c]] as [string, string]), (v) => { f.cls = v as HnClass; }, 'zuryo'),
    sel('Faith', [['', 'The family’s own'], ...(['tendai', 'shingon', 'pureland', 'kami'] as HnFaith[]).map((x) => [x, HN_FAITH_NAME[x]] as [string, string])], (v) => { f.faith = v as HnFaith | ''; }),
    sel('Start', [['youth', 'Aged 16'], ['adult', 'Aged 20'], ['born', 'Born this year']], (v) => { f.start = v as typeof f.start; }),
    sel('History', [['historical', 'Historical — Michinaga, the empresses, Genji, the Minamoto…'], ['alternate', 'Alternate history — your own wars']], (v) => { f.history = v as typeof f.history; }));
  modal({ title: 'Heian-kyō', emoji: '🌸', wide: true, body, actions: [{ label: 'Cancel' }, { label: 'Begin', cls: 'primary', onClick: () => {
    const s = newHnGame({ ...(nameIn.value.trim() ? { first: nameIn.value.trim().slice(0, 20) } : {}), gender: f.gender, cls: f.cls, ...(f.faith ? { faith: f.faith } : {}), start: f.start, history: f.history });
    startGame(s);
    app.screen = 'heian';
    app.render();
  } }] });
}

export function hnHeader(): string {
  const s = S();
  const g = HNS(s);
  return `${yearLabel(s.year)} · ${placeName(s, g)} · ${HN_FAITH_NAME[g.faith].split(',')[0]}`;
}
