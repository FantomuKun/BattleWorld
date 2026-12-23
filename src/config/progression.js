// Tunable numbers for progression, loot and shops. Tags: [V] = reference game, [K] = client, [S] = our setting (docs/GDD.md).
export const PROGRESSION = {
  base: { atk: 10, hp: 10, def: 10, lck: 10 },                         // [V]
  healthPerHp: 10,                                                     // [V]
  start: { crit: 5, critDmg: 200, dmg: 100, atkSpeed: 100, projectiles: 1 },  // [V] percent, projectiles as count
  caps: { crit: 150, atkSpeed: 500, resilience: 90, projectiles: 20, size: 500 },  // [V]
  pickupRadius: 1.5,                                                   // [S] m

  cards: {
    choices: 3,                                                        // [V]
    chestChoices: 3,                                                   // [S]
    slots: 6,                                                          // [V]
    freeRerolls: 1,                                                    // [S]
    attackChance: 0.4,                                                 // [S] share of attack cards while a slot is free
    stats: { atkSpeed: 10, size: 10, dmg: 10, crit: 5, critDmg: 20, resilience: 5, life: 10, xp: 5, moveSpeed: 5, projectiles: 1 }, // [V]
    // weight = c0 + c1*r + c2*r^2 with r = LCK / Level                   [V]
    rarities: [
      { id: 'normal', mult: 1, c0: 1000, c1: 0, c2: 0 },
      { id: 'uncommon', mult: 1.25, c0: 0, c1: 120, c2: 0 },
      { id: 'rare', mult: 1.5, c0: 20, c1: 0, c2: 5 },
      { id: 'epic', mult: 1.75, c0: 0, c1: 0, c2: 4 },
      { id: 'legendary', mult: 2, c0: 0, c1: 0, c2: 2.5 },
    ],
  },

  loot: {
    maxPickups: 400,
    gem: [                                                             // [K], values [S]: chance per kill, multiple of the enemy XP
      { kind: 'xpLarge', chance: 0.01, mult: 10 },
      { kind: 'xpMedium', chance: 0.04, mult: 3 },
      { kind: 'xpSmall', chance: 0.12, mult: 1 },
    ],
    heal: { chance: 0.006, bossChance: 1, fraction: 0.15 },            // [K], values [S]
    magnet: { chance: 0.003 },                                         // [K], values [S]
    chest: { chance: 0.002, bossChance: 1 },                           // [K], values [S]
    gear: { chance: 0.04, bossMatrixChance: 0.33 },                    // [V]
    orbSmall: { every: 10, max: 10, min: 3.5, maxDist: 9 },            // [V]
    orbBig: { perPhase: 3, min: 14, maxDist: 22, phases: [1, 9, 15] }, // [V] first tier of each phase
    orbValue: {                                                        // [V] [big, small]
      xp: [5, 1], resilience: [5, 1], crit: [5, 1], moveSpeed: [5, 1], dmg: [10, 2],
      atkSpeed: [10, 2], size: [10, 2], critDmg: [20, 4], projectiles: [1, 0],
    },
    orbCapFallback: [5, 1],                                            // [V] a capped stat gives this much Damage instead
    pullSpeed: 9, magnetSpeed: 16, collectDist: 0.55,                  // [S] m/s, m/s, m
    arenaHalf: 78,                                                     // [S] keep orbs inside the 160 m arena
  },

  boss: { xpMul: 3, matterMul: 3 },                                    // [V]
  duplicateEndergy: 1,                                                 // [S]

  matterShop: { baseCost: 100, growth: 1.15, perLevel: 2, maxLevel: 400 },  // [S] +2 % per level
  endergyPriceMul: 0.1,                                                // [S] multiplier on the reference prices, final value from the G1-11 simulation
  endergyMaxPage: 40,                                                  // [S] upgrades from later reference pages are cut in v1
  endergyRepeat: { baseCost: 400, growth: 1.25, maxLevel: 200 },       // [S] price curve of the endless upgrades (before endergyPriceMul)
};
