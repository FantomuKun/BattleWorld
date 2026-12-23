// Hit shapes shared by the attacks. All angles in radians, measured with atan2(x, z) like the yaw of the models.
import { GAME } from '../../config/game.js';

const TAU = Math.PI * 2;
export const RAD = Math.PI / 180;
export const wrap = (a) => a - TAU * Math.floor((a + Math.PI) / TAU);        // to -PI .. PI

export function createShapes(ctx) {
  const { run, combat } = ctx;
  const E = run.enemies, H = GAME.knockback.hit;

  /** Sector around (x, z). Calls hit on every enemy that touches it. t0 >= 0: at most one hit since t0. */
  function sector(x, z, yaw, range, half, atk, pct, kb = H, t0 = -1) {
    const c = combat.query(x, z, range, combat.hits);
    let n = 0;
    for (let q = 0; q < c; q++) {
      const i = combat.hits[q], dx = E.x[i] - x, dz = E.z[i] - z, d = Math.sqrt(dx * dx + dz * dz) || 1e-6;
      if (half < Math.PI && d > E.r[i]) {
        if (Math.abs(wrap(Math.atan2(dx, dz) - yaw)) > half + Math.asin(E.r[i] / d)) continue;
      }
      if (t0 >= 0 && !combat.readySince(i, atk, t0)) continue;
      combat.hit(i, pct, dx / d, dz / d, kb);
      n++;
    }
    return n;
  }

  /** Everything whose body touches the ring line. */
  function ring(x, z, radius, width, atk, pct, kb = H) {
    const c = combat.query(x, z, radius + width / 2, combat.hits);
    let n = 0;
    for (let q = 0; q < c; q++) {
      const i = combat.hits[q], dx = E.x[i] - x, dz = E.z[i] - z, d = Math.sqrt(dx * dx + dz * dz) || 1e-6;
      if (d + E.r[i] < radius - width / 2) continue;
      combat.hit(i, pct, dx / d, dz / d, kb);
      n++;
    }
    return n;
  }

  /** Arm of given length sweeping from yaw a0 to a1 (short way). One hit per enemy since t0, or per interval. */
  function sweep(x, z, a0, a1, length, halfWidth, atk, pct, kb, t0, interval) {
    const c = combat.query(x, z, length, combat.hits), mid = (a0 + a1) / 2, half = Math.abs(a1 - a0) / 2;
    const side = Math.sign(a1 - a0) || 1;
    for (let q = 0; q < c; q++) {
      const i = combat.hits[q], dx = E.x[i] - x, dz = E.z[i] - z, d = Math.sqrt(dx * dx + dz * dz) || 1e-6;
      const w = E.r[i] + halfWidth;
      if (d > w && Math.abs(wrap(Math.atan2(dx, dz) - mid)) > half + Math.asin(w / d)) continue;
      if (t0 >= 0 ? !combat.readySince(i, atk, t0) : !combat.ready(i, atk, interval)) continue;
      // pushed outwards and along the swing
      const kx = dx / d + side * dz / d * 0.5, kz = dz / d - side * dx / d * 0.5, kl = Math.sqrt(kx * kx + kz * kz) || 1;
      combat.hit(i, pct, kx / kl, kz / kl, kb);
    }
  }

  /** Straight beam from (x, z) along yaw. */
  function beam(x, z, yaw, length, halfWidth, pct, kb = H) {
    const sx = Math.sin(yaw), sz = Math.cos(yaw), c = combat.query(x + sx * length / 2, z + sz * length / 2, length / 2 + halfWidth, combat.hits);
    for (let q = 0; q < c; q++) {
      const i = combat.hits[q], dx = E.x[i] - x, dz = E.z[i] - z;
      const along = dx * sx + dz * sz, across = Math.abs(dx * sz - dz * sx);
      if (along < -E.r[i] || along > length + E.r[i] || across > halfWidth + E.r[i]) continue;
      combat.hit(i, pct, sx, sz, kb);
    }
  }

  /** Touch damage of one orbiting body, at most one hit per enemy and interval. */
  function touch(x, z, radius, atk, pct, interval, cx, cz) {
    const c = combat.query(x, z, radius, combat.hits);
    for (let q = 0; q < c; q++) {
      const i = combat.hits[q];
      if (!combat.ready(i, atk, interval)) continue;
      const dx = E.x[i] - cx, dz = E.z[i] - cz, d = Math.sqrt(dx * dx + dz * dz) || 1;
      combat.hit(i, pct, dx / d, dz / d, H);
    }
  }

  return { sector, ring, sweep, beam, touch };
}
