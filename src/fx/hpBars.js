// Enemy HP bars: one draw call, track and fill in the fragment shader. Shown for a short time after a hit (tech report 11.3).
import { InstancedBufferGeometry, InstancedBufferAttribute, BufferAttribute, ShaderMaterial, Mesh, DynamicDrawUsage, Color, Vector2 } from 'three';

const SHOW = 1.5;                                        // seconds after the last hit
export function createHpBars(scene, max = 500) {
  const geo = new InstancedBufferGeometry();
  geo.setAttribute('position', new BufferAttribute(new Float32Array([-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0]), 3));
  geo.setIndex([0, 1, 2, 0, 2, 3]);
  const data = new InstancedBufferAttribute(new Float32Array(max * 4), 4).setUsage(DynamicDrawUsage);          // x, z, ratio, offset
  geo.setAttribute('aBar', data);
  const material = new ShaderMaterial({
    uniforms: { uSize: { value: new Vector2(1.0, 0.12) }, uTrack: { value: new Color('#0A0A0A') }, uFill: { value: new Color('#DCDCDC') } },
    transparent: true, depthTest: false, depthWrite: false,
    vertexShader: `attribute vec4 aBar; uniform vec2 uSize; varying float vX, vR;
      void main() {
        vX = position.x + 0.5; vR = aBar.z;
        vec4 mv = viewMatrix * vec4(aBar.x, 0.0, aBar.y - aBar.w, 1.0);
        mv.xy += position.xy * uSize;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `uniform vec3 uTrack, uFill; varying float vX, vR;
      void main() {
        gl_FragColor = vec4(vX <= vR ? uFill : uTrack, 0.9);
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new Mesh(geo, material); mesh.frustumCulled = false; mesh.renderOrder = 80; mesh.visible = false; scene.add(mesh);
  return {
    mesh, count: 0,
    sync(run, alpha) {
      const e = run.enemies, a = data.array, boss = run.boss ? run.boss.index : -1, since = run.time - SHOW;   // the index moves with swap-remove
      let c = 0;
      if (run.phase !== 'transition') {
        for (let i = 0; i < e.n && c < max; i++) {
          if (i === boss || e.lastHit[i] < since || e.hp[i] >= e.maxHp[i] || e.hp[i] <= 0) continue;
          const o = c * 4;
          a[o] = e.px[i] + (e.x[i] - e.px[i]) * alpha; a[o + 1] = e.pz[i] + (e.z[i] - e.pz[i]) * alpha;
          a[o + 2] = e.hp[i] / e.maxHp[i]; a[o + 3] = (e.r ? e.r[i] : 0.4) + 0.25;
          c++;
        }
      }
      geo.instanceCount = c; mesh.visible = c > 0; this.count = c;
      if (c) data.needsUpdate = true;
    },
    dispose() { scene.remove(mesh); geo.dispose(); material.dispose(); },
  };
}
