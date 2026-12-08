// Victorian London screens: the year’s choices and the people you know.
// Rules live in src/engine/victorian/life.ts; this only shows them.
import type { Person } from '../../engine/types.js';
import { ageOf, fullName, person } from '../../engine/core.js';
import { VS, vicActions, vicAct, vicYear, vicView, newVicGame, yearLabel, type VicAction } from '../../engine/victorian/life.js';
import { VIC_CLASS_NAME, VIC_FAITH_NAME, type VicClass, type VicFaith } from '../../content/victorian.js';
import { h, btn, svg, ti, meter } from '../dom.js';
import { I } from '../icons.js';
import { app, S, P, act, modal, go, showPending } from '../app.js';
import { playShift } from './shift.js';
import { talkDialog } from './world2.js';
import { avatarSvg } from '../avatar.js';
import { startGame } from './meta.js';
import { phoneRomeHeader } from './phone.js';

const GROUP_ICON: Record<string, [string, string]> = {
  Now: [I.bolt, 'var(--tomato-d)'], Work: [I.hammer, 'var(--amber-d)'], 'Choose a trade': [I.work, 'var(--amber-d)'], Careers: [I.crown, '#1E3A8A'],
  War: [I.shield, '#B23A2E'], Votes: [I.ballot, '#7C3AED'], London: [I.building, '#475569'], 'Home & family': [I.heart, 'var(--rose-d)'],
};

function doAct(a: VicAction): void {
  const s = S(); const p = P();
  let r = '';
  act(() => { r = vicAct(s, p, a.id); return ''; }, { quiet: true });
  if (r === 'REDCOAT') { playShift('redcoat'); return; }
  if (r === 'BEAT') { playShift('beat'); return; }
  if (r === 'CONTINUE') { playShift(s.shift?.kind === 'beat' ? 'beat' : 'redcoat'); return; }
  if (!P().alive) { go('death'); return; }
  modal({ title: a.label, body: h('p', { class: 'event-text' }, r), tone: /lost|died|fell|preferred|defeated|arrested|Holloway|shouted down|not this year/i.test(r) ? 'bad' : 'neutral', actions: [{ label: 'Continue', cls: 'primary' }] });
}

/** The year turns. */
export function vicAgeUI(): void {
  const s = S();
  // the year waits until this year’s choices are made
  if (s.pending.length) { showPending(); return; }
  let news: string[] = [];
  act(() => { news = vicYear(s); return ''; }, { quiet: true });
  if (!P().alive) { go('death'); return; }
  modal({
    title: `${yearLabel(s.year)} · age ${ageOf(s, P())}`,
    emoji: '🎩',
    body: news.length ? h('div', { class: 'stack' }, news.slice(0, 8).map((n) => h('p', { class: 'event-text' }, n))) : h('p', { class: 'event-text' }, 'A quiet year.'),
    actions: [{ label: 'Continue', cls: 'primary', onClick: () => setTimeout(() => { if (S().pending.length) showPending(); }, 80) }],
  });
}

function actionGrid(acts: VicAction[]): HTMLElement {
  const groups = [...new Set(acts.map((a) => a.group))];
  return h('div', { class: 'stack' }, groups.map((g) => {
    const [ic, c] = GROUP_ICON[g] ?? [I.star, 'var(--slate-d)'];
    return h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(ic, c), h('h3', null, g)),
      h('div', { class: 'act-grid' }, acts.filter((a) => a.group === g).map((a) => h('div', { class: `act-row ${a.locked ? 'locked' : ''}` },
        btn(a.label, () => doAct(a), { cls: `small block ${a.id === 'v_continue' ? 'primary' : ''}`, disabled: a.locked ?? false, title: a.locked ?? a.hint }),
        a.locked && a.locked !== 'Done this year.' ? h('small', { class: 'muted' }, a.locked) : a.hint ? h('small', { class: 'muted' }, a.hint) : null))));
  }));
}

export function vicScreen(): HTMLElement {
  const s = S(); const p = P();
  if (!p.alive) { go('death'); return h('div'); }
  const v = vicView(s);
  return h('div', { class: 'screen stack' },
    ...(app.settings.ui === 'phone' ? phoneRomeHeader() : []),
    h('div', { class: 'panel vic-hero' },
      h('div', { class: 'panel-head' }, h('span', { class: 'rb-emo' }, '🎩'), h('div', { style: 'flex:1' }, h('h3', null, `${v.year} · London`), h('div', { class: 'muted small' }, [`${v.monarch}`, v.pm ? `Prime Minister: ${v.pm}` : '', v.cls.split(' — ')[0]].filter(Boolean).join(' · ')))),
      h('div', { class: 'row wrap' },
        h('span', { class: 'chip' }, `📍 ${v.district}`),
        h('span', { class: 'chip' }, `⛪ ${v.faith}`),
        v.estate ? h('span', { class: 'chip' }, '🏡 an estate in the country') : null,
        v.trade ? h('span', { class: 'chip' }, `🔨 ${v.trade.name} · skill ${Math.round(v.trade.skill)}`) : null,
        v.career ? h('span', { class: 'chip' }, `👑 ${v.career}`) : null,
        v.vote ? h('span', { class: 'chip' }, '🗳️ you have the vote') : null,
        v.election ? h('span', { class: 'chip' }, '📣 a general election') : null,
        v.war ? h('span', { class: 'chip bad' }, `⚔️ ${v.war.name}`) : null,
        v.hard ? h('span', { class: 'chip bad' }, '🥀 hard times') : null),
      meter('Standing', v.standing, I.crown, 'var(--sun-d)'),
      h('p', { class: 'muted small' }, [v.beats ? `${v.beats} year${v.beats === 1 ? '' : 's'} on the beat` : '', v.campaigns ? `${v.campaigns} campaign${v.campaigns === 1 ? '' : 's'}` : '', v.votes ? `voted ${v.votes} time${v.votes === 1 ? '' : 's'}` : ''].filter(Boolean).join(' · '))),
    v.news.length ? h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.calendar, 'var(--violet-d)'), h('h3', null, 'This year')), ...v.news.slice(0, 6).map((n) => h('p', { class: 'small' }, n))) : null,
    actionGrid(vicActions(s, p)),
    h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.forward, 'var(--slate-d)'), h('h3', null, 'The year turns')),
      h('p', { class: 'muted small' }, 'When you are ready, let the year turn: the wages and the rent, the household fed, Christmas, and the news in the papers.'),
      btn(`End ${yearLabel(s.year)}`, () => vicAgeUI(), { cls: 'primary', icon: svg(I.forward) })));
}

function personRow(o: Person, role?: string): HTMLElement {
  const s = S();
  const r = P().rels[o.id];
  return h('div', { class: 'li' }, h('span', { html: avatarSvg(o, ageOf(s, o), { size: 40, dead: !o.alive }) }),
    h('div', { style: 'flex:1;min-width:0' }, h('b', null, fullName(o)), h('div', { class: 'muted small' }, [role ?? r?.kind ?? '', o.alive ? `${ageOf(s, o)}` : `died ${yearLabel(o.deathYear ?? s.year)}`, o.trade ?? '', r ? `fondness ${Math.round(r.aff)}` : ''].filter(Boolean).join(' · '))),
    o.alive && ageOf(s, o) >= 4 ? btn('Talk', () => talkDialog(o.id), { cls: 'small dark', icon: svg(I.chat) }) : null);
}

export function vicPeopleScreen(): HTMLElement {
  const s = S(); const p = P();
  void VS(s);
  const known = Object.keys(p.rels).map((id) => person(s, id)).filter((x): x is Person => !!x);
  const fam = known.filter((o) => ['parent', 'child', 'spouse', 'sibling', 'ex'].includes(p.rels[o.id]!.kind));
  const patron = known.filter((o) => p.rels[o.id]!.kind === 'boss');
  const others = known.filter((o) => !fam.includes(o) && !patron.includes(o));
  return h('div', { class: 'screen stack' },
    h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.heart, 'var(--rose-d)'), h('h3', null, 'Household')),
      fam.length ? h('div', { class: 'list' }, fam.filter((o) => o.alive).map((o) => personRow(o))) : h('p', { class: 'muted' }, 'You have no family left.')),
    patron.length ? h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.crown, 'var(--sun-d)'), h('h3', null, 'A patron')), h('div', { class: 'list' }, patron.map((o) => personRow(o, 'patron')))) : null,
    h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.people, 'var(--teal-d)'), h('h3', null, 'Neighbours and friends')),
      h('div', { class: 'list' }, others.filter((o) => o.alive).map((o) => personRow(o)))),
    h('details', { class: 'panel collapsible' }, h('summary', { class: 'panel-head', style: 'cursor:pointer;list-style:none' }, ti(I.tomb, 'var(--slate-d)'), h('h3', null, 'The churchyard')),
      h('div', { class: 'list' }, known.filter((o) => !o.alive).map((o) => personRow(o)))));
}

export function vicNewLifeDialog(): void {
  const f = { gender: 'male' as 'male' | 'female', cls: 'labourer' as VicClass, start: 'youth' as 'born' | 'youth' | 'adult', faith: 'anglican' as VicFaith, history: 'historical' as 'historical' | 'alternate' };
  const sel = (label: string, opts: [string, string][], on: (v: string) => void, val?: string) => h('label', { class: 'field' }, h('span', null, label), (() => { const e = h('select', null, opts.map(([v, t]) => h('option', { value: v, selected: v === val || undefined }, t))) as HTMLSelectElement; e.onchange = () => on(e.value); return e; })());
  const nameIn = h('input', { type: 'text', placeholder: 'Leave blank for a name of the time', maxlength: '20' }) as HTMLInputElement;
  const body = h('div', { class: 'stack' },
    h('p', null, 'London, 1840: the largest city in the world and the capital of an empire. Gaslight and fog, railways and rookeries, the workhouse and the music hall. The Queen is twenty and newly married. Ahead: cholera and the Great Exhibition, the Crimea and the sewers, the Underground, the vote for working men, the Ripper, the suffragettes — and in 1914, the war.'),
    h('p', { class: 'muted small' }, 'A year at a time: a barrow, the docks, a trade, a shop or an office; the police beat and the army, both played as cards; domestic service and nursing; Parliament. Women worked, but could not vote until 1918, nor join the police or the army; the workhouse waits for anyone who falls too far.'),
    h('label', { class: 'field' }, h('span', null, 'First name'), nameIn),
    sel('Gender', [['male', 'Man'], ['female', 'Woman']], (v) => { f.gender = v as 'male' | 'female'; }),
    sel('Family', (['labourer', 'artisan', 'shopkeeper', 'professional', 'gentry'] as VicClass[]).map((c) => [c, VIC_CLASS_NAME[c]] as [string, string]), (v) => { f.cls = v as VicClass; }, 'labourer'),
    sel('Faith', (['anglican', 'nonconformist', 'catholic', 'jewish'] as VicFaith[]).map((x) => [x, x === 'catholic' ? 'Catholic (an Irish family)' : x === 'jewish' ? 'Jewish (an East End family)' : VIC_FAITH_NAME[x]] as [string, string]), (v) => { f.faith = v as VicFaith; }),
    sel('Start', [['youth', 'Aged 16'], ['adult', 'Aged 20'], ['born', 'Born this year']], (v) => { f.start = v as typeof f.start; }),
    sel('History', [['historical', 'Historical — the Crimea, the Exhibition, the Reform Acts, the Great War…'], ['alternate', 'Alternate history — your own wars']], (v) => { f.history = v as typeof f.history; }));
  modal({ title: 'Victorian London', emoji: '🎩', wide: true, body, actions: [{ label: 'Cancel' }, { label: 'Begin', cls: 'primary', onClick: () => {
    const s = newVicGame({ ...(nameIn.value.trim() ? { first: nameIn.value.trim().slice(0, 20) } : {}), gender: f.gender, cls: f.cls, start: f.start, faith: f.faith, history: f.history });
    startGame(s);
    app.screen = 'london';
    app.render();
  } }] });
}

export function vicHeader(): string {
  const s = S();
  const g = VS(s);
  return `${yearLabel(s.year)} · ${VIC_CLASS_NAME[g.cls].split(' — ')[0]} · ${VIC_FAITH_NAME[g.faith]}`;
}
