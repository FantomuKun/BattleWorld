// Shards, sparks and rings: one draw call, motion in the vertex shader, ring buffer without allocation.
import { InstancedBufferGeometry, InstancedBufferAttribute, BufferAttribute, ShaderMaterial, Mesh, DynamicDrawUsage, Color } from 'three';

export const SHAPE = { shard: 0, spark: 1, ring: 2 };
export function createParticles(scene, max = 1024) {
  const geo = new InstancedBufferGeometry();
  geo.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
  geo.setIndex([0, 1, 2, 0, 2, 3]);
  const attr = (n, fill = 0) => new InstancedBufferAttribute(new Float32Array(max * n).fill(fill), n).setUsage(DynamicDrawUsage);
  const move = attr(4), life = attr(4, -99), tint = attr(3);   // x, z, vx, vz | birth, duration, size, shape | rgb
  geo.setAttribute('aMove', move); geo.setAttribute('aLife', life); geo.setAttribute('aTint', tint); geo.instanceCount = max;
  const material = new ShaderMaterial({
    uniforms: { uTime: { value: 0 } }, transparent: true, depthTest: false, depthWrite: false,
    vertexShader: `attribute vec4 aMove, aLife; attribute vec3 aTint; uniform float uTime; varying vec2 vP; varying vec3 vC; varying float vK, vShape;
      void main() {
        float t = uTime - aLife.x; vK = t / aLife.y; vP = position.xy; vC = aTint; vShape = aLife.w;
        float glide = (1.0 - exp(-5.0 * t)) / 5.0;                             // fast start, soft stop
        vec4 mv = viewMatrix * vec4(aMove.x + aMove.z * glide, 0.0, aMove.y + aMove.w * glide, 1.0);
        float size = aLife.z * (vShape > 1.5 ? 0.3 + 0.7 * sqrt(clamp(vK, 0.0, 1.0)) : 1.0 - 0.6 * vK);
        float a = vShape < 0.5 ? atan(aMove.w, aMove.z) + t * 9.0 : 0.0;
        mv.xy += mat2(cos(a), sin(a), -sin(a), cos(a)) * position.xy * size;
        gl_Position = (vK < 0.0 || vK >= 1.0) ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * mv;
      }`,
    fragmentShader: `varying vec2 vP; varying vec3 vC; varying float vK, vShape;
      void main() {
        float r = length(vP), a = 1.0 - vK;
        if (vShape < 0.5) { if (vP.y > 1.0 - 2.0 * abs(vP.x)) discard; }        // triangle
        else if (vShape < 1.5) { if (r > 1.0) discard; }                        // disc
        else { if (r > 1.0 || r < 0.86 - 0.1 * (1.0 - vK)) discard; a *= 0.85; } // ring
        gl_FragColor = vec4(vC, a);
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new Mesh(geo, material); mesh.frustumCulled = false; mesh.renderOrder = 60; scene.add(mesh);
  let head = 0, dirty = false, until = -99;
  return {
    mesh,
    spawn(x, z, vx, vz, time, duration, size, shape, color) {
      const o = head * 4, c = head * 3;
      move.array[o] = x; move.array[o + 1] = z; move.array[o + 2] = vx; move.array[o + 3] = vz;
      life.array[o] = time; life.array[o + 1] = duration; life.array[o + 2] = size; life.array[o + 3] = shape;
      tint.array[c] = color.r; tint.array[c + 1] = color.g; tint.array[c + 2] = color.b;
      head = (head + 1) % max; dirty = true;
      if (time + duration > until) until = time + duration;
    },
    sync(time) {
      material.uniforms.uTime.value = time; mesh.visible = time < until;
      if (dirty) { move.needsUpdate = life.needsUpdate = tint.needsUpdate = true; dirty = false; }
    },
    clear() { life.array.fill(-99); until = -99; dirty = true; },
    dispose() { scene.remove(mesh); geo.dispose(); material.dispose(); },
  };
}
export const TINT = { white: new Color('#FFFFFF'), light: new Color('#DCDCDC'), mid: new Color('#8C8C8C'), dark: new Color('#434343'), yellow: new Color('#F7D358'), pale: new Color('#FFE68A') };
