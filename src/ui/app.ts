import { emojiOf, phoneUI } from './emoji.js';
// Application core: state, settings, modals, toasts, saving and the main actions.
import type { GameState, Outcome, Person, Stats, Ext } from '../engine/types.js';
import { player, ageOf, fullName, netWorth, money } from '../engine/core.js';
import { advanceYear, canAdvance, checkAchievements, SAVE_VERSION } from '../engine/sim.js';
import { resolveEvent } from '../engine/events.js';
import { ACH_BY_ID } from '../content/achievements.js';
import { checkChallenge } from '../content/challenges.js';
import { h, clear, btn, svg, ti, art, debounce } from './dom.js';
import { I, STAT_ICON } from './icons.js';
import { audio, type Sfx, type Volumes } from './audio.js';
import { storage, type SaveFile } from './storage.js';
import { eventArt, medalSvg } from './art.js';
import { eventTheme, classifyLine, MILESTONE_BIRTHDAYS } from './classify.js';
import { rarityOf, rarityHex, rarityPct, RARITY_NAME, ACH_ICON } from './rarity.js';
import { banner, celebrate, confettiFrom, haptic, pressFx } from './fx.js';
import type { ContentPrefs } from '../engine/content.js';

export type Theme = 'pine' | 'day' | 'oled' | 'contrast';
export interface Settings {
  theme: Theme;
  accent: string;
  fontScale: number;
  reducedMotion: boolean;
  compact: boolean;
  volumes: Volumes;
  autosave: boolean;
  showBreakdown: boolean;
  confirmRisky: boolean;
  haptics: boolean;
  challengesDone: Record<string, number>;
  mods: Record<string, boolean>;
  safeMode: boolean;
  /** 'phone' = the phone-style interface (default since 0.5); 'dashboard' = the 0.3 layout */
  ui: 'phone' | 'dashboard';
  uiVersion: number;
  /** Content settings that new lives start with (src/engine/content.ts). Unset: everything on. */
  content?: ContentPrefs;
}

export const ACCENTS: [string, string, string][] = [ // name, colour, deep colour
  ['Coral', '#FF6B4A', '#C9452A'], ['Sunset', '#FF8F3D', '#C9611A'], ['Rose', '#F25C9A', '#B8326B'], ['Mint', '#22C38A', '#138A5F'], ['Sky', '#2FA8EE', '#1A74AB'], ['Violet', '#8C6CF5', '#5D41C2'],
];

export const DEFAULT_SETTINGS: Settings = {
  theme: 'day', accent: '#FF6B4A', fontScale: 1, reducedMotion: false, compact: false,
  volumes: { master: 0.7, ui: 0.45, events: 0.8, minigame: 0.7, music: 0 }, autosave: true, showBreakdown: true, confirmRisky: true, haptics: true,
  challengesDone: {}, mods: {}, safeMode: false, ui: 'phone', uiVersion: 5,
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
  tmKey: '',
  busy: false,
  quick: false,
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
/** Bring settings saved by older versions up to date. */
export function migrateSettings(x: Partial<Omit<Settings, 'theme'>> & { theme?: string; accent?: string }): Settings {
  const st = { ...DEFAULT_SETTINGS, ...x, volumes: { ...DEFAULT_SETTINGS.volumes, ...(x.volumes ?? {}) } } as Settings;
  // 'light' and 'dark' from 0.2.x both become the new default game theme
  if (!['pine', 'day', 'oled', 'contrast'].includes(st.theme)) st.theme = 'pine';
  if (!ACCENTS.some((a) => a[1] === st.accent)) st.accent = DEFAULT_SETTINGS.accent;
  // 0.5 introduced the phone-style interface; everyone moves to it once (it can be switched back in Settings)
  if ((x.uiVersion ?? 0) < 5) { st.ui = 'phone'; st.theme = 'day'; st.uiVersion = 5; }
  if (st.ui !== 'phone' && st.ui !== 'dashboard') st.ui = 'phone';
  return st;
}

export function applySettings(): void {
  const st = app.settings;
  const root = document.documentElement;
  root.dataset.theme = st.theme;
  const acc = ACCENTS.find((a) => a[1] === st.accent) ?? ACCENTS[0]!;
  root.style.setProperty('--coral', acc[1]);
  root.style.setProperty('--coral-d', acc[2]);
  root.style.setProperty('--font-scale', String(st.fontScale));
  root.classList.toggle('reduced-motion', st.reducedMotion);
  root.classList.toggle('compact', st.compact);
  root.classList.toggle('ui-phone', st.ui === 'phone');
  audio.setVolumes(st.volumes);
}
export const persistSettings = debounce(() => { void storage.setSettings(app.settings); }, 400);

export function sfx(name: Sfx): void { audio.play(name); }
export function buzz(p: number | number[]): void { if (app.settings.haptics) haptic(p); }

// ------------------------------------------------------------ modals
interface ModalAction { label: string; onClick?: () => void; cls?: string; locked?: string; keepOpen?: boolean }
export interface ModalHero { art: string; c: string; tag?: string; tagIcon?: string; corner?: string; small?: boolean }
interface ModalOpts { title?: string; body?: Node | string; actions?: ModalAction[]; dismissible?: boolean; wide?: boolean; tone?: string; icon?: string; iconColour?: string; onClose?: () => void; cls?: string; hero?: ModalHero; emoji?: string }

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
  const many = (opts.actions?.length ?? 1) > 1;
  const actions = (opts.actions ?? [{ label: 'OK', cls: 'primary' }]).map((a, i) =>
    btn(a.label, () => { sfx(a.cls?.includes('primary') ? 'confirm' : 'click'); if (!a.keepOpen) close(); a.onClick?.(); }, { cls: a.cls ?? '', disabled: a.locked ?? false, kbd: many ? String(i + 1) : undefined }));
  const toneCol = opts.tone === 'good' ? 'var(--mint-d)' : opts.tone === 'bad' ? 'var(--tomato-d)' : opts.tone === 'big' ? 'var(--sun-d)' : 'var(--sky-d)';
  const emo = opts.emoji ?? (phoneUI() ? (emojiOf(opts.hero?.tagIcon ?? '') ?? emojiOf(opts.icon ?? '') ?? (opts.tone === 'good' ? '😊' : opts.tone === 'bad' ? '😟' : opts.tone === 'big' ? '🎉' : undefined)) : undefined);
  const hero = emo ? h('div', { class: 'ph-emo', 'aria-hidden': 'true' }, emo) : opts.hero ? h('div', { class: opts.hero.small ? 'res-hero' : 'ev-hero', style: `--c:${opts.hero.c}` },
    art(opts.hero.art, 'round'),
    opts.hero.tag ? h('span', { class: 'ev-tag' }, opts.hero.tagIcon ? svg(opts.hero.tagIcon) : null, opts.hero.tag) : null,
    opts.hero.corner ? h('span', { class: 'ev-age' }, opts.hero.corner) : null) : null;
  const box = h('div', { class: `modal ${opts.wide ? 'wide' : ''} ${opts.tone ? 'tone-' + opts.tone : ''} ${opts.cls ?? ''}`, role: 'dialog', 'aria-modal': 'true', 'aria-label': opts.title ?? 'Dialog' },
    hero,
    opts.title || opts.dismissible !== false ? h('div', { class: 'modal-head' }, opts.title && opts.icon ? ti(opts.icon, opts.iconColour ?? toneCol) : null, h('h2', null, opts.title ?? ''), opts.dismissible !== false ? h('button', { class: 'icon-btn close', 'aria-label': 'Close', onclick: () => { sfx('cancel'); close(); } }, svg(I.close)) : null) : null,
    h('div', { class: 'modal-body' }, typeof opts.body === 'string' ? h('p', null, opts.body) : opts.body ?? null),
    actions.length ? h('div', { class: 'modal-actions' }, actions) : null);
  const wrap = h('div', { class: 'modal-wrap' }, box);
  wrap.addEventListener('mousedown', (e) => { if (e.target === wrap && opts.dismissible !== false) close(); });
  layer.appendChild(wrap);
  modalStack.push({ el: wrap, opts, prevFocus: document.activeElement });
  requestAnimationFrame(() => (box.querySelector('.modal-actions .btn:not(.locked)') as HTMLElement | null ?? box.querySelector('button') as HTMLElement | null)?.focus({ preventScroll: true }));
  return close;
}

export function topModal(): { el: HTMLElement; opts: ModalOpts } | undefined { return modalStack[modalStack.length - 1]; }
export function closeTopModal(): void {
  const m = topModal();
  if (m && m.opts.dismissible !== false) (m.el.querySelector('.close') as HTMLElement | null)?.click();
}
export function anyModal(): boolean { return modalStack.length > 0; }

// ------------------------------------------------------------ toasts (max three on screen, the rest queue)
const toastQueue: { el: HTMLElement; ms: number }[] = [];
function pumpToasts(): void {
  const layer = document.getElementById('toast-layer');
  if (!layer) return;
  while (layer.children.length < 3 && toastQueue.length) {
    const { el, ms } = toastQueue.shift()!;
    layer.appendChild(el);
    const done = () => { if (!el.isConnected) return; el.classList.add('out'); setTimeout(() => { el.remove(); pumpToasts(); }, 220); };
    el.addEventListener('click', done);
    setTimeout(done, ms);
  }
}
function pushToast(el: HTMLElement, ms: number): void { toastQueue.push({ el, ms }); pumpToasts(); }

export function toast(text: string, tone: 'good' | 'bad' | 'neutral' | 'ach' = 'neutral', icon?: string): void {
  const col = tone === 'good' ? 'var(--mint-d)' : tone === 'bad' ? 'var(--tomato-d)' : tone === 'ach' ? 'var(--sun-d)' : 'var(--sky-d)';
  pushToast(h('div', { class: `toast ${tone === 'ach' ? 'achv' : tone}`, role: 'status' }, ti(icon ?? (tone === 'good' ? I.check : tone === 'bad' ? I.warning : I.info), col), h('div', { class: 't-main' }, h('b', null, text))), tone === 'ach' ? 4200 : 2600);
}

function achievementToast(id: string): void {
  const a = ACH_BY_ID[id];
  if (!a) return;
  const r = rarityOf(id);
  const el = h('div', { class: 'toast achv', role: 'status', style: `--rc:${rarityHex(r)}` }, h('span', { class: 'medal', html: medalSvg(r, ACH_ICON[a.cat] ?? I.trophy, 46) }),
    h('div', { class: 't-main' }, h('small', null, `${RARITY_NAME[r]} achievement`), h('b', null, a.name)));
  el.addEventListener('click', () => { if (app.s) go('achievements'); });
  pushToast(el, 4200);
}

// ------------------------------------------------------------ saving
export function saveMeta(s: GameState) {
  const p = player(s);
  return { slot: app.slot, name: app.saveName || `${fullName(p)}`, player: fullName(p), age: ageOf(s, p), year: s.year, generation: s.generation, savedAt: Date.now(), version: SAVE_VERSION, alive: p.alive };
}

export async function saveNow(silent = false): Promise<void> {
  if (!app.s || !app.slot) return;
  try {
    const s = app.s;
    const file: SaveFile = { meta: saveMeta(s), state: { ...s, chrono: { ...s.chrono, snaps: [] } } };
    await storage.save(file);
    const tmKey = `${app.slot}:${s.chrono.seq}:${s.chrono.snaps.length}`;
    if (tmKey !== app.tmKey) { await storage.saveTimeline(app.slot, s.chrono); app.tmKey = tmKey; }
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

function diffs(a: Snap, b: Snap): void {
  app.lastDiff = {};
  for (const k of Object.keys(b.stats) as (keyof Stats)[]) if (b.stats[k] !== a.stats[k]) app.lastDiff[k] = b.stats[k] - a.stats[k];
  for (const k of Object.keys(b.ext) as (keyof Ext)[]) if (b.ext[k] !== a.ext[k]) app.lastDiff[k] = b.ext[k] - a.ext[k];
  const dc = b.cash - a.cash;
  if (dc !== 0) { app.lastDiff.cash = dc; if (!app.quick) sfx(dc > 0 ? 'money' : 'spend'); }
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
    setTimeout(() => { sfx('achievement'); celebrate(medalSvg('epic', I.target, 110), 'Challenge complete', s.challenge!.title, 'Every goal achieved. Legendary run!', '#F4C542'); }, 900);
  }
}

function announceAchievements(ids: string[]): void {
  announceChallenge();
  let celebrated = false;
  ids.forEach((id, i) => setTimeout(() => {
    const a = ACH_BY_ID[id];
    if (!a) return;
    sfx('achievement');
    const r = rarityOf(id);
    if (!celebrated && (r === 'epic' || r === 'legendary') && !app.quick) {
      celebrated = true;
      buzz([20, 40, 20]);
      const pct = rarityPct(id);
      celebrate(medalSvg(r, ACH_ICON[a.cat] ?? I.trophy, 110), `${RARITY_NAME[r]} achievement`, a.name, `${a.desc}${pct < 100 ? ` · earned in ${pct < 1 ? 'under 1' : pct}% of lives` : ''}`, rarityHex(r));
    } else achievementToast(id);
  }, 420 + i * 650));
}

export interface Theme4 { c: string; icon: string; art: string; tag: string }
/** Pick the hero art and colour for a result: milestones first, then the text's own category, then the caller's theme. */
function heroFor(title: string, text: string, tone: string, theme?: Theme4): ModalHero {
  const line = classifyLine(text);
  const t = eventTheme(title, text);
  const own = !!line.ms || line.cat !== 'life' || !theme;
  const c = tone === 'good' ? 'var(--mint-d)' : tone === 'bad' ? 'var(--tomato-d)' : tone === 'big' ? 'var(--sun-d)' : own ? t.c : theme!.c;
  return own
    ? { art: eventArt(line.ms?.art ?? t.art), c, small: true, tag: line.ms?.tag ?? t.tag, tagIcon: t.icon }
    : { art: theme!.art, c, small: true, tag: theme!.tag, tagIcon: theme!.icon };
}

/** Run an engine mutation with feedback, achievements, autosave and re-render. */
export function act(fn: () => Outcome | string | void, opts: { title?: string; quiet?: boolean; icon?: string; theme?: Theme4 } = {}): Outcome | undefined {
  if (!app.s) return undefined;
  const before = snap();
  let out: Outcome | string | void;
  try {
    out = fn();
  } catch (e) {
    console.error(e);
    sfx('error');
    modal({ title: 'Something went wrong', icon: I.warning, tone: 'bad', body: `That action failed safely and nothing was changed beyond this point. Details: ${(e as Error).message}` });
    return undefined;
  }
  diffs(before, snap());
  const changes = { ...app.lastDiff };
  announceAchievements(checkAchievements(S()));
  app.dirty = true;
  autosave();
  app.render();
  const o: Outcome | undefined = typeof out === 'string' ? { text: out, tone: 'neutral' } : out ?? undefined;
  if (o && !opts.quiet && o.text) {
    sfx(o.tone === 'big' ? 'big' : o.tone === 'good' ? 'good' : o.tone === 'bad' ? 'bad' : 'neutral');
    if (o.tone === 'big') buzz([15, 30, 15]);
    const title = opts.title ?? (o.tone === 'big' ? 'Big moment!' : o.tone === 'good' ? 'Nice one' : o.tone === 'bad' ? 'Not great…' : 'Here’s what happened');
    modal({ title, body: resultBody(o.text, changes), tone: o.tone, cls: 'result', hero: heroFor(title, o.text, o.tone, opts.theme), actions: [{ label: 'Continue', cls: 'primary' }] });
  }
  return o;
}

export function resultBody(text: string, diff: Record<string, number> = app.lastDiff): HTMLElement {
  const changes = Object.entries(diff).filter(([, v]) => v !== 0);
  return h('div', null, h('p', { class: 'result-text' }, text),
    changes.length && app.settings.showBreakdown ? h('div', { class: 'deltas' }, changes.map(([k, v]) => {
      const good = v > 0 === (k !== 'stress');
      return h('span', { class: `delta ${good ? 'up' : 'down'}` }, ti(STAT_ICON[k] ?? I.spark, good ? 'var(--mint-d)' : 'var(--tomato-d)'), k === 'cash' ? `${v > 0 ? '+' : '−'}${money(S(), Math.abs(v))}` : `${labelOf(k)} ${v > 0 ? '+' : '−'}${Math.abs(v)}`);
    })) : null);
}
export function labelOf(k: string): string {
  return ({ happiness: 'Happiness', health: 'Health', smarts: 'Smarts', looks: 'Looks', fitness: 'Fitness', stress: 'Stress', fame: 'Fame', karma: 'Karma', discipline: 'Discipline', confidence: 'Confidence', cash: 'Cash' } as Record<string, string>)[k] ?? k;
}

// ------------------------------------------------------------ time
export function ordinal(n: number): string {
  const v = n % 100;
  return n + (v >= 11 && v <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th');
}

const MS_SOUND: Record<string, Sfx> = { wedding: 'wedding', engaged: 'wedding', baby: 'birth', born: 'birth', graduate: 'graduate', job: 'promotion', promotion: 'promotion', lottery: 'win', money: 'money', death: 'death', royal: 'promotion', retire: 'good' };

export function ageUp(): void {
  if (!app.s || (app.busy && !app.quick)) return;
  const why = canAdvance(S());
  if (why) { if (S().pending.length) showPending(); else sfx('error'); return; }
  const before = snap();
  try { advanceYear(S()); } catch (e) { console.error(e); modal({ title: 'Simulation error', icon: I.warning, tone: 'bad', body: (e as Error).message }); return; }
  diffs(before, snap());
  for (const el of document.querySelectorAll('.age-btn, .age-fab')) pressFx(el);
  buzz(12);
  const s = S(), p = P();
  const age = ageOf(s, p);
  const year = s.journal[s.journal.length - 1];
  const ms = (year?.lines ?? []).map((l) => classifyLine(l.t, l.tone).ms).filter((m) => !!m);
  const sound: Sfx = ms.length ? (MS_SOUND[ms[0]!.art] ?? 'age') : 'age';
  sfx(app.quick && sound === 'age' ? 'tick' : sound);
  announceAchievements(checkAchievements(s));
  app.screen = 'life';
  app.dirty = true;
  autosave();
  app.render();
  if (p.alive && MILESTONE_BIRTHDAYS[age] && !app.quick) {
    setTimeout(() => { banner(`Happy ${ordinal(age)} birthday!`, MILESTONE_BIRTHDAYS[age]!); sfx('birthday'); buzz([10, 30, 10, 30]); confettiFrom(document.querySelector('.age-btn, .age-fab'), 46); }, 120);
  } else if (ms.some((m) => !m!.sad) && !app.quick) {
    setTimeout(() => confettiFrom(document.querySelector('.yr.fresh .ms:not(.sad) .art'), 24), 420);
  }
  if (!p.alive) { setTimeout(() => app.render(), 50); return; }
  const bday = p.alive && !!MILESTONE_BIRTHDAYS[age] && !app.quick;
  if (s.pending.length && !app.quick) setTimeout(showPending, app.settings.reducedMotion ? 0 : bday ? 1500 : 420);
}

export function skipAhead(years: number): void {
  if (!app.s || app.busy) return;
  let n = 0;
  const step = () => {
    if (!app.s || !P().alive || S().pending.length || n >= years) { app.busy = false; app.quick = false; app.render(); if (app.s && S().pending.length) showPending(); return; }
    app.quick = n < years - 1;
    ageUp();
    n++;
    setTimeout(step, app.settings.reducedMotion ? 0 : 140);
  };
  app.busy = true;
  step();
}

export function showPending(): void {
  const s = S();
  const ev = s.pending[0];
  if (!ev || anyModal()) return;
  sfx('notify');
  buzz(8);
  const t = eventTheme(ev.title, ev.text);
  modal({
    title: ev.title, body: h('p', { class: 'event-text' }, ev.text), dismissible: false, cls: 'event',
    hero: { art: eventArt(t.art), c: t.c, tag: t.tag, tagIcon: t.icon, corner: `Age ${ageOf(s, P())}` },
    actions: ev.choices.map((c, i) => ({
      label: c.label, ...(c.locked ? { locked: c.locked } : {}),
      onClick: () => {
        const before = snap();
        const r = resolveEvent(s, ev.uid, i);
        diffs(before, snap());
        const changes = { ...app.lastDiff };
        announceAchievements(checkAchievements(s));
        app.dirty = true; autosave(); app.render();
        if (r) {
          const tone = (r as { tone?: string }).tone ?? 'neutral';
          sfx(tone === 'good' ? 'good' : tone === 'bad' ? 'bad' : tone === 'big' ? 'big' : 'neutral');
          modal({ title: r.title, body: resultBody(r.text, changes), cls: 'result', tone, hero: heroFor(r.title, r.text, tone, { c: t.c, icon: t.icon, art: eventArt(t.art), tag: t.tag }), actions: [{ label: 'Continue', cls: 'primary', onClick: () => setTimeout(() => { if (!afterEventHook?.()) showPending(); }, 60) }], dismissible: false });
        } else setTimeout(showPending, 60);
      },
    })),
  });
}

/** Something to run after an event's result is closed (e.g. a trial that just started). Returns true if it took over. */
let afterEventHook: (() => boolean) | undefined;
export function setAfterEventHook(fn: () => boolean): void { afterEventHook = fn; }

export function go(screen: string, tab?: string): void {
  app.screen = screen;
  if (tab !== undefined) app.tab[screen] = tab;
  sfx('click');
  app.render();
  (document.getElementById('main') as HTMLElement | null)?.focus({ preventScroll: true });
}

export function confirmRisky(text: string, run: () => void): void {
  if (!app.settings.confirmRisky) { run(); return; }
  modal({ title: 'Are you sure?', icon: I.warning, iconColour: 'var(--tomato-d)', body: text, actions: [{ label: 'Cancel' }, { label: 'Yes, do it', cls: 'primary danger', onClick: run }] });
}

export { clear };
