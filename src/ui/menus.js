// Entity, Endergy shop, matter shop and options. All four read and write through meta.
import { computeStats, createRunBonuses, createStats } from '../progression/stats.js';
import { ENDERGY_SHOP, MATTER_STATS, getItem } from '../progression/meta.js';
import { enemyInfo } from '../progression/enemyInfo.js';
import { PROGRESSION } from '../config/progression.js';
import { h, icon } from './dom.js';
import { compact, decimal, percent } from './format.js';
import { T, STAT, STAT_SHORT, ENEMY, ENDERGY_TEXT, itemName, bonus } from './strings.js';
import { confirmButton } from './screens.js';

const PCT = '\u00a0%';
const SHORT_EFFECT = { atkFlat: ['ATK', ''], hpFlat: ['HP', ''], defFlat: ['DEF', ''], lckFlat: ['LCK', ''], atkPct: ['ATK', PCT], hpPct: ['HP', PCT], defPct: ['DEF', PCT], lckPct: ['LCK', PCT] };
const SHOP_ICON = { reroll: 'stat-lck', choice: 'ui-chest', hold: 'ui-time', freeze: 'atk-stasis_field', secondChance: 'stat-hp', projectile: 'stat-projectiles', repeatDmg: 'stat-dmg', repeatCritDmg: 'stat-critDmg', repeatLife: 'stat-life' };
const FONT_LICENSE = new URL('../../assets/fonts/OpenSans-LICENSE.txt', import.meta.url).href;      // the build ships it along with the font
export function itemLines(it) {
  if (it.perLevel) return [`+${it.perLevel.atk} ATK / +${it.perLevel.hp} HP / +${it.perLevel.def} DEF / +${it.perLevel.lck} LCK ${T.perLevel}`];
  return Object.entries(it.effects).map(([k, v]) => { if (k === 'projectiles') return bonus(k, v); const [name, unit] = SHORT_EFFECT[k] ?? [STAT[k], PCT]; return `+${decimal(v)}${unit} ${name}`; });
}

export function createMenus({ screens, game, meta, setOption, options, toast }) {
  const run = game.run, running = () => run.phase !== 'idle' && !run.committed;
  // Only for shops: a paid upgrade fills up the health it adds. Gear goes through game.gearChanged(), or changing it back and forth would heal.
  const bought = () => { if (running()) run.statsDirty = true; };       // the core recomputes in its next step

  // Stats of the running run, or those a new run would start with.
  const currentStats = () => computeStats({ level: running() ? run.level : 1, runBonuses: running() ? run.runBonuses : createRunBonuses(), stats: createStats() }, meta);

  function header(active) {
    const tab = (id) => h(`button.tab${id === active ? '.on' : ''}${id === 'endergy' ? '.gold' : ''}`, { 'aria-current': id === active ? 'page' : null, onclick: () => swap(id) }, T[id]);
    return h('div.menu-head', null, h('nav.tabs', { 'aria-label': T.menu }, tab('endergy'), tab('matter'), tab('entity')),
      h('div.purse', null, h('span', null, `${T.matter} ${compact(Math.floor(meta.data.matter))}`), h('span.gold', null, `${T.endergy} ${compact(Math.floor(meta.data.endergy))}`)));
  }
  const footer = () => h('div.menu-foot', null, h('button.wide', { onclick: () => screens.close() }, T.back));
  const show = (name, body) => screens.open(name, T[name], h('div.menu', null, header(name), body, footer()), { cls: '.solid', onBack: () => screens.close() });
  function swap(id) { if (screens.is(id)) return; screens.close(); api[id](); screens.top().el.querySelector('.tab.on').focus(); }

  // Rebuilds the open menu and keeps scroll position and focus.
  function redraw(name, key) {
    const scroll = screens.top().el.scrollTop;
    screens.close(); api[name]();
    const el = screens.top().el;
    el.scrollTop = scroll;
    (el.querySelector(`[data-key="${key}"]:not([disabled])`) ?? el.querySelector('.tab.on')).focus({ preventScroll: true });
  }

  function statPanel() {
    const s = currentStats(), small = { atkSpeed: percent(s.atkSpeed), crit: percent(s.crit), critDmg: percent(s.critDmg), dmg: percent(s.dmg), resilience: percent(s.resilience), life: percent(s.life),
      leech: percent(s.leech), moveSpeed: percent(s.moveSpeed), projectiles: decimal(s.projectiles), size: percent(s.size), xp: percent(s.xpGain) };
    const pair = (k, v, names) => h('div', { title: STAT[k] }, h('dt', null, names[k]), h('dd', null, v));
    return h('div.panel.stat-panel', null, h('dl.main', null, ...MATTER_STATS.map((k) => pair(k, compact(s[k]), STAT))), h('dl.small', null, ...Object.entries(small).map(([k, v]) => pair(k, v, STAT_SHORT))));
  }

  function gearCard(slot, id, index) {
    const it = id ? getItem(id) : null, element = slot === 'element';
    return h(`button.gear${element ? '.half' : ''}${it ? '.on' : ''}`, { 'data-key': `${slot}${index}`, onclick: () => pick(slot, index) }, h('span.gear-icon', null, icon(`slot-${slot}`)),
      h('span.gear-text', null, element ? null : h('small', null, T.slot[slot]), h('strong', null, it ? itemName(it) : T.empty), ...(it ? itemLines(it).map((l) => h('span.line', null, l)) : [])));
  }

  function pick(slot, index) {
    const eq = meta.data.equipped, now = slot === 'element' ? eq.element[index] : eq[slot];
    const owned = meta.data.gear.map(getItem).filter((i) => i.slot === slot).sort((a, b) => b.tier - a.tier);
    const done = (id) => { meta.equip(slot, id, index); game.gearChanged(); screens.close(); redraw('entity', `${slot}${index}`); };
    const row = (it) => {
      const src = it.source ? enemyInfo(it.source) : null, worn = slot === 'element' ? eq.element.includes(it.id) : eq[slot] === it.id;
      return h(`button.gear${it.id === now ? '.on' : ''}`, { 'data-item': it.id, onclick: () => done(it.id) }, h('span.gear-icon', null, icon(`slot-${slot}`)),
        h('span.gear-text', null, src ? h('small', null, T.dropsFrom(ENEMY[src.id], src.tier)) : null, h('strong', null, itemName(it)), ...itemLines(it).map((l) => h('span.line', null, l)), worn ? h('span.badge', null, T.worn) : null));
    };
    const list = owned.map(row);
    screens.open('pick', T.chooseGear(T.slot[slot]), h('div.menu', null, h('div.list', null, ...(list.length ? list : [h('p.hint', null, T.noItems)])),
      h('div.menu-foot', null, slot !== 'matrix' && now ? h('button.wide', { onclick: () => done(null) }, T.takeOff) : null, h('button.wide', { onclick: () => screens.close() }, T.back))),
    { cls: '.solid', onBack: () => screens.close(), first: list[0] });
  }

  // Shop row: name, description, level, price button.
  function offer({ screen, key, iconId, name, text, level, max, price, purse, unit, buy }) {
    const sold = price === null;
    return h(`div.offer${sold ? '.sold' : ''}`, null, icon(iconId), h('div.offer-text', null, h('strong', null, name), h('span.line', null, text)), h('span.owned', null, max > 99 ? String(level) : T.owned(level, max)),
      h('button.price', { 'data-key': key, disabled: sold || purse < price, 'aria-label': sold ? `${name}: ${T.soldOut}` : `${name}: ${T.buyFor(compact(price), unit)}`, onclick() { if (buy()) { bought(); redraw(screen, key); } } }, sold ? T.soldOut : compact(price)));
  }

  const api = {
    entity() {
      const eq = meta.data.equipped, worn = eq.element.filter(Boolean).length;
      show('entity', h('div.entity', null, statPanel(), gearCard('matrix', eq.matrix, 0), gearCard('core', eq.core, 0), gearCard('heart', eq.heart, 0),
        h('h3', null, T.elements(worn)), h('div.elements', null, ...eq.element.map((id, i) => gearCard('element', id, i)))));
    },
    endergy() {
      const row = (u) => offer({ screen: 'endergy', key: u.id, iconId: SHOP_ICON[u.id] ?? `stat-${u.id}`, name: ENDERGY_TEXT[u.id][0], text: ENDERGY_TEXT[u.id][1],
        level: meta.level(u.id), max: u.max, price: meta.endergyPrice(u.id), purse: meta.data.endergy, unit: T.endergy, buy: () => meta.buyEndergy(u.id) });
      show('endergy', h('div.shop', null, h('p.hint', null, T.endergyIntro), ...ENDERGY_SHOP.filter((u) => !u.repeat).map(row), h('h3', null, T.repeatTitle), ...ENDERGY_SHOP.filter((u) => u.repeat).map(row)));
    },
    matter() {
      const { perLevel, maxLevel } = PROGRESSION.matterShop;
      show('matter', h('div.shop', null, h('p.hint', null, T.matterIntro), ...MATTER_STATS.map((k) => {
        const level = meta.data.matterUp[k];
        return offer({ screen: 'matter', key: k, iconId: `stat-${k}`, name: STAT[k], text: `+${level * perLevel}${PCT}, ${T.next} +${(level + 1) * perLevel}${PCT}`, level, max: maxLevel,
          price: meta.matterPrice(k), purse: meta.data.matter, unit: T.matter, buy: () => meta.buyMatter(k) });
      })));
    },
    options() {
      const o = options();
      const toggle = (key, label, hint) => h('label.option', null, h('span', null, h('strong', null, label), hint ? h('span.line', null, hint) : null),
        h('input.switch', { type: 'checkbox', role: 'switch', 'data-option': key, checked: o[key], onchange: (e) => setOption(key, e.target.checked) }));
      const quality = h('fieldset.option', null, h('legend', null, T.quality), h('div.segments', null, ...Object.entries(T.qualities).map(([id, name]) => h('label', null,
        h('input', { type: 'radio', name: 'quality', value: id, checked: o.quality === id, onchange: () => setOption('quality', id) }), h('span', null, name)))));
      const volume = h('label.option', null, h('strong', null, T.volume), h('input.slider', { type: 'range', min: '0', max: '100', step: '5', value: String(Math.round(o.volume * 100)), oninput: (e) => setOption('volume', Number(e.target.value) / 100) }));
      screens.open('options', T.options, h('div.menu', null, toggle('reduceFx', T.reduceFx, T.reduceFxHint), quality, volume, toggle('muted', T.muted),
        running() ? null : confirmButton(T.reset, T.resetSure, () => { meta.reset(); toast(T.resetDone); }), h('a.credits', { href: FONT_LICENSE, target: '_blank', rel: 'noopener' }, T.credits), footer()), { cls: '.solid', onBack: () => screens.close() });
    },
  };
  return api;
}
