// Challenges: daily, weekly, classic, archive and custom — all generated offline.
import type { ActiveChallenge } from '../../engine/types.js';
import { GOALS, dailyChallenge, weeklyChallenge, CLASSIC_CHALLENGES, goalIdFor } from '../../content/challenges.js';
import { h, btn, svg, ti } from '../dom.js';
import { I } from '../icons.js';
import { app, modal } from '../app.js';
import { newLifeDialog } from './meta.js';

function doneMap(): Record<string, number> { return app.settings.challengesDone ?? {}; }

function challengeCard(c: ActiveChallenge, kind: string, colour: string, active = false): HTMLElement {
  const done = doneMap()[c.id];
  const live = active ? app.s?.challenge : undefined;
  const got = live ? live.done.length : 0;
  return h('div', { class: `quest chal-card ${done || live?.completed ? 'done' : ''}`, style: `--c:${colour}` },
    h('div', { class: 'q-head' }, ti(I.target, colour), h('div', { style: 'flex:1;min-width:0' }, h('div', { class: 'q-kind' }, kind), h('h3', null, c.title)), done ? h('span', { class: 'chip good' }, svg(I.check), 'Done') : null),
    c.goals.map((g) => { const ok = live ? live.done.includes(goalIdFor(g)) : false; return h('div', { class: `goal ${ok ? 'done' : ''}` }, svg(ok ? I.check : I.star), h('span', null, g.text)); }),
    active ? (live?.completed ? h('p', { class: 'pos' }, `Challenge complete in ${live.completed}!`) : [h('div', { class: 'progress-line', style: 'margin:4px 0' }, h('div', { style: `width:${(got / Math.max(1, c.goals.length)) * 100}%` })), h('p', { class: 'muted small' }, 'Goals are checked every year and after every action. Progress carries over to your heirs.')])
      : btn('Start a life with this challenge', () => { document.querySelectorAll('.modal-wrap').forEach((w) => w.remove()); newLifeDialog(structuredClone(c)); }, { cls: 'small primary', icon: svg(I.play) }));
}

export function challengesBody(): HTMLElement {
  const today = new Date();
  const archive: ActiveChallenge[] = [];
  for (let i = 1; i <= 30; i++) archive.push(dailyChallenge(new Date(today.getTime() - i * 864e5)));
  const weeks: ActiveChallenge[] = [];
  for (let i = 1; i <= 8; i++) weeks.push(weeklyChallenge(new Date(today.getTime() - i * 7 * 864e5)));
  const active = app.s?.challenge;
  const completed = Object.keys(doneMap()).length;
  return h('div', { class: 'stack' },
    h('div', { class: 'row' }, h('span', { class: 'chip gold' }, svg(I.trophy), `${completed} challenge${completed === 1 ? '' : 's'} completed`)),
    active ? challengeCard(active, 'Your active challenge', 'var(--coral)', true) : null,
    h('div', { class: 'grid2' }, challengeCard(dailyChallenge(today), 'Daily challenge', 'var(--sky-d)'), challengeCard(weeklyChallenge(today), 'Weekly challenge', 'var(--violet-d)')),
    h('details', { class: 'panel collapsible' }, h('summary', { class: 'panel-head', style: 'cursor:pointer;list-style:none' }, ti(I.medal, 'var(--sun-d)'), h('h3', null, 'Classic challenges'), h('span', { class: 'chip' }, String(CLASSIC_CHALLENGES.length)), svg(I.down)), h('div', { class: 'grid2' }, CLASSIC_CHALLENGES.map((c) => challengeCard(c, 'Classic', 'var(--sun-d)')))),
    h('details', { class: 'panel collapsible' }, h('summary', { class: 'panel-head', style: 'cursor:pointer;list-style:none' }, ti(I.calendar, 'var(--slate-d)'), h('h3', null, 'Archive'), h('span', { class: 'muted' }, 'past challenges never expire'), svg(I.down)), h('div', { class: 'grid2' }, [...weeks.map((c) => challengeCard(c, 'Past weekly', 'var(--violet-d)')), ...archive.map((c) => challengeCard(c, 'Past daily', 'var(--sky-d)'))])),
    h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.gear, 'var(--teal-d)'), h('h3', null, 'Build your own challenge')), h('p', { class: 'muted' }, 'Pick up to four goals and start a life with them.'), btn('Create a custom challenge', customBuilder, { icon: svg(I.plus), cls: 'primary' })));
}

export function challengesScreen(): HTMLElement {
  return h('div', { class: 'screen' }, challengesBody());
}

export function challengesDialog(): void {
  modal({ title: 'Challenges', icon: I.target, iconColour: '#D94E8F', wide: true, body: challengesBody(), actions: [{ label: 'Close' }] });
}

function customBuilder(): void {
  const picks: { key: string; arg: number }[] = [];
  const list = h('div', { class: 'list' }, GOALS.map((g) => {
    const sel = h('select', { 'aria-label': 'Goal level' }, g.args.slice(0, 40).map((a) => h('option', { value: String(a) }, g.text(a)))) as HTMLSelectElement;
    const chk = h('input', { type: 'checkbox', 'aria-label': g.text(g.args[0]!) }) as HTMLInputElement;
    chk.onchange = () => { const i = picks.findIndex((x) => x.key === g.key); if (chk.checked) { if (picks.length >= 4) { chk.checked = false; return; } picks.push({ key: g.key, arg: Number(sel.value) }); } else if (i >= 0) picks.splice(i, 1); };
    sel.onchange = () => { const x = picks.find((y) => y.key === g.key); if (x) x.arg = Number(sel.value); };
    return h('label', { class: 'goal' }, chk, sel);
  }));
  modal({ title: 'Custom challenge', icon: I.target, iconColour: 'var(--teal-d)', wide: true, body: list, actions: [{ label: 'Cancel' }, { label: 'Start a life with these goals', cls: 'primary', onClick: () => {
    if (!picks.length) return;
    const c: ActiveChallenge = { id: 'custom-' + Date.now().toString(36), title: 'Custom challenge', goals: picks.map((x) => ({ key: x.key, arg: x.arg, text: GOALS.find((g) => g.key === x.key)!.text(x.arg) })), done: [], started: 0 };
    newLifeDialog(c);
  } }] });
}
