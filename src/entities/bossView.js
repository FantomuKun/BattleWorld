// The boss: one mesh pair per boss model, created at its first fight and kept. Telegraph shapes are drawn by attackView.
import { Mesh, Group, Vector4 } from 'three';
import { modelMaterial, withFx, lerp } from '../engine/shading.js';
import { TYPES } from '../systems/enemyTypes.js';
import { GAME } from '../config/game.js';

export function create(scene, assets) {
  const fx = new Vector4(0, 1, 0, 0);
  const body = modelMaterial({ uFx: fx, wobble: 0.35 }), shell = modelMaterial({ uFx: fx, opacity: 0.55, wobble: 0.35 });
  const models = new Map();
  let current = null, time = 0, lastTime = 0;

  function modelOf(id) {
    let m = models.get(id);
    if (!m) {
      const parts = assets.get(id);
      m = new Group();
      if (parts.body) { const b = new Mesh(withFx(parts.body), body); b.renderOrder = 19; m.add(b); }
      if (parts.shell) { const s = new Mesh(withFx(parts.shell), shell); s.renderOrder = 30; m.add(s); }
      for (const c of m.children) c.frustumCulled = false;
      m.visible = false;
      scene.add(m); models.set(id, m);
    }
    return m;
  }
  const early = TYPES.find((t) => t.boss && assets.get(t.id).shell);
  if (early) modelOf(early.id);                                    // both materials exist before the first fight (see stage.warmUp)

  return {
    sync(run, alpha) {
      const b = run.boss;
      if (!b || b.index < 0) { if (current) { current.visible = false; current = null; } return; }
      const m = modelOf(TYPES[b.typeId].id), E = run.enemies, i = b.index;
      if (current !== m) { if (current) current.visible = false; m.visible = true; current = m; lastTime = run.time; time = 0; }
      time += Math.max(0, run.time - lastTime); lastTime = run.time;
      const grow = Math.min(1, time / 0.5);                        // arrives by growing
      let s = 0.4 + 0.6 * grow * (2 - grow) + 0.06 * E.flash[i], flash = E.flash[i] * 0.7;
      if (b.state === 'telegraph') {
        const k = b.t / GAME.boss.telegraph;
        s *= 1 + 0.08 * k; flash = Math.max(flash, 0.35 * k + 0.3 * k * Math.sin(b.t * 28));
      } else if (b.state === 'attack' && b.pattern === 'charge') s *= 1.05;
      fx.x = Math.max(0, Math.min(1, flash)); fx.z = i;
      m.position.set(lerp(E.px[i], E.x[i], alpha), 0, lerp(E.pz[i], E.z[i], alpha));
      m.rotation.y = E.yaw[i]; m.scale.setScalar(s);
    },
    dispose() {
      for (const m of models.values()) { scene.remove(m); for (const c of m.children) c.geometry.dispose(); }
      models.clear(); body.dispose(); shell.dispose();
    },
  };
}
