// In-run display. sync() runs every frame but writes to the DOM only when a shown value changes.
import { GAME } from '../config/game.js';
import { PROGRESSION } from '../config/progression.js';
import { PICKUP, ORB_STATS } from '../progression/loot.js';
import { ENEMIES, enemyLevel, enemyHp, enemyDmg, tierEnemies } from '../progression/enemyInfo.js';
import { getItem } from '../progression/meta.js';
import { assets } from '../engine/assets.js';
import { createPortraits } from './portraits.js';
import { spread, TAG } from './radar.js';
import { h, icon, attackIcon, textCell, barCell, flagCell, hiddenCell } from './dom.js';
import { compact, clock, decimal } from './format.js';
import { T, STAT, ENEMY, ATTACK, itemName, bonus } from './strings.js';

const bandOf = (tier) => (tier <= 8 ? 0 : tier <= 14 ? 1 : 2);
// Arrows to the nearest big orbs. They keep to a wide ring, so that the fight around the player stays free.
const RADAR = 3, RADAR_M = 4.1, RADAR_NEAR = 4.5;         // arrows, ring radius and the distance below which an arrow hides (m)

/** Row of the nine big orb bonuses: lit = collected. Used by the HUD, the card screen and the pause menu. */
export function createOrbRow() {
  const cells = ORB_STATS.map((s) => h('li.orb', { title: STAT[s] }, icon(`stat-${s}`), h('span.sr', null, `${STAT[s]}: ${T.orbMissing}`)));
  const el = h('ul.orbs', { 'aria-label': T.orbs }, ...cells);
  let size = -1, set = null;
  return { el, sync(run) {
    const have = run.runBonuses?.bigOrbs;
    if (!have || (have === set && have.size === size)) return;
    set = have; size = have.size;
    ORB_STATS.forEach((s, i) => { cells[i].classList.toggle('on', have.has(s)); cells[i].lastChild.textContent = `${STAT[s]}: ${have.has(s) ? T.orbHave : T.orbMissing}`; });
  } };
}

/** Six round attack slots. */
export function createSlots() {
  const cells = Array.from({ length: PROGRESSION.cards.slots }, () => { const i = icon('atk-projectile'); return { li: h('li.slot', { title: T.emptySlot }, i), icon: i, id: null }; });
  const el = h('ul.slots', { 'aria-label': T.slots }, ...cells.map((c) => c.li));
  return { el, sync(run) {
    for (let i = 0; i < cells.length; i++) {
      const c = cells[i], id = run.attacks[i]?.id ?? null;
      if (id === c.id) continue;
      c.id = id; c.li.classList.toggle('on', id !== null); c.li.title = id ? ATTACK[id][0] : T.emptySlot;
      if (id) c.icon.show(attackIcon(id));
    }
  } };
}

export function createHud(root, game, bus, meta, { onPause }) {
  const blurAfter = (fn) => (e) => { const b = e.currentTarget; fn(); b.blur(); };      // so that Space stays the dash key
  const el = {
    tier: h('span.label'), band: h('span.label'), fillTier: h('i'), level: h('span.level'), gain: h('span.gain'), time: h('b'), kills: h('b'),
    foesA: h('ul.foes'), foesB: h('ul.foes'), status: h('span.status'), toasts: h('div.toasts', { role: 'status', 'aria-live': 'polite' }),
    fillHp: h('i'), hp: h('span'), fillXp: h('i'), matter: h('span'), endergy: h('span.gold'), stats: h('p.stats'), fillDash: h('i'),
    freezeText: h('span'), holdText: h('span'),
  };
  const foesBox = h('div.foes-box', { id: 'foes' }, el.foesA, el.foesB);
  const toggle = h('button.square', { 'aria-label': T.foesHint, title: T.foesHint, 'aria-controls': 'foes', onclick: blurAfter(() => showFoes(foesBox.hidden)) }, icon('ui-foes'));
  const pause = h('button.square.pause', { 'aria-label': T.pauseHint, title: T.pauseHint, onclick: blurAfter(onPause) }, icon('ui-pause'));
  const freeze = h('button.round', { 'aria-label': T.freezeHint, title: T.freezeHint, onclick: blurAfter(() => game.useFreeze()) }, el.freezeText);
  const hold = h('button.round', { 'aria-label': T.holdHint, title: T.holdHint, onclick: blurAfter(() => game.useHold()) }, el.holdText);
  const dashButton = h('button.round.dash-button', { 'aria-label': T.dashHint, title: T.dashHint, onpointerdown: (e) => { e.preventDefault(); game.requestDash(); } }, icon('ui-dash'));
  const tierBar = h('div.bar.tier-bar', { role: 'group', 'aria-label': T.tierProgress }, el.fillTier);
  const hpBar = h('div.bar.hp-bar', { role: 'group', 'aria-label': T.playerHp }, el.fillHp, el.hp);
  const slots = createSlots(), orbs = createOrbRow(), portraits = createPortraits(assets);     // the models are loaded before the interface is built
  const dashBar = h('div.dash-bar', null, el.fillDash, h('span', null, T.dash));
  const arrows = Array.from({ length: RADAR }, () => {
    const pointer = icon('ui-arrow', 'pointer'), stat = icon('stat-dmg'), dist = h('span'), tag = h('div.radar-tag', null, stat, dist), box = h('div.radar', { hidden: true }, pointer, tag);
    return { box, pointer, stat, tag, dist: textCell(dist, (m) => `${m}\u00a0m`), hide: hiddenCell(box), ref: -1, angle: -999, on: false };
  });

  const hud = h('div.hud', { hidden: true },
    h('div.column.top', null,
      h('div.labels', null, el.tier, el.status, el.band), tierBar,
      h('div.row', null, h('div.levels', null, el.level, el.gain), h('span.fact', null, icon('ui-time'), el.time), h('span.fact', null, icon('ui-kills'), el.kills), toggle, pause),
      foesBox, el.toasts),
    h('div.centre', { 'aria-hidden': 'true' }, dashBar, ...arrows.map((a) => a.box)),
    h('div.column.bottom', null,
      orbs.el,
      h('div.row.slots-row', null, h('div.side', null, freeze), slots.el, h('div.side', null, hold, dashButton)),
      hpBar, h('div.bar.xp-bar', { role: 'group', 'aria-label': T.xpProgress }, el.fillXp),
      h('div.row.wallet', null, el.matter, el.endergy), el.stats));
  root.append(hud);
  addEventListener('resize', onResize);

  const set = {
    tier: textCell(el.tier), band: textCell(el.band), level: textCell(el.level, (v) => T.level(compact(v))), time: textCell(el.time, clock), kills: textCell(el.kills, compact),
    matter: textCell(el.matter, (v) => `${T.matter} ${compact(v)}`), endergy: textCell(el.endergy, (v) => `${T.endergy} ${compact(v)}`),
    status: textCell(el.status), tierBar: barCell(el.fillTier), hpBar: barCell(el.fillHp), xpBar: barCell(el.fillXp), dash: barCell(el.fillDash),
    lowHp: flagCell(hpBar, 'low'), dashHide: hiddenCell(dashBar), dashBtn: hiddenCell(dashButton), dashReady: flagCell(dashBar, 'ready'),
    freezeHide: hiddenCell(freeze), holdHide: hiddenCell(hold), freezeOff: flagCell(freeze, 'used'), holdOff: flagCell(hold, 'used'),
    freezeText: textCell(el.freezeText, (s) => (s > 0 ? `${s}\u00a0s` : T.freeze)), holdText: textCell(el.holdText, (s) => (s > 0 ? `${s}\u00a0s` : T.hold)),
    gain: textCell(el.gain, (n) => (n > 0 ? T.levelGain(compact(n)) : '')), hidden: hiddenCell(hud),
  };
  const shown = { tier: -1, path: undefined, boss: null, hpNow: -1, hpMax: -1, atk: -1, hp: -1, def: -1, lck: -1 };
  let gained = 0, gainUntil = 0, ppm = 0, viewW = 0, viewHalf = 0, viewH = 0, freezeSeen = false, holdSeen = false;

  function showFoes(open) { foesBox.hidden = !open; toggle.setAttribute('aria-expanded', String(open)); }
  showFoes(innerHeight >= 700);

  const foeRow = (e) => {
    const boss = e.role === 'boss';
    return h(`li.foe${boss ? '.boss' : ''}`, null, h('span.figure', null, portraits.get(e.id) ?? null, icon(`role-${e.role}`, portraits.get(e.id) ? 'role' : '')),
      h('div', null, h('strong', null, boss ? `${T.bossTag} ${ENEMY[e.id]}` : `${T.level(compact(enemyLevel(e)))} ${ENEMY[e.id]}`),
        h('small', null, T.foeStats(enemyHp(e), enemyDmg(e)))));
  };
  portraits.ready.then((ok) => { if (!ok) shown.tier = -1; });      // no pictures: build the rows again with role icons
  function syncFoes(run) {
    const boss = run.boss !== null;
    if (run.tier === shown.tier && run.path === shown.path && boss === shown.boss) return;
    shown.tier = run.tier; shown.path = run.path; shown.boss = boss;
    const regular = (tier) => tierEnemies(tier, run.path).filter((e) => e.role !== 'boss');
    el.foesA.replaceChildren(...regular(run.tier).map(foeRow), ...(boss ? tierEnemies(run.tier, run.path).filter((e) => e.role === 'boss').map(foeRow) : []));
    const before = run.tier > 1 ? regular(run.tier - 1) : [];
    el.foesB.replaceChildren(...before.map(foeRow)); el.foesB.hidden = before.length === 0;
  }

  // The pointer turns to the true direction; neighbours make room for each other.
  // The tilt of 75 degrees squeezes the vertical axis by sin(75) = 0.966 (TECH_SPEC 3.3a, 9).
  const radar = { index: new Int32Array(RADAR), far: new Float64Array(RADAR), owner: new Int32Array(RADAR), angle: new Float64Array(RADAR), place: new Float64Array(RADAR), order: new Int32Array(RADAR), rx: 0, up: 0, down: 0 };
  function syncRadar(run) {
    const p = run.pickups, px = run.player.x, pz = run.player.z, R = radar;
    // up: below the enemy list, down: above the slots; the sides make up for a flat ring on low screens
    const ring = Math.min(Math.max(RADAR_M * ppm, 100), viewHalf - 34), up = Math.min(ring, 132, viewH / 2 - 125), down = Math.min(ring, viewH / 2 - 125), rx = ring + 2 * (ring - down);
    let n = 0, changed = false;
    if (rx !== R.rx || up !== R.up || down !== R.down) { R.rx = rx; R.up = up; R.down = down; changed = true; }
    for (let i = 0; p && i < p.n; i++) {                     // the nearest ones; an orb that has an arrow keeps it until another one is 1 m nearer
      if (p.kind[i] !== PICKUP.orbBig) continue;
      const dx = p.x[i] - px, dz = p.z[i] - pz, d = Math.sqrt(dx * dx + dz * dz);
      if (d < RADAR_NEAR) continue;
      let key = d;
      for (let k = 0; k < RADAR; k++) if (arrows[k].on && arrows[k].ref === p.ref[i]) key = d - 1;
      if (n === RADAR && key >= R.far[n - 1]) continue;
      let k = n < RADAR ? n++ : n - 1;
      for (; k > 0 && R.far[k - 1] > key; k--) { R.far[k] = R.far[k - 1]; R.index[k] = R.index[k - 1]; }
      R.far[k] = key; R.index[k] = i;
    }
    R.owner.fill(-1);                                        // every orb keeps its arrow, new ones take what is free
    for (let k = 0; k < n; k++) for (let o = 0; o < RADAR; o++) if (R.owner[o] < 0 && arrows[o].on && arrows[o].ref === p.ref[R.index[k]]) { R.owner[o] = R.index[k]; R.index[k] = -1; break; }
    for (let k = 0; k < n; k++) for (let o = 0; o < RADAR && R.index[k] >= 0; o++) if (R.owner[o] < 0) { R.owner[o] = R.index[k]; R.index[k] = -1; }
    let c = 0;                                               // angle, place: one entry per visible arrow, in the order of the arrows
    for (let o = 0; o < RADAR; o++) {
      const a = arrows[o], i = R.owner[o], on = i >= 0;
      if (a.on !== on) { a.on = on; a.hide(!on); changed = true; }
      if (!on) continue;
      const dx = p.x[i] - px, dz = p.z[i] - pz, angle = Math.round(Math.atan2(dx, -dz * 0.966) * 57.2958 / 2) / 28.6479;     // steps of 2 degrees
      a.dist(Math.round(Math.sqrt(dx * dx + dz * dz)));
      if (a.ref !== p.ref[i]) { a.ref = p.ref[i]; a.stat.show(`stat-${ORB_STATS[a.ref]}`); }
      if (a.angle !== angle) { a.angle = angle; a.pointer.style.transform = `rotate(${(angle * 57.2958).toFixed(0)}deg)`; changed = true; }
      R.angle[c++] = angle;
    }
    if (!changed) return;
    spread(c, R.angle, R.order, R.place, rx, up);
    for (let o = 0, k = 0; o < RADAR; o++) {
      const a = arrows[o];
      if (!a.on) continue;
      const place = R.place[k++], x = Math.sin(place), y = -Math.cos(place);
      a.box.style.transform = `translate(${(x * rx).toFixed(1)}px, ${(y * (y < 0 ? up : down)).toFixed(1)}px)`;
      a.tag.style.transform = `translate(-50%, -50%) translate(${(-x * TAG.inX).toFixed(1)}px, ${(-y * TAG.inY).toFixed(1)}px)`;
    }
  }

  function toast(text) {
    const node = h('p.toast', null, text);
    el.toasts.append(node);
    while (el.toasts.childElementCount > 3) el.toasts.firstChild.remove();
    setTimeout(() => node.remove(), 2400);
  }

  const off = [
    bus.on('levelUp', (e) => { gained += e.gained; gainUntil = performance.now() + 1000; }),
    bus.on('pickup', (e) => {
      if (e.kind === 'orbSmall' || e.kind === 'orbBig') toast(bonus(e.stat, e.value));
      else if (e.kind === 'gear') { const name = itemName(getItem(e.item)); toast(e.duplicate ? T.duplicate(name) : T.newGear(name)); } else if (e.kind === 'magnet') toast(T.magnet);
    }),
    bus.on('playerHit', () => { hpBar.classList.remove('hit'); requestAnimationFrame(() => hpBar.classList.add('hit')); }),
    bus.on('runStart', () => { gained = 0; el.toasts.replaceChildren(); freezeSeen = holdSeen = false; shown.tier = -1; }),
  ];

  function resize(run) {
    viewW = run.view.halfW; ppm = innerWidth / 2 / viewW; viewHalf = Math.min(innerWidth, innerHeight) / 2; viewH = innerHeight;
    dashBar.style.transform = `translate(-50%, ${(1.31 * ppm).toFixed(1)}px)`;
  }
  function onResize() { ppm = 0; }                       // measured again in the next sync

  return {
    el: hud, toast,
    setInert(on) { hud.inert = on; },
    sync(run) {
      const idle = run.phase === 'idle';
      set.hidden(idle);
      if (idle || !run.stats) return;
      const s = run.stats, boss = run.boss;
      if (ppm === 0 || run.view.halfW !== viewW) resize(run);

      if (boss) {
        const i = boss.index, e = run.enemies, alive = i >= 0 && i < e.n;   // read fresh: swap-remove moves the boss
        set.tier(bossName(boss.typeId)); set.tierBar((alive ? e.hp[i] : boss.hp) / (alive ? e.maxHp[i] : boss.maxHp));
      } else { set.tier(tierName(run.tier)); set.tierBar(run.kills / run.killTarget); }
      set.band(T.band[bandOf(run.tier)]);
      set.status(run.holdT > 0 ? holdLabel(Math.ceil(run.holdT)) : run.enrage.dmg > 1 ? rageLabel(run.enrage.dmg) : '');
      set.level(run.level); set.time(Math.floor(run.time)); set.kills(run.totalKills);
      if (gained && performance.now() > gainUntil) gained = 0;
      set.gain(gained);
      syncFoes(run); slots.sync(run); orbs.sync(run); syncRadar(run);

      const hp = Math.max(0, Math.ceil(run.player.hp)), max = Math.ceil(s.maxHp);
      if (hp !== shown.hpNow || max !== shown.hpMax) { shown.hpNow = hp; shown.hpMax = max; el.hp.textContent = `${compact(hp)} / ${compact(max)}`; }
      set.hpBar(run.player.hp / s.maxHp); set.lowHp(run.player.hp < s.maxHp * 0.3); set.xpBar(run.xp / run.xpNext);
      set.matter(Math.floor(meta.data.matter + (run.committed ? 0 : run.matter))); set.endergy(Math.floor(meta.data.endergy + (run.committed ? 0 : run.endergyEarned)));
      if (s.atk !== shown.atk || s.hp !== shown.hp || s.def !== shown.def || s.lck !== shown.lck) {
        shown.atk = s.atk; shown.hp = s.hp; shown.def = s.def; shown.lck = s.lck;
        el.stats.textContent = `${STAT.atk} ${compact(s.atk)}\u00a0\u00a0 ${STAT.hp} ${compact(s.hp)}\u00a0\u00a0 ${STAT.def} ${compact(s.def)}\u00a0\u00a0 ${STAT.lck} ${compact(s.lck)}`;
      }

      set.dashHide(!run.dashReady); set.dashBtn(!run.dashReady);
      const dash = 1 - run.player.dashCd / GAME.player.dash.cooldown;
      set.dash(dash); set.dashReady(dash >= 1);
      freezeSeen ||= run.charges.freeze > 0 || run.freezeT > 0; holdSeen ||= run.charges.hold > 0 || run.holdT > 0;
      set.freezeHide(!freezeSeen); set.holdHide(!holdSeen);
      set.freezeOff(run.charges.freeze <= 0 && run.freezeT <= 0); set.holdOff(run.charges.hold <= 0 && run.holdT <= 0);
      set.freezeText(Math.ceil(run.freezeT)); set.holdText(Math.ceil(run.holdT));
    },
    dispose() { off.forEach((f) => f()); hud.remove(); removeEventListener('resize', onResize); },
  };
}

// Cached labels: the same string object comes back while nothing changes.
let lastTier = -1, tierText = '', lastBoss = -1, bossText = '', lastRage = -1, rageText = '', lastHold = -1, holdText = '';
function tierName(t) { if (t !== lastTier) { lastTier = t; tierText = T.tier(t); } return tierText; }
function bossName(id) { if (id !== lastBoss) { lastBoss = id; bossText = T.boss(ENEMY[typeof id === 'number' ? ENEMIES[id].id : id]); } return bossText; }
function rageLabel(f) { const v = Math.round(f * 10); if (v !== lastRage) { lastRage = v; rageText = T.enrage(decimal(v / 10)); } return rageText; }
function holdLabel(s) { if (s !== lastHold) { lastHold = s; holdText = T.holding(s); } return holdText; }
