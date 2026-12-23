import test from 'node:test';
import assert from 'node:assert/strict';
import { compact, writeCompact, GLYPHS, decimal, percent, clock } from '../../src/ui/format.js';

const glyphs = (v) => { const out = new Uint8Array(9), n = writeCompact(v, out); return Array.from(out.slice(0, n), (i) => GLYPHS[i]).join(''); };
test('compact numbers: DOM and glyph version agree', () => {
  const cases = { 0: '0', 7: '7', 7529: '7529', 9999: '9999', 10000: '10,0k', 11100: '11,1k', 999949: '999,9k', 999950: '1,0M', 16.8e9: '16,8B', 73443186590: '73,4B', 4.2e12: '4,2T', 9.9994e15: '9999,4T' };
  for (const [v, text] of Object.entries(cases)) { assert.equal(compact(Number(v)), text); assert.equal(glyphs(Number(v)), text); }
  assert.equal(compact(1e22), '1,0e22'); assert.equal(compact(Infinity), '∞'); assert.equal(compact(NaN), '0'); assert.equal(compact(-4), '0');
  assert.ok(writeCompact(1e300, new Uint8Array(9)) <= 8);
});
test('decimals, percent, clock', () => {
  assert.equal(decimal(6.25), '6,3'); assert.equal(decimal(10), '10'); assert.equal(percent(1.055), '105,5\u00a0%');
  assert.equal(clock(5), '0:05'); assert.equal(clock(754.9), '12:34'); assert.equal(clock(3725), '1:02:05');
});
test('texts: decimal comma, protected space before %, singular and plural', async () => {
  const S = await import('../../src/ui/strings.js'), all = [], walk = (v) => { if (typeof v === 'string') all.push(v); else if (typeof v === 'function') { try { all.push(String(v(2, 2))); } catch { /* takes an object */ } } else Object.values(v).forEach(walk); };
  Object.values(S).forEach(walk);
  for (const t of all) { assert.doesNotMatch(t, /\d ?%/, t); if (!t.includes('License')) assert.doesNotMatch(t, /\d\.\d/, t); }
  assert.equal(S.bonus('dmg', 12.5), 'Schaden +12,5\u00a0%'); assert.equal(S.bonus('projectiles', 1), '+1 Projektil'); assert.equal(S.bonus('projectiles', 2), '+2 Projektile');
});
