// A small, hand-drawn world map (equirectangular, rough coastlines) for travel.
import { COUNTRIES } from '../content/world.js';
import { countryCentre, cityLL } from '../content/geo.js';

const LAND: [number, number][][] = [
  // North America
  [[-168, 66], [-140, 70], [-95, 72], [-80, 63], [-64, 60], [-55, 52], [-66, 44], [-75, 35], [-81, 25], [-97, 26], [-105, 20], [-95, 16], [-85, 13], [-78, 8], [-86, 15], [-105, 22], [-115, 30], [-124, 40], [-125, 49], [-135, 58], [-150, 60], [-165, 62]],
  // Greenland
  [[-50, 60], [-20, 70], [-25, 82], [-60, 82], [-73, 77], [-55, 68]],
  // South America
  [[-78, 8], [-60, 10], [-50, 0], [-35, -6], [-40, -22], [-48, -28], [-58, -38], [-65, -55], [-72, -50], [-73, -40], [-71, -20], [-81, -5], [-78, 2]],
  // Europe
  [[-10, 36], [-9, 43], [-2, 44], [-5, 48], [3, 51], [8, 54], [10, 58], [5, 62], [15, 69], [28, 71], [40, 67], [40, 45], [30, 45], [26, 40], [23, 36], [15, 38], [12, 44], [8, 44], [3, 42], [-2, 37]],
  // Great Britain and Ireland
  [[-6, 50], [1, 51], [0, 54], [-2, 57], [-5, 59], [-6, 56], [-3, 54], [-5, 52]],
  [[-10, 52], [-6, 52], [-6, 55], [-8, 55], [-10, 54]],
  // Africa
  [[-17, 15], [-17, 21], [-10, 30], [-6, 36], [10, 37], [20, 32], [32, 31], [35, 28], [43, 12], [51, 12], [40, -2], [40, -15], [35, -25], [20, -35], [17, -30], [12, -17], [13, -5], [9, 4], [-8, 4]],
  [[44, -12], [50, -15], [47, -25], [44, -23]],
  // Asia
  [[26, 40], [40, 45], [40, 67], [60, 70], [80, 73], [110, 77], [140, 72], [170, 70], [180, 65], [160, 58], [140, 50], [135, 40], [122, 30], [120, 22], [108, 20], [105, 10], [100, 13], [98, 8], [100, 2], [104, 1], [95, 15], [92, 22], [80, 15], [77, 8], [72, 20], [67, 25], [57, 25], [56, 22], [52, 17], [43, 12], [35, 28], [35, 36], [30, 37]],
  // Japan, Korea's coast is part of Asia above
  [[130, 31], [132, 34], [135, 34], [140, 36], [141, 41], [145, 44], [141, 45], [139, 38], [133, 35]],
  // Indonesia & the Philippines
  [[95, 5], [105, -6], [115, -8], [125, -9], [140, -8], [141, -3], [131, -1], [120, 1], [117, 7], [109, 1], [100, -1]],
  [[120, 18], [122, 18], [126, 9], [125, 6], [122, 7], [120, 13]],
  // Australia and New Zealand
  [[114, -22], [122, -18], [130, -12], [137, -12], [142, -11], [146, -19], [153, -26], [151, -34], [146, -39], [140, -38], [135, -35], [129, -32], [116, -35], [114, -26]],
  [[172, -34], [178, -38], [174, -42], [170, -46], [167, -46], [172, -41]],
];

const W = 720, H = 360, TOP = 80, BOTTOM = -58;
export const proj = (lat: number, lon: number): [number, number] => [((lon + 180) / 360) * W, ((TOP - lat) / (TOP - BOTTOM)) * H];

export function worldMapSvg(opts: { home: [string, string]; visited: Set<string>; dest?: [string, string] }): string {
  const land = LAND.map((poly) => `<polygon points="${poly.map(([lon, lat]) => proj(lat, lon).map((v) => v.toFixed(1)).join(',')).join(' ')}"/>`).join('');
  const dots = COUNTRIES.map((c) => {
    const [x, y] = proj(...countryCentre(c.id));
    const v = opts.visited.has(c.id);
    return `<circle class="wm-dot${v ? ' v' : ''}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${v ? 4 : 3}"><title>${c.name}</title></circle>`;
  }).join('');
  const [hx, hy] = proj(...cityLL(opts.home[0], opts.home[1]));
  let route = '';
  if (opts.dest) {
    const [dx, dy] = proj(...cityLL(opts.dest[0], opts.dest[1]));
    const mx = (hx + dx) / 2, my = Math.min(hy, dy) - Math.min(80, Math.hypot(dx - hx, dy - hy) / 3);
    route = `<path class="wm-route" d="M${hx.toFixed(1)},${hy.toFixed(1)} Q${mx.toFixed(1)},${my.toFixed(1)} ${dx.toFixed(1)},${dy.toFixed(1)}"/><circle class="wm-dest" cx="${dx.toFixed(1)}" cy="${dy.toFixed(1)}" r="6"/>`;
  }
  return `<svg class="worldmap" viewBox="0 0 ${W} ${H}" role="img" aria-label="World map"><rect class="wm-sea" width="${W}" height="${H}" rx="18"/><g class="wm-land">${land}</g>${dots}${route}<circle class="wm-home" cx="${hx.toFixed(1)}" cy="${hy.toFixed(1)}" r="6"/></svg>`;
}
