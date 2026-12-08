// Qing Canton screens: the year’s choices and the people you know.
// Rules live in src/engine/qing/life.ts; this only shows them.
import type { Person } from '../../engine/types.js';
import { ageOf, fullName, person } from '../../engine/core.js';
import { QS, qgActions, qgAct, qgYear, qgView, newQgGame, yearLabel, type QgAction } from '../../engine/qing/life.js';
import { QG_CLASS_NAME, QG_PEOPLE_NAME, type QgClass, type QgPeople } from '../../content/qing.js';
import { h, btn, svg, ti, meter } from '../dom.js';
import { I } from '../icons.js';
import { app, S, P, act, modal, go, showPending } from '../app.js';
import { playShift } from './shift.js';
import { talkDialog } from './world2.js';
import { avatarSvg } from '../avatar.js';
import { startGame } from './meta.js';
import { phoneRomeHeader } from './phone.js';

const GROUP_ICON: Record<string, [string, string]> = {
  Now: [I.bolt, 'var(--tomato-d)'], Work: [I.hammer, 'var(--amber-d)'], 'Choose a trade': [I.work, 'var(--amber-d)'], 'Find work': [I.work, 'var(--amber-d)'], 'The examinations': [I.book, '#B45309'], Yourself: [I.user, '#7C3AED'], 'Going abroad': [I.forward, '#0E7490'], Rebellion: [I.flame, '#B91C1C'], Careers: [I.crown, '#1E3A8A'],
  War: [I.shield, '#991B1B'], Votes: [I.ballot, '#7C3AED'], 'The town': [I.building, '#92400E'], 'Home & family': [I.heart, 'var(--rose-d)'],
};

function doAct(a: QgAction): void {
  const s = S(); const p = P();
  let r = '';
  act(() => { r = qgAct(s, p, a.id); return ''; }, { quiet: true });
  if (r === 'KAOSHI') { playShift('kaoshi'); return; }
  if (r === 'CHUAN') { playShift('chuan'); return; }
  if (r === 'BING') { playShift('bing'); return; }
  if (r === 'CONTINUE') { playShift(s.shift?.kind === 'kaoshi' ? 'kaoshi' : s.shift?.kind === 'chuan' ? 'chuan' : 'bing'); return; }
  if (!P().alive) { go('death'); return; }
  modal({ title: a.label, body: h('p', { class: 'event-text' }, r), tone: /lost|died|Somebody|lasted nine days|waiting/i.test(r) ? 'bad' : 'neutral', actions: [{ label: 'Continue', cls: 'primary' }] });
}

/** The year turns. */
export function qgAgeUI(): void {
  const s = S();
  // the year waits until this year’s choices are made
  if (s.pending.length) { showPending(); return; }
  let news: string[] = [];
  act(() => { news = qgYear(s); return ''; }, { quiet: true });
  if (!P().alive) { go('death'); return; }
  modal({
    title: `${yearLabel(s.year)} · age ${ageOf(s, P())}`,
    emoji: '🏮',
    body: news.length ? h('div', { class: 'stack' }, news.slice(0, 8).map((n) => h('p', { class: 'event-text' }, n))) : h('p', { class: 'event-text' }, 'A quiet year.'),
    actions: [{ label: 'Continue', cls: 'primary', onClick: () => setTimeout(() => { if (S().pending.length) showPending(); }, 80) }],
  });
}

function actionGrid(acts: QgAction[]): HTMLElement {
  const groups = [...new Set(acts.map((a) => a.group))];
  return h('div', { class: 'stack' }, groups.map((g) => {
    const [ic, c] = GROUP_ICON[g] ?? [I.star, 'var(--slate-d)'];
    return h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(ic, c), h('h3', null, g)),
      h('div', { class: 'act-grid' }, acts.filter((a) => a.group === g).map((a) => h('div', { class: `act-row ${a.locked ? 'locked' : ''}` },
        btn(a.label, () => doAct(a), { cls: `small block ${a.id === 'q_continue' ? 'primary' : ''}`, disabled: a.locked ?? false, title: a.locked ?? a.hint }),
        a.locked && a.locked !== 'Done this year.' ? h('small', { class: 'muted' }, a.locked) : a.hint ? h('small', { class: 'muted' }, a.hint) : null))));
  }));
}

export function qgScreen(): HTMLElement {
  const s = S(); const p = P();
  if (!p.alive) { go('death'); return h('div'); }
  const v = qgView(s);
  return h('div', { class: 'screen stack' },
    ...(app.settings.ui === 'phone' ? phoneRomeHeader() : []),
    h('div', { class: 'panel qing-hero' },
      h('div', { class: 'panel-head' }, h('span', { class: 'rb-emo' }, '🏮'), h('div', { style: 'flex:1' }, h('h3', null, `${v.year} · ${v.place}`), h('div', { class: 'muted small' }, [v.ruler.replace(/^the /, 'The '), v.cls.split(' — ')[0]].filter(Boolean).join(' · ')))),
      h('div', { class: 'row wrap' },
        h('span', { class: 'chip' }, `📍 ${v.hood}`),
        h('span', { class: 'chip' }, `🧭 ${v.people}`),
        v.land ? h('span', { class: 'chip' }, `🌾 ${v.land} mu of land`) : null,
        v.stipend ? h('span', { class: 'chip' }, '🍚 a banner stipend') : null,
        v.degree ? h('span', { class: 'chip' }, `📜 ${v.degree}`) : null,
        v.diploma ? h('span', { class: 'chip' }, '🎓 diploma') : null,
        v.studying ? h('span', { class: 'chip' }, `🎓 ${v.studyFor === 'whampoa' ? 'Whampoa' : 'medical school'} until ${v.studying}`) : null,
        v.queue ? h('span', { class: 'chip' }, '💈 queue') : null,
        v.bound ? h('span', { class: 'chip' }, '🦶 bound feet') : null,
        v.vow ? h('span', { class: 'chip' }, '🪮 self-combed') : null,
        v.opium ? h('span', { class: 'chip bad' }, '💨 opium habit') : null,
        v.taiping ? h('span', { class: 'chip bad' }, '⛩️ Taiping') : null,
        v.revolutionary ? h('span', { class: 'chip' }, '🔥 revolutionary') : null,
        v.trade ? h('span', { class: 'chip' }, `🔨 ${v.trade.name} · skill ${Math.round(v.trade.skill)}`) : null,
        v.career ? h('span', { class: 'chip' }, `⭐ ${v.career}`) : null,
        v.examYear ? h('span', { class: 'chip' }, v.examYear === 'provincial' ? '📣 a provincial examination year' : '📣 a metropolitan examination year') : null,
        v.war ? h('span', { class: 'chip bad' }, `⚔️ ${v.war.name}`) : null,
        v.hard ? h('span', { class: 'chip bad' }, '🥀 hard times') : null),
      meter('Standing', v.standing, I.crown, 'var(--sun-d)'),
      h('p', { class: 'muted small' }, [v.exams ? `${v.exams} examination${v.exams === 1 ? '' : 's'} sat` : '', v.campaigns ? `${v.campaigns} campaign${v.campaigns === 1 ? '' : 's'}` : ''].filter(Boolean).join(' · '))),
    v.news.length ? h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.calendar, 'var(--violet-d)'), h('h3', null, 'This year')), ...v.news.slice(0, 6).map((n) => h('p', { class: 'small' }, n))) : null,
    actionGrid(qgActions(s, p)),
    h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.forward, 'var(--slate-d)'), h('h3', null, 'The year turns')),
      h('p', { class: 'muted small' }, 'When you are ready, let the year turn: the harvest and the wages, the rent and the rice, the New Year, and the rumours in the teahouses.'),
      btn(`End ${yearLabel(s.year)}`, () => qgAgeUI(), { cls: 'primary', icon: svg(I.forward) })));
}

function personRow(o: Person, role?: string): HTMLElement {
  const s = S();
  const r = P().rels[o.id];
  return h('div', { class: 'li' }, h('span', { html: avatarSvg(o, ageOf(s, o), { size: 40, dead: !o.alive }) }),
    h('div', { style: 'flex:1;min-width:0' }, h('b', null, fullName(o)), h('div', { class: 'muted small' }, [role ?? r?.kind ?? '', o.alive ? `${ageOf(s, o)}` : `died ${yearLabel(o.deathYear ?? s.year)}`, o.trade ?? '', r ? `fondness ${Math.round(r.aff)}` : ''].filter(Boolean).join(' · '))),
    o.alive && ageOf(s, o) >= 4 ? btn('Talk', () => talkDialog(o.id), { cls: 'small dark', icon: svg(I.chat) }) : null);
}

export function qgPeopleScreen(): HTMLElement {
  const s = S(); const p = P();
  void QS(s);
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
    h('details', { class: 'panel collapsible' }, h('summary', { class: 'panel-head', style: 'cursor:pointer;list-style:none' }, ti(I.tomb, 'var(--slate-d)'), h('h3', null, 'The ancestors')),
      h('div', { class: 'list' }, known.filter((o) => !o.alive).map((o) => personRow(o)))));
}

export function qgNewLifeDialog(): void {
  const f = { gender: 'male' as 'male' | 'female', cls: 'artisan' as QgClass, people: 'punti' as QgPeople, start: 'youth' as 'born' | 'youth' | 'adult', history: 'historical' as 'historical' | 'alternate' };
  const sel = (label: string, opts: [string, string][], on: (v: string) => void, val?: string) => h('label', { class: 'field' }, h('span', null, label), (() => { const e = h('select', null, opts.map(([v, t]) => h('option', { value: v, selected: v === val || undefined }, t))) as HTMLSelectElement; e.onchange = () => on(e.value); return e; })());
  const nameIn = h('input', { type: 'text', placeholder: 'Leave blank for a name of the time', maxlength: '20' }) as HTMLInputElement;
  const body = h('div', { class: 'stack' },
    h('p', null, 'Canton, 1840: the only port where the foreigners may trade with the empire, and the British fleet is at the mouth of the river over the opium Commissioner Lin destroyed. Ahead: two opium wars, the Taiping Heavenly Kingdom, the clan wars of the Delta, Gold Mountain and the Nanyang, the end of the examinations, the revolution of 1911, the Republic, and the war with Japan.'),
    h('p', { class: 'muted small' }, 'A year at a time: a sampan, a paddy, a loom, a shop or a library; sit the examinations in their cells and work the Pearl River (both played as cards); go to war (played as cards), join the Taipings or the revolution, sail overseas. The Tanka boat people and women could not sit the examinations; men wore the queue on pain of death until 1911; many girls of respectable Cantonese families had their feet bound.'),
    h('label', { class: 'field' }, h('span', null, 'First name'), nameIn),
    sel('Gender', [['male', 'Man'], ['female', 'Woman']], (v) => { f.gender = v as 'male' | 'female'; }),
    sel('Family', (['boat', 'peasant', 'artisan', 'merchant', 'gentry'] as QgClass[]).map((c) => [c, QG_CLASS_NAME[c]] as [string, string]), (v) => { f.cls = v as QgClass; }, 'artisan'),
    sel('People', (['punti', 'hakka', 'manchu'] as QgPeople[]).map((x) => [x, x === 'manchu' ? 'Manchu bannerman (the Canton garrison)' : QG_PEOPLE_NAME[x]] as [string, string]), (v) => { f.people = v as QgPeople; }),
    sel('Start', [['youth', 'Aged 16'], ['adult', 'Aged 20'], ['born', 'Born this year']], (v) => { f.start = v as typeof f.start; }),
    sel('History', [['historical', 'Historical — the opium wars, the Taipings, 1911, the war with Japan…'], ['alternate', 'Alternate history — your own wars']], (v) => { f.history = v as typeof f.history; }));
  modal({ title: 'Qing Canton', emoji: '🏮', wide: true, body, actions: [{ label: 'Cancel' }, { label: 'Begin', cls: 'primary', onClick: () => {
    const s = newQgGame({ ...(nameIn.value.trim() ? { first: nameIn.value.trim().slice(0, 20) } : {}), gender: f.gender, cls: f.cls, people: f.people, start: f.start, history: f.history });
    startGame(s);
    app.screen = 'canton';
    app.render();
  } }] });
}

export function qgHeader(): string {
  const s = S();
  const g = QS(s);
  return `${yearLabel(s.year)} · ${g.place} · ${QG_PEOPLE_NAME[g.people]}`;
}
