// node tests/g2/build.browser.mjs <base url of the built game> <picture folder>   Production build: start, play by touch, reload.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const [url, dir] = process.argv.slice(2);
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), log = [];
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }), page = await context.newPage();
page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|GL Driver/.test(m.text())) log.push(m.text()); }); page.on('pageerror', (e) => log.push(e.stack)); page.on('response', (r) => { if (r.status() >= 400) log.push(`${r.status()} ${r.url()}`); });
await page.goto(`${url}/index.html`); await page.waitForSelector('[data-screen=title]', { timeout: 60000 });
await page.tap('text=Start'); await page.tap('[data-attack=Orbit]'); await page.waitForTimeout(500); assert.ok(await page.locator('.hud').isVisible());
const cdp = await context.newCDPSession(page), touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
await touch('touchStart', 195, 560); await touch('touchMove', 235, 560); await page.waitForTimeout(300); assert.ok(await page.locator('#joy').isVisible(), 'joystick works through the HUD'); await page.waitForTimeout(1500); await page.screenshot({ path: `${dir}/build-phone.png` }); await touch('touchEnd');
await page.tap('.pause'); await page.tap('text=Run beenden'); await page.tap('text=Wirklich beenden?'); await page.waitForTimeout(500); await page.tap('text=Hauptmenü'); await page.reload(); await page.waitForSelector('[data-screen=title]');
assert.ok(await page.locator('text=Bestes Ergebnis').isVisible(), 'record survives the reload'); await page.tap('text=Optionen'); assert.match(await page.evaluate(async () => (await fetch(document.querySelector('.credits').href)).text()), /SIL OPEN FONT LICENSE/i, 'font licence is shipped');
assert.equal(await page.evaluate(() => typeof window.__test), 'undefined');
await browser.close(); assert.deepEqual(log, []); console.log('production build ok');
