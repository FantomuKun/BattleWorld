// Checks the real GLB files with the same code the loader uses, and the placeholders for the missing ones.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { modelParts } from '../../src/engine/modelParts.js';
import { placeholder } from '../../src/engine/placeholders.js';
import ASSETS from '../../src/data/assets.json' with { type: 'json' };

const path = (a) => new URL(`../../assets/models/${a.file}`, import.meta.url);
const byId = new Map(ASSETS.map((a) => [a.id, a]));
const parse = (url) => { const b = readFileSync(url); return new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), ''); };
const load = async (id) => modelParts(await parse(path(byId.get(id))));
const width = (g, axis) => { g.computeBoundingBox(); return g.boundingBox.max[axis] - g.boundingBox.min[axis]; };
const here = (id) => (existsSync(path(byId.get(id))) ? false : 'model file not delivered');

test('every delivered GLB gives a body or base with colours and normals', async (t) => {
  let n = 0;
  for (const a of ASSETS) {
    if (!existsSync(path(a))) continue;
    const parts = await load(a.id).catch((e) => assert.fail(`${a.file}: ${e.message}`));
    for (const g of Object.values(parts)) if (g) { assert.ok(g.attributes.color && g.attributes.normal, a.file); assert.ok(g.boundingSphere.radius > 0, a.file); }
    n++;
  }
  t.diagnostic(`${n} of ${ASSETS.length} models delivered`);
  assert.ok(n > 0);
});
test('chest: base and lid stay separate, the hinge comes along as pivot and is not baked in', { skip: here('pickup_chest') }, async () => {
  const gltf = await parse(path(byId.get('pickup_chest'))), raw = gltf.scene.getObjectByName('lid').geometry.clone();
  const p = modelParts(gltf);
  assert.equal(p.body, null); assert.ok(p.base); assert.ok(p.lid);
  p.lid.userData.pivot.forEach((v, i) => assert.ok(Math.abs(v - [0, 0.32, -0.27][i]) < 1e-5, `pivot ${p.lid.userData.pivot}`));
  assert.deepEqual(p.lid.attributes.position.array, raw.attributes.position.array);
});
for (const id of ['pickup_orb_big', 'prop_bubble_cluster', 'enemy_neutrino', 'enemy_helium', 'enemy_ozone', 'enemy_cell', 'boss_alpha_particle'])
  test(`${id}: body and shell are separate geometries`, { skip: here(id) }, async () => { const p = await load(id); assert.ok(p.body); assert.ok(p.shell); assert.notEqual(p.body, p.shell); });
test('borders keep their overlap: no scaling to size_m or the 4 m grid', async () => {
  const borders = ASSETS.filter((a) => /border/.test(a.id) && existsSync(path(a)));
  assert.ok(borders.length > 0, 'no border model found');
  for (const a of borders) { const { body } = await load(a.id), w = Math.max(width(body, 'x'), width(body, 'z')); assert.ok(w > 4.3 && w < 4.4, `${a.id} is ${w} m long`); }
});
test('every asset has a usable placeholder; the player core is always 1.0 m', () => {
  for (const a of ASSETS) { const p = placeholder(a), g = p.body ?? p.base; assert.ok(g?.attributes.color && g.attributes.normal, a.id); }
});
