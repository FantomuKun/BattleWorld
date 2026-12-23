// Browser test of the whole game: node tests/g1/e2e.mjs [--port 5181] [--only name] [--no-bench]
// Uses the Chromium and Playwright of the machine; starts and stops its own server. No GPU: frame rates mean nothing here,
// so the bench only checks CPU time, draw calls, triangles, allocation and leaks (TECH_SPEC 7).
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { createServer, preview } from 'vite';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const arg = (name, fallback) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? fallback : process.argv[i + 1]; };
const port = Number(arg('port', 5181)), only = arg('only', null);

function playwright() {
  const local = createRequire(import.meta.url);
  try { return local('playwright'); } catch { /* fall through to the global install */ }
  return createRequire(path.join(execFileSync('npm', ['root', '-g'], { encoding: 'utf8' }).trim(), 'x.js'))('playwright');
}
const { chromium } = playwright();
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-precise-memory-info', '--js-flags=--expose-gc'] });
// Own cache folder: a dev server of someone else on this project is not disturbed. No reload while files are edited.
const server = await createServer({ root, cacheDir: path.join(root, 'node_modules/.vite-e2e'), logLevel: 'error', server: { port, strictPort: true, hmr: false } });
await server.listen();
const base = `http://localhost:${port}/`;

const problems = [];
function watch(page) {
  page.on('console', (m) => { if (m.type() === 'error' || (m.type() === 'warning' && !/GPU stall|GL Driver/.test(m.text()))) problems.push(`${m.type()}: ${m.text()}`); });
  page.on('pageerror', (e) => problems.push(`exception: ${e.stack ?? e}`));
  page.on('response', (r) => { if (r.status() >= 400) problems.push(`${r.status()} ${r.url()}`); });
  page.on('requestfailed', (r) => problems.push(`failed ${r.url()}`));
}
async function open(options = {}, query = '?seed=7') {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, ...options }), page = await context.newPage();
  watch(page);
  await page.goto(base + query);
  await page.waitForFunction(() => window.__test && document.querySelector('[data-screen="title"]'), null, { timeout: 60000 });
  return page;
}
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
      t.loop.stop(); t.god = true;
      const kit = ['Radiation', 'Orbit', 'Citadel', 'Bar', 'Laser', 'Tentacle'];
      // Views are built and uploaded at first use: touch every enemy, boss and pickup once, so that any later growth is a leak.
      t.start('Projectile');
      for (const path of ['sea', 'land']) for (let tier = 1; tier <= 20; tier++) { t.toTier(tier, path); t.fill(24); t.boss(); t.advance(1 / 60); }
      const hidden = [];
      t.stage.scene.traverse((o) => { if (!o.visible) { hidden.push(o); o.visible = true; } });
      t.stage.render();
      for (const o of hidden) o.visible = false;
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
    const lines = [], page = await open({ viewport: { width: 720, height: 450 } }), cdp = await page.context().newCDPSession(page);
    const over = [], kits = { fusions: [2, ['Radiation', 'Orbit', 'Projectile', 'Volley', 'Tentacle', 'Pulse']], bossFight: [8, ['Cardinal', 'Citadel', 'Armed Nef', 'Barrage Fire', 'Burst', 'Irradiation'], true], space: [18, ['Helios', 'Laser', 'Orbit', 'Fleet', 'Clone', 'Impact Salvo']] };
    for (const [name, [tier, attacks, boss]] of Object.entries(kits)) {
      await page.evaluate(([tier, attacks, boss]) => { const t = __test; t.loop.stop(); t.god = true; t.start('Projectile'); t.toTier(tier); t.give(...attacks); if (boss) t.boss(); t.fill(500); t.advance(3); }, [tier, attacks, boss]);
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
      // The throttle stalls the thread for about 1 ms at random moments: median of three windows instead of one p95.
      const windows = [];
      for (let k = 0; k < 3; k++) windows.push(await page.evaluate(() => __test.bench(120, 20)));
      const mid = (key) => windows.map((w) => w[key].p95).sort((x, y) => x - y)[1], b = windows[2];
      b.simSync.p95 = mid('simSync'); b.submit.p95 = mid('submit');
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
      const bytes = await page.evaluate(() => __test.allocation(300));
      lines.push(`${name}: n=${b.enemies}  sim+sync p50 ${b.simSync.p50.toFixed(1)} / p95 ${b.simSync.p95.toFixed(1)} ms  submit p50 ${b.submit.p50.toFixed(1)} / p95 ${b.submit.p95.toFixed(1)} ms  ${b.calls} calls  ${b.triangles} tris  ${(bytes / 1024).toFixed(2)} KiB/frame`);
      if (b.simSync.p95 > 4) over.push(`${name} sim+sync ${b.simSync.p95.toFixed(1)} ms`);
      if (b.submit.p95 > 4) over.push(`${name} submit ${b.submit.p95.toFixed(1)} ms`);
      if (b.calls > 60) over.push(`${name} ${b.calls} draw calls`);
      if (b.triangles > 500000) over.push(`${name} ${b.triangles} triangles`);
      if (bytes > 5120) over.push(`${name} ${bytes.toFixed(0)} bytes per frame`);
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

let failed = 0;
for (const [name, run] of Object.entries(tests)) {
  if (only && !name.includes(only)) continue;
  if (process.argv.includes('--no-bench') && name.startsWith('bench')) continue;
  problems.length = 0;
  const t = Date.now();
  try {
    const note = await run();
    if (problems.length) throw new Error(`browser reported:\n    ${problems.slice(0, 5).join('\n    ')}`);
    console.log(`ok    ${name} (${((Date.now() - t) / 1000).toFixed(1)} s)${note ? `\n    ${note}` : ''}`);
  } catch (error) { failed++; console.log(`FAIL  ${name}\n    ${error.message}${problems.length ? `\n    browser: ${problems.slice(0, 5).join('\n    ')}` : ''}`); }
  for (const context of browser.contexts()) await context.close();        // a failed test must not disturb the next one
}
await browser.close();
await server.close();
console.log(failed ? `${failed} failed` : 'all passed');
process.exit(failed ? 1 : 0);
