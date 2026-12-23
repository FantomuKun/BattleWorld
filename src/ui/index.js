// UI entry: preloader, title, start choice, HUD, cards, pause, results and the menus. Talks to the game only through its public calls.
import ATTACKS from '../data/attacks.json' with { type: 'json' };
import { FUSIONS } from '../progression/cards.js';
import { getItem } from '../progression/meta.js';
import { h, icon, attackIcon } from './dom.js';
import { createHud, createOrbRow, createSlots } from './hud.js';
import { createScreens, confirmButton } from './screens.js';
import { createMenus, itemLines } from './menus.js';
import { createAudio } from './audio.js';
import { compact, clock, decimal, percent } from './format.js';
import { T, STAT, STAT_CARD, ATTACK, itemName, bonus } from './strings.js';

/** Shown before anything else is loaded. */
export function createPreloader(root) {
  const fill = h('i'), text = h('p.hint', null, `${T.loading} ${percent(0)}`), bar = h('div.bar', { role: 'progressbar', 'aria-label': T.loading, 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': '0' }, fill);
  const el = h('section.screen.solid.preloader', { 'data-screen': 'preload' }, h('div.sheet', null, h('h1.logo', null, T.title), bar, text));
  root.append(el);
  let last = -1;
  return {
    progress(f) {
      const p = Math.floor(Math.max(0, Math.min(1, f)) * 100);
      if (p === last) return;
      last = p; fill.style.transform = `scaleX(${p / 100})`; text.textContent = `${T.loading} ${percent(p / 100)}`; bar.setAttribute('aria-valuenow', String(p));
    },
    done() { el.remove(); },
  };
}

const STAT_OF_CARD = { xp: 'xpGain' };                   // card id -> key in run.stats where they differ
export function createUi(root, game, bus, meta) {
  const run = game.run, calm = matchMedia('(prefers-reduced-motion: reduce)');
  const audio = createAudio(bus);
  const options = () => ({ ...meta.data.options, reduceFx: meta.data.options.reduceFx || calm.matches });
  function emitOptions() { const o = options(); root.classList.toggle('reduce-fx', o.reduceFx); bus.emit('options', o); }
  function setOption(key, value) { meta.setOption(key, value); emitOptions(); }

  const hud = createHud(root, game, bus, meta, { onPause: () => pause() });
  const screens = createScreens(root, { onChange: (open) => hud.setInert(open) });
  const notes = h('div.toasts.notes', { role: 'status', 'aria-live': 'polite' }); root.append(notes);
  const note = (text) => { const p = h('p.toast', null, text); notes.append(p); setTimeout(() => p.remove(), 3000); };
  const menus = createMenus({ screens, game, meta, setOption, options, toast: note });
  const ready = () => performance.now() >= screens.top().ready;     // the thumb is often still on the joystick when a screen opens

  // --- title and start ---
  function title() {
    screens.clear();
    const r = meta.data.records, first = h('button.wide.primary', { onclick: pickAttack }, T.start);
    const warn = meta.status === 'recovered' ? T.saveRecovered : meta.saved ? null : T.saveOff;
    screens.open('title', T.title, h('div.home', null, h('p.tagline', null, T.tagline), h('div.sun', { 'aria-hidden': 'true' }), first,
      h('div.home-row', null, h('button.wide', { onclick: menus.entity }, T.entity), h('button.wide.gold', { onclick: menus.endergy }, T.endergy)),
      h('div.home-row', null, h('button.wide', { onclick: menus.matter }, T.matter), h('button.wide', { onclick: menus.options }, T.options)),
      r.runs > 0 ? h('p.hint', null, T.records(r.bestTier, compact(r.bestLevel))) : null, warn ? h('p.hint.warn', { role: 'alert' }, warn) : null), { first, cls: '.solid.title-screen' });
  }
  function pickAttack() {
    const open = new Set(meta.startAttacks());
    const card = (a) => {
      const free = open.has(a.id), [name, text] = ATTACK[a.id];
      return h(`button.pick${free ? '' : '.locked'}`, { disabled: !free, 'data-attack': a.id, onclick: () => start(a.id) }, h('span.pick-icon', null, icon(free ? attackIcon(a.id) : 'ui-lock')),
        h('span.pick-text', null, h('strong', null, name), h('span.line', null, free ? text : T.lockedBoss(a.tier))));
    };
    const cards = ATTACKS.base.filter((a) => a.can_be_starting).sort((a, b) => (a.tier ?? 0) - (b.tier ?? 0)).map(card);
    screens.open('start', T.pickAttack, h('div.menu', null, h('div.picks', null, ...cards), h('div.menu-foot', null, h('button.wide', { onclick: () => screens.close() }, T.back))), { onBack: () => screens.close(), first: cards[0], cls: '.solid' });
  }
  function leave() { screens.clear(); document.activeElement?.blur(); }
  function start(attackId) { leave(); game.start(attackId); }

  // --- cards ---
  function hints(card) {                                 // which fusions does this attack complete?
    const have = new Set(run.attacks.map((a) => a.id)); have.add(card.id);
    return FUSIONS.filter((f) => f.from.includes(card.id) && !have.has(f.id) && f.from.every((id) => have.has(id))).slice(0, 2).map((f) => {
      const lack = f.orbs.filter((o) => !run.runBonuses.bigOrbs.has(o));
      return h('span.leads', null, T.leadsTo(ATTACK[f.id][0]) + (lack.length ? `, ${T.needsOrb(lack.map((o) => STAT[o]).join(' + '))}` : ''));
    });
  }
  function cardView(card, i) {
    const body = [];
    if (card.kind === 'stat') {
      const value = run.stats[STAT_OF_CARD[card.id] ?? card.id], now = card.id === 'projectiles' ? decimal(value) : percent(value);
      body.push(h('strong', null, bonus(card.id, card.value)), h('span.line', null, `${STAT_CARD[card.id]} (${T.now} ${now})`));
    } else {
      const [name, text] = ATTACK[card.id];
      body.push(h('strong.gold', null, card.kind === 'fusion' ? `${T.fusion}: ${name}` : name), h('span.line', null, text));
      if (card.kind === 'fusion') body.push(h('span.leads', null, `${T.from} ${card.from.map((id) => ATTACK[id][0]).join(' + ')}`)); else body.push(...hints(card));
    }
    return h(`button.card.${card.kind}${card.rarity ? `.${card.rarity}` : ''}`, { 'data-card': String(i), onclick: () => choose(i) }, icon(card.kind === 'stat' ? `stat-${card.id}` : attackIcon(card.id)),
      h('span.card-text', null, ...body), card.rarity && card.rarity !== 'normal' ? h('span.rarity', null, T.rarity[card.rarity]) : null, h('kbd', { 'aria-hidden': 'true' }, String(i + 1)));
  }
  function choose(i) { if (screens.is('choice') && ready()) game.chooseCard(i); }
  function openChoice() {
    if (screens.is('choice')) screens.close();
    if (!run.choice) return;
    const { cards, rerolls, source } = run.choice, views = cards.map(cardView), orbs = createOrbRow(), slots = createSlots();
    orbs.sync(run); slots.sync(run);
    const reroll = h('button.wide.gold.reroll', { disabled: rerolls <= 0, onclick: () => { if (ready()) game.reroll(); } }, T.reroll(rerolls));
    screens.open('choice', source === 'chest' ? T.chest : T.grow, h('div.choice', null, h('p.subtitle', null, T.choose), h('div.cards', null, ...views), reroll, orbs.el, slots.el), { first: views[0], guard: 300, cls: '.dim' });
  }

  // --- pause and results ---
  function pause() {
    if ((run.phase !== 'playing' && run.phase !== 'transition') || screens.top()) return;
    game.pause();
    const orbs = createOrbRow(), first = h('button.wide.primary', { onclick: resume }, T.resume); orbs.sync(run);
    screens.open('pause', T.paused, h('div.menu', null, first, h('div.home-row', null, h('button.wide', { onclick: menus.entity }, T.entity), h('button.wide', { onclick: menus.options }, T.options)),
      h('h3', null, T.yourAttacks), h('ul.owned-attacks', null, ...run.attacks.map((a) => h('li', null, icon(attackIcon(a.id)), ATTACK[a.id][0]))), h('h3', null, T.orbs), orbs.el,
      confirmButton(T.abandon, T.abandonSure, () => game.abandon())), { onBack: resume, first, cls: '.dim' });
  }
  function resume() { leave(); game.resume(); }
  function results(won) {
    screens.clear();
    const row = (label, value, cls = '') => h(`div${cls}`, null, h('dt', null, label), h('dd', null, value));
    const first = h('button.wide.primary', { onclick: () => { if (ready()) { title(); pickAttack(); } } }, T.again), gear = run.gearFound.map(getItem);
    screens.open('results', won ? T.victory : T.over, h('div.menu', null, h('p.subtitle', null, won ? T.victoryText : T.overText),
      h('dl.panel.results', null, row(T.result.tier, String(run.tier)), row(T.result.time, clock(run.time)), row(T.result.kills, compact(run.totalKills)), row(T.result.level, compact(run.level)),
        row(T.result.matter, `+${compact(Math.floor(run.matter))}`), row(T.result.endergy, `+${compact(run.endergyEarned)}`, '.gold')),
      h('h3', null, T.foundGear), gear.length ? h('ul.found', null, ...gear.map((it) => h('li', null, icon(`slot-${it.slot}`), h('span', null, h('strong.gold', null, itemName(it)), h('span.line', null, itemLines(it).join(', ')))))) : h('p.hint', null, T.noGear),
      first, h('div.home-row', null, h('button.wide.gold', { onclick: menus.endergy }, T.endergy), h('button.wide', { onclick: menus.matter }, T.matter)), h('button.wide', { onclick: () => { if (ready()) title(); } }, T.menu)),
    { first, cls: '.dim', guard: 400, onBack: title });
  }

  // --- keys: the UI owns Esc, 1-9, Q and E. Only keydown is ever stopped, never keyup (TECH_SPEC 3.3c). ---
  const showFocus = () => root.classList.add('keys'), hideFocus = () => root.classList.remove('keys');
  function onKey(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === 'Tab' || e.code.startsWith('Arrow') || e.code === 'Enter' || e.code === 'NumpadEnter') showFocus();
    if (screens.is('choice') && /^(Digit|Numpad)[1-9]$/.test(e.code)) { if (!e.repeat) choose(Number(e.code.slice(-1)) - 1); return; }
    if (screens.key(e) || screens.top() || run.phase === 'idle' || e.repeat) return;
    if (e.code === 'Escape') pause(); else if (e.code === 'KeyQ') game.useFreeze(); else if (e.code === 'KeyE') game.useHold();
  }
  const stopKeydown = (e) => { if (screens.top()) e.stopPropagation(); };
  const onClick = (e) => { if (e.target.closest('button')) audio.click(); };
  const onHide = () => { if (document.hidden) pause(); };
  addEventListener('keydown', onKey, true); addEventListener('pointerdown', hideFocus, true); root.addEventListener('keydown', stopKeydown); root.addEventListener('click', onClick, true); document.addEventListener('visibilitychange', onHide);
  calm.addEventListener('change', emitOptions);

  let bosses = meta.data.bosses.length, known = new Set(meta.unlockedAttacks());
  const off = [
    bus.on('choiceOpen', openChoice), bus.on('choiceClosed', leave), bus.on('gameOver', () => results(false)), bus.on('victory', () => results(true)),
    bus.on('bossDead', () => {
      if (meta.data.bosses.length === bosses) return;
      if (bosses === 0) hud.toast(T.dashUnlocked);
      bosses = meta.data.bosses.length;
      for (const id of meta.unlockedAttacks()) if (!known.has(id)) { known.add(id); hud.toast(T.attackUnlocked(ATTACK[id][0])); }
    }),
  ];
  emitOptions(); title();

  return {
    screens, audio, hud,
    /** Called every frame with the current run. */
    sync(state) { hud.sync(state); audio.sync(); },
    dispose() {
      off.forEach((f) => f()); audio.dispose(); hud.dispose(); screens.clear(); notes.remove();
      removeEventListener('keydown', onKey, true); removeEventListener('pointerdown', hideFocus, true); root.removeEventListener('keydown', stopKeydown); root.removeEventListener('click', onClick, true); document.removeEventListener('visibilitychange', onHide);
      calm.removeEventListener('change', emitOptions);
    },
  };
}
