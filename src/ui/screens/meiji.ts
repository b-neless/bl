// Meiji Japan screens: the year’s choices and the people you know.
// Rules live in src/engine/meiji/life.ts; this only shows them.
import type { Person } from '../../engine/types.js';
import { ageOf, fullName, person } from '../../engine/core.js';
import { MS, mjActions, mjAct, mjYear, mjView, newMjGame, yearLabel, type MjAction } from '../../engine/meiji/life.js';
import { MJ_CLASS_NAME, MJ_HOME_NAME, MJ_FAITH_NAME, type MjClass, type MjHome, type MjFaith } from '../../content/meiji.js';
import { money } from '../../engine/core.js';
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
  War: [I.shield, '#B91C1C'], Votes: [I.ballot, '#7C3AED'], 'The town': [I.building, '#92400E'], 'Home & family': [I.heart, 'var(--rose-d)'],
};

function doAct(a: MjAction): void {
  const s = S(); const p = P();
  let r = '';
  act(() => { r = mjAct(s, p, a.id); return ''; }, { quiet: true });
  if (r === 'MILL') { playShift('mill'); return; }
  if (r === 'RICKSHAW') { playShift('rickshaw'); return; }
  if (r === 'HEITAI') { playShift('heitai'); return; }
  if (r === 'CONTINUE') { playShift(s.shift?.kind === 'mill' ? 'mill' : s.shift?.kind === 'rickshaw' ? 'rickshaw' : 'heitai'); return; }
  if (!P().alive) { go('death'); return; }
  modal({ title: a.label, body: h('p', { class: 'event-text' }, r), tone: /lost|died|Somebody|You lost/i.test(r) ? 'bad' : 'neutral', actions: [{ label: 'Continue', cls: 'primary' }] });
}

/** The year turns. */
export function mjAgeUI(): void {
  const s = S();
  // the year waits until this year’s choices are made
  if (s.pending.length) { showPending(); return; }
  let news: string[] = [];
  act(() => { news = mjYear(s); return ''; }, { quiet: true });
  if (!P().alive) { go('death'); return; }
  modal({
    title: `${yearLabel(s.year)} · age ${ageOf(s, P())}`,
    emoji: '🎌',
    body: news.length ? h('div', { class: 'stack' }, news.slice(0, 8).map((n) => h('p', { class: 'event-text' }, n))) : h('p', { class: 'event-text' }, 'A quiet year.'),
    actions: [{ label: 'Continue', cls: 'primary', onClick: () => setTimeout(() => { if (S().pending.length) showPending(); }, 80) }],
  });
}

function actionGrid(acts: MjAction[]): HTMLElement {
  const groups = [...new Set(acts.map((a) => a.group))];
  return h('div', { class: 'stack' }, groups.map((g) => {
    const [ic, c] = GROUP_ICON[g] ?? [I.star, 'var(--slate-d)'];
    return h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(ic, c), h('h3', null, g)),
      h('div', { class: 'act-grid' }, acts.filter((a) => a.group === g).map((a) => h('div', { class: `act-row ${a.locked ? 'locked' : ''}` },
        btn(a.label, () => doAct(a), { cls: `small block ${a.id === 'm_continue' ? 'primary' : ''}`, disabled: a.locked ?? false, title: a.locked ?? a.hint }),
        a.locked && a.locked !== 'Done this year.' ? h('small', { class: 'muted' }, a.locked) : a.hint ? h('small', { class: 'muted' }, a.hint) : null))));
  }));
}

export function mjScreen(): HTMLElement {
  const s = S(); const p = P();
  if (!p.alive) { go('death'); return h('div'); }
  const v = mjView(s);
  return h('div', { class: 'screen stack' },
    ...(app.settings.ui === 'phone' ? phoneRomeHeader() : []),
    h('div', { class: 'panel meiji-hero' },
      h('div', { class: 'panel-head' }, h('span', { class: 'rb-emo' }, '🎌'), h('div', { style: 'flex:1' }, h('h3', null, `${v.year} · ${v.era} · ${v.place}`), h('div', { class: 'muted small' }, [v.pm, v.cls.split(' — ')[0]].filter(Boolean).join(' · ')))),
      h('div', { class: 'row wrap' },
        h('span', { class: 'chip' }, `🏯 ${v.home}`),
        h('span', { class: 'chip' }, `⛩️ ${v.faith}`),
        v.land ? h('span', { class: 'chip' }, `🌾 ${v.land} chō of rice land`) : null,
        v.stipend ? h('span', { class: 'chip' }, `🍚 a stipend of ${money(s, v.stipend * 100)} a year`) : v.bonds > 0 ? h('span', { class: 'chip' }, `📜 stipend bonds ${money(s, v.bonds)}`) : null,
        v.topknot ? h('span', { class: 'chip' }, '💈 topknot') : null,
        v.trade ? h('span', { class: 'chip' }, `🔨 ${v.trade.name} · skill ${Math.round(v.trade.skill)}`) : null,
        v.studying ? h('span', { class: 'chip' }, `🎓 ${v.studyFor === 'academy' ? 'Military Academy' : 'university'} until ${v.studying}`) : v.degree ? h('span', { class: 'chip' }, '🎓 university degree') : null,
        v.contract ? h('span', { class: 'chip' }, `📝 plantation contract until ${v.contract}`) : null,
        v.career ? h('span', { class: 'chip' }, `⭐ ${v.career}`) : null,
        v.vote ? h('span', { class: 'chip' }, '🗳️ you have the vote') : null,
        v.election ? h('span', { class: 'chip' }, '📣 a general election') : null,
        v.war ? h('span', { class: 'chip bad' }, `⚔️ ${v.war.name}`) : null,
        v.hard ? h('span', { class: 'chip bad' }, '🥀 hard times') : null),
      meter('Standing', v.standing, I.crown, 'var(--sun-d)'),
      h('p', { class: 'muted small' }, v.campaigns ? `${v.campaigns} campaign${v.campaigns === 1 ? '' : 's'}` : '')),
    v.news.length ? h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.calendar, 'var(--violet-d)'), h('h3', null, 'This year')), ...v.news.slice(0, 6).map((n) => h('p', { class: 'small' }, n))) : null,
    actionGrid(mjActions(s, p)),
    h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.forward, 'var(--slate-d)'), h('h3', null, 'The year turns')),
      h('p', { class: 'muted small' }, 'When you are ready, let the year turn: the harvest and the wages, the land tax, the New Year, and the news in the papers.'),
      btn(`End ${yearLabel(s.year)}`, () => mjAgeUI(), { cls: 'primary', icon: svg(I.forward) })));
}

function personRow(o: Person, role?: string): HTMLElement {
  const s = S();
  const r = P().rels[o.id];
  return h('div', { class: 'li' }, h('span', { html: avatarSvg(o, ageOf(s, o), { size: 40, dead: !o.alive }) }),
    h('div', { style: 'flex:1;min-width:0' }, h('b', null, fullName(o)), h('div', { class: 'muted small' }, [role ?? r?.kind ?? '', o.alive ? `${ageOf(s, o)}` : `died ${yearLabel(o.deathYear ?? s.year)}`, o.trade ?? '', r ? `fondness ${Math.round(r.aff)}` : ''].filter(Boolean).join(' · '))),
    o.alive && ageOf(s, o) >= 4 ? btn('Talk', () => talkDialog(o.id), { cls: 'small dark', icon: svg(I.chat) }) : null);
}

export function mjPeopleScreen(): HTMLElement {
  const s = S(); const p = P();
  void MS(s);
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
    h('details', { class: 'panel collapsible' }, h('summary', { class: 'panel-head', style: 'cursor:pointer;list-style:none' }, ti(I.tomb, 'var(--slate-d)'), h('h3', null, 'The family grave')),
      h('div', { class: 'list' }, known.filter((o) => !o.alive).map((o) => personRow(o)))));
}

export function mjNewLifeDialog(): void {
  const f = { gender: 'male' as 'male' | 'female', cls: 'shizoku' as MjClass, home: 'tokyo' as MjHome, faith: 'buddhist' as MjFaith, start: 'youth' as 'born' | 'youth' | 'adult', history: 'historical' as 'historical' | 'alternate' };
  const sel = (label: string, opts: [string, string][], on: (v: string) => void, val?: string) => h('label', { class: 'field' }, h('span', null, label), (() => { const e = h('select', null, opts.map(([v, t]) => h('option', { value: v, selected: v === val || undefined }, t))) as HTMLSelectElement; e.onchange = () => on(e.value); return e; })());
  const nameIn = h('input', { type: 'text', placeholder: 'Leave blank for a name of the time', maxlength: '20' }) as HTMLInputElement;
  const body = h('div', { class: 'stack' },
    h('p', null, 'Japan, 1868: the shogunate has fallen, and the armies of Satsuma and Chōshū fight in the Emperor’s name. In one lifetime the country will build railways, schools, mills, a conscript army, a constitution and an empire. Ahead: the end of the samurai, the Satsuma Rebellion, the Diet, the wars with China and Russia, the Taishō boom, the rice riots — and the great earthquake of 1923.'),
    h('p', { class: 'muted small' }, 'A year at a time: rice paddies, a shop, a craft, the silk mills and the rickshaw shafts (played as cards); conscription and war (played as cards); the ministries, the Diet and the great companies; Hokkaidō, Hawaii and California. The vote went only to men who paid a property tax until 1925; women could not vote or even attend a political meeting before 1922.'),
    h('label', { class: 'field' }, h('span', null, 'First name'), nameIn),
    sel('Gender', [['male', 'Man'], ['female', 'Woman']], (v) => { f.gender = v as 'male' | 'female'; }),
    sel('Family', (['shizoku', 'farmer', 'merchant', 'artisan', 'daimyo'] as MjClass[]).map((c) => [c, MJ_CLASS_NAME[c]] as [string, string]), (v) => { f.cls = v as MjClass; }, 'shizoku'),
    sel('Home', (['tokyo', 'osaka', 'satsuma', 'choshu', 'aizu', 'shinshu'] as MjHome[]).map((x) => [x, MJ_HOME_NAME[x]] as [string, string]), (v) => { f.home = v as MjHome; }),
    sel('Faith', (['buddhist', 'christian'] as MjFaith[]).map((x) => [x, MJ_FAITH_NAME[x]] as [string, string]), (v) => { f.faith = v as MjFaith; }),
    sel('Start', [['youth', 'Aged 16'], ['adult', 'Aged 20'], ['born', 'Born this year']], (v) => { f.start = v as typeof f.start; }),
    sel('History', [['historical', 'Historical — the Restoration, the Satsuma Rebellion, the wars, the Diet…'], ['alternate', 'Alternate history — your own wars']], (v) => { f.history = v as typeof f.history; }));
  modal({ title: 'Meiji Japan', emoji: '🎌', wide: true, body, actions: [{ label: 'Cancel' }, { label: 'Begin', cls: 'primary', onClick: () => {
    const s = newMjGame({ ...(nameIn.value.trim() ? { first: nameIn.value.trim().slice(0, 20) } : {}), gender: f.gender, cls: f.cls, home: f.home, faith: f.faith, start: f.start, history: f.history });
    startGame(s);
    app.screen = 'meiji';
    app.render();
  } }] });
}

export function mjHeader(): string {
  const s = S();
  const g = MS(s);
  return `${yearLabel(s.year)} · ${g.place} · ${MJ_CLASS_NAME[g.cls].split(' — ')[0]}`;
}
