// window.__test: development builds only (see main.js). Lets the e2e test put the game into a known state and measure frames.
import { TYPES, tierSet, formOf } from '../systems/enemyTypes.js';
import { GAME } from '../config/game.js';

export function createTestHook({ game, meta, bus, stage, loop, input, update, sync, assets, ui, views, fx }) {
  const { run } = game, { combat, director, attacks } = game._systems, { renderer } = stage;
  const percentile = (list, p) => list.slice().sort((a, b) => a - b)[Math.floor(list.length * p)];
  const hurtPlayer = combat.hurtPlayer;
  const hook = {
    game, run, meta, bus, stage, loop, input, assets, ui, views, fx,
    /** Switches damage to the player off, so that a scene can run as long as needed. */
    set god(on) { combat.hurtPlayer = on ? () => {} : hurtPlayer; },

    info: () => ({ calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures, programs: renderer.info.programs.length }),
    start(attack = 'Projectile') { ui.screens.clear(); game.start(attack); },
    /** Jumps to a tier with its form, without the transition. */
    toTier(tier, path = 'sea') {
      if (tier >= GAME.tiers.pathFrom) run.path = path;
      run.player.form = formOf(tier);
      run.tierDone = false; run.boss = null; run.phase = 'playing';
      do director.startTier(tier, true); while (tier === GAME.tiers.pathFrom && run.path !== path);     // the first path tier draws its path
      run.shots.clear(); run.enemyShots.clear(); attacks.reset();
    },
    /** Finishes the current tier the regular way: the card screen opens, choose(0) starts the transition. */
    finishTier() { run.tierDone = true; },
    give(...ids) { run.attacks.length = 0; for (const id of ids) run.attacks.push({ id }); run.statsDirty = true; attacks.reset(); },
    boss() { if (!tierSet(run.tier, run.path).boss) return null; director.spawnBoss(); return TYPES[run.boss.typeId].id; },
    /** Fills the screen area with n enemies that cannot die. */
    fill(n, hp = 1e15) {
      const set = tierSet(run.tier, run.path), rng = Math.random;
      while (run.enemies.n < n) {
        const type = set.normal[run.enemies.n % set.normal.length], a = rng() * 6.283, d = 1.5 + 9 * Math.sqrt(rng());
        if (director.spawn(type.index, run.player.x + Math.cos(a) * d, run.player.z + Math.sin(a) * d) < 0) break;
      }
      for (let i = 0; i < run.enemies.n; i++) run.enemies.hp[i] = run.enemies.maxHp[i] = hp;
    },
    /** Runs fixed steps by hand and draws one frame. Stop the loop first. */
    advance(seconds) {
      for (let i = Math.round(seconds * 60); i > 0; i--) update(1 / 60);
      sync(1); stage.render();
    },
    /** One step, sync and draw per animation frame; times in ms. */
    async bench(frames = 300, warmup = 60) {
      const running = loop.running, simSync = [], submit = [];
      loop.stop();
      for (let f = -warmup; f < frames; f++) {
        await new Promise(requestAnimationFrame);
        const t0 = performance.now();
        update(1 / 60); sync(0.5);
        const t1 = performance.now();
        stage.render();
        const t2 = performance.now();
        if (f >= 0) { simSync.push(t1 - t0); submit.push(t2 - t1); }
      }
      const out = { enemies: run.enemies.n, simSync: { p50: percentile(simSync, 0.5), p95: percentile(simSync, 0.95) }, submit: { p50: percentile(submit, 0.5), p95: percentile(submit, 0.95) }, ...hook.info() };
      if (running) loop.start();
      return out;
    },
    /**
     * Heap growth per frame in bytes; needs --enable-precise-memory-info and --js-flags=--expose-gc. A fresh page allocates up
     * to 9 KiB per frame at first and settles near 1 KiB after about 1300 frames: the warm-up keeps that out of the steady value.
     */
    allocation(frames = 300, warmup = 1320) {
      // Frames without a pause pile up in the GPU process (software rendering: 36 s for 600 frames) and would slow down whatever
      // is measured next. One pixel is enough here, the work in JavaScript is the same; reading it back empties the queue.
      const { renderer } = stage, gl = renderer.getContext();
      renderer.setScissor(0, 0, 1, 1); renderer.setScissorTest(true);
      for (let i = 0; i < warmup; i++) { update(1 / 60); sync(0.5); stage.render(); }
      window.gc?.();
      const before = performance.memory.usedJSHeapSize;
      for (let i = 0; i < frames; i++) { update(1 / 60); sync(0.5); stage.render(); }
      const bytes = (performance.memory.usedJSHeapSize - before) / frames;
      renderer.setScissorTest(false);
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
      return bytes;
    },
  };
  return hook;
}
