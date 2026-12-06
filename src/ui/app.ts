// Application core: state, settings, modals, toasts, saving and the main actions.
import type { GameState, Outcome, Person, Stats, Ext } from '../engine/types.js';
import { player, ageOf, fullName, netWorth, money } from '../engine/core.js';
import { advanceYear, canAdvance, checkAchievements, SAVE_VERSION } from '../engine/sim.js';
import { resolveEvent } from '../engine/events.js';
import { ACH_BY_ID } from '../content/achievements.js';
import { checkChallenge } from '../content/challenges.js';
import { h, clear, btn, svg, debounce } from './dom.js';
import { I } from './icons.js';
import { audio, type Sfx, type Volumes } from './audio.js';
import { storage, type SaveFile } from './storage.js';

export interface Settings {
  theme: 'light' | 'dark' | 'oled' | 'contrast';
  accent: string;
  fontScale: number;
  reducedMotion: boolean;
  compact: boolean;
  volumes: Volumes;
  autosave: boolean;
  showBreakdown: boolean;
  confirmRisky: boolean;
  challengesDone: Record<string, number>;
  mods: Record<string, boolean>;
  safeMode: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  theme: 'light', accent: '#e8a33d', fontScale: 1, reducedMotion: false, compact: false,
  volumes: { master: 0.7, ui: 0.45, events: 0.8, minigame: 0.7, music: 0 }, autosave: true, showBreakdown: true, confirmRisky: true,
  challengesDone: {}, mods: {}, safeMode: false,
};

export const app = {
  s: null as GameState | null,
  slot: '',
  saveName: '',
  settings: { ...DEFAULT_SETTINGS } as Settings,
  screen: 'life',
  tab: {} as Record<string, string>,
  query: {} as Record<string, string>,
  profileId: '' as string,
  lastDiff: {} as Record<string, number>,
  dirty: false,
  busy: false,
  render: () => {},
  modReports: [] as import('../engine/mods.js').ModReport[],
  activeMods: [] as string[],
};

export function S(): GameState {
  if (!app.s) throw new Error('No game loaded');
  return app.s;
}
export function P(): Person {
  return player(S());
}

// ------------------------------------------------------------ settings
export function applySettings(): void {
  const st = app.settings;
  const root = document.documentElement;
  root.dataset.theme = st.theme;
  root.style.setProperty('--accent', st.accent);
  root.style.setProperty('--font-scale', String(st.fontScale));
  root.classList.toggle('reduced-motion', st.reducedMotion || matchMedia('(prefers-reduced-motion: reduce)').matches && st.reducedMotion !== false && false);
  root.classList.toggle('compact', st.compact);
  audio.setVolumes(st.volumes);
}
export const persistSettings = debounce(() => { void storage.setSettings(app.settings); }, 400);

export function sfx(name: Sfx): void { audio.play(name); }

// ------------------------------------------------------------ modals & toasts
interface ModalAction { label: string; onClick?: () => void; cls?: string; locked?: string; keepOpen?: boolean }
interface ModalOpts { title?: string; body?: Node | string; actions?: ModalAction[]; dismissible?: boolean; wide?: boolean; tone?: string; icon?: string; onClose?: () => void; cls?: string }

const modalStack: { el: HTMLElement; opts: ModalOpts; prevFocus: Element | null }[] = [];

export function modal(opts: ModalOpts): () => void {
  const layer = document.getElementById('modal-layer')!;
  const close = () => {
    const i = modalStack.findIndex((m) => m.el === wrap);
    if (i < 0) return;
    const [m] = modalStack.splice(i, 1);
    wrap.classList.add('closing');
    setTimeout(() => wrap.remove(), app.settings.reducedMotion ? 0 : 160);
    (m!.prevFocus as HTMLElement | null)?.focus?.();
    opts.onClose?.();
  };
  const actions = (opts.actions ?? [{ label: 'OK', cls: 'primary' }]).map((a, i) =>
    btn(a.label, () => { sfx(a.cls?.includes('primary') ? 'confirm' : 'click'); if (!a.keepOpen) close(); a.onClick?.(); }, { cls: a.cls ?? '', disabled: a.locked ?? false, kbd: (opts.actions?.length ?? 1) > 1 ? String(i + 1) : undefined }));
  const box = h('div', { class: `modal ${opts.wide ? 'wide' : ''} ${opts.tone ? 'tone-' + opts.tone : ''} ${opts.cls ?? ''}`, role: 'dialog', 'aria-modal': 'true', 'aria-label': opts.title ?? 'Dialog' },
    opts.title ? h('div', { class: 'modal-head' }, opts.icon ? svg(opts.icon) : null, h('h2', null, opts.title), opts.dismissible !== false ? h('button', { class: 'icon-btn close', 'aria-label': 'Close', onclick: () => { sfx('cancel'); close(); } }, svg(I.close)) : null) : null,
    h('div', { class: 'modal-body' }, typeof opts.body === 'string' ? h('p', null, opts.body) : opts.body ?? null),
    actions.length ? h('div', { class: 'modal-actions' }, actions) : null);
  const wrap = h('div', { class: 'modal-wrap' }, box);
  wrap.addEventListener('mousedown', (e) => { if (e.target === wrap && opts.dismissible !== false) close(); });
  layer.appendChild(wrap);
  modalStack.push({ el: wrap, opts, prevFocus: document.activeElement });
  requestAnimationFrame(() => (box.querySelector('.modal-actions .btn:not(.locked)') as HTMLElement | null ?? box.querySelector('button') as HTMLElement | null)?.focus());
  return close;
}

export function topModal(): { el: HTMLElement; opts: ModalOpts } | undefined { return modalStack[modalStack.length - 1]; }
export function closeTopModal(): void {
  const m = topModal();
  if (m && m.opts.dismissible !== false) (m.el.querySelector('.close') as HTMLElement | null)?.click();
}
export function anyModal(): boolean { return modalStack.length > 0; }

export function toast(text: string, tone: 'good' | 'bad' | 'neutral' | 'ach' = 'neutral', icon?: string): void {
  const layer = document.getElementById('toast-layer')!;
  const t = h('div', { class: `toast ${tone}`, role: 'status' }, icon ? svg(icon) : null, h('span', null, text));
  layer.appendChild(t);
  setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 300); }, tone === 'ach' ? 4200 : 2600);
}

// ------------------------------------------------------------ saving
export function saveMeta(s: GameState) {
  const p = player(s);
  return { slot: app.slot, name: app.saveName || `${fullName(p)}`, player: fullName(p), age: ageOf(s, p), year: s.year, generation: s.generation, savedAt: Date.now(), version: SAVE_VERSION, alive: p.alive };
}

export async function saveNow(silent = false): Promise<void> {
  if (!app.s || !app.slot) return;
  try {
    const file: SaveFile = { meta: saveMeta(app.s), state: app.s };
    await storage.save(file);
    app.dirty = false;
    if (!silent) toast('Game saved', 'good', I.save);
  } catch (e) {
    toast('Could not save: ' + (e as Error).message, 'bad');
  }
}
const autosave = debounce(() => { if (app.settings.autosave) void saveNow(true); }, 1200);

// ------------------------------------------------------------ mutations
type Snap = { stats: Stats; ext: Ext; cash: number; worth: number };
function snap(): Snap { const p = P(); return { stats: { ...p.stats }, ext: { ...p.ext }, cash: p.cash, worth: netWorth(S(), p) }; }

function diffToasts(a: Snap, b: Snap): void {
  app.lastDiff = {};
  for (const k of Object.keys(b.stats) as (keyof Stats)[]) if (b.stats[k] !== a.stats[k]) app.lastDiff[k] = b.stats[k] - a.stats[k];
  for (const k of Object.keys(b.ext) as (keyof Ext)[]) if (b.ext[k] !== a.ext[k]) app.lastDiff[k] = b.ext[k] - a.ext[k];
  const dc = b.cash - a.cash;
  if (dc !== 0) { app.lastDiff.cash = dc; sfx(dc > 0 ? 'money' : 'spend'); }
}

function announceChallenge(): void {
  const s = app.s;
  if (!s || !s.challenge || s.sandboxUsed) return;
  const wasDone = !!s.challenge.completed;
  const goals = checkChallenge(s, player(s));
  goals.forEach((g, i) => setTimeout(() => { sfx('good'); toast(`Challenge goal complete: ${g}`, 'ach', I.target); }, 300 + i * 600));
  if (!wasDone && s.challenge.completed) {
    app.settings.challengesDone = { ...app.settings.challengesDone, [s.challenge.id]: Date.now() };
    persistSettings();
    setTimeout(() => { sfx('achievement'); modal({ title: 'Challenge complete!', icon: I.target, tone: 'big', body: `You completed "${s.challenge!.title}".` }); }, 900);
  }
}

function announceAchievements(ids: string[]): void {
  announceChallenge();
  ids.forEach((id, i) => setTimeout(() => {
    const a = ACH_BY_ID[id];
    if (!a) return;
    sfx('achievement');
    toast(`Achievement unlocked: ${a.name}`, 'ach', I.trophy);
  }, 400 + i * 700));
}

/** Run an engine mutation with feedback, achievements, autosave and re-render. */
export function act(fn: () => Outcome | string | void, opts: { title?: string; quiet?: boolean; icon?: string } = {}): Outcome | undefined {
  if (!app.s) return undefined;
  const before = snap();
  let out: Outcome | string | void;
  try {
    out = fn();
  } catch (e) {
    console.error(e);
    sfx('error');
    modal({ title: 'Something went wrong', body: `That action failed safely and nothing was changed beyond this point. Details: ${(e as Error).message}` });
    return undefined;
  }
  const after = snap();
  diffToasts(before, after);
  announceAchievements(checkAchievements(S()));
  app.dirty = true;
  autosave();
  app.render();
  const o: Outcome | undefined = typeof out === 'string' ? { text: out, tone: 'neutral' } : out ?? undefined;
  if (o && !opts.quiet && o.text) {
    sfx(o.tone === 'big' ? 'big' : o.tone === 'good' ? 'good' : o.tone === 'bad' ? 'bad' : 'neutral');
    modal({ title: opts.title ?? '', body: resultBody(o.text), tone: o.tone, ...(opts.icon ? { icon: opts.icon } : {}), actions: [{ label: 'OK', cls: 'primary' }] });
  }
  return o;
}

export function resultBody(text: string): HTMLElement {
  const changes = Object.entries(app.lastDiff).filter(([, v]) => v !== 0);
  return h('div', null, h('p', { class: 'result-text' }, text),
    changes.length && app.settings.showBreakdown ? h('div', { class: 'deltas' }, changes.map(([k, v]) => h('span', { class: `delta ${v > 0 === (k !== 'stress') ? 'up' : 'down'}` }, k === 'cash' ? `${v > 0 ? '+' : '−'}${money(S(), Math.abs(v))}` : `${labelOf(k)} ${v > 0 ? '+' : '−'}${Math.abs(v)}`))) : null);
}
export function labelOf(k: string): string {
  return ({ happiness: 'Happiness', health: 'Health', smarts: 'Smarts', looks: 'Looks', fitness: 'Fitness', stress: 'Stress', fame: 'Fame', karma: 'Karma', discipline: 'Discipline', confidence: 'Confidence' } as Record<string, string>)[k] ?? k;
}

// ------------------------------------------------------------ time
export function ageUp(): void {
  if (!app.s || app.busy) return;
  const why = canAdvance(S());
  if (why) { if (S().pending.length) showPending(); else sfx('error'); return; }
  const before = snap();
  try { advanceYear(S()); } catch (e) { console.error(e); modal({ title: 'Simulation error', body: (e as Error).message }); return; }
  const after = snap();
  diffToasts(before, after);
  sfx('age');
  announceAchievements(checkAchievements(S()));
  app.screen = 'life';
  app.dirty = true;
  autosave();
  app.render();
  document.querySelector('.journal')?.classList.add('flash');
  if (!P().alive) { setTimeout(() => app.render(), 50); return; }
  if (S().pending.length) setTimeout(showPending, app.settings.reducedMotion ? 0 : 350);
}

export function skipAhead(years: number): void {
  if (!app.s) return;
  let n = 0;
  const step = () => {
    if (!app.s || !P().alive || S().pending.length || n >= years) { app.busy = false; app.render(); if (S().pending.length) showPending(); return; }
    app.busy = false;
    ageUp();
    app.busy = true;
    n++;
    setTimeout(step, app.settings.reducedMotion ? 0 : 120);
  };
  app.busy = true;
  step();
}

export function showPending(): void {
  const s = S();
  const ev = s.pending[0];
  if (!ev || anyModal()) return;
  sfx('notify');
  modal({
    title: ev.title, body: h('p', { class: 'event-text' }, ev.text), dismissible: false, cls: 'event',
    actions: ev.choices.map((c, i) => ({
      label: c.label, ...(c.locked ? { locked: c.locked } : {}),
      onClick: () => {
        const before = snap();
        const r = resolveEvent(s, ev.uid, i);
        diffToasts(before, snap());
        announceAchievements(checkAchievements(s));
        app.dirty = true; autosave(); app.render();
        if (r) {
          sfx('neutral');
          modal({ title: r.title, body: resultBody(r.text), actions: [{ label: 'Continue', cls: 'primary', onClick: () => setTimeout(showPending, 60) }], dismissible: false });
        } else setTimeout(showPending, 60);
      },
    })),
  });
}

export function go(screen: string, tab?: string): void {
  app.screen = screen;
  if (tab) app.tab[screen] = tab;
  sfx('click');
  app.render();
  (document.getElementById('main') as HTMLElement | null)?.focus({ preventScroll: true });
}

export function confirmRisky(text: string, run: () => void): void {
  if (!app.settings.confirmRisky) { run(); return; }
  modal({ title: 'Are you sure?', body: text, actions: [{ label: 'Cancel' }, { label: 'Yes, do it', cls: 'primary danger', onClick: run }] });
}

export { clear };
