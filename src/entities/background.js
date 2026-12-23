// One full-screen triangle: cloudy grey, or space from tier 17 on. During a tier change two layers cross-fade while both
// zoom out, which gives a continuous change of scale (tech report 11.4, 11.5). Two texture reads per layer.
import { BufferGeometry, BufferAttribute, ShaderMaterial, Mesh, DataTexture, RGBAFormat, RepeatWrapping, LinearFilter, LinearMipmapLinearFilter, Color, Vector2, Vector4 } from 'three';
import { GAME } from '../config/game.js';
import { lerp } from '../engine/shading.js';
import { skyOf, isSpace } from './worlds.js';

function noiseTexture(size = 256) {                      // tileable fBm in three independent channels, made once at load
  const data = new Uint8Array(size * size * 4).fill(255);
  let s = 1234;
  const rnd = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
  for (let c = 0; c < 3; c++) {
    const acc = new Float32Array(size * size);
    for (let cells = 4, amp = 0.5; cells <= 64; cells *= 2, amp *= 0.55) {
      const g = new Float32Array(cells * cells).map(rnd);
      for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
        const fx = x / size * cells, fy = y / size * cells, x0 = fx | 0, y0 = fy | 0, x1 = (x0 + 1) % cells, y1 = (y0 + 1) % cells;
        let tx = fx - x0, ty = fy - y0;
        tx *= tx * (3 - 2 * tx); ty *= ty * (3 - 2 * ty);
        acc[y * size + x] += amp * (lerp(g[y0 * cells + x0], g[y0 * cells + x1], tx) * (1 - ty) + lerp(g[y1 * cells + x0], g[y1 * cells + x1], tx) * ty);
      }
    }
    let lo = Infinity, hi = -Infinity;
    for (const v of acc) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
    for (let i = 0; i < acc.length; i++) data[i * 4 + c] = 255 * (acc[i] - lo) / (hi - lo);
  }
  const t = new DataTexture(data, size, size, RGBAFormat);
  t.wrapS = t.wrapT = RepeatWrapping; t.magFilter = LinearFilter; t.minFilter = LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}

export function create(scene) {
  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const layer = () => [new Color(), new Color(), new Color()];
  const u = {
    uNoise: { value: noiseTexture() }, uCenter: { value: new Vector2() }, uHalf: { value: new Vector2() }, uEdge: { value: GAME.arenaHalf },
    uA: { value: new Vector4(1, 0, 0, 0) }, uB: { value: new Vector4(1, 0, 0, 0) }, uMix: { value: 1 },       // zoom, space, noise offset x, y
    uColA: { value: layer() }, uColB: { value: layer() },
  };
  const material = new ShaderMaterial({
    uniforms: u, depthTest: false, depthWrite: false,
    vertexShader: /* glsl */`
      uniform vec2 uCenter, uHalf; varying vec2 vP;
      void main() { vP = vec2(position.x, -position.y) * uHalf; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
    fragmentShader: /* glsl */`
      uniform sampler2D uNoise; uniform vec2 uCenter; uniform vec4 uA, uB; uniform float uMix, uEdge; uniform vec3 uColA[3], uColB[3];
      varying vec2 vP;
      vec3 sky(vec4 s, vec3 lo, vec3 hi, vec3 light) {
        vec2 near = (vP * s.x + uCenter * 0.6) / 40.0 + s.zw, far = (vP * s.x + uCenter * 0.25) / 90.0 + s.wz;     // two parallax layers
        vec3 a = texture2D(uNoise, far).rgb, b = texture2D(uNoise, near + a.gb * 0.12).rgb;
        if (s.y < 0.5) {
          vec3 c = mix(lo, hi, smoothstep(0.3, 0.7, a.r));
          return mix(c, light, smoothstep(0.48, 0.88, b.r * 0.7 + a.g * 0.3));
        }
        vec3 c = mix(lo, hi, a.g);
        c = mix(c, light, 0.8 * smoothstep(0.55, 1.0, b.g) * smoothstep(0.35, 0.8, a.b));
        vec2 g = near * 70.0, id = mod(floor(g), 512.0);                                                        // round stars from a hashed grid
        float h = fract(sin(dot(id, vec2(12.9898, 78.233))) * 43758.5453);
        return c + step(0.93, h) * (0.35 + 0.65 * fract(h * 91.0)) * (1.0 - smoothstep(0.03, 0.10, length(fract(g) - 0.5)));
      }
      void main() {
        vec3 c = uMix < 1.0 ? mix(sky(uA, uColA[0], uColA[1], uColA[2]), sky(uB, uColB[0], uColB[1], uColB[2]), uMix) : sky(uB, uColB[0], uColB[1], uColB[2]);
        vec2 w = abs(vP + uCenter);
        c *= mix(1.0, 0.55, smoothstep(uEdge, uEdge + 1.2, max(w.x, w.y)));                                       // outside the arena
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }` });
  const mesh = new Mesh(geo, material);
  mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; mesh.renderOrder = -100;
  scene.add(mesh);

  let tierA = 0, tierB = 0;
  function setLayer(v, colors, tier) {
    const c = skyOf(tier);
    for (let i = 0; i < 3; i++) colors[i].set(c[i]);
    v.y = isSpace(tier) ? 1 : 0; v.z = (tier * 0.37) % 1; v.w = (tier * 0.61) % 1;
  }
  return {
    reduceFx: false,
    sync(run, alpha) {
      const p = run.player, T = run.transition, tier = Math.max(1, run.tier), from = T.active ? T.fromTier : tier;
      if (tier !== tierB) { tierB = tier; setLayer(u.uB.value, u.uColB.value, tier); }
      if (from !== tierA) { tierA = from; setLayer(u.uA.value, u.uColA.value, from); }
      u.uCenter.value.set(lerp(p.px, p.x, alpha), lerp(p.pz, p.z, alpha));
      u.uHalf.value.set(run.view.halfW, run.view.halfH);
      u.uMix.value = T.active ? T.k : 1;
      const zoom = T.active && !this.reduceFx;
      u.uA.value.x = zoom ? 1 + 1.2 * T.k : 1;                 // old world shrinks away
      u.uB.value.x = zoom ? 0.45 + 0.55 * T.k : 1;             // new world settles in from close up
    },
    dispose() { scene.remove(mesh); geo.dispose(); u.uNoise.value.dispose(); material.dispose(); },
  };
}
