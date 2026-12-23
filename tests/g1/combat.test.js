import test from 'node:test';
import assert from 'node:assert/strict';
import { baseHit, playerDamage } from '../../src/systems/combat.js';
import { enrageAt } from '../../src/systems/director.js';
import { TYPES } from '../../src/systems/enemyTypes.js';
import { GAME } from '../../src/config/game.js';
import ENEMIES from '../../src/data/enemies.json' with { type: 'json' };
import { lab, near, newGame, typeIndex, DT } from './helpers.js';

test('hit = ATK * Dmg% * Attack%', () => {
  // by hand: ATK 24, Dmg 130 %, Projectile 100 % -> 31.2; Tail 120 % -> 37.44
  assert.ok(near(baseHit({ atk: 24, dmg: 1.3 }, 1), 31.2));
  assert.ok(near(baseHit({ atk: 24, dmg: 1.3 }, 1.2), 37.44));
});

test('player damage: enrage, resilience, defence (max 75 %), floor 5 %', () => {
  const s = (o) => ({ resilience: 0, def: 0, maxHp: 100, ...o });
  assert.equal(playerDamage(41, 1, s()), 41);
  assert.equal(playerDamage(41, 1, s({ def: 10 })), 31);                       // 41 - 10
  assert.equal(playerDamage(41, 1, s({ def: 1000 })), 10.25);                   // 41 - 0.75*41
  assert.equal(playerDamage(9, 1, s({ def: 1000 })), 5);                        // 2.25 -> floor 5 % of 100
  assert.equal(playerDamage(100, 5, s({ resilience: 0.2, def: 50 })), 350);     // 500 * 0.8 - 50
  assert.ok(near(playerDamage(1000, 1, s({ resilience: 0.9 })), 100));
});

test('enemy values come from the data file, times the config multipliers only', () => {
  const g = newGame();
  ENEMIES.forEach((e, i) => {
    g.sys.director.clearEnemies();
    const k = g.sys.director.spawn(i, 5, 5);
    assert.equal(g.run.enemies.hp[k], e.hp * GAME.tiers.hpMul[e.tier] * (e.role === 'boss' ? GAME.tiers.bossHpMul[e.tier] : 1)); assert.equal(g.run.enemies.dmg[k], e.dmg * GAME.tiers.dmgMul[e.tier]);
  });
  assert.equal(TYPES[typeIndex('boss_sun')].level, 650000);                     // highest level of the tier
  assert.equal(TYPES[typeIndex('boss_command_tank')].level, 38000);
});

test('crit and supercrit multiply as specified', () => {
  const a = lab('Aura', { stats: { crit: 1 } }); a.dummy(1.5, 0); a.go(DT);
  assert.ok(near(a.hits[0].amount, 100 * 0.2 * 2)); assert.equal(a.hits[0].crit, true);
  const b = lab('Aura', { stats: { crit: 1.5 } }); b.dummy(1.5, 0); b.go(400);
  const sup = b.hits.filter((h) => near(h.amount, 100 * 0.2 * 2 * 4)).length / b.hits.length;
  assert.ok(Math.abs(sup - 0.5) < 0.06, `supercrit share ${sup}`);
  const c = lab('Aura', { stats: { crit: 0.05 } }); c.dummy(1.5, 0); c.go(1200);
  const share = c.hits.filter((h) => h.crit).length / c.hits.length;
  assert.ok(Math.abs(share - 0.05) < 0.015, `crit share ${share}`);
});

test('HP up to 7e10 keep single points of damage (Float64)', () => {
  const g = lab('Aura', { stats: { atk: 5 } });                                 // 20 % of 5 = 1 damage
  g.dummy(1.5, 0, 73443186590); g.go(DT);
  assert.equal(g.run.enemies.hp[0], 73443186589);
});

test('contact damage: every 0.5 s per enemy, none while invulnerable', () => {
  const { grace, graceUntil } = GAME.tiers.intro;
  const g = lab([]); g.dummy(0.8, 0); g.dummy(-0.8, 0);
  let n = 0; g.bus.on('playerHit', () => n++);
  // opening of a run: at least `grace` seconds between two hits, however many enemies touch the player
  g.go(4 * grace - DT, { pin: false });
  assert.equal(n, 4);
  // afterwards every enemy hits on its own
  g.run.time = graceUntil; n = 0;
  for (let i = 0; i < 2; i++) g.run.enemies.hitCd[i] = 0;
  g.go(2.0 - DT, { pin: false });
  assert.equal(n, 8);
  g.run.player.invuln = 1; n = 0; g.go(0.9, { pin: false });
  assert.equal(n, 0);
});

test('knockback: 0.15 m per hit, tank 80 % less, boss none', () => {
  const push = (id) => {
    const g = lab([]); g.dummy(3, 0, 1e15, id);
    g.run.freezeT = 1e9; g.sys.combat.hit(0, 1, 1, 0, 0.15);
    for (let k = 0; k < 120; k++) g.game.step(DT);
    return g.run.enemies.x[0] - 3;
  };
  assert.ok(Math.abs(push('enemy_quark') - 0.15) < 0.002); assert.ok(Math.abs(push('enemy_neutrino') - 0.03) < 0.002);
  const g = lab([]); const i = g.sys.director.spawn(typeIndex('boss_dna'), 5, 0);
  g.sys.combat.hit(i, 1, 1, 0, 0.15); assert.equal(g.run.enemies.kx[i], 0);
});

test('leech heals through a store, at most 50 % of max health per second', () => {
  const g = lab('Aura', { stats: { leech: 0.5, atk: 1e6, maxHp: 1000 } });
  g.go(DT); g.run.player.hp = 100; g.run.attackStates[1].cd = 0; g.dummy(1.5, 0); g.go(0.2);
  assert.ok(Math.abs(g.run.player.hp - 200) < 10, `hp ${g.run.player.hp}`);     // 100 + 0.2 s * 500/s
});

test('enrage curve', () => {
  const o = {}, at = (s) => { enrageAt(s, o); return [o.dmg, o.speed]; };
  assert.deepEqual(at(60), [1, 1]);
  assert.deepEqual(at(75), [3, 1.75]);                                          // half way to 5 / 2.5
  assert.deepEqual(at(90), [5, 2.5]);
  assert.deepEqual(at(105), [7.5, 3.25]);
  assert.deepEqual(at(120), [10, 4]);
  const [d, s] = at(122); assert.ok(near(d, 14.4)); assert.ok(near(s, 4.84));
  assert.ok(Number.isFinite(at(1500)[0]) && Number.isFinite(at(1500)[1]));
});

test('max health growth (level, card) fills the bar by the same amount', () => {
  const { game, run, sys } = newGame();
  sys.director.clearEnemies(); sys.director.step = () => {};
  run.player.hp = 40;
  const before = run.stats.maxHp;
  run.runBonuses.life += 50; run.statsDirty = true;
  game.step(DT);
  assert.ok(run.stats.maxHp > before);
  assert.ok(near(run.player.hp, 40 + run.stats.maxHp - before));
});
