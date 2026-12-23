// Long and heavy: node tests/g1/load.mjs [--port 5181] [--only name] [--minutes 10]
// 1. Pauses of the garbage collector in 60 s of game time, on a cold page and after that. 2. Ten minutes in tier 20.
import assert from 'node:assert/strict';
import { arg, open, runAll, SCENES, setScene, measure, benchLine } from './harness.mjs';
import { install, strongSave } from './player.mjs';

const PICTURE = 1000 / 60, LOST = 4;                          // at most 4 lost pictures of 3600 [proposal for TECH_SPEC 7]
const minutes = Number(arg('minutes', 10));

/** Garbage collections while `work` runs, from the trace of the browser: only what stops the main thread, not what other threads do meanwhile. Times in ms. */
async function collections(cdp, work) {
  const events = [], add = (e) => events.push(...e.value);
  cdp.on('Tracing.dataCollected', add);
  await cdp.send('Tracing.start', { transferMode: 'ReportEvents', traceConfig: { includedCategories: ['v8', 'devtools.timeline', '__metadata'] } });
  await work();
  const done = new Promise((r) => { cdp.once('Tracing.tracingComplete', r); });
  await cdp.send('Tracing.end'); await done;
  cdp.off('Tracing.dataCollected', add);
  const main = new Set(events.filter((e) => e.name === 'thread_name' && e.args.name === 'CrRendererMain').map((e) => `${e.pid}/${e.tid}`));
  const frames = events.filter((e) => e.name === 'FireAnimationFrame' && main.has(`${e.pid}/${e.tid}`)).sort((a, b) => a.ts - b.ts);
  assert.ok(frames.length > 1000, `the trace shows the main thread: ${frames.length} frames`);
  const gc = { MinorGC: [], MajorGC: [], 'V8.GC_MC_INCREMENTAL': [] }, perPicture = new Float64Array(frames.length);
  let k = -1;
  for (const e of events.filter((e) => e.ph === 'X' && gc[e.name] && e.pid === frames[0].pid && e.tid === frames[0].tid).sort((a, b) => a.ts - b.ts)) {
    while (k + 1 < frames.length && frames[k + 1].ts <= e.ts) k++;
    gc[e.name].push(e.dur / 1000);
    if (k >= 0) perPicture[k] += e.dur / 1000;                 // pauses between two pictures add up
  }
  return { minor: gc.MinorGC, major: gc.MajorGC, perPicture };
}
const top = (list) => list.reduce((a, b) => Math.max(a, b), 0);

await runAll({
  /**
   * A picture is lost when the work for it and the pauses in it take longer than 16.7 ms. The work comes from the same scene:
   * sim + sync + submit without the waiting for the software renderer, which stands in for the GPU here.
   */
  async 'pauses: garbage collection in 60 s of play and the pictures it costs, CPU slowed down 4 times'() {
    const lines = [], over = [];
    for (const name of ['real start', ...Object.keys(SCENES)]) {
      const page = await open(name === 'real start' ? {} : { viewport: { width: 720, height: 450 } }), cdp = await page.context().newCDPSession(page), parts = {};
      await install(page);
      await page.evaluate(() => { autoCards(); });
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
      for (const part of ['first 60 s', 'next 60 s']) {
        parts[part] = await collections(cdp, async () => {
          if (part === 'first 60 s') {
            if (name === 'real start') await page.evaluate(() => { __test.god = true; __test.start('Orbit'); }); else await page.evaluate(setScene, SCENES[name]);
          }
          const r = await page.evaluate(() => drive(3600, { perFrame: 1, quiet: true })); assert.equal(r.phase, 'playing');
        });
      }
      const b = await measure(page, cdp), work = b.simSync.p50 + b.submit.p50, room = PICTURE - work;
      lines.push(`${name}: work ${work.toFixed(1)} ms per picture, room for ${room.toFixed(1)} ms`);
      for (const [part, g] of Object.entries(parts)) {
        const lost = g.perPicture.filter((t) => t > room).length;
        lines.push(`  ${part}: ${g.minor.length} small (longest ${top(g.minor).toFixed(1)} ms) + ${g.major.length} large (${top(g.major).toFixed(1)} ms), ${g.perPicture.reduce((x, y) => x + y, 0).toFixed(0)} ms in all, ${lost} of ${g.perPicture.length} pictures lost`);
        if (lost > LOST) over.push(`${name}, ${part}: ${lost}`);
      }
      await page.context().close();
    }
    if (over.length) throw new Error(`more than ${LOST} pictures lost to the collector: ${over.join(', ')}\n    ${lines.join('\n    ')}`);
    return lines.join('\n    ');
  },
  async 'endurance: tier 20 with 100 and with 500 living enemies'() {
    const lines = [], page = await open({ viewport: { width: 720, height: 450 } }, { strict: true, save: strongSave() }), cdp = await page.context().newCDPSession(page);
    await install(page);
    await page.evaluate(() => { const t = __test; t.touchAll(); t.start('Orbit'); t.toTier(20); t.give('Radiation', 'Helios', 'Citadel', 'Armed Nef', 'Impact Salvo', 'Cardinal'); autoCards(); t.run.level = 5e6; t.run.statsDirty = true; t.run.holdT = 1e6; });      // the bar and the rage stand still, enemies die and come back
    const memory = [];
    for (const n of [100, 500]) {
      await page.evaluate(async (n) => { const { GAME } = await import('/src/config/game.js'), d = __test.game._systems.director; GAME.tiers.maxAlive[20] = n; GAME.tiers.startCount = Math.min(n, GAME.maxEnemies); d.pending = n; __test.run.dashReady = true; }, n);
      await page.evaluate(() => drive(600));
      for (const when of ['start', 'end']) {
        if (when === 'end') { const r = await page.evaluate((s) => drive(s), Math.round(minutes * 3600)); assert.equal(r.phase, 'playing'); }
        const b = await measure(page, cdp), kib = await page.evaluate(() => __test.allocation({ warmup: 120 })) / 1024, m = await page.evaluate(() => window.memory());
        const s = await page.evaluate(() => { const { run } = __test; return { alive: run.enemies.n, kills: run.totalKills, level: run.level, shots: run.shots.n, pickups: run.pickups.n, projectiles: run.stats.projectiles, size: run.stats.size, time: run.time }; });
        memory.push(m);
        lines.push(`${n} enemies, ${when}: ${benchLine(b)}  ${kib.toFixed(1)} KiB/frame\n      ${(s.time / 60).toFixed(1)} min, alive ${s.alive}, kills ${s.kills}, level ${s.level}, shots ${s.shots}, pickups ${s.pickups}, projectiles ${s.projectiles}, size ${s.size.toFixed(2)}, geometries ${m.geometries}, textures ${m.textures}, programs ${m.programs}, nodes ${m.nodes}, heap ${(m.heap / 1e6).toFixed(1)} MB`);
        assert.ok(s.alive >= n * 0.8, `${s.alive} of ${n} enemies alive`);
      }
    }
    await page.context().close();
    const a = memory[0], z = memory.at(-1);
    try {
      for (const k of ['geometries', 'textures', 'programs', 'listeners']) assert.equal(z[k], a[k], `${k}: ${a[k]} -> ${z[k]}`);
      assert.ok(z.nodes <= a.nodes + 40, `DOM nodes ${a.nodes} -> ${z.nodes}`); assert.ok(z.heap - a.heap < 3e6, `heap ${a.heap} -> ${z.heap}`);
    } catch (error) { throw new Error(`${error.message}\n    ${lines.join('\n    ')}`); }
    return lines.join('\n    ');
  },
});
