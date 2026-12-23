// Versioned save game. Every failure (no storage, quota, broken JSON, wild values) ends in a usable state, never in an exception.
import { ITEMS } from './data/items.js';
import { ENDERGY_UPGRADES, ENDERGY_REPEAT } from './data/endergy.js';
import { ENEMIES } from './enemyInfo.js';
import { PROGRESSION as P } from '../config/progression.js';

export const SAVE_KEY = 'battleworld.save', SAVE_VERSION = 1, ELEMENT_SLOTS = 8;
// MIGRATIONS[n] turns a version n object into version n+1.
export const MIGRATIONS = {};

export function defaultSave() {
  return { v: SAVE_VERSION, matter: 0, endergy: 0, gear: ['matrix_basic'],
    equipped: { matrix: 'matrix_basic', core: null, heart: null, element: Array(ELEMENT_SLOTS).fill(null) },
    endergyUp: {}, matterUp: { atk: 0, hp: 0, def: 0, lck: 0 }, bosses: [],
    records: { runs: 0, wins: 0, bestTier: 0, bestLevel: 0, kills: 0, time: 0 },
    options: { reduceFx: false, quality: 'high', volume: 0.6, muted: false } };
}

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const num = (v, max = Number.MAX_VALUE) => (Number.isFinite(v) && v > 0 ? Math.min(v, max) : 0);
const int = (v, max) => Math.floor(num(v, max));
const SLOT = new Map(ITEMS.map((i) => [i.id, i.slot]));

// Copies only known, valid fields into a fresh default save.
export function sanitize(raw) {
  const s = defaultSave();
  if (!isObj(raw)) return s;
  s.matter = num(raw.matter); s.endergy = num(raw.endergy);
  if (Array.isArray(raw.gear)) s.gear = [...new Set(['matrix_basic', ...raw.gear.filter((id) => SLOT.has(id))])];
  const wears = (id, slot) => (s.gear.includes(id) && SLOT.get(id) === slot ? id : null), eq = isObj(raw.equipped) ? raw.equipped : {};
  s.equipped.matrix = wears(eq.matrix, 'matrix') ?? 'matrix_basic';
  s.equipped.core = wears(eq.core, 'core'); s.equipped.heart = wears(eq.heart, 'heart');
  if (Array.isArray(eq.element)) {
    for (let i = 0; i < ELEMENT_SLOTS; i++) { const id = wears(eq.element[i], 'element'); if (id && !s.equipped.element.includes(id)) s.equipped.element[i] = id; }
  }
  if (isObj(raw.endergyUp)) {
    for (const u of ENDERGY_UPGRADES) { const l = int(raw.endergyUp[u.id], u.rows.length); if (l) s.endergyUp[u.id] = l; }
    for (const u of ENDERGY_REPEAT) { const l = int(raw.endergyUp[u.id], P.endergyRepeat.maxLevel); if (l) s.endergyUp[u.id] = l; }
  }
  if (isObj(raw.matterUp)) for (const k in s.matterUp) s.matterUp[k] = int(raw.matterUp[k], P.matterShop.maxLevel);
  if (Array.isArray(raw.bosses)) s.bosses = [...new Set(raw.bosses.filter((id) => ENEMIES.some((e) => e.id === id && e.role === 'boss')))];
  if (isObj(raw.records)) for (const k in s.records) s.records[k] = num(raw.records[k]);
  if (isObj(raw.options)) {
    const o = raw.options;
    s.options.reduceFx = o.reduceFx === true; s.options.muted = o.muted === true;
    if (['low', 'medium', 'high'].includes(o.quality)) s.options.quality = o.quality;
    if (Number.isFinite(o.volume)) s.options.volume = Math.max(0, Math.min(1, o.volume));
  }
  return s;
}

export function defaultStorage() {
  try { return globalThis.localStorage ?? null; } catch { return null; }   // the getter itself can throw
}

// -> { data, status: 'new' | 'ok' | 'migrated' | 'recovered' | 'unavailable' }
export function readSave(storage, migrations = MIGRATIONS, version = SAVE_VERSION) {
  if (!storage) return { data: defaultSave(), status: 'unavailable' };
  let text;
  try { text = storage.getItem(SAVE_KEY); } catch { return { data: defaultSave(), status: 'unavailable' }; }
  if (text === null || text === undefined) return { data: defaultSave(), status: 'new' };
  try {
    let raw = JSON.parse(text), migrated = false;
    if (!isObj(raw) || !Number.isInteger(raw.v) || raw.v > version) throw new Error('unknown save format');
    while (raw.v < version) {
      const from = raw.v;
      raw = migrations[from](raw);
      if (raw.v !== from + 1) throw new Error('migration did not raise the version');
      migrated = true;
    }
    return { data: sanitize(raw), status: migrated ? 'migrated' : 'ok' };
  } catch {
    try { storage.setItem(`${SAVE_KEY}.backup`, text); } catch { /* keeping a copy is best effort */ }
    return { data: defaultSave(), status: 'recovered' };
  }
}
export function writeSave(storage, data) {
  if (!storage) return false;
  try { storage.setItem(SAVE_KEY, JSON.stringify(data)); return true; } catch { return false; }
}
