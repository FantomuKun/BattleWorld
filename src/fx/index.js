// All short-lived effects. Listens to the bus, copies what it needs, allocates nothing per frame.
import { createDamageNumbers } from './damageNumbers.js';
import { createHpBars } from './hpBars.js';
import { createParticles, SHAPE, TINT } from './particles.js';
import { createPickupsView } from './pickupsView.js';

const SHARDS = [TINT.light, TINT.mid, TINT.dark, TINT.white];
const MAX_SPARKS = 24;                                   // per frame
const RATE = 18, CRIT_RATE = 6, BURST = 5;               // damage numbers per second and at once: more than about 15 on screen is unreadable
const BOSS_RATE = 5, BOSS_BURST = 2, BOSS_SPREAD = 1.7;  // hits on the boss: all at one spot, so far fewer, spread around its rim
const QUIET = 0.35;                                      // opacity of all numbers while a boss warns or attacks
const CLEAR = 1.25;                                      // half width in m of the space kept free above and around the player
export function createFx(scene, assets, bus) {
  const numbers = createDamageNumbers(scene), bars = createHpBars(scene), particles = createParticles(scene), pickups = createPickupsView(scene, assets);
  let time = 0, stamp = -1, budget = BURST, critBudget = BURST, bossBudget = BOSS_BURST, sparks = 0, reduced = false, player = null, state = null;

  function burst(x, z, count, speed, duration, size, tints, shape = SHAPE.shard) {
    const turn = Math.random() * 6.283;                  // looks only, so not from the seeded rng
    for (let i = 0; i < count; i++) {
      const a = turn + (i / count) * 6.283, v = speed * (0.7 + Math.random() * 0.6);
      particles.spawn(x, z, Math.cos(a) * v, Math.sin(a) * v, time, duration, size * (0.7 + Math.random() * 0.6), shape, tints[i % tints.length]);
    }
  }
  const YELLOW = [TINT.yellow, TINT.pale], WHITE = [TINT.white];
  const off = [
    bus.on('hit', (e) => {
      const boss = !!state?.boss && state.boss.index === e.enemyIndex;
      if (boss ? bossBudget >= 1 : e.crit ? critBudget >= 1 : budget >= 1) {
        if (boss) bossBudget--; else if (e.crit) critBudget--; else budget--;
        const turn = Math.random() * 6.283, out = boss ? BOSS_SPREAD : 0;
        let x = e.x + (boss ? Math.cos(turn) * out : (Math.random() - 0.5) * 0.9);
        const z = e.z + (boss ? Math.sin(turn) * out : (Math.random() - 0.5) * 0.5);
        // a number starts half a metre above its place and rises by its life time: whatever would cross the player moves aside
        if (player && Math.abs(x - player.x) < CLEAR && z > player.z - 0.4 && z < player.z + 2.2) x = player.x + (x < player.x ? -1 : 1) * (CLEAR + Math.random() * 0.4);
        numbers.spawn(x, z, e.amount, time, e.crit, e.crit ? (boss ? 0.5 : 0.6) : 0.44);
      }
      if (reduced || sparks >= MAX_SPARKS || !player) return;
      sparks++;
      const dx = e.x - player.x, dz = e.z - player.z, d = Math.sqrt(dx * dx + dz * dz) || 1;       // streak along the knockback direction
      particles.spawn(e.x, e.z, dx / d * 4, dz / d * 4, time, 0.16, 0.12, SHAPE.spark, e.crit ? TINT.yellow : TINT.white);
    }),
    bus.on('kill', (e) => {
      burst(e.x, e.z, reduced ? 3 : e.isBoss ? 40 : 4 + Math.floor(Math.random() * 3), e.isBoss ? 11 : 5, e.isBoss ? 0.8 : 0.3, e.isBoss ? 0.34 : 0.16, SHARDS);
      if (e.isBoss) particles.spawn(e.x, e.z, 0, 0, time, 0.7, 5, SHAPE.ring, TINT.yellow);
    }),
    bus.on('playerHit', () => { if (player && !reduced) burst(player.x, player.z, 5, 5, 0.25, 0.1, WHITE, SHAPE.spark); }),
    bus.on('heal', (e) => { if (player && e.amount >= 1) numbers.spawn(player.x, player.z - 0.6, e.amount, time, true, 0.6, true); }),
    bus.on('levelUp', () => { if (player && !reduced) particles.spawn(player.x, player.z, 0, 0, time, 0.4, 1.5, SHAPE.ring, TINT.pale); }),
    bus.on('pickup', (e) => {
      if (e.kind === 'xp') { if (!reduced) burst(e.x, e.z, 2, 2, 0.2, 0.08, YELLOW, SHAPE.spark); return; }
      particles.spawn(e.x, e.z, 0, 0, time, 0.45, e.kind === 'orbSmall' ? 1 : 1.8, SHAPE.ring, TINT.yellow);
      burst(e.x, e.z, reduced ? 3 : 10, 5, 0.4, 0.12, YELLOW, SHAPE.spark);
    }),
    bus.on('options', (o) => { reduced = o.reduceFx; }),
    bus.on('runStart', () => { numbers.clear(); particles.clear(); }),
  ];

  return {
    numbers, bars, particles, pickups,
    /** Runs on wall time so that numbers fade during a tier change; stands still while the game is paused or a menu is open. */
    sync(run, alpha) {
      const now = performance.now() / 1000, before = time;
      if (stamp >= 0 && !run.paused && run.phase !== 'choice') time += Math.min(now - stamp, 0.05);
      budget = Math.min(BURST, budget + (time - before) * RATE * (reduced ? 0.5 : 1)); critBudget = Math.min(BURST, critBudget + (time - before) * CRIT_RATE); bossBudget = Math.min(BOSS_BURST, bossBudget + (time - before) * BOSS_RATE);
      numbers.fade(run.boss && run.boss.state !== 'chase' ? QUIET : 1, time - before);
      stamp = now; player = run.player; state = run; sparks = 0;
      numbers.sync(time); particles.sync(time); bars.sync(run, alpha); pickups.sync(run, alpha);
    },
    dispose() { off.forEach((f) => f()); numbers.dispose(); bars.dispose(); particles.dispose(); pickups.dispose(); },
  };
}
