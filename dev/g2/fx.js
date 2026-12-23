// Effects page: real renderer and models, fake run.
import { createBus } from '../../src/core/bus.js';
import { createStage } from '../../src/engine/renderer.js';
import { assets } from '../../src/engine/assets.js';
import { createMeta } from '../../src/progression/index.js';
import { createFx } from '../../src/fx/index.js';
import { createFakeGame } from './fakeRun.js';

await document.fonts.load('600 64px "Open Sans"', '0123456789.kMBT+');
const bus = createBus(), meta = createMeta({ storage: null }).load(), game = createFakeGame({ meta, bus });
const stage = createStage(document.getElementById('game'), { onResize: (v) => game.setView(v.halfW, v.halfH) });
stage.renderer.setClearColor('#949494'); stage.resize();
await assets.preload();
const fx = createFx(stage.scene, assets, bus);
stage.cam.follow(0, 0);
let last = performance.now();
window.g2 = { bus, game, fx, stage, assets, live: true, frame() {
  const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000), p = game.run.pickups; last = now;
  if (p) for (let i = 0; i < p.n; i++) p.age[i] += dt;
  fx.sync(game.run, 1); stage.render();
}, volley(n = 12) {
  for (let i = 0; i < n; i++) { const a = i * 2.4, r = 1.6 + i * 0.25; bus.emit('hit', { x: Math.sin(a) * r, z: Math.cos(a) * r, amount: [22300, 11100, 9999, 16.8e9, 7, 232600][i % 6], crit: i % 5 === 0, typeId: 0 }); }
} };
game.scene({ tier: 6 });
stage.renderer.info.autoReset = true;
(function loop() { requestAnimationFrame(loop); if (g2.live) g2.frame(); })();
document.body.dataset.ready = '1';
