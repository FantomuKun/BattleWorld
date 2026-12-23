// Visuals of all attacks, fusions, boss telegraphs and the shock ring of the tier change.
// Lasting shapes come from run.attackStates, short ones from the attackFx event.
import { createPool } from '../core/pools.js';
import { modelMaterial, lerp } from '../engine/shading.js';
import { DEFS, DEF_BY_ID } from '../systems/attacks/defs.js';
import { GAME } from '../config/game.js';
import { createInstances, POSE } from './instanced.js';
import { createZones } from './zones.js';

const TAU = Math.PI * 2, RAD = Math.PI / 180;
const SHOT_MODEL = ['proj_basic', 'proj_sharp', 'proj_bounce', 'proj_clone', 'proj_fleet'];      // order of SHOT in defs.js
const SHOT_SCALE = [1 / 0.12, 1.3 / 0.12, 1 / 0.2, 1 / 0.4, 1.7 / 0.4];                          // model scale per metre of hit radius
const CONE = 1, WAVE = 2;
const FX_STYLE = DEFS.map((d) => (['Breath', 'Tail', 'Wings', 'Bastion', 'Citadel'].includes(d.id) ? CONE : d.id === 'Impact Salvo' ? WAVE : 0));

export function create(scene, assets, bus) {
  const front = modelMaterial({ lift: 4, shade: 0.12 }), low = modelMaterial({ lift: 3, shade: 0.25 });
  const zones = createZones(scene);
  const make = (id, cap, body = front) => createInstances(scene, assets.get(id), cap, { body, order: 21 });
  const shots = SHOT_MODEL.map((id, k) => make(id, [GAME.maxShots, 256, 96, 32, 64][k]));
  const orbs = make('proj_orb', 64), gliders = make('proj_fleet', 32), bars = make('weapon_bar', 4, low), tentacle = make('weapon_tentacle_segment', 48, low);
  const plates = make('weapon_shield_plate', 8, low), enemyShots = make('proj_enemy', GAME.maxEnemyShots);
  const all = [...shots, orbs, gliders, bars, tentacle, plates, enemyShots];

  const F = createPool(48, { style: 'i32', x: 'f32', z: 'f32', yaw: 'f32', r: 'f32', half: 'f32', t: 'f32', dur: 'f32' });
  const tick = new Float32Array(DEFS.length);                                  // 1 right after a cast, falls to 0
  const offs = [
    bus.on('attackFx', (e) => {
      const d = DEF_BY_ID[e.attackId], style = FX_STYLE[d.index];
      tick[d.index] = 1;
      if (!style) return;
      const i = F.add();
      if (i < 0) return;
      F.style[i] = style; F.x[i] = e.x; F.z[i] = e.z; F.yaw[i] = Math.atan2(e.dirX, e.dirZ); F.r[i] = e.radius; F.half[i] = e.angle / 2; F.t[i] = 0; F.dur[i] = e.duration;
    }),
    bus.on('runStart', () => { F.clear(); tick.fill(0); }),
    bus.on('tierUp', () => { F.clear(); }),
  ];
  let last = 0;

  // Centre, interpolation and size of the current frame. Shared instead of passed on: numbers handed to functions that are
  // picked at run time would each become an object.
  const at = { x: 0.5, z: 0.5, al: 0.5, size: 0.5 };
  // ---- lasting shapes per attack -----------------------------------------------------------------
  const angle = (st, al) => lerp(st.pa, st.a, al);
  function orbit(st, target, scale, turn) {
    const { x, z, al } = at;
    const a0 = angle(st, al);
    for (let k = 0; k < st.count; k++) { const a = a0 + k * TAU / st.count; target.add(x + Math.sin(a) * st.r, 0.3, z + Math.cos(a) * st.r, a + turn, scale); }
  }
  function cones(st, d, r, alpha) {
    const { x, z, al } = at;
    const a = angle(st, al) + Math.PI / 4;
    for (let k = 0; k < 4; k++) zones.sector(x, z, a + k * Math.PI / 2, r, d.angle * RAD / 2, alpha + 0.14 * tick[d.index]);
  }
  function ring(st, d, alpha) { const { x, z, al, size } = at; zones.ring(x, z, st.pr ? lerp(st.pr, st.r, al) : st.r, d.width * size * (1 + 0.35 * tick[d.index]), alpha + 0.15 * tick[d.index]); }
  function barModel(st, d) {
    const { x, z, al, size } = at;
    const a = angle(st, al);
    for (let k = 0; k < d.arms / 2; k++) {
      const yaw = a + k * Math.PI / 2;
      bars.addScaled(x, 0.35, z, yaw, size * 1.15, 1, st.r / 3);
      for (let s = 0; s < 2; s++) zones.sector(x, z, yaw + s * Math.PI - 0.22, st.r, 0.22, 0.2, 0, 0);        // trail behind the arm
    }
  }
  function arms(st, d, size) {
    const { x, z, al } = at;
    if (st.t < 0) return;
    const n = 11, a = angle(st, al), k = Math.min(1, st.t / d.time), fade = Math.min(1, k * 6, (1 - k) * 6 + 0.25), step = (st.r - 0.35) / n;
    for (let s = -1; s <= 1; s += 2) {
      const mid = st.base + s * Math.PI / 2;
      let px = x + Math.sin(mid) * 0.35, pz = z + Math.cos(mid) * 0.35;
      for (let j = 0; j < n; j++) {                                                                          // the tip lags behind: a whip
        const u = j / (n - 1), yaw = mid + (a - st.side * 0.55 * u * u * Math.sin(Math.PI * k)) * s;
        const nx = px + Math.sin(yaw) * step, nz = pz + Math.cos(yaw) * step, w = size * (1.35 - 0.75 * u);
        tentacle.addScaled((px + nx) / 2, 0.1, (pz + nz) / 2, yaw, w, w, step / 0.36, fade);
        px = nx; pz = nz;
      }
    }
  }
  const draw = {
    Aura(st, d) { const { x, z } = at; zones.sector(x, z, 0, st.r, Math.PI, 0.20 + 0.12 * tick[d.index]); },
    Orbit(st, d) { const { size } = at; orbit(st, orbs, size, 0); },
    Tentacle(st, d) { arms(st, d, at.size); },
    Pulse(st, d) {
      const { x, z, al, size } = at;
      if (st.t < 0) return;
      const r = lerp(st.pr, st.r, al), k = r / (d.range * size);
      zones.ring(x, z, r, 0.5 * (1.2 - k), 0.85 * (1.15 - k)); zones.sector(x, z, 0, r, Math.PI, 0.18 * (1 - k), 0, 0);
    },
    Ring(st, d) { ring(st, d, 0.72); },
    Ray(st, d) { cones(st, d, st.r, 0.30); },
    Radiation(st, d) { const { size } = at; ring(st, d, 0.72); cones(st, d, d.coneRange * size, 0.30); },
    Irradiation(st, d) {
      const { x, z, al, size } = at;
      zones.sector(x, z, 0, lerp(st.pr, st.r, al), Math.PI, 0.16 + 0.10 * tick[d.index], 0, 0);
      ring(st, d, 0.8); cones(st, d, d.coneRange * size, 0.28);
    },
    Repulsion(st, d) {
      const { x, z, size } = at;
      arms(st, d, size * 1.15);
      if (st.t >= 0) { const k = Math.min(1, st.t / d.time); zones.ring(x, z, st.r * k, 0.22, 0.55 * (1 - k)); }
    },
    Burst(st, d) { const { size } = at; orbit(st, orbs, size * (1 + 0.3 * tick[d.index]), 0); },
    Citadel(st, d) {
      const { x, z, al, size } = at;
      zones.sector(x, z, 0, st.r, Math.PI, 0.20);
      const a0 = angle(st, al), D = d.plateDist * size;
      for (let k = 0; k < d.plates; k++) { const a = a0 + k * TAU / d.plates; plates.add(x + Math.sin(a) * D, 0.1, z + Math.cos(a) * D, a, 1.15 * size); }
    },
    'Stasis Field'(st, d) {
      const { x, z } = at;
      zones.sector(x, z, 0, st.r, Math.PI, 0.16, 1, 0); ring(st, d, 0.72);
      zones.ring(x, z, st.r * (1 - (last * 0.35) % 0.7), 0.06, 0.4);                                        // slow inward ripple
    },
    Sentinel(st, d) { const { x, z, size } = at; orbit(st, gliders, 1.8 * size, Math.PI / 2); zones.ring(x, z, st.r, 0.05, 0.3); },
    Bar: barModel, Cross: barModel,
    Cardinal(st, d) { const { size } = at; barModel(st, d); cones(st, d, d.coneRange * size, 0.24); },
    Laser(st, d) {
      const { x, z, al, size } = at;
      if (!st.on) return;
      const a = angle(st, al), w = d.width * size * (1.1 + 0.5 * tick[d.index]);
      zones.beam(x, z, a, st.r, w * 1.9, 0.22, 0, 0, 0, 3); zones.beam(x, z, a, st.r, w, 0.95, 0, 1, 0, 3);
    },
    Helios(st, d) { cones(st, d, st.r, 0.34); },
  };
  const drawOf = DEFS.map((d) => draw[d.id] ?? null);

  // ---- boss: telegraphs and running attacks, always white -------------------------------------------
  function bossShapes(run, al) {
    const b = run.boss;
    if (!b || b.index < 0) return;
    const E = run.enemies, i = b.index, x = lerp(E.px[i], E.x[i], al), z = lerp(E.pz[i], E.z[i], al), yaw = Math.atan2(b.dirX, b.dirZ), B = GAME.boss, r = E.r[i];
    const gap = B.ring.gap / 2 * RAD, touch = r * B.contactScale;             // the lane shows the width that hurts
    if (b.state === 'telegraph') {
      const k = Math.min(1, b.t / B.telegraph);
      if (b.pattern === 'charge') zones.beam(x, z, yaw, B.charge.dist + touch, touch * 2, 0.24 + 0.18 * k, 1, 0, k);
      else if (b.pattern === 'radial') { for (let j = 0; j < B.radial.shots; j++) zones.beam(x, z, yaw + j * TAU / B.radial.shots, r + 0.4 + 3.2 * k, 0.3, 0.4 + 0.35 * k, 1); }
      else if (b.pattern === 'ring') {
        zones.sector(x, z, yaw + Math.PI, B.ring.radius, Math.PI - gap, 0.14 + 0.12 * k, 1, 0, k);
        zones.ring(x, z, B.ring.radius, 0.22, 0.8, 1, yaw, gap);
      } else for (let j = 0; j < B.summon.count; j++) { const a = j * TAU / B.summon.count; zones.sector(x + Math.sin(a) * B.summon.dist, z + Math.cos(a) * B.summon.dist, 0, 0.25 + 0.35 * k, Math.PI, 0.5 + 0.3 * k, 1, 0); }
    } else if (b.state === 'attack' && b.pattern === 'ring' && b.ringR > 0) zones.ring(x, z, b.ringR, B.ring.width * 1.6, 0.95, 1, yaw, gap);
    else if (b.state === 'attack' && b.pattern === 'charge') zones.beam(x - b.dirX * r * 2.2, z - b.dirZ * r * 2.2, yaw, r * 2.2, r * 1.4, 0.3, 1);
  }

  return {
    reduceFx: false,
    sync(run, al) {
      const p = run.player, x = lerp(p.px, p.x, al), z = lerp(p.pz, p.z, al), size = run.stats ? run.stats.size : 1, S = run.shots, X = run.enemyShots;
      const T = run.transition, dt = Math.max(0, Math.min(0.1, run.time - last));
      last = run.time;
      at.x = x; at.z = z; at.al = al; at.size = size;
      zones.begin();
      for (let k = 0; k < all.length; k++) all[k].begin();
      for (let k = 0; k < tick.length; k++) if (tick[k] > 0) tick[k] = Math.max(0, tick[k] - dt * 5);

      if (!T.active && run.phase !== 'over' && run.phase !== 'idle') {
        for (let k = 0; k < run.attacks.length; k++) {
          const d = DEF_BY_ID[run.attacks[k].id], st = run.attackStates[d.index], f = drawOf[d.index];
          if (f && st.active) f(st, d);
        }
        bossShapes(run, al);
        for (let i = F.n - 1; i >= 0; i--) {
          F.t[i] += dt;
          const k = F.t[i] / F.dur[i];
          if (k >= 1) { F.remove(i); continue; }
          if (F.style[i] === CONE) zones.sector(x, z, F.yaw[i], F.r[i] * Math.min(1, 0.55 + k * 1.8), F.half[i], 0.42 * (1 - k * k));   // stays with the player
          else { const r = F.r[i] * (0.25 + 0.75 * k); zones.sector(F.x[i], F.z[i], 0, r, Math.PI, 0.3 * (1 - k), 0, 0); zones.ring(F.x[i], F.z[i], r, 0.16, 0.9 * (1 - k)); }
        }
      }
      if (T.active) {                                                          // yellow shock ring of the growth
        const reach = Math.sqrt(run.view.halfW * run.view.halfW + run.view.halfH * run.view.halfH), k = T.t / GAME.transition, a = this.reduceFx ? 0.35 : 0.9;
        zones.sector(x, z, 0, 0.6 + reach * k * 1.1, Math.PI, 0.16 * a * (1 - k), 0, 0);
        if (k > 0.12) zones.ring(x, z, 0.6 + reach * (k - 0.12), 0.2 + 0.4 * k, 0.5 * a * (1 - k));
        zones.ring(x, z, 0.6 + reach * k * 1.1, 0.35 + 1.1 * k, a * (1 - k * k));
      }

      for (let i = 0; i < S.n; i++) {
        const kind = S.kind[i], spin = kind === 2 || kind === 3 ? S.age[i] * 5 : 0;
        POSE[0] = lerp(S.px[i], S.x[i], al); POSE[1] = 0.3; POSE[2] = lerp(S.pz[i], S.z[i], al); POSE[3] = Math.atan2(S.vx[i], S.vz[i]) + spin; POSE[4] = S.r[i] * SHOT_SCALE[kind];
        POSE[5] = 0; POSE[6] = 1; POSE[7] = 0; POSE[8] = 0;
        shots[kind].put();
      }
      for (let i = 0; i < X.n; i++) enemyShots.add(lerp(X.px[i], X.x[i], al), 0.3, lerp(X.pz[i], X.z[i], al), 0, X.r[i] * 1.5 / 0.15);
      for (let k = 0; k < all.length; k++) all[k].end();
      zones.end();
    },
    dispose() { for (const o of offs) o(); for (const v of all) v.dispose(); zones.dispose(); front.dispose(); low.dispose(); },
  };
}
