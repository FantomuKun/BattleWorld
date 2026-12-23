import test from 'node:test';
import assert from 'node:assert/strict';
import { spread, covers } from '../../src/ui/radar.js';

const RINGS = [[121, 121], [100, 100], [126, 126], [153, 153], [136, 159], [160, 70], [161, 70]], run = (angles, rx, ry) => { const n = angles.length, order = new Int32Array(9), out = new Float64Array(9); spread(n, Float64Array.from(angles), order, out, rx, ry); return { out: [...out].slice(0, n), order: [...order].slice(0, n) }; };
const clash = (out, rx, ry) => out.some((a, i) => out.some((b, j) => j > i && covers(a, b, rx, ry)));

test('a lone arrow and arrows far apart keep their place', () => { assert.deepEqual(run([1], 121, 121).out, [1]); assert.deepEqual(run([-2, 0, 2], 121, 121).out, [-2, 0, 2]); assert.deepEqual(run([], 121, 121).out, []); });
test('labels never cover each other, for any directions and all screen sizes', () => {
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (const [rx, ry] of RINGS) for (let n = 2; n <= 9; n++) for (let t = 0; t < 300; t++) {
    const mid = rnd() * 6.283 - 3.1416, width = t % 3 ? 0.5 : 6.283, angles = Array.from({ length: n }, () => { const a = mid + (rnd() - 0.5) * width; return Math.round(Math.atan2(Math.sin(a), Math.cos(a)) * 28.6479) / 28.6479; });
    const { out } = run(angles, rx, ry); assert.ok(!clash(out, rx, ry), `ring ${rx}/${ry}, ${n} arrows: ${angles} -> ${out}`);
  }
});
test('the order around the ring stays the same and nearby pairs move only a little', () => {
  const { out, order } = run([0.4, 0.1, 0.3], 121, 121); assert.deepEqual(order, [1, 2, 0]); assert.ok(out[1] < out[2] && out[2] < out[0]);
  const near = run([1.5, 1.6], 121, 121).out; assert.ok(Math.abs(near[0] - 1.5) < 0.2 && Math.abs(near[1] - 1.6) < 0.2, String(near));
});
