// ?stats overlay for real hardware and the bench hook. Both load on demand only.
export function createStats(renderer) {
  const el = document.createElement('pre');
  el.id = 'stats';
  document.body.append(el);
  let frames = 0, since = performance.now(), worst = 0, sim = 0, view = 0, draw = 0;
  return {
    frame(delta, simMs, viewMs, drawMs) {
      frames++; worst = Math.max(worst, delta * 1000); sim += simMs; view += viewMs; draw += drawMs;
      const now = performance.now();
      if (now - since < 500) return;
      const i = renderer.info, f = (v) => (v / frames).toFixed(2);
      el.textContent = `${Math.round(frames * 1000 / (now - since))} fps  worst ${worst.toFixed(1)} ms\nsim ${f(sim)}  sync ${f(view)}  submit ${f(draw)} ms\n${i.render.calls} calls  ${i.render.triangles} tris\ngeo ${i.memory.geometries}  tex ${i.memory.textures}  prog ${i.programs.length}`;
      frames = 0; since = now; worst = sim = view = draw = 0;
    },
  };
}
