// Whole playthroughs in the browser: node tests/g1/full.mjs [--port 5181] [--only name] [--seed 1] [--shots folder]
// The bot of tools/sim plays the real game: movement, dash, frost and hold through key events, every menu and card through a
// mouse click. The clock is driven by hand (several steps per picture), but every single step runs update, sync and render.
import assert from 'node:assert/strict';
import path from 'node:path';
import { arg, open, ready, runAll } from './harness.mjs';
import { install, strongSave } from './player.mjs';
import { ENEMIES } from '../../src/progression/enemyInfo.js';
import { compact, clock } from '../../src/ui/format.js';

const shots = arg('shots', null), seed = Number(arg('seed', 1));
const shot = (page, name) => (shots ? page.screenshot({ path: path.join(shots, `full_${name}.png`) }) : null);

const guard = (page) => page.waitForFunction(() => performance.now() >= __test.ui.screens.top().ready);   // a new screen ignores taps at first
async function startRun(page, attack) {
  await page.evaluate(() => newRun());
  await page.locator(`[data-attack="${attack}"]`).click();
  const r = await page.evaluate(() => { const { run } = __test; return { phase: run.phase, tier: run.tier, time: run.time, kills: run.totalKills, hp: run.player.hp / run.stats.maxHp, x: run.player.x, form: run.player.form, attacks: run.attacks.map((a) => a.id), enemies: run.enemies.n, shots: run.shots.n + run.enemyShots.n, pickups: run.pickups.n, screens: document.querySelectorAll('[data-screen]').length }; });
  assert.deepEqual({ ...r, enemies: r.enemies > 0, pickups: 0 }, { phase: 'playing', tier: 1, time: 0, kills: 0, hp: 1, x: 0, form: 1, attacks: [attack], enemies: true, shots: 0, pickups: 0, screens: 0 }, 'a new run starts clean');
}
/** Plays the run to its end; cards are clicked. */
async function playRun(page, { name, maxMinutes = 25 }) {
  let rerolled = false, frost = false, tier = 0, path = null;
  for (;;) {
    const r = await page.evaluate(() => drive(600));
    const now = await page.evaluate(() => ({ tier: __test.run.tier, path: __test.run.path, time: __test.run.time, rerolls: __test.run.choice?.rerolls ?? 0 }));
    path = now.path ?? path;
    if (now.tier !== tier) { tier = now.tier; await shot(page, `${name}_t${String(tier).padStart(2, '0')}`); }
    if (r.phase === 'over' || r.phase === 'victory') return { phase: r.phase, path, ...now, path };
    assert.ok(now.time < maxMinutes * 60, `run does not end: tier ${now.tier} after ${maxMinutes} min`);
    if (r.phase === 'playing' && !frost && await page.evaluate(() => __test.run.charges.freeze > 0 && __test.run.freezeT <= 0)) {
      frost = true;                                             // the bot saves it for emergencies that may never come
      await page.keyboard.press('KeyQ');
      assert.ok(await page.evaluate(() => __test.run.freezeT > 0), 'Q freezes');
    }
    if (r.phase !== 'choice') continue;
    await guard(page);
    if (!rerolled && now.rerolls > 0) {
      rerolled = true;
      await page.locator('.reroll').click();
      assert.equal(await page.evaluate(() => __test.run.choice.rerolls), now.rerolls - 1);
      continue;                                                 // the bot looks at the new cards
    }
    await page.locator(`[data-card="${r.card}"]`).click();
    assert.notEqual(await page.evaluate(() => __test.run.phase), 'choice', 'the click takes the card');
  }
}
/** Compares the result screen and the save with the state before the run. */
async function checkResults(page, before, won) {
  const r = await page.evaluate(() => { const { run, meta } = __test; return { title: document.querySelector('[data-screen="results"] .title')?.textContent, rows: [...document.querySelectorAll('.results dd')].map((d) => d.textContent), run: { tier: run.tier, time: run.time, kills: run.totalKills, level: run.level, matter: run.matter, endergy: run.endergyEarned, gear: run.gearFound }, data: JSON.parse(JSON.stringify(meta.data)), stored: JSON.parse(localStorage.getItem('battleworld.save')) }; });
  assert.equal(r.title, won ? 'Sieg!' : 'Zerfallen');
  assert.deepEqual(r.rows, [String(r.run.tier), clock(r.run.time), compact(r.run.kills), compact(r.run.level), `+${compact(Math.floor(r.run.matter))}`, `+${compact(r.run.endergy)}`]);
  const near = (a, b, what) => assert.ok(Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(b)), `${what}: ${a}, expected ${b}`);
  near(r.data.matter, before.matter + r.run.matter, 'matter'); near(r.data.endergy, before.endergy + r.run.endergy, 'endergy');
  near(r.data.records.kills, before.records.kills + r.run.kills, 'kills'); near(r.data.records.time, before.records.time + r.run.time, 'time');
  assert.equal(r.data.records.runs, before.records.runs + 1); assert.equal(r.data.records.wins, before.records.wins + (won ? 1 : 0));
  assert.equal(r.data.records.bestTier, Math.max(before.records.bestTier, r.run.tier));
  for (const id of r.run.gear) assert.ok(r.data.gear.includes(id), `${id} is kept`);
  assert.deepEqual(r.stored, r.data, 'stored save');
  return r;
}
const saved = (page) => page.evaluate(() => JSON.parse(JSON.stringify(__test.meta.data)));
/** The reloaded page has the same save, and touching everything needs the same GPU objects as on the page that played for long. */
async function reload(page) {
  const before = await saved(page), used = await page.evaluate(() => { __test.touchAll(); return __test.info(); });
  await page.reload(); await ready(page);
  const r = await page.evaluate(() => ({ data: JSON.parse(JSON.stringify(__test.meta.data)), status: __test.meta.status, title: document.querySelector('[data-screen="title"]').textContent }));
  assert.equal(r.status, 'ok'); assert.deepEqual(r.data, before, 'save after reload');
  assert.ok(r.title.includes(compact(before.records.bestLevel)), 'title shows the record');
  const fresh = await page.evaluate(() => { __test.touchAll(); return __test.info(); });
  for (const k of ['geometries', 'textures', 'programs']) assert.equal(used[k], fresh[k], `${k}: ${fresh[k]} on a fresh page, ${used[k]} after playing`);
  return `after everything was drawn once: geometries ${used.geometries} = ${fresh.geometries}, textures ${used.textures} = ${fresh.textures}, programs ${used.programs} = ${fresh.programs}`;
}
const line = (name, r, log) => `${name}: ${r.phase} in tier ${r.tier}${r.path ? ` (${r.path})` : ''}, ${(r.time / 60).toFixed(1)} min, cards ${log.choices.tier}+${log.choices.chest} chest, bosses ${log.bosses.join(' ')}, dash ${log.used.dash}, frost ${log.used.freeze}, hold ${log.used.hold}, pickups ${JSON.stringify(log.pickups)}`;

await runAll({
  async 'wins over tier 20 on both paths, new run, shop, reload'() {
    const page = await open({}, { query: `?seed=${seed}`, strict: true, save: strongSave() }), lines = [], memory = [], won = new Set();
    await install(page);
    await page.getByRole('button', { name: 'Start', exact: true }).click();
    for (let n = 1; won.size < 2 || memory.length < 3; n++) {
      assert.ok(n <= 8, `both paths won after 8 runs? only ${[...won]}`);
      const before = await saved(page);
      await startRun(page, ['Orbit', 'Projectile', 'Aura'][(n - 1) % 3]);
      const r = await playRun(page, { name: `run${n}` }), log = await page.evaluate(() => __log);
      await shot(page, `run${n}_end`);
      await checkResults(page, before, r.phase === 'victory');
      assert.deepEqual(log.tiers, Array.from({ length: r.tier - 1 }, (_, i) => i + 2), 'every tier change once');
      if (r.phase === 'victory') {
        assert.equal(r.tier, 20); won.add(r.path);
        const expected = ENEMIES.filter((e) => e.role === 'boss' && (!e.path || e.path === r.path)).map((e) => e.tier).sort((a, b) => a - b);
        assert.deepEqual(log.bosses, expected, 'every boss of the path');
      }
      memory.push(await page.evaluate(() => window.memory()));
      const m = memory.at(-1);
      lines.push(`${line(`run ${n}`, r, log)}\n      geometries ${m.geometries}, textures ${m.textures}, programs ${m.programs}, nodes ${m.nodes}, heap ${(m.heap / 1e6).toFixed(1)} MB`);
      await guard(page);
      if (n === 1) {                                              // buy something between two runs, like a player
        const a = await saved(page);
        await page.locator('[data-screen="results"]').getByRole('button', { name: 'Endergy' }).click();
        await page.locator('button.price:not([disabled])').first().click();
        const b = await saved(page); assert.ok(b.endergy < a.endergy); assert.notDeepEqual(b.endergyUp, a.endergyUp);
        await page.getByRole('button', { name: 'Zurück' }).click();
      }
      if (won.size < 2 || memory.length < 3) await page.getByRole('button', { name: 'Nochmal' }).click();
    }
    const a = memory[0], z = memory.at(-1);
    assert.equal(z.listeners, a.listeners); assert.ok(z.nodes <= a.nodes + 60, `DOM nodes ${a.nodes} -> ${z.nodes}`);
    assert.ok(z.heap - a.heap < 3e6, `heap ${a.heap} -> ${z.heap}`);
    const steps = await page.evaluate(() => [__log.steps, __log.scans]);
    lines.push(await reload(page), `${steps[0]} steps, all numbers checked in each, picture and texts ${steps[1]} times`);
    await page.context().close();
    return lines.join('\n    ');
  },
  async 'first run of a new player: game over, again, reload'() {
    const page = await open({}, { query: `?seed=${seed + 1}`, strict: true }), lines = [];
    await install(page);
    await page.getByRole('button', { name: 'Start', exact: true }).click();
    for (const n of [1, 2]) {
      const before = await saved(page);
      await startRun(page, 'Projectile');
      const r = await playRun(page, { name: `new${n}` });
      assert.equal(r.phase, 'over'); await shot(page, `new${n}_end`);
      await checkResults(page, before, false);
      lines.push(line(`run ${n}`, r, await page.evaluate(() => __log)));
      await guard(page);
      if (n === 1) await page.getByRole('button', { name: 'Nochmal' }).click();
    }
    lines.push(await reload(page));
    await page.context().close();
    return lines.join('\n    ');
  },
});
