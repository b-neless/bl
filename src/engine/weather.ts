// Weather and seasons. Every country has a climate; every day has weather
// (worked out from the world seed, so looking at it never changes the game),
// and every year can bring a heatwave, a storm, a flood or a cold snap that
// actually affects your health, your home and your belongings.
import { clamp } from './rng.js';
import type { GameState, Person } from './types.js';
import { R, ageOf, log, stat, ext, pay, price, money } from './core.js';
import { ownedBy } from './items.js';
import { itemDef } from '../content/items.js';
import { track } from '../content/careers.js';

type Kind = 'oceanic' | 'continental' | 'subarctic' | 'mediterranean' | 'arid' | 'tropical' | 'subtropical';
interface Climate { kind: Kind; south: boolean; summer: number; winter: number; rain: number }
const C = (kind: Kind, summer: number, winter: number, rain: number, south = false): Climate => ({ kind, south, summer, winter, rain });
const CLIMATES: Record<string, Climate> = {
  us: C('continental', 30, 4, 0.3), gb: C('oceanic', 21, 8, 0.45), ca: C('subarctic', 25, -6, 0.33), au: C('subtropical', 29, 17, 0.22, true), nz: C('oceanic', 22, 12, 0.42, true),
  ie: C('oceanic', 19, 8, 0.5), fr: C('oceanic', 25, 7, 0.35), de: C('continental', 24, 3, 0.35), nl: C('oceanic', 22, 6, 0.45), se: C('subarctic', 22, -2, 0.33), no: C('subarctic', 20, -2, 0.4),
  es: C('mediterranean', 32, 13, 0.18), it: C('mediterranean', 31, 11, 0.22), pt: C('mediterranean', 28, 14, 0.25), pl: C('continental', 24, 0, 0.33), gr: C('mediterranean', 32, 13, 0.15),
  tr: C('mediterranean', 30, 9, 0.2), mx: C('subtropical', 27, 21, 0.25), br: C('tropical', 30, 25, 0.4, true), ar: C('subtropical', 30, 15, 0.27, true), co: C('tropical', 20, 19, 0.45),
  jp: C('subtropical', 30, 10, 0.35), kr: C('continental', 29, 2, 0.3), cn: C('continental', 31, 3, 0.28), sg: C('tropical', 31, 30, 0.45), in: C('tropical', 34, 24, 0.3),
  ph: C('tropical', 32, 29, 0.42), id: C('tropical', 31, 30, 0.45, true), vn: C('tropical', 33, 24, 0.38), eg: C('arid', 35, 20, 0.02), ae: C('arid', 41, 24, 0.02), ma: C('mediterranean', 28, 17, 0.15),
  ng: C('tropical', 32, 30, 0.35), ke: C('tropical', 25, 24, 0.3, true), za: C('subtropical', 27, 18, 0.2, true),
};
export function climateOf(countryId: string): Climate { return CLIMATES[countryId] ?? C('oceanic', 22, 6, 0.35); }

export type Season = 'Spring' | 'Summer' | 'Autumn' | 'Winter' | 'Dry season' | 'Wet season';
export function seasonOf(countryId: string, doy: number): Season {
  const cl = climateOf(countryId);
  const d = ((cl.south ? doy + 182 : doy) - 1 + 365) % 365 + 1;
  if (cl.kind === 'tropical') return d >= 121 && d <= 300 ? 'Wet season' : 'Dry season';
  return d < 80 || d >= 355 ? 'Winter' : d < 172 ? 'Spring' : d < 266 ? 'Summer' : 'Autumn';
}

export type Sky = 'sunny' | 'cloudy' | 'rain' | 'storm' | 'snow' | 'fog' | 'heatwave';
export interface Weather { sky: Sky; temp: number; season: Season; label: string; emoji: string }
const SKY: Record<Sky, [string, string]> = {
  sunny: ['Sunny', '☀️'], cloudy: ['Cloudy', '☁️'], rain: ['Rain', '🌧️'], storm: ['Storm', '⛈️'], snow: ['Snow', '❄️'], fog: ['Fog', '🌫️'], heatwave: ['Heatwave', '🔥'],
};

/** A small hash-based generator, so the weather never touches the game's random sequence. */
function hashRng(...parts: (string | number)[]): () => number {
  let h = 2166136261;
  for (const ch of parts.join('|')) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  let a = h >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export function weatherOn(s: GameState, countryId: string, year: number, doy: number): Weather {
  const cl = climateOf(countryId);
  const r = hashRng(s.seed, countryId, year, doy);
  const d = ((cl.south ? doy + 182 : doy) - 1 + 365) % 365;
  const warm = (1 - Math.cos(((d - 15) / 365) * 2 * Math.PI)) / 2; // 0 mid-winter … 1 mid-summer
  const temp = Math.round(cl.winter + (cl.summer - cl.winter) * warm + (r() - 0.5) * 10);
  const season = seasonOf(countryId, doy);
  let rain = cl.rain;
  if (cl.kind === 'mediterranean') rain *= warm > 0.7 ? 0.25 : 1.4;
  if (cl.kind === 'tropical') rain *= season === 'Wet season' ? 1.6 : 0.4;
  let sky: Sky;
  const x = r();
  if (temp >= cl.summer + 5) sky = 'heatwave';
  else if (x < rain) sky = temp <= 1 ? 'snow' : r() < (cl.kind === 'tropical' ? 0.14 : 0.06) ? 'storm' : 'rain';
  else if (cl.kind === 'oceanic' && warm < 0.4 && r() < 0.12) sky = 'fog';
  else sky = r() < 0.45 ? 'sunny' : 'cloudy';
  const [label, emoji] = SKY[sky];
  return { sky, temp, season, label, emoji };
}

export function todayWeather(s: GameState, p: Person): Weather { return weatherOn(s, p.country, s.year, s.doy ?? 1); }

// ------------------------------------------------------------ the year's notable weather
type Notable = 'heatwave' | 'storm' | 'flood' | 'coldsnap' | 'drought';
const NOTABLE_CHANCE: Record<Kind, Partial<Record<Notable, number>>> = {
  oceanic: { storm: 0.18, flood: 0.06, heatwave: 0.08, coldsnap: 0.06 },
  continental: { heatwave: 0.14, coldsnap: 0.16, storm: 0.08, flood: 0.05 },
  subarctic: { coldsnap: 0.2, storm: 0.08 },
  mediterranean: { heatwave: 0.24, drought: 0.1, storm: 0.05, flood: 0.04 },
  arid: { heatwave: 0.3, drought: 0.12, storm: 0.04 },
  tropical: { storm: 0.18, flood: 0.14, heatwave: 0.08 },
  subtropical: { heatwave: 0.18, storm: 0.1, flood: 0.07, drought: 0.06 },
};

function homeItems(s: GameState, p: Person) {
  return ownedBy(s, p.id).filter((it) => !it.loc.startsWith('p:') && !it.loc.startsWith('b:') && it.cond > 0);
}

export function weatherYearTick(s: GameState, p: Person): void {
  if (s.era !== 'modern' || !p.alive || p.home.kind === 'prison') return;
  const rng = R(s);
  const cl = climateOf(p.country);
  const age = ageOf(s, p);
  const outdoorJob = p.job ? ['trades', 'outdoors', 'transport', 'safety', 'military'].includes(track(p.job.trackId).family) : false;
  const owns = p.home.kind === 'owned';
  for (const [kind, chance] of Object.entries(NOTABLE_CHANCE[cl.kind]) as [Notable, number][]) {
    if (!rng.chance(chance)) continue;
    switch (kind) {
      case 'heatwave': {
        const vulnerable = age >= 75 || age <= 2;
        if (vulnerable) stat(p, 'health', -rng.int(4, 12));
        if (outdoorJob) { ext(p, 'stress', 5); stat(p, 'health', -2); }
        if (p.home.kind !== 'parents' && age >= 18) pay(s, p, -price(s, p.country, rng.int(40, 180)), 'Bills', 'Fans and air-con in the heatwave');
        log(s, vulnerable ? 'A brutal heatwave hit. At my age it was genuinely dangerous — I barely left the house.' : outdoorJob ? 'A heatwave made work outside almost unbearable.' : 'A long heatwave: beaches packed, nights too hot to sleep.', vulnerable ? 'bad' : 'neutral');
        break;
      }
      case 'storm': {
        let note = '';
        if (owns && rng.chance(0.45)) {
          const cost = price(s, p.country, rng.int(800, 9000));
          pay(s, p, -cost, 'Property', 'Storm damage repairs');
          note = ` It tore tiles off my roof — repairs cost ${money(s, cost)}.`;
        }
        log(s, `A violent storm swept through ${p.city}.${note}`, note ? 'bad' : 'neutral');
        break;
      }
      case 'flood': {
        if (!rng.chance(0.35)) { log(s, `Floods hit parts of ${p.city}. My street was spared.`, 'neutral'); break; }
        let ruined = 0;
        for (const it of homeItems(s, p)) {
          const def = itemDef(it.def);
          if (['electronics', 'furniture', 'book', 'clothing', 'shoes', 'document', 'art'].includes(def.cat) && rng.chance(0.4)) { it.cond = Math.max(0, it.cond - rng.int(35, 100)); ruined++; }
        }
        if (owns) { const cost = price(s, p.country, rng.int(4000, 30000)); pay(s, p, -cost, 'Property', 'Flood damage'); log(s, `Flood water poured into my home. ${ruined} of my things were ruined and repairs cost ${money(s, cost)}.`, 'bad'); }
        else log(s, `Flood water got into my place. ${ruined ? `${ruined} of my things were ruined.` : 'I saved most of my things.'}`, 'bad');
        stat(p, 'happiness', -8); ext(p, 'stress', 10);
        break;
      }
      case 'coldsnap': {
        if (age >= 75) stat(p, 'health', -rng.int(3, 9));
        if (p.home.kind !== 'parents' && age >= 18) pay(s, p, -price(s, p.country, rng.int(80, 400)), 'Bills', 'Heating during the cold snap');
        if (p.job && outdoorJob) p.job.perf = Math.round(clamp(p.job.perf - 3));
        log(s, `A bitter cold snap froze ${p.city} for weeks. ${p.home.kind === 'parents' ? 'The heating never went off.' : 'My heating bill was eye-watering.'}`, 'neutral');
        break;
      }
      case 'drought': {
        if (p.job && ['outdoors'].includes(track(p.job.trackId).family)) { p.job.perf = Math.round(clamp(p.job.perf - 8)); ext(p, 'stress', 8); log(s, 'A drought withered everything. A terrible year for anyone working the land.', 'bad'); }
        else log(s, 'A drought: hosepipe bans and brown lawns all summer.', 'neutral');
        break;
      }
    }
    break; // at most one notable weather event a year
  }
}
