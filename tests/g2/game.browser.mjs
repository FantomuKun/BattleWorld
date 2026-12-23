// node tests/g2/game.browser.mjs <base url of the dev server> <picture folder>   The interface and effects on the real game (window.__test).
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const [url, dir] = process.argv.slice(2);
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), log = [];
for (const [name, width, height] of [['phone', 390, 844], ['desktop', 1440, 900]]) {
  const page = await browser.newPage({ viewport: { width, height } });
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|GL Driver/.test(m.text())) log.push(m.text()); }); page.on('pageerror', (e) => log.push(e.stack)); page.on('response', (r) => { if (r.status() >= 400) log.push(`${r.status()} ${r.url()}`); });
  await page.goto(`${url}/?seed=5`); await page.waitForFunction(() => window.__test, null, { timeout: 60000 });
  await page.keyboard.press('Enter'); await page.waitForTimeout(60); await page.keyboard.press('Enter');
  assert.equal(await page.evaluate(() => __test.run.phase), 'playing');
  await page.evaluate(() => { __test.god = true; __test.loop.stop(); __test.advance(6); }); await page.screenshot({ path: `${dir}/game-${name}-tier1.png` });
  // hold D, the real card screen opens, D is released, a card is chosen, the player stands still in the next tier
  await page.evaluate(() => __test.loop.start()); await page.keyboard.down('KeyD'); await page.waitForTimeout(300); const x0 = await page.evaluate(() => __test.run.player.x); assert.ok(x0 > 0.2);
  await page.evaluate(() => __test.finishTier()); await page.waitForFunction(() => __test.run.phase === 'choice'); await page.keyboard.up('KeyD'); await page.waitForTimeout(400); await page.screenshot({ path: `${dir}/game-${name}-cards.png` });
  await page.keyboard.press('Digit1'); await page.waitForFunction(() => __test.run.phase === 'playing' && __test.run.tier === 2); const x1 = await page.evaluate(() => __test.run.player.x); await page.waitForTimeout(400); assert.equal(await page.evaluate(() => __test.run.player.x), x1, 'player stands still');
  await page.evaluate(() => { __test.loop.stop(); __test.toTier(8, null); __test.give('Orbit', 'Pulse', 'Ray', 'Rapid Fire'); __test.run.level = 17970; __test.run.statsDirty = true; __test.advance(3); __test.boss(); __test.advance(4); }); await page.screenshot({ path: `${dir}/game-${name}-boss.png` });
  await page.evaluate(() => __test.loop.start()); await page.keyboard.press('Escape'); await page.waitForTimeout(300); assert.ok(await page.evaluate(() => __test.run.paused)); await page.click('text=Run beenden'); await page.click('text=Wirklich beenden?'); await page.waitForTimeout(300); await page.screenshot({ path: `${dir}/game-${name}-over.png` });
  assert.equal(await page.evaluate(() => __test.meta.data.records.runs), 1); assert.equal(await page.evaluate(() => __test.meta.data.records.kills), await page.evaluate(() => __test.run.totalKills));
  await page.close();
}
await browser.close(); assert.deepEqual(log, []); console.log('real game ok');
