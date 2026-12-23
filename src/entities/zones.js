// All flat shapes on the ground in ONE draw call: cones, discs, rings with gaps, beams, lanes. Shapes are computed in the
// fragment shader, so edges stay sharp at any size.
import { InstancedBufferGeometry, InstancedBufferAttribute, BufferAttribute, ShaderMaterial, Mesh, DynamicDrawUsage, Color } from 'three';
import { upload, COLORS } from '../engine/shading.js';

const SECTOR = 0, RING = 1, BEAM = 2;

export function createZones(scene, capacity = 160) {
  const geo = new InstancedBufferGeometry();
  geo.setAttribute('position', new BufferAttribute(new Float32Array([-1, 0, 1, 1, 0, 1, 1, 0, -1, -1, 0, -1]), 3));
  geo.setIndex([0, 1, 2, 0, 2, 3]);
  const attr = (name) => { const a = new InstancedBufferAttribute(new Float32Array(capacity * 4), 4).setUsage(DynamicDrawUsage); geo.setAttribute(name, a); return a; };
  const A = attr('aA');          // x, z, yaw, kind
  const B = attr('aB');          // radius or length, half angle or half gap, half width, alpha
  const C = attr('aC');          // white 0..1, edge strength, progress 0..1, depth layer
  const mat = new ShaderMaterial({
    uniforms: { uYellow: { value: new Color(COLORS.yellow) }, uWhite: { value: new Color(COLORS.white) }, uBlack: { value: new Color(COLORS.black) } },
    transparent: true, depthWrite: false,
    vertexShader: /* glsl */`
      attribute vec4 aA, aB, aC; varying vec2 p; varying vec4 vB, vC; varying float vKind;
      void main() {
        vB = aB; vC = aC; vKind = aA.w;
        if (aA.w > 1.5) p = vec2(position.x * (aB.z + 0.1), (position.z * 0.5 + 0.5) * (aB.x + 0.2) - 0.1);   // beam: tight box
        else p = position.xz * (aB.x + aB.z + 0.12);
        float c = cos(aA.z), s = sin(aA.z);
        vec4 mv = viewMatrix * vec4(aA.x + p.x * c + p.y * s, 0.02, aA.y - p.x * s + p.y * c, 1.0);
        mv.z += aC.w;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */`
      uniform vec3 uYellow, uWhite, uBlack; varying vec2 p; varying vec4 vB, vC; varying float vKind;
      void main() {
        float a = 0.0, line = 0.0, dark = 0.0, R = vB.x;
        if (vKind < 0.5) {                                                       // sector or disc
          float r = length(p), w = fwidth(r) + 1e-4, ang = abs(atan(p.x, p.y));
          float side = vB.y > 3.14 ? 1.0 : smoothstep(-w, w, (vB.y - ang) * r);
          float inside = (1.0 - smoothstep(R - w, R + w, r)) * side;
          a = inside * (vC.z > 0.0 && r < R * vC.z ? 1.8 : 1.0);
          line = inside * (1.0 - smoothstep(0.045 - w, 0.045 + w, abs(r - R + 0.16))) * vC.y;
          dark = inside * smoothstep(R - 0.05 - w, R - 0.05, r);
        } else if (vKind < 1.5) {                                                // ring line, vB.y = half gap at +z
          float r = length(p), w = fwidth(r) + 1e-4, d = abs(r - R), ang = abs(atan(p.x, p.y));
          float open = vB.y > 0.0 ? smoothstep(-w, w, (ang - vB.y) * r) : 1.0;
          a = (1.0 - smoothstep(vB.z - w, vB.z + w, d)) * open;
          dark = a * smoothstep(vB.z - 0.07, vB.z - 0.04, d);
        } else {                                                                 // beam or lane, starts at the origin
          float w = fwidth(p.x) + fwidth(p.y) * 0.5 + 1e-4, d = abs(p.x);
          a = (1.0 - smoothstep(vB.z - w, vB.z + w, d)) * smoothstep(-w, w, p.y) * (1.0 - smoothstep(R - w, R + w, p.y));
          line = a * (1.0 - smoothstep(vB.z * 0.35, vB.z * 0.5, d)) * vC.y;
          dark = a * smoothstep(vB.z - 0.07, vB.z - 0.04, d);
          if (vC.z > 0.0 && p.y < R * vC.z) a *= 1.8;
        }
        float alpha = min(1.0, a * vB.w);
        vec3 c = mix(uYellow, uWhite, max(vC.x, vKind > 1.5 ? line : 0.0));
        alpha = max(alpha, line * min(1.0, vB.w * 2.4));
        if (vC.x > 0.5) { c = mix(c, uBlack, dark); alpha = max(alpha, dark * 0.55 * min(1.0, vB.w * 3.0)); }   // telegraphs: dark outline for contrast
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(c, alpha);
        #include <colorspace_fragment>
      }` });
  const mesh = new Mesh(geo, mat);
  mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; mesh.renderOrder = 10; mesh.visible = false;
  scene.add(mesh);
  const a = A.array, b = B.array, c = C.array;
  let n = 0;
  function put(kind, x, z, yaw, radius, half, width, alpha, white, edge, progress, lift) {
    if (n >= capacity || alpha <= 0 || radius <= 0) return;
    const o = n++ * 4;
    a[o] = x; a[o + 1] = z; a[o + 2] = yaw; a[o + 3] = kind;
    b[o] = radius; b[o + 1] = half; b[o + 2] = width; b[o + 3] = alpha;
    c[o] = white; c[o + 1] = edge; c[o + 2] = progress; c[o + 3] = lift;
  }
  return {
    begin() { n = 0; },
    /** half = half opening angle in radians; Math.PI = full disc. */
    sector(x, z, yaw, radius, half, alpha, white = 0, edge = 1, progress = 0) { put(SECTOR, x, z, yaw, radius, half >= Math.PI ? 4 : half, 0, alpha, white, edge, progress, 0); },
    ring(x, z, radius, width, alpha, white = 0, gapYaw = 0, halfGap = 0) { put(RING, x, z, gapYaw, radius, halfGap, width / 2, alpha, white, 0, 0, 0); },
    beam(x, z, yaw, length, width, alpha, white = 0, core = 0, progress = 0, lift = 0) { put(BEAM, x, z, yaw, length, 0, width / 2, alpha, white, core, progress, lift); },
    end() { geo.instanceCount = n; mesh.visible = n > 0; upload(A, n); upload(B, n); upload(C, n); },
    get count() { return n; },
    dispose() { scene.remove(mesh); geo.dispose(); mat.dispose(); },
  };
}
