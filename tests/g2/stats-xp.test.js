import test from 'node:test';
import assert from 'node:assert/strict';
import { computeStats, xp } from '../../src/progression/index.js';
import { levelFromTotal } from '../../src/progression/xp.js';
import { enemyLevel, enemyXp, enemyMatter } from '../../src/progression/enemyInfo.js';
import { setup, near } from './helpers.js';

test('start values follow GDD 4.1', () => {
  const { run } = setup(), s = run.stats;
  assert.deepEqual([s.atk, s.maxHp, s.def, s.lck, s.crit, s.critDmg, s.dmg, s.atkSpeed, s.resilience, s.projectiles, s.size, s.moveSpeed, s.xpGain, s.leech, s.pickupRadius],
    [10, 100, 10, 10, 0.05, 2, 1, 1, 0, 1, 1, 1, 1, 0, 1.5]);
});

test('the matrix grows the main values per level-up', () => {
  const { run, meta } = setup();
  run.level = 11; computeStats(run, meta);
  assert.deepEqual([run.stats.atk, run.stats.hp, run.stats.def, run.stats.lck], [20, 20, 20, 20]);
  meta.addItem('matrix_war_moon'); computeStats(run, meta);           // 8/6/6/6
  assert.deepEqual([run.stats.atk, run.stats.hp, run.stats.def, run.stats.lck], [90, 70, 70, 70]);
});

test('ATK, HP and MaxHealth formula by hand, sources add up', () => {
  const { run, meta } = setup();
  meta.addItem('core_lithium');                                       // +10 ATK, +55 % ATK
  meta.addItem('heart_iron');                                         // +30 HP, +60 DEF, +40 % HP, +55 % DEF
  meta.data.matterUp.atk = 5; meta.refresh();                         // +10 % ATK
  run.level = 21; run.runBonuses.life = 20; computeStats(run, meta);
  assert.ok(near(run.stats.atk, (10 + 20 + 10) * 1.65));
  assert.ok(near(run.stats.maxHp, (10 + 20 + 30) * 1.4 * 10 * 1.2));
  assert.ok(near(run.stats.def, (10 + 20 + 60) * 1.55));
});

test('caps', () => {
  const { run, meta } = setup();
  Object.assign(run.runBonuses, { crit: 999, atkSpeed: 9999, resilience: 500, projectiles: 99, size: 9999, critDmg: 1000 });
  const s = computeStats(run, meta);
  assert.deepEqual([s.crit, s.atkSpeed, s.resilience, s.projectiles, s.size, s.critDmg], [1.5, 5, 0.9, 20, 5, 12]);
});

test('computeStats writes in place and clears the dirty flag', () => {
  const { run, meta } = setup(), ref = run.stats;
  run.statsDirty = true;
  assert.equal(computeStats(run, meta), ref); assert.equal(run.statsDirty, false);
});

test('level curve: closed form equals the step-by-step sum', () => {
  let total = 0;
  for (let l = 1; l < 3000; l++) {
    assert.equal(levelFromTotal(total), l);
    if (l > 1) assert.equal(levelFromTotal(total - 1), l - 1);
    total += 2 * l;
  }
  assert.equal(levelFromTotal(1e6 * (1e6 - 1)), 1e6);
});

test('a kill gives XP, matter and level-ups at once', () => {
  const { run, meta, bus } = setup(), seen = [];
  bus.on('levelUp', (e) => seen.push({ ...e }));
  xp.addKill(run, meta, 'enemy_quark', false, bus);                   // level 1: 5 + 1/12 XP
  assert.ok(near(run.matter, 18 + 2 + 2.5));
  assert.equal(run.level, 2); assert.equal(run.xpNext, 4); assert.ok(near(run.xp, 5 + 1 / 12 - 2));
  assert.deepEqual(seen, [{ level: 2, gained: 1 }]);
  assert.equal(run.stats.atk, 11);
  assert.equal(run.endergyEarned, 0);
});

test('bosses: level of the strongest enemy in tier and path, triple reward, Endergy = tier', () => {
  const { run, meta, bus } = setup();
  assert.equal(enemyLevel('boss_alpha_particle'), 15);
  assert.equal(enemyLevel('boss_command_tank'), 38000);
  assert.ok(near(enemyXp('boss_alpha_particle'), 3 * (75 + 225 / 12)));
  assert.ok(near(enemyMatter('boss_alpha_particle'), 3 * (18 + 30 + 2.5 * Math.sqrt(15))));
  assert.equal(meta.hasDash(), false);
  xp.addKill(run, meta, 'boss_dna', true, bus);
  assert.equal(run.endergyEarned, 6); assert.equal(meta.hasDash(), true);
  assert.ok(meta.unlockedAttacks().includes('Tentacle'));
});

test('XP and matter bonuses, numeric type ids and huge late-game rewards', () => {
  const { run, meta, bus } = setup();
  run.runBonuses.xp = 100; meta.addItem('element_officer'); computeStats(run, meta);   // +15 % matter
  xp.addKill(run, meta, 0, false, bus);
  assert.ok(near(run.matter, 22.5 * 1.15)); assert.equal(run.level, 3);                 // 10.17 XP: 2 + 4 spent
  xp.addKill(run, meta, 'enemy_war_moon', false, bus);
  assert.ok(run.level > 200000 && Number.isFinite(run.stats.atk)); assert.ok(run.xp >= 0 && run.xp < run.xpNext);
});
