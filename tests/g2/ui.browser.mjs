// node tests/g2/ui.browser.mjs [--build] [--help]   Every screen at phone and desktop size, keys, saving, HUD writes.
import assert from 'node:assert/strict';
import { start, noise } from './browser.mjs';
const { browser, url, out: dir, stop } = await start(), problems = [], done = [];
const SIZES = [{ name: 'phone', width: 390, height: 844, hasTouch: true, isMobile: true }, { name: 'desktop', width: 1440, height: 900 }, { name: 'small', width: 320, height: 568, hasTouch: true, isMobile: true }, { name: 'lying', width: 844, height: 390, hasTouch: true, isMobile: true }];

async function open(size, { query = '', init = null, reducedMotion = 'no-preference' } = {}) {
  const context = await browser.newContext({ viewport: { width: size.width, height: size.height }, hasTouch: !!size.hasTouch, isMobile: !!size.isMobile, deviceScaleFactor: size.isMobile ? 2 : 1, reducedMotion });
  const page = await context.newPage();
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !noise.test(m.text())) problems.push(`${size.name} console: ${m.text()}`); });
  page.on('pageerror', (e) => problems.push(`${size.name} pageerror: ${e.message}`)); page.on('response', (r) => { if (r.status() >= 400) problems.push(`${size.name} ${r.status()} ${r.url()}`); });
  if (init) await page.addInitScript(init);
  await page.goto(`${url}/dev/g2/ui.html${query}`); await page.waitForFunction(() => window.g2); await page.evaluate(() => document.fonts.load('600 16px "Open Sans"'));
  return page;
}
// Text cut off or outside, overlapping HUD parts, small touch targets, sideways scrolling.
const inspect = () => {
  const out = [], W = innerWidth, H = innerHeight, vis = (e) => e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true });
  const screen = [...document.querySelectorAll('.screen')].findLast((s) => !s.hidden), scope = screen ?? document.querySelector('.hud'), name = (e) => `${e.tagName}.${e.getAttribute('class') ?? ''} "${e.textContent.slice(0, 30)}"`;
  if (document.documentElement.scrollWidth > W || (screen && screen.scrollWidth > screen.clientWidth)) out.push('sideways scrolling');
  for (const e of scope.querySelectorAll('*')) {
    if (!vis(e) || e.closest('.sr, .radar, svg')) continue;
    if ([...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) {
      const range = document.createRange(); range.selectNodeContents(e); const r = range.getBoundingClientRect();
      if (r.left < -0.5 || r.right > W + 0.5 || (!screen && (r.top < -0.5 || r.bottom > H + 0.5))) out.push(`outside: ${name(e)}`);
      for (let p = e; p && p !== scope; p = p.parentElement) { const s = getComputedStyle(p), b = p.getBoundingClientRect(); if ((s.overflowX !== 'visible' || p.tagName === 'BUTTON' || /panel|offer|foe\b/.test(p.className)) && (r.left < b.left - 1 || r.right > b.right + 1 || r.top < b.top - 2 || r.bottom > b.bottom + 2)) out.push(`cut off: ${name(e)} in ${p.className}`); }
    }
    if (e.matches('button, input') && !e.disabled) { const b = e.getBoundingClientRect(); if (b.left < 4 || b.right > W - 4) out.push(`at the edge: ${name(e)}`); if (b.width < 43.5 || b.height < 43.5) out.push(`small target ${Math.round(b.width)}x${Math.round(b.height)}: ${name(e)}`); }
  }
  for (const m of scope.innerText.matchAll(/\d\.\d|\d%|\b1 Projektile|(?:[2-9]|\d\d) Projektil\b/g)) if (!/License/.test(scope.innerText.slice(m.index - 20, m.index))) out.push(`number format: ${scope.innerText.slice(Math.max(0, m.index - 12), m.index + 12)}`);
  const boxes = (sel) => [...scope.querySelectorAll(sel)].filter(vis).map((e) => { const r = document.createRange(); r.selectNodeContents(e); return [name(e), e.matches('button, .slots, .orbs, .bar') ? e.getBoundingClientRect() : r.getBoundingClientRect()]; });
  const over = (list) => { for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) { const [n, a] = list[i], [m, b] = list[j]; if (a.width && b.width && a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) out.push(`overlap: ${n} / ${m}`); } };
  if (!screen) { over(boxes('.label, .status, .level, .gain, .fact, .top button')); over(boxes('.orbs, .slots, .bottom button, .hp-bar, .wallet > span, .stats')); const t = document.querySelector('.hud .top').getBoundingClientRect(), b = document.querySelector('.hud .bottom').getBoundingClientRect(); if (t.bottom > b.top) out.push('top and bottom meet'); }
  else for (const box of scope.querySelectorAll('.offer, .card, .gear, .menu-head, .stat-panel dl > div, .results > div')) over([...box.children].filter(vis).map((e) => [name(e), e.getBoundingClientRect()]));
  return [...new Set(out)];
};
async function shot(page, size, name) {
  await page.waitForTimeout(260);
  for (const p of await page.evaluate(inspect)) problems.push(`${size.name}/${name}: ${p}`);
  await page.screenshot({ path: `${dir}/${size.name}-${name}.png` }); done.push(`${size.name}-${name}`);
}
const rich = () => {
  const { meta, ITEMS } = g2; for (const it of ITEMS) meta.addItem(it.id);
  Object.assign(meta.data, { matter: 16.8e9, endergy: 1599 }); Object.assign(meta.data.records, { runs: 12, bestTier: 18, bestLevel: 1296000 });
};
const BIG_CARDS = [{ kind: 'fusion', id: 'Impact Salvo', from: ['Sharp Shot', 'Pulse'] }, { kind: 'attack', id: 'Tentacle' }, { kind: 'stat', id: 'critDmg', rarity: 'legendary', value: 50 }, { kind: 'stat', id: 'resilience', rarity: 'uncommon', value: 6.25 }];

for (const size of SIZES) {
  let page = await open(size, { query: '?preload' }); await shot(page, size, 'preload'); await page.context().close();
  page = await open(size);
  await shot(page, size, 'title-new'); await page.click('text=Start'); await shot(page, size, 'start-new'); await page.keyboard.press('Escape');
  await page.evaluate(rich); await page.evaluate(() => { for (let t = 1; t <= 20; t++) for (const p of [null, 'sea', 'land']) g2.meta.beatTier?.(t, p); });
  for (const [label, name] of [['Entität', 'entity'], ['Endergy', 'endergy'], ['Materie', 'matter'], ['Optionen', 'options']]) {
    await page.click(`.home >> text=${label}`); await shot(page, size, name);
    if (name !== 'options') { await page.evaluate(() => { const s = [...document.querySelectorAll('.screen')].at(-1); s.scrollTop = 1e5; }); await shot(page, size, `${name}-end`); }
    if (name === 'entity') { await page.click('[data-key="element0"]'); await shot(page, size, 'pick-element'); await page.keyboard.press('Escape'); await page.click('[data-key="matrix0"]'); await shot(page, size, 'pick-matrix'); await page.keyboard.press('Escape'); }
    await page.keyboard.press('Escape');
  }
  await page.evaluate(() => { g2.ui.screens.clear(); g2.game.scene({ tier: 6 }); }); await page.evaluate(() => g2.bus.emit('levelUp', { level: 1296, gained: 5 })); await shot(page, size, 'hud');
  await page.evaluate(() => { g2.game.scene({ tier: 18, big: true }); g2.bus.emit('levelUp', { level: 1296000, gained: 12960 }); }); await shot(page, size, 'hud-big');
  await page.evaluate(() => { g2.game.scene({ tier: 14, path: 'sea', boss: true, big: true }); g2.bus.emit('levelUp', { level: 1296000, gained: 128 }); g2.bus.emit('pickup', { kind: 'orbBig', stat: 'critDmg', value: 40 }); g2.bus.emit('pickup', { kind: 'gear', item: 'heart_command_corvette', duplicate: true }); }); await shot(page, size, 'hud-boss-big');
  await page.evaluate(() => { g2.game.scene({ tier: 8, boss: true }); }); await shot(page, size, 'hud-boss');
  await page.evaluate(() => { g2.game.scene({ tier: 2, attacks: ['Projectile'] }); g2.game.openChoice(); }); await shot(page, size, 'choice');
  await page.evaluate((c) => { g2.game.scene({ tier: 18, big: true, attacks: ['Sharp Shot', 'Pulse', 'Orbit', 'Aura'] }); g2.game.openChoice('chest', c); }, BIG_CARDS); await shot(page, size, 'chest-big');
  await page.evaluate(() => { g2.ui.screens.clear(); g2.game.scene({ tier: 18, big: true }); }); await page.keyboard.press('Escape'); await shot(page, size, 'pause');
  await page.evaluate(() => g2.game.finish('over')); await shot(page, size, 'gameover');
  await page.evaluate(() => { g2.game.scene({ tier: 20, big: true, boss: true }); g2.game.finish('victory'); }); await shot(page, size, 'victory');
  await page.context().close();
}

process.on('uncaughtException', (e) => { console.log([...new Set(problems)].join('\n')); console.log(e.message); process.exit(1); });
const [phone, desktop] = SIZES, check = (ok, text) => { done.push(text); if (!ok) problems.push(`FAILED: ${text}`); };
{ // keyboard only, from the title to a running game and back
  const page = await open(desktop), width = () => page.evaluate(() => { const c = getComputedStyle(document.activeElement); return c.outlineStyle === 'none' ? '0px' : c.outlineWidth; }), focus = () => page.evaluate(() => document.activeElement.textContent.trim()), where = () => page.evaluate(() => g2.ui.screens.top()?.name ?? null), calls = () => page.evaluate(() => g2.game.calls.map((c) => c[0]));
  check(await focus() === 'Start' && await width() === '0px', 'title focuses Start, without a ring before a key is used');
  await page.keyboard.press('Tab');
  check(await width() === '3px', 'Tab shows the focus ring'); await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('ArrowDown'); const down = await focus(); await page.keyboard.press('ArrowRight'); check(down === 'Entität' && await focus() === 'Endergy', 'arrow keys move by direction');
  await page.keyboard.press('Enter'); check(await where() === 'endergy', 'Enter opens a menu'); await page.keyboard.press('Escape'); check(await where() === 'title' && await focus() === 'Endergy', 'Esc goes back and restores focus');
  for (let i = 0; i < 12; i++) await page.keyboard.press('Tab'); check(await page.evaluate(() => !!document.activeElement.closest('.screen')), 'Tab stays inside the dialog');
  await page.click('text=Start'); await page.keyboard.press('Enter'); check(await where() === null && (await calls()).includes('start'), 'start attack chosen with Enter');
  await page.keyboard.press('KeyQ'); await page.keyboard.press('KeyE'); check((await calls()).filter((c) => c === 'freeze' || c === 'hold').length === 2, 'Q and E reach the game');
  await page.keyboard.press('Escape'); check(await where() === 'pause' && await page.evaluate(() => g2.game.run.paused && document.querySelector('.hud').inert), 'Esc pauses, HUD is inert');
  await page.keyboard.press('Escape'); check(await where() === null && !await page.evaluate(() => g2.game.run.paused), 'Esc resumes');
  // hold D, card screen opens, D is released, card chosen: no movement left
  await page.keyboard.down('KeyD'); check(await page.evaluate(() => g2.input.read().x) === 1, 'D moves right');
  await page.evaluate(() => { g2.game.scene({ tier: 2 }); g2.game.openChoice(); }); await page.keyboard.up('KeyD'); await page.waitForTimeout(350); await page.keyboard.press('Digit2');
  check(JSON.stringify(await page.evaluate(() => { const i = g2.input.read(); return [i.x, i.z]; })) === '[0,0]' && await where() === null, 'D released during the card screen: player stands still');
  await page.evaluate(() => g2.game.openChoice()); await page.keyboard.press('Digit1'); check(await where() === 'choice', 'a key in the first 300 ms does not choose');
  await page.waitForTimeout(350); await page.keyboard.press('ArrowDown'); check(await page.evaluate(() => document.activeElement.dataset.card) === '1' && await page.evaluate(() => { g2.input.read(); return g2.input.read().z; }) === 0, 'arrow keys on cards do not move the player');
  await page.keyboard.press('Escape'); check(await where() === 'choice', 'the card screen cannot be skipped'); await page.keyboard.press('Enter'); check(await where() === null, 'Enter chooses a card');
  // reroll
  await page.evaluate(() => { g2.game.run.rerolls = 1; g2.game.openChoice(); }); await page.waitForTimeout(350); await page.click('.reroll'); check(await page.evaluate(() => g2.game.run.rerolls === 0 && document.querySelector('.reroll').disabled), 'reroll uses the last charge');
  await page.context().close();
}
{ // focus ring: never for touch and mouse, first use by each of the keys, gone after a click
  const ring = () => { const c = getComputedStyle(document.activeElement); return document.activeElement !== document.body && c.outlineStyle !== 'none' && c.outlineWidth === '3px'; };
  for (const size of [phone, desktop]) {
    const page = await open(size); if (size.hasTouch) await page.tap('text=Start'); else await page.click('text=Start'); const a = await page.evaluate(ring);
    await page.evaluate(() => { g2.ui.screens.clear(); g2.game.scene({ tier: 2 }); g2.game.openChoice(); }); check(!a && !await page.evaluate(ring), `${size.name}: no ring on start choice and cards without a key`);
    await page.keyboard.press('ArrowDown'); const b = await page.evaluate(ring); await page.mouse.click(5, 5); check(b && !await page.evaluate(ring), `${size.name}: ring with the arrow key, gone after a click`); await page.context().close();
  }
}
{ // options work at once and survive a reload; shop purchase survives too
  const page = await open(phone); await page.click('text=Optionen'); await page.click('text=Effekte reduzieren'); await page.check('input[value=low]'); await page.locator('.slider').fill('30'); await page.locator('[data-option=muted]').check();
  const last = await page.evaluate(() => g2.options.at(-1)); check(last.reduceFx && last.quality === 'low' && last.volume === 0.3 && last.muted, 'options are sent at once');
  await page.evaluate(() => { g2.meta.data.matter = 1e6; g2.meta.data.endergy = 500; }); await page.click('text=Zurück'); await page.click('.home >> text=Endergy'); await page.locator('.price:not([disabled])').first().click(); const spent = await page.evaluate(() => g2.meta.data.endergy);
  await page.click('.tabs >> text=Materie'); await page.click('[data-key=atk]'); check(await page.evaluate(() => document.activeElement.dataset.key) === 'atk', 'focus stays on the price button');
  await page.reload(); await page.waitForFunction(() => window.g2?.ui); const back = await page.evaluate(() => ({ e: g2.meta.data.endergy, atk: g2.meta.data.matterUp.atk, o: g2.options[0] }));
  check(spent < 500 && back.e === spent && back.atk === 1 && back.o.quality === 'low' && back.o.muted, 'reload keeps purchases and options');
  await page.evaluate(() => localStorage.setItem('battleworld.save', '{broken')); await page.reload(); await page.waitForFunction(() => window.g2?.ui); check(await page.locator('.hint.warn').isVisible(), 'damaged save: notice on the title'); await shot(page, phone, 'title-recovered');
  await page.context().close();
}
{ // no storage, reduced motion
  const page = await open(phone, { reducedMotion: 'reduce', init: () => { Object.defineProperty(window, 'localStorage', { get() { throw new Error('blocked'); } }); } });
  check(await page.locator('.hint.warn').isVisible(), 'blocked storage: playable with a notice'); await shot(page, phone, 'title-nosave'); check(await page.evaluate(() => g2.options[0].reduceFx && getComputedStyle(document.querySelector('.sun')).animationName === 'none'), 'prefers-reduced-motion is honoured'); await page.context().close();
}
{ // HUD: no DOM writes without a change, one write per changed value; sound starts and mutes
  const page = await open(desktop);
  const writes = await page.evaluate(async () => {
    g2.ui.screens.clear(); g2.game.scene({ tier: 8, boss: true, big: true }); g2.live = false; for (let i = 0; i < 3; i++) g2.ui.sync(g2.game.run, 1); await new Promise((r) => setTimeout(r, 50));
    const seen = []; const o = new MutationObserver((l) => seen.push(...l)); o.observe(document.querySelector('.hud'), { subtree: true, childList: true, attributes: true, characterData: true });
    const count = async (f) => { seen.length = 0; f(); await 0; seen.push(...o.takeRecords()); return seen.length; };
    const still = await count(() => { for (let i = 0; i < 600; i++) g2.ui.sync(g2.game.run, 1); }), kill = await count(() => { g2.game.run.totalKills = 5; g2.ui.sync(g2.game.run, 1); });
    const t = performance.now(); for (let i = 0; i < 20000; i++) g2.ui.sync(g2.game.run, 1); return { still, kill, us: (performance.now() - t) / 20 };
  });
  check(writes.still === 0 && writes.kill === 1, `HUD writes: ${JSON.stringify(writes)}`);
  await page.evaluate(() => { g2.live = true; }); await page.mouse.click(700, 450); await page.waitForTimeout(200); const on = await page.evaluate(() => g2.ui.audio.state());
  await page.evaluate(() => { for (const e of ['hit', 'kill', 'playerHit', 'dash', 'freeze', 'telegraph', 'bossSpawn']) g2.bus.emit(e, { crit: false }); g2.bus.emit('options', { ...g2.options.at(-1), muted: true }); }); await page.waitForTimeout(300); const off = await page.evaluate(() => g2.ui.audio.state());
  check(on.context === 'running' && on.gain > 0.5 && off.gain < 0.01, `sound starts on a click and can be muted: ${JSON.stringify([on, off])}`); await page.context().close();
}
await stop();
console.log(`${done.filter((d) => /^(phone|desktop|small|lying)-/.test(d)).length} pictures, ${done.filter((d) => !/^(phone|desktop|small|lying)-/.test(d)).length} checks`);
console.log(problems.length ? `PROBLEMS ${problems.length}\n${[...new Set(problems)].join('\n')}` : 'no problems'); process.exitCode = problems.length ? 1 : 0;
