// Edge cases: arena border, corner, changes between tiers and runs, gear in the pause (BUG-006 to BUG-012).
import test from 'node:test';
import assert from 'node:assert/strict';
import { GAME } from '../../src/config/game.js';
import { ITEMS } from '../../src/progression/data/items.js';
import { lab, newGame, near, DT } from './helpers.js';

const HALF = GAME.arenaHalf, CORNER = HALF - GAME.player.radius;
const PLACES = [[0, 0], [CORNER, 0], [0, -CORNER], [CORNER, CORNER], [-CORNER, CORNER], [CORNER - 3, -CORNER + 6]];
const HEARTS = ITEMS.filter((i) => i.slot === 'heart').sort((a, b) => a.tier - b.tier);
const place = (p, x, z) => Object.assign(p, { x, z, px: x, pz: z });
const outside = (E, i) => Math.max(Math.abs(E.x[i]), Math.abs(E.z[i])) + E.r[i] - HALF;
const immortal = (g) => { g.meta.bonus.hpFlat = 1e15; g.run.statsDirty = true; g.run.attacks.length = 0; };

test('gear in the pause: the share of health stays, in both directions and however often', () => {
  for (const heart of [HEARTS[0], HEARTS.at(-1)]) for (const share of [0.1, 0.37, 1]) {
    const g = newGame(), { game, run, meta } = g, p = run.player;
    g.sys.director.clearEnemies(); g.sys.director.step = () => {}; run.attacks.length = 0;
    const wear = (id) => { meta.equip('heart', id); run.statsDirty = true; game.gearChanged?.(); };
    meta.data.gear.push(heart.id); wear(heart.id);
    run.level = 50; run.statsDirty = true; game.step(DT);
    p.hp = run.stats.maxHp * share;
    const hp = p.hp, max = run.stats.maxHp;
    game.pause();
    for (let k = 0; k < 200; k++) {
      wear(null);
      assert.ok(run.stats.maxHp < max, 'the heart counts');
      if (k % 3 === 0) { game.resume(); game.step(DT); game.pause(); }          // playing on in between changes nothing
      assert.ok(near(p.hp / run.stats.maxHp, share, 1e-9), `${heart.id} off, round ${k}: ${p.hp / run.stats.maxHp}`);
      wear(heart.id);
      if (k % 3 === 1) { game.resume(); game.step(DT); game.pause(); }
      assert.equal(p.hp, hp, `${heart.id} on again, round ${k}`);
    }
    // a level still fills the bar by the gain
    game.resume(); run.level += 10; run.statsDirty = true; game.step(DT);
    assert.ok(near(p.hp - hp, run.stats.maxHp - max, 1e-6));
  }
});

test('a purchase in the pause fills the health it adds; the order of buying and changing gear does not matter', () => {
  for (const heart of [HEARTS[0], HEARTS.at(-1)]) for (const wornFirst of [true, false]) {
    const play = (...steps) => {
      const g = newGame(), { game, run, meta } = g, p = run.player;
      g.sys.director.clearEnemies(); g.sys.director.step = () => {}; run.attacks.length = 0;
      meta.data.matter = 1e9; meta.data.gear.push(heart.id); if (wornFirst) meta.equip('heart', heart.id);
      run.level = 50; run.statsDirty = true; game.step(DT); p.hp = run.stats.maxHp * 0.1; game.pause();
      const hp = p.hp, max = run.stats.maxHp;
      for (const s of steps) {
        if (s === 'buy') { for (let k = 0; k < 5; k++) assert.ok(meta.buyMatter('hp')); game.upgradeBought(); } else { meta.equip('heart', s === 'on' ? heart.id : null); game.gearChanged(); }
      }
      game.resume(); game.step(DT);
      return { gain: p.hp - hp, maxGain: run.stats.maxHp - max, share: p.hp / run.stats.maxHp };
    };
    const plain = play('buy'), name = `${heart.id}, worn first: ${wornFirst}`;
    assert.ok(plain.maxGain > 0 && near(plain.gain, plain.maxGain, 1e-9), `${name}: bought health is filled`);
    for (const steps of ['buy on', 'on buy', 'buy off', 'off buy', 'buy off on', 'off buy on', 'on off buy', 'off on off buy on off']) {
      const { share } = play(...steps.split(' '));
      assert.ok(near(share, plain.share, 1e-9), `${name}, ${steps}: ${share} instead of ${plain.share}`);
    }
    assert.ok(play('off', 'buy', 'on', 'buy').share > plain.share);
  }
});

test('a new tier starts without the rest of hold and frost', () => {
  const g = newGame({ charges: { hold: 1, freeze: 1 } }), { game, run } = g;
  assert.ok(game.useHold() && game.useFreeze());
  run.tierDone = true; game.step(DT); game.chooseCard(0);
  assert.equal(run.holdT, 0); assert.equal(run.freezeT, 0);
  while (run.phase === 'transition') game.step(DT);
  g.sys.combat.kill(0); assert.ok(run.kills > 0, 'the first kill counts');
});

test('start of a tier: at least 4.5 m away from the player and inside the arena, also in a corner', () => {
  for (const [x, z] of PLACES) for (let seed = 1; seed <= 60; seed++) for (const visible of [true, false]) {
    const g = newGame({ seed }), { run } = g, E = run.enemies;
    place(run.player, x, z);
    g.sys.director.startTier(4, visible);
    assert.equal(E.n, GAME.tiers.startCount);
    for (let i = 0; i < E.n; i++) {
      const d = Math.hypot(E.x[i] - x, E.z[i] - z);
      assert.ok(d >= 4.5 - 1e-3, `${d.toFixed(2)} m at ${x}/${z}, visible=${visible}`);
      assert.ok(outside(E, i) <= 1e-3);
    }
  }
});

test('spawn, boss and recycling: outside the screen and inside the arena, at every place and for every screen', () => {
  for (const [x, z] of PLACES) for (const [halfW, halfH] of [[5, 11.2], [20, 11.2], [90, 90]]) {
    const g = newGame({ seed: 3 }), { run, game } = g, d = g.sys.director, E = run.enemies;
    d.startTier(20, false); place(run.player, x, z); game.setView(halfW, halfH);
    const check = (what) => {
      assert.ok(outside(E, 0) <= 1e-3, `${what} at ${x}/${z}: ${outside(E, 0).toFixed(2)} m over the border`);
      if (halfW > HALF) return;                                                   // nothing is outside such a screen
      const seen = Math.abs(E.x[0] - x) < halfW - 1e-3 && Math.abs(E.z[0] - z) < halfH - 1e-3;
      assert.ok(!seen, `${what} at ${x}/${z} appears on the screen`);
    };
    for (let k = 0; k < 500; k++) {
      d.clearEnemies(); run.boss = null; d.spawnAtEdge(); check('enemy');
      d.recycle(0); check('recycled');
      d.clearEnemies(); d.spawnBoss(); check('boss');
    }
  }
});

test('the crowd stays in the arena while the player stands in a corner', () => {
  const g = newGame({ seed: 2 }), { run, game } = g, E = run.enemies;
  g.sys.director.startTier(5, false); immortal(g); run.killTarget = 1e9;
  place(run.player, CORNER, CORNER);
  for (let k = 0; k < 2400; k++) {
    game.step(DT, { x: 1, z: 1, dash: false });
    for (let i = 0; i < E.n; i++) assert.ok(outside(E, i) <= 1e-3, `step ${k}: ${outside(E, i).toFixed(2)} m over the border`);
  }
});

test('boss at the border: stays inside, never jumps, and an overlap does not hurt more than touching', () => {
  for (const tier of [2, 8, 20]) for (const [x, z] of [[CORNER, CORNER], [CORNER, 0], [0, -CORNER]]) for (let a = 0; a < 8; a++) {
    const g = newGame({ seed: 5 }), { run, game } = g, E = run.enemies, p = run.player;
    g.sys.director.startTier(tier, false); g.sys.director.clearEnemies(); g.sys.director.step = () => {}; immortal(g);
    g.sys.director.spawnBoss(); const i = run.boss.index;
    run.boss.wait = 1e9;                                                          // walks only, no attacks
    const half = HALF - E.r[i], clamp = (v) => Math.max(-half, Math.min(half, v));
    E.x[i] = E.px[i] = clamp(x + Math.sin(a * Math.PI / 4)); E.z[i] = E.pz[i] = clamp(z + Math.cos(a * Math.PI / 4));
    place(p, x - Math.sign(x) * 6, z - Math.sign(z) * 6); game.step(DT);
    let hits = 0; g.bus.on('playerHit', () => hits++);
    for (let k = 0; k < 480; k++) {
      const dx = E.x[i] - p.x, dz = E.z[i] - p.z, d = Math.hypot(dx, dz) || 1, bx = E.x[i], bz = E.z[i];
      game.step(DT, { x: dx / d, z: dz / d, dash: false });
      const way = Math.hypot(E.x[i] - bx, E.z[i] - bz), walk = Math.max(GAME.roles.boss.speed * 3, GAME.player.speed * run.stats.moveSpeed) * DT;
      assert.ok(way <= walk * 2 + 1e-4, `tier ${tier}, step ${k}: ${way.toFixed(2)} m in one step`);
      assert.ok(outside(E, i) <= 1e-3, `tier ${tier}, step ${k}: ${outside(E, i).toFixed(2)} m over the border`);
    }
    assert.ok(hits <= 480 * DT / GAME.player.hitInterval + 1, `${hits} hits in 8 s`);
  }
});

test('restart: the grace of the last run is gone', () => {
  const g = lab([]), { run, game } = g;
  const hitAt = (time) => {
    let at = 0; const off = g.bus.on('playerHit', () => { at ||= run.time; });
    run.time = time; run.player.invuln = 0; g.dummy(0.9, 0);
    for (let k = 0; k < 120 && !at; k++) game.step(DT);
    off(); return at;
  };
  hitAt(12);
  game.abandon(); game.start('Projectile'); g.sys.director.clearEnemies(); run.attacks.length = 0;
  const at = hitAt(12.1);
  assert.ok(at > 0 && at < 12.2, `first hit at ${at}`);
});

test('player and boss fall in the same step: a win in tier 20, death in every other tier', () => {
  for (const tier of [2, 8, 20]) for (const playerFirst of [true, false]) {
    const g = newGame(), { run, game, sys } = g, seen = [];
    sys.director.startTier(tier, false); sys.director.clearEnemies(); sys.director.step = () => {}; run.attacks.length = 0;
    sys.director.spawnBoss(); run.time = 100;
    for (const e of ['victory', 'gameOver']) g.bus.on(e, () => seen.push(e));
    // both orders within one step: contact comes before the attacks, the shots of the boss after them
    const kill = () => sys.combat.kill(run.boss.index), die = () => { run.player.hp = 0; }, step = sys.attacks.step;
    sys.attacks.step = () => { if (playerFirst) { die(); kill(); } else { kill(); die(); } };
    game.step(DT); sys.attacks.step = step;
    assert.deepEqual(seen, [tier === 20 ? 'victory' : 'gameOver'], `tier ${tier}, player first: ${playerFirst}`);
    game.step(DT); assert.equal(g.meta.data.records.runs, 1);
    assert.equal(g.meta.data.records.wins, tier === 20 ? 1 : 0);
  }
});
