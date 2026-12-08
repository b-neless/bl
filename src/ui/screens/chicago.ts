// Chicago screens: the year’s choices and the people you know.
// Rules live in src/engine/chicago/life.ts; this only shows them.
import type { Person } from '../../engine/types.js';
import { ageOf, fullName, person } from '../../engine/core.js';
import { CS, chiActions, chiAct, chiYear, chiView, newChiGame, yearLabel, type ChiAction } from '../../engine/chicago/life.js';
import { CHI_CLASS_NAME, CHI_ORIGIN_NAME, type ChiClass, type ChiOrigin } from '../../content/chicago.js';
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
  Now: [I.bolt, 'var(--tomato-d)'], Work: [I.hammer, 'var(--amber-d)'], 'Choose a trade': [I.work, 'var(--amber-d)'], 'Find a job': [I.work, 'var(--amber-d)'], 'Money & home': [I.coin, '#15803D'], Joliet: [I.lock, '#475569'], Careers: [I.crown, '#1E3A8A'],
  War: [I.shield, '#3F6212'], Votes: [I.ballot, '#7C3AED'], 'The town': [I.building, '#92400E'], 'Home & family': [I.heart, 'var(--rose-d)'],
};

function doAct(a: ChiAction): void {
  const s = S(); const p = P();
  let r = '';
  act(() => { r = chiAct(s, p, a.id); return ''; }, { quiet: true });
  if (r === 'RUN') { playShift('run'); return; }
  if (r === 'GIG') { playShift('gig'); return; }
  if (r === 'GI') { playShift('gi'); return; }
  if (r === 'CONTINUE') { playShift(s.shift?.kind === 'run' ? 'run' : s.shift?.kind === 'gig' ? 'gig' : 'gi'); return; }
  if (!P().alive) { go('death'); return; }
  modal({ title: a.label, body: h('p', { class: 'event-text' }, r), tone: /lost|died|thrown off|Somebody else|not one of|NO HELP|lockup|not “your kind”|cousin got/i.test(r) ? 'bad' : 'neutral', actions: [{ label: 'Continue', cls: 'primary' }] });
}

/** The year turns. */
export function chiAgeUI(): void {
  const s = S();
  // the year waits until this year’s choices are made
  if (s.pending.length) { showPending(); return; }
  let news: string[] = [];
  act(() => { news = chiYear(s); return ''; }, { quiet: true });
  if (!P().alive) { go('death'); return; }
  modal({
    title: `${yearLabel(s.year)} · age ${ageOf(s, P())}`,
    emoji: '🎷',
    body: news.length ? h('div', { class: 'stack' }, news.slice(0, 8).map((n) => h('p', { class: 'event-text' }, n))) : h('p', { class: 'event-text' }, 'A quiet year.'),
    actions: [{ label: 'Continue', cls: 'primary', onClick: () => setTimeout(() => { if (S().pending.length) showPending(); }, 80) }],
  });
}

function actionGrid(acts: ChiAction[]): HTMLElement {
  const groups = [...new Set(acts.map((a) => a.group))];
  return h('div', { class: 'stack' }, groups.map((g) => {
    const [ic, c] = GROUP_ICON[g] ?? [I.star, 'var(--slate-d)'];
    return h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(ic, c), h('h3', null, g)),
      h('div', { class: 'act-grid' }, acts.filter((a) => a.group === g).map((a) => h('div', { class: `act-row ${a.locked ? 'locked' : ''}` },
        btn(a.label, () => doAct(a), { cls: `small block ${a.id === 'c_continue' ? 'primary' : ''}`, disabled: a.locked ?? false, title: a.locked ?? a.hint }),
        a.locked && a.locked !== 'Done this year.' ? h('small', { class: 'muted' }, a.locked) : a.hint ? h('small', { class: 'muted' }, a.hint) : null))));
  }));
}

export function chiScreen(): HTMLElement {
  const s = S(); const p = P();
  if (!p.alive) { go('death'); return h('div'); }
  const v = chiView(s);
  return h('div', { class: 'screen stack' },
    ...(app.settings.ui === 'phone' ? phoneRomeHeader() : []),
    h('div', { class: 'panel chi-hero' },
      h('div', { class: 'panel-head' }, h('span', { class: 'rb-emo' }, '🎷'), h('div', { style: 'flex:1' }, h('h3', null, `${v.year} · Chicago`), h('div', { class: 'muted small' }, [v.president, v.mayor, v.cls.split(' — ')[0]].filter(Boolean).join(' · ')))),
      h('div', { class: 'row wrap' },
        h('span', { class: 'chip' }, `📍 ${v.hood}`),
        h('span', { class: 'chip' }, `🧭 ${v.origin}`),
        v.house ? h('span', { class: 'chip' }, v.house === 'mansion' ? '🏛️ a mansion on the lake' : `🏠 a bungalow${v.mortgage ? ` (${v.mortgage} years of payments left)` : ''}`) : null,
        v.stocks > 0 ? h('span', { class: 'chip' }, `📈 stocks ${money(s, v.stocks)}`) : null,
        v.trade ? h('span', { class: `chip ${v.idle ? 'bad' : ''}` }, `🔨 ${v.trade.name}${v.idle ? ' — laid off' : ` · skill ${Math.round(v.trade.skill)}`}`) : null,
        v.studying ? h('span', { class: 'chip' }, `🎓 at college until ${v.studying}`) : v.degree ? h('span', { class: 'chip' }, '🎓 college degree') : null,
        v.career ? h('span', { class: 'chip' }, `⭐ ${v.career}`) : null,
        v.heat !== undefined ? h('span', { class: 'chip bad' }, `🚨 heat ${v.heat}`) : null,
        v.prison ? h('span', { class: 'chip bad' }, `🔒 ${v.prison} year${v.prison === 1 ? '' : 's'} left in Joliet`) : null,
        v.dry ? h('span', { class: 'chip' }, '🍸 Prohibition') : null,
        v.election ? h('span', { class: 'chip' }, v.election === 'presidential' ? '🗳️ a presidential election' : '🗳️ a mayoral election') : null,
        v.war ? h('span', { class: 'chip bad' }, `⚔️ ${v.war.name}`) : null,
        v.hard ? h('span', { class: 'chip bad' }, '🥀 hard times') : null),
      meter('Standing', v.standing, I.crown, 'var(--sun-d)'),
      h('p', { class: 'muted small' }, [v.gigs ? `${v.gigs} night${v.gigs === 1 ? '' : 's'} on the bandstand` : '', v.runs ? `${v.runs} beer run${v.runs === 1 ? '' : 's'}` : '', v.campaigns ? `${v.campaigns} campaign${v.campaigns === 1 ? '' : 's'}` : ''].filter(Boolean).join(' · '))),
    v.news.length ? h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.calendar, 'var(--violet-d)'), h('h3', null, 'This year')), ...v.news.slice(0, 6).map((n) => h('p', { class: 'small' }, n))) : null,
    actionGrid(chiActions(s, p)),
    h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.forward, 'var(--slate-d)'), h('h3', null, 'The year turns')),
      h('p', { class: 'muted small' }, 'When you are ready, let the year turn: the paycheck and the rent, the coal for the winter, the Fourth of July, and the headlines in the Tribune.'),
      btn(`End ${yearLabel(s.year)}`, () => chiAgeUI(), { cls: 'primary', icon: svg(I.forward) })));
}

function personRow(o: Person, role?: string): HTMLElement {
  const s = S();
  const r = P().rels[o.id];
  return h('div', { class: 'li' }, h('span', { html: avatarSvg(o, ageOf(s, o), { size: 40, dead: !o.alive }) }),
    h('div', { style: 'flex:1;min-width:0' }, h('b', null, fullName(o)), h('div', { class: 'muted small' }, [role ?? r?.kind ?? '', o.alive ? `${ageOf(s, o)}` : `died ${yearLabel(o.deathYear ?? s.year)}`, o.trade ?? '', r ? `fondness ${Math.round(r.aff)}` : ''].filter(Boolean).join(' · '))),
    o.alive && ageOf(s, o) >= 4 ? btn('Talk', () => talkDialog(o.id), { cls: 'small dark', icon: svg(I.chat) }) : null);
}

export function chiPeopleScreen(): HTMLElement {
  const s = S(); const p = P();
  void CS(s);
  const known = Object.keys(p.rels).map((id) => person(s, id)).filter((x): x is Person => !!x);
  const fam = known.filter((o) => ['parent', 'child', 'spouse', 'sibling', 'ex'].includes(p.rels[o.id]!.kind));
  const patron = known.filter((o) => p.rels[o.id]!.kind === 'boss');
  const others = known.filter((o) => !fam.includes(o) && !patron.includes(o));
  return h('div', { class: 'screen stack' },
    h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.heart, 'var(--rose-d)'), h('h3', null, 'Family')),
      fam.length ? h('div', { class: 'list' }, fam.filter((o) => o.alive).map((o) => personRow(o))) : h('p', { class: 'muted' }, 'You have no family left.')),
    patron.length ? h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.crown, 'var(--sun-d)'), h('h3', null, 'The alderman')), h('div', { class: 'list' }, patron.map((o) => personRow(o, 'the alderman')))) : null,
    h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.people, 'var(--teal-d)'), h('h3', null, 'Neighbours and friends')),
      h('div', { class: 'list' }, others.filter((o) => o.alive).map((o) => personRow(o)))),
    h('details', { class: 'panel collapsible' }, h('summary', { class: 'panel-head', style: 'cursor:pointer;list-style:none' }, ti(I.tomb, 'var(--slate-d)'), h('h3', null, 'The cemetery')),
      h('div', { class: 'list' }, known.filter((o) => !o.alive).map((o) => personRow(o)))));
}

export function chiNewLifeDialog(): void {
  const f = { gender: 'male' as 'male' | 'female', cls: 'worker' as ChiClass, start: 'youth' as 'born' | 'youth' | 'adult', origin: 'american' as ChiOrigin, history: 'historical' as 'historical' | 'alternate' };
  const sel = (label: string, opts: [string, string][], on: (v: string) => void, val?: string) => h('label', { class: 'field' }, h('span', null, label), (() => { const e = h('select', null, opts.map(([v, t]) => h('option', { value: v, selected: v === val || undefined }, t))) as HTMLSelectElement; e.onchange = () => on(e.value); return e; })());
  const nameIn = h('input', { type: 'text', placeholder: 'Leave blank for a name of the time', maxlength: '20' }) as HTMLInputElement;
  const body = h('div', { class: 'stack' },
    h('p', null, 'Chicago, 1920: hog butcher for the world, and the fastest-growing city in America. Prohibition has just begun, jazz has come up the river from New Orleans, and the Great Migration is bringing Black families north from the Deep South by the trainload. Ahead: the Outfit and the beer wars, the Crash, the Depression and the New Deal, the world’s fair, and the Second World War.'),
    h('p', { class: 'muted small' }, 'A year at a time: the stockyards, the mills, a desk in the Loop, a shop on the corner; play jazz and run beer for the Outfit, both played as cards; walk a beat; climb the machine from precinct captain to mayor; buy stocks before 1929, or after; go to war, played as cards. The neighbourhoods were drawn on purpose: Black families were last hired and first fired, and kept to the Black Belt by covenants and the bank’s red lines.'),
    h('label', { class: 'field' }, h('span', null, 'First name'), nameIn),
    sel('Gender', [['male', 'Man'], ['female', 'Woman']], (v) => { f.gender = v as 'male' | 'female'; }),
    sel('Family', (['worker', 'clerk', 'shopkeeper', 'professional', 'rich'] as ChiClass[]).map((c) => [c, CHI_CLASS_NAME[c]] as [string, string]), (v) => { f.cls = v as ChiClass; }, 'worker'),
    sel('Origin', (['american', 'irish', 'polish', 'italian', 'black', 'jewish'] as ChiOrigin[]).map((x) => [x, x === 'black' ? 'Black (a family from Mississippi, come north)' : x === 'american' ? 'Old-stock American' : CHI_ORIGIN_NAME[x]] as [string, string]), (v) => { f.origin = v as ChiOrigin; }),
    sel('Start', [['youth', 'Aged 16'], ['adult', 'Aged 20'], ['born', 'Born this year']], (v) => { f.start = v as typeof f.start; }),
    sel('History', [['historical', 'Historical — Prohibition, the Crash, the New Deal, the war…'], ['alternate', 'Alternate history — your own wars, and markets that are anyone’s guess']], (v) => { f.history = v as typeof f.history; }));
  modal({ title: 'Chicago', emoji: '🎷', wide: true, body, actions: [{ label: 'Cancel' }, { label: 'Begin', cls: 'primary', onClick: () => {
    const s = newChiGame({ ...(nameIn.value.trim() ? { first: nameIn.value.trim().slice(0, 20) } : {}), gender: f.gender, cls: f.cls, start: f.start, origin: f.origin, history: f.history });
    startGame(s);
    app.screen = 'chicago';
    app.render();
  } }] });
}

export function chiHeader(): string {
  const s = S();
  const g = CS(s);
  return `${yearLabel(s.year)} · ${g.hood} · ${CHI_ORIGIN_NAME[g.origin]}`;
}
