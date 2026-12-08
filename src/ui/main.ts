// Entry point: renders screens into the persistent shell, global search,
// keyboard shortcuts and boot.
import { fullName, person } from '../engine/core.js';
import { listings } from '../engine/career.js';
import { ACTIVITIES } from '../engine/activities.js';
import { h, clear, svg, ti } from './dom.js';
import { I } from './icons.js';
import { app, S, P, applySettings, migrateSettings, ageUp, go, anyModal, closeTopModal, topModal, saveNow, modal, sfx, showPending, setAfterEventHook, type Settings } from './app.js';
setAfterEventHook(() => { if (app.s?.shift?.kind === 'trial') { playShift('trial'); return true; } return false; });
import { storage } from './storage.js';
import { playMinigame } from './minigames.js';
import { validateMod, applyMod, type ModFile, type ModReport } from '../engine/mods.js';
import { journalScreen } from './screens/life.js';
import { phoneScreen } from './screens/phoneapp.js';
import { todayScreen } from './screens/today.js';
import { auctionsScreen } from './screens/auctions.js';
import { justiceScreen } from './screens/justice.js';
import { travelScreen } from './screens/travel.js';
import { buildScreen } from './screens/build.js';
import { agoraScreen, greekPeopleScreen } from './screens/greek.js';
import { cityScreen, byzPeopleScreen } from './screens/byzantine.js';
import { baghdadScreen, abbPeopleScreen } from './screens/abbasid.js';
import { maliScreen, maliPeopleScreen } from './screens/mali.js';
import { vijScreen, vijPeopleScreen } from './screens/vijayanagara.js';
import { songScreen, songPeopleScreen } from './screens/song.js';
import { edoScreen, edoPeopleScreen } from './screens/edo.js';
import { azScreen, azPeopleScreen } from './screens/aztec.js';
import { incaScreen, incaPeopleScreen } from './screens/inca.js';
import { vicScreen, vicPeopleScreen } from './screens/victorian.js';
import { westScreen, westPeopleScreen } from './screens/frontier.js';
import { chiScreen, chiPeopleScreen } from './screens/chicago.js';
import { mjScreen, mjPeopleScreen } from './screens/meiji.js';
import { otScreen, otPeopleScreen } from './screens/ottoman.js';
import { qgScreen, qgPeopleScreen } from './screens/qing.js';
import { ruScreen, ruPeopleScreen } from './screens/russia.js';
import { mgScreen, mgPeopleScreen } from './screens/mughal.js';
import { flScreen, flPeopleScreen } from './screens/florence.js';
import { jsScreen, jsPeopleScreen } from './screens/joseon.js';
import { prScreen, prPeopleScreen } from './screens/persia.js';
import { tdScreen, tdPeopleScreen } from './screens/tudor.js';
import { egScreen, egPeopleScreen } from './screens/egypt.js';
import { bsScreen, bsPeopleScreen } from './screens/boston.js';
import { paScreen, paPeopleScreen } from './screens/paris.js';
import { rjScreen, rjPeopleScreen } from './screens/rio.js';
import { mnScreen, mnPeopleScreen } from './screens/mongol.js';
import { amScreen, amPeopleScreen } from './screens/amsterdam.js';
import { bbScreen, bbPeopleScreen } from './screens/babylon.js';
import { myScreen, myPeopleScreen } from './screens/maya.js';
import { boScreen, boPeopleScreen } from './screens/bombay.js';
import { hnScreen, hnPeopleScreen } from './screens/heian.js';
import { playShift } from './screens/shift.js';
import { characterScreen } from './screens/character.js';
import { occupationScreen } from './screens/occupation.js';
import { peopleScreen, treeScreen } from './screens/people.js';
import { activitiesScreen, healthScreen, startActivity } from './screens/activities.js';
import { financeScreen, assetsScreen } from './screens/money.js';
import { titleScreen, deathScreen, achievementsScreen, worldScreen, settingsScreen } from './screens/meta.js';
import { businessScreen } from './screens/business.js';
import { challengesScreen } from './screens/challenges.js';
import { infinityScreen, timeScreen } from './screens/infinity.js';
import { bagScreen, townScreen } from './screens/world2.js';
import { dayScreen, farmScreen, villageScreen, medPeopleScreen } from './screens/medieval.js';
import { forumScreen, romePeopleScreen } from './screens/rome.js';
import { fameScreen } from './screens/fame.js';
import { hallScreen, norsePeopleScreen } from './screens/norse.js';
import { setNavEra, shellEra } from './shell.js';
import { phoneLife } from './screens/phone.js';
import { NAV, mountShell, shellMounted, updateShell, mainEl, lastScreen, setLastScreen, setSearchHook, menusOpen, closeMenus } from './shell.js';
import { pressFx } from './fx.js';

function screen(): HTMLElement {
  switch (app.screen) {
    case 'character': return characterScreen();
    case 'work': return occupationScreen();
    case 'people': return app.s?.era === 'medieval' ? medPeopleScreen() : app.s?.era === 'roman' ? romePeopleScreen() : app.s?.era === 'greek' ? greekPeopleScreen() : app.s?.era === 'byzantine' ? byzPeopleScreen() : app.s?.era === 'abbasid' ? abbPeopleScreen() : app.s?.era === 'mali' ? maliPeopleScreen() : app.s?.era === 'vijayanagara' ? vijPeopleScreen() : app.s?.era === 'song' ? songPeopleScreen() : app.s?.era === 'edo' ? edoPeopleScreen() : app.s?.era === 'aztec' ? azPeopleScreen() : app.s?.era === 'inca' ? incaPeopleScreen() : app.s?.era === 'victorian' ? vicPeopleScreen() : app.s?.era === 'frontier' ? westPeopleScreen() : app.s?.era === 'chicago' ? chiPeopleScreen() : app.s?.era === 'meiji' ? mjPeopleScreen() : app.s?.era === 'ottoman' ? otPeopleScreen() : app.s?.era === 'qing' ? qgPeopleScreen() : app.s?.era === 'russia' ? ruPeopleScreen() : app.s?.era === 'mughal' ? mgPeopleScreen() : app.s?.era === 'florence' ? flPeopleScreen() : app.s?.era === 'joseon' ? jsPeopleScreen() : app.s?.era === 'persia' ? prPeopleScreen() : app.s?.era === 'tudor' ? tdPeopleScreen() : app.s?.era === 'egypt' ? egPeopleScreen() : app.s?.era === 'boston' ? bsPeopleScreen() : app.s?.era === 'paris' ? paPeopleScreen() : app.s?.era === 'rio' ? rjPeopleScreen() : app.s?.era === 'mongol' ? mnPeopleScreen() : app.s?.era === 'amsterdam' ? amPeopleScreen() : app.s?.era === 'babylon' ? bbPeopleScreen() : app.s?.era === 'maya' ? myPeopleScreen() : app.s?.era === 'bombay' ? boPeopleScreen() : app.s?.era === 'heian' ? hnPeopleScreen() : app.s?.era === 'viking' ? norsePeopleScreen() : peopleScreen();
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
    case 'infinity': return infinityScreen();
    case 'time': return timeScreen();
    case 'bag': return bagScreen();
    case 'phone': return phoneScreen();
    case 'today': return todayScreen();
    case 'auctions': return auctionsScreen();
    case 'justice': return justiceScreen();
    case 'travel': return travelScreen();
    case 'build': return buildScreen();
    case 'town': return townScreen();
    case 'day': return dayScreen();
    case 'farm': return farmScreen();
    case 'village': return villageScreen();
    case 'forum': return forumScreen();
    case 'fame': return fameScreen();
    case 'hall': return hallScreen();
    case 'agora': return agoraScreen();
    case 'city': return cityScreen();
    case 'baghdad': return baghdadScreen();
    case 'mali': return maliScreen();
    case 'vijaya': return vijScreen();
    case 'song': return songScreen();
    case 'edo': return edoScreen();
    case 'aztec': return azScreen();
    case 'inca': return incaScreen();
    case 'london': return vicScreen();
    case 'frontier': return westScreen();
    case 'chicago': return chiScreen();
    case 'meiji': return mjScreen();
    case 'istanbul': return otScreen();
    case 'canton': return qgScreen();
    case 'petersburg': return ruScreen();
    case 'agra': return mgScreen();
    case 'florence': return flScreen();
    case 'hanseong': return jsScreen();
    case 'isfahan': return prScreen();
    case 'tudor': return tdScreen();
    case 'thebes': return egScreen();
    case 'boston': return bsScreen();
    case 'paris': return paScreen();
    case 'rio': return rjScreen();
    case 'mongol': return mnScreen();
    case 'amsterdam': return amScreen();
    case 'babylon': return bbScreen();
    case 'maya': return myScreen();
    case 'bombay': return boScreen();
    case 'heian': return hnScreen();
    default: return app.settings.ui === 'phone' ? phoneLife() : journalScreen();
  }
}

let renderKey = '';
function render(): void {
  const root = document.getElementById('app')!;
  if (!app.s) { renderKey = ''; void titleScreen(root); return; }
  setNavEra(app.s.era);
  if (!shellMounted(root) || shellEra() !== `${app.s.era}|${app.settings.ui}`) mountShell(root);
  if (app.s.era === 'medieval' && ['work', 'activities', 'health', 'money', 'assets', 'business', 'world', 'challenges', 'town', 'auctions', 'today', 'phone', 'justice', 'travel', 'fame', 'build'].includes(app.screen)) app.screen = 'day';
  if (app.s.era === 'modern' && ['day', 'farm', 'village', 'forum', 'hall', 'agora', 'city', 'baghdad', 'mali', 'vijaya', 'song', 'edo', 'aztec', 'inca', 'london', 'frontier', 'chicago', 'meiji', 'istanbul', 'canton', 'petersburg', 'agra', 'florence', 'hanseong', 'isfahan', 'tudor', 'thebes', 'boston', 'paris', 'rio', 'mongol', 'amsterdam', 'babylon', 'maya', 'bombay', 'heian'].includes(app.screen)) app.screen = 'life';
  if (app.s.era === 'vijayanagara' && !['vijaya', 'people', 'life', 'character', 'tree', 'achievements', 'infinity', 'time', 'settings', 'death'].includes(app.screen)) app.screen = 'vijaya';
  if (app.s.era === 'song' && !['song', 'people', 'life', 'character', 'tree', 'achievements', 'infinity', 'time', 'settings', 'death'].includes(app.screen)) app.screen = 'song';
  if (app.s.era === 'edo' && !['edo', 'people', 'life', 'character', 'tree', 'achievements', 'infinity', 'time', 'settings', 'death'].includes(app.screen)) app.screen = 'edo';
  if (app.s.era === 'aztec' && !['aztec', 'people', 'life', 'character', 'tree', 'achievements', 'infinity', 'time', 'settings', 'death'].includes(app.screen)) app.screen = 'aztec';
  if (app.s.era === 'inca' && !['inca', 'people', 'life', 'character', 'tree', 'achievements', 'infinity', 'time', 'settings', 'death'].includes(app.screen)) app.screen = 'inca';
  if (app.s.era === 'heian' && !['heian', 'people', 'life', 'character', 'tree', 'achievements', 'infinity', 'time', 'settings', 'death'].includes(app.screen)) app.screen = 'heian';
  if (app.s.era === 'bombay' && !['bombay', 'people', 'life', 'character', 'tree', 'achievements', 'infinity', 'time', 'settings', 'death'].includes(app.screen)) app.screen = 'bombay';
  if (app.s.era === 'maya' && !['maya', 'people', 'life', 'character', 'tree', 'achievements', 'infinity', 'time', 'settings', 'death'].includes(app.screen)) app.screen = 'maya';
  if (app.s.era === 'babylon' && !['babylon', 'people', 'life', 'character', 'tree', 'achievements', 'infinity', 'time', 'settings', 'death'].includes(app.screen)) app.screen = 'babylon';
  if (app.s.era === 'amsterdam' && !['amsterdam', 'people', 'life', 'character', 'tree', 'achievements', 'infinity', 'time', 'settings', 'death'].includes(app.screen)) app.screen = 'amsterdam';
  if (app.s.era === 'mongol' && !['mongol', 'people', 'life', 'character', 'tree', 'achievements', 'infinity', 'time', 'settings', 'death'].includes(app.screen)) app.screen = 'mongol';
  if (app.s.era === 'rio' && !['rio', 'people', 'life', 'character', 'tree', 'achievements', 'infinity', 'time', 'settings', 'death'].includes(app.screen)) app.screen = 'rio';
  if (app.s.era === 'paris' && !['paris', 'people', 'life', 'character', 'tree', 'achievements', 'infinity', 'time', 'settings', 'death'].includes(app.screen)) app.screen = 'paris';
  if (app.s.era === 'boston' && !['boston', 'people', 'life', 'character', 'tree', 'achievements', 'infinity', 'time', 'settings', 'death'].includes(app.screen)) app.screen = 'boston';
  if (app.s.era === 'egypt' && !['thebes', 'people', 'life', 'character', 'tree', 'achievements', 'infinity', 'time', 'settings', 'death'].includes(app.screen)) app.screen = 'thebes';
  if (app.s.era === 'tudor' && !['tudor', 'people', 'life', 'character', 'tree', 'achievements', 'infinity', 'time', 'settings', 'death'].includes(app.screen)) app.screen = 'tudor';
  if (app.s.era === 'persia' && !['isfahan', 'people', 'life', 'character', 'tree', 'achievements', 'infinity', 'time', 'settings', 'death'].includes(app.screen)) app.screen = 'isfahan';
  if (app.s.era === 'joseon' && !['hanseong', 'people', 'life', 'character', 'tree', 'achievements', 'infinity', 'time', 'settings', 'death'].includes(app.screen)) app.screen = 'hanseong';
  if (app.s.era === 'florence' && !['florence', 'people', 'life', 'character', 'tree', 'achievements', 'infinity', 'time', 'settings', 'death'].includes(app.screen)) app.screen = 'florence';
  if (app.s.era === 'mughal' && !['agra', 'people', 'life', 'character', 'tree', 'achievements', 'infinity', 'time', 'settings', 'death'].includes(app.screen)) app.screen = 'agra';
  if (app.s.era === 'russia' && !['petersburg', 'people', 'life', 'character', 'tree', 'achievements', 'infinity', 'time', 'settings', 'death'].includes(app.screen)) app.screen = 'petersburg';
  if (app.s.era === 'qing' && !['canton', 'people', 'life', 'character', 'tree', 'achievements', 'infinity', 'time', 'settings', 'death'].includes(app.screen)) app.screen = 'canton';
  if (app.s.era === 'ottoman' && !['istanbul', 'people', 'life', 'character', 'tree', 'achievements', 'infinity', 'time', 'settings', 'death'].includes(app.screen)) app.screen = 'istanbul';
  if (app.s.era === 'meiji' && !['meiji', 'people', 'life', 'character', 'tree', 'achievements', 'infinity', 'time', 'settings', 'death'].includes(app.screen)) app.screen = 'meiji';
  if (app.s.era === 'chicago' && !['chicago', 'people', 'life', 'character', 'tree', 'achievements', 'infinity', 'time', 'settings', 'death'].includes(app.screen)) app.screen = 'chicago';
  if (app.s.era === 'frontier' && !['frontier', 'people', 'life', 'character', 'tree', 'achievements', 'infinity', 'time', 'settings', 'death'].includes(app.screen)) app.screen = 'frontier';
  if (app.s.era === 'victorian' && !['london', 'people', 'life', 'character', 'tree', 'achievements', 'infinity', 'time', 'settings', 'death'].includes(app.screen)) app.screen = 'london';
  if (app.s.era === 'mali' && !['mali', 'people', 'life', 'character', 'tree', 'achievements', 'infinity', 'time', 'settings', 'death'].includes(app.screen)) app.screen = 'mali';
  if (app.s.era === 'abbasid' && !['baghdad', 'people', 'life', 'character', 'tree', 'achievements', 'infinity', 'time', 'settings', 'death'].includes(app.screen)) app.screen = 'baghdad';
  if (app.s.era === 'byzantine' && !['city', 'people', 'life', 'character', 'tree', 'achievements', 'infinity', 'time', 'settings', 'death'].includes(app.screen)) app.screen = 'city';
  if (app.s.era === 'greek' && !['agora', 'people', 'life', 'character', 'tree', 'achievements', 'infinity', 'time', 'settings', 'death'].includes(app.screen)) app.screen = 'agora';
  if (app.s.era === 'viking' && !['hall', 'people', 'life', 'character', 'tree', 'achievements', 'infinity', 'time', 'settings', 'death'].includes(app.screen)) app.screen = 'hall';
  if (app.s.era === 'medieval' && app.screen === 'forum') app.screen = 'day';
  if (app.s.era === 'roman' && !['forum', 'people', 'life', 'character', 'tree', 'achievements', 'infinity', 'time', 'settings', 'death'].includes(app.screen)) app.screen = 'forum';
  const main = mainEl()!;
  const changed = lastScreen() !== app.screen || renderKey !== app.s.seed + ':' + P().id;
  const scroll = main.scrollTop;
  const content = screen();
  main.replaceChildren(content);
  if (changed) {
    main.classList.remove('enter'); void main.offsetWidth; main.classList.add('enter');
    if (app.screen !== 'life') main.scrollTop = 0;
  } else if (app.screen !== 'life') main.scrollTop = scroll;
  setLastScreen(app.screen);
  renderKey = app.s.seed + ':' + P().id;
  updateShell();
  app.lastDiff = {};
  const p = P();
  const w = window as unknown as { __deathShown?: string };
  if (!p.alive && app.screen !== 'death' && app.screen !== 'tree' && !(w.__deathShown ?? '').includes(p.id)) {
    w.__deathShown = (w.__deathShown ?? '') + p.id;
    sfx('death');
    setTimeout(() => go('death'), 1600);
  }
}

// ------------------------------------------------------------ global search
function openSearch(): void {
  if (!app.s || anyModal()) return;
  closeMenus();
  const s = S(); const p = P();
  const input = h('input', { type: 'search', placeholder: 'Search people, activities, jobs, screens…', 'aria-label': 'Search', class: 'big-search' }) as HTMLInputElement;
  const results = h('div', { class: 'list results' });
  const close = modal({ title: 'Search', icon: I.search, body: h('div', null, input, results), wide: true, actions: [] });
  const run = () => {
    const q = input.value.trim().toLowerCase();
    clear(results);
    if (!q) return;
    const items: [string, string, string, string, () => void][] = [];
    for (const n of NAV) if (n.title.toLowerCase().includes(q) || n.label.toLowerCase().includes(q)) items.push([n.title, 'Screen', n.icon, n.c, () => go(n.id)]);
    for (const [id, r] of Object.entries(p.rels)) { const o = person(s, id); if (o && fullName(o).toLowerCase().includes(q)) items.push([fullName(o), `Person · ${r.kind}`, I.user, 'var(--rose-d)', () => { app.profileId = id; go('people'); }]); }
    for (const a of ACTIVITIES) if (a.label.toLowerCase().includes(q)) items.push([a.label, `Activity · ${a.cat}`, I.spark, 'var(--violet-d)', () => startActivity(a)]);
    for (const l of listings(s, p)) if (l.title.toLowerCase().includes(q)) items.push([l.title, `Job · ${l.locked ? 'locked' : 'available'}`, I.work, 'var(--amber-d)', () => { app.query.jobs = l.title; app.query.jobOpen = '0'; go('work', 'jobs'); }]);
    for (const [label, sub, icon, c, fn] of items.slice(0, 40)) results.appendChild(h('button', { class: 'list-item', onclick: () => { close(); fn(); } }, ti(icon, c, 's'), h('span', { class: 'li-main' }, h('strong', null, label), h('small', null, sub)), svg(I.next)));
    if (!items.length) results.appendChild(h('p', { class: 'muted' }, 'No matches.'));
  };
  input.addEventListener('input', run);
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') (results.querySelector('button') as HTMLElement | null)?.click(); });
  setTimeout(() => input.focus(), 30);
}
setSearchHook(openSearch);

// ------------------------------------------------------------ keyboard
function typing(): boolean {
  const el = document.activeElement as HTMLElement | null;
  return !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable);
}

window.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); void saveNow(); return; }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openSearch(); return; }
  if (e.key === 'F1') { e.preventDefault(); if (app.s) go('settings'); return; }
  if (e.key === 'Escape') {
    if (menusOpen()) { closeMenus(); return; }
    if (anyModal()) { closeTopModal(); return; }
    if (app.profileId) { app.profileId = ''; render(); return; }
    if (app.s && app.screen !== 'life') go('life');
    return;
  }
  const m = topModal();
  if (m) {
    const n = Number(e.key);
    if (!typing() && n >= 1 && n <= 9) { const b = m.el.querySelectorAll('.modal-actions .btn')[n - 1] as HTMLElement | undefined; if (b) { e.preventDefault(); pressFx(b); b.click(); } }
    return;
  }
  if (!app.s || typing()) return;
  if (e.altKey && /^[0-9]$/.test(e.key)) { const i = (Number(e.key) + 9) % 10; const it = NAV[i]; if (it) { e.preventDefault(); app.profileId = ''; go(it.id); } return; }
  if (e.key === '/') { e.preventDefault(); openSearch(); return; }
  const onBody = document.activeElement === document.body || document.activeElement?.id === 'main' || !!document.activeElement?.closest('.rail, .tabbar');
  if ((e.key === ' ' || e.key === 'Enter') && onBody && !e.repeat) {
    e.preventDefault();
    if (!P().alive) go('death'); else if (S().pending.length) showPending(); else ageUp();
  }
});
window.addEventListener('beforeunload', () => { if (app.dirty) void saveNow(true); });

// interface sounds: very quiet hover ticks, error buzz on locked controls
let lastHover: Element | null = null;
document.addEventListener('pointerover', (e) => {
  const t = (e.target as HTMLElement).closest?.('.btn:not(.locked), .nav-item, .list-item, .act, .gcard, .pcard, .cat-card, .tile-btn, .qa, .age-btn');
  if (t && t !== lastHover) { lastHover = t; sfx('hover'); }
});
document.addEventListener('click', (e) => { const t = e.target as HTMLElement; if (t.closest?.('.btn.locked, .act.locked')) sfx('error'); });

// ------------------------------------------------------------ boot
async function boot(): Promise<void> {
  app.render = render;
  if (new URLSearchParams(location.search).has('test')) { // automated UI tests only
    (window as unknown as { __bl: typeof app }).__bl = app;
    (window as unknown as { __blPlay: (k: string) => void }).__blPlay = (k: string) => playMinigame(k, () => undefined);
  }
  const saved = await storage.getSettings<Settings>();
  app.settings = migrateSettings(saved);
  { const q = new URLSearchParams(location.search); const ui = q.get('ui'); if (q.has('test') && (ui === 'phone' || ui === 'dashboard')) app.settings.ui = ui; } // automated UI tests pick a layout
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
