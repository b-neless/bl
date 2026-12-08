// Golden Age Amsterdam screens: the year’s choices and the people you know.
// Rules live in src/engine/amsterdam/life.ts; this only shows them.
import type { Person } from '../../engine/types.js';
import { ageOf, fullName, person } from '../../engine/core.js';
import { AMS, amActions, amAct, amYear, amView, newAmGame, yearLabel, placeName, type AmAction } from '../../engine/amsterdam/life.js';
import { AM_CLASS_NAME, AM_FAITH_NAME, type AmClass, type AmFaith } from '../../content/amsterdam.js';
import { h, btn, svg, ti, meter } from '../dom.js';
import { I } from '../icons.js';
import { app, S, P, act, modal, go, showPending } from '../app.js';
import { playShift } from './shift.js';
import { talkDialog } from './world2.js';
import { avatarSvg } from '../avatar.js';
import { startGame } from './meta.js';
import { phoneRomeHeader } from './phone.js';

const GROUP_ICON: Record<string, [string, string]> = {
  Now: [I.bolt, 'var(--tomato-d)'], Work: [I.hammer, 'var(--amber-d)'], 'Choose a trade': [I.work, 'var(--amber-d)'], 'Find work': [I.work, 'var(--amber-d)'], Moving: [I.forward, '#0E7490'], 'The Exchange': [I.coin, '#1E40AF'], Faith: [I.sun, '#0F766E'], Careers: [I.badge, '#065F46'],
  War: [I.shield, '#991B1B'], 'The town': [I.building, '#92400E'], 'Home & family': [I.heart, 'var(--rose-d)'],
};

function doAct(a: AmAction): void {
  const s = S(); const p = P();
  let r = '';
  act(() => { r = amAct(s, p, a.id); return ''; }, { quiet: true });
  if (r === 'RETOUR') { playShift('retour'); return; }
  if (r === 'SCHILDER') { playShift('schilder'); return; }
  if (r === 'VLOOT') { playShift('vloot'); return; }
  if (r === 'CONTINUE') { playShift(s.shift?.kind === 'retour' ? 'retour' : s.shift?.kind === 'schilder' ? 'schilder' : 'vloot'); return; }
  if (!P().alive) { go('death'); return; }
  modal({ title: a.label, body: h('p', { class: 'event-text' }, r), tone: /lost|died|Somebody|chose another/i.test(r) ? 'bad' : 'neutral', actions: [{ label: 'Continue', cls: 'primary' }] });
}

/** The year turns. */
export function amAgeUI(): void {
  const s = S();
  // the year waits until this year’s choices are made
  if (s.pending.length) { showPending(); return; }
  let news: string[] = [];
  act(() => { news = amYear(s); return ''; }, { quiet: true });
  if (!P().alive) { go('death'); return; }
  modal({
    title: `${yearLabel(s.year)} · age ${ageOf(s, P())}`,
    emoji: '⚓',
    body: news.length ? h('div', { class: 'stack' }, news.slice(0, 8).map((n) => h('p', { class: 'event-text' }, n))) : h('p', { class: 'event-text' }, 'A quiet year.'),
    actions: [{ label: 'Continue', cls: 'primary', onClick: () => setTimeout(() => { if (S().pending.length) showPending(); }, 80) }],
  });
}

function actionGrid(acts: AmAction[]): HTMLElement {
  const groups = [...new Set(acts.map((a) => a.group))];
  return h('div', { class: 'stack' }, groups.map((g) => {
    const [ic, c] = GROUP_ICON[g] ?? [I.star, 'var(--slate-d)'];
    return h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(ic, c), h('h3', null, g)),
      h('div', { class: 'act-grid' }, acts.filter((a) => a.group === g).map((a) => h('div', { class: `act-row ${a.locked ? 'locked' : ''}` },
        btn(a.label, () => doAct(a), { cls: `small block ${a.id === 'am_continue' ? 'primary' : ''}`, disabled: a.locked ?? false, title: a.locked ?? a.hint }),
        a.locked && a.locked !== 'Done this year.' ? h('small', { class: 'muted' }, a.locked) : a.hint ? h('small', { class: 'muted' }, a.hint) : null))));
  }));
}

export function amScreen(): HTMLElement {
  const s = S(); const p = P();
  if (!p.alive) { go('death'); return h('div'); }
  const v = amView(s);
  return h('div', { class: 'screen stack' },
    ...(app.settings.ui === 'phone' ? phoneRomeHeader() : []),
    h('div', { class: 'panel ams-hero' },
      h('div', { class: 'panel-head' }, h('span', { class: 'rb-emo' }, '⚓'), h('div', { style: 'flex:1' }, h('h3', null, `${v.year} · ${v.place}`), h('div', { class: 'muted small' }, [v.ruler, v.cls.split(' — ')[0]].filter(Boolean).join(' · ')))),
      h('div', { class: 'row wrap' },
        h('span', { class: 'chip' }, `🙏 ${v.faith}`),
        v.shares ? h('span', { class: 'chip' }, `📈 ${v.shares} part${v.shares === 1 ? '' : 's'} of the Company${v.sharePrice ? ` at ${v.sharePrice}%` : ''}`) : null,
        v.bulbs ? h('span', { class: 'chip' }, `🌷 ${v.bulbs} bulb${v.bulbs === 1 ? '' : 's'}`) : null,
        v.schutter ? h('span', { class: 'chip' }, '🎖️ civic guard') : null,
        v.master ? h('span', { class: 'chip' }, '🎨 master of the Guild of St Luke') : null,
        v.disguised ? h('span', { class: 'chip' }, '👖 in breeches') : null,
        v.literate ? h('span', { class: 'chip' }, '📜 reads and writes') : null,
        v.studying ? h('span', { class: 'chip' }, `📜 learning until ${v.studying}`) : null,
        v.trade ? h('span', { class: 'chip' }, `🔨 ${v.trade.name} · skill ${Math.round(v.trade.skill)}`) : null,
        v.career ? h('span', { class: 'chip' }, `⭐ ${v.career}`) : null,
        v.war ? h('span', { class: 'chip bad' }, `⚔️ ${v.war.name}`) : null,
        v.hard ? h('span', { class: 'chip bad' }, '🥀 hard times') : null),
      meter('Standing', v.standing, I.crown, 'var(--sun-d)'),
      h('p', { class: 'muted small' }, [v.voyages ? `${v.voyages} voyage${v.voyages === 1 ? '' : 's'} to the Indies` : '', v.paintings ? `${v.paintings} canvas${v.paintings === 1 ? '' : 'es'}` : '', v.battles ? `${v.battles} battle${v.battles === 1 ? '' : 's'} at sea` : ''].filter(Boolean).join(' · '))),
    v.news.length ? h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.calendar, 'var(--violet-d)'), h('h3', null, 'This year')), ...v.news.slice(0, 6).map((n) => h('p', { class: 'small' }, n))) : null,
    actionGrid(amActions(s, p)),
    h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.forward, 'var(--slate-d)'), h('h3', null, 'The year turns')),
      h('p', { class: 'muted small' }, 'When you are ready, let the year turn: the herring in June, the Baltic fleet in autumn, the return fleet from the Indies, Sinterklaas, and skating when the canals freeze.'),
      btn(`End ${yearLabel(s.year)}`, () => amAgeUI(), { cls: 'primary', icon: svg(I.forward) })));
}

function personRow(o: Person, role?: string): HTMLElement {
  const s = S();
  const r = P().rels[o.id];
  return h('div', { class: 'li' }, h('span', { html: avatarSvg(o, ageOf(s, o), { size: 40, dead: !o.alive }) }),
    h('div', { style: 'flex:1;min-width:0' }, h('b', null, fullName(o)), h('div', { class: 'muted small' }, [role ?? r?.kind ?? '', o.alive ? `${ageOf(s, o)}` : `died ${yearLabel(o.deathYear ?? s.year)}`, o.trade ?? '', r ? `fondness ${Math.round(r.aff)}` : ''].filter(Boolean).join(' · '))),
    o.alive && ageOf(s, o) >= 4 ? btn('Talk', () => talkDialog(o.id), { cls: 'small dark', icon: svg(I.chat) }) : null);
}

export function amPeopleScreen(): HTMLElement {
  const s = S(); const p = P();
  void AMS(s);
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

export function amNewLifeDialog(): void {
  const f = { gender: 'male' as 'male' | 'female', cls: 'jordaan' as AmClass, faith: '' as AmFaith | '', start: 'youth' as 'born' | 'youth' | 'adult', history: 'historical' as 'historical' | 'alternate' };
  const sel = (label: string, opts: [string, string][], on: (v: string) => void, val?: string) => h('label', { class: 'field' }, h('span', null, label), (() => { const e = h('select', null, opts.map(([v, t]) => h('option', { value: v, selected: v === val || undefined }, t))) as HTMLSelectElement; e.onchange = () => on(e.value); return e; })());
  const nameIn = h('input', { type: 'text', placeholder: 'Leave blank for a name of the time', maxlength: '20' }) as HTMLInputElement;
  const body = h('div', { class: 'stack' },
    h('p', null, 'Amsterdam, 1620: the warehouse of the world. Ships from the Baltic and the Indies in the IJ, three new canals being dug, and shares of the East India Company changing hands on the Exchange. Ahead: the tulips, Rembrandt, the Peace of Münster, three wars with England, the disaster year of 1672, the wind trade of 1720, the crash of 1763, the Patriots and the French.'),
    h('p', { class: 'muted small' }, 'A year at a time: a family of the Jordaan, a master carpenter’s, a regent family of the Herengracht, a Portuguese Jewish family, or dairy farmers of Waterland; sail to Batavia and paint for the market (both played as cards); go to sea with the fleet (played as cards); buy Company shares and tulips; rise from sailor to admiral, or from clerk to burgomaster. Only the Reformed held office; the guilds kept Jews out; Mennonites would not bear arms; and women went to sea only in breeches.'),
    h('label', { class: 'field' }, h('span', null, 'First name'), nameIn),
    sel('Gender', [['male', 'Man'], ['female', 'Woman']], (v) => { f.gender = v as 'male' | 'female'; }),
    sel('Family', (['jordaan', 'craft', 'regent', 'sephardi', 'waterland'] as AmClass[]).map((c) => [c, AM_CLASS_NAME[c]] as [string, string]), (v) => { f.cls = v as AmClass; }, 'jordaan'),
    sel('Faith', [['', 'The family’s own'], ...(['reformed', 'catholic', 'mennonite', 'lutheran', 'jewish'] as AmFaith[]).map((x) => [x, AM_FAITH_NAME[x]] as [string, string])], (v) => { f.faith = v as AmFaith | ''; }),
    sel('Start', [['youth', 'Aged 16'], ['adult', 'Aged 20'], ['born', 'Born this year']], (v) => { f.start = v as typeof f.start; }),
    sel('History', [['historical', 'Historical — the tulips, Rembrandt, De Ruyter, 1672…'], ['alternate', 'Alternate history — your own wars']], (v) => { f.history = v as typeof f.history; }));
  modal({ title: 'Golden Age Amsterdam', emoji: '⚓', wide: true, body, actions: [{ label: 'Cancel' }, { label: 'Begin', cls: 'primary', onClick: () => {
    const s = newAmGame({ ...(nameIn.value.trim() ? { first: nameIn.value.trim().slice(0, 20) } : {}), gender: f.gender, cls: f.cls, ...(f.faith ? { faith: f.faith } : {}), start: f.start, history: f.history });
    startGame(s);
    app.screen = 'amsterdam';
    app.render();
  } }] });
}

export function amHeader(): string {
  const s = S();
  const g = AMS(s);
  return `${yearLabel(s.year)} · ${placeName(s, g)} · ${AM_FAITH_NAME[g.faith]}`;
}
