// Entry point: layout shell, navigation, global search, keyboard shortcuts, boot.
import { ageOf, fullName, money, netWorth, person } from '../engine/core.js';
import { jobTitle, listings } from '../engine/career.js';
import { ACTIVITIES } from '../engine/activities.js';
import { country } from '../content/world.js';
import { h, clear, btn, svg } from './dom.js';
import { I } from './icons.js';
import { app, S, P, applySettings, DEFAULT_SETTINGS, ageUp, skipAhead, go, anyModal, closeTopModal, topModal, saveNow, modal, sfx, showPending, type Settings } from './app.js';
import { storage } from './storage.js';
import { playMinigame } from './minigames.js';
import { validateMod, applyMod, type ModFile, type ModReport } from '../engine/mods.js';
import { avatarSvg } from './avatar.js';
import { journalScreen, characterScreen, statsPanel } from './screens/life.js';
import { occupationScreen } from './screens/occupation.js';
import { peopleScreen, treeScreen } from './screens/people.js';
import { activitiesScreen, healthScreen, startActivity } from './screens/activities.js';
import { financeScreen, assetsScreen } from './screens/money.js';
import { titleScreen, deathScreen, achievementsScreen, worldScreen, settingsScreen, LOGO } from './screens/meta.js';
import { businessScreen } from './screens/business.js';
import { challengesScreen } from './screens/challenges.js';

const NAV: [string, string, string][] = [
  ['life', 'Life', I.life], ['character', 'Character', I.user], ['work', 'Occupation', I.work], ['people', 'Relationships', I.heart],
  ['activities', 'Activities', I.spark], ['health', 'Health', I.health], ['money', 'Finances', I.wallet], ['assets', 'Assets', I.home], ['business', 'Business', I.store],
  ['tree', 'Family Tree', I.tree], ['world', 'World', I.globe], ['challenges', 'Challenges', I.target], ['achievements', 'Achievements', I.trophy], ['settings', 'Settings', I.gear],
];

function screen(): HTMLElement {
  switch (app.screen) {
    case 'character': return characterScreen();
    case 'work': return occupationScreen();
    case 'people': return peopleScreen();
    case 'tree': return treeScreen();
    case 'activities': return activitiesScreen();
    case 'health': return healthScreen();
    case 'money': return financeScreen();
    case 'assets': return assetsScreen();
    case 'world': return worldScreen();
    case 'business': return businessScreen();
    case 'challenges': return challengesScreen();
    case 'achievements': return achievementsScreen();
    case 'settings': return settingsScreen();
    case 'death': return deathScreen();
    default: return journalScreen();
  }
}

function render(): void {
  const root = document.getElementById('app')!;
  if (!app.s) { void titleScreen(root); return; }
  const s = S(); const p = P();
  if (!p.alive && app.screen === 'life' && s.death && !document.querySelector('.rip')) { /* journal shows RIP card */ }
  const age = ageOf(s, p);
  const c = country(p.country);
  const scrollMain = document.getElementById('main')?.scrollTop ?? 0;
  const sameScreen = root.dataset.screen === app.screen;
  clear(root);
  root.dataset.screen = app.screen;
  const worth = netWorth(s, p);
  const dc = app.lastDiff.cash;
  // ---- top bar
  const top = h('header', { class: 'topbar' },
    h('button', { class: 'brand', 'aria-label': 'Back to title screen', title: 'Title screen', onclick: () => { void saveNow(true); app.s = null; render(); }, html: LOGO }),
    h('div', { class: 'who' }, h('strong', null, fullName(p)), h('span', null, `${p.alive ? `Age ${age}${p.flags.vampire !== undefined ? ` (looks ${p.flags.vampire})` : ''}` : `Died aged ${age}`} · ${p.city}, ${c.name} · ${s.year}`)),
    h('div', { class: 'money-pill', title: `Net worth ${money(s, worth)}` }, svg(I.wallet), h('span', null, money(s, p.cash)), dc ? h('span', { class: `chg ${dc > 0 ? 'up' : 'down'}` }, `${dc > 0 ? '+' : '−'}${money(s, Math.abs(dc))}`) : null),
    h('button', { class: 'search-btn', onclick: openSearch, 'aria-label': 'Search (Ctrl+K)' }, svg(I.search), h('span', null, 'Search'), h('kbd', null, 'Ctrl K')),
    h('button', { class: 'icon-btn', onclick: () => void saveNow(), 'aria-label': 'Save game', title: 'Save (Ctrl+S)' }, svg(I.save)));
  // ---- nav
  const nav = h('nav', { class: 'sidebar', 'aria-label': 'Main navigation' }, NAV.map(([id, label, icon], i) => h('button', {
    class: `nav-item ${app.screen === id || (id === 'people' && app.screen === 'tree' && false) ? 'active' : ''}`, onclick: () => { app.profileId = ''; go(id); }, title: `${label} (Alt+${(i + 1) % 10})`, 'aria-current': app.screen === id ? 'page' : undefined,
  }, svg(icon), h('span', null, label), id === 'life' && s.pending.length ? h('span', { class: 'dot' }) : null)));
  // ---- right panel
  const side = h('aside', { class: 'side' },
    h('div', { class: 'portrait-card' }, h('div', { class: 'portrait', html: avatarSvg(p, age, { size: 120, dead: !p.alive }) }), h('strong', null, fullName(p)), h('small', null, jobTitle(p) || (p.home.kind === 'prison' ? 'Inmate' : age < 5 ? 'Child' : age < 18 ? 'Student' : p.edu.current ? 'Student' : p.flags.retired ? 'Retired' : 'Unemployed'))),
    statsPanel(p),
    h('div', { class: 'quick' }, h('div', null, h('small', null, 'Net worth'), h('strong', null, money(s, worth))), h('div', null, h('small', null, 'Generation'), h('strong', null, String(s.generation)))),
    p.pregnancy ? h('p', { class: 'note' }, svg(I.baby), 'A baby is on the way!') : null,
    p.justice.prison ? h('p', { class: 'note bad' }, svg(I.gavel), `In prison: ${p.justice.prison.served}/${p.justice.prison.sentence} yrs`) : null);
  // ---- main
  const main = h('main', { id: 'main', class: `main ${sameScreen ? '' : 'enter'}`, tabindex: '-1' }, screen());
  // ---- age bar
  const ageBar = h('div', { class: 'agebar' },
    p.alive ? [
      btn(s.pending.length ? `Respond to ${s.pending.length} event${s.pending.length > 1 ? 's' : ''}` : 'Age +1 year', () => (s.pending.length ? showPending() : ageUp()), { cls: 'age-btn primary', icon: svg(s.pending.length ? I.info : I.plus), kbd: 'Space' }),
      h('div', { class: 'skip' }, h('span', { class: 'muted' }, 'Skip ahead:'), [3, 5, 10].map((n) => btn(`${n} yrs`, () => skipAhead(n), { cls: 'small ghost', title: `Advance up to ${n} years — stops at the next event that needs you` }))),
      h('div', { class: 'quick-acts' }, btn('Activities', () => go('activities'), { cls: 'small', icon: svg(I.spark) }), btn('People', () => go('people'), { cls: 'small', icon: svg(I.heart) }), btn('Work & study', () => go('work'), { cls: 'small', icon: svg(I.work) })),
    ] : [btn('Life summary & legacy', () => go('death'), { cls: 'age-btn primary', icon: svg(I.star) })]);
  root.append(top, h('div', { class: 'body' }, nav, h('div', { class: 'pane' }, main, ageBar), side));
  if (sameScreen && app.screen !== 'life') main.scrollTop = scrollMain;
  app.lastDiff = {};
  if (!p.alive && app.screen !== 'death' && app.screen !== 'tree' && !(window as unknown as { __deathShown?: string }).__deathShown?.includes(p.id)) {
    (window as unknown as { __deathShown?: string }).__deathShown = ((window as unknown as { __deathShown?: string }).__deathShown ?? '') + p.id;
    sfx('death');
    setTimeout(() => go('death'), 1400);
  }
}

// ------------------------------------------------------------ global search
function openSearch(): void {
  if (!app.s || anyModal()) return;
  const s = S(); const p = P();
  const input = h('input', { type: 'search', placeholder: 'Search people, activities, jobs, screens…', 'aria-label': 'Search', class: 'big-search' }) as HTMLInputElement;
  const results = h('div', { class: 'list results' });
  const close = modal({ title: 'Search', body: h('div', null, input, results), wide: true, actions: [] });
  const run = () => {
    const q = input.value.trim().toLowerCase();
    clear(results);
    if (!q) return;
    const items: [string, string, () => void][] = [];
    for (const [id, label] of NAV) if (label.toLowerCase().includes(q)) items.push([label, 'Screen', () => go(id)]);
    for (const [id, r] of Object.entries(p.rels)) { const o = person(s, id); if (o && fullName(o).toLowerCase().includes(q)) items.push([fullName(o), `Person · ${r.kind}`, () => { app.profileId = id; go('people'); }]); }
    for (const a of ACTIVITIES) if (a.label.toLowerCase().includes(q)) items.push([a.label, `Activity · ${a.cat}`, () => startActivity(a)]);
    for (const l of listings(s, p)) if (l.title.toLowerCase().includes(q)) items.push([l.title, `Job · ${l.locked ? 'locked' : 'available'}`, () => { app.query.jobs = l.title; app.query.jobOpen = '0'; go('work', 'jobs'); }]);
    for (const [label, sub, fn] of items.slice(0, 40)) results.appendChild(h('button', { class: 'list-item', onclick: () => { close(); fn(); } }, h('span', { class: 'li-main' }, h('strong', null, label), h('small', null, sub))));
    if (!items.length) results.appendChild(h('p', { class: 'muted' }, 'No matches.'));
  };
  input.addEventListener('input', run);
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') (results.querySelector('button') as HTMLElement | null)?.click(); });
  setTimeout(() => input.focus(), 30);
}

// ------------------------------------------------------------ keyboard
function typing(): boolean {
  const el = document.activeElement as HTMLElement | null;
  return !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable);
}

window.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); void saveNow(); return; }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openSearch(); return; }
  if (e.key === 'F1') { e.preventDefault(); go('settings'); return; }
  if (e.key === 'Escape') { if (anyModal()) { closeTopModal(); return; } if (app.profileId) { app.profileId = ''; render(); return; } if (app.s && app.screen !== 'life') go('life'); return; }
  const m = topModal();
  if (m) {
    const n = Number(e.key);
    if (!typing() && n >= 1 && n <= 9) { const b = m.el.querySelectorAll('.modal-actions .btn')[n - 1] as HTMLElement | undefined; if (b) { e.preventDefault(); b.click(); } }
    return;
  }
  if (!app.s || typing()) return;
  if (e.altKey && /^[0-9]$/.test(e.key)) { const i = (Number(e.key) + 9) % 10; const it = NAV[i]; if (it) { e.preventDefault(); app.profileId = ''; go(it[0]); } return; }
  if (e.key === '/') { e.preventDefault(); openSearch(); return; }
  if ((e.key === ' ' || e.key === 'Enter') && (document.activeElement === document.body || document.activeElement?.id === 'main')) { e.preventDefault(); if (P().alive) ageUp(); }
});
window.addEventListener('beforeunload', () => { if (app.dirty) void saveNow(true); });

// hover sound on buttons (very quiet, throttled)
document.addEventListener('pointerover', (e) => { const t = e.target as HTMLElement; if (t.closest?.('.btn:not(.locked), .nav-item, .list-item, .tile-main')) sfx('hover'); });
document.addEventListener('click', (e) => { const t = e.target as HTMLElement; if (t.closest?.('.nav-item, .tab')) return; if (t.closest?.('.btn.locked')) sfx('error'); });

// ------------------------------------------------------------ boot
async function boot(): Promise<void> {
  app.render = render;
  if (new URLSearchParams(location.search).has('test')) { // automated UI tests only
    (window as unknown as { __bl: typeof app }).__bl = app;
    (window as unknown as { __blPlay: (k: string) => void }).__blPlay = (k: string) => playMinigame(k, () => undefined);
  }
  const saved = await storage.getSettings<Settings>();
  app.settings = { ...DEFAULT_SETTINGS, ...saved, volumes: { ...DEFAULT_SETTINGS.volumes, ...(saved.volumes ?? {}) } };
  try { app.query.favs = localStorage.getItem('bl.favs') ?? ''; } catch { /* ignore */ }
  applySettings();
  await loadMods();
  storage.heartbeat();
  render();
  setInterval(() => { if (app.s && app.dirty && app.settings.autosave) void saveNow(true); }, 30000);
}

async function loadMods(): Promise<void> {
  const files = await storage.listMods();
  const parsed: { file: string; mod?: ModFile; errors: string[] }[] = files.map((f) => {
    if (f.error) return { file: f.file, errors: [f.error] };
    const pre = validateMod(f.json, files.map((x) => (x.json as ModFile | undefined)?.id ?? ''));
    return pre.mod ? { file: f.file, mod: pre.mod, errors: [] } : { file: f.file, errors: pre.errors };
  });
  const reports: ModReport[] = [];
  const active: string[] = [];
  for (const x of parsed) {
    const id = x.mod?.id ?? x.file;
    const enabled = app.settings.mods[id] !== false && !app.settings.safeMode;
    const r: ModReport = { id, name: x.mod?.name ?? x.file, version: x.mod?.version ?? '?', file: x.file, enabled, ok: !x.errors.length, errors: [...x.errors], counts: '' };
    if (x.mod && enabled) {
      const missing = (x.mod.requires ?? []).filter((d) => !parsed.some((y) => y.mod?.id === d && app.settings.mods[d] !== false));
      if (missing.length) { r.ok = false; r.errors.push(`Missing or disabled dependency: ${missing.join(', ')}`); }
      else { try { r.counts = applyMod(x.mod); active.push(x.mod.id); } catch (e) { r.ok = false; r.errors.push('Failed to load: ' + (e as Error).message); } }
    }
    reports.push(r);
  }
  app.modReports = reports;
  app.activeMods = active;
}

void boot();
export { render };
