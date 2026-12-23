// Entry point for the game core. Runs in Node: no three.js, no DOM.
import { createRunBonuses, createStats, computeStats } from './stats.js';
import { createPickups } from './loot.js';

// Fills every field of the run that belongs to the progression side (TECH_SPEC 3.2, 3.3a).
export function initRun(run, meta, startAttackId) {
  run.level = 1; run.xp = 0; run.xpNext = 2; run.matter = 0; run.endergyEarned = 0;
  run.stats ??= createStats();
  run.attacks = [{ id: startAttackId }];
  run.runBonuses = createRunBonuses();
  run.choice = null; run.rerolls = meta.startRerolls();
  if (run.pickups) run.pickups.clear(); else run.pickups = createPickups();
  run.loot = { phase: 0, orbTimer: 0 };                  // big-orb phases already spawned, seconds since the last small orb
  run.gearFound = []; run.meta = meta; run.committed = false;
  computeStats(run, meta);
  return run;
}

export { computeStats };
export * as xp from './xp.js';
export * as cards from './cards.js';
export * as loot from './loot.js';
export { createMeta, getItem, ENDERGY_SHOP, MATTER_STATS } from './meta.js';
export { ITEMS } from './data/items.js';
