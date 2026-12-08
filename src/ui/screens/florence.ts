// Florence screens: the year’s choices and the people you know.
// Rules live in src/engine/florence/life.ts; this only shows them.
import type { Person } from '../../engine/types.js';
import { ageOf, fullName, person } from '../../engine/core.js';
import { FS, flActions, flAct, flYear, flView, newFlGame, yearLabel, placeName, type FlAction } from '../../engine/florence/life.js';
import { FL_CLASS_NAME, FL_FAITH_NAME, type FlClass, type FlFaith } from '../../content/florence.js';
import { h, btn, svg, ti, meter } from '../dom.js';
import { I } from '../icons.js';
import { app, S, P, act, modal, go, showPending } from '../app.js';
import { playShift } from './shift.js';
import { talkDialog } from './world2.js';
import { avatarSvg } from '../avatar.js';
import { startGame } from './meta.js';
import { phoneRomeHeader } from './phone.js';

const GROUP_ICON: Record<string, [string, string]> = {
  Now: [I.bolt, 'var(--tomato-d)'], Work: [I.hammer, 'var(--amber-d)'], 'Choose a trade': [I.work, 'var(--amber-d)'], 'Find work': [I.work, 'var(--amber-d)'], Moving: [I.forward, '#0E7490'], Exile: [I.lock, '#475569'], 'The city': [I.building, '#7F1D1D'], Votes: [I.ballot, '#7C3AED'], Careers: [I.badge, '#1E3A8A'],
  War: [I.shield, '#991B1B'], 'The town': [I.building, '#92400E'], 'Home & family': [I.heart, 'var(--rose-d)'],
};

function doAct(a: FlAction): void {
  const s = S(); const p = P();
  let r = '';
  act(() => { r = flAct(s, p, a.id); return ''; }, { quiet: true });
  if (r === 'BOTTEGA') { playShift('bottega'); return; }
  if (r === 'BANCO') { playShift('banco'); return; }
  if (r === 'GUERRA') { playShift('guerra'); return; }
  if (r === 'CONTINUE') { playShift(s.shift?.kind === 'bottega' ? 'bottega' : s.shift?.kind === 'banco' ? 'banco' : 'guerra'); return; }
  if (!P().alive) { go('death'); return; }
  modal({ title: a.label, body: h('p', { class: 'event-text' }, r), tone: /lost|died|Somebody|No answer|not drawn/i.test(r) ? 'bad' : 'neutral', actions: [{ label: 'Continue', cls: 'primary' }] });
}

/** The year turns. */
export function flAgeUI(): void {
  const s = S();
  // the year waits until this year’s choices are made
  if (s.pending.length) { showPending(); return; }
  let news: string[] = [];
  act(() => { news = flYear(s); return ''; }, { quiet: true });
  if (!P().alive) { go('death'); return; }
  modal({
    title: `${yearLabel(s.year)} · age ${ageOf(s, P())}`,
    emoji: '⚜️',
    body: news.length ? h('div', { class: 'stack' }, news.slice(0, 8).map((n) => h('p', { class: 'event-text' }, n))) : h('p', { class: 'event-text' }, 'A quiet year.'),
    actions: [{ label: 'Continue', cls: 'primary', onClick: () => setTimeout(() => { if (S().pending.length) showPending(); }, 80) }],
  });
}

function actionGrid(acts: FlAction[]): HTMLElement {
  const groups = [...new Set(acts.map((a) => a.group))];
  return h('div', { class: 'stack' }, groups.map((g) => {
    const [ic, c] = GROUP_ICON[g] ?? [I.star, 'var(--slate-d)'];
    return h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(ic, c), h('h3', null, g)),
      h('div', { class: 'act-grid' }, acts.filter((a) => a.group === g).map((a) => h('div', { class: `act-row ${a.locked ? 'locked' : ''}` },
        btn(a.label, () => doAct(a), { cls: `small block ${a.id === 'f_continue' ? 'primary' : ''}`, disabled: a.locked ?? false, title: a.locked ?? a.hint }),
        a.locked && a.locked !== 'Done this year.' ? h('small', { class: 'muted' }, a.locked) : a.hint ? h('small', { class: 'muted' }, a.hint) : null))));
  }));
}

export function flScreen(): HTMLElement {
  const s = S(); const p = P();
  if (!p.alive) { go('death'); return h('div'); }
  const v = flView(s);
  return h('div', { class: 'screen stack' },
    ...(app.settings.ui === 'phone' ? phoneRomeHeader() : []),
    h('div', { class: 'panel flo-hero' },
      h('div', { class: 'panel-head' }, h('span', { class: 'rb-emo' }, '⚜️'), h('div', { style: 'flex:1' }, h('h3', null, `${v.year} · ${v.place}`), h('div', { class: 'muted small' }, [v.ruler.replace(/^the /, 'The '), v.cls.split(' — ')[0]].filter(Boolean).join(' · ')))),
      h('div', { class: 'row wrap' },
        h('span', { class: 'chip' }, `${v.faith === 'Jewish' ? '✡️' : '✝️'} ${v.faith}`),
        v.learned ? h('span', { class: 'chip' }, '📜 Latin') : null,
        v.studying ? h('span', { class: 'chip' }, `📜 studying until ${v.studying}`) : null,
        v.exile ? h('span', { class: 'chip bad' }, `🚪 exile · ${v.exile} year${v.exile === 1 ? '' : 's'} left`) : null,
        v.faction ? h('span', { class: 'chip' }, `🏳️ ${v.faction}`) : null,
        v.trade ? h('span', { class: 'chip' }, `🔨 ${v.trade.name} · skill ${Math.round(v.trade.skill)}`) : null,
        v.career ? h('span', { class: 'chip' }, `⭐ ${v.career}`) : null,
        v.vote ? h('span', { class: 'chip' }, '🗳️ you have the vote') : null,
        v.war ? h('span', { class: 'chip bad' }, `⚔️ ${v.war.name}`) : null,
        v.hard ? h('span', { class: 'chip bad' }, '🥀 hard times') : null),
      meter('Standing', v.standing, I.crown, 'var(--sun-d)'),
      h('p', { class: 'muted small' }, [v.shifts ? `${v.shifts} day${v.shifts === 1 ? '' : 's'} in the bottega` : '', v.deals ? `${v.deals} day${v.deals === 1 ? '' : 's'} of business` : '', v.campaigns ? `${v.campaigns} campaign${v.campaigns === 1 ? '' : 's'}` : ''].filter(Boolean).join(' · '))),
    v.news.length ? h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.calendar, 'var(--violet-d)'), h('h3', null, 'This year')), ...v.news.slice(0, 6).map((n) => h('p', { class: 'small' }, n))) : null,
    actionGrid(flActions(s, p)),
    h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.forward, 'var(--slate-d)'), h('h3', null, 'The year turns')),
      h('p', { class: 'muted small' }, 'When you are ready, let the year turn: the rent and the bread, the harvest and the vintage, Carnival and Lent, and the news in the Piazza.'),
      btn(`End ${yearLabel(s.year)}`, () => flAgeUI(), { cls: 'primary', icon: svg(I.forward) })));
}

function personRow(o: Person, role?: string): HTMLElement {
  const s = S();
  const r = P().rels[o.id];
  return h('div', { class: 'li' }, h('span', { html: avatarSvg(o, ageOf(s, o), { size: 40, dead: !o.alive }) }),
    h('div', { style: 'flex:1;min-width:0' }, h('b', null, fullName(o)), h('div', { class: 'muted small' }, [role ?? r?.kind ?? '', o.alive ? `${ageOf(s, o)}` : `died ${yearLabel(o.deathYear ?? s.year)}`, o.trade ?? '', r ? `fondness ${Math.round(r.aff)}` : ''].filter(Boolean).join(' · '))),
    o.alive && ageOf(s, o) >= 4 ? btn('Talk', () => talkDialog(o.id), { cls: 'small dark', icon: svg(I.chat) }) : null);
}

export function flPeopleScreen(): HTMLElement {
  const s = S(); const p = P();
  void FS(s);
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
    h('details', { class: 'panel collapsible' }, h('summary', { class: 'panel-head', style: 'cursor:pointer;list-style:none' }, ti(I.tomb, 'var(--slate-d)'), h('h3', null, 'The family tomb')),
      h('div', { class: 'list' }, known.filter((o) => !o.alive).map((o) => personRow(o)))));
}

export function flNewLifeDialog(): void {
  const f = { gender: 'male' as 'male' | 'female', cls: 'artisan' as FlClass, faith: 'catholic' as FlFaith, start: 'youth' as 'born' | 'youth' | 'adult', history: 'historical' as 'historical' | 'alternate' };
  const sel = (label: string, opts: [string, string][], on: (v: string) => void, val?: string) => h('label', { class: 'field' }, h('span', null, label), (() => { const e = h('select', null, opts.map(([v, t]) => h('option', { value: v, selected: v === val || undefined }, t))) as HTMLSelectElement; e.onchange = () => on(e.value); return e; })());
  const nameIn = h('input', { type: 'text', placeholder: 'Leave blank for a name of the time', maxlength: '20' }) as HTMLInputElement;
  const body = h('div', { class: 'stack' },
    h('p', null, 'Florence, 1490: Lorenzo the Magnificent rules without holding office; the wool and silk guilds and the great banks make the city rich; Botticelli, Leonardo and a boy called Michelangelo are in its workshops; and a friar at San Marco preaches that the sword of God is coming. Ahead: the French, Savonarola, Machiavelli, the David, the Medici popes, the siege, the dukes, Galileo, Napoleon — and Italy.'),
    h('p', { class: 'muted small' }, 'A year at a time: a farm, a loom, a shop or a bank; work in a painter’s or sculptor’s bottega and do business at the bank (both played as cards); go to war (played as cards); choose a party, and risk exile and the rope; sit in the Signoria, serve in the chancery, rise in the Church, or — for a woman — in a convent. Only guildsmen held office; women needed a dowry to marry; Jews could not join the guilds, and lived in a ghetto from 1571.'),
    h('label', { class: 'field' }, h('span', null, 'First name'), nameIn),
    sel('Gender', [['male', 'Man'], ['female', 'Woman']], (v) => { f.gender = v as 'male' | 'female'; }),
    sel('Family', (['peasant', 'ciompi', 'artisan', 'merchant', 'patrician'] as FlClass[]).map((c) => [c, FL_CLASS_NAME[c]] as [string, string]), (v) => { f.cls = v as FlClass; }, 'artisan'),
    sel('Faith', (['catholic', 'jewish'] as FlFaith[]).map((x) => [x, x === 'jewish' ? 'Jewish (a pawnbroker’s or second-hand dealer’s family)' : FL_FAITH_NAME[x]] as [string, string]), (v) => { f.faith = v as FlFaith; }),
    sel('Start', [['youth', 'Aged 16'], ['adult', 'Aged 20'], ['born', 'Born this year']], (v) => { f.start = v as typeof f.start; }),
    sel('History', [['historical', 'Historical — Savonarola, the David, the siege, Galileo…'], ['alternate', 'Alternate history — your own wars']], (v) => { f.history = v as typeof f.history; }));
  modal({ title: 'Renaissance Florence', emoji: '⚜️', wide: true, body, actions: [{ label: 'Cancel' }, { label: 'Begin', cls: 'primary', onClick: () => {
    const s = newFlGame({ ...(nameIn.value.trim() ? { first: nameIn.value.trim().slice(0, 20) } : {}), gender: f.gender, cls: f.cls, faith: f.faith, start: f.start, history: f.history });
    startGame(s);
    app.screen = 'florence';
    app.render();
  } }] });
}

export function flHeader(): string {
  const s = S();
  const g = FS(s);
  return `${yearLabel(s.year)} · ${placeName(s, g)} · ${FL_FAITH_NAME[g.faith]}`;
}
