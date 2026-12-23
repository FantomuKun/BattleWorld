// One model, many instances: opaque body and optional translucent shell share matrices and aFx.
import { InstancedMesh, DynamicDrawUsage } from 'three';
import { withFx, fxAttribute, upload, writeMatrix } from '../engine/shading.js';

export function createInstances(scene, parts, capacity, { body, shell = null, order = 19, shellOrder = 20 }) {
  const fx = fxAttribute(capacity), meshes = [];
  const make = (geometry, material, renderOrder) => {
    const mesh = new InstancedMesh(withFx(geometry, fx), material, capacity);
    mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; mesh.renderOrder = renderOrder; mesh.visible = false;
    if (meshes.length) mesh.instanceMatrix = meshes[0].instanceMatrix;
    else mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    scene.add(mesh); meshes.push(mesh);
  };
  if (parts.body) make(parts.body, body, order);
  if (parts.shell && shell) make(parts.shell, shell, shellOrder);
  const matrix = meshes[0].instanceMatrix, m = matrix.array, f = fx.array;
  const api = {
    n: 0, capacity, meshes,
    begin() { api.n = 0; },
    add(x, y, z, yaw, scale, flash = 0, fade = 1, phase = 0, frost = 0) {
      if (api.n >= capacity) return -1;
      const i = api.n++, o = i * 4;
      writeMatrix(m, i, x, y, z, yaw, scale);
      f[o] = flash; f[o + 1] = fade; f[o + 2] = phase; f[o + 3] = frost;
      return i;
    },
    /** Like add, with separate scale along the model's x, y and z. */
    addScaled(x, y, z, yaw, sx, sy, sz, fade = 1) {
      const i = api.add(x, y, z, yaw, 1, 0, fade);
      if (i >= 0) writeMatrix(m, i, x, y, z, yaw, sx, sy, sz);
      return i;
    },
    end() {
      for (let k = 0; k < meshes.length; k++) { meshes[k].count = api.n; meshes[k].visible = api.n > 0; }
      upload(matrix, api.n); upload(fx, api.n);
    },
    dispose() { for (const x of meshes) { scene.remove(x); x.geometry.dispose(); x.dispose(); } },
  };
  return api;
}
