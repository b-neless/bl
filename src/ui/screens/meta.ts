// Title screen, saves, character creation, legacy, achievements, world and settings.
import type { Gender, GameState, ActiveChallenge, Person } from '../../engine/types.js';
import { ageOf, fullName, money, netWorth, relLabel, player } from '../../engine/core.js';
import { newGame, eligibleHeirs, continueAs, lifeSummaryLines, type NewLifeOpts } from '../../engine/sim.js';
import { migrate } from '../../engine/migrate.js';
import { medNewLifeDialog } from './medieval.js';
import { romeNewLifeDialog } from './rome.js';
import { norseNewLifeDialog } from './norse.js';
import { greekNewLifeDialog } from './greek.js';
import { byzNewLifeDialog } from './byzantine.js';
import { abbNewLifeDialog } from './abbasid.js';
import { maliNewLifeDialog } from './mali.js';
import { vijNewLifeDialog } from './vijayanagara.js';
import { songNewLifeDialog } from './song.js';
import { edoNewLifeDialog } from './edo.js';
import { azNewLifeDialog } from './aztec.js';
import { incaNewLifeDialog } from './inca.js';
import { vicNewLifeDialog } from './victorian.js';
import { westNewLifeDialog } from './frontier.js';
import { chiNewLifeDialog } from './chicago.js';
import { mjNewLifeDialog } from './meiji.js';
import { otNewLifeDialog } from './ottoman.js';
import { qgNewLifeDialog } from './qing.js';
import { ruNewLifeDialog } from './russia.js';
import { mgNewLifeDialog } from './mughal.js';
import { flNewLifeDialog } from './florence.js';
import { jsNewLifeDialog } from './joseon.js';
import { prNewLifeDialog } from './persia.js';
import { tdNewLifeDialog } from './tudor.js';
import { egNewLifeDialog } from './egypt.js';
import { bsNewLifeDialog } from './boston.js';
import { paNewLifeDialog } from './paris.js';
import { rjNewLifeDialog } from './rio.js';
import { mnNewLifeDialog } from './mongol.js';
import { amNewLifeDialog } from './amsterdam.js';
import { bbNewLifeDialog } from './babylon.js';
import { myNewLifeDialog } from './maya.js';
import { boNewLifeDialog } from './bombay.js';
import { hnNewLifeDialog } from './heian.js';
import { cardRow } from './phone.js';
import { logoMark } from '../art.js';
import { jobTitle } from '../../engine/career.js';
import { COUNTRIES, country } from '../../content/world.js';
import { TRAITS } from '../../content/catalog.js';
import { ACHIEVEMENTS } from '../../content/achievements.js';
import { dailyChallenge } from '../../content/challenges.js';
import { h, btn, svg, clear, ti, art, debounce, yr } from '../dom.js';
import { I } from '../icons.js';
import { app, S, P, modal, go, toast, saveNow, applySettings, persistSettings, DEFAULT_SETTINGS, ACCENTS, sfx, confirmRisky, type Theme } from '../app.js';
import { storage, validateSave, type SaveFile, type SaveMeta } from '../storage.js';
import { avatarSvg } from '../avatar.js';
import { logoSvg, flagSvg, skylineArt, eventArt, medalSvg, RARITY_COL, type Rarity } from '../art.js';
import { challengesDialog } from './challenges.js';
import { validateMod, EXAMPLE_MOD } from '../../engine/mods.js';
import { rarityOf, rarityPct, RARITY_NAME, ACH_ICON } from '../rarity.js';
import { confetti } from '../fx.js';
import { RATINGS, CONTENT_LABELS, prefsOf, applyPrefs, ratingOf, type ContentPrefs, type Rating } from '../../engine/content.js';

declare const BL_VERSION: string;
const VERSION = typeof BL_VERSION === 'string' ? BL_VERSION : 'dev';

// ------------------------------------------------------------ title & saves
function sample(id: string, gender: Gender, look: Partial<Person['look']>, extra: Partial<Person> = {}): Person {
  return { id, first: 'BL', last: '', gender, flags: {}, look: { skin: 2, hairStyle: 0, hairColor: 1, eyes: 0, face: 0, glasses: false, freckles: false, height: 170, balding: false, ...look }, stats: { happiness: 90, health: 90, smarts: 60, looks: 60 }, home: { kind: 'parents', rent: 0, label: '' }, ...extra } as unknown as Person;
}

export async function titleScreen(root: HTMLElement): Promise<void> {
  const saves = await storage.list().catch(() => [] as SaveMeta[]);
  const latest = saves[0];
  let latestP: { p: Person; age: number } | null = null;
  if (latest) { try { const f = await storage.load(latest.slot); if (f && validateSave(f)) { const st = migrate(f.state); const pp = player(st); latestP = { p: pp, age: ageOf(st, pp) }; } } catch { /* preview only */ } }
  clear(root);
  const line: [Person, number, string][] = [
    [sample('t-baby', 'female', { skin: 1, hairColor: 4 }), 1, 'Born'],
    [sample('t-kid', 'male', { skin: 5, hairStyle: 2, hairColor: 0 }), 9, 'Grow'],
    [sample('t-teen', 'female', { skin: 3, hairStyle: 1, hairColor: 3, freckles: true }), 17, 'Dream'],
    [sample('t-adult', 'male', { skin: 6, hairStyle: 5, hairColor: 0 }, { job: { trackId: 'analyst', level: 2 } as Person['job'] }), 34, 'Thrive'],
    [sample('t-elder', 'female', { skin: 2, hairStyle: 6, hairColor: 1, glasses: true }), 74, 'Legacy'],
  ];
  const day = dailyChallenge(new Date());
  if (app.settings.ui === 'phone') {
    root.appendChild(h('div', { class: 'title-screen game ph' }, h('div', { class: 'ph-card' }, h('div', { class: 'ph-band' }),
      h('header', { class: 'ph-head' }, h('span', { class: 'ph-logo', html: logoMark(46) }), h('span', { class: 'ph-word' }, 'BL LIFE'), h('span', { class: 'grow' })),
      h('section', { class: 'stage' }, h('div', { class: 'main' }, h('div', { class: 'screen ph-home' },
        h('div', { class: 'ph-title-hero' }, h('div', { class: 'lifeline', 'aria-hidden': 'true' }, line.map(([p, age, l], i) => h('div', { class: 'll', style: `--i:${i}` }, h('span', { html: avatarSvg(p, age, { size: 56 }) }), h('span', null, l)))),
          h('p', null, 'Live any life. Every choice echoes.')),
        h('div', { class: 'ph-list' },
          latest ? cardRow('▶️', latestP ? `Continue as ${latest.player.split(' ')[0]}` : 'Continue', `Age ${latest.age} · ${latest.year} · generation ${latest.generation}${latest.alive ? '' : ' · deceased'}`, () => void loadSlot(latest.slot)) : null,
          cardRow('👶', 'New Life', 'Start a brand-new life anywhere in the world', () => newLifeDialog()),
          cardRow('🏰', 'Medieval Life', 'England, 1340 — live day by day', () => medNewLifeDialog()),
          cardRow('🏛️', 'Roman Life', 'The Republic from 133 BC, or the Empire from AD 54', () => romeNewLifeDialog()),
          cardRow('🏺', 'Classical Athens', 'Athens, 480 BC — democracy, the phalanx, the theatre and Olympia', () => greekNewLifeDialog()),
          cardRow('☦️', 'Constantinople', 'AD 527 — Justinian, the Hippodrome, Hagia Sophia and the plague', () => byzNewLifeDialog()),
          cardRow('🌙', 'Abbasid Baghdad', 'AD 786 — Harun al-Rashid, the House of Wisdom, paper and poetry', () => abbNewLifeDialog()),
          cardRow('🏮', 'Song China', 'AD 1100 — Kaifeng, the examinations, paper money, and the fall of the north', () => songNewLifeDialog()),
          cardRow('🌾', 'The Mali empire', '1312 — Mansa Musa, gold and salt, Timbuktu and the Niger', () => maliNewLifeDialog()),
          cardRow('🛕', 'Vijayanagara', '1509 — Krishnadevaraya, the City of Victory, horses, diamonds and poets', () => vijNewLifeDialog()),
          cardRow('🦅', 'The Aztec empire', '1500 — Tenochtitlan, warriors and captives, the ball game, and the fall', () => azNewLifeDialog()),
          cardRow('🏔️', 'The Inca empire', '1500 — Cusco, the royal road, the quipus, and the coming of the strangers', () => incaNewLifeDialog()),
          cardRow('🎩', 'Victorian London', '1840 — fog and gaslight, the workhouse and the Empire, the vote and the Great War', () => vicNewLifeDialog()),
          cardRow('🤠', 'The American Frontier', '1850 — the gold rush, the wagon trains, the Civil War and the railroad', () => westNewLifeDialog()),
          cardRow('🎷', 'Chicago', '1920 — Prohibition and jazz, the Outfit, the Crash, the New Deal and the war', () => chiNewLifeDialog()),
          cardRow('🌸', 'Heian-kyō', 'AD 990 — the court ranks, poetry contests, kemari, the empresses’ ladies, Genji and the Minamoto', () => hnNewLifeDialog()),
          cardRow('🏭', 'Bombay', '1896 — the plague, the mills of Girangaon, the first films, Gandhi, the great strikes, Quit India and 1947', () => boNewLifeDialog()),
          cardRow('🌽', 'The Classic Maya', 'Tikal, AD 682 — the Long Count, the milpa, the painted cups, captives, Calakmul and the collapse', () => myNewLifeDialog()),
          cardRow('🏺', 'Old Babylon', '1792 BC — Hammurabi’s laws, the tablet house, caravans to Mari, Larsa, debt and the misharum', () => bbNewLifeDialog()),
          cardRow('⚓', 'Golden Age Amsterdam', '1620 — the East India Company, tulips, Rembrandt, De Ruyter, the Exchange and the disaster year', () => amNewLifeDialog()),
          cardRow('🐎', 'The Mongol Empire', '1206 — the herds, the yam, the naadam, the tümen, Karakorum, Baghdad and Kublai’s Khanbaliq', () => mnNewLifeDialog()),
          cardRow('🌴', 'Imperial Rio de Janeiro', '1850 — slavery and freedom, capoeira, the Paraguayan War, abolition, the Republic and samba', () => rjNewLifeDialog()),
          cardRow('🥖', 'Revolutionary Paris', '1780 — the price of bread, the Bastille, the Terror, the Grande Armée, the barricades and the Commune', () => paNewLifeDialog()),
          cardRow('🦅', 'Colonial Boston', '1760 — the Liberty Tree, the Tea Party, Lexington and Bunker Hill, freedom suits, whaling, Old Ironsides and the Lowell mills', () => bsNewLifeDialog()),
          cardRow('☀️', 'New Kingdom Egypt', '1350 BC — Akhenaten and the Aten, the Valley of the Kings, Ramesses the Great, Kadesh, the sea peoples and the tomb robbers', () => egNewLifeDialog()),
          cardRow('👑', 'Tudor London', '1530 — Henry VIII and the break with Rome, apprentices, the Globe, Drake, the Armada, the Civil War and the Great Fire', () => tdNewLifeDialog()),
          cardRow('🕌', 'Safavid Isfahan', '1598 — Shah Abbas’s “half the world”, the silk road, the zurkhaneh, the Afghan siege and the constitution', () => prNewLifeDialog()),
          cardRow('🏯', 'Joseon Korea', '1592 — the Japanese invasions, Admiral Yi, yangban and slaves, the examinations and the Donghak', () => jsNewLifeDialog()),
          cardRow('⚜️', 'Renaissance Florence', '1490 — the Medici, Savonarola, Machiavelli, the David, the siege and Galileo', () => flNewLifeDialog()),
          cardRow('🕌', 'Mughal Agra', '1600 — Akbar’s court, the Taj Mahal, the Peacock Throne, Aurangzeb, Nadir Shah and 1857', () => mgNewLifeDialog()),
          cardRow('🏰', 'St Petersburg', '1861 — the serfs freed, the Table of Ranks, the underground, 1917, the Terror and the siege', () => ruNewLifeDialog()),
          cardRow('🏮', 'Qing Canton', '1840 — the opium wars, the examination halls, the Taipings, Gold Mountain and 1911', () => qgNewLifeDialog()),
          cardRow('🕌', 'Ottoman Istanbul', '1850 — the Tanzimat, fires and fire brigades, the bazaar, the Young Turks, the Great War and the Republic', () => otNewLifeDialog()),
          cardRow('🎌', 'Meiji Japan', '1868 — the samurai’s end, silk mills and railways, the Diet, and the wars with China and Russia', () => mjNewLifeDialog()),
          cardRow('🏯', 'Edo Japan', '1700 — the shogun’s capital, kabuki, fires and the black ships', () => edoNewLifeDialog()),
          cardRow('🛶', 'Viking Life', 'Norway, AD 860 — raids, feuds and the voyages west', () => norseNewLifeDialog()),
          cardRow('💾', 'Saved Lives', saves.length ? `${saves.length} saved` : 'No saved lives yet', () => savesDialog(saves), undefined, saves.length ? undefined : 'No saved lives yet'),
          cardRow('🎯', 'Challenges', `Today: ${day.title}`, () => challengesDialog()),
          cardRow('📤', 'Import a Save', 'Load a life exported from another PC', () => importSave()),
          cardRow('⚙️', 'Settings', 'Sound, look and data', () => settingsDialog())),
        h('p', { class: 'title-foot' }, `${storage.mode === 'desktop' ? 'Saves are stored on this PC' : 'Saves are stored in this browser'} · version ${VERSION} · no ads, ever`)))))));
    return;
  }
  root.appendChild(h('div', { class: 'title-screen' },
    h('div', { class: 'title-wrap' },
      h('div', { class: 'title-hero' },
        h('div', { class: 'logo-big', html: logoSvg(92) }),
        h('p', { class: 'tagline' }, 'Live any life. Every choice echoes.'),
        h('div', { class: 'lifeline', 'aria-hidden': 'true' }, line.map(([p, age, l], i) => h('div', { class: 'll', style: `--i:${i}` }, h('span', { html: avatarSvg(p, age, { size: 64 + i * 8 > 96 ? 96 : 64 + i * 8 }) }), h('span', null, l))))),
      h('div', { class: 'title-menu' },
        latest ? h('button', { class: 'continue-card', onclick: () => void loadSlot(latest.slot) }, latestP ? h('span', { html: avatarSvg(latestP.p, latestP.age, { size: 64, dead: !latest.alive }) }) : ti(I.play, 'rgba(255,255,255,.25)', 'l'),
          h('span', null, h('small', null, 'Continue'), h('b', null, latest.player), h('span', null, `Age ${latest.age} · ${latest.year} · generation ${latest.generation}${latest.alive ? '' : ' · deceased'}`))) : null,
        btn('New life', () => newLifeDialog(), { cls: latest ? 'big gold block' : 'big primary block', icon: svg(I.plus) }),
        btn(`Load a saved life${saves.length ? ` (${saves.length})` : ''}`, () => savesDialog(saves), { cls: 'big block', icon: svg(I.save), disabled: saves.length ? false : 'No saved lives yet.' }),
        btn('Medieval Life — England, 1340', () => medNewLifeDialog(), { cls: 'big block', icon: svg(I.crown) }),
        btn('Roman Life — the Republic or the Empire', () => romeNewLifeDialog(), { cls: 'big block', icon: svg(I.building) }),
        btn('Classical Athens — 480 BC', () => greekNewLifeDialog(), { cls: 'big block', icon: svg(I.ballot) }),
        btn('Constantinople — AD 527', () => byzNewLifeDialog(), { cls: 'big block', icon: svg(I.crown) }),
        btn('Abbasid Baghdad — AD 786', () => abbNewLifeDialog(), { cls: 'big block', icon: svg(I.book) }),
        btn('Song China — AD 1100', () => songNewLifeDialog(), { cls: 'big block', icon: svg(I.book) }),
        btn('The Mali empire — 1312', () => maliNewLifeDialog(), { cls: 'big block', icon: svg(I.coin) }),
        btn('Vijayanagara — 1509', () => vijNewLifeDialog(), { cls: 'big block', icon: svg(I.building) }),
        btn('The Aztec empire — 1500', () => azNewLifeDialog(), { cls: 'big block', icon: svg(I.sun) }),
        btn('The Inca empire — 1500', () => incaNewLifeDialog(), { cls: 'big block', icon: svg(I.moon) }),
        btn('Victorian London — 1840', () => vicNewLifeDialog(), { cls: 'big block', icon: svg(I.building) }),
        btn('Edo Japan — 1700', () => edoNewLifeDialog(), { cls: 'big block', icon: svg(I.fire) }),
        btn('Viking Life — Norway, AD 860', () => norseNewLifeDialog(), { cls: 'big block', icon: svg(I.plane) }),
        btn('Challenges', () => challengesDialog(), { cls: 'big block', icon: svg(I.target) }),
        h('div', { class: 'row' }, btn('Import save', () => importSave(), { cls: 'ghost small', icon: svg(I.upload) }), h('span', { class: 'spacer' }), btn('Settings', () => settingsDialog(), { cls: 'ghost small', icon: svg(I.gear) })),
        h('button', { class: 'daily-teaser', onclick: () => challengesDialog() }, ti(I.target, 'var(--sky-d)'), h('span', null, h('small', null, 'Today’s challenge'), h('b', null, day.title))),
        h('p', { class: 'title-foot' }, `${storage.mode === 'desktop' ? 'Saves are stored on this PC' : 'Saves are stored in this browser'} · version ${VERSION} · no ads, ever`)))));
}

export async function loadSlot(slot: string): Promise<void> {
  try {
    const f = await storage.load(slot);
    if (!f || !validateSave(f)) throw new Error('This save file is missing or corrupted.');
    app.s = migrate(f.state);
    try { const tm = await storage.loadTimeline(slot) as GameState['chrono'] | null; if (tm && Array.isArray(tm.snaps) && !app.s.chrono.snaps.length) app.s.chrono = { ...app.s.chrono, ...tm }; } catch { /* the save still loads without its timeline */ }
    app.tmKey = `${slot}:${app.s.chrono.seq}:${app.s.chrono.snaps.length}`;
    app.slot = slot;
    app.saveName = f.meta.name;
    app.screen = app.s.era === 'medieval' ? 'day' : app.s.era === 'roman' ? 'forum' : app.s.era === 'viking' ? 'hall' : app.s.era === 'greek' ? 'agora' : app.s.era === 'byzantine' ? 'city' : app.s.era === 'abbasid' ? 'baghdad' : app.s.era === 'mali' ? 'mali' : app.s.era === 'vijayanagara' ? 'vijaya' : app.s.era === 'song' ? 'song' : app.s.era === 'edo' ? 'edo' : app.s.era === 'aztec' ? 'aztec' : app.s.era === 'inca' ? 'inca' : app.s.era === 'victorian' ? 'london' : app.s.era === 'frontier' ? 'frontier' : app.s.era === 'chicago' ? 'chicago' : app.s.era === 'meiji' ? 'meiji' : app.s.era === 'ottoman' ? 'istanbul' : app.s.era === 'qing' ? 'canton' : app.s.era === 'russia' ? 'petersburg' : app.s.era === 'mughal' ? 'agra' : app.s.era === 'florence' ? 'florence' : app.s.era === 'joseon' ? 'hanseong' : app.s.era === 'persia' ? 'isfahan' : app.s.era === 'tudor' ? 'tudor' : app.s.era === 'egypt' ? 'thebes' : app.s.era === 'boston' ? 'boston' : app.s.era === 'paris' ? 'paris' : app.s.era === 'rio' ? 'rio' : app.s.era === 'mongol' ? 'mongol' : app.s.era === 'amsterdam' ? 'amsterdam' : app.s.era === 'babylon' ? 'babylon' : app.s.era === 'maya' ? 'maya' : app.s.era === 'bombay' ? 'bombay' : app.s.era === 'heian' ? 'heian' : 'life';
    sfx('confirm');
    app.render();
  } catch (e) {
    modal({ title: 'Could not load', icon: I.warning, tone: 'bad', body: (e as Error).message });
  }
}

function newSlot(): string { return 'life-' + Date.now().toString(36); }

function savesDialog(saves: SaveMeta[]): void {
  const body = h('div', { class: 'list' }, saves.map((m) => h('div', { class: 'asset' },
    ti(m.alive ? I.user : I.tomb, m.alive ? 'var(--coral)' : 'var(--slate-d)', 'l'),
    h('div', { class: 'li-main' }, h('strong', null, m.name), h('small', null, `${m.player}, age ${m.age} · ${m.year} · generation ${m.generation}${m.alive ? '' : ' · deceased'} · saved ${new Date(m.savedAt).toLocaleString()}`)),
    h('div', { class: 'actions' },
      btn('Load', () => { document.querySelectorAll('.modal-wrap').forEach((w) => w.remove()); void loadSlot(m.slot); }, { cls: 'small primary' }),
      btn('Duplicate', async () => { const f = await storage.load(m.slot); if (f) { const slot = newSlot(); await storage.save({ meta: { ...f.meta, slot, name: f.meta.name + ' (copy)', savedAt: Date.now() }, state: f.state }); toast('Save duplicated', 'good'); document.querySelectorAll('.modal-wrap').forEach((w) => w.remove()); savesDialog(await storage.list()); } }, { cls: 'small', icon: svg(I.copy) }),
      btn('Export', async () => { const f = await storage.load(m.slot); if (f) exportFile(f); }, { cls: 'small', icon: svg(I.download) }),
      btn('Delete', () => confirmRisky(`Delete "${m.name}" permanently? A backup copy is kept on disk in the desktop app.`, async () => { await storage.remove(m.slot); toast('Save deleted', 'neutral'); document.querySelectorAll('.modal-wrap').forEach((w) => w.remove()); if (!app.s) void titleScreen(document.getElementById('app')!); }), { cls: 'small danger', icon: svg(I.trash) })))));
  modal({ title: 'Saved lives', icon: I.save, iconColour: 'var(--mint-d)', wide: true, body, actions: [{ label: 'Close' }] });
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
    } catch (e) { modal({ title: 'Import failed', icon: I.warning, tone: 'bad', body: (e as Error).message }); }
  };
  inp.click();
}

// ------------------------------------------------------------ new life (with a live preview of the family you will be born into)
export function newLifeDialog(challenge?: ActiveChallenge): void {
  const f = { royal: false, supernatural: false, first: '', last: '', gender: '' as Gender | '', country: '', city: '', year: 2026, wealth: '', mode: 'classic', difficulty: 'hard', startAge: 0, seed: '', traits: [] as string[] };
  let roll = (Math.random() * 2 ** 31) >>> 0;
  const seedOf = () => f.seed ? (Number(f.seed.replace(/\D/g, '').slice(0, 9)) || hashSeed(f.seed)) : roll;
  const opts = (): NewLifeOpts => ({
    ...(f.first ? { first: f.first } : {}), ...(f.last ? { last: f.last } : {}), ...(f.gender ? { gender: f.gender } : {}), ...(f.country ? { country: f.country } : {}), ...(f.city ? { city: f.city } : {}),
    birthYear: f.year, ...(f.wealth !== '' ? { wealth: Number(f.wealth) } : {}), startAge: f.startAge, ...(f.traits.length ? { traits: f.traits } : {}), seed: seedOf(),
    opts: { mode: f.mode as 'classic', difficulty: f.difficulty as 'normal', gambling: true, crime: true, supernatural: f.supernatural },
    royal: f.royal, ...(challenge ? { challenge: { ...challenge, done: [], started: f.year } } : {}),
  });
  const preview = h('div', { class: 'nl-preview', 'aria-live': 'polite' });
  const renderPreview = () => {
    let st: GameState;
    try { st = newGame(opts()); } catch { return; }
    const me = player(st);
    const parents = me.parents.map((id) => st.people[id]).filter((x): x is Person => !!x);
    const c = country(me.country);
    clear(preview);
    preview.append(h('div', { class: 'baby', html: avatarSvg(me, ageOf(st, me), { size: 150 }) }), h('b', null, fullName(me)),
      h('span', { class: 'row', style: 'justify-content:center' }, h('span', { html: flagSvg(me.country, 20) }), h('span', { class: 'muted' }, `${me.city}, ${c.name}`)),
      h('span', { class: 'chip' }, ['Struggling', 'Working-class', 'Middle-class', 'Affluent', 'Wealthy'][me.wealthClass] + ' family'),
      ...(parents.length ? [h('div', { class: 'parents' }, parents.map((o) => h('div', null, h('span', { html: avatarSvg(o, ageOf(st, o), { size: 56 }) }), h('small', null, `${o.first}, ${ageOf(st, o)}`), h('small', null, jobTitle(o) || 'Not working'))))] : []),
      btn('Re-roll family', () => { roll = (Math.random() * 2 ** 31) >>> 0; f.seed = ''; renderPreview(); sfx('click'); }, { cls: 'small', icon: svg(I.dice) }),
      h('p', { class: 'muted' }, 'This is exactly who you will be born as.'));
  };
  const refresh = debounce(renderPreview, 140);
  const countrySel = h('select', { 'aria-label': 'Country' }, h('option', { value: '' }, 'Random country'), COUNTRIES.map((c) => h('option', { value: c.id }, c.name))) as HTMLSelectElement;
  const citySel = h('select', { 'aria-label': 'City' }, h('option', { value: '' }, 'Random city')) as HTMLSelectElement;
  countrySel.onchange = () => { f.country = countrySel.value; f.city = ''; clear(citySel); citySel.appendChild(h('option', { value: '' }, 'Random city')); if (f.country) for (const c of country(f.country).cities) citySel.appendChild(h('option', { value: c }, c)); refresh(); };
  citySel.onchange = () => { f.city = citySel.value; refresh(); };
  const input = (label: string, key: 'first' | 'last' | 'seed', ph: string) => h('label', { class: 'field' }, label, h('input', { type: 'text', placeholder: ph, maxlength: '24', oninput: (e: Event) => { f[key] = (e.target as HTMLInputElement).value.trim(); refresh(); } }));
  const select = (label: string, options: [string, string][], on: (v: string) => void, def = '') => h('label', { class: 'field' }, label, h('select', { 'aria-label': label, onchange: (e: Event) => { on((e.target as HTMLSelectElement).value); refresh(); } }, options.map(([v, l]) => h('option', { value: v, selected: v === def }, l))));
  const traitBox = h('div', { class: 'chips selectable' }, TRAITS.map((t) => { const b = h('button', { class: 'chip', type: 'button', title: t.desc, onclick: () => { const i = f.traits.indexOf(t.id); if (i >= 0) f.traits.splice(i, 1); else if (f.traits.length < 3) f.traits.push(t.id); b.classList.toggle('on', f.traits.includes(t.id)); refresh(); } }, t.name); return b; }));
  const form = h('div', { class: 'form' },
    h('div', { class: 'grid2' }, input('First name', 'first', 'Random'), input('Surname', 'last', 'Random')),
    h('div', { class: 'grid2' }, select('Gender', [['', 'Random'], ['female', 'Female'], ['male', 'Male'], ['nonbinary', 'Non-binary']], (v) => { f.gender = v as Gender | ''; }), select('Family background', [['', 'Random'], ['0', 'Struggling'], ['1', 'Working class'], ['2', 'Middle class'], ['3', 'Affluent'], ['4', 'Wealthy']], (v) => { f.wealth = v; })),
    h('div', { class: 'grid2' }, h('label', { class: 'field' }, 'Country', countrySel), h('label', { class: 'field' }, 'City', citySel)),
    h('div', { class: 'grid2' }, select('Birth year (era)', [['2026', '2026 — present day'], ['2000', '2000'], ['1980', '1980'], ['1960', '1960'], ['1940', '1940'], ['1920', '1920'], ['2050', '2050 — near future']], (v) => { f.year = Number(v); }, '2026'),
      select('Start at age', [['0', 'Birth'], ['5', '5 — starting school'], ['18', '18 — adulthood'], ['30', '30']], (v) => { f.startAge = Number(v); }, '0')),
    h('div', { class: 'grid2' }, select('Mode', [['classic', 'Classic'], ['realistic', 'Realistic'], ['sandbox', 'Sandbox (editor on, no achievements)']], (v) => { f.mode = v; }, 'classic'),
      select('Difficulty', [['hard', 'Harsh — realistic (recommended)'], ['normal', 'Normal'], ['easy', 'Gentle']], (v) => { f.difficulty = v; }, 'hard')),
    (() => { const r = ratingOf(app.settings.content ?? RATINGS.mature.prefs); return h('p', { class: 'muted small nl-content' }, `🛡️ Content: ${r === 'custom' ? 'Custom' : RATINGS[r].name} — ${r === 'custom' ? 'your own mix' : RATINGS[r].desc.charAt(0).toLowerCase() + RATINGS[r].desc.slice(1)} Change it in Settings → Content & maturity.`); })(),
    h('label', { class: 'field' }, 'Personality (up to 3, or leave blank for random)', traitBox),
    input('Seed (optional — same seed, same world)', 'seed', 'Random'),
    h('label', { class: 'check', title: 'Adds an optional vampire storyline. Realistic lives are unaffected when this is off.' }, h('input', { type: 'checkbox', onchange: (e: Event) => { f.supernatural = (e.target as HTMLInputElement).checked; refresh(); } }), 'Supernatural world (optional vampire storyline)'),
    h('label', { class: 'check', title: 'Only in countries with a monarchy; a monarchy is chosen for you if needed.' }, h('input', { type: 'checkbox', onchange: (e: Event) => { f.royal = (e.target as HTMLInputElement).checked; refresh(); } }), 'Born into the royal family'),
    challenge ? h('div', { class: 'quest chal-card', style: '--c:var(--coral)' }, h('div', { class: 'q-head' }, ti(I.target, 'var(--coral)'), h('h3', null, challenge.title)), challenge.goals.map((g) => h('div', { class: 'goal' }, svg(I.star), h('span', null, g.text)))) : null);
  modal({ title: challenge ? 'Start a challenge life' : 'Create a new life', icon: I.baby, iconColour: 'var(--rose)', wide: true, body: h('div', { class: 'newlife' }, preview, form), actions: [{ label: 'Cancel' }, { label: 'Be born!', cls: 'primary', onClick: () => {
    const s = newGame(opts());
    if (f.mode === 'sandbox') s.sandboxUsed = false;
    startGame(s);
  } }] });
  renderPreview();
}
function hashSeed(t: string): number { let x = 7; for (const ch of t) x = (x * 31 + ch.charCodeAt(0)) >>> 0; return x; }

export function startGame(s: GameState): void {
  s.mods = [...app.activeMods];
  // new lives start with the content settings chosen in Settings (the supernatural mode is chosen per life)
  if (app.settings.content) { const keepGambling = s.opts.gambling; applyPrefs(s.opts, { ...app.settings.content, supernatural: undefined }); if (s.era === 'medieval') s.opts.gambling = keepGambling; }
  app.s = s;
  app.slot = newSlot();
  app.saveName = fullName(player(s));
  app.tmKey = '';
  app.screen = s.era === 'medieval' ? 'day' : s.era === 'roman' ? 'forum' : s.era === 'viking' ? 'hall' : s.era === 'greek' ? 'agora' : s.era === 'byzantine' ? 'city' : s.era === 'abbasid' ? 'baghdad' : s.era === 'mali' ? 'mali' : s.era === 'vijayanagara' ? 'vijaya' : s.era === 'song' ? 'song' : s.era === 'edo' ? 'edo' : s.era === 'aztec' ? 'aztec' : s.era === 'inca' ? 'inca' : s.era === 'victorian' ? 'london' : s.era === 'frontier' ? 'frontier' : s.era === 'chicago' ? 'chicago' : s.era === 'meiji' ? 'meiji' : s.era === 'ottoman' ? 'istanbul' : s.era === 'qing' ? 'canton' : s.era === 'russia' ? 'petersburg' : s.era === 'mughal' ? 'agra' : s.era === 'florence' ? 'florence' : s.era === 'joseon' ? 'hanseong' : s.era === 'persia' ? 'isfahan' : s.era === 'tudor' ? 'tudor' : s.era === 'egypt' ? 'thebes' : s.era === 'boston' ? 'boston' : s.era === 'paris' ? 'paris' : s.era === 'rio' ? 'rio' : s.era === 'mongol' ? 'mongol' : s.era === 'amsterdam' ? 'amsterdam' : s.era === 'babylon' ? 'babylon' : s.era === 'maya' ? 'maya' : s.era === 'bombay' ? 'bombay' : s.era === 'heian' ? 'heian' : 'life';
  app.profileId = '';
  sfx('birth');
  app.render();
  setTimeout(() => confetti(window.innerWidth / 2, window.innerHeight / 3, 50), 200);
  void saveNow(true);
}

// ------------------------------------------------------------ death & legacy
const SUMMARY_ICON: [RegExp, string, string][] = [[/^Education/, I.cap, 'var(--sky-d)'], [/^Career/, I.work, 'var(--amber-d)'], [/^Lifetime/, I.coin, 'var(--sun-d)'], [/^Children/, I.baby, 'var(--rose)'], [/^Criminal/, I.gavel, '#3B5174'], [/^Married/, I.rings, 'var(--rose-d)'], [/^Final/, I.pulse, 'var(--tomato-d)']];

export function deathScreen(): HTMLElement {
  const s = S(); const p = P();
  const d = s.death;
  const heirs = eligibleHeirs(s);
  const age = ageOf(s, p);
  const bio = s.journal.filter((y) => y.lines.some((l) => l.tone === 'big'));
  return h('div', { class: 'screen death' },
    h('div', { class: 'memorial' },
      h('div', { class: 'stone' }, h('span', { html: avatarSvg(p, age, { size: 110, dead: true }) }), h('div', { class: 'rip-t' }, 'R.I.P.')),
      h('div', null, h('p', { class: 'muted' }, 'In loving memory of'), h('h1', null, fullName(p)), h('p', { class: 'dates' }, `${yr(p.birthYear)} – ${yr(p.deathYear ?? s.year)} · aged ${age}`), h('p', { class: 'muted' }, `Cause of death: ${p.deathCause ?? 'unknown'}`), d ? h('p', { class: 'legacy' }, d.legacy) : null,
        h('div', { class: 'row', style: 'margin-top:10px' }, h('span', { class: 'chip gold' }, svg(I.chart), `Net worth ${money(s, d?.netWorth ?? netWorth(s, p))}`), h('span', { class: 'chip' }, svg(I.tree), `Generation ${s.generation}`)))),
    d?.medals.length ? h('div', { class: 'medals' }, d.medals.map((m) => h('span', { class: 'medal-pill' }, ti(I.medal, 'var(--sun-d)'), m))) : null,
    h('div', { class: 'section-title' }, ti(I.crown, 'var(--violet-d)', 's'), h('h3', null, 'Continue the family line')),
    heirs.length ? h('div', { class: 'heirs' }, heirs.map((o) => h('button', { class: 'heir list-item person', onclick: () => { continueAs(s, o.id); sfx('birth'); app.screen = 'life'; app.render(); void saveNow(true); } },
      h('span', { html: avatarSvg(o, ageOf(s, o), { size: 58 }) }), h('span', { class: 'li-main' }, h('b', null, fullName(o)), h('small', null, `${relLabel(p, o, p.rels[o.id]?.kind ?? 'child')} · age ${ageOf(s, o)}`), h('span', { class: 'inh' }, `Inherits ${money(s, d?.heirs.includes(o.id) ? d.inheritance : 0)}`)), svg(I.next)))) : h('div', { class: 'panel empty' }, h('p', null, 'There is no one left to carry on the family line.')),
    h('div', { class: 'actions', style: 'margin:14px 0' }, btn('Start a brand-new life', () => newLifeDialog(), { cls: heirs.length ? '' : 'primary', icon: svg(I.plus) }), btn('Family tree', () => go('tree'), { icon: svg(I.tree) }), btn('Main menu', () => { app.s = null; app.render(); }, { icon: svg(I.undo) })),
    h('div', { class: 'grid2' },
      h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.book, 'var(--sky-d)'), h('h3', null, 'Life summary')),
        h('div', { class: 'list' }, lifeSummaryLines(s, p).map((l) => { const m = SUMMARY_ICON.find(([re]) => re.test(l)); return h('div', { class: 'list-item' }, ti(m?.[1] ?? I.star, m?.[2] ?? 'var(--slate-d)', 's'), h('span', { class: 'li-main' }, h('small', null, l))); }))),
      h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.star, 'var(--sun-d)'), h('h3', null, 'Biography')), bio.length ? h('div', { class: 'bio' }, bio.map((y) => h('p', null, h('strong', null, `${y.year} · ${y.age}`), h('span', null, y.lines.filter((l) => l.tone === 'big').map((l) => l.t).join(' '))))) : h('p', { class: 'muted' }, 'A quiet life, lived on its own terms.'))));
}

// ------------------------------------------------------------ achievements
export function achievementsScreen(): HTMLElement {
  const s = S();
  const cats = [...new Set(ACHIEVEMENTS.map((a) => a.cat))];
  const got = Object.keys(s.achievements).length;
  const total = ACHIEVEMENTS.length;
  const circ = 2 * Math.PI * 46;
  const byR: Record<Rarity, [number, number]> = { common: [0, 0], rare: [0, 0], epic: [0, 0], legendary: [0, 0] };
  for (const a of ACHIEVEMENTS) { const r = rarityOf(a.id); byR[r][1]++; if (s.achievements[a.id] !== undefined) byR[r][0]++; }
  return h('div', { class: 'screen' },
    h('div', { class: 'ach-summary' },
      h('div', { class: 'big-ring', html: `<svg viewBox="0 0 110 110"><circle cx="55" cy="55" r="46" fill="none" stroke="var(--bg3)" stroke-width="10"/><circle cx="55" cy="55" r="46" fill="none" stroke="var(--sun)" stroke-width="10" stroke-linecap="round" stroke-dasharray="${circ.toFixed(1)}" stroke-dashoffset="${(circ * (1 - got / total)).toFixed(1)}"/></svg><div class="br-num">${got}<small>OF ${total}</small></div>` }),
      h('div', null, h('h2', null, 'Trophy room'), h('p', { class: 'muted' }, `Medals earned across this family line${s.sandboxUsed ? ' · sandbox edits used: achievements are paused' : ''}. Rarity shows how many simulated lives earn each one.`),
        h('div', { class: 'rarity-row' }, (Object.keys(byR) as Rarity[]).map((r) => h('span', null, h('i', { style: `background:${RARITY_COL[r][0]}` }), `${RARITY_NAME[r]} ${byR[r][0]}/${byR[r][1]}`))))),
    cats.map((c) => {
      const list = ACHIEVEMENTS.filter((a) => a.cat === c);
      const n = list.filter((a) => s.achievements[a.id] !== undefined).length;
      return h('div', null,
        h('div', { class: 'section-title' }, ti(ACH_ICON[c] ?? I.trophy, 'var(--sun-d)', 's'), h('h3', null, c), h('span', { class: 'cat-progress' }, h('span', { class: 'muted small' }, `${n}/${list.length}`), h('span', { class: 'bar' }, h('span', { class: 'bar-fill', style: `width:${(n / list.length) * 100}%;display:block;background:var(--sun)` })))),
        h('div', { class: 'ach-grid' }, list.map((a) => {
          const y = s.achievements[a.id];
          const hidden = a.hidden && y === undefined;
          const r = rarityOf(a.id);
          const pct = rarityPct(a.id);
          return h('div', { class: `ach ${y !== undefined ? 'got' : ''}`, style: `--rc:${RARITY_COL[r][0]}`, title: hidden ? 'Hidden achievement' : a.desc },
            h('span', { class: 'medal', html: medalSvg(r, hidden ? I.lock : ACH_ICON[a.cat] ?? I.trophy, 64, y === undefined) }),
            h('strong', null, hidden ? '???' : a.name), h('small', null, hidden ? 'Keep living to discover this.' : a.desc),
            h('span', { class: 'rar', style: `color:${RARITY_COL[r][0]}` }, `${RARITY_NAME[r]} · ${pct < 1 ? '<1' : pct}%`),
            y !== undefined ? h('span', { class: 'chip good' }, svg(I.check), String(y)) : null);
        })));
    }));
}

// ------------------------------------------------------------ world
export function worldScreen(): HTMLElement {
  const s = S(); const p = P();
  const c = country(p.country);
  const idx = s.econ.index.slice(-40);
  const max = Math.max(...idx), min = Math.min(...idx);
  const pts = idx.map((v, i) => `${((i / Math.max(1, idx.length - 1)) * 400).toFixed(1)},${(112 - ((v - min) / Math.max(1, max - min)) * 100).toFixed(1)}`).join(' ');
  const chart = h('div', { class: 'chart', html: `<svg viewBox="0 0 400 120" width="100%" height="150" preserveAspectRatio="none" role="img" aria-label="Market index chart"><polyline points="0,120 ${pts} 400,120" fill="var(--sky)" opacity=".14"/><polyline fill="none" stroke="var(--sky)" stroke-width="3" stroke-linejoin="round" vector-effect="non-scaling-stroke" points="${pts}"/></svg>` });
  const phase = s.econ.phase;
  const [ei, ec, et] = phase === 'boom' ? [I.sun, 'var(--sun-d)', 'Booming'] : phase === 'growth' ? [I.leaf, 'var(--mint-d)', 'Steady growth'] : phase === 'slowdown' ? [I.umbrella, 'var(--amber-d)', 'Slowing down'] : [I.storm, 'var(--tomato-d)', 'Recession'];
  const facts: [string, string, string, string][] = [
    [I.coin, 'var(--sun-d)', 'Currency', c.currency], [I.health, 'var(--tomato-d)', 'Healthcare', c.universalHealth ? 'Universal' : 'Insurance-based'],
    [I.crown, '#B8862F', 'Government', c.monarchy ? 'Constitutional monarchy' : 'Republic'], [I.car, 'var(--sky-d)', 'Driving age', String(c.driveAge)],
    [I.coffee, 'var(--amber-d)', 'Drinking age', String(c.drinkAge)], [I.hourglass, 'var(--teal-d)', 'Pension age', String(c.retireAge)],
    [I.cap, 'var(--violet-d)', 'University', c.tuition ? `About ${money(s, Math.round(c.tuition * c.fx * s.econ.priceLevel * 100))}/yr` : 'Free or nominal'],
  ];
  return h('div', { class: 'screen' },
    h('div', { class: 'country-hero' }, art(skylineArt(p.country)),
      h('div', { class: 'ch-body' }, h('span', { html: flagSvg(p.country, 54) }), h('h1', null, c.name), h('p', { class: 'muted' }, `You live in ${p.city}. Other cities: ${c.cities.filter((x) => x !== p.city).slice(0, 6).join(', ')}.`))),
    h('div', { class: 'kv' }, facts.map(([ic, col, k, v]) => h('div', null, ti(ic, col, 's'), h('div', null, h('small', null, k), h('strong', null, v))))),
    h('p', { class: 'disclaimer' }, 'Country rules are simplified for gameplay and may not reflect current law.'),
    h('div', { class: 'grid2', style: 'margin-top:14px' },
      h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.chart, 'var(--sky-d)'), h('h3', null, 'Economy')), h('div', { class: 'weather' }, ti(ei, ec), h('div', null, h('b', null, et), h('span', { class: 'muted small' }, `Inflation ${(s.econ.inflation * 100).toFixed(1)}% · base rate ${(s.econ.rate * 100).toFixed(1)}%`))), chart, h('p', { class: 'muted small' }, 'BL World Index — last 40 years')),
      h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.megaphone, 'var(--coral)'), h('h3', null, 'Headlines')), s.econ.headlines.length ? h('ul', { class: 'news' }, [...s.econ.headlines].reverse().slice(0, 25).map((x) => h('li', null, h('span', { class: 'yr' }, String(x.y)), h('span', null, x.t)))) : h('p', { class: 'muted' }, 'Nothing newsworthy yet.'))));
}

// ------------------------------------------------------------ settings
export function settingsScreen(): HTMLElement { return settingsBody(true); }
export function settingsDialog(): void { modal({ title: 'Settings', icon: I.gear, iconColour: 'var(--slate-d)', wide: true, body: settingsBody(false), actions: [{ label: 'Done', cls: 'primary' }] }); }

const THEMES: [Theme, string, string[]][] = [['pine', 'Pine', ['#0A2427', '#143F45', '#FF6B4A']], ['day', 'Daylight', ['#D9EDE7', '#FFFFFF', '#FF6B4A']], ['oled', 'OLED black', ['#000000', '#0D1718', '#FF6B4A']], ['contrast', 'High contrast', ['#000000', '#FFFFFF', '#FFE14D']]];

function settingsBody(inGame: boolean): HTMLElement {
  const st = app.settings;
  const set = <K extends keyof typeof st>(k: K, v: (typeof st)[K]) => { st[k] = v; applySettings(); persistSettings(); };
  const range = (label: string, val: number, on: (v: number) => void, min = 0, max = 1, step = 0.05) => h('label', { class: 'range' }, h('span', null, label), h('input', { type: 'range', min: String(min), max: String(max), step: String(step), value: String(val), oninput: (e: Event) => on(Number((e.target as HTMLInputElement).value)) }));
  const check = (label: string, val: boolean, on: (v: boolean) => void, hint = '') => h('label', { class: 'check', title: hint }, h('input', { type: 'checkbox', checked: val, onchange: (e: Event) => on((e.target as HTMLInputElement).checked) }), label);
  const s = app.s;
  const rerender = () => { if (inGame) app.render(); else { document.querySelectorAll('.modal-wrap').forEach((w) => w.remove()); settingsDialog(); } };
  return h('div', { class: inGame ? 'screen settings' : 'settings' },
    h('div', { class: 'grid2' },
      h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.palette, 'var(--coral)'), h('h3', null, 'Look & feel')),
        h('div', { class: 'seg', role: 'group', 'aria-label': 'Interface' }, ([['phone', 'Phone style'], ['dashboard', 'Dashboard (0.3)']] as const).map(([v, label]) => h('button', { class: st.ui === v ? 'on' : '', onclick: () => { set('ui', v); rerender(); } }, label))),
        h('div', { class: 'theme-pick seg' }, THEMES.map(([t, label, cols]) => h('button', { class: st.theme === t ? 'on' : '', onclick: () => { set('theme', t); rerender(); } }, h('span', { class: 'tp', style: `background:${cols[0]}` }, h('i', { style: `background:${cols[1]}` }), h('i', { style: `background:${cols[2]}` })), label))),
        h('h4', null, 'Signature colour'),
        h('div', { class: 'swatches' }, ACCENTS.map(([n, c]) => h('button', { class: `swatch ${st.accent === c ? 'on' : ''}`, style: `background:${c}`, title: n, 'aria-label': `${n} accent colour`, onclick: () => { set('accent', c); rerender(); } }))),
        range('Text size', st.fontScale, (v) => set('fontScale', v), 0.85, 1.4, 0.05),
        check('Compact layout', st.compact, (v) => set('compact', v)),
        check('Reduce motion', st.reducedMotion, (v) => set('reducedMotion', v), 'Turns off non-essential animation'),
        check('Vibration on supported devices', st.haptics, (v) => set('haptics', v)),
        check('Show stat-change breakdowns', st.showBreakdown, (v) => set('showBreakdown', v)),
        check('Ask before risky actions', st.confirmRisky, (v) => set('confirmRisky', v))),
      h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.sound, 'var(--violet-d)'), h('h3', null, 'Audio')),
        range('Master volume', st.volumes.master, (v) => { st.volumes.master = v; set('volumes', st.volumes); }),
        range('Interface sounds', st.volumes.ui, (v) => { st.volumes.ui = v; set('volumes', st.volumes); }),
        range('Event sounds', st.volumes.events, (v) => { st.volumes.events = v; set('volumes', st.volumes); }),
        range('Mini-game sounds', st.volumes.minigame, (v) => { st.volumes.minigame = v; set('volumes', st.volumes); }),
        range('Ambient music', st.volumes.music, (v) => { st.volumes.music = v; set('volumes', st.volumes); }),
        btn('Test sound', () => sfx('achievement'), { cls: 'small', icon: svg(I.sound) }))),
    h('div', { class: 'grid2', style: 'margin-top:14px' },
      h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.gear, 'var(--teal-d)'), h('h3', null, 'Gameplay')),
        check('Autosave after every change', st.autosave, (v) => set('autosave', v)),
        s ? h('p', { class: 'muted small' }, `Mode: ${s.opts.mode} · Difficulty: ${s.opts.difficulty} · Seed: ${s.seed}`) : null,
        h('h4', null, 'Keyboard shortcuts'), h('table', { class: 'table keys' }, h('tbody', null, [['Space / Enter', 'Age up one year'], ['1–9', 'Pick a choice in a dialog'], ['Esc', 'Close dialog / go back'], ['Ctrl + S', 'Save'], ['Ctrl + K or /', 'Search everything'], ['Alt + 1…0', 'Jump between screens'], ['F1', 'Settings']].map(([k, v]) => h('tr', null, h('td', null, h('kbd', null, k!)), h('td', null, v!)))))),
      contentPanel(),
      h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.save, 'var(--mint-d)'), h('h3', null, 'Data')),
        s ? h('div', { class: 'actions' }, btn('Save now', () => void saveNow(), { icon: svg(I.save), cls: 'small good' }), btn('Export this life', () => exportFile({ meta: { slot: app.slot, name: app.saveName, player: fullName(P()), age: ageOf(S(), P()), year: S().year, generation: S().generation, savedAt: Date.now(), version: S().v, alive: P().alive }, state: S() }), { icon: svg(I.download), cls: 'small' })) : null,
        btn('Reset preferences', () => confirmRisky('Reset all settings to their defaults?', () => { app.settings = structuredClone(DEFAULT_SETTINGS); applySettings(); persistSettings(); rerender(); }), { cls: 'small' }),
        h('h4', null, 'Mods'), modsPanel(),
        h('h4', null, 'About'), h('p', { class: 'muted small' }, `BL ${VERSION}. Offline, ad-free and open source. Fonts: Montserrat and DM Sans (SIL Open Font License). All art is original vector work.`))));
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
        modal({ title: 'Mod installed', icon: I.check, tone: 'good', body: `"${v.mod.name}" was installed. Restart BL to load it.` });
      } catch (e) { modal({ title: 'Mod rejected', icon: I.warning, tone: 'bad', body: (e as Error).message }); }
    };
    inp.click();
  };
  return h('div', null,
    reports.length ? h('div', { class: 'list' }, reports.map((r) => h('div', { class: 'asset' },
      ti(r.ok ? I.check : I.warning, r.ok ? 'var(--mint-d)' : 'var(--tomato-d)', 's'),
      h('div', { class: 'li-main' }, h('strong', null, `${r.name} ${r.version}`), h('small', null, r.ok ? (r.enabled ? `Active — ${r.counts || 'loaded'}` : 'Disabled') : r.errors.slice(0, 3).join(' · '))),
      h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: st.mods[r.id] !== false, onchange: (e: Event) => { st.mods = { ...st.mods, [r.id]: (e.target as HTMLInputElement).checked }; persistSettings(); toast('Restart BL to apply mod changes.', 'neutral'); } }), 'On'),
      btn('Remove', () => confirmRisky(`Remove the mod "${r.name}"?`, async () => { await storage.removeMod(r.file); toast('Mod removed — restart BL to apply.', 'neutral'); }), { cls: 'small danger' })))) : h('p', { class: 'muted small' }, 'No mods installed. Mods are JSON files that add careers, items, activities and events. They are validated and never run code.'),
    h('div', { class: 'actions', style: 'margin-top:8px' }, btn('Install a mod file…', importMod, { cls: 'small', icon: svg(I.upload) }), btn('Install the example mod', async () => { await storage.installMod(EXAMPLE_MOD.id, EXAMPLE_MOD); modal({ title: 'Example mod installed', icon: I.check, tone: 'good', body: 'Restart BL to load "Coffee Culture".' }); }, { cls: 'small' })),
    h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: st.safeMode, onchange: (e: Event) => { st.safeMode = (e.target as HTMLInputElement).checked; persistSettings(); toast('Restart BL to apply safe mode.', 'neutral'); } }), 'Safe mode (start with all mods disabled)'),
    app.s?.mods?.length ? h('p', { class: 'muted small' }, `This life was started with: ${app.s.mods.join(', ')}`) : null);
}

void eventArt;

// ------------------------------------------------------------ content & maturity
function contentPanel(): HTMLElement {
  const s = app.s;
  const rerender = () => app.render();
  const block = (title: string, cur: ContentPrefs, set: (c: Partial<ContentPrefs>) => void, note: string) => {
    const r = ratingOf(cur);
    return h('div', { class: 'content-block' },
      h('h4', null, title), h('p', { class: 'muted small' }, note),
      h('div', { class: 'seg pa-seg' }, (Object.keys(RATINGS) as Rating[]).map((k) => h('button', { type: 'button', class: r === k ? 'on' : '', title: RATINGS[k].desc, onclick: () => { set({ ...RATINGS[k].prefs, supernatural: cur.supernatural }); rerender(); } }, RATINGS[k].name)), r === 'custom' ? h('button', { type: 'button', class: 'on', disabled: true }, 'Custom') : null),
      h('p', { class: 'muted small' }, r === 'custom' ? 'Your own mix.' : RATINGS[r].desc),
      (Object.keys(CONTENT_LABELS) as (keyof ContentPrefs)[]).filter((k) => k !== 'supernatural').map((k) => h('label', { class: 'check', title: CONTENT_LABELS[k][1] },
        h('input', { type: 'checkbox', checked: k === 'violence' ? cur.violence === 'full' : !!cur[k], onchange: (e: Event) => { const v = (e.target as HTMLInputElement).checked; set(k === 'violence' ? { violence: v ? 'full' : 'mild' } : { [k]: v } as Partial<ContentPrefs>); rerender(); } }),
        h('span', null, h('b', null, CONTENT_LABELS[k][0]), h('small', { class: 'muted', style: 'display:block' }, CONTENT_LABELS[k][1])))));
  };
  const defaults: ContentPrefs = app.settings.content ?? { ...RATINGS.mature.prefs };
  return h('div', { class: 'panel content-panel' }, h('div', { class: 'panel-head' }, ti(I.shield, 'var(--teal-d)'), h('h3', null, 'Content & maturity')),
    h('div', { class: 'content-wrap' },
      s ? block('This life', prefsOf(s.opts), (c) => applyPrefs(s.opts, c), 'Changes take effect straight away.') : null,
      block('New lives', defaults, (c) => { app.settings.content = { ...defaults, ...c }; persistSettings(); }, 'What every new life starts with, in any era.')));
}