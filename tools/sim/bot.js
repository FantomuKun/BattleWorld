// A simple player for the headless simulation: runs away from the crowd, collects what lies near, avoids telegraphs.
import { GAME } from '../../src/config/game.js';
import { PICKUP } from '../../src/progression/loot.js';
import { DEF_BY_ID } from '../../src/systems/attacks/defs.js';

const DIRS = 16, TAU = Math.PI * 2;
export function createBot(game, { reaction = 0.15 } = {}) {
  const input = { x: 0, z: 0, dash: false };
  let wait = 0;
  return {
    input,
    reset() { wait = 0; input.x = input.z = 0; input.dash = false; },
    think(dt) {
      input.dash = false;
      if ((wait -= dt) > 0) return input;
      wait = reaction;
      const run = game.run, p = run.player, E = run.enemies, X = run.enemyShots, K = run.pickups, b = run.boss;
      let reach = 0;                                               // stay close enough to hit, as far away as possible
      for (const a of run.attacks) { const d = DEF_BY_ID[a.id]; reach = Math.max(reach, (d.range ?? d.front ?? d.length ?? 4) * run.stats.size); }
      const hold = Math.max(1.4, Math.min(4.5, reach * 0.75 - 0.4));
      let best = -Infinity, bx = 0, bz = 0, pressure = 0;
      for (let d = -1; d < DIRS; d++) {
        const a = d / DIRS * TAU, ux = d < 0 ? 0 : Math.sin(a), uz = d < 0 ? 0 : Math.cos(a);
        const x = p.x + ux * 1.6, z = p.z + uz * 1.6;
        let s = 0, nd = 30;
        for (let i = 0; i < E.n; i++) {
          const dx = E.x[i] - x, dz = E.z[i] - z, dist = Math.max(0.05, Math.hypot(dx, dz) - E.r[i] - 0.5);
          if (dist < nd) nd = dist;
          if (dist < 5) s -= 1 / (0.15 + dist * dist);
        }
        s -= 0.6 * Math.max(0, nd - hold);
        for (let i = 0; i < X.n; i++) {
          const dx = X.x[i] + X.vx[i] * 0.3 - x, dz = X.z[i] + X.vz[i] * 0.3 - z;
          if (dx * dx + dz * dz < 1) s -= 4;
        }
        if (b && b.state !== 'chase') {
          const dx = x - b.x, dz = z - b.z;
          if (b.pattern === 'charge') {
            const along = dx * b.dirX + dz * b.dirZ, across = Math.abs(dx * b.dirZ - dz * b.dirX);
            if (along > -1 && along < 10 && across < 2.6) s -= 6 * (2.6 - across);
          } else if (b.pattern === 'ring') {
            const dist = Math.hypot(dx, dz), cos = (dx * b.dirX + dz * b.dirZ) / (dist || 1);
            if (dist < 6.2 && cos < 0.9) s -= 4 - 2 * cos - dist * 0.3;
          }
        }
        for (let i = 0; i < K.n; i++) {
          const dx = K.x[i] - p.x, dz = K.z[i] - p.z, dist = Math.hypot(dx, dz) || 1;
          const kind = K.kind[i];
          const worth = kind === PICKUP.orbBig ? 1.2 : dist > 9 ? 0 : kind === PICKUP.heal ? (p.hp < run.stats.maxHp * 0.7 ? 2 : 0) : kind === PICKUP.orbSmall || kind === PICKUP.chest || kind === PICKUP.gear ? 0.8 : 0.3;
          if (worth) s += worth * (ux * dx + uz * dz) / dist / (1 + dist * 0.15);
        }
        const lim = GAME.arenaHalf - 3;
        if (Math.abs(x) > lim || Math.abs(z) > lim) s -= 8;
        if (d >= 0 && ux * input.x + uz * input.z > 0.9) s += 0.15;           // keeps its direction
        if (d < 0) pressure = -s;
        if (s > best) { best = s; bx = ux; bz = uz; }
      }
      input.x = bx; input.z = bz;
      input.dash = run.dashReady && p.dashCd <= 0 && pressure > 5;
      const hp = p.hp / run.stats.maxHp;
      if (hp < 0.35 && pressure > 3) game.useFreeze();
      if (run.tierTime < 5 && run.tier >= 4 && hp > 0.8) game.useHold();
      return input;
    },
    /** Picks a card like a player who reads the texts: fusions, then attacks, then the best stat. */
    choose() {
      const cards = game.run.choice.cards, has = (id) => game.run.attacks.some((a) => a.id === id);
      const worth = { atkSpeed: 10, dmg: 10, crit: 8, critDmg: 6, resilience: 6, life: 6, size: 8, xp: 5, moveSpeed: 4, projectiles: has('Projectile') || has('Orbit') || has('Rapid Fire') || has('Sharp Shot') ? 16 : 5 };
      let best = 0, bs = -1;
      cards.forEach((c, i) => {
        const s = c.kind === 'fusion' ? 30 : c.kind === 'attack' ? 22 : worth[c.id] * (c.rarity ? { normal: 1, uncommon: 1.25, rare: 1.5, epic: 1.75, legendary: 2 }[c.rarity] : 1);
        if (s > bs) { bs = s; best = i; }
      });
      return best;
    },
  };
}

/** Spends everything between two runs: Endergy on the cheapest useful upgrade, matter evenly with a bias to ATK. */
export function shop(meta) {
  const order = ['projectile', 'secondChance', 'choice', 'reroll', 'freeze', 'hold', 'leech', 'resilience', 'size', 'moveSpeed', 'xp', 'matter', 'repeatDmg', 'repeatLife', 'repeatCritDmg'];
  const weight = { projectile: 0.5, secondChance: 0.7, leech: 0.8, repeatDmg: 0.6, repeatLife: 0.8 };
  for (let k = 0; k < 500; k++) {
    let best = null, bp = Infinity;
    for (const id of order) {
      const price = meta.endergyPrice(id);
      if (price === null) continue;
      const w = price * (weight[id] ?? 1);
      if (w < bp) { bp = w; best = id; }
    }
    if (!best || !meta.buyEndergy(best)) break;               // saves for the best offer
  }
  for (let k = 0; k < 2000; k++) {
    let best = null, bp = Infinity;
    for (const s of ['atk', 'hp', 'def', 'lck']) {
      const p = meta.matterPrice(s), w = p * { atk: 0.7, hp: 1, def: 1, lck: 2 }[s];
      if (p !== null && w < bp) { bp = w; best = s; }
    }
    if (!best || !meta.buyMatter(best)) break;
  }
}
