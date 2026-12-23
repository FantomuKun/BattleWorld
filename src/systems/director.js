// Tier flow: spawns, kill bar, path choice, enrage, hold/freeze timers, boss trigger. GDD 4.3.
import { GAME } from '../config/game.js';
import { TYPES, tierSet, pickType } from './enemyTypes.js';

const T = GAME.tiers;

/** Writes the enrage factors for `s` seconds in the tier into out = { dmg, speed } [V]. */
export function enrageAt(s, out) {
  const { after, points, growth } = GAME.enrage;
  const e = s - after, last = points[points.length - 1];
  if (e <= 0) { out.dmg = out.speed = 1; return out; }
  if (e >= last[0]) {
    out.dmg = last[1] * Math.pow(growth[0], e - last[0]);
    out.speed = Math.min(last[2] * Math.pow(growth[1], e - last[0]), 1e4);
    return out;
  }
  let k = 1;
  while (e > points[k][0]) k++;
  const a = points[k - 1], b = points[k], f = (e - a[0]) / (b[0] - a[0]);
  out.dmg = a[1] + (b[1] - a[1]) * f;
  out.speed = a[2] + (b[2] - a[2]) * f;
  return out;
}

export function createDirector(ctx) {
  const { run, bus, rng, combat } = ctx;
  const E = run.enemies, slots = new Int32Array(E.capacity);
  const bossEv = { typeId: 0, x: 0, z: 0 };
  let freeN = 0, nextId = 1, pending = 0;

  ctx.freeSlot = (s) => { slots[freeN++] = s; };

  const api = {
    get pending() { return pending; },
    set pending(v) { pending = v; },

    /** Empties the enemy pool and gives all slots back. */
    clearEnemies() {
      E.clear(); pending = 0; freeN = 0;
      for (let i = E.capacity - 1; i >= 0; i--) slots[freeN++] = i;
      combat.hitTime.fill(-1e9);
    },
    resetIds() { nextId = 1; },

    spawn(type, x, z) {
      const i = E.add();
      if (i < 0) return -1;
      const t = TYPES[type], half = GAME.arenaHalf - t.radius, tier = t.tier;
      E.x[i] = E.px[i] = Math.max(-half, Math.min(half, x));
      E.z[i] = E.pz[i] = Math.max(-half, Math.min(half, z));
      E.hp[i] = E.maxHp[i] = t.hp * T.hpMul[tier] * (t.boss ? T.bossHpMul[tier] : 1);
      E.dmg[i] = t.dmg * T.dmgMul[tier];
      E.type[i] = type; E.level[i] = t.level; E.r[i] = t.radius;
      E.flash[i] = 0; E.lastHit[i] = -1e9; E.hitCd[i] = 0; E.slowT[i] = 0;
      E.kx[i] = E.kz[i] = 0;
      E.phase[i] = rng() * 1.6;
      E.yaw[i] = Math.atan2(run.player.x - x, run.player.z - z);
      E.id[i] = nextId++;
      E.slot[i] = slots[--freeN];
      combat.clearSlot(E.slot[i]);
      return i;
    },

    /**
     * Random point for a body of radius r on a rectangle around the screen; out.x / out.z. Only the parts of the four sides that
     * lie in the arena count, so every point is valid: not visible yet and not outside. In a corner two sides are left.
     */
    edgePoint(out, margin, r) {
      const p = run.player, lim = GAME.arenaHalf - r, m = Math.max(margin, r);
      const w = Math.min(run.view.halfW + m, lim), h = Math.min(run.view.halfH + m, lim);       // at least one side of each pair fits
      const x0 = Math.max(-lim, p.x - w), x1 = Math.min(lim, p.x + w), z0 = Math.max(-lim, p.z - h), z1 = Math.min(lim, p.z + h);
      const top = p.z - h >= -lim ? x1 - x0 : 0, bottom = p.z + h <= lim ? x1 - x0 : 0, left = p.x - w >= -lim ? z1 - z0 : 0, right = p.x + w <= lim ? z1 - z0 : 0;
      let u = rng() * (top + bottom + left + right);
      if (u < top) { out.x = x0 + u; out.z = p.z - h; return; }
      if ((u -= top) < bottom) { out.x = x0 + u; out.z = p.z + h; return; }
      if ((u -= bottom) < left) { out.x = p.x - w; out.z = z0 + u; return; }
      out.x = right > 0 ? p.x + w : p.x - w; out.z = z0 + Math.min(u - (right > 0 ? left : 0), z1 - z0);
    },

    /** Tier 1 opens slowly, so that a new player has time to look around: limit of living enemies. */
    introLimit() { return run.tier === 1 ? T.intro.count + Math.floor(run.time * T.intro.perSecond) : Infinity; },
    pickCurrent(cur) {
      let t = pickType(cur, rng);
      for (let k = 0; run.tier === 1 && run.time < T.intro.from[t.role] && k < 50; k++) t = pickType(cur, rng);
      return t;
    },
    pick() {
      const cur = tierSet(run.tier, run.path), prev = tierSet(run.tier - 1, run.path);
      return api.pickCurrent(prev && rng() < T.prevTierShare ? prev : cur).index;
    },
    spawnAtEdge() {
      return api.spawnOutside(api.pick());
    },
    spawnOutside(type) {
      api.edgePoint(pt, rng.range(T.spawnMargin[0], T.spawnMargin[1]), TYPES[type].radius);
      return api.spawn(type, pt.x, pt.z);
    },
    recycle(i) {                                              // left far behind: come back at the edge
      api.edgePoint(pt, T.spawnMargin[0], E.r[i]);
      E.x[i] = E.px[i] = pt.x; E.z[i] = E.pz[i] = pt.z; E.kx[i] = E.kz[i] = 0;
    },

    /** Starts a tier: new set of enemies, bar at zero. visible = place them on screen (transition). */
    startTier(tier, visible) {
      run.tier = tier;
      if (tier === T.pathFrom) run.path = rng() < 0.5 ? 'sea' : 'land';
      if (tier > T.pathTo + 1) run.path = null;               // tier 15 still mixes in tier 14 of the path
      run.kills = 0; run.killTarget = T.killTarget[tier];
      run.tierTime = 0; run.boss = null; enrageAt(0, run.enrage);
      api.clearEnemies();
      const cur = tierSet(tier, run.path);
      const count = Math.min(T.startCount, api.introLimit());
      for (let k = 0; k < count; k++) {
        if (visible) {
          const a = (k + rng() * 0.8) / T.startCount * Math.PI * 2;
          const f = rng.range(0.75, 1.05), t = pickType(cur, rng), p = run.player, lim = GAME.arenaHalf - t.radius;
          let x = Math.sin(a) * run.view.halfW * f, z = Math.cos(a) * run.view.halfH * f;
          const d = Math.hypot(x, z), s = d < T.startDist ? T.startDist / d : 1;      // never on top of the player
          x *= s; z *= s;
          if (Math.abs(p.x + x) > lim) x = -x;                        // beyond the border: same place on the other side
          if (Math.abs(p.z + z) > lim) z = -z;
          api.spawn(t.index, p.x + x, p.z + z);
        } else api.spawnOutside(api.pickCurrent(cur).index);
      }
    },

    /** Called by combat for every kill. */
    onKill(i, isBoss) {
      if (isBoss) return;
      run.totalKills++;
      pending += T.spawnsPerKill;
      if (run.boss || run.holdT > 0) return;                  // hold: the bar stands still
      run.kills += TYPES[E.type[i]].tier === run.tier ? 1 : T.prevTierKill;
      if (run.kills > run.killTarget) run.kills = run.killTarget;
    },

    spawnBoss() {
      const t = tierSet(run.tier, run.path).boss;
      api.edgePoint(pt, 1, t.radius);
      if (E.n === E.capacity) return;
      const i = api.spawn(t.index, pt.x, pt.z);
      ctx.bosses.begin(i, t);
      run.tierTime = 0;                                       // the enrage timer starts anew [S]
      enrageAt(0, run.enrage);
      bossEv.typeId = t.index; bossEv.x = E.x[i]; bossEv.z = E.z[i];
      bus.emit('bossSpawn', bossEv);
    },

    step(dt) {
      if (run.freezeT > 0) run.freezeT = Math.max(0, run.freezeT - dt);
      if (run.holdT > 0) run.holdT = Math.max(0, run.holdT - dt);
      else run.tierTime += dt;
      enrageAt(run.tierTime, run.enrage);

      const alive = E.n - (run.boss ? 1 : 0);                 // the boss does not count
      const max = Math.min(run.boss ? T.bossMaxAlive : T.maxAlive[run.tier], api.introLimit()), min = Math.min(T.startCount, max);
      if (alive + pending < min) pending = min - alive;
      if (pending > max - alive) pending = Math.max(0, max - alive);
      for (let k = 0; k < T.spawnsPerStep && pending > 0; k++, pending--) if (api.spawnAtEdge() < 0) break;

      if (!run.boss && !run.tierDone && run.kills >= run.killTarget) {
        bus.emit('tierFull', null);
        if (tierSet(run.tier, run.path).boss) api.spawnBoss();
        else run.tierDone = true;
      }
    },
  };
  const pt = { x: 0, z: 0 };
  ctx.recycle = api.recycle;
  api.clearEnemies();
  return api;
}
