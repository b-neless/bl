// Classical Athens screens: the Agora (this year’s choices) and the people you
// know. Rules live in src/engine/greek/life.ts; this only shows them.
import type { Person } from '../../engine/types.js';
import { ageOf, fullName, money, person } from '../../engine/core.js';
import { GS, greekActions, greekAct, greekYear, greekView, newGreekGame, yearLabel, type GreekAction } from '../../engine/greek/life.js';
import { GREEK_CLASS_NAME, type GreekClass } from '../../content/greek.js';
import { h, btn, svg, ti, meter } from '../dom.js';
import { I } from '../icons.js';
import { app, S, P, act, modal, go, showPending } from '../app.js';
import { playShift } from './shift.js';
import { talkDialog } from './world2.js';
import { avatarSvg } from '../avatar.js';
import { startGame } from './meta.js';
import { phoneRomeHeader } from './phone.js';

const GROUP_ICON: Record<string, [string, string]> = {
  Now: [I.bolt, 'var(--tomato-d)'], Work: [I.hammer, 'var(--amber-d)'], 'Choose a trade': [I.work, 'var(--amber-d)'], 'The polis': [I.ballot, '#2F6FB5'],
  War: [I.shield, '#B23A2E'], 'The gods & the games': [I.star, 'var(--violet-d)'], 'Home & family': [I.heart, 'var(--rose-d)'],
};

function doAct(a: GreekAction): void {
  const s = S(); const p = P();
  let r = '';
  act(() => { r = greekAct(s, p, a.id); return ''; }, { quiet: true });
  if (r === 'PHALANX') { playShift('phalanx'); return; }
  if (r === 'POLIS') { playShift('polis'); return; }
  if (r === 'CONTINUE') { playShift(s.shift?.kind === 'polis' ? 'polis' : 'phalanx'); return; }
  if (!P().alive) { go('death'); return; }
  modal({ title: a.label, body: h('p', { class: 'event-text' }, r), tone: /shouted you down|refused|lost|died|fell|nothing/i.test(r) ? 'bad' : 'neutral', actions: [{ label: 'Continue', cls: 'primary' }] });
}

/** The year turns. */
export function greekAgeUI(): void {
  const s = S();
  // the year waits until this year’s choices are made
  if (s.pending.length) { showPending(); return; }
  let news: string[] = [];
  act(() => { news = greekYear(s); return ''; }, { quiet: true });
  if (!P().alive) { go('death'); return; }
  modal({
    title: `${yearLabel(s.year)} · age ${ageOf(s, P())}`,
    emoji: '🏛️',
    body: news.length ? h('div', { class: 'stack' }, news.slice(0, 8).map((n) => h('p', { class: 'event-text' }, n))) : h('p', { class: 'event-text' }, 'A quiet year in Athens.'),
    actions: [{ label: 'Continue', cls: 'primary', onClick: () => setTimeout(() => { if (S().pending.length) showPending(); }, 80) }],
  });
}

function actionGrid(acts: GreekAction[]): HTMLElement {
  const groups = [...new Set(acts.map((a) => a.group))];
  return h('div', { class: 'stack' }, groups.map((g) => {
    const [ic, c] = GROUP_ICON[g] ?? [I.star, 'var(--slate-d)'];
    return h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(ic, c), h('h3', null, g)),
      h('div', { class: 'act-grid' }, acts.filter((a) => a.group === g).map((a) => h('div', { class: `act-row ${a.locked ? 'locked' : ''}` },
        btn(a.label, () => doAct(a), { cls: `small block ${a.id === 'g_continue' ? 'primary' : ''}`, disabled: a.locked ?? false, title: a.locked ?? a.hint }),
        a.locked && a.locked !== 'Done this year.' ? h('small', { class: 'muted' }, a.locked) : a.hint ? h('small', { class: 'muted' }, a.hint) : null))));
  }));
}

export function agoraScreen(): HTMLElement {
  const s = S(); const p = P();
  if (!p.alive) { go('death'); return h('div'); }
  const v = greekView(s);
  return h('div', { class: 'screen stack' },
    ...(app.settings.ui === 'phone' ? phoneRomeHeader() : []),
    h('div', { class: 'panel greek-hero' },
      h('div', { class: 'panel-head' }, h('span', { class: 'rb-emo' }, '🏛️'), h('div', { style: 'flex:1' }, h('h3', null, `${v.year} · Athens`), h('div', { class: 'muted small' }, `The age of ${v.leader} · ${v.metic ? 'Metic' : v.cls.split(' — ')[0]}`)), h('span', { class: 'chip' }, money(s, v.purse))),
      h('div', { class: 'row wrap' },
        h('span', { class: 'chip' }, `📍 ${v.deme}`),
        v.land ? h('span', { class: 'chip' }, `🫒 ${v.land} field${v.land === 1 ? '' : 's'} in Attica`) : null,
        v.trade ? h('span', { class: 'chip' }, `🔨 ${v.trade.name} · skill ${Math.round(v.trade.skill)}`) : null,
        v.war ? h('span', { class: 'chip bad' }, `${v.war.sea ? '🚣' : '🛡️'} war: ${v.war.name}`) : null,
        v.plague ? h('span', { class: 'chip bad' }, '☠️ the plague') : null,
        v.oligarchy ? h('span', { class: 'chip bad' }, '⛓️ oligarchy') : null,
        v.olympics ? h('span', { class: 'chip good' }, '🏅 Olympic year') : null,
        v.panathenaia ? h('span', { class: 'chip good' }, '🏺 Great Panathenaia') : null,
        v.exile ? h('span', { class: 'chip bad' }, `🚪 exile in ${v.exile.where} until ${yearLabel(v.exile.until)}`) : null),
      meter('Standing', v.standing, I.crown, 'var(--sun-d)'),
      h('p', { class: 'muted small' }, [`${v.campaigns} campaign${v.campaigns === 1 ? '' : 's'}`, v.council.length ? `Council ${v.council.map(yearLabel).join(', ')}` : '', v.generalships.length ? `general ${v.generalships.length}×` : '', v.plays.length ? `${v.plays.length} Dionysia, ${v.plays.filter((x) => x.place === 1).length} won` : '', v.wins ? `${v.wins} Olympic victor${v.wins > 1 ? 'ies' : 'y'}` : ''].filter(Boolean).join(' · '))),
    v.news.length ? h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.calendar, 'var(--violet-d)'), h('h3', null, 'This year')), ...v.news.slice(0, 6).map((n) => h('p', { class: 'small' }, n))) : null,
    actionGrid(greekActions(s, p)),
    h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.forward, 'var(--slate-d)'), h('h3', null, 'The year turns')),
      h('p', { class: 'muted small' }, 'When you are ready, let the year turn: the harvest and the pay come in, the household is fed, and the city’s news arrives.'),
      btn(`End ${yearLabel(s.year)}`, () => greekAgeUI(), { cls: 'primary', icon: svg(I.forward) })));
}

function personRow(o: Person, role?: string): HTMLElement {
  const s = S();
  const r = P().rels[o.id];
  return h('div', { class: 'li' }, h('span', { html: avatarSvg(o, ageOf(s, o), { size: 40, dead: !o.alive }) }),
    h('div', { style: 'flex:1;min-width:0' }, h('b', null, fullName(o)), h('div', { class: 'muted small' }, [role ?? r?.kind ?? '', o.alive ? `${ageOf(s, o)}` : `died ${yearLabel(o.deathYear ?? s.year)}`, o.trade ?? '', r ? `fondness ${Math.round(r.aff)}` : ''].filter(Boolean).join(' · '))),
    o.alive && ageOf(s, o) >= 4 ? btn('Talk', () => talkDialog(o.id), { cls: 'small dark', icon: svg(I.chat) }) : null);
}

export function greekPeopleScreen(): HTMLElement {
  const s = S(); const p = P();
  void GS(s);
  const known = Object.keys(p.rels).map((id) => person(s, id)).filter((x): x is Person => !!x);
  const fam = known.filter((o) => ['parent', 'child', 'spouse', 'sibling', 'ex'].includes(p.rels[o.id]!.kind));
  const great = known.filter((o) => p.rels[o.id]!.kind === 'boss');
  const others = known.filter((o) => !fam.includes(o) && !great.includes(o));
  return h('div', { class: 'screen stack' },
    h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.heart, 'var(--rose-d)'), h('h3', null, 'Household')),
      fam.length ? h('div', { class: 'list' }, fam.filter((o) => o.alive).map((o) => personRow(o))) : h('p', { class: 'muted' }, 'You have no family left.')),
    great.length ? h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.crown, 'var(--sun-d)'), h('h3', null, 'A man of influence')), h('div', { class: 'list' }, great.map((o) => personRow(o, 'a great man')))) : null,
    h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.people, 'var(--teal-d)'), h('h3', null, 'Neighbours and friends')),
      h('div', { class: 'list' }, others.filter((o) => o.alive).map((o) => personRow(o)))),
    h('details', { class: 'panel collapsible' }, h('summary', { class: 'panel-head', style: 'cursor:pointer;list-style:none' }, ti(I.tomb, 'var(--slate-d)'), h('h3', null, 'The tombs in the Kerameikos')),
      h('div', { class: 'list' }, known.filter((o) => !o.alive).map((o) => personRow(o)))));
}

export function greekNewLifeDialog(): void {
  const f = { gender: 'male' as 'male' | 'female', cls: 'zeugite' as GreekClass, start: 'youth' as 'born' | 'youth' | 'adult', history: 'historical' as 'historical' | 'alternate' };
  const sel = (label: string, opts: [string, string][], on: (v: string) => void, val?: string) => h('label', { class: 'field' }, h('span', null, label), (() => { const e = h('select', null, opts.map(([v, t]) => h('option', { value: v, selected: v === val || undefined }, t))) as HTMLSelectElement; e.onchange = () => on(e.value); return e; })());
  const nameIn = h('input', { type: 'text', placeholder: 'Leave blank for a Greek name', maxlength: '20' }) as HTMLInputElement;
  const body = h('div', { class: 'stack' },
    h('p', null, 'Athens, 480 BC. The Persian king is marching on the city with the greatest army the world has seen. If Athens survives, what comes next is the Parthenon, the theatre, philosophy and democracy — and a war with Sparta that lasts a generation.'),
    h('p', { class: 'muted small' }, 'A year at a time: a trade or your land, the Assembly, juries and the Council, the fleet and the phalanx, the Dionysia, the Olympic Games and the agora where Socrates asks his questions. Only citizen men could vote, serve on juries or command; metics and women lived by other rules, and the game keeps to them.'),
    h('label', { class: 'field' }, h('span', null, 'Name'), nameIn),
    sel('Gender', [['male', 'Man'], ['female', 'Woman']], (v) => { f.gender = v as 'male' | 'female'; }),
    sel('Family', (['thete', 'zeugite', 'hippeus', 'penta', 'metic'] as GreekClass[]).map((c) => [c, GREEK_CLASS_NAME[c]] as [string, string]), (v) => { f.cls = v as GreekClass; }, 'zeugite'),
    sel('Start', [['youth', 'Aged 16'], ['adult', 'Aged 20'], ['born', 'Born this year']], (v) => { f.start = v as typeof f.start; }),
    sel('History', [['historical', 'Historical — Salamis, Pericles, the plague, Sicily, Socrates, Chaeronea…'], ['alternate', 'Alternate history — your own wars and plagues']], (v) => { f.history = v as typeof f.history; }));
  modal({ title: 'Classical Athens', emoji: '🏛️', wide: true, body, actions: [{ label: 'Cancel' }, { label: 'Begin', cls: 'primary', onClick: () => {
    const s = newGreekGame({ ...(nameIn.value.trim() ? { first: nameIn.value.trim().slice(0, 20) } : {}), gender: f.gender, cls: f.cls, start: f.start, history: f.history });
    startGame(s);
    app.screen = 'agora';
    app.render();
  } }] });
}

export function greekHeader(): string {
  const s = S();
  const g = GS(s);
  return `${yearLabel(s.year)} · ${g.cls === 'metic' ? `Metic from ${g.origin}` : GREEK_CLASS_NAME[g.cls].split(' — ')[0]}`;
}
