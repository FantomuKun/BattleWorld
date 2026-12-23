// Shared by the browser tests: own Vite server, Chromium, and every message of the page collected in `problems`.
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const arg = (name, fallback) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? fallback : process.argv[i + 1]; };
export const port = Number(arg('port', 5181));

function playwright() {
  const local = createRequire(import.meta.url);
  try { return local('playwright'); } catch { /* fall through to the global install */ }
  return createRequire(path.join(execFileSync('npm', ['root', '-g'], { encoding: 'utf8' }).trim(), 'x.js'))('playwright');
}
const { chromium } = playwright();
export const launch = (jsFlags = '') => chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-precise-memory-info', `--js-flags=--expose-gc ${jsFlags}`.trim()] });

export const browser = await launch();
// Own cache folder: a dev server of someone else on this project is not disturbed. No reload while files are edited.
export const server = await createServer({ root, cacheDir: path.join(root, 'node_modules/.vite-e2e'), logLevel: 'error', server: { port, strictPort: true, hmr: false } });
await server.listen();
export const base = `http://localhost:${port}/`;

export const problems = [];
// Headless Chromium without a GPU reads every WebGL canvas back and warns about it, even on an empty page without our code.
const HEADLESS = /GL Driver Message .* GPU stall due to ReadPixels/;
/** strict: any message counts, not only errors and warnings (Vite's own debug lines excepted). */
export function watch(page, strict = false) {
  page.on('console', (m) => { if (!HEADLESS.test(m.text()) && (strict ? m.type() !== 'debug' : m.type() === 'error' || m.type() === 'warning')) problems.push(`${m.type()}: ${m.text()}`); });
  page.on('pageerror', (e) => problems.push(`exception: ${e.stack ?? e}`));
  page.on('response', (r) => { if (r.status() >= 400) problems.push(`${r.status()} ${r.url()}`); });
  page.on('requestfailed', (r) => problems.push(`failed ${r.url()}`));
}
export const ready = (page) => page.waitForFunction(() => window.__test && document.querySelector('[data-screen="title"]'), null, { timeout: 60000 });
export async function open(options = {}, { query = '?seed=7', strict = false, save = null, from = browser } = {}) {
  const storageState = save ? { cookies: [], origins: [{ origin: base.slice(0, -1), localStorage: [{ name: 'battleworld.save', value: JSON.stringify(save) }] }] } : undefined;
  const context = await from.newContext({ viewport: { width: 390, height: 844 }, storageState, ...options }), page = await context.newPage();
  watch(page, strict);
  await page.goto(base + query);
  await ready(page);
  return page;
}

/** Load scenes of TECH_SPEC 7: tier, attacks, with boss; always 500 enemies that cannot die, no rage. */
export const SCENES = {
  fusions: [2, ['Radiation', 'Orbit', 'Projectile', 'Volley', 'Tentacle', 'Pulse'], false],
  bossFight: [8, ['Cardinal', 'Citadel', 'Armed Nef', 'Barrage Fire', 'Burst', 'Irradiation'], true],
  space: [18, ['Helios', 'Laser', 'Orbit', 'Fleet', 'Clone', 'Impact Salvo'], false],
};
/** For page.evaluate. */
export const setScene = ([tier, attacks, boss]) => { const t = __test; t.loop.stop(); t.god = true; t.start('Projectile'); t.toTier(tier); t.give(...attacks); if (boss) t.boss(); t.fill(500); t.run.holdT = 1e6; };
/** CPU times with a processor slowed down 4 times. The throttle stalls the thread at random moments: median of three windows. */
export async function measure(page, cdp) {
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const windows = [];
  for (let k = 0; k < 3; k++) windows.push(await page.evaluate(() => __test.bench(120, 20)));
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  const b = windows[2];
  for (const key of ['simSync', 'submit']) for (const q of ['p50', 'p95']) b[key][q] = windows.map((w) => w[key][q]).sort((x, y) => x - y)[1];
  return b;
}
export const benchLine = (b) => `n=${b.enemies}  sim+sync p50 ${b.simSync.p50.toFixed(1)} / p95 ${b.simSync.p95.toFixed(1)} ms  submit p50 ${b.submit.p50.toFixed(1)} / p95 ${b.submit.p95.toFixed(1)} ms  ${b.calls} calls  ${b.triangles} tris`;

/** Runs the tests of a file one after the other and ends the process. */
export async function runAll(tests, skip = () => false) {
  const only = arg('only', null);
  let failed = 0;
  for (const [name, run] of Object.entries(tests)) {
    if ((only && !name.includes(only)) || skip(name)) continue;
    problems.length = 0;
    const t = Date.now();
    try {
      const note = await run();
      if (problems.length) throw new Error(`browser reported:\n    ${problems.slice(0, 5).join('\n    ')}`);
      console.log(`ok    ${name} (${((Date.now() - t) / 1000).toFixed(1)} s)${note ? `\n    ${note}` : ''}`);
    } catch (error) { failed++; console.log(`FAIL  ${name}\n    ${error.message}${problems.length ? `\n    browser: ${problems.slice(0, 5).join('\n    ')}` : ''}`); }
    for (const context of browser.contexts()) await context.close();        // a failed test must not disturb the next one
  }
  await browser.close();
  await server.close();
  console.log(failed ? `${failed} failed` : 'all passed');
  process.exit(failed ? 1 : 0);
}
