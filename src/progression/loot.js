// Drops, pickups and bonus orbs (GDD 5.1). Heal and chest only emit an event; the game core acts on it (TECH_SPEC 3.3a).
import { PROGRESSION as P } from '../config/progression.js';
import { createPool } from '../core/pools.js';
import { addXp } from './xp.js';
import { isCapped } from './stats.js';
import { enemyInfo, enemyXp } from './enemyInfo.js';
import { ITEMS } from './data/items.js';

const L = P.loot;
export const PICKUP = { xpSmall: 0, xpMedium: 1, xpLarge: 2, heal: 3, magnet: 4, chest: 5, orbSmall: 6, orbBig: 7, gear: 8 };
export const PICKUP_KINDS = Object.keys(PICKUP);
const EVENT_KIND = ['xp', 'xp', 'xp', 'heal', 'magnet', 'chest', 'orbSmall', 'orbBig', 'gear'];
export const ORB_STATS = Object.keys(L.orbValue);
const SMALL_STATS = ORB_STATS.filter((s) => L.orbValue[s][1] > 0);
const ITEM_OF = new Map(ITEMS.map((it, i) => [it.source, i]));   // enemy id -> index into ITEMS

// pull: 0 = lies still, 1 = flies to the player, 2 = magnet speed. ref: orb stat index or item index.
export const createPickups = () => createPool(L.maxPickups, { x: 'f32', z: 'f32', px: 'f32', pz: 'f32', value: 'f64', kind: 'u8', pull: 'u8', ref: 'i32', age: 'f32' });

const payload = { kind: '', value: 0, x: 0, z: 0, stat: '', item: '', duplicate: false };

export function spawnPickup(run, kind, x, z, value = 0, ref = -1, pull = 0) {
  const p = run.pickups;
  let i = p.add();
  if (i < 0) {
    if (kind <= PICKUP.xpLarge) {                        // full: put the XP into an existing gem instead of losing it
      for (let j = 0; j < p.n; j++) if (p.kind[j] <= PICKUP.xpLarge) { p.value[j] += value; return j; }
      return -1;
    }
    for (let j = 0; j < p.n; j++) if (p.kind[j] <= PICKUP.xpLarge) { i = j; break; }   // rare drops replace a gem
    if (i < 0) return -1;
  }
  p.x[i] = p.px[i] = x; p.z[i] = p.pz[i] = z; p.value[i] = value; p.kind[i] = kind; p.pull[i] = pull; p.ref[i] = ref; p.age[i] = 0;
  return i;
}

// Call before the enemy is removed from its pool. enemyIndex -1 = the boss in run.boss.
export function onKill(run, enemyIndex, rng) {
  const boss = enemyIndex < 0, src = boss ? run.boss : run.enemies;
  if (!src) return;
  const type = boss ? src.typeId : src.type[enemyIndex], x = boss ? src.x : src.x[enemyIndex], z = boss ? src.z : src.z[enemyIndex];
  const scatter = boss ? 1.6 : 0.25, pull = boss ? 1 : 0;   // boss loot flies to the player: the world changes right after
  const drop = (kind, value, ref) => {
    const a = rng() * Math.PI * 2;
    spawnPickup(run, kind, x + Math.cos(a) * scatter, z + Math.sin(a) * scatter, value, ref, pull);
  };
  let roll = rng();
  for (const g of L.gem) { if (roll < g.chance) { drop(PICKUP[g.kind], enemyXp(type) * g.mult); break; } roll -= g.chance; }
  if (rng() < (boss ? L.heal.bossChance : L.heal.chance)) drop(PICKUP.heal);
  if (rng() < L.magnet.chance) drop(PICKUP.magnet);
  if (rng() < (boss ? L.chest.bossChance : L.chest.chance)) drop(PICKUP.chest);
  const item = ITEM_OF.get(enemyInfo(type)?.id);
  if (item !== undefined) {
    const chance = boss && ITEMS[item].slot === 'matrix' ? L.gear.bossMatrixChance : L.gear.chance;
    if (rng() < chance + run.stats.loot) drop(PICKUP.gear, 0, item);
  }
}

function placeOrb(run, kind, stat, min, max, rng) {
  const p = run.player;
  let x = 0, z = 0;
  for (let t = 0; t < 12; t++) {
    const a = rng() * Math.PI * 2, d = min + (max - min) * rng();
    x = p.x + Math.cos(a) * d; z = p.z + Math.sin(a) * d;
    if (Math.abs(x) <= L.arenaHalf && Math.abs(z) <= L.arenaHalf) break;
  }
  x = Math.max(-L.arenaHalf, Math.min(L.arenaHalf, x)); z = Math.max(-L.arenaHalf, Math.min(L.arenaHalf, z));
  return spawnPickup(run, kind, x, z, L.orbValue[ORB_STATS[stat]][kind === PICKUP.orbBig ? 0 : 1], stat);
}

// Three big orbs per phase. Stats that are neither collected nor already on the map come first.
function spawnBigOrbs(run, rng) {
  const p = run.pickups, open = [];
  for (let s = 0; s < ORB_STATS.length; s++) {
    let used = run.runBonuses.bigOrbs.has(ORB_STATS[s]);
    for (let i = 0; i < p.n && !used; i++) used = p.kind[i] === PICKUP.orbBig && p.ref[i] === s;
    if (!used) open.push(s);
  }
  for (let k = 0; k < L.orbBig.perPhase; k++) {
    const stat = open.length ? open.splice(Math.floor(rng() * open.length), 1)[0] : Math.floor(rng() * ORB_STATS.length);
    placeOrb(run, PICKUP.orbBig, stat, L.orbBig.min, L.orbBig.maxDist, rng);
  }
}

function spawnSmallOrb(run, rng) {
  const p = run.pickups, { x, z } = run.player;
  let count = 0, far = -1, farD = 30 * 30;
  for (let i = 0; i < p.n; i++) {
    if (p.kind[i] !== PICKUP.orbSmall) continue;
    count++;
    const d = (p.x[i] - x) ** 2 + (p.z[i] - z) ** 2;
    if (d > farD) { farD = d; far = i; }
  }
  if (count >= L.orbSmall.max) { if (far < 0) return; p.remove(far); }   // orbs left far behind make room for reachable ones
  placeOrb(run, PICKUP.orbSmall, ORB_STATS.indexOf(SMALL_STATS[Math.floor(rng() * SMALL_STATS.length)]), L.orbSmall.min, L.orbSmall.maxDist, rng);
}

function collect(run, i, bus) {
  const p = run.pickups, kind = p.kind[i], ref = p.ref[i];
  payload.kind = EVENT_KIND[kind]; payload.value = p.value[i]; payload.x = p.x[i]; payload.z = p.z[i];
  payload.stat = ''; payload.item = ''; payload.duplicate = false;
  p.remove(i);
  if (kind <= PICKUP.xpLarge) {
    payload.value *= run.stats.xpGain;
    addXp(run, payload.value, bus);
  } else if (kind === PICKUP.heal) {
    payload.value = run.stats.maxHp * L.heal.fraction;
  } else if (kind === PICKUP.magnet) {
    for (let j = 0; j < p.n; j++) if (p.kind[j] <= PICKUP.heal) p.pull[j] = 2;
  } else if (kind === PICKUP.orbSmall || kind === PICKUP.orbBig) {
    const stat = ORB_STATS[ref], big = kind === PICKUP.orbBig;
    if (isCapped(run, stat)) { payload.value = L.orbCapFallback[big ? 0 : 1]; payload.stat = 'dmg'; } else payload.stat = stat;
    run.runBonuses[payload.stat] += payload.value;
    if (big) run.runBonuses.bigOrbs.add(stat);
    run.statsDirty = true;
  } else if (kind === PICKUP.gear) {
    payload.item = ITEMS[ref].id;
    payload.duplicate = !takeGear(run, payload.item);
  }
  bus?.emit('pickup', payload);
}

// New gear works at once and is stored at once; a duplicate becomes Endergy. Returns true for new gear.
export function takeGear(run, id) {
  if (run.meta?.owns(id) || run.gearFound.includes(id)) { run.endergyEarned += P.duplicateEndergy; return false; }
  run.gearFound.push(id);
  run.meta?.addItem(id);
  run.statsDirty = true;
  return true;
}

export function step(run, dt, bus, rng) {
  const p = run.pickups, l = run.loot, px = run.player.x, pz = run.player.z;
  while (l.phase < L.orbBig.phases.length && run.tier >= L.orbBig.phases[l.phase]) { l.phase++; spawnBigOrbs(run, rng); }
  l.orbTimer += dt;
  if (l.orbTimer >= L.orbSmall.every) { l.orbTimer -= L.orbSmall.every; spawnSmallOrb(run, rng); }

  const r2 = run.stats.pickupRadius ** 2, c2 = L.collectDist ** 2;
  for (let i = p.n - 1; i >= 0; i--) {
    if (i >= p.n) continue;                              // a listener may have emptied the pool
    p.px[i] = p.x[i]; p.pz[i] = p.z[i]; p.age[i] += dt;
    let dx = px - p.x[i], dz = pz - p.z[i], d2 = dx * dx + dz * dz;
    if (!p.pull[i] && d2 <= r2) p.pull[i] = 1;
    if (p.pull[i] && d2 > c2) {
      const d = Math.sqrt(d2), v = Math.min(d, (p.pull[i] === 2 ? L.magnetSpeed : L.pullSpeed) * run.stats.moveSpeed * dt);
      p.x[i] += (dx / d) * v; p.z[i] += (dz / d) * v;
      dx = px - p.x[i]; dz = pz - p.z[i]; d2 = dx * dx + dz * dz;
    }
    if (d2 <= c2) collect(run, i, bus);
  }
}
