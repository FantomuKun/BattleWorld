// Wires the game core, the views and the interface. No game logic here.
import { createBus } from './core/bus.js';
import { createRng } from './core/rng.js';
import { createGame } from './game.js';
import { createMeta } from './progression/index.js';
import { assets } from './engine/assets.js';
import { createStage } from './engine/renderer.js';
import { createLoop } from './engine/loop.js';
import { createInput } from './engine/input.js';
import { shared } from './engine/shading.js';
import { create as createBackground } from './entities/background.js';
import { create as createArena } from './entities/arenaView.js';
import { create as createHorde } from './entities/hordeView.js';
import { create as createBoss } from './entities/bossView.js';
import { create as createAttacks } from './entities/attackView.js';
import { create as createPlayer } from './entities/playerView.js';
import { createFx } from './fx/index.js';
import { createUi, createPreloader } from './ui/index.js';

const $ = (id) => document.getElementById(id);

async function boot() {
  const query = new URLSearchParams(location.search), root = $('ui');
  const pre = createPreloader(root);
  await Promise.all([assets.preload(pre.progress), document.fonts.load('600 32px "Open Sans"').catch(() => {})]);

  const bus = createBus(), meta = createMeta({ storage: safeStorage() });
  meta.load?.();
  const seed = Number(query.get('seed')) || (Date.now() & 0x7fffffff);
  const game = createGame({ meta, bus, rng: createRng(seed) }), { run } = game;

  let loop = null;                                         // a lost context can come before it exists
  const stage = createStage($('game'), {
    onResize: (view) => game.setView(view.halfW, view.halfH),
    onLost: () => loop?.stop(),
    onRestored: () => loop?.start(),
  });
  const { scene, renderer } = stage;
  const views = [createBackground, createArena, createHorde, createBoss, createAttacks, createPlayer].map((create) => create(scene, assets, bus));
  const fx = createFx(scene, assets, bus);
  const input = createInput($('game'), $('joy'), $('knob'));
  bus.on('options', (o) => { stage.setQuality(o.quality); for (const v of views) v.reduceFx = o.reduceFx; });
  stage.resize();
  await new Promise((r) => setTimeout(r));                 // lets the page breathe between two long tasks
  stage.warmUp();                                          // behind the loading screen
  pre.done();
  const ui = createUi(root, game, bus, meta);              // emits the first `options` event

  const overlay = query.has('stats') ? (await import('./engine/stats.js')).createStats(renderer) : null;
  let simMs = 0;
  function update(dt) {
    const t = performance.now(), walking = !run.paused && (run.phase === 'playing' || run.phase === 'transition');
    game.step(dt, input.read(walking));
    if (walking && run.freezeT <= 0) shared.uTime.value += dt;
    simMs += performance.now() - t;
  }
  function sync(alpha) {
    if (run.paused || run.phase === 'choice') alpha = 1;   // nothing moves: no jitter between the last two states
    const p = run.player;
    stage.cam.follow(p.px + (p.x - p.px) * alpha, p.pz + (p.z - p.pz) * alpha);
    for (let i = 0; i < views.length; i++) views[i].sync(run, alpha);
    fx.sync(run, alpha);
    ui.sync(run, alpha);
  }
  function render(alpha, delta) {
    const t0 = performance.now();
    sync(alpha);
    const t1 = performance.now();
    stage.render();
    overlay?.frame(delta, simMs, t1 - t0, performance.now() - t1);
    simMs = 0;
  }
  loop = createLoop(update, render);
  loop.start();

  if (import.meta.env.DEV) {
    const { createTestHook } = await import('./engine/testHook.js');
    window.__test = createTestHook({ game, meta, bus, stage, loop, input, update, sync, assets, ui, views, fx });
  }
}

function safeStorage() { try { return window.localStorage; } catch { return null; } }     // blocked in some privacy modes

boot();
