// Tunable gameplay numbers (G1). Tags: [V] = reference game, [K] = client, [S] = our setting (docs/GDD.md).
// Lengths in metres, times in seconds, angles in degrees, speeds in m/s, dmg percent comes from src/data/attacks.json.

const perTier = (v) => new Array(21).fill(v);        // index = tier, 0 unused

export const GAME = {
  step: 1 / 60,
  lastTier: 20,                                      // [K]
  arenaHalf: 80,                                     // [S] 160 x 160 m
  maxEnemies: 500,                                   // pool size (bench), play uses maxAlive
  maxShots: 400,
  maxEnemyShots: 128,

  player: {
    radius: 0.5, speed: 4,                           // [S]
    dash: { dist: 3, time: 0.15, cooldown: 3, invuln: 0.25 },     // [S]
    minDamage: 0.05, defShare: 0.75,                 // [V]
    hitInterval: 0.5,                                // [S] contact damage per enemy
    contactSlack: 0.08,                              // [S] reach beyond the contact ring
    leechPerSec: 0.5,                                // [V] share of max health per second
  },

  crit: { superMul: 4 },                             // [V] crit chance above 100 %
  slotBonus: 1,                                      // [V] factor of the hit formula, unused in v1

  tiers: {
    killTarget: [0, 20, 35, 50, 50, 50, 50, 50, 50, 70, 70, 70, 70, 70, 70, 80, 80, 80, 80, 80, 80],               // [V]
    maxAlive: [0, 65, 80, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100],  // [V]
    bossMaxAlive: 40,                                // [S] normal enemies while a boss lives
    startCount: 12,                                  // [S]
    startDist: 4.5,                                  // [S] smallest distance to the player at the start of a tier
    // [S] Room to look around. Tier 1: limit of living enemies at the start, its growth per second, first second of each role.
    // First `graceUntil` seconds of a run: at least `grace` s between two contact hits. Every hit takes at least 5 % of the
    // maximum health [V], so 20 hits always kill, however weak the enemy is.
    intro: { count: 8, perSecond: 0.5, from: { swarm: 0, fast: 5, tank: 12 }, grace: 1, graceUntil: 30 },
    spawnsPerKill: 2,                                // [V]
    spawnsPerStep: 2,                                // [S] spreads bursts over several steps
    prevTierShare: 0.2,                              // [S] spawn weight of the previous tier
    prevTierKill: 0.25,                              // [V]
    roleWeight: { swarm: 5, fast: 3, tank: 2 },      // [S]
    pathFrom: 9, pathTo: 14,                         // [V]
    spawnMargin: [1, 2],                             // [S] outside the screen
    recycleDist: 6,                                  // [S] further outside than this: move back to the edge
    // [S] The only allowed enemy factors, tuned with `npm run balance` (GDD 5.3). From tier 12 on the level of the player grows
    // faster than the health in the data, hence the slope: every boss from 14 to 20 needs a few more runs of upgrades.
    //         tier  1  2    3    4  5  6    7  8    9  10    11   12    13   14   15   16 17 18 19  20
    hpMul:     [0,   1, 0.7, 0.9, 1, 1, 1,   1, 1,   1, 1.15, 1.3, 1.75, 2.2, 2.8, 3.8, 5, 7, 9, 12, 15],
    bossHpMul: [0,   1, 0.8, 1,   1, 1, 0.7, 1, 0.7, 1, 1,    1,   1,    1,   0.5, 1,   1.5, 1, 1.5, 2, 2.5],   // on top of hpMul
    dmgMul: perTier(1),
  },
  forms: [1, 5, 9, 15, 18],                          // [K] first tier of player_form_1..5

  enrage: {                                          // [V]
    after: 60,
    points: [[0, 1, 1], [30, 5, 2.5], [60, 10, 4]],  // s enraged, damage, speed
    growth: [1.2, 1.1],                              // per second after the last point
  },

  roles: {                                           // [S]
    swarm: { speed: 2.0, knock: 1 },
    fast: { speed: 3.5, knock: 1, run: 1.2, wait: 0.4 },
    tank: { speed: 1.2, knock: 0.2 },
    boss: { speed: 1.5, knock: 0 },
  },
  horde: { iterations: 5, push: 0.5, cell: 1.2 },
  knockback: { hit: 0.15, decay: 12 },               // [S] metres per hit; velocity decays with exp(-decay t)

  boss: {                                            // [S]
    contactScale: 0.75,                              // contact radius / hit radius: no damage from the gaps in the model
    telegraph: 1, pause: 2.2, enragedPause: 0.7, enragedBelow: 0.5, firstPause: 1.5,
    catchUp: 3,                                      // speed factor while off screen
    charge: { dist: 8, time: 0.6 },
    radial: { shots: 12, speed: 5, radius: 0.15, life: 4 },
    ring: { radius: 5, time: 1.0, gap: 60, width: 0.3 },
    summon: { count: 6, dist: 2.6 },
    patterns: {
      2: ['charge', 'radial'], 6: ['radial', 'summon'], 8: ['charge', 'ring'], 11: ['charge', 'radial'],
      14: ['radial', 'summon'], 16: ['ring', 'summon'], 18: ['ring', 'radial'], 19: ['ring', 'charge'],
      20: ['charge', 'radial', 'ring', 'summon'],
    },
  },

  freeze: 5, hold: 20,                               // [V]
  secondChance: { hp: 0.3, invuln: 1, radius: 6, knock: 3 },      // [V], knockback [S]
  transition: 1.2,                                   // [K]
};

// All attacks and fusions. `kind` of shots selects the model: basic, sharp, bounce, clone, fleet.
export const ATTACKS = {                             // [S] except the interval of Projectile [V]
  Projectile: { cooldown: 0.55, range: 8, speed: 12, radius: 0.12, spread: 9 },
  Aura: { cooldown: 0.4, range: 2.2 },
  Clone: { cooldown: 4, life: 4, speed: 7, radius: 0.4, interval: 0.5 },
  Bounce: { cooldown: 1.2, range: 6, speed: 10, radius: 0.2, bounces: 4 },
  Orbit: { cooldown: 0.5, range: 2.3, balls: 6, radius: 0.325, spin: 100 },
  Breath: { cooldown: 1.0, range: 3.7, angle: 50 },
  Tentacle: { cooldown: 1.2, range: 3.5, swing: 120, time: 0.4, radius: 0.2 },
  Tail: { cooldown: 1.0, range: 3.0, angle: 60 },
  Wings: { cooldown: 1.0, range: 3.3, angle: 45 },
  'Rapid Fire': { cooldown: 0.18, range: 6, speed: 16, radius: 0.09, targets: 3 },
  Pulse: { cooldown: 2.5, range: 4.0, time: 0.35, knock: 1 },
  Ring: { cooldown: 0.6, range: 4.5, width: 0.33 },
  'Sharp Shot': { cooldown: 0.9, range: 12, speed: 20, radius: 0.12, hits: 3, spread: 7 },
  Fleet: { cooldown: 3.0, count: 3, speed: 11, radius: 0.4, interval: 0.5 },
  Ray: { cooldown: 0.5, range: 3.7, angle: 40, spin: 20 },

  Bastion: { cooldown: 1.0, front: 4.1, side: 3.7, back: 3.4 },
  'Armed Nef': { cooldown: 3.0, count: 3, speed: 9, radius: 0.4, interval: 0.5, fireEvery: 0.4, shotMul: 0.4, shotSpeed: 11, range: 6, bounces: 2 },
  Radiation: { cooldown: 0.5, range: 4.5, width: 0.33, pulse: 0.8, pulseTime: 1.6, coneRange: 3.7, angle: 40, spin: 25, coneMul: 0.6 },
  'Barrage Fire': { cooldown: 0.18, range: 9, speed: 20, radius: 0.1, hits: 3, targets: 3 },
  Repulsion: { cooldown: 1.2, range: 3.8, swing: 120, time: 0.4, radius: 0.22, knock: 1.5 },
  'Impact Salvo': { cooldown: 0.22, range: 9, speed: 20, radius: 0.1, hits: 1, targets: 3, blast: 1.1 },
  Burst: { cooldown: 0.5, range: 2.3, balls: 6, radius: 0.325, spin: 110, fireEvery: 1.1, shotSpeed: 11, shotRange: 7, shotRadius: 0.12 },
  Citadel: { cooldown: 1.0, front: 4.1, side: 3.7, back: 3.4, auraEvery: 0.4, auraRange: 2.6, auraMul: 0.2, plates: 4, plateDist: 1.5, plateSpin: 60, plateArc: 50 },
  'Stasis Field': { cooldown: 0.6, range: 4.5, width: 0.33, slow: 0.5 },
  Sentinel: { cooldown: 0.5, count: 3, range: 3.1, radius: 0.4, spin: 130, fireEvery: 0.8, shotMul: 0.25, shotRange: 8, shotSpeed: 14, shotRadius: 0.12 },
  Bar: { period: 2, arms: 2, length: 3, width: 0.45 },
  Cross: { period: 2, arms: 4, length: 3, width: 0.45 },
  Cardinal: { period: 2, arms: 4, length: 3.2, width: 0.45, cooldown: 0.5, coneRange: 3.7, angle: 40, coneMul: 0.3 },
  Laser: { cooldown: 0.5, range: 8, width: 0.5, turn: 240 },
  Knock: { cooldown: 1.2, range: 6, speed: 10, radius: 0.25, bounces: 4, knock: 1 },
  Volley: { cooldown: 0.55, range: 9, speed: 15, radius: 0.12, count: 5, fan: 50, hits: 3 },
  Helios: { cooldown: 0.5, range: 4.2, angle: 70, spin: 55 },
  Irradiation: { cooldown: 0.5, range: 4.7, width: 0.33, pulse: 0.8, pulseTime: 1.6, coneRange: 4.0, angle: 40, spin: 30, coneMul: 0.6, areaMul: 0.2 },
};
