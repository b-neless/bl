// Counts real content straight from the game's data so advertised numbers can be verified.
// Usage: tsx scripts/content-audit.ts [--md]
import { COUNTRIES, NAME_POOLS } from '../src/content/world.js';
import { TRACKS, FAMILIES } from '../src/content/careers.js';
import { MAJORS, TRADE_PROGRAMMES, GRAD_SCHOOLS, CLUBS } from '../src/content/education.js';
import { TRAITS, CONDITIONS, HOMES, RENTALS, VEHICLES, ITEMS, PETS, SECURITIES } from '../src/content/catalog.js';
import { EVENTS } from '../src/content/events.js';
import { EVENTS2 } from '../src/content/events2.js';
import { EVENTS3 } from '../src/content/events3.js';
import { INDUSTRIES } from '../src/content/business.js';
import { GOALS, CLASSIC_CHALLENGES } from '../src/content/challenges.js';
import { ACHIEVEMENTS } from '../src/content/achievements.js';
import { ACTIVITIES } from '../src/engine/activities.js';
import { CRIMES } from '../src/engine/justice.js';
import { FAME, SPORTS, POLICIES } from '../src/engine/fame.js';
import { MODERN_ITEMS, MEDIEVAL_ITEMS } from '../src/content/items.js';
import { SHOP_TYPES } from '../src/engine/shops.js';
import { CHEATS, PRESETS } from '../src/engine/cheats.js';
import { CROPS, SPECIES, RECIPES, GOODS, TOWN_GOODS, MED_PLACES } from '../src/content/medieval.js';
import { TECH } from '../src/engine/tech.js';
import { writeFileSync } from 'node:fs';

const rows: [string, number, string][] = [
  ['Persistent item definitions (modern)', MODERN_ITEMS.length, 'real 2025–26 US reference prices, converted per country'],
  ['Persistent item definitions (medieval)', MEDIEVAL_ITEMS.length, 'pence, England c. 1340'],
  ['Shop types (each a business with owner, till and stock)', SHOP_TYPES.length, ''],
  ['Infinity Mode switches and actions', CHEATS.length, `${PRESETS.length} built-in presets`],
  ['Technologies in the era registry', Object.keys(TECH).length, ''],
  ['Medieval crops', CROPS.length, ''],
  ['Medieval livestock species', SPECIES.length, ''],
  ['Medieval recipes (cooking, brewing, dairy, textiles, crafts)', RECIPES.length, ''],
  ['Medieval market goods', Object.keys({ ...GOODS, ...TOWN_GOODS }).length, ''],
  ['Medieval places', MED_PLACES.length, ''],
  ['Countries', COUNTRIES.length, 'each with currency, tax bands, healthcare model, ages and cities'],
  ['Cities', COUNTRIES.reduce((a, c) => a + c.cities.length, 0), ''],
  ['Name pools / given names / surnames', Object.keys(NAME_POOLS).length, `${Object.values(NAME_POOLS).reduce((a, p) => a + p.m.length + p.f.length, 0)} given names, ${Object.values(NAME_POOLS).reduce((a, p) => a + p.last.length, 0)} surnames`],
  ['Career families', Object.keys(FAMILIES).length, ''],
  ['Career tracks', TRACKS.length, 'each with requirements, ladder, hours, stress and risk'],
  ['Distinct job titles (ladder positions)', TRACKS.reduce((a, t) => a + t.levels.length, 0), ''],
  ['Special careers (own gameplay)', Object.keys(FAME).length, `incl. royalty · ${SPORTS.length} sports, ${POLICIES.length} policies`],
  ['University majors', MAJORS.length, ''],
  ['Vocational / college programmes', TRADE_PROGRAMMES.length, ''],
  ['Graduate schools', GRAD_SCHOOLS.length, ''],
  ['School clubs', CLUBS.length, ''],
  ['Personality traits', TRAITS.length, ''],
  ['Health conditions', CONDITIONS.length, ''],
  ['Activities', ACTIVITIES.length, `${new Set(ACTIVITIES.map((a) => a.cat)).size} categories`],
  ['Crimes (abstract)', CRIMES.length, ''],
  ['Written events', EVENTS.length + EVENTS2.length + EVENTS3.length, `${[...EVENTS, ...EVENTS2, ...EVENTS3].reduce((a, e) => a + e.choices.length, 0)} choices`],
  ['Business industries', INDUSTRIES.length, 'including zoo, museum and casino'],
  ['Challenge goal types', GOALS.length, `${CLASSIC_CHALLENGES.length} classic challenges + endless daily/weekly`],
  ['Homes for sale', HOMES.length, ''],
  ['Rental types', RENTALS.length, ''],
  ['Vehicle models', VEHICLES.length, `${new Set(VEHICLES.map((v) => v.type)).size} vehicle types`],
  ['Shop items', ITEMS.length, ''],
  ['Pet species / breeds', PETS.length, `${PETS.reduce((a, p) => a + p.breeds.length, 0)} breeds`],
  ['Tradable securities', SECURITIES.length, 'all fictional'],
  ['Achievements', ACHIEVEMENTS.length, `${ACHIEVEMENTS.filter((a) => a.hidden).length} hidden`],
  ['Mini-games', 23, 'memory, exam, driving theory, timing, escape maze, interview, blackjack, penalty, rhythm, cooking, typing, negotiation, debate, language, pattern, trivia, whodunnit, photo, gardening, pairs, roulette, treasure, parking'],
];
if (process.argv.includes('--md')) {
  console.log('| Content | Count | Notes |\n|---|---:|---|');
  for (const [k, v, n] of rows) console.log(`| ${k} | ${v.toLocaleString()} | ${n} |`);
} else {
  for (const [k, v, n] of rows) console.log(`${k.padEnd(40)} ${String(v).padStart(6)}  ${n}`);
}
if (process.argv.includes('--json')) {
  const out = Object.fromEntries(rows.map(([k, v]) => [k, v]));
  writeFileSync('docs/content-counts.json', JSON.stringify({ version: process.env.npm_package_version ?? '', counts: out }, null, 1) + '\n');
  console.log('wrote docs/content-counts.json');
}
