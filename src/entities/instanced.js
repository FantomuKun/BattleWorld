// One model, many instances: opaque body and optional translucent shell share matrices and aFx.
import { InstancedMesh, DynamicDrawUsage } from 'three';
import { withFx, fxAttribute, upload, writeMatrix } from '../engine/shading.js';

/**
 * Input of Instances.put(): x, y, z, yaw, scale, flash, fade, phase, frost. For loops over hundreds of things: numbers handed
 * to `add` become objects whenever the browser does not inline the call (18 KiB per frame with 500 enemies in a long run).
 */
export const POSE = new Float64Array(9);

class Instances {
  constructor(scene, parts, capacity, { body, shell = null, order = 19, shellOrder = 20 }) {
    this.n = 0; this.capacity = capacity; this.scene = scene; this.meshes = [];
    this.fx = fxAttribute(capacity);
    if (parts.body) this.make(parts.body, body, order);
    if (parts.shell && shell) this.make(parts.shell, shell, shellOrder);
    this.matrix = this.meshes[0].instanceMatrix;
    this.m = this.matrix.array; this.f = this.fx.array;
  }
  make(geometry, material, renderOrder) {
    const mesh = new InstancedMesh(withFx(geometry, this.fx), material, this.capacity);
    mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; mesh.renderOrder = renderOrder; mesh.visible = false;
    if (this.meshes.length) mesh.instanceMatrix = this.meshes[0].instanceMatrix;
    else mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    this.scene.add(mesh); this.meshes.push(mesh);
  }
  begin() { this.n = 0; }
  put() {
    if (this.n >= this.capacity) return -1;
    const i = this.n++, o = i * 4, q = i * 16, m = this.m, f = this.f, scale = POSE[4], c = Math.cos(POSE[3]) * scale, s = Math.sin(POSE[3]) * scale;
    m[q] = c; m[q + 1] = 0; m[q + 2] = -s; m[q + 3] = 0;                       // the same matrix as writeMatrix
    m[q + 4] = 0; m[q + 5] = scale; m[q + 6] = 0; m[q + 7] = 0;
    m[q + 8] = s; m[q + 9] = 0; m[q + 10] = c; m[q + 11] = 0;
    m[q + 12] = POSE[0]; m[q + 13] = POSE[1]; m[q + 14] = POSE[2]; m[q + 15] = 1;
    f[o] = POSE[5]; f[o + 1] = POSE[6]; f[o + 2] = POSE[7]; f[o + 3] = POSE[8];
    return i;
  }
  add(x, y, z, yaw, scale, flash = 0, fade = 1, phase = 0, frost = 0) {
    POSE[0] = x; POSE[1] = y; POSE[2] = z; POSE[3] = yaw; POSE[4] = scale; POSE[5] = flash; POSE[6] = fade; POSE[7] = phase; POSE[8] = frost;
    return this.put();
  }
  /** Like add, with separate scale along the model's x, y and z. */
  addScaled(x, y, z, yaw, sx, sy, sz, fade = 1) {
    const i = this.add(x, y, z, yaw, 1, 0, fade);
    if (i >= 0) writeMatrix(this.m, i, x, y, z, yaw, sx, sy, sz);
    return i;
  }
  end() {
    for (let k = 0; k < this.meshes.length; k++) { this.meshes[k].count = this.n; this.meshes[k].visible = this.n > 0; }
    upload(this.matrix, this.n); upload(this.fx, this.n);
  }
  dispose() { for (const x of this.meshes) { this.scene.remove(x); x.geometry.dispose(); x.dispose(); } }
}

export const createInstances = (scene, parts, capacity, options) => new Instances(scene, parts, capacity, options);
