// The player: model of the current form plus stepped halos on one quad. Handles the form change of GDD 6.6.
import { Mesh, Group, PlaneGeometry, ShaderMaterial, Color, Vector4 } from 'three';
import { modelMaterial, withFx, lerp, COLORS } from '../engine/shading.js';
import { formOf } from '../systems/enemyTypes.js';
import { GAME } from '../config/game.js';

const FORMS = GAME.forms.length;

export function create(scene, assets, bus) {
  const fx = new Vector4(0, 1, 0, 0), body = modelMaterial({ uFx: fx, lift: 7, shade: 0.3 }), shell = modelMaterial({ uFx: fx, opacity: 0.55, lift: 7.5 });
  const root = new Group(), forms = [];
  for (let f = 1; f <= FORMS; f++) {
    const parts = assets.get(`player_form_${f}`), g = new Group();
    g.add(new Mesh(withFx(parts.body), body));
    if (parts.shell) { const s = new Mesh(withFx(parts.shell), shell); s.renderOrder = 41; g.add(s); }
    for (const c of g.children) c.frustumCulled = false;
    g.visible = f === 1;
    forms.push(g); root.add(g);
  }
  // halo radii 0.675 / 0.85 / 1.0 / 1.2 m with falling opacity (GDD 6.4)
  const haloMat = new ShaderMaterial({
    uniforms: { uColor: { value: new Color(COLORS.yellow) }, uStrength: { value: 1 }, uPulse: { value: 0 } },
    transparent: true, depthWrite: false,
    vertexShader: 'varying vec2 p; void main() { p = position.xz; vec4 mv = modelViewMatrix * vec4(position, 1.0); mv.z += 5.0; gl_Position = projectionMatrix * mv; }',
    fragmentShader: /* glsl */`
      uniform vec3 uColor; uniform float uStrength, uPulse; varying vec2 p;
      void main() {
        float r = length(p) / (1.0 + uPulse), w = fwidth(r);
        #define DISC(R) (1.0 - smoothstep(R - w, R + w, r))
        float a = 0.15 * DISC(1.2);
        a = mix(a, 0.30, DISC(1.0)); a = mix(a, 0.45, DISC(0.85)); a = mix(a, 0.65, DISC(0.675));
        if (a < 0.004) discard;
        gl_FragColor = vec4(uColor, a * uStrength);
        #include <colorspace_fragment>
      }` });
  const halo = new Mesh(new PlaneGeometry(3.4, 3.4).rotateX(-Math.PI / 2), haloMat);
  halo.renderOrder = 40; halo.frustumCulled = false; halo.position.y = 0.05;
  root.add(halo); scene.add(root);

  let shown = 1, yaw = 0, hurt = 0;
  const offs = [bus.on('playerHit', () => { hurt = 1; }), bus.on('runStart', () => { hurt = 0; })];

  return {
    reduceFx: false,
    sync(run, alpha) {
      const p = run.player, T = run.transition;
      root.position.set(lerp(p.px, p.x, alpha), 0, lerp(p.pz, p.z, alpha));
      let form = p.form, scale = 1, flash = 0, pulse = 0.03 * Math.sin(run.time * 3);
      if (T.active) {
        const u = T.t / GAME.transition;
        if (T.formChanged && u < 0.3) {                                 // old form flashes white and implodes
          const k = u / 0.3; form = formOf(T.fromTier); scale = 1 - 0.85 * k * k; flash = k;
        } else if (T.formChanged) {                                     // new form grows elastically, peak about 1.25
          const k = (u - 0.3) / 0.7; scale = 1 - 0.85 * Math.exp(-5.5 * k) * Math.cos(k * 11); flash = Math.max(0, 1 - k * 2.5);
        } else scale = 1 + 0.16 * Math.sin(Math.PI * Math.min(1, u * 1.6));
        pulse += (T.formChanged ? 0.35 : 0.2) * Math.sin(Math.PI * u);
        if (this.reduceFx) { flash *= 0.4; pulse *= 0.4; }
      }
      if (hurt > 0) { flash = Math.max(flash, hurt * 0.7); hurt = Math.max(0, hurt - 0.12); }
      if (form !== shown) { forms[shown - 1].visible = false; forms[form - 1].visible = true; shown = form; }
      const want = Math.atan2(p.dirX, p.dirZ);
      yaw += Math.atan2(Math.sin(want - yaw), Math.cos(want - yaw)) * 0.2;
      const g = forms[form - 1], dash = p.dashT > 0 ? 1 : 0, dead = run.phase === 'over';
      g.rotation.y = yaw; g.scale.set(scale * (1 - 0.18 * dash), scale, scale * (1 + 0.35 * dash));
      fx.x = Math.min(1, flash); fx.y = dead ? 0.5 : 1;
      haloMat.uniforms.uPulse.value = pulse;
      haloMat.uniforms.uStrength.value = dead ? 0.35 : p.invuln > 0 && run.phase === 'playing' ? 0.6 + 0.4 * Math.sin(run.time * 30) : 1;
    },
    dispose() {
      for (const o of offs) o();
      scene.remove(root); halo.geometry.dispose(); haloMat.dispose(); body.dispose(); shell.dispose();
      for (const g of forms) for (const c of g.children) c.geometry.dispose();
    },
  };
}
