// Ottoman Istanbul screens: the year’s choices and the people you know.
// Rules live in src/engine/ottoman/life.ts; this only shows them.
import type { Person } from '../../engine/types.js';
import { ageOf, fullName, person } from '../../engine/core.js';
import { OS, otActions, otAct, otYear, otView, newOtGame, yearLabel, type OtAction } from '../../engine/ottoman/life.js';
import { OT_CLASS_NAME, OT_MILLET_NAME, type OtClass, type OtMillet } from '../../content/ottoman.js';
import { h, btn, svg, ti, meter } from '../dom.js';
import { I } from '../icons.js';
import { app, S, P, act, modal, go, showPending } from '../app.js';
import { playShift } from './shift.js';
import { talkDialog } from './world2.js';
import { avatarSvg } from '../avatar.js';
import { startGame } from './meta.js';
import { phoneRomeHeader } from './phone.js';

const GROUP_ICON: Record<string, [string, string]> = {
  Now: [I.bolt, 'var(--tomato-d)'], Work: [I.hammer, 'var(--amber-d)'], 'Choose a trade': [I.work, 'var(--amber-d)'], 'Find work': [I.work, 'var(--amber-d)'], 'Moving on': [I.forward, '#0E7490'], Careers: [I.crown, '#1E3A8A'],
  War: [I.shield, '#991B1B'], Votes: [I.ballot, '#7C3AED'], 'The town': [I.building, '#92400E'], 'Home & family': [I.heart, 'var(--rose-d)'],
};

function doAct(a: OtAction): void {
  const s = S(); const p = P();
  let r = '';
  act(() => { r = otAct(s, p, a.id); return ''; }, { quiet: true });
  if (r === 'YANGIN') { playShift('yangin'); return; }
  if (r === 'PAZAR') { playShift('pazar'); return; }
  if (r === 'ASKER') { playShift('asker'); return; }
  if (r === 'CONTINUE') { playShift(s.shift?.kind === 'yangin' ? 'yangin' : s.shift?.kind === 'pazar' ? 'pazar' : 'asker'); return; }
  if (!P().alive) { go('death'); return; }
  modal({ title: a.label, body: h('p', { class: 'event-text' }, r), tone: /lost|died|Somebody|chose another/i.test(r) ? 'bad' : 'neutral', actions: [{ label: 'Continue', cls: 'primary' }] });
}

/** The year turns. */
export function otAgeUI(): void {
  const s = S();
  // the year waits until this year’s choices are made
  if (s.pending.length) { showPending(); return; }
  let news: string[] = [];
  act(() => { news = otYear(s); return ''; }, { quiet: true });
  if (!P().alive) { go('death'); return; }
  modal({
    title: `${yearLabel(s.year)} · age ${ageOf(s, P())}`,
    emoji: '🕌',
    body: news.length ? h('div', { class: 'stack' }, news.slice(0, 8).map((n) => h('p', { class: 'event-text' }, n))) : h('p', { class: 'event-text' }, 'A quiet year.'),
    actions: [{ label: 'Continue', cls: 'primary', onClick: () => setTimeout(() => { if (S().pending.length) showPending(); }, 80) }],
  });
}

function actionGrid(acts: OtAction[]): HTMLElement {
  const groups = [...new Set(acts.map((a) => a.group))];
  return h('div', { class: 'stack' }, groups.map((g) => {
    const [ic, c] = GROUP_ICON[g] ?? [I.star, 'var(--slate-d)'];
    return h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(ic, c), h('h3', null, g)),
      h('div', { class: 'act-grid' }, acts.filter((a) => a.group === g).map((a) => h('div', { class: `act-row ${a.locked ? 'locked' : ''}` },
        btn(a.label, () => doAct(a), { cls: `small block ${a.id === 'o_continue' ? 'primary' : ''}`, disabled: a.locked ?? false, title: a.locked ?? a.hint }),
        a.locked && a.locked !== 'Done this year.' ? h('small', { class: 'muted' }, a.locked) : a.hint ? h('small', { class: 'muted' }, a.hint) : null))));
  }));
}

export function otScreen(): HTMLElement {
  const s = S(); const p = P();
  if (!p.alive) { go('death'); return h('div'); }
  const v = otView(s);
  return h('div', { class: 'screen stack' },
    ...(app.settings.ui === 'phone' ? phoneRomeHeader() : []),
    h('div', { class: 'panel otto-hero' },
      h('div', { class: 'panel-head' }, h('span', { class: 'rb-emo' }, '🕌'), h('div', { style: 'flex:1' }, h('h3', null, `${v.year} · ${v.place === 'Istanbul' ? 'Istanbul' : v.place}`), h('div', { class: 'muted small' }, [v.ruler, v.cls.split(' — ')[0]].filter(Boolean).join(' · ')))),
      h('div', { class: 'row wrap' },
        h('span', { class: 'chip' }, `📍 ${v.hood}`),
        h('span', { class: 'chip' }, `🕯️ ${v.millet}`),
        v.house ? h('span', { class: 'chip' }, v.house === 'stone' ? '🏛️ a stone house' : '🏚️ a wooden house') : null,
        v.trade ? h('span', { class: 'chip' }, `🔨 ${v.trade.name} · skill ${Math.round(v.trade.skill)}`) : null,
        v.studying ? h('span', { class: 'chip' }, `🎓 ${v.studyFor === 'harbiye' ? 'War College' : 'medical school'} until ${v.studying}`) : v.degree ? h('span', { class: 'chip' }, '🎓 medical diploma') : null,
        v.career ? h('span', { class: 'chip' }, `⭐ ${v.career}`) : null,
        v.fires ? h('span', { class: 'chip' }, `🔥 ${v.fires} fire${v.fires === 1 ? '' : 's'} fought`) : null,
        v.vote ? h('span', { class: 'chip' }, '🗳️ you have the vote') : null,
        v.election ? h('span', { class: 'chip' }, '📣 an election') : null,
        v.war ? h('span', { class: 'chip bad' }, `⚔️ ${v.war.name}`) : null,
        v.hard ? h('span', { class: 'chip bad' }, '🥀 hard times') : null),
      meter('Standing', v.standing, I.crown, 'var(--sun-d)'),
      h('p', { class: 'muted small' }, v.campaigns ? `${v.campaigns} campaign${v.campaigns === 1 ? '' : 's'}` : '')),
    v.news.length ? h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.calendar, 'var(--violet-d)'), h('h3', null, 'This year')), ...v.news.slice(0, 6).map((n) => h('p', { class: 'small' }, n))) : null,
    actionGrid(otActions(s, p)),
    h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.forward, 'var(--slate-d)'), h('h3', null, 'The year turns')),
      h('p', { class: 'muted small' }, 'When you are ready, let the year turn: the earnings and the rent, bread and charcoal for the winter, the feasts, and the news from the coffeehouse.'),
      btn(`End ${yearLabel(s.year)}`, () => otAgeUI(), { cls: 'primary', icon: svg(I.forward) })));
}

function personRow(o: Person, role?: string): HTMLElement {
  const s = S();
  const r = P().rels[o.id];
  return h('div', { class: 'li' }, h('span', { html: avatarSvg(o, ageOf(s, o), { size: 40, dead: !o.alive }) }),
    h('div', { style: 'flex:1;min-width:0' }, h('b', null, fullName(o)), h('div', { class: 'muted small' }, [role ?? r?.kind ?? '', o.alive ? `${ageOf(s, o)}` : `died ${yearLabel(o.deathYear ?? s.year)}`, o.trade ?? '', r ? `fondness ${Math.round(r.aff)}` : ''].filter(Boolean).join(' · '))),
    o.alive && ageOf(s, o) >= 4 ? btn('Talk', () => talkDialog(o.id), { cls: 'small dark', icon: svg(I.chat) }) : null);
}

export function otPeopleScreen(): HTMLElement {
  const s = S(); const p = P();
  void OS(s);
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

export function otNewLifeDialog(): void {
  const f = { gender: 'male' as 'male' | 'female', cls: 'artisan' as OtClass, millet: 'muslim' as OtMillet, start: 'youth' as 'born' | 'youth' | 'adult', history: 'historical' as 'historical' | 'alternate' };
  const sel = (label: string, opts: [string, string][], on: (v: string) => void, val?: string) => h('label', { class: 'field' }, h('span', null, label), (() => { const e = h('select', null, opts.map(([v, t]) => h('option', { value: v, selected: v === val || undefined }, t))) as HTMLSelectElement; e.onchange = () => on(e.value); return e; })());
  const nameIn = h('input', { type: 'text', placeholder: 'Leave blank for a name of the time', maxlength: '20' }) as HTMLInputElement;
  const body = h('div', { class: 'stack' },
    h('p', null, 'Istanbul, 1850: the capital of an empire on three continents, in the age of reform. Muslims, Greeks, Armenians and Jews live side by side in a city of wooden houses that burn. Ahead: the Crimean War, the constitution, Abdülhamid, the Young Turks, the Balkan Wars, the Great War, the occupation and the Republic.'),
    h('p', { class: 'muted small' }, 'A year at a time: porters, boatmen, craftsmen, bazaar merchants and Galata bankers; run with the tulumbacı fire brigades and bargain in the bazaar (both played as cards); the army (played as cards), the Sublime Porte and parliament. Christians and Jews pay a tax instead of serving until 1909. The catastrophes of each community — the massacres of Armenians in 1896 and the genocide of 1915, the riots against the Greeks in 1955 — are in the history, told plainly.'),
    h('label', { class: 'field' }, h('span', null, 'First name'), nameIn),
    sel('Gender', [['male', 'Man'], ['female', 'Woman']], (v) => { f.gender = v as 'male' | 'female'; }),
    sel('Family', (['porter', 'artisan', 'merchant', 'official', 'grandee'] as OtClass[]).map((c) => [c, OT_CLASS_NAME[c]] as [string, string]), (v) => { f.cls = v as OtClass; }, 'artisan'),
    sel('Community', (['muslim', 'greek', 'armenian', 'jewish'] as OtMillet[]).map((x) => [x, OT_MILLET_NAME[x]] as [string, string]), (v) => { f.millet = v as OtMillet; }),
    sel('Start', [['youth', 'Aged 16'], ['adult', 'Aged 20'], ['born', 'Born this year']], (v) => { f.start = v as typeof f.start; }),
    sel('History', [['historical', 'Historical — the Crimea, the constitution, the Great War, the Republic…'], ['alternate', 'Alternate history — your own wars']], (v) => { f.history = v as typeof f.history; }));
  modal({ title: 'Ottoman Istanbul', emoji: '🕌', wide: true, body, actions: [{ label: 'Cancel' }, { label: 'Begin', cls: 'primary', onClick: () => {
    const s = newOtGame({ ...(nameIn.value.trim() ? { first: nameIn.value.trim().slice(0, 20) } : {}), gender: f.gender, cls: f.cls, millet: f.millet, start: f.start, history: f.history });
    startGame(s);
    app.screen = 'istanbul';
    app.render();
  } }] });
}

export function otHeader(): string {
  const s = S();
  const g = OS(s);
  return `${yearLabel(s.year)} · ${g.hood} · ${OT_MILLET_NAME[g.millet]}`;
}
