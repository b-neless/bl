// Revolutionary Paris screens: the year’s choices and the people you know.
// Rules live in src/engine/paris/life.ts; this only shows them.
import type { Person } from '../../engine/types.js';
import { ageOf, fullName, person } from '../../engine/core.js';
import { PAS, paActions, paAct, paYear, paView, newPaGame, yearLabel, placeName, type PaAction } from '../../engine/paris/life.js';
import { PA_CLASS_NAME, PA_FAITH_NAME, type PaClass, type PaFaith } from '../../content/paris.js';
import { h, btn, svg, ti, meter } from '../dom.js';
import { I } from '../icons.js';
import { app, S, P, act, modal, go, showPending } from '../app.js';
import { playShift } from './shift.js';
import { talkDialog } from './world2.js';
import { avatarSvg } from '../avatar.js';
import { startGame } from './meta.js';
import { phoneRomeHeader } from './phone.js';

const GROUP_ICON: Record<string, [string, string]> = {
  Now: [I.bolt, 'var(--tomato-d)'], Work: [I.hammer, 'var(--amber-d)'], 'Choose a trade': [I.work, 'var(--amber-d)'], 'Find work': [I.work, 'var(--amber-d)'], Moving: [I.forward, '#0E7490'], Prison: [I.lock, '#475569'], 'The Revolution': [I.flag, '#B91C1C'], Faith: [I.book, '#0F766E'], Careers: [I.badge, '#065F46'],
  War: [I.shield, '#991B1B'], 'The town': [I.building, '#92400E'], 'Home & family': [I.heart, 'var(--rose-d)'],
};

function doAct(a: PaAction): void {
  const s = S(); const p = P();
  let r = '';
  act(() => { r = paAct(s, p, a.id); return ''; }, { quiet: true });
  if (r === 'BARRICADE') { playShift('barricade'); return; }
  if (r === 'CUISINE') { playShift('cuisine'); return; }
  if (r === 'GROGNARD') { playShift('grognard'); return; }
  if (r === 'CONTINUE') { playShift(s.shift?.kind === 'barricade' ? 'barricade' : s.shift?.kind === 'cuisine' ? 'cuisine' : 'grognard'); return; }
  if (!P().alive) { go('death'); return; }
  modal({ title: a.label, body: h('p', { class: 'event-text' }, r), tone: /lost|died|Somebody|chose another/i.test(r) ? 'bad' : 'neutral', actions: [{ label: 'Continue', cls: 'primary' }] });
}

/** The year turns. */
export function paAgeUI(): void {
  const s = S();
  // the year waits until this year’s choices are made
  if (s.pending.length) { showPending(); return; }
  let news: string[] = [];
  act(() => { news = paYear(s); return ''; }, { quiet: true });
  if (!P().alive) { go('death'); return; }
  modal({
    title: `${yearLabel(s.year)} · age ${ageOf(s, P())}`,
    emoji: '🥖',
    body: news.length ? h('div', { class: 'stack' }, news.slice(0, 8).map((n) => h('p', { class: 'event-text' }, n))) : h('p', { class: 'event-text' }, 'A quiet year.'),
    actions: [{ label: 'Continue', cls: 'primary', onClick: () => setTimeout(() => { if (S().pending.length) showPending(); }, 80) }],
  });
}

function actionGrid(acts: PaAction[]): HTMLElement {
  const groups = [...new Set(acts.map((a) => a.group))];
  return h('div', { class: 'stack' }, groups.map((g) => {
    const [ic, c] = GROUP_ICON[g] ?? [I.star, 'var(--slate-d)'];
    return h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(ic, c), h('h3', null, g)),
      h('div', { class: 'act-grid' }, acts.filter((a) => a.group === g).map((a) => h('div', { class: `act-row ${a.locked ? 'locked' : ''}` },
        btn(a.label, () => doAct(a), { cls: `small block ${a.id === 'pa_continue' ? 'primary' : ''}`, disabled: a.locked ?? false, title: a.locked ?? a.hint }),
        a.locked && a.locked !== 'Done this year.' ? h('small', { class: 'muted' }, a.locked) : a.hint ? h('small', { class: 'muted' }, a.hint) : null))));
  }));
}

export function paScreen(): HTMLElement {
  const s = S(); const p = P();
  if (!p.alive) { go('death'); return h('div'); }
  const v = paView(s);
  return h('div', { class: 'screen stack' },
    ...(app.settings.ui === 'phone' ? phoneRomeHeader() : []),
    h('div', { class: 'panel par-hero' },
      h('div', { class: 'panel-head' }, h('span', { class: 'rb-emo' }, '🥖'), h('div', { style: 'flex:1' }, h('h3', null, `${v.year} · ${v.place}`), h('div', { class: 'muted small' }, [v.ruler, v.cls.split(' — ')[0]].filter(Boolean).join(' · ')))),
      h('div', { class: 'row wrap' },
        h('span', { class: 'chip' }, `🙏 ${v.faith}`),
        h('span', { class: v.bread >= 13 ? 'chip bad' : 'chip' }, `🥖 bread at ${v.bread} sous`),
        v.terror ? h('span', { class: 'chip bad' }, '⚖️ the Terror') : null,
        v.rising ? h('span', { class: 'chip bad' }, `🚩 ${v.rising}`) : null,
        v.prison ? h('span', { class: 'chip bad' }, '🔒 in prison') : null,
        v.emigre ? h('span', { class: 'chip bad' }, '🧳 émigré') : null,
        v.jacobin ? h('span', { class: 'chip' }, '🔴 Jacobin') : null,
        v.master ? h('span', { class: 'chip' }, '🗝️ master of the guild') : null,
        v.learned ? h('span', { class: 'chip' }, '🎓 the collège') : null,
        v.studying ? h('span', { class: 'chip' }, `📜 at the collège until ${v.studying}`) : null,
        v.trade ? h('span', { class: 'chip' }, `🔨 ${v.trade.name} · skill ${Math.round(v.trade.skill)}`) : null,
        v.career ? h('span', { class: 'chip' }, `⭐ ${v.career}`) : null,
        v.war ? h('span', { class: 'chip bad' }, `⚔️ ${v.war.name}`) : null,
        v.hard ? h('span', { class: 'chip bad' }, '🥀 hard times') : null),
      meter('Standing', v.standing, I.crown, 'var(--sun-d)'),
      h('p', { class: 'muted small' }, [v.services ? `${v.services} service${v.services === 1 ? '' : 's'} at the stove` : '', v.risings ? `${v.risings} rising${v.risings === 1 ? '' : 's'}` : '', v.campaigns ? `${v.campaigns} campaign${v.campaigns === 1 ? '' : 's'}` : ''].filter(Boolean).join(' · '))),
    v.news.length ? h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.calendar, 'var(--violet-d)'), h('h3', null, 'This year')), ...v.news.slice(0, 6).map((n) => h('p', { class: 'small' }, n))) : null,
    actionGrid(paActions(s, p)),
    h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.forward, 'var(--slate-d)'), h('h3', null, 'The year turns')),
      h('p', { class: 'muted small' }, 'When you are ready, let the year turn: the harvest and the price of bread, Carnival and the Fourteenth of July, and the news from the Assembly, the Tuileries and the front.'),
      btn(`End ${yearLabel(s.year)}`, () => paAgeUI(), { cls: 'primary', icon: svg(I.forward) })));
}

function personRow(o: Person, role?: string): HTMLElement {
  const s = S();
  const r = P().rels[o.id];
  return h('div', { class: 'li' }, h('span', { html: avatarSvg(o, ageOf(s, o), { size: 40, dead: !o.alive }) }),
    h('div', { style: 'flex:1;min-width:0' }, h('b', null, fullName(o)), h('div', { class: 'muted small' }, [role ?? r?.kind ?? '', o.alive ? `${ageOf(s, o)}` : `died ${yearLabel(o.deathYear ?? s.year)}`, o.trade ?? '', r ? `fondness ${Math.round(r.aff)}` : ''].filter(Boolean).join(' · '))),
    o.alive && ageOf(s, o) >= 4 ? btn('Talk', () => talkDialog(o.id), { cls: 'small dark', icon: svg(I.chat) }) : null);
}

export function paPeopleScreen(): HTMLElement {
  const s = S(); const p = P();
  void PAS(s);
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

export function paNewLifeDialog(): void {
  const f = { gender: 'male' as 'male' | 'female', cls: 'menu' as PaClass, faith: 'catholic' as PaFaith, start: 'youth' as 'born' | 'youth' | 'adult', history: 'historical' as 'historical' | 'alternate' };
  const sel = (label: string, opts: [string, string][], on: (v: string) => void, val?: string) => h('label', { class: 'field' }, h('span', null, label), (() => { const e = h('select', null, opts.map(([v, t]) => h('option', { value: v, selected: v === val || undefined }, t))) as HTMLSelectElement; e.onchange = () => on(e.value); return e; })());
  const nameIn = h('input', { type: 'text', placeholder: 'Leave blank for a name of the time', maxlength: '20' }) as HTMLInputElement;
  const body = h('div', { class: 'stack' },
    h('p', null, 'Paris, 1780: King Louis XVI is at Versailles, the treasury is empty, and the bread is nine sous the loaf — for now. Ahead: the Bastille, the Rights of Man, the Republic and the Terror, Napoleon and the Grande Armée, the Restoration, the barricades of 1830 and 1848, the cholera, Haussmann’s boulevards, the siege of Paris and the Commune.'),
    h('p', { class: 'muted small' }, 'A year at a time: a garret in the Faubourg Saint-Antoine, a master cabinetmaker’s workshop, a lawyer’s apartment in the Marais, a noble hôtel, or a village of the Île-de-France; cook in the new restaurants and fight on the barricades (both played as cards); march with the Grande Armée (played as cards); rise from the ranks to Marshal, or from your section to a minister’s portfolio. The guilds closed the trades until 1791; only nobles could be officers until 1789; the Terror took nobles, priests and suspects; and the price of bread decided everything.'),
    h('label', { class: 'field' }, h('span', null, 'First name'), nameIn),
    sel('Gender', [['male', 'Man'], ['female', 'Woman']], (v) => { f.gender = v as 'male' | 'female'; }),
    sel('Family', (['menu', 'artisan', 'bourgeois', 'noble', 'peasant'] as PaClass[]).map((c) => [c, PA_CLASS_NAME[c]] as [string, string]), (v) => { f.cls = v as PaClass; }, 'menu'),
    sel('Faith', (['catholic', 'protestant', 'jewish'] as PaFaith[]).map((x) => [x, PA_FAITH_NAME[x]] as [string, string]), (v) => { f.faith = v as PaFaith; }),
    sel('Start', [['youth', 'Aged 16'], ['adult', 'Aged 20'], ['born', 'Born this year']], (v) => { f.start = v as typeof f.start; }),
    sel('History', [['historical', 'Historical — the Bastille, the Terror, Napoleon, the Commune…'], ['alternate', 'Alternate history — your own wars']], (v) => { f.history = v as typeof f.history; }));
  modal({ title: 'Revolutionary Paris', emoji: '🥖', wide: true, body, actions: [{ label: 'Cancel' }, { label: 'Begin', cls: 'primary', onClick: () => {
    const s = newPaGame({ ...(nameIn.value.trim() ? { first: nameIn.value.trim().slice(0, 20) } : {}), gender: f.gender, cls: f.cls, faith: f.faith, start: f.start, history: f.history });
    startGame(s);
    app.screen = 'paris';
    app.render();
  } }] });
}

export function paHeader(): string {
  const s = S();
  const g = PAS(s);
  return `${yearLabel(s.year)} · ${placeName(s, g)} · ${PA_FAITH_NAME[g.faith]}`;
}
