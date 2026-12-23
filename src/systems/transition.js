// Tier change by swapping the enemy set (tech report 11.5, GDD 6.6). World units, camera and grid never change.
// The old enemies become render-only ghosts that shrink into the player; the new set settles from 2.5 to 1.
import { GAME } from '../config/game.js';

const ease = (t) => t * t * (3 - 2 * t);

export function createTransition(ctx) {
  const { run } = ctx, E = run.enemies, G = run.ghosts, T = run.transition;
  return {
    capture() {                                              // before the old set is cleared
      G.clear();
      for (let i = 0; i < E.n; i++) {
        if (E.hp[i] <= 0) continue;
        const g = G.add();
        G.x[g] = E.x[i] - run.player.x; G.z[g] = E.z[i] - run.player.z; G.yaw[g] = E.yaw[i]; G.type[g] = E.type[i];
      }
    },
    start(fromTier, formChanged) {
      T.active = true; T.t = 0; T.k = 0; T.fromTier = fromTier; T.formChanged = formChanged;
      T.ghostScale = 1; T.newScale = 2.5;
    },
    stop() { T.active = false; T.t = GAME.transition; T.k = 1; T.newScale = 1; T.ghostScale = 0.3; G.clear(); },
    step(dt) {
      T.t = Math.min(GAME.transition, T.t + dt);
      T.k = ease(T.t / GAME.transition);
      T.ghostScale = 1 - 0.7 * T.k;                          // GDD: shrink to 30 % and dissolve
      T.newScale = 2.5 - 1.5 * T.k;
      return T.t >= GAME.transition;
    },
  };
}
