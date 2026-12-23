// Movement of the crowd: roles, contact ring, separation (tech report 11.6), knockback, contact damage.
import { GAME, ATTACKS } from '../config/game.js';
import { TYPES } from './enemyTypes.js';

const { run: FAST_RUN, wait: FAST_WAIT } = GAME.roles.fast;
const MAX_PAIRS = 8000, MARGIN = 0.25;                              // neighbour pairs for the separation
const HALF_X = [0, 1, -1, 0, 1], HALF_Z = [0, 0, 1, 1, 1];
const PR = GAME.player.radius, SLOW = 1 - ATTACKS['Stasis Field'].slow;

export function createHorde(ctx) {
  const { run, grid, combat } = ctx;
  const E = run.enemies, o = GAME.horde;

  const { x: X, z: Z } = E;
  const pairA = new Int32Array(MAX_PAIRS), pairB = new Int32Array(MAX_PAIRS);
  let lastHit = -1e9;                                              // time of the last contact hit in the opening of this run
  function push(i, cx, cz, min) {                                  // out of a hard disc
    const dx = X[i] - cx, dz = Z[i] - cz, d2 = dx * dx + dz * dz;
    if (d2 >= min * min) return;
    const d = Math.sqrt(d2);
    if (d < 1e-5) { X[i] = cx + min; Z[i] = cz; return; }
    X[i] = cx + dx / d * min; Z[i] = cz + dz / d * min;
  }

  return {
    reset() { lastHit = -1e9; },

    step(dt) {
      const n = E.n, tx = run.player.x, tz = run.player.z;
      const { x, z, px, pz, kx, kz, r, yaw, flash, hitCd, phase, slowT } = E;
      const frozen = run.freezeT > 0, boss = run.boss ? run.boss.index : -1;
      const decay = Math.exp(-GAME.knockback.decay * dt), kStep = (1 - decay) / GAME.knockback.decay;
      const view = run.view, far = Math.sqrt(view.halfW * view.halfW + view.halfH * view.halfH) + GAME.tiers.recycleDist;

      for (let i = 0; i < n; i++) {
        px[i] = x[i]; pz[i] = z[i];
        if (flash[i] > 0) flash[i] = Math.max(0, flash[i] - dt / 0.06);         // 60 ms
        if (hitCd[i] > 0) hitCd[i] -= dt;
        if (slowT[i] > 0) slowT[i] -= dt;
        if (i === boss) continue;                                               // moved by bosses.js
        x[i] += kx[i] * kStep; z[i] += kz[i] * kStep;
        kx[i] *= decay; kz[i] *= decay;
        if (frozen) continue;
        const dx = tx - x[i], dz = tz - z[i], d = Math.sqrt(dx * dx + dz * dz) || 1;
        if (d > far) { ctx.recycle(i); continue; }
        const t = TYPES[E.type[i]];
        let speed = t.speed * run.enrage.speed;
        if (slowT[i] > 0) speed *= SLOW;
        phase[i] += dt;
        if (t.role === 'fast') {
          if (phase[i] >= FAST_RUN + FAST_WAIT) phase[i] -= FAST_RUN + FAST_WAIT;
          if (phase[i] > FAST_RUN) speed = 0;
        }
        const stop = PR + r[i];
        if (d > stop) {
          const m = Math.min(speed * dt, d - stop);
          x[i] += dx / d * m; z[i] += dz / d * m;
        }
        yaw[i] = Math.atan2(dx, dz);
      }

      grid.build(x, z, n);
      this.separate(boss, tx, tz);
      if (!frozen || boss >= 0) this.contact(frozen, boss);
    },

    separate(boss, tx, tz) {
      const { r } = E, n = E.n, { start, items, cell, mask, bits } = grid;
      const br = boss >= 0 ? r[boss] : 0, bx = boss >= 0 ? X[boss] : 0, bz = boss >= 0 ? Z[boss] : 0;
      // Every pair of neighbours is looked up once per step (own cell and half of the cells around it); the iterations move
      // nobody further than the margin.
      let c = 0;
      for (let e0 = 0; e0 < n; e0++) {
        const i = items[e0];
        if (i === boss) continue;
        const xi = X[i], zi = Z[i], ri = r[i] + MARGIN, k0 = cell[i], cx = k0 & mask, cz = k0 >> bits;
        for (let h = 0; h < 5; h++) {
          const k = ((cx + HALF_X[h]) & mask) | (((cz + HALF_Z[h]) & mask) << bits);
          for (let e = h === 0 ? e0 + 1 : start[k], stop = start[k + 1]; e < stop; e++) {
            const q = items[e], dx = xi - X[q], dz = zi - Z[q], m = ri + r[q];
            if (dx * dx + dz * dz < m * m && q !== boss && c < MAX_PAIRS) { pairA[c] = i; pairB[c++] = q; }
          }
        }
      }
      for (let it = 0; it < o.iterations; it++) {
        for (let e = 0; e < c; e++) {
          const i = pairA[e], q = pairB[e], dx = X[i] - X[q], dz = Z[i] - Z[q], d2 = dx * dx + dz * dz, minD = r[i] + r[q];
          if (d2 >= minD * minD || d2 <= 1e-8) continue;
          const d = Math.sqrt(d2), p = (minD - d) / d * o.push, mx = dx * p, mz = dz * p;
          X[i] += mx; Z[i] += mz; X[q] -= mx; Z[q] -= mz;
        }
        for (let i = 0; i < n; i++) {
          if (i === boss) continue;
          if (boss >= 0) push(i, bx, bz, br + r[i]);               // the boss is wider than the grid cells
          push(i, tx, tz, PR + r[i]);                              // nobody inside the player disc
          const lim = GAME.arenaHalf - r[i];                       // the border is stronger than both
          X[i] = Math.max(-lim, Math.min(lim, X[i])); Z[i] = Math.max(-lim, Math.min(lim, Z[i]));
        }
      }
    },

    contact(frozen, boss) {
      const p = run.player, reach = PR + GAME.player.contactSlack;
      const c = combat.query(p.x, p.z, reach, combat.hits);
      for (let q = 0; q < c; q++) {
        const i = combat.hits[q];
        if (i !== boss && !frozen) this.touch(i);
      }
      if (boss < 0) return;                                        // the boss hurts only within its smaller contact radius
      const dx = E.x[boss] - p.x, dz = E.z[boss] - p.z, max = PR + E.r[boss] * GAME.boss.contactScale;
      if (dx * dx + dz * dz <= max * max) this.touch(boss);
    },
    touch(i) {
      if (E.hitCd[i] > 0 || E.hp[i] <= 0) return;
      if (run.time < GAME.tiers.intro.graceUntil) {
        if (run.time < lastHit + GAME.tiers.intro.grace) return;
        lastHit = run.time;
      }
      E.hitCd[i] = GAME.player.hitInterval;
      combat.hurtPlayer(E.dmg[i]);
    },
  };
}
