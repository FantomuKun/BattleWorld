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
    const T = window.__test, { run, assets } = T; while (contexts.size < 2 || ![...contexts].some((c) => c.isContextLost())) await new Promise((r) => setTimeout(r, 20));      // the pictures are drawn after the start
    const live = () => [...contexts].filter((c) => !c.isContextLost()).length, made = contexts.size, open = live(), out = { made, open };
    const { createPortraits } = await import('/src/ui/portraits.js'), g = assets.get('enemy_quark').body, listeners = () => Object.values(g._listeners ?? {}).reduce((n, l) => n + l.length, 0), before = listeners();
    let t = performance.now(); const wait = window.setTimeout, steps = []; window.setTimeout = (f, ms) => wait(() => { const a = performance.now(); f(); steps.push(performance.now() - a); }, ms);
    const IDS = [...new Set((await import('/src/progression/enemyInfo.js')).ENEMIES.map((e) => e.id))]; t = performance.now(); const drawn = createPortraits(assets); out.syncMs = +(performance.now() - t).toFixed(1); out.ok = await drawn.ready; window.setTimeout = wait; const pictures = new Map(IDS.map((id) => [id, drawn.get(id)]));
    out.steps = steps.length; out.stepMs = Math.round(Math.max(...steps)); out.pictures = pictures.size; out.listeners = listeners() - before; out.openAfter = live();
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
  assert.ok(r.ok); assert.ok(r.syncMs < 20, `${r.syncMs} ms before the first step`); assert.ok(r.steps > 3 && r.stepMs < 120, `${r.steps} steps, longest ${r.stepMs} ms`);
  assert.equal(r.made, 2); assert.equal(r.open, 1, 'only the game keeps a context'); assert.equal(r.openAfter, 1); assert.equal(r.listeners, 0, 'models keep no reference to the old renderer'); assert.deepEqual(r.empty, []); assert.equal(r.lacking, undefined, 'every row has a picture');
  assert.ok(Object.values(r.grown).every((v) => v <= 0), JSON.stringify(r.grown)); assert.ok(r.heapMB < 1, `${r.heapMB} MB`); assert.ok(r.tier < 16, `tier change ${r.tier} ms`);
}
{ // arrows to the three nearest big orbs: labels never cover each other, the pointers keep the true direction, the centre stays free
  for (const [width, height] of [[390, 844], [320, 568], [844, 390], [1440, 900]]) {
    const page = await browser.newPage({ viewport: { width, height } }); page.on('pageerror', (e) => log.push(e.stack)); await page.goto(`${url}/?seed=5`); await page.waitForFunction(() => window.__test, null, { timeout: 60000 });
    for (const dirs of [[0, 0.05, 0.1], [1.5, 1.55, 1.6, 1.6], [3.1, 3.2, -3.1, 3.0, 3.14], [-0.8, -0.7, -0.75, -0.72, -0.78, -0.71, -0.74, -0.76, -0.73], [0.2, 2, -2]]) {
      await page.evaluate((list) => { const T = __test, { run } = T; T.loop.stop(); T.start('Orbit'); const P = run.pickups; P.clear(); list.forEach((a, s) => { const i = P.add(); P.x[i] = P.px[i] = run.player.x + Math.sin(a) * (15 + 2 * s); P.z[i] = P.pz[i] = run.player.z - Math.cos(a) * (15 + 2 * s); P.kind[i] = 7; P.ref[i] = s; P.age[i] = 1; }); T.ui.sync(run, 1); }, dirs); await page.waitForTimeout(400); await page.evaluate(() => __test.ui.sync(__test.run, 1));
      const r = await page.evaluate(() => {
        const canvas = document.querySelector('.radar'), g = canvas.getContext('2d'), page = canvas.getBoundingClientRect(), k = canvas.width / page.width, all = __test.ui.hud.radar.boxes(), tags = all.map((a) => a.label), hit = []; tags.forEach((a, i) => tags.forEach((b, j) => { if (j > i && a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom) hit.push([i, j]); }));
        const middle = all.flatMap((a) => [a.label, a.arrow]).map((t) => Math.hypot(Math.max(0, t.left - innerWidth / 2, innerWidth / 2 - t.right), Math.max(0, t.top - innerHeight / 2, innerHeight / 2 - t.bottom)));
        const painted = (t) => { const d = g.getImageData((t.left - page.left) * k, (t.top - page.top) * k, (t.right - t.left) * k, (t.bottom - t.top) * k).data; let yellow = 0, white = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200 && d[i] > 220 && d[i + 2] > 220) white++; else if (d[i + 3] > 200 && d[i] > 110 && d[i] - d[i + 2] > 60) yellow++; return { yellow, white }; };
        return { n: tags.length, hit, clear: Math.min(...middle), dist: all.map((a) => `${a.metres}\u00a0m`), outside: tags.filter((t) => t.left < 0 || t.right > innerWidth || t.top < 0 || t.bottom > innerHeight).length, turn: all.map((a) => a.turn * 57.2958), paint: all.map((a) => [painted(a.arrow).yellow, painted(a.label).yellow, painted(a.label).white]) };
      });
      assert.ok(r.paint.every(([arrow, badge, text]) => arrow > 40 && badge > 10 && text > 20), `arrow, icon and text are painted: ${JSON.stringify(r.paint)}`);
      assert.equal(r.n, 3); assert.deepEqual(r.dist.toSorted(), ['15\u00a0m', '17\u00a0m', '19\u00a0m']); assert.ok(r.clear > 36, `${width}x${height}: ${r.clear} px free around the player`); assert.deepEqual(r.hit, [], `${width}x${height} ${dirs}`); assert.equal(r.outside, 0); r.turn.forEach((_, i) => { const a = dirs[(parseInt(r.dist[i], 10) - 15) / 2], d = Math.abs(((r.turn[i] - a * 57.3 + 540) % 360) - 180); assert.ok(d < 3.5, `pointer ${r.turn[i]} for ${a * 57.3}`); });
    }
    await page.close();
  }
}
{ // damage numbers: none crosses the player, few on the boss, all faint while it warns
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } }); page.on('pageerror', (e) => log.push(e.stack)); await page.goto(`${url}/?seed=5`); await page.waitForFunction(() => window.__test, null, { timeout: 60000 });
  const r = await page.evaluate(async () => {
    const T = __test, { run, bus, fx } = T, p = run.player, data = fx.numbers.mesh.geometry.attributes.aData.array, alpha = fx.numbers.mesh.material.uniforms.uAlpha, out = { crossing: 0, spawned: 0 }, wait = (ms) => new Promise((r) => setTimeout(r, ms));
    T.loop.stop(); T.god = true; T.start('Orbit'); T.toTier(6, null); T.boss(); const head = () => { let n = 0; for (let i = 0; i < data.length; i += 4) if (data[i + 2] > -90) n++; return n; }, count = (f) => { fx.numbers.clear(); f(); return head(); };
    for (let k = 0; k < 60; k++) { await wait(20); fx.sync(run, 1); fx.numbers.clear(); for (let j = 0; j < 8; j++) bus.emit('hit', { x: p.x + Math.random() * 3 - 1.5, z: p.z + Math.random() * 3 - 0.5, amount: 5, crit: j % 3 === 0, enemyIndex: -5 }); for (let i = 0; i < data.length; i += 4) if (data[i + 2] > -90) { out.spawned++; if (Math.abs(data[i] - p.x) < 1.2 && data[i + 1] > p.z - 0.4 && data[i + 1] < p.z + 2.2) out.crossing++; } }
    await wait(60); for (let k = 0; k < 40; k++) { fx.sync(run, 1); await wait(15); }
    out.onBoss = count(() => { for (let j = 0; j < 30; j++) bus.emit('hit', { x: 3, z: -6, amount: 5, crit: false, enemyIndex: run.boss.index }); });
    run.boss.state = 'telegraph'; for (let k = 0; k < 20; k++) { fx.sync(run, 1); await wait(20); } out.warn = alpha.value; run.boss.state = 'chase'; for (let k = 0; k < 20; k++) { fx.sync(run, 1); await wait(20); } out.calm = alpha.value; return out;
  });
  console.log(JSON.stringify(r)); assert.ok(r.spawned > 20); assert.equal(r.crossing, 0); assert.ok(r.onBoss >= 1 && r.onBoss <= 2, `${r.onBoss} numbers on the boss at once`); assert.ok(r.warn < 0.4 && r.calm === 1, JSON.stringify(r)); await page.close();
}
{ // hints of the HUD: none shows while a screen is open, not even while it fades in; the rest of their 2.4 s follows afterwards, a finished run drops them
  for (const mode of ['normal', 'option', 'system']) {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, reducedMotion: mode === 'system' ? 'reduce' : 'no-preference' }); page.on('pageerror', (e) => log.push(e.stack)); await page.goto(`${url}/?seed=5`); await page.waitForFunction(() => window.__test, null, { timeout: 60000 });
    if (mode === 'option') { await page.click('text=Optionen'); await page.click('.option:has([data-option=reduceFx])'); await page.keyboard.press('Escape'); }
    await page.evaluate(() => {                              // per frame: which hints can be seen, and is a screen open?
      window.seen = {}; window.under = []; let last = performance.now();
      const look = (now) => { const open = __test.ui.screens.top()?.name; for (const e of document.querySelectorAll('.hud .toast')) if (e.checkVisibility({ visibilityProperty: true })) { if (open) under.push(`${open}: ${e.textContent}`); else seen[e.textContent] = (seen[e.textContent] ?? 0) + now - last; } last = now; requestAnimationFrame(look); }; requestAnimationFrame(look);
    });
    const hint = (stat) => page.evaluate((stat) => __test.bus.emit('pickup', { kind: 'orbBig', stat, value: 2 }), stat), hints = () => page.evaluate(() => [...document.querySelectorAll('.hud .toast')].map((e) => e.textContent)), top = (name) => page.waitForFunction((n) => (__test.ui.screens.top()?.name ?? '') === n, name);
    const FIRST = 'Größe +2\u00a0%', LATE = 'Schaden +2\u00a0%';
    const cases = {
      card: [() => { __test.finishTier(); }, 'choice', () => page.keyboard.press('Digit1')],
      chest: [() => { __test.bus.emit('pickup', { kind: 'chest' }); }, 'choice', () => page.keyboard.press('Digit1')],
      pause: [null, 'pause', async () => { await page.click('[data-screen=pause] >> text=Optionen'); await top('options'); await page.waitForTimeout(100); await page.keyboard.press('Escape'); await top('pause'); await page.keyboard.press('Escape'); }],
      dead: [() => { __test.run.player.hp = 0; }, 'results', null],
      won: [() => { __test.toTier(20); __test.finishTier(); }, 'results', null],
    };
    for (const [name, [open, screen, close]] of Object.entries(cases)) {
      await page.evaluate(() => { const T = __test, d = T.game._systems.director; T.ui.screens.clear(); T.god = true; T.start('Orbit'); d.step = () => {}; d.clearEnemies(); T.run.pickups.clear(); window.seen = {}; window.under = []; });
      await hint('size'); await page.waitForTimeout(600); if (open) await page.evaluate(open); else await page.keyboard.press('Escape'); await top(screen);
      await hint('dmg'); await page.waitForTimeout(500); await page.screenshot({ path: `${dir}/hint-${name}-${mode}.png` }); await page.waitForTimeout(2300);
      assert.deepEqual(await page.evaluate(() => [...new Set(under)]), [], `${name}, ${mode}: hints under the open screen`);
      if (!close) { await page.evaluate(() => __test.start('Orbit')); await page.waitForTimeout(100); assert.deepEqual(await hints(), [], `${name}, ${mode}: the new run starts without old hints`); continue; }
      const before = (await page.evaluate(() => seen))[FIRST]; await close(); await top(''); await page.waitForTimeout(300); assert.deepEqual((await hints()).filter((t) => t === FIRST || t === LATE), [FIRST, LATE], `${name}, ${mode}: hints come back`); await page.screenshot({ path: `${dir}/hint-${name}-${mode}-after.png` });
      await page.waitForTimeout(2500); const { seen, under, left } = await page.evaluate(() => ({ seen: window.seen, under: window.under, left: document.querySelectorAll('.hud .toast').length }));
      assert.deepEqual(under, []); assert.equal(left, 0, 'the hints go away again'); assert.ok(before > 400 && before < 1200, `${before} ms before the screen`); for (const t of [FIRST, LATE]) assert.ok(Math.abs(seen[t] - 2400) < 250, `${name}, ${mode}: ${t} was visible for ${seen[t]} ms`);
      console.log(`hints, ${name}, ${mode}: ${Math.round(seen[FIRST])} ms (${Math.round(before)} before the screen), raised under the screen ${Math.round(seen[LATE])} ms`);
    }
    await page.close();
  }
}
{ // the real pause menu at 10 % health: changing gear never heals, in either order; a paid upgrade fills up only what it adds
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } }); page.on('pageerror', (e) => log.push(e.stack)); await page.goto(`${url}/?seed=5`); await page.waitForFunction(() => window.__test, null, { timeout: 60000 });
  const state = () => page.evaluate(() => { const { run, meta } = __test; return { hp: run.player.hp, max: run.stats.maxHp, paused: run.paused, heart: meta.data.equipped.heart, matter: meta.data.matter, endergy: meta.data.endergy }; });
  const click = async (q) => { await page.locator(q).last().click(); await page.waitForTimeout(60); };
  const paused = async (tab, work) => {                    // Esc, menu, work, back into the game for some steps
    await page.keyboard.press('Escape'); await page.waitForFunction(() => __test.run.paused); await click('[data-screen=pause] button:has-text("Entität")'); if (tab) await click(`.tab:has-text("${tab}")`); await work();
    for (let k = 0; k < 5 && (await state()).paused; k++) { await page.keyboard.press('Escape'); await page.waitForTimeout(60); }
    const t = await page.evaluate(() => __test.run.time); await page.waitForFunction((t) => __test.run.time > t + 0.05, t); return state();
  };
  const wear = (id) => paused(null, async () => { await click('[data-screen=entity] [data-key=heart0]'); await click(id ? `[data-screen=pick] [data-item=${id}]` : '[data-screen=pick] button:has-text("Ablegen")'); });
  const begin = async (heart, on) => {
    await page.evaluate(([heart, on]) => {
      const T = __test, { run, meta } = T, d = T.game._systems.director; T.loop.stop(); T.game.abandon(); T.ui.screens.clear(); T.god = false; meta.data.gear = ['matrix_basic', 'heart_iron', 'heart_sun']; meta.data.matterUp = { atk: 0, hp: 0, def: 0, lck: 0 }; meta.data.endergyUp = {}; meta.equip('heart', on ? heart : null); T.start('Projectile');
      d.step = () => {}; d.clearEnemies(); run.attacks.length = 0; run.pickups.clear(); run.level = 50; run.statsDirty = true; T.game.step(1 / 60); run.player.hp = run.stats.maxHp * 0.1; T.loop.start();
    }, [heart, on]);
    return state();
  };
  const share = (s) => s.hp / s.max, same = (a, b) => Math.abs(a - b) < 1e-9;
  for (const heart of ['heart_iron', 'heart_sun']) for (const on of [true, false]) {
    const first = await begin(heart, on), shares = [share(first)]; let s;
    for (let k = 0; k < 6; k++) { s = await wear((k % 2 === 0) === on ? null : heart); assert.equal(s.heart, (k % 2 === 0) === on ? null : heart); assert.ok(s.max !== first.max || k % 2, 'the heart counts'); shares.push(share(s)); }
    console.log(`${heart}, ${on ? 'off first' : 'on first'}: ${shares.map((x) => `${(100 * x).toFixed(1)} %`).join(' -> ')}`); assert.ok(shares.every((x) => same(x, 0.1)), `${heart}: ${shares}`); assert.equal(s.hp, first.hp);
  }
  { const first = await begin('heart_iron', true); for (const id of ['heart_sun', 'heart_iron', null, 'heart_sun', 'heart_iron']) assert.ok(same(share(await wear(id)), 0.1), `straight to ${id}`); assert.equal((await state()).hp, first.hp); }
  for (const [tab, key, purse, paid] of [['Materie', 'hp', 'matter', 2], ['Endergy', 'repeatLife', 'endergy', 2]]) {
    const first = await begin('heart_iron', true), price = await page.evaluate(([key, purse]) => { const { meta } = __test, next = () => (purse === 'matter' ? meta.matterPrice(key) : meta.endergyPrice(key)), data = structuredClone(meta.data); let sum = 0; meta.data[purse] = 1e9; for (let k = 0; k < 2; k++) { sum += next(); purse === 'matter' ? meta.buyMatter(key) : meta.buyEndergy(key); } Object.assign(meta.data, data); meta.data[purse] = sum; meta.refresh(); return sum; }, [key, purse]);
    const button = `[data-screen=${purse}] [data-key=${key}]`; let locked;
    const s = await paused(tab, async () => { for (let k = 0; k < paid; k++) await click(button); locked = await page.locator(button).last().isDisabled(); });
    assert.ok(price > 0 && locked, 'no money, no upgrade'); assert.equal(s[purse], 0); assert.ok(s.max > first.max); assert.ok(Math.abs(s.hp - first.hp - (s.max - first.max)) < 1e-6 * s.max, 'the upgrade fills up what it adds');
    const again = await paused(tab, async () => {}); assert.equal(again.hp, s.hp, 'opening the shop again changes nothing'); let last; for (const id of [null, 'heart_iron', null, 'heart_iron']) { last = await wear(id); assert.ok(same(share(last), share(s))); } assert.equal(last.hp, s.hp);
    console.log(`${tab}, ${paid} x ${key} for ${price}: ${(100 * share(first)).toFixed(1)} % -> ${(100 * share(s)).toFixed(1)} %, then gear off and on: ${(100 * share(last)).toFixed(1)} %`);
  }
  // buying and changing gear in the same pause: the order makes no difference, and nothing heals more than the purchase alone. "|" = back into the game in between
  const fund = (key, purse, n) => page.evaluate(([key, purse, n]) => { const { meta } = __test, matter = purse === 'matter', data = structuredClone(meta.data); let sum = 0; meta.data[purse] = 1e12; for (let k = 0; k < n; k++) { sum += matter ? meta.matterPrice(key) : meta.endergyPrice(key); if (!(matter ? meta.buyMatter(key) : meta.buyEndergy(key))) throw Error('not sold'); } Object.assign(meta.data, data); meta.data[purse] = sum; meta.refresh(); }, [key, purse, n]);
  for (const [tab, key, purse, n, heart, on] of [['Materie', 'hp', 'matter', 10, 'heart_iron', true], ['Materie', 'hp', 'matter', 10, 'heart_sun', false], ['Endergy', 'repeatLife', 'endergy', 3, 'heart_sun', true]]) {
    const play = async (plan) => {
      const first = await begin(heart, on); await fund(key, purse, n); let s = first;
      for (const part of plan.split(' | ')) s = await paused(null, async () => { for (const step of part.split(' ')) {
        if (step === 'buy') { await click(`.tab:has-text("${tab}")`); for (let k = 0; k < n; k++) await click(`[data-screen=${purse}] [data-key=${key}]`); }
        else { await click('.tab:has-text("Entität")'); await click('[data-screen=entity] [data-key=heart0]'); await click(step === 'on' ? `[data-screen=pick] [data-item=${heart}]` : '[data-screen=pick] button:has-text("Ablegen")'); }
      } });
      if (plan.includes('buy')) assert.equal(s[purse], 0, 'everything was paid'); return share(s);
    };
    const plain = await play('buy'), plans = on ? ['buy off', 'off buy', 'off buy on', 'off | buy | on'] : ['buy on', 'on buy', 'on buy off', 'on | buy | off'], shares = [];
    for (const plan of plans) shares.push(await play(plan));
    const free = await play(on ? 'off on off on' : 'on off on off');
    console.log(`${key} x ${n}, ${heart} ${on ? 'worn' : 'not worn'}: only buying ${(100 * plain).toFixed(1)} %; ${plans.map((x, i) => `${x} ${(100 * shares[i]).toFixed(1)} %`).join('; ')}; no purchase ${(100 * free).toFixed(1)} %`);
    assert.ok(plain > 0.1001); assert.ok(shares.every((x) => same(x, plain)), `${plain}: ${shares}`); assert.ok(same(free, 0.1));
  }
  await page.close();
}
{ // no second context: role icons instead of pictures, one warning, the game goes on
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } }), warnings = []; page.on('console', (m) => { if (m.type() === 'warning' && /Gegnerbilder/.test(m.text())) warnings.push(m.text()); }); page.on('pageerror', (e) => log.push(e.stack));
  await page.addInitScript(() => { const get = HTMLCanvasElement.prototype.getContext; let n = 0; HTMLCanvasElement.prototype.getContext = function (type, ...rest) { return /webgl/.test(type) && ++n > 1 ? null : get.call(this, type, ...rest); }; });
  await page.goto(`${url}/?seed=5`); await page.waitForFunction(() => window.__test, null, { timeout: 60000 }); await page.evaluate(() => __test.start('Orbit')); await page.waitForTimeout(800);
  assert.deepEqual(await page.evaluate(() => [document.querySelectorAll('.foe').length > 0, document.querySelectorAll('.foes .portrait').length, document.querySelectorAll('.foe .figure .icon.role').length, __test.run.phase]), [true, 0, 0, 'playing']); assert.equal(warnings.length, 1); await page.close();
}
await stop(); assert.deepEqual(log, []); console.log('real game ok');
