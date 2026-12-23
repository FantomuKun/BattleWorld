// Runs inside the game page (window.__test): finds the models of assets.json in the drawn scene and measures them. Result in window.G.
export function inspector(ids) {
  const T = window.__test, { assets, stage, run } = T, { scene, renderer } = stage, gl = renderer.getContext(), of = new Map();
  for (const id of ids) { const parts = assets.get(id); for (const part of ['body', 'shell', 'base', 'lid']) if (parts[part]) of.set(parts[part].attributes.position, { id, part }); }
  const shown = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return !o.isInstancedMesh || o.count > 0; };
  const list = (all = false) => { const out = []; scene.traverse((o) => { const a = o.isMesh && of.get(o.geometry.attributes.position); if (a && (all || shown(o))) out.push({ o, ...a }); }); return out; };
  const pixels = () => { stage.render(); const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, d = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, d); return d; };
  const mul = (a, b) => { const r = new Array(16); for (let c = 0; c < 4; c++) for (let k = 0; k < 4; k++) r[c * 4 + k] = a[k] * b[c * 4] + a[4 + k] * b[c * 4 + 1] + a[8 + k] * b[c * 4 + 2] + a[12 + k] * b[c * 4 + 3]; return r; };
  const matrices = (o) => (o.isInstancedMesh ? Array.from({ length: o.count }, (_, i) => mul(o.matrixWorld.elements, o.instanceMatrix.array.slice(i * 16, i * 16 + 16))) : [[...o.matrixWorld.elements]]);
  const box = (g) => { if (!g.userData.testBox) { const p = g.attributes.position, b = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]; for (let i = 0; i < p.count; i++) [p.getX(i), p.getY(i), p.getZ(i)].forEach((v, k) => { b[k] = Math.min(b[k], v); b[k + 3] = Math.max(b[k + 3], v); }); g.userData.testBox = b; } return g.userData.testBox; };
  // extent of an upright model in the world: exact for quarter turns, which is all the borders use
  const world = (g, m) => { const p = g.attributes.position, b = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); for (let k = 0; k < 3; k++) { const v = m[k] * x + m[4 + k] * y + m[8 + k] * z + m[12 + k]; b[k] = Math.min(b[k], v); b[k + 3] = Math.max(b[k + 3], v); } } return b; };
  const len = (m, c) => Math.hypot(m[c * 4], m[c * 4 + 1], m[c * 4 + 2]);

  window.G = {
    /** Hides one model after the other and counts the pixels that change. */
    visible(known) {
      const out = {}, groups = new Map(); for (const e of list()) if (!known.includes(e.id)) groups.set(e.id, [...(groups.get(e.id) ?? []), e.o]);
      if (!groups.size) return out;
      const full = pixels();
      for (const [id, meshes] of groups) { for (const m of meshes) m.visible = false; const d = pixels(); for (const m of meshes) m.visible = true; let n = 0; for (let i = 0; i < d.length; i += 4) if (Math.abs(d[i] - full[i]) + Math.abs(d[i + 1] - full[i + 1]) + Math.abs(d[i + 2] - full[i + 2]) > 12) n++; out[id] = n; }
      stage.render(); return out;
    },
    measure() {
      const p = run.player, byId = new Map(); for (const e of list()) { const v = byId.get(e.id) ?? {}; v[e.part] = e.o; byId.set(e.id, v); }
      const items = [];
      for (const [id, v] of byId) {
        const main = v.body ?? v.base, parts = [main, v.shell].filter(Boolean), ms = matrices(main), r = { id, n: ms.length, low: Infinity, extent: 0, upright: 1, finite: true };
        let b = null; for (const q of parts) { const c = box(q.geometry); b = b ? b.map((x, k) => (k < 3 ? Math.min(x, c[k]) : Math.max(x, c[k]))) : c; }
        for (const m of ms) {
          if (!m.every(Number.isFinite)) r.finite = false;
          const s = [len(m, 0), len(m, 1), len(m, 2)]; if (!s[0]) continue;
          r.low = Math.min(r.low, m[13] + b[1] * s[1]); r.extent = Math.max(r.extent, (b[3] - b[0]) * s[0], (b[5] - b[2]) * s[2]); r.upright = Math.min(r.upright, m[5] / s[1]);
          if (/^(enemy|boss)/.test(id)) { const dx = p.x - m[12], dz = p.z - m[14], d = Math.hypot(dx, dz); if (d > 0.8) r.facing = Math.min(r.facing ?? 1, (m[8] * dx + m[10] * dz) / d / s[2]); }
        }
        if (v.shell) { const k = v.shell.material; r.shell = { opacity: k.uniforms.uOpacity.value, order: v.shell.renderOrder, depthWrite: k.depthWrite, over: v.shell.renderOrder > main.renderOrder }; }
        items.push(r);
      }
      return { items };
    },
    weapons: () => [...new Set(list().map((e) => e.id).filter((id) => /^(proj|weapon)/.test(id)))],
    /** Front of the shots that have one against their flight. */
    shotFacing() {
      const S = run.shots, out = [], names = ['proj_basic', 'proj_sharp', null, null, 'proj_fleet'], at = new Map();
      for (const { o, id } of list()) for (const m of matrices(o)) at.set(`${id}/${m[12].toFixed(2)}/${m[14].toFixed(2)}`, m);
      for (let i = 0; i < S.n; i++) { const id = names[S.kind[i]], m = id && at.get(`${id}/${S.x[i].toFixed(2)}/${S.z[i].toFixed(2)}`), v = Math.hypot(S.vx[i], S.vz[i]); if (m && v) out.push({ kind: id, dot: (m[8] * S.vx[i] + m[10] * S.vz[i]) / v / len(m, 2) }); }
      return out;
    },
    /** Front of the circling gliders against the way they move in one step. */
    gliderFacing() { const at = () => list().filter((e) => e.id === 'proj_fleet').flatMap((e) => matrices(e.o)), a = at(); T.advance(1 / 60); const b = at(); return a.map((m, i) => { const dx = b[i][12] - m[12], dz = b[i][14] - m[14]; return +((m[8] * dx + m[10] * dz) / Math.hypot(dx, dz) / len(m, 2)).toFixed(3); }); },
    playerFacing() { const e = list().find((x) => x.id.startsWith('player')), m = matrices(e.o)[0]; return (m[8] * run.player.dirX + m[10] * run.player.dirZ) / len(m, 2); },
    chest() { const find = (part) => list().find((e) => e.id === 'pickup_chest' && e.part === part).o, a = find('base'), b = find('lid'), A = world(a.geometry, matrices(a)[0]), B = world(b.geometry, matrices(b)[0]), mid = (q, k) => +((q[k] + q[k + 3]) / 2).toFixed(3); return { baseHigh: +A[4].toFixed(3), lidLow: +B[1].toFixed(3), baseX: mid(A, 0), lidX: mid(B, 0), baseZ: mid(A, 2), lidZ: mid(B, 2) }; },
    /** Largest gap along the two sides of a corner inside the view, and whether both sides reach the corner point. */
    corner(sx, sz) {
      const half = 80, boxes = list().filter((e) => e.id.startsWith('border')).flatMap(({ o }) => matrices(o).map((m) => world(o.geometry, m)));
      const gap = (k, side, on) => { const rows = boxes.filter((b) => on === 'z' ? b[2] <= side * half && b[5] >= side * half && b[3] - b[0] > 3 : b[0] <= side * half && b[3] >= side * half && b[5] - b[2] > 3).map((b) => [b[k], b[k + 3]]).sort((a, b) => a[0] - b[0]); let end = rows[0]?.[1] ?? -Infinity, g = rows.length ? 0 : Infinity; for (const [a, b] of rows) { g = Math.max(g, a - end); end = Math.max(end, b); } return { g: +g.toFixed(4), n: rows.length, min: rows[0]?.[0], max: end }; };
      const x = gap(0, sz, 'z'), z = gap(2, sx, 'x'), hit = boxes.some((b) => b[0] <= sx * half && b[3] >= sx * half && b[2] <= sz * half && b[5] >= sz * half);
      return { gapX: x.g, gapZ: z.g, segments: x.n + z.n, corner: hit };
    },
    /** Brightness of the prop pixels as drawn, against the same picture without the dimming. */
    dimming() {
      const props = list().filter((e) => e.id.startsWith('prop') || e.id.startsWith('border')).map((e) => e.o), full = pixels(), mats = [...new Set(props.map((o) => o.material))], was = mats.map((m) => m.uniforms.uDim.value);
      mats.forEach((m) => { m.uniforms.uDim.value = 1; }); const bright = pixels(); mats.forEach((m, i) => { m.uniforms.uDim.value = was[i]; });
      const opaque = props.filter((o) => !o.material.transparent), all = scene.children.filter((o) => o.visible && !opaque.includes(o)); for (const o of all) o.visible = false; const only = pixels(); for (const o of opaque) o.visible = false; const none = pixels(); for (const o of opaque) o.visible = true; for (const o of all) o.visible = true; stage.render();
      let a = 0, b = 0, n = 0; const lin = (v) => (v / 255) ** 2.2; for (let i = 0; i < full.length; i += 4) if (Math.abs(only[i] - none[i]) + Math.abs(only[i + 1] - none[i + 1]) > 24) { a += lin(full[i + 1]); b += lin(bright[i + 1]); n++; }
      return { ratio: +(a / b).toFixed(3), n, dark: mats[0]?.uniforms.uDark.value };
    },
    sharing() {
      const all = list(true), per = {}, plain = {}; for (const e of all) { const k = `${e.id}.${e.part}`; if (e.o.isInstancedMesh) per[k] = (per[k] ?? 0) + 1; else plain[k] = (plain[k] ?? 0) + 1; }
      const copies = []; for (const { o, id, part } of all) { const g = assets.get(id)[part]; if (g.index !== o.geometry.index || g.attributes.normal !== o.geometry.attributes.normal || g.attributes.color !== o.geometry.attributes.color) copies.push(`${id}.${part}`); }
      return { instanced: Object.keys(per).length, twice: Object.entries(per).filter(([, n]) => n > 1).map(([k, n]) => `${k} x${n}`), plainMeshes: Object.keys(plain).length, plain: Object.entries(plain).filter(([, n]) => n > 1).map(([k]) => k), copies };
    },
  };
}
