// Empty containers for the v3 (Project Infinity) parts of the state.
import type { World, Cheats, Chrono } from './itypes.js';

export function emptyWorld(): World {
  return { items: {}, places: {}, rooms: {}, shops: {}, facts: [], pledges: [], talk: {}, incidents: [], auctions: {}, homeOf: {}, cityShops: {}, trades: [] };
}
export function emptyCheats(): Cheats {
  return { on: {}, favs: [], presets: [], undo: [], log: [] };
}
export function emptyChrono(): Chrono {
  return { snaps: [], branch: 1, branches: [{ id: 1, y: 0, label: 'Original timeline' }], seq: 0 };
}
