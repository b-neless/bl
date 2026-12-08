// Constantinople screens: the City (this year’s choices) and the people you
// know. Rules live in src/engine/byzantine/life.ts; this only shows them.
import type { Person } from '../../engine/types.js';
import { ageOf, fullName, person } from '../../engine/core.js';
import { BS, byzActions, byzAct, byzYear, byzView, newByzGame, yearLabel, type ByzAction } from '../../engine/byzantine/life.js';
import { BYZ_CLASS_NAME, FACTION_NAME, type ByzClass, type Faction } from '../../content/byzantine.js';
import { h, btn, svg, ti, meter } from '../dom.js';
import { I } from '../icons.js';
import { app, S, P, act, modal, go, showPending } from '../app.js';
import { playShift } from './shift.js';
import { talkDialog } from './world2.js';
import { avatarSvg } from '../avatar.js';
import { startGame } from './meta.js';
import { phoneRomeHeader } from './phone.js';

const GROUP_ICON: Record<string, [string, string]> = {
  Now: [I.bolt, 'var(--tomato-d)'], Work: [I.hammer, 'var(--amber-d)'], 'Choose a trade': [I.work, 'var(--amber-d)'], Careers: [I.crown, '#7A3E9D'],
  'The Hippodrome': [I.star, '#2F6FB5'], War: [I.shield, '#B23A2E'], Faith: [I.building, 'var(--violet-d)'], 'Home & family': [I.heart, 'var(--rose-d)'],
};

function doAct(a: ByzAction): void {
  const s = S(); const p = P();
  let r = '';
  act(() => { r = byzAct(s, p, a.id); return ''; }, { quiet: true });
  if (r === 'TAGMA') { playShift('tagma'); return; }
  if (r === 'CIRCUS') { playShift('circus'); return; }
  if (r === 'CONTINUE') { playShift(s.shift?.kind === 'circus' ? 'circus' : 'tagma'); return; }
  if (!P().alive) { go('death'); return; }
  modal({ title: a.label, body: h('p', { class: 'event-text' }, r), tone: /knifed|fined|lost|died|fell|nothing|not coming back|chosen/i.test(r) ? 'bad' : 'neutral', actions: [{ label: 'Continue', cls: 'primary' }] });
}

/** The year turns. */
export function byzAgeUI(): void {
  const s = S();
  // the year waits until this year’s choices are made
  if (s.pending.length) { showPending(); return; }
  let news: string[] = [];
  act(() => { news = byzYear(s); return ''; }, { quiet: true });
  if (!P().alive) { go('death'); return; }
  modal({
    title: `${yearLabel(s.year)} · age ${ageOf(s, P())}`,
    emoji: '☦️',
    body: news.length ? h('div', { class: 'stack' }, news.slice(0, 8).map((n) => h('p', { class: 'event-text' }, n))) : h('p', { class: 'event-text' }, 'A quiet year in the City.'),
    actions: [{ label: 'Continue', cls: 'primary', onClick: () => setTimeout(() => { if (S().pending.length) showPending(); }, 80) }],
  });
}

function actionGrid(acts: ByzAction[]): HTMLElement {
  const groups = [...new Set(acts.map((a) => a.group))];
  return h('div', { class: 'stack' }, groups.map((g) => {
    const [ic, c] = GROUP_ICON[g] ?? [I.star, 'var(--slate-d)'];
    return h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(ic, c), h('h3', null, g)),
      h('div', { class: 'act-grid' }, acts.filter((a) => a.group === g).map((a) => h('div', { class: `act-row ${a.locked ? 'locked' : ''}` },
        btn(a.label, () => doAct(a), { cls: `small block ${a.id === 'b_continue' ? 'primary' : ''}`, disabled: a.locked ?? false, title: a.locked ?? a.hint }),
        a.locked && a.locked !== 'Done this year.' ? h('small', { class: 'muted' }, a.locked) : a.hint ? h('small', { class: 'muted' }, a.hint) : null))));
  }));
}

export function cityScreen(): HTMLElement {
  const s = S(); const p = P();
  if (!p.alive) { go('death'); return h('div'); }
  const v = byzView(s);
  return h('div', { class: 'screen stack' },
    ...(app.settings.ui === 'phone' ? phoneRomeHeader() : []),
    h('div', { class: 'panel byz-hero' },
      h('div', { class: 'panel-head' }, h('span', { class: 'rb-emo' }, '☦️'), h('div', { style: 'flex:1' }, h('h3', null, `${v.year} · Constantinople`), h('div', { class: 'muted small' }, `The reign of ${v.ruler} · ${v.cls.split(' — ')[0]}`))),
      h('div', { class: 'row wrap' },
        h('span', { class: 'chip' }, `📍 ${v.quarter}`),
        v.faction ? h('span', { class: 'chip' }, `${v.faction === 'the Blues' ? '🔵' : '🟢'} ${v.faction}`) : null,
        v.estates ? h('span', { class: 'chip' }, `🌾 ${v.estates} estate${v.estates === 1 ? '' : 's'}`) : null,
        v.trade ? h('span', { class: 'chip' }, `🔨 ${v.trade.name} · skill ${Math.round(v.trade.skill)}`) : null,
        v.career ? h('span', { class: 'chip' }, `👑 ${v.career}`) : null,
        v.war ? h('span', { class: 'chip bad' }, `⚔️ ${v.war.name}`) : null,
        v.plague ? h('span', { class: 'chip bad' }, '☠️ the plague') : null,
        v.dole ? h('span', { class: 'chip good' }, '🍞 the bread dole') : null,
        v.exile ? h('span', { class: 'chip bad' }, `🚪 banished to ${v.exile.where} until ${yearLabel(v.exile.until)}`) : null),
      meter('Standing', v.standing, I.crown, 'var(--sun-d)'),
      h('p', { class: 'muted small' }, [`${v.campaigns} campaign${v.campaigns === 1 ? '' : 's'}`, v.races ? `${v.wins} win${v.wins === 1 ? '' : 's'} in ${v.races} race${v.races === 1 ? '' : 's'}` : ''].filter(Boolean).join(' · '))),
    v.news.length ? h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.calendar, 'var(--violet-d)'), h('h3', null, 'This year')), ...v.news.slice(0, 6).map((n) => h('p', { class: 'small' }, n))) : null,
    actionGrid(byzActions(s, p)),
    h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.forward, 'var(--slate-d)'), h('h3', null, 'The year turns')),
      h('p', { class: 'muted small' }, 'When you are ready, let the year turn: rents, wages and pay come in, the household is fed, and the City’s news arrives.'),
      btn(`End ${yearLabel(s.year)}`, () => byzAgeUI(), { cls: 'primary', icon: svg(I.forward) })));
}

function personRow(o: Person, role?: string): HTMLElement {
  const s = S();
  const r = P().rels[o.id];
  return h('div', { class: 'li' }, h('span', { html: avatarSvg(o, ageOf(s, o), { size: 40, dead: !o.alive }) }),
    h('div', { style: 'flex:1;min-width:0' }, h('b', null, fullName(o)), h('div', { class: 'muted small' }, [role ?? r?.kind ?? '', o.alive ? `${ageOf(s, o)}` : `died ${yearLabel(o.deathYear ?? s.year)}`, o.trade ?? '', r ? `fondness ${Math.round(r.aff)}` : ''].filter(Boolean).join(' · '))),
    o.alive && ageOf(s, o) >= 4 ? btn('Talk', () => talkDialog(o.id), { cls: 'small dark', icon: svg(I.chat) }) : null);
}

export function byzPeopleScreen(): HTMLElement {
  const s = S(); const p = P();
  void BS(s);
  const known = Object.keys(p.rels).map((id) => person(s, id)).filter((x): x is Person => !!x);
  const fam = known.filter((o) => ['parent', 'child', 'spouse', 'sibling', 'ex'].includes(p.rels[o.id]!.kind));
  const patron = known.filter((o) => p.rels[o.id]!.kind === 'boss');
  const others = known.filter((o) => !fam.includes(o) && !patron.includes(o));
  return h('div', { class: 'screen stack' },
    h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.heart, 'var(--rose-d)'), h('h3', null, 'Household')),
      fam.length ? h('div', { class: 'list' }, fam.filter((o) => o.alive).map((o) => personRow(o))) : h('p', { class: 'muted' }, 'You have no family left.')),
    patron.length ? h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.crown, 'var(--sun-d)'), h('h3', null, 'Your patron')), h('div', { class: 'list' }, patron.map((o) => personRow(o, 'patron')))) : null,
    h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.people, 'var(--teal-d)'), h('h3', null, 'Neighbours and friends')),
      h('div', { class: 'list' }, others.filter((o) => o.alive).map((o) => personRow(o)))),
    h('details', { class: 'panel collapsible' }, h('summary', { class: 'panel-head', style: 'cursor:pointer;list-style:none' }, ti(I.tomb, 'var(--slate-d)'), h('h3', null, 'The family tombs')),
      h('div', { class: 'list' }, known.filter((o) => !o.alive).map((o) => personRow(o)))));
}

export function byzNewLifeDialog(): void {
  const f = { gender: 'male' as 'male' | 'female', cls: 'artisan' as ByzClass, start: 'youth' as 'born' | 'youth' | 'adult', faction: 'blue' as Faction, history: 'historical' as 'historical' | 'alternate' };
  const sel = (label: string, opts: [string, string][], on: (v: string) => void, val?: string) => h('label', { class: 'field' }, h('span', null, label), (() => { const e = h('select', null, opts.map(([v, t]) => h('option', { value: v, selected: v === val || undefined }, t))) as HTMLSelectElement; e.onchange = () => on(e.value); return e; })());
  const nameIn = h('input', { type: 'text', placeholder: 'Leave blank for a name of the time', maxlength: '20' }) as HTMLInputElement;
  const body = h('div', { class: 'stack' },
    h('p', null, 'Constantinople, AD 527: the New Rome, the greatest city in the world. Justinian has just become emperor, with Theodora beside him. Ahead lie the Nika riot, Hagia Sophia, Belisarius’s wars to win back the West, the plague, and a century of struggle with Persia.'),
    h('p', { class: 'muted small' }, 'A year at a time: a guild trade, your estates or the sea trade; the Blues and the Greens and the chariot races; the imperial service, the army or the Church. Women could own property and run workshops, but not hold office or serve in the army.'),
    h('label', { class: 'field' }, h('span', null, 'Name'), nameIn),
    sel('Gender', [['male', 'Man'], ['female', 'Woman']], (v) => { f.gender = v as 'male' | 'female'; }),
    sel('Family', (['poor', 'artisan', 'merchant', 'official', 'senator'] as ByzClass[]).map((c) => [c, BYZ_CLASS_NAME[c]] as [string, string]), (v) => { f.cls = v as ByzClass; }, 'artisan'),
    sel('Faction', [['blue', 'The Blues'], ['green', 'The Greens']], (v) => { f.faction = v as Faction; }),
    sel('Start', [['youth', 'Aged 16'], ['adult', 'Aged 20'], ['born', 'Born this year']], (v) => { f.start = v as typeof f.start; }),
    sel('History', [['historical', 'Historical — the Nika riot, Hagia Sophia, Belisarius, the plague, Heraclius…'], ['alternate', 'Alternate history — your own wars and plagues']], (v) => { f.history = v as typeof f.history; }));
  modal({ title: 'Constantinople', emoji: '☦️', wide: true, body, actions: [{ label: 'Cancel' }, { label: 'Begin', cls: 'primary', onClick: () => {
    const s = newByzGame({ ...(nameIn.value.trim() ? { first: nameIn.value.trim().slice(0, 20) } : {}), gender: f.gender, cls: f.cls, start: f.start, faction: f.faction, history: f.history });
    startGame(s);
    app.screen = 'city';
    app.render();
  } }] });
}

export function byzHeader(): string {
  const s = S();
  const g = BS(s);
  return `${yearLabel(s.year)} · ${BYZ_CLASS_NAME[g.cls].split(' — ')[0]}${g.faction ? ` · ${FACTION_NAME[g.faction]}` : ''}`;
}
