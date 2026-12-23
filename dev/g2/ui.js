// UI page: every screen on the fake game. The tests drive it through window.g2.
import { createBus } from '../../src/core/bus.js';
import { createInput } from '../../src/engine/input.js';
import { createCamera } from '../../src/engine/camera.js';
import { assets } from '../../src/engine/assets.js';
import { createMeta, ITEMS } from '../../src/progression/index.js';
import { createPreloader, createUi } from '../../src/ui/index.js';
import { createFakeGame } from './fakeRun.js';

const root = document.getElementById('ui'), bus = createBus(), meta = createMeta().load(), game = createFakeGame({ meta, bus }), cam = createCamera();
const options = []; bus.on('options', (o) => options.push({ ...o }));
const input = createInput(document.getElementById('game'), document.getElementById('joy'), document.getElementById('knob'));
const pre = createPreloader(root);
await assets.preload();
const resize = () => { cam.resize(innerWidth, innerHeight); game.setView(cam.view.halfW, cam.view.halfH); };
resize(); addEventListener('resize', resize);
window.g2 = { bus, meta, game, input, options, ITEMS, pre, ui: null, live: true, begin() { pre.done(); this.ui = createUi(root, game, bus, meta); } };
if (!location.search.includes('preload')) window.g2.begin(); else pre.progress(0.42);
function frame() { requestAnimationFrame(frame); if (g2.ui && g2.live) g2.ui.sync(game.run, 1); }
frame();
