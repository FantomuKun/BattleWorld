// Unlit palette shading: exact hex in the middle, volume from the view-space normal (tech report 11.1). No lights.
// All model materials share uTime and uDark (0 = light worlds, 1 = space: dark models get a light rim).
import { ShaderMaterial, Color, BufferGeometry, InstancedBufferAttribute, DynamicDrawUsage } from 'three';

export const COLORS = { yellow: '#F7D358', yellowLight: '#FFE68A', yellowDark: '#C9A63A', white: '#FFFFFF', black: '#0A0A0A' };
export const shared = { uTime: { value: 0 }, uDark: { value: 0 } };

// aFx = flash 0..1, fade 0..1, animation phase, frost 0..1
const vert = /* glsl */`
  attribute vec3 color;
  #ifdef USE_INSTANCING
    attribute vec4 aFx;
    #define FX aFx
  #else
    uniform vec4 uFx;
    #define FX uFx
  #endif
  uniform float uTime, uWobble, uLift;
  varying vec3 vN, vColor; varying vec4 vFx;
  void main() {
    vec3 p = position, n = normal;
    if (uWobble > 0.0) {                               // breathing and waddling, stops when frozen
      float a = uWobble * (1.0 - FX.w), w = sin(uTime * 7.0 + FX.z);
      p.y *= 1.0 + 0.10 * a * w; p.xz *= 1.0 - 0.05 * a * w;
      float t = 0.12 * a * sin(uTime * 5.0 + FX.z * 1.7), c = cos(t), s = sin(t);
      p.xz = mat2(c, -s, s, c) * p.xz; n.xz = mat2(c, -s, s, c) * n.xz;
    }
    mat4 m = modelViewMatrix;
    #ifdef USE_INSTANCING
      m = modelViewMatrix * instanceMatrix;
    #endif
    vN = normalize(mat3(m) * n); vColor = color; vFx = FX;
    vec4 mv = m * vec4(p, 1.0);
    mv.z += uLift;                                     // depth layer: orthographic, so nothing moves on screen
    gl_Position = projectionMatrix * mv;
  }`;
const frag = /* glsl */`
  uniform float uShade, uOpacity, uDark, uDim; uniform vec3 uFlashLight;
  varying vec3 vN, vColor; varying vec4 vFx;
  void main() {
    float edge = 1.0 - clamp(normalize(vN).z, 0.0, 1.0);
    vec3 c = vColor * (1.0 - uShade * (1.0 - uDark) * pow(edge, 1.5));
    float lum = dot(c, vec3(0.33));
    #ifdef SCENERY
      c *= mix(1.0, uDim, uDark);                      // props on the dark ground of band C
    #else
      c = mix(c, vec3(1.0), uDark * 0.7 * pow(edge, 1.6) * (1.0 - smoothstep(0.2, 0.7, lum)));
    #endif
    c = mix(c, vec3(0.80, 0.84, 0.88), 0.55 * vFx.w);
    c = mix(c, mix(vec3(1.0), uFlashLight, smoothstep(0.35, 0.75, lum)), vFx.x);    // white flash, yellow on light models
    float alpha = uOpacity * vFx.y;
    #ifdef DITHER_FADE
      if (vFx.y < 0.999) {
        float h = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
        if (vFx.y <= h) discard;
      }
      alpha = 1.0;
    #endif
    gl_FragColor = vec4(c, alpha);
    #include <colorspace_fragment>
  }`;

/** transparent = false: opaque, the fade value dissolves with a dither pattern. */
export function modelMaterial({ opacity = 1, transparent = opacity < 1, shade = 0.5, wobble = 0, lift = 0, uFx = null, scenery = false } = {}) {
  const defines = {};
  if (!transparent) defines.DITHER_FADE = '';
  if (scenery) defines.SCENERY = '';
  const uniforms = {
    uTime: shared.uTime, uDark: shared.uDark, uShade: { value: shade }, uOpacity: { value: opacity }, uWobble: { value: wobble }, uLift: { value: lift },
    uDim: { value: 0.6 }, uFlashLight: { value: new Color(COLORS.yellow) },
  };
  if (uFx) uniforms.uFx = { value: uFx };
  return new ShaderMaterial({ vertexShader: vert, fragmentShader: frag, transparent, depthWrite: !transparent, defines, uniforms });
}

/** Geometry with its own aFx buffer that shares all model attributes (the asset itself stays untouched). */
export function withFx(geometry, fx) {
  const g = new BufferGeometry();
  g.index = geometry.index;
  for (const k of ['position', 'normal', 'color']) g.setAttribute(k, geometry.attributes[k]);
  if (fx) g.setAttribute('aFx', fx);
  g.boundingSphere = geometry.boundingSphere;
  return g;
}
export const fxAttribute = (n) => new InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(DynamicDrawUsage);

/**
 * Marks the first n items of an instanced attribute for upload without allocating. The attribute keeps its single range:
 * three.js would sort the list and empty it after each upload, and both create garbage (2 KiB per frame in a boss fight).
 */
function keep() { return this; }                        // no closures in upload: they would cost memory in every call
export function upload(attr, n) {
  if (n === 0) return;
  const list = attr.updateRanges;
  if (list.length === 0) {
    list.push({ start: 0, count: 0 });
    list.sort = keep;
    attr.clearUpdateRanges = keep;
  }
  list[0].count = (n * attr.itemSize) | 0;
  attr.needsUpdate = true;
}

/** Writes yaw rotation, scale and position into a column-major matrix array. */
export function writeMatrix(m, i, x, y, z, yaw, sx, sy = sx, sz = sx) {
  const o = i * 16, c = Math.cos(yaw), s = Math.sin(yaw);
  m[o] = c * sx; m[o + 1] = 0; m[o + 2] = -s * sx; m[o + 3] = 0;
  m[o + 4] = 0; m[o + 5] = sy; m[o + 6] = 0; m[o + 7] = 0;
  m[o + 8] = s * sz; m[o + 9] = 0; m[o + 10] = c * sz; m[o + 11] = 0;
  m[o + 12] = x; m[o + 13] = y; m[o + 14] = z; m[o + 15] = 1;
}
export const lerp = (a, b, t) => a + (b - a) * t;
