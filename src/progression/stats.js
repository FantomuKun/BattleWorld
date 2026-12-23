// Player stats: base values + matrix growth + every bonus source, all summed as percentage points (GDD 4.1).
import { PROGRESSION as P } from '../config/progression.js';

// A "bag" holds plain sums. *Flat and projectiles are absolute numbers, everything else is percentage points.
export const BONUS_KEYS = ['atkFlat', 'hpFlat', 'defFlat', 'lckFlat', 'atkPct', 'hpPct', 'defPct', 'lckPct', 'life', 'dmg', 'crit', 'critDmg',
  'atkSpeed', 'resilience', 'projectiles', 'size', 'moveSpeed', 'xp', 'leech', 'matter', 'endergy', 'loot'];

export function createBag() {
  const bag = {};
  for (const k of BONUS_KEYS) bag[k] = 0;
  return bag;
}
export function addToBag(bag, effects, times = 1) {
  for (const k in effects) bag[k] += effects[k] * times;
  return bag;
}
export function createRunBonuses() {
  const bag = createBag();
  bag.bigOrbs = new Set();                               // stat keys of the collected big orbs (fusion requirements)
  return bag;
}

export function createStats() {
  return { atk: 0, maxHp: 0, def: 0, lck: 0, crit: 0, critDmg: 0, dmg: 0, atkSpeed: 0, resilience: 0, projectiles: 0, size: 0,
    moveSpeed: 0, xpGain: 0, leech: 0, projSpeed: 1, pickupRadius: P.pickupRadius, hp: 0, life: 0, matterGain: 0, endergyGain: 0, loot: 0 };
}

const BASIC = { atk: 1, hp: 1, def: 1, lck: 1 };
const capped = (value, cap) => Math.min(value, cap) / 100;

// Writes run.stats in place; no allocation. The caller scales run.player.hp when maxHp changes (TECH_SPEC 3.3a).
export function computeStats(run, meta) {
  const s = run.stats, a = run.runBonuses, m = meta.bonus, grow = meta.matrix?.perLevel ?? BASIC, ups = run.level - 1;
  s.atk = (P.base.atk + grow.atk * ups + a.atkFlat + m.atkFlat) * (1 + (a.atkPct + m.atkPct) / 100);
  s.hp = (P.base.hp + grow.hp * ups + a.hpFlat + m.hpFlat) * (1 + (a.hpPct + m.hpPct) / 100);
  s.def = (P.base.def + grow.def * ups + a.defFlat + m.defFlat) * (1 + (a.defPct + m.defPct) / 100);
  s.lck = (P.base.lck + grow.lck * ups + a.lckFlat + m.lckFlat) * (1 + (a.lckPct + m.lckPct) / 100);
  s.life = 1 + (a.life + m.life) / 100;
  s.maxHp = s.hp * P.healthPerHp * s.life;
  s.crit = capped(P.start.crit + a.crit + m.crit, P.caps.crit);
  s.critDmg = (P.start.critDmg + a.critDmg + m.critDmg) / 100;
  s.dmg = (P.start.dmg + a.dmg + m.dmg) / 100;
  s.atkSpeed = capped(P.start.atkSpeed + a.atkSpeed + m.atkSpeed, P.caps.atkSpeed);
  s.resilience = capped(a.resilience + m.resilience, P.caps.resilience);
  s.projectiles = Math.min(Math.ceil(P.start.projectiles + a.projectiles + m.projectiles), P.caps.projectiles);
  s.size = capped(100 + a.size + m.size, P.caps.size);
  s.moveSpeed = 1 + (a.moveSpeed + m.moveSpeed) / 100;
  s.xpGain = 1 + (a.xp + m.xp) / 100;
  s.leech = (a.leech + m.leech) / 100;
  s.matterGain = 1 + (a.matter + m.matter) / 100;
  s.endergyGain = 1 + (a.endergy + m.endergy) / 100;
  s.loot = (a.loot + m.loot) / 100;
  run.statsDirty = false;
  return s;
}

// Is another point of this bonus useless? key = card/orb stat key.
export function isCapped(run, key) {
  const s = run.stats, c = P.caps;
  switch (key) {
    case 'crit': return s.crit >= c.crit / 100;
    case 'atkSpeed': return s.atkSpeed >= c.atkSpeed / 100;
    case 'resilience': return s.resilience >= c.resilience / 100;
    case 'size': return s.size >= c.size / 100;
    case 'projectiles': return s.projectiles >= c.projectiles;
    default: return false;
  }
}
