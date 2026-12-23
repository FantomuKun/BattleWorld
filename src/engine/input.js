// WASD/arrows and space, floating joystick for mouse, touch and pen. Second finger = dash.
// read(active) returns one reused object { x, z, dash } with length <= 1. active = false clears keys and joystick,
// so that a key held while a card screen opens does not leave the player walking.
const AXIS = { KeyW: 0, ArrowUp: 0, KeyS: 1, ArrowDown: 1, KeyA: 2, ArrowLeft: 2, KeyD: 3, ArrowRight: 3 };
const typing = (e) => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName ?? '');

export function createInput(target, joyEl, knobEl, radius = 60) {
  const keys = new Set(), out = { x: 0, z: 0, dash: false };
  let id = null, ox = 0, oy = 0, jx = 0, jz = 0, dash = false;

  const release = () => { id = null; jx = jz = 0; joyEl.hidden = true; };
  const clear = () => { if (keys.size) keys.clear(); if (id !== null) release(); dash = false; };

  addEventListener('keydown', (e) => {
    if (typing(e)) return;
    const free = e.target === document.body || e.target === target;
    if (e.code === 'Space') { if (!e.repeat) dash = true; if (free) e.preventDefault(); return; }
    if (!(e.code in AXIS) || e.ctrlKey || e.metaKey || e.altKey) return;
    if (!e.repeat) keys.add(e.code);
    if (free) e.preventDefault();
  });
  addEventListener('keyup', (e) => keys.delete(e.code));
  addEventListener('blur', clear);

  target.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    if (id !== null) { dash = true; return; }
    id = e.pointerId; ox = e.clientX; oy = e.clientY; jx = jz = 0;
    target.setPointerCapture(id);
    joyEl.style.transform = `translate(${ox}px, ${oy}px)`; knobEl.style.transform = 'none'; joyEl.hidden = false;
  });
  target.addEventListener('pointermove', (e) => {
    if (e.pointerId !== id) return;
    let dx = (e.clientX - ox) / radius, dy = (e.clientY - oy) / radius;
    const len = Math.hypot(dx, dy);
    if (len > 1) { dx /= len; dy /= len; }
    if (len < 0.15) jx = jz = 0; else { jx = dx; jz = dy; }              // dead zone
    knobEl.style.transform = `translate(${dx * radius}px, ${dy * radius}px)`;
  });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) target.addEventListener(t, (e) => { if (e.pointerId === id) release(); });
  target.addEventListener('contextmenu', (e) => e.preventDefault());

  const has = (a, b) => (keys.has(a) || keys.has(b) ? 1 : 0);
  return {
    clear,
    read(active = true) {
      if (!active) { clear(); out.x = out.z = 0; out.dash = false; return out; }
      let x = has('KeyD', 'ArrowRight') - has('KeyA', 'ArrowLeft'), z = has('KeyS', 'ArrowDown') - has('KeyW', 'ArrowUp');
      if (x || z) { const n = Math.hypot(x, z); x /= n; z /= n; } else { x = jx; z = jz; }
      out.x = x; out.z = z; out.dash = dash; dash = false;
      return out;
    },
  };
}
