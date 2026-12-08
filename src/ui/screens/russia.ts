// St Petersburg screens: the year’s choices and the people you know.
// Rules live in src/engine/russia/life.ts; this only shows them.
import type { Person } from '../../engine/types.js';
import { ageOf, fullName, person } from '../../engine/core.js';
import { RS, ruActions, ruAct, ruYear, ruView, newRuGame, yearLabel, placeName, type RuAction } from '../../engine/russia/life.js';
import { RU_CLASS_NAME, RU_FAITH_NAME, type RuClass, type RuFaith } from '../../content/russia.js';
import { h, btn, svg, ti, meter } from '../dom.js';
import { I } from '../icons.js';
import { app, S, P, act, modal, go, showPending } from '../app.js';
import { playShift } from './shift.js';
import { talkDialog } from './world2.js';
import { avatarSvg } from '../avatar.js';
import { startGame } from './meta.js';
import { phoneRomeHeader } from './phone.js';

const GROUP_ICON: Record<string, [string, string]> = {
  Now: [I.bolt, 'var(--tomato-d)'], Work: [I.hammer, 'var(--amber-d)'], 'Choose a trade': [I.work, 'var(--amber-d)'], 'Find work': [I.work, 'var(--amber-d)'], Moving: [I.forward, '#0E7490'], 'The underground': [I.flame, '#B91C1C'], Exile: [I.lock, '#475569'], 'The camp': [I.lock, '#475569'], Careers: [I.crown, '#1E3A8A'],
  War: [I.shield, '#991B1B'], Votes: [I.ballot, '#7C3AED'], 'The town': [I.building, '#92400E'], 'Home & family': [I.heart, 'var(--rose-d)'],
};

function doAct(a: RuAction): void {
  const s = S(); const p = P();
  let r = '';
  act(() => { r = ruAct(s, p, a.id); return ''; }, { quiet: true });
  if (r === 'ZAVOD') { playShift('zavod'); return; }
  if (r === 'PODPOLYE') { playShift('podpolye'); return; }
  if (r === 'SOLDAT') { playShift('soldat'); return; }
  if (r === 'CONTINUE') { playShift(s.shift?.kind === 'zavod' ? 'zavod' : s.shift?.kind === 'podpolye' ? 'podpolye' : 'soldat'); return; }
  if (!P().alive) { go('death'); return; }
  modal({ title: a.label, body: h('p', { class: 'event-text' }, r), tone: /lost|died|Somebody|caught|chose another/i.test(r) ? 'bad' : 'neutral', actions: [{ label: 'Continue', cls: 'primary' }] });
}

/** The year turns. */
export function ruAgeUI(): void {
  const s = S();
  // the year waits until this year’s choices are made
  if (s.pending.length) { showPending(); return; }
  let news: string[] = [];
  act(() => { news = ruYear(s); return ''; }, { quiet: true });
  if (!P().alive) { go('death'); return; }
  modal({
    title: `${yearLabel(s.year)} · age ${ageOf(s, P())}`,
    emoji: '🏰',
    body: news.length ? h('div', { class: 'stack' }, news.slice(0, 8).map((n) => h('p', { class: 'event-text' }, n))) : h('p', { class: 'event-text' }, 'A quiet year.'),
    actions: [{ label: 'Continue', cls: 'primary', onClick: () => setTimeout(() => { if (S().pending.length) showPending(); }, 80) }],
  });
}

function actionGrid(acts: RuAction[]): HTMLElement {
  const groups = [...new Set(acts.map((a) => a.group))];
  return h('div', { class: 'stack' }, groups.map((g) => {
    const [ic, c] = GROUP_ICON[g] ?? [I.star, 'var(--slate-d)'];
    return h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(ic, c), h('h3', null, g)),
      h('div', { class: 'act-grid' }, acts.filter((a) => a.group === g).map((a) => h('div', { class: `act-row ${a.locked ? 'locked' : ''}` },
        btn(a.label, () => doAct(a), { cls: `small block ${a.id === 'r_continue' ? 'primary' : ''}`, disabled: a.locked ?? false, title: a.locked ?? a.hint }),
        a.locked && a.locked !== 'Done this year.' ? h('small', { class: 'muted' }, a.locked) : a.hint ? h('small', { class: 'muted' }, a.hint) : null))));
  }));
}

export function ruScreen(): HTMLElement {
  const s = S(); const p = P();
  if (!p.alive) { go('death'); return h('div'); }
  const v = ruView(s);
  return h('div', { class: 'screen stack' },
    ...(app.settings.ui === 'phone' ? phoneRomeHeader() : []),
    h('div', { class: 'panel rus-hero' },
      h('div', { class: 'panel-head' }, h('span', { class: 'rb-emo' }, '🏰'), h('div', { style: 'flex:1' }, h('h3', null, `${v.year} · ${v.place}`), h('div', { class: 'muted small' }, [v.ruler.replace(/^the /, 'The '), v.cls.split(' — ')[0]].filter(Boolean).join(' · ')))),
      h('div', { class: 'row wrap' },
        h('span', { class: 'chip' }, `✝️ ${v.faith}`),
        v.land ? h('span', { class: 'chip' }, `🌾 ${v.land} desyatinas of allotment${v.redemption ? ' (redemption payments)' : ''}`) : null,
        v.former ? h('span', { class: 'chip bad' }, '🚫 a “former person”') : null,
        v.degree ? h('span', { class: 'chip' }, '🎓 diploma') : null,
        v.studying ? h('span', { class: 'chip' }, `🎓 ${v.studyFor === 'junker' ? 'military school' : v.studyFor === 'bestuzhev' ? 'the Bestuzhev Courses' : 'university'} until ${v.studying}`) : null,
        v.exile ? h('span', { class: 'chip bad' }, `⛓️ ${v.exile} year${v.exile === 1 ? '' : 's'} left`) : null,
        v.revolutionary ? h('span', { class: 'chip bad' }, `🕯️ underground · heat ${v.heat}`) : null,
        v.trade ? h('span', { class: 'chip' }, `🔨 ${v.trade.name} · skill ${Math.round(v.trade.skill)}`) : null,
        v.career ? h('span', { class: 'chip' }, `⭐ ${v.career}`) : null,
        v.vote ? h('span', { class: 'chip' }, '🗳️ you have the vote') : null,
        v.election ? h('span', { class: 'chip' }, '📣 an election') : null,
        v.war ? h('span', { class: 'chip bad' }, `⚔️ ${v.war.name}`) : null,
        v.hard ? h('span', { class: 'chip bad' }, '🥀 hard times') : null),
      meter('Standing', v.standing, I.crown, 'var(--sun-d)'),
      h('p', { class: 'muted small' }, [v.shifts ? `${v.shifts} shift${v.shifts === 1 ? '' : 's'} at the works` : '', v.leaflets ? `${v.leaflets} night${v.leaflets === 1 ? '' : 's'} in the underground` : '', v.campaigns ? `${v.campaigns} campaign${v.campaigns === 1 ? '' : 's'}` : ''].filter(Boolean).join(' · '))),
    v.news.length ? h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.calendar, 'var(--violet-d)'), h('h3', null, 'This year')), ...v.news.slice(0, 6).map((n) => h('p', { class: 'small' }, n))) : null,
    actionGrid(ruActions(s, p)),
    h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.forward, 'var(--slate-d)'), h('h3', null, 'The year turns')),
      h('p', { class: 'muted small' }, 'When you are ready, let the year turn: the wages and the rent, firewood for the winter, Easter, and the news in the papers — or the rumours in the queues.'),
      btn(`End ${yearLabel(s.year)}`, () => ruAgeUI(), { cls: 'primary', icon: svg(I.forward) })));
}

function personRow(o: Person, role?: string): HTMLElement {
  const s = S();
  const r = P().rels[o.id];
  return h('div', { class: 'li' }, h('span', { html: avatarSvg(o, ageOf(s, o), { size: 40, dead: !o.alive }) }),
    h('div', { style: 'flex:1;min-width:0' }, h('b', null, fullName(o)), h('div', { class: 'muted small' }, [role ?? r?.kind ?? '', o.alive ? `${ageOf(s, o)}` : `died ${yearLabel(o.deathYear ?? s.year)}`, o.trade ?? '', r ? `fondness ${Math.round(r.aff)}` : ''].filter(Boolean).join(' · '))),
    o.alive && ageOf(s, o) >= 4 ? btn('Talk', () => talkDialog(o.id), { cls: 'small dark', icon: svg(I.chat) }) : null);
}

export function ruPeopleScreen(): HTMLElement {
  const s = S(); const p = P();
  void RS(s);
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

export function ruNewLifeDialog(): void {
  const f = { gender: 'male' as 'male' | 'female', cls: 'townsman' as RuClass, faith: 'orthodox' as RuFaith, start: 'youth' as 'born' | 'youth' | 'adult', history: 'historical' as 'historical' | 'alternate' };
  const sel = (label: string, opts: [string, string][], on: (v: string) => void, val?: string) => h('label', { class: 'field' }, h('span', null, label), (() => { const e = h('select', null, opts.map(([v, t]) => h('option', { value: v, selected: v === val || undefined }, t))) as HTMLSelectElement; e.onchange = () => on(e.value); return e; })());
  const nameIn = h('input', { type: 'text', placeholder: 'Leave blank for a name of the time', maxlength: '20' }) as HTMLInputElement;
  const body = h('div', { class: 'stack' },
    h('p', null, 'St Petersburg, 1861: the Tsar has just freed the serfs. The capital of an empire of estates, with the Table of Ranks for those who serve, factories on the Vyborg side, and students reading forbidden books. Ahead: the reforms and the bombs, Bloody Sunday and the Duma, the Great War, the revolutions of 1917, the civil war, the Five-Year Plans and the Terror, the siege — and victory.'),
    h('p', { class: 'muted small' }, 'A year at a time: a village allotment, the factory, a trade, a shop or a parish; work at the Putilov works and print leaflets in the underground (both played as cards); the army (played as cards), the Table of Ranks, the Duma, the Party. Jews were kept to the Pale unless privileged and barred from state service; women could not vote until 1917; after 1917, nobles, priests and merchants became “former people”.'),
    h('label', { class: 'field' }, h('span', null, 'First name'), nameIn),
    sel('Gender', [['male', 'Man'], ['female', 'Woman']], (v) => { f.gender = v as 'male' | 'female'; }),
    sel('Family', (['peasant', 'townsman', 'merchant', 'clergy', 'noble'] as RuClass[]).map((c) => [c, RU_CLASS_NAME[c]] as [string, string]), (v) => { f.cls = v as RuClass; }, 'townsman'),
    sel('Faith', (['orthodox', 'jewish', 'lutheran', 'catholic'] as RuFaith[]).map((x) => [x, x === 'jewish' ? 'Jewish (starts in Vilna, in the Pale)' : RU_FAITH_NAME[x]] as [string, string]), (v) => { f.faith = v as RuFaith; }),
    sel('Start', [['youth', 'Aged 16'], ['adult', 'Aged 20'], ['born', 'Born this year']], (v) => { f.start = v as typeof f.start; }),
    sel('History', [['historical', 'Historical — 1861, 1905, 1917, the siege…'], ['alternate', 'Alternate history — your own wars']], (v) => { f.history = v as typeof f.history; }));
  modal({ title: 'St Petersburg', emoji: '🏰', wide: true, body, actions: [{ label: 'Cancel' }, { label: 'Begin', cls: 'primary', onClick: () => {
    const s = newRuGame({ ...(nameIn.value.trim() ? { first: nameIn.value.trim().slice(0, 20) } : {}), gender: f.gender, cls: f.cls, faith: f.faith, start: f.start, history: f.history });
    startGame(s);
    app.screen = 'petersburg';
    app.render();
  } }] });
}

export function ruHeader(): string {
  const s = S();
  const g = RS(s);
  return `${yearLabel(s.year)} · ${placeName(s, g)} · ${RU_FAITH_NAME[g.faith].split(' (')[0]}`;
}
