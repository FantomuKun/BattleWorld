// Read-only lookups over src/data/enemies.json. A type is the array index, an entry of ENEMIES or an id.
// An id is ambiguous: enemy_jet_fighter exists on land and at sea with different values, an id gives the first one.
import ENEMIES from '../data/enemies.json' with { type: 'json' };
import { GAME } from '../config/game.js';
import { PROGRESSION as P } from '../config/progression.js';

const INDEX = new Map([...ENEMIES].reverse().map((e) => [e.id, ENEMIES.indexOf(e)]));
ENEMIES.forEach((e, i) => INDEX.set(e, i));
export const typeIndex = (t) => (typeof t === 'number' ? t : INDEX.get(t) ?? -1);
export const enemyInfo = (t) => ENEMIES[typeIndex(t)];

// Boss level = highest regular level of its tier and path (GDD 4.2).
const LEVEL = Float64Array.from(ENEMIES, (e) => e.level
  ?? Math.max(...ENEMIES.filter((o) => o.tier === e.tier && o.path === e.path && o.level).map((o) => o.level)));
const XP = LEVEL.map((l, i) => (5 * l + (l * l) / 12) * (ENEMIES[i].role === 'boss' ? P.boss.xpMul : 1));
const MATTER = LEVEL.map((l, i) => (18 + 2 * l + 2.5 * Math.sqrt(l)) * (ENEMIES[i].role === 'boss' ? P.boss.matterMul : 1));
export const enemyLevel = (t) => LEVEL[typeIndex(t)];
export const enemyXp = (t) => XP[typeIndex(t)];
export const enemyMatter = (t) => MATTER[typeIndex(t)];

// Health and damage in the fight, without enrage. Must equal director.spawn(); tests/g2/enemy-values.test.js compares both.
export const enemyHp = (t) => { const e = enemyInfo(t); return e.hp * GAME.tiers.hpMul[e.tier] * (e.role === 'boss' ? GAME.tiers.bossHpMul[e.tier] : 1); };
export const enemyDmg = (t) => { const e = enemyInfo(t); return e.dmg * GAME.tiers.dmgMul[e.tier]; };

// Enemies of one tier on a path; entries without a path belong to both.
export const tierEnemies = (tier, path) => ENEMIES.filter((e) => e.tier === tier && (!e.path || !path || e.path === path));
export { ENEMIES };
