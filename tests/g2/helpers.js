import { createMeta, initRun } from '../../src/progression/index.js';
import { typeIndex } from '../../src/progression/enemyInfo.js';
import { createBus } from '../../src/core/bus.js';
export { createRng } from '../../src/core/rng.js';

export function memoryStorage(init = {}) {
  const map = new Map(Object.entries(init));
  return { map, getItem: (k) => map.get(k) ?? null, setItem: (k, v) => { map.set(k, String(v)); } };
}
export function setup({ storage = null, attack = 'Projectile' } = {}) {
  const meta = createMeta({ storage }).load(), bus = createBus();
  const run = { phase: 'playing', tier: 1, path: null, kills: 0, totalKills: 0, time: 0, player: { x: 0, z: 0, hp: 100 }, boss: null,
    enemies: { n: 1, x: [5], z: [5], type: [typeIndex('enemy_neutrino')] } };
  initRun(run, meta, attack);
  return { meta, bus, run };
}
// Random source that returns the given values first and then a constant.
export function script(values, rest = 0.999) { let i = 0; return () => (i < values.length ? values[i++] : rest); }
export const near = (a, b, eps = 1e-9) => Math.abs(a - b) <= eps * Math.max(1, Math.abs(b));
