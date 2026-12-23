// XP, levels, matter and boss rewards. XP(L -> L+1) = 2L, so level L costs L(L-1) in total (GDD 4.1).
import { computeStats } from './stats.js';
import { enemyInfo, enemyXp, enemyMatter } from './enemyInfo.js';

const levelUp = { level: 0, gained: 0 };

// Closed form instead of a loop: one late kill can give thousands of levels.
export function levelFromTotal(total) {
  let l = Math.max(1, Math.floor((1 + Math.sqrt(1 + 4 * total)) / 2));
  while (l * (l - 1) > total) l--;                       // guard against rounding of large numbers
  while ((l + 1) * l <= total) l++;
  return l;
}

// amount already contains every bonus. Marks the stats dirty; returns the number of levels gained.
export function addXp(run, amount, bus) {
  if (!(amount > 0)) return 0;
  run.xp += amount;
  if (run.xp < run.xpNext) return 0;
  const total = run.level * (run.level - 1) + run.xp, level = levelFromTotal(total), gained = level - run.level;
  run.level = level; run.xp = total - level * (level - 1); run.xpNext = 2 * level;
  run.statsDirty = true;
  levelUp.level = level; levelUp.gained = gained;
  bus?.emit('levelUp', levelUp);
  return gained;
}

export function addKill(run, meta, enemyTypeId, isBoss, bus) {
  const e = enemyInfo(enemyTypeId);
  if (!e) return;
  run.matter += enemyMatter(enemyTypeId) * run.stats.matterGain;
  if (isBoss) {
    run.endergyEarned += e.tier * run.stats.endergyGain;
    meta.recordBoss(e.id);
  }
  addXp(run, enemyXp(enemyTypeId) * run.stats.xpGain, bus);
  if (run.statsDirty) computeStats(run, meta);
}
