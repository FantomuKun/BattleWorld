// The 15 attacks and 18 fusions. Each handler gets (st, d, dt): st = state of this attack, d = its definition.
// st.a / st.pa  current and previous angle (views interpolate)      st.r / st.pr  current and previous radius
// st.t          running time of a cast, -1 = idle                   st.t0         run.time when the cast began
import { DEFS, DEF_BY_ID, SHOT } from './defs.js';
import { createShots } from './shots.js';
import { createShapes, RAD, wrap } from './shapes.js';

const TAU = Math.PI * 2;

export function createAttacks(ctx) {
  const { run, bus, rng, combat } = ctx;
  const E = run.enemies;
  const fxEv = { attackId: '', x: 0, z: 0, dirX: 0, dirZ: 0, radius: 0, angle: 0, duration: 0 };
  ctx.fx = (atk, x, z, dirX, dirZ, radius, angle, duration) => {
    fxEv.attackId = DEFS[atk].id; fxEv.x = x; fxEv.z = z; fxEv.dirX = dirX; fxEv.dirZ = dirZ;
    fxEv.radius = radius; fxEv.angle = angle; fxEv.duration = duration;
    bus.emit('attackFx', fxEv);
  };
  const shots = createShots(ctx), shape = createShapes(ctx);
  const { fire } = shots;

  const states = DEFS.map((d) => ({ id: d.id, index: d.index, active: false, cd: 0, cd2: 0, t: -1, t0: 0, a: 0, pa: 0, r: 0, pr: 0, base: 0, side: 1, count: 0, on: false, on2: false }));
  const reset = (st) => { st.active = false; st.cd = 0; st.cd2 = 0; st.t = -1; st.t0 = 0; st.a = st.pa = 0; st.r = st.pr = 0; st.base = 0; st.side = 1; st.count = 0; st.on = false; };

  const P = run.player;
  const facing = () => Math.atan2(P.dirX, P.dirZ);
  const size = () => run.stats.size;
  /** Counts the cooldown down; true once per (cooldown / attack speed). */
  function due(st, cooldown, dt) {
    st.cd -= dt * run.stats.atkSpeed;
    if (st.cd > 0) return false;
    st.cd += cooldown;
    if (st.cd < 0) st.cd = 0;
    return true;
  }
  function due2(st, cooldown, dt) {
    st.cd2 -= dt * run.stats.atkSpeed;
    if (st.cd2 > 0) return false;
    st.cd2 = cooldown;
    return true;
  }
  const waitForTarget = (st) => { st.cd = 0; };              // nothing in range: stay loaded

  function cone(d, yaw, range, deg, pct, duration = 0.28) {
    shape.sector(P.x, P.z, yaw, range, deg * RAD / 2, d.index, pct);
    ctx.fx(d.index, P.x, P.z, Math.sin(yaw), Math.cos(yaw), range, deg * RAD, duration);
  }

  /** Shots at the nearest enemies, one per projectile; surplus shots fan out around the first target. */
  function volleyAtNearest(st, d, kind, n, targets, setup) {
    const range = d.range * size(), c = combat.nearest(P.x, P.z, range, targets);
    if (!c) { waitForTarget(st); return 0; }
    const speed = d.speed * run.stats.projSpeed;
    for (let k = 0; k < n; k++) {
      const e = combat.near[(k + st.count) % c];
      let yaw = Math.atan2(E.x[e] - P.x, E.z[e] - P.z);
      const lap = Math.floor(k / c);
      if (lap > 0) yaw += (lap % 2 ? 1 : -1) * Math.ceil(lap / 2) * (d.spread ?? 6) * RAD;
      const sx = Math.sin(yaw), sz = Math.cos(yaw);
      const i = fire(kind, d.index, d.pct, P.x + sx * 0.5, P.z + sz * 0.5, sx, sz, speed, d.radius * size(), range / speed);
      if (i >= 0 && setup) setup(i, d);
    }
    return c;
  }
  const S = run.shots;
  const asNeedle = (i, d) => { S.hits[i] = d.hits; };
  const asBall = (i, d) => { S.bounces[i] = d.bounces; S.range[i] = d.range * size(); S.life[i] += 0.3; if (d.knock) S.kb[i] = d.knock; };
  const asSalvo = (i, d) => { S.hits[i] = d.hits; S.blast[i] = d.blast * size(); };
  const proj = () => run.stats.projectiles;

  function orbit(st, d, dt) {
    st.pa = st.a; st.a += d.spin * RAD * run.stats.atkSpeed * dt; st.r = d.range * size(); st.count = d.balls + proj() - 1;
    if (st.a > TAU) { st.a -= TAU; st.pa -= TAU; }
    const iv = d.cooldown / run.stats.atkSpeed;
    for (let k = 0; k < st.count; k++) {
      const a = st.a + k * TAU / st.count;
      shape.touch(P.x + Math.sin(a) * st.r, P.z + Math.cos(a) * st.r, d.radius * size(), d.index, d.pct, iv, P.x, P.z);
    }
  }

  function tentacles(st, d, dt, kb) {
    st.r = d.range * size();
    if (st.t < 0) {
      if (!due(st, d.cooldown, dt)) return;
      st.t = 0; st.t0 = run.time; st.base = facing(); st.side = -st.side; st.a = st.pa = -d.swing * RAD / 2 * st.side;
      ctx.fx(d.index, P.x, P.z, P.dirX, P.dirZ, st.r, d.swing * RAD, d.time);
    } else st.cd -= dt * run.stats.atkSpeed;                  // the cooldown also runs during the swing
    st.t += dt * Math.max(1, run.stats.atkSpeed);
    const k = Math.min(1, st.t / d.time), e = k * k * (3 - 2 * k), half = d.swing * RAD / 2;
    st.pa = st.a; st.a = (-half + 2 * half * e) * st.side;
    for (let s = -1; s <= 1; s += 2) {                        // mirrored arms at the player's left and right
      const mid = st.base + s * Math.PI / 2;
      shape.sweep(P.x, P.z, mid + st.pa * s, mid + st.a * s, st.r, d.radius * size(), d.index, d.pct, kb, st.t0, 0);
    }
    if (k >= 1) st.t = -1;
  }

  /** Rotating bars. A full turn takes d.period; every arm hits an enemy once per pass. */
  function bars(st, d, dt) {
    const w = TAU / d.period * run.stats.atkSpeed;
    st.pa = st.a; st.a += w * dt; st.r = d.length * size(); st.count = d.arms;
    const iv = d.period / d.arms / run.stats.atkSpeed * 0.6;
    for (let k = 0; k < d.arms; k++) {
      const o = k * TAU / d.arms;
      shape.sweep(P.x, P.z, st.pa + o, st.a + o, st.r, d.width / 2 * size(), d.index, d.pct, 0.3, -1, iv);
    }
    if (st.a > TAU) { st.a -= TAU; st.pa -= TAU; }
  }

  function spin(st, d, dt) {
    st.pa = st.a; st.a += d.spin * RAD * dt;
    if (st.a > TAU) { st.a -= TAU; st.pa -= TAU; }
  }
  function fourCones(st, d, range, pct) {
    for (let k = 0; k < 4; k++) shape.sector(P.x, P.z, st.a + Math.PI / 4 + k * Math.PI / 2, range, d.angle * RAD / 2, d.index, pct);
  }

  function radiation(st, d, dt) {
    spin(st, d, dt);
    st.t = (st.t < 0 ? 0 : st.t) + dt;
    st.pr = st.r || d.range * size();
    st.r = (d.range + d.pulse * Math.sin(st.t / d.pulseTime * TAU)) * size();   // breathing ring
    if (!due(st, d.cooldown, dt)) return;
    shape.ring(P.x, P.z, st.r, d.width * size(), d.index, d.pct);
    fourCones(st, d, d.coneRange * size(), d.pct * d.coneMul);
    if (d.areaMul) shape.sector(P.x, P.z, 0, st.r, Math.PI, d.index, d.pct * d.areaMul, 0);
    ctx.fx(d.index, P.x, P.z, 0, 1, st.r, TAU, 0.25);
  }

  function bastion(st, d, dt) {                               // closed all-round cone: longer in front, shorter behind
    if (!due(st, d.cooldown, dt)) return;
    const f = facing(), s = size();
    st.base = f;
    cone(d, f, d.front * s, 90, d.pct);
    cone(d, f + Math.PI / 2, d.side * s, 90, d.pct);
    cone(d, f + Math.PI, d.back * s, 90, d.pct);
    cone(d, f - Math.PI / 2, d.side * s, 90, d.pct);
  }

  function squadron(st, d, dt) {                              // staggered gliders crossing the whole screen
    if (!due(st, d.cooldown, dt)) return;
    const reach = Math.sqrt(run.view.halfW * run.view.halfW + run.view.halfH * run.view.halfH) + 1.5, c = combat.nearest(P.x, P.z, reach, 1);
    const e = combat.near[0], yaw = c ? Math.atan2(E.x[e] - P.x, E.z[e] - P.z) : rng() * TAU;
    const sx = Math.sin(yaw), sz = Math.cos(yaw), n = d.count + proj() - 1, v = d.speed * run.stats.projSpeed;
    for (let k = 0; k < n; k++) {
      const row = Math.ceil(k / 2), side = (k % 2 ? 1 : -1) * row * 1.3, back = reach + row * 1.0;
      fire(SHOT.fleet, d.index, d.pct, P.x - sx * back + sz * side, P.z - sz * back - sx * side, sx, sz, v, d.radius * size(), (reach + back) / v);
    }
    ctx.fx(d.index, P.x, P.z, sx, sz, reach, 0, 0.3);
  }

  const H = {
    Projectile(st, d, dt) { if (due(st, d.cooldown, dt)) volleyAtNearest(st, d, SHOT.basic, proj(), proj(), null); },
    Aura(st, d, dt) {
      st.r = d.range * size();
      if (due(st, d.cooldown, dt)) { shape.sector(P.x, P.z, 0, st.r, Math.PI, d.index, d.pct, 0); ctx.fx(d.index, P.x, P.z, 0, 1, st.r, TAU, 0.2); }
    },
    Clone(st, d, dt) {
      if (!due(st, d.cooldown, dt)) return;
      const c = combat.nearest(P.x, P.z, 20, 1), e = combat.near[0];
      const yaw = c ? Math.atan2(E.x[e] - P.x, E.z[e] - P.z) : rng() * TAU;
      fire(SHOT.clone, d.index, d.pct, P.x, P.z, Math.sin(yaw), Math.cos(yaw), d.speed * run.stats.projSpeed, d.radius * size(), d.life);
    },
    Bounce(st, d, dt) { if (due(st, d.cooldown, dt)) volleyAtNearest(st, d, SHOT.bounce, proj(), proj(), asBall); },
    Orbit(st, d, dt) { orbit(st, d, dt); },
    Breath(st, d, dt) { if (due(st, d.cooldown, dt)) cone(d, facing(), d.range * size(), d.angle, d.pct); },
    Tentacle(st, d, dt) { tentacles(st, d, dt, 0.15); },
    Tail(st, d, dt) { if (due(st, d.cooldown, dt)) cone(d, facing() + Math.PI, d.range * size(), d.angle, d.pct); },
    Wings(st, d, dt) {
      if (!due(st, d.cooldown, dt)) return;
      cone(d, facing() + Math.PI / 2, d.range * size(), d.angle, d.pct);
      cone(d, facing() - Math.PI / 2, d.range * size(), d.angle, d.pct);
    },
    'Rapid Fire'(st, d, dt) { if (due(st, d.cooldown, dt)) { st.count++; volleyAtNearest(st, d, SHOT.basic, proj(), d.targets, null); } },
    Pulse(st, d, dt) {
      st.pr = st.r;
      if (st.t < 0) {
        if (!due(st, d.cooldown, dt)) return;
        st.t = 0; st.t0 = run.time; st.r = st.pr = 0;
        ctx.fx(d.index, P.x, P.z, 0, 1, d.range * size(), TAU, d.time);
      } else st.cd -= dt * run.stats.atkSpeed;
      st.t += dt;
      const k = Math.min(1, st.t / d.time);
      st.r = d.range * size() * k;
      shape.sector(P.x, P.z, 0, st.r, Math.PI, d.index, d.pct, d.knock, st.t0);
      if (k >= 1) { st.t = -1; st.r = st.pr = 0; }
    },
    Ring(st, d, dt) {
      st.r = d.range * size();
      if (due(st, d.cooldown, dt)) { shape.ring(P.x, P.z, st.r, d.width * size(), d.index, d.pct); ctx.fx(d.index, P.x, P.z, 0, 1, st.r, TAU, 0.2); }
    },
    'Sharp Shot'(st, d, dt) { if (due(st, d.cooldown, dt)) volleyAtNearest(st, d, SHOT.sharp, proj(), 1, asNeedle); },
    Fleet: squadron,
    Ray(st, d, dt) {
      spin(st, d, dt); st.r = d.range * size();
      if (due(st, d.cooldown, dt)) { fourCones(st, d, st.r, d.pct); ctx.fx(d.index, P.x, P.z, 0, 1, st.r, TAU, 0.2); }
    },

    Bastion: bastion,
    'Armed Nef': squadron,
    Radiation: radiation,
    'Barrage Fire'(st, d, dt) { if (due(st, d.cooldown, dt)) { st.count++; volleyAtNearest(st, d, SHOT.sharp, proj(), d.targets, asNeedle); } },
    Repulsion(st, d, dt) { tentacles(st, d, dt, d.knock); },
    'Impact Salvo'(st, d, dt) { if (due(st, d.cooldown, dt)) { st.count++; volleyAtNearest(st, d, SHOT.sharp, proj(), d.targets, asSalvo); } },
    Burst(st, d, dt) {
      orbit(st, d, dt);
      if (!due2(st, d.fireEvery, dt)) return;
      const v = d.shotSpeed * run.stats.projSpeed;
      for (let k = 0; k < st.count; k++) {
        const a = st.a + k * TAU / st.count, sx = Math.sin(a), sz = Math.cos(a);
        fire(SHOT.basic, d.index, d.pct, P.x + sx * st.r, P.z + sz * st.r, sx, sz, v, d.shotRadius * size(), d.shotRange * size() / v);
      }
      ctx.fx(d.index, P.x, P.z, 0, 1, st.r, TAU, 0.2);
    },
    Citadel(st, d, dt) {
      bastion(st, d, dt);
      st.pa = st.a; st.a += d.plateSpin * RAD * dt; st.count = d.plates; st.r = d.auraRange * size();
      if (st.a > TAU) { st.a -= TAU; st.pa -= TAU; }
      if (due2(st, d.auraEvery, dt)) shape.sector(P.x, P.z, 0, st.r, Math.PI, d.index, d.pct * d.auraMul, 0);
      const X = run.enemyShots;                               // the plates stop boss projectiles
      for (let i = X.n - 1; i >= 0; i--) {
        const dx = X.x[i] - P.x, dz = X.z[i] - P.z, dist = Math.sqrt(dx * dx + dz * dz);
        if (Math.abs(dist - d.plateDist * size()) > 0.35) continue;
        const step = TAU / d.plates, off = wrap(Math.atan2(dx, dz) - st.a), nearest = off - Math.round(off / step) * step;
        if (Math.abs(nearest) <= d.plateArc * RAD / 2) X.remove(i);
      }
    },
    'Stasis Field'(st, d, dt) {
      st.r = d.range * size();
      const c = combat.query(P.x, P.z, st.r, combat.hits);
      for (let q = 0; q < c; q++) E.slowT[combat.hits[q]] = 0.2;
      if (due(st, d.cooldown, dt)) { shape.ring(P.x, P.z, st.r, d.width * size(), d.index, d.pct); ctx.fx(d.index, P.x, P.z, 0, 1, st.r, TAU, 0.2); }
    },
    Sentinel(st, d, dt) {
      spin(st, d, dt * run.stats.atkSpeed); st.r = d.range * size(); st.count = d.count + proj() - 1;
      const iv = d.cooldown / run.stats.atkSpeed, shoot = due2(st, d.fireEvery, dt), v = d.shotSpeed * run.stats.projSpeed;
      for (let k = 0; k < st.count; k++) {
        const a = st.a + k * TAU / st.count, x = P.x + Math.sin(a) * st.r, z = P.z + Math.cos(a) * st.r;
        shape.touch(x, z, d.radius * size(), d.index, d.pct, iv, P.x, P.z);
        if (!shoot || !combat.nearest(x, z, d.shotRange * size(), 1)) continue;
        const e = combat.near[0], dx = E.x[e] - x, dz = E.z[e] - z, l = Math.sqrt(dx * dx + dz * dz) || 1;
        fire(SHOT.basic, d.index, d.pct * d.shotMul, x, z, dx / l, dz / l, v, d.shotRadius * size(), d.shotRange * size() / v);
      }
    },
    Bar: bars,
    Cross: bars,
    Cardinal(st, d, dt) {
      bars(st, d, dt);
      if (due(st, d.cooldown, dt)) { fourCones(st, d, d.coneRange * size(), d.pct * d.coneMul); ctx.fx(d.index, P.x, P.z, 0, 1, d.coneRange * size(), TAU, 0.2); }
    },
    Laser(st, d, dt) {
      const len = d.range * size(), c = combat.nearest(P.x, P.z, len, 1);
      st.pa = st.a; st.r = len;
      if (!c) { st.on = false; if (st.cd > 0) st.cd -= dt * run.stats.atkSpeed; return; }
      const e = combat.near[0], want = Math.atan2(E.x[e] - P.x, E.z[e] - P.z), diff = wrap(want - st.a);
      if (!st.on) { st.a = st.pa = want; st.on = true; }
      else { const m = d.turn * RAD * dt; st.a += Math.max(-m, Math.min(m, diff)); }
      if (due(st, d.cooldown, dt)) {
        shape.beam(P.x, P.z, st.a, len, d.width / 2 * size(), d.pct);
        ctx.fx(d.index, P.x, P.z, Math.sin(st.a), Math.cos(st.a), len, 0, 0.2);
      }
    },
    Knock(st, d, dt) { if (due(st, d.cooldown, dt)) volleyAtNearest(st, d, SHOT.bounce, proj(), proj(), asBall); },
    Volley(st, d, dt) {
      if (!due(st, d.cooldown, dt)) return;
      const range = d.range * size();
      if (!combat.nearest(P.x, P.z, range, 1)) { waitForTarget(st); return; }
      const e = combat.near[0], mid = Math.atan2(E.x[e] - P.x, E.z[e] - P.z), n = d.count + proj() - 1, v = d.speed * run.stats.projSpeed;
      for (let k = 0; k < n; k++) {
        const a = mid + (k / (n - 1) - 0.5) * d.fan * RAD, sx = Math.sin(a), sz = Math.cos(a);
        const i = fire(SHOT.basic, d.index, d.pct, P.x + sx * 0.5, P.z + sz * 0.5, sx, sz, v, d.radius * size(), range / v);
        if (i >= 0) S.hits[i] = d.hits;
      }
    },
    Helios(st, d, dt) {
      spin(st, d, dt); st.r = d.range * size();
      if (due(st, d.cooldown, dt)) { fourCones(st, d, st.r, d.pct); ctx.fx(d.index, P.x, P.z, 0, 1, st.r, TAU, 0.2); }
    },
    Irradiation: radiation,
  };
  const handlers = DEFS.map((d) => H[d.id]);

  return {
    states,
    shots,
    reset() { for (const st of states) reset(st); },
    step(dt) {
      for (let i = 0; i < states.length; i++) states[i].on2 = false;
      for (let i = 0; i < run.attacks.length; i++) {
        const d = DEF_BY_ID[run.attacks[i].id], st = states[d.index];
        st.active = true; st.on2 = true;
        handlers[d.index](st, d, dt);
      }
      for (let i = 0; i < states.length; i++) if (states[i].active && !states[i].on2) reset(states[i]);   // consumed by a fusion
      shots.step(dt);
    },
  };
}
