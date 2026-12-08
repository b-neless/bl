// New Kingdom Egypt screens: the year’s choices and the people you know.
// Rules live in src/engine/egypt/life.ts; this only shows them.
import type { Person } from '../../engine/types.js';
import { ageOf, fullName, person } from '../../engine/core.js';
import { EGS, egActions, egAct, egYear, egView, newEgGame, yearLabel, placeName, type EgAction } from '../../engine/egypt/life.js';
import { EG_CLASS_NAME, EG_FAITH_NAME, type EgClass } from '../../content/egypt.js';
import { h, btn, svg, ti, meter } from '../dom.js';
import { I } from '../icons.js';
import { app, S, P, act, modal, go, showPending } from '../app.js';
import { playShift } from './shift.js';
import { talkDialog } from './world2.js';
import { avatarSvg } from '../avatar.js';
import { startGame } from './meta.js';
import { phoneRomeHeader } from './phone.js';

const GROUP_ICON: Record<string, [string, string]> = {
  Now: [I.bolt, 'var(--tomato-d)'], Work: [I.hammer, 'var(--amber-d)'], 'Choose a trade': [I.work, 'var(--amber-d)'], 'Find work': [I.work, 'var(--amber-d)'], Moving: [I.forward, '#0E7490'], 'The quarries': [I.lock, '#475569'], 'The court': [I.crown, '#1E40AF'], 'The gods': [I.sun, '#0F766E'], Eternity: [I.tomb, '#7C3AED'], Careers: [I.badge, '#065F46'],
  War: [I.shield, '#991B1B'], 'The town': [I.building, '#92400E'], 'Home & family': [I.heart, 'var(--rose-d)'],
};

function doAct(a: EgAction): void {
  const s = S(); const p = P();
  let r = '';
  act(() => { r = egAct(s, p, a.id); return ''; }, { quiet: true });
  if (r === 'TOMB') { playShift('tomb'); return; }
  if (r === 'BARGE') { playShift('barge'); return; }
  if (r === 'MESHA') { playShift('mesha'); return; }
  if (r === 'CONTINUE') { playShift(s.shift?.kind === 'tomb' ? 'tomb' : s.shift?.kind === 'barge' ? 'barge' : 'mesha'); return; }
  if (!P().alive) { go('death'); return; }
  modal({ title: a.label, body: h('p', { class: 'event-text' }, r), tone: /lost|died|Somebody|chose another/i.test(r) ? 'bad' : 'neutral', actions: [{ label: 'Continue', cls: 'primary' }] });
}

/** The year turns. */
export function egAgeUI(): void {
  const s = S();
  // the year waits until this year’s choices are made
  if (s.pending.length) { showPending(); return; }
  let news: string[] = [];
  act(() => { news = egYear(s); return ''; }, { quiet: true });
  if (!P().alive) { go('death'); return; }
  modal({
    title: `${yearLabel(s.year)} · age ${ageOf(s, P())}`,
    emoji: '☀️',
    body: news.length ? h('div', { class: 'stack' }, news.slice(0, 8).map((n) => h('p', { class: 'event-text' }, n))) : h('p', { class: 'event-text' }, 'A quiet year.'),
    actions: [{ label: 'Continue', cls: 'primary', onClick: () => setTimeout(() => { if (S().pending.length) showPending(); }, 80) }],
  });
}

function actionGrid(acts: EgAction[]): HTMLElement {
  const groups = [...new Set(acts.map((a) => a.group))];
  return h('div', { class: 'stack' }, groups.map((g) => {
    const [ic, c] = GROUP_ICON[g] ?? [I.star, 'var(--slate-d)'];
    return h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(ic, c), h('h3', null, g)),
      h('div', { class: 'act-grid' }, acts.filter((a) => a.group === g).map((a) => h('div', { class: `act-row ${a.locked ? 'locked' : ''}` },
        btn(a.label, () => doAct(a), { cls: `small block ${a.id === 'e_continue' ? 'primary' : ''}`, disabled: a.locked ?? false, title: a.locked ?? a.hint }),
        a.locked && a.locked !== 'Done this year.' ? h('small', { class: 'muted' }, a.locked) : a.hint ? h('small', { class: 'muted' }, a.hint) : null))));
  }));
}

export function egScreen(): HTMLElement {
  const s = S(); const p = P();
  if (!p.alive) { go('death'); return h('div'); }
  const v = egView(s);
  return h('div', { class: 'screen stack' },
    ...(app.settings.ui === 'phone' ? phoneRomeHeader() : []),
    h('div', { class: 'panel egy-hero' },
      h('div', { class: 'panel-head' }, h('span', { class: 'rb-emo' }, '☀️'), h('div', { style: 'flex:1' }, h('h3', null, `${v.year} · ${v.place}`), h('div', { class: 'muted small' }, [v.ruler, v.cls.split(' — ')[0]].filter(Boolean).join(' · ')))),
      h('div', { class: 'row wrap' },
        h('span', { class: 'chip' }, `🙏 ${v.faith}`),
        v.aten ? h('span', { class: 'chip' }, '☀️ the Aten alone') : null,
        v.closed ? h('span', { class: 'chip bad' }, '🚪 Amun’s temples shut') : null,
        v.nile ? h('span', { class: v.nile === 'good' ? 'chip' : 'chip bad' }, v.nile === 'low' ? '🌊 a low Nile' : v.nile === 'high' ? '🌊 a destroying flood' : '🌊 a good Nile') : null,
        v.quarry ? h('span', { class: 'chip bad' }, `⛓️ the quarries, ${v.quarry} more year${v.quarry === 1 ? '' : 's'}`) : null,
        v.learned ? h('span', { class: 'chip' }, '📜 reads and writes') : null,
        v.studying ? h('span', { class: 'chip' }, `📜 at school until ${v.studying}`) : null,
        v.eternity.length ? h('span', { class: 'chip' }, `⚱️ ${v.eternity.join(', ')}`) : null,
        v.trade ? h('span', { class: 'chip' }, `🔨 ${v.trade.name} · skill ${Math.round(v.trade.skill)}`) : null,
        v.career ? h('span', { class: 'chip' }, `⭐ ${v.career}`) : null,
        v.war ? h('span', { class: 'chip bad' }, `⚔️ ${v.war.name}`) : null,
        v.hard ? h('span', { class: 'chip bad' }, '🥀 hard times') : null),
      meter('Standing', v.standing, I.crown, 'var(--sun-d)'),
      h('p', { class: 'muted small' }, [v.seasons ? `${v.seasons} season${v.seasons === 1 ? '' : 's'} in the Valley` : '', v.voyages ? `${v.voyages} voyage${v.voyages === 1 ? '' : 's'}` : '', v.campaigns ? `${v.campaigns} campaign${v.campaigns === 1 ? '' : 's'}` : ''].filter(Boolean).join(' · '))),
    v.news.length ? h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.calendar, 'var(--violet-d)'), h('h3', null, 'This year')), ...v.news.slice(0, 6).map((n) => h('p', { class: 'small' }, n))) : null,
    actionGrid(egActions(s, p)),
    h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.forward, 'var(--slate-d)'), h('h3', null, 'The year turns')),
      h('p', { class: 'muted small' }, 'When you are ready, let the year turn: the inundation and the harvest, the tax scribes, the festivals of Amun, and the news from the court.'),
      btn(`End ${yearLabel(s.year)}`, () => egAgeUI(), { cls: 'primary', icon: svg(I.forward) })));
}

function personRow(o: Person, role?: string): HTMLElement {
  const s = S();
  const r = P().rels[o.id];
  return h('div', { class: 'li' }, h('span', { html: avatarSvg(o, ageOf(s, o), { size: 40, dead: !o.alive }) }),
    h('div', { style: 'flex:1;min-width:0' }, h('b', null, fullName(o)), h('div', { class: 'muted small' }, [role ?? r?.kind ?? '', o.alive ? `${ageOf(s, o)}` : `died ${yearLabel(o.deathYear ?? s.year)}`, o.trade ?? '', r ? `fondness ${Math.round(r.aff)}` : ''].filter(Boolean).join(' · '))),
    o.alive && ageOf(s, o) >= 4 ? btn('Talk', () => talkDialog(o.id), { cls: 'small dark', icon: svg(I.chat) }) : null);
}

export function egPeopleScreen(): HTMLElement {
  const s = S(); const p = P();
  void EGS(s);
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

export function egNewLifeDialog(): void {
  const f = { gender: 'male' as 'male' | 'female', cls: 'craftsman' as EgClass, start: 'youth' as 'born' | 'youth' | 'adult', history: 'historical' as 'historical' | 'alternate' };
  const sel = (label: string, opts: [string, string][], on: (v: string) => void, val?: string) => h('label', { class: 'field' }, h('span', null, label), (() => { const e = h('select', null, opts.map(([v, t]) => h('option', { value: v, selected: v === val || undefined }, t))) as HTMLSelectElement; e.onchange = () => on(e.value); return e; })());
  const nameIn = h('input', { type: 'text', placeholder: 'Leave blank for a name of the time', maxlength: '20' }) as HTMLInputElement;
  const body = h('div', { class: 'stack' },
    h('p', null, 'Thebes, 1350 BC: the king who will call himself Akhenaten is building temples to the sun disc beside the temple of Amun — and he has only begun. Ahead: the city of Akhetaten and the closing of Amun’s temples, Tutankhamun and the restoration, Horemheb, Seti and Ramesses the Great, Kadesh and the first peace treaty, the sea peoples, the tomb-builders’ strike, a murdered king, the tomb-robbery trials, and the end of the New Kingdom.'),
    h('p', { class: 'muted small' }, 'A year at a time: a farming village, the tomb-builders’ village of Set Maat, a scribe’s or priest’s house in Thebes, or a noble estate; cut the kings’ tombs in the Valley and carry cargoes on the river (both played as cards); go to war (played as cards); rise from scribe to vizier, from wab priest to High Priest of Amun, or from the ranks to general. The flood decided the harvest; farmers were called up for the corvée; few but boys learned to write; and everyone who could afford it spent a lifetime getting ready for eternity.'),
    h('label', { class: 'field' }, h('span', null, 'First name'), nameIn),
    sel('Gender', [['male', 'Man'], ['female', 'Woman']], (v) => { f.gender = v as 'male' | 'female'; }),
    sel('Family', (['farmer', 'craftsman', 'scribe', 'priest', 'noble'] as EgClass[]).map((c) => [c, EG_CLASS_NAME[c]] as [string, string]), (v) => { f.cls = v as EgClass; }, 'craftsman'),
    sel('Start', [['youth', 'Aged 16'], ['adult', 'Aged 20'], ['born', 'Born this year']], (v) => { f.start = v as typeof f.start; }),
    sel('History', [['historical', 'Historical — Akhenaten, Tutankhamun, Ramesses, the sea peoples…'], ['alternate', 'Alternate history — your own wars']], (v) => { f.history = v as typeof f.history; }));
  modal({ title: 'New Kingdom Egypt', emoji: '☀️', wide: true, body, actions: [{ label: 'Cancel' }, { label: 'Begin', cls: 'primary', onClick: () => {
    const s = newEgGame({ ...(nameIn.value.trim() ? { first: nameIn.value.trim().slice(0, 20) } : {}), gender: f.gender, cls: f.cls, start: f.start, history: f.history });
    startGame(s);
    app.screen = 'thebes';
    app.render();
  } }] });
}

export function egHeader(): string {
  const s = S();
  const g = EGS(s);
  return `${yearLabel(s.year)} · ${placeName(s, g)} · ${EG_FAITH_NAME[g.faith]}`;
}
