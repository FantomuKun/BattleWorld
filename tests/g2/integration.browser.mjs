// node tests/g2/integration.browser.mjs [--build] [--help]   Where every model of assets.json becomes visible in the real game, and whether it is placed correctly.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { start, noise } from './browser.mjs';
import { inspector } from './inspector.js';
import { TYPES, tierSet } from '../../src/systems/enemyTypes.js';
import { ITEMS } from '../../src/progression/data/items.js';
import { DEFS } from '../../src/systems/attacks/defs.js';

const ASSETS = JSON.parse(readFileSync(new URL('../../src/data/assets.json', import.meta.url))), size = Object.fromEntries(ASSETS.map((a) => [a.id, a.size_m]));
const { browser, url, mode, stop } = await start({ game: true, hook: true }), log = [], problems = [];
async function open() {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } }), loads = new Map();
  page.on('console', (m) => { if (!noise.test(m.text())) log.push(`${m.type()}: ${m.text()}`); }); page.on('pageerror', (e) => log.push(e.stack));
  page.on('response', (r) => { if (r.status() >= 400) log.push(`${r.status()} ${r.url()}`); });
  page.on('request', (r) => { if (r.resourceType() !== 'script' && /\.glb/.test(r.url())) loads.set(r.url(), (loads.get(r.url()) ?? 0) + 1); });      // the dev server also serves one script per file address
  await page.goto(`${url}/?seed=5`); await page.waitForFunction(() => window.__test, null, { timeout: 60000 });
  return { page, loads };
}
const { page, loads } = await open();
const check = (ok, text) => { if (!ok) problems.push(text); }, near = (a, b, t) => Math.abs(a - b) <= t;
await page.evaluate(inspector, ASSETS.map((a) => a.id));
await page.evaluate(() => { __test.god = true; __test.loop.stop(); __test.start('Orbit'); __test.advance(0.1); });

// ---- 1. usage: a model counts when hiding it changes the picture of the game ------------------------------------------------
const proof = new Map(), counts = [];
const see = async (label) => { for (const [id, px] of Object.entries(await page.evaluate((known) => G.visible(known), [...proof.keys()]))) if (px >= 12) proof.set(id, { label, px }); };
const views = [];                                                                           // measurements of all scenes
const measure = async (label) => { const m = await page.evaluate(() => G.measure()); m.label = label; views.push(m); return m; };
for (let tier = 1; tier <= 20; tier++) for (const path of tier >= 9 && tier <= 14 ? ['sea', 'land'] : [null]) {
  const set = tierSet(tier, path), label = `T${tier}${path ? ` ${path}` : ''}`;
  await page.evaluate(([t, p]) => { __test.toTier(t, p); __test.run.pickups.clear(); __test.fill(40); __test.advance(0.4); }, [tier, path]);
  await see(label); await measure(label);
  for (const t of set.normal) check(proof.has(t.id), `${label}: ${t.id} not visible`);
  if (set.boss) {
    await page.evaluate(() => { const { run } = __test, E = run.enemies; __test.boss(); const i = run.boss.index; E.x[i] = E.px[i] = run.player.x; E.z[i] = E.pz[i] = run.player.z - 5; for (let k = 0; k < 8; k++) __test.advance(0.1); });
    await see(`${label} Boss`); await measure(`${label} Boss`); check(proof.has(set.boss.id), `${label}: ${set.boss.id} not visible`);
  }
}
for (const tier of [3, 9, 17]) for (const path of tier === 9 ? ['sea', 'land'] : [null]) for (const [x, z] of [[0, 0], [12, 14], [-14, 22], [30, -20], [-32, -30], [45, 40], [79, 79]]) {     // props and borders
  await page.evaluate(([t, p, X, Z]) => { const { run } = __test, q = run.player; __test.toTier(t, p); q.x = q.px = X; q.z = q.pz = Z; __test.advance(0.1); }, [tier, path, x, z]); await see(`Arena T${tier}${path ? ` ${path}` : ''}`); await measure(`Arena T${tier}`);
}
// every attack and fusion: which weapon models it draws
const weapons = {}; let shots = 0;
for (const d of DEFS) {
  const r = await page.evaluate((id) => { const { run } = __test, q = run.player; q.x = q.px = q.z = q.pz = 0; __test.toTier(10, 'sea'); __test.give(id); __test.fill(45); const seen = new Set(), turns = []; for (let k = 0; k < 40; k++) { __test.advance(0.1); for (const w of G.weapons()) seen.add(w); if (k % 8 === 7) turns.push(...G.shotFacing()); } return { seen: [...seen], turns, proof: null }; }, d.id);
  weapons[d.id] = r.seen; shots += r.turns.length; for (const t of r.turns) check(t.dot > 0.97, `${d.id}: ${t.kind} flies ${t.dot.toFixed(2)} off its front`);
  for (let k = 0; k < 12 && r.seen.some((w) => !proof.has(w)); k++) { await see(d.id); await page.evaluate(() => __test.advance(0.13)); }
}
await page.evaluate(() => { __test.toTier(2, null); __test.give('Aura'); __test.boss(); const { run } = __test, E = run.enemies, i = run.boss.index; E.x[i] = E.px[i] = 0; E.z[i] = E.pz[i] = -4; for (let k = 0; k < 400 && !run.enemyShots.n; k++) __test.advance(1 / 30); __test.advance(0.3); });
await see('T2 Boss, Rundumschuss'); await measure('Rundumschuss');
// loot from real kills: the drop table decides, the bar is held so that the tier goes on
const loot = await page.evaluate(([plain, sources, slots]) => {
  const { run, game } = __test, { combat, director } = game._systems, P = run.pickups; __test.start('Orbit'); __test.toTier(3, null); run.holdT = 1e9; P.clear(); const first = {}; let kills = 0;
  const kill = (type) => {                                                                 // the first drop of each kind stays on the ground
    const n = P.n, a = Object.keys(first).length * 0.628, i = director.spawn(type, Math.sin(a) * 4, Math.cos(a) * 7); combat.kill(i); combat.sweep(); kills++;
    for (let k = P.n - 1; k >= n; k--) { const kind = P.kind[k] === 8 ? slots[P.ref[k]] : P.kind[k]; if (first[kind]) P.remove(k); else first[kind] = kills; }
  };
  while (kills < 20000 && Object.keys(first).length < 6) kill(plain[kills % plain.length]);
  for (let k = 0; k < 20000 && Object.keys(first).length < 10; k++) kill(sources[k % sources.length]);
  director.clearEnemies(); run.choice = null; run.phase = 'playing'; return first;
}, [['enemy_quark', 'enemy_gluon'], ['enemy_neutrino', 'enemy_lithium', 'enemy_iron', 'enemy_deuterium']].map((ids) => ids.map((id) => TYPES.find((t) => t.id === id).index)).concat([ITEMS.map((i) => i.slot)]));
check(Object.keys(loot).length === 10, `drops from kills: ${JSON.stringify(loot)}`);
await page.evaluate(() => __test.advance(0.4)); await see('Beute aus Kills'); await measure('Beute');
for (const kind of [7, 6]) {                                                                // the bonus orbs the game itself puts on the map
  const found = await page.evaluate((want) => { const { run } = __test, P = run.pickups; __test.start('Orbit'); __test.advance(want === 6 ? 11 : 0.5); for (let i = 0; i < P.n; i++) if (P.kind[i] === want) { const q = run.player; q.x = q.px = P.x[i] + 2.5; q.z = q.pz = P.z[i]; __test.advance(0.1); return true; } return false; }, kind);
  check(found, `no orb of kind ${kind}`); await see(kind === 7 ? 'großer Orb' : 'kleiner Orb'); await measure('Orb');
}
const unused = ASSETS.filter((a) => !proof.has(a.id)).map((a) => a.id);

// ---- 2. placement ----------------------------------------------------------------------------------------------------------
const seen = {}, bodies = views.flatMap((v) => v.items.map((i) => ({ ...i, view: v.label })));
for (const i of bodies) {
  const a = (seen[i.id] ??= { shells: new Set(), low: Infinity, high: -Infinity, extent: 0, count: 0 }); a.count += i.n; a.low = Math.min(a.low, i.low); a.high = Math.max(a.high, i.low); a.extent = Math.max(a.extent, i.extent); a.facing = Math.min(a.facing ?? 1, i.facing ?? 1); a.upright = Math.min(a.upright ?? 1, i.upright);
  if (i.shell) a.shells.add(`${i.shell.opacity}/${i.shell.order}/${i.shell.depthWrite}`);
  if (i.shell && !i.id.startsWith('pickup')) check(i.shell.over, `${i.id}: shell is drawn before its body`);
  check(i.finite, `${i.view}: ${i.id} has invalid numbers`); check(i.upright > 0.9999, `${i.view}: ${i.id} is tilted`);
}
const kind = (id) => id.split('_')[0], table = {};
for (const [id, a] of Object.entries(seen)) {
  const k = kind(id), want = size[id], range = k === 'prop' ? [0.75, 1.36] : k === 'enemy' ? [1, 1.16] : k === 'boss' ? [1, 1.09] : k === 'player' ? [0.9, 1.1] : null;
  (table[k] ??= []).push(+(a.extent / want).toFixed(3));
  if (k === 'enemy' || k === 'boss') { check(a.facing > 0.98, `${id} looks past the player (${a.facing.toFixed(3)})`); check(near(a.low, 0, 0.02) && near(a.high, 0, 0.02), `${id} stands at ${a.low.toFixed(3)}..${a.high.toFixed(3)}`); }
  if (['tile', 'border', 'prop', 'player'].includes(k)) check(near(a.low, 0, 0.031), `${id} stands at ${a.low.toFixed(3)}`);
  if (range) check(a.extent / want > range[0] * 0.9 && a.extent / want < range[1] * 1.1, `${id} is ${a.extent.toFixed(2)} m, size_m ${want}`);
}
const shells = Object.fromEntries(Object.entries(seen).filter(([, a]) => a.shells.size).map(([id, a]) => [id, [...a.shells].join(' ')]));
for (const [id, s] of Object.entries(shells)) check(/\/false$/.test(s), `${id} shell writes depth`);
for (const id of ['pickup_orb_big', 'prop_bubble_cluster']) check(shells[id]?.startsWith('0.45/'), `${id} shell ${shells[id]}`);
const chest = await page.evaluate(() => { const { run } = __test, P = run.pickups; P.clear(); const i = P.add(); P.x[i] = P.px[i] = run.player.x + 2; P.z[i] = P.pz[i] = run.player.z; P.kind[i] = 5; P.ref[i] = -1; P.age[i] = 1; P.pull[i] = 0; __test.advance(0); return G.chest(); });
check(near(chest.lidLow, chest.baseHigh, 0.06), `chest: lid starts at ${chest.lidLow}, base ends at ${chest.baseHigh}`); check(near(chest.lidX, chest.baseX, 0.02) && near(chest.lidZ, chest.baseZ, 0.08), `chest: lid beside the base ${JSON.stringify(chest)}`);
check(shots > 20, `only ${shots} shots measured`);
const gliders = await page.evaluate(() => { __test.toTier(10, 'sea'); __test.give('Sentinel'); __test.advance(0.5); return G.gliderFacing(); }); check(gliders.length > 0 && gliders.every((d) => d > 0.97), `Sentinel gliders fly ${gliders} off their front`);
// walking: the front of the player model points where the player goes; borders: no gap along two sides and in the corner
const walk = await page.evaluate(() => { const { run } = __test, out = []; for (const [x, z] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { run.player.dirX = x; run.player.dirZ = z; for (let k = 0; k < 60; k++) __test.advance(1 / 60); out.push(G.playerFacing()); } return out; });
for (const d of walk) check(d > 0.99, `player looks ${d.toFixed(2)} off its direction`);
const corners = [];
for (const [w, h] of [[390, 844], [1440, 900]]) { await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(150);
  for (const tier of [3, 12, 18]) for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const c = await page.evaluate(([t, X, Z]) => { const { run } = __test, q = run.player; __test.toTier(t, 'sea'); q.x = q.px = X * 79.5; q.z = q.pz = Z * 79.5; __test.advance(0); return G.corner(X, Z); }, [tier, sx, sz]); corners.push({ w, tier, sx, sz, ...c }); check(c.gapX < 0.005 && c.gapZ < 0.005 && c.corner, `corner ${sx}/${sz} T${tier} ${w}: ${JSON.stringify(c)}`); } }
await page.setViewportSize({ width: 390, height: 844 });
const dim = await page.evaluate(() => { const { run } = __test, q = run.player, out = {}; for (const t of [16, 17, 20]) { __test.toTier(t, null); run.enemies.clear(); q.x = q.px = 20; q.z = q.pz = 20; __test.advance(0); out[t] = G.dimming(); } return out; });
check(dim[16].dark === 0 && near(dim[16].ratio, 1, 0.01), `props T16 ${JSON.stringify(dim[16])}`); for (const t of [17, 20]) check(dim[t].dark === 1 && dim[t].ratio > 0.5 && dim[t].ratio < 0.7, `props T${t} ${JSON.stringify(dim[t])}`);

// ---- 3. loading and sharing --------------------------------------------------------------------------------------------------
const share = await page.evaluate(() => G.sharing()), fresh = await open(), twice = [...loads].filter(([, n]) => n !== 1);
check(loads.size === ASSETS.length && !twice.length, `${loads.size} model files, loaded twice: ${twice.map(([u]) => u)}`); check(share.copies.length === 0, `copied geometry: ${share.copies}`); check(share.plain.length === 0, `several plain meshes: ${share.plain}`);
const info = {};
for (const tier of [1, 14, 20]) {
  info[`T${tier}`] = await fresh.page.evaluate(async (t) => { const { run } = __test, q = run.player; __test.start('Projectile'); q.x = q.px = q.z = q.pz = 0; __test.god = true; __test.toTier(t, 'sea'); __test.give('Projectile', 'Orbit', 'Bar', 'Tentacle', 'Aura'); __test.fill(t === 1 ? 65 : 100); __test.loop.start(); await new Promise((r) => setTimeout(r, 2500)); const i = __test.info(); __test.loop.stop(); return { enemies: run.enemies.n, ...i }; }, tier);
}
const state = await page.evaluate(() => ({ missing: __test.assets.missing, failed: __test.assets.failed }));
await stop();
console.log(`${mode}: ${proof.size}/${ASSETS.length} models visible, ${loads.size} files loaded once, first drop after how many kills ${JSON.stringify(loot)}`);
for (const [id, p] of proof) counts.push(`${id}: ${p.label} (${p.px} px)`); console.log(counts.join('\n'));
console.log('attack -> models', JSON.stringify(weapons)); console.log('drawn size / size_m', JSON.stringify(Object.fromEntries(Object.entries(table).map(([k, v]) => [k, [Math.min(...v), Math.max(...v)]])))); console.log('shell opacity/order/depthWrite', JSON.stringify(shells));
console.log('shots measured', shots, 'gliders', gliders); console.log('chest', JSON.stringify(chest), 'player', JSON.stringify(walk), 'dimming', JSON.stringify(dim)); console.log('corners', JSON.stringify(corners.map((c) => [c.w, c.tier, c.sx, c.sz, c.gapX, c.gapZ, c.corner]))); console.log('sharing', JSON.stringify(share)); console.log('renderer.info', JSON.stringify(info));
console.log('unused', unused, 'log', log, 'problems', problems);
assert.deepEqual(unused, []); assert.deepEqual(state, { missing: [], failed: [] }); assert.deepEqual(log, []); assert.deepEqual(problems, []); console.log('integration ok');
