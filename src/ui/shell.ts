import { emojiOf } from './emoji.js';
import { medSkipUI, medHudMeters, medHeader } from './screens/medieval.js';
import { romeAgeUI, romeHeader } from './screens/rome.js';
import { norseAgeUI, norseHeader } from './screens/norse.js';
import { greekAgeUI, greekHeader } from './screens/greek.js';
import { byzAgeUI, byzHeader } from './screens/byzantine.js';
import { abbAgeUI, abbHeader } from './screens/abbasid.js';
import { maliAgeUI, maliHeader } from './screens/mali.js';
import { vijAgeUI, vijHeader } from './screens/vijayanagara.js';
import { songAgeUI, songHeader } from './screens/song.js';
import { edoAgeUI, edoHeader } from './screens/edo.js';
import { azAgeUI, azHeader } from './screens/aztec.js';
import { incaAgeUI, incaHeader } from './screens/inca.js';
import { vicAgeUI, vicHeader } from './screens/victorian.js';
import { westAgeUI, westHeader } from './screens/frontier.js';
import { chiAgeUI, chiHeader } from './screens/chicago.js';
import { mjAgeUI, mjHeader } from './screens/meiji.js';
import { otAgeUI, otHeader } from './screens/ottoman.js';
import { qgAgeUI, qgHeader } from './screens/qing.js';
import { ruAgeUI, ruHeader } from './screens/russia.js';
import { mgAgeUI, mgHeader } from './screens/mughal.js';
import { flAgeUI, flHeader } from './screens/florence.js';
import { jsAgeUI, jsHeader } from './screens/joseon.js';
import { prAgeUI, prHeader } from './screens/persia.js';
import { tdAgeUI, tdHeader } from './screens/tudor.js';
import { egAgeUI, egHeader } from './screens/egypt.js';
import { bsAgeUI, bsHeader } from './screens/boston.js';
import { paAgeUI, paHeader } from './screens/paris.js';
import { rjAgeUI, rjHeader } from './screens/rio.js';
import { mnAgeUI, mnHeader } from './screens/mongol.js';
import { amAgeUI, amHeader } from './screens/amsterdam.js';
import { bbAgeUI, bbHeader } from './screens/babylon.js';
import { myAgeUI, myHeader } from './screens/maya.js';
import { boAgeUI, boHeader } from './screens/bombay.js';
import { hnAgeUI, hnHeader } from './screens/heian.js';
import { occupation as vicOccupation } from '../engine/victorian/life.js';
import { occupation as westOccupation } from '../engine/frontier/life.js';
import { occupation as chiOccupation } from '../engine/chicago/life.js';
import { occupation as mjOccupation } from '../engine/meiji/life.js';
import { occupation as otOccupation } from '../engine/ottoman/life.js';
import { occupation as qgOccupation } from '../engine/qing/life.js';
import { occupation as ruOccupation } from '../engine/russia/life.js';
import { occupation as mgOccupation } from '../engine/mughal/life.js';
import { occupation as flOccupation } from '../engine/florence/life.js';
import { occupation as jsOccupation } from '../engine/joseon/life.js';
import { occupation as prOccupation } from '../engine/persia/life.js';
import { occupation as tdOccupation } from '../engine/tudor/life.js';
import { occupation as egOccupation } from '../engine/egypt/life.js';
import { occupation as bsOccupation } from '../engine/boston/life.js';
import { occupation as paOccupation } from '../engine/paris/life.js';
import { occupation as rjOccupation } from '../engine/rio/life.js';
import { occupation as mnOccupation } from '../engine/mongol/life.js';
import { occupation as amOccupation } from '../engine/amsterdam/life.js';
import { occupation as bbOccupation } from '../engine/babylon/life.js';
import { occupation as myOccupation } from '../engine/maya/life.js';
import { occupation as boOccupation } from '../engine/bombay/life.js';
import { occupation as hnOccupation } from '../engine/heian/life.js';
import { occupation as incaOccupation } from '../engine/inca/life.js';
import { occupation as azOccupation } from '../engine/aztec/life.js';
import { occupation as edoOccupation } from '../engine/edo/life.js';
import { occupation as songOccupation } from '../engine/song/life.js';
import { occupation as vijOccupation } from '../engine/vijayanagara/life.js';
import { occupation as maliOccupation } from '../engine/mali/life.js';
import { occupation as abbOccupation } from '../engine/abbasid/life.js';
import { occupation as byzOccupation } from '../engine/byzantine/life.js';
// The persistent game shell: navigation, HUD, Age Up dock and mobile bars.
// It is built once per loaded life and then updated in place, so values can
// animate from their previous state instead of being redrawn from scratch.
import type { GameState, Person } from '../engine/types.js';
import { ageOf, fullName, money, netWorth } from '../engine/core.js';
import { jobTitle } from '../engine/career.js';
import { country } from '../content/world.js';
import { h, svg, ti } from './dom.js';
import { I, STAT_ICON } from './icons.js';
import { app, S, P, ageUp, skipAhead, go, showPending, saveNow, sfx } from './app.js';
import { avatarSvg, exprFor, MOOD_BG } from './avatar.js';
import { flagSvg, logoMark } from './art.js';
import { countUp, floatDelta } from './fx.js';
import { stageFor } from './classify.js';

export interface NavItem { id: string; label: string; title: string; icon: string; c: string; group: number; desc: string }
const MODERN_NAV: NavItem[] = [
  { id: 'life', label: 'Life', title: 'Your Story', icon: I.life, c: 'var(--coral)', group: 0, desc: 'Your life, year by year' },
  { id: 'character', label: 'Me', title: 'Character', icon: I.user, c: 'var(--sky-d)', group: 0, desc: 'Stats, traits and skills' },
  { id: 'work', label: 'Work', title: 'Occupation', icon: I.work, c: 'var(--amber-d)', group: 0, desc: 'School, jobs and careers' },
  { id: 'people', label: 'People', title: 'Relationships', icon: I.heart, c: 'var(--rose-d)', group: 0, desc: 'Family, love and friends' },
  { id: 'activities', label: 'Activities', title: 'Activities', icon: I.spark, c: 'var(--violet-d)', group: 0, desc: 'Things to do this year' },
  { id: 'health', label: 'Health', title: 'Health', icon: I.health, c: 'var(--tomato-d)', group: 1, desc: 'Doctors and conditions' },
  { id: 'money', label: 'Money', title: 'Finances', icon: I.wallet, c: 'var(--sun-d)', group: 1, desc: 'Cash, investments, loans' },
  { id: 'assets', label: 'Assets', title: 'Assets', icon: I.home, c: 'var(--teal-d)', group: 1, desc: 'Homes, cars and stuff' },
  { id: 'business', label: 'Business', title: 'Business', icon: I.store, c: '#2E9E62', group: 1, desc: 'Found and run companies' },
  { id: 'today', label: 'Today', title: 'Live Today', icon: I.calendar, c: 'var(--sky-d)', group: 1, desc: 'Live day by day: needs, weather, choices' },
  { id: 'phone', label: 'Phone', title: 'Phone', icon: I.phone, c: 'var(--coral)', group: 1, desc: 'Messages, feed, channel and dating' },
  { id: 'bag', label: 'Stuff', title: 'Possessions & Home', icon: I.bag, c: 'var(--slate-d)', group: 1, desc: 'What you carry and what is in each room' },
  { id: 'build', label: 'Build', title: 'Floor Plans & Building', icon: I.hammer, c: '#B86B2E', group: 2, desc: 'Draw rooms, extend, convert, or build a house from scratch' },
  { id: 'town', label: 'Shops', title: 'Shops in Town', icon: I.building, c: 'var(--amber-d)', group: 2, desc: 'Real shops with limited stock' },
  { id: 'travel', label: 'Travel', title: 'Travel', icon: I.plane, c: 'var(--sky-d)', group: 2, desc: 'A world map, trips and places you’ve been' },
  { id: 'justice', label: 'Legal', title: 'Police & Courts', icon: I.police, c: '#3B5174', group: 2, desc: 'Your court case, investigations and crimes against you' },
  { id: 'auctions', label: 'Auctions', title: 'Auction Rooms', icon: I.hammer, c: 'var(--violet-d)', group: 2, desc: 'Lots, storage units and appraisals' },
  { id: 'fame', label: 'Fame', title: 'Fame & Fans', icon: I.star, c: 'var(--sun-d)', group: 2, desc: 'Reach, image, fans, paparazzi and brand deals' },
  { id: 'tree', label: 'Family', title: 'Family Tree', icon: I.tree, c: '#D9763A', group: 2, desc: 'Your family line' },
  { id: 'world', label: 'World', title: 'World', icon: I.globe, c: 'var(--sky-d)', group: 2, desc: 'Country and economy' },
  { id: 'challenges', label: 'Challenges', title: 'Challenges', icon: I.target, c: '#D94E8F', group: 2, desc: 'Daily and weekly goals' },
  { id: 'achievements', label: 'Awards', title: 'Achievements', icon: I.trophy, c: 'var(--sun-d)', group: 2, desc: 'Medals you have earned' },
  { id: 'infinity', label: 'Infinity', title: 'Infinity Mode', icon: I.bolt, c: 'var(--violet-d)', group: 2, desc: 'Optional sandbox: cheats, editors, presets' },
  { id: 'time', label: 'Time', title: 'Time Machine', icon: I.hourglass, c: 'var(--sky-d)', group: 2, desc: 'Rewind, checkpoints, timelines' },
  { id: 'settings', label: 'Settings', title: 'Settings', icon: I.gear, c: 'var(--slate-d)', group: 2, desc: 'Sound, look and data' },
];
const MED_NAV: NavItem[] = [
  { id: 'day', label: 'Today', title: 'Today', icon: I.sun, c: 'var(--coral)', group: 0, desc: 'Where you are, what to do' },
  { id: 'farm', label: 'Farm', title: 'Fields & Beasts', icon: I.leaf, c: '#5E8C31', group: 0, desc: 'Your strips, crops and animals' },
  { id: 'village', label: 'Village', title: 'The Village', icon: I.store, c: 'var(--amber-d)', group: 0, desc: 'Market, manor and standing' },
  { id: 'people', label: 'People', title: 'People', icon: I.heart, c: 'var(--rose-d)', group: 0, desc: 'Household and neighbours' },
  { id: 'bag', label: 'Stuff', title: 'Possessions & Cottage', icon: I.bag, c: 'var(--slate-d)', group: 0, desc: 'Stores, tools, clothes' },
  { id: 'life', label: 'Story', title: 'Your Story', icon: I.book, c: 'var(--violet-d)', group: 1, desc: 'Your life, year by year' },
  { id: 'character', label: 'Me', title: 'Character', icon: I.user, c: 'var(--sky-d)', group: 1, desc: 'Stats, traits and skills' },
  { id: 'tree', label: 'Family', title: 'Family Tree', icon: I.tree, c: '#D9763A', group: 2, desc: 'Your family line' },
  { id: 'achievements', label: 'Awards', title: 'Achievements', icon: I.trophy, c: 'var(--sun-d)', group: 2, desc: 'Medals you have earned' },
  { id: 'infinity', label: 'Infinity', title: 'Infinity Mode', icon: I.bolt, c: 'var(--violet-d)', group: 2, desc: 'Optional sandbox: cheats, editors, presets' },
  { id: 'time', label: 'Time', title: 'Time Machine', icon: I.hourglass, c: 'var(--sky-d)', group: 2, desc: 'Rewind days and years' },
  { id: 'settings', label: 'Settings', title: 'Settings', icon: I.gear, c: 'var(--slate-d)', group: 2, desc: 'Sound, look and data' },
];
const ROME_NAV: NavItem[] = [
  { id: 'forum', label: 'Forum', title: 'The Forum', icon: I.building, c: 'var(--coral)', group: 0, desc: 'This year: work, patrons, the city, the legions, the arena' },
  { id: 'people', label: 'People', title: 'People', icon: I.heart, c: 'var(--rose-d)', group: 0, desc: 'Family, patron, friends' },
  { id: 'life', label: 'Story', title: 'Your Story', icon: I.book, c: 'var(--violet-d)', group: 0, desc: 'Your life, year by year' },
  { id: 'character', label: 'Me', title: 'Character', icon: I.user, c: 'var(--sky-d)', group: 1, desc: 'Stats, traits and skills' },
  { id: 'tree', label: 'Family', title: 'Family Tree', icon: I.tree, c: '#D9763A', group: 2, desc: 'Your family line' },
  { id: 'achievements', label: 'Awards', title: 'Achievements', icon: I.trophy, c: 'var(--sun-d)', group: 2, desc: 'Medals you have earned' },
  { id: 'infinity', label: 'Infinity', title: 'Infinity Mode', icon: I.bolt, c: 'var(--violet-d)', group: 2, desc: 'Optional sandbox: cheats, editors, presets' },
  { id: 'time', label: 'Time', title: 'Time Machine', icon: I.hourglass, c: 'var(--sky-d)', group: 2, desc: 'Rewind years' },
  { id: 'settings', label: 'Settings', title: 'Settings', icon: I.gear, c: 'var(--slate-d)', group: 2, desc: 'Sound, look and data' },
];
const NORSE_NAV: NavItem[] = [
  { id: 'hall', label: 'Hall', title: 'The Hall', icon: I.home, c: '#8B5A2B', group: 0, desc: 'This year: the farm, the sea, feuds, gods and the west' },
  { id: 'people', label: 'People', title: 'People', icon: I.heart, c: 'var(--rose-d)', group: 0, desc: 'Kin, chieftain, neighbours and enemies' },
  { id: 'life', label: 'Saga', title: 'Your Saga', icon: I.book, c: 'var(--violet-d)', group: 0, desc: 'Your life, year by year' },
  { id: 'character', label: 'Me', title: 'Character', icon: I.user, c: 'var(--sky-d)', group: 1, desc: 'Stats, traits and skills' },
  { id: 'tree', label: 'Family', title: 'Family Tree', icon: I.tree, c: '#D9763A', group: 2, desc: 'Your family line' },
  { id: 'achievements', label: 'Awards', title: 'Achievements', icon: I.trophy, c: 'var(--sun-d)', group: 2, desc: 'Medals you have earned' },
  { id: 'infinity', label: 'Infinity', title: 'Infinity Mode', icon: I.bolt, c: 'var(--violet-d)', group: 2, desc: 'Optional sandbox: cheats, editors, presets' },
  { id: 'time', label: 'Time', title: 'Time Machine', icon: I.hourglass, c: 'var(--sky-d)', group: 2, desc: 'Rewind years' },
  { id: 'settings', label: 'Settings', title: 'Settings', icon: I.gear, c: 'var(--slate-d)', group: 2, desc: 'Sound, look and data' },
];
const GREEK_NAV: NavItem[] = [
  { id: 'agora', label: 'Agora', title: 'The Agora', icon: I.building, c: '#2F6FB5', group: 0, desc: 'This year: work, the polis, war, the gods and the games' },
  { id: 'people', label: 'People', title: 'People', icon: I.heart, c: 'var(--rose-d)', group: 0, desc: 'Household, friends and the great men' },
  { id: 'life', label: 'Story', title: 'Your Story', icon: I.book, c: 'var(--violet-d)', group: 0, desc: 'Your life, year by year' },
  { id: 'character', label: 'Me', title: 'Character', icon: I.user, c: 'var(--sky-d)', group: 1, desc: 'Stats, traits and skills' },
  { id: 'tree', label: 'Family', title: 'Family Tree', icon: I.tree, c: '#D9763A', group: 2, desc: 'Your family line' },
  { id: 'achievements', label: 'Awards', title: 'Achievements', icon: I.trophy, c: 'var(--sun-d)', group: 2, desc: 'Medals you have earned' },
  { id: 'infinity', label: 'Infinity', title: 'Infinity Mode', icon: I.bolt, c: 'var(--violet-d)', group: 2, desc: 'Optional sandbox: cheats, editors, presets' },
  { id: 'time', label: 'Time', title: 'Time Machine', icon: I.hourglass, c: 'var(--sky-d)', group: 2, desc: 'Rewind years' },
  { id: 'settings', label: 'Settings', title: 'Settings', icon: I.gear, c: 'var(--slate-d)', group: 2, desc: 'Sound, look and data' },
];
const BYZ_NAV: NavItem[] = [
  { id: 'city', label: 'City', title: 'The City', icon: I.building, c: '#7A3E9D', group: 0, desc: 'This year: work, careers, the Hippodrome, war and faith' },
  ...GREEK_NAV.slice(1),
];
const ABB_NAV: NavItem[] = [
  { id: 'baghdad', label: 'Baghdad', title: 'Baghdad', icon: I.building, c: '#1F7A6E', group: 0, desc: 'This year: work, learning, careers, war and faith' },
  ...GREEK_NAV.slice(1),
];
const MALI_NAV: NavItem[] = [
  { id: 'mali', label: 'Home', title: 'Home', icon: I.home, c: '#B8860B', group: 0, desc: 'This year: work, faith, serving the Mansa, war and family' },
  ...GREEK_NAV.slice(1),
];
const VIJ_NAV: NavItem[] = [
  { id: 'vijaya', label: 'City', title: 'The City of Victory', icon: I.building, c: '#9A3412', group: 0, desc: 'This year: work, serving the Raya, war, festivals and family' },
  ...GREEK_NAV.slice(1),
];
const SONG_NAV: NavItem[] = [
  { id: 'song', label: 'City', title: 'The Capital', icon: I.book, c: '#B91C1C', group: 0, desc: 'This year: work, the examinations, serving the state, war and the city' },
  ...GREEK_NAV.slice(1),
];
const EDO_NAV: NavItem[] = [
  { id: 'edo', label: 'Edo', title: 'Edo', icon: I.fire, c: '#1E3A8A', group: 0, desc: 'This year: work, careers, the fire brigade and the floating world' },
  ...GREEK_NAV.slice(1),
];
const AZ_NAV: NavItem[] = [
  { id: 'aztec', label: 'City', title: 'The city', icon: I.sun, c: '#0F766E', group: 0, desc: 'This year: work, war, temples, the ball court and the city' },
  ...GREEK_NAV.slice(1),
];
const INCA_NAV: NavItem[] = [
  { id: 'inca', label: 'Cusco', title: 'Cusco', icon: I.moon, c: '#B45309', group: 0, desc: 'This year: work, serving the Inca, war, the royal road and the city' },
  ...GREEK_NAV.slice(1),
];
const VIC_NAV: NavItem[] = [
  { id: 'london', label: 'London', title: 'London', icon: I.building, c: '#334155', group: 0, desc: 'This year: work, careers, war, votes and the city' },
  ...GREEK_NAV.slice(1),
];
const WEST_NAV: NavItem[] = [
  { id: 'frontier', label: 'The West', title: 'The West', icon: I.sun, c: '#B45309', group: 0, desc: 'This year: work, going west, the gold fields, careers, war and the town' },
  ...GREEK_NAV.slice(1),
];
const CHI_NAV: NavItem[] = [
  { id: 'chicago', label: 'Chicago', title: 'Chicago', icon: I.music, c: '#7C2D12', group: 0, desc: 'This year: work, money, careers, the Outfit, war and the town' },
  ...GREEK_NAV.slice(1),
];
const MJ_NAV: NavItem[] = [
  { id: 'meiji', label: 'Japan', title: 'Japan', icon: I.flag, c: '#B91C1C', group: 0, desc: 'This year: work, moving on, careers, war and the town' },
  ...GREEK_NAV.slice(1),
];
const OT_NAV: NavItem[] = [
  { id: 'istanbul', label: 'Istanbul', title: 'Istanbul', icon: I.moon, c: '#991B1B', group: 0, desc: 'This year: work, the bazaar, the fire brigades, careers, war and the town' },
  ...GREEK_NAV.slice(1),
];
const QG_NAV: NavItem[] = [
  { id: 'canton', label: 'Canton', title: 'Canton', icon: I.book, c: '#B45309', group: 0, desc: 'This year: work, the examinations, the river, going abroad, rebellion and war' },
  ...GREEK_NAV.slice(1),
];
const RU_NAV: NavItem[] = [
  { id: 'petersburg', label: 'Petersburg', title: 'Petersburg', icon: I.star, c: '#1E3A8A', group: 0, desc: 'This year: work, the underground, careers, war and the town' },
  ...GREEK_NAV.slice(1),
];
const MG_NAV: NavItem[] = [
  { id: 'agra', label: 'Agra', title: 'Agra', icon: I.crown, c: '#B45309', group: 0, desc: 'This year: work, the court, careers, war, faith and the town' },
  ...GREEK_NAV.slice(1),
];
const FL_NAV: NavItem[] = [
  { id: 'florence', label: 'Florence', title: 'Florence', icon: I.palette, c: '#7F1D1D', group: 0, desc: 'This year: work, the city, careers, war and the town' },
  ...GREEK_NAV.slice(1),
];
const JS_NAV: NavItem[] = [
  { id: 'hanseong', label: 'Hanseong', title: 'Hanseong', icon: I.book, c: '#065F46', group: 0, desc: 'This year: work, examinations, careers, war, faith and the town' },
  ...GREEK_NAV.slice(1),
];
const PR_NAV: NavItem[] = [
  { id: 'isfahan', label: 'Isfahan', title: 'Isfahan', icon: I.gem, c: '#1E40AF', group: 0, desc: 'This year: work, the zurkhaneh, the court, careers, war and the town' },
  ...GREEK_NAV.slice(1),
];
const TD_NAV: NavItem[] = [
  { id: 'tudor', label: 'London', title: 'London', icon: I.crown, c: '#7F1D1D', group: 0, desc: 'This year: work, apprenticeship, the playhouse, careers, war, faith and the town' },
  ...GREEK_NAV.slice(1),
];
const EG_NAV: NavItem[] = [
  { id: 'thebes', label: 'Thebes', title: 'Thebes', icon: I.sun, c: '#B45309', group: 0, desc: 'This year: work, the tomb, the river, careers, war, the gods and eternity' },
  ...GREEK_NAV.slice(1),
];
const BS_NAV: NavItem[] = [
  { id: 'boston', label: 'Boston', title: 'Boston', icon: I.flag, c: '#1E3A8A', group: 0, desc: 'This year: work, the town and the cause, careers, war, faith and the town' },
  ...GREEK_NAV.slice(1),
];
const PA_NAV: NavItem[] = [
  { id: 'paris', label: 'Paris', title: 'Paris', icon: I.fire, c: '#B91C1C', group: 0, desc: 'This year: work, the Revolution, careers, war, faith and the town' },
  ...GREEK_NAV.slice(1),
];
const RJ_NAV: NavItem[] = [
  { id: 'rio', label: 'Rio', title: 'Rio de Janeiro', icon: I.music, c: '#047857', group: 0, desc: 'This year: work, the city, careers, war, faith and the town' },
  ...GREEK_NAV.slice(1),
];
const HN_NAV: NavItem[] = [
  { id: 'heian', label: 'The capital', title: 'The capital', icon: I.moon, c: '#6D28D9', group: 0, desc: 'This year: work, the court, faith, careers and war' },
  ...GREEK_NAV.slice(1),
];
const BO_NAV: NavItem[] = [
  { id: 'bombay', label: 'The city', title: 'The city', icon: I.building, c: '#C2410C', group: 0, desc: 'This year: work, the city, careers and the movement' },
  ...GREEK_NAV.slice(1),
];
const MY_NAV: NavItem[] = [
  { id: 'maya', label: 'The city', title: 'The city', icon: I.leaf, c: '#15803D', group: 0, desc: 'This year: work, the milpa, the gods, careers and war' },
  ...GREEK_NAV.slice(1),
];
const BB_NAV: NavItem[] = [
  { id: 'babylon', label: 'The city', title: 'The city', icon: I.book, c: '#7C2D12', group: 0, desc: 'This year: work, freedom and debt, the temple, careers and war' },
  ...GREEK_NAV.slice(1),
];
const AM_NAV: NavItem[] = [
  { id: 'amsterdam', label: 'The city', title: 'The city', icon: I.coin, c: '#1E40AF', group: 0, desc: 'This year: work, the Exchange, the town, careers, war and faith' },
  ...GREEK_NAV.slice(1),
];
const MN_NAV: NavItem[] = [
  { id: 'mongol', label: 'The camp', title: 'The camp', icon: I.shield, c: '#92400E', group: 0, desc: 'This year: work, the herd, the naadam, careers, war and faith' },
  ...GREEK_NAV.slice(1),
];
/** The live navigation list (switched in place when the era changes). */
export const NAV: NavItem[] = [...MODERN_NAV];
let navEra = 'modern';
export function setNavEra(era: string): void { if (era === navEra) return; navEra = era; NAV.splice(0, NAV.length, ...(era === 'medieval' ? MED_NAV : era === 'roman' ? ROME_NAV : era === 'viking' ? NORSE_NAV : era === 'greek' ? GREEK_NAV : era === 'byzantine' ? BYZ_NAV : era === 'abbasid' ? ABB_NAV : era === 'mali' ? MALI_NAV : era === 'vijayanagara' ? VIJ_NAV : era === 'song' ? SONG_NAV : era === 'edo' ? EDO_NAV : era === 'aztec' ? AZ_NAV : era === 'inca' ? INCA_NAV : era === 'victorian' ? VIC_NAV : era === 'frontier' ? WEST_NAV : era === 'chicago' ? CHI_NAV : era === 'meiji' ? MJ_NAV : era === 'ottoman' ? OT_NAV : era === 'qing' ? QG_NAV : era === 'russia' ? RU_NAV : era === 'mughal' ? MG_NAV : era === 'florence' ? FL_NAV : era === 'joseon' ? JS_NAV : era === 'persia' ? PR_NAV : era === 'tudor' ? TD_NAV : era === 'egypt' ? EG_NAV : era === 'boston' ? BS_NAV : era === 'paris' ? PA_NAV : era === 'rio' ? RJ_NAV : era === 'mongol' ? MN_NAV : era === 'amsterdam' ? AM_NAV : era === 'babylon' ? BB_NAV : era === 'maya' ? MY_NAV : era === 'bombay' ? BO_NAV : era === 'heian' ? HN_NAV : MODERN_NAV)); }
export function shellEra(): string { return shellMountedEra; }
let shellMountedEra = '';
export const navOf = (id: string): NavItem => NAV.find((n) => n.id === id) ?? (id === 'death' ? { id, label: 'Legacy', title: 'Legacy', icon: I.tomb, c: 'var(--violet-d)', group: 9, desc: '' } : NAV[0]!);

// ------------------------------------------------------------ gauges
const STAT_COLOUR: Record<string, string> = { happiness: 'var(--sun)', health: 'var(--tomato)', smarts: 'var(--sky)', looks: 'var(--rose)' };
const STAT_LABEL: Record<string, string> = { happiness: 'Happy', health: 'Health', smarts: 'Smarts', looks: 'Looks' };
const STAT_HELP: Record<string, string> = { happiness: 'Happiness — how content you feel', health: 'Health — reaching zero is fatal', smarts: 'Smarts — helps school, work and decisions', looks: 'Looks — matters in dating and some careers' };
const CIRC = 2 * Math.PI * 24;
function bandColour(v: number): string { return v < 20 ? 'var(--tomato)' : v < 40 ? 'var(--amber)' : v < 60 ? 'var(--sun)' : v < 80 ? '#9BD35A' : 'var(--mint)'; }

interface Gauge { el: HTMLElement; set: (v: number, delta?: number) => void }
function gauge(key: string): Gauge {
  const val = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
  val.setAttribute('class', 'val'); val.setAttribute('cx', '29'); val.setAttribute('cy', '29'); val.setAttribute('r', '24');
  val.setAttribute('stroke-dasharray', CIRC.toFixed(1)); val.setAttribute('stroke-dashoffset', CIRC.toFixed(1));
  const ring = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  ring.setAttribute('class', 'r'); ring.setAttribute('viewBox', '0 0 58 58');
  ring.innerHTML = '<circle class="trk" cx="29" cy="29" r="24"/>';
  ring.appendChild(val);
  const num = h('span', { class: 'g-num' }, '0');
  const el = h('div', { class: 'gauge', role: 'meter', 'aria-label': STAT_HELP[key] ?? key, 'aria-valuemin': '0', 'aria-valuemax': '100', title: STAT_HELP[key] ?? key, style: `--gi:${STAT_COLOUR[key]}` },
    h('div', { class: 'ring' }, ring, h('span', { class: 'g-ic' }, svg(STAT_ICON[key] ?? I.star))), num, h('span', { class: 'g-lbl' }, STAT_LABEL[key] ?? key));
  let cur = -1;
  return {
    el,
    set(v: number, delta?: number) {
      el.setAttribute('aria-valuenow', String(v));
      val.setAttribute('stroke-dashoffset', (CIRC * (1 - Math.max(0, Math.min(100, v)) / 100)).toFixed(1));
      el.style.setProperty('--g', bandColour(v));
      el.classList.toggle('crit', v < 20);
      countUp(num, cur < 0 ? v : cur, v, String, 600);
      if (delta && cur >= 0) floatDelta(el, `${delta > 0 ? '+' : ''}${delta}`, delta > 0);
      cur = v;
    },
  };
}

// ------------------------------------------------------------ shell state
interface Shell {
  game: HTMLElement; main: HTMLElement; rail: HTMLElement; hud: HTMLElement; hudM: HTMLElement; dock: HTMLElement; tabbar: HTMLElement;
  head: { icon: HTMLElement; title: HTMLElement; sub: HTMLElement };
  portrait: HTMLElement; portraitM: HTMLElement; ageOdo: HTMLElement; ageM: HTMLElement; name: HTMLElement; nameM: HTMLElement; sub: HTMLElement; subM: HTMLElement;
  gauges: Record<string, Gauge>; gaugesM: Record<string, Gauge>;
  cash: HTMLElement; cashBox: HTMLElement; worth: HTMLElement; worthBox: HTMLElement; cashM: HTMLElement;
  meters: HTMLElement; status: HTMLElement;
  ageBtn: HTMLButtonElement; fab: HTMLButtonElement; ff: HTMLElement;
  last: { id: string; age: number; cash: number; worth: number; avatar: string; screen: string };
}
let shell: Shell | null = null;

export function shellMounted(root: HTMLElement): boolean { return !!shell && root.contains(shell.game); }
export function mainEl(): HTMLElement | null { return shell?.main ?? null; }
export function lastScreen(): string { return shell?.last.screen ?? ''; }
export function setLastScreen(s: string): void { if (shell) shell.last.screen = s; }

function navButton(n: NavItem, i: number): HTMLElement {
  return h('button', { class: 'nav-item', 'data-nav': n.id, style: `--c:${n.c}`, title: `${n.title} (Alt+${(i + 1) % 10})`, onclick: () => { app.profileId = ''; closeMenus(); go(n.id); } },
    h('span', { class: 'nav-ic' }, svg(n.icon)), h('span', null, n.label));
}

function tileButton(label: string, icon: string, c: string, on: () => void, active = false): HTMLElement {
  return h('button', { class: `tile-btn ${active ? 'active' : ''}`, style: `--c:${c}`, onclick: () => { closeMenus(); on(); } }, ti(icon, c), h('span', null, label));
}

function moreTiles(all: boolean): HTMLElement[] {
  const items = NAV.filter((n) => all ? !['life', 'work', 'people', 'day', 'farm', 'forum', 'hall', 'agora'].includes(n.id) || (navEra !== 'modern' && n.id === 'life') : n.group === 2);
  return [
    ...items.map((n) => tileButton(n.label === 'Me' ? 'Character' : n.label, n.icon, n.c, () => { app.profileId = ''; go(n.id); }, app.screen === n.id)),
    tileButton('Search', I.search, 'var(--slate-d)', () => openSearchHook()),
    tileButton('Save', I.save, 'var(--mint-d)', () => void saveNow()),
    tileButton('Main menu', I.undo, 'var(--slate-d)', () => { void saveNow(true); app.s = null; app.render(); }),
  ];
}

let openSearchHook: () => void = () => {};
export function setSearchHook(fn: () => void): void { openSearchHook = fn; }

function closeMenus(): void { document.querySelectorAll('.flyout-wrap, .sheet-wrap').forEach((e) => e.remove()); }
function openFlyout(): void {
  if (document.querySelector('.flyout-wrap')) { closeMenus(); return; }
  sfx('click');
  const wrap = h('div', { class: 'flyout-wrap', onclick: (e: MouseEvent) => { if (e.target === wrap) closeMenus(); } },
    h('div', { class: 'flyout', role: 'menu' }, h('h4', null, 'More'), h('div', { class: 'tile-grid' }, moreTiles(false))));
  document.body.appendChild(wrap);
}
export function openSheet(): void {
  closeMenus();
  sfx('click');
  const wrap = h('div', { class: 'sheet-wrap', onclick: (e: MouseEvent) => { if (e.target === wrap) closeMenus(); } },
    h('div', { class: 'sheet', role: 'menu' }, h('div', { class: 'grab' }), h('div', { class: 'tile-grid' }, moreTiles(true))));
  document.body.appendChild(wrap);
}
export function menusOpen(): boolean { return !!document.querySelector('.flyout-wrap, .sheet-wrap'); }
export { closeMenus };

function ageAction(): void {
  const s = S();
  if (!P().alive) { go('death'); return; }
  if (s.era === 'medieval') { medSkipUI(1); return; }
  if (s.era === 'roman') { romeAgeUI(); return; }
  if (s.era === 'viking') { norseAgeUI(); return; }
  if (s.era === 'greek') { greekAgeUI(); return; }
  if (s.era === 'byzantine') { byzAgeUI(); return; }
  if (s.era === 'abbasid') { abbAgeUI(); return; }
  if (s.era === 'mali') { maliAgeUI(); return; }
  if (s.era === 'vijayanagara') { vijAgeUI(); return; }
  if (s.era === 'song') { songAgeUI(); return; }
  if (s.era === 'edo') { edoAgeUI(); return; }
  if (s.era === 'aztec') { azAgeUI(); return; }
  if (s.era === 'inca') { incaAgeUI(); return; }
  if (s.era === 'victorian') { vicAgeUI(); return; }
  if (s.era === 'frontier') { westAgeUI(); return; }
  if (s.era === 'chicago') { chiAgeUI(); return; }
  if (s.era === 'meiji') { mjAgeUI(); return; }
  if (s.era === 'ottoman') { otAgeUI(); return; }
  if (s.era === 'qing') { qgAgeUI(); return; }
  if (s.era === 'russia') { ruAgeUI(); return; }
  if (s.era === 'mughal') { mgAgeUI(); return; }
  if (s.era === 'florence') { flAgeUI(); return; }
  if (s.era === 'joseon') { jsAgeUI(); return; }
  if (s.era === 'persia') { prAgeUI(); return; }
  if (s.era === 'tudor') { tdAgeUI(); return; }
  if (s.era === 'egypt') { egAgeUI(); return; }
  if (s.era === 'boston') { bsAgeUI(); return; }
  if (s.era === 'paris') { paAgeUI(); return; }
  if (s.era === 'rio') { rjAgeUI(); return; }
  if (s.era === 'mongol') { mnAgeUI(); return; }
  if (s.era === 'amsterdam') { amAgeUI(); return; }
  if (s.era === 'babylon') { bbAgeUI(); return; }
  if (s.era === 'maya') { myAgeUI(); return; }
  if (s.era === 'bombay') { boAgeUI(); return; }
  if (s.era === 'heian') { hnAgeUI(); return; }
  if (s.pending.length) showPending(); else ageUp();
}

export function mountShell(root: HTMLElement): void {
  root.replaceChildren();
  const gauges: Record<string, Gauge> = {}, gaugesM: Record<string, Gauge> = {};
  for (const k of ['happiness', 'health', 'smarts', 'looks']) { gauges[k] = gauge(k); gaugesM[k] = gauge(k); }
  // rail
  const rail = h('nav', { class: 'rail', 'aria-label': 'Main navigation' },
    h('button', { class: 'brand', 'aria-label': 'Main menu', title: 'Main menu', onclick: () => { void saveNow(true); app.s = null; app.render(); }, html: logoMark(46) }),
    NAV.filter((n) => n.group === 0).map((n) => navButton(n, NAV.indexOf(n))), h('span', { class: 'rail-sep' }),
    NAV.filter((n) => n.group === 1).map((n) => navButton(n, NAV.indexOf(n))), h('span', { class: 'rail-sep' }),
    h('button', { class: 'nav-item', 'data-nav': 'more', style: '--c:var(--slate-d)', title: 'More', onclick: openFlyout }, h('span', { class: 'nav-ic' }, svg(I.grid)), h('span', null, 'More')),
    h('span', { class: 'grow' }));
  // stage
  const headIcon = h('span', { class: 'ti' });
  const headTitle = h('h1', null, '');
  const headSub = h('div', { class: 'sh-sub' });
  const main = h('main', { id: 'main', class: 'main', tabindex: '-1' });
  const ageBtn = h('button', { class: 'age-btn', type: 'button', 'aria-label': 'Age up one year (Space)', onclick: ageAction }) as HTMLButtonElement;
  const med = navEra === 'medieval';
  const vik = navEra === 'viking';
  const grk = navEra === 'greek';
  const bz = navEra === 'byzantine';
  const ab = navEra === 'abbasid';
  const ml = navEra === 'mali';
  const vj = navEra === 'vijayanagara';
  const sg = navEra === 'song';
  const ed = navEra === 'edo';
  const az = navEra === 'aztec';
  const ic = navEra === 'inca';
  const vi = navEra === 'victorian';
  const fw = navEra === 'frontier';
  const cg = navEra === 'chicago';
  const mj = navEra === 'meiji';
  const ot = navEra === 'ottoman';
  const qg = navEra === 'qing';
  const ru = navEra === 'russia';
  const mg = navEra === 'mughal';
  const fl = navEra === 'florence';
  const js = navEra === 'joseon';
  const pr = navEra === 'persia';
  const td = navEra === 'tudor';
  const eg = navEra === 'egypt';
  const bo = navEra === 'boston';
  const pa = navEra === 'paris';
  const rj = navEra === 'rio';
  const mo = navEra === 'mongol';
  const am = navEra === 'amsterdam';
  const bb = navEra === 'babylon';
  const my = navEra === 'maya';
  const bm = navEra === 'bombay';
  const hn = navEra === 'heian';
  const rom = navEra === 'roman' || vik || grk || bz || ab || ml || vj || sg || ed || az || ic || vi || fw || cg || mj || ot || qg || ru || mg || fl || js || pr || td || eg || bo || pa || rj || mo || am || bb || my || bm || hn;
  const ff = rom ? h('div', { class: 'ff' }) : med
    ? h('div', { class: 'ff' }, h('span', { class: 'ff-label' }, 'Days'), ([[7, '7'], [30, '30'], [90, '90']] as const).map(([n, l]) => h('button', { class: 'ff-btn', title: `Let ${n} days pass on your routine — stops at anything that needs you`, onclick: () => medSkipUI(n) }, svg(I.forward), l)))
    : h('div', { class: 'ff' }, h('span', { class: 'ff-label' }, 'Skip'), [3, 5, 10].map((n) => h('button', { class: 'ff-btn', title: `Advance up to ${n} years — stops at anything that needs you`, onclick: () => skipAhead(n) }, svg(I.forward), String(n))));
  const dock = h('div', { class: 'dock' }, ff, ageBtn,
    h('div', { class: 'quick' }, (vik ? [['hall', I.home, '#8B5A2B', 'Hall'], ['people', I.heart, 'var(--rose)', 'People'], ['life', I.book, 'var(--violet)', 'Saga']] : grk ? [['agora', I.building, '#2F6FB5', 'Agora'], ['people', I.heart, 'var(--rose)', 'People'], ['life', I.book, 'var(--violet)', 'Story']] : bz ? [['city', I.building, '#7A3E9D', 'City'], ['people', I.heart, 'var(--rose)', 'People'], ['life', I.book, 'var(--violet)', 'Story']] : ab ? [['baghdad', I.building, '#1F7A6E', 'Baghdad'], ['people', I.heart, 'var(--rose)', 'People'], ['life', I.book, 'var(--violet)', 'Story']] : ml ? [['mali', I.home, '#B8860B', 'Home'], ['people', I.heart, 'var(--rose)', 'People'], ['life', I.book, 'var(--violet)', 'Story']] : vj ? [['vijaya', I.building, '#9A3412', 'City'], ['people', I.heart, 'var(--rose)', 'People'], ['life', I.book, 'var(--violet)', 'Story']] : sg ? [['song', I.book, '#B91C1C', 'City'], ['people', I.heart, 'var(--rose)', 'People'], ['life', I.book, 'var(--violet)', 'Story']] : ed ? [['edo', I.fire, '#1E3A8A', 'Edo'], ['people', I.heart, 'var(--rose)', 'People'], ['life', I.book, 'var(--violet)', 'Story']] : az ? [['aztec', I.sun, '#0F766E', 'City'], ['people', I.heart, 'var(--rose)', 'People'], ['life', I.book, 'var(--violet)', 'Story']] : ic ? [['inca', I.moon, '#B45309', 'Cusco'], ['people', I.heart, 'var(--rose)', 'People'], ['life', I.book, 'var(--violet)', 'Story']] : hn ? [['heian', I.moon, '#6D28D9', 'The capital'], ['people', I.heart, 'var(--rose)', 'People'], ['life', I.book, 'var(--violet)', 'Story']] : bm ? [['bombay', I.building, '#C2410C', 'The city'], ['people', I.heart, 'var(--rose)', 'People'], ['life', I.book, 'var(--violet)', 'Story']] : my ? [['maya', I.leaf, '#15803D', 'The city'], ['people', I.heart, 'var(--rose)', 'People'], ['life', I.book, 'var(--violet)', 'Story']] : bb ? [['babylon', I.book, '#7C2D12', 'The city'], ['people', I.heart, 'var(--rose)', 'People'], ['life', I.book, 'var(--violet)', 'Story']] : am ? [['amsterdam', I.coin, '#1E40AF', 'The city'], ['people', I.heart, 'var(--rose)', 'People'], ['life', I.book, 'var(--violet)', 'Story']] : mo ? [['mongol', I.shield, '#92400E', 'The camp'], ['people', I.heart, 'var(--rose)', 'People'], ['life', I.book, 'var(--violet)', 'Story']] : rj ? [['rio', I.music, '#047857', 'Rio'], ['people', I.heart, 'var(--rose)', 'People'], ['life', I.book, 'var(--violet)', 'Story']] : pa ? [['paris', I.fire, '#B91C1C', 'Paris'], ['people', I.heart, 'var(--rose)', 'People'], ['life', I.book, 'var(--violet)', 'Story']] : bo ? [['boston', I.flag, '#1E3A8A', 'Boston'], ['people', I.heart, 'var(--rose)', 'People'], ['life', I.book, 'var(--violet)', 'Story']] : eg ? [['thebes', I.sun, '#B45309', 'Thebes'], ['people', I.heart, 'var(--rose)', 'People'], ['life', I.book, 'var(--violet)', 'Story']] : td ? [['tudor', I.crown, '#7F1D1D', 'London'], ['people', I.heart, 'var(--rose)', 'People'], ['life', I.book, 'var(--violet)', 'Story']] : pr ? [['isfahan', I.gem, '#1E40AF', 'Isfahan'], ['people', I.heart, 'var(--rose)', 'People'], ['life', I.book, 'var(--violet)', 'Story']] : js ? [['hanseong', I.book, '#065F46', 'Hanseong'], ['people', I.heart, 'var(--rose)', 'People'], ['life', I.book, 'var(--violet)', 'Story']] : fl ? [['florence', I.palette, '#7F1D1D', 'Florence'], ['people', I.heart, 'var(--rose)', 'People'], ['life', I.book, 'var(--violet)', 'Story']] : mg ? [['agra', I.crown, '#B45309', 'Agra'], ['people', I.heart, 'var(--rose)', 'People'], ['life', I.book, 'var(--violet)', 'Story']] : ru ? [['petersburg', I.star, '#1E3A8A', 'Petersburg'], ['people', I.heart, 'var(--rose)', 'People'], ['life', I.book, 'var(--violet)', 'Story']] : qg ? [['canton', I.book, '#B45309', 'Canton'], ['people', I.heart, 'var(--rose)', 'People'], ['life', I.book, 'var(--violet)', 'Story']] : ot ? [['istanbul', I.moon, '#991B1B', 'Istanbul'], ['people', I.heart, 'var(--rose)', 'People'], ['life', I.book, 'var(--violet)', 'Story']] : mj ? [['meiji', I.flag, '#B91C1C', 'Japan'], ['people', I.heart, 'var(--rose)', 'People'], ['life', I.book, 'var(--violet)', 'Story']] : cg ? [['chicago', I.music, '#7C2D12', 'Chicago'], ['people', I.heart, 'var(--rose)', 'People'], ['life', I.book, 'var(--violet)', 'Story']] : fw ? [['frontier', I.sun, '#B45309', 'The West'], ['people', I.heart, 'var(--rose)', 'People'], ['life', I.book, 'var(--violet)', 'Story']] : vi ? [['london', I.building, '#334155', 'London'], ['people', I.heart, 'var(--rose)', 'People'], ['life', I.book, 'var(--violet)', 'Story']] : rom ? [['forum', I.building, 'var(--coral)', 'Forum'], ['people', I.heart, 'var(--rose)', 'People'], ['life', I.book, 'var(--violet)', 'Story']] : med ? [['farm', I.leaf, '#5E8C31', 'Fields & beasts'], ['people', I.heart, 'var(--rose)', 'People'], ['village', I.store, 'var(--amber)', 'Village']] : [['activities', I.spark, 'var(--violet)', 'Activities'], ['people', I.heart, 'var(--rose)', 'Relationships'], ['work', I.work, 'var(--amber)', 'Occupation']]).map(([id, ic, c, t]) => h('button', { class: 'qa', style: `--c:${c}`, title: t!, 'aria-label': t!, onclick: () => { app.profileId = ''; go(id!); } }, svg(ic!)))));
  const stage = h('section', { class: 'stage' },
    h('header', { class: 'stage-head' }, headIcon, h('div', { class: 'sh-text' }, headTitle, headSub),
      h('button', { class: 'search-btn', onclick: () => openSearchHook(), 'aria-label': 'Search (Ctrl+K)' }, svg(I.search), h('span', null, 'Search'), h('kbd', null, 'Ctrl K')),
      h('button', { class: 'icon-btn', onclick: () => void saveNow(), 'aria-label': 'Save game', title: 'Save (Ctrl+S)' }, svg(I.save))),
    main, dock);
  // HUD
  const portrait = h('div', { class: 'pf' });
  const ageOdo = h('span', { class: 'odo' }, h('span', null, '0'));
  const name = h('div', { class: 'hud-name' });
  const sub = h('div', { class: 'hud-sub' });
  const cash = h('strong', null, '');
  const worth = h('strong', null, '');
  const cashBox = h('div', { class: 'cash', title: 'Cash in your current account' }, h('small', null, svg(I.coin), 'Cash'), cash);
  const worthBox = h('div', { title: 'Everything you own minus everything you owe' }, h('small', null, svg(I.chart), 'Net worth'), worth);
  const meters = h('div', { class: 'hud-meters' });
  const status = h('div', { class: 'status' });
  const hud = h('aside', { class: 'hud', 'aria-label': 'Character status' },
    h('div', { class: 'hud-card' }, h('button', { class: 'hud-portrait', 'aria-label': 'Open character sheet', onclick: () => go('character') }, portrait, h('span', { class: 'age-badge', 'aria-hidden': 'true' }, ageOdo, h('small', null, 'YEARS'))), name, sub),
    h('div', { class: 'gauges' }, Object.values(gauges).map((g) => g.el)),
    h('div', { class: 'wallet' }, cashBox, worthBox),
    meters, status);
  // compact HUD
  const portraitM = h('span', { class: 'pf' });
  const ageM = h('span', { class: 'mini-age' }, '0');
  const nameM = h('strong', null, '');
  const subM = h('small', null, '');
  const cashM = h('span', null, '');
  const hudM = h('header', { class: 'hud-m' },
    h('button', { class: 'pm', 'aria-label': 'Open character sheet', onclick: () => go('character') }, portraitM, ageM),
    h('div', { class: 'who' }, nameM, subM),
    h('div', { class: 'cash-pill', title: 'Cash' }, svg(I.coin), cashM),
    h('div', { class: 'gauges' }, Object.values(gaugesM).map((g) => g.el)));
  // mobile tab bar
  const fab = h('button', { class: 'age-fab', 'aria-label': 'Age up one year', onclick: ageAction }) as HTMLButtonElement;
  const mob = (id: string) => { const n = navOf(id); return h('button', { class: 'nav-item', 'data-nav': n.id, style: `--c:${n.c}`, onclick: () => { app.profileId = ''; go(n.id); } }, h('span', { class: 'nav-ic' }, svg(n.icon)), h('span', null, n.label)); };
  const tabbar = h('nav', { class: 'tabbar', 'aria-label': 'Main navigation' }, mob(med ? 'day' : 'life'), mob(med ? 'farm' : 'work'), fab, mob('people'),
    h('button', { class: 'nav-item', 'data-nav': 'more-m', style: '--c:var(--slate-d)', onclick: openSheet }, h('span', { class: 'nav-ic' }, svg(I.grid)), h('span', null, 'More')));
  let game: HTMLElement;
  if (app.settings.ui === 'phone') {
    const back = h('button', { class: 'ph-back', 'aria-label': 'Back', onclick: () => { app.profileId = ''; go(med ? 'day' : vik ? 'hall' : grk ? 'agora' : bz ? 'city' : ab ? 'baghdad' : ml ? 'mali' : vj ? 'vijaya' : sg ? 'song' : ed ? 'edo' : az ? 'aztec' : ic ? 'inca' : vi ? 'london' : fw ? 'frontier' : cg ? 'chicago' : mj ? 'meiji' : ot ? 'istanbul' : qg ? 'canton' : ru ? 'petersburg' : mg ? 'agra' : fl ? 'florence' : js ? 'hanseong' : pr ? 'isfahan' : td ? 'tudor' : eg ? 'thebes' : bo ? 'boston' : pa ? 'paris' : rj ? 'rio' : mo ? 'mongol' : am ? 'amsterdam' : bb ? 'babylon' : my ? 'maya' : bm ? 'bombay' : hn ? 'heian' : rom ? 'forum' : 'life'); } }, svg(I.back));
    const phStage = h('section', { class: 'stage' }, h('header', { class: 'stage-head ph-sh' }, back, h('div', { class: 'ph-sh-t' }, headIcon, headTitle), h('span', { class: 'ph-sh-sp' })), main);
    const menuBtn = h('button', { class: 'ph-pill', onclick: openSheet, 'aria-label': 'Menu' }, 'Menu ☰');
    const bal = h('div', { class: 'ph-bal' }, cash, h('small', null, med ? 'Purse' : vik ? 'Silver' : grk ? 'Drachmas' : bz ? 'Solidi' : ab ? 'Dirhams' : ml ? 'Gold & cowries' : vj ? 'Varahas' : sg ? 'Strings of cash' : ed ? 'Ryō and mon' : az ? 'Cloaks and cacao' : ic ? 'Cloth and maize' : vi ? 'Pounds, shillings and pence' : fw || cg ? 'Dollars and cents' : mj ? 'Yen and sen' : ot ? 'Lira and kuruş' : qg ? 'Silver taels' : ru ? 'Rubles and kopecks' : mg ? 'Rupees and dams' : fl ? 'Lire and soldi' : js ? 'Nyang and pun' : pr ? 'Tumans and abbasis' : td ? 'Pounds, shillings and pence' : eg ? 'Deben of copper' : bo ? 'Pounds, lawful money' : pa ? (S().year >= 1795 ? 'Francs and sous' : 'Livres and sous') : rj ? 'Réis' : mo ? 'Silver' : am ? 'Guilders' : bb ? 'Silver' : my ? 'Cacao' : bm ? 'Rupees' : hn ? 'Rice' : rom ? 'Strongbox' : 'Bank Balance'));
    const head = h('header', { class: 'ph-head' },
      h('button', { class: 'ph-logo', 'aria-label': 'Menu', title: 'Menu', onclick: openSheet, html: logoMark(46) }),
      h('span', { class: 'ph-word' }, 'BL LIFE'), h('span', { class: 'grow' }), menuBtn, bal);
    const tab = (id: string, emo: string, label: string) => h('button', { class: 'ph-tab', 'data-nav': id, onclick: () => { app.profileId = ''; closeMenus(); go(id); } }, h('span', { class: 'ph-tab-e', 'aria-hidden': 'true' }, emo), h('span', null, label));
    const bar = h('nav', { class: 'ph-bar', 'aria-label': 'Main navigation' },
      ...(vik ? [tab('hall', '🛶', 'Hall'), tab('life', '📜', 'Saga')] : grk ? [tab('agora', '🏛️', 'Agora'), tab('life', '📜', 'Story')] : bz ? [tab('city', '☦️', 'City'), tab('life', '📜', 'Story')] : ab ? [tab('baghdad', '🌙', 'Baghdad'), tab('life', '📜', 'Story')] : ml ? [tab('mali', '🌾', 'Home'), tab('life', '📜', 'Story')] : vj ? [tab('vijaya', '🛕', 'City'), tab('life', '📜', 'Story')] : sg ? [tab('song', '🏮', 'City'), tab('life', '📜', 'Story')] : ed ? [tab('edo', '🏯', 'Edo'), tab('life', '📜', 'Story')] : az ? [tab('aztec', '🦅', 'City'), tab('life', '📜', 'Story')] : ic ? [tab('inca', '🏔️', 'Cusco'), tab('life', '📜', 'Story')] : mo ? [tab('mongol', '🐎', 'The camp'), tab('life', '📜', 'Story')] : am ? [tab('amsterdam', '⚓', 'The city'), tab('life', '📜', 'Story')] : bb ? [tab('babylon', '🏺', 'The city'), tab('life', '📜', 'Story')] : my ? [tab('maya', '🌽', 'The city'), tab('life', '📜', 'Story')] : bm ? [tab('bombay', '🏭', 'The city'), tab('life', '📜', 'Story')] : hn ? [tab('heian', '🌸', 'The capital'), tab('life', '📜', 'Story')] : rj ? [tab('rio', '🌴', 'Rio'), tab('life', '📜', 'Story')] : pa ? [tab('paris', '🥖', 'Paris'), tab('life', '📜', 'Story')] : bo ? [tab('boston', '🦅', 'Boston'), tab('life', '📜', 'Story')] : eg ? [tab('thebes', '☀️', 'Thebes'), tab('life', '📜', 'Story')] : td ? [tab('tudor', '👑', 'London'), tab('life', '📜', 'Story')] : pr ? [tab('isfahan', '🕌', 'Isfahan'), tab('life', '📜', 'Story')] : js ? [tab('hanseong', '🏯', 'Hanseong'), tab('life', '📜', 'Story')] : fl ? [tab('florence', '⚜️', 'Florence'), tab('life', '📜', 'Story')] : mg ? [tab('agra', '🕌', 'Agra'), tab('life', '📜', 'Story')] : ru ? [tab('petersburg', '🏰', 'Petersburg'), tab('life', '📜', 'Story')] : qg ? [tab('canton', '🏮', 'Canton'), tab('life', '📜', 'Story')] : ot ? [tab('istanbul', '🕌', 'Istanbul'), tab('life', '📜', 'Story')] : mj ? [tab('meiji', '🎌', 'Japan'), tab('life', '📜', 'Story')] : cg ? [tab('chicago', '🎷', 'Chicago'), tab('life', '📜', 'Story')] : fw ? [tab('frontier', '🤠', 'The West'), tab('life', '📜', 'Story')] : vi ? [tab('london', '🎩', 'London'), tab('life', '📜', 'Story')] : rom ? [tab('forum', '🏛️', 'Forum'), tab('life', '📜', 'Story')] : med ? [tab('farm', '🌾', 'Farm'), tab('village', '🏘️', 'Village')] : [tab('work', '💼', 'Job'), tab('assets', '🏠', 'Assets')]),
      h('span', { class: 'ph-notch' }, fab),
      ...(rom ? [tab('people', '❤️', 'People'), tab('character', '🧑', 'Me')] : med ? [tab('people', '❤️', 'People'), tab('bag', '🎒', 'Stuff')] : [tab('people', '❤️', 'People'), tab('activities', '⭐', 'Activities')]));
    game = h('div', { class: 'game ph' }, h('div', { class: 'ph-card' }, h('div', { class: 'ph-band' }), head, phStage, bar));
  } else game = h('div', { class: 'game' }, rail, hudM, stage, hud, tabbar);
  root.appendChild(game);
  shellMountedEra = `${navEra}|${app.settings.ui}`;
  shell = {
    game, main, rail, hud, hudM, dock, tabbar, head: { icon: headIcon, title: headTitle, sub: headSub },
    portrait, portraitM, ageOdo, ageM, name, nameM, sub, subM, gauges, gaugesM, cash, cashBox, worth, worthBox, cashM, meters, status, ageBtn, fab, ff,
    last: { id: '', age: -1, cash: 0, worth: 0, avatar: '', screen: '' },
  };
}

function occupation(s: GameState, p: Person, age: number): string {
  if (!p.alive) return `Died aged ${age}`;
  if (s.era === 'medieval') return p.trade ?? (age < 14 ? 'Child' : 'Villager');
  if (s.era === 'roman') return p.trade ?? (age < 16 ? 'Child' : 'Citizen');
  if (s.era === 'viking') return p.trade ?? (age < 16 ? 'Child' : 'Farmer');
  if (s.era === 'greek') return p.trade ?? (age < 14 ? 'Child' : 'Citizen');
  if (s.era === 'byzantine') return byzOccupation(s, p);
  if (s.era === 'abbasid') return abbOccupation(s, p);
  if (s.era === 'mali') return maliOccupation(s, p);
  if (s.era === 'vijayanagara') return vijOccupation(s, p);
  if (s.era === 'song') return songOccupation(s, p);
  if (s.era === 'edo') return edoOccupation(s, p);
  if (s.era === 'aztec') return azOccupation(s, p);
  if (s.era === 'inca') return incaOccupation(s, p);
  if (s.era === 'victorian') return vicOccupation(s, p);
  if (s.era === 'frontier') return westOccupation(s, p);
  if (s.era === 'chicago') return chiOccupation(s, p);
  if (s.era === 'meiji') return mjOccupation(s, p);
  if (s.era === 'ottoman') return otOccupation(s, p);
  if (s.era === 'qing') return qgOccupation(s, p);
  if (s.era === 'russia') return ruOccupation(s, p);
  if (s.era === 'mughal') return mgOccupation(s, p);
  if (s.era === 'florence') return flOccupation(s, p);
  if (s.era === 'joseon') return jsOccupation(s, p);
  if (s.era === 'persia') return prOccupation(s, p);
  if (s.era === 'tudor') return tdOccupation(s, p);
  if (s.era === 'egypt') return egOccupation(s, p);
  if (s.era === 'boston') return bsOccupation(s, p);
  if (s.era === 'paris') return paOccupation(s, p);
  if (s.era === 'rio') return rjOccupation(s, p);
  if (s.era === 'mongol') return mnOccupation(s, p);
  if (s.era === 'amsterdam') return amOccupation(s, p);
  if (s.era === 'babylon') return bbOccupation(s, p);
  if (s.era === 'maya') return myOccupation(s, p);
  if (s.era === 'bombay') return boOccupation(s, p);
  if (s.era === 'heian') return hnOccupation(s, p);
  if (p.home.kind === 'prison') return 'Inmate';
  if (p.fameCareer && !(p.fameCareer.kind === 'creator' && p.job)) return p.fameCareer.title;
  const j = jobTitle(p);
  if (j) return j;
  if (age < 5) return age < 1 ? 'Newborn' : 'Toddler';
  if (p.edu.current) return age < 18 ? 'Student' : 'University student';
  if (p.flags.retired) return 'Retired';
  return age < 18 ? 'Kid' : 'Unemployed';
}

export function updateShell(): void {
  if (!shell) return;
  const s = S(); const p = P();
  const sh = shell;
  const age = ageOf(s, p);
  const c = country(p.country);
  const nav = navOf(app.screen);
  const pend = s.pending.length;
  // nav state
  for (const el of sh.game.querySelectorAll<HTMLElement>('[data-nav]')) {
    const id = el.dataset.nav!;
    const active = id === app.screen || (id === 'more' && navOf(app.screen).group === 2) || (id === 'people' && app.screen === 'tree' && false);
    el.classList.toggle('active', active);
    if (active) el.setAttribute('aria-current', 'page'); else el.removeAttribute('aria-current');
    const dot = el.querySelector('.dot');
    const want = id === 'life' && pend > 0;
    if (want && !dot) el.appendChild(h('span', { class: 'dot' })); else if (!want && dot) dot.remove();
  }
  // stage header
  sh.head.icon.style.setProperty('--c', nav.c);
  sh.head.icon.replaceChildren(svg(nav.icon));
  sh.head.title.textContent = app.screen === 'life' ? (p.alive ? `Age ${age}` : 'Rest in peace') : nav.title;
  const stg = stageFor(age);
  if (s.era === 'medieval') sh.head.sub.replaceChildren(h('span', null, `${fullName(p)} · ${age} · ${medHeader()}`));
  else if (s.era === 'roman') sh.head.sub.replaceChildren(h('span', null, `${fullName(p)} · ${age} · ${romeHeader()}`));
  else if (s.era === 'viking') sh.head.sub.replaceChildren(h('span', null, `${fullName(p)} · ${age} · ${norseHeader()}`));
  else if (s.era === 'greek') sh.head.sub.replaceChildren(h('span', null, `${fullName(p)} · ${age} · ${greekHeader()}`));
  else if (s.era === 'byzantine') sh.head.sub.replaceChildren(h('span', null, `${fullName(p)} · ${age} · ${byzHeader()}`));
  else if (s.era === 'abbasid') sh.head.sub.replaceChildren(h('span', null, `${fullName(p)} · ${age} · ${abbHeader()}`));
  else if (s.era === 'mali') sh.head.sub.replaceChildren(h('span', null, `${fullName(p)} · ${age} · ${maliHeader()}`));
  else if (s.era === 'vijayanagara') sh.head.sub.replaceChildren(h('span', null, `${fullName(p)} · ${age} · ${vijHeader()}`));
  else if (s.era === 'song') sh.head.sub.replaceChildren(h('span', null, `${fullName(p)} · ${age} · ${songHeader()}`));
  else if (s.era === 'edo') sh.head.sub.replaceChildren(h('span', null, `${fullName(p)} · ${age} · ${edoHeader()}`));
  else if (s.era === 'aztec') sh.head.sub.replaceChildren(h('span', null, `${fullName(p)} · ${age} · ${azHeader()}`));
  else if (s.era === 'inca') sh.head.sub.replaceChildren(h('span', null, `${fullName(p)} · ${age} · ${incaHeader()}`));
  else if (s.era === 'victorian') sh.head.sub.replaceChildren(h('span', null, `${fullName(p)} · ${age} · ${vicHeader()}`));
  else if (s.era === 'frontier') sh.head.sub.replaceChildren(h('span', null, `${fullName(p)} · ${age} · ${westHeader()}`));
  else if (s.era === 'chicago') sh.head.sub.replaceChildren(h('span', null, `${fullName(p)} · ${age} · ${chiHeader()}`));
  else if (s.era === 'meiji') sh.head.sub.replaceChildren(h('span', null, `${fullName(p)} · ${age} · ${mjHeader()}`));
  else if (s.era === 'ottoman') sh.head.sub.replaceChildren(h('span', null, `${fullName(p)} · ${age} · ${otHeader()}`));
  else if (s.era === 'qing') sh.head.sub.replaceChildren(h('span', null, `${fullName(p)} · ${age} · ${qgHeader()}`));
  else if (s.era === 'russia') sh.head.sub.replaceChildren(h('span', null, `${fullName(p)} · ${age} · ${ruHeader()}`));
  else if (s.era === 'mughal') sh.head.sub.replaceChildren(h('span', null, `${fullName(p)} · ${age} · ${mgHeader()}`));
  else if (s.era === 'florence') sh.head.sub.replaceChildren(h('span', null, `${fullName(p)} · ${age} · ${flHeader()}`));
  else if (s.era === 'joseon') sh.head.sub.replaceChildren(h('span', null, `${fullName(p)} · ${age} · ${jsHeader()}`));
  else if (s.era === 'persia') sh.head.sub.replaceChildren(h('span', null, `${fullName(p)} · ${age} · ${prHeader()}`));
  else if (s.era === 'tudor') sh.head.sub.replaceChildren(h('span', null, `${fullName(p)} · ${age} · ${tdHeader()}`));
  else if (s.era === 'egypt') sh.head.sub.replaceChildren(h('span', null, `${fullName(p)} · ${age} · ${egHeader()}`));
  else if (s.era === 'boston') sh.head.sub.replaceChildren(h('span', null, `${fullName(p)} · ${age} · ${bsHeader()}`));
  else if (s.era === 'paris') sh.head.sub.replaceChildren(h('span', null, `${fullName(p)} · ${age} · ${paHeader()}`));
  else if (s.era === 'rio') sh.head.sub.replaceChildren(h('span', null, `${fullName(p)} · ${age} · ${rjHeader()}`));
  else if (s.era === 'mongol') sh.head.sub.replaceChildren(h('span', null, `${fullName(p)} · ${age} · ${mnHeader()}`));
  else if (s.era === 'amsterdam') sh.head.sub.replaceChildren(h('span', null, `${fullName(p)} · ${age} · ${amHeader()}`));
  else if (s.era === 'babylon') sh.head.sub.replaceChildren(h('span', null, `${fullName(p)} · ${age} · ${bbHeader()}`));
  else if (s.era === 'maya') sh.head.sub.replaceChildren(h('span', null, `${fullName(p)} · ${age} · ${myHeader()}`));
  else if (s.era === 'bombay') sh.head.sub.replaceChildren(h('span', null, `${fullName(p)} · ${age} · ${boHeader()}`));
  else if (s.era === 'heian') sh.head.sub.replaceChildren(h('span', null, `${fullName(p)} · ${age} · ${hnHeader()}`));
  else sh.head.sub.replaceChildren(h('span', { html: flagSvg(p.country, 18) }), h('span', null, app.screen === 'life' ? `${stg.name} · ${p.city}, ${c.name} · ${s.year}` : `${fullName(p)} · age ${age} · ${s.year}`));
  // portrait
  const mood = exprFor(p.stats.happiness, !p.alive);
  const av = avatarSvg(p, age, { size: 160, dead: !p.alive });
  if (av !== sh.last.avatar) {
    sh.portrait.innerHTML = av;
    sh.portraitM.innerHTML = avatarSvg(p, age, { size: 46, dead: !p.alive });
    if (sh.last.avatar && sh.last.id === p.id) { const pp = sh.portrait.parentElement!; pp.classList.remove('swap'); void pp.offsetWidth; pp.classList.add('swap'); }
    sh.last.avatar = av;
  }
  for (const el of [sh.portrait.parentElement!, sh.portraitM.parentElement!]) el.style.setProperty('--mood', MOOD_BG[mood]);
  // age odometer
  if (age !== sh.last.age || sh.last.id !== p.id) {
    const span = h('span', null, String(age));
    sh.ageOdo.replaceChildren(span);
    if (sh.last.age >= 0 && sh.last.id === p.id) { sh.ageOdo.classList.remove('roll'); void sh.ageOdo.offsetWidth; sh.ageOdo.classList.add('roll'); }
    sh.ageM.textContent = String(age);
  }
  sh.name.textContent = fullName(p);
  sh.nameM.textContent = fullName(p);
  const occ = occupation(s, p, age);
  sh.sub.replaceChildren(svg(p.alive ? (p.job ? I.work : p.edu.current ? I.cap : I.user) : I.tomb), h('span', null, occ), h('span', null, '·'), h('span', { html: s.era !== 'modern' ? '' : flagSvg(p.country, 16) }), h('span', null, p.city));
  sh.subM.textContent = `${occ} · ${p.city}`;
  // gauges
  const fresh = sh.last.id !== p.id;
  for (const k of ['happiness', 'health', 'smarts', 'looks'] as const) {
    const d = fresh ? undefined : app.lastDiff[k];
    sh.gauges[k]!.set(p.stats[k], d);
    sh.gaugesM[k]!.set(p.stats[k], d);
  }
  // money
  const worth = netWorth(s, p);
  const fmt = (n: number) => money(s, n);
  countUp(sh.cash, fresh ? p.cash : sh.last.cash, p.cash, fmt, 700);
  countUp(sh.cashM, fresh ? p.cash : sh.last.cash, p.cash, fmt, 700);
  countUp(sh.worth, fresh ? worth : sh.last.worth, worth, fmt, 700);
  // long money words (“40 mithqals of gold”, “3 talents”) shrink to fit the card instead of being cut off
  for (const [el, n] of [[sh.cash, p.cash], [sh.worth, worth]] as const) { const len = fmt(n).length; el.classList.toggle('long', len > 11 && len <= 16); el.classList.toggle('xlong', len > 16); }
  sh.cashBox.classList.toggle('neg', p.cash < 0);
  sh.worthBox.classList.toggle('neg', worth < 0);
  const dc = app.lastDiff.cash;
  if (dc && !fresh) floatDelta(sh.cashBox, `${dc > 0 ? '+' : '−'}${money(s, Math.abs(dc))}`, dc > 0);
  const chipsExtra: HTMLElement[] = [];
  // meters
  const meter = (k: 'fitness' | 'stress', c2: string, invert = false) => {
    const v = p.ext[k];
    const good = invert ? 100 - v : v;
    return h('div', { class: 'meter', title: k === 'stress' ? 'Stress — high stress harms health' : 'Fitness — fades without exercise' }, ti(STAT_ICON[k]!, c2), h('span', { class: 'm-name' }, k), h('div', { class: `bar ${good >= 60 ? 'good' : good >= 30 ? 'mid' : 'low'}` }, h('div', { class: 'bar-fill', style: `width:${v}%` })), h('span', { class: 'm-val' }, String(v)));
  };
  if (s.era === 'medieval') sh.meters.replaceChildren(...medHudMeters());
  else sh.meters.replaceChildren(meter('fitness', 'var(--mint-d)'), meter('stress', 'var(--violet-d)', true));
  if (Object.keys(s.cheats.on).length) chipsExtra.push(h('button', { class: 'status-chip', onclick: () => go('infinity') }, ti(I.bolt, 'var(--violet-d)'), h('span', null, `Infinity Mode: ${Object.keys(s.cheats.on).length} on`)));
  // status chips
  const chips: HTMLElement[] = [...chipsExtra];
  if (p.pregnancy) chips.push(h('div', { class: 'status-chip' }, ti(I.baby, 'var(--rose)'), h('span', null, p.pregnancy.adopted ? 'An adoption is on its way' : 'A baby is on the way!')));
  if (p.justice.prison) chips.push(h('button', { class: 'status-chip', onclick: () => go('work', 'prison') }, ti(I.gavel, '#3B5174'), h('div', { style: 'flex:1' }, h('span', null, `Prison: ${p.justice.prison.served}/${p.justice.prison.sentence} years`), h('div', { class: 'pbar' }, h('i', { style: `width:${(p.justice.prison.served / Math.max(1, p.justice.prison.sentence)) * 100}%` })))));
  if (s.challenge && !s.challenge.completed) chips.push(h('button', { class: 'status-chip', onclick: () => go('challenges') }, ti(I.target, '#D94E8F'), h('div', { style: 'flex:1' }, h('span', null, `${s.challenge.title}: ${s.challenge.done.length}/${s.challenge.goals.length}`), h('div', { class: 'pbar' }, h('i', { style: `width:${(s.challenge.done.length / Math.max(1, s.challenge.goals.length)) * 100}%` })))));
  if (p.flags.vampire !== undefined) chips.push(h('div', { class: 'status-chip' }, ti(I.fang, '#5B3A8C'), h('span', null, 'Vampire — ageless')));
  if (s.generation > 1) chips.push(h('button', { class: 'status-chip', onclick: () => go('tree') }, ti(I.tree, '#D9763A'), h('span', null, `Generation ${s.generation} of the family`)));
  sh.status.replaceChildren(...chips);
  // age button
  const dead = !p.alive;
  sh.ageBtn.className = `age-btn ${dead ? 'legacy' : pend ? 'respond' : ''}`;
  sh.ageBtn.replaceChildren(
    h('span', { class: 'age-plus' }, dead ? svg(I.star) : pend ? svg(I.chat) : ['+1', h('i', { class: 'flame' })]),
    h('span', { class: 'age-txt' }, h('span', { class: 'age-label' }, dead ? 'Legacy' : pend ? 'Respond' : s.era === 'medieval' ? 'Sleep' : s.era === 'roman' || s.era === 'greek' || s.era === 'byzantine' || s.era === 'abbasid' || s.era === 'mali' || s.era === 'vijayanagara' || s.era === 'song' || s.era === 'edo' || s.era === 'aztec' || s.era === 'inca' || s.era === 'victorian' || s.era === 'frontier' || s.era === 'chicago' || s.era === 'meiji' || s.era === 'ottoman' || s.era === 'qing' || s.era === 'russia' || s.era === 'mughal' || s.era === 'florence' || s.era === 'joseon' || s.era === 'persia' || s.era === 'tudor' || s.era === 'egypt' || s.era === 'boston' || s.era === 'paris' || s.era === 'rio' || s.era === 'mongol' || s.era === 'amsterdam' || s.era === 'babylon' || s.era === 'maya' || s.era === 'bombay' || s.era === 'heian' ? 'End year' : s.era === 'viking' ? 'Winter' : 'Age up'), h('span', { class: 'age-sub' }, dead ? 'See how you are remembered' : pend ? `${pend} ${pend > 1 ? 'events need' : 'event needs'} you` : s.era === 'medieval' ? 'End the day' : `Turn ${age + 1} · ${s.year + 1 > 0 ? s.year + 1 : `${-s.year} BC`}`)),
    ...[!dead && !pend ? h('kbd', null, 'Space') : null, h('span', { class: 'ring' }), pend && !dead ? h('span', { class: 'count' }, String(pend)) : null].filter((x): x is HTMLElement => !!x));
  sh.ageBtn.setAttribute('aria-label', dead ? 'View life summary' : pend ? `Respond to ${pend} events` : `Age up to ${age + 1}`);
  sh.fab.className = `age-fab ${dead ? 'legacy' : pend ? 'respond' : ''}`;
  const phone = app.settings.ui === 'phone';
  sh.fab.replaceChildren(...[h('b', null, dead ? '★' : pend ? '!' : phone ? '+' : s.era === 'medieval' ? '☾' : '+1'), h('small', null, dead ? (phone ? 'Legacy' : 'LEGACY') : pend ? (phone ? 'Event' : 'EVENT') : phone ? (s.era === 'roman' || s.era === 'viking' || s.era === 'greek' || s.era === 'byzantine' || s.era === 'abbasid' || s.era === 'mali' || s.era === 'vijayanagara' || s.era === 'song' || s.era === 'edo' || s.era === 'aztec' || s.era === 'inca' || s.era === 'victorian' || s.era === 'frontier' || s.era === 'chicago' || s.era === 'meiji' || s.era === 'ottoman' || s.era === 'qing' || s.era === 'russia' || s.era === 'mughal' || s.era === 'florence' || s.era === 'joseon' || s.era === 'persia' || s.era === 'tudor' || s.era === 'egypt' || s.era === 'boston' || s.era === 'paris' || s.era === 'rio' || s.era === 'mongol' || s.era === 'amsterdam' || s.era === 'babylon' || s.era === 'maya' || s.era === 'bombay' || s.era === 'heian' ? 'Year' : s.era === 'medieval' ? 'Day' : 'Age') : s.era === 'medieval' ? 'SLEEP' : 'AGE'), pend && !dead ? h('span', { class: 'count' }, String(pend)) : null].filter((x): x is HTMLElement => !!x));
  for (const b of sh.ff.querySelectorAll<HTMLButtonElement>('.ff-btn')) b.disabled = dead || pend > 0;
  sh.ff.style.visibility = dead ? 'hidden' : '';
  sh.last.id = p.id; sh.last.age = age; sh.last.cash = p.cash; sh.last.worth = worth;
  if (app.settings.ui === 'phone') {
    const home = app.screen === 'life' || app.screen === 'day' || app.screen === 'forum' || app.screen === 'hall' || app.screen === 'agora' || app.screen === 'death';
    sh.game.classList.toggle('home', home);
    const e = emojiOf(nav.icon);
    if (e) sh.head.icon.replaceChildren(h('span', { class: 'ph-sh-e' }, e));
    sh.head.title.textContent = nav.title;
  }
}
