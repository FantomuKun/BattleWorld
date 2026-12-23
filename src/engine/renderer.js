// WebGL renderer, scene, resize and quality levels.
import { WebGLRenderer, Scene, NoToneMapping } from 'three';
import { createCamera } from './camera.js';

const CAP = { low: 1, medium: 1.25, high: 1.5 };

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
    render() { renderer.render(scene, cam.camera); },
    dispose() { observer.disconnect(); renderer.dispose(); },
  };
}
