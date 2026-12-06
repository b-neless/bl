// Original layered vector portraits that age with the character.
import type { Person } from '../engine/types.js';
import { track } from '../content/careers.js';

const SKIN = ['#f6dcc8', '#efc8a8', '#e0b08a', '#c99268', '#ad7650', '#8d5a3b', '#6b4029', '#4a2c1c'];
const HAIR = ['#1d1a19', '#3b2719', '#7a5233', '#a8452a', '#d9b56a', '#9a9a9a', '#e8e6e1', '#2f6fd6', '#e78fb3'];
const EYES = ['#5a3b24', '#2e6b8a', '#4f7a3a', '#7a7a7a', '#2a1c12'];
const SHIRTS = ['#4c6ef5', '#e8590c', '#2b8a3e', '#c2255c', '#5f3dc4', '#1098ad', '#f08c00', '#495057'];
const FAMILY_COLOUR: Record<string, string> = { health: '#38b2ac', safety: '#243b6b', military: '#5b6b3a', hospitality: '#f1f3f5', law: '#2d2d3a', business: '#34495e', education: '#8d6e63', trades: '#e67700', science: '#f8f9fa' };

function hash(s: string): number { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; }

export function avatarSvg(p: Person, ageIn: number, opts: { size?: number; mood?: number; dead?: boolean } = {}): string {
  const size = opts.size ?? 96;
  const age = p.flags.vampire !== undefined ? Math.min(ageIn, p.flags.vampire) : ageIn;
  const L = p.look;
  const vamp = p.flags.vampire !== undefined;
  const skin = vamp ? '#e9e4ef' : SKIN[L.skin % SKIN.length]!;
  let hairCol = HAIR[L.hairColor % HAIR.length]!;
  if (vamp) { /* vampires keep the hair colour they were turned with */ } else if (L.hairColor < 5 && age >= 72) hairCol = HAIR[6]!;
  else if (L.hairColor < 5 && age >= 55) hairCol = HAIR[5]!;
  const eye = vamp ? '#c92a2a' : EYES[L.eyes % EYES.length]!;
  const h = hash(p.id);
  let shirt = SHIRTS[h % SHIRTS.length]!;
  if (p.home.kind === 'prison') shirt = '#e8590c';
  else if (p.job && age >= 18) shirt = FAMILY_COLOUR[track(p.job.trackId).family] ?? shirt;
  const mood = opts.mood ?? p.stats.happiness;
  const child = age < 13;
  const baby = age < 3;
  const headR = baby ? 30 : child ? 27 : 24;
  const cy = baby ? 58 : child ? 54 : 50;
  const faceW = [1, 0.92, 1.06, 0.96][L.face % 4]!;
  const rx = headR * faceW;
  const ry = headR * (L.face % 4 === 1 ? 1.12 : 1.04);
  const style = baby ? -1 : L.hairStyle % 8;
  const bald = L.balding && age >= 50;
  const parts: string[] = [];
  const bg = opts.dead ? '#adb5bd' : mood >= 70 ? '#ffe8a3' : mood >= 40 ? '#d0ebff' : '#e5dbff';
  parts.push(`<circle cx="60" cy="60" r="58" fill="${bg}"/>`);
  // long hair behind the head
  if (!bald && [1, 4, 7].includes(style)) parts.push(`<path d="M${60 - rx - 4} ${cy - 4} Q60 ${cy - ry - 22} ${60 + rx + 4} ${cy - 4} L${60 + rx + 6} ${cy + ry + 10} Q60 ${cy + ry + 2} ${60 - rx - 6} ${cy + ry + 10} Z" fill="${hairCol}"/>`);
  // body
  const bodyTop = cy + ry - 2;
  parts.push(`<path d="M${baby ? 30 : 22} 122 Q${baby ? 32 : 24} ${bodyTop + 8} 60 ${bodyTop + 4} Q${baby ? 88 : 96} ${bodyTop + 8} ${baby ? 90 : 98} 122 Z" fill="${baby ? '#fcc2d7' : shirt}"/>`);
  parts.push(`<rect x="${60 - 6}" y="${cy + ry - 8}" width="12" height="10" rx="4" fill="${skin}"/>`);
  if (!baby && p.job && age >= 18 && ['law', 'business'].includes(track(p.job.trackId).family)) parts.push(`<path d="M57 ${bodyTop + 5} L60 ${bodyTop + 20} L63 ${bodyTop + 5} Z" fill="#c92a2a"/>`);
  // head
  parts.push(`<ellipse cx="60" cy="${cy}" rx="${rx}" ry="${ry}" fill="${skin}"/>`);
  parts.push(`<ellipse cx="${60 - rx + 1}" cy="${cy + 2}" rx="3.5" ry="5" fill="${skin}"/><ellipse cx="${60 + rx - 1}" cy="${cy + 2}" rx="3.5" ry="5" fill="${skin}"/>`);
  // eyes & brows
  const ey = cy + (baby ? 2 : 0);
  const ex = baby ? 10 : 9;
  parts.push(`<ellipse cx="${60 - ex}" cy="${ey}" rx="${baby ? 3.6 : 3}" ry="${baby ? 4 : 3.4}" fill="#fff"/><ellipse cx="${60 + ex}" cy="${ey}" rx="${baby ? 3.6 : 3}" ry="${baby ? 4 : 3.4}" fill="#fff"/>`);
  parts.push(`<circle cx="${60 - ex}" cy="${ey + 0.5}" r="2" fill="${opts.dead ? '#495057' : eye}"/><circle cx="${60 + ex}" cy="${ey + 0.5}" r="2" fill="${opts.dead ? '#495057' : eye}"/>`);
  if (!baby) {
    const browY = ey - 7 - (mood < 30 ? -1 : 0);
    const tilt = mood < 30 ? 2 : 0;
    parts.push(`<path d="M${60 - ex - 4} ${browY + tilt} L${60 - ex + 4} ${browY}" stroke="${age >= 60 ? '#b0b0b0' : hairCol}" stroke-width="2" stroke-linecap="round"/><path d="M${60 + ex - 4} ${browY} L${60 + ex + 4} ${browY + tilt}" stroke="${age >= 60 ? '#b0b0b0' : hairCol}" stroke-width="2" stroke-linecap="round"/>`);
  }
  // nose & mouth
  parts.push(`<path d="M60 ${ey + 4} q-2 5 1 6" stroke="rgba(0,0,0,.25)" stroke-width="1.5" fill="none" stroke-linecap="round"/>`);
  const my = ey + 13;
  const curve = mood >= 70 ? 5 : mood >= 40 ? 2 : -3;
  parts.push(`<path d="M${60 - 6} ${my} Q60 ${my + curve} ${60 + 6} ${my}" stroke="#7a3b2e" stroke-width="2" fill="none" stroke-linecap="round"/>`);
  if (child) parts.push(`<circle cx="${60 - 14}" cy="${ey + 8}" r="3.5" fill="#ff8fa3" opacity=".35"/><circle cx="${60 + 14}" cy="${ey + 8}" r="3.5" fill="#ff8fa3" opacity=".35"/>`);
  if (L.freckles && !baby) parts.push([[-13, 6], [-10, 8], [-15, 9], [13, 6], [10, 8], [15, 9]].map(([dx, dy]) => `<circle cx="${60 + dx!}" cy="${ey + dy!}" r=".9" fill="#8d5a3b" opacity=".6"/>`).join(''));
  if (age >= 45) {
    const o = Math.min(0.5, (age - 45) / 60);
    parts.push(`<path d="M${60 - ex - 6} ${ey + 2} q-2 2 -1 4 M${60 + ex + 6} ${ey + 2} q2 2 1 4 M${60 - 8} ${ey - 12} h16" stroke="rgba(0,0,0,${o})" stroke-width="1" fill="none"/>`);
  }
  if (age >= 60) parts.push(`<path d="M${60 - 10} ${my + 2} q-2 2 -1 4 M${60 + 10} ${my + 2} q2 2 1 4" stroke="rgba(0,0,0,.25)" stroke-width="1" fill="none"/>`);
  // hair on top
  if (baby) parts.push(`<path d="M56 ${cy - ry + 2} q4 -8 8 0" stroke="${hairCol}" stroke-width="3" fill="none" stroke-linecap="round"/>`);
  else if (!bald) {
    const top = cy - ry;
    const shapes = [
      `M${60 - rx} ${cy - 4} Q${60 - rx} ${top - 6} 60 ${top - 4} Q${60 + rx} ${top - 6} ${60 + rx} ${cy - 4} Q${60 + rx - 4} ${top + 8} 60 ${top + 6} Q${60 - rx + 4} ${top + 8} ${60 - rx} ${cy - 4}Z`,
      `M${60 - rx - 2} ${cy + 4} Q${60 - rx - 2} ${top - 8} 60 ${top - 6} Q${60 + rx + 2} ${top - 8} ${60 + rx + 2} ${cy + 4} Q${60 + rx - 6} ${top + 6} 60 ${top + 10} Q${60 - rx + 6} ${top + 6} ${60 - rx - 2} ${cy + 4}Z`,
      `M${60 - rx} ${cy - 2} q-4 -14 4 -${ry - 2} q6 -8 12 -2 q6 -8 12 0 q6 -6 12 2 q8 2 6 ${ry - 6} q-6 -8 -20 -6 q-12 -4 -26 6Z`,
      `M${60 - rx + 1} ${cy - 6} Q60 ${top - 3} ${60 + rx - 1} ${cy - 6} Q60 ${top + 4} ${60 - rx + 1} ${cy - 6}Z`,
      `M${60 - rx - 1} ${cy} Q${60 - rx} ${top - 7} 60 ${top - 5} Q${60 + rx} ${top - 7} ${60 + rx + 1} ${cy} Q${60 + rx - 2} ${top + 6} ${60 + 4} ${top + 8} L${60 - 2} ${top + 2} Q${60 - rx + 4} ${top + 10} ${60 - rx - 1} ${cy}Z`,
      `M${60 - rx} ${cy - 6} Q${60 - rx + 2} ${top - 4} ${60 + 4} ${top - 5} Q${60 + rx} ${top - 2} ${60 + rx} ${cy - 10} L${60 + rx - 4} ${cy - 10} Q60 ${top + 6} ${60 - rx} ${cy - 6}Z`,
      `M${60 - rx} ${cy - 3} Q${60 - rx + 2} ${top - 8} 60 ${top - 6} Q${60 + rx - 2} ${top - 8} ${60 + rx} ${cy - 3} Q${60 + 8} ${top + 4} ${60 - rx} ${cy - 3}Z`,
      `M${60 - rx - 2} ${cy + 2} Q${60 - rx} ${top - 6} 60 ${top - 6} Q${60 + rx} ${top - 6} ${60 + rx + 2} ${cy + 2} Q${60 + rx - 6} ${top + 4} 60 ${top + 4} Q${60 - rx + 6} ${top + 4} ${60 - rx - 2} ${cy + 2}Z`,
    ];
    parts.push(`<path d="${shapes[style]}" fill="${hairCol}"/>`);
    if (style === 4) parts.push(`<circle cx="60" cy="${top - 6}" r="7" fill="${hairCol}"/>`);
  } else {
    parts.push(`<path d="M${60 - rx + 1} ${cy - 2} q-1 -6 3 -8 M${60 + rx - 1} ${cy - 2} q1 -6 -3 -8" stroke="${hairCol}" stroke-width="4" fill="none" stroke-linecap="round"/>`);
  }
  if (L.glasses && !child) parts.push(`<g stroke="#343a40" stroke-width="1.6" fill="rgba(255,255,255,.15)"><circle cx="${60 - ex}" cy="${ey}" r="6"/><circle cx="${60 + ex}" cy="${ey}" r="6"/><path d="M${60 - ex + 6} ${ey} h${2 * ex - 12}"/></g>`);
  const filter = opts.dead ? ' style="filter:grayscale(1)"' : '';
  return `<svg viewBox="0 0 120 120" width="${size}" height="${size}" role="img" aria-label="Portrait"${filter}><defs><clipPath id="c${h}"><circle cx="60" cy="60" r="58"/></clipPath></defs><g clip-path="url(#c${h})">${parts.join('')}</g></svg>`;
}

export function petSvg(species: string, size = 48): string {
  const c = species === 'Dog' ? '#c08552' : species === 'Cat' ? '#868e96' : species === 'Horse' ? '#8b5a2b' : species === 'Parrot' ? '#40c057' : species === 'Goldfish' ? '#fd7e14' : '#e9c46a';
  const ears = species === 'Cat' ? '<path d="M38 40 L44 22 L54 36 Z M82 40 L76 22 L66 36 Z" fill="C"/>' : species === 'Dog' ? '<ellipse cx="36" cy="50" rx="9" ry="18" fill="#8b5e34"/><ellipse cx="84" cy="50" rx="9" ry="18" fill="#8b5e34"/>' : species === 'Rabbit' ? '<ellipse cx="50" cy="22" rx="6" ry="18" fill="C"/><ellipse cx="70" cy="22" rx="6" ry="18" fill="C"/>' : '';
  return `<svg viewBox="0 0 120 120" width="${size}" height="${size}" aria-hidden="true"><circle cx="60" cy="60" r="58" fill="#fff3bf"/>${ears.replace(/C/g, c)}<ellipse cx="60" cy="64" rx="30" ry="27" fill="${c}"/><circle cx="50" cy="58" r="3.5" fill="#212529"/><circle cx="70" cy="58" r="3.5" fill="#212529"/><ellipse cx="60" cy="70" rx="5" ry="3.5" fill="#495057"/><path d="M54 77 q6 5 12 0" stroke="#495057" stroke-width="2" fill="none"/></svg>`;
}
