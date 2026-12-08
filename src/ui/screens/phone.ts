// Phone-style home screens: character row, stat card, life log and menu cards.
import type { Person, JournalYear } from '../../engine/types.js';
import { ageOf, fullName, money, netWorth } from '../../engine/core.js';
import { jobTitle } from '../../engine/career.js';
import { h } from '../dom.js';
import { app, S, P, go, skipAhead } from '../app.js';
import { avatarSvg, exprFor } from '../avatar.js';
import { classifyLine, CAT } from '../classify.js';
import { STAT_EMOJI, emojiOf } from '../emoji.js';
import { ACHIEVEMENTS } from '../../content/achievements.js';
import { phoneBadge } from './phoneapp.js';
import { playShift } from './shift.js';
import { todayWeather } from '../../engine/weather.js';
import { dayLock, dateOf, SLOTS } from '../../engine/day.js';
import { shiftLock, matchLock } from '../../engine/shifts.js';
import { phoneLock } from '../../engine/phone.js';

function phoneSub(): string { const l = phoneLock(S(), P()); return l ?? 'Messages, feed, channel and dating'; }

/** A tappable list card: emoji, bold title, subtitle, chevron (or a value on the right). */
export function cardRow(emoji: string, title: string, sub: string, onclick: () => void, right?: string, locked?: string): HTMLElement {
  return h('button', { class: `ph-row ${locked ? 'locked' : ''}`, type: 'button', title: locked ?? '', 'aria-disabled': locked ? 'true' : undefined, onclick: () => { if (!locked) onclick(); } },
    h('span', { class: 'ph-row-e', 'aria-hidden': 'true' }, emoji),
    h('span', { class: 'ph-row-t' }, h('b', null, title), h('small', null, locked ?? sub)),
    right ? h('span', { class: 'ph-row-v' }, right) : h('span', { class: 'ph-row-c', 'aria-hidden': 'true' }, '›'));
}

export function occupationOf(p: Person): string {
  const s = S();
  const age = ageOf(s, p);
  if (!p.alive) return `Died aged ${age}`;
  if (s.era === 'medieval') return p.trade ?? (age < 14 ? 'Child' : 'Villager');
  if (s.era === 'roman') return p.trade ?? (age < 16 ? 'Child' : 'Citizen');
  if (s.era === 'viking') return p.trade ?? (age < 16 ? 'Child' : 'Farmer');
  if (s.era === 'greek') return p.trade ?? (age < 14 ? 'Child' : 'Citizen');
  if (s.era === 'byzantine' || s.era === 'abbasid' || s.era === 'mali' || s.era === 'vijayanagara' || s.era === 'song' || s.era === 'edo' || s.era === 'aztec' || s.era === 'inca' || s.era === 'victorian' || s.era === 'frontier' || s.era === 'chicago' || s.era === 'meiji' || s.era === 'ottoman' || s.era === 'qing' || s.era === 'russia' || s.era === 'mughal' || s.era === 'florence' || s.era === 'joseon' || s.era === 'persia' || s.era === 'tudor' || s.era === 'egypt' || s.era === 'boston' || s.era === 'paris' || s.era === 'rio' || s.era === 'mongol' || s.era === 'amsterdam' || s.era === 'babylon' || s.era === 'maya' || s.era === 'bombay' || s.era === 'heian') return p.trade ?? (age < 14 ? 'Child' : 'Citizen');
  if (p.home.kind === 'prison') return 'Inmate';
  if (p.fameCareer && !(p.fameCareer.kind === 'creator' && p.job)) return p.fameCareer.title;
  const j = jobTitle(p);
  if (j) return j;
  if (age < 5) return age < 1 ? 'Newborn' : 'Toddler';
  if (p.edu.current) return age < 18 ? 'Student' : 'University student';
  if (p.flags.retired) return 'Retired';
  return age < 18 ? 'Kid' : 'Unemployed';
}

export function charRow(): HTMLElement {
  const s = S(); const p = P();
  const age = ageOf(s, p);
  return h('div', { class: 'ph-who' },
    h('button', { class: 'ph-face', 'aria-label': 'Open character sheet', onclick: () => go('character'), html: avatarSvg(p, age, { size: 64, dead: !p.alive, expr: exprFor(p.stats.happiness, !p.alive) }) }),
    h('div', { class: 'ph-who-t' }, h('b', null, fullName(p)), h('small', null, `💼 ${occupationOf(p)} · ${age} ${age === 1 ? 'year' : 'years'} old`)),
    h('div', { class: 'ph-bal in' }, h('strong', null, money(s, p.cash)), h('small', null, s.era === 'medieval' ? 'Purse' : s.era === 'roman' ? 'Strongbox' : s.era === 'viking' ? 'Silver' : s.era === 'greek' ? 'Drachmas' : s.era === 'byzantine' ? 'Solidi' : s.era === 'abbasid' ? 'Dirhams' : s.era === 'mali' ? 'Gold & cowries' : s.era === 'vijayanagara' ? 'Varahas' : s.era === 'song' ? 'Strings of cash' : s.era === 'edo' ? 'Ryō and mon' : s.era === 'aztec' ? 'Cloaks and cacao' : s.era === 'inca' ? 'Cloth and maize' : s.era === 'victorian' ? 'Pounds, shillings and pence' : s.era === 'frontier' || s.era === 'chicago' ? 'Dollars and cents' : s.era === 'meiji' ? 'Yen and sen' : s.era === 'ottoman' ? 'Lira and kuruş' : s.era === 'qing' ? 'Silver taels' : s.era === 'russia' ? 'Rubles and kopecks' : s.era === 'mughal' ? 'Rupees and dams' : s.era === 'florence' ? 'Lire and soldi' : s.era === 'joseon' ? 'Nyang and pun' : s.era === 'persia' ? 'Tumans and abbasis' : s.era === 'tudor' ? 'Pounds, shillings and pence' : s.era === 'egypt' ? 'Deben of copper' : s.era === 'boston' ? 'Pounds, lawful money' : s.era === 'paris' ? (s.year >= 1795 ? 'Francs and sous' : 'Livres and sous') : s.era === 'rio' ? 'Réis' : s.era === 'mongol' ? 'Silver' : s.era === 'amsterdam' ? 'Guilders and stuivers' : s.era === 'babylon' ? 'Shekels of silver' : s.era === 'maya' ? 'Cacao and cloaks' : s.era === 'bombay' ? 'Rupees and annas' : s.era === 'heian' ? 'Koku of rice' : 'Bank Balance')));
}

export function statCard(rows: [string, string, number][]): HTMLElement {
  return h('div', { class: 'ph-stats', role: 'group', 'aria-label': 'Stats' }, rows.map(([key, label, v]) => {
    const val = Math.max(0, Math.min(100, Math.round(v)));
    const tone = key === 'stress' ? (val > 60 ? 'low' : 'good') : val < 25 ? 'low' : val < 50 ? 'mid' : 'good';
    return h('div', { class: `ph-stat ${tone}`, role: 'meter', 'aria-label': label, 'aria-valuenow': String(val), 'aria-valuemin': '0', 'aria-valuemax': '100' },
      h('span', { class: 'ph-stat-l' }, h('i', { 'aria-hidden': 'true' }, STAT_EMOJI[key] ?? '•'), label), h('span', { class: 'ph-stat-v' }, `${val}%`),
      h('span', { class: 'ph-stat-b' }, h('span', { style: `width:${val}%` })));
  }));
}

function yearBlock(y: JournalYear): HTMLElement {
  return h('section', { class: 'ph-yr' }, h('h3', null, `Age ${y.age} `, h('small', null, `· ${y.year}`)),
    y.lines.length ? y.lines.map((l) => {
      const c = classifyLine(l.t, l.tone);
      const e = emojiOf(CAT[c.cat].icon) ?? '•';
      return h('p', { class: `ph-ln ${l.tone ?? ''}` }, h('i', { 'aria-hidden': 'true' }, c.ms ? '🌟' : e), h('span', null, l.t));
    }) : h('p', { class: 'ph-ln quiet' }, h('i', null, '🌙'), h('span', null, 'A quiet year.')));
}

let showAll = false;
export function lifeLog(): HTMLElement {
  const s = S();
  const years = s.journal;
  const shown = showAll ? years : years.slice(-12);
  return h('div', { class: 'ph-log', 'aria-live': 'polite' },
    years.length > shown.length ? h('button', { class: 'ph-more', onclick: () => { showAll = true; app.render(); } }, `Show ${years.length - shown.length} earlier years`) : null,
    shown.map(yearBlock));
}

export function phoneLife(): HTMLElement {
  const s = S(); const p = P();
  const n = ACHIEVEMENTS.length;
  const got = Object.keys(s.achievements).length;
  if (s.era === 'heian') return h('div', { class: 'screen ph-home' },
    h('div', { class: 'ph-top' }, charRow(),
      statCard([['happiness', 'Happiness', p.stats.happiness], ['health', 'Health', p.stats.health], ['smarts', 'Smarts', p.stats.smarts], ['looks', 'Looks', p.stats.looks]])),
    lifeLog(),
    h('div', { class: 'ph-list' },
      cardRow('🌸', 'The capital', 'Work, the court, faith, careers and war', () => go('heian')),
      cardRow('❤️', 'People', 'The family, the neighbours and a patron', () => go('people')),
      cardRow('🏆', 'Achievements', `${got} of ${n} earned`, () => go('achievements')),
      cardRow('⏳', 'Time Machine', 'Rewind to any year', () => go('time'))));
  if (s.era === 'bombay') return h('div', { class: 'screen ph-home' },
    h('div', { class: 'ph-top' }, charRow(),
      statCard([['happiness', 'Happiness', p.stats.happiness], ['health', 'Health', p.stats.health], ['smarts', 'Smarts', p.stats.smarts], ['looks', 'Looks', p.stats.looks]])),
    lifeLog(),
    h('div', { class: 'ph-list' },
      cardRow('🏭', 'The city', 'Work, the city, careers and the movement', () => go('bombay')),
      cardRow('❤️', 'People', 'The family, the chawl and a patron', () => go('people')),
      cardRow('🏆', 'Achievements', `${got} of ${n} earned`, () => go('achievements')),
      cardRow('⏳', 'Time Machine', 'Rewind to any year', () => go('time'))));
  if (s.era === 'maya') return h('div', { class: 'screen ph-home' },
    h('div', { class: 'ph-top' }, charRow(),
      statCard([['happiness', 'Happiness', p.stats.happiness], ['health', 'Health', p.stats.health], ['smarts', 'Smarts', p.stats.smarts], ['looks', 'Looks', p.stats.looks]])),
    lifeLog(),
    h('div', { class: 'ph-list' },
      cardRow('🌽', 'The city', 'Work, the milpa, the gods, careers and war', () => go('maya')),
      cardRow('❤️', 'People', 'The family, the neighbours and a lord', () => go('people')),
      cardRow('🏆', 'Achievements', `${got} of ${n} earned`, () => go('achievements')),
      cardRow('⏳', 'Time Machine', 'Rewind to any year', () => go('time'))));
  if (s.era === 'babylon') return h('div', { class: 'screen ph-home' },
    h('div', { class: 'ph-top' }, charRow(),
      statCard([['happiness', 'Happiness', p.stats.happiness], ['health', 'Health', p.stats.health], ['smarts', 'Smarts', p.stats.smarts], ['looks', 'Looks', p.stats.looks]])),
    lifeLog(),
    h('div', { class: 'ph-list' },
      cardRow('🏺', 'The city', 'Work, freedom and debt, the temple, careers and war', () => go('babylon')),
      cardRow('❤️', 'People', 'The family, the neighbours and a patron', () => go('people')),
      cardRow('🏆', 'Achievements', `${got} of ${n} earned`, () => go('achievements')),
      cardRow('⏳', 'Time Machine', 'Rewind to any year', () => go('time'))));
  if (s.era === 'amsterdam') return h('div', { class: 'screen ph-home' },
    h('div', { class: 'ph-top' }, charRow(),
      statCard([['happiness', 'Happiness', p.stats.happiness], ['health', 'Health', p.stats.health], ['smarts', 'Smarts', p.stats.smarts], ['looks', 'Looks', p.stats.looks]])),
    lifeLog(),
    h('div', { class: 'ph-list' },
      cardRow('⚓', 'The city', 'Work, the Exchange, the town, careers, war and faith', () => go('amsterdam')),
      cardRow('❤️', 'People', 'The family, the neighbours and a patron', () => go('people')),
      cardRow('🏆', 'Achievements', `${got} of ${n} earned`, () => go('achievements')),
      cardRow('⏳', 'Time Machine', 'Rewind to any year', () => go('time'))));
  if (s.era === 'mongol') return h('div', { class: 'screen ph-home' },
    h('div', { class: 'ph-top' }, charRow(),
      statCard([['happiness', 'Happiness', p.stats.happiness], ['health', 'Health', p.stats.health], ['smarts', 'Smarts', p.stats.smarts], ['looks', 'Looks', p.stats.looks]])),
    lifeLog(),
    h('div', { class: 'ph-list' },
      cardRow('🐎', 'The camp', 'Work, the herd, the naadam, careers, war and faith', () => go('mongol')),
      cardRow('❤️', 'People', 'The family, the camp and a commander', () => go('people')),
      cardRow('🏆', 'Achievements', `${got} of ${n} earned`, () => go('achievements')),
      cardRow('⏳', 'Time Machine', 'Rewind to any year', () => go('time'))));
  if (s.era === 'rio') return h('div', { class: 'screen ph-home' },
    h('div', { class: 'ph-top' }, charRow(),
      statCard([['happiness', 'Happiness', p.stats.happiness], ['health', 'Health', p.stats.health], ['smarts', 'Smarts', p.stats.smarts], ['looks', 'Looks', p.stats.looks]])),
    lifeLog(),
    h('div', { class: 'ph-list' },
      cardRow('🌴', 'Rio', 'Work, the city, careers, war, faith and the town', () => go('rio')),
      cardRow('❤️', 'People', 'The family, the street and a patron', () => go('people')),
      cardRow('🏆', 'Achievements', `${got} of ${n} earned`, () => go('achievements')),
      cardRow('⏳', 'Time Machine', 'Rewind to any year', () => go('time'))));
  if (s.era === 'paris') return h('div', { class: 'screen ph-home' },
    h('div', { class: 'ph-top' }, charRow(),
      statCard([['happiness', 'Happiness', p.stats.happiness], ['health', 'Health', p.stats.health], ['smarts', 'Smarts', p.stats.smarts], ['looks', 'Looks', p.stats.looks]])),
    lifeLog(),
    h('div', { class: 'ph-list' },
      cardRow('🥖', 'Paris', 'Work, the Revolution, careers, war, faith and the town', () => go('paris')),
      cardRow('❤️', 'People', 'The family, the quarter and a patron', () => go('people')),
      cardRow('🏆', 'Achievements', `${got} of ${n} earned`, () => go('achievements')),
      cardRow('⏳', 'Time Machine', 'Rewind to any year', () => go('time'))));
  if (s.era === 'boston') return h('div', { class: 'screen ph-home' },
    h('div', { class: 'ph-top' }, charRow(),
      statCard([['happiness', 'Happiness', p.stats.happiness], ['health', 'Health', p.stats.health], ['smarts', 'Smarts', p.stats.smarts], ['looks', 'Looks', p.stats.looks]])),
    lifeLog(),
    h('div', { class: 'ph-list' },
      cardRow('🦅', 'Boston', 'Work, the town and the cause, careers, war, faith and the town', () => go('boston')),
      cardRow('❤️', 'People', 'The family, the neighbours and a patron', () => go('people')),
      cardRow('🏆', 'Achievements', `${got} of ${n} earned`, () => go('achievements')),
      cardRow('⏳', 'Time Machine', 'Rewind to any year', () => go('time'))));
  if (s.era === 'egypt') return h('div', { class: 'screen ph-home' },
    h('div', { class: 'ph-top' }, charRow(),
      statCard([['happiness', 'Happiness', p.stats.happiness], ['health', 'Health', p.stats.health], ['smarts', 'Smarts', p.stats.smarts], ['looks', 'Looks', p.stats.looks]])),
    lifeLog(),
    h('div', { class: 'ph-list' },
      cardRow('☀️', 'Thebes', 'Work, the tomb, the river, careers, war, the gods and eternity', () => go('thebes')),
      cardRow('❤️', 'People', 'The family, the village and a patron', () => go('people')),
      cardRow('🏆', 'Achievements', `${got} of ${n} earned`, () => go('achievements')),
      cardRow('⏳', 'Time Machine', 'Rewind to any year', () => go('time'))));
  if (s.era === 'tudor') return h('div', { class: 'screen ph-home' },
    h('div', { class: 'ph-top' }, charRow(),
      statCard([['happiness', 'Happiness', p.stats.happiness], ['health', 'Health', p.stats.health], ['smarts', 'Smarts', p.stats.smarts], ['looks', 'Looks', p.stats.looks]])),
    lifeLog(),
    h('div', { class: 'ph-list' },
      cardRow('👑', 'London', 'Work, apprenticeship, the playhouse, careers, war, faith and the town', () => go('tudor')),
      cardRow('❤️', 'People', 'The family, the parish and a master', () => go('people')),
      cardRow('🏆', 'Achievements', `${got} of ${n} earned`, () => go('achievements')),
      cardRow('⏳', 'Time Machine', 'Rewind to any year', () => go('time'))));
  if (s.era === 'persia') return h('div', { class: 'screen ph-home' },
    h('div', { class: 'ph-top' }, charRow(),
      statCard([['happiness', 'Happiness', p.stats.happiness], ['health', 'Health', p.stats.health], ['smarts', 'Smarts', p.stats.smarts], ['looks', 'Looks', p.stats.looks]])),
    lifeLog(),
    h('div', { class: 'ph-list' },
      cardRow('🕌', 'Isfahan', 'Work, the zurkhaneh, the court, careers, war and the town', () => go('isfahan')),
      cardRow('❤️', 'People', 'The family, the quarter and a patron', () => go('people')),
      cardRow('🏆', 'Achievements', `${got} of ${n} earned`, () => go('achievements')),
      cardRow('⏳', 'Time Machine', 'Rewind to any year', () => go('time'))));
  if (s.era === 'joseon') return h('div', { class: 'screen ph-home' },
    h('div', { class: 'ph-top' }, charRow(),
      statCard([['happiness', 'Happiness', p.stats.happiness], ['health', 'Health', p.stats.health], ['smarts', 'Smarts', p.stats.smarts], ['looks', 'Looks', p.stats.looks]])),
    lifeLog(),
    h('div', { class: 'ph-list' },
      cardRow('🏯', 'Hanseong', 'Work, examinations, careers, war, faith and the town', () => go('hanseong')),
      cardRow('❤️', 'People', 'The family, the village and a patron', () => go('people')),
      cardRow('🏆', 'Achievements', `${got} of ${n} earned`, () => go('achievements')),
      cardRow('⏳', 'Time Machine', 'Rewind to any year', () => go('time'))));
  if (s.era === 'florence') return h('div', { class: 'screen ph-home' },
    h('div', { class: 'ph-top' }, charRow(),
      statCard([['happiness', 'Happiness', p.stats.happiness], ['health', 'Health', p.stats.health], ['smarts', 'Smarts', p.stats.smarts], ['looks', 'Looks', p.stats.looks]])),
    lifeLog(),
    h('div', { class: 'ph-list' },
      cardRow('⚜️', 'Florence', 'Work, the city, careers, war and the town', () => go('florence')),
      cardRow('❤️', 'People', 'The family, the parish and a patron', () => go('people')),
      cardRow('🏆', 'Achievements', `${got} of ${n} earned`, () => go('achievements')),
      cardRow('⏳', 'Time Machine', 'Rewind to any year', () => go('time'))));
  if (s.era === 'mughal') return h('div', { class: 'screen ph-home' },
    h('div', { class: 'ph-top' }, charRow(),
      statCard([['happiness', 'Happiness', p.stats.happiness], ['health', 'Health', p.stats.health], ['smarts', 'Smarts', p.stats.smarts], ['looks', 'Looks', p.stats.looks]])),
    lifeLog(),
    h('div', { class: 'ph-list' },
      cardRow('🕌', 'Agra', 'Work, the court, careers, war, faith and the town', () => go('agra')),
      cardRow('❤️', 'People', 'The family, the mohalla and a patron', () => go('people')),
      cardRow('🏆', 'Achievements', `${got} of ${n} earned`, () => go('achievements')),
      cardRow('⏳', 'Time Machine', 'Rewind to any year', () => go('time'))));
  if (s.era === 'russia') return h('div', { class: 'screen ph-home' },
    h('div', { class: 'ph-top' }, charRow(),
      statCard([['happiness', 'Happiness', p.stats.happiness], ['health', 'Health', p.stats.health], ['smarts', 'Smarts', p.stats.smarts], ['looks', 'Looks', p.stats.looks]])),
    lifeLog(),
    h('div', { class: 'ph-list' },
      cardRow('🏰', 'Petersburg', 'Work, the underground, careers, war and the town', () => go('petersburg')),
      cardRow('❤️', 'People', 'The family, the courtyard and a patron', () => go('people')),
      cardRow('🏆', 'Achievements', `${got} of ${n} earned`, () => go('achievements')),
      cardRow('⏳', 'Time Machine', 'Rewind to any year', () => go('time'))));
  if (s.era === 'qing') return h('div', { class: 'screen ph-home' },
    h('div', { class: 'ph-top' }, charRow(),
      statCard([['happiness', 'Happiness', p.stats.happiness], ['health', 'Health', p.stats.health], ['smarts', 'Smarts', p.stats.smarts], ['looks', 'Looks', p.stats.looks]])),
    lifeLog(),
    h('div', { class: 'ph-list' },
      cardRow('🏮', 'Canton', 'Work, the examinations, the river, going abroad and war', () => go('canton')),
      cardRow('❤️', 'People', 'The family, the lineage and the neighbours', () => go('people')),
      cardRow('🏆', 'Achievements', `${got} of ${n} earned`, () => go('achievements')),
      cardRow('⏳', 'Time Machine', 'Rewind to any year', () => go('time'))));
  if (s.era === 'ottoman') return h('div', { class: 'screen ph-home' },
    h('div', { class: 'ph-top' }, charRow(),
      statCard([['happiness', 'Happiness', p.stats.happiness], ['health', 'Health', p.stats.health], ['smarts', 'Smarts', p.stats.smarts], ['looks', 'Looks', p.stats.looks]])),
    lifeLog(),
    h('div', { class: 'ph-list' },
      cardRow('🕌', 'Istanbul', 'Work, the bazaar, the fire brigades, careers, war and the town', () => go('istanbul')),
      cardRow('❤️', 'People', 'The house, the mahalle and a patron', () => go('people')),
      cardRow('🏆', 'Achievements', `${got} of ${n} earned`, () => go('achievements')),
      cardRow('⏳', 'Time Machine', 'Rewind to any year', () => go('time'))));
  if (s.era === 'meiji') return h('div', { class: 'screen ph-home' },
    h('div', { class: 'ph-top' }, charRow(),
      statCard([['happiness', 'Happiness', p.stats.happiness], ['health', 'Health', p.stats.health], ['smarts', 'Smarts', p.stats.smarts], ['looks', 'Looks', p.stats.looks]])),
    lifeLog(),
    h('div', { class: 'ph-list' },
      cardRow('🎌', 'Japan', 'Work, moving on, careers, war and the town', () => go('meiji')),
      cardRow('❤️', 'People', 'The house, neighbours and a patron', () => go('people')),
      cardRow('🏆', 'Achievements', `${got} of ${n} earned`, () => go('achievements')),
      cardRow('⏳', 'Time Machine', 'Rewind to any year', () => go('time'))));
  if (s.era === 'chicago') return h('div', { class: 'screen ph-home' },
    h('div', { class: 'ph-top' }, charRow(),
      statCard([['happiness', 'Happiness', p.stats.happiness], ['health', 'Health', p.stats.health], ['smarts', 'Smarts', p.stats.smarts], ['looks', 'Looks', p.stats.looks]])),
    lifeLog(),
    h('div', { class: 'ph-list' },
      cardRow('🎷', 'Chicago', 'Work, money, careers, the Outfit, war and the town', () => go('chicago')),
      cardRow('❤️', 'People', 'Family, friends and the alderman', () => go('people')),
      cardRow('🏆', 'Achievements', `${got} of ${n} earned`, () => go('achievements')),
      cardRow('⏳', 'Time Machine', 'Rewind to any year', () => go('time'))));
  if (s.era === 'frontier') return h('div', { class: 'screen ph-home' },
    h('div', { class: 'ph-top' }, charRow(),
      statCard([['happiness', 'Happiness', p.stats.happiness], ['health', 'Health', p.stats.health], ['smarts', 'Smarts', p.stats.smarts], ['looks', 'Looks', p.stats.looks]])),
    lifeLog(),
    h('div', { class: 'ph-list' },
      cardRow('🤠', 'The West', 'Work, going west, the gold fields, careers, war and the town', () => go('frontier')),
      cardRow('❤️', 'People', 'Family, friends and neighbours', () => go('people')),
      cardRow('🏆', 'Achievements', `${got} of ${n} earned`, () => go('achievements')),
      cardRow('⏳', 'Time Machine', 'Rewind to any year', () => go('time'))));
  if (s.era === 'victorian') return h('div', { class: 'screen ph-home' },
    h('div', { class: 'ph-top' }, charRow(),
      statCard([['happiness', 'Happiness', p.stats.happiness], ['health', 'Health', p.stats.health], ['smarts', 'Smarts', p.stats.smarts], ['looks', 'Looks', p.stats.looks]])),
    lifeLog(),
    h('div', { class: 'ph-list' },
      cardRow('🎩', 'London', 'Work, careers, war, votes and the city', () => go('london')),
      cardRow('❤️', 'People', 'Family, friends and a patron', () => go('people')),
      cardRow('🏆', 'Achievements', `${got} of ${n} earned`, () => go('achievements')),
      cardRow('⏳', 'Time Machine', 'Rewind to any year', () => go('time'))));
  if (s.era === 'inca') return h('div', { class: 'screen ph-home' },
    h('div', { class: 'ph-top' }, charRow(),
      statCard([['happiness', 'Happiness', p.stats.happiness], ['health', 'Health', p.stats.health], ['smarts', 'Smarts', p.stats.smarts], ['looks', 'Looks', p.stats.looks]])),
    lifeLog(),
    h('div', { class: 'ph-list' },
      cardRow('🏔️', 'Cusco', 'Work, serving the Inca, war and the royal road', () => go('inca')),
      cardRow('❤️', 'People', 'Family, friends and the ayllu', () => go('people')),
      cardRow('🏆', 'Achievements', `${got} of ${n} earned`, () => go('achievements')),
      cardRow('⏳', 'Time Machine', 'Rewind to any year', () => go('time'))));
  if (s.era === 'aztec') return h('div', { class: 'screen ph-home' },
    h('div', { class: 'ph-top' }, charRow(),
      statCard([['happiness', 'Happiness', p.stats.happiness], ['health', 'Health', p.stats.health], ['smarts', 'Smarts', p.stats.smarts], ['looks', 'Looks', p.stats.looks]])),
    lifeLog(),
    h('div', { class: 'ph-list' },
      cardRow('🦅', 'The city', 'Work, war, temples, the ball court and the market', () => go('aztec')),
      cardRow('❤️', 'People', 'Family, friends and the calpulli', () => go('people')),
      cardRow('🏆', 'Achievements', `${got} of ${n} earned`, () => go('achievements')),
      cardRow('⏳', 'Time Machine', 'Rewind to any year', () => go('time'))));
  if (s.era === 'edo') return h('div', { class: 'screen ph-home' },
    h('div', { class: 'ph-top' }, charRow(),
      statCard([['happiness', 'Happiness', p.stats.happiness], ['health', 'Health', p.stats.health], ['smarts', 'Smarts', p.stats.smarts], ['looks', 'Looks', p.stats.looks]])),
    lifeLog(),
    h('div', { class: 'ph-list' },
      cardRow('🏯', 'Edo', 'Work, careers, the fire brigade and the floating world', () => go('edo')),
      cardRow('❤️', 'People', 'Family, friends and a patron', () => go('people')),
      cardRow('🏆', 'Achievements', `${got} of ${n} earned`, () => go('achievements')),
      cardRow('⏳', 'Time Machine', 'Rewind to any year', () => go('time'))));
  if (s.era === 'song') return h('div', { class: 'screen ph-home' },
    h('div', { class: 'ph-top' }, charRow(),
      statCard([['happiness', 'Happiness', p.stats.happiness], ['health', 'Health', p.stats.health], ['smarts', 'Smarts', p.stats.smarts], ['looks', 'Looks', p.stats.looks]])),
    lifeLog(),
    h('div', { class: 'ph-list' },
      cardRow('🏮', 'The Capital', 'Work, the examinations, serving the state, war and the city', () => go('song')),
      cardRow('❤️', 'People', 'Family, friends and a patron at court', () => go('people')),
      cardRow('🏆', 'Achievements', `${got} of ${n} earned`, () => go('achievements')),
      cardRow('⏳', 'Time Machine', 'Rewind to any year', () => go('time'))));
  if (s.era === 'vijayanagara') return h('div', { class: 'screen ph-home' },
    h('div', { class: 'ph-top' }, charRow(),
      statCard([['happiness', 'Happiness', p.stats.happiness], ['health', 'Health', p.stats.health], ['smarts', 'Smarts', p.stats.smarts], ['looks', 'Looks', p.stats.looks]])),
    lifeLog(),
    h('div', { class: 'ph-list' },
      cardRow('🛕', 'The City of Victory', 'Work, serving the Raya, war, festivals and family', () => go('vijaya')),
      cardRow('❤️', 'People', 'Family, friends and a minister at court', () => go('people')),
      cardRow('🏆', 'Achievements', `${got} of ${n} earned`, () => go('achievements')),
      cardRow('⏳', 'Time Machine', 'Rewind to any year', () => go('time'))));
  if (s.era === 'mali') return h('div', { class: 'screen ph-home' },
    h('div', { class: 'ph-top' }, charRow(),
      statCard([['happiness', 'Happiness', p.stats.happiness], ['health', 'Health', p.stats.health], ['smarts', 'Smarts', p.stats.smarts], ['looks', 'Looks', p.stats.looks]])),
    lifeLog(),
    h('div', { class: 'ph-list' },
      cardRow('🌾', 'Home', 'Work, faith, serving the Mansa, war and family', () => go('mali')),
      cardRow('❤️', 'People', 'Family, friends and a great man at court', () => go('people')),
      cardRow('🏆', 'Achievements', `${got} of ${n} earned`, () => go('achievements')),
      cardRow('⏳', 'Time Machine', 'Rewind to any year', () => go('time'))));
  if (s.era === 'abbasid') return h('div', { class: 'screen ph-home' },
    h('div', { class: 'ph-top' }, charRow(),
      statCard([['happiness', 'Happiness', p.stats.happiness], ['health', 'Health', p.stats.health], ['smarts', 'Smarts', p.stats.smarts], ['looks', 'Looks', p.stats.looks]])),
    lifeLog(),
    h('div', { class: 'ph-list' },
      cardRow('🌙', 'Baghdad', 'Work, learning, careers, war and faith', () => go('baghdad')),
      cardRow('❤️', 'People', 'Household, friends and your patron', () => go('people')),
      cardRow('🏆', 'Achievements', `${got} of ${n} earned`, () => go('achievements')),
      cardRow('⏳', 'Time Machine', 'Rewind to any year', () => go('time'))));
  if (s.era === 'byzantine') return h('div', { class: 'screen ph-home' },
    h('div', { class: 'ph-top' }, charRow(),
      statCard([['happiness', 'Happiness', p.stats.happiness], ['health', 'Health', p.stats.health], ['smarts', 'Smarts', p.stats.smarts], ['looks', 'Looks', p.stats.looks]])),
    lifeLog(),
    h('div', { class: 'ph-list' },
      cardRow('☦️', 'The City', 'Work, careers, the Hippodrome, war and faith', () => go('city')),
      cardRow('❤️', 'People', 'Household, friends and your patron', () => go('people')),
      cardRow('🏆', 'Achievements', `${got} of ${n} earned`, () => go('achievements')),
      cardRow('⏳', 'Time Machine', 'Rewind to any year', () => go('time'))));
  if (s.era === 'greek') return h('div', { class: 'screen ph-home' },
    h('div', { class: 'ph-top' }, charRow(),
      statCard([['happiness', 'Happiness', p.stats.happiness], ['health', 'Health', p.stats.health], ['smarts', 'Smarts', p.stats.smarts], ['looks', 'Looks', p.stats.looks]])),
    lifeLog(),
    h('div', { class: 'ph-list' },
      cardRow('🏛️', 'The Agora', 'Work, the polis, war, the gods and the games', () => go('agora')),
      cardRow('❤️', 'People', 'Household, friends and the great men', () => go('people')),
      cardRow('🏆', 'Achievements', `${got} of ${n} earned`, () => go('achievements')),
      cardRow('⏳', 'Time Machine', 'Rewind to any year', () => go('time'))));
  if (s.era === 'viking') return h('div', { class: 'screen ph-home' },
    h('div', { class: 'ph-top' }, charRow(),
      statCard([['happiness', 'Happiness', p.stats.happiness], ['health', 'Health', p.stats.health], ['smarts', 'Smarts', p.stats.smarts], ['looks', 'Looks', p.stats.looks]])),
    lifeLog(),
    h('div', { class: 'ph-list' },
      cardRow('🛶', 'The Hall', 'The farm, the sea, feuds, gods and the west', () => go('hall')),
      cardRow('❤️', 'People', 'Kin, your chieftain, neighbours and enemies', () => go('people')),
      cardRow('🏆', 'Achievements', `${got} of ${n} earned`, () => go('achievements')),
      cardRow('⏳', 'Time Machine', 'Rewind to any year', () => go('time'))));
  if (s.era === 'roman') return h('div', { class: 'screen ph-home' },
    h('div', { class: 'ph-top' }, charRow(),
      statCard([['happiness', 'Happiness', p.stats.happiness], ['health', 'Health', p.stats.health], ['smarts', 'Smarts', p.stats.smarts], ['looks', 'Looks', p.stats.looks]])),
    lifeLog(),
    h('div', { class: 'ph-list' },
      cardRow('🏛️', 'The Forum', 'Work, patrons, the city, the legions and the arena', () => go('forum')),
      cardRow('❤️', 'People', 'Family, your patron and friends', () => go('people')),
      cardRow('🏆', 'Achievements', `${got} of ${n} earned`, () => go('achievements')),
      cardRow('⏳', 'Time Machine', 'Rewind to any year', () => go('time'))));
  const el = h('div', { class: 'screen ph-home' },
    h('div', { class: 'ph-top' }, charRow(),
      statCard([['happiness', 'Happiness', p.stats.happiness], ['health', 'Health', p.stats.health], ['smarts', 'Smarts', p.stats.smarts], ['looks', 'Looks', p.stats.looks]])),
    lifeLog(),
    p.alive ? h('div', { class: 'ph-skip' }, h('span', null, 'Skip ahead'), [3, 5, 10].map((y) => h('button', { onclick: () => skipAhead(y) }, `${y} years`))) : null,
    h('div', { class: 'ph-list' },
      s.trip ? cardRow('🧳', `Your trip to ${s.trip.plan.city}`, `Day ${Math.min(s.trip.day, s.trip.days)} of ${s.trip.days} · ${s.trip.slot === 'day' ? 'daytime' : 'evening'}`, () => go('travel')) : null,
      s.era !== 'medieval' ? cardRow(todayWeather(s, p).emoji, 'Live today', dayLock(s, p) ?? `${dateOf(s.year, s.doy ?? 1).label} · ${todayWeather(s, p).temp}°C ${todayWeather(s, p).label.toLowerCase()} · ${SLOTS[Math.min(3, s.slot ?? 0)]}`, () => go('today')) : null,
      p.job && s.era !== 'medieval' ? cardRow('⏱️', s.shift?.kind === 'job' ? 'Continue your shift' : 'Work a shift', shiftLock(s, p) ?? `Do the job yourself as ${jobTitle(p)}`, () => playShift('job')) : null,
      p.fameCareer?.kind === 'athlete' ? cardRow(['Boxing', 'MMA'].includes(String(p.fameCareer.extra.sport)) ? '🥊' : '🏟️', ['Boxing', 'MMA'].includes(String(p.fameCareer.extra.sport)) ? 'Take a fight' : 'Play a match', matchLock(s, p) ?? `${p.fameCareer.extra.sport} · record ${p.fameCareer.extra.wins ?? 0}–${p.fameCareer.extra.losses ?? 0}`, () => playShift('match')) : null,
      p.celeb || p.ext.fame >= 20 ? cardRow('⭐', 'Fame & fans', p.celeb ? `Image ${p.celeb.image >= 0 ? '+' : ''}${p.celeb.image} · ${p.celeb.offers.filter((o) => o.y === s.year).length ? 'brand offers waiting' : 'fans, paparazzi, brands'}` : 'Fans, paparazzi and brand deals', () => go('fame')) : null,
      s.era !== 'medieval' ? cardRow('📱', 'Phone', phoneSub(), () => { app.tab.phone = 'home'; go('phone'); }, phoneBadge() ? `${phoneBadge()} new` : undefined) : null,
      cardRow('🎒', 'Possessions & Home', 'What you carry, your rooms and cupboards', () => go('bag')),
      cardRow('🏙️', 'Shops in Town', 'Real shops with limited stock', () => go('town')),
      cardRow('🩺', 'Health', 'Doctors, conditions and treatment', () => go('health')),
      cardRow('👛', 'Finances', `Net worth ${money(s, netWorth(s, p))}`, () => go('money')),
      cardRow('🏆', 'Achievements', `${got} of ${n} earned`, () => go('achievements')),
      cardRow('⏳', 'Time Machine', 'Rewind to any year', () => go('time')),
      cardRow('⚡', 'Infinity Mode', 'Optional sandbox and editors', () => go('infinity'))));
  requestAnimationFrame(() => { const m = document.getElementById('main'); if (m && app.screen === 'life') m.scrollTop = Math.max(0, (el.querySelector('.ph-log') as HTMLElement | null)?.offsetTop ?? 0) + ((el.querySelector('.ph-log') as HTMLElement | null)?.offsetHeight ?? 0) - m.clientHeight + 140; });
  return el;
}

/** Medieval home: the same header pieces above the Today screen. */
export function phoneRomeHeader(): HTMLElement[] {
  const p = P();
  return [charRow(), statCard([['happiness', 'Happiness', p.stats.happiness], ['health', 'Health', p.stats.health], ['smarts', 'Smarts', p.stats.smarts], ['looks', 'Looks', p.stats.looks]])];
}
export function phoneMedHeader(): HTMLElement[] {
  const p = P();
  const n = p.needs ?? { food: 0, drink: 0, energy: 0, warmth: 0, clean: 0 };
  return [charRow(), statCard([['health', 'Health', p.stats.health], ['food', 'Food', n.food], ['energy', 'Energy', n.energy], ['warmth', 'Warmth', n.warmth]])];
}
