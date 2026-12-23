// node tests/g2/game.browser.mjs [--help]   The interface and effects on the real game (window.__test).
import assert from 'node:assert/strict';
import { start, noise } from './browser.mjs';
const { browser, url, out: dir, stop } = await start({ game: true, dev: true, flags: ['--enable-precise-memory-info', '--js-flags=--expose-gc'] }), log = [];
for (const [name, width, height] of [['phone', 390, 844], ['desktop', 1440, 900]]) {
  const page = await browser.newPage({ viewport: { width, height } });
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|GL Driver/.test(m.text())) log.push(m.text()); }); page.on('pageerror', (e) => log.push(e.stack)); page.on('response', (r) => { if (r.status() >= 400) log.push(`${r.status()} ${r.url()}`); });
  await page.goto(`${url}/?seed=5`); await page.waitForFunction(() => window.__test, null, { timeout: 60000 });
  await page.keyboard.press('Enter'); await page.waitForTimeout(60); await page.keyboard.press('Enter');
  assert.equal(await page.evaluate(() => __test.run.phase), 'playing');
  await page.evaluate(() => { __test.god = true; __test.loop.stop(); __test.advance(6); }); await page.screenshot({ path: `${dir}/game-${name}-tier1.png` });
  // hold D, the real card screen opens, D is released, a card is chosen, the player stands still in the next tier
  await page.evaluate(() => __test.loop.start()); await page.keyboard.down('KeyD'); await page.waitForTimeout(300); const x0 = await page.evaluate(() => __test.run.player.x); assert.ok(x0 > 0.2);
  await page.evaluate(() => __test.finishTier()); await page.waitForFunction(() => __test.run.phase === 'choice'); await page.keyboard.up('KeyD'); await page.waitForTimeout(400); await page.screenshot({ path: `${dir}/game-${name}-cards.png` });
  await page.keyboard.press('Digit1'); await page.waitForFunction(() => __test.run.phase === 'playing' && __test.run.tier === 2); const x1 = await page.evaluate(() => __test.run.player.x); await page.waitForTimeout(400); assert.equal(await page.evaluate(() => __test.run.player.x), x1, 'player stands still');
  await page.evaluate(() => { __test.loop.stop(); __test.toTier(8, null); __test.give('Orbit', 'Pulse', 'Ray', 'Rapid Fire'); __test.run.level = 17970; __test.run.statsDirty = true; __test.advance(3); __test.boss(); __test.advance(4); }); await page.screenshot({ path: `${dir}/game-${name}-boss.png` });
  const boss = await page.evaluate(() => ({ text: document.querySelector('.foe.boss small').textContent, max: __test.run.boss.maxHp })), compact = (await import('../../src/ui/format.js')).compact;
  assert.ok(boss.text.startsWith(`HP ${compact(boss.max)} `), `boss HP in the list: ${boss.text}, in the fight ${boss.max}`);
  await page.evaluate(() => __test.loop.start()); await page.keyboard.press('Escape'); await page.waitForTimeout(300); assert.ok(await page.evaluate(() => __test.run.paused)); await page.click('text=Run beenden'); await page.click('text=Wirklich beenden?'); await page.waitForTimeout(300); await page.screenshot({ path: `${dir}/game-${name}-over.png` });
  assert.equal(await page.evaluate(() => __test.meta.data.records.runs), 1); assert.equal(await page.evaluate(() => __test.meta.data.records.kills), await page.evaluate(() => __test.run.totalKills));
  await page.close();
}
{ // enemy pictures: one drawing, no second context left, cheap tier change, nothing grows over 10 runs
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } }); page.on('pageerror', (e) => log.push(e.stack)); page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !noise.test(m.text())) log.push(m.text()); });
  await page.addInitScript(() => { const get = HTMLCanvasElement.prototype.getContext; window.contexts = new Set(); HTMLCanvasElement.prototype.getContext = function (type, ...rest) { const c = get.call(this, type, ...rest); if (c && /webgl/.test(type)) window.contexts.add(c); return c; }; });
  await page.goto(`${url}/?seed=5`); await page.waitForFunction(() => window.__test, null, { timeout: 60000 });
  const r = await page.evaluate(async () => {
    const T = window.__test, { run, assets } = T, live = () => [...contexts].filter((c) => !c.isContextLost()).length, made = contexts.size, open = live(), out = { made, open };
    const { renderPortraits } = await import('/src/ui/portraits.js'), g = assets.get('enemy_quark').body, listeners = () => Object.values(g._listeners ?? {}).reduce((n, l) => n + l.length, 0), before = listeners();
    let t = performance.now(); const pictures = renderPortraits(assets); out.drawMs = Math.round(performance.now() - t); out.pictures = pictures.size; out.listeners = listeners() - before; out.openAfter = live();
    out.empty = [...pictures].filter(([, c]) => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 128) n++; return n < c.width * c.height * 0.05; }).map(([id]) => id);
    T.god = true; T.loop.stop(); out.tier = 0;
    const round = () => { T.start('Orbit'); T.advance(0.5); for (let tier = 1; tier <= 20; tier++) { T.toTier(tier, tier % 2 ? 'sea' : 'land'); t = performance.now(); T.ui.sync(run, 1); out.tier = Math.max(out.tier, performance.now() - t); if (document.querySelectorAll('.foes .portrait').length !== document.querySelectorAll('.foe').length) out.lacking = tier; T.advance(0.1); } T.game.abandon(); };
    const state = () => { T.start('Orbit'); T.advance(0); gc();      // the same moment of a run each time
      return { ...T.info(), nodes: document.querySelectorAll('*').length, contexts: contexts.size, live: live(), heap: performance.memory.usedJSHeapSize }; };
    // every visible row, both paths and the bosses, against what the game puts on the field
    const { ENEMIES: LIST, tierEnemies } = await import('/src/progression/enemyInfo.js'), { T: TEXT, ENEMY } = await import('/src/ui/strings.js'), { compact } = await import('/src/ui/format.js'), F = run.enemies; out.rows = 0; out.wrongRows = [];
    T.start('Orbit');
    for (let tier = 1; tier <= 20; tier++) for (const path of tier >= 9 && tier <= 14 ? ['sea', 'land'] : [null]) {
      T.toTier(tier, path); run.path = path;             // tier 9 rolls its path by itself
      if (tierEnemies(tier, path).some((e) => e.role === 'boss')) T.boss(); T.ui.sync(run, 1);
      const want = tierEnemies(tier, path).sort((a, b) => (a.role === 'boss') - (b.role === 'boss')).map((e) => { const i = T.game._systems.director.spawn(LIST.indexOf(e), 9, 9); return `${e.role === 'boss' ? 'BOSS' : TEXT.level(compact(F.level[i]))} ${ENEMY[e.id]}${TEXT.foeStats(F.maxHp[i], F.dmg[i])}`; });
      const seen = [...document.querySelector('.foes').children].map((r) => r.textContent); out.rows += seen.length;
      if (JSON.stringify([...seen].sort()) !== JSON.stringify(want.sort())) out.wrongRows.push({ tier, path, seen, want });
    }
    T.game.abandon();
    // warm-up: draw every enemy and pickup model once, they reach the graphics card on first sight
    const { spawnPickup, PICKUP } = await import('/src/progression/loot.js'), { ITEMS } = await import('/src/progression/index.js'), { ENEMIES } = await import('/src/progression/enemyInfo.js');
    round(); round(); T.start('Orbit'); for (let k = 0; k < PICKUP.gear; k++) spawnPickup(run, k, 2, k / 2, 1, 0); ITEMS.forEach((_, i) => spawnPickup(run, PICKUP.gear, -2, i / 9, 1, i)); ENEMIES.forEach((_, i) => T.game._systems.director.spawn(i, (i % 10) - 5, i / 12 - 4)); T.advance(0); T.game.abandon();
    const a = state(); for (let i = 0; i < 10; i++) round(); const b = state();
    out.grown = Object.fromEntries(['geometries', 'textures', 'programs', 'nodes', 'contexts', 'live'].map((k) => [k, b[k] - a[k]])); out.heapMB = +((b.heap - a.heap) / 1048576).toFixed(2); return out;
  });
  console.log(JSON.stringify(r)); await page.close();
  assert.deepEqual(r.wrongRows, [], 'list = game'); assert.equal(r.rows, 94, 'every enemy was listed');
  assert.equal(r.made, 2); assert.equal(r.open, 1, 'only the game keeps a context'); assert.equal(r.openAfter, 1); assert.equal(r.listeners, 0, 'models keep no reference to the old renderer'); assert.deepEqual(r.empty, []); assert.equal(r.lacking, undefined, 'every row has a picture');
  assert.ok(Object.values(r.grown).every((v) => v <= 0), JSON.stringify(r.grown)); assert.ok(r.heapMB < 1, `${r.heapMB} MB`); assert.ok(r.tier < 16, `tier change ${r.tier} ms`);
}
await stop(); assert.deepEqual(log, []); console.log('real game ok');
