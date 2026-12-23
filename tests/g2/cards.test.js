import test from 'node:test';
import assert from 'node:assert/strict';
import { cards, computeStats } from '../../src/progression/index.js';
import { PROGRESSION as P } from '../../src/config/progression.js';
import ENEMIES from '../../src/data/enemies.json' with { type: 'json' };
import { setup, createRng, near } from './helpers.js';

const N = 100_000;
for (const r of [0, 1, 3, 10, 100]) {
  test(`rarity distribution over ${N} draws, r = ${r}`, () => {
    const rng = createRng(1000 + r), seen = {}, w = cards.rarityWeights(r), sum = w.reduce((a, b) => a + b);
    assert.deepEqual(w, [1000, 120 * r, 20 + 5 * r * r, 4 * r * r, 2.5 * r * r]);
    for (let i = 0; i < N; i++) { const id = cards.rollRarity(r, rng).id; seen[id] = (seen[id] ?? 0) + 1; }
    P.cards.rarities.forEach((x, i) => {
      const p = w[i] / sum, sigma = Math.sqrt(N * p * (1 - p));
      assert.ok(Math.abs((seen[x.id] ?? 0) - N * p) <= 4 * sigma + 1e-9, `${x.id}: ${seen[x.id]} instead of ${N * p}`);
    });
  });
}

test('open() uses r = LCK / Level for the real card draw', () => {
  const { run, meta } = setup(), rng = createRng(5), seen = {}; let n = 0;
  run.runBonuses.lckFlat = 0; run.level = 5; computeStats(run, meta);   // LCK 14, r = 2.8
  const w = cards.rarityWeights(2.8), sum = w.reduce((a, b) => a + b);
  for (let i = 0; i < 34000; i++) for (const c of cards.open(run, meta, 'tier', rng).cards) if (c.rarity) { n++; seen[c.rarity] = (seen[c.rarity] ?? 0) + 1; }
  P.cards.rarities.forEach((x, i) => assert.ok(Math.abs(seen[x.id] / n - w[i] / sum) < 0.01, x.id));
});

test('three different cards; stat values carry the rarity factor; projectile has none', () => {
  const { run, meta } = setup(), rng = createRng(7), mult = Object.fromEntries(P.cards.rarities.map((x) => [x.id, x.mult]));
  const kinds = new Set();
  for (let i = 0; i < 3000; i++) {
    const { cards: c } = cards.open(run, meta, 'tier', rng);
    assert.equal(c.length, 3); assert.equal(new Set(c.map((x) => x.id)).size, 3);
    for (const x of c) {
      kinds.add(x.kind);
      if (x.kind === 'attack') assert.ok(!['Projectile', 'Tentacle', 'Ring'].includes(x.id));   // owned or still locked
      else if (x.id === 'projectiles') { assert.equal(x.rarity, null); assert.equal(x.value, 1); }
      else assert.ok(near(x.value, P.cards.stats[x.id] * mult[x.rarity]));
    }
  }
  assert.deepEqual([...kinds].sort(), ['attack', 'stat']);
});

test('every stat card has its effect', () => {
  const read = { atkSpeed: 'atkSpeed', size: 'size', dmg: 'dmg', crit: 'crit', critDmg: 'critDmg', resilience: 'resilience', life: 'life', xp: 'xpGain', moveSpeed: 'moveSpeed' };
  for (const [id, key] of Object.entries(read)) {
    const { run, meta } = setup(), before = run.stats[key];
    cards.apply(run, meta, { kind: 'stat', id, value: P.cards.stats[id] });
    assert.ok(near(run.stats[key] - before, P.cards.stats[id] / 100), id);
  }
  const { run, meta } = setup();
  cards.apply(run, meta, { kind: 'stat', id: 'projectiles', value: 1 });
  assert.equal(run.stats.projectiles, 2); assert.equal(run.choice, null);
});

test('no attack cards when all six slots are full; capped stats are not offered', () => {
  const { run, meta } = setup(), rng = createRng(3);
  run.attacks = ['Projectile', 'Aura', 'Clone', 'Breath', 'Orbit', 'Rapid Fire'].map((id) => ({ id }));
  run.runBonuses.crit = 500; run.runBonuses.projectiles = 50; computeStats(run, meta);
  for (let i = 0; i < 2000; i++) for (const c of cards.open(run, meta, 'tier', rng).cards) {
    assert.equal(c.kind, 'stat'); assert.ok(c.id !== 'crit' && c.id !== 'projectiles');
  }
});

test('reroll: one free, more bought, changes the cards, then refuses', () => {
  const { run, meta } = setup(), rng = createRng(11);
  meta.data.endergy = 1000; assert.ok(meta.buyEndergy('reroll'));
  run.rerolls = meta.startRerolls(); assert.equal(run.rerolls, 2);
  const first = cards.open(run, meta, 'tier', rng).cards;
  assert.equal(run.choice.rerolls, 2);
  assert.equal(cards.reroll(run, meta, rng), true); assert.notDeepEqual(run.choice.cards, first); assert.equal(run.choice.rerolls, 1);
  assert.equal(cards.reroll(run, meta, rng), true); assert.equal(cards.reroll(run, meta, rng), false);
});

test('4th and 5th card come from the shop; a chest always shows three', () => {
  const { run, meta } = setup(), rng = createRng(2);
  meta.data.endergy = 1e6; meta.buyEndergy('choice');
  assert.equal(cards.open(run, meta, 'tier', rng).cards.length, 4);
  meta.buyEndergy('choice');
  assert.equal(cards.open(run, meta, 'tier', rng).cards.length, 5); assert.equal(meta.endergyPrice('choice'), null);
  assert.equal(cards.open(run, meta, 'chest', rng).cards.length, 3);
});

test('all 18 fusions: offered on top only with all ingredients and orbs, then replace the ingredients', () => {
  assert.equal(cards.FUSIONS.length, 18);
  for (const f of cards.FUSIONS) {
    const { run, meta } = setup(), rng = createRng(1), offered = () => cards.open(run, meta, 'tier', rng).cards.filter((c) => c.id === f.id);
    assert.ok(f.orbs.every((o) => o in P.loot.orbValue), f.id);
    run.attacks = f.from.slice(1).map((id) => ({ id })); f.orbs.forEach((o) => run.runBonuses.bigOrbs.add(o));
    assert.equal(offered().length, 0, `${f.id} without an ingredient`);
    run.attacks = [...f.from.map((id) => ({ id }))];
    if (f.orbs.length) {
      run.runBonuses.bigOrbs.delete(f.orbs[0]); assert.equal(offered().length, 0, `${f.id} without the orb`);
      run.runBonuses.bigOrbs.add(f.orbs[0]);
    }
    const [card] = offered();
    assert.equal(card.kind, 'fusion'); assert.ok(run.choice.cards.filter((c) => c.kind !== 'fusion').length === 3, 'in addition to three cards');
    run.attacks.push({ id: 'Clone' });
    const ref = run.attacks;
    cards.apply(run, meta, card);
    assert.equal(run.attacks, ref); assert.deepEqual(run.attacks.map((a) => a.id), [f.id, 'Clone']);
  }
});

test('a fusion is still offered with six full slots, and a stale fusion card changes nothing', () => {
  const { run, meta } = setup(), rng = createRng(4);
  run.attacks = ['Tail', 'Breath', 'Aura', 'Clone', 'Orbit', 'Projectile'].map((id) => ({ id }));
  const bar = cards.open(run, meta, 'tier', rng).cards.find((c) => c.id === 'Bar');
  cards.apply(run, meta, bar); assert.equal(run.attacks.length, 5);
  cards.apply(run, meta, bar); assert.equal(run.attacks.length, 5);
});

test('unlocking: every attack appears after the bosses of its tier', () => {
  const { meta } = setup();
  assert.deepEqual(meta.startAttacks(), ['Projectile', 'Aura', 'Clone', 'Orbit', 'Rapid Fire']);
  for (const e of ENEMIES) if (e.role === 'boss') meta.recordBoss(e.id);
  assert.equal(meta.unlockedAttacks().length, 15); assert.equal(meta.startAttacks().length, 12);
});
