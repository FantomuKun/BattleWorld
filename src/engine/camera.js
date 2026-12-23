// Orthographic camera, 75 degrees tilt, no yaw, player always in the middle of the screen (GDD 6.3).
import { OrthographicCamera } from 'three';

export const TILT = 75 * Math.PI / 180;
export const SIN_TILT = Math.sin(TILT);
const DIST = 60, PORTRAIT_WIDTH = 10, LANDSCAPE_HEIGHT = 17;

/** CSS pixels per metre along the screen x axis; live binding, updated on resize. Ground z: multiply by SIN_TILT. */
export let pixelsPerMetre = 1;

export function createCamera() {
  const camera = new OrthographicCamera(-1, 1, 1, -1, 1, 160);
  camera.rotation.set(-TILT, 0, 0);
  const view = { halfW: 5, halfH: 5 };                 // visible half size of the GROUND in metres
  return {
    camera,
    view,
    resize(w, h) {
      const aspect = w / h, halfW = aspect < 1 ? PORTRAIT_WIDTH / 2 : LANDSCAPE_HEIGHT / 2 * aspect, halfH = halfW / aspect;
      camera.left = -halfW; camera.right = halfW; camera.top = halfH; camera.bottom = -halfH;
      camera.updateProjectionMatrix();
      view.halfW = halfW; view.halfH = halfH / SIN_TILT;
      pixelsPerMetre = w / (2 * halfW);
    },
    follow(x, z) {
      camera.position.set(x, DIST * SIN_TILT, z + DIST * Math.cos(TILT));
      camera.updateMatrixWorld();
    },
  };
}
