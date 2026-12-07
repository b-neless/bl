// BL illustration library — one flat, softly shaded style for every place, thing
// and life event in the game. All art is original vector code; each scene is a
// 160×100 card (or a square badge) built from shared primitives so perspective,
// lighting (light from the upper left) and palette stay consistent.

const C = {
  sky: '#BDE6F4', dusk: '#FFD9B0', night: '#2A3D66', grass: '#8FD47C', grassD: '#6DB660', sand: '#F3DDA6',
  wall: '#FFF5E6', wallD: '#EAD6BC', roof: '#E8664A', roofD: '#BE4C34', glass: '#A6DDF2', glassD: '#73BBD9',
  wood: '#BC7A4B', woodD: '#94592F', stone: '#D8D2C9', stoneD: '#B3AB9F', ink: '#1E3A40', white: '#FFFFFF',
  gold: '#F4C542', goldD: '#D19E22', red: '#E8505B', teal: '#2BB3A3', navy: '#2C3E57', coral: '#FF6B4A', mint: '#3DC98C', rose: '#FF7EB6', sky2: '#3BB4E5',
};
const f = (n: number) => (Math.round(n * 10) / 10).toString();
const R = (x: number, y: number, w: number, h: number, fill: string, rx = 0, extra = '') => `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" rx="${rx}" fill="${fill}"${extra}/>`;
const P = (d: string, fill: string, extra = '') => `<path d="${d}" fill="${fill}"${extra}/>`;
const O = (cx: number, cy: number, r: number, fill: string, extra = '') => `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}" fill="${fill}"${extra}/>`;
const E = (cx: number, cy: number, rx: number, ry: number, fill: string, extra = '') => `<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="${f(rx)}" ry="${f(ry)}" fill="${fill}"${extra}/>`;
const L = (d: string, stroke: string, w = 2, extra = '') => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${extra}/>`;

function shade(hex: string, t: number): string {
  const n = hex.length === 4 ? hex.slice(1).split('').map((c) => c + c).join('') : hex.slice(1);
  const v = [0, 2, 4].map((i) => parseInt(n.slice(i, i + 2), 16));
  const to = t < 0 ? 0 : 255, a = Math.abs(t);
  return '#' + v.map((c) => Math.round(c + (to - c) * a).toString(16).padStart(2, '0')).join('');
}
function hash(s: string): number { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

// ------------------------------------------------------------ shared pieces
const shadow = (cx: number, y: number, rx: number) => E(cx, y, rx, rx * 0.12, '#0B2A30', ' opacity=".18"');
const cloud = (x: number, y: number, s = 1) => `<g opacity=".95">${E(x, y, 9 * s, 5 * s, C.white)}${E(x + 7 * s, y - 3 * s, 7 * s, 6 * s, C.white)}${E(x + 14 * s, y, 8 * s, 4.5 * s, C.white)}</g>`;
const sun = (x: number, y: number, r = 9) => `${O(x, y, r + 5, '#FFE89A', ' opacity=".55"')}${O(x, y, r, '#FFD34E')}`;
const tree = (x: number, y: number, s = 1, col = C.grassD) => `${R(x - 1.6 * s, y - 10 * s, 3.2 * s, 10 * s, C.woodD, 1)}${O(x, y - 15 * s, 8 * s, col)}${O(x - 3 * s, y - 17 * s, 4 * s, shade(col, 0.18))}`;
const pine = (x: number, y: number, s = 1) => `${R(x - 1.4 * s, y - 6 * s, 2.8 * s, 6 * s, C.woodD)}${P(`M${f(x)} ${f(y - 26 * s)} L${f(x + 9 * s)} ${f(y - 6 * s)} L${f(x - 9 * s)} ${f(y - 6 * s)}Z`, '#3E9B6A')}${P(`M${f(x)} ${f(y - 26 * s)} L${f(x - 9 * s)} ${f(y - 6 * s)} L${f(x)} ${f(y - 6 * s)}Z`, '#4DB07A')}`;
const palm = (x: number, y: number, s = 1) => `${L(`M${f(x)} ${f(y)} Q${f(x + 4 * s)} ${f(y - 14 * s)} ${f(x + 2 * s)} ${f(y - 26 * s)}`, C.woodD, 3 * s)}${['M0 0 q10 -6 18 2', 'M0 0 q-10 -6 -18 2', 'M0 0 q6 -10 14 -10', 'M0 0 q-6 -10 -14 -10'].map((d) => `<path d="${d}" transform="translate(${f(x + 2 * s)} ${f(y - 26 * s)}) scale(${s})" fill="none" stroke="#3E9B6A" stroke-width="4" stroke-linecap="round"/>`).join('')}`;
function win(x: number, y: number, w: number, h: number, lit = false): string {
  return R(x, y, w, h, lit ? '#FFE08A' : C.glass, 1.2) + P(`M${f(x)} ${f(y + h)} L${f(x + w * 0.6)} ${f(y)} L${f(x + w)} ${f(y)} L${f(x + w)} ${f(y + h * 0.3)} L${f(x + w * 0.4)} ${f(y + h)}Z`, '#FFFFFF', ' opacity=".35"');
}
const door = (x: number, y: number, w: number, h: number, col = C.wood) => R(x, y, w, h, col, 1.2) + O(x + w * 0.78, y + h * 0.55, 0.9, C.gold);
function frame(bg: string, ground: string | null, inner: string, opts: { night?: boolean } = {}): string {
  return `<svg viewBox="0 0 160 100" aria-hidden="true" preserveAspectRatio="xMidYMid slice"><rect width="160" height="100" fill="${bg}"/>${opts.night ? [[20, 14], [48, 8], [120, 18], [140, 10], [96, 6]].map(([x, y]) => O(x!, y!, 0.9, '#fff', ' opacity=".8"')).join('') : ''}${ground ? P('M0 78 Q40 72 80 74 T160 76 V100 H0Z', ground) + P('M0 86 Q50 82 90 84 T160 86 V100 H0Z', shade(ground, -0.08)) : ''}${inner}</svg>`;
}

// ------------------------------------------------------------ homes
function house(x: number, w: number, h: number, wall: string, roof: string, opts: { roofH?: number; chimney?: boolean; floors?: number; door?: string; garage?: boolean; flat?: boolean } = {}): string {
  const base = 80, top = base - h, rh = opts.roofH ?? h * 0.55;
  let s = shadow(x + w / 2, base + 1, w * 0.62);
  s += R(x, top, w, h, wall) + R(x + w * 0.62, top, w * 0.38, h, shade(wall, -0.07));
  if (opts.flat) s += R(x - 2, top - 3, w + 4, 4, shade(roof, -0.1), 1);
  else {
    s += P(`M${f(x - 4)} ${f(top + 1)} L${f(x + w / 2)} ${f(top - rh)} L${f(x + w + 4)} ${f(top + 1)}Z`, roof);
    s += P(`M${f(x + w / 2)} ${f(top - rh)} L${f(x + w + 4)} ${f(top + 1)} L${f(x + w * 0.62)} ${f(top + 1)}Z`, shade(roof, -0.15));
    if (opts.chimney) s += R(x + w * 0.7, top - rh * 0.8, 5, rh * 0.5, shade(wall, -0.25));
  }
  const floors = opts.floors ?? 1;
  const fh = h / floors;
  for (let i = 0; i < floors; i++) {
    const wy = top + i * fh + fh * 0.22;
    if (i === floors - 1) { s += door(x + w * 0.42, base - fh * 0.62, w * 0.16, fh * 0.62, opts.door ?? C.wood); s += win(x + w * 0.12, wy, w * 0.2, fh * 0.36); s += win(x + w * 0.68, wy, w * 0.2, fh * 0.36); }
    else for (let k = 0; k < 3; k++) s += win(x + w * (0.12 + k * 0.28), wy, w * 0.2, fh * 0.42, (i + k) % 3 === 0);
  }
  if (opts.garage) s += R(x + w, base - h * 0.55, w * 0.42, h * 0.55, shade(wall, -0.1)) + R(x + w + 3, base - h * 0.42, w * 0.42 - 6, h * 0.42, '#C9CED3', 1) + L(`M${f(x + w + 3)} ${f(base - h * 0.3)} h${f(w * 0.42 - 6)} M${f(x + w + 3)} ${f(base - h * 0.18)} h${f(w * 0.42 - 6)}`, '#AEB5BC', 1);
  return s;
}
function tower(x: number, w: number, h: number, col: string, cols = 3, lit = 0): string {
  let s = shadow(x + w / 2, 81, w * 0.6) + R(x, 80 - h, w, h, col) + R(x + w * 0.65, 80 - h, w * 0.35, h, shade(col, -0.12));
  const rows = Math.floor((h - 8) / 9);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) s += win(x + 3 + c * ((w - 6) / cols), 80 - h + 5 + r * 9, (w - 6) / cols - 2.4, 5, (r * 7 + c * 3 + lit) % 5 === 0);
  return s;
}

export function homeArt(id: string): string {
  const bg = C.sky;
  const sc = (inner: string, ground = C.grass) => frame(bg, ground, cloud(18, 20) + cloud(118, 14, 0.8) + inner);
  switch (id) {
    case 'caravan': return sc(shadow(80, 81, 36) + R(46, 52, 70, 26, '#F4F1EA', 12) + R(46, 66, 70, 6, C.teal) + win(54, 57, 16, 9) + win(92, 57, 14, 9) + door(76, 58, 10, 18, '#D9D3C8') + O(62, 79, 5, '#3A3F47') + O(62, 79, 2, '#C9CED3') + R(112, 70, 12, 3, '#8A9199') + tree(26, 80) + tree(140, 80, 0.8));
    case 'houseboat': return frame(C.sky, null, cloud(20, 18) + P('M0 74 Q40 70 80 72 T160 72 V100 H0Z', '#5BB8E0') + P('M0 84 Q40 80 80 82 T160 82 V100 H0Z', '#4AA6CF') + P('M38 64 H124 L116 78 H46Z', C.navy) + R(52, 44, 56, 20, C.wall) + R(90, 44, 18, 20, C.wallD) + P('M48 44 H112 L104 36 H56Z', C.coral) + win(58, 50, 12, 8) + win(76, 50, 10, 8) + win(94, 50, 10, 8) + L('M30 74 q10 4 20 0 M110 76 q10 4 20 0', '#fff', 1.6, ' opacity=".7"'));
    case 'studio': case 'flat1': case 'flat2': case 'apt1': case 'apt2': case 'studio-r': return sc(tower(40, 46, 58, '#F2C9A0', 3) + tower(88, 36, 46, '#B9D9E8', 2, 2) + tree(30, 80) + tree(132, 80, 0.9));
    case 'plot_s': case 'plot_m': case 'plot_l': return sc(R(30, 70, 100, 3, '#A1887F') + R(30, 62, 3, 10, '#8D6E63') + R(127, 62, 3, 10, '#8D6E63') + R(74, 46, 3, 26, '#8D6E63') + R(60, 36, 32, 14, '#FFF3D6', 2) + R(64, 41, 24, 3, '#C0392B') + tree(20, 80, 0.8) + tree(142, 80));
    case 'room': return sc(house(36, 40, 34, '#F2D4B8', '#8D6E63', { chimney: true }) + house(82, 40, 34, '#CFE3D8', '#5F7D6F', { chimney: true }) + tree(134, 80, 0.8));
    case 'terrace': return sc(house(18, 40, 38, '#E8B7A0', '#7A5A4E', { chimney: true, floors: 2 }) + house(60, 40, 38, '#F2D7A6', '#7A5A4E', { floors: 2 }) + house(102, 40, 38, '#C9DCE6', '#7A5A4E', { chimney: true, floors: 2 }));
    case 'cottage': return sc(house(50, 56, 30, '#FFF2DC', '#C99A54', { roofH: 24, chimney: true }) + tree(30, 80, 1.1) + tree(130, 80) + P('M96 80 q4 -6 8 0 M108 80 q4 -6 8 0', '#E86CA8'));
    case 'semi': return sc(house(32, 48, 40, '#F4E3CF', C.roof, { floors: 2, chimney: true }) + house(80, 48, 40, '#E6EFF2', C.roof, { floors: 2 }) + tree(140, 80, 0.8));
    case 'townhouse': return sc(house(56, 46, 54, '#E9D2C0', '#4F5D75', { floors: 3, roofH: 12 }) + house(18, 36, 42, '#D7E4DA', '#4F5D75', { floors: 2, roofH: 10 }) + house(104, 36, 42, '#F1DFC1', '#4F5D75', { floors: 2, roofH: 10 }));
    case 'detached': case 'house': return sc(house(42, 56, 42, '#FFF4E6', C.roof, { floors: 2, chimney: true, garage: true }) + tree(28, 80, 1.1) + R(0, 79, 160, 2, '#E9DDCB'));
    case 'farmhouse': return sc(house(28, 46, 34, '#FFF4E6', '#8D5A3B', { chimney: true }) + R(96, 44, 34, 36, '#C2453B') + P('M92 45 L113 28 L134 45Z', '#9C3329') + R(108, 60, 10, 20, '#F4EAD8') + L('M108 60 l10 20 M118 60 l-10 20', '#C2453B', 1.4) + R(136, 34, 10, 46, '#D8D2C9', 5) + O(141, 34, 5, '#B3AB9F'), '#C9D97A');
    case 'beach': return frame(C.sky, C.sand, sun(132, 20) + P('M0 70 Q40 66 80 68 T160 68 V76 H0Z', '#62C2E6') + house(56, 50, 32, '#FFFFFF', '#3BB4E5', { flat: true }) + R(50, 76, 62, 3, C.wood) + palm(28, 80) + palm(132, 80, 0.9));
    case 'penthouse': case 'luxury': return frame('#2A3D66', null, O(130, 18, 8, '#F7F1D0') + tower(58, 44, 74, '#3B4B6B', 3, 1) + R(54, 4, 52, 4, '#C9D6EA') + R(56, 8, 48, 10, '#FFE08A', 1) + tower(18, 30, 50, '#2F3E5C', 2) + tower(110, 34, 58, '#34466A', 2, 3) + R(0, 80, 160, 20, '#1E2C4A'), { night: true });
    case 'mansion': return sc(shadow(80, 82, 64) + R(28, 40, 104, 40, '#FFF8EE') + R(100, 40, 32, 40, '#EFE3D2') + P('M22 41 L80 22 L138 41Z', '#5B6B82') + R(66, 30, 28, 50, '#FFFFFF') + P('M62 31 L80 20 L98 31Z', '#4A5970') + [70, 78, 86].map((x) => R(x, 36, 3, 44, '#E7E0D6')).join('') + door(76, 62, 8, 18, '#3A4A62') + [34, 46, 104, 116].map((x) => win(x, 46, 9, 10) + win(x, 62, 9, 10)).join('') + tree(14, 82) + tree(148, 82) + R(56, 80, 48, 3, '#E0D8CC'));
    case 'estate': return sc(shadow(80, 80, 70) + R(18, 46, 124, 32, '#F3E6D2') + P('M12 47 L80 28 L148 47Z', '#6B4A3A') + R(64, 36, 32, 42, '#F8EEDF') + P('M60 37 L80 24 L100 37Z', '#5A3D30') + door(76, 62, 8, 16, '#4A3328') + [24, 36, 48, 104, 116, 128].map((x) => win(x, 52, 8, 9) + win(x, 65, 8, 9)).join('') + pine(8, 80, 1.1) + pine(152, 80) + R(0, 78, 160, 3, '#7BBF6A'), '#7BC76A');
    case 'castle': { const tw = (x: number, h: number) => R(x, 80 - h, 18, h, C.stone) + R(x + 11, 80 - h, 7, h, C.stoneD) + [0, 6, 12].map((k) => R(x + k, 80 - h - 5, 5, 5, C.stone)).join('') + win(x + 6, 80 - h + 10, 6, 9); return sc(shadow(80, 82, 64) + R(34, 46, 92, 34, C.stone) + R(96, 46, 30, 34, C.stoneD) + [34, 46, 58, 70, 82, 94, 106, 118].map((x) => R(x, 41, 6, 6, C.stone)).join('') + tw(22, 52) + tw(120, 52) + tw(71, 62) + P('M72 82 V66 a8 8 0 0 1 16 0 V82Z', '#5A4030') + L('M80 16 v-10', C.ink, 1.4) + P('M80 6 h10 l-3 3 3 3 h-10z', C.red), '#86C46F'); }
    case 'parents-0': return homeArt('room');
    case 'parents-1': return homeArt('terrace');
    case 'parents-2': return homeArt('semi');
    case 'parents-3': return homeArt('detached');
    case 'parents-4': return homeArt('mansion');
    case 'prison': return placeArt('prison');
    default: return homeArt('detached');
  }
}

// ------------------------------------------------------------ vehicles
export function vehicleArt(type: string, seed = ''): string {
  const cols = ['#E8505B', '#3BB4E5', '#F4C542', '#2BB3A3', '#2C3E57', '#F2F2F2', '#7C6CF0', '#FF8A3D', '#3A3F47'];
  const col = cols[hash(seed || type) % cols.length]!;
  const d = shade(col, -0.18);
  const wheel = (x: number, r = 7) => O(x, 80 - r, r, '#2B2F36') + O(x, 80 - r, r * 0.45, '#C9CED3');
  const road = (inner: string) => frame(C.sky, null, cloud(24, 18) + cloud(120, 12, 0.7) + R(0, 80, 160, 20, '#5E6670') + L('M10 90 h16 M44 90 h16 M78 90 h16 M112 90 h16 M146 90 h16', '#F4F1EA', 2) + inner);
  const car = (len: number, h: number, cabin: [number, number, number], low = false) => {
    const x0 = 80 - len / 2, top = 80 - 9 - h;
    return shadow(80, 81, len * 0.55) + P(`M${f(x0)} ${f(73)} Q${f(x0)} ${f(top + h * 0.3)} ${f(x0 + 8)} ${f(top + h * 0.25)} L${f(x0 + len - 6)} ${f(top + h * 0.25)} Q${f(x0 + len)} ${f(top + h * 0.35)} ${f(x0 + len)} 73 Z`, col)
      + P(`M${f(x0 + cabin[0])} ${f(top + h * 0.27)} L${f(x0 + cabin[0] + 8)} ${f(top - cabin[2])} L${f(x0 + cabin[1] - 6)} ${f(top - cabin[2])} L${f(x0 + cabin[1])} ${f(top + h * 0.27)}Z`, low ? d : col)
      + P(`M${f(x0 + cabin[0] + 4)} ${f(top + h * 0.22)} L${f(x0 + cabin[0] + 10)} ${f(top - cabin[2] + 3)} L${f(x0 + (cabin[0] + cabin[1]) / 2 - 1)} ${f(top - cabin[2] + 3)} L${f(x0 + (cabin[0] + cabin[1]) / 2 - 1)} ${f(top + h * 0.22)}Z`, C.glass)
      + P(`M${f(x0 + (cabin[0] + cabin[1]) / 2 + 1)} ${f(top + h * 0.22)} L${f(x0 + (cabin[0] + cabin[1]) / 2 + 1)} ${f(top - cabin[2] + 3)} L${f(x0 + cabin[1] - 8)} ${f(top - cabin[2] + 3)} L${f(x0 + cabin[1] - 3)} ${f(top + h * 0.22)}Z`, C.glassD)
      + R(x0, 70, len, 4, d) + R(x0 + len - 5, top + h * 0.4, 5, 3, '#FFE08A', 1) + R(x0, top + h * 0.45, 4, 3, '#FF6B6B', 1)
      + wheel(x0 + len * 0.22) + wheel(x0 + len * 0.78);
  };
  switch (type) {
    case 'Bicycle': return road(shadow(80, 81, 26) + O(62, 70, 10, 'none', ' stroke="#2B2F36" stroke-width="3"') + O(98, 70, 10, 'none', ' stroke="#2B2F36" stroke-width="3"') + L('M62 70 L76 70 L90 52 L70 52 L62 70 M76 70 L68 48 M90 52 L98 70 M88 46 l4 6 M64 48 h8', col, 3));
    case 'Scooter': return road(shadow(80, 81, 30) + wheel(58, 7) + wheel(104, 7) + P('M58 72 Q60 62 74 62 H96 L104 50 L108 52 L102 72Z', col) + R(64, 56, 18, 5, '#2B2F36', 2) + L('M104 50 L100 38 M96 38 h8', '#3A3F47', 3));
    case 'Motorcycle': return road(shadow(80, 81, 34) + wheel(54, 9) + wheel(108, 9) + P('M54 71 L72 58 H92 L100 50 L106 52 L108 71 L96 66 H70Z', col) + R(70, 52, 22, 7, '#2B2F36', 3) + P('M74 58 h16 l-4 8 h-10z', d) + L('M100 50 L96 40 M92 40 h8', '#3A3F47', 3));
    case 'Hatchback': case 'Electric Car': return road(car(78, 24, [10, 66, 10]) + (type === 'Electric Car' ? P('M80 63 l-4 6 h3 l-2 6 6 -8 h-3 l2 -4z', '#fff') : ''));
    case 'Saloon': case 'Estate Car': case 'Luxury Saloon': return road(car(96, 22, [18, type === 'Estate Car' ? 90 : 72, 11]) + (type === 'Luxury Saloon' ? R(32, 66, 96, 1.6, '#E9EEF2') : ''));
    case 'SUV': case 'Minivan': return road(car(94, 30, [8, 88, 13]));
    case 'Pickup Truck': return road(car(100, 26, [10, 50, 12]) + R(80, 52, 46, 4, d));
    case 'Campervan': return road(shadow(80, 81, 50) + R(30, 40, 100, 34, '#F4F1EA', 8) + R(30, 58, 100, 8, C.teal) + win(36, 46, 18, 10) + win(60, 46, 16, 10) + win(110, 44, 16, 12) + wheel(50, 8) + wheel(112, 8));
    case 'Sports Car': case 'Supercar': return road(car(104, 16, [30, 80, 9], true) + P('M28 66 L22 60 H32Z', d) + (type === 'Supercar' ? L('M40 68 h70', '#fff', 1.4, ' opacity=".6"') : ''));
    case 'Sailboat': case 'Motor Yacht': { const sea = P('M0 74 Q40 70 80 72 T160 72 V100 H0Z', '#5BB8E0') + P('M0 84 Q40 80 80 82 T160 82 V100 H0Z', '#4AA6CF'); return frame(C.sky, null, sun(134, 18) + sea + (type === 'Sailboat' ? P('M40 72 H124 L112 82 H52Z', col) + L('M82 72 V20', '#5A4030', 2.4) + P('M84 22 L120 66 H84Z', '#FFFFFF') + P('M80 26 L50 66 H80Z', '#F1ECE3') : P('M30 70 H132 L118 82 H44Z', '#F4F4F2') + R(54, 56, 58, 14, '#FFFFFF', 4) + R(70, 46, 30, 10, '#E9EEF2', 3) + [60, 74, 88, 100].map((x) => win(x, 59, 8, 5)).join('') + R(30, 74, 102, 3, col))); }
    case 'Light Aircraft': case 'Private Jet': case 'Helicopter': {
      const skyArt = frame('#9DD5F0', null, cloud(20, 70, 1.2) + cloud(110, 78, 1) + cloud(126, 20, 0.7));
      const inner = type === 'Helicopter'
        ? E(78, 50, 26, 15, col) + P('M98 46 H136 L140 40 H144 L140 52 H98Z', d) + win(60, 42, 16, 10) + L('M40 32 H118 M78 36 V30', '#3A3F47', 2.6) + L('M62 68 H96 M68 65 V68 M90 65 V68', '#3A3F47', 2)
        : type === 'Private Jet' ? P('M24 52 Q30 42 60 42 H130 Q142 44 142 50 Q140 56 128 56 H40 Q28 56 24 52Z', '#F4F4F2') + P('M70 50 L96 72 H104 L88 50Z', '#D9DEE3') + P('M118 44 L132 28 H138 L130 44Z', col) + [52, 62, 72, 82, 92, 102, 112].map((x) => O(x, 48, 2, C.glassD)).join('') + R(24, 50, 100, 2, col)
        : P('M30 50 Q34 44 50 44 H110 L132 40 V52 H50 Q34 54 30 50Z', col) + P('M60 46 L44 22 H54 L80 46Z M60 52 L44 74 H54 L80 52Z', d) + win(46, 45, 10, 5) + R(26, 42, 4, 14, '#3A3F47', 2);
      return skyArt.replace('</svg>', inner + '</svg>');
    }
    default: return road(car(90, 24, [14, 76, 11]));
  }
}

// ------------------------------------------------------------ places
export function placeArt(kind: string): string {
  const sc = (inner: string, bg = C.sky, ground: string | null = C.grass) => frame(bg, ground, cloud(16, 16, 0.8) + cloud(126, 14, 0.7) + inner);
  const sign = (x: number, y: number, w: number, text: string, col = C.navy) => R(x, y, w, 9, col, 2) + `<text x="${f(x + w / 2)}" y="${f(y + 6.6)}" font-family="Montserrat, sans-serif" font-size="5.6" font-weight="800" text-anchor="middle" fill="#fff">${text}</text>`;
  switch (kind) {
    case 'school': return sc(house(40, 80, 34, '#F6D7A7', '#C24E36', { roofH: 12, flat: false }) + sign(66, 32, 28, 'SCHOOL') + L('M80 8 v14', C.ink, 1.2) + P('M80 8 h10 l-2 3 2 3 h-10z', C.sky2) + tree(24, 80) + tree(136, 80) + R(120, 64, 2, 16, '#7A8A99') + O(121, 63, 5, '#FF6B4A'));
    case 'highschool': return sc(tower(30, 100, 40, '#E8C7A0', 7) + sign(62, 34, 36, 'HIGH SCHOOL', '#8E3B2F') + door(74, 66, 12, 14, '#8E3B2F') + tree(18, 80) + tree(144, 80));
    case 'university': return sc(shadow(80, 82, 60) + R(30, 46, 100, 34, '#F4EDE2') + P('M24 47 L80 30 L136 47Z', '#E2D6C4') + [38, 52, 66, 80, 94, 108, 122].map((x) => R(x - 2, 50, 4, 30, '#FFFFFF')).join('') + R(70, 16, 20, 16, '#F4EDE2') + P('M68 17 Q80 2 92 17Z', '#5B8DD6') + R(26, 78, 108, 3, '#E0D6C8') + pine(12, 82) + pine(148, 82));
    case 'trade': return sc(tower(28, 70, 34, '#C9D3DB', 5) + P('M28 46 L46 38 L64 46 L82 38 L100 46Z', '#8A98A6') + sign(36, 50, 52, 'TRAINING CENTRE', '#E07B24') + R(108, 50, 26, 30, '#E07B24') + L('M112 60 h18 M112 68 h18', '#fff', 2));
    case 'hospital': return sc(tower(36, 88, 50, '#FFFFFF', 6) + R(70, 34, 20, 20, C.red, 3) + R(77, 37, 6, 14, '#fff') + R(73, 41, 14, 6, '#fff') + door(72, 66, 16, 14, '#9DD5EA') + R(124, 64, 26, 16, '#F4F1EA', 4) + R(124, 70, 26, 3, C.red) + O(130, 81, 3, '#2B2F36') + O(144, 81, 3, '#2B2F36'));
    case 'office': return sc(tower(54, 36, 74, '#7FB6D6', 3) + tower(92, 30, 58, '#9AC6DE', 3, 2) + tower(22, 28, 46, '#B6D3E2', 2, 1));
    case 'police': return sc(tower(36, 88, 40, '#D7DEE6', 6) + sign(58, 34, 44, 'POLICE', '#2C3E57') + R(76, 22, 8, 8, '#3B6FD8', 2) + door(74, 66, 12, 14, '#2C3E57'));
    case 'court': return sc(R(34, 46, 92, 34, '#EDE7DC') + P('M28 47 L80 26 L132 47Z', '#D9CFC0') + [42, 58, 74, 90, 106, 118].map((x) => R(x, 50, 5, 30, '#FFFFFF')).join('') + P('M80 32 l-8 4 h16z', C.gold) + R(30, 78, 100, 3, '#D9CFC0'));
    case 'prison': return frame('#9FB5C4', '#8C9A86', R(22, 34, 116, 46, '#A7AFB6') + R(100, 34, 38, 46, '#959DA5') + [30, 44, 58, 72, 86, 100, 114, 128].map((x) => R(x, 44, 7, 10, '#5A626B') + L(`M${x + 2} 44 v10 M${x + 5} 44 v10`, '#C9CED3', 1)).join('') + R(16, 28, 128, 6, '#7D868F') + L('M16 26 l4 -6 4 6 4 -6 4 6 4 -6 4 6 4 -6 4 6 4 -6 4 6 4 -6 4 6 4 -6 4 6 4 -6 4 6 4 -6 4 6 4 -6 4 6 4 -6 4 6 4 -6 4 6 4 -6 4 6 4 -6 4 6 4 -6 4 6 4 -6 4 6 4 -6 4 6', '#5A626B', 1.4) + R(10, 18, 8, 62, '#6B747D') + R(8, 14, 12, 6, '#5A626B') + door(72, 62, 16, 18, '#4A525B'));
    case 'lab': return sc(tower(30, 100, 42, '#E6F0F5', 7) + O(118, 30, 12, '#C9D9E6') + P('M106 30 a12 12 0 0 1 24 0z', '#9DB6CA') + sign(44, 32, 40, 'RESEARCH', '#2BB3A3'));
    case 'factory': return sc(R(24, 46, 112, 34, '#C9B6A3') + P('M24 46 L42 34 L42 46 L60 34 L60 46 L78 34 L78 46Z', '#B09A85') + R(104, 18, 10, 30, '#8E7C6C') + R(118, 24, 9, 24, '#8E7C6C') + O(110, 12, 6, '#E9EEF2', ' opacity=".8"') + O(122, 18, 5, '#E9EEF2', ' opacity=".7"') + door(60, 62, 22, 18, '#7D8A96'));
    case 'shop': case 'store': return sc(shadow(80, 82, 46) + R(40, 40, 80, 40, '#FFF4E6') + R(40, 32, 80, 10, C.teal) + P('M40 42 h80 l-4 8 h-8 l-4 -8 -4 8 h-8 l-4 -8 -4 8 h-8 l-4 -8 -4 8 h-8 l-4 -8 -4 8 h-8 l-4 -8 -4 8 h-8z', '#fff') + win(48, 54, 26, 18) + door(84, 56, 14, 24, C.teal) + win(102, 54, 12, 18) + tree(22, 82) + tree(140, 82));
    case 'cafe': case 'restaurant': return sc(shadow(80, 82, 46) + R(38, 40, 84, 40, kind === 'cafe' ? '#F8E3C8' : '#F2D2C2') + R(38, 34, 84, 8, kind === 'cafe' ? '#8E5A3C' : '#B8433A') + P('M38 42 h84 l-3 7 h-78z', kind === 'cafe' ? '#C88A5C' : '#E2685C') + win(46, 54, 30, 18) + door(84, 54, 14, 26, '#6B4A3A') + win(104, 54, 12, 18) + R(46, 74, 10, 2, '#6B4A3A') + O(51, 70, 3, C.coral) + R(30, 70, 6, 10, '#6B4A3A'));
    case 'gym': return sc(R(30, 42, 100, 38, '#2C3E57') + R(30, 36, 100, 8, C.coral) + sign(56, 46, 48, 'FITNESS', C.coral) + win(38, 58, 34, 16) + win(88, 58, 34, 16) + L('M46 66 h18 M44 63 v6 M66 63 v6', '#fff', 2.4));
    case 'stage': return frame('#26193A', null, R(0, 70, 160, 30, '#3B2346') + P('M0 0 H40 Q30 40 40 74 H0Z M160 0 H120 Q130 40 120 74 H160Z', '#C2304A') + P('M40 74 L60 10 L100 10 L120 74Z', '#FFE9A8', ' opacity=".25"') + R(36, 70, 88, 6, '#6B4A3A') + O(80, 52, 6, '#FFD34E') + L('M80 58 v12 M74 62 l6 -2 6 2', '#FFD34E', 2.4) + [20, 40, 60, 80, 100, 120, 140].map((x) => O(x, 92, 6, '#1A1026')).join(''));
    case 'stadium': return frame(C.sky, '#4FB86A', P('M10 76 Q80 30 150 76Z', '#D9DEE3') + P('M24 76 Q80 42 136 76Z', '#E9504B') + P('M36 76 Q80 52 124 76Z', '#3BB4E5') + R(0, 74, 160, 26, '#4FB86A') + L('M80 76 v24 M20 88 h120', '#fff', 1.6, ' opacity=".8"') + O(80, 88, 8, 'none', ' stroke="#fff" stroke-width="1.6" opacity=".8"') + R(16, 24, 3, 30, '#7A8A99') + R(141, 24, 3, 30, '#7A8A99') + R(10, 20, 15, 6, '#FFF4C4', 1) + R(135, 20, 15, 6, '#FFF4C4', 1));
    case 'podium': return frame('#DDEBF7', null, R(0, 74, 160, 26, '#C9D9E8') + R(62, 46, 36, 34, '#2C3E57') + R(62, 46, 36, 6, '#3B5174') + O(80, 62, 6, C.gold) + L('M74 46 l-4 -12 M86 46 l4 -12', '#3A3F47', 1.6) + R(26, 20, 2, 54, '#7A8A99') + R(132, 20, 2, 54, '#7A8A99') + R(28, 20, 18, 12, C.red) + R(28, 24, 18, 4, '#fff') + R(134, 20, 18, 12, C.sky2) + R(134, 24, 18, 4, '#fff'));
    case 'camera': return frame('#1F2B44', null, R(40, 36, 64, 40, '#3A3F47', 8) + O(72, 56, 16, '#2B2F36') + O(72, 56, 11, '#5B8DD6') + O(68, 52, 3.4, '#fff', ' opacity=".7"') + R(104, 46, 20, 20, '#3A3F47', 3) + P('M104 50 L120 42 V70 L104 62Z', '#2B2F36') + O(52, 42, 3, C.red) + R(56, 76, 6, 16, '#2B2F36') + R(82, 76, 6, 16, '#2B2F36'));
    case 'farm': return homeArt('farmhouse');
    case 'zoo': return sc(R(36, 48, 88, 6, '#6B4A3A') + R(36, 48, 6, 32, '#6B4A3A') + R(118, 48, 6, 32, '#6B4A3A') + sign(58, 38, 44, 'ZOO', '#3E9B6A') + P('M60 80 V66 q4 -8 10 -6 l2 -10 4 0 0 12 q6 2 6 10 V80Z', '#F4C542') + O(74, 52, 1.2, C.ink) + palm(140, 80, 0.8) + tree(20, 80));
    case 'museum': return homeArt('mansion').replace('#5B6B82', '#C9B79A').replace('#4A5970', '#B8A483');
    case 'casino': return frame('#2A1B3D', null, R(0, 78, 160, 22, '#1E1330') + R(28, 36, 104, 44, '#3B2652') + R(28, 28, 104, 10, '#C2304A') + [34, 46, 58, 70, 82, 94, 106, 118, 128].map((x, i) => O(x, 33, 1.8, i % 2 ? '#FFD34E' : '#fff')).join('') + sign(52, 44, 56, 'CASINO', '#C2304A') + door(70, 58, 20, 22, '#FFD34E') + O(44, 64, 7, '#F4F1EA') + O(44, 64, 3, '#C2304A') + O(116, 64, 7, '#F4F1EA') + O(116, 64, 3, '#2B2F36'), { night: true });
    case 'studio': return placeArt('camera');
    case 'tech': return sc(tower(40, 80, 44, '#3C4350', 6, 1) + sign(56, 30, 48, 'STARTUP', C.coral) + O(130, 34, 9, C.mint) + L('M126 34 l3 3 6 -6', '#fff', 2.2));
    case 'construction': return sc(R(34, 40, 70, 40, '#D8D2C9') + [40, 54, 68, 82].map((x) => R(x, 46, 8, 8, '#7D868F')).join('') + L('M112 80 V18 H150 M112 26 L150 18 M140 18 V40', '#E07B24', 3) + R(136, 40, 8, 6, '#3A3F47'));
    case 'office-small': return sc(house(46, 68, 36, '#E7EEF4', '#4F5D75', { flat: true, floors: 2 }) + sign(60, 34, 40, 'OFFICE', '#4F5D75'));
    default: return sc(house(50, 60, 40, C.wall, C.roof, { floors: 2 }));
  }
}

const JOB_PLACE: Record<string, string> = { health: 'hospital', safety: 'police', military: 'court', law: 'court', business: 'office', tech: 'tech', science: 'lab', trades: 'construction', transport: 'factory', creative: 'stage', hospitality: 'cafe', outdoors: 'farm', education: 'school', care: 'hospital', starter: 'shop' };
export function jobArt(family: string): string { return placeArt(JOB_PLACE[family] ?? 'office'); }

const IND_PLACE: Record<string, string> = { cafe: 'cafe', restaurant: 'restaurant', bakery: 'cafe', bar: 'restaurant', hotel: 'mansion', brewery: 'factory', boutique: 'shop', shop: 'shop', cardealer: 'shop', gym: 'gym', salon: 'shop', techstartup: 'tech', agency: 'tech', gamestudio: 'tech', marketing: 'office', accounting: 'office', lawfirm: 'court', clinic: 'hospital', dental: 'hospital', vetclinic: 'hospital', construction: 'construction', plumbing: 'construction', cleaning: 'office-small', logistics: 'factory', realestate: 'office-small', farm: 'farm', filmstudio: 'camera', label: 'stage', fashionlabel: 'shop', security: 'police', school: 'school', museum: 'museum', zoo: 'zoo', casino: 'casino' };
export function industryArt(id: string): string { const k = IND_PLACE[id] ?? 'shop'; return k === 'mansion' ? homeArt('mansion') : placeArt(k); }

export function schoolArt(kind: string): string {
  if (kind === 'primary') return placeArt('school');
  if (kind === 'secondary') return placeArt('highschool');
  if (['associate', 'vocational', 'trade', 'apprenticeship'].includes(kind)) return placeArt('trade');
  return placeArt('university');
}

// ------------------------------------------------------------ life events (square-ish spot art, 120×120)
function spot(bg: string, inner: string): string {
  return `<svg viewBox="0 0 120 120" aria-hidden="true"><defs><clipPath id="spotclip"><circle cx="60" cy="60" r="56"/></clipPath></defs><g clip-path="url(#spotclip)"><circle cx="60" cy="60" r="56" fill="${bg}"/><circle cx="40" cy="34" r="30" fill="#fff" opacity=".14"/>${inner}</g></svg>`;
}
const spark = (x: number, y: number, s = 1, col = '#fff') => P(`M${f(x)} ${f(y - 6 * s)} Q${f(x + 1 * s)} ${f(y - 1 * s)} ${f(x + 6 * s)} ${f(y)} Q${f(x + 1 * s)} ${f(y + 1 * s)} ${f(x)} ${f(y + 6 * s)} Q${f(x - 1 * s)} ${f(y + 1 * s)} ${f(x - 6 * s)} ${f(y)} Q${f(x - 1 * s)} ${f(y - 1 * s)} ${f(x)} ${f(y - 6 * s)}Z`, col);

export function eventArt(kind: string): string {
  switch (kind) {
    case 'born': return spot('#FFD9E6', E(60, 74, 30, 18, '#FFFFFF') + P('M30 74 Q30 50 60 48 Q90 50 90 74Z', '#9ED8F0') + O(60, 56, 15, '#F9D3B8') + L('M54 56 q2 -2 4 0 M62 56 q2 -2 4 0', '#2A1C12', 1.6) + L('M56 62 q4 3 8 0', '#C27160', 1.6) + P('M58 41 q4 -6 8 -2 q-4 0 -4 4z', '#7C5030') + spark(26, 30, 0.9, '#FFD34E') + spark(94, 26, 0.7, '#FFD34E') + spark(98, 88, 0.6, '#fff'));
    case 'baby': return spot('#CDEBFF', R(28, 62, 64, 26, '#F4C542', 6) + L('M28 62 V40 M92 62 V40 M28 46 H92', '#C49A3A', 3) + [36, 46, 56, 66, 76, 86].map((x) => L(`M${x} 46 V62`, '#C49A3A', 2)).join('') + O(60, 60, 11, '#F9D3B8') + P('M44 66 Q60 52 76 66 V74 H44Z', '#FFD3E2') + L('M56 59 q2 2 4 0 M62 59 q2 2 4 0', '#2A1C12', 1.4) + O(92, 30, 9, '#FFF4C4') + O(95, 27, 9, '#CDEBFF') + spark(30, 30, 0.7, '#FFD34E'));
    case 'wedding': return spot('#FFE3EE', O(48, 64, 18, 'none', ' stroke="#F4C542" stroke-width="7"') + O(72, 64, 18, 'none', ' stroke="#D9DEE3" stroke-width="7"') + P('M44 40 l4 -6 4 6 -4 6z', '#9ED8F0') + P('M60 26 C54 18 44 24 50 32 L60 40 L70 32 C76 24 66 18 60 26Z', '#FF6B8A') + spark(92, 36, 0.8, '#FFD34E') + spark(26, 88, 0.6, '#FF6B8A'));
    case 'engaged': return spot('#FFE3EE', R(40, 62, 40, 28, '#C2304A', 6) + R(40, 62, 40, 8, '#A3283D', 4) + O(60, 50, 14, 'none', ' stroke="#F4C542" stroke-width="6"') + P('M60 30 l7 8 -7 8 -7 -8z', '#BDE6F4') + spark(88, 30, 0.8, '#fff'));
    case 'love': return spot('#FFD9E6', P('M60 92 C30 72 22 56 30 44 C38 32 54 34 60 46 C66 34 82 32 90 44 C98 56 90 72 60 92Z', '#FF5C7A') + P('M44 46 q6 -6 12 0', '#fff', ' opacity=".5"') + spark(92, 30, 0.7, '#fff') + spark(28, 86, 0.5, '#fff'));
    case 'heartbreak': return spot('#E6E2F2', P('M58 92 C30 72 22 56 30 44 C38 32 52 34 58 44 L52 58 L62 66 L56 80Z', '#B86A84') + P('M64 92 C92 72 98 56 90 44 C82 32 70 34 64 42 L68 56 L60 64 L66 80Z', '#9E5470'));
    case 'graduate': return spot('#D6F2E4', P('M60 30 L100 46 L60 62 L20 46Z', '#2C3E57') + P('M38 54 V70 Q60 82 82 70 V54 L60 62Z', '#3B5174') + L('M96 48 V72', C.gold, 2.4) + O(96, 74, 3.4, C.gold) + R(70, 80, 34, 14, '#FFF8EA', 2) + R(68, 82, 4, 10, '#C2453B', 1) + R(102, 82, 4, 10, '#C2453B', 1) + spark(26, 30, 0.8, '#FFD34E'));
    case 'job': return spot('#D6ECFA', R(32, 48, 56, 40, '#8E5A3C', 6) + R(32, 62, 56, 4, '#6B4A3A') + R(50, 40, 20, 10, 'none', 3, ' stroke="#6B4A3A" stroke-width="4"') + R(56, 60, 8, 8, C.gold, 2) + spark(92, 32, 0.8, '#FFD34E') + spark(26, 34, 0.5, '#fff'));
    case 'promotion': return spot('#FFF0C2', R(30, 70, 20, 22, '#C9CED3') + R(50, 56, 20, 36, C.gold) + R(70, 78, 20, 14, '#D9A06A') + `<text x="60" y="80" font-family="Montserrat, sans-serif" font-size="14" font-weight="900" text-anchor="middle" fill="#fff">1</text>` + P('M60 22 L74 40 H66 V52 H54 V40 H46Z', C.mint) + spark(92, 34, 0.8, '#fff'));
    case 'fired': return spot('#FDE1DE', R(36, 52, 48, 34, '#C9CED3', 4) + L('M42 60 h36 M42 68 h28 M42 76 h32', '#9AA3AB', 2.4) + P('M84 40 l-20 20 M64 40 l20 20', 'none', ` stroke="${C.red}" stroke-width="7" stroke-linecap="round"`));
    case 'retire': return spot('#FFE9C7', sun(88, 34, 10) + P('M28 92 Q30 70 46 64 L74 64 Q84 64 86 76 L88 92Z', '#B0703A') + R(44, 46, 30, 22, '#C88A5C', 4) + L('M26 94 q34 10 68 0', '#8E5A3C', 3) + O(58, 40, 8, '#F2D7C0') + R(52, 30, 12, 4, '#ECE8E2', 2));
    case 'death': return spot('#D9DFE3', P('M40 92 V56 Q40 34 60 34 Q80 34 80 56 V92Z', '#A7AFB6') + P('M70 92 V56 Q70 38 60 34 Q80 34 80 56 V92Z', '#959DA5') + R(56, 46, 8, 22, '#fff', 1) + R(50, 52, 20, 7, '#fff', 1) + R(26, 90, 68, 6, '#7BAF6A', 3) + O(34, 88, 4, '#FF7EB6') + O(86, 88, 4, '#FFD34E') + O(40, 90, 3, '#fff'));
    case 'illness': return spot('#DDF1F3', R(28, 66, 64, 12, '#FFFFFF', 3) + R(28, 64, 18, 8, '#BDE6F4', 3) + L('M30 78 v12 M90 78 v12', '#9AA3AB', 3) + R(78, 36, 4, 30, '#C9CED3') + R(72, 34, 16, 14, '#F4F1EA', 3) + L('M80 48 q-6 10 -16 14', '#9AA3AB', 1.6) + R(48, 30, 18, 18, C.red, 4) + R(54, 33, 6, 12, '#fff') + R(51, 36, 12, 6, '#fff'));
    case 'recovery': return spot('#DDF5E6', P('M60 92 C30 72 22 56 30 44 C38 32 54 34 60 46 C66 34 82 32 90 44 C98 56 90 72 60 92Z', C.mint) + L('M36 60 h10 l4 -8 6 16 5 -10 h20', '#fff', 3.4));
    case 'broke': return spot('#E8E2D8', P('M30 52 Q30 40 44 40 H82 Q92 40 92 50 V82 Q92 90 82 90 H40 Q30 90 30 82Z', '#8E5A3C') + R(62, 56, 30, 18, '#6B4A3A', 4) + O(74, 65, 3.4, C.gold) + P('M48 28 l4 6 M60 24 v8 M72 28 l-4 6', 'none', ' stroke="#9AA3AB" stroke-width="2.4" stroke-linecap="round"') + L('M42 62 l8 8 M50 62 l-8 8', C.red, 3));
    case 'money': return spot('#FFF0C2', P('M38 92 Q28 92 30 78 Q34 58 50 52 L46 42 H74 L70 52 Q86 58 90 78 Q92 92 82 92Z', '#7BAF6A') + R(46, 40, 28, 6, '#5E9550', 3) + `<text x="60" y="82" font-family="Montserrat, sans-serif" font-size="22" font-weight="900" text-anchor="middle" fill="#F4FFE8">$</text>` + O(92, 80, 9, C.gold) + O(92, 80, 5, C.goldD) + O(26, 84, 7, C.gold) + spark(94, 36, 0.8, '#fff') + spark(28, 34, 0.6, '#fff'));
    case 'lottery': return spot('#FFE2A8', R(32, 40, 56, 36, '#FFFFFF', 4) + R(32, 40, 56, 10, '#E8505B', 4) + [42, 54, 66, 78].map((x, i) => O(x, 62, 5, ['#3BB4E5', '#3DC98C', '#F4C542', '#FF6B4A'][i]!)).join('') + spark(92, 30, 1, '#fff') + spark(24, 82, 0.7, '#fff') + spark(96, 86, 0.6, '#E8505B'));
    case 'prison': return spot('#CFD6DC', R(30, 30, 60, 60, '#8E979F', 6) + [40, 52, 64, 76].map((x) => R(x, 30, 5, 60, '#5A626B')).join('') + R(30, 52, 60, 5, '#5A626B'));
    case 'crime': return spot('#D9E2F2', R(30, 54, 60, 26, '#2C3E57', 8) + R(44, 42, 32, 14, '#2C3E57', 5) + R(46, 44, 12, 9, C.glass, 2) + R(62, 44, 12, 9, C.glass, 2) + R(40, 36, 18, 7, '#E8505B', 3) + R(62, 36, 18, 7, '#3B6FD8', 3) + R(30, 66, 60, 5, '#fff') + O(42, 82, 7, '#2B2F36') + O(78, 82, 7, '#2B2F36'));
    case 'court': return spot('#EDE4D6', P('M40 50 l20 -20 8 8 -20 20z', '#8E5A3C') + R(58, 52, 10, 30, '#6B4A3A', 2) + R(34, 82, 54, 10, '#8E5A3C', 3));
    case 'home': return spot('#D6ECFA', P('M60 28 L94 56 H86 V90 H34 V56 H26Z', '#FFF4E6') + P('M60 28 L94 56 H86 L60 34Z', '#EAD6BC') + P('M24 58 L60 26 L96 58 L90 62 L60 36 L30 62Z', C.roof) + door(54, 68, 12, 22, C.wood) + win(38, 62, 10, 10) + win(72, 62, 10, 10) + spark(96, 30, 0.7, '#FFD34E'));
    case 'move': return spot('#F2E3CC', R(26, 58, 34, 30, '#D9A06A', 2) + R(26, 58, 34, 6, '#C08550') + R(60, 50, 36, 38, '#E8B57E', 2) + R(60, 50, 36, 7, '#C99158') + L('M70 70 h16', '#8E5A3C', 2) + L('M36 74 h14', '#8E5A3C', 2));
    case 'travel': return spot('#CDEBFF', cloud(24, 84, 1.2) + R(36, 52, 48, 36, C.coral, 6) + R(36, 66, 48, 4, '#D9472A') + R(50, 42, 20, 12, 'none', 4, ' stroke="#D9472A" stroke-width="4"') + R(44, 58, 8, 8, '#fff', 2) + R(66, 74, 10, 8, C.gold, 2) + P('M86 30 l18 -6 2 3 -14 8 4 8 -3 1 -6 -6 -8 2 -1 -2z', '#fff'));
    case 'pet': return spot('#FFE7C2', R(36, 74, 48, 14, '#E8505B', 6) + E(60, 74, 24, 5, '#C2304A') + E(60, 72, 18, 3, '#B98A55') + P('M44 44c3-1 6 2 6 6s-3 7-6 7-5-3-5-7 2-6 5-6z M56 34c3 0 6 3 6 8s-3 8-6 8-6-3-6-8 3-8 6-8z M68 34c3 0 6 3 6 8s-3 8-6 8-6-3-6-8 3-8 6-8z M80 44c3 0 5 3 5 6 0 4-2 7-5 7s-6-3-6-7 3-6 6-6z', '#8E5A3C'));
    case 'fame': return spot('#2A2240', P('M32 0 L60 70 L88 0Z', '#FFE9A8', ' opacity=".28"') + P('M60 34 l8 16 18 3 -13 12 3 18 -16 -9 -16 9 3 -18 -13 -12 18 -3z', '#FFD34E') + spark(30, 84, 0.8, '#fff') + spark(92, 80, 0.6, '#fff') + spark(98, 36, 0.5, '#fff'));
    case 'election': return spot('#DDEBF7', R(40, 58, 40, 34, '#2C3E57') + R(40, 58, 40, 6, '#3B5174') + O(60, 74, 6, C.gold) + L('M54 58 l-4 -12 M66 58 l4 -12', '#3A3F47', 1.6) + R(22, 28, 2, 64, '#7A8A99') + R(24, 28, 20, 13, C.red) + R(24, 32, 20, 4, '#fff') + R(96, 28, 2, 64, '#7A8A99') + R(98, 28, 20, 13, C.sky2) + R(98, 32, 20, 4, '#fff'));
    case 'royal': return spot('#E3E9F7', E(60, 80, 34, 10, '#C2304A') + P('M28 80 Q60 66 92 80 Q60 92 28 80Z', '#D63A48') + P('M36 64 L42 36 L52 52 L60 30 L68 52 L78 36 L84 64Z', C.gold) + R(36, 62, 48, 8, C.goldD, 2) + O(60, 46, 4, C.red) + O(46, 56, 3, C.sky2) + O(74, 56, 3, C.sky2));
    case 'vampire': return spot('#2A2240', O(76, 40, 18, '#F7F1D0') + O(84, 34, 16, '#2A2240') + P('M30 70 q8 -10 14 -2 q4 -8 10 -6 q6 -2 10 6 q6 -8 14 2 q-8 2 -10 8 q-6 -4 -14 4 q-8 -8 -14 -4 q-2 -6 -10 -8z', '#151022') + O(52, 66, 1.4, C.red) + O(68, 66, 1.4, C.red));
    case 'party': return spot('#FFE3EE', [[40, 44, '#FF6B4A'], [60, 36, '#3BB4E5'], [80, 46, '#F4C542']].map(([x, y, c]) => E(x as number, y as number, 11, 14, c as string) + L(`M${x} ${(y as number) + 14} q-4 14 2 30`, '#9AA3AB', 1.2)).join('') + [[30, 80], [50, 90], [72, 84], [90, 92], [86, 70]].map(([x, y], i) => R(x!, y!, 5, 3, ['#FF6B4A', '#3DC98C', '#3BB4E5', '#F4C542', '#FF7EB6'][i]!, 1, ` transform="rotate(${i * 37} ${x} ${y})"`)).join(''));
    case 'birthday': return spot('#FFE3EE', R(34, 60, 52, 28, '#FFF4E6', 6) + P('M34 66 q6 6 13 0 t13 0 t13 0 t13 0 V60 H34Z', '#FF7EB6') + [46, 60, 74].map((x) => R(x - 2, 46, 4, 14, '#3BB4E5', 1) + P(`M${x} 38 q4 4 0 8 q-4 -4 0 -8z`, '#FFB13D')).join('') + spark(94, 30, 0.7, '#FFD34E'));
    case 'achievement': return spot('#FFF0C2', P('M42 30 H78 V44 Q78 64 60 66 Q42 64 42 44Z', C.gold) + P('M42 36 H30 Q30 52 44 54 M78 36 H90 Q90 52 76 54', 'none', ` stroke="${C.goldD}" stroke-width="4"`) + R(54, 66, 12, 10, C.goldD) + R(44, 76, 32, 10, '#8E5A3C', 3) + spark(92, 30, 0.8, '#fff') + spark(28, 28, 0.6, '#fff'));
    case 'school': return spot('#D6F2E4', R(36, 34, 48, 58, '#FFFFFF', 4) + L('M44 46 h32 M44 56 h32 M44 66 h24', '#C9CED3', 2.4) + `<text x="70" y="86" font-family="Montserrat, sans-serif" font-size="18" font-weight="900" text-anchor="middle" fill="#E8505B">A+</text>`);
    case 'storm': return spot('#C9D3DE', E(56, 50, 26, 16, '#8E9AA6') + E(74, 44, 18, 14, '#A3AEB9') + P('M60 62 l-8 14 h8 l-6 16 16 -20 h-8 l6 -10z', '#FFD34E') + L('M38 76 l-4 8 M48 80 l-4 8 M84 72 l-4 8', '#5BB8E0', 2.4));
    case 'health': return spot('#DDF1F3', R(44, 30, 32, 60, C.red, 8) + R(54, 40, 12, 40, '#fff', 2) + R(40, 54, 40, 12, C.red, 4) + R(46, 56, 28, 8, '#fff', 2));
    case 'social': return spot('#DCF5EC', O(46, 50, 12, '#F2C29C') + P('M26 92 Q28 66 46 64 Q64 66 66 92Z', C.sky2) + O(76, 48, 12, '#A16A44') + P('M56 92 Q58 64 76 62 Q94 64 96 92Z', C.coral) + P('M60 24 h24 a6 6 0 0 1 6 6 v8 a6 6 0 0 1 -6 6 h-14 l-6 6 v-6 a6 6 0 0 1 -4 -6 v-8 a6 6 0 0 1 6 -6z', '#fff'));
    case 'business': return spot('#D9F2EE', R(30, 46, 60, 42, '#FFF4E6', 3) + P('M30 46 h60 l-4 -12 h-52z', C.teal) + P('M30 46 l6 8 6 -8 6 8 6 -8 6 8 6 -8 6 8 6 -8 6 8z', '#fff') + R(54, 62, 12, 26, C.teal) + spark(94, 28, 0.7, '#FFD34E'));
    default: return spot('#D6ECFA', P('M60 30 l8 16 18 3 -13 12 3 18 -16 -9 -16 9 3 -18 -13 -12 18 -3z', '#FFD34E'));
  }
}

// ------------------------------------------------------------ items
export function itemArt(id: string, cat: string): string {
  const b = (inner: string, bg = '#EAF4F7') => spot(bg, inner);
  switch (cat) {
    case 'Electronics': return id === 'console' ? b(R(30, 52, 60, 22, '#3A3F47', 11) + O(46, 63, 6, '#2B2F36') + O(76, 60, 2.6, C.red) + O(82, 66, 2.6, C.sky2) + L('M43 63 h6 M46 60 v6', '#9AA3AB', 2)) : id === 'phone' ? b(R(44, 26, 32, 66, '#2B2F36', 8) + R(48, 32, 24, 52, '#5BB8E0', 3)) : id === 'camera' ? b(R(30, 44, 60, 36, '#3A3F47', 6) + O(60, 62, 13, '#2B2F36') + O(60, 62, 8, '#5B8DD6') + R(36, 38, 14, 8, '#3A3F47', 2)) : b(R(28, 40, 64, 38, '#3A3F47', 4) + R(32, 44, 56, 30, '#5BB8E0', 2) + R(22, 78, 76, 6, '#9AA3AB', 3));
    case 'Instruments': return id.includes('piano') ? b(R(28, 44, 64, 40, '#2B2F36', 6) + R(32, 60, 56, 14, '#fff') + [36, 44, 52, 64, 72, 80].map((x) => R(x, 60, 4, 8, '#2B2F36')).join('')) : id === 'drums' ? b(E(60, 70, 26, 14, C.red) + E(60, 62, 26, 8, '#F4F1EA') + L('M42 40 l12 18 M78 40 l-12 18', '#C88A5C', 3)) : b(E(56, 74, 18, 16, '#C88A5C') + E(56, 56, 13, 11, '#C88A5C') + O(56, 66, 5, '#5A4030') + R(54, 22, 5, 36, '#6B4A3A'));
    case 'Jewellery': return b(id === 'ring' ? O(60, 66, 18, 'none', ` stroke="${C.gold}" stroke-width="7"`) + P('M60 34 l9 9 -9 9 -9 -9z', '#BDE6F4') : P('M30 40 Q60 74 90 40', 'none', ` stroke="${C.gold}" stroke-width="3"`) + P('M60 62 l10 10 -10 14 -10 -14z', '#BDE6F4'), '#FFF4D6');
    case 'Watches': return b(R(50, 22, 20, 76, '#6B4A3A', 6) + O(60, 60, 20, id === 'watch1' ? '#C9CED3' : C.gold) + O(60, 60, 15, '#FFFFFF') + L('M60 60 V50 M60 60 l7 4', '#2B2F36', 2.4), '#FFF4D6');
    case 'Clothing': return b(P('M44 30 L36 36 L24 50 L34 60 L40 54 V92 H80 V54 L86 60 L96 50 L84 36 L76 30 Q60 40 44 30Z', id === 'suit' ? '#2C3E57' : C.rose) + (id === 'suit' ? P('M52 32 L60 52 L68 32', 'none', ' stroke="#fff" stroke-width="3"') : ''));
    case 'Furniture': return b(id === 'bed' ? R(26, 58, 68, 22, '#5B8DD6', 6) + R(26, 46, 20, 16, '#fff', 4) + R(26, 80, 6, 8, '#6B4A3A') + R(88, 80, 6, 8, '#6B4A3A') : R(26, 56, 68, 26, C.teal, 8) + R(30, 46, 60, 16, shade(C.teal, -0.15), 6) + R(28, 82, 6, 6, '#6B4A3A') + R(86, 82, 6, 6, '#6B4A3A'));
    case 'Art': return b(id === 'sculpture' ? P('M48 90 L52 60 Q46 40 60 30 Q74 40 68 60 L72 90Z', '#B08D57') + R(40, 90, 40, 6, '#8E7C6C') : R(28, 30, 64, 56, C.goldD, 3) + R(34, 36, 52, 44, '#BDE6F4') + P('M34 80 L52 56 L64 70 L74 60 L86 80Z', '#3DC98C') + O(72, 46, 5, '#FFD34E'), '#F2ECE4');
    case 'Collectibles': return b(id === 'wine' ? R(40, 40, 12, 48, '#5A2131', 4) + R(44, 26, 4, 16, '#5A2131') + R(58, 40, 12, 48, '#5A2131', 4) + R(62, 26, 4, 16, '#5A2131') + R(76, 40, 12, 48, '#5A2131', 4) + R(80, 26, 4, 16, '#5A2131') : id === 'coin' ? O(60, 60, 26, C.gold) + O(60, 60, 19, C.goldD) + `<text x="60" y="68" font-family="Montserrat, sans-serif" font-size="20" font-weight="900" text-anchor="middle" fill="${C.gold}">★</text>` : R(36, 30, 48, 60, id === 'comic' ? '#E8505B' : '#8E5A3C', 4) + R(42, 38, 36, 26, '#FFF4E6', 2), '#FFF4D6');
    case 'Hobby': return b(id === 'telescope' ? L('M34 72 L82 40', '#3A3F47', 10) + L('M60 58 L48 90 M60 58 L72 90', '#6B4A3A', 3) + O(88, 36, 4, '#BDE6F4') : id === 'gymkit' ? R(30, 56, 60, 8, '#9AA3AB', 3) + R(26, 44, 10, 32, '#3A3F47', 3) + R(84, 44, 10, 32, '#3A3F47', 3) : id === 'tent' ? P('M24 88 L60 32 L96 88Z', '#E07B24') + P('M60 32 L96 88 H60Z', '#C26415') + P('M52 88 L60 64 L68 88Z', '#3A3F47') : R(36, 30, 48, 60, '#F4F1EA', 2) + O(52, 50, 6, C.red) + O(66, 56, 6, C.sky2) + O(56, 68, 6, C.gold));
    default: return eventArt('money');
  }
}

// ------------------------------------------------------------ countries
const REGION: Record<string, string> = { us: 'na', ca: 'na', gb: 'eu', ie: 'eu', fr: 'eu', de: 'eu', nl: 'eu', se: 'nord', no: 'nord', es: 'med', it: 'med', pt: 'med', pl: 'eu', gr: 'med', tr: 'mena', mx: 'latam', br: 'latam', ar: 'latam', co: 'latam', jp: 'asia', kr: 'asia', cn: 'asia', sg: 'asia', in: 'asia', ph: 'sea', id: 'sea', vn: 'sea', eg: 'mena', ae: 'mena', ma: 'mena', ng: 'af', ke: 'af', za: 'af', au: 'oce', nz: 'oce' };
export function skylineArt(countryId: string): string {
  const reg = REGION[countryId] ?? 'eu';
  const sky = reg === 'mena' ? '#FFD9B0' : reg === 'nord' ? '#CFE6F5' : reg === 'asia' ? '#FFE0E6' : reg === 'af' ? '#FFE4B8' : C.sky;
  const ground = reg === 'mena' || reg === 'af' ? '#E9C98A' : reg === 'nord' ? '#EAF2F6' : C.grass;
  let s = '';
  if (reg === 'na') s = tower(20, 22, 56, '#8FB3CF', 2) + tower(44, 26, 72, '#7FA6C4', 2, 1) + tower(72, 18, 50, '#9CC0D9', 1) + tower(92, 24, 64, '#86ABC8', 2, 2) + tower(118, 20, 44, '#A6C7DD', 2) + R(54, 4, 6, 6, '#7FA6C4');
  else if (reg === 'eu') s = house(10, 26, 30, '#F2D7C0', '#C2453B', { floors: 2 }) + house(40, 24, 34, '#E6EFF2', '#4F5D75', { floors: 2 }) + R(70, 18, 16, 62, '#D8D2C9') + P('M68 19 L78 4 L88 19Z', '#5B6B82') + O(78, 30, 5, '#fff') + house(94, 26, 30, '#F6E3B4', '#C2453B', { floors: 2 }) + house(124, 26, 36, '#E8C7C0', '#7A5A4E', { floors: 2 });
  else if (reg === 'nord') s = house(12, 28, 30, '#C2453B', '#3A3F47', { floors: 2 }) + house(44, 28, 34, '#F4C542', '#3A3F47', { floors: 2 }) + house(76, 28, 30, '#3BB4E5', '#3A3F47', { floors: 2 }) + house(108, 28, 32, '#F4F1EA', '#3A3F47', { floors: 2 }) + pine(150, 80);
  else if (reg === 'med') s = house(14, 30, 28, '#FFF8EE', '#E07B4A', { floors: 2 }) + house(48, 26, 34, '#F7E3C8', '#E07B4A', { floors: 2 }) + R(78, 22, 14, 58, '#F4EDE2') + O(85, 22, 9, '#E07B4A') + house(98, 28, 28, '#FFFFFF', '#3BB4E5', { flat: true, floors: 2 }) + palm(140, 80, 0.9);
  else if (reg === 'mena') s = R(20, 44, 40, 36, '#F2DDB8') + O(40, 44, 14, '#E9C98A') + R(38, 22, 4, 10, C.gold) + R(66, 20, 8, 60, '#F2DDB8') + P('M66 20 l4 -10 4 10z', C.gold) + tower(84, 20, 66, '#BFD3E0', 2) + R(110, 50, 36, 30, '#F2DDB8') + palm(150, 80, 0.8) + palm(12, 80, 0.7);
  else if (reg === 'latam') s = house(8, 22, 26, '#FF7EB6', '#C2453B', { flat: true }) + house(32, 22, 30, '#F4C542', '#C2453B', { flat: true }) + house(56, 22, 24, '#3BB4E5', '#C2453B', { flat: true }) + R(82, 20, 18, 60, '#F4EDE2') + P('M80 21 L91 6 L102 21Z', '#E07B4A') + house(104, 22, 28, '#3DC98C', '#C2453B', { flat: true }) + palm(144, 80, 0.9);
  else if (reg === 'asia') s = tower(14, 22, 64, '#A3B8D9', 2, 1) + tower(38, 18, 48, '#B9CBE6', 1) + R(64, 46, 34, 34, '#C2453B') + P('M58 48 Q81 36 104 48 L98 50 Q81 42 64 50Z', '#2C3E57') + R(70, 30, 22, 16, '#C2453B') + P('M64 32 Q81 22 98 32 L94 34 Q81 28 68 34Z', '#2C3E57') + tower(108, 20, 70, '#93AAD0', 2, 2) + tower(132, 22, 52, '#B1C4E3', 2);
  else if (reg === 'sea') s = tower(20, 20, 54, '#9FC7C4', 2) + palm(54, 80) + R(66, 50, 40, 30, '#C88A5C') + P('M60 51 L86 32 L112 51Z', '#8E5A3C') + tower(116, 22, 62, '#8DBDB8', 2, 1) + palm(150, 80, 0.8);
  else if (reg === 'af') s = O(128, 24, 12, '#FFC14D') + tower(24, 22, 52, '#B8A58E', 2) + tower(50, 18, 38, '#CDBDA6', 1) + P('M76 80 Q90 56 110 54 Q96 64 92 80Z', '#6B8E3A') + L('M100 54 v-10 M92 48 h16', '#6B4A3A', 2) + E(100, 44, 14, 4, '#6B8E3A') + tower(118, 24, 58, '#A8987F', 2, 1);
  else s = R(20, 50, 120, 30, '#E9EEF2') + P('M34 56 Q44 30 56 56Z M54 56 Q66 22 80 56Z M78 56 Q90 34 100 56Z', '#FFFFFF') + tower(104, 18, 60, '#9DBFD8', 1) + P('M0 80 H160 V100 H0Z', '#5BB8E0');
  return frame(sky, ground, cloud(20, 18, 0.8) + cloud(120, 12, 0.7) + s);
}

export function flagSvg(id: string, w = 30): string {
  const h = Math.round(w * 2 / 3);
  const tri = (a: string, b: string, c: string, vert = true) => vert ? R(0, 0, 10, 20, a) + R(10, 0, 10, 20, b) + R(20, 0, 10, 20, c) : R(0, 0, 30, 6.67, a) + R(0, 6.67, 30, 6.67, b) + R(0, 13.33, 30, 6.67, c);
  const cross = (bg: string, c: string, edge?: string) => R(0, 0, 30, 20, bg) + (edge ? R(8, 0, 6, 20, edge) + R(0, 7, 30, 6, edge) : '') + R(9.5, 0, 3, 20, c) + R(0, 8.5, 30, 3, c);
  const star = (x: number, y: number, r: number, c: string) => { let d = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5; const rr = i % 2 ? r * 0.42 : r; d += `${i ? 'L' : 'M'}${f(x + Math.cos(a) * rr)} ${f(y + Math.sin(a) * rr)}`; } return P(d + 'Z', c); };
  const union = (sx = 1) => `<g transform="scale(${sx})">${R(0, 0, 15, 10, '#1F3F8F')}${L('M0 0 L15 10 M15 0 L0 10', '#fff', 2.4)}${L('M0 0 L15 10 M15 0 L0 10', '#C8102E', 0.9)}${R(6, 0, 3, 10, '#fff')}${R(0, 3.5, 15, 3, '#fff')}${R(6.8, 0, 1.4, 10, '#C8102E')}${R(0, 4.3, 15, 1.4, '#C8102E')}</g>`;
  const F: Record<string, string> = {
    us: [0, 1, 2, 3, 4, 5, 6].map((i) => R(0, i * 2.86, 30, 1.43, '#B22234') + R(0, i * 2.86 + 1.43, 30, 1.43, i === 6 ? '#B22234' : '#fff')).join('') + R(0, 0, 13, 10, '#3C3B6E') + [0, 1, 2].map((r) => [0, 1, 2, 3].map((c) => O(2 + c * 3, 2 + r * 3, 0.6, '#fff')).join('')).join(''),
    gb: R(0, 0, 30, 20, '#012169') + L('M0 0 L30 20 M30 0 L0 20', '#fff', 4) + L('M0 0 L30 20 M30 0 L0 20', '#C8102E', 1.4) + R(12, 0, 6, 20, '#fff') + R(0, 7, 30, 6, '#fff') + R(13, 0, 4, 20, '#C8102E') + R(0, 8, 30, 4, '#C8102E'),
    ca: R(0, 0, 30, 20, '#fff') + R(0, 0, 7.5, 20, '#D52B1E') + R(22.5, 0, 7.5, 20, '#D52B1E') + P('M15 4 l1.4 3 2-1-.6 3.6 2.4-1.4-.4 2 2 .2-2.6 2.4.4 1.4-3.6-.4v2.6h-.8v-2.6l-3.6.4.4-1.4-2.6-2.4 2-.2-.4-2 2.4 1.4-.6-3.6 2 1z', '#D52B1E'),
    au: R(0, 0, 30, 20, '#012169') + union() + star(7.5, 15, 2.4, '#fff') + star(23, 5, 1.2, '#fff') + star(19, 10, 1.2, '#fff') + star(26, 9, 1.2, '#fff') + star(23, 16, 1.2, '#fff'),
    nz: R(0, 0, 30, 20, '#012169') + union() + star(23, 5, 1.3, '#C8102E') + star(20, 10, 1.3, '#C8102E') + star(26, 9, 1.3, '#C8102E') + star(23, 16, 1.3, '#C8102E'),
    ie: tri('#169B62', '#fff', '#FF883E'), fr: tri('#0055A4', '#fff', '#EF4135'), it: tri('#009246', '#fff', '#CE2B37'),
    de: tri('#000', '#DD0000', '#FFCE00', false), nl: tri('#AE1C28', '#fff', '#21468B', false),
    se: cross('#006AA7', '#FECC00'), no: cross('#BA0C2F', '#00205B', '#fff'),
    es: R(0, 0, 30, 5, '#AA151B') + R(0, 5, 30, 10, '#F1BF00') + R(0, 15, 30, 5, '#AA151B') + R(6, 7, 4, 6, '#AA151B', 1),
    pt: R(0, 0, 12, 20, '#046A38') + R(12, 0, 18, 20, '#DA291C') + O(12, 10, 4, '#FFE900') + O(12, 10, 2.4, '#DA291C'),
    pl: R(0, 0, 30, 10, '#fff') + R(0, 10, 30, 10, '#DC143C'),
    gr: [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => R(0, i * 2.22, 30, 2.22, i % 2 ? '#fff' : '#0D5EAF')).join('') + R(0, 0, 11, 11.1, '#0D5EAF') + R(4.4, 0, 2.2, 11.1, '#fff') + R(0, 4.4, 11, 2.2, '#fff'),
    tr: R(0, 0, 30, 20, '#E30A17') + O(11, 10, 5, '#fff') + O(12.4, 10, 4, '#E30A17') + star(17.5, 10, 2.2, '#fff'),
    mx: tri('#006847', '#fff', '#CE1126') + O(15, 10, 2.6, '#8C6A3C'),
    br: R(0, 0, 30, 20, '#009C3B') + P('M15 2 L28 10 L15 18 L2 10Z', '#FFDF00') + O(15, 10, 5, '#002776') + L('M10.2 9 q5 -1.6 9.6 1.4', '#fff', 0.8),
    ar: R(0, 0, 30, 20, '#74ACDF') + R(0, 6.67, 30, 6.67, '#fff') + O(15, 10, 2, '#F6B40E'),
    co: R(0, 0, 30, 10, '#FCD116') + R(0, 10, 30, 5, '#003893') + R(0, 15, 30, 5, '#CE1126'),
    jp: R(0, 0, 30, 20, '#fff') + O(15, 10, 6, '#BC002D'),
    kr: R(0, 0, 30, 20, '#fff') + P('M10 10 a5 5 0 0 1 10 0z', '#CD2E3A') + P('M10 10 a5 5 0 0 0 10 0z', '#0047A0') + [[4, 4, 35], [26, 4, -35], [4, 16, -35], [26, 16, 35]].map(([x, y, a]) => `<g transform="rotate(${a} ${x} ${y})">${R(x! - 2.5, y! - 1.6, 5, 0.8, '#000')}${R(x! - 2.5, y! - 0.4, 5, 0.8, '#000')}${R(x! - 2.5, y! + 0.8, 5, 0.8, '#000')}</g>`).join(''),
    cn: R(0, 0, 30, 20, '#EE1C25') + star(5.5, 5.5, 3, '#FFFF00') + star(10.5, 2.5, 1, '#FFFF00') + star(12.5, 4.8, 1, '#FFFF00') + star(12.5, 7.8, 1, '#FFFF00') + star(10.5, 10, 1, '#FFFF00'),
    sg: R(0, 0, 30, 10, '#EF3340') + R(0, 10, 30, 10, '#fff') + O(6, 5, 3.4, '#fff') + O(7.4, 5, 3, '#EF3340') + [0, 1, 2, 3, 4].map((i) => star(10 + Math.cos(i * 1.256 - 1.57) * 2.2, 5 + Math.sin(i * 1.256 - 1.57) * 2.2, 0.7, '#fff')).join(''),
    in: tri('#FF9933', '#fff', '#138808', false) + O(15, 10, 2.4, 'none', ' stroke="#000080" stroke-width=".8"'),
    ph: R(0, 0, 30, 10, '#0038A8') + R(0, 10, 30, 10, '#CE1126') + P('M0 0 L17 10 L0 20Z', '#fff') + O(6, 10, 2.2, '#FCD116'),
    id: R(0, 0, 30, 10, '#CE1126') + R(0, 10, 30, 10, '#fff'),
    vn: R(0, 0, 30, 20, '#DA251D') + star(15, 10.4, 5, '#FFFF00'),
    eg: tri('#CE1126', '#fff', '#000', false) + O(15, 10, 1.8, '#C09300'),
    ae: R(0, 0, 30, 6.67, '#00732F') + R(0, 6.67, 30, 6.67, '#fff') + R(0, 13.33, 30, 6.67, '#000') + R(0, 0, 8, 20, '#FF0000'),
    ma: R(0, 0, 30, 20, '#C1272D') + star(15, 10.4, 4.6, 'none').replace('fill="none"', 'fill="none" stroke="#006233" stroke-width="1"'),
    ng: tri('#008751', '#fff', '#008751'),
    ke: R(0, 0, 30, 6, '#000') + R(0, 6, 30, 1, '#fff') + R(0, 7, 30, 6, '#BB0000') + R(0, 13, 30, 1, '#fff') + R(0, 14, 30, 6, '#006600') + E(15, 10, 2.6, 5, '#BB0000', ' stroke="#000" stroke-width=".6"'),
    za: R(0, 0, 30, 10, '#E03C31') + R(0, 10, 30, 10, '#001489') + P('M0 0 L12 10 L0 20Z', '#000') + P('M0 0 h3 L15 8 H30 V12 H15 L3 20 H0 L12 10Z', '#fff') + P('M0 2 L13 10 L0 18', 'none', ' stroke="#FFB81C" stroke-width="1"') + P('M2 0 L14.5 8.6 H30 V11.4 H14.5 L2 20 H0 L12.6 10Z', '#007A4D'),
  };
  const body = F[id] ?? R(0, 0, 30, 20, '#C9CED3');
  return `<svg viewBox="0 0 30 20" width="${w}" height="${h}" class="flag" role="img" aria-label="Flag"><g>${body}</g><rect width="30" height="20" fill="none" stroke="#000" stroke-opacity=".12"/></svg>`;
}

// ------------------------------------------------------------ medals & badges
export type Rarity = 'common' | 'rare' | 'epic' | 'legendary';
export const RARITY_COL: Record<Rarity, [string, string, string]> = {
  common: ['#D9925B', '#A9632F', '#F6C9A0'], rare: ['#BCC8D2', '#8796A3', '#EEF3F6'], epic: ['#F4C542', '#C99512', '#FFF0B8'], legendary: ['#7FE3F0', '#3FA9C9', '#E6FBFF'],
};
export function medalSvg(rarity: Rarity, glyph: string, size = 64, locked = false): string {
  const [base, dark, light] = locked ? ['#5D7378', '#455A5F', '#768C91'] : RARITY_COL[rarity];
  const rib = locked ? '#455A5F' : rarity === 'legendary' ? '#7C6CF0' : rarity === 'epic' ? '#E8505B' : rarity === 'rare' ? '#3BB4E5' : '#2BB3A3';
  const inner = glyph.replace('<svg ', '<svg x="38" y="40" width="44" height="44" ').replace('fill="currentColor"', `fill="${locked ? '#8FA3A8' : '#fff'}"`).replace('stroke="currentColor"', `stroke="${locked ? '#8FA3A8' : '#fff'}"`);
  const pts: string[] = [];
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2 - Math.PI / 2; const r = i % 2 ? 44 : 50; pts.push(`${f(60 + Math.cos(a) * r)} ${f(62 + Math.sin(a) * r)}`); }
  return `<svg viewBox="0 0 120 124" width="${size}" height="${Math.round(size * 124 / 120)}" aria-hidden="true">`
    + `<path d="M34 92 L24 120 L40 112 L48 122 L56 96Z M86 92 L96 120 L80 112 L72 122 L64 96Z" fill="${rib}"/><path d="M34 92 L24 120 L40 112Z M86 92 L96 120 L80 112Z" fill="#000" opacity=".15"/>`
    + (rarity === 'legendary' && !locked ? `<path d="M${pts.join(' L')}Z" fill="${dark}"/>` : `<circle cx="60" cy="62" r="48" fill="${dark}"/>`)
    + `<circle cx="60" cy="60" r="44" fill="${base}"/><circle cx="60" cy="60" r="35" fill="${dark}" opacity=".35"/><path d="M28 48 A34 34 0 0 1 84 30" fill="none" stroke="${light}" stroke-width="5" stroke-linecap="round" opacity=".8"/>`
    + inner + '</svg>';
}

export function logoSvg(h = 40): string {
  return `<svg viewBox="0 0 160 48" height="${h}" width="${Math.round(h * 160 / 48)}" role="img" aria-label="BL — The Life Simulator">`
    + `<g transform="rotate(-6 24 24)"><rect x="2" y="4" width="42" height="42" rx="13" fill="#B33A22"/><rect x="2" y="1" width="42" height="42" rx="13" fill="#FF6B4A"/><path d="M14 11h10.5c4.6 0 7.2 2.3 7.2 5.9 0 2.4-1.3 4.1-3.4 4.8 2.8.6 4.4 2.7 4.4 5.5 0 4-2.9 6.6-7.8 6.6H14z M19.4 15.4v5.4h4.4c1.8 0 2.8-1 2.8-2.7s-1-2.7-2.8-2.7z M19.4 25v5.8h5c2 0 3.1-1.1 3.1-2.9s-1.1-2.9-3.1-2.9z" fill="#fff"/></g>`
    + `<text x="50" y="27" font-family="Montserrat, sans-serif" font-weight="900" font-size="24" letter-spacing="-.5" fill="currentColor">BL</text><circle cx="86" cy="23" r="3.4" fill="#FFC53D"/>`
    + `<text x="50" y="41" font-family="Montserrat, sans-serif" font-weight="800" font-size="7.4" letter-spacing="1.6" fill="currentColor" opacity=".7">LIFE SIMULATOR</text></svg>`;
}

export function logoMark(size = 44): string {
  return `<svg viewBox="0 0 48 48" width="${size}" height="${size}" role="img" aria-label="BL"><g transform="rotate(-6 24 24)"><rect x="3" y="6" width="42" height="40" rx="13" fill="#B33A22"/><rect x="3" y="2" width="42" height="40" rx="13" fill="#FF6B4A"/><path d="M15 11h10.5c4.6 0 7.2 2.3 7.2 5.9 0 2.4-1.3 4.1-3.4 4.8 2.8.6 4.4 2.7 4.4 5.5 0 4-2.9 6.6-7.8 6.6H15z M20.4 15.4v5.4h4.4c1.8 0 2.8-1 2.8-2.7s-1-2.7-2.8-2.7z M20.4 25v5.8h5c2 0 3.1-1.1 3.1-2.9s-1.1-2.9-3.1-2.9z" fill="#fff"/></g></svg>`;
}
