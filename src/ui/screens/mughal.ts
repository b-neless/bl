// Mughal Agra screens: the year’s choices and the people you know.
// Rules live in src/engine/mughal/life.ts; this only shows them.
import type { Person } from '../../engine/types.js';
import { ageOf, fullName, person } from '../../engine/core.js';
import { MS, mgActions, mgAct, mgYear, mgView, newMgGame, yearLabel, placeName, type MgAction } from '../../engine/mughal/life.js';
import { MG_CLASS_NAME, MG_FAITH_NAME, type MgClass, type MgFaith } from '../../content/mughal.js';
import { h, btn, svg, ti, meter } from '../dom.js';
import { I } from '../icons.js';
import { app, S, P, act, modal, go, showPending } from '../app.js';
import { playShift } from './shift.js';
import { talkDialog } from './world2.js';
import { avatarSvg } from '../avatar.js';
import { startGame } from './meta.js';
import { phoneRomeHeader } from './phone.js';

const GROUP_ICON: Record<string, [string, string]> = {
  Now: [I.bolt, 'var(--tomato-d)'], Work: [I.hammer, 'var(--amber-d)'], 'Choose a trade': [I.work, 'var(--amber-d)'], 'Find work': [I.work, 'var(--amber-d)'], Moving: [I.forward, '#0E7490'], Prison: [I.lock, '#475569'], 'The court': [I.crown, '#B45309'], 'The rising': [I.flame, '#B91C1C'], Careers: [I.badge, '#065F46'], Faith: [I.moon, '#0F766E'],
  War: [I.shield, '#991B1B'], 'The town': [I.building, '#92400E'], 'Home & family': [I.heart, 'var(--rose-d)'],
};

function doAct(a: MgAction): void {
  const s = S(); const p = P();
  let r = '';
  act(() => { r = mgAct(s, p, a.id); return ''; }, { quiet: true });
  if (r === 'KARKHANA') { playShift('karkhana'); return; }
  if (r === 'KAFILA') { playShift('kafila'); return; }
  if (r === 'LASHKAR') { playShift('lashkar'); return; }
  if (r === 'CONTINUE') { playShift(s.shift?.kind === 'karkhana' ? 'karkhana' : s.shift?.kind === 'kafila' ? 'kafila' : 'lashkar'); return; }
  if (!P().alive) { go('death'); return; }
  modal({ title: a.label, body: h('p', { class: 'event-text' }, r), tone: /lost|died|Somebody|caught|did not make it|heard nothing/i.test(r) ? 'bad' : 'neutral', actions: [{ label: 'Continue', cls: 'primary' }] });
}

/** The year turns. */
export function mgAgeUI(): void {
  const s = S();
  // the year waits until this year’s choices are made
  if (s.pending.length) { showPending(); return; }
  let news: string[] = [];
  act(() => { news = mgYear(s); return ''; }, { quiet: true });
  if (!P().alive) { go('death'); return; }
  modal({
    title: `${yearLabel(s.year)} · age ${ageOf(s, P())}`,
    emoji: '🕌',
    body: news.length ? h('div', { class: 'stack' }, news.slice(0, 8).map((n) => h('p', { class: 'event-text' }, n))) : h('p', { class: 'event-text' }, 'A quiet year.'),
    actions: [{ label: 'Continue', cls: 'primary', onClick: () => setTimeout(() => { if (S().pending.length) showPending(); }, 80) }],
  });
}

function actionGrid(acts: MgAction[]): HTMLElement {
  const groups = [...new Set(acts.map((a) => a.group))];
  return h('div', { class: 'stack' }, groups.map((g) => {
    const [ic, c] = GROUP_ICON[g] ?? [I.star, 'var(--slate-d)'];
    return h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(ic, c), h('h3', null, g)),
      h('div', { class: 'act-grid' }, acts.filter((a) => a.group === g).map((a) => h('div', { class: `act-row ${a.locked ? 'locked' : ''}` },
        btn(a.label, () => doAct(a), { cls: `small block ${a.id === 'm_continue' ? 'primary' : ''}`, disabled: a.locked ?? false, title: a.locked ?? a.hint }),
        a.locked && a.locked !== 'Done this year.' ? h('small', { class: 'muted' }, a.locked) : a.hint ? h('small', { class: 'muted' }, a.hint) : null))));
  }));
}

export function mgScreen(): HTMLElement {
  const s = S(); const p = P();
  if (!p.alive) { go('death'); return h('div'); }
  const v = mgView(s);
  return h('div', { class: 'screen stack' },
    ...(app.settings.ui === 'phone' ? phoneRomeHeader() : []),
    h('div', { class: 'panel mug-hero' },
      h('div', { class: 'panel-head' }, h('span', { class: 'rb-emo' }, '🕌'), h('div', { style: 'flex:1' }, h('h3', null, `${v.year} · ${v.place}`), h('div', { class: 'muted small' }, [v.ruler.replace(/^the /, 'The '), v.cls.split(' — ')[0]].filter(Boolean).join(' · ')))),
      h('div', { class: 'row wrap' },
        h('span', { class: 'chip' }, `🙏 ${v.faith}`),
        v.land ? h('span', { class: 'chip' }, `🌾 ${v.land} bighas`) : null,
        v.learned ? h('span', { class: 'chip' }, '📜 Persian letters') : null,
        v.studying ? h('span', { class: 'chip' }, `📜 studying until ${v.studying}`) : null,
        v.prison ? h('span', { class: 'chip bad' }, `⛓️ ${v.prison} year${v.prison === 1 ? '' : 's'} left`) : null,
        v.prince ? h('span', { class: 'chip' }, `👑 for ${v.prince}`) : null,
        v.rebel ? h('span', { class: 'chip bad' }, '🔥 with the rebels') : null,
        v.trade ? h('span', { class: 'chip' }, `🔨 ${v.trade.name} · skill ${Math.round(v.trade.skill)}`) : null,
        v.career ? h('span', { class: 'chip' }, `⭐ ${v.career}`) : null,
        v.jizya ? h('span', { class: 'chip bad' }, '🪙 the jizya') : null,
        v.war ? h('span', { class: 'chip bad' }, `⚔️ ${v.war.name}`) : null,
        v.hard ? h('span', { class: 'chip bad' }, '🥀 hard times') : null),
      meter('Standing', v.standing, I.crown, 'var(--sun-d)'),
      h('p', { class: 'muted small' }, [v.shifts ? `${v.shifts} day${v.shifts === 1 ? '' : 's'} in the workshops` : '', v.caravans ? `${v.caravans} caravan${v.caravans === 1 ? '' : 's'}` : '', v.campaigns ? `${v.campaigns} campaign${v.campaigns === 1 ? '' : 's'}` : ''].filter(Boolean).join(' · '))),
    v.news.length ? h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.calendar, 'var(--violet-d)'), h('h3', null, 'This year')), ...v.news.slice(0, 6).map((n) => h('p', { class: 'small' }, n))) : null,
    actionGrid(mgActions(s, p)),
    h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.forward, 'var(--slate-d)'), h('h3', null, 'The year turns')),
      h('p', { class: 'muted small' }, 'When you are ready, let the year turn: the harvest and the revenue, the heat and the rains, Eid and Diwali, and the news from the court.'),
      btn(`End ${yearLabel(s.year)}`, () => mgAgeUI(), { cls: 'primary', icon: svg(I.forward) })));
}

function personRow(o: Person, role?: string): HTMLElement {
  const s = S();
  const r = P().rels[o.id];
  return h('div', { class: 'li' }, h('span', { html: avatarSvg(o, ageOf(s, o), { size: 40, dead: !o.alive }) }),
    h('div', { style: 'flex:1;min-width:0' }, h('b', null, fullName(o)), h('div', { class: 'muted small' }, [role ?? r?.kind ?? '', o.alive ? `${ageOf(s, o)}` : `died ${yearLabel(o.deathYear ?? s.year)}`, o.trade ?? '', r ? `fondness ${Math.round(r.aff)}` : ''].filter(Boolean).join(' · '))),
    o.alive && ageOf(s, o) >= 4 ? btn('Talk', () => talkDialog(o.id), { cls: 'small dark', icon: svg(I.chat) }) : null);
}

export function mgPeopleScreen(): HTMLElement {
  const s = S(); const p = P();
  void MS(s);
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
    h('details', { class: 'panel collapsible' }, h('summary', { class: 'panel-head', style: 'cursor:pointer;list-style:none' }, ti(I.tomb, 'var(--slate-d)'), h('h3', null, 'The graves and the burning ghat')),
      h('div', { class: 'list' }, known.filter((o) => !o.alive).map((o) => personRow(o)))));
}

export function mgNewLifeDialog(): void {
  const f = { gender: 'male' as 'male' | 'female', cls: 'artisan' as MgClass, faith: 'sunni' as MgFaith, start: 'youth' as 'born' | 'youth' | 'adult', history: 'historical' as 'historical' | 'alternate' };
  const sel = (label: string, opts: [string, string][], on: (v: string) => void, val?: string) => h('label', { class: 'field' }, h('span', null, label), (() => { const e = h('select', null, opts.map(([v, t]) => h('option', { value: v, selected: v === val || undefined }, t))) as HTMLSelectElement; e.onchange = () => on(e.value); return e; })());
  const nameIn = h('input', { type: 'text', placeholder: 'Leave blank for a name of the time', maxlength: '20' }) as HTMLInputElement;
  const body = h('div', { class: 'stack' },
    h('p', null, 'Agra, 1600: the capital of the Great Mughal, Akbar, in the forty-fifth year of his reign — the richest court on earth, with its workshops, its bazaars, its Persian offices and its nobles ranked by the horsemen they command. Ahead: Jahangir’s chain of justice, the Taj Mahal and the Peacock Throne, the new city at Delhi, the war of succession, Aurangzeb, the Marathas, Nadir Shah, the East India Company, and the rising of 1857.'),
    h('p', { class: 'muted small' }, 'A year at a time: a village, a loom, a shop or the empire’s offices; work in the imperial workshops and travel with the caravans to Surat (both played as cards); go to war (played as cards) as a mansabdar or a sepoy; rise in the Persian chancery or as a qazi; ring the chain of justice, stand before the Peacock Throne, make the Hajj. Women of good family kept purdah and held no office; from 1679 to 1720, non-Muslims paid the jizya; when a noble died, the Emperor’s officers seized his estate.'),
    h('label', { class: 'field' }, h('span', null, 'First name'), nameIn),
    sel('Gender', [['male', 'Man'], ['female', 'Woman']], (v) => { f.gender = v as 'male' | 'female'; }),
    sel('Family', (['peasant', 'artisan', 'merchant', 'scholar', 'noble'] as MgClass[]).map((c) => [c, MG_CLASS_NAME[c]] as [string, string]), (v) => { f.cls = v as MgClass; }, 'artisan'),
    sel('Faith', (['sunni', 'shia', 'hindu', 'jain'] as MgFaith[]).map((x) => [x, MG_FAITH_NAME[x]] as [string, string]), (v) => { f.faith = v as MgFaith; }),
    sel('Start', [['youth', 'Aged 16'], ['adult', 'Aged 20'], ['born', 'Born this year']], (v) => { f.start = v as typeof f.start; }),
    sel('History', [['historical', 'Historical — the Taj, Aurangzeb, Nadir Shah, 1857…'], ['alternate', 'Alternate history — your own wars']], (v) => { f.history = v as typeof f.history; }));
  modal({ title: 'Mughal Agra', emoji: '🕌', wide: true, body, actions: [{ label: 'Cancel' }, { label: 'Begin', cls: 'primary', onClick: () => {
    const s = newMgGame({ ...(nameIn.value.trim() ? { first: nameIn.value.trim().slice(0, 20) } : {}), gender: f.gender, cls: f.cls, faith: f.faith, start: f.start, history: f.history });
    startGame(s);
    app.screen = 'agra';
    app.render();
  } }] });
}

export function mgHeader(): string {
  const s = S();
  const g = MS(s);
  return `${yearLabel(s.year)} · ${placeName(s, g)} · ${MG_FAITH_NAME[g.faith].split(' (')[0]}`;
}
