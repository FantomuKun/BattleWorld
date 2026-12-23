// Game core: run state, phases, fixed step. Runs in Node; no three.js, no DOM (docs/TECH_SPEC.md section 3).
import { GAME } from './config/game.js';
import { createPool } from './core/pools.js';
import { SpatialGrid } from './core/spatialGrid.js';
import { createCombat } from './systems/combat.js';
import { createHorde } from './systems/horde.js';
import { createDirector } from './systems/director.js';
import { createAttacks } from './systems/attacks/index.js';
import { createBosses } from './systems/bosses.js';
import { createTransition } from './systems/transition.js';
import { formOf } from './systems/enemyTypes.js';
import * as progression from './progression/index.js';

const NO_INPUT = { x: 0, z: 0, dash: false };

/** Empty run state with all pools. Created once per game and reused by every run. */
export function createRunState() {
  return {
    phase: 'idle',                  // 'idle'|'playing'|'choice'|'transition'|'over'|'victory'
    paused: false, time: 0, tier: 1, path: null,
    kills: 0, killTarget: 0,        // tier bar (previous tier counts 0.25)
    totalKills: 0,                  // kill counter for the HUD
    tierTime: 0, tierDone: false, enrage: { dmg: 1, speed: 1 }, boss: null,
    player: { x: 0, z: 0, px: 0, pz: 0, dirX: 0, dirZ: 1, hp: 0, dashCd: 0, dashT: 0, invuln: 0, form: 1 },
    dashReady: false, freezeT: 0, holdT: 0,
    level: 1, xp: 0, xpNext: 2, matter: 0, endergyEarned: 0,
    stats: null, statsDirty: false, attacks: [], runBonuses: null, pickups: null, choice: null,
    charges: { freeze: 0, hold: 0, secondChance: 0 },
    view: { halfW: 5, halfH: 11 },
    enemies: createPool(GAME.maxEnemies, {
      x: 'f32', z: 'f32', px: 'f32', pz: 'f32', hp: 'f64', maxHp: 'f64', dmg: 'f64', type: 'i32', level: 'i32',
      flash: 'f32', lastHit: 'f64', id: 'i32', slot: 'i32', r: 'f32', yaw: 'f32', kx: 'f32', kz: 'f32', hitCd: 'f32', phase: 'f32', slowT: 'f32',
    }),
    ghosts: createPool(GAME.maxEnemies, { x: 'f32', z: 'f32', yaw: 'f32', type: 'i32' }),     // relative to the player
    shots: createPool(GAME.maxShots, {
      x: 'f32', z: 'f32', px: 'f32', pz: 'f32', vx: 'f32', vz: 'f32', r: 'f32', life: 'f32', age: 'f32', pct: 'f64', kind: 'i32', atk: 'i32',
      hits: 'i32', bounces: 'i32', kb: 'f32', blast: 'f32', fireT: 'f32', range: 'f32', h0: 'i32', h1: 'i32', h2: 'i32',
    }),
    enemyShots: createPool(GAME.maxEnemyShots, { x: 'f32', z: 'f32', px: 'f32', pz: 'f32', vx: 'f32', vz: 'f32', r: 'f32', life: 'f32', dmg: 'f64' }),
    transition: { active: false, t: 0, k: 1, fromTier: 1, formChanged: false, ghostScale: 1, newScale: 1 },
    attackStates: null,             // see systems/attacks/index.js, for the views
  };
}

export function createGame({ meta, bus, rng, deps = progression }) {
  const run = createRunState();
  const ctx = { run, bus, rng, grid: new SpatialGrid(GAME.maxEnemies, GAME.horde.cell) };
  const combat = ctx.combat = createCombat(ctx);
  const director = ctx.director = createDirector(ctx);
  const horde = createHorde(ctx);
  const attacks = createAttacks(ctx);
  const bosses = ctx.bosses = createBosses(ctx);
  const transition = createTransition(ctx);
  run.attackStates = attacks.states;

  const D = GAME.player.dash;
  const tierEv = { tier: 1, formChanged: false }, choiceEv = { source: 'tier' };
  let dashQueued = false, pendingChests = 0, knownMaxHp = 0;
  // Bonuses behind the current stats, and the state the changes in the menu are counted from (see changedInMenu).
  const known = { bonus: {}, matrix: null }, from = { hp: 0, max: 0, bonus: {}, matrix: null, now: -1 }, probe = { level: 1, runBonuses: null, stats: {} };

  ctx.onKill = (i, isBoss) => {
    deps.xp.addKill(run, meta, run.enemies.type[i], isBoss, bus);
    deps.loot.onKill(run, isBoss ? -1 : i, rng);
    director.onKill(i, isBoss);
    if (isBoss) { run.tierDone = true; run.dashReady = true; }
  };
  bus.on('pickup', (e) => {
    if (e.kind === 'heal') combat.heal(e.value);
    else if (e.kind === 'chest') pendingChests++;
  });

  const inRun = () => run.phase !== 'idle' && run.phase !== 'over' && run.phase !== 'victory';

  function computeStats() {
    deps.computeStats(run, meta); run.statsDirty = false;
    remember();
  }
  function remember() { Object.assign(known.bonus, meta.bonus); known.matrix = meta.matrix; }

  /**
   * Gear or a purchase changed in the menu during a run. Gear keeps the share of health, a purchase fills the health it adds.
   * Everything is counted with the gear worn at the beginning, so the order does not matter and taking gear off and on never
   * heals: not by rounding, and not by buying while the maximum is small.
   */
  function changedInMenu(purchase) {
    if (!inRun()) return;
    const p = run.player;
    if (p.hp !== from.now) {                                   // first change since the health moved
      from.hp = p.hp; from.max = knownMaxHp; from.matrix = known.matrix;
      Object.assign(from.bonus, known.bonus);
    }
    if (purchase) {
      for (const k in meta.bonus) from.bonus[k] += meta.bonus[k] - known.bonus[k];
      probe.level = run.level; probe.runBonuses = run.runBonuses;
      const max = deps.computeStats(probe, from).maxHp;
      from.hp += max - from.max; from.max = max;
    }
    computeStats();
    const max = knownMaxHp = run.stats.maxHp;
    p.hp = from.now = max === from.max ? from.hp : Math.min(max, from.hp / from.max * max);
  }

  /** Recomputes dirty stats. Any growth of max health (level, card, gear) also fills the health bar by the same amount. */
  function refreshStats() {
    if (run.statsDirty) computeStats();
    const max = run.stats.maxHp;                              // progression may have recomputed on its own after a kill
    if (max > knownMaxHp && run.player.hp > 0) run.player.hp += max - knownMaxHp;
    if (max !== knownMaxHp) remember();
    knownMaxHp = max;
    if (run.player.hp > max) run.player.hp = max;
  }

  function openChoice(source) {
    deps.cards.open(run, meta, source, rng);
    if (!run.choice || run.choice.cards.length === 0) { run.choice = null; return false; }
    run.phase = 'choice';
    choiceEv.source = source;
    bus.emit('choiceOpen', choiceEv);
    return true;
  }

  function finish(phase) {
    run.phase = phase;
    run.choice = null;
    meta.commitRun(run);
    meta.save();
    bus.emit(phase === 'victory' ? 'victory' : 'gameOver', null);
  }

  function nextTier() {
    const from = run.tier, p = run.player, form = formOf(from + 1);
    tierEv.tier = from + 1; tierEv.formChanged = form !== p.form;
    transition.capture();
    p.form = form;
    run.tierDone = false;
    director.startTier(from + 1, true);
    run.shots.clear(); run.enemyShots.clear(); attacks.reset();
    run.freezeT = run.holdT = 0;                              // frost and hold belong to the tier they were used in
    transition.start(from, tierEv.formChanged);
    run.phase = 'transition';
    bus.emit('tierUp', tierEv);
  }

  function endOfStep() {
    // Player and last boss fall in the same step: that is a win. In every other tier death counts (GDD 5.3).
    if (run.tierDone && run.tier >= GAME.lastTier) { finish('victory'); return; }
    if (run.player.hp <= 0) { finish('over'); return; }
    if (run.tierDone) {
      if (!openChoice('tier')) nextTier();
      return;
    }
    if (pendingChests > 0) { pendingChests--; openChoice('chest'); }
  }

  function movePlayer(dt, input) {
    const p = run.player, half = GAME.arenaHalf - GAME.player.radius;
    p.px = p.x; p.pz = p.z;
    if (p.invuln > 0) p.invuln = Math.max(0, p.invuln - dt);
    if (p.dashCd > 0) p.dashCd = Math.max(0, p.dashCd - dt);
    const len = Math.sqrt(input.x * input.x + input.z * input.z), k = len > 1 ? 1 / len : 1;
    if (len > 0.01) { p.dirX = input.x / len; p.dirZ = input.z / len; }
    if ((dashQueued || input.dash) && run.dashReady && p.dashCd <= 0 && p.dashT <= 0) {
      p.dashT = D.time; p.dashCd = D.cooldown; p.invuln = Math.max(p.invuln, D.invuln);
      bus.emit('dash', null);
    }
    dashQueued = false;
    if (p.dashT > 0) {
      const m = Math.min(dt, p.dashT) * D.dist / D.time;
      p.x += p.dirX * m; p.z += p.dirZ * m;
      p.dashT = Math.max(0, p.dashT - dt);
    } else {
      const m = GAME.player.speed * run.stats.moveSpeed * dt * k;
      p.x += input.x * m; p.z += input.z * m;
    }
    p.x = Math.max(-half, Math.min(half, p.x)); p.z = Math.max(-half, Math.min(half, p.z));
  }

  const game = {
    run,

    /** Starts a fresh run; every pool is reused. */
    start(attackId = 'Projectile') {
      const p = run.player;
      Object.assign(p, { x: 0, z: 0, px: 0, pz: 0, dirX: 0, dirZ: 1, hp: 0, dashCd: 0, dashT: 0, invuln: 0, form: 1 });
      run.paused = false; run.time = 0; run.path = null; run.totalKills = 0; run.tierDone = false; run.boss = null;
      run.freezeT = run.holdT = 0; run.choice = null; run.attacks.length = 0;
      pendingChests = 0; dashQueued = false;
      run.shots.clear(); run.enemyShots.clear();
      transition.stop(); combat.reset(); horde.reset(); attacks.reset(); director.resetIds();
      Object.assign(run.charges, meta.startCharges());
      run.dashReady = !!meta.hasDash();
      deps.initRun(run, meta, attackId);                      // fills stats, level, pickups, cards
      computeStats();
      p.hp = knownMaxHp = run.stats.maxHp; from.now = -1;
      director.startTier(1, false);
      run.phase = 'playing';
      bus.emit('runStart', null);
    },

    /** One fixed step. input = { x, z, dash } with |x, z| <= 1. */
    step(dt, input = NO_INPUT) {
      if (run.paused) return;
      if (run.phase === 'transition') {                       // no fighting, but the player can walk
        movePlayer(dt, input);
        for (let i = 0; i < run.enemies.n; i++) { run.enemies.px[i] = run.enemies.x[i]; run.enemies.pz[i] = run.enemies.z[i]; }
        if (transition.step(dt)) { transition.stop(); run.phase = 'playing'; }
        return;
      }
      if (run.phase !== 'playing') return;
      run.time += dt;
      movePlayer(dt, input);
      director.step(dt);
      horde.step(dt);
      attacks.step(dt);
      bosses.step(dt);
      combat.sweep();
      combat.stepLeech(dt);
      deps.loot.step(run, dt, bus, rng);
      refreshStats();
      endOfStep();
    },

    pause() { run.paused = true; },
    resume() { run.paused = false; },

    chooseCard(index) {
      if (run.phase !== 'choice' || !run.choice) return false;
      const card = run.choice.cards[index], source = run.choice.source;
      if (!card) return false;
      deps.cards.apply(run, meta, card, bus);
      run.choice = null;
      run.statsDirty = true;
      refreshStats();
      choiceEv.source = source;
      run.phase = 'playing';
      bus.emit('choiceClosed', choiceEv);
      if (source === 'tier') nextTier();
      return true;
    },
    reroll() {
      if (run.phase !== 'choice' || !run.choice) return false;
      const ok = deps.cards.reroll(run, meta, rng);
      if (ok) { choiceEv.source = run.choice.source; bus.emit('choiceOpen', choiceEv); }
      return ok;
    },
    useFreeze() {
      if (run.phase !== 'playing' || run.paused || run.charges.freeze <= 0 || run.freezeT > 0) return false;
      run.charges.freeze--; run.freezeT = GAME.freeze;
      bus.emit('freeze', null);
      return true;
    },
    useHold() {
      if (run.phase !== 'playing' || run.paused || run.charges.hold <= 0 || run.holdT > 0) return false;
      run.charges.hold--; run.holdT = GAME.hold;
      bus.emit('hold', null);
      return true;
    },
    requestDash() { dashQueued = true; },
    /** Call after every purchase during a run: the health it adds is filled. */
    upgradeBought() { changedInMenu(true); },
    /** Call after every change of gear in the menu during a run: the share of health stays the same, in both directions. */
    gearChanged() { changedInMenu(false); },
    abandon() {
      if (!inRun()) return;
      run.paused = false;
      finish('over');
    },
    /** Visible half size of the ground in metres (spawn edge, clone reflection). */
    setView(halfW, halfH) { run.view.halfW = halfW; run.view.halfH = halfH; },

    _ctx: ctx, _systems: { combat, director, horde, attacks, bosses, transition },      // tests, benches
  };
  return game;
}
