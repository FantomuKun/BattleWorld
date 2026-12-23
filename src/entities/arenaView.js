// Translucent ground tiles, props without collision and the border of the arena. Everything is placed from the
// player position and the tier alone, and only when the visible section changes. During a tier change the old world is drawn shrinking as well.
import { modelMaterial, shared, lerp } from '../engine/shading.js';
import { GAME } from '../config/game.js';
import { createInstances } from './instanced.js';
import { BAND, bandOf, isSpace, PROP_PATH } from './worlds.js';

const HALF = GAME.arenaHalf, TILE = 4, CELL = 6, PROP_SHARE = 0.5;

function hash(a, b, c) {                                   // 0..1, stable for a cell and tier
  let h = Math.imul(a, 374761393) ^ Math.imul(b, 668265263) ^ Math.imul(c, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export function create(scene, assets) {
  const tileMat = modelMaterial({ opacity: 0.25, shade: 0.3 }), solid = modelMaterial({ scenery: true, shade: 0.45 }), shell = modelMaterial({ opacity: 0.45, scenery: true });
  const worlds = {}, all = [];
  const add = (id, cap, o) => { const v = createInstances(scene, assets.get(id), cap, o); all.push(v); return v; };
  function worldOf(band) {                                 // built when the band is first reached, then kept
    return (worlds[band] ??= {
      tile: add(BAND[band].tile, 420, { body: tileMat, order: -50 }),
      border: add(BAND[band].border, 96, { body: solid, order: 6 }),
      props: BAND[band].props.map((id) => add(id, 64, { body: solid, shell, order: 5, shellOrder: 8 })),
      paths: BAND[band].props.map((id) => PROP_PATH[id] ?? null),
    });
  }

  function place(w, tier, path, cx, cz, hw, hh, s, fade) {
    const w2 = hw / s + 5, h2 = hh / s + 5, edge = HALF + 0.01;
    for (let gx = Math.max(-HALF / TILE, Math.floor((cx - w2) / TILE)); gx * TILE < Math.min(HALF, cx + w2); gx++) {
      for (let gz = Math.max(-HALF / TILE, Math.floor((cz - h2) / TILE)); gz * TILE < Math.min(HALF, cz + h2); gz++) {
        const x = (gx + 0.5) * TILE, z = (gz + 0.5) * TILE;
        w.tile.add(cx + (x - cx) * s, 0, cz + (z - cz) * s, 0, s, 0, fade);                    // never rotated: the relief continues across the seams
      }
    }
    for (let gx = Math.floor((cx - w2) / CELL); gx * CELL < cx + w2; gx++) {
      for (let gz = Math.floor((cz - h2) / CELL); gz * CELL < cz + h2; gz++) {
        if (hash(gx, gz, tier + 50) > PROP_SHARE) continue;
        const x = (gx + 0.15 + 0.7 * hash(gx, gz, tier + 100)) * CELL, z = (gz + 0.15 + 0.7 * hash(gx, gz, tier + 150)) * CELL;
        if (Math.abs(x) > HALF - 1.5 || Math.abs(z) > HALF - 1.5 || x * x + z * z < 4) continue;
        let k = Math.floor(hash(gx, gz, tier + 200) * w.props.length);
        for (let n = 0; n < w.props.length && w.paths[k] && path && w.paths[k] !== path; n++) k = (k + 1) % w.props.length;
        const size = 0.75 + 0.6 * hash(gx, gz, tier + 250);
        w.props[k].add(cx + (x - cx) * s, 0, cz + (z - cz) * s, hash(gx, gz, tier + 300) * 6.283, size * s, 0, fade);
      }
    }
    // border: clockwise seen from above, so that the posts close the corners
    const nearX = cx + w2 > HALF ? 1 : cx - w2 < -HALF ? -1 : 0, nearZ = cz + h2 > HALF ? 1 : cz - h2 < -HALF ? -1 : 0;
    if (nearZ) for (let x = -HALF + 2; x < edge; x += TILE) if (Math.abs(x - cx) < w2 + 2) w.border.add(cx + (x - cx) * s, 0, cz + (nearZ * HALF - cz) * s, nearZ < 0 ? 0 : Math.PI, s, 0, fade);
    if (nearX) for (let z = -HALF + 2; z < edge; z += TILE) if (Math.abs(z - cz) < h2 + 2) w.border.add(cx + (nearX * HALF - cx) * s, 0, cz + (z - cz) * s, nearX > 0 ? -Math.PI / 2 : Math.PI / 2, s, 0, fade);
  }

  const seen = { tier: -1, path: null, gx: 0, gz: 0, hw: 0, hh: 0 };

  return {
    reduceFx: false,
    sync(run, alpha) {
      const p = run.player, T = run.transition, tier = Math.max(1, run.tier), hw = run.view.halfW, hh = run.view.halfH;
      const cx = lerp(p.px, p.x, alpha), cz = lerp(p.pz, p.z, alpha), now = worldOf(bandOf(tier)), zoom = T.active && !this.reduceFx;
      const old = T.active ? worldOf(bandOf(T.fromTier)) : null;
      shared.uDark.value = lerp(isSpace(T.active ? T.fromTier : tier) ? 1 : 0, isSpace(tier) ? 1 : 0, T.active ? T.k : 1);
      // Standing world: the instances stay valid until the player enters another 2 m section, the tier or the view changes.
      const gx = Math.floor(cx / 2), gz = Math.floor(cz / 2);
      if (!T.active && tier === seen.tier && run.path === seen.path && gx === seen.gx && gz === seen.gz && hw === seen.hw && hh === seen.hh) return;
      seen.tier = T.active ? -1 : tier; seen.path = run.path; seen.gx = gx; seen.gz = gz; seen.hw = hw; seen.hh = hh;
      for (let k = 0; k < all.length; k++) all[k].begin();
      if (old) place(old, T.fromTier, run.path, cx, cz, hw, hh, zoom ? 1 / (1 + 1.2 * T.k) : 1, 1 - Math.min(1, T.k * 1.15));
      place(now, tier, run.path, cx, cz, hw, hh, zoom ? 1 / (0.45 + 0.55 * T.k) : 1, T.active ? T.k : 1);
      for (let k = 0; k < all.length; k++) all[k].end();
    },
    dispose() { for (const v of all) v.dispose(); tileMat.dispose(); solid.dispose(); shell.dispose(); },
  };
}
