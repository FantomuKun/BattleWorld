// Shared start of the browser checks: finds Playwright, reads the arguments, starts a server when no address is given.
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const script = path.relative(root, process.argv[1] ?? '');
const HELP = `Usage: node ${script} [options]
  --url <address>   use a running server, e.g. --url http://localhost:5182 (default: start one and stop it at the end)
  --port <number>   port of the own server (default 5182)
  --build           test the built version instead of the dev server
  --out <folder>    where the pictures go (default: a new folder in ${tmpdir()})
  --help`;
function fail(message, help = false) { console.error(`${script}: ${message}${help ? `\n\n${HELP}` : ''}`); process.exit(2); }

export function parse(argv) {
  const out = { url: null, port: 5182, build: false, out: null };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i], name = a.replace(/^--/, '');
    if (a === '--help') { console.log(HELP); process.exit(0); }
    if (a === '--build') { out.build = true; continue; }
    if (!['--url', '--port', '--out'].includes(a)) fail(`unknown argument "${a}".`, true);
    const v = argv[++i];
    if (v === undefined || v.startsWith('--')) fail(`${a} needs a value.`, true);
    out[name] = v;
  }
  if (out.url && !/^https?:\/\/[^/]/.test(out.url)) fail(`--url needs an address such as http://localhost:5182, not "${out.url}".`, true);
  out.url &&= out.url.replace(/\/+$/, '');
  out.port = Number(out.port);
  if (!Number.isInteger(out.port) || out.port < 1 || out.port > 65535) fail('--port needs a number from 1 to 65535.', true);
  return out;
}

/** Local install first, then the global one, as in tests/g1/e2e.mjs. */
function playwright() {
  try { return createRequire(import.meta.url)('playwright'); } catch { /* not installed in the project */ }
  try { return createRequire(path.join(execFileSync('npm', ['root', '-g'], { encoding: 'utf8' }).trim(), 'x.js'))('playwright'); } catch {
    return fail('Playwright was not found. Install it in the project (npm install -D playwright) or globally (npm install -g playwright).');
  }
}

/** game: the real game page (else the G2 test pages); build: true = always the built version; hook: a build that keeps window.__test; flags: browser flags. */
export async function start({ game = false, build = false, dev = false, hook = false, flags = [] } = {}) {
  const args = parse(process.argv.slice(2)), built = build || args.build;
  if (dev && args.build) fail('this check needs the dev server (window.__test), --build is not possible.');
  const { chromium } = playwright(), out = args.out ? path.resolve(args.out) : mkdtempSync(path.join(tmpdir(), 'g2-pictures-'));
  mkdirSync(out, { recursive: true });
  let url = args.url, server = null, dist = null;
  if (!url) {
    if (!existsSync(path.join(root, 'node_modules/vite'))) fail('vite is missing, run "npm install" in the project first.');
    const vite = await import('vite'), common = { root, configFile: path.join(root, game ? 'vite.config.js' : 'dev/g2/vite.config.js'), logLevel: 'error' }, address = { port: args.port, strictPort: true };
    try {
      if (built) {
        if (hook) process.env.NODE_ENV = 'development';     // import.meta.env.DEV stays true, everything else is bundled as in production
        dist = mkdtempSync(path.join(tmpdir(), 'g2-dist-')); process.on('exit', () => rmSync(dist, { recursive: true, force: true }));
        await vite.build({ ...common, build: { outDir: dist, emptyOutDir: true, chunkSizeWarningLimit: 2000 } });
        server = await vite.preview({ ...common, build: { outDir: dist }, preview: address });
      } else {
        // own cache folder, and no reload while files are edited
        server = await vite.createServer({ ...common, cacheDir: path.join(root, 'node_modules/.vite-g2'), server: { ...address, hmr: false, watch: null } });
        await server.listen();
      }
    } catch (error) { fail(/already in use/.test(error.message) ? `port ${args.port} is in use, choose another one with --port.` : `the server did not start: ${error.message}`); }
    url = `http://localhost:${args.port}`;
  } else if (!await fetch(url).then(() => true, () => false)) fail(`no server answers at ${url}.`);
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', ...flags] });
  return { browser, url, out, mode: args.url ? 'given server' : built ? 'build' : 'dev server', async stop() { await browser.close(); await server?.close(); console.log(`pictures: ${out}`); } };
}
export const noise = /GPU stall|GL Driver|\[vite\]/;     // messages of the software renderer and the dev server
