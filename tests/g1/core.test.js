import test from 'node:test';
import assert from 'node:assert/strict';
import { createBus } from '../../src/core/bus.js';
import { createRng } from '../../src/core/rng.js';
import { createPool } from '../../src/core/pools.js';
import { SpatialGrid } from '../../src/core/spatialGrid.js';

test('bus: order, unsubscribe during emit', () => {
  const b = createBus(), log = [];
  const off = b.on('a', () => { log.push(1); off(); });
  b.on('a', () => log.push(2));
  b.emit('a'); b.emit('a'); b.emit('nobody');
  assert.deepEqual(log, [1, 2, 2]);
});

test('rng: same seed, same sequence, range and spread', () => {
  const a = createRng(7), b = createRng(7);
  let sum = 0;
  for (let i = 0; i < 1e5; i++) { const v = a(); assert.equal(v, b.next()); assert.ok(v >= 0 && v < 1); sum += v; }
  assert.ok(Math.abs(sum / 1e5 - 0.5) < 0.01);
  assert.notEqual(createRng(1)(), createRng(2)());
});

test('pool: swap-remove keeps all columns together, full pool returns -1', () => {
  const p = createPool(3, { a: 'f32', b: 'f64' });
  for (let k = 0; k < 3; k++) { const i = p.add(); p.a[i] = k; p.b[i] = k * 1e10; }
  assert.equal(p.add(), -1);
  p.remove(0);
  assert.equal(p.n, 2); assert.equal(p.a[0], 2); assert.equal(p.b[0], 2e10);
});

test('grid: neighbours equal brute force', () => {
  const n = 400, rng = createRng(3), x = new Float32Array(n), z = new Float32Array(n), g = new SpatialGrid(n, 1.2);
  for (let i = 0; i < n; i++) { x[i] = rng.range(-75, 75); z[i] = rng.range(-75, 75); }
  g.build(x, z, n);
  for (let i = 0; i < n; i++) {
    const cx = Math.floor(x[i] * g.inv), cz = Math.floor(z[i] * g.inv), found = new Set();
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      const k = g.key(cx + a, cz + b);
      for (let e = g.start[k]; e < g.start[k + 1]; e++) { const j = g.items[e]; if (Math.hypot(x[i] - x[j], z[i] - z[j]) < 1.19) found.add(j); }
    }
    for (let j = 0; j < n; j++) assert.equal(found.has(j), Math.hypot(x[i] - x[j], z[i] - z[j]) < 1.19);
  }
});
