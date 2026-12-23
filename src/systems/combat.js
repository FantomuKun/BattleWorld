// Damage formulas (GDD 4.1/4.2), hit queries, kills, player damage. Pure logic: no three.js, no DOM.
import { GAME } from '../config/game.js';
import { TYPES, MAX_RADIUS } from './enemyTypes.js';
import { ATTACK_COUNT } from './attacks/defs.js';

/** One hit before crit. pct as factor (1 = 100 %). */
export const baseHit = (stats, pct) => stats.atk * stats.dmg * GAME.slotBonus * pct;

/** Damage the player takes from one enemy hit [V]: enrage, resilience, defence, floor. */
export function playerDamage(raw, enrageMul, stats) {
  let d = raw * enrageMul;
  d *= 1 - stats.resilience;
  d -= Math.min(stats.def, GAME.player.defShare * d);
  return Math.max(d, GAME.player.minDamage * stats.maxHp);
}

export function createCombat(ctx) {
  const { run, bus, rng, grid } = ctx;
  const E = run.enemies;
  const hitEv = { x: 0, z: 0, amount: 0, crit: false, enemyIndex: 0 };
  const killEv = { x: 0, z: 0, typeId: 0, level: 0, isBoss: false };
  const bossEv = { typeId: 0, x: 0, z: 0 };
  const playerEv = { amount: 0, hp: 0 };
  const healEv = { amount: 0 };
  const hitTime = new Float64Array(E.capacity * ATTACK_COUNT).fill(-1e9);   // [slot][attack] -> run.time
  const near = new Int32Array(64), nearD = new Float64Array(64);
  let leechPool = 0;

  const { x: X, z: Z, r: R, hp: HP } = E;                  // the columns are never replaced
  // Arguments of the two hottest calls: numbers handed to a big function would each become an object.
  const Q = new Float64Array(3), D = new Float64Array(4);
  const api = {
    hits: new Int32Array(E.capacity),
    hits2: new Int32Array(E.capacity),               // second buffer for queries inside a hit loop
    near,
    hitTime,

    reset() { hitTime.fill(-1e9); leechPool = 0; },
    clearSlot(slot) { hitTime.fill(-1e9, slot * ATTACK_COUNT, (slot + 1) * ATTACK_COUNT); },

    /** All living enemies touching the circle. The boss has its own radius and is tested apart from the grid. */
    query(x, z, r, out) { Q[0] = x; Q[1] = z; Q[2] = r; return api.search(out); },
    search(out) {
      const x = Q[0], z = Q[1], r = Q[2];
      const boss = run.boss ? run.boss.index : -1, { inv, start, items, mask, bits } = grid;
      let c = 0;
      const span = Math.ceil((r + MAX_RADIUS) * inv);
      if (span <= 3) {
        const cx = Math.floor(x * inv), cz = Math.floor(z * inv);
        for (let gz = cz - span; gz <= cz + span; gz++) for (let gx = cx - span; gx <= cx + span; gx++) {
          const k = (gx & mask) | ((gz & mask) << bits);
          for (let e = start[k], end = start[k + 1]; e < end; e++) {
            const i = items[e], dx = X[i] - x, dz = Z[i] - z, d = r + R[i];
            if (dx * dx + dz * dz <= d * d && i !== boss && HP[i] > 0) out[c++] = i;
          }
        }
      } else {
        for (let i = 0, n = E.n; i < n; i++) {
          const dx = X[i] - x, dz = Z[i] - z, d = r + R[i];
          if (dx * dx + dz * dz <= d * d && i !== boss && HP[i] > 0) out[c++] = i;
        }
      }
      if (boss >= 0 && E.hp[boss] > 0) {
        const dx = E.x[boss] - x, dz = E.z[boss] - z, d = r + E.r[boss];
        if (dx * dx + dz * dz <= d * d) out[c++] = boss;
      }
      return c;
    },

    /** Up to k nearest living enemies within range (surface distance), sorted, in api.near. */
    nearest(x, z, range, k) {
      let c = 0;
      if (k > near.length) k = near.length;
      for (let i = 0; i < E.n; i++) {
        if (E.hp[i] <= 0) continue;
        const dx = E.x[i] - x, dz = E.z[i] - z, d = Math.sqrt(dx * dx + dz * dz) - E.r[i];
        if (d > range || (c === k && d >= nearD[c - 1])) continue;
        let j = c < k ? c++ : c - 1;
        while (j > 0 && nearD[j - 1] > d) { near[j] = near[j - 1]; nearD[j] = nearD[j - 1]; j--; }
        near[j] = i; nearD[j] = d;
      }
      return c;
    },

    /** true (and remembered) when this attack may hit enemy i again. */
    ready(i, atk, interval) {
      const k = E.slot[i] * ATTACK_COUNT + atk;
      if (run.time - hitTime[k] < interval - 1e-6) return false;
      hitTime[k] = run.time;
      return true;
    },
    /** true (and remembered) when this attack has not hit enemy i since time t0. */
    readySince(i, atk, t0) {
      const k = E.slot[i] * ATTACK_COUNT + atk;
      if (hitTime[k] >= t0) return false;
      hitTime[k] = run.time;
      return true;
    },

    /** Deals one hit. (kx, kz) = unit direction of the knockback, dist in metres. */
    hit(i, pct, kx, kz, dist) { D[0] = pct; D[1] = kx; D[2] = kz; D[3] = dist; api.deal(i); },
    deal(i) {
      const pct = D[0], kx = D[1], kz = D[2], dist = D[3];
      if (E.hp[i] <= 0) return;
      const s = run.stats;
      let amount = baseHit(s, pct), crit = false;
      if (s.crit > 0 && rng() < s.crit) {
        crit = true;
        amount *= s.critDmg;
        if (s.crit > 1 && rng() < s.crit - 1) amount *= GAME.crit.superMul;
      }
      E.hp[i] -= amount;
      E.flash[i] = 1;
      E.lastHit[i] = run.time;
      const k = dist * TYPES[E.type[i]].knock * GAME.knockback.decay;
      E.kx[i] += kx * k; E.kz[i] += kz * k;
      if (s.leech > 0) leechPool += amount * s.leech;
      hitEv.x = E.x[i]; hitEv.z = E.z[i]; hitEv.amount = amount; hitEv.crit = crit; hitEv.enemyIndex = i;
      bus.emit('hit', hitEv);
      if (E.hp[i] <= 0) api.kill(i);
    },

    /** Marks as dead (hp <= 0). The slot is freed by sweep() at the end of the step, so indices stay valid. */
    kill(i) {
      const isBoss = run.boss !== null && run.boss.index === i;
      E.hp[i] = 0;
      killEv.x = E.x[i]; killEv.z = E.z[i]; killEv.typeId = E.type[i]; killEv.level = E.level[i]; killEv.isBoss = isBoss;
      if (isBoss) { run.boss.x = E.x[i]; run.boss.z = E.z[i]; run.boss.hp = 0; }
      ctx.onKill(i, isBoss);
      bus.emit('kill', killEv);
      if (isBoss) {
        bossEv.typeId = E.type[i]; bossEv.x = E.x[i]; bossEv.z = E.z[i];
        bus.emit('bossDead', bossEv);
      }
    },

    /** Frees the slots of dead enemies and keeps run.boss.index pointing at the boss. */
    sweep() {
      for (let i = E.n - 1; i >= 0; i--) if (E.hp[i] <= 0) api.removeAt(i);
    },
    removeAt(i) {
      const last = E.n - 1;
      ctx.freeSlot(E.slot[i]);
      E.remove(i);
      if (run.boss) {
        if (run.boss.index === i) { run.boss.index = -1; ctx.onBossRemoved(); }
        else if (run.boss.index === last) run.boss.index = i;
      }
    },

    heal(amount) {
      const p = run.player, before = p.hp;
      if (p.hp <= 0) return 0;                       // a lethal hit is final, even if healing follows in the same step
      p.hp = Math.min(run.stats.maxHp, p.hp + amount);
      healEv.amount = p.hp - before;
      if (healEv.amount > 0) bus.emit('heal', healEv);
      return healEv.amount;
    },
    stepLeech(dt) {
      if (leechPool <= 0 || run.player.hp <= 0) return;
      const p = run.player, max = run.stats.maxHp;
      const d = Math.min(leechPool, GAME.player.leechPerSec * max * dt);
      leechPool = Math.min(leechPool - d, max);      // the store never holds more than one full life
      p.hp = Math.min(max, p.hp + d);
    },

    /** raw = enemy damage from the data. Returns the damage dealt (0 while invulnerable). */
    hurtPlayer(raw) {
      const p = run.player;
      if (p.invuln > 0 || p.hp <= 0) return 0;
      const d = playerDamage(raw, run.enrage.dmg, run.stats);
      p.hp -= d;
      if (p.hp <= 0) {
        if (run.charges.secondChance > 0) {
          run.charges.secondChance--;
          p.hp = GAME.secondChance.hp * run.stats.maxHp;
          p.invuln = GAME.secondChance.invuln;
          api.pushAll(GAME.secondChance.radius, GAME.secondChance.knock);
          bus.emit('secondChance', null);
        } else p.hp = 0;
      }
      playerEv.amount = d; playerEv.hp = p.hp;
      bus.emit('playerHit', playerEv);
      return d;
    },
    pushAll(radius, dist) {
      const p = run.player, n = api.query(p.x, p.z, radius, api.hits2);
      for (let q = 0; q < n; q++) {
        const i = api.hits2[q], dx = E.x[i] - p.x, dz = E.z[i] - p.z, d = Math.sqrt(dx * dx + dz * dz) || 1;
        const k = dist * GAME.knockback.decay * TYPES[E.type[i]].knock;
        E.kx[i] += dx / d * k; E.kz[i] += dz / d * k;
      }
    },
  };
  return api;
}
