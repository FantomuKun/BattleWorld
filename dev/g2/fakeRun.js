// Stand-in for src/game.js with the same run shape and public calls. Scenes for the UI and effect pages, no fighting.
import { initRun, cards } from '../../src/progression/index.js';
import { PICKUP, ORB_STATS, spawnPickup } from '../../src/progression/loot.js';
import { computeStats } from '../../src/progression/stats.js';
import { typeIndex, tierEnemies, ENEMIES } from '../../src/progression/enemyInfo.js';
import { createRng } from '../../src/core/rng.js';
import ASSETS from '../../src/data/assets.json' with { type: 'json' };

const SIZE = new Map(ASSETS.map((a) => [a.id, a.size_m]));
const f32 = () => new Float32Array(500), f64 = () => new Float64Array(500);
export function createFakeGame({ meta, bus }) {
  const rng = createRng(7), calls = [];
  const run = {
    phase: 'idle', paused: false, time: 0, tier: 1, path: null, kills: 0, killTarget: 20, totalKills: 0, tierTime: 0, enrage: { dmg: 1, speed: 1 }, boss: null,
    player: { x: 0, z: 0, px: 0, pz: 0, dirX: 0, dirZ: 1, hp: 100, dashCd: 0, dashT: 0, invuln: 0, form: 1 }, dashReady: true, freezeT: 0, holdT: 0,
    charges: { freeze: 1, hold: 1, secondChance: 0 }, view: { halfW: 5, halfH: 11 }, choice: null, attacks: [], stats: null, runBonuses: null, pickups: null,
    enemies: { n: 0, x: f32(), z: f32(), px: f32(), pz: f32(), r: f32(), hp: f64(), maxHp: f64(), lastHit: f64(), type: new Int32Array(500) },
  };
  const E = run.enemies;
  function addEnemy(id, x, z, ratio = 1) {
    const i = E.n++, type = typeIndex(id), info = ENEMIES[type];
    E.x[i] = E.px[i] = x; E.z[i] = E.pz[i] = z; E.maxHp[i] = info.hp; E.hp[i] = info.hp * ratio; E.r[i] = SIZE.get(id) / 2; E.type[i] = type; E.lastHit[i] = -9;
    return i;
  }
  const game = {
    run, calls, rng, addEnemy,
    start(id) {
      calls.push(['start', id]); initRun(run, meta, id);
      Object.assign(run, { phase: 'playing', paused: false, time: 0, tier: 1, path: null, kills: 0, killTarget: 20, totalKills: 0, boss: null, freezeT: 0, holdT: 0, enrage: { dmg: 1, speed: 1 }, dashReady: meta.hasDash() });
      Object.assign(run.charges, meta.startCharges()); run.player.hp = run.stats.maxHp; E.n = 0;
      bus.emit('runStart', null);
    },
    pause() { calls.push(['pause']); run.paused = true; },
    resume() { calls.push(['resume']); run.paused = false; },
    openChoice(source = 'tier', list = null) { cards.open(run, meta, source, rng); if (list) run.choice.cards = list; run.phase = 'choice'; bus.emit('choiceOpen', { source }); },
    chooseCard(i) {
      const card = run.choice?.cards[i];
      if (run.phase !== 'choice' || !card) return false;
      calls.push(['chooseCard', i]); cards.apply(run, meta, card, bus); computeStats(run, meta); run.choice = null; run.phase = 'playing';
      bus.emit('choiceClosed', { source: 'tier' });
      return true;
    },
    reroll() { calls.push(['reroll']); const ok = cards.reroll(run, meta, rng); if (ok) bus.emit('choiceOpen', { source: run.choice.source }); return ok; },
    useFreeze() { calls.push(['freeze']); if (run.charges.freeze > 0) { run.charges.freeze--; run.freezeT = 5; bus.emit('freeze', null); } },
    useHold() { calls.push(['hold']); if (run.charges.hold > 0) { run.charges.hold--; run.holdT = 20; bus.emit('hold', null); } },
    requestDash() { calls.push(['dash']); run.player.dashCd = 3; bus.emit('dash', null); },
    upgradeBought() { calls.push(['upgradeBought']); },
    gearChanged() { calls.push(['gearChanged']); },
    abandon() { calls.push(['abandon']); game.finish('over'); },
    finish(phase) { run.phase = phase; run.paused = false; meta.commitRun(run); bus.emit(phase === 'victory' ? 'victory' : 'gameOver', null); },
    setView(w, h) { run.view.halfW = w; run.view.halfH = h; },

    /** A run in the middle of `tier`; big = numbers and names at their longest. */
    scene({ tier = 6, path = null, boss = false, big = false, attacks = null } = {}) {
      game.start('Projectile');
      Object.assign(run, { tier, path, killTarget: 50, kills: 8.25, totalKills: big ? 128450 : 231, time: big ? 5025 : 221, dashReady: true, level: big ? 1296000 : 1296, xp: 3, xpNext: 10, matter: big ? 16.8e9 : 5.2e6, endergyEarned: big ? 1599 : 57 });
      run.player.dashCd = 1.3; run.charges.freeze = run.charges.hold = 1;
      run.attacks = (attacks ?? (big ? ['Impact Salvo', 'Stasis Field', 'Armed Nef', 'Barrage Fire', 'Irradiation', 'Cardinal'] : ['Rapid Fire', 'Clone', 'Orbit'])).map((id) => ({ id }));
      for (const s of big ? ORB_STATS : ['xp', 'crit', 'size']) run.runBonuses.bigOrbs.add(s);
      if (big) { run.gearFound = ['heart_command_corvette', 'matrix_stealth_bomber', 'element_aircraft_carrier']; run.enrage = { dmg: 12.6, speed: 4 }; }
      computeStats(run, meta); run.player.hp = run.stats.maxHp * 0.82;
      const foes = tierEnemies(tier, path), normal = foes.filter((e) => e.role !== 'boss');
      for (let i = 0; i < 40; i++) { const a = i * 2.4, r = 2.2 + i * 0.2, k = addEnemy(normal[i % normal.length].id, Math.sin(a) * r, Math.cos(a) * r, 0.2 + (i % 7) / 9); if (i % 3) E.lastHit[k] = run.time; }
      const b = foes.find((e) => e.role === 'boss');
      if (boss && b) { const index = addEnemy(b.id, 3, -5, 0.74); run.boss = { typeId: typeIndex(b.id), hp: E.hp[index], maxHp: E.maxHp[index], index, x: 3, z: -5, enraged: false }; }
      const at = [['xpSmall', 1.5, 2], ['xpMedium', -1.6, 2.4], ['xpLarge', 2.3, 1.2], ['heal', -2.6, 1], ['magnet', -2.4, -2], ['chest', 2.6, 3.4], ['orbSmall', 0, 3], ['orbBig', -1.2, -3], ['orbBig', 14, -9], ['orbBig', -22, 15], ['orbBig', 5, 31]];
      at.forEach(([kind, x, z], i) => { if (PICKUP[kind] === undefined) throw new Error(`no pickup ${kind}`); spawnPickup(run, PICKUP[kind], x, z, 1, i % ORB_STATS.length); });
      return game;
    },
  };
  return game;
}
