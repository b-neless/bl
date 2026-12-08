// Cusco screens: the year’s choices and the people you know.
// Rules live in src/engine/inca/life.ts; this only shows them.
import type { Person } from '../../engine/types.js';
import { ageOf, fullName, person } from '../../engine/core.js';
import { IS, incaActions, incaAct, incaYear, incaView, newIncaGame, yearLabel, type IncaAction } from '../../engine/inca/life.js';
import { INCA_CLASS_NAME, type IncaClass } from '../../content/inca.js';
import { h, btn, svg, ti, meter } from '../dom.js';
import { I } from '../icons.js';
import { app, S, P, act, modal, go, showPending } from '../app.js';
import { playShift } from './shift.js';
import { talkDialog } from './world2.js';
import { avatarSvg } from '../avatar.js';
import { startGame } from './meta.js';
import { phoneRomeHeader } from './phone.js';

const GROUP_ICON: Record<string, [string, string]> = {
  Now: [I.bolt, 'var(--tomato-d)'], Work: [I.hammer, 'var(--amber-d)'], 'Choose a trade': [I.work, 'var(--amber-d)'], 'Serving the Inca': [I.sun, '#B45309'],
  'War and the road': [I.shield, '#B23A2E'], Cusco: [I.moon, '#6D28D9'], 'Home & family': [I.heart, 'var(--rose-d)'],
};

function doAct(a: IncaAction): void {
  const s = S(); const p = P();
  let r = '';
  act(() => { r = incaAct(s, p, a.id); return ''; }, { quiet: true });
  if (r === 'AWQA') { playShift('awqa'); return; }
  if (r === 'CHASQUI') { playShift('chasqui'); return; }
  if (r === 'CONTINUE') { playShift(s.shift?.kind === 'chasqui' ? 'chasqui' : 'awqa'); return; }
  if (!P().alive) { go('death'); return; }
  modal({ title: a.label, body: h('p', { class: 'event-text' }, r), tone: /lost|died|fell|preferred|bandits/i.test(r) ? 'bad' : 'neutral', actions: [{ label: 'Continue', cls: 'primary' }] });
}

/** The year turns. */
export function incaAgeUI(): void {
  const s = S();
  // the year waits until this year’s choices are made
  if (s.pending.length) { showPending(); return; }
  let news: string[] = [];
  act(() => { news = incaYear(s); return ''; }, { quiet: true });
  if (!P().alive) { go('death'); return; }
  modal({
    title: `${yearLabel(s.year)} · age ${ageOf(s, P())}`,
    emoji: '🏔️',
    body: news.length ? h('div', { class: 'stack' }, news.slice(0, 8).map((n) => h('p', { class: 'event-text' }, n))) : h('p', { class: 'event-text' }, 'A quiet year.'),
    actions: [{ label: 'Continue', cls: 'primary', onClick: () => setTimeout(() => { if (S().pending.length) showPending(); }, 80) }],
  });
}

function actionGrid(acts: IncaAction[]): HTMLElement {
  const groups = [...new Set(acts.map((a) => a.group))];
  return h('div', { class: 'stack' }, groups.map((g) => {
    const [ic, c] = GROUP_ICON[g] ?? [I.star, 'var(--slate-d)'];
    return h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(ic, c), h('h3', null, g)),
      h('div', { class: 'act-grid' }, acts.filter((a) => a.group === g).map((a) => h('div', { class: `act-row ${a.locked ? 'locked' : ''}` },
        btn(a.label, () => doAct(a), { cls: `small block ${a.id === 'i_continue' ? 'primary' : ''}`, disabled: a.locked ?? false, title: a.locked ?? a.hint }),
        a.locked && a.locked !== 'Done this year.' ? h('small', { class: 'muted' }, a.locked) : a.hint ? h('small', { class: 'muted' }, a.hint) : null))));
  }));
}

export function incaScreen(): HTMLElement {
  const s = S(); const p = P();
  if (!p.alive) { go('death'); return h('div'); }
  const v = incaView(s);
  return h('div', { class: 'screen stack' },
    ...(app.settings.ui === 'phone' ? phoneRomeHeader() : []),
    h('div', { class: 'panel inca-hero' },
      h('div', { class: 'panel-head' }, h('span', { class: 'rb-emo' }, v.spanish ? '⛪' : '🏔️'), h('div', { style: 'flex:1' }, h('h3', null, `${v.year} · Cusco`), h('div', { class: 'muted small' }, `The time of ${v.ruler} · ${v.cls.split(' — ')[0]}`))),
      h('div', { class: 'row wrap' },
        h('span', { class: 'chip' }, `📍 ${v.ayllu}`),
        v.land ? h('span', { class: 'chip' }, `🌽 ${v.land} terrace${v.land === 1 ? '' : 's'}`) : null,
        v.trade ? h('span', { class: 'chip' }, `🔨 ${v.trade.name} · skill ${Math.round(v.trade.skill)}`) : null,
        v.career ? h('span', { class: 'chip' }, `👑 ${v.career}`) : null,
        v.baptised ? h('span', { class: 'chip' }, '✝️ baptised') : null,
        v.war ? h('span', { class: 'chip bad' }, `⚔️ ${v.war.name}`) : null,
        v.famine ? h('span', { class: 'chip bad' }, '🥀 a hungry year') : null),
      meter('Standing', v.standing, I.crown, 'var(--sun-d)'),
      h('p', { class: 'muted small' }, [v.runs ? `${v.runs} relay${v.runs === 1 ? '' : 's'} run` : '', v.campaigns ? `${v.campaigns} campaign${v.campaigns === 1 ? '' : 's'}` : ''].filter(Boolean).join(' · '))),
    v.news.length ? h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.calendar, 'var(--violet-d)'), h('h3', null, 'This year')), ...v.news.slice(0, 6).map((n) => h('p', { class: 'small' }, n))) : null,
    actionGrid(incaActions(s, p)),
    h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.forward, 'var(--slate-d)'), h('h3', null, 'The year turns')),
      h('p', { class: 'muted small' }, 'When you are ready, let the year turn: the harvest from the terraces, the household fed, the labour owed, and the news from the Sapa Inca.'),
      btn(`End ${yearLabel(s.year)}`, () => incaAgeUI(), { cls: 'primary', icon: svg(I.forward) })));
}

function personRow(o: Person, role?: string): HTMLElement {
  const s = S();
  const r = P().rels[o.id];
  return h('div', { class: 'li' }, h('span', { html: avatarSvg(o, ageOf(s, o), { size: 40, dead: !o.alive }) }),
    h('div', { style: 'flex:1;min-width:0' }, h('b', null, fullName(o)), h('div', { class: 'muted small' }, [role ?? r?.kind ?? '', o.alive ? `${ageOf(s, o)}` : `died ${yearLabel(o.deathYear ?? s.year)}`, o.trade ?? '', r ? `fondness ${Math.round(r.aff)}` : ''].filter(Boolean).join(' · '))),
    o.alive && ageOf(s, o) >= 4 ? btn('Talk', () => talkDialog(o.id), { cls: 'small dark', icon: svg(I.chat) }) : null);
}

export function incaPeopleScreen(): HTMLElement {
  const s = S(); const p = P();
  void IS(s);
  const known = Object.keys(p.rels).map((id) => person(s, id)).filter((x): x is Person => !!x);
  const fam = known.filter((o) => ['parent', 'child', 'spouse', 'sibling', 'ex'].includes(p.rels[o.id]!.kind));
  const patron = known.filter((o) => p.rels[o.id]!.kind === 'boss');
  const others = known.filter((o) => !fam.includes(o) && !patron.includes(o));
  return h('div', { class: 'screen stack' },
    h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.heart, 'var(--rose-d)'), h('h3', null, 'Household')),
      fam.length ? h('div', { class: 'list' }, fam.filter((o) => o.alive).map((o) => personRow(o))) : h('p', { class: 'muted' }, 'You have no family left.')),
    patron.length ? h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.crown, 'var(--sun-d)'), h('h3', null, 'The kuraka')), h('div', { class: 'list' }, patron.map((o) => personRow(o, 'patron')))) : null,
    h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.people, 'var(--teal-d)'), h('h3', null, 'Neighbours and friends')),
      h('div', { class: 'list' }, others.filter((o) => o.alive).map((o) => personRow(o)))),
    h('details', { class: 'panel collapsible' }, h('summary', { class: 'panel-head', style: 'cursor:pointer;list-style:none' }, ti(I.tomb, 'var(--slate-d)'), h('h3', null, 'The ancestors')),
      h('div', { class: 'list' }, known.filter((o) => !o.alive).map((o) => personRow(o)))));
}

export function incaNewLifeDialog(): void {
  const f = { gender: 'male' as 'male' | 'female', cls: 'farmer' as IncaClass, start: 'youth' as 'born' | 'youth' | 'adult', history: 'historical' as 'historical' | 'alternate' };
  const sel = (label: string, opts: [string, string][], on: (v: string) => void, val?: string) => h('label', { class: 'field' }, h('span', null, label), (() => { const e = h('select', null, opts.map(([v, t]) => h('option', { value: v, selected: v === val || undefined }, t))) as HTMLSelectElement; e.onchange = () => on(e.value); return e; })());
  const nameIn = h('input', { type: 'text', placeholder: 'Leave blank for a name of the time', maxlength: '20' }) as HTMLInputElement;
  const body = h('div', { class: 'stack' },
    h('p', null, 'Cusco, 1500: the navel of Tawantinsuyu, an empire strung along the Andes for three thousand miles by the royal road, with storehouses on every hill and runners carrying knotted-cord messages from one end to the other. Huayna Capac is Sapa Inca. In twenty-seven years a plague will come out of the north, ahead of the strangers who brought it.'),
    h('p', { class: 'muted small' }, 'A year at a time: farm the terraces, herd llamas, weave, work metal or stone; serve the Inca in war or as a quipu-keeper; run as a chasqui; be chosen as an aclla. There was no money — your household owed labour, and in bad years the storehouses fed you. Women farmed, wove and brewed and could be chosen as aclla, but did not go to war or keep the quipus.'),
    h('label', { class: 'field' }, h('span', null, 'Name'), nameIn),
    sel('Gender', [['male', 'Man'], ['female', 'Woman']], (v) => { f.gender = v as 'male' | 'female'; }),
    sel('Family', (['farmer', 'herder', 'artisan', 'kuraka', 'noble'] as IncaClass[]).map((c) => [c, INCA_CLASS_NAME[c]] as [string, string]), (v) => { f.cls = v as IncaClass; }, 'farmer'),
    sel('Start', [['youth', 'Aged 16'], ['adult', 'Aged 20'], ['born', 'Born this year']], (v) => { f.start = v as typeof f.start; }),
    sel('History', [['historical', 'Historical — Huayna Capac, the war of the brothers, Cajamarca, the siege…'], ['alternate', 'Alternate history — no strangers come']], (v) => { f.history = v as typeof f.history; }));
  modal({ title: 'The Inca empire', emoji: '🏔️', wide: true, body, actions: [{ label: 'Cancel' }, { label: 'Begin', cls: 'primary', onClick: () => {
    const s = newIncaGame({ ...(nameIn.value.trim() ? { first: nameIn.value.trim().slice(0, 20) } : {}), gender: f.gender, cls: f.cls, start: f.start, history: f.history });
    startGame(s);
    app.screen = 'inca';
    app.render();
  } }] });
}

export function incaHeader(): string {
  const s = S();
  const g = IS(s);
  return `${yearLabel(s.year)} · ${INCA_CLASS_NAME[g.cls].split(' — ')[0]}`;
}
