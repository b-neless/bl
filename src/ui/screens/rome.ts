// Roman Life screens: the Forum (this year’s choices), the household and the people you know.
// Rules live in src/engine/rome/life.ts; this only shows them.
import type { Person } from '../../engine/types.js';
import { ageOf, fullName, money, person } from '../../engine/core.js';
import { RS, romeActions, romeAct, romeYear, romeView, newRomanGame, yearLabel, CLASS_NAME, type RomeAction } from '../../engine/rome/life.js';
import type { RomeClass } from '../../engine/rome/rtypes.js';
import { RANKS } from '../../content/rome.js';
import { h, btn, svg, ti, meter } from '../dom.js';
import { I } from '../icons.js';
import { app, S, P, act, modal, go, showPending } from '../app.js';
import { playShift } from './shift.js';
import { talkDialog } from './world2.js';
import { avatarSvg } from '../avatar.js';
import { startGame } from './meta.js';
import { phoneRomeHeader } from './phone.js';

const GROUP_ICON: Record<string, [string, string]> = {
  Now: [I.bolt, 'var(--tomato-d)'], Work: [I.work, 'var(--amber-d)'], 'Choose a trade': [I.hammer, 'var(--amber-d)'], 'Patron & public life': [I.crown, 'var(--sun-d)'],
  'The city': [I.building, 'var(--sky-d)'], Home: [I.home, 'var(--teal-d)'], Family: [I.heart, 'var(--rose-d)'], 'The legions': [I.shield, '#B23A2E'], 'The arena': [I.fire, 'var(--tomato-d)'],
};

function doAct(a: RomeAction): void {
  const s = S(); const p = P();
  let r = '';
  act(() => { r = romeAct(s, p, a.id); return ''; }, { quiet: true });
  if (r === 'LEGION' || r === 'ARENA') { playShift(r === 'LEGION' ? 'legion' : 'arena'); return; }
  modal({ title: a.label, body: h('p', { class: 'event-text' }, r), tone: /died|lost|burned|robbed|passed you over|cursed/i.test(r) ? 'bad' : 'neutral', actions: [{ label: 'Continue', cls: 'primary' }] });
}

/** The year turns. */
export function romeAgeUI(): void {
  const s = S();
  // the year waits until this year’s choices are made
  if (s.pending.length) { showPending(); return; }
  let news: string[] = [];
  act(() => { news = romeYear(s); return ''; }, { quiet: true });
  if (!P().alive) { go('death'); return; }
  modal({
    title: `${yearLabel(s.year)} · age ${ageOf(s, P())}`,
    emoji: '🏛️',
    body: news.length ? h('div', { class: 'stack' }, news.slice(0, 8).map((n) => h('p', { class: 'event-text' }, n))) : h('p', { class: 'event-text' }, 'A quiet year in the city.'),
    actions: [{ label: 'Continue', cls: 'primary', onClick: () => setTimeout(() => { if (S().pending.length) showPending(); }, 80) }],
  });
}

function actionGrid(acts: RomeAction[]): HTMLElement {
  const groups = [...new Set(acts.map((a) => a.group))];
  return h('div', { class: 'stack' }, groups.map((g) => {
    const [ic, c] = GROUP_ICON[g] ?? [I.star, 'var(--slate-d)'];
    return h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(ic, c), h('h3', null, g)),
      h('div', { class: 'act-grid' }, acts.filter((a) => a.group === g).map((a) => h('div', { class: `act-row ${a.locked ? 'locked' : ''}` },
        btn(a.label, () => doAct(a), { cls: `small block ${a.id === 'r_continue' ? 'primary' : ''}`, disabled: a.locked ?? false, title: a.locked ?? a.hint }),
        a.locked && a.locked !== 'Done for this year.' ? h('small', { class: 'muted' }, a.locked) : a.hint ? h('small', { class: 'muted' }, a.hint) : null))));
  }));
}

export function forumScreen(): HTMLElement {
  const s = S(); const p = P();
  if (!p.alive) { go('death'); return h('div'); }
  const v = romeView(s);
  const r = RS(s);
  const lg = v.legion; const lu = v.ludus;
  const status = lg ? `${RANKS[lg.rank]} of ${lg.legion}, ${lg.province} · ${lg.years} years served${lg.decorations.length ? ` · ${lg.decorations.join(', ')}` : ''}`
    : lu ? `Gladiator at ${lu.school} · ${lu.wins} wins, ${lu.losses} losses · contract to ${yearLabel(lu.since + lu.term)}`
    : v.trade ? `${v.trade.name}${v.trade.shop ? ' with your own shop' : ''} · skill ${Math.round(v.trade.skill)}`
    : p.trade ?? 'Citizen';
  return h('div', { class: 'screen stack' },
    ...(app.settings.ui === 'phone' ? phoneRomeHeader() : []),
    h('div', { class: 'panel rome-hero' },
      h('div', { class: 'panel-head' }, h('span', { class: 'rb-emo' }, '🏛️'), h('div', { style: 'flex:1' }, h('h3', null, `${v.year} · Rome`), h('div', { class: 'muted small' }, `${v.republic ? `The age of ${v.emperor}` : `Emperor ${v.emperor}`} · ${v.cls}`)), h('span', { class: 'chip' }, money(s, p.cash))),
      h('p', { class: 'small' }, status),
      h('div', { class: 'row wrap' },
        h('span', { class: 'chip' }, svg(I.home), v.home.name),
        v.estate ? h('span', { class: 'chip good' }, svg(I.leaf), `Land ${money(s, v.estate)}`) : null,
        v.debt ? h('span', { class: 'chip bad' }, svg(I.coin), `Debt ${money(s, v.debt)}`) : null,
        r.dole ? h('span', { class: 'chip' }, svg(I.chef), 'On the grain dole') : null,
        v.veteran ? h('span', { class: 'chip good' }, svg(I.star), `Veteran of ${v.veteran.legion}`) : null,
        v.war ? h('span', { class: 'chip bad' }, svg(I.warning), v.war.name) : null),
      meter('Dignitas', v.dignitas, I.crown, 'var(--sun-d)'),
      r.cls === 'equestrian' || r.cls === 'senatorial' ? meter('Favour at the palace', v.favour, I.star, 'var(--violet-d)') : null,
      v.offices.length ? h('p', { class: 'muted small' }, `Offices held: ${v.offices.join(' · ')}`) : null),
    v.news.length ? h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.calendar, 'var(--violet-d)'), h('h3', null, 'This year')), ...v.news.slice(0, 6).map((n) => h('p', { class: 'small' }, n))) : null,
    actionGrid(romeActions(s, p)),
    h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.forward, 'var(--slate-d)'), h('h3', null, 'The year turns')),
      h('p', { class: 'muted small' }, 'When you have done what you want this year, let it end: your earnings come in, rent and bread are paid, and the news of the next year arrives.'),
      btn(`End ${yearLabel(s.year)}`, () => romeAgeUI(), { cls: 'primary', icon: svg(I.forward) })));
}

function personRow(o: Person, role?: string): HTMLElement {
  const s = S();
  const r = P().rels[o.id];
  return h('div', { class: 'li' }, h('span', { html: avatarSvg(o, ageOf(s, o), { size: 40, dead: !o.alive }) }),
    h('div', { style: 'flex:1;min-width:0' }, h('b', null, fullName(o)), h('div', { class: 'muted small' }, [role ?? r?.kind ?? '', o.alive ? `${ageOf(s, o)}` : `died ${yearLabel(o.deathYear ?? s.year)}`, o.trade ?? '', r ? `fondness ${Math.round(r.aff)}` : ''].filter(Boolean).join(' · '))),
    o.alive && ageOf(s, o) >= 4 ? btn('Talk', () => talkDialog(o.id), { cls: 'small dark', icon: svg(I.chat) }) : null);
}

export function romePeopleScreen(): HTMLElement {
  const s = S(); const p = P();
  const r = RS(s);
  const known = Object.keys(p.rels).map((id) => person(s, id)).filter((x): x is Person => !!x);
  const fam = known.filter((o) => ['parent', 'child', 'spouse', 'sibling', 'ex'].includes(p.rels[o.id]!.kind));
  const patron = person(s, r.patron);
  const others = known.filter((o) => !fam.includes(o) && o !== patron);
  return h('div', { class: 'screen stack' },
    h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.heart, 'var(--rose-d)'), h('h3', null, 'Family')),
      fam.length ? h('div', { class: 'list' }, fam.filter((o) => o.alive).map((o) => personRow(o))) : h('p', { class: 'muted' }, 'You have no family left.')),
    patron ? h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.crown, 'var(--sun-d)'), h('h3', null, 'Your patron')), h('div', { class: 'list' }, personRow(patron, 'patron'))) : null,
    h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.people, 'var(--teal-d)'), h('h3', null, 'Friends and neighbours')),
      h('div', { class: 'list' }, others.filter((o) => o.alive).map((o) => personRow(o)))),
    h('details', { class: 'panel collapsible' }, h('summary', { class: 'panel-head', style: 'cursor:pointer;list-style:none' }, ti(I.tomb, 'var(--slate-d)'), h('h3', null, 'The tombs on the Appian Way')),
      h('div', { class: 'list' }, known.filter((o) => !o.alive).map((o) => personRow(o)))));
}

export function romeNewLifeDialog(): void {
  const f = { gender: 'male' as 'male' | 'female', cls: 'plebs' as RomeClass, start: 'youth' as 'born' | 'youth' | 'adult', history: 'historical' as 'historical' | 'alternate', period: 'empire' as 'empire' | 'republic' };
  const intro = h('p', null);
  const setIntro = () => { intro.textContent = f.period === 'republic' ? 'Rome, 133 BC. The Republic rules the Mediterranean, and is tearing itself apart: the Gracchi, Marius and Sulla, Spartacus, Pompey and Caesar — and, at the end, an emperor.' : 'Rome, AD 54. A city of a million people under a sixteen-year-old emperor called Nero. Tenements six storeys high, free bread for citizens, games in the arena — and fire, fever and informers.'; };
  setIntro();
  const sel = (label: string, opts: [string, string][], on: (v: string) => void) => h('label', { class: 'field' }, h('span', null, label), (() => { const e = h('select', null, opts.map(([v, t]) => h('option', { value: v }, t))) as HTMLSelectElement; e.onchange = () => on(e.value); return e; })());
  const nameIn = h('input', { type: 'text', placeholder: 'Leave blank for a Roman name', maxlength: '20' }) as HTMLInputElement;
  const body = h('div', { class: 'stack' },
    sel('When', [['empire', 'Imperial Rome, AD 54 — under Nero'], ['republic', 'The Republic, 133 BC — the age of the Gracchi']], (v) => { f.period = v as typeof f.period; setIntro(); }),
    intro,
    h('p', { class: 'muted small' }, 'A year at a time: learn a trade or live off your land, cultivate a patron, join the legions or the gladiators, climb the ladder of offices — and live through fires, plagues, civil wars and the moods of emperors.'),
    h('label', { class: 'field' }, h('span', null, 'First name (praenomen)'), nameIn),
    sel('Gender', [['male', 'Man'], ['female', 'Woman']], (v) => { f.gender = v as 'male' | 'female'; }),
    sel('Family', (['plebs', 'libertine', 'equestrian', 'senatorial'] as RomeClass[]).map((c) => [c, ({ plebs: 'Plebeian — a garret in a tenement, a trade, a patron', libertine: 'A freedman’s child — your father was a slave; you are freeborn', equestrian: 'Equestrian — land, money and a town house', senatorial: 'Senatorial — an old name, great wealth, and danger' } as Record<RomeClass, string>)[c]] as [string, string]), (v) => { f.cls = v as RomeClass; }),
    sel('Start', [['youth', 'Aged 16, just come of age'], ['adult', 'Aged 20'], ['born', 'Born this year']], (v) => { f.start = v as typeof f.start; }),
    sel('History', [['historical', 'Historical — the real events of the years you live through'], ['alternate', 'Alternate history — your own wars and plagues']], (v) => { f.history = v as typeof f.history; }));
  modal({ title: 'Roman Life', emoji: '🏛️', wide: true, body, actions: [{ label: 'Cancel' }, { label: 'Begin', cls: 'primary', onClick: () => {
    const s = newRomanGame({ ...(nameIn.value.trim() ? { first: nameIn.value.trim().slice(0, 20) } : {}), gender: f.gender, cls: f.cls, start: f.start, history: f.history, period: f.period });
    startGame(s);
    app.screen = 'forum';
    app.render();
  } }] });
}

export function romeHeader(): string {
  const s = S();
  return `${yearLabel(s.year)} · ${CLASS_NAME[RS(s).cls]}`;
}
