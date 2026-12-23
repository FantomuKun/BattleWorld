// Arrows to the nearest big orbs, painted on one small canvas. As elements they moved every few frames, and every change of a style
// leaves about 12 KB of garbage in the browser's own heap: that alone caused three out of four large garbage collections.
import { PICKUP, ORB_STATS } from '../progression/loot.js';
import { SPRITE } from './dom.js';
import { spread, TAG } from './radar.js';

// They keep to a wide ring, so that the fight around the player stays free.
const COUNT = 3, RING_M = 4.1, NEAR = 4.5;                 // arrows, ring radius and the distance below which an arrow hides (m)
const EDGE = 16, ARROW = 28, BADGE = 16, TEXT_X = 20;      // CSS pixels: border around the ring, arrow with outline, icon, start of the text
const LAG = 0.05, TURN = 2 * Math.PI;                      // seconds in which an arrow covers two thirds of the way to its place
const INK = '#0A0A0A', YELLOW = '#F7D358', CELL = 64;

/** Arrow and the icons of all orbs in one picture, taken from the icon sprite of the interface. */
async function loadIcons() {
  const sprite = new DOMParser().parseFromString(await (await fetch(SPRITE)).text(), 'image/svg+xml'), size = `width="${CELL}" height="${CELL}"`;
  const inner = (id) => [...sprite.getElementById(id).children].map((e) => new XMLSerializer().serializeToString(e)).join('');
  const arrow = `<svg ${size} viewBox="-6.4 -6.4 44.8 44.8"><g stroke="${INK}" stroke-width="3" paint-order="stroke">${inner('ui-arrow')}</g></svg>`;
  const stats = ORB_STATS.map((s, i) => `<svg x="${(i + 1) * CELL}" ${size} viewBox="0 0 32 32">${inner(`stat-${s}`)}</svg>`);
  const image = new Image();
  image.src = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${CELL * (stats.length + 1)}" height="${CELL}" color="${YELLOW}">${arrow}${stats.join('')}</svg>`)}`;
  await image.decode();
  return image;
}

const surface = () => { const canvas = document.createElement('canvas'); return { canvas, g: canvas.getContext('2d') }; };
const wrap = (a) => a - Math.round(a / TURN) * TURN;

export function createRadarView() {
  const { canvas, g } = surface(), arrowPicture = surface();
  canvas.className = 'radar';
  // at, turn: where the arrow is now; place, angle: where it belongs (radians, 0 = up, clockwise)
  const arrows = Array.from({ length: COUNT }, () => ({ on: false, ref: -1, metres: -1, at: 0, turn: 0, place: 0, angle: 0, label: surface(), width: 0 }));
  const index = new Int32Array(COUNT), far = new Float64Array(COUNT), owner = new Int32Array(COUNT), order = new Int32Array(COUNT), angle = new Float64Array(COUNT), place = new Float64Array(COUNT);
  let icons = null, scale = 0, rx = 0, up = 0, down = 0, last = 0, dirty = true;

  function paintArrow() {
    const c = arrowPicture.canvas; c.width = c.height = Math.ceil(ARROW * scale);
    if (icons) arrowPicture.g.drawImage(icons, 0, 0, CELL, CELL, 0, 0, c.width, c.height);
  }
  function paintLabel(a) {
    const { canvas: c, g: t } = a.label, text = `${a.metres}\u00a0m`, middle = TAG.h / 2;
    t.setTransform(scale, 0, 0, scale, 0, 0); t.clearRect(0, 0, c.width, c.height);
    t.fillStyle = INK; t.beginPath(); t.arc(BADGE / 2 + 1, middle, BADGE / 2, 0, TURN); t.fill();
    if (icons) t.drawImage(icons, (a.ref + 1) * CELL, 0, CELL, CELL, 2, middle - BADGE / 2 + 1, BADGE - 2, BADGE - 2);
    t.strokeText(text, TEXT_X, middle); t.fillStyle = '#FFF'; t.fillText(text, TEXT_X, middle);
    a.width = TEXT_X + t.measureText(text).width + 1.5;
  }
  function repaint() {                                       // new size, or the icons have arrived
    if (!scale) return;
    paintArrow();
    for (const a of arrows) {
      const { canvas: c, g: t } = a.label; c.width = Math.ceil((TAG.w + 8) * scale); c.height = Math.ceil(TAG.h * scale);      // clears the state as well
      t.font = '600 12px "Open Sans", "Noto Sans", sans-serif'; t.textBaseline = 'middle'; t.lineJoin = 'round'; t.lineWidth = 3; t.strokeStyle = INK;
      if (a.metres >= 0) paintLabel(a);
    }
    dirty = true;
  }
  loadIcons().then((image) => { icons = image; repaint(); }, () => {});      // without them: distances only

  /** The nearest big orbs in `index`; an orb that has an arrow keeps it until another one is 1 m nearer. */
  function nearest(p, x, z) {
    let n = 0;
    for (let i = 0; i < p.n; i++) {
      if (p.kind[i] !== PICKUP.orbBig) continue;
      const dx = p.x[i] - x, dz = p.z[i] - z, d = Math.sqrt(dx * dx + dz * dz);
      if (d < NEAR) continue;
      let key = d;
      for (let k = 0; k < COUNT; k++) if (arrows[k].on && arrows[k].ref === p.ref[i]) key = d - 1;
      if (n === COUNT && key >= far[n - 1]) continue;
      let k = n < COUNT ? n++ : n - 1;
      for (; k > 0 && far[k - 1] > key; k--) { far[k] = far[k - 1]; index[k] = index[k - 1]; }
      far[k] = key; index[k] = i;
    }
    return n;
  }

  function draw() {
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, canvas.width, canvas.height);
    const size = ARROW * scale;
    for (let o = 0; o < COUNT; o++) {
      const a = arrows[o];
      if (!a.on) continue;
      const x = Math.sin(a.at), y = -Math.cos(a.at), cx = (EDGE + rx + x * rx) * scale, cy = (EDGE + up + y * (y < 0 ? up : down)) * scale, c = Math.cos(a.turn), s = Math.sin(a.turn);
      g.setTransform(c, s, -s, c, cx, cy); g.drawImage(arrowPicture.canvas, -size / 2, -size / 2);
      g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(a.label.canvas, Math.round(cx - (x * TAG.inX + a.width / 2) * scale), Math.round(cy - (y * TAG.inY + TAG.h / 2) * scale));
    }
  }

  return {
    el: canvas, arrows,
    /** Rectangles on the page for the tests: arrow and label of every visible arrow. */
    boxes() {
      const b = canvas.getBoundingClientRect();
      return arrows.filter((a) => a.on).map((a) => {
        const x = Math.sin(a.at), y = -Math.cos(a.at), cx = b.left + EDGE + rx + x * rx, cy = b.top + EDGE + up + y * (y < 0 ? up : down), lx = cx - x * TAG.inX, ly = cy - y * TAG.inY;
        return { metres: a.metres, turn: a.turn, arrow: { left: cx - 10, right: cx + 10, top: cy - 10, bottom: cy + 10 }, label: { left: lx - a.width / 2, right: lx + a.width / 2, top: ly - TAG.h / 2, bottom: ly + TAG.h / 2 } };
      });
    },
    /** ppm: CSS pixels per metre. */
    resize(ppm, width, height) {
      // up: below the enemy list, down: above the slots; the sides make up for a flat ring on low screens
      const ring = Math.min(Math.max(RING_M * ppm, 100), Math.min(width, height) / 2 - 34);
      up = Math.min(ring, 132, height / 2 - 125); down = Math.min(ring, height / 2 - 125); rx = ring + 2 * (ring - down);
      scale = Math.min(devicePixelRatio || 1, 3);
      const w = 2 * (rx + EDGE), h = up + down + 2 * EDGE;
      canvas.width = Math.ceil(w * scale); canvas.height = Math.ceil(h * scale);
      Object.assign(canvas.style, { width: `${canvas.width / scale}px`, height: `${canvas.height / scale}px`, left: `${-rx - EDGE}px`, top: `${-up - EDGE}px` });
      repaint();
    },
    sync(run) {
      const p = run.pickups, px = run.player.x, pz = run.player.z, now = performance.now() / 1000, step = 1 - Math.exp((last - now) / LAG), n = p ? nearest(p, px, pz) : 0;
      last = now;
      for (let o = 0; o < COUNT; o++) owner[o] = -1;         // every orb keeps its arrow, new ones take what is free
      for (let k = 0; k < n; k++) for (let o = 0; o < COUNT; o++) if (owner[o] < 0 && arrows[o].on && arrows[o].ref === p.ref[index[k]]) { owner[o] = index[k]; index[k] = -1; break; }
      for (let k = 0; k < n; k++) for (let o = 0; o < COUNT && index[k] >= 0; o++) if (owner[o] < 0) { owner[o] = index[k]; index[k] = -1; }
      // The tilt of 75 degrees squeezes the vertical axis by sin(75) = 0.966 (TECH_SPEC 3.3a, 9).
      let c = 0;                                             // angle, place: one entry per visible arrow, in the order of the arrows
      for (let o = 0; o < COUNT; o++) if (owner[o] >= 0) angle[c++] = Math.atan2(p.x[owner[o]] - px, (pz - p.z[owner[o]]) * 0.966);
      spread(c, angle, order, place, rx, up);                // the arrow points in the true direction, neighbours make room for each other
      c = 0;
      for (let o = 0; o < COUNT; o++) {
        const a = arrows[o], i = owner[o];
        if (i < 0) { if (a.on) { a.on = false; dirty = true; } continue; }
        const dx = p.x[i] - px, dz = p.z[i] - pz, metres = Math.round(Math.sqrt(dx * dx + dz * dz));
        a.place = place[c]; a.angle = angle[c]; c++;
        if (metres !== a.metres || p.ref[i] !== a.ref) { a.metres = metres; a.ref = p.ref[i]; paintLabel(a); dirty = true; }
        if (!a.on) { a.on = true; a.at = a.place; a.turn = a.angle; dirty = true; continue; }
        const move = wrap(a.place - a.at), turn = wrap(a.angle - a.turn);
        if (Math.abs(move) < 5e-4 && Math.abs(turn) < 5e-4) continue;      // less than a tenth of a pixel
        a.at += move * step; a.turn += turn * step; dirty = true;
      }
      if (dirty) { dirty = false; draw(); }
    },
  };
}
