// Damage numbers: one draw call, outlined glyph atlas, ring buffer. Based on the tested prototype (tech report 11.3).
import { InstancedBufferGeometry, InstancedBufferAttribute, PlaneGeometry, ShaderMaterial, Mesh, CanvasTexture,
         DynamicDrawUsage, SRGBColorSpace, Color } from 'three';
import { writeCompact, GLYPHS } from '../ui/format.js';

const CW = 96, CH = 96, LIFE = 0.75;

function drawAtlas(advance) {
  const c = document.createElement('canvas');
  c.width = CW * GLYPHS.length; c.height = CH;
  const g = c.getContext('2d');
  g.font = '600 72px "Open Sans", "Noto Sans", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineJoin = 'round'; g.lineWidth = 14; g.strokeStyle = '#0A0A0A'; g.fillStyle = '#FFFFFF';
  for (let i = 0; i < GLYPHS.length; i++) {
    g.strokeText(GLYPHS[i], i * CW + CW / 2, 50); g.fillText(GLYPHS[i], i * CW + CW / 2, 50);
    advance[i] = (g.measureText(GLYPHS[i]).width + 3) / CH;
  }
  return c;
}

/** The web font must be loaded before this is called (createFx callers await document.fonts.load). */
export function createDamageNumbers(scene, max = 900) {
  const advance = new Float32Array(GLYPHS.length), map = new CanvasTexture(drawAtlas(advance));
  map.colorSpace = SRGBColorSpace;
  const quad = new PlaneGeometry(CW / CH, 1), geo = new InstancedBufferGeometry();
  geo.index = quad.index; geo.setAttribute('position', quad.attributes.position); geo.setAttribute('uv', quad.attributes.uv);
  const a = new InstancedBufferAttribute(new Float32Array(max * 4).fill(-99), 4).setUsage(DynamicDrawUsage);   // x, z, birth, glyph
  const b = new InstancedBufferAttribute(new Float32Array(max * 3), 3).setUsage(DynamicDrawUsage);             // offset, gold, size
  geo.setAttribute('aData', a); geo.setAttribute('aStyle', b); geo.instanceCount = max;
  const material = new ShaderMaterial({
    uniforms: { map: { value: map }, uTime: { value: 0 }, uAlpha: { value: 1 }, uGlyphs: { value: GLYPHS.length },
      uWhite: { value: new Color('#FFFFFF') }, uGold: { value: new Color('#F7D358') } },
    transparent: true, depthTest: false, depthWrite: false,
    vertexShader: `attribute vec4 aData; attribute vec3 aStyle; uniform float uTime, uGlyphs; varying vec2 vUv; varying float vA, vGold;
      void main() {
        float age = uTime - aData.z, pop = 1.0 + 0.35 * aStyle.y * (1.0 - smoothstep(0.0, 0.12, age));
        vUv = vec2((uv.x + aData.w) / uGlyphs, uv.y); vGold = aStyle.y;
        vA = 1.0 - smoothstep(${(LIFE * 0.6).toFixed(2)}, ${LIFE.toFixed(2)}, age);
        vec4 mv = viewMatrix * vec4(aData.x, 0.0, aData.y, 1.0);
        mv.xy += (position.xy + vec2(aStyle.x, 0.0)) * aStyle.z * pop + vec2(0.0, 0.5 + age);
        gl_Position = (age < 0.0 || age > ${LIFE.toFixed(2)}) ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * mv;
      }`,
    fragmentShader: `uniform sampler2D map; uniform float uAlpha; uniform vec3 uWhite, uGold; varying vec2 vUv; varying float vA, vGold;
      void main() {
        vec4 t = texture2D(map, vUv); t.a *= uAlpha; if (t.a * vA < 0.02) discard;
        gl_FragColor = vec4(mix(uWhite, uGold, vGold) * t.r, t.a * vA);
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new Mesh(geo, material); mesh.frustumCulled = false; mesh.renderOrder = 90; scene.add(mesh);
  const digits = new Uint8Array(9);
  let head = 0, dirty = false, last = -99;
  return {
    mesh,
    /** style: 0 = white, 1 = gold. plus: leading +. */
    spawn(x, z, value, time, gold = false, size = 0.55, plus = false) {
      let len = 0;
      if (plus) { len = writeCompact(value, digits); for (let i = len; i > 0; i--) digits[i] = digits[i - 1]; digits[0] = GLYPHS.length - 1; len++; } else len = writeCompact(value, digits);
      let width = 0; for (let i = 0; i < len; i++) width += advance[digits[i]];
      let pen = -width / 2;
      for (let i = 0; i < len; i++) {
        const o = head * 4, s = head * 3, w = advance[digits[i]];
        a.array[o] = x; a.array[o + 1] = z; a.array[o + 2] = time; a.array[o + 3] = digits[i];
        b.array[s] = pen + w / 2; b.array[s + 1] = gold ? 1 : 0; b.array[s + 2] = size;
        pen += w; head = (head + 1) % max;
      }
      dirty = true; last = time;
    },
    /** Moves the opacity of all numbers towards the given value within 0.15 s. */
    fade(to, dt) { const u = material.uniforms.uAlpha, d = dt / 0.15; u.value += Math.max(-d, Math.min(d, to - u.value)); },
    sync(time) {
      material.uniforms.uTime.value = time;
      mesh.visible = time - last <= LIFE;
      if (dirty) { a.needsUpdate = b.needsUpdate = true; dirty = false; }
    },
    clear() { a.array.fill(-99); last = -99; dirty = true; },
    dispose() { scene.remove(mesh); geo.dispose(); quad.dispose(); material.dispose(); map.dispose(); },
  };
}
