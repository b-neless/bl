// American frontier screens: the year’s choices and the people you know.
// Rules live in src/engine/frontier/life.ts; this only shows them.
import type { Person } from '../../engine/types.js';
import { ageOf, fullName, person } from '../../engine/core.js';
import { WS, westActions, westAct, westYear, westView, newWestGame, yearLabel, type WestAction } from '../../engine/frontier/life.js';
import { WEST_CLASS_NAME, WEST_ORIGIN_NAME, type WestClass, type WestOrigin } from '../../content/frontier.js';
import { h, btn, svg, ti, meter } from '../dom.js';
import { I } from '../icons.js';
import { app, S, P, act, modal, go, showPending } from '../app.js';
import { playShift } from './shift.js';
import { talkDialog } from './world2.js';
import { avatarSvg } from '../avatar.js';
import { startGame } from './meta.js';
import { phoneRomeHeader } from './phone.js';

const GROUP_ICON: Record<string, [string, string]> = {
  Now: [I.bolt, 'var(--tomato-d)'], Work: [I.hammer, 'var(--amber-d)'], 'Choose a trade': [I.work, 'var(--amber-d)'], 'Going west': [I.forward, '#B45309'], Careers: [I.crown, '#1E3A8A'],
  War: [I.shield, '#1E40AF'], Votes: [I.ballot, '#7C3AED'], 'The town': [I.building, '#92400E'], 'Home & family': [I.heart, 'var(--rose-d)'],
};

function doAct(a: WestAction): void {
  const s = S(); const p = P();
  let r = '';
  act(() => { r = westAct(s, p, a.id); return ''; }, { quiet: true });
  if (r === 'TRAIL') { playShift('trail'); return; }
  if (r === 'CLAIM') { playShift('claim'); return; }
  if (r === 'BLUECOAT') { playShift('bluecoat'); return; }
  if (r === 'CONTINUE') { playShift(s.shift?.kind === 'trail' ? 'trail' : s.shift?.kind === 'claim' ? 'claim' : 'bluecoat'); return; }
  if (!P().alive) { go('death'); return; }
  modal({ title: a.label, body: h('p', { class: 'event-text' }, r), tone: /lost|died|lame|Sooner|threw you|Another was appointed|lost the election/i.test(r) ? 'bad' : 'neutral', actions: [{ label: 'Continue', cls: 'primary' }] });
}

/** The year turns. */
export function westAgeUI(): void {
  const s = S();
  // the year waits until this year’s choices are made
  if (s.pending.length) { showPending(); return; }
  let news: string[] = [];
  act(() => { news = westYear(s); return ''; }, { quiet: true });
  if (!P().alive) { go('death'); return; }
  modal({
    title: `${yearLabel(s.year)} · age ${ageOf(s, P())}`,
    emoji: '🤠',
    body: news.length ? h('div', { class: 'stack' }, news.slice(0, 8).map((n) => h('p', { class: 'event-text' }, n))) : h('p', { class: 'event-text' }, 'A quiet year.'),
    actions: [{ label: 'Continue', cls: 'primary', onClick: () => setTimeout(() => { if (S().pending.length) showPending(); }, 80) }],
  });
}

function actionGrid(acts: WestAction[]): HTMLElement {
  const groups = [...new Set(acts.map((a) => a.group))];
  return h('div', { class: 'stack' }, groups.map((g) => {
    const [ic, c] = GROUP_ICON[g] ?? [I.star, 'var(--slate-d)'];
    return h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(ic, c), h('h3', null, g)),
      h('div', { class: 'act-grid' }, acts.filter((a) => a.group === g).map((a) => h('div', { class: `act-row ${a.locked ? 'locked' : ''}` },
        btn(a.label, () => doAct(a), { cls: `small block ${a.id === 'w_continue' ? 'primary' : ''}`, disabled: a.locked ?? false, title: a.locked ?? a.hint }),
        a.locked && a.locked !== 'Done this year.' ? h('small', { class: 'muted' }, a.locked) : a.hint ? h('small', { class: 'muted' }, a.hint) : null))));
  }));
}

export function westScreen(): HTMLElement {
  const s = S(); const p = P();
  if (!p.alive) { go('death'); return h('div'); }
  const v = westView(s);
  return h('div', { class: 'screen stack' },
    ...(app.settings.ui === 'phone' ? phoneRomeHeader() : []),
    h('div', { class: 'panel west-hero' },
      h('div', { class: 'panel-head' }, h('span', { class: 'rb-emo' }, '🤠'), h('div', { style: 'flex:1' }, h('h3', null, `${v.year} · ${v.region}`), h('div', { class: 'muted small' }, [v.president, v.cls.split(' — ')[0]].filter(Boolean).join(' · ')))),
      h('div', { class: 'row wrap' },
        h('span', { class: 'chip' }, `📍 ${v.region}`),
        h('span', { class: 'chip' }, `🧭 ${v.origin}`),
        v.land ? h('span', { class: 'chip' }, `🌾 ${v.land} quarter-section${v.land === 1 ? '' : 's'} (${v.land * 160} acres)`) : null,
        v.homestead !== undefined ? h('span', { class: 'chip' }, `🏠 homestead filed ${v.homestead} — proves up ${v.homestead + 5}`) : null,
        v.trade ? h('span', { class: 'chip' }, `🔨 ${v.trade.name} · skill ${Math.round(v.trade.skill)}`) : null,
        v.career ? h('span', { class: 'chip' }, `⭐ ${v.career}`) : null,
        v.vote ? h('span', { class: 'chip' }, '🗳️ you have the vote') : null,
        v.war ? h('span', { class: 'chip bad' }, `⚔️ ${v.war.name}`) : null,
        v.hard ? h('span', { class: 'chip bad' }, '🥀 hard times') : null),
      meter('Standing', v.standing, I.crown, 'var(--sun-d)'),
      h('p', { class: 'muted small' }, [v.claims ? `${v.claims} season${v.claims === 1 ? '' : 's'} on a claim` : '', v.campaigns ? `${v.campaigns} campaign${v.campaigns === 1 ? '' : 's'}` : ''].filter(Boolean).join(' · '))),
    v.news.length ? h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.calendar, 'var(--violet-d)'), h('h3', null, 'This year')), ...v.news.slice(0, 6).map((n) => h('p', { class: 'small' }, n))) : null,
    actionGrid(westActions(s, p)),
    h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.forward, 'var(--slate-d)'), h('h3', null, 'The year turns')),
      h('p', { class: 'muted small' }, 'When you are ready, let the year turn: the harvest and the wages, the bill at the store, the Fourth of July, and the news off the telegraph.'),
      btn(`End ${yearLabel(s.year)}`, () => westAgeUI(), { cls: 'primary', icon: svg(I.forward) })));
}

function personRow(o: Person, role?: string): HTMLElement {
  const s = S();
  const r = P().rels[o.id];
  return h('div', { class: 'li' }, h('span', { html: avatarSvg(o, ageOf(s, o), { size: 40, dead: !o.alive }) }),
    h('div', { style: 'flex:1;min-width:0' }, h('b', null, fullName(o)), h('div', { class: 'muted small' }, [role ?? r?.kind ?? '', o.alive ? `${ageOf(s, o)}` : `died ${yearLabel(o.deathYear ?? s.year)}`, o.trade ?? '', r ? `fondness ${Math.round(r.aff)}` : ''].filter(Boolean).join(' · '))),
    o.alive && ageOf(s, o) >= 4 ? btn('Talk', () => talkDialog(o.id), { cls: 'small dark', icon: svg(I.chat) }) : null);
}

export function westPeopleScreen(): HTMLElement {
  const s = S(); const p = P();
  void WS(s);
  const known = Object.keys(p.rels).map((id) => person(s, id)).filter((x): x is Person => !!x);
  const fam = known.filter((o) => ['parent', 'child', 'spouse', 'sibling', 'ex'].includes(p.rels[o.id]!.kind));
  const patron = known.filter((o) => p.rels[o.id]!.kind === 'boss');
  const others = known.filter((o) => !fam.includes(o) && !patron.includes(o));
  return h('div', { class: 'screen stack' },
    h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.heart, 'var(--rose-d)'), h('h3', null, 'Family')),
      fam.length ? h('div', { class: 'list' }, fam.filter((o) => o.alive).map((o) => personRow(o))) : h('p', { class: 'muted' }, 'You have no family left.')),
    patron.length ? h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.crown, 'var(--sun-d)'), h('h3', null, 'A man of influence')), h('div', { class: 'list' }, patron.map((o) => personRow(o, 'patron')))) : null,
    h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.people, 'var(--teal-d)'), h('h3', null, 'Neighbours and friends')),
      h('div', { class: 'list' }, others.filter((o) => o.alive).map((o) => personRow(o)))),
    h('details', { class: 'panel collapsible' }, h('summary', { class: 'panel-head', style: 'cursor:pointer;list-style:none' }, ti(I.tomb, 'var(--slate-d)'), h('h3', null, 'Boot Hill')),
      h('div', { class: 'list' }, known.filter((o) => !o.alive).map((o) => personRow(o)))));
}

export function westNewLifeDialog(): void {
  const f = { gender: 'male' as 'male' | 'female', cls: 'farmer' as WestClass, start: 'youth' as 'born' | 'youth' | 'adult', origin: 'american' as WestOrigin, history: 'historical' as 'historical' | 'alternate' };
  const sel = (label: string, opts: [string, string][], on: (v: string) => void, val?: string) => h('label', { class: 'field' }, h('span', null, label), (() => { const e = h('select', null, opts.map(([v, t]) => h('option', { value: v, selected: v === val || undefined }, t))) as HTMLSelectElement; e.onchange = () => on(e.value); return e; })());
  const nameIn = h('input', { type: 'text', placeholder: 'Leave blank for a name of the time', maxlength: '20' }) as HTMLInputElement;
  const body = h('div', { class: 'stack' },
    h('p', null, 'St. Louis, 1850: the gateway to the West. California has just become a state and the gold rush is on; every spring the wagon trains leave for Oregon. Ahead: the Pony Express and the telegraph, the Civil War, the Homestead Act, the railroad from sea to sea, the cattle drives and the cow towns, the land run — and the end of the frontier.'),
    h('p', { class: 'muted small' }, 'A year at a time: farm, labour, keep a store, run cattle; take a wagon train west and work a claim in the gold fields, both played as cards; homestead; serve in the war; wear a badge. The West was taken from the peoples who already lived there, and the news says so. Chinese immigrants could not become citizens, vote or homestead; women could homestead as heads of household but could vote only where a territory allowed it.'),
    h('label', { class: 'field' }, h('span', null, 'First name'), nameIn),
    sel('Gender', [['male', 'Man'], ['female', 'Woman']], (v) => { f.gender = v as 'male' | 'female'; }),
    sel('Family', (['farmer', 'laborer', 'storekeeper', 'rancher', 'gentleman'] as WestClass[]).map((c) => [c, WEST_CLASS_NAME[c]] as [string, string]), (v) => { f.cls = v as WestClass; }, 'farmer'),
    sel('Origin', (['american', 'irish', 'german', 'chinese', 'californio'] as WestOrigin[]).map((x) => [x, x === 'chinese' ? 'Chinese (starts in San Francisco)' : x === 'californio' ? 'Californio (starts in California)' : WEST_ORIGIN_NAME[x]] as [string, string]), (v) => { f.origin = v as WestOrigin; }),
    sel('Start', [['youth', 'Aged 16'], ['adult', 'Aged 20'], ['born', 'Born this year']], (v) => { f.start = v as typeof f.start; }),
    sel('History', [['historical', 'Historical — the gold rush, the Civil War, the railroad, the land run…'], ['alternate', 'Alternate history — your own wars']], (v) => { f.history = v as typeof f.history; }));
  modal({ title: 'The American Frontier', emoji: '🤠', wide: true, body, actions: [{ label: 'Cancel' }, { label: 'Begin', cls: 'primary', onClick: () => {
    const s = newWestGame({ ...(nameIn.value.trim() ? { first: nameIn.value.trim().slice(0, 20) } : {}), gender: f.gender, cls: f.cls, start: f.start, origin: f.origin, history: f.history });
    startGame(s);
    app.screen = 'frontier';
    app.render();
  } }] });
}

export function westHeader(): string {
  const s = S();
  const g = WS(s);
  return `${yearLabel(s.year)} · ${g.region} · ${WEST_ORIGIN_NAME[g.origin]}`;
}
