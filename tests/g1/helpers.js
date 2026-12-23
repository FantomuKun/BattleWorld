import { createGame } from '../../src/game.js';
import { createBus } from '../../src/core/bus.js';
import { createRng } from '../../src/core/rng.js';
import { createMeta } from '../../src/progression/index.js';
import { TYPES } from '../../src/systems/enemyTypes.js';

export const DT = 1 / 60;
export const typeIndex = (id, tier) => TYPES.find((t) => t.id === id && (!tier || t.tier === tier)).index;
export const near = (a, b, eps = 1e-6) => Math.abs(a - b) <= eps * Math.max(1, Math.abs(b));

export function newGame({ seed = 1, attack = 'Projectile', charges, dash } = {}) {
  const bus = createBus(), rng = createRng(seed), meta = createMeta({ storage: null });
  if (charges) meta.startCharges = () => ({ freeze: 0, hold: 0, secondChance: 0, ...charges });
  if (dash) meta.hasDash = () => true;
  const game = createGame({ meta, bus, rng });
  game.start(attack);
  return { game, run: game.run, bus, rng, meta, sys: game._systems };
}

/** Empty field without spawns: only the enemies placed by the test. Crit is off. */
export function lab(attacks, opts = {}) {
  const g = newGame({ attack: 'Projectile', ...opts });
  g.sys.director.clearEnemies();
  g.sys.director.step = () => {};
  g.run.attacks.length = 0;
  for (const id of [].concat(attacks)) g.run.attacks.push({ id });
  Object.assign(g.run.stats, { atk: 100, dmg: 1, crit: 0, critDmg: 2, atkSpeed: 1, projectiles: 1, size: 1, def: 0, resilience: 0, maxHp: 1e6, leech: 0, moveSpeed: 1, projSpeed: 1 }, opts.stats);
  g.run.player.hp = 1e6;
  g.hits = [];
  g.bus.on('hit', (e) => g.hits.push({ i: e.enemyIndex, id: g.run.enemies.id[e.enemyIndex], x: e.x, z: e.z, amount: e.amount, crit: e.crit, t: g.run.time }));
  g.fx = [];
  g.bus.on('attackFx', (e) => g.fx.push({ ...e, t: g.run.time }));
  g.dummy = (x, z, hp = 1e15, id = 'enemy_quark') => {
    const i = g.sys.director.spawn(typeIndex(id), x, z);
    g.run.enemies.hp[i] = g.run.enemies.maxHp[i] = hp;
    return g.run.enemies.id[i];
  };
  g.idx = (id) => { for (let i = 0; i < g.run.enemies.n; i++) if (g.run.enemies.id[i] === id) return i; return -1; };
  /** Runs s seconds; pin = keep all enemies where they were placed (no knockback drift). */
  g.go = (s, { pin = true, input } = {}) => {
    const E = g.run.enemies, X = E.x.slice(), Z = E.z.slice(), n = E.n;
    if (pin) g.run.freezeT = 1e9;
    for (let k = Math.round(s / DT); k > 0; k--) {
      g.game.step(DT, input);
      if (pin && E.n === n) { E.x.set(X); E.z.set(Z); E.kx.fill(0); E.kz.fill(0); }
    }
  };
  return g;
}
