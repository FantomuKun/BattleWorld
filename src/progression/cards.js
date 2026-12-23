// Card choice after a tier or from a chest: attacks, stats with rarity, and possible fusions on top (GDD 4.4).
import ATTACKS from '../data/attacks.json' with { type: 'json' };
import { PROGRESSION as P } from '../config/progression.js';
import { computeStats, isCapped } from './stats.js';

const C = P.cards;
const STAT_IDS = Object.keys(C.stats);
// Bonus names in the recipes -> stat key of the big orb
const BONUS = { Size: 'size', '+1 Projectile': 'projectiles', Resilience: 'resilience', 'Attack Speed': 'atkSpeed', Damage: 'dmg',
  'Crit Chance': 'crit', Speed: 'moveSpeed', XP: 'xp' };
export const FUSIONS = ATTACKS.fusions.map((f) => ({ id: f.id, from: f.from, orbs: f.bonus ? f.bonus.split(' + ').map((b) => BONUS[b]) : [] }));
export const BASE_ATTACKS = ATTACKS.base;

const owns = (run, id) => run.attacks.some((a) => a.id === id);
export const hasIngredients = (run, f) => f.from.every((id) => owns(run, id));
export const possibleFusions = (run) => FUSIONS.filter((f) => !owns(run, f.id) && hasIngredients(run, f)
  && f.orbs.every((o) => run.runBonuses.bigOrbs.has(o)));

export function rarityWeights(r) { return C.rarities.map((x) => x.c0 + x.c1 * r + x.c2 * r * r); }
export function rollRarity(r, rng) {
  let sum = 0;
  for (const x of C.rarities) sum += x.c0 + x.c1 * r + x.c2 * r * r;
  let t = rng() * sum;
  for (const x of C.rarities) { t -= x.c0 + x.c1 * r + x.c2 * r * r; if (t < 0) return x; }
  return C.rarities[0];
}

const take = (list, rng) => list.splice(Math.floor(rng() * list.length), 1)[0];

function drawCards(run, meta, count, rng) {
  const attacks = run.attacks.length < C.slots ? meta.unlockedAttacks().filter((id) => !owns(run, id)) : [];
  const stats = STAT_IDS.filter((id) => !isCapped(run, id));
  const r = run.stats.lck / run.level, cards = [];
  while (cards.length < count && (attacks.length || stats.length)) {
    if (attacks.length && (!stats.length || rng() < C.attackChance)) { cards.push({ kind: 'attack', id: take(attacks, rng), rarity: null, value: 0 }); continue; }
    const id = take(stats, rng), rarity = id === 'projectiles' ? null : rollRarity(r, rng);
    cards.push({ kind: 'stat', id, rarity: rarity?.id ?? null, value: C.stats[id] * (rarity?.mult ?? 1) });
  }
  for (const f of possibleFusions(run)) cards.push({ kind: 'fusion', id: f.id, rarity: null, value: 0, from: f.from });
  return cards;
}
const cardCount = (meta, source) => (source === 'chest' ? C.chestChoices : meta.cardChoices());

export function open(run, meta, source, rng) {
  run.choice = { source, cards: drawCards(run, meta, cardCount(meta, source), rng), rerolls: run.rerolls };
  return run.choice;
}
export function reroll(run, meta, rng) {
  if (!run.choice || run.rerolls <= 0) return false;
  run.rerolls--;
  open(run, meta, run.choice.source, rng);
  return true;
}
export function apply(run, meta, card) {
  if (card.kind === 'attack') {
    if (run.attacks.length < C.slots && !owns(run, card.id)) run.attacks.push({ id: card.id });
  } else if (card.kind === 'fusion') {
    const f = FUSIONS.find((x) => x.id === card.id);
    if (!f || !hasIngredients(run, f)) return;           // a stale card must not eat attacks
    const at = Math.min(...f.from.map((id) => run.attacks.findIndex((a) => a.id === id)));
    const rest = run.attacks.filter((a) => !f.from.includes(a.id));
    rest.splice(at, 0, { id: f.id });
    run.attacks.length = 0; run.attacks.push(...rest);   // keep the array identity, views may hold it
  } else {
    run.runBonuses[card.id] += card.value;
  }
  run.choice = null;
  computeStats(run, meta);
}
