// node tests/g2/fx.browser.mjs <base url> <picture folder>   Draw calls, allocation, reduced effects, pictures.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const [url, dir] = process.argv.slice(2);
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-precise-memory-info', '--js-flags=--expose-gc'] }), log = [];
for (const [name, width, height] of [['phone', 390, 844], ['desktop', 1440, 900]]) {
  const page = await browser.newPage({ viewport: { width, height } });
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|GL Driver/.test(m.text())) log.push(m.text()); }); page.on('pageerror', (e) => log.push(e.message)); page.on('response', (r) => { if (r.status() >= 400) log.push(`${r.status()} ${r.url()}`); });
  await page.goto(`${url}/dev/g2/fx.html`); await page.waitForSelector('body[data-ready]', { timeout: 60000 });
  await page.evaluate(() => { g2.live = false; for (let i = 0; i < 8; i++) g2.frame(); g2.volley(); g2.bus.emit('kill', { x: 2, z: 2, typeId: 0, isBoss: false }); g2.bus.emit('pickup', { kind: 'orbBig', x: -1.2, z: 1.2, value: 1, stat: 'crit' }); g2.bus.emit('heal', { amount: 1250 }); });
  await page.evaluate(async () => { for (let i = 0; i < 5; i++) { await new Promise((r) => setTimeout(r, 30)); g2.frame(); } });
  await page.screenshot({ path: `${dir}/fx-${name}.png` });
  if (name === 'desktop') {
    const r = await page.evaluate(() => {
      const { stage, fx, game, bus } = g2, info = stage.renderer.info.render, draw = () => { stage.render(); return info.calls; };
      const cost = (mesh) => { const v = mesh.visible; mesh.visible = false; const a = draw(); mesh.visible = v; return draw() - a; };
      const calls = { numbers: cost(fx.numbers.mesh), bars: cost(fx.bars.mesh), particles: cost(fx.particles.mesh), all: draw() }, barCount = fx.bars.count, finite = [...fx.bars.mesh.geometry.attributes.aBar.array].every(Number.isFinite);
      game.scene({ tier: 8, boss: true }); game.run.enemies.lastHit[game.run.boss.index] = game.run.time; fx.sync(game.run, 1); const withBoss = fx.bars.count; let shown = 0; const E = game.run.enemies; for (let i = 0; i < E.n; i++) if (i !== game.run.boss.index && E.lastHit[i] > game.run.time - 1.5 && E.hp[i] < E.maxHp[i]) shown++;
      const hit = { x: 1, z: 1, amount: 22300, crit: false, typeId: 0 }; for (let i = 0; i < 2000; i++) { bus.emit('hit', hit); fx.sync(game.run, 1); }
      gc(); const m0 = performance.memory.usedJSHeapSize; for (let i = 0; i < 5000; i++) { bus.emit('hit', hit); fx.sync(game.run, 1); } const bytes = (performance.memory.usedJSHeapSize - m0) / 5000;
      const t = performance.now(); for (let i = 0; i < 2000; i++) { bus.emit('hit', hit); fx.sync(game.run, 1); } const ms = (performance.now() - t) / 2000;
      return { calls, barCount, finite, withBoss, shown, bytes: Math.round(bytes), ms };
    });
    console.log(JSON.stringify(r)); assert.deepEqual([r.calls.numbers, r.calls.bars, r.calls.particles], [1, 1, 1]); assert.ok(r.barCount > 5); assert.ok(r.finite, 'bar positions are numbers'); assert.equal(r.withBoss, r.shown, 'the boss gets no small bar'); assert.ok(r.bytes < 200, `${r.bytes} bytes per frame`);
  }
  await page.close();
}
await browser.close(); assert.deepEqual(log, []); console.log('fx ok');
