// Persistence. Inside BL.exe saves go through the local launcher API into
// %APPDATA%\BL (atomic writes + rolling backups). In a plain browser the game
// falls back to localStorage so it still works.
import type { GameState } from '../engine/types.js';

export interface SaveMeta {
  slot: string;
  name: string;
  player: string;
  age: number;
  year: number;
  generation: number;
  savedAt: number;
  version: number;
  alive: boolean;
}
export interface SaveFile { meta: SaveMeta; state: GameState }

const params = new URLSearchParams(location.search);
const TOKEN = params.get('token');
const API = !!TOKEN && location.protocol.startsWith('http');

async function api(method: string, path: string, body?: unknown): Promise<Response> {
  return fetch(path, { method, headers: { 'X-BL-Token': TOKEN ?? '', 'Content-Type': 'application/json' }, ...(body !== undefined ? { body: JSON.stringify(body) } : {}) });
}

export const storage = {
  mode: API ? 'desktop' : 'browser',

  async list(): Promise<SaveMeta[]> {
    if (API) {
      const r = await api('GET', '/api/saves');
      if (!r.ok) throw new Error('Could not list saves');
      return (await r.json()) as SaveMeta[];
    }
    const out: SaveMeta[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i)!;
      if (k.startsWith('bl.meta.')) { try { out.push(JSON.parse(localStorage.getItem(k)!) as SaveMeta); } catch { /* skip corrupt */ } }
    }
    return out.sort((a, b) => b.savedAt - a.savedAt);
  },

  async load(slot: string): Promise<SaveFile | null> {
    if (API) {
      const r = await api('GET', '/api/saves/' + encodeURIComponent(slot));
      if (r.status === 404) return null;
      if (!r.ok) throw new Error('Could not load save (it may be corrupted). A backup will be tried.');
      return (await r.json()) as SaveFile;
    }
    const raw = localStorage.getItem('bl.save.' + slot) ?? localStorage.getItem('bl.save.' + slot + '.bak');
    return raw ? (JSON.parse(raw) as SaveFile) : null;
  },

  async save(file: SaveFile): Promise<void> {
    if (API) {
      const r = await api('PUT', '/api/saves/' + encodeURIComponent(file.meta.slot), file);
      if (!r.ok) throw new Error('Save failed: ' + (await r.text()));
      return;
    }
    const key = 'bl.save.' + file.meta.slot;
    const prev = localStorage.getItem(key);
    const data = JSON.stringify(file);
    try {
      localStorage.setItem(key, data);
      if (prev) localStorage.setItem(key + '.bak', prev);
      localStorage.setItem('bl.meta.' + file.meta.slot, JSON.stringify(file.meta));
    } catch {
      localStorage.removeItem(key + '.bak');
      localStorage.setItem(key, data);
      localStorage.setItem('bl.meta.' + file.meta.slot, JSON.stringify(file.meta));
    }
  },

  /** The Time Machine's snapshots live in their own file so ordinary saves stay small. */
  async saveTimeline(slot: string, chrono: unknown): Promise<void> {
    const body = JSON.stringify(chrono);
    if (API) {
      const r = await api('PUT', '/api/timeline/' + encodeURIComponent(slot), chrono);
      if (!r.ok) throw new Error('Time Machine save failed');
      return;
    }
    const c = chrono as { snaps: { kind: string }[] };
    for (let i = 0; i < 40; i++) {
      try { localStorage.setItem('bl.tm.' + slot, i ? JSON.stringify(c) : body); return; } catch {
        const idx = c.snaps.findIndex((x) => x.kind !== 'named');
        if (idx < 0) return;
        c.snaps.splice(idx, 1);
      }
    }
  },

  async loadTimeline(slot: string): Promise<unknown | null> {
    if (API) {
      const r = await api('GET', '/api/timeline/' + encodeURIComponent(slot));
      if (!r.ok) return null;
      return (await r.json()) as unknown;
    }
    const raw = localStorage.getItem('bl.tm.' + slot);
    return raw ? (JSON.parse(raw) as unknown) : null;
  },

  async remove(slot: string): Promise<void> {
    try { if (API) await api('DELETE', '/api/timeline/' + encodeURIComponent(slot)); else localStorage.removeItem('bl.tm.' + slot); } catch { /* best effort */ }
    if (API) { await api('DELETE', '/api/saves/' + encodeURIComponent(slot)); return; }
    for (const k of ['bl.save.' + slot, 'bl.save.' + slot + '.bak', 'bl.meta.' + slot]) localStorage.removeItem(k);
  },

  async getSettings<T>(): Promise<Partial<T>> {
    try {
      if (API) { const r = await api('GET', '/api/settings'); return r.ok ? ((await r.json()) as Partial<T>) : {}; }
      return JSON.parse(localStorage.getItem('bl.settings') ?? '{}') as Partial<T>;
    } catch { return {}; }
  },

  async setSettings<T>(v: T): Promise<void> {
    try {
      if (API) { await api('PUT', '/api/settings', v); return; }
      localStorage.setItem('bl.settings', JSON.stringify(v));
    } catch { /* ignore */ }
  },

  async listMods(): Promise<{ file: string; json?: unknown; error?: string }[]> {
    try {
      if (API) { const r = await api('GET', '/api/mods'); return r.ok ? ((await r.json()) as { file: string; json?: unknown; error?: string }[]) : []; }
      return JSON.parse(localStorage.getItem('bl.mods') ?? '[]') as { file: string; json?: unknown }[];
    } catch { return []; }
  },

  async installMod(name: string, json: unknown): Promise<void> {
    if (API) { const r = await api('PUT', '/api/mods/' + encodeURIComponent(name), json); if (!r.ok) throw new Error(await r.text()); return; }
    const list = JSON.parse(localStorage.getItem('bl.mods') ?? '[]') as { file: string; json?: unknown }[];
    const next = list.filter((x) => x.file !== name + '.json');
    next.push({ file: name + '.json', json });
    localStorage.setItem('bl.mods', JSON.stringify(next));
  },

  async removeMod(file: string): Promise<void> {
    if (API) { await api('DELETE', '/api/mods/' + encodeURIComponent(file.replace(/\.json$/i, ''))); return; }
    const list = JSON.parse(localStorage.getItem('bl.mods') ?? '[]') as { file: string }[];
    localStorage.setItem('bl.mods', JSON.stringify(list.filter((x) => x.file !== file)));
  },

  heartbeat(): void {
    if (!API) return;
    const beat = () => { void api('POST', '/api/heartbeat').catch(() => undefined); };
    beat();
    setInterval(beat, 4000);
  },

  async info(): Promise<{ dataDir?: string; version?: string }> {
    if (!API) return {};
    try { const r = await api('GET', '/api/info'); return r.ok ? ((await r.json()) as { dataDir?: string; version?: string }) : {}; } catch { return {}; }
  },
};

export function validateSave(x: unknown): x is SaveFile {
  if (!x || typeof x !== 'object') return false;
  const f = x as SaveFile;
  return !!f.meta && !!f.state && typeof f.state.year === 'number' && typeof f.state.playerId === 'string' && !!f.state.people && Array.isArray(f.state.rng) && f.state.rng.length === 4 && !!f.state.people[f.state.playerId];
}
