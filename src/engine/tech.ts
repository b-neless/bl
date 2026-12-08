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
  fridge: { id: 'fridge', name: 'Household refrigerator', from: 1930, era: 'modern' },
  freezer: { id: 'freezer', name: 'Home freezer', from: 1955, era: 'modern' },
  washing_machine: { id: 'washing_machine', name: 'Electric washing machine', from: 1950, era: 'modern' },
  dishwasher: { id: 'dishwasher', name: 'Home dishwasher', from: 1960, era: 'modern' },
  tumble_dryer: { id: 'tumble_dryer', name: 'Tumble dryer', from: 1960, era: 'modern' },
  food_processor: { id: 'food_processor', name: 'Food processor', from: 1971, era: 'modern' },
  slow_cooker: { id: 'slow_cooker', name: 'Slow cooker', from: 1971, era: 'modern' },
  smoke_alarm: { id: 'smoke_alarm', name: 'Home smoke alarm', from: 1970, era: 'modern' },
  electric_toothbrush: { id: 'electric_toothbrush', name: 'Electric toothbrush', from: 1960, era: 'modern' },
  air_purifier: { id: 'air_purifier', name: 'Home air purifier', from: 1990, era: 'modern' },
  hair_straightener: { id: 'hair_straightener', name: 'Ceramic hair straighteners', from: 1990, era: 'modern' },
  robot_vacuum: { id: 'robot_vacuum', name: 'Robot vacuum', from: 2002, era: 'modern' },
  instant_camera: { id: 'instant_camera', name: 'Instant camera', from: 1948, era: 'modern' },
  record_player: { id: 'record_player', name: 'Electric record player', from: 1925, era: 'modern' },
  calculator: { id: 'calculator', name: 'Pocket scientific calculator', from: 1972, era: 'modern' },
  synthesizer: { id: 'synthesizer', name: 'Synthesizer', from: 1970, era: 'modern' },
  walkman: { id: 'walkman', name: 'Personal cassette player', from: 1979, to: 2010, era: 'modern' },
  vcr: { id: 'vcr', name: 'Home video recorder', from: 1977, to: 2008, era: 'modern' },
  handheld_console: { id: 'handheld_console', name: 'Handheld games console', from: 1989, era: 'modern' },
  graphics_tablet: { id: 'graphics_tablet', name: 'Graphics tablet', from: 1990, era: 'modern' },
  gaming_pc: { id: 'gaming_pc', name: 'Gaming PC', from: 1995, era: 'modern' },
  dvd: { id: 'dvd', name: 'DVD player', from: 1997, era: 'modern' },
  wifi: { id: 'wifi', name: 'Home Wi-Fi', from: 1999, era: 'modern' },
  mp3: { id: 'mp3', name: 'MP3 player', from: 2001, to: 2015, era: 'modern' },
  satnav: { id: 'satnav', name: 'Sat nav', from: 2004, era: 'modern' },
  action_cam: { id: 'action_cam', name: 'Action camera', from: 2004, era: 'modern' },
  bluray: { id: 'bluray', name: 'Blu-ray player', from: 2006, era: 'modern' },
  soundbar: { id: 'soundbar', name: 'Soundbar', from: 2008, era: 'modern' },
  printer_3d: { id: 'printer_3d', name: 'Home 3D printer', from: 2010, era: 'modern' },
  ebike: { id: 'ebike', name: 'Electric bike', from: 2010, era: 'modern' },
  fitness_tracker: { id: 'fitness_tracker', name: 'Fitness tracker', from: 2012, era: 'modern' },
  smart_speaker: { id: 'smart_speaker', name: 'Smart speaker', from: 2014, era: 'modern' },
  smart_camera: { id: 'smart_camera', name: 'Wi-Fi security camera', from: 2014, era: 'modern' },
  earbuds: { id: 'earbuds', name: 'True-wireless earbuds', from: 2016, era: 'modern' },
  e_scooter: { id: 'e_scooter', name: 'Electric scooter', from: 2017, era: 'modern' },
  dj_controller: { id: 'dj_controller', name: 'DJ controller', from: 2005, era: 'modern' },
  energy_drink: { id: 'energy_drink', name: 'Energy drinks', from: 1987, era: 'modern' },
  nicotine_patch: { id: 'nicotine_patch', name: 'Nicotine patches', from: 1992, era: 'modern' },
  puzzle_cube: { id: 'puzzle_cube', name: 'Puzzle cube', from: 1980, era: 'modern' },
  bean_toys: { id: 'bean_toys', name: 'Collectable bean toys', from: 1993, era: 'modern' },
  retro_gaming: { id: 'retro_gaming', name: 'Retro-gaming collecting', from: 2000, era: 'modern' },
  sneaker_culture: { id: 'sneaker_culture', name: 'Collectable trainers', from: 1985, era: 'modern' },
  takeaway_sushi: { id: 'takeaway_sushi', name: 'Supermarket sushi', from: 1990, era: 'modern' },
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
  fridge_freezer: 'fridge', chest_freezer: 'freezer', washing_machine: 'washing_machine', dishwasher: 'dishwasher', tumble_dryer: 'tumble_dryer',
  food_processor: 'food_processor', slow_cooker: 'slow_cooker', smoke_alarm: 'smoke_alarm', electric_toothbrush: 'electric_toothbrush', air_purifier: 'air_purifier',
  hair_straighteners: 'hair_straightener', robot_vacuum: 'robot_vacuum', instant_camera: 'instant_camera', record_player: 'record_player', calculator: 'calculator',
  synthesizer: 'synthesizer', walkman: 'walkman', vcr: 'vcr', handheld_console: 'handheld_console', graphics_tablet: 'graphics_tablet', gaming_pc: 'gaming_pc',
  dvd_player: 'dvd', router: 'wifi', mp3_player: 'mp3', satnav: 'satnav', action_cam: 'action_cam', bluray_player: 'bluray', soundbar: 'soundbar',
  printer_3d: 'printer_3d', ebike: 'ebike', fitness_tracker: 'fitness_tracker', smart_speaker: 'smart_speaker', security_camera: 'smart_camera', earbuds: 'earbuds',
  e_scooter: 'e_scooter', dj_decks: 'dj_controller', energy_drink: 'energy_drink', nicotine_patches: 'nicotine_patch', puzzle_cube: 'puzzle_cube', bean_toy: 'bean_toys',
  retro_console: 'retro_gaming', retro_cartridge: 'retro_gaming', limited_trainers: 'sneaker_culture', sushi_pack: 'takeaway_sushi',
  monitor: 'home_computer', mech_keyboard: 'home_computer', gaming_mouse: 'home_computer', webcam: 'internet', external_drive: 'home_computer', power_bank: 'smartphone',
  radio_set: 'radio', projector: 'dvd', toaster: 'electricity', blender: 'electricity', rice_cooker: 'electricity', stand_mixer: 'electricity', steam_iron: 'electricity',
  fan: 'electricity', heater: 'electricity', dehumidifier: 'electricity', hairdryer: 'electricity', electric_shaver: 'electricity', baby_monitor: 'electricity',
  guitar_amp: 'electricity', sander: 'electricity', jigsaw_tool: 'electricity', pressure_washer: 'electricity', chainsaw: 'electricity', soldering_iron: 'electricity',
  multimeter: 'electricity', fairy_lights: 'electricity', aquarium: 'electricity', exercise_bike: 'electricity', rowing_machine: 'electricity', rc_car: 'electricity',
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
