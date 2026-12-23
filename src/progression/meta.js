// Permanent progress: matter, Endergy, gear, unlocks, options. meta.bonus is the summed bag that computeStats reads.
import { PROGRESSION as P } from '../config/progression.js';
import { ITEMS } from './data/items.js';
import { ENDERGY_UPGRADES, ENDERGY_REPEAT } from './data/endergy.js';
import { BASE_ATTACKS } from './cards.js';
import { PICKUP, takeGear } from './loot.js';
import { createBag, addToBag, BONUS_KEYS } from './stats.js';
import { ENEMIES } from './enemyInfo.js';
import { defaultSave, defaultStorage, readSave, writeSave, ELEMENT_SLOTS } from './save.js';

const ITEM = new Map(ITEMS.map((i) => [i.id, i]));
const BOSS_TIER = new Map(ENEMIES.filter((e) => e.role === 'boss').map((e) => [e.id, e.tier]));
export const getItem = (id) => ITEM.get(id);
export const MATTER_STATS = ['atk', 'hp', 'def', 'lck'];

// v1 offers the levels up to endergyMaxPage; the endless upgrades follow their own price curve.
export const ENDERGY_SHOP = [
  ...ENDERGY_UPGRADES.map((u) => ({ ...u, prices: u.rows.filter(([page]) => page <= P.endergyMaxPage).map(([, price]) => price) }))
    .filter((u) => u.prices.length).map((u) => ({ ...u, max: u.prices.length })),
  ...ENDERGY_REPEAT.map((u) => ({ ...u, repeat: true, max: P.endergyRepeat.maxLevel })),
];
const SHOP = new Map(ENDERGY_SHOP.map((u) => [u.id, u]));

export function createMeta({ storage = defaultStorage() } = {}) {
  const meta = {
    data: defaultSave(), status: 'new', saved: true, bonus: createBag(), matrix: ITEM.get('matrix_basic'),

    load() {
      const r = readSave(storage);
      meta.data = r.data; meta.status = r.status; meta.saved = r.status !== 'unavailable';
      meta.refresh();
      return meta;
    },
    save() { meta.saved = writeSave(storage, meta.data); return meta.saved; },
    reset() { const { options } = meta.data; meta.data = defaultSave(); meta.data.options = options; meta.refresh(); meta.save(); },

    refresh() {
      const b = meta.bonus, d = meta.data, eq = d.equipped;
      for (const k of BONUS_KEYS) b[k] = 0;
      meta.matrix = ITEM.get(eq.matrix) ?? ITEM.get('matrix_basic');
      for (const id of [eq.core, eq.heart, ...eq.element]) if (id) addToBag(b, ITEM.get(id).effects);
      for (const u of ENDERGY_SHOP) if (u.effects) addToBag(b, u.effects, Math.min(meta.level(u.id), u.max));
      for (const k of MATTER_STATS) b[`${k}Pct`] += d.matterUp[k] * P.matterShop.perLevel;
    },

    // --- unlocks ---
    level: (id) => meta.data.endergyUp[id] ?? 0,
    cardChoices: () => P.cards.choices + meta.level('choice'),
    startRerolls: () => P.cards.freeRerolls + meta.level('reroll'),
    startCharges: () => ({ freeze: meta.level('freeze'), hold: meta.level('hold'), secondChance: meta.level('secondChance') }),
    hasDash: () => meta.data.bosses.length > 0,
    beatTier: (tier) => meta.data.bosses.some((id) => BOSS_TIER.get(id) === tier),
    unlockedAttacks: () => BASE_ATTACKS.filter((a) => !a.tier || meta.beatTier(a.tier)).map((a) => a.id),
    startAttacks: () => BASE_ATTACKS.filter((a) => a.can_be_starting && (!a.tier || meta.beatTier(a.tier))).map((a) => a.id),
    recordBoss(id) { if (!meta.data.bosses.includes(id)) { meta.data.bosses.push(id); meta.save(); } },

    // --- gear ---
    owns: (id) => meta.data.gear.includes(id),
    // Stores new gear and wears it if its slot is free or holds an item from a lower tier.
    addItem(id) {
      const item = ITEM.get(id), eq = meta.data.equipped;
      if (!item || meta.owns(id)) return false;
      meta.data.gear.push(id);
      if (item.slot === 'element') {
        let at = eq.element.indexOf(null);
        if (at < 0) {
          at = eq.element.reduce((lo, e, i) => (ITEM.get(e).tier < ITEM.get(eq.element[lo]).tier ? i : lo), 0);
          if (ITEM.get(eq.element[at]).tier >= item.tier) at = -1;
        }
        if (at >= 0) eq.element[at] = id;
      } else if (!eq[item.slot] || ITEM.get(eq[item.slot]).tier < item.tier) eq[item.slot] = id;
      meta.refresh(); meta.save();
      return true;
    },
    // id null empties the slot. index only matters for elements. An element that is worn elsewhere moves.
    equip(slot, id, index = 0) {
      const eq = meta.data.equipped;
      if (!(slot in eq) || (id !== null && (!meta.owns(id) || ITEM.get(id).slot !== slot))) return false;
      if (slot === 'element') {
        if (index < 0 || index >= ELEMENT_SLOTS) return false;
        const from = id === null ? -1 : eq.element.indexOf(id);
        if (from >= 0) eq.element[from] = eq.element[index];
        eq.element[index] = id;
      } else {
        if (slot === 'matrix' && id === null) return false;
        eq[slot] = id;
      }
      meta.refresh(); meta.save();
      return true;
    },

    // --- shops: price null = sold out ---
    endergyPrice(id) {
      const u = SHOP.get(id), l = meta.level(id);
      if (!u || l >= u.max) return null;
      const ref = u.repeat ? P.endergyRepeat.baseCost * P.endergyRepeat.growth ** l : u.prices[l];
      return Math.max(1, Math.round(ref * P.endergyPriceMul));
    },
    buyEndergy(id) {
      const price = meta.endergyPrice(id);
      if (price === null || meta.data.endergy < price) return false;
      meta.data.endergy -= price; meta.data.endergyUp[id] = meta.level(id) + 1;
      meta.refresh(); meta.save();
      return true;
    },
    matterPrice(stat) {
      const l = meta.data.matterUp[stat];
      return l === undefined || l >= P.matterShop.maxLevel ? null : Math.round(P.matterShop.baseCost * P.matterShop.growth ** l);
    },
    buyMatter(stat) {
      const price = meta.matterPrice(stat);
      if (price === null || meta.data.matter < price) return false;
      meta.data.matter -= price; meta.data.matterUp[stat]++;
      meta.refresh(); meta.save();
      return true;
    },

    setOption(key, value) { meta.data.options[key] = value; meta.save(); },

    // Books the result of a run once, whatever ended it. Boss gear still in the air is not lost.
    commitRun(run) {
      if (run.committed) return false;                   // initRun clears the flag: the core reuses one run object
      run.committed = true;
      const d = meta.data, r = d.records, p = run.pickups;
      for (let i = 0; p && i < p.n; i++) if (p.kind[i] === PICKUP.gear && p.pull[i]) takeGear(run, ITEMS[p.ref[i]].id);
      for (const id of run.gearFound) meta.addItem(id);
      run.endergyEarned = Math.round(run.endergyEarned);
      d.matter += run.matter; d.endergy += run.endergyEarned;
      r.runs++; if (run.phase === 'victory') r.wins++;
      r.bestTier = Math.max(r.bestTier, run.tier); r.bestLevel = Math.max(r.bestLevel, run.level);
      r.kills += run.totalKills; r.time += run.time;
      meta.save();
      return true;
    },
  };
  meta.refresh();
  return meta;
}
