// Vijayanagara screens: the year’s choices and the people you know.
// Rules live in src/engine/vijayanagara/life.ts; this only shows them.
import type { Person } from '../../engine/types.js';
import { ageOf, fullName, person } from '../../engine/core.js';
import { VS, vijActions, vijAct, vijYear, vijView, newVijGame, yearLabel, type VijAction } from '../../engine/vijayanagara/life.js';
import { VIJ_CLASS_NAME, VIJ_FAITH_NAME, type VijClass, type VijFaith } from '../../content/vijayanagara.js';
import { h, btn, svg, ti, meter } from '../dom.js';
import { I } from '../icons.js';
import { app, S, P, act, modal, go, showPending } from '../app.js';
import { playShift } from './shift.js';
import { talkDialog } from './world2.js';
import { avatarSvg } from '../avatar.js';
import { startGame } from './meta.js';
import { phoneRomeHeader } from './phone.js';

const GROUP_ICON: Record<string, [string, string]> = {
  Now: [I.bolt, 'var(--tomato-d)'], Work: [I.hammer, 'var(--amber-d)'], 'Choose a trade': [I.work, 'var(--amber-d)'], 'Festivals, faith & poetry': [I.star, '#C2410C'], 'Serving the Raya': [I.crown, '#9A3412'],
  War: [I.shield, '#B23A2E'], 'Home & family': [I.heart, 'var(--rose-d)'],
};

function doAct(a: VijAction): void {
  const s = S(); const p = P();
  let r = '';
  act(() => { r = vijAct(s, p, a.id); return ''; }, { quiet: true });
  if (r === 'YUDDHA') { playShift('yuddha'); return; }
  if (r === 'SABHA') { playShift('sabha'); return; }
  if (r === 'CONTINUE') { playShift(s.shift?.kind === 'sabha' ? 'sabha' : 'yuddha'); return; }
  if (!P().alive) { go('death'); return; }
  modal({ title: a.label, body: h('p', { class: 'event-text' }, r), tone: /lost|died|fell|thrown hard|preferred|not called/i.test(r) ? 'bad' : 'neutral', actions: [{ label: 'Continue', cls: 'primary' }] });
}

/** The year turns. */
export function vijAgeUI(): void {
  const s = S();
  // the year waits until this year’s choices are made
  if (s.pending.length) { showPending(); return; }
  let news: string[] = [];
  act(() => { news = vijYear(s); return ''; }, { quiet: true });
  if (!P().alive) { go('death'); return; }
  modal({
    title: `${yearLabel(s.year)} · age ${ageOf(s, P())}`,
    emoji: '🛕',
    body: news.length ? h('div', { class: 'stack' }, news.slice(0, 8).map((n) => h('p', { class: 'event-text' }, n))) : h('p', { class: 'event-text' }, 'A quiet year.'),
    actions: [{ label: 'Continue', cls: 'primary', onClick: () => setTimeout(() => { if (S().pending.length) showPending(); }, 80) }],
  });
}

function actionGrid(acts: VijAction[]): HTMLElement {
  const groups = [...new Set(acts.map((a) => a.group))];
  return h('div', { class: 'stack' }, groups.map((g) => {
    const [ic, c] = GROUP_ICON[g] ?? [I.star, 'var(--slate-d)'];
    return h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(ic, c), h('h3', null, g)),
      h('div', { class: 'act-grid' }, acts.filter((a) => a.group === g).map((a) => h('div', { class: `act-row ${a.locked ? 'locked' : ''}` },
        btn(a.label, () => doAct(a), { cls: `small block ${a.id === 'v_continue' ? 'primary' : ''}`, disabled: a.locked ?? false, title: a.locked ?? a.hint }),
        a.locked && a.locked !== 'Done this year.' ? h('small', { class: 'muted' }, a.locked) : a.hint ? h('small', { class: 'muted' }, a.hint) : null))));
  }));
}

export function vijScreen(): HTMLElement {
  const s = S(); const p = P();
  if (!p.alive) { go('death'); return h('div'); }
  const v = vijView(s);
  return h('div', { class: 'screen stack' },
    ...(app.settings.ui === 'phone' ? phoneRomeHeader() : []),
    h('div', { class: 'panel vij-hero' },
      h('div', { class: 'panel-head' }, h('span', { class: 'rb-emo' }, '🛕'), h('div', { style: 'flex:1' }, h('h3', null, `${v.year} · ${v.fled ? v.capital : 'Vijayanagara'}`), h('div', { class: 'muted small' }, `The reign of ${v.raya} · ${v.cls.split(' — ')[0]}`))),
      h('div', { class: 'row wrap' },
        h('span', { class: 'chip' }, `📍 ${v.quarter}`),
        h('span', { class: 'chip' }, `${v.faith === 'Muslim' ? '🕌' : v.faith === 'Jain' ? '🪷' : '🛕'} ${v.faith}`),
        v.land ? h('span', { class: 'chip' }, `🌾 ${v.land} plot${v.land === 1 ? '' : 's'} of land`) : null,
        v.trade ? h('span', { class: 'chip' }, `🔨 ${v.trade.name} · skill ${Math.round(v.trade.skill)}`) : null,
        v.career ? h('span', { class: 'chip' }, `👑 ${v.career}`) : null,
        v.horse ? h('span', { class: 'chip' }, '🐎 a war horse') : null,
        v.war ? h('span', { class: 'chip bad' }, `⚔️ ${v.war.name}`) : null,
        v.famine ? h('span', { class: 'chip bad' }, '🥀 a hungry year') : null),
      meter('Standing', v.standing, I.crown, 'var(--sun-d)'),
      h('p', { class: 'muted small' }, [v.poetry ? `poetry ${v.poetry}` : '', v.sabha ? `rewarded at court ${v.sabha}×` : '', v.campaigns ? `${v.campaigns} campaign${v.campaigns === 1 ? '' : 's'}` : ''].filter(Boolean).join(' · '))),
    v.news.length ? h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.calendar, 'var(--violet-d)'), h('h3', null, 'This year')), ...v.news.slice(0, 6).map((n) => h('p', { class: 'small' }, n))) : null,
    actionGrid(vijActions(s, p)),
    h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.forward, 'var(--slate-d)'), h('h3', null, 'The year turns')),
      h('p', { class: 'muted small' }, 'When you are ready, let the year turn: the monsoon and the harvest, the household fed, and the news from the court.'),
      btn(`End ${yearLabel(s.year)}`, () => vijAgeUI(), { cls: 'primary', icon: svg(I.forward) })));
}

function personRow(o: Person, role?: string): HTMLElement {
  const s = S();
  const r = P().rels[o.id];
  return h('div', { class: 'li' }, h('span', { html: avatarSvg(o, ageOf(s, o), { size: 40, dead: !o.alive }) }),
    h('div', { style: 'flex:1;min-width:0' }, h('b', null, fullName(o)), h('div', { class: 'muted small' }, [role ?? r?.kind ?? '', o.alive ? `${ageOf(s, o)}` : `died ${yearLabel(o.deathYear ?? s.year)}`, o.trade ?? '', r ? `fondness ${Math.round(r.aff)}` : ''].filter(Boolean).join(' · '))),
    o.alive && ageOf(s, o) >= 4 ? btn('Talk', () => talkDialog(o.id), { cls: 'small dark', icon: svg(I.chat) }) : null);
}

export function vijPeopleScreen(): HTMLElement {
  const s = S(); const p = P();
  void VS(s);
  const known = Object.keys(p.rels).map((id) => person(s, id)).filter((x): x is Person => !!x);
  const fam = known.filter((o) => ['parent', 'child', 'spouse', 'sibling', 'ex'].includes(p.rels[o.id]!.kind));
  const patron = known.filter((o) => p.rels[o.id]!.kind === 'boss');
  const others = known.filter((o) => !fam.includes(o) && !patron.includes(o));
  return h('div', { class: 'screen stack' },
    h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.heart, 'var(--rose-d)'), h('h3', null, 'Household')),
      fam.length ? h('div', { class: 'list' }, fam.filter((o) => o.alive).map((o) => personRow(o))) : h('p', { class: 'muted' }, 'You have no family left.')),
    patron.length ? h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.crown, 'var(--sun-d)'), h('h3', null, 'A minister at court')), h('div', { class: 'list' }, patron.map((o) => personRow(o, 'patron')))) : null,
    h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.people, 'var(--teal-d)'), h('h3', null, 'Neighbours and friends')),
      h('div', { class: 'list' }, others.filter((o) => o.alive).map((o) => personRow(o)))),
    h('details', { class: 'panel collapsible' }, h('summary', { class: 'panel-head', style: 'cursor:pointer;list-style:none' }, ti(I.tomb, 'var(--slate-d)'), h('h3', null, 'The ancestors')),
      h('div', { class: 'list' }, known.filter((o) => !o.alive).map((o) => personRow(o)))));
}

export function vijNewLifeDialog(): void {
  const f = { gender: 'male' as 'male' | 'female', cls: 'farmer' as VijClass, start: 'youth' as 'born' | 'youth' | 'adult', faith: 'hindu' as VijFaith, history: 'historical' as 'historical' | 'alternate' };
  const sel = (label: string, opts: [string, string][], on: (v: string) => void, val?: string) => h('label', { class: 'field' }, h('span', null, label), (() => { const e = h('select', null, opts.map(([v, t]) => h('option', { value: v, selected: v === val || undefined }, t))) as HTMLSelectElement; e.onchange = () => on(e.value); return e; })());
  const nameIn = h('input', { type: 'text', placeholder: 'Leave blank for a name of the time', maxlength: '20' }) as HTMLInputElement;
  const body = h('div', { class: 'stack' },
    h('p', null, 'Vijayanagara, 1509: the City of Victory, among the granite boulders on the Tungabhadra — as large as Rome, the Portuguese said, and the best provided city in the world. Krishnadevaraya, poet and soldier, has just been crowned. Fifty-six years later the city will be a ruin.'),
    h('p', { class: 'muted small' }, 'A year at a time: farm, work a craft or deal in horses and diamonds; serve the Raya in the army, the accounts or the temples; compose verses for his court; keep the Mahanavami. Hindus, Jains and Muslims lived in the city. Women kept the palace accounts and wrestled before the king, but did not hold office or march with the army.'),
    h('label', { class: 'field' }, h('span', null, 'Name'), nameIn),
    sel('Gender', [['male', 'Man'], ['female', 'Woman']], (v) => { f.gender = v as 'male' | 'female'; }),
    sel('Family', (['farmer', 'artisan', 'merchant', 'brahmin', 'nayaka'] as VijClass[]).map((c) => [c, VIJ_CLASS_NAME[c]] as [string, string]), (v) => { f.cls = v as VijClass; }, 'farmer'),
    sel('Faith', (['hindu', 'jain', 'muslim'] as VijFaith[]).map((x) => [x, VIJ_FAITH_NAME[x]] as [string, string]), (v) => { f.faith = v as VijFaith; }),
    sel('Start', [['youth', 'Aged 16'], ['adult', 'Aged 20'], ['born', 'Born this year']], (v) => { f.start = v as typeof f.start; }),
    sel('History', [['historical', 'Historical — Krishnadevaraya, Raichur, the Portuguese, Talikota…'], ['alternate', 'Alternate history — your own wars']], (v) => { f.history = v as typeof f.history; }));
  modal({ title: 'Vijayanagara', emoji: '🛕', wide: true, body, actions: [{ label: 'Cancel' }, { label: 'Begin', cls: 'primary', onClick: () => {
    const s = newVijGame({ ...(nameIn.value.trim() ? { first: nameIn.value.trim().slice(0, 20) } : {}), gender: f.gender, cls: f.cls, start: f.start, faith: f.faith, history: f.history });
    startGame(s);
    app.screen = 'vijaya';
    app.render();
  } }] });
}

export function vijHeader(): string {
  const s = S();
  const g = VS(s);
  return `${yearLabel(s.year)} · ${VIJ_CLASS_NAME[g.cls].split(' — ')[0]} · ${VIJ_FAITH_NAME[g.faith]}`;
}
