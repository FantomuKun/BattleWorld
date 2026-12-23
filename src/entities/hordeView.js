// Normal enemies: one instanced model per type. Ghosts of the previous tier use the same buffers during the transition.
import { modelMaterial, lerp } from '../engine/shading.js';
import { TYPES, tierSet } from '../systems/enemyTypes.js';
import { GAME } from '../config/game.js';
import { createInstances, POSE } from './instanced.js';

export function create(scene, assets) {
  const body = modelMaterial({ wobble: 1 }), shell = modelMaterial({ opacity: 0.55, wobble: 1 });
  const byId = new Map(), byType = new Array(TYPES.length).fill(null), views = [];

  function viewOf(type) {                                       // built at the first use of a type, then kept
    if (byType[type]) return byType[type];
    const id = TYPES[type].id;
    if (!byId.has(id)) {
      const v = createInstances(scene, assets.get(id), GAME.maxEnemies, { body, shell, order: 19, shellOrder: 20 + (byId.size % 10) });
      byId.set(id, v); views.push(v);
    }
    return (byType[type] = byId.get(id));
  }
  // The first enemies and one model with a shell, so that both materials exist before the first fight (see stage.warmUp).
  for (const t of [...tierSet(1, null).normal, TYPES.find((t) => !t.boss && assets.get(t.id).shell)]) if (t) viewOf(t.index);

  return {
    reduceFx: false,
    sync(run, alpha) {
      const E = run.enemies, G = run.ghosts, T = run.transition, boss = run.boss ? run.boss.index : -1;
      const p = run.player, cx = lerp(p.px, p.x, alpha), cz = lerp(p.pz, p.z, alpha);
      const near = T.active && !this.reduceFx ? T.newScale : 1, fadeIn = T.active ? Math.min(1, T.k * 1.6) : 1;
      const frost = run.freezeT > 0 ? Math.min(1, run.freezeT * 4) : 0;
      for (let k = 0; k < views.length; k++) views[k].begin();
      for (let i = 0; i < E.n; i++) {
        if (i === boss) continue;
        const x = lerp(E.px[i], E.x[i], alpha), z = lerp(E.pz[i], E.z[i], alpha), punch = 1 + 0.15 * E.flash[i];
        POSE[0] = cx + (x - cx) * near; POSE[1] = 0; POSE[2] = cz + (z - cz) * near; POSE[3] = E.yaw[i]; POSE[4] = near * punch;
        POSE[5] = E.flash[i]; POSE[6] = fadeIn; POSE[7] = E.id[i] * 1.7; POSE[8] = frost;
        viewOf(E.type[i]).put();
      }
      if (T.active) {
        const s = this.reduceFx ? 1 : T.ghostScale, fade = 1 - Math.min(1, T.k * 1.15);
        for (let i = 0; i < G.n; i++) if (!TYPES[G.type[i]].boss) viewOf(G.type[i]).add(cx + G.x[i] * s, 0, cz + G.z[i] * s, G.yaw[i], s, 0, fade, i * 1.7, 0);
      }
      for (let k = 0; k < views.length; k++) views[k].end();
    },
    dispose() { for (const v of views) v.dispose(); body.dispose(); shell.dispose(); },
  };
}
