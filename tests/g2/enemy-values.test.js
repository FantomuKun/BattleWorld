// The enemy list must show what the game core really puts on the field: every enemy and boss of every tier and path.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../../src/game.js';
import { createBus } from '../../src/core/bus.js';
import { createRng } from '../../src/core/rng.js';
import { createMeta } from '../../src/progression/index.js';
import { ENEMIES, enemyHp, enemyDmg, enemyLevel, tierEnemies } from '../../src/progression/enemyInfo.js';
import { GAME } from '../../src/config/game.js';
import { T } from '../../src/ui/strings.js';

function spawned() {                                     // [{ e: entry, hp, dmg, level }]
  const game = createGame({ meta: createMeta({ storage: null }), bus: createBus(), rng: createRng(3) }), { run } = game, { director } = game._systems, E = run.enemies, out = [];
  game.start('Projectile');
  for (let tier = 1; tier <= GAME.lastTier; tier++) {
    for (const path of tier >= GAME.tiers.pathFrom && tier <= GAME.tiers.pathTo ? ['sea', 'land'] : [null]) {
      run.tier = tier; run.path = path;
      for (const e of tierEnemies(tier, path)) {
        const boss = e.role === 'boss';
        director.clearEnemies(); run.boss = null;
        if (boss) director.spawnBoss(); else assert.equal(director.spawn(ENEMIES.indexOf(e), 5, 5), 0);
        const i = boss ? run.boss.index : 0;
        assert.equal(ENEMIES[E.type[i]], e);
        if (boss) assert.equal(run.boss.maxHp, E.maxHp[i], e.id);
        assert.equal(E.hp[i], E.maxHp[i], e.id);
        out.push({ e, hp: E.maxHp[i], dmg: E.dmg[i], level: E.level[i] });
      }
    }
  }
  return out;
}

test('UI-05: shown HP, DMG and level equal the spawned values for all enemies and bosses', () => {
  const list = spawned(), wrong = [];
  assert.deepEqual(new Set(list.map((s) => s.e)), new Set(ENEMIES), 'every enemy was spawned');
  for (const { e, hp, dmg, level } of list) {
    const shown = T.foeStats(enemyHp(e), enemyDmg(e)), real = T.foeStats(hp, dmg);
    if (shown !== real || Math.abs(enemyHp(e) / hp - 1) > 1e-9 || Math.abs(enemyDmg(e) / dmg - 1) > 1e-9 || enemyLevel(e) !== level) wrong.push(`tier ${e.tier} ${e.path ?? ''} ${e.id}: list ${shown} level ${enemyLevel(e)}, game ${real} level ${level}`);
  }
  assert.deepEqual(wrong, []);
});
