// Boss brain: chase -> telegraph (1 s) -> attack -> pause. Four patterns, assignment per tier in the config.
import { GAME } from '../config/game.js';
import { TYPES, tierSet } from './enemyTypes.js';
import { RAD, wrap } from './attacks/shapes.js';

const B = GAME.boss, TAU = Math.PI * 2, PR = GAME.player.radius;

export function createBosses(ctx) {
  const { run, bus, rng, combat } = ctx;
  const E = run.enemies, X = run.enemyShots;
  const ev = { pattern: '', x: 0, z: 0, dirX: 0, dirZ: 0, duration: 0 };
  // One reused object; run.boss points at it while a boss lives.
  const b = {
    typeId: 0, index: -1, x: 0, z: 0, px: 0, pz: 0, hp: 0, maxHp: 0, yaw: 0,
    state: 'chase',          // 'chase' | 'telegraph' | 'attack'
    pattern: '', t: 0, wait: 0, next: 0,
    dirX: 0, dirZ: 1,        // charge direction, or middle of the ring gap
    ringR: 0, ringHit: false,
  };
  ctx.onBossRemoved = () => { run.boss = null; };

  // The boss stops just inside its own contact radius, otherwise it could never touch the player.
  const keepOff = (i) => PR + E.r[i] * B.contactScale - GAME.player.contactSlack;

  function pauseTime() { return B.pause * (b.hp < b.maxHp * B.enragedBelow ? B.enragedPause : 1); }

  function telegraph() {
    const list = B.patterns[run.tier], i = b.index, p = run.player;
    b.pattern = list[b.next % list.length]; b.next++;
    b.state = 'telegraph'; b.t = 0;
    let dx = p.x - E.x[i], dz = p.z - E.z[i];
    const d = Math.hypot(dx, dz) || 1;
    dx /= d; dz /= d;
    if (b.pattern === 'ring') {                               // gap up to 70 degrees beside the player: reachable in time
      const a = Math.atan2(dx, dz) + rng.range(-1, 1) * 70 * RAD;
      dx = Math.sin(a); dz = Math.cos(a);
    }
    b.dirX = dx; b.dirZ = dz;
    ev.pattern = b.pattern; ev.x = E.x[i]; ev.z = E.z[i]; ev.dirX = dx; ev.dirZ = dz; ev.duration = B.telegraph;
    bus.emit('telegraph', ev);
  }

  function attack() {
    const i = b.index;
    b.state = 'attack'; b.t = 0;
    if (b.pattern === 'radial') {
      const a0 = Math.atan2(b.dirX, b.dirZ);
      for (let k = 0; k < B.radial.shots; k++) {
        const s = X.add();
        if (s < 0) break;
        const a = a0 + k * TAU / B.radial.shots, sx = Math.sin(a), sz = Math.cos(a);
        X.x[s] = X.px[s] = E.x[i] + sx * E.r[i] * 0.6; X.z[s] = X.pz[s] = E.z[i] + sz * E.r[i] * 0.6;
        X.vx[s] = sx * B.radial.speed; X.vz[s] = sz * B.radial.speed;
        X.r[s] = B.radial.radius; X.dmg[s] = E.dmg[i]; X.life[s] = B.radial.life;
      }
      finish();
    } else if (b.pattern === 'summon') {
      const t = tierSet(run.tier, run.path).summon;
      for (let k = 0; k < B.summon.count; k++) {
        const a = k * TAU / B.summon.count;
        ctx.director.spawn(t.index, E.x[i] + Math.sin(a) * B.summon.dist, E.z[i] + Math.cos(a) * B.summon.dist);
      }
      finish();
    } else if (b.pattern === 'ring') { b.ringR = 0; b.ringHit = false; }
  }
  function finish() { b.state = 'chase'; b.t = 0; b.wait = pauseTime(); }

  return {
    state: b,
    begin(index, type) {
      b.index = index; b.typeId = type.index; b.hp = b.maxHp = E.maxHp[index];
      b.x = b.px = E.x[index]; b.z = b.pz = E.z[index]; b.yaw = E.yaw[index];
      b.state = 'chase'; b.pattern = ''; b.t = 0; b.wait = B.firstPause; b.next = 0; b.ringR = 0;
      run.boss = b;
    },

    step(dt) {
      if (run.boss && b.index >= 0 && E.hp[b.index] > 0) this.think(dt);
      this.stepShots(dt);
    },

    think(dt) {
      const i = b.index, p = run.player, half = GAME.arenaHalf - E.r[i];
      b.t += dt;
      const dx = p.x - E.x[i], dz = p.z - E.z[i], d = Math.hypot(dx, dz) || 1;
      if (b.state === 'chase') {
        const off = Math.abs(dx) > run.view.halfW || Math.abs(dz) > run.view.halfH;
        const speed = TYPES[b.typeId].speed * run.enrage.speed * (off ? B.catchUp : 1);
        const m = Math.min(speed * dt, Math.max(0, d - keepOff(i)));
        E.x[i] += dx / d * m; E.z[i] += dz / d * m;
        E.yaw[i] = Math.atan2(dx, dz);
        if (!off && b.t >= b.wait) telegraph();
      } else if (b.state === 'telegraph') {
        E.yaw[i] = Math.atan2(b.pattern === 'charge' ? b.dirX : dx, b.pattern === 'charge' ? b.dirZ : dz);
        if (b.t >= B.telegraph) attack();
      } else if (b.pattern === 'charge') {
        const m = B.charge.dist / B.charge.time * dt;
        E.x[i] += b.dirX * m; E.z[i] += b.dirZ * m;
        if (b.t >= B.charge.time) finish();
      } else if (b.pattern === 'ring') {
        b.ringR = B.ring.radius * Math.min(1, b.t / B.ring.time);
        if (!b.ringHit && Math.abs(d - b.ringR) <= PR + B.ring.width / 2) {
          const off = Math.abs(wrap(Math.atan2(dx, dz) - Math.atan2(b.dirX, b.dirZ)));
          if (off > B.ring.gap / 2 * RAD) { if (combat.hurtPlayer(E.dmg[i]) > 0) b.ringHit = true; }
        }
        if (b.t >= B.ring.time) { b.ringR = 0; finish(); }
      }
      E.x[i] = Math.max(-half, Math.min(half, E.x[i])); E.z[i] = Math.max(-half, Math.min(half, E.z[i]));
      if (b.state !== 'attack' || b.pattern !== 'charge') this.pushOutOfPlayer(i, p);      // a charge runs over the player
      b.px = E.px[i]; b.pz = E.pz[i]; b.x = E.x[i]; b.z = E.z[i]; b.hp = E.hp[i]; b.yaw = E.yaw[i];
    },
    pushOutOfPlayer(i, p) {                                   // the player disc is solid for the boss as well
      const dx = E.x[i] - p.x, dz = E.z[i] - p.z, d = Math.hypot(dx, dz) || 1, min = keepOff(i);
      if (d < min) { E.x[i] = p.x + dx / d * min; E.z[i] = p.z + dz / d * min; }
    },

    stepShots(dt) {
      const p = run.player;
      for (let s = X.n - 1; s >= 0; s--) {
        X.px[s] = X.x[s]; X.pz[s] = X.z[s];
        X.x[s] += X.vx[s] * dt; X.z[s] += X.vz[s] * dt; X.life[s] -= dt;
        const r = PR + X.r[s], dx = X.x[s] - p.x, dz = X.z[s] - p.z;
        if (dx * dx + dz * dz <= r * r && p.invuln <= 0) { combat.hurtPlayer(X.dmg[s]); X.remove(s); } else if (X.life[s] <= 0) X.remove(s);
      }
    },
  };
}
