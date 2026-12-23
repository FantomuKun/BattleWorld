// Attack table: percent and recipes from src/data/attacks.json, behaviour numbers from src/config/game.js.
import DATA from '../../data/attacks.json' with { type: 'json' };
import { ATTACKS } from '../../config/game.js';

const rows = [...DATA.base, ...DATA.fusions];
export const DEFS = rows.map((a, index) => ({
  index, id: a.id, fusion: !!a.from, from: a.from ?? null, bonus: a.bonus ?? null, pct: a.dmg_pct_skills / 100, ...ATTACKS[a.id],
}));
export const ATTACK_COUNT = DEFS.length;
export const DEF_BY_ID = Object.fromEntries(DEFS.map((d) => [d.id, d]));

// models for run.shots.kind
export const SHOT = { basic: 0, sharp: 1, bounce: 2, clone: 3, fleet: 4 };
export const SHOT_KINDS = Object.keys(SHOT).length;
