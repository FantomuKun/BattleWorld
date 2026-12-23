// WebGL renderer, scene, resize and quality levels.
import { WebGLRenderer, Scene, NoToneMapping } from 'three';
import { createCamera } from './camera.js';

const CAP = { low: 1, medium: 1.25, high: 1.5 };

// Same result as Array.prototype.sort (stable), but without its temporary arrays: three.js sorts its lists in every frame.
function insertionSort(before) {
  for (let i = 1; i < this.length; i++) {
    const item = this[i];
    let j = i;
    while (j > 0 && before(item, this[j - 1]) < 0) { this[j] = this[j - 1]; j--; }
    this[j] = item;
  }
  return this;
}

export function createStage(canvas, { onResize, onLost, onRestored } = {}) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = NoToneMapping;
  const scene = new Scene(), cam = createCamera();
  scene.matrixAutoUpdate = false;
  let quality = 'high';

  function resize() {
    const w = Math.max(1, canvas.clientWidth), h = Math.max(1, canvas.clientHeight);
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, CAP[quality]));
    renderer.setSize(w, h, false);                     // the CSS size stays in the stylesheet
    cam.resize(w, h);
    onResize?.(cam.view);
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); onLost?.(); });
  canvas.addEventListener('webglcontextrestored', () => onRestored?.());
  return {
    renderer, scene, cam, resize,
    setQuality(q) { if (q in CAP && q !== quality) { quality = q; resize(); } },
    render() {
      const list = renderer.renderLists.get(scene, 0);      // a new one after a lost context
      if (list.opaque.sort !== insertionSort) list.opaque.sort = list.transparent.sort = insertionSort;
      renderer.render(scene, cam.camera);
    },
    /** Draws everything once, hidden things too, so that no shader is linked and no texture sent in the middle of a fight. */
    warmUp() {
      const hidden = [];
      scene.traverse((o) => { if (!o.visible) { hidden.push(o); o.visible = true; } });
      this.render();
      for (const o of hidden) o.visible = false;
    },
    dispose() { observer.disconnect(); renderer.dispose(); },
  };
}
