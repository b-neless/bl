// Tudor London screens: the year’s choices and the people you know.
// Rules live in src/engine/tudor/life.ts; this only shows them.
import type { Person } from '../../engine/types.js';
import { ageOf, fullName, person } from '../../engine/core.js';
import { TS, tdActions, tdAct, tdYear, tdView, newTdGame, yearLabel, placeName, type TdAction } from '../../engine/tudor/life.js';
import { TD_CLASS_NAME, TD_FAITH_NAME, type TdClass, type TdFaith } from '../../content/tudor.js';
import { h, btn, svg, ti, meter } from '../dom.js';
import { I } from '../icons.js';
import { app, S, P, act, modal, go, showPending } from '../app.js';
import { playShift } from './shift.js';
import { talkDialog } from './world2.js';
import { avatarSvg } from '../avatar.js';
import { startGame } from './meta.js';
import { phoneRomeHeader } from './phone.js';

const GROUP_ICON: Record<string, [string, string]> = {
  Now: [I.bolt, 'var(--tomato-d)'], Work: [I.hammer, 'var(--amber-d)'], 'Choose a trade': [I.work, 'var(--amber-d)'], 'Find work': [I.work, 'var(--amber-d)'], Moving: [I.forward, '#0E7490'], Apprenticeship: [I.school, '#B45309'], 'The realm': [I.crown, '#1E40AF'], Votes: [I.ballot, '#7C3AED'], 'The Fleet': [I.lock, '#475569'], Faith: [I.book, '#0F766E'], Careers: [I.badge, '#065F46'],
  War: [I.shield, '#991B1B'], 'The town': [I.building, '#92400E'], 'Home & family': [I.heart, 'var(--rose-d)'],
};

function doAct(a: TdAction): void {
  const s = S(); const p = P();
  let r = '';
  act(() => { r = tdAct(s, p, a.id); return ''; }, { quiet: true });
  if (r === 'PLAYHOUSE') { playShift('playhouse'); return; }
  if (r === 'VOYAGE') { playShift('voyage'); return; }
  if (r === 'MUSTER') { playShift('muster'); return; }
  if (r === 'CONTINUE') { playShift(s.shift?.kind === 'playhouse' ? 'playhouse' : s.shift?.kind === 'voyage' ? 'voyage' : 'muster'); return; }
  if (!P().alive) { go('death'); return; }
  modal({ title: a.label, body: h('p', { class: 'event-text' }, r), tone: /lost|died|Somebody|chose another/i.test(r) ? 'bad' : 'neutral', actions: [{ label: 'Continue', cls: 'primary' }] });
}

/** The year turns. */
export function tdAgeUI(): void {
  const s = S();
  // the year waits until this year’s choices are made
  if (s.pending.length) { showPending(); return; }
  let news: string[] = [];
  act(() => { news = tdYear(s); return ''; }, { quiet: true });
  if (!P().alive) { go('death'); return; }
  modal({
    title: `${yearLabel(s.year)} · age ${ageOf(s, P())}`,
    emoji: '👑',
    body: news.length ? h('div', { class: 'stack' }, news.slice(0, 8).map((n) => h('p', { class: 'event-text' }, n))) : h('p', { class: 'event-text' }, 'A quiet year.'),
    actions: [{ label: 'Continue', cls: 'primary', onClick: () => setTimeout(() => { if (S().pending.length) showPending(); }, 80) }],
  });
}

function actionGrid(acts: TdAction[]): HTMLElement {
  const groups = [...new Set(acts.map((a) => a.group))];
  return h('div', { class: 'stack' }, groups.map((g) => {
    const [ic, c] = GROUP_ICON[g] ?? [I.star, 'var(--slate-d)'];
    return h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(ic, c), h('h3', null, g)),
      h('div', { class: 'act-grid' }, acts.filter((a) => a.group === g).map((a) => h('div', { class: `act-row ${a.locked ? 'locked' : ''}` },
        btn(a.label, () => doAct(a), { cls: `small block ${a.id === 't_continue' ? 'primary' : ''}`, disabled: a.locked ?? false, title: a.locked ?? a.hint }),
        a.locked && a.locked !== 'Done this year.' ? h('small', { class: 'muted' }, a.locked) : a.hint ? h('small', { class: 'muted' }, a.hint) : null))));
  }));
}

export function tdScreen(): HTMLElement {
  const s = S(); const p = P();
  if (!p.alive) { go('death'); return h('div'); }
  const v = tdView(s);
  return h('div', { class: 'screen stack' },
    ...(app.settings.ui === 'phone' ? phoneRomeHeader() : []),
    h('div', { class: 'panel tud-hero' },
      h('div', { class: 'panel-head' }, h('span', { class: 'rb-emo' }, '👑'), h('div', { style: 'flex:1' }, h('h3', null, `${v.year} · ${v.place}`), h('div', { class: 'muted small' }, [v.ruler, v.cls.split(' — ')[0]].filter(Boolean).join(' · ')))),
      h('div', { class: 'row wrap' },
        h('span', { class: 'chip' }, `🙏 ${v.faith}`),
        v.dissent ? h('span', { class: 'chip bad' }, `⚖️ the Crown is ${v.crown}`) : null,
        v.prison ? h('span', { class: 'chip bad' }, '🔒 the Fleet') : null,
        v.learned ? h('span', { class: 'chip' }, '📜 Latin') : null,
        v.studying ? h('span', { class: 'chip' }, `📜 at school until ${v.studying}`) : null,
        v.apprentice ? h('span', { class: 'chip' }, `🧰 apprentice ${v.apprentice.trade.toLowerCase()} until ${v.apprentice.until}`) : null,
        v.freeman ? h('span', { class: 'chip' }, '🗝️ freeman of the City') : null,
        v.side ? h('span', { class: 'chip' }, v.side === 'parliament' ? '🟠 for Parliament' : '🔴 for the King') : null,
        v.trade ? h('span', { class: 'chip' }, `🔨 ${v.trade.name} · skill ${Math.round(v.trade.skill)}`) : null,
        v.career ? h('span', { class: 'chip' }, `⭐ ${v.career}`) : null,
        v.war ? h('span', { class: 'chip bad' }, `⚔️ ${v.war.name}`) : null,
        v.hard ? h('span', { class: 'chip bad' }, '🥀 hard times') : null),
      meter('Standing', v.standing, I.crown, 'var(--sun-d)'),
      h('p', { class: 'muted small' }, [v.shows ? `${v.shows} performance${v.shows === 1 ? '' : 's'}` : '', v.voyages ? `${v.voyages} voyage${v.voyages === 1 ? '' : 's'}` : '', v.campaigns ? `${v.campaigns} campaign${v.campaigns === 1 ? '' : 's'}` : ''].filter(Boolean).join(' · '))),
    v.news.length ? h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.calendar, 'var(--violet-d)'), h('h3', null, 'This year')), ...v.news.slice(0, 6).map((n) => h('p', { class: 'small' }, n))) : null,
    actionGrid(tdActions(s, p)),
    h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.forward, 'var(--slate-d)'), h('h3', null, 'The year turns')),
      h('p', { class: 'muted small' }, 'When you are ready, let the year turn: the harvest and the quarter days, the price of bread, Christmas and May Day, and the news from Whitehall and Westminster.'),
      btn(`End ${yearLabel(s.year)}`, () => tdAgeUI(), { cls: 'primary', icon: svg(I.forward) })));
}

function personRow(o: Person, role?: string): HTMLElement {
  const s = S();
  const r = P().rels[o.id];
  return h('div', { class: 'li' }, h('span', { html: avatarSvg(o, ageOf(s, o), { size: 40, dead: !o.alive }) }),
    h('div', { style: 'flex:1;min-width:0' }, h('b', null, fullName(o)), h('div', { class: 'muted small' }, [role ?? r?.kind ?? '', o.alive ? `${ageOf(s, o)}` : `died ${yearLabel(o.deathYear ?? s.year)}`, o.trade ?? '', r ? `fondness ${Math.round(r.aff)}` : ''].filter(Boolean).join(' · '))),
    o.alive && ageOf(s, o) >= 4 ? btn('Talk', () => talkDialog(o.id), { cls: 'small dark', icon: svg(I.chat) }) : null);
}

export function tdPeopleScreen(): HTMLElement {
  const s = S(); const p = P();
  void TS(s);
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

export function tdNewLifeDialog(): void {
  const f = { gender: 'male' as 'male' | 'female', cls: 'craftsman' as TdClass, faith: 'catholic' as TdFaith, start: 'youth' as 'born' | 'youth' | 'adult', history: 'historical' as 'historical' | 'alternate' };
  const sel = (label: string, opts: [string, string][], on: (v: string) => void, val?: string) => h('label', { class: 'field' }, h('span', null, label), (() => { const e = h('select', null, opts.map(([v, t]) => h('option', { value: v, selected: v === val || undefined }, t))) as HTMLSelectElement; e.onchange = () => on(e.value); return e; })());
  const nameIn = h('input', { type: 'text', placeholder: 'Leave blank for a name of the time', maxlength: '20' }) as HTMLInputElement;
  const body = h('div', { class: 'stack' },
    h('p', null, 'London, 1530: King Henry wants a son and an annulment, and Cardinal Wolsey has failed to get him one. Ahead: the break with Rome and the dissolution of the monasteries, the fires of Smithfield under Mary, Elizabeth and the Armada, the Globe, the Gunpowder Plot, the Mayflower, the Civil War and the King’s head, the plague and the Great Fire, and the Glorious Revolution.'),
    h('p', { class: 'muted small' }, 'A year at a time: a Southwark tenement, a Cheapside shop, a mercer’s house, a Middlesex farm or a manor in Kent; serve seven years as an apprentice and win the freedom of the City; play at the Globe and sail with Drake (both played as cards); go to war (played as cards); rise from freeman to Lord Mayor, or from the Inns of Court to the woolsack. The Crown changed its faith four times in thirty years, and expected you to change with it; women could not join most guilds, and boys played the women on stage until 1660.'),
    h('label', { class: 'field' }, h('span', null, 'First name'), nameIn),
    sel('Gender', [['male', 'Man'], ['female', 'Woman']], (v) => { f.gender = v as 'male' | 'female'; }),
    sel('Family', (['labourer', 'craftsman', 'merchant', 'yeoman', 'gentry'] as TdClass[]).map((c) => [c, TD_CLASS_NAME[c]] as [string, string]), (v) => { f.cls = v as TdClass; }, 'craftsman'),
    sel('Faith', (['catholic', 'protestant'] as TdFaith[]).map((x) => [x, TD_FAITH_NAME[x]] as [string, string]), (v) => { f.faith = v as TdFaith; }),
    sel('Start', [['youth', 'Aged 16'], ['adult', 'Aged 20'], ['born', 'Born this year']], (v) => { f.start = v as typeof f.start; }),
    sel('History', [['historical', 'Historical — Henry VIII, Elizabeth, the Civil War, the Fire…'], ['alternate', 'Alternate history — your own wars']], (v) => { f.history = v as typeof f.history; }));
  modal({ title: 'Tudor London', emoji: '👑', wide: true, body, actions: [{ label: 'Cancel' }, { label: 'Begin', cls: 'primary', onClick: () => {
    const s = newTdGame({ ...(nameIn.value.trim() ? { first: nameIn.value.trim().slice(0, 20) } : {}), gender: f.gender, cls: f.cls, faith: f.faith, start: f.start, history: f.history });
    startGame(s);
    app.screen = 'tudor';
    app.render();
  } }] });
}

export function tdHeader(): string {
  const s = S();
  const g = TS(s);
  return `${yearLabel(s.year)} · ${placeName(s, g)} · ${TD_FAITH_NAME[g.faith]}`;
}
