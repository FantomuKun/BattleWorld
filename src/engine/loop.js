// Fixed simulation step with render interpolation. Stops while the tab is hidden.
export const STEP = 1 / 60;

export function createLoop(update, render) {
  let last = 0, acc = 0, raf = 0, wanted = false;
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const delta = (now - last) / 1000;
    acc += Math.min(Math.max(delta, 0), 0.1);          // never more than 6 steps: no spiral of death
    last = now;
    while (acc >= STEP) { update(STEP); acc -= STEP; }
    render(acc / STEP, delta);
  }
  const resume = () => { if (!raf && wanted && !document.hidden) { last = performance.now(); acc = 0; raf = requestAnimationFrame(frame); } };
  const halt = () => { cancelAnimationFrame(raf); raf = 0; };
  const onVisibility = () => (document.hidden ? halt() : resume());
  document.addEventListener('visibilitychange', onVisibility);
  return {
    start() { wanted = true; resume(); },
    stop() { wanted = false; halt(); },
    dispose() { this.stop(); document.removeEventListener('visibilitychange', onVisibility); },
    get running() { return raf !== 0; },
  };
}
