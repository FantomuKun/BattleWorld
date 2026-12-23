import test from 'node:test';
import assert from 'node:assert/strict';
import { createMeta, initRun, computeStats, loot, ENDERGY_SHOP, ITEMS } from '../../src/progression/index.js';
import { readSave, defaultSave, sanitize, SAVE_KEY } from '../../src/progression/save.js';
import { ENDERGY_UPGRADES } from '../../src/progression/data/endergy.js';
import { setup, memoryStorage, near } from './helpers.js';

test('Endergy shop: prices, effects, sold out, too poor', () => {
  const { meta, run } = setup();
  assert.equal(meta.buyEndergy('projectile'), false);
  meta.data.endergy = 10;                                              // reference price 100 x 0.1
  assert.equal(meta.endergyPrice('projectile'), 10); assert.ok(meta.buyEndergy('projectile')); assert.equal(meta.data.endergy, 0);
  assert.equal(computeStats(run, meta).projectiles, 2);
  meta.data.endergy = 1e12;
  for (const u of ENDERGY_SHOP) {
    let last = 0;
    for (let i = meta.level(u.id); i < Math.min(u.max, 30); i++) { const p = meta.endergyPrice(u.id); assert.ok(p >= last && p >= 1, u.id); last = p; assert.ok(meta.buyEndergy(u.id)); }
    if (!u.repeat) { assert.equal(meta.endergyPrice(u.id), null); assert.equal(meta.buyEndergy(u.id), false); }
  }
  assert.deepEqual(meta.startCharges(), { freeze: 1, hold: 1, secondChance: 1 });
  const s = computeStats(run, meta);
  assert.ok(near(s.dmg, 1 + 30 * 0.05) && near(s.critDmg, 2 + 30 * 0.1) && near(s.life, 1 + 30 * 0.1));
  assert.equal(meta.buyEndergy('nonsense'), false);
  assert.equal(ENDERGY_UPGRADES.find((u) => u.id === 'secondChance').rows[0][1], 50);   // reference price untouched
});

test('matter shop: 100 * 1.15^n, +2 % each', () => {
  const { meta, run } = setup();
  meta.data.matter = 99; assert.equal(meta.buyMatter('atk'), false);
  meta.data.matter = 1e6;
  for (let n = 0; n < 10; n++) { assert.equal(meta.matterPrice('atk'), Math.round(100 * 1.15 ** n)); assert.ok(meta.buyMatter('atk')); }
  assert.ok(near(computeStats(run, meta).atk, 12));
  for (const s of ['hp', 'def', 'lck']) assert.ok(meta.buyMatter(s));
  assert.equal(meta.buyMatter('foo'), false);
});

test('gear: better items are worn automatically, manual choice works, elements move', () => {
  const { meta } = setup();
  meta.addItem('core_flagship'); meta.addItem('core_lithium');
  assert.equal(meta.data.equipped.core, 'core_flagship');
  assert.ok(meta.equip('core', 'core_lithium')); assert.equal(meta.bonus.atkPct, 55);
  assert.ok(meta.equip('core', null)); assert.equal(meta.bonus.atkPct, 0);
  assert.equal(meta.equip('core', 'core_jupiter'), false); assert.equal(meta.equip('heart', 'core_lithium'), false); assert.equal(meta.equip('matrix', null), false);
  const el = ITEMS.filter((i) => i.slot === 'element'); for (const i of el) meta.addItem(i.id);
  const worn = meta.data.equipped.element;
  assert.equal(new Set(worn).size, 8); assert.ok(worn.includes('element_earth') && !worn.includes('element_alpha_particle'));
  const [a, b] = worn; assert.ok(meta.equip('element', b, 0)); assert.deepEqual(meta.data.equipped.element.slice(0, 2), [b, a]);
});

test('reload keeps everything', () => {
  const storage = memoryStorage(), { meta, run } = setup({ storage });
  Object.assign(run, { matter: 1234.5, endergyEarned: 7.6, tier: 4, level: 90, totalKills: 150, time: 200, phase: 'over' });
  loot.takeGear(run, 'core_lithium'); meta.recordBoss('boss_alpha_particle'); meta.setOption('reduceFx', true); meta.setOption('volume', 0.25);
  assert.equal(meta.commitRun(run), true); assert.equal(meta.commitRun(run), false);
  meta.buyMatter('hp');
  const again = createMeta({ storage }).load();
  assert.equal(again.status, 'ok'); assert.deepEqual(again.data, meta.data); assert.deepEqual(again.bonus, meta.bonus);
  assert.equal(again.data.matter, 1134.5); assert.equal(again.data.endergy, 8); assert.equal(again.data.records.bestTier, 4); assert.equal(again.data.records.runs, 1);
});

test('gear flying to the player when the run ends is kept, gear on the ground is not', () => {
  const { meta, run } = setup(), at = (id) => ITEMS.findIndex((i) => i.id === id);
  loot.spawnPickup(run, loot.PICKUP.gear, 5, 0, 0, at('heart_sun'), 1); loot.spawnPickup(run, loot.PICKUP.gear, 9, 0, 0, at('core_lithium'));
  run.phase = 'victory'; meta.commitRun(run);
  assert.ok(meta.owns('heart_sun')); assert.ok(!meta.owns('core_lithium')); assert.equal(meta.data.records.wins, 1);
});

test('corrupt saves recover, keep a backup and never throw', () => {
  for (const text of ['', '{', 'null', '[]', '42', '"x"', '{"v":"1"}', '{"v":99,"matter":5}', '{"matter":5}', '{"v":0}']) {
    const storage = memoryStorage({ [SAVE_KEY]: text }), meta = createMeta({ storage }).load();
    assert.equal(meta.status, 'recovered', text); assert.deepEqual(meta.data, defaultSave()); assert.equal(storage.map.get(`${SAVE_KEY}.backup`), text);
    assert.ok(meta.save());
  }
});

test('wild field values are cleaned, good ones survive', () => {
  const s = sanitize({ v: 1, matter: -5, endergy: 12, gear: ['core_lithium', 'core_lithium', 'hack', 7], equipped: { matrix: 'core_lithium', core: 'core_lithium', heart: 'heart_sun', element: 'x' },
    endergyUp: { reroll: 1e9, projectile: 2.7, evil: 3 }, matterUp: { atk: '9', hp: 4, def: -1 }, bosses: ['boss_dna', 'enemy_quark', null], records: { runs: NaN, bestTier: 6 }, options: { volume: 7, quality: 'ultra', reduceFx: 'yes' } });
  assert.equal(s.matter, 0); assert.equal(s.endergy, 12); assert.deepEqual(s.gear, ['matrix_basic', 'core_lithium']);
  assert.deepEqual(s.equipped, { matrix: 'matrix_basic', core: 'core_lithium', heart: null, element: Array(8).fill(null) });
  assert.deepEqual(s.endergyUp, { reroll: 24, projectile: 2 }); assert.deepEqual(s.matterUp, { atk: 0, hp: 4, def: 0, lck: 0 });
  assert.deepEqual(s.bosses, ['boss_dna']); assert.equal(s.records.runs, 0); assert.equal(s.records.bestTier, 6);
  assert.deepEqual(s.options, { reduceFx: false, quality: 'high', volume: 1, muted: false });
});

test('works without storage and with storage that throws', () => {
  const boom = () => { throw new Error('denied'); };
  for (const storage of [null, { getItem: boom, setItem: boom }]) {
    const meta = createMeta({ storage }).load();
    assert.equal(meta.status, 'unavailable'); assert.equal(meta.save(), false); meta.data.matter = 500; assert.ok(meta.buyMatter('atk')); assert.equal(meta.saved, false);
  }
  const full = createMeta({ storage: { getItem: () => null, setItem: boom } }).load();
  assert.equal(full.status, 'new'); assert.equal(full.save(), false);
});

test('migration hook runs step by step', () => {
  const storage = memoryStorage({ [SAVE_KEY]: JSON.stringify({ v: 1, gold: 40 }) });
  const steps = { 1: (o) => ({ v: 2, coins: o.gold }), 2: (o) => ({ v: 3, matter: o.coins * 2 }) };
  const r = readSave(storage, steps, 3);
  assert.equal(r.status, 'migrated'); assert.equal(r.data.matter, 80);
  assert.equal(readSave(storage, { 1: () => { throw new Error('x'); } }, 3).status, 'recovered');
});

test('BUG-001: a reused run object is booked exactly once per run', () => {
  const storage = memoryStorage(), { meta, run } = setup({ storage });
  const play = (matter, endergy, item) => {
    initRun(run, meta, 'Projectile');
    Object.assign(run, { matter, endergyEarned: endergy, tier: 3, kills: 1.25, totalKills: 40, time: 60, phase: 'over' });
    loot.takeGear(run, item);
  };
  const check = (m, times) => {
    const r = m.data.records;
    assert.deepEqual([m.data.matter, m.data.endergy, r.runs, r.kills, r.time], [100 * times, 5 * times, times, 40 * times, 60 * times]);
  };
  play(100, 5, 'core_lithium');
  assert.equal(meta.commitRun(run), true); assert.equal(meta.commitRun(run), false); check(meta, 1);
  play(100, 5, 'heart_iron');
  assert.equal(meta.commitRun(run), true); assert.equal(meta.commitRun(run), false); check(meta, 2);
  assert.ok(meta.owns('core_lithium') && meta.owns('heart_iron'));
  const again = createMeta({ storage }).load();
  check(again, 2); assert.deepEqual(again.data, meta.data);
});

test('BUG-002: records count totalKills, not the fractional tier bar', () => {
  const { meta, run } = setup();
  Object.assign(run, { kills: 12.75, totalKills: 137 });
  meta.commitRun(run);
  assert.equal(meta.data.records.kills, 137);
});
