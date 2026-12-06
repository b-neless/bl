// BL character art — original layered vector portraits.
// Every portrait is assembled from hand-tuned Bézier parts in a normalised head
// space, so the same hairstyle, face shape or outfit adapts to babies, children,
// adults and the elderly. Appearance follows the person's data: skin, hair,
// eyes, face shape, glasses, freckles, balding, age, mood, job and situation.
import type { Person } from '../engine/types.js';
import { track } from '../content/careers.js';

// ------------------------------------------------------------ palettes
const SKIN: [string, string, string][] = [ // base, shade, lip
  ['#FFE4D4', '#F2BFA6', '#D98A7E'], ['#F9D3B8', '#E8AF8F', '#CF7F6E'], ['#EFBF99', '#D99D74', '#C27160'], ['#DFA679', '#C38359', '#A95F4C'],
  ['#C48A5F', '#A56C44', '#8E4D3C'], ['#A16A44', '#835234', '#6E3B2C'], ['#7D4E31', '#643B24', '#552B20'], ['#5A3623', '#46291A', '#3D1E16'],
];
const HAIR: [string, string, string][] = [ // base, shade, sheen
  ['#2A211F', '#171211', '#5A4A45'], ['#4B2F22', '#2F1C14', '#7A5443'], ['#7C5030', '#5A3720', '#B07D55'], ['#A4472A', '#7A3019', '#D9744F'],
  ['#E2B867', '#C0923F', '#F7DFA0'], ['#A9A9AE', '#86868C', '#D4D4D8'], ['#ECE8E2', '#CFC9C0', '#FFFFFF'], ['#3D7FD9', '#2A5DAA', '#7FB2F2'], ['#EE88B6', '#C9628F', '#FFB9D8'],
];
const EYES = ['#5B3A21', '#3C7DB3', '#4E8A4A', '#768690', '#2B1C12'];
const INK = '#26170F';

type Stage = 'baby' | 'child' | 'teen' | 'adult' | 'middle' | 'elder';
type Expr = 'joy' | 'happy' | 'neutral' | 'sad' | 'upset' | 'dead' | 'surprised';

export interface AvatarOpts { size?: number; mood?: number; dead?: boolean; frame?: boolean; bg?: string; expr?: Expr }

function hash(s: string): number { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function mix(a: string, b: string, t: number): string {
  const p = (c: string) => { const x = c.length === 4 ? '#' + c[1]! + c[1]! + c[2]! + c[2]! + c[3]! + c[3]! : c; return [1, 3, 5].map((i) => parseInt(x.slice(i, i + 2), 16)); };
  const x = p(a), y = p(b);
  return '#' + x.map((v, i) => Math.round(v + (y[i]! - v) * t).toString(16).padStart(2, '0')).join('');
}
const f1 = (n: number) => (Math.round(n * 10) / 10).toString();

function stageOf(age: number): Stage {
  return age < 3 ? 'baby' : age < 13 ? 'child' : age < 20 ? 'teen' : age < 45 ? 'adult' : age < 65 ? 'middle' : 'elder';
}

interface Geo { cx: number; cy: number; rx: number; ry: number; eye: number; ey: number; ex: number; sh: number; jaw: number; chin: number }
const BASE: Record<Stage, Omit<Geo, 'cx' | 'jaw' | 'chin'>> = {
  baby: { cy: 61, rx: 26, ry: 25, eye: 1.28, ey: 5.5, ex: 10.4, sh: 0.62 },
  child: { cy: 55, rx: 23.5, ry: 25.5, eye: 1.16, ey: 4, ex: 9.8, sh: 0.8 },
  teen: { cy: 51, rx: 21.5, ry: 26, eye: 1.05, ey: 3, ex: 9.2, sh: 0.93 },
  adult: { cy: 50, rx: 21, ry: 26.5, eye: 1, ey: 2.5, ex: 9.2, sh: 1 },
  middle: { cy: 50, rx: 21.2, ry: 26.5, eye: 0.98, ey: 2.5, ex: 9.2, sh: 1 },
  elder: { cy: 51, rx: 21.6, ry: 26.2, eye: 0.95, ey: 2.8, ex: 9.2, sh: 0.98 },
};
// face shapes: oval, round, square, heart, long
const FACE: [number, number, number, number][] = [[1, 1, 0.72, 0.34], [1.06, 0.96, 0.84, 0.46], [1.02, 1, 0.9, 0.52], [0.98, 1, 0.6, 0.2], [0.95, 1.07, 0.7, 0.36]];

/** Build path data from normalised head-space coordinates (x, y in −1…1 around the head). */
function hp(g: Geo, d: string): string {
  const t = d.trim().split(/\s+/);
  let out = '', xy: number[] = [];
  for (const tok of t) {
    if (/^[A-Za-z]$/.test(tok)) { out += tok; continue; }
    xy.push(Number(tok));
    if (xy.length === 2) { out += `${f1(g.cx + xy[0]! * g.rx)} ${f1(g.cy + xy[1]! * g.ry)} `; xy = []; }
  }
  return out;
}

function facePath(g: Geo): string {
  const { cx, cy, rx, ry, jaw, chin } = g;
  const top = cy - ry;
  const side = (s: 1 | -1) => `C${f1(cx + s * rx * 0.56)} ${f1(top)} ${f1(cx + s * rx)} ${f1(top + ry * 0.36)} ${f1(cx + s * rx)} ${f1(cy - ry * 0.1)}`
    + `C${f1(cx + s * rx)} ${f1(cy + ry * 0.36)} ${f1(cx + s * (rx * jaw + rx * 0.1))} ${f1(cy + ry * 0.6)} ${f1(cx + s * rx * jaw)} ${f1(cy + ry * 0.72)}`
    + `C${f1(cx + s * rx * jaw * 0.66)} ${f1(cy + ry * 0.92)} ${f1(cx + s * rx * chin)} ${f1(cy + ry)} ${f1(cx)} ${f1(cy + ry)}`;
  // right side top→chin, then left side chin→top (reverse of the left curve)
  const r = side(1);
  const l = `C${f1(cx - rx * chin)} ${f1(cy + ry)} ${f1(cx - rx * jaw * 0.66)} ${f1(cy + ry * 0.92)} ${f1(cx - rx * jaw)} ${f1(cy + ry * 0.72)}`
    + `C${f1(cx - (rx * jaw + rx * 0.1))} ${f1(cy + ry * 0.6)} ${f1(cx - rx)} ${f1(cy + ry * 0.36)} ${f1(cx - rx)} ${f1(cy - ry * 0.1)}`
    + `C${f1(cx - rx)} ${f1(top + ry * 0.36)} ${f1(cx - rx * 0.56)} ${f1(top)} ${f1(cx)} ${f1(top)}`;
  return `M${f1(cx)} ${f1(top)}${r}${l}Z`;
}

// ------------------------------------------------------------ hair
interface HairShape { back?: string; front?: string; extra?: string; strands?: string; shine?: boolean; skinShow?: boolean }

function scallop(g: Geo, cx0: number, cy0: number, r: number, n: number, bump: number, from = 0, to = Math.PI * 2): string {
  let d = '';
  for (let i = 0; i <= n; i++) {
    const a = from + ((to - from) * i) / n;
    const x = cx0 + Math.cos(a) * r, y = cy0 + Math.sin(a) * r;
    if (i === 0) { d += `M${f1(g.cx + x * g.rx)} ${f1(g.cy + y * g.ry)}`; continue; }
    const am = from + ((to - from) * (i - 0.5)) / n;
    const qx = cx0 + Math.cos(am) * (r + bump), qy = cy0 + Math.sin(am) * (r + bump);
    d += `Q${f1(g.cx + qx * g.rx)} ${f1(g.cy + qy * g.ry)} ${f1(g.cx + x * g.rx)} ${f1(g.cy + y * g.ry)}`;
  }
  return d + 'Z';
}

function hairShape(style: number, g: Geo): HairShape {
  const H = (d: string) => hp(g, d);
  const cap = H('M -1.06 0.06 C -1.14 -0.78 -0.62 -1.2 0 -1.2 C 0.62 -1.2 1.14 -0.78 1.06 0.06 C 1.0 -0.26 0.92 -0.44 0.8 -0.54 C 0.5 -0.44 0.06 -0.48 -0.3 -0.6 C -0.5 -0.52 -0.62 -0.58 -0.72 -0.6 C -0.88 -0.44 -0.98 -0.22 -1.06 0.06 Z');
  switch (style) {
    case 0: return { front: cap, strands: H('M -0.5 -0.95 C -0.3 -0.75 -0.2 -0.66 -0.1 -0.6 M 0.25 -1.0 C 0.35 -0.8 0.45 -0.62 0.55 -0.55'), shine: true };
    case 1: return { // long & flowing
      back: H('M -1.12 -0.2 C -1.28 -1.02 -0.6 -1.32 0 -1.3 C 0.6 -1.32 1.28 -1.02 1.12 -0.2 C 1.22 0.6 1.3 1.25 1.22 1.9 L -1.22 1.9 C -1.3 1.25 -1.22 0.6 -1.12 -0.2 Z'),
      front: H('M 0.02 -1.2 C -0.62 -1.22 -1.1 -0.82 -1.1 -0.1 C -1.12 0.42 -1.04 0.86 -0.94 1.1 C -0.9 0.42 -0.86 -0.18 -0.62 -0.54 C -0.4 -0.78 -0.16 -0.92 0.02 -1.04 Z M 0.02 -1.2 C 0.62 -1.22 1.1 -0.82 1.1 -0.1 C 1.12 0.42 1.04 0.86 0.94 1.1 C 0.9 0.42 0.86 -0.18 0.62 -0.54 C 0.4 -0.78 0.16 -0.92 0.02 -1.04 Z'),
      strands: H('M -0.86 -0.4 C -0.98 0.2 -0.98 0.7 -0.92 1.05 M 0.86 -0.4 C 0.98 0.2 0.98 0.7 0.92 1.05 M -1.12 0.5 C -1.16 1.0 -1.14 1.4 -1.1 1.8'), shine: true };
    case 2: return { // curly
      back: scallop(g, 0, -0.28, 1.22, 16, 0.16, Math.PI * 0.78, Math.PI * 2.22),
      front: H('M -1.08 0.1 C -1.15 -0.7 -0.6 -1.22 0 -1.22 C 0.6 -1.22 1.15 -0.7 1.08 0.1 L 0.95 -0.3 L 0.78 -0.5 L 0.55 -0.42 L 0.32 -0.6 L 0.08 -0.46 L -0.16 -0.62 L -0.4 -0.46 L -0.62 -0.6 L -0.82 -0.4 L -0.96 -0.32 Z'),
      strands: H('M -0.6 -0.95 Q -0.45 -0.8 -0.6 -0.68 M 0.1 -1.05 Q 0.25 -0.9 0.1 -0.78 M 0.62 -0.9 Q 0.78 -0.76 0.62 -0.64') };
    case 3: return { // buzz cut
      front: H('M -1.02 -0.12 C -1.04 -0.86 -0.56 -1.1 0 -1.1 C 0.56 -1.1 1.04 -0.86 1.02 -0.12 C 0.92 -0.42 0.62 -0.62 0 -0.64 C -0.62 -0.62 -0.92 -0.42 -1.02 -0.12 Z'), skinShow: true };
    case 4: return { // ponytail
      back: H('M 0.72 -0.68 C 1.42 -0.62 1.62 0.3 1.36 1.32 C 1.18 0.72 1.02 0.18 0.8 -0.14 Z'),
      front: H('M -1.06 0.02 C -1.12 -0.8 -0.6 -1.2 0 -1.2 C 0.62 -1.2 1.12 -0.8 1.06 0.02 C 0.98 -0.32 0.86 -0.56 0.64 -0.64 C 0.3 -0.7 -0.3 -0.7 -0.62 -0.64 C -0.86 -0.56 -0.98 -0.32 -1.06 0.02 Z'),
      extra: `<ellipse cx="${f1(g.cx + 0.86 * g.rx)}" cy="${f1(g.cy - 0.62 * g.ry)}" rx="${f1(g.rx * 0.13)}" ry="${f1(g.ry * 0.1)}" fill="#E8505B"/>`,
      strands: H('M -0.4 -1.02 C -0.2 -0.84 0.2 -0.84 0.6 -0.9 M 1.2 -0.2 C 1.3 0.3 1.3 0.7 1.26 1.1'), shine: true };
    case 5: return { // undercut
      front: H('M -1.02 -0.1 C -1.04 -0.7 -0.8 -0.9 -0.78 -0.9 C -0.8 -1.22 -0.2 -1.5 0.42 -1.36 C 1.0 -1.24 1.2 -0.84 1.04 -0.46 C 1.04 -0.3 1.03 -0.2 1.02 -0.1 C 0.96 -0.3 0.9 -0.4 0.86 -0.44 C 0.58 -0.74 0.0 -0.72 -0.42 -0.5 C -0.62 -0.42 -0.78 -0.46 -0.86 -0.5 C -0.94 -0.38 -0.99 -0.24 -1.02 -0.1 Z'),
      strands: H('M -0.5 -1.1 C -0.1 -1.2 0.4 -1.1 0.8 -0.8 M -0.6 -0.9 C -0.2 -0.98 0.3 -0.9 0.66 -0.66'), shine: true };
    case 6: return { // bob
      back: H('M -1.14 -0.22 C -1.24 -1.02 -0.6 -1.3 0 -1.28 C 0.6 -1.3 1.24 -1.02 1.14 -0.22 C 1.2 0.34 1.18 0.72 1.04 0.9 L -1.04 0.9 C -1.18 0.72 -1.2 0.34 -1.14 -0.22 Z'),
      front: H('M -1.08 0.08 C -1.14 -0.82 -0.6 -1.22 0 -1.22 C 0.6 -1.22 1.14 -0.82 1.08 0.08 C 1.02 -0.22 0.96 -0.34 0.9 -0.4 L -0.9 -0.4 C -0.96 -0.34 -1.02 -0.22 -1.08 0.08 Z M -1.1 -0.32 C -1.18 0.3 -1.12 0.72 -0.98 0.9 L -0.8 0.9 C -0.9 0.5 -0.92 0.0 -0.86 -0.36 Z M 1.1 -0.32 C 1.18 0.3 1.12 0.72 0.98 0.9 L 0.8 0.9 C 0.9 0.5 0.92 0.0 0.86 -0.36 Z'),
      strands: H('M -0.5 -0.42 L -0.46 -0.9 M 0.0 -0.42 L 0.0 -0.95 M 0.5 -0.42 L 0.46 -0.9'), shine: true };
    case 7: { // braids
      const braid = (x: number) => { let s = ''; for (let i = 0; i < 9; i++) { const y = -0.2 + i * 0.22; s += `<ellipse cx="${f1(g.cx + x * g.rx)}" cy="${f1(g.cy + y * g.ry)}" rx="${f1(g.rx * 0.13)}" ry="${f1(g.ry * 0.13)}"/>`; } return s; };
      return {
        back: H('M -1.1 -0.2 C -1.24 -1.0 -0.6 -1.28 0 -1.26 C 0.6 -1.28 1.24 -1.0 1.1 -0.2 L 1.1 0.2 L -1.1 0.2 Z'),
        extra: `<g>${[-1.12, -0.92, 0.92, 1.12].map(braid).join('')}</g>`,
        front: H('M -1.06 0.02 C -1.12 -0.8 -0.6 -1.2 0 -1.2 C 0.6 -1.2 1.12 -0.8 1.06 0.02 C 0.98 -0.32 0.86 -0.56 0.64 -0.64 C 0.3 -0.7 0.06 -0.66 0 -0.62 C -0.06 -0.66 -0.3 -0.7 -0.64 -0.64 C -0.86 -0.56 -0.98 -0.32 -1.06 0.02 Z'),
        strands: H('M 0 -1.18 L 0 -0.66 M -0.5 -1.05 C -0.55 -0.9 -0.62 -0.78 -0.7 -0.66 M 0.5 -1.05 C 0.55 -0.9 0.62 -0.78 0.7 -0.66') };
    }
    case 8: return { // side part
      front: H('M -1.06 0.02 C -1.12 -0.82 -0.56 -1.22 0.06 -1.2 C 0.66 -1.18 1.12 -0.82 1.06 0.02 C 1.02 -0.34 0.94 -0.5 0.82 -0.56 C 0.44 -0.62 -0.04 -0.56 -0.36 -0.4 C -0.54 -0.56 -0.6 -0.74 -0.58 -0.82 C -0.82 -0.56 -0.96 -0.3 -1.06 0.02 Z'),
      strands: H('M -0.58 -0.82 C -0.5 -1.0 -0.4 -1.1 -0.3 -1.16 M -0.2 -0.62 C 0.2 -0.86 0.6 -0.84 0.9 -0.62'), shine: true };
    case 9: return { // quiff
      front: H('M -1.04 -0.02 C -1.1 -0.7 -0.7 -1.0 -0.5 -1.08 C -0.4 -1.38 0.3 -1.48 0.72 -1.26 C 1.02 -1.12 1.12 -0.7 1.04 -0.02 C 0.98 -0.34 0.9 -0.5 0.78 -0.58 C 0.4 -0.7 -0.1 -0.66 -0.44 -0.56 C -0.7 -0.5 -0.92 -0.34 -1.04 -0.02 Z'),
      strands: H('M -0.4 -1.1 C -0.1 -1.36 0.3 -1.4 0.62 -1.24 M -0.3 -0.8 C 0.0 -1.1 0.4 -1.14 0.7 -0.96'), shine: true };
    case 10: return { // bun
      back: `<circle cx="${f1(g.cx)}" cy="${f1(g.cy - 1.24 * g.ry)}" r="${f1(g.rx * 0.42)}"/>`,
      front: H('M -1.06 0.02 C -1.12 -0.8 -0.6 -1.2 0 -1.2 C 0.6 -1.2 1.12 -0.8 1.06 0.02 C 0.98 -0.32 0.86 -0.56 0.64 -0.66 C 0.3 -0.72 -0.3 -0.72 -0.64 -0.66 C -0.86 -0.56 -0.98 -0.32 -1.06 0.02 Z'),
      strands: H('M -0.6 -0.95 C -0.3 -0.82 0.3 -0.82 0.6 -0.95'), shine: true };
    default: return { // 11: long wavy
      back: H('M -1.14 -0.2 C -1.3 -1.02 -0.6 -1.32 0 -1.3 C 0.6 -1.32 1.3 -1.02 1.14 -0.2 C 1.34 0.3 1.1 0.6 1.3 1.0 C 1.46 1.36 1.2 1.6 1.24 1.9 L -1.24 1.9 C -1.2 1.6 -1.46 1.36 -1.3 1.0 C -1.1 0.6 -1.34 0.3 -1.14 -0.2 Z'),
      front: H('M -1.08 0.3 C -1.2 -0.6 -0.7 -1.22 0.1 -1.22 C 0.7 -1.2 1.14 -0.8 1.08 0.0 C 1.02 -0.3 0.9 -0.5 0.74 -0.58 C 0.3 -0.64 -0.3 -0.5 -0.62 -0.24 C -0.86 -0.04 -1.0 0.14 -1.08 0.3 Z M 1.08 -0.2 C 1.2 0.3 1.0 0.7 1.08 1.0 L 0.92 1.0 C 0.86 0.6 0.96 0.2 0.86 -0.3 Z'),
      strands: H('M -0.3 -0.98 C 0.1 -1.06 0.5 -0.96 0.8 -0.7 M -1.24 0.6 C -1.3 1.0 -1.16 1.3 -1.2 1.7 M 1.24 0.6 C 1.34 1.0 1.18 1.3 1.22 1.7'), shine: true };
  }
}

/** Map stored hairstyle (0–7, the haircut menu) to a drawn style, with gender-typical variants for NPCs who never chose a cut. */
function drawnStyle(p: Person): number {
  const s = ((p.look.hairStyle % 8) + 8) % 8;
  if (p.flags.hairPicked) return s;
  if (p.gender === 'male') return [0, 8, 2, 3, 9, 5, 0, 7][s]!;
  if (p.gender === 'female') return [6, 1, 2, 10, 4, 11, 6, 7][s]!;
  return s;
}

// ------------------------------------------------------------ outfits
interface Outfit { base: string; shade: string; detail: string; key: string }

function outfitFor(p: Person, age: number, st: Stage, g: Geo, h: number, skin: string): Outfit {
  const { cx } = g;
  const sy = g.cy + g.ry + 3; // shoulder line
  const W = 46 * g.sh;
  const vneck = (depth: number, fill: string) => `<path d="M${f1(cx - 9)} ${f1(sy - 1)} L${f1(cx)} ${f1(sy + depth)} L${f1(cx + 9)} ${f1(sy - 1)} Z" fill="${fill}"/>`;
  const collar = (c: string) => `<path d="M${f1(cx - 11)} ${f1(sy - 2)} L${f1(cx - 3)} ${f1(sy + 8)} L${f1(cx)} ${f1(sy + 2)} L${f1(cx + 3)} ${f1(sy + 8)} L${f1(cx + 11)} ${f1(sy - 2)} L${f1(cx + 6)} ${f1(sy - 3)} L${f1(cx)} ${f1(sy + 1)} L${f1(cx - 6)} ${f1(sy - 3)} Z" fill="${c}"/>`;
  const tie = (c: string) => `<path d="M${f1(cx - 2.4)} ${f1(sy + 1.5)} L${f1(cx + 2.4)} ${f1(sy + 1.5)} L${f1(cx + 1.6)} ${f1(sy + 4.5)} L${f1(cx + 3.4)} ${f1(sy + 22)} L${f1(cx)} ${f1(sy + 26)} L${f1(cx - 3.4)} ${f1(sy + 22)} L${f1(cx - 1.6)} ${f1(sy + 4.5)} Z" fill="${c}"/>`;
  const lapels = (c: string) => `<path d="M${f1(cx - 13)} ${f1(sy - 2)} L${f1(cx - 2)} ${f1(sy + 24)} L${f1(cx - 8)} ${f1(sy + 30)} L${f1(cx - W * 0.5)} ${f1(sy + 30)} L${f1(cx - W * 0.45)} ${f1(sy + 4)} Z M${f1(cx + 13)} ${f1(sy - 2)} L${f1(cx + 2)} ${f1(sy + 24)} L${f1(cx + 8)} ${f1(sy + 30)} L${f1(cx + W * 0.5)} ${f1(sy + 30)} L${f1(cx + W * 0.45)} ${f1(sy + 4)} Z" fill="${c}"/>`;
  const PAL = ['#FF6B4A', '#3BB4E5', '#3DC98C', '#F4B740', '#E86CA8', '#7C6CF0', '#2BB3A3', '#F08A3C'];
  const pick = (k: number) => PAL[(h >>> k) % PAL.length]!;
  const fc = p.fameCareer?.kind;
  const job = p.job && age >= 16 ? track(p.job.trackId).family : '';
  if (p.flags.vampire !== undefined && st !== 'baby' && st !== 'child') {
    return { base: '#1F1A2B', shade: '#120E1A', key: 'vamp', detail: `<path d="M${f1(cx - 15)} ${f1(sy - 6)} L${f1(cx - 4)} ${f1(sy + 12)} L${f1(cx)} ${f1(sy + 2)} L${f1(cx + 4)} ${f1(sy + 12)} L${f1(cx + 15)} ${f1(sy - 6)} L${f1(cx + 20)} ${f1(sy + 4)} L${f1(cx)} ${f1(sy + 30)} L${f1(cx - 20)} ${f1(sy + 4)} Z" fill="#8E1B2C"/>${collar('#F4F1EA')}` };
  }
  if (p.home.kind === 'prison') return { base: '#F07A2A', shade: '#C95E17', key: 'prison', detail: `${vneck(12, skin)}<rect x="${f1(cx + 9)}" y="${f1(sy + 12)}" width="12" height="7" rx="1.5" fill="#FFF4E6"/><path d="M${f1(cx + 11)} ${f1(sy + 15.5)} h8" stroke="#C95E17" stroke-width="1.6"/>` };
  if (st === 'baby') { const c = ['#FFD3E2', '#CDE8FF', '#D7F5DF', '#FFF0C2'][h % 4]!; return { base: c, shade: mix(c, '#7A6A80', 0.18), key: 'baby' + c, detail: `<circle cx="${f1(cx)}" cy="${f1(sy + 10)}" r="1.6" fill="#fff"/><circle cx="${f1(cx)}" cy="${f1(sy + 17)}" r="1.6" fill="#fff"/><path d="M${f1(cx - 9)} ${f1(sy - 1)} Q${f1(cx)} ${f1(sy + 6)} ${f1(cx + 9)} ${f1(sy - 1)}" fill="none" stroke="#fff" stroke-width="2.2"/>` }; }
  if (fc === 'royal') return { base: '#24345E', shade: '#18233F', key: 'royal', detail: `${collar('#F7F3EA')}<path d="M${f1(cx - W * 0.5)} ${f1(sy + 4)} L${f1(cx + W * 0.42)} ${f1(sy + 34)} L${f1(cx + W * 0.5)} ${f1(sy + 26)} L${f1(cx - W * 0.4)} ${f1(sy - 2)} Z" fill="#D63A48"/><circle cx="${f1(cx + 12)}" cy="${f1(sy + 14)}" r="3.4" fill="#F4C542"/><circle cx="${f1(cx + 12)}" cy="${f1(sy + 14)}" r="1.6" fill="#D63A48"/>` };
  if (fc === 'athlete') { const c = pick(3); return { base: c, shade: mix(c, '#000', 0.2), key: 'ath' + c, detail: `${vneck(6, skin)}<path d="M${f1(cx - 10)} ${f1(sy - 1)} L${f1(cx)} ${f1(sy + 7)} L${f1(cx + 10)} ${f1(sy - 1)}" fill="none" stroke="#fff" stroke-width="2"/><text x="${f1(cx)}" y="${f1(sy + 24)}" font-family="Montserrat, sans-serif" font-weight="900" font-size="13" text-anchor="middle" fill="#fff">${(h % 89) + 1}</text>` }; }
  if (fc === 'musician') return { base: '#26232A', shade: '#151316', key: 'mus', detail: `${vneck(10, '#F2EEE8')}${lapels('#3A3640')}<circle cx="${f1(cx - 14)}" cy="${f1(sy + 14)}" r="1.2" fill="#C9C9CF"/><circle cx="${f1(cx - 13)}" cy="${f1(sy + 20)}" r="1.2" fill="#C9C9CF"/>` };
  if (fc === 'actor') return { base: '#5A2B5E', shade: '#3E1C41', key: 'act', detail: `${vneck(11, '#F7F3EA')}${lapels('#7A3C80')}<path d="M${f1(cx - 3)} ${f1(sy + 3)} L${f1(cx + 3)} ${f1(sy + 3)} L${f1(cx + 4.5)} ${f1(sy + 6)} L${f1(cx)} ${f1(sy + 5)} L${f1(cx - 4.5)} ${f1(sy + 6)} Z" fill="#1A1A1A"/>` };
  if (fc === 'creator') { const c = pick(5); return { base: c, shade: mix(c, '#000', 0.2), key: 'cre' + c, detail: `<path d="M${f1(cx - 15)} ${f1(sy - 2)} Q${f1(cx)} ${f1(sy + 10)} ${f1(cx + 15)} ${f1(sy - 2)}" fill="none" stroke="#2A2A33" stroke-width="3.2"/><circle cx="${f1(cx - 15)}" cy="${f1(sy - 1)}" r="4" fill="#2A2A33"/><circle cx="${f1(cx + 15)}" cy="${f1(sy - 1)}" r="4" fill="#2A2A33"/>` }; }
  if (fc === 'politician' || job === 'law' || job === 'business') {
    const suit = fc === 'politician' ? '#1F2B44' : job === 'law' ? '#2A2D35' : ['#2C3E57', '#3A3F47', '#3B2E2A'][h % 3]!;
    const tc = ['#C8343F', '#2F6FB5', '#2E8B6A', '#B8862F'][h % 4]!;
    return { base: suit, shade: mix(suit, '#000', 0.3), key: 'suit' + suit + tc, detail: `${vneck(26, '#F5F3EF')}${collar('#FFFFFF')}${tie(tc)}${lapels(mix(suit, '#fff', 0.08))}${fc === 'politician' ? `<circle cx="${f1(cx - 14)}" cy="${f1(sy + 10)}" r="2" fill="#F4C542"/>` : ''}` };
  }
  if (job === 'health') return { base: '#2BA8A0', shade: '#1E827C', key: 'scrubs', detail: `${vneck(12, skin)}<path d="M${f1(cx - 13)} ${f1(sy - 3)} C${f1(cx - 15)} ${f1(sy + 14)} ${f1(cx + 2)} ${f1(sy + 20)} ${f1(cx + 9)} ${f1(sy + 12)}" fill="none" stroke="#39434A" stroke-width="2"/><circle cx="${f1(cx + 9)}" cy="${f1(sy + 13)}" r="3" fill="#C9D1D6" stroke="#39434A" stroke-width="1.4"/>` };
  if (job === 'safety') return { base: '#24365C', shade: '#172540', key: 'police', detail: `${collar('#2E4470')}<path d="M${f1(cx - 1.2)} ${f1(sy + 2)} h2.4 v28 h-2.4z" fill="#172540"/><path d="M${f1(cx - 15)} ${f1(sy + 10)} l3 -2 3 2 -.6 4 -2.4 1.4 -2.4 -1.4z" fill="#F4C542"/>` };
  if (job === 'military') return { base: '#5C6B3C', shade: '#45512B', key: 'mil', detail: `${collar('#6E7F49')}<rect x="${f1(cx - W * 0.42)}" y="${f1(sy + 1)}" width="9" height="3" rx="1" fill="#C9A43C"/><rect x="${f1(cx + W * 0.42 - 9)}" y="${f1(sy + 1)}" width="9" height="3" rx="1" fill="#C9A43C"/><rect x="${f1(cx + 8)}" y="${f1(sy + 12)}" width="8" height="5" fill="#7E1E2C"/>` };
  if (job === 'science') return { base: '#F3F5F7', shade: '#D3DAE0', key: 'lab', detail: `${vneck(18, '#5B8DD6')}<path d="M${f1(cx - 13)} ${f1(sy - 2)} L${f1(cx - 1)} ${f1(sy + 26)} M${f1(cx + 13)} ${f1(sy - 2)} L${f1(cx + 1)} ${f1(sy + 26)}" stroke="#C3CCD4" stroke-width="2.2"/><rect x="${f1(cx + 12)}" y="${f1(sy + 12)}" width="7" height="2" fill="#C3CCD4"/><rect x="${f1(cx + 14)}" y="${f1(sy + 7)}" width="1.6" height="7" fill="#2F6FB5"/>` };
  if (job === 'trades' || job === 'outdoors' && h % 2) return { base: '#5B6670', shade: '#454E57', key: 'hivis', detail: `<path d="M${f1(cx - W * 0.5)} ${f1(sy + 2)} L${f1(cx - 8)} ${f1(sy - 1)} L${f1(cx - 3)} ${f1(sy + 30)} L${f1(cx - W * 0.5)} ${f1(sy + 30)} Z M${f1(cx + W * 0.5)} ${f1(sy + 2)} L${f1(cx + 8)} ${f1(sy - 1)} L${f1(cx + 3)} ${f1(sy + 30)} L${f1(cx + W * 0.5)} ${f1(sy + 30)} Z" fill="#FF8A1F"/><path d="M${f1(cx - W * 0.46)} ${f1(sy + 16)} L${f1(cx - 5)} ${f1(sy + 16)} M${f1(cx + W * 0.46)} ${f1(sy + 16)} L${f1(cx + 5)} ${f1(sy + 16)}" stroke="#F4F7D9" stroke-width="2.6"/>` };
  if (job === 'outdoors') return { base: '#B8433A', shade: '#8E3029', key: 'plaid', detail: `${collar('#9C362E')}<path d="M${f1(cx - W * 0.5)} ${f1(sy + 10)} H${f1(cx + W * 0.5)} M${f1(cx - W * 0.5)} ${f1(sy + 20)} H${f1(cx + W * 0.5)} M${f1(cx - 20)} ${f1(sy)} V${f1(sy + 30)} M${f1(cx + 20)} ${f1(sy)} V${f1(sy + 30)}" stroke="#2B2B33" stroke-width="2" opacity=".35"/>` };
  if (job === 'hospitality' || job === 'starter') { const c = job === 'hospitality' ? '#F2EEE6' : pick(2); return { base: c, shade: mix(c, '#000', 0.16), key: 'apron' + c, detail: `${collar(mix(c, '#fff', 0.2))}<path d="M${f1(cx - 13)} ${f1(sy + 8)} H${f1(cx + 13)} V${f1(sy + 32)} H${f1(cx - 13)} Z" fill="#2E2A28"/><path d="M${f1(cx - 13)} ${f1(sy + 8)} L${f1(cx - 9)} ${f1(sy - 2)} M${f1(cx + 13)} ${f1(sy + 8)} L${f1(cx + 9)} ${f1(sy - 2)}" stroke="#2E2A28" stroke-width="1.8"/><rect x="${f1(cx + 3)}" y="${f1(sy + 12)}" width="8" height="3.4" rx="1" fill="#F4C542"/>` }; }
  if (job === 'education' || st === 'elder') { const c = ['#7A5C8C', '#B0703A', '#4F7A6A', '#8A4B4B'][h % 4]!; return { base: c, shade: mix(c, '#000', 0.22), key: 'cardi' + c, detail: `${vneck(16, '#F2EEE6')}${collar('#FFFFFF')}<circle cx="${f1(cx - 1)}" cy="${f1(sy + 20)}" r="1.3" fill="${mix(c, '#000', 0.4)}"/><circle cx="${f1(cx - 1)}" cy="${f1(sy + 26)}" r="1.3" fill="${mix(c, '#000', 0.4)}"/>` }; }
  if (job === 'tech' || st === 'teen' && h % 3 === 0) { const c = job === 'tech' ? '#3C4350' : pick(4); return { base: c, shade: mix(c, '#000', 0.25), key: 'hood' + c, detail: `<path d="M${f1(cx - 15)} ${f1(sy - 3)} Q${f1(cx)} ${f1(sy + 12)} ${f1(cx + 15)} ${f1(sy - 3)} Q${f1(cx)} ${f1(sy + 5)} ${f1(cx - 15)} ${f1(sy - 3)} Z" fill="${mix(c, '#000', 0.3)}"/><path d="M${f1(cx - 4)} ${f1(sy + 6)} v12 M${f1(cx + 4)} ${f1(sy + 6)} v12" stroke="#F2EEE6" stroke-width="1.6" stroke-linecap="round"/>` }; }
  if (job === 'creative') { const c = ['#E2A72E', '#1E1E24', '#C24F3A'][h % 3]!; return { base: c, shade: mix(c, '#000', 0.25), key: 'turtle' + c, detail: `<path d="M${f1(cx - 10)} ${f1(sy - 4)} Q${f1(cx)} ${f1(sy + 1)} ${f1(cx + 10)} ${f1(sy - 4)} L${f1(cx + 10)} ${f1(sy + 1)} Q${f1(cx)} ${f1(sy + 6)} ${f1(cx - 10)} ${f1(sy + 1)} Z" fill="${mix(c, '#000', 0.15)}"/>` }; }
  if (job === 'transport' || job === 'care') { const c = job === 'care' ? '#5FB7D4' : '#4C78B8'; return { base: c, shade: mix(c, '#000', 0.22), key: 'polo' + c, detail: `${collar(mix(c, '#fff', 0.15))}<path d="M${f1(cx - 1)} ${f1(sy + 1)} v9" stroke="${mix(c, '#000', 0.3)}" stroke-width="1.4"/>${job === 'care' ? `<path d="M${f1(cx + 14)} ${f1(sy + 14)} c-1.6-1.6-4 .2-2.4 2.2l2.4 2.2 2.4-2.2c1.6-2-.8-3.8-2.4-2.2z" fill="#fff"/>` : ''}` }; }
  // casual
  const c = pick(1);
  const graphic = st === 'child' ? (h % 2 ? `<path d="M${f1(cx)} ${f1(sy + 10)} l2.4 4.8 5.3.8 -3.8 3.7 .9 5.2 -4.8 -2.5 -4.8 2.5 .9 -5.2 -3.8 -3.7 5.3 -.8z" fill="#fff" opacity=".9"/>` : `<rect x="${f1(cx - W * 0.5)}" y="${f1(sy + 14)}" width="${f1(W)}" height="5" fill="#fff" opacity=".85"/>`) : '';
  return { base: c, shade: mix(c, '#000', 0.2), key: 'tee' + c + st, detail: `<path d="M${f1(cx - 9)} ${f1(sy - 2)} Q${f1(cx)} ${f1(sy + 6)} ${f1(cx + 9)} ${f1(sy - 2)}" fill="${skin}"/><path d="M${f1(cx - 9.5)} ${f1(sy - 2)} Q${f1(cx)} ${f1(sy + 7)} ${f1(cx + 9.5)} ${f1(sy - 2)}" fill="none" stroke="${mix(c, '#000', 0.25)}" stroke-width="1.8"/>${graphic}` };
}

// ------------------------------------------------------------ assembly
const cache = new Map<string, string>();

export function exprFor(mood: number, dead?: boolean): Expr {
  if (dead) return 'dead';
  return mood >= 82 ? 'joy' : mood >= 60 ? 'happy' : mood >= 38 ? 'neutral' : mood >= 18 ? 'sad' : 'upset';
}

export const MOOD_BG: Record<Expr, string> = { joy: '#FFD35C', happy: '#7FDDB8', neutral: '#86CDEE', sad: '#B4ABE6', upset: '#F59A92', dead: '#9AA5A8', surprised: '#FFD35C' };

export function avatarSvg(p: Person, ageIn: number, opts: AvatarOpts = {}): string {
  const size = opts.size ?? 96;
  const vamp = p.flags.vampire !== undefined;
  const age = vamp ? Math.min(ageIn, p.flags.vampire!) : ageIn;
  const st = stageOf(age);
  const expr: Expr = opts.expr ?? exprFor(opts.mood ?? p.stats.happiness, opts.dead);
  const L = p.look;
  const h = hash(p.id);
  // ageing hair
  const hc = ((L.hairColor % HAIR.length) + HAIR.length) % HAIR.length;
  let grey = 0;
  if (!vamp && hc < 5) grey = age >= 78 ? 1 : age >= 66 ? 0.75 : age >= 55 ? 0.4 : age >= 48 && h % 3 === 0 ? 0.2 : 0;
  const wr = vamp ? 0 : age >= 72 ? 3 : age >= 58 ? 2 : age >= 44 ? 1 : 0;
  const glasses = (L.glasses && age >= 7) || (!vamp && age >= 70 && h % 3 === 0);
  const style = st === 'baby' ? -1 : drawnStyle(p);
  const bald = L.balding && age >= 48 && p.gender !== 'female';
  const beard = p.gender === 'male' && age >= 18 && !vamp ? (h >>> 5) % 6 : 0; // 0,1 none · 2 stubble · 3 beard · 4 moustache · 5 goatee
  const job = p.job && age >= 16 ? p.job.trackId : '';
  const fame = p.fameCareer ? `${p.fameCareer.kind}${p.fameCareer.level}` : '';
  const key = [p.id, st, expr, hc, grey, wr, glasses, style, bald, L.skin, L.face, L.eyes, L.freckles, job, fame, p.home.kind === 'prison', vamp, size, opts.frame !== false, opts.bg ?? '', p.flags.retired ?? ''].join('|');
  const hit = cache.get(key);
  if (hit) return hit;

  const [skin, shade, lip] = vamp ? ['#ECE6F0', '#CFC6DA', '#8E3B5A'] : SKIN[((L.skin % 8) + 8) % 8]!;
  const [hb, hs, hl] = HAIR[hc]!;
  const greyHex = grey >= 1 ? HAIR[6]! : HAIR[5]!;
  const hairBase = grey ? mix(hb, greyHex[0], grey) : hb;
  const hairShade = grey ? mix(hs, greyHex[1], grey) : hs;
  const hairSheen = grey ? mix(hl, greyHex[2], grey) : hl;
  const eyeCol = vamp ? '#C8283C' : EYES[((L.eyes % 5) + 5) % 5]!;
  const shape = st === 'baby' || st === 'child' ? [1.04, 0.98, 0.86, 0.5] : FACE[((L.face % 5) + 5) % 5]!;
  const B = BASE[st];
  const g: Geo = { cx: 60, cy: B.cy, rx: B.rx * shape[0]!, ry: B.ry * shape[1]!, eye: B.eye, ey: B.ey, ex: B.ex, sh: B.sh, jaw: shape[2]! + (st === 'elder' ? 0.05 : 0), chin: shape[3]! };
  const uid = 'a' + hash(key).toString(36);
  const face = facePath(g);
  const out: string[] = [];
  const fem = p.gender === 'female';

  // backdrop
  let back = '';
  if (opts.frame !== false) {
    const bg = opts.bg ?? MOOD_BG[expr];
    back = `<circle cx="60" cy="60" r="60" fill="${bg}"/><circle cx="38" cy="30" r="34" fill="#fff" opacity=".12"/><path d="M0 88 C30 78 90 78 120 88 V120 H0Z" fill="${mix(bg, '#000000', 0.1)}"/>`;
  }
  const hair = style >= 0 && !bald ? hairShape(style, g) : null;
  // hair behind head
  if (hair?.back) out.push(`<g fill="${hairShade}">${hair.back.startsWith('<') ? hair.back : `<path d="${hair.back}"/>`}</g>`);
  // body
  const ofit = outfitFor(p, age, st, g, h, skin);
  const sy = g.cy + g.ry + 3;
  const W = 46 * g.sh;
  out.push(`<path d="M${f1(60 - W)} 126 C${f1(60 - W)} ${f1(sy + 13)} ${f1(60 - W * 0.8)} ${f1(sy + 2)} ${f1(60 - W * 0.36)} ${f1(sy - 2)} L${f1(60 + W * 0.36)} ${f1(sy - 2)} C${f1(60 + W * 0.8)} ${f1(sy + 2)} ${f1(60 + W)} ${f1(sy + 13)} ${f1(60 + W)} 126 Z" fill="${ofit.base}"/>`);
  out.push(`<path d="M${f1(60 - W)} 126 C${f1(60 - W)} ${f1(sy + 13)} ${f1(60 - W * 0.8)} ${f1(sy + 2)} ${f1(60 - W * 0.36)} ${f1(sy - 2)} L${f1(60 - W * 0.3)} ${f1(sy - 1)} C${f1(60 - W * 0.62)} ${f1(sy + 6)} ${f1(60 - W * 0.74)} ${f1(sy + 16)} ${f1(60 - W * 0.72)} 126Z" fill="${ofit.shade}" opacity=".55"/>`);
  // neck
  const nw = st === 'baby' ? 7 : st === 'child' ? 6.6 : fem ? 6.2 : 7.4;
  out.push(`<path d="M${f1(60 - nw)} ${f1(g.cy + g.ry * 0.5)} L${f1(60 - nw)} ${f1(sy + 1)} Q60 ${f1(sy + 6)} ${f1(60 + nw)} ${f1(sy + 1)} L${f1(60 + nw)} ${f1(g.cy + g.ry * 0.5)} Z" fill="${shade}"/>`);
  out.push(ofit.detail);
  if (hair?.extra && style === 7) out.push(`<g fill="${hairBase}">${hair.extra}</g>`);
  // ears
  const ery = g.cy + 2;
  for (const s of [-1, 1]) {
    const ex = 60 + s * (g.rx * 0.97);
    out.push(`<ellipse cx="${f1(ex)}" cy="${f1(ery)}" rx="${st === 'baby' ? 3.6 : 3.4}" ry="5.2" fill="${skin}"/><path d="M${f1(ex + s * 0.6)} ${f1(ery - 2.6)} q${f1(s * 1.6)} 2.6 0 5" fill="none" stroke="${shade}" stroke-width="1.3" stroke-linecap="round"/>`);
    if (fem && age >= 12 && h % 3 !== 1) out.push(`<circle cx="${f1(ex)}" cy="${f1(ery + 5.6)}" r="1.5" fill="${(h >>> 3) % 2 ? '#F4C542' : '#E9EEF2'}"/>`);
  }
  // head with shading
  out.push(`<defs><clipPath id="${uid}"><path d="${face}"/></clipPath></defs>`);
  out.push(`<path d="${face}" fill="${skin}"/>`);
  out.push(`<g clip-path="url(#${uid})"><ellipse cx="${f1(60 - g.rx * 1.18)}" cy="${f1(g.cy + 2)}" rx="${f1(g.rx * 0.6)}" ry="${f1(g.ry * 1.3)}" fill="${shade}" opacity=".55"/><ellipse cx="60" cy="${f1(g.cy + g.ry * 1.32)}" rx="${f1(g.rx * 1.2)}" ry="${f1(g.ry * 0.46)}" fill="${shade}" opacity=".35"/>`
    + `<ellipse cx="${f1(60 + g.rx * 0.42)}" cy="${f1(g.cy - g.ry * 0.36)}" rx="${f1(g.rx * 0.36)}" ry="${f1(g.ry * 0.22)}" fill="#fff" opacity=".18"/>`
    + (hair?.front ? `<path d="${hair.front}" transform="translate(0 2.4)" fill="${shade}" opacity=".5"/>` : '') + '</g>');

  // ---- features
  const s = g.eye;
  const ey0 = g.cy + g.ey;
  const ny = ey0 + (st === 'baby' ? 6 : st === 'child' ? 7 : 8.6);
  const my = ny + (st === 'baby' ? 5.6 : st === 'child' ? 6 : 6.8);
  // blush & freckles
  if (st === 'baby' || st === 'child' || expr === 'joy' || fem && age < 40) out.push(`<ellipse cx="${f1(60 - g.ex - 3.6)}" cy="${f1(ey0 + 6.8)}" rx="3.8" ry="2.3" fill="#FF7B7B" opacity=".22"/><ellipse cx="${f1(60 + g.ex + 3.6)}" cy="${f1(ey0 + 6.8)}" rx="3.8" ry="2.3" fill="#FF7B7B" opacity=".22"/>`);
  if (L.freckles && st !== 'baby') out.push([[-13, 5.6], [-10.6, 7.2], [-14.6, 8], [-8.6, 5.8], [13, 5.6], [10.6, 7.2], [14.6, 8], [8.6, 5.8]].map(([dx, dy]) => `<circle cx="${f1(60 + dx!)}" cy="${f1(ey0 + dy!)}" r=".85" fill="${mix(shade, '#5A2E14', 0.5)}" opacity=".7"/>`).join(''));
  // wrinkles
  if (wr >= 1) out.push(`<path d="M${f1(60 - 6.2)} ${f1(ny + 1)} Q${f1(60 - 8.6)} ${f1(my - 1)} ${f1(60 - 7)} ${f1(my + 2.6)} M${f1(60 + 6.2)} ${f1(ny + 1)} Q${f1(60 + 8.6)} ${f1(my - 1)} ${f1(60 + 7)} ${f1(my + 2.6)}" fill="none" stroke="${shade}" stroke-width="1.3" stroke-linecap="round" opacity="${0.45 + wr * 0.15}"/>`);
  if (wr >= 2) out.push(`<path d="M${f1(60 - g.ex - 5.4)} ${f1(ey0 - 0.6)} l-2.2 -1.2 M${f1(60 - g.ex - 5.4)} ${f1(ey0 + 1.4)} l-2.4 .8 M${f1(60 + g.ex + 5.4)} ${f1(ey0 - 0.6)} l2.2 -1.2 M${f1(60 + g.ex + 5.4)} ${f1(ey0 + 1.4)} l2.4 .8 M${f1(60 - 8)} ${f1(g.cy - g.ry * 0.52)} q8 -2.2 16 0" fill="none" stroke="${shade}" stroke-width="1.1" stroke-linecap="round"/>`);
  if (wr >= 3) out.push(`<path d="M${f1(60 - g.ex - 3.4)} ${f1(ey0 + 4.6)} q3.4 1.8 6.8 0 M${f1(60 + g.ex - 3.4)} ${f1(ey0 + 4.6)} q3.4 1.8 6.8 0 M${f1(60 - 9)} ${f1(g.cy - g.ry * 0.64)} q9 -2.4 18 0 M${f1(60 - g.rx * 0.74)} ${f1(g.cy + g.ry * 0.56)} q1.2 3 3.6 4.6 M${f1(60 + g.rx * 0.74)} ${f1(g.cy + g.ry * 0.56)} q-1.2 3 -3.6 4.6" fill="none" stroke="${shade}" stroke-width="1.1" stroke-linecap="round"/>`);
  // eyes
  const browCol = grey >= 0.75 ? mix(hairBase, '#9A9A9A', 0.3) : mix(hairShade, '#000', 0.15);
  for (const side of [-1, 1] as const) {
    const x = 60 + side * g.ex;
    const rxE = 4.1 * s, ryE = (st === 'baby' ? 4.6 : 4.3) * s;
    if (expr === 'joy' || expr === 'dead') {
      const up = expr === 'joy';
      out.push(`<path d="M${f1(x - rxE)} ${f1(ey0 + (up ? 1 : -0.4))} Q${f1(x)} ${f1(ey0 + (up ? -4.2 : 2.6))} ${f1(x + rxE)} ${f1(ey0 + (up ? 1 : -0.4))}" fill="none" stroke="${INK}" stroke-width="${f1(2 * s)}" stroke-linecap="round"/>`);
    } else {
      const iris = (st === 'baby' || st === 'child' ? 3.1 : 2.75) * s * (expr === 'surprised' ? 0.8 : 1);
      const lookX = side * 0.25;
      out.push(`<ellipse cx="${f1(x)}" cy="${f1(ey0)}" rx="${f1(rxE)}" ry="${f1(expr === 'surprised' ? ryE * 1.15 : ryE)}" fill="#fff"/>`);
      out.push(`<circle cx="${f1(x + lookX)}" cy="${f1(ey0 + 0.4)}" r="${f1(iris)}" fill="${eyeCol}"/><circle cx="${f1(x + lookX)}" cy="${f1(ey0 + 0.4)}" r="${f1(iris * 0.52)}" fill="${INK}"/><circle cx="${f1(x + lookX + iris * 0.42)}" cy="${f1(ey0 - iris * 0.4)}" r="${f1(iris * 0.34)}" fill="#fff"/>`);
      // lids
      const lid = expr === 'sad' ? 0.42 : expr === 'upset' ? 0.36 : age >= 70 ? 0.3 : 0;
      if (lid) out.push(`<path d="M${f1(x - rxE - 0.6)} ${f1(ey0 - ryE - 0.6)} H${f1(x + rxE + 0.6)} V${f1(ey0 - ryE + ryE * 2 * lid)} Q${f1(x)} ${f1(ey0 - ryE + ryE * 2 * lid + (expr === 'upset' ? -side * 1.2 : 1.4))} ${f1(x - rxE - 0.6)} ${f1(ey0 - ryE + ryE * 2 * lid)} Z" fill="${skin}"/>`);
      const lt = ey0 - ryE + ryE * 2 * lid;
      out.push(`<path d="M${f1(x - rxE - 0.4)} ${f1(lid ? lt : ey0 - 0.2)} Q${f1(x)} ${f1(lid ? lt - 1.2 : ey0 - ryE - 1.6)} ${f1(x + rxE + 0.4)} ${f1(lid ? lt : ey0 - 0.6)}" fill="none" stroke="${INK}" stroke-width="${f1((fem ? 1.9 : 1.5) * s)}" stroke-linecap="round"/>`);
      if (fem && age >= 10) out.push(`<path d="M${f1(x + side * (rxE + 0.2))} ${f1(ey0 - (lid ? 0 : 0.8))} l${f1(side * 1.9)} -1.6" stroke="${INK}" stroke-width="1.4" stroke-linecap="round"/>`);
    }
    // brows
    if (st !== 'baby') {
      const by = ey0 - (st === 'child' ? 7.4 : 7) * s;
      const inner = expr === 'sad' ? -2 : expr === 'upset' ? 1.8 : expr === 'surprised' ? -2.2 : 0;
      const outer = expr === 'surprised' ? -1.4 : 0;
      const th = (fem ? 1.6 : 2.3) + (st === 'elder' && !fem ? 0.6 : 0);
      const xi = x - side * 4.2, xo = x + side * 4.8;
      out.push(`<path d="M${f1(xi)} ${f1(by + inner)} Q${f1(x)} ${f1(by - 2.2 + (inner + outer) / 2)} ${f1(xo)} ${f1(by + 0.6 + outer)} Q${f1(x)} ${f1(by - 2.2 + th + (inner + outer) / 2)} ${f1(xi)} ${f1(by + inner + th)} Z" fill="${browCol}"/>`);
    }
  }
  // nose
  const nstyle = st === 'baby' ? 3 : (h >>> 7) % 3;
  if (nstyle === 0) out.push(`<path d="M${f1(60 - 2.4)} ${f1(ny)} Q60 ${f1(ny + 2.6)} ${f1(60 + 2.4)} ${f1(ny)}" fill="none" stroke="${shade}" stroke-width="1.7" stroke-linecap="round"/>`);
  else if (nstyle === 1) out.push(`<path d="M${f1(60 + 1)} ${f1(ny - 7)} Q${f1(60 + 3.4)} ${f1(ny - 1)} ${f1(60 + 0.4)} ${f1(ny + 1.2)}" fill="none" stroke="${shade}" stroke-width="1.6" stroke-linecap="round"/><path d="M${f1(60 - 2.6)} ${f1(ny + 0.6)} q1 .8 2 .4" fill="none" stroke="${shade}" stroke-width="1.4" stroke-linecap="round"/>`);
  else if (nstyle === 2) out.push(`<ellipse cx="60" cy="${f1(ny - 1)}" rx="3.6" ry="2.6" fill="${shade}" opacity=".45"/><path d="M${f1(60 - 3.6)} ${f1(ny + 0.4)} q1.2 1 2.2 .2 M${f1(60 + 3.6)} ${f1(ny + 0.4)} q-1.2 1 -2.2 .2" fill="none" stroke="${shade}" stroke-width="1.4" stroke-linecap="round"/>`);
  else out.push(`<ellipse cx="60" cy="${f1(ny)}" rx="2.2" ry="1.4" fill="${shade}" opacity=".6"/>`);
  // facial hair (under mouth line)
  const fh = beard >= 2 ? (grey ? mix(hairBase, '#D9D9D9', 0.2) : hairBase) : '';
  if (beard === 2) out.push(`<g clip-path="url(#${uid})"><path d="${hp(g, 'M -1.02 0.12 C -1.0 0.62 -0.68 1.08 0 1.1 C 0.68 1.08 1.0 0.62 1.02 0.12 L 0.9 0.12 C 0.8 0.42 0.52 0.5 0.3 0.42 C 0.1 0.36 -0.1 0.36 -0.3 0.42 C -0.52 0.5 -0.8 0.42 -0.9 0.12 Z')}" fill="${fh}" opacity=".26"/></g>`);
  if (beard === 3) out.push(`<path d="${hp(g, 'M -1.02 0.05 C -1.04 0.66 -0.7 1.2 0 1.24 C 0.7 1.2 1.04 0.66 1.02 0.05 C 0.92 0.3 0.78 0.42 0.56 0.44 C 0.3 0.36 -0.3 0.36 -0.56 0.44 C -0.78 0.42 -0.92 0.3 -1.02 0.05 Z')}" fill="${fh}"/><path d="M${f1(60 - 5.6)} ${f1(my + 1.2)} Q60 ${f1(my + 4.6)} ${f1(60 + 5.6)} ${f1(my + 1.2)} Q60 ${f1(my + 2.2)} ${f1(60 - 5.6)} ${f1(my + 1.2)} Z" fill="${skin}" opacity=".9"/>`);
  if (beard === 5) out.push(`<path d="M${f1(60 - 4.4)} ${f1(my + 3)} Q60 ${f1(my + 2)} ${f1(60 + 4.4)} ${f1(my + 3)} Q${f1(60 + 4)} ${f1(my + 10)} 60 ${f1(my + 11)} Q${f1(60 - 4)} ${f1(my + 10)} ${f1(60 - 4.4)} ${f1(my + 3)} Z" fill="${fh}"/>`);
  // mouth
  const lipC = mix(lip, INK, 0.25);
  if (expr === 'joy' || expr === 'surprised') {
    if (expr === 'surprised') out.push(`<ellipse cx="60" cy="${f1(my + 1.6)}" rx="3" ry="3.6" fill="#5E2121"/>`);
    else out.push(`<path d="M${f1(60 - 6.4)} ${f1(my - 0.4)} C${f1(60 - 4)} ${f1(my + 7)} ${f1(60 + 4)} ${f1(my + 7)} ${f1(60 + 6.4)} ${f1(my - 0.4)} Z" fill="#5E2121"/><path d="M${f1(60 - 5.6)} ${f1(my + 0.1)} C${f1(60 - 2)} ${f1(my + 1.4)} ${f1(60 + 2)} ${f1(my + 1.4)} ${f1(60 + 5.6)} ${f1(my + 0.1)} L${f1(60 + 4.6)} ${f1(my + 1.9)} C${f1(60 + 2)} ${f1(my + 2.8)} ${f1(60 - 2)} ${f1(my + 2.8)} ${f1(60 - 4.6)} ${f1(my + 1.9)} Z" fill="#fff"/><ellipse cx="60" cy="${f1(my + 4.4)}" rx="2.6" ry="1.3" fill="#E86A6A"/>`);
  } else if (expr === 'happy') out.push(`<path d="M${f1(60 - 5.4)} ${f1(my)} C${f1(60 - 2.4)} ${f1(my + 3.6)} ${f1(60 + 2.4)} ${f1(my + 3.6)} ${f1(60 + 5.4)} ${f1(my)}" fill="none" stroke="${lipC}" stroke-width="1.9" stroke-linecap="round"/>`);
  else if (expr === 'neutral') out.push(`<path d="M${f1(60 - 4)} ${f1(my + 0.6)} Q60 ${f1(my + 1.8)} ${f1(60 + 4)} ${f1(my + 0.6)}" fill="none" stroke="${lipC}" stroke-width="1.8" stroke-linecap="round"/>`);
  else if (expr === 'dead') out.push(`<path d="M${f1(60 - 3.6)} ${f1(my + 1)} H${f1(60 + 3.6)}" stroke="${lipC}" stroke-width="1.6" stroke-linecap="round"/>`);
  else out.push(`<path d="M${f1(60 - 4.6)} ${f1(my + 2.2)} Q60 ${f1(my - (expr === 'upset' ? 1.8 : 0.8))} ${f1(60 + 4.6)} ${f1(my + 2.2)}" fill="none" stroke="${lipC}" stroke-width="1.9" stroke-linecap="round"/>`);
  if (fem && age >= 16 && (expr === 'happy' || expr === 'neutral') && h % 2) out.push(`<path d="M${f1(60 - 3.2)} ${f1(my + 1.4)} Q60 ${f1(my + 3)} ${f1(60 + 3.2)} ${f1(my + 1.4)}" fill="none" stroke="${lip}" stroke-width="1.6" stroke-linecap="round" opacity=".55"/>`);
  if (vamp && expr !== 'dead') out.push(`<path d="M${f1(60 - 3)} ${f1(my + 1)} l.9 2.6 .9 -2.4 M${f1(60 + 3)} ${f1(my + 1)} l-.9 2.6 -.9 -2.4" fill="#fff" stroke="#fff" stroke-width=".6"/>`);
  if (beard === 3 || beard === 4 || beard === 5) out.push(`<path d="M${f1(60 - 6.4)} ${f1(my - 0.6)} C${f1(60 - 4)} ${f1(my - 4.4)} ${f1(60 - 1)} ${f1(my - 3.6)} 60 ${f1(my - 2.6)} C${f1(60 + 1)} ${f1(my - 3.6)} ${f1(60 + 4)} ${f1(my - 4.4)} ${f1(60 + 6.4)} ${f1(my - 0.6)} C${f1(60 + 3)} ${f1(my - 1.6)} ${f1(60 + 1)} ${f1(my - 1.2)} 60 ${f1(my - 1.4)} C${f1(60 - 1)} ${f1(my - 1.2)} ${f1(60 - 3)} ${f1(my - 1.6)} ${f1(60 - 6.4)} ${f1(my - 0.6)} Z" fill="${fh}"/>`);

  // hair front
  if (st === 'baby') {
    if (hc >= 0) out.push(`<path d="M${f1(60 - 3)} ${f1(g.cy - g.ry + 1.5)} q2.6 -6.4 7.4 -3.6 q-3.6 -.4 -4 3.4" fill="${hairBase}"/><path d="${hp(g, 'M -0.7 -0.62 C -0.5 -0.95 0.5 -0.95 0.7 -0.62 C 0.4 -0.78 -0.4 -0.78 -0.7 -0.62 Z')}" fill="${hairBase}" opacity=".45"/>`);
  } else if (bald) {
    out.push(`<path d="${hp(g, 'M -1.04 0.05 C -1.06 -0.4 -0.98 -0.6 -0.84 -0.7 C -0.86 -0.4 -0.88 -0.2 -0.86 0.05 Z M 1.04 0.05 C 1.06 -0.4 0.98 -0.6 0.84 -0.7 C 0.86 -0.4 0.88 -0.2 0.86 0.05 Z')}" fill="${hairBase}"/><ellipse cx="${f1(60 + g.rx * 0.3)}" cy="${f1(g.cy - g.ry * 0.78)}" rx="${f1(g.rx * 0.3)}" ry="${f1(g.ry * 0.1)}" fill="#fff" opacity=".22"/>`);
  } else if (hair?.front) {
    out.push(`<path d="${hair.front}" fill="${hairBase}"${hair.skinShow ? ' opacity=".82"' : ''}/>`);
    if (hair.extra && style !== 7) out.push(`<g fill="${hairBase}">${hair.extra}</g>`);
    if (hair.strands) out.push(`<path d="${hair.strands}" fill="none" stroke="${hairShade}" stroke-width="1.5" stroke-linecap="round" opacity=".7"/>`);
    if (hair.shine) out.push(`<path d="${hp(g, 'M -0.62 -0.86 C -0.38 -1.04 -0.02 -1.08 0.26 -1.02')}" fill="none" stroke="${hairSheen}" stroke-width="2.4" stroke-linecap="round" opacity=".55"/>`);
  }
  // accessories
  if (glasses) {
    const round = (h >>> 9) % 2 === 0;
    const fc2 = (h >>> 10) % 3 === 0 ? '#7A4A2A' : '#2A2A30';
    const gy = ey0 + 0.2, gr = 5.9 * s;
    const lens = (x: number) => round ? `<circle cx="${f1(x)}" cy="${f1(gy)}" r="${f1(gr)}"/>` : `<rect x="${f1(x - gr - 0.6)}" y="${f1(gy - gr * 0.78)}" width="${f1(gr * 2 + 1.2)}" height="${f1(gr * 1.56)}" rx="2.6"/>`;
    out.push(`<g fill="#fff" fill-opacity=".14" stroke="${fc2}" stroke-width="1.7">${lens(60 - g.ex)}${lens(60 + g.ex)}</g><path d="M${f1(60 - g.ex + gr)} ${f1(gy - 0.6)} Q60 ${f1(gy - 2.6)} ${f1(60 + g.ex - gr)} ${f1(gy - 0.6)} M${f1(60 - g.ex - gr)} ${f1(gy - 1)} L${f1(60 - g.rx * 0.98)} ${f1(gy - 2)} M${f1(60 + g.ex + gr)} ${f1(gy - 1)} L${f1(60 + g.rx * 0.98)} ${f1(gy - 2)}" fill="none" stroke="${fc2}" stroke-width="1.7"/>`);
  }
  if (p.fameCareer?.kind === 'royal' && st !== 'baby') {
    const top = g.cy - g.ry - 4;
    const monarch = p.fameCareer.level >= 4;
    out.push(monarch
      ? `<path d="M${f1(60 - 13)} ${f1(top + 4)} L${f1(60 - 15)} ${f1(top - 9)} L${f1(60 - 7)} ${f1(top - 2)} L60 ${f1(top - 13)} L${f1(60 + 7)} ${f1(top - 2)} L${f1(60 + 15)} ${f1(top - 9)} L${f1(60 + 13)} ${f1(top + 4)} Z" fill="#F4C542" stroke="#C4932A" stroke-width="1.2"/><circle cx="60" cy="${f1(top - 3)}" r="2" fill="#D63A48"/><circle cx="${f1(60 - 8)}" cy="${f1(top + 0.6)}" r="1.4" fill="#3BB4E5"/><circle cx="${f1(60 + 8)}" cy="${f1(top + 0.6)}" r="1.4" fill="#3BB4E5"/>`
      : `<path d="M${f1(60 - 14)} ${f1(top + 6)} Q60 ${f1(top - 4)} ${f1(60 + 14)} ${f1(top + 6)} L${f1(60 + 12)} ${f1(top + 8)} Q60 ${f1(top - 1)} ${f1(60 - 12)} ${f1(top + 8)} Z" fill="#E9EEF2" stroke="#B8C2CA" stroke-width="1"/><circle cx="60" cy="${f1(top + 0.4)}" r="2.2" fill="#3BB4E5"/>`);
  }
  const filter = opts.dead ? ' style="filter:grayscale(1) brightness(1.04)"' : '';
  const label = `Portrait of ${p.first}`;
  const svgStr = `<svg viewBox="0 0 120 120" width="${size}" height="${size}" role="img" aria-label="${label.replace(/"/g, '')}"${filter}>${opts.frame !== false ? `<defs><clipPath id="${uid}f"><circle cx="60" cy="60" r="60"/></clipPath></defs><g clip-path="url(#${uid}f)">${back}` : '<g>'}<g transform="translate(60 ${st === 'baby' ? 58 : 62}) scale(${st === 'baby' ? 1.08 : 1.14}) translate(-60 -60)">${out.join('')}</g></g></svg>`;
  if (cache.size > 1500) cache.clear();
  cache.set(key, svgStr);
  return svgStr;
}

// ------------------------------------------------------------ pets
const PET_COL: Record<string, [string, string]> = {
  Dog: ['#C98B52', '#9A6334'], Cat: ['#9AA0A8', '#6F757D'], Rabbit: ['#E9DFD3', '#C9B9A6'], Hamster: ['#E8B36F', '#C48A45'], Parrot: ['#3DBE6A', '#278F4C'],
  Goldfish: ['#FF8A3D', '#E0631A'], Tortoise: ['#7E9B4E', '#5C7634'], Horse: ['#8A5A33', '#62401F'], Ferret: ['#D8C3A5', '#A58C6C'],
};

export function petSvg(species: string, size = 48, breed = ''): string {
  const [c] = PET_COL[species] ?? ['#E9C46A', '#B8952F'];
  const bh = hash(breed || species);
  const coat = breed === 'Tuxedo' || breed === 'Border Collie' ? '#2B2B30' : breed === 'Golden Retriever' ? '#E2A855' : breed === 'Siamese' ? '#EADCC8' : breed === 'Husky' ? '#B9C2CC' : breed === 'Pug' ? '#D9B98A' : breed === 'Dachshund' ? '#8E4F25' : breed === 'Persian' ? '#F1ECE6' : breed === 'Bengal' ? '#D9A55A' : c;
  const dark = mix(coat, '#000', 0.25);
  const eye = (x: number, y: number, r = 3.4) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${INK}"/><circle cx="${x + r * 0.35}" cy="${y - r * 0.35}" r="${r * 0.35}" fill="#fff"/>`;
  let body = '';
  switch (species) {
    case 'Dog': body = `<path d="M30 46 C22 38 18 62 26 74 C30 80 36 74 36 66Z M90 46 C98 38 102 62 94 74 C90 80 84 74 84 66Z" fill="${dark}"/><ellipse cx="60" cy="64" rx="30" ry="28" fill="${coat}"/><ellipse cx="60" cy="80" rx="15" ry="11" fill="${mix(coat, '#fff', 0.45)}"/>${eye(48, 60)}${eye(72, 60)}<ellipse cx="60" cy="74" rx="5.4" ry="4" fill="${INK}"/><path d="M54 82 q6 5 12 0" stroke="${INK}" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M58 86 q2 6 4 0" fill="#E86A6A"/>${breed === 'Dalmatian' || bh % 5 === 0 ? `<circle cx="78" cy="48" r="5" fill="${dark}"/>` : ''}`; break;
    case 'Cat': body = `<path d="M34 50 L38 24 L54 40Z M86 50 L82 24 L66 40Z" fill="${coat}"/><path d="M38 44 L40 31 L48 40Z M82 44 L80 31 L72 40Z" fill="#F4A7B9"/><ellipse cx="60" cy="64" rx="30" ry="26" fill="${coat}"/>${breed === 'Tabby' || breed === 'Bengal' ? `<path d="M52 42 l2 8 M60 40 v9 M68 42 l-2 8" stroke="${dark}" stroke-width="2.6" stroke-linecap="round"/>` : ''}${breed === 'Tuxedo' ? '<path d="M48 74 Q60 96 72 74 Q60 82 48 74Z" fill="#fff"/>' : ''}<ellipse cx="48" cy="61" rx="3.6" ry="4.4" fill="#9BCB4F"/><ellipse cx="72" cy="61" rx="3.6" ry="4.4" fill="#9BCB4F"/><ellipse cx="48" cy="61" rx="1.3" ry="3.6" fill="${INK}"/><ellipse cx="72" cy="61" rx="1.3" ry="3.6" fill="${INK}"/><path d="M57 70 h6 l-3 3z" fill="#E86A8A"/><path d="M60 73 q-3 4 -7 2 M60 73 q3 4 7 2 M40 70 h-12 M40 74 l-11 3 M80 70 h12 M80 74 l11 3" stroke="${INK}" stroke-width="1.4" fill="none" stroke-linecap="round"/>`; break;
    case 'Rabbit': body = `<ellipse cx="48" cy="30" rx="7" ry="20" fill="${coat}"/><ellipse cx="72" cy="30" rx="7" ry="20" fill="${coat}"/><ellipse cx="48" cy="31" rx="3.4" ry="14" fill="#F4A7B9"/><ellipse cx="72" cy="31" rx="3.4" ry="14" fill="#F4A7B9"/><ellipse cx="60" cy="68" rx="27" ry="24" fill="${coat}"/>${eye(49, 64, 3)}${eye(71, 64, 3)}<path d="M57 73 h6 l-3 3z" fill="#E86A8A"/><path d="M60 76 v4 M56 80 h8" stroke="${INK}" stroke-width="1.4" stroke-linecap="round"/><rect x="57" y="80" width="6" height="4" rx="1" fill="#fff"/>`; break;
    case 'Hamster': body = `<circle cx="38" cy="44" r="8" fill="${dark}"/><circle cx="82" cy="44" r="8" fill="${dark}"/><ellipse cx="60" cy="66" rx="33" ry="28" fill="${coat}"/><ellipse cx="60" cy="78" rx="22" ry="14" fill="#FFF3E3"/>${eye(48, 60, 3.2)}${eye(72, 60, 3.2)}<ellipse cx="60" cy="69" rx="3" ry="2.2" fill="#E86A8A"/><ellipse cx="40" cy="72" rx="6" ry="4" fill="#FF9A9A" opacity=".45"/><ellipse cx="80" cy="72" rx="6" ry="4" fill="#FF9A9A" opacity=".45"/>`; break;
    case 'Parrot': body = `<path d="M60 26 C78 26 88 42 86 62 C84 84 74 98 60 98 C46 98 36 84 34 62 C32 42 42 26 60 26Z" fill="${coat}"/><path d="M58 22 q4 -10 10 -6 q-6 2 -6 8z" fill="#FF6B4A"/><circle cx="52" cy="54" r="9" fill="#fff"/>${eye(53, 54, 3.4)}<path d="M64 56 C76 56 80 66 72 74 C70 68 66 66 62 66Z" fill="#F4C542"/><path d="M64 66 C70 66 72 72 68 76 C66 72 64 71 62 71Z" fill="#2B2B30"/><path d="M40 80 C46 92 60 96 66 94 C56 90 48 86 40 80Z" fill="#3BB4E5"/>`; break;
    case 'Goldfish': body = `<path d="M84 62 L104 44 L102 62 L104 80Z" fill="${dark}"/><ellipse cx="58" cy="62" rx="30" ry="22" fill="${coat}"/><path d="M50 42 q10 -10 22 2z M52 82 q8 8 18 -2z" fill="${dark}"/>${eye(42, 58, 4)}<path d="M30 66 q4 3 8 0" stroke="${INK}" stroke-width="1.8" fill="none" stroke-linecap="round"/><path d="M60 50 q6 12 0 24 M70 52 q5 10 0 20" stroke="#FFC07A" stroke-width="2" fill="none" opacity=".8"/><circle cx="96" cy="30" r="3" fill="#fff" opacity=".7"/><circle cx="90" cy="22" r="2" fill="#fff" opacity=".7"/>`; break;
    case 'Tortoise': body = `<ellipse cx="32" cy="70" rx="13" ry="10" fill="#9FB66B"/>${eye(28, 67, 2.6)}<path d="M38 74 C40 48 82 44 94 66 C96 72 94 78 88 80 L42 80 C38 80 38 78 38 74Z" fill="${coat}"/><path d="M52 58 l8 -6 10 4 2 10 -10 6 -10 -4z M74 56 l8 4 2 10 M50 70 l-6 6" stroke="${dark}" stroke-width="2.4" fill="none" stroke-linejoin="round"/><rect x="46" y="80" width="9" height="10" rx="3" fill="#9FB66B"/><rect x="78" y="80" width="9" height="10" rx="3" fill="#9FB66B"/>`; break;
    case 'Horse': body = `<path d="M44 34 L48 18 L56 30Z M76 34 L72 18 L64 30Z" fill="${coat}"/><path d="M42 40 C42 28 78 28 78 40 L76 84 C76 96 44 96 44 84Z" fill="${coat}"/><path d="M52 26 C60 18 72 24 70 36 C66 30 60 30 56 34 C54 30 52 30 52 26Z" fill="#2B2220"/><ellipse cx="60" cy="86" rx="14" ry="10" fill="${mix(coat, '#fff', 0.25)}"/>${eye(49, 52, 3.2)}${eye(71, 52, 3.2)}<circle cx="55" cy="86" r="2" fill="${INK}"/><circle cx="65" cy="86" r="2" fill="${INK}"/><path d="M60 40 v14" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`; break;
    case 'Ferret': body = `<circle cx="40" cy="46" r="7" fill="${coat}"/><circle cx="80" cy="46" r="7" fill="${coat}"/><ellipse cx="60" cy="64" rx="27" ry="25" fill="${coat}"/><path d="M38 58 C44 50 54 54 60 60 C66 54 76 50 82 58 C80 66 72 68 60 66 C48 68 40 66 38 58Z" fill="${dark}"/>${eye(49, 60, 3)}${eye(71, 60, 3)}<ellipse cx="60" cy="72" rx="3.6" ry="2.6" fill="#E86A8A"/><path d="M56 78 q4 3 8 0" stroke="${INK}" stroke-width="1.6" fill="none" stroke-linecap="round"/>`; break;
    default: body = `<ellipse cx="60" cy="64" rx="30" ry="27" fill="${coat}"/>${eye(50, 58)}${eye(70, 58)}<ellipse cx="60" cy="70" rx="5" ry="3.5" fill="${INK}"/>`;
  }
  const id = 'pt' + hash(species + breed).toString(36);
  return `<svg viewBox="0 0 120 120" width="${size}" height="${size}" aria-hidden="true"><defs><clipPath id="${id}"><circle cx="60" cy="60" r="60"/></clipPath></defs><g clip-path="url(#${id})"><circle cx="60" cy="60" r="60" fill="#FFE7A8"/><path d="M0 92 C30 84 90 84 120 92 V120 H0Z" fill="#F7D686"/>${body}</g></svg>`;
}
