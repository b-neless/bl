// Abbasid Baghdad screens: the City of Peace (this year’s choices) and the people
// you know. Rules live in src/engine/abbasid/life.ts; this only shows them.
import type { Person } from '../../engine/types.js';
import { ageOf, fullName, person } from '../../engine/core.js';
import { AS, abbActions, abbAct, abbYear, abbView, newAbbGame, yearLabel, type AbbAction } from '../../engine/abbasid/life.js';
import { ABB_CLASS_NAME, FAITH_NAME, type AbbClass, type Faith } from '../../content/abbasid.js';
import { h, btn, svg, ti, meter } from '../dom.js';
import { I } from '../icons.js';
import { app, S, P, act, modal, go, showPending } from '../app.js';
import { playShift } from './shift.js';
import { talkDialog } from './world2.js';
import { avatarSvg } from '../avatar.js';
import { startGame } from './meta.js';
import { phoneRomeHeader } from './phone.js';

const GROUP_ICON: Record<string, [string, string]> = {
  Now: [I.bolt, 'var(--tomato-d)'], Work: [I.hammer, 'var(--amber-d)'], 'Choose a trade': [I.work, 'var(--amber-d)'], Learning: [I.book, '#1F7A6E'], Careers: [I.crown, '#7A3E9D'],
  War: [I.shield, '#B23A2E'], Faith: [I.building, 'var(--violet-d)'], 'Home & family': [I.heart, 'var(--rose-d)'],
};

function doAct(a: AbbAction): void {
  const s = S(); const p = P();
  let r = '';
  act(() => { r = abbAct(s, p, a.id); return ''; }, { quiet: true });
  if (r === 'GHAZWA') { playShift('ghazwa'); return; }
  if (r === 'MAJLIS') { playShift('majlis'); return; }
  if (r === 'CONTINUE') { playShift(s.shift?.kind === 'majlis' ? 'majlis' : 'ghazwa'); return; }
  if (!P().alive) { go('death'); return; }
  modal({ title: a.label, body: h('p', { class: 'event-text' }, r), tone: /flogged|prison|lost|died|fell|nothing|preferred|squeezed/i.test(r) ? 'bad' : 'neutral', actions: [{ label: 'Continue', cls: 'primary' }] });
}

/** The year turns. */
export function abbAgeUI(): void {
  const s = S();
  // the year waits until this year’s choices are made
  if (s.pending.length) { showPending(); return; }
  let news: string[] = [];
  act(() => { news = abbYear(s); return ''; }, { quiet: true });
  if (!P().alive) { go('death'); return; }
  modal({
    title: `${yearLabel(s.year)} · age ${ageOf(s, P())}`,
    emoji: '🌙',
    body: news.length ? h('div', { class: 'stack' }, news.slice(0, 8).map((n) => h('p', { class: 'event-text' }, n))) : h('p', { class: 'event-text' }, 'A quiet year in Baghdad.'),
    actions: [{ label: 'Continue', cls: 'primary', onClick: () => setTimeout(() => { if (S().pending.length) showPending(); }, 80) }],
  });
}

function actionGrid(acts: AbbAction[]): HTMLElement {
  const groups = [...new Set(acts.map((a) => a.group))];
  return h('div', { class: 'stack' }, groups.map((g) => {
    const [ic, c] = GROUP_ICON[g] ?? [I.star, 'var(--slate-d)'];
    return h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(ic, c), h('h3', null, g)),
      h('div', { class: 'act-grid' }, acts.filter((a) => a.group === g).map((a) => h('div', { class: `act-row ${a.locked ? 'locked' : ''}` },
        btn(a.label, () => doAct(a), { cls: `small block ${a.id === 'a_continue' ? 'primary' : ''}`, disabled: a.locked ?? false, title: a.locked ?? a.hint }),
        a.locked && a.locked !== 'Done this year.' ? h('small', { class: 'muted' }, a.locked) : a.hint ? h('small', { class: 'muted' }, a.hint) : null))));
  }));
}

export function baghdadScreen(): HTMLElement {
  const s = S(); const p = P();
  if (!p.alive) { go('death'); return h('div'); }
  const v = abbView(s);
  return h('div', { class: 'screen stack' },
    ...(app.settings.ui === 'phone' ? phoneRomeHeader() : []),
    h('div', { class: 'panel abb-hero' },
      h('div', { class: 'panel-head' }, h('span', { class: 'rb-emo' }, '🌙'), h('div', { style: 'flex:1' }, h('h3', null, `${v.year} · Baghdad`), h('div', { class: 'muted small' }, `The caliphate of ${v.caliph}${v.court !== 'Baghdad' ? ` (the court is at ${v.court})` : ''} · ${v.cls.split(' — ')[0]}`))),
      h('div', { class: 'row wrap' },
        h('span', { class: 'chip' }, `📍 ${v.quarter}`),
        h('span', { class: 'chip' }, `${/Christian/.test(v.faith) ? '✝️' : /Jewish/.test(v.faith) ? '✡️' : '🕌'} ${v.faith.split(' (')[0]}`),
        v.farms ? h('span', { class: 'chip' }, `🌴 ${v.farms} farm${v.farms === 1 ? '' : 's'} on the Sawad`) : null,
        v.trade ? h('span', { class: 'chip' }, `🔨 ${v.trade.name} · skill ${Math.round(v.trade.skill)}`) : null,
        v.career ? h('span', { class: 'chip' }, `📜 ${v.career}`) : null,
        v.war ? h('span', { class: 'chip bad' }, `⚔️ ${v.war.name}`) : null,
        v.mihna ? h('span', { class: 'chip bad' }, '⚖️ the Mihna') : null,
        v.prison ? h('span', { class: 'chip bad' }, `⛓️ in prison until ${yearLabel(v.prison.until)}`) : null),
      meter('Standing', v.standing, I.crown, 'var(--sun-d)'),
      h('p', { class: 'muted small' }, [v.poetry ? `poetry ${v.poetry}` : '', v.majlis ? `${v.majlis} purse${v.majlis === 1 ? '' : 's'} at the majlis` : '', v.translations ? `${v.translations} translation${v.translations === 1 ? '' : 's'}` : '', v.campaigns ? `${v.campaigns} campaign${v.campaigns === 1 ? '' : 's'}` : ''].filter(Boolean).join(' · '))),
    v.news.length ? h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.calendar, 'var(--violet-d)'), h('h3', null, 'This year')), ...v.news.slice(0, 6).map((n) => h('p', { class: 'small' }, n))) : null,
    actionGrid(abbActions(s, p)),
    h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.forward, 'var(--slate-d)'), h('h3', null, 'The year turns')),
      h('p', { class: 'muted small' }, 'When you are ready, let the year turn: harvests, wages and pay come in, the household is fed, and the news of the caliphate arrives.'),
      btn(`End ${yearLabel(s.year)}`, () => abbAgeUI(), { cls: 'primary', icon: svg(I.forward) })));
}

function personRow(o: Person, role?: string): HTMLElement {
  const s = S();
  const r = P().rels[o.id];
  return h('div', { class: 'li' }, h('span', { html: avatarSvg(o, ageOf(s, o), { size: 40, dead: !o.alive }) }),
    h('div', { style: 'flex:1;min-width:0' }, h('b', null, fullName(o)), h('div', { class: 'muted small' }, [role ?? r?.kind ?? '', o.alive ? `${ageOf(s, o)}` : `died ${yearLabel(o.deathYear ?? s.year)}`, o.trade ?? '', r ? `fondness ${Math.round(r.aff)}` : ''].filter(Boolean).join(' · '))),
    o.alive && ageOf(s, o) >= 4 ? btn('Talk', () => talkDialog(o.id), { cls: 'small dark', icon: svg(I.chat) }) : null);
}

export function abbPeopleScreen(): HTMLElement {
  const s = S(); const p = P();
  void AS(s);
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
    h('details', { class: 'panel collapsible' }, h('summary', { class: 'panel-head', style: 'cursor:pointer;list-style:none' }, ti(I.tomb, 'var(--slate-d)'), h('h3', null, 'The graves of the family')),
      h('div', { class: 'list' }, known.filter((o) => !o.alive).map((o) => personRow(o)))));
}

export function abbNewLifeDialog(): void {
  const f = { gender: 'male' as 'male' | 'female', cls: 'artisan' as AbbClass, start: 'youth' as 'born' | 'youth' | 'adult', faith: 'muslim' as Faith, history: 'historical' as 'historical' | 'alternate' };
  const sel = (label: string, opts: [string, string][], on: (v: string) => void, val?: string) => h('label', { class: 'field' }, h('span', null, label), (() => { const e = h('select', null, opts.map(([v, t]) => h('option', { value: v, selected: v === val || undefined }, t))) as HTMLSelectElement; e.onchange = () => on(e.value); return e; })());
  const nameIn = h('input', { type: 'text', placeholder: 'Leave blank for a name of the time', maxlength: '20' }) as HTMLInputElement;
  const body = h('div', { class: 'stack' },
    h('p', null, 'Baghdad, AD 786: the City of Peace, the greatest city in the world, round and walled on the Tigris. Harun al-Rashid has just become caliph. Paper is coming; the House of Wisdom is not far off. So are the fall of the Barmakids, the war between the brothers and the siege that burns the Round City.'),
    h('p', { class: 'muted small' }, 'A year at a time: a trade in the souk, farms on the Sawad or the sea trade to India; study, poetry and the majlis; the diwans, the army or the law. Christians and Jews paid the jizya and could not serve in the army or as judges; women could own property and teach, but not hold office.'),
    h('label', { class: 'field' }, h('span', null, 'Name'), nameIn),
    sel('Gender', [['male', 'Man'], ['female', 'Woman']], (v) => { f.gender = v as 'male' | 'female'; }),
    sel('Family', (['poor', 'artisan', 'merchant', 'katib', 'notable'] as AbbClass[]).map((c) => [c, ABB_CLASS_NAME[c]] as [string, string]), (v) => { f.cls = v as AbbClass; }, 'artisan'),
    sel('Faith', (['muslim', 'christian', 'jewish'] as Faith[]).map((x) => [x, FAITH_NAME[x]] as [string, string]), (v) => { f.faith = v as Faith; }),
    sel('Start', [['youth', 'Aged 16'], ['adult', 'Aged 20'], ['born', 'Born this year']], (v) => { f.start = v as typeof f.start; }),
    sel('History', [['historical', 'Historical — Harun, the Barmakids, the siege of 812, the House of Wisdom, the Mihna, Samarra, the Zanj…'], ['alternate', 'Alternate history — your own wars']], (v) => { f.history = v as typeof f.history; }));
  modal({ title: 'Abbasid Baghdad', emoji: '🌙', wide: true, body, actions: [{ label: 'Cancel' }, { label: 'Begin', cls: 'primary', onClick: () => {
    const s = newAbbGame({ ...(nameIn.value.trim() ? { first: nameIn.value.trim().slice(0, 20) } : {}), gender: f.gender, cls: f.cls, start: f.start, faith: f.faith, history: f.history });
    startGame(s);
    app.screen = 'baghdad';
    app.render();
  } }] });
}

export function abbHeader(): string {
  const s = S();
  const g = AS(s);
  return `${yearLabel(s.year)} · ${ABB_CLASS_NAME[g.cls].split(' — ')[0]} · ${FAITH_NAME[g.faith].split(' (')[0]}`;
}
