// Gems, heals, magnets, chests, orbs and gear: one InstancedMesh per model part, drawn only while that kind is on the map.
import { InstancedMesh, DynamicDrawUsage, ShaderMaterial, Color, InstancedBufferGeometry, InstancedBufferAttribute, BufferAttribute, Mesh } from 'three';
import { PICKUP } from '../progression/loot.js';
import { ITEMS } from '../progression/data/items.js';

const IDS = ['pickup_xp_small', 'pickup_xp_medium', 'pickup_xp_large', 'pickup_heal', 'pickup_magnet', 'pickup_chest', 'pickup_orb_small', 'pickup_orb_big',
  'pickup_gear_matrix', 'pickup_gear_core', 'pickup_gear_heart', 'pickup_gear_element'];
const GEAR_GROUP = ITEMS.map((i) => 8 + ['matrix', 'core', 'heart', 'element'].indexOf(i.slot));
const GLOW = [0, 0, 0.4, 0.5, 0.55, 0.85, 0.32, 0.8, 0.6, 0.6, 0.6, 0.6];     // radius of the halo in m, 0 = none
const CAPACITY = [400, 200, 100, 60, 40, 40, 16, 16, 24, 24, 24, 24];

function modelMaterial(opacity) {
  return new ShaderMaterial({
    transparent: opacity < 1, depthWrite: opacity === 1, uniforms: { uOpacity: { value: opacity } },
    vertexShader: `attribute vec3 color; varying vec3 vN, vC;
      void main() {
        mat4 m = modelViewMatrix * instanceMatrix;
        vN = normalize(mat3(m) * normal); vC = color;
        gl_Position = projectionMatrix * m * vec4(position, 1.0);
      }`,
    fragmentShader: `uniform float uOpacity; varying vec3 vN, vC;
      void main() {
        gl_FragColor = vec4(vC * (1.0 - 0.5 * pow(1.0 - clamp(normalize(vN).z, 0.0, 1.0), 1.5)), uOpacity);
        #include <colorspace_fragment>
      }`,
  });
}

function createGlow(scene, max) {
  const geo = new InstancedBufferGeometry();
  geo.setAttribute('position', new BufferAttribute(new Float32Array([-1, 0, 1, 1, 0, 1, 1, 0, -1, -1, 0, -1]), 3)); geo.setIndex([0, 1, 2, 0, 2, 3]);
  const data = new InstancedBufferAttribute(new Float32Array(max * 3), 3).setUsage(DynamicDrawUsage);
  geo.setAttribute('aGlow', data);
  const material = new ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uColor: { value: new Color('#F7D358') } },
    vertexShader: `attribute vec3 aGlow; varying vec2 vP;
      void main() { vP = position.xz; gl_Position = projectionMatrix * viewMatrix * vec4(aGlow.x + position.x * aGlow.z, 0.02, aGlow.y + position.z * aGlow.z, 1.0); }`,
    fragmentShader: `uniform vec3 uColor; varying vec2 vP;
      void main() {
        float r = length(vP); if (r > 1.0) discard;
        gl_FragColor = vec4(uColor, r < 0.72 ? 0.45 : 0.2);
        #include <colorspace_fragment>
      }` });
  const mesh = new Mesh(geo, material); mesh.frustumCulled = false; mesh.renderOrder = 12; scene.add(mesh);
  return { mesh, geo, data, material };
}

export function createPickupsView(scene, assets) {
  const solid = modelMaterial(1), clear = modelMaterial(0.45), glow = createGlow(scene, 400);
  const groups = IDS.map((id, g) => {
    const parts = assets.get(id), meshes = [];
    for (const key of ['body', 'base', 'lid', 'shell']) {
      if (!parts[key]) continue;
      const m = new InstancedMesh(parts[key], key === 'shell' ? clear : solid, CAPACITY[g]);
      m.instanceMatrix.setUsage(DynamicDrawUsage); m.frustumCulled = false; m.renderOrder = key === 'shell' ? 50 : 19; m.visible = false;
      m.userData.pivot = parts[key].userData.pivot ?? null;
      scene.add(m); meshes.push(m);
    }
    return { meshes, n: 0 };
  });

  return {
    sync(run, alpha) {
      const p = run.pickups;
      if (!p) return;
      let halo = 0;
      for (let g = 0; g < groups.length; g++) groups[g].n = 0;
      for (let i = 0; i < p.n; i++) {
        const g = p.kind[i] === PICKUP.gear ? GEAR_GROUP[p.ref[i]] : p.kind[i], group = groups[g];
        if (group.n >= CAPACITY[g]) continue;
        const x = p.px[i] + (p.x[i] - p.px[i]) * alpha, z = p.pz[i] + (p.z[i] - p.pz[i]) * alpha, age = p.age[i];
        const grow = Math.min(1, age * 5), size = grow * (g < 3 ? 1.25 : 1), turn = g === 5 ? 0 : age * 1.6, y = 0.1 + 0.08 * Math.sin(age * 3);
        const c = Math.cos(turn) * size, s = Math.sin(turn) * size;
        for (let k = 0; k < group.meshes.length; k++) {
          const m = group.meshes[k], a = m.instanceMatrix.array, o = group.n * 16, v = m.userData.pivot;
          a[o] = c; a[o + 1] = 0; a[o + 2] = -s; a[o + 3] = 0; a[o + 4] = 0; a[o + 5] = size; a[o + 6] = 0; a[o + 7] = 0;
          a[o + 8] = s; a[o + 9] = 0; a[o + 10] = c; a[o + 11] = 0;
          a[o + 12] = x + (v ? v[0] * c + v[2] * s : 0); a[o + 13] = y + (v ? v[1] * size : 0); a[o + 14] = z + (v ? v[2] * c - v[0] * s : 0); a[o + 15] = 1;
        }
        group.n++;
        if (GLOW[g]) { const o = halo++ * 3, d = glow.data.array; d[o] = x; d[o + 1] = z; d[o + 2] = GLOW[g] * grow * (1 + 0.1 * Math.sin(age * 4)); }
      }
      for (let g = 0; g < groups.length; g++) for (let k = 0; k < groups[g].meshes.length; k++) {
        const m = groups[g].meshes[k], n = groups[g].n;
        m.count = n; m.visible = n > 0; if (n) m.instanceMatrix.needsUpdate = true;
      }
      glow.geo.instanceCount = halo; glow.mesh.visible = halo > 0; if (halo) glow.data.needsUpdate = true;
    },
    dispose() {
      for (const g of groups) for (const m of g.meshes) { scene.remove(m); m.dispose(); }
      scene.remove(glow.mesh); glow.geo.dispose(); glow.material.dispose(); solid.dispose(); clear.dispose();
    },
  };
}
