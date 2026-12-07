// Central technology & era availability registry. Every system asks this
// module before something appears in the world: shops, loot, spawning
// (including Infinity Mode in historical games), conversations and the phone.
import type { GameState } from './types.js';
import type { ItemDef } from './itypes.js';

export interface TechDef { id: string; name: string; from: number; to?: number; era: 'modern' | 'medieval' | 'any' }

export const TECH: Record<string, TechDef> = {
  // everyday modern technology (first widely available to households)
  electricity: { id: 'electricity', name: 'Mains electricity', from: 1890, era: 'modern' },
  radio: { id: 'radio', name: 'Broadcast radio', from: 1920, era: 'modern' },
  television: { id: 'television', name: 'Television', from: 1936, era: 'modern' },
  colour_tv: { id: 'colour_tv', name: 'Colour flat-screen television', from: 2004, era: 'modern' },
  microwave: { id: 'microwave', name: 'Microwave oven', from: 1967, era: 'modern' },
  home_computer: { id: 'home_computer', name: 'Home computer', from: 1977, era: 'modern' },
  console: { id: 'console', name: 'Games console', from: 1977, era: 'modern' },
  mobile_phone: { id: 'mobile_phone', name: 'Mobile phone', from: 1985, era: 'modern' },
  laptop: { id: 'laptop', name: 'Laptop computer', from: 1990, era: 'modern' },
  internet: { id: 'internet', name: 'World Wide Web', from: 1993, era: 'modern' },
  digital_camera: { id: 'digital_camera', name: 'Digital camera', from: 1995, era: 'modern' },
  social_media: { id: 'social_media', name: 'Social media', from: 2004, era: 'modern' },
  online_video: { id: 'online_video', name: 'Online video sharing', from: 2005, era: 'modern' },
  smartphone: { id: 'smartphone', name: 'Smartphone', from: 2007, era: 'modern' },
  dating_app: { id: 'dating_app', name: 'Dating apps', from: 2012, era: 'modern' },
  e_reader: { id: 'e_reader', name: 'E-reader', from: 2007, era: 'modern' },
  app_store: { id: 'app_store', name: 'App stores', from: 2008, era: 'modern' },
  tablet: { id: 'tablet', name: 'Tablet computer', from: 2010, era: 'modern' },
  dating_apps: { id: 'dating_apps', name: 'Dating apps', from: 2012, era: 'modern' },
  drone: { id: 'drone', name: 'Consumer camera drone', from: 2013, era: 'modern' },
  smartwatch: { id: 'smartwatch', name: 'Smartwatch', from: 2015, era: 'modern' },
  vr: { id: 'vr', name: 'Virtual-reality headset', from: 2016, era: 'modern' },
  air_fryer: { id: 'air_fryer', name: 'Air fryer', from: 2010, era: 'modern' },
  noise_cancel: { id: 'noise_cancel', name: 'Wireless noise-cancelling headphones', from: 2008, era: 'modern' },
  bluetooth: { id: 'bluetooth', name: 'Bluetooth speaker', from: 2005, era: 'modern' },
  quartz_watch: { id: 'quartz_watch', name: 'Quartz watch', from: 1970, era: 'modern' },
  // medieval-era technology (England)
  gold_noble: { id: 'gold_noble', name: 'Gold noble coin', from: 1344, era: 'medieval' },
  groat: { id: 'groat', name: 'Silver groat (4d)', from: 1351, era: 'medieval' },
  windmill: { id: 'windmill', name: 'Post windmill', from: 1180, era: 'medieval' },
};

/** Which technology an item needs; items not listed need nothing special. */
export const ITEM_TECH: Record<string, string> = {
  phone_basic: 'smartphone', phone_mid: 'smartphone', phone_flagship: 'smartphone',
  laptop_basic: 'laptop', laptop_pro: 'laptop', tablet: 'tablet', desktop_pc: 'home_computer',
  console: 'console', video_game: 'console', tv_55: 'colour_tv', tv_85: 'colour_tv',
  headphones: 'noise_cancel', smartwatch: 'smartwatch', camera: 'digital_camera', drone: 'drone',
  microphone: 'home_computer', ring_light: 'social_media', speaker: 'bluetooth', e_reader: 'e_reader',
  printer: 'home_computer', vr_headset: 'vr', microwave: 'microwave', air_fryer: 'air_fryer',
  coding_book: 'home_computer', watch_basic: 'quartz_watch', kettle: 'electricity', vacuum: 'electricity',
  coffee_machine: 'electricity', keyboard_instr: 'electricity', electric_guitar: 'electricity', treadmill: 'electricity',
  hot_tub: 'electricity', sewing_machine: 'electricity', drill: 'electricity', broken_tv: 'television', cd_box: 'home_computer',
  m_noble: 'gold_noble',
};

export function techAvailable(s: GameState, techId: string): boolean {
  const t = TECH[techId];
  if (!t) return false;
  if (t.era !== 'any' && t.era !== s.era) return false;
  return s.year >= t.from && (t.to === undefined || s.year <= t.to);
}

/** Can an item of this definition exist in this world right now? */
export function itemAllowed(s: GameState, d: ItemDef): string | undefined {
  if (d.era !== s.era) return `${d.name} does not exist in this period.`;
  const t = ITEM_TECH[d.id];
  if (t && !techAvailable(s, t)) return `${d.name} has not been invented yet (${TECH[t]!.name}, ${TECH[t]!.from}).`;
  return undefined;
}

/** Features of the modern game that need a technology (phone apps, social media…). */
export function featureLock(s: GameState, techId: string): string | undefined {
  if (techAvailable(s, techId)) return undefined;
  const t = TECH[techId];
  if (!t) return 'Not available.';
  if (s.era !== t.era && t.era !== 'any') return `${t.name} does not exist in ${s.era === 'medieval' ? 'the fourteenth century' : s.era === 'roman' ? 'the Roman world' : 'this world'}.`;
  return `${t.name} will not exist until about ${t.from}.`;
}
