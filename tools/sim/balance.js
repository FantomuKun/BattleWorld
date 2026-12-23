// Headless balance simulation (G1-11): one profile = many runs in a row with persistent upgrades.
//   npm run balance -- --profiles 6 --runs 35 --price 0.1 [--hp 14:1.5,20:3] [--boss 8:1,20:3] [--dmg 14:1.2,20:2] [--verbose]
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { createGame } from '../../src/game.js';
import { createBus } from '../../src/core/bus.js';
import { createRng } from '../../src/core/rng.js';
import { createMeta } from '../../src/progression/index.js';
import { PROGRESSION } from '../../src/config/progression.js';
import { GAME } from '../../src/config/game.js';
import { TYPES } from '../../src/systems/enemyTypes.js';
import { createBot, shop } from './bot.js';

export function simulate({ seed, runs = 35, maxMinutes = 40, reaction, stopAtWin = true, onRun } = {}) {
  const bus = createBus(), rng = createRng(seed), meta = createMeta({ storage: null });
  const game = createGame({ meta, bus, rng }), bot = createBot(game, { reaction }), run = game.run;
  const out = { runs: [], firstBoss: {}, win: 0 };
  let n = 0;
  bus.on('bossDead', (e) => { out.firstBoss[TYPES[e.typeId].tier] ??= n; });
  for (n = 1; n <= runs; n++) {
    const starts = meta.startAttacks(), pref = ['Ray', 'Ring', 'Fleet', 'Orbit', 'Rapid Fire', 'Projectile'].filter((a) => starts.includes(a));
    game.start(n % 3 ? pref[0] : starts[rng.int(starts.length)]);
    bot.reset();
    while (run.phase !== 'over' && run.phase !== 'victory' && run.time < maxMinutes * 60) {
      if (run.phase === 'choice') game.chooseCard(bot.choose());
      else game.step(GAME.step, bot.think(GAME.step));
    }
    if (run.phase !== 'over' && run.phase !== 'victory') game.abandon();
    const r = { n, tier: run.tier, time: run.time, level: run.level, kills: run.totalKills, endergy: run.endergyEarned, matter: run.matter, win: run.phase === 'victory' };
    out.runs.push(r);
    onRun?.(r, meta, run);
    shop(meta);
    if (r.win) { out.win = n; if (stopAtWin) break; }
  }
  out.meta = meta;
  return out;
}

const median = (a) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.floor((s.length - 1) / 2)] : NaN; };

/** "14:1.5,20:3" -> factor per tier, linear in between, 1 before the first entry, constant after the last. */
export function curve(text) {
  const points = text.split(',').map((p) => p.split(':').map(Number)), out = [];
  for (let t = 0; t <= 20; t++) {
    let k = 0;
    while (k < points.length && points[k][0] <= t) k++;
    const a = points[k - 1], b = points[k];
    out.push(!a ? 1 : !b ? a[1] : a[1] + (b[1] - a[1]) * (t - a[0]) / (b[0] - a[0]));
  }
  return out;
}

const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i < 0 ? d : process.argv[i + 1]; };
/** Overrides from the command line, in memory only. */
function override() {
  PROGRESSION.endergyPriceMul = Number(arg('price', PROGRESSION.endergyPriceMul));
  const hp = arg('hp', ''), boss = arg('boss', ''), dmg = arg('dmg', '');
  if (hp) GAME.tiers.hpMul = curve(hp);
  if (boss) GAME.tiers.bossHpMul = curve(boss);
  if (dmg) GAME.tiers.dmgMul = curve(dmg);
}

async function main() {
  const profiles = Number(arg('profiles', 6)), runs = Number(arg('runs', 40)), verbose = process.argv.includes('--verbose'), t0 = Date.now();
  override();
  const all = new Array(profiles);
  let next = 0;
  const one = (s) => new Promise((resolve, reject) => {                               // one thread per profile
    const w = new Worker(new URL(import.meta.url), { workerData: { seed: (s + 1) * 7919, runs }, argv: process.argv.slice(2) });
    w.on('message', resolve); w.on('error', reject);
  });
  const lane = async () => { while (next < profiles) { const s = next++; all[s] = await one(s); } };
  await Promise.all(Array.from({ length: Math.min(profiles, availableParallelism()) }, lane));
  if (verbose) all.forEach((p, s) => p.runs.forEach((r) => console.log(`  profile ${s + 1} run ${String(r.n).padStart(2)}  tier ${String(r.tier).padStart(2)}${r.win ? ' WIN' : ''}  ${(r.time / 60).toFixed(1)} min  Lv ${r.level}  kills ${r.kills}  endergy ${Math.round(r.endergy)}`)));
  const col = (n) => all.map((p) => p.runs[n - 1]).filter(Boolean);
  console.log(`profiles ${profiles}, up to ${runs} runs each, endergyPriceMul ${PROGRESSION.endergyPriceMul}, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  console.log('run         tiers (sorted)                median   median minutes');
  for (const n of [1, 2, 3, 5, 8, 10, 12, 14, 16, 18, 20, 22, 25, 30, 35, 40]) if (n <= runs && col(n).length) console.log(`${String(n).padStart(3)} (${col(n).length})     ${col(n).map((r) => r.tier).sort((a, b) => a - b).join(' ').padEnd(30)}  ${String(median(col(n).map((r) => r.tier))).padStart(2)}       ${(median(col(n).map((r) => r.time)) / 60).toFixed(1)}`);
  const pad = (t) => all.map((p) => p.firstBoss[t] ?? Infinity);
  for (const t of [2, 6, 8, 11, 14, 16, 18, 19, 20]) console.log(`first win against boss of tier ${String(t).padStart(2)}: runs ${pad(t).map((v) => (v === Infinity ? '-' : v)).join(', ')}  median ${median(pad(t))}`);
  const deaths = new Array(21).fill(0);
  for (const p of all) for (const r of p.runs) if (!r.win) deaths[r.tier]++;
  console.log(`runs that ended in tier: ${deaths.map((d, t) => (t ? `${t}:${d}` : '')).join(' ')}`);
  const times = all.flatMap((p) => p.runs.map((r) => r.time / 60)), wins = pad(20);
  console.log('\nTarget (GDD 5.3)                     Result');
  console.log(`first run ends in tier 3-5            ${col(1).map((r) => r.tier).join(', ')}`);
  console.log(`tier 8 boss after 5-8 runs            median ${median(pad(8))}, from ${Math.min(...pad(8))} to ${Math.max(...pad(8))}`);
  console.log(`tier 20 after 20-30 runs              median ${median(wins)}, from ${Math.min(...wins)} to ${Math.max(...wins)}`);
  console.log(`a run takes 5-20 min                  median ${median(times).toFixed(1)}, shortest ${Math.min(...times).toFixed(1)}, longest ${Math.max(...times).toFixed(1)}, within range ${Math.round(100 * times.filter((t) => t >= 5 && t <= 20).length / times.length)} %`);
}
if (!isMainThread) {
  override();
  const { runs, firstBoss, win } = simulate(workerData);
  parentPort.postMessage({ runs, firstBoss, win });
} else if (process.argv[1]?.endsWith('balance.js')) main();
