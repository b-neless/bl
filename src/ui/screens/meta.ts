// Title, new life, saves, achievements, world, settings and end-of-life screens.
import type { Gender, GameState, ActiveChallenge } from '../../engine/types.js';
import { ageOf, fullName, money, netWorth, relLabel, player } from '../../engine/core.js';
import { newGame, eligibleHeirs, continueAs, lifeSummaryLines } from '../../engine/sim.js';
import { migrate } from '../../engine/migrate.js';
import { COUNTRIES, country } from '../../content/world.js';
import { TRAITS } from '../../content/catalog.js';
import { ACHIEVEMENTS } from '../../content/achievements.js';
import { h, btn, svg, clear } from '../dom.js';
import { I } from '../icons.js';
import { app, S, P, modal, go, toast, saveNow, applySettings, persistSettings, DEFAULT_SETTINGS, sfx, confirmRisky } from '../app.js';
import { storage, validateSave, type SaveFile, type SaveMeta } from '../storage.js';
import { avatarSvg } from '../avatar.js';
import { challengesDialog } from './challenges.js';
import { validateMod, EXAMPLE_MOD } from '../../engine/mods.js';

// ------------------------------------------------------------ title & saves
export async function titleScreen(root: HTMLElement): Promise<void> {
  clear(root);
  const saves = await storage.list().catch(() => [] as SaveMeta[]);
  const latest = saves[0];
  root.appendChild(h('div', { class: 'title-screen' },
    h('div', { class: 'title-card' },
      h('div', { class: 'logo-big', html: LOGO }),
      h('p', { class: 'tagline' }, 'Live any life. Every choice echoes.'),
      h('div', { class: 'title-actions' },
        latest ? btn(`Continue — ${latest.player}, age ${latest.age}`, () => void loadSlot(latest.slot), { cls: 'primary big', icon: svg(I.forward) }) : null,
        btn('New life', () => newLifeDialog(), { cls: latest ? 'big' : 'primary big', icon: svg(I.plus) }),
        btn('Load a saved life', () => savesDialog(saves), { cls: 'big', icon: svg(I.save), disabled: saves.length ? false : 'No saved lives yet.' }),
        btn('Challenges', () => challengesDialog(), { cls: 'big', icon: svg(I.target) }),
        btn('Import a save file', () => importSave(), { cls: 'big', icon: svg(I.upload) }),
        btn('Settings', () => settingsDialog(), { cls: 'big', icon: svg(I.gear) })),
      h('p', { class: 'muted small' }, storage.mode === 'desktop' ? 'Saves are stored on this PC.' : 'Running in a browser — saves are stored in this browser.'))));
}

export const LOGO = '<svg viewBox="0 0 220 90" width="220" height="90" role="img" aria-label="BL"><defs><linearGradient id="lg" x1="0" x2="1"><stop offset="0" stop-color="var(--accent)"/><stop offset="1" stop-color="var(--accent-2)"/></linearGradient></defs><rect x="4" y="6" width="78" height="78" rx="22" fill="url(#lg)"/><path d="M26 26h18c8 0 12 4 12 10 0 4-2 7-6 8 5 1 8 5 8 10 0 7-5 11-13 11H26z M36 34v9h7c3 0 5-2 5-4.5S46 34 43 34z M36 50v10h8c3.5 0 5.5-2 5.5-5S47.5 50 44 50z" fill="#fff"/><text x="96" y="62" font-family="var(--font-display)" font-size="52" font-weight="800" fill="currentColor">L</text><circle cx="136" cy="57" r="6" fill="var(--accent)"/><text x="150" y="40" font-family="var(--font-ui)" font-size="13" fill="currentColor" opacity=".6">THE LIFE</text><text x="150" y="58" font-family="var(--font-ui)" font-size="13" fill="currentColor" opacity=".6">SIMULATOR</text></svg>';

export async function loadSlot(slot: string): Promise<void> {
  try {
    const f = await storage.load(slot);
    if (!f || !validateSave(f)) throw new Error('This save file is missing or corrupted.');
    app.s = migrate(f.state);
    app.slot = slot;
    app.saveName = f.meta.name;
    app.screen = 'life';
    sfx('confirm');
    app.render();
  } catch (e) {
    modal({ title: 'Could not load', body: (e as Error).message });
  }
}

function newSlot(): string { return 'life-' + Date.now().toString(36); }

function savesDialog(saves: SaveMeta[]): void {
  const body = h('div', { class: 'list' }, saves.map((m) => h('div', { class: 'asset' },
    h('div', { class: 'li-main' }, h('strong', null, m.name), h('small', null, `${m.player}, age ${m.age} · ${m.year} · generation ${m.generation}${m.alive ? '' : ' · deceased'} · saved ${new Date(m.savedAt).toLocaleString()}`)),
    h('div', { class: 'actions' },
      btn('Load', () => { document.querySelectorAll('.modal-wrap').forEach((w) => w.remove()); void loadSlot(m.slot); }, { cls: 'small primary' }),
      btn('Duplicate', async () => { const f = await storage.load(m.slot); if (f) { const slot = newSlot(); await storage.save({ meta: { ...f.meta, slot, name: f.meta.name + ' (copy)', savedAt: Date.now() }, state: f.state }); toast('Save duplicated', 'good'); document.querySelectorAll('.modal-wrap').forEach((w) => w.remove()); savesDialog(await storage.list()); } }, { cls: 'small', icon: svg(I.copy) }),
      btn('Export', async () => { const f = await storage.load(m.slot); if (f) exportFile(f); }, { cls: 'small', icon: svg(I.download) }),
      btn('Delete', () => confirmRisky(`Delete "${m.name}" permanently? A backup copy is kept on disk in the desktop app.`, async () => { await storage.remove(m.slot); toast('Save deleted', 'neutral'); document.querySelectorAll('.modal-wrap').forEach((w) => w.remove()); if (!app.s) void titleScreen(document.getElementById('app')!); }), { cls: 'small danger', icon: svg(I.trash) })))));
  modal({ title: 'Saved lives', wide: true, body, actions: [{ label: 'Close' }] });
}

export function exportFile(f: SaveFile): void {
  const blob = new Blob([JSON.stringify(f)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `${f.meta.player.replace(/[^A-Za-z0-9 _-]/g, '')} - BL save.json`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

function importSave(): void {
  const inp = document.createElement('input');
  inp.type = 'file'; inp.accept = '.json,application/json';
  inp.onchange = async () => {
    const file = inp.files?.[0];
    if (!file) return;
    try {
      const data = JSON.parse(await file.text()) as unknown;
      if (!validateSave(data)) throw new Error('That file is not a valid BL save.');
      data.state = migrate(data.state);
      const slot = newSlot();
      await storage.save({ meta: { ...data.meta, slot, savedAt: Date.now() }, state: data.state });
      toast('Save imported', 'good');
      await loadSlot(slot);
    } catch (e) { modal({ title: 'Import failed', body: (e as Error).message }); }
  };
  inp.click();
}

// ------------------------------------------------------------ new life
export function newLifeDialog(challenge?: ActiveChallenge): void {
  const f = { royal: false, supernatural: false, first: '', last: '', gender: '' as Gender | '', country: '', city: '', year: 2026, wealth: '', mode: 'classic', difficulty: 'normal', startAge: 0, seed: '', traits: [] as string[] };
  const countrySel = h('select', { 'aria-label': 'Country' }, h('option', { value: '' }, 'Random country'), COUNTRIES.map((c) => h('option', { value: c.id }, c.name))) as HTMLSelectElement;
  const citySel = h('select', { 'aria-label': 'City' }, h('option', { value: '' }, 'Random city')) as HTMLSelectElement;
  countrySel.onchange = () => { f.country = countrySel.value; clear(citySel); citySel.appendChild(h('option', { value: '' }, 'Random city')); if (f.country) for (const c of country(f.country).cities) citySel.appendChild(h('option', { value: c }, c)); };
  citySel.onchange = () => { f.city = citySel.value; };
  const input = (label: string, key: 'first' | 'last' | 'seed', ph: string) => h('label', { class: 'field' }, label, h('input', { type: 'text', placeholder: ph, maxlength: '24', oninput: (e: Event) => { f[key] = (e.target as HTMLInputElement).value.trim(); } }));
  const select = (label: string, opts: [string, string][], on: (v: string) => void, def = '') => h('label', { class: 'field' }, label, h('select', { 'aria-label': label, onchange: (e: Event) => on((e.target as HTMLSelectElement).value) }, opts.map(([v, l]) => h('option', { value: v, selected: v === def }, l))));
  const traitBox = h('div', { class: 'chips selectable' }, TRAITS.map((t) => { const b = h('button', { class: 'chip', type: 'button', title: t.desc, onclick: () => { const i = f.traits.indexOf(t.id); if (i >= 0) f.traits.splice(i, 1); else if (f.traits.length < 3) f.traits.push(t.id); b.classList.toggle('on', f.traits.includes(t.id)); } }, t.name); return b; }));
  const body = h('div', { class: 'form' },
    h('div', { class: 'grid2' }, input('First name', 'first', 'Random'), input('Surname', 'last', 'Random')),
    h('div', { class: 'grid2' }, select('Gender', [['', 'Random'], ['female', 'Female'], ['male', 'Male'], ['nonbinary', 'Non-binary']], (v) => { f.gender = v as Gender | ''; }), select('Family background', [['', 'Random'], ['0', 'Struggling'], ['1', 'Working class'], ['2', 'Middle class'], ['3', 'Affluent'], ['4', 'Wealthy']], (v) => { f.wealth = v; })),
    h('div', { class: 'grid2' }, h('label', { class: 'field' }, 'Country', countrySel), h('label', { class: 'field' }, 'City', citySel)),
    h('div', { class: 'grid2' }, select('Birth year (era)', [['2026', '2026 — present day'], ['2000', '2000'], ['1980', '1980'], ['1960', '1960'], ['1940', '1940'], ['1920', '1920'], ['2050', '2050 — near future']], (v) => { f.year = Number(v); }, '2026'),
      select('Start at age', [['0', 'Birth'], ['5', '5 — starting school'], ['18', '18 — adulthood'], ['30', '30']], (v) => { f.startAge = Number(v); }, '0')),
    h('div', { class: 'grid2' }, select('Mode', [['classic', 'Classic'], ['realistic', 'Realistic'], ['sandbox', 'Sandbox (editor on, no achievements)']], (v) => { f.mode = v; }, 'classic'),
      select('Difficulty', [['easy', 'Easy'], ['normal', 'Normal'], ['hard', 'Hard']], (v) => { f.difficulty = v; }, 'normal')),
    h('label', { class: 'field' }, 'Personality (choose up to 3, or leave blank for random)', traitBox),
    input('Seed (optional — same seed, same world)', 'seed', 'Random'),
    h('label', { class: 'check', title: 'Adds an optional vampire storyline. Realistic lives are unaffected when this is off.' }, h('input', { type: 'checkbox', onchange: (e: Event) => { f.supernatural = (e.target as HTMLInputElement).checked; } }), 'Supernatural world (optional vampire storyline)'),
    h('label', { class: 'check', title: 'Only in countries with a monarchy; a monarchy is chosen for you if needed.' }, h('input', { type: 'checkbox', onchange: (e: Event) => { f.royal = (e.target as HTMLInputElement).checked; } }), 'Born into the royal family'),
    challenge ? h('div', { class: 'card chal-card' }, h('h3', null, svg(I.target), challenge.title), challenge.goals.map((g) => h('div', { class: 'goal' }, svg(I.star), h('span', null, g.text)))) : null);
  modal({ title: challenge ? 'Start a challenge life' : 'Create a new life', wide: true, body, actions: [{ label: 'Cancel' }, { label: 'Be born', cls: 'primary', onClick: () => {
    const s = newGame({
      ...(f.first ? { first: f.first } : {}), ...(f.last ? { last: f.last } : {}), ...(f.gender ? { gender: f.gender } : {}), ...(f.country ? { country: f.country } : {}), ...(f.city ? { city: f.city } : {}),
      birthYear: f.year, ...(f.wealth !== '' ? { wealth: Number(f.wealth) } : {}), startAge: f.startAge, ...(f.traits.length ? { traits: f.traits } : {}),
      ...(f.seed ? { seed: Number(f.seed.replace(/\D/g, '').slice(0, 9)) || hashSeed(f.seed) } : {}),
      opts: { mode: f.mode as 'classic', difficulty: f.difficulty as 'normal', gambling: true, crime: true, supernatural: f.supernatural },
      royal: f.royal, ...(challenge ? { challenge: { ...challenge, done: [], started: f.year } } : {}),
    });
    if (f.mode === 'sandbox') s.sandboxUsed = false;
    startGame(s);
  } }] });
}
function hashSeed(t: string): number { let x = 7; for (const ch of t) x = (x * 31 + ch.charCodeAt(0)) >>> 0; return x; }

export function startGame(s: GameState): void {
  s.mods = [...app.activeMods];
  app.s = s;
  app.slot = newSlot();
  app.saveName = fullName(player(s));
  app.screen = 'life';
  app.profileId = '';
  sfx('birth');
  app.render();
  void saveNow(true);
}

// ------------------------------------------------------------ death
export function deathScreen(): HTMLElement {
  const s = S(); const p = P();
  const d = s.death;
  const heirs = eligibleHeirs(s);
  const age = ageOf(s, p);
  return h('div', { class: 'screen death' },
    h('div', { class: 'death-head' }, h('div', { class: 'portrait xl', html: avatarSvg(p, age, { size: 150, dead: true }) }),
      h('div', null, h('p', { class: 'muted' }, 'In loving memory of'), h('h1', null, fullName(p)), h('p', { class: 'dates' }, `${p.birthYear} – ${p.deathYear ?? s.year} · aged ${age}`), h('p', null, `Cause of death: ${p.deathCause ?? 'unknown'}`), d ? h('p', { class: 'legacy' }, d.legacy) : null)),
    d?.medals.length ? h('div', { class: 'medals' }, d.medals.map((m) => h('span', { class: 'medal' }, svg(I.star), m))) : null,
    h('div', { class: 'grid2' },
      h('div', { class: 'card' }, h('h3', null, 'Life summary'), h('ul', { class: 'plain' }, lifeSummaryLines(s, p).map((l) => h('li', null, l))), h('p', null, `Net worth at death: ${money(s, d?.netWorth ?? netWorth(s, p))}`)),
      h('div', { class: 'card' }, h('h3', null, 'Biography'), h('div', { class: 'bio' }, s.journal.filter((y) => y.lines.some((l) => l.tone === 'big')).map((y) => h('p', null, h('strong', null, `${y.year} (age ${y.age}): `), y.lines.filter((l) => l.tone === 'big').map((l) => l.t).join(' ')))))),
    h('div', { class: 'card' }, h('h3', null, 'Continue the family line'), heirs.length ? h('div', { class: 'list' }, heirs.map((o) => h('button', { class: 'list-item person', onclick: () => { continueAs(s, o.id); sfx('birth'); app.screen = 'life'; app.render(); void saveNow(true); } },
      h('span', { class: 'portrait sm', html: avatarSvg(o, ageOf(s, o), { size: 44 }) }), h('span', { class: 'li-main' }, h('strong', null, fullName(o)), h('small', null, `${relLabel(p, o, p.rels[o.id]?.kind ?? 'child')} · age ${ageOf(s, o)} · inherits ${money(s, d?.heirs.includes(o.id) ? d.inheritance : 0)}`)), svg(I.forward)))) : h('p', { class: 'muted' }, 'There is no one left to carry on the family line.'),
      h('div', { class: 'actions' }, btn('Start a brand-new life', () => newLifeDialog(), { cls: heirs.length ? '' : 'primary' }), btn('Family tree', () => go('tree'), { icon: svg(I.tree) }), btn('Back to title', () => { app.s = null; app.render(); }))));
}

// ------------------------------------------------------------ achievements
export function achievementsScreen(): HTMLElement {
  const s = S();
  const cats = [...new Set(ACHIEVEMENTS.map((a) => a.cat))];
  const got = Object.keys(s.achievements).length;
  return h('div', { class: 'screen' }, h('h1', null, 'Achievements'), h('p', { class: 'muted' }, `${got} of ${ACHIEVEMENTS.length} unlocked in this family line${s.sandboxUsed ? ' · sandbox edits used: achievements are paused' : ''}.`),
    h('div', { class: 'progress-line' }, h('div', { style: `width:${(got / ACHIEVEMENTS.length) * 100}%` })),
    cats.map((c) => h('div', { class: 'card' }, h('h3', null, c), h('div', { class: 'ach-grid' }, ACHIEVEMENTS.filter((a) => a.cat === c).map((a) => {
      const y = s.achievements[a.id];
      const hidden = a.hidden && y === undefined;
      return h('div', { class: `ach ${y !== undefined ? 'got' : ''}`, title: hidden ? 'Hidden achievement' : a.desc }, svg(y !== undefined ? I.trophy : hidden ? I.lock : I.star), h('div', null, h('strong', null, hidden ? '???' : a.name), h('small', null, hidden ? 'Keep living to discover this.' : y !== undefined ? `${a.desc} · ${y}` : a.desc)));
    })))));
}

// ------------------------------------------------------------ world
export function worldScreen(): HTMLElement {
  const s = S(); const p = P();
  const c = country(p.country);
  const idx = s.econ.index.slice(-40);
  const max = Math.max(...idx), min = Math.min(...idx);
  const chart = document.createElement('div');
  chart.className = 'chart';
  chart.innerHTML = `<svg viewBox="0 0 400 120" width="100%" height="140" role="img" aria-label="Market index chart"><polyline fill="none" stroke="var(--accent)" stroke-width="2.5" points="${idx.map((v, i) => `${(i / Math.max(1, idx.length - 1)) * 400},${115 - ((v - min) / Math.max(1, max - min)) * 105}`).join(' ')}"/></svg>`;
  return h('div', { class: 'screen' }, h('h1', null, 'World'),
    h('div', { class: 'grid2' },
      h('div', { class: 'card' }, h('h3', null, `${c.name}`), h('dl', { class: 'facts' },
        h('dt', null, 'Currency'), h('dd', null, c.currency), h('dt', null, 'Healthcare'), h('dd', null, c.universalHealth ? 'Universal' : 'Insurance-based'),
        h('dt', null, 'Government'), h('dd', null, c.monarchy ? 'Constitutional monarchy' : 'Republic'),
        h('dt', null, 'Driving age'), h('dd', null, String(c.driveAge)), h('dt', null, 'Legal drinking age'), h('dd', null, String(c.drinkAge)), h('dt', null, 'State pension age'), h('dd', null, String(c.retireAge)),
        h('dt', null, 'University tuition'), h('dd', null, c.tuition ? `About ${money(s, Math.round(c.tuition * c.fx * s.econ.priceLevel * 100))} / year` : 'Free or nominal'),
        h('dt', null, 'Cities'), h('dd', null, c.cities.join(', '))), h('p', { class: 'disclaimer' }, 'Country rules are simplified for gameplay and may not reflect current law.')),
      h('div', { class: 'card' }, h('h3', null, 'Economy'), h('p', null, `The economy is in ${s.econ.phase === 'growth' ? 'steady growth' : s.econ.phase === 'boom' ? 'a boom' : s.econ.phase === 'slowdown' ? 'a slowdown' : 'recession'}. Inflation ${(s.econ.inflation * 100).toFixed(1)}%, base rate ${(s.econ.rate * 100).toFixed(1)}%.`), chart, h('p', { class: 'muted' }, 'BL World Index — last 40 years'))),
    h('div', { class: 'card' }, h('h3', null, 'Headlines'), s.econ.headlines.length ? h('ul', { class: 'plain news' }, [...s.econ.headlines].reverse().slice(0, 25).map((x) => h('li', null, h('span', { class: 'yr' }, String(x.y)), ' ', x.t))) : h('p', { class: 'muted' }, 'Nothing newsworthy yet.')));
}

// ------------------------------------------------------------ settings
export function settingsScreen(): HTMLElement { return settingsBody(true); }
export function settingsDialog(): void { modal({ title: 'Settings', wide: true, body: settingsBody(false), actions: [{ label: 'Done', cls: 'primary' }] }); }

function settingsBody(inGame: boolean): HTMLElement {
  const st = app.settings;
  const set = <K extends keyof typeof st>(k: K, v: (typeof st)[K]) => { st[k] = v; applySettings(); persistSettings(); };
  const range = (label: string, val: number, on: (v: number) => void, min = 0, max = 1, step = 0.05) => h('label', { class: 'field range' }, h('span', null, label), h('input', { type: 'range', min: String(min), max: String(max), step: String(step), value: String(val), oninput: (e: Event) => on(Number((e.target as HTMLInputElement).value)) }));
  const check = (label: string, val: boolean, on: (v: boolean) => void, hint = '') => h('label', { class: 'check', title: hint }, h('input', { type: 'checkbox', checked: val, onchange: (e: Event) => on((e.target as HTMLInputElement).checked) }), label);
  const accents = ['#e8a33d', '#2fb5a6', '#e8685a', '#7c5cff', '#4caf50', '#3b8beb', '#d6409f'];
  const s = app.s;
  return h('div', { class: inGame ? 'screen' : 'settings' }, inGame ? h('h1', null, 'Settings') : null,
    h('div', { class: 'grid2' },
      h('div', { class: 'card' }, h('h3', null, 'Appearance'),
        h('div', { class: 'seg' }, (['light', 'dark', 'oled', 'contrast'] as const).map((t) => h('button', { class: st.theme === t ? 'on' : '', onclick: () => { set('theme', t); app.render(); } }, { light: 'Light', dark: 'Dark', oled: 'OLED black', contrast: 'High contrast' }[t]))),
        h('div', { class: 'swatches' }, accents.map((a) => h('button', { class: `swatch ${st.accent === a ? 'on' : ''}`, style: `background:${a}`, 'aria-label': 'Accent colour ' + a, onclick: () => { set('accent', a); app.render(); } }))),
        range('Text size', st.fontScale, (v) => set('fontScale', v), 0.85, 1.4, 0.05),
        check('Compact layout', st.compact, (v) => set('compact', v)),
        check('Reduce motion', st.reducedMotion, (v) => set('reducedMotion', v), 'Turns off non-essential animation'),
        check('Show stat-change breakdowns', st.showBreakdown, (v) => set('showBreakdown', v)),
        check('Ask before risky actions', st.confirmRisky, (v) => set('confirmRisky', v))),
      h('div', { class: 'card' }, h('h3', null, 'Audio'),
        range('Master volume', st.volumes.master, (v) => { st.volumes.master = v; set('volumes', st.volumes); }),
        range('Interface sounds', st.volumes.ui, (v) => { st.volumes.ui = v; set('volumes', st.volumes); }),
        range('Event sounds', st.volumes.events, (v) => { st.volumes.events = v; set('volumes', st.volumes); }),
        range('Mini-game sounds', st.volumes.minigame, (v) => { st.volumes.minigame = v; set('volumes', st.volumes); }),
        range('Ambient music', st.volumes.music, (v) => { st.volumes.music = v; set('volumes', st.volumes); }),
        btn('Test sound', () => sfx('achievement'), { cls: 'small', icon: svg(I.sound) }))),
    h('div', { class: 'grid2' },
      h('div', { class: 'card' }, h('h3', null, 'Gameplay & content'),
        check('Autosave after every change', st.autosave, (v) => set('autosave', v)),
        s ? check('Gambling content (lottery, casino)', s.opts.gambling, (v) => { s.opts.gambling = v; app.render(); }) : h('p', { class: 'muted' }, 'Content toggles are per-life — open them in game.'),
        s ? check('Crime content', s.opts.crime, (v) => { s.opts.crime = v; app.render(); }) : null,
        s ? h('p', { class: 'muted' }, `Mode: ${s.opts.mode} · Difficulty: ${s.opts.difficulty} · Seed: ${s.seed}`) : null),
      h('div', { class: 'card' }, h('h3', null, 'Data'),
        s ? h('div', { class: 'actions' }, btn('Save now', () => void saveNow(), { icon: svg(I.save) }), btn('Export this life', () => exportFile({ meta: { slot: app.slot, name: app.saveName, player: fullName(P()), age: ageOf(S(), P()), year: S().year, generation: S().generation, savedAt: Date.now(), version: S().v, alive: P().alive }, state: S() }), { icon: svg(I.download) })) : null,
        btn('Reset preferences', () => confirmRisky('Reset all settings to their defaults?', () => { app.settings = structuredClone(DEFAULT_SETTINGS); applySettings(); persistSettings(); app.render(); }), { cls: 'small' }),
        h('h3', null, 'Mods'), modsPanel(),
        h('h3', null, 'Keyboard shortcuts'), h('table', { class: 'table keys' }, h('tbody', null, [['Space / Enter', 'Age up one year'], ['1–9', 'Pick a choice in a dialog'], ['Esc', 'Close dialog / go back'], ['Ctrl + S', 'Save'], ['Ctrl + K or /', 'Search everything'], ['Alt + 1…9', 'Jump between screens'], ['F1', 'Show shortcuts']].map(([k, v]) => h('tr', null, h('td', null, h('kbd', null, k!)), h('td', null, v!))))))));
}

function modsPanel(): HTMLElement {
  const st = app.settings;
  const reports = app.modReports;
  const importMod = () => {
    const inp = document.createElement('input');
    inp.type = 'file'; inp.accept = '.json,application/json';
    inp.onchange = async () => {
      const file = inp.files?.[0];
      if (!file) return;
      try {
        const json = JSON.parse(await file.text()) as unknown;
        const v = validateMod(json, app.activeMods);
        if (!v.mod) throw new Error(v.errors.slice(0, 6).join('\n'));
        await storage.installMod(v.mod.id, json);
        modal({ title: 'Mod installed', body: `"${v.mod.name}" was installed. Restart BL to load it.` });
      } catch (e) { modal({ title: 'Mod rejected', body: (e as Error).message }); }
    };
    inp.click();
  };
  return h('div', null,
    reports.length ? h('div', { class: 'list' }, reports.map((r) => h('div', { class: 'asset' },
      h('div', { class: 'li-main' }, h('strong', null, `${r.name} ${r.version}`), h('small', null, r.ok ? (r.enabled ? `Active — ${r.counts || 'loaded'}` : 'Disabled') : r.errors.slice(0, 3).join(' · '))),
      h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: st.mods[r.id] !== false, onchange: (e: Event) => { st.mods = { ...st.mods, [r.id]: (e.target as HTMLInputElement).checked }; persistSettings(); toast('Restart BL to apply mod changes.', 'neutral'); } }), 'Enabled'),
      btn('Remove', () => confirmRisky(`Remove the mod "${r.name}"?`, async () => { await storage.removeMod(r.file); toast('Mod removed — restart BL to apply.', 'neutral'); }), { cls: 'small danger' })))) : h('p', { class: 'muted small' }, 'No mods installed. Mods are JSON files that add careers, items, activities and events. They are validated and never run code.'),
    h('div', { class: 'actions' }, btn('Install a mod file…', importMod, { cls: 'small', icon: svg(I.upload) }), btn('Install the example mod', async () => { await storage.installMod(EXAMPLE_MOD.id, EXAMPLE_MOD); modal({ title: 'Example mod installed', body: 'Restart BL to load "Coffee Culture".' }); }, { cls: 'small' })),
    h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: st.safeMode, onchange: (e: Event) => { st.safeMode = (e.target as HTMLInputElement).checked; persistSettings(); toast('Restart BL to apply safe mode.', 'neutral'); } }), 'Safe mode (start with all mods disabled)'),
    app.s?.mods?.length ? h('p', { class: 'muted small' }, `This life was started with: ${app.s.mods.join(', ')}`) : null);
}
