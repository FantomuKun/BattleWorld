// Places the arrows to the big orbs on a ring around the player so that no two labels cover each other. No DOM, no allocation per call.
const STEP = Math.PI / 90, PASSES = 300;                     // 2 degrees per push
export const TAG = { w: 54, h: 20, inX: 34, inY: 22 };     // room for icon and distance in CSS pixels; the label sits this far inside the ring

/** true when labels at the two angles (0 = up, clockwise) cover each other. rx, ry: ring of the arrows. */
export function covers(a, b, rx, ry) {
  const x = rx - TAG.inX, y = ry - TAG.inY;
  return Math.abs(Math.sin(a) - Math.sin(b)) * x < TAG.w && Math.abs(Math.cos(a) - Math.cos(b)) * y < TAG.h;
}

/**
 * Moves the places apart, keeping the order around the ring. An arrow alone in its direction stays where it is.
 * @param n number of arrows; angle: true directions in radians; order: work space for n indices; out: places in radians
 */
export function spread(n, angle, order, out, rx, ry) {
  for (let i = 0; i < n; i++) {                              // insertion sort: at most nine entries
    let j = i;
    for (; j > 0 && angle[order[j - 1]] > angle[i]; j--) order[j] = order[j - 1];
    order[j] = i; out[i] = angle[i];
  }
  for (let pass = 0, moved = n > 1; moved && pass < PASSES; pass++) {
    moved = false;
    for (let k = 0; k < n; k++) {
      const a = order[k], b = order[(k + 1) % n], gap = out[b] - out[a] + (k === n - 1 ? 2 * Math.PI : 0);
      if (gap >= Math.PI || (gap >= 0 && !covers(out[a], out[b], rx, ry))) continue;
      out[a] -= STEP / 2; out[b] += STEP / 2; moved = true;
    }
  }
}
