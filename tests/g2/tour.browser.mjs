// node tests/g2/tour.browser.mjs [--out <folder>] [--help]   Pictures of the running game at 390x844: tiers, bosses, corners, attacks, arrows.
// The loop runs; it is only held for the moment of the picture. Nothing is checked here except the console, look at the pictures.
import assert from 'node:assert/strict';
import { start, noise } from './browser.mjs';
import { tierSet } from '../../src/systems/enemyTypes.js';
import { DEFS } from '../../src/systems/attacks/defs.js';
const { browser, url, out, stop } = await start({ game: true, hook: true }), log = [];
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
page.on('console', (m) => { if (!noise.test(m.text())) log.push(m.text()); }); page.on('pageerror', (e) => log.push(e.stack));
await page.goto(`${url}/?seed=5`); await page.waitForFunction(() => window.__test, null, { timeout: 60000 }); await page.evaluate(() => { __test.god = true; });
const shot = async (name, box) => { await page.evaluate(() => __test.loop.stop()); await page.screenshot({ path: `${out}/${name}.png`, ...(box && { clip: box }) }); await page.evaluate(() => __test.loop.start()); };
const paths = (tier) => (tier >= 9 && tier <= 14 ? ['sea', 'land'] : [null]), LEVEL = [1, 8, 30, 80, 170, 400, 900, 1900, 4000, 8000, 17000, 33000, 66000, 130000, 260000, 5e5, 1e6, 2e6, 4e6, 8e6];
const kit = (tier) => (tier < 5 ? ['Projectile'] : tier < 9 ? ['Rapid Fire', 'Orbit'] : tier < 15 ? ['Barrage Fire', 'Burst', 'Ring'] : ['Sentinel', 'Radiation', 'Tentacle', 'Volley']);
const enter = (tier, path, attacks, x = 0, z = 0) => page.evaluate(([t, p, ids, X, Z, level]) => { const { run } = __test, q = run.player; __test.start('Projectile'); q.x = q.px = X; q.z = q.pz = Z; run.level = level; run.statsDirty = true; __test.toTier(t, p); __test.give(...ids); __test.loop.start(); }, [tier, path, attacks, x, z, LEVEL[tier - 1]]);

for (let tier = 1; tier <= 20; tier++) for (const path of paths(tier)) {
  await enter(tier, path, kit(tier)); await page.evaluate((n) => __test.fill(n), tier === 1 ? 40 : 75);
  await page.waitForFunction(() => __test.run.time > 2.2, null, { timeout: 60000 }); await shot(`tier-${String(tier).padStart(2, '0')}${path ? `-${path}` : ''}`);
}
for (let tier = 1; tier <= 20; tier++) for (const path of paths(tier)) if (tierSet(tier, path).boss) {
  await enter(tier, path, ['Aura']);
  await page.evaluate(() => { const { run } = __test, E = run.enemies; __test.boss(); const i = run.boss.index; E.x[i] = E.px[i] = run.player.x + 1; E.z[i] = E.pz[i] = run.player.z + 5.5; E.hp[i] = 1e15; });
  await page.evaluate(() => new Promise((done) => { const look = () => { const b = __test.run.boss; if (b?.state === 'telegraph' && b.t > 0.55) { __test.loop.stop(); done(); } else requestAnimationFrame(look); }; look(); }));
  await shot(`boss-${String(tier).padStart(2, '0')}${path ? `-${path}` : ''}`);
}
for (const [name, x, z] of [['no', 1, -1], ['nw', -1, -1], ['so', 1, 1], ['sw', -1, 1]]) for (const tier of [3, 12, 18]) { await enter(tier, 'sea', ['Projectile'], x * 77, z * 77); await page.waitForTimeout(700); await shot(`corner-${name}-t${tier}`); }
for (const d of DEFS) {                                      // held while a shot is on its way, or just after the cast
  await enter(10, 'sea', [d.id]); await page.evaluate(() => __test.fill(25));
  await page.evaluate((id) => new Promise((done) => {
    const { run, bus } = __test, S = run.shots, from = performance.now(); let cast = -1; const off = bus.on('attackFx', (e) => { if (e.attackId === id) cast = run.time; });
    const look = () => { let hit = cast >= 0 && run.time - cast > 0.05 && run.time - cast < 0.3 && !S.n; for (let i = 0; i < S.n; i++) { const r = Math.hypot(S.x[i] - run.player.x, S.z[i] - run.player.z); if (r > 1.3 && r < 4.2) hit = true; } if ((hit && run.time > 0.8) || performance.now() - from > 6000) { __test.loop.stop(); off(); done(); } else requestAnimationFrame(look); }; look();
  }), d.id); await shot(`attack-${d.id.replace(/ /g, '-')}`, { x: 0, y: 227, width: 390, height: 390 });
}
for (const tier of [3, 18]) { await enter(tier, null, ['Aura']); await page.evaluate(() => { const { run } = __test, P = run.pickups, q = run.player; __test.game._systems.director.clearEnemies(); P.clear(); [[0], [1], [2], [3], [4], [5], [6, 0], [7, 2], [8, 0], [8, 7], [8, 20], [8, 29]].forEach(([kind, ref = -1], k) => { const i = P.add(), a = k * Math.PI / 6; P.x[i] = P.px[i] = q.x + Math.sin(a) * 3.6; P.z[i] = P.pz[i] = q.z - Math.cos(a) * 3.6; P.kind[i] = kind; P.ref[i] = ref; P.age[i] = 1; P.pull[i] = 0; P.value[i] = 0; }); }); await page.waitForTimeout(400); await shot(`loot-t${tier}`, { x: 0, y: 227, width: 390, height: 390 }); }
await enter(13, 'sea', ['Aura']); await page.evaluate(() => { const { run } = __test, P = run.pickups, q = run.player; P.clear(); [[0, 20], [0.08, 17], [0.16, 21], [1.5, 15], [1.62, 18], [3.2, 16], [-2.2, 105], [-2.1, 88], [-2.0, 19]].forEach(([a, d], s) => { const i = P.add(); P.x[i] = P.px[i] = q.x + Math.sin(a) * d; P.z[i] = P.pz[i] = q.z - Math.cos(a) * d; P.kind[i] = 7; P.ref[i] = s; P.age[i] = 1; P.pull[i] = 0; P.value[i] = 5; }); }); await page.waitForTimeout(500); await shot('arrows-t13');
await stop(); assert.deepEqual(log, []); console.log('tour ok');
