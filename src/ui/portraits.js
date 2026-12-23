// Small pictures of all enemies from our own models, seen as in the game. Drawn once while the interface is built:
// one short-lived WebGL context renders all of them into one sheet, each cell is copied to a 2D canvas, the context is given back.
import { BufferGeometry, Mesh, NoToneMapping, OrthographicCamera, Scene, Vector4, WebGLRenderer } from 'three';
import { TILT } from '../engine/camera.js';
import { modelMaterial, withFx, shared } from '../engine/shading.js';
import { ENEMIES } from '../progression/enemyInfo.js';

const CELL = 80, COLUMNS = 10, MARGIN = 1.08, SPACE = 15;             // device pixels per picture; shown at about 26 CSS pixels

/** @param assets loaded models -> Map enemy id -> canvas. Empty when WebGL is not available; the list then shows role icons. */
export function renderPortraits(assets, list = ENEMIES) {
  const out = new Map(), rows = Math.ceil(list.length / COLUMNS), geometries = [];
  let renderer = null;
  const dark = shared.uDark.value;
  try {
    renderer = new WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true, powerPreference: 'low-power' });
    renderer.setPixelRatio(1); renderer.setSize(COLUMNS * CELL, rows * CELL, false);
    renderer.toneMapping = NoToneMapping; renderer.autoClear = false; renderer.setClearColor(0, 0); renderer.clear();
    const fx = new Vector4(0, 1, 0, 0), solid = modelMaterial({ uFx: fx }), clear = modelMaterial({ uFx: fx, opacity: 0.45 });
    const scene = new Scene(), body = new Mesh(new BufferGeometry(), solid), shell = new Mesh(body.geometry, clear), camera = new OrthographicCamera(-1, 1, 1, -1, 1, 160);
    camera.rotation.set(-TILT, 0, 0); camera.position.set(0, 60 * Math.sin(TILT), 60 * Math.cos(TILT)); camera.updateMatrixWorld(); body.renderOrder = 0; shell.renderOrder = 1; scene.add(body, shell);
    // own geometry objects: a shared one would keep this renderer alive through its dispose listener
    const own = (g) => { const c = withFx(g); geometries.push(c); return c; };
    list.forEach((e, i) => {
      const parts = assets.get(e.id), main = parts.body ?? parts.base, box = [Infinity, -Infinity, Infinity, -Infinity];
      for (const g of [main, parts.shell]) if (g) measure(g.attributes.position, box);
      const half = Math.max(box[1] - box[0], box[3] - box[2]) / 2 * MARGIN, x = (box[0] + box[1]) / 2, y = (box[2] + box[3]) / 2;
      camera.left = x - half; camera.right = x + half; camera.bottom = y - half; camera.top = y + half; camera.updateProjectionMatrix();
      body.geometry = own(main); shell.visible = !!parts.shell; if (parts.shell) shell.geometry = own(parts.shell);
      const col = i % COLUMNS, row = Math.floor(i / COLUMNS);
      renderer.setViewport(col * CELL, (rows - 1 - row) * CELL, CELL, CELL);
      shared.uDark.value = e.tier >= SPACE ? 1 : 0;      // light or dark ground as in the game, see .portrait.space
      renderer.render(scene, camera);
    });
    list.forEach((e, i) => {
      const c = document.createElement('canvas'); c.width = c.height = CELL; c.className = e.tier >= SPACE ? 'portrait space' : 'portrait'; c.setAttribute('aria-hidden', 'true');
      c.getContext('2d').drawImage(renderer.domElement, (i % COLUMNS) * CELL, Math.floor(i / COLUMNS) * CELL, CELL, CELL, 0, 0, CELL, CELL);
      out.set(e.id, c);
    });
    solid.dispose(); clear.dispose();
  } catch (error) {
    out.clear(); console.warn(`Gegnerbilder nicht verfügbar (${error.message}).`);
  } finally {
    shared.uDark.value = dark;
    for (const g of geometries) g.dispose();
    if (renderer) { const lose = renderer.getContext().getExtension('WEBGL_lose_context'); renderer.dispose(); lose?.loseContext(); }
  }
  return out;
}

// Extent on the picture plane of the tilted camera: x stays x, the picture's y mixes height and depth.
function measure(position, box) {
  const upY = Math.cos(TILT), upZ = -Math.sin(TILT);
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i) * upY + position.getZ(i) * upZ;
    if (x < box[0]) box[0] = x; if (x > box[1]) box[1] = x; if (y < box[2]) box[2] = y; if (y > box[3]) box[3] = y;
  }
}
