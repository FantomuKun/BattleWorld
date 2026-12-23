// The bot of tools/sim as a player inside the page, with checks of every number the game holds. For full.mjs and load.mjs.
import { createMeta } from '../../src/progression/index.js';
import { ITEMS } from '../../src/progression/data/items.js';
import { ENEMIES } from '../../src/progression/enemyInfo.js';

/** Late game: all bosses beaten, all gear, upgrades of about 25 to 30 runs and some more, so that the bot wins reliably. */
export function strongSave() {
  const meta = createMeta({ storage: null }), d = meta.data;
  for (const e of ENEMIES) if (e.role === 'boss') meta.recordBoss(e.id);
  for (const it of ITEMS) meta.addItem(it.id);
  d.matterUp = { atk: 100, hp: 98, def: 98, lck: 93 };
  d.endergyUp = { secondChance: 1, projectile: 11, reroll: 9, size: 1, moveSpeed: 1, xp: 2, matter: 1, leech: 2, resilience: 4, repeatDmg: 17, repeatLife: 15, hold: 1, repeatCritDmg: 14, freeze: 1, choice: 1 };
  d.matter = 5e8; d.endergy = 5e4;
  d.records = { runs: 30, wins: 1, bestTier: 20, bestLevel: 6e6, kills: 20000, time: 9000 };
  return d;
}

/** Puts the bot, the checks and the log into the page. drive(n) plays until something has to be clicked. */
export async function install(page) {
  await page.evaluate(async () => {
    const { createBot } = await import('/tools/sim/bot.js'), { GAME } = await import('/src/config/game.js'), edge = GAME.arenaHalf - GAME.player.radius + 1e-4;
    const t = __test, { run, stage, bus } = t, ui = document.getElementById('ui'), held = new Set();
    t.loop.stop();
    stage.renderer.setPixelRatio(0.25);                       // whole picture with fewer pixels: there is no GPU here
    const key = (type, code) => (document.activeElement ?? document.body).dispatchEvent(new KeyboardEvent(type, { code, bubbles: true, cancelable: true }));
    const tap = (code) => { key('keydown', code); key('keyup', code); };
    const bot = createBot({ run, useFreeze: () => tap('KeyQ'), useHold: () => tap('KeyE') });
    const log = window.__log = { tiers: [], bosses: [], choices: { tier: 0, chest: 0 }, pickups: {}, used: { freeze: 0, hold: 0, dash: 0 }, steps: 0, scans: 0 };
    bus.on('tierUp', (e) => log.tiers.push(e.tier)); bus.on('choiceOpen', (e) => log.choices[e.source]++);
    bus.on('bossDead', () => log.bosses.push(run.tier)); bus.on('pickup', (e) => { log.pickups[e.kind] = (log.pickups[e.kind] ?? 0) + 1; });
    for (const k of Object.keys(log.used)) bus.on(k, () => log.used[k]++);

    const bad = (what, v) => { throw new Error(`${what} = ${v} (tier ${run.tier}, ${run.time.toFixed(1)} s, step ${log.steps})`); };
    const pools = ['enemies', 'shots', 'enemyShots', 'pickups', 'ghosts'];
    let columns = null;
    function numbers() {
      for (const o of [run, run.player, run.stats, run.enrage, run.transition]) for (const k in o) if (typeof o[k] === 'number' && !Number.isFinite(o[k])) bad(k, o[k]);
      columns ??= pools.flatMap((p) => Object.keys(run[p]).filter((k) => ArrayBuffer.isView(run[p][k])).map((k) => [p, k]));
      for (const [p, k] of columns) { const a = run[p][k]; for (let i = 0; i < run[p].n; i++) if (!Number.isFinite(a[i])) bad(`${p}.${k}[${i}]`, a[i]); }
      if (run.player.hp > run.stats.maxHp * 1.000001) bad('hp above maximum', run.player.hp);
      if (Math.abs(run.player.x) > edge || Math.abs(run.player.z) > edge) bad('player outside', `${run.player.x}, ${run.player.z}`);
    }
    function picture() {
      log.scans++;
      const text = ui.textContent.match(/.{0,20}(NaN|undefined|null|Infinity|∞|\[object).{0,20}/);
      if (text) bad('text', text[0]);
      stage.scene.traverseVisible((o) => {
        for (const v of o.matrixWorld.elements) if (!Number.isFinite(v)) bad('matrix', v);
        if (o.isInstancedMesh) { const a = o.instanceMatrix.array; for (let i = 0; i < o.count * 16; i++) if (!Number.isFinite(a[i])) bad('instance matrix', a[i]); }
        for (const [name, attribute] of Object.entries(o.geometry?.attributes ?? {})) if (attribute.isInstancedBufferAttribute) for (let i = 0; i < Math.min(o.count ?? o.geometry.instanceCount, attribute.count) * attribute.itemSize; i++) if (!Number.isFinite(attribute.array[i])) bad(name, attribute.array[i]);
      });
    }
    function walk() {
      const i = bot.think(1 / 60), c = 0.38, want = { KeyD: i.x > c, KeyA: i.x < -c, KeyS: i.z > c, KeyW: i.z < -c };
      for (const code in want) if (want[code]) { held.add(code); key('keydown', code); } else if (held.delete(code)) key('keyup', code);
      if (i.dash) tap('Space');
    }
    /** A square, one key per second. */
    function stroll() {
      const code = ['KeyD', 'KeyS', 'KeyA', 'KeyW'][Math.floor(log.steps / 60) % 4];
      if (held.has(code)) return;
      for (const k of held) key('keyup', k);
      held.clear(); held.add(code); key('keydown', code);
    }
    /** quiet: no checks and no bot, both create garbage of their own (the bot 31 KiB per step with 500 enemies). */
    window.drive = async (steps, { perFrame = 8, quiet = false } = {}) => {
      for (let n = 0; n < steps;) {
        await new Promise(requestAnimationFrame);
        for (let k = 0; k < perFrame && n < steps; k++, n++) {
          if (run.phase !== 'playing' && run.phase !== 'transition') { picture(); return { phase: run.phase, card: run.phase === 'choice' ? bot.choose() : -1 }; }
          if (quiet) stroll(); else walk();
          t.advance(1 / 60); log.steps++;
          if (quiet) continue;
          numbers();
          if (log.steps % 20 === 0) picture();
        }
      }
      return { phase: run.phase, card: -1 };
    };
    /** Takes every card at once, one that does not change the load. */
    window.autoCards = () => bus.on('choiceOpen', () => { const calm = ['crit', 'critDmg', 'dmg', 'resilience', 'life', 'xp', 'moveSpeed'], k = run.choice.cards.findIndex((c) => calm.includes(c.id)); t.game.chooseCard(Math.max(0, k)); });
    window.newRun = () => { bot.reset(); held.clear(); Object.assign(log, { tiers: [], bosses: [], choices: { tier: 0, chest: 0 }, pickups: {}, used: { freeze: 0, hold: 0, dash: 0 } }); };
    window.memory = () => { gc(); const i = t.info(); return { geometries: i.geometries, textures: i.textures, programs: i.programs, listeners: bus.count(), nodes: document.getElementsByTagName('*').length, heap: performance.memory.usedJSHeapSize }; };
  });
}
