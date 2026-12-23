import test from 'node:test';
import assert from 'node:assert/strict';
import { GAME } from '../../src/config/game.js';
import { TYPES, formOf } from '../../src/systems/enemyTypes.js';
import { lab, newGame, near, typeIndex, DT } from './helpers.js';

const BOSS_TIERS = [2, 6, 8, 11, 14, 16, 18, 19, 20];
const strong = (g) => Object.assign(g.run.stats, { atk: 1e13, maxHp: 1e15, resilience: 0.9 });

/** Plays with an overpowered player and always takes card 0. Returns what happened. */
function playThrough(seed, onStep) {
  const g = newGame({ seed, attack: 'Rapid Fire' }), { game, run, bus } = g;
  const log = { tiers: [1], bosses: [], forms: [], order: [], paths: new Set(), maxAlive: {}, spawned: {}, victory: 0 };
  bus.on('tierUp', (e) => { log.tiers.push(e.tier); if (e.formChanged) log.forms.push(e.tier); log.order.push(`tier${e.tier}`); });
  bus.on('bossSpawn', (e) => { log.bosses.push(TYPES[e.typeId]); assert.equal(run.kills, run.killTarget); });
  bus.on('victory', () => log.victory++);
  const input = { x: 0, z: 0, dash: false };
  for (let k = 0; k < 60 * 60 * 60 && run.phase !== 'victory' && run.phase !== 'over'; k++) {
    if (run.phase === 'choice') { game.chooseCard(0); continue; }
    strong(g); run.player.hp = 1e15;
    game.step(DT, input);
    if (run.path) log.paths.add(run.path);
    for (let i = 0; i < run.enemies.n; i++) {
      const t = TYPES[run.enemies.type[i]];
      if (run.phase === 'playing') assert.ok(t.tier === run.tier || t.tier === run.tier - 1, `tier ${t.tier} enemy in tier ${run.tier}`);
      if (t.path) assert.equal(t.path, run.path);
      (log.spawned[run.tier] ??= new Set()).add(t.index);
    }
    const alive = run.enemies.n - (run.boss ? 1 : 0);
    log.maxAlive[run.tier] = Math.max(log.maxAlive[run.tier] ?? 0, alive);
    onStep?.(g, log);
  }
  return { ...g, log };
}

for (const path of ['sea', 'land']) {
  test(`director: tiers 1 to 20 on the ${path} path, 9 bosses, victory`, () => {
    let r, seed = 1;
    do r = playThrough(seed++); while (!r.log.paths.has(path));
    const { run, log } = r;
    assert.equal(run.phase, 'victory'); assert.equal(log.victory, 1);
    assert.deepEqual(log.tiers, Array.from({ length: 20 }, (_, i) => i + 1));
    assert.deepEqual(log.bosses.map((b) => b.tier), BOSS_TIERS);
    for (const b of log.bosses) if (b.path) assert.equal(b.path, path);
    assert.deepEqual([...log.paths], [path]);
    assert.deepEqual(log.forms, [5, 9, 15, 18]);
    for (const t in log.maxAlive) assert.ok(log.maxAlive[t] <= GAME.tiers.maxAlive[t], `tier ${t}: ${log.maxAlive[t]}`);
  });
}

test('path at tier 9 is about 50/50', () => {
  const g = newGame({ seed: 9 }); let sea = 0;
  for (let k = 0; k < 2000; k++) { g.sys.director.startTier(9, false); if (g.run.path === 'sea') sea++; }
  assert.ok(sea > 900 && sea < 1100, `${sea}`);
});

test('forms start at tiers 1, 5, 9, 15, 18', () => {
  assert.deepEqual(Array.from({ length: 20 }, (_, i) => formOf(i + 1)).join(''), '11112222333333444555');
});

test('kills: previous tier counts 0.25, every kill calls 2 enemies, 80/20 mix', () => {
  const g = newGame({ seed: 4 }); g.run.attacks.length = 0;
  g.sys.director.startTier(3, false);
  const E = g.run.enemies, d = g.sys.director;
  d.clearEnemies();
  const a = d.spawn(typeIndex('enemy_hydrogen'), 5, 5), b = d.spawn(typeIndex('enemy_proton'), -5, 5);
  g.sys.combat.kill(a); assert.equal(g.run.kills, 1); g.sys.combat.kill(b); assert.equal(g.run.kills, 1.25);
  assert.equal(d.pending, 4); assert.equal(g.run.totalKills, 2);
  g.sys.combat.sweep(); assert.equal(E.n, 0);
  let prev = 0; for (let k = 0; k < 5000; k++) if (TYPES[d.pick()].tier === 2) prev++;
  assert.ok(Math.abs(prev / 5000 - 0.2) < 0.02);
});

test('spawns appear 1 to 2 m outside the screen', () => {
  const g = newGame({ seed: 2 }), E = g.run.enemies, v = g.run.view;
  for (let i = 0; i < E.n; i++) {
    const ox = Math.abs(E.x[i]) - v.halfW, oz = Math.abs(E.z[i]) - v.halfH, out = Math.max(ox, oz);
    assert.ok(out >= 0.999 && out <= 2.001, `${out}`);
  }
});

test('enrage timer: starts with the tier, restarts with the boss, dies with the tier', () => {
  const g = newGame({ seed: 3 }); g.run.attacks.length = 0; g.sys.director.startTier(2, false);
  const step = (s) => { for (let k = 0; k < s * 60; k++) { g.run.player.hp = 1e9; g.game.step(DT); } };
  step(90); assert.ok(near(g.run.enrage.dmg, 5, 0.02), `${g.run.enrage.dmg}`);
  g.run.kills = g.run.killTarget; step(0.1);
  assert.ok(g.run.boss); assert.equal(g.run.enrage.dmg, 1); assert.ok(g.run.tierTime < 0.2);
});

// ---- bosses ----
function bossLab(tier, path = null) {
  const g = lab([]); g.run.tier = tier; g.run.path = path;
  g.sys.director.spawnBoss();
  g.run.enemies.x[g.run.boss.index] = 5; g.run.enemies.z[g.run.boss.index] = 0;
  g.tele = []; g.bus.on('telegraph', (e) => g.tele.push({ ...e, t: g.run.time }));
  return g;
}
const ALL = [[2], [6], [8], [11, 'sea'], [11, 'land'], [14, 'sea'], [14, 'land'], [16], [18], [19], [20]];
for (const [tier, path] of ALL) {
  test(`boss tier ${tier} ${path ?? ''}: patterns with 1 s telegraph, beatable`, () => {
    const g = bossLab(tier, path), seen = [];
    let shots = 0, charge = 0, adds = 0, ringMax = 0;
    for (let k = 0; k < 60 * 30; k++) {
      const b = g.run.boss, x0 = g.run.enemies.x[b.index], z0 = g.run.enemies.z[b.index], st = b.state, pat = b.pattern, n0 = g.run.enemies.n;
      g.run.player.invuln = 1; g.game.step(DT);
      if (st === 'telegraph' && b.state !== 'telegraph') seen.push([pat, g.run.time - g.tele.at(-1).t]);
      if (st === 'attack' && pat === 'charge') charge += Math.hypot(g.run.enemies.x[b.index] - x0, g.run.enemies.z[b.index] - z0);
      if (g.run.enemyShots.n >= 12) shots = 12;
      if (g.run.enemies.n > n0) adds = Math.max(adds, g.run.enemies.n - n0);
      ringMax = Math.max(ringMax, b.ringR);
    }
    const want = GAME.boss.patterns[tier];
    assert.deepEqual([...new Set(seen.map((s) => s[0]))].sort(), [...want].sort());
    for (const s of seen) assert.ok(Math.abs(s[1] - 1) < 0.02, `telegraph ${s[1]}`);
    if (want.includes('radial')) assert.equal(shots, 12);
    if (want.includes('charge')) assert.ok(charge > 7);
    if (want.includes('summon')) assert.equal(adds, 6);
    if (want.includes('ring')) assert.ok(near(ringMax, 5, 0.02));
    // beatable: finite damage kills it, its death ends the tier
    const boss = g.run.boss, hp = boss.maxHp; g.run.stats.atk = hp / 49.9;
    let dead = 0; g.bus.on('bossDead', () => dead++);
    for (let k = 0; k < 50; k++) g.sys.combat.hit(boss.index, 1, 0, 0, 0);
    assert.equal(dead, 1); g.game.step(DT);
    assert.equal(g.run.boss, null); assert.equal(g.run.phase, tier === 20 ? 'victory' : 'choice');
  });
}

test('boss: charge covers 8 m in 0.6 s, pauses 30 % shorter below half health', () => {
  const g = bossLab(2), b = g.run.boss; g.run.player.invuln = 1e9; g.run.player.x = -40;     // out of the way
  let start = null, end = null;
  g.run.view.halfW = 60; g.run.view.halfH = 60;
  for (let k = 0; k < 600 && !end; k++) {
    const st = b.state; g.game.step(DT);
    if (st === 'telegraph' && b.state === 'attack' && b.pattern === 'charge') start = [g.run.enemies.x[b.index], g.run.time];
    if (start && st === 'attack' && b.state === 'chase') end = [g.run.enemies.x[b.index], g.run.time];
  }
  assert.ok(Math.abs(Math.abs(end[0] - start[0]) - 8) < 0.3); assert.ok(Math.abs(end[1] - start[1] - 0.6) < 0.03);
  assert.ok(near(b.wait, 2.2)); b.hp = b.maxHp * 0.4; g.run.enemies.hp[b.index] = b.maxHp * 0.4;
  while (b.state !== 'telegraph') g.game.step(DT); while (b.state !== 'chase') g.game.step(DT);
  assert.ok(near(b.wait, 2.2 * 0.7));
});

test('boss ring: hits outside the 60 degree gap, spares inside', () => {
  const hurt = (offset) => {
    const g = bossLab(8), b = g.run.boss; let n = 0; g.bus.on('playerHit', () => n++);
    b.state = 'telegraph'; b.pattern = 'ring'; b.t = 0; b.dirX = -1; b.dirZ = 0;               // gap towards -x
    const a = Math.atan2(-1, 0) + offset * Math.PI / 180;
    g.run.enemies.x[b.index] = 0; g.run.enemies.z[b.index] = 0; g.run.player.x = Math.sin(a) * 3.5; g.run.player.z = Math.cos(a) * 3.5;
    for (let k = 0; k < 130; k++) g.game.step(DT);
    return n;
  };
  assert.equal(hurt(0), 0); assert.equal(hurt(25), 0); assert.equal(hurt(60), 1); assert.equal(hurt(180), 1);
});

test('boss index follows swap-remove while normal enemies die around it', () => {
  const g = newGame({ seed: 11 }); g.run.attacks.length = 0; g.sys.director.startTier(6, false);
  const { director, combat } = g.sys, E = g.run.enemies; g.run.player.invuln = 1e9;
  for (let k = 0; k < 20; k++) director.spawnAtEdge();
  director.spawnBoss();
  for (let k = 0; k < 20; k++) director.spawnAtEdge();                    // boss sits in the middle of the pool
  const id = E.id[g.run.boss.index]; let kills = 0, moved = 0;
  for (let round = 0; round < 400; round++) {
    const before = g.run.boss.index;
    for (let k = 0; k < 3; k++) { const i = g.rng.int(E.n); if (i !== g.run.boss.index && E.hp[i] > 0) { combat.kill(i); kills++; } }
    g.game.step(DT); g.run.kills = 0;
    if (g.run.phase === 'choice') g.game.chooseCard(0);
    assert.ok(g.run.boss, 'boss lost'); assert.equal(E.id[g.run.boss.index], id); assert.equal(E.type[g.run.boss.index], g.run.boss.typeId);
    if (g.run.boss.index !== before) moved++;
  }
  assert.ok(kills > 300 && moved > 0, `${kills} kills, boss moved ${moved} times`);
  // removing the boss itself must not leave a stale index behind
  g.sys.combat.kill(g.run.boss.index); g.sys.combat.sweep(); assert.equal(g.run.boss, null);
  for (let i = 0; i < E.n; i++) assert.notEqual(E.id[i], id);
});

test('boss: own radius for hits and for the crowd, does not count towards the limit', () => {
  const g = lab([]); g.run.tier = 6; g.sys.director.spawnBoss();
  const E = g.run.enemies, i = g.run.boss.index; E.x[i] = 4; E.z[i] = 0; assert.ok(near(E.r[i], 1.7));
  assert.equal(g.sys.combat.query(2.2, 0, 0.15, g.sys.combat.hits), 1);     // 1.8 m from the centre, several cells away
  for (let k = 0; k < 40; k++) g.dummy(4 + (k % 7) * 0.2, (k % 5) * 0.2);
  g.run.freezeT = 1e9; g.run.player.invuln = 1e9; for (let k = 0; k < 60; k++) g.game.step(DT);
  const b = g.run.boss.index;
  for (let k = 0; k < E.n; k++) if (k !== b) assert.ok(Math.hypot(E.x[k] - E.x[b], E.z[k] - E.z[b]) > E.r[b] + E.r[k] - 0.1);

  const f = newGame({ seed: 5 }); f.run.attacks.length = 0; f.sys.director.startTier(6, false); f.run.player.invuln = 1e9;
  f.sys.director.spawnBoss(); f.sys.director.pending = 500; for (let k = 0; k < 120; k++) f.game.step(DT);
  assert.equal(f.run.enemies.n, GAME.tiers.bossMaxAlive + 1);
});

// ---- freeze, hold, second chance, dash ----
test('freeze: enemies stand still for 5 s and do not hurt, the boss goes on', () => {
  const g = lab([], { charges: { freeze: 1 } }); const q = g.dummy(0, 7); g.run.tier = 2; g.sys.director.spawnBoss();
  const E = g.run.enemies, b = g.run.boss; E.x[b.index] = -8; E.z[b.index] = 0; g.run.player.invuln = 1e9;
  assert.equal(g.game.useFreeze(), true); assert.equal(g.game.useFreeze(), false); assert.equal(g.run.charges.freeze, 0);
  const bx = E.x[b.index];
  for (let k = 0; k < 290; k++) g.game.step(DT);
  assert.ok(near(E.z[g.idx(q)], 7)); assert.ok(Math.abs(E.x[b.index] - bx) > 0.5);
  g.run.freezeT = 0; for (let k = 0; k < 30; k++) g.game.step(DT);
  assert.ok(E.z[g.idx(q)] < 6.5);
  const h = lab([], { charges: { freeze: 1 } }); h.dummy(0.8, 0); h.game.useFreeze(); let n = 0; h.bus.on('playerHit', () => n++);
  for (let k = 0; k < 60; k++) h.game.step(DT); assert.equal(n, 0);
  const t = newGame({ charges: { freeze: 1 } }); t.run.player.invuln = 1e9; t.game.useFreeze(); let frozen = 0;
  while (t.run.freezeT > 0) { t.game.step(DT); frozen++; } assert.ok(Math.abs(frozen * DT - 5) < 0.03);
  assert.equal(newGame().game.useFreeze(), false, 'no charge without the upgrade');
});

test('hold: tier bar and enrage stand still for 20 s, XP goes on', () => {
  const g = newGame({ charges: { hold: 1 } }); g.run.attacks.length = 0; g.run.player.invuln = 1e9;
  for (let k = 0; k < 60; k++) g.game.step(DT);
  const t = g.run.tierTime; assert.equal(g.game.useHold(), true);
  const lvl = g.run.level; g.sys.combat.kill(0); g.sys.combat.kill(1); g.sys.combat.kill(2);
  for (let k = 0; k < 60 * 19; k++) g.game.step(DT);
  assert.equal(g.run.kills, 0); assert.ok(near(g.run.tierTime, t)); assert.ok(g.run.level > lvl);
  for (let k = 0; k < 120; k++) g.game.step(DT);
  assert.ok(g.run.tierTime > t + 0.8); g.sys.combat.kill(0); assert.equal(g.run.kills, 1);
});

test('second chance: once, 30 % health, push back, 1 s invulnerable, then death', () => {
  const g = lab([], { charges: { secondChance: 1 } }); g.go(DT); const a = g.dummy(2, 0);
  let over = 0; g.bus.on('gameOver', () => over++);
  g.sys.combat.hurtPlayer(1e12);
  assert.ok(near(g.run.player.hp, 3e5)); assert.equal(g.run.charges.secondChance, 0); assert.equal(g.sys.combat.hurtPlayer(1e12), 0);
  for (let k = 0; k < 30; k++) g.game.step(DT);
  assert.ok(g.run.enemies.x[g.idx(a)] > 2.5); assert.equal(over, 0);
  for (let k = 0; k < 40; k++) g.game.step(DT);
  g.sys.combat.hurtPlayer(1e12); g.game.step(DT);
  assert.equal(g.run.phase, 'over'); assert.equal(over, 1);
});

test('dash: 3 m, 3 s cooldown, invulnerable, only after a boss win', () => {
  const g = lab([], { dash: true }), inp = { x: 1, z: 0, dash: true };
  g.run.player.dirX = 1; g.run.player.dirZ = 0;
  g.game.step(DT, inp); assert.ok(g.run.player.invuln > 0.2);
  inp.x = 0; inp.dash = false; for (let k = 0; k < 20; k++) g.game.step(DT, inp);
  assert.ok(near(g.run.player.x, 3, 0.02), `${g.run.player.x}`);
  g.game.requestDash(); g.game.step(DT, inp); assert.ok(near(g.run.player.x, 3, 0.02), 'cooldown ignored');
  for (let k = 0; k < 180; k++) g.game.step(DT, inp); g.game.requestDash(); for (let k = 0; k < 20; k++) g.game.step(DT, inp);
  assert.ok(near(g.run.player.x, 6, 0.04));
  const h = lab([]); h.game.requestDash(); for (let k = 0; k < 20; k++) h.game.step(DT, inp); assert.equal(h.run.player.x, 0);
});

// ---- phases ----
test('tier card, transition 1.2 s without fighting, then the next tier', () => {
  const g = newGame({ seed: 6 }); const { game, run } = g; run.player.invuln = 1e9;
  run.kills = run.killTarget; game.step(DT);
  assert.equal(run.phase, 'choice'); const t = run.time; game.step(DT); assert.equal(run.time, t);
  const old = run.enemies.n; game.chooseCard(0);
  assert.equal(run.phase, 'transition'); assert.equal(run.tier, 2); assert.equal(run.ghosts.n, old); assert.equal(run.shots.n, 0);
  let n = 0; g.bus.on('hit', () => n++);
  let steps = 0; while (run.phase === 'transition') { game.step(DT); steps++; }
  assert.ok(Math.abs(steps * DT - 1.2) < 0.03); assert.equal(n, 0); assert.equal(run.transition.active, false); assert.equal(run.phase, 'playing');
});

test('chests wait: tier card first, no chest in the transition, one choice per step', () => {
  const g = newGame({ seed: 6 }); const { game, run, bus } = g; run.player.invuln = 1e9;
  const seen = []; bus.on('choiceOpen', (e) => seen.push(e.source));
  bus.emit('pickup', { kind: 'chest', value: 0, x: 0, z: 0 }); bus.emit('pickup', { kind: 'chest', value: 0, x: 0, z: 0 });
  run.kills = run.killTarget; game.step(DT); assert.deepEqual(seen, ['tier']);
  game.chooseCard(0); while (run.phase === 'transition') { assert.deepEqual(seen, ['tier']); game.step(DT); }
  game.step(DT); assert.deepEqual(seen, ['tier', 'chest']); game.chooseCard(0); assert.equal(run.phase, 'playing'); assert.equal(run.tier, 2);
  game.step(DT); assert.deepEqual(seen, ['tier', 'chest', 'chest']);
});

test('pause, reroll, abandon, commitRun once per run', () => {
  const g = newGame({ seed: 8 }); const { game, run, meta } = g;
  game.pause(); game.step(DT); assert.equal(run.time, 0); game.resume(); game.step(DT); assert.ok(run.time > 0);
  assert.equal(game.reroll(), false); run.kills = run.killTarget; run.player.invuln = 9; game.step(DT);
  assert.equal(game.reroll(), true); assert.equal(game.reroll(), false);
  game.abandon(); assert.equal(run.phase, 'over'); game.abandon(); assert.equal(meta.data.records.runs, 1);
  game.start('Aura'); game.step(DT); game.abandon(); assert.equal(meta.data.records.runs, 2);
});

test('heal pickup heals', () => {
  const g = newGame(); g.run.player.hp = 10; g.bus.emit('pickup', { kind: 'heal', value: 15, x: 0, z: 0 }); assert.equal(g.run.player.hp, 25);
});

test('separation: crowd of 500 keeps distance and stays out of the player', () => {
  const g = lab([]), E = g.run.enemies; g.run.player.invuln = 1e9;
  while (E.n < 500) g.dummy(g.rng.range(-15, 15), g.rng.range(-15, 15));
  for (let k = 0; k < 900; k++) { g.run.player.hp = 1e9; g.game.step(DT); }
  let bad = 0; for (let i = 0; i < 500; i++) {
    assert.ok(Math.hypot(E.x[i], E.z[i]) > 0.79);
    for (let j = 0; j < i; j++) if (Math.hypot(E.x[i] - E.x[j], E.z[i] - E.z[j]) < 0.45) bad++;
  }
  assert.ok(bad < 15, `${bad} overlapping pairs`);
});

test('determinism: same seed gives the same run, another seed does not', () => {
  const play = (seed) => {
    const g = newGame({ seed, attack: 'Orbit' }), inp = { x: 0, z: 0, dash: false }; let sum = 0;
    for (let k = 0; k < 60 * 90; k++) { inp.x = Math.sin(k / 90); inp.z = Math.cos(k / 70); if (g.run.phase === 'choice') g.game.chooseCard(1); g.game.step(DT, inp); }
    for (let i = 0; i < g.run.enemies.n; i++) sum += g.run.enemies.x[i] * (i + 1) + g.run.enemies.hp[i];
    return [g.run.totalKills, g.run.level, g.run.player.hp, sum, g.rng.state()].join('|');
  };
  assert.equal(play(21), play(21)); assert.notEqual(play(21), play(22));
});

test('restart: pools and state objects are reused, listeners do not pile up', () => {
  const g = newGame({ seed: 1 }); const { game, run, bus } = g, E = run.enemies, st = run.attackStates, n = bus.count();
  for (let r = 0; r < 10; r++) {
    for (let k = 0; k < 400; k++) { if (run.phase === 'choice') game.chooseCard(0); game.step(DT); }
    game.start('Orbit');
    assert.equal(run.enemies, E); assert.equal(run.attackStates, st); assert.equal(bus.count(), n);
    assert.equal(run.time, 0); assert.equal(run.tier, 1); assert.equal(E.n, GAME.tiers.intro.count); assert.equal(run.shots.n, 0); assert.equal(run.level, 1);
  }
});

test('boss: hit over the full radius, hurts only within 0.75 of it, and comes close enough to do so', () => {
  const g = bossLab(2), { run, sys } = g, E = run.enemies, i = run.boss.index, p = run.player;
  assert.ok(near(E.r[i], 1.7));
  const touch = 0.5 + 1.7 * GAME.boss.contactScale;
  const hurt = (d) => { let n = 0; const off = g.bus.on('playerHit', () => n++); E.x[i] = p.x + d; E.z[i] = p.z; E.hitCd[i] = 0; p.invuln = 0; p.hp = run.stats.maxHp = 1e12; sys.horde.contact(false, i); off(); return n; };
  assert.equal(hurt(touch + 0.02), 0); assert.equal(hurt(touch - 0.02), 1);
  E.x[i] = 5; E.z[i] = 0; sys.horde.step(DT);
  assert.ok(sys.combat.query(5 - 1.6 - 0.12, 0, 0.12, sys.combat.hits) > 0, 'a shot at 1.6 m hits');
  // chasing on its own the boss reaches the player
  let n = 0; g.bus.on('playerHit', () => n++);
  E.x[i] = p.x + 5; E.z[i] = p.z; run.boss.state = 'chase'; run.boss.t = 0; run.boss.wait = 1e9;
  for (let k = 0; k < 600; k++) { p.hp = run.stats.maxHp = 1e12; g.game.step(DT); }
  assert.ok(n > 5, `${n} contacts`);
});

test('first start: whoever stands still survives 12 s at least, 20 s in the median', () => {
  for (const attack of newGame().meta.startAttacks()) {
    const times = [];
    for (let seed = 1; seed <= 16; seed++) {
      const g = newGame({ seed: seed * 101, attack });
      while (g.run.phase !== 'over' && g.run.time < 60) { if (g.run.phase === 'choice') g.game.chooseCard(0); else g.game.step(DT); }
      times.push(g.run.time);
    }
    times.sort((a, b) => a - b);
    assert.ok(times[0] >= 12, `${attack}: shortest ${times[0].toFixed(1)} s`);
    assert.ok(times[8] >= 20, `${attack}: median ${times[8].toFixed(1)} s`);
  }
});

test('a lethal hit is final: neither leech nor a heal in the same step brings the player back', () => {
  const g = newGame(), { run, sys, game } = g, p = run.player;
  run.stats.leech = 1; run.stats.atk = 1e6;
  for (let k = 0; k < 5; k++) sys.combat.hit(0, 1, 0, 0, 0);                    // fills the leech store
  p.hp = 1; p.invuln = 0;
  assert.ok(sys.combat.hurtPlayer(1e9) > 0);
  assert.equal(p.hp, 0); assert.equal(sys.combat.heal(50), 0);
  sys.combat.stepLeech(DT); assert.equal(p.hp, 0);
  game.step(DT); assert.equal(run.phase, 'over');
});
