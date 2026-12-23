// Turns a parsed GLB into its named parts. No browser API, so the tests can check the real files in Node.
import { Matrix4 } from 'three';

export const PARTS = ['body', 'shell', 'base', 'lid'];
const IDENTITY = new Matrix4();

/** -> { body, shell, base, lid } geometries or null. Sizes stay as in the file: size_m is never applied (borders overlap their 4 m grid). */
export function modelParts(gltf) {
  const out = { body: null, shell: null, base: null, lid: null };
  gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse((o) => {
    if (!o.isMesh) return;
    const name = PARTS.find((p) => o.name === p) ?? PARTS.find((p) => o.parent?.name === p);
    if (!name) return;
    const g = o.geometry;
    // The lid keeps its hinge as origin; userData.pivot says where the hinge sits in the chest.
    if (name === 'lid') g.userData.pivot = o.getWorldPosition(o.position.clone()).toArray();
    else if (!o.matrixWorld.equals(IDENTITY)) g.applyMatrix4(o.matrixWorld);
    g.computeBoundingSphere();
    out[name] = g;
    o.material.dispose();                                // the game has its own materials
  });
  if (!out.body && !out.base) throw new Error('no mesh named body or base');
  if (!(out.body ?? out.base).attributes.color) throw new Error('no vertex colours');
  return out;
}
