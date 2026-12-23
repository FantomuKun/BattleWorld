import test from 'node:test';
import assert from 'node:assert/strict';
import { loot, ITEMS, computeStats } from '../../src/progression/index.js';
import { PROGRESSION as P } from '../../src/config/progression.js';
import { enemyXp, typeIndex, ENEMIES } from '../../src/progression/enemyInfo.js';
import { setup, createRng, script, near } from './helpers.js';

const { PICKUP } = loot, no = () => 0.999;
const events = (bus) => { const list = []; bus.on('pickup', (e) => list.push({ ...e })); return list; };
const quiet = (run) => { run.loot.phase = 3; run.loot.orbTimer = -1e9; };     // no orbs in tests about other loot
const kinds = (run) => Array.from(run.pickups.kind.slice(0, run.pickups.n));

test('drop rates over 100,000 kills', () => {
  const { run } = setup(), rng = createRng(9), n = 100_000, seen = Array(9).fill(0);
  for (let i = 0; i < n; i++) { loot.onKill(run, 0, rng); for (const k of kinds(run)) seen[k]++; run.pickups.clear(); }
  const expected = [0.12, 0.04, 0.01, 0.006, 0.003, 0.002, 0, 0, 0.04];
  expected.forEach((p, k) => assert.ok(Math.abs(seen[k] - n * p) <= 4 * Math.sqrt(n * p * (1 - p)), `${k}: ${seen[k]}`));
});

test('gems: 1x / 3x / 10x enemy XP, XP bonus applies', () => {
  for (const [roll, kind, mult] of [[0.005, 'xpLarge', 10], [0.03, 'xpMedium', 3], [0.1, 'xpSmall', 1]]) {
    const { run, bus, meta } = setup(), seen = events(bus); quiet(run);
    run.runBonuses.xp = 50; computeStats(run, meta);
    loot.onKill(run, 0, script([roll, 0]));
    assert.deepEqual(kinds(run), [PICKUP[kind]]);
    run.player.x = run.pickups.x[0]; run.player.z = run.pickups.z[0];
    loot.step(run, 1 / 60, bus, no);
    assert.equal(run.pickups.n, 0); assert.equal(seen[0].kind, 'xp'); assert.ok(near(seen[0].value, enemyXp('enemy_neutrino') * mult * 1.5));
    assert.ok(run.level > 1 && run.statsDirty);
  }
});

test('heal and chest only report; heal is 15 % of MaxHealth', () => {
  const { run, bus } = setup(), seen = events(bus); quiet(run);
  loot.spawnPickup(run, PICKUP.heal, 0, 0); loot.spawnPickup(run, PICKUP.chest, 0, 0);
  loot.step(run, 1 / 60, bus, no);
  assert.deepEqual(seen.map((e) => e.kind).sort(), ['chest', 'heal']); assert.equal(seen.find((e) => e.kind === 'heal').value, 15);
  assert.equal(run.player.hp, 100); assert.equal(run.choice, null);
});

test('pickup radius: 1.6 m stays, 1.4 m flies in', () => {
  const { run, bus } = setup(); quiet(run);
  loot.spawnPickup(run, PICKUP.xpSmall, 1.6, 0, 1); loot.spawnPickup(run, PICKUP.xpSmall, 0, 1.4, 1);
  for (let i = 0; i < 30; i++) loot.step(run, 1 / 60, bus, no);
  assert.equal(run.pickups.n, 1); assert.ok(near(run.pickups.x[0], 1.6, 1e-6));
});

test('magnet pulls all gems and heals, but no orbs, chests or gear', () => {
  const { run, bus } = setup(); quiet(run);
  for (const k of [PICKUP.xpSmall, PICKUP.xpLarge, PICKUP.heal, PICKUP.orbSmall, PICKUP.chest, PICKUP.gear]) loot.spawnPickup(run, k, 40, 0, 1, 0);
  loot.spawnPickup(run, PICKUP.magnet, 0, 0);
  for (let i = 0; i < 240; i++) loot.step(run, 1 / 60, bus, no);
  assert.deepEqual(kinds(run).sort(), [PICKUP.chest, PICKUP.orbSmall, PICKUP.gear]);
});

test('boss: heal and chest are certain and fly to the player, matrix chance is 33 %', () => {
  const { run, bus } = setup(), rng = createRng(21); quiet(run);
  run.boss = { typeId: typeIndex('boss_dna'), x: 9, z: 0, hp: 0, maxHp: 1 };
  let matrix = 0; const n = 20_000;
  for (let i = 0; i < n; i++) {
    loot.onKill(run, -1, rng); const k = kinds(run);
    assert.ok(k.includes(PICKUP.heal) && k.includes(PICKUP.chest)); if (k.includes(PICKUP.gear)) matrix++;
    if (i < n - 1) run.pickups.clear();
  }
  assert.ok(Math.abs(matrix / n - 0.33) < 0.015);
  const seen = events(bus);
  for (let i = 0; i < 180; i++) loot.step(run, 1 / 60, bus, no);
  assert.ok(seen.some((e) => e.kind === 'chest')); assert.equal(run.pickups.n, 0);
});

test('big orbs: 3 per phase, 14-22 m away, nine different stats over the run', () => {
  const { run, bus } = setup(), rng = createRng(33);
  const big = () => { const p = run.pickups, out = []; for (let i = 0; i < p.n; i++) if (p.kind[i] === PICKUP.orbBig) out.push(p.ref[i]); return out; };
  run.loot.orbTimer = -1e9;
  loot.step(run, 1 / 60, bus, rng); assert.equal(big().length, 3);
  for (let i = 0; i < 3; i++) { const d = Math.hypot(run.pickups.x[i], run.pickups.z[i]); assert.ok(d >= 13.99 && d <= 22.01, String(d)); }
  run.tier = 8; loot.step(run, 1 / 60, bus, rng); assert.equal(big().length, 3);
  run.tier = 9; loot.step(run, 1 / 60, bus, rng); assert.equal(big().length, 6);
  run.tier = 15; loot.step(run, 1 / 60, bus, rng); assert.equal(big().length, 9); assert.equal(new Set(big()).size, 9);
});

test('small orbs: one per 10 s, at most 10, 3.5-9 m', () => {
  const { run, bus } = setup(), rng = createRng(8); run.loot.phase = 3;
  for (let i = 0; i < 9.9 * 60; i++) loot.step(run, 1 / 60, bus, rng);
  assert.equal(run.pickups.n, 0);
  for (let i = 0; i < 60 * 200; i++) loot.step(run, 1 / 60, bus, rng);
  assert.equal(run.pickups.n, 10);
  for (let i = 0; i < 10; i++) { const d = Math.hypot(run.pickups.x[i], run.pickups.z[i]); assert.ok(d >= 3.49 && d <= 9.01); }
  assert.ok(!kinds(run).includes(PICKUP.orbBig));
});

test('every orb type gives its value; big orbs are remembered for fusions', () => {
  loot.ORB_STATS.forEach((stat, ref) => [PICKUP.orbBig, PICKUP.orbSmall].forEach((kind, i) => {
    const value = P.loot.orbValue[stat][i];
    if (!value) return;
    const { run, bus, meta } = setup(), seen = events(bus); quiet(run);
    loot.spawnPickup(run, kind, 0, 0, value, ref); loot.step(run, 1 / 60, bus, no);
    assert.equal(run.runBonuses[stat], value); assert.equal(seen[0].stat, stat); assert.equal(run.statsDirty, true);
    assert.equal(run.runBonuses.bigOrbs.has(stat), kind === PICKUP.orbBig);
    computeStats(run, meta); assert.equal(run.statsDirty, false);
  }));
});

test('a capped stat turns into damage but still unlocks its fusion', () => {
  const { run, bus, meta } = setup(); quiet(run);
  run.runBonuses.size = 900; computeStats(run, meta);
  loot.spawnPickup(run, PICKUP.orbBig, 0, 0, 10, loot.ORB_STATS.indexOf('size')); loot.step(run, 1 / 60, bus, no);
  assert.equal(run.runBonuses.dmg, 5); assert.ok(run.runBonuses.bigOrbs.has('size'));
});

test('gear: only from its source enemy, works at once, duplicate gives 1 Endergy', () => {
  assert.equal(ITEMS.length, 34);
  for (const it of ITEMS) if (it.source) assert.ok(ENEMIES.some((e) => e.id === it.source && e.tier === it.tier), it.id);
  for (let i = 0; i < ITEMS.length; i++) {
    if (!ITEMS[i].source) continue;
    const { run, bus, meta } = setup(), seen = events(bus); quiet(run);
    for (let k = 0; k < 2; k++) { loot.spawnPickup(run, PICKUP.gear, 0, 0, 0, i); loot.step(run, 1 / 60, bus, no); }
    assert.ok(meta.owns(ITEMS[i].id)); assert.deepEqual(seen.map((e) => e.duplicate), [false, true]); assert.equal(run.endergyEarned, 1);
    assert.equal(run.gearFound.length, 1);
  }
  const { run } = setup(); run.enemies.type[0] = typeIndex('enemy_quark');
  for (let i = 0; i < 3000; i++) loot.onKill(run, 0, createRng(i));
  assert.ok(!kinds(run).includes(PICKUP.gear));
});

test('a full pool keeps the XP and makes room for rare drops', () => {
  const { run } = setup();
  for (let i = 0; i < P.loot.maxPickups + 50; i++) loot.spawnPickup(run, PICKUP.xpSmall, 50, 50, 2);
  assert.equal(run.pickups.n, P.loot.maxPickups);
  assert.equal(run.pickups.value.slice(0, run.pickups.n).reduce((a, b) => a + b), 2 * (P.loot.maxPickups + 50));
  loot.spawnPickup(run, PICKUP.chest, 1, 1);
  assert.ok(kinds(run).includes(PICKUP.chest)); assert.equal(run.pickups.n, P.loot.maxPickups);
});
