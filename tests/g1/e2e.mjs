// Browser test of the whole game: node tests/g1/e2e.mjs [--port 5181] [--only name] [--no-bench]
// Uses the Chromium and Playwright of the machine; starts and stops its own server. No GPU: frame rates mean nothing here,
// so the bench only checks CPU time, draw calls, triangles, allocation and leaks (TECH_SPEC 7).
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import { preview } from 'vite';
import { root, port, browser, watch, open, runAll, SCENES, setScene, measure, benchLine } from './harness.mjs';

const START_KIB = 64;                                     // proposal of G1, to be confirmed in TECH_SPEC 7

/** Through the real interface: title -> attack -> game. */
async function play(page) {
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  await page.locator('[data-attack="Projectile"]').click();
  await page.waitForFunction(() => __test.run.phase === 'playing');
  await page.evaluate(() => { __test.god = true; });
}
const pos = (page) => page.evaluate(() => ({ x: __test.run.player.x, z: __test.run.player.z }));
const wait = (page, ms) => page.waitForTimeout(ms);
/** Player speed over a quarter of a second of game time. */
async function moved(page, ms = 400) { const a = await pos(page); await wait(page, ms); const b = await pos(page); return { x: b.x - a.x, z: b.z - a.z, d: Math.hypot(b.x - a.x, b.z - a.z) }; }

const tests = {
  async 'boot, start through the interface, no missing file'() {
    const page = await open();
    await play(page);
    await wait(page, 1500);
    const r = await page.evaluate(() => ({ failed: __test.assets.failed, missing: __test.assets.missing.length, time: __test.run.time, enemies: __test.run.enemies.n }));
    assert.deepEqual(r.failed, []); assert.ok(r.time > 0.3, 'time runs'); assert.ok(r.enemies > 0);
    await page.context().close();
    return `${r.missing} models are still placeholders`;
  },
  async 'keyboard: WASD and arrows, stops on release'() {
    const page = await open();
    await play(page);
    for (const [key, axis, sign] of [['KeyD', 'x', 1], ['KeyA', 'x', -1], ['ArrowUp', 'z', -1], ['ArrowDown', 'z', 1]]) {
      await page.keyboard.down(key); const m = await moved(page); await page.keyboard.up(key); await wait(page, 120);
      assert.ok(m[axis] * sign > 0.3, `${key} moved ${JSON.stringify(m)}`);
      assert.ok((await moved(page, 200)).d < 0.01, `${key} released`);
    }
    await page.keyboard.down('KeyD'); await page.keyboard.down('KeyS');
    const len = await page.evaluate(() => { const o = __test.input.read(true); return Math.hypot(o.x, o.z); });
    assert.ok(Math.abs(len - 1) < 1e-6, 'diagonal is not faster');
    await page.context().close();
  },
  async 'mouse: floating joystick'() {
    const page = await open({ viewport: { width: 1440, height: 900 } });
    await play(page);
    await page.mouse.move(400, 600); await page.mouse.down(); await page.mouse.move(470, 600, { steps: 4 });
    assert.equal(await page.locator('#joy').isVisible(), true);
    const m = await moved(page);
    assert.ok(m.x > 0.3 && Math.abs(m.z) < 0.1, JSON.stringify(m));
    await page.mouse.up(); await wait(page, 120);
    assert.equal(await page.locator('#joy').isVisible(), false);
    assert.ok((await moved(page, 200)).d < 0.01);
    await page.context().close();
  },
  async 'touch: joystick, second finger dashes'() {
    const page = await open({ hasTouch: true, isMobile: true, deviceScaleFactor: 3 });
    await play(page);
    await page.evaluate(() => { __test.run.dashReady = true; });
    const cdp = await page.context().newCDPSession(page), touch = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
    await touch('touchStart', [{ x: 200, y: 600, id: 1 }]); await touch('touchMove', [{ x: 200, y: 540, id: 1 }]);
    const m = await moved(page);
    assert.ok(m.z < -0.3, `up ${JSON.stringify(m)}`);
    await touch('touchStart', [{ x: 200, y: 540, id: 1 }, { x: 300, y: 600, id: 2 }]);
    await page.waitForFunction(() => __test.run.player.dashCd > 0, null, { timeout: 3000 });
    await touch('touchEnd', []); await wait(page, 400);
    assert.ok((await moved(page, 200)).d < 0.01, 'stops');
    assert.equal(await page.evaluate(() => scrollY + scrollX + (visualViewport.scale - 1)), 0);
    await page.context().close();
  },
  async 'key held while the cards open does not keep the player walking'() {
    const page = await open();
    await play(page);
    for (const release of [true, false]) {
      await page.keyboard.down('KeyD');
      assert.ok((await moved(page)).x > 0.3);
      await page.evaluate(() => __test.finishTier());
      await page.locator('[data-card="0"]').waitFor();
      if (release) await page.keyboard.up('KeyD');
      await wait(page, 500);
      await page.locator('[data-card="0"]').click();
      await page.waitForFunction(() => __test.run.phase === 'playing', null, { timeout: 30000 });
      assert.ok((await moved(page, 300)).d < 0.01, `walks on its own (released during the cards: ${release})`);
      if (!release) await page.keyboard.up('KeyD');
    }
    await page.keyboard.down('KeyA'); assert.ok((await moved(page)).x < -0.3, 'keys work again'); await page.keyboard.up('KeyA');
    await page.context().close();
  },
  async 'pause: Escape, joystick and time stand still'() {
    const page = await open();
    await play(page);
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => __test.run.paused);
    const t = await page.evaluate(() => __test.run.time);
    await page.keyboard.down('KeyD'); assert.ok((await moved(page, 300)).d < 1e-6); await page.keyboard.up('KeyD');
    assert.equal(await page.evaluate(() => __test.run.time), t);
    await page.keyboard.press('Escape');
    await page.waitForFunction((t) => __test.run.time > t, t);
    await page.context().close();
  },
  async 'tab switch pauses and stops the loop'() {
    const page = await open();
    await play(page);
    const hide = (v) => page.evaluate((v) => { Object.defineProperty(document, 'hidden', { value: v, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }, v);
    await hide(true); await wait(page, 100);
    assert.deepEqual(await page.evaluate(() => [__test.run.paused, __test.loop.running]), [true, false]);
    await hide(false); await wait(page, 200);
    assert.deepEqual(await page.evaluate(() => [__test.run.paused, __test.loop.running]), [true, true], 'waits for the player');
    await page.context().close();
  },
  async 'resize and rotate'() {
    const page = await open({ deviceScaleFactor: 3 });
    await play(page);
    for (const [w, h] of [[390, 844], [844, 390], [1440, 900], [320, 568], [2560, 1080]]) {
      await page.setViewportSize({ width: w, height: h }); await wait(page, 250);
      const r = await page.evaluate(async () => { const c = document.getElementById('game'), cam = await import('/src/engine/camera.js'); return { css: [c.clientWidth, c.clientHeight], px: [c.width, c.height], view: { ...__test.run.view }, ppm: cam.pixelsPerMetre, scroll: document.documentElement.scrollWidth }; });
      assert.deepEqual(r.css, [w, h]); assert.deepEqual(r.px, [Math.floor(w * 1.5), Math.floor(h * 1.5)], 'pixel ratio is capped at 1.5');
      if (w < h) assert.ok(Math.abs(r.view.halfW - 5) < 1e-6); else assert.ok(Math.abs(r.view.halfH * Math.sin(75 * Math.PI / 180) - 8.5) < 1e-6);
      assert.ok(Math.abs(r.ppm - w / (2 * r.view.halfW)) < 1e-6); assert.ok(r.scroll <= w);
    }
    await page.context().close();
  },
  async 'lost WebGL context comes back'() {
    const page = await open();
    await play(page);
    await page.evaluate(() => { window.lose = __test.stage.renderer.getContext().getExtension('WEBGL_lose_context'); lose.loseContext(); });
    await page.waitForFunction(() => !__test.loop.running);
    await page.evaluate(() => lose.restoreContext());
    await page.waitForFunction(() => __test.loop.running);
    await wait(page, 500);
    assert.ok(await page.evaluate(() => __test.info().calls) > 5);
    await page.context().close();
  },
  async '10 restarts leak nothing'() {
    const page = await open();
    const r = await page.evaluate(() => {
      const t = __test, rows = [];
      const kit = ['Radiation', 'Orbit', 'Citadel', 'Bar', 'Laser', 'Tentacle'];
      t.touchAll();
      for (let k = 0; k < 11; k++) {
        t.start('Projectile'); t.advance(0.5);
        for (const tier of [2, 8, 9, 14, 16, 20]) { t.toTier(tier, k % 2 ? 'sea' : 'land'); t.give(...kit); t.boss(); t.advance(1.5); t.finishTier(); t.advance(0.1); if (t.run.phase === 'choice') { t.game.chooseCard(0); t.advance(1.4); } }
        window.gc(); rows.push({ ...t.info(), calls: 0, triangles: 0, listeners: t.bus.count(), nodes: document.getElementsByTagName('*').length, heap: performance.memory.usedJSHeapSize });
      }
      return rows;
    });
    const a = r[0], z = r.at(-1);
    for (const k of ['geometries', 'textures', 'programs', 'listeners']) assert.equal(z[k], a[k], `${k}: ${a[k]} -> ${z[k]}`);
    assert.ok(z.nodes <= a.nodes + 40, `DOM nodes ${a.nodes} -> ${z.nodes}`);
    await page.context().close();
    return `geometries ${a.geometries}→${z.geometries}, textures ${a.textures}→${z.textures}, programs ${a.programs}→${z.programs}, heap ${(a.heap / 1e6).toFixed(1)}→${(z.heap / 1e6).toFixed(1)} MB`;
  },
  async 'bench: 500 enemies, CPU slowed down 4 times'() {                       // small canvas: same view in metres, less work for the software renderer
    const lines = [], over = [], page = await open({ viewport: { width: 720, height: 450 } }), cdp = await page.context().newCDPSession(page);
    for (const name of Object.keys(SCENES)) {
      await page.evaluate(setScene, SCENES[name]); await page.evaluate(() => __test.advance(3));
      const b = await measure(page, cdp);
      lines.push(`${name}: ${benchLine(b)}`);
      const limit = name === 'bossFight' ? 4.4 : 4;                               // TECH_SPEC 7
      if (b.simSync.p95 > limit) over.push(`${name} sim+sync ${b.simSync.p95.toFixed(1)} ms`);
      if (b.submit.p95 > 4) over.push(`${name} submit ${b.submit.p95.toFixed(1)} ms`);
      if (b.calls > 60) over.push(`${name} ${b.calls} draw calls`);
      if (b.triangles > 500000) over.push(`${name} ${b.triangles} triangles`);
    }
    await page.context().close();
    if (over.length) throw new Error(`over budget: ${over.join(', ')}\n    ${lines.join('\n    ')}`);
    return lines.join('\n    ');
  },
  async 'allocation: start of the game and 500 enemies'() {
    const lines = [], over = [], kib = (v) => v / 1024;
    // first two seconds of the first fight on a cold page
    const first = await open(); await play(first);
    const start = kib(await first.evaluate(() => { __test.loop.stop(); return __test.allocation({ frames: 120, warmup: 0, window: 4 }); }));
    lines.push(`start: ${start.toFixed(1)} KiB/frame in the first 120 frames`); if (start > START_KIB) over.push(`start ${start.toFixed(1)} KiB`);
    await first.context().close();
    const page = await open({ viewport: { width: 720, height: 450 } });
    for (const name of Object.keys(SCENES)) {
      await page.evaluate(setScene, SCENES[name]);
      const plain = kib(await page.evaluate(() => __test.allocation())), more = kib(await page.evaluate(() => __test.allocation({ warmup: 0, extra: 20480 }))) - plain;
      lines.push(`${name}: ${plain.toFixed(1)} KiB/frame, 20 KiB more on purpose are measured as ${more.toFixed(1)}`);
      if (plain > 5) over.push(`${name} ${plain.toFixed(1)} KiB`);
      assert.ok(Math.abs(more - 20) < 1.5, `the measurement itself is wrong: ${more.toFixed(1)} instead of 20 KiB`);
    }
    await page.context().close();
    if (over.length) throw new Error(`over budget: ${over.join(', ')}\n    ${lines.join('\n    ')}`);
    return lines.join('\n    ');
  },
  async 'production build runs without the test hook'() {
    const outDir = mkdtempSync(path.join(tmpdir(), 'battleworld-'));
    let site;
    try {
      // in its own process: the dev server above has set NODE_ENV to development
      execFileSync(process.execPath, [path.join(root, 'node_modules/vite/bin/vite.js'), 'build', '--outDir', outDir, '--emptyOutDir', '--logLevel', 'error'], { cwd: root, env: { ...process.env, NODE_ENV: 'production' } });
      site = await preview({ root, logLevel: 'error', build: { outDir }, preview: { port: port + 100, strictPort: true } });
      const page = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
      watch(page);
      await page.goto(`http://localhost:${port + 100}/`);
      await page.getByRole('button', { name: 'Start', exact: true }).click({ timeout: 30000 });
      await page.locator('[data-attack="Projectile"]').click();
      await wait(page, 1500);
      assert.equal(await page.evaluate(() => typeof window.__test), 'undefined');
      await page.context().close();
    } finally { await site?.close(); rmSync(outDir, { recursive: true, force: true }); }
  },
};

await runAll(tests, (name) => process.argv.includes('--no-bench') && /^(bench|allocation)/.test(name));
