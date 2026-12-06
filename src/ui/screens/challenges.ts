// Challenges: daily, weekly, classic, archive and custom — all generated offline.
import type { ActiveChallenge } from '../../engine/types.js';
import { GOALS, dailyChallenge, weeklyChallenge, CLASSIC_CHALLENGES, goalIdFor } from '../../content/challenges.js';
import { h, btn, svg } from '../dom.js';
import { I } from '../icons.js';
import { app, modal } from '../app.js';
import { newLifeDialog } from './meta.js';

function doneMap(): Record<string, number> {
  return (app.settings as unknown as { challengesDone?: Record<string, number> }).challengesDone ?? {};
}

function challengeCard(c: ActiveChallenge, active = false): HTMLElement {
  const done = doneMap()[c.id];
  const live = active ? app.s?.challenge : undefined;
  return h('div', { class: `card chal-card ${done || live?.completed ? 'done' : ''}` },
    h('h3', null, svg(I.target), c.title),
    done ? h('p', { class: 'pos small' }, `Completed ${new Date(done).toLocaleDateString('en-GB')}`) : null,
    c.goals.map((g) => { const ok = live ? live.done.includes(goalIdFor(g)) : false; return h('div', { class: `goal ${ok ? 'done' : ''}` }, svg(ok ? I.check : I.star), h('span', null, g.text)); }),
    active ? (live?.completed ? h('p', { class: 'pos' }, `Challenge complete in ${live.completed}!`) : h('p', { class: 'muted small' }, 'Goals are checked automatically every year and after every action. Progress carries over to your heirs.'))
      : btn('Start a new life with this challenge', () => { document.querySelectorAll('.modal-wrap').forEach((w) => w.remove()); newLifeDialog(structuredClone(c)); }, { cls: 'small primary' }));
}

export function challengesBody(): HTMLElement {
  const today = new Date();
  const archive: ActiveChallenge[] = [];
  for (let i = 1; i <= 30; i++) archive.push(dailyChallenge(new Date(today.getTime() - i * 864e5)));
  const weeks: ActiveChallenge[] = [];
  for (let i = 1; i <= 8; i++) weeks.push(weeklyChallenge(new Date(today.getTime() - i * 7 * 864e5)));
  const active = app.s?.challenge;
  return h('div', { class: 'stack' },
    active ? [h('h3', null, 'Your active challenge'), challengeCard(active, true)] : null,
    h('div', { class: 'grid2' }, challengeCard(dailyChallenge(today)), challengeCard(weeklyChallenge(today))),
    h('details', { class: 'card collapsible' }, h('summary', null, h('h3', null, 'Classic challenges'), h('span', { class: 'muted' }, `${CLASSIC_CHALLENGES.length}`)), h('div', { class: 'grid2' }, CLASSIC_CHALLENGES.map((c) => challengeCard(c)))),
    h('details', { class: 'card collapsible' }, h('summary', null, h('h3', null, 'Archive'), h('span', { class: 'muted' }, 'past challenges never expire')), h('div', { class: 'grid2' }, [...weeks, ...archive].map((c) => challengeCard(c)))),
    h('div', { class: 'card' }, h('h3', null, 'Build your own challenge'), h('p', { class: 'muted' }, 'Pick up to four goals.'), btn('Create a custom challenge', customBuilder, { icon: svg(I.plus) })));
}

export function challengesScreen(): HTMLElement {
  return h('div', { class: 'screen' }, h('h1', null, 'Challenges'), challengesBody());
}

export function challengesDialog(): void {
  modal({ title: 'Challenges', wide: true, body: challengesBody(), actions: [{ label: 'Close' }] });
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
  modal({ title: 'Custom challenge', wide: true, body: list, actions: [{ label: 'Cancel' }, { label: 'Start a life with these goals', cls: 'primary', onClick: () => {
    if (!picks.length) return;
    const c: ActiveChallenge = { id: 'custom-' + Date.now().toString(36), title: 'Custom challenge', goals: picks.map((x) => ({ key: x.key, arg: x.arg, text: GOALS.find((g) => g.key === x.key)!.text(x.arg) })), done: [], started: 0 };
    newLifeDialog(c);
  } }] });
}
