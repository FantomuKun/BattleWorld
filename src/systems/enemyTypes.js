// Static enemy table, indexed like src/data/enemies.json (same index as run.enemies.type).
import ENEMIES from '../data/enemies.json' with { type: 'json' };
import ASSETS from '../data/assets.json' with { type: 'json' };
import { GAME } from '../config/game.js';

const size = Object.fromEntries(ASSETS.map((a) => [a.id, a.size_m]));
const topLevel = {};
for (const e of ENEMIES) {
  const k = `${e.tier}/${e.path}`;
  topLevel[k] = Math.max(topLevel[k] ?? 0, e.level ?? 0);
}

export const TYPES = ENEMIES.map((e, index) => ({
  index,
  id: e.id,
  name: e.name,
  tier: e.tier,
  path: e.path,
  role: e.role,
  boss: e.role === 'boss',
  level: e.level ?? topLevel[`${e.tier}/${e.path}`],       // boss: highest level of its tier [V]
  hp: e.hp,
  dmg: e.dmg,
  radius: (size[e.id] ?? 0.6) / 2,
  speed: GAME.roles[e.role].speed,
  knock: GAME.roles[e.role].knock,
}));

export const MAX_RADIUS = Math.max(...TYPES.filter((t) => !t.boss).map((t) => t.radius));

const byTier = new Map();
const key = (tier, path) => `${tier}/${path ?? ''}`;
for (const t of TYPES) {
  for (const p of t.path ? [t.path] : ['', 'sea', 'land']) {
    const k = key(t.tier, p);
    if (!byTier.has(k)) byTier.set(k, { normal: [], weights: [], total: 0, boss: null, summon: null });
    const s = byTier.get(k);
    if (t.boss) s.boss = t;
    else {
      const w = GAME.tiers.roleWeight[t.role];
      s.normal.push(t); s.weights.push(w); s.total += w;
      const better = !s.summon || (t.role === 'swarm') > (s.summon.role === 'swarm')
        || (t.role === s.summon.role && t.hp < s.summon.hp);
      if (better) s.summon = t;                             // weakest swarm type, or the first fast type
    }
  }
}

// Prebuilt lookup so that the step never builds a string: [tier][pathIndex]
const PATHS = ['', 'sea', 'land'];
const table = [];
for (let t = 0; t <= GAME.lastTier; t++) table.push(PATHS.map((p) => byTier.get(key(t, p)) ?? null));
export const tierSet = (tier, path) => (tier < 1 || tier > GAME.lastTier ? null : table[tier][path === 'sea' ? 1 : path === 'land' ? 2 : 0]);

export function pickType(set, rng) {
  let r = rng() * set.total;
  for (let i = 0; i < set.normal.length; i++) {
    r -= set.weights[i];
    if (r < 0) return set.normal[i];
  }
  return set.normal[set.normal.length - 1];
}

export const formOf = (tier) => {
  let f = 1;
  for (let i = 0; i < GAME.forms.length; i++) if (tier >= GAME.forms[i]) f = i + 1;
  return f;
};
