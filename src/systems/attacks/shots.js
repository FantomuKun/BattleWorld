// Flying things of the player: bullets, needles, bouncing balls, clones, gliders. One pool, one step function.
import { GAME, ATTACKS } from '../../config/game.js';
import { SHOT, DEFS, DEF_BY_ID } from './defs.js';

const NEF = DEF_BY_ID['Armed Nef'];

export function createShots(ctx) {
  const { run, combat } = ctx;
  const S = run.shots, E = run.enemies;

  /** Adds a shot with neutral extras; the caller changes hits, bounces, kb, blast ... via the index. -1 = pool full. */
  function fire(kind, atk, pct, x, z, dx, dz, speed, radius, life) {
    const i = S.add();
    if (i < 0) return -1;
    S.kind[i] = kind; S.atk[i] = atk; S.pct[i] = pct;
    S.x[i] = S.px[i] = x; S.z[i] = S.pz[i] = z;
    S.vx[i] = dx * speed; S.vz[i] = dz * speed;
    S.r[i] = radius; S.life[i] = life; S.age[i] = 0;
    S.hits[i] = 1; S.bounces[i] = 0; S.kb[i] = GAME.knockback.hit; S.blast[i] = 0; S.fireT[i] = 0; S.range[i] = 0;
    S.h0[i] = S.h1[i] = S.h2[i] = -1;
    return i;
  }

  const known = (i, id) => S.h0[i] === id || S.h1[i] === id || S.h2[i] === id;
  const remember = (i, id) => { S.h2[i] = S.h1[i]; S.h1[i] = S.h0[i]; S.h0[i] = id; };

  /** Points a bouncing ball at the nearest enemy it did not hit recently. */
  function bounceOn(i) {
    const X = S.x[i], Z = S.z[i];
    let best = -1, bd = S.range[i];
    for (let e = 0; e < E.n; e++) {
      if (E.hp[e] <= 0 || known(i, E.id[e])) continue;
      const d = Math.sqrt((E.x[e] - X) ** 2 + (E.z[e] - Z) ** 2) - E.r[e];
      if (d < bd) { bd = d; best = e; }
    }
    if (best < 0) return false;
    const dx = E.x[best] - S.x[i], dz = E.z[best] - S.z[i], d = Math.sqrt(dx * dx + dz * dz) || 1, v = Math.sqrt(S.vx[i] * S.vx[i] + S.vz[i] * S.vz[i]);
    S.vx[i] = dx / d * v; S.vz[i] = dz / d * v;
    S.life[i] = (S.range[i] + 2) / v;
    return true;
  }

  function pass(i) {                                   // clones and gliders: go through everything
    const def = DEFS[S.atk[i]], c = combat.query(S.x[i], S.z[i], S.r[i], combat.hits), v = Math.sqrt(S.vx[i] * S.vx[i] + S.vz[i] * S.vz[i]) || 1;
    for (let q = 0; q < c; q++) {
      const e = combat.hits[q];
      if (combat.ready(e, S.atk[i], def.interval)) combat.hit(e, S.pct[i], S.vx[i] / v, S.vz[i] / v, S.kb[i]);
    }
  }

  function strike(i) {                                 // returns true when the shot is used up
    const c = combat.query(S.x[i], S.z[i], S.r[i], combat.hits), v = Math.sqrt(S.vx[i] * S.vx[i] + S.vz[i] * S.vz[i]) || 1;
    for (let q = 0; q < c; q++) {
      const e = combat.hits[q], id = E.id[e];
      if (E.hp[e] <= 0 || known(i, id)) continue;
      const ux = S.vx[i] / v, uz = S.vz[i] / v;
      remember(i, id);
      combat.hit(e, S.pct[i], ux, uz, S.kb[i]);
      if (S.blast[i] > 0) {                            // Impact Salvo: small shock wave around the impact
        const R = S.blast[i], n = combat.query(S.x[i], S.z[i], R, combat.hits2);
        for (let k = 0; k < n; k++) {
          const o = combat.hits2[k];
          if (o === e) continue;
          const dx = E.x[o] - S.x[i], dz = E.z[o] - S.z[i], d = Math.sqrt(dx * dx + dz * dz) || 1;
          combat.hit(o, S.pct[i], dx / d, dz / d, 0.5);
        }
        ctx.fx(S.atk[i], S.x[i], S.z[i], ux, uz, R, Math.PI * 2, 0.25);
      }
      if (S.bounces[i] > 0) { S.bounces[i]--; return !bounceOn(i); }
      if (--S.hits[i] <= 0) return true;
    }
    return false;
  }

  function step(dt) {
    const p = run.player, view = run.view;
    for (let i = S.n - 1; i >= 0; i--) {
      S.px[i] = S.x[i]; S.pz[i] = S.z[i];
      S.x[i] += S.vx[i] * dt; S.z[i] += S.vz[i] * dt;
      S.life[i] -= dt; S.age[i] += dt;
      const kind = S.kind[i];
      let gone = S.life[i] <= 0;
      if (!gone) {
        if (kind === SHOT.clone) {                     // reflects at the screen edges, which move with the player
          const r = S.r[i];
          if (S.x[i] > p.x + view.halfW - r) S.vx[i] = -Math.abs(S.vx[i]);
          else if (S.x[i] < p.x - view.halfW + r) S.vx[i] = Math.abs(S.vx[i]);
          if (S.z[i] > p.z + view.halfH - r) S.vz[i] = -Math.abs(S.vz[i]);
          else if (S.z[i] < p.z - view.halfH + r) S.vz[i] = Math.abs(S.vz[i]);
          pass(i);
        } else if (kind === SHOT.fleet) {
          pass(i);
          if (S.atk[i] === NEF.index) nefGun(i, dt);
        } else gone = strike(i);
      }
      if (gone) S.remove(i);
    }
  }

  function nefGun(i, dt) {                             // Armed Nef: gliders fire ricochets while they fly
    S.fireT[i] -= dt * run.stats.atkSpeed;
    if (S.fireT[i] > 0) return;
    const c = combat.nearest(S.x[i], S.z[i], NEF.range * run.stats.size, 1);
    if (!c) { S.fireT[i] = 0.05; return; }
    S.fireT[i] = NEF.fireEvery;
    const e = combat.near[0], dx = E.x[e] - S.x[i], dz = E.z[e] - S.z[i], d = Math.sqrt(dx * dx + dz * dz) || 1;
    const speed = NEF.shotSpeed * run.stats.projSpeed;
    const b = fire(SHOT.bounce, NEF.index, NEF.pct * NEF.shotMul, S.x[i], S.z[i], dx / d, dz / d, speed, 0.15 * run.stats.size, NEF.range * run.stats.size / speed + 0.2);
    if (b >= 0) { S.bounces[b] = NEF.bounces; S.range[b] = NEF.range * run.stats.size; }
  }

  return { fire, step };
}
