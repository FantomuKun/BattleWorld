import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFS, DEF_BY_ID, SHOT } from '../../src/systems/attacks/defs.js';
import DATA from '../../src/data/attacks.json' with { type: 'json' };
import { lab, near, DT } from './helpers.js';

const ids = (g) => new Set(g.hits.map((h) => h.id));
/** Dummies on spokes around the player. */
function field(g, max = 8, step = 0.8, spokes = 12) {
  for (let s = 0; s < spokes; s++) for (let r = 1.2; r <= max; r += step) g.dummy(Math.sin(s / spokes * 2 * Math.PI) * r, Math.cos(s / spokes * 2 * Math.PI) * r);
}
/** Largest distance at which a circle of 12 dummies is hit. */
function reach(id, size) {
  let best = 0;
  for (let r = 1; r < 26; r += 0.4) {
    const g = lab(id, { stats: { size } });
    for (let a = 0; a < 12; a++) g.dummy(Math.sin(a * Math.PI / 6) * r, Math.cos(a * Math.PI / 6) * r);
    g.go(1.7);
    if (g.hits.length) best = r;
  }
  return best;
}
const CROSSING = new Set(['Clone', 'Fleet', 'Armed Nef']);     // cross the screen: no reach of their own

test('table: 15 attacks and 18 fusions, percent from the data', () => {
  assert.equal(DATA.base.length, 15); assert.equal(DATA.fusions.length, 18); assert.equal(DEFS.length, 33);
  for (const a of [...DATA.base, ...DATA.fusions]) assert.equal(DEF_BY_ID[a.id].pct, a.dmg_pct_skills / 100);
});

for (const d of DEFS) {
  test(`${d.id}: hits, scales with attack speed and size`, () => {
    const a = lab(d.id); field(a); a.go(6);
    assert.ok(a.hits.length > 0, 'no hit');
    for (const h of a.hits) assert.ok(h.amount <= 100 * d.pct + 1e-6 && h.amount > 0, `amount ${h.amount}`);
    assert.ok(a.hits.some((h) => near(h.amount, 100 * d.pct)), 'full damage never dealt');

    const b = lab(d.id, { stats: { atkSpeed: 2 } }); field(b); b.go(6);
    if (CROSSING.has(d.id)) {
      const casts = (stats) => { const g = lab(d.id, { stats }); g.dummy(3, 0); let n = 0, last = -1; for (let k = 0; k < 720; k++) { g.go(DT); const S = g.run.shots; for (let i = 0; i < S.n; i++) if (S.age[i] <= DT * 1.01 && S.kind[i] !== SHOT.bounce) { if (last !== k) n++; last = k; } } return n; };
      const one = casts({}), two = casts({ atkSpeed: 2 });
      assert.ok(two >= one * 1.8, `casts ${one} -> ${two}`);
    } else assert.ok(b.hits.length > a.hits.length * 1.5, `attack speed: ${a.hits.length} -> ${b.hits.length}`);

    if (CROSSING.has(d.id)) {
      const c = lab(d.id, { stats: { size: 1.8 } }), c1 = lab(d.id); field(c, 16); field(c1, 16); c.go(3); c1.go(3);
      assert.ok(c.hits.length > c1.hits.length, 'size has no effect');
    } else {
      const r1 = reach(d.id, 1), r2 = reach(d.id, 1.8);
      assert.ok(r2 > r1 * 1.5 && r2 < r1 * 2, `reach ${r1} -> ${r2}`);
    }
  });
}

const count = (id, seconds, setup, opts) => { const g = lab(id, opts); setup(g); g.go(seconds); return g; };
const deg = (h) => Math.round(Math.atan2(h.x, h.z) * 180 / Math.PI);
const polar = (g, a, r) => g.dummy(Math.sin(a * Math.PI / 180) * r, Math.cos(a * Math.PI / 180) * r);
const every15 = (r) => (l) => { for (let a = -165; a <= 180; a += 15) polar(l, a, r); };

test('Projectile: one shot per 0.55 s at the nearest enemy, +1 per projectile', () => {
  const g = count('Projectile', 5.5 - DT, (l) => { l.near = l.dummy(2, 0); l.far = l.dummy(-6, 0); });
  assert.equal(g.hits.filter((h) => h.id === g.near).length, 10); assert.equal(g.hits.filter((h) => h.id === g.far).length, 0);
  const m = count('Projectile', 5.5 - DT, (l) => { l.dummy(3, 0); l.dummy(-4, 0); l.dummy(0, 5); }, { stats: { projectiles: 3 } });
  assert.equal(ids(m).size, 3);
  assert.equal(count('Projectile', 3, (l) => l.dummy(9, 0)).hits.length, 0, 'out of range');
});
test('Aura: tick every 0.4 s inside 2.2 m only', () => {
  const g = count('Aura', 4 - DT, (l) => { l.in = l.dummy(2, 0); l.dummy(2.8, 0); });
  assert.equal(g.hits.length, 10); assert.ok(g.hits.every((h) => h.id === g.in));
});
test('Clone: stays inside the screen and bounces', () => {
  const g = lab('Clone'); g.dummy(3, 1);
  let turns = 0, vx = 0, vz = 0; const S = g.run.shots;
  for (let k = 0; k < 230; k++) {
    g.go(DT);
    if (!S.n) continue;
    assert.equal(S.kind[0], SHOT.clone);
    assert.ok(Math.abs(S.x[0]) <= g.run.view.halfW + 0.2 && Math.abs(S.z[0]) <= g.run.view.halfH + 0.2);
    if (vx * S.vx[0] < 0 || vz * S.vz[0] < 0) turns++;
    vx = S.vx[0]; vz = S.vz[0];
  }
  assert.ok(turns >= 2, `turns ${turns}`);
});
test('Bounce: first target plus 4 jumps, each to another enemy', () => {
  const g = count('Bounce', 1.15, (l) => { for (let k = 0; k < 7; k++) l.dummy(1.5 + k * 0.9, 0); });
  assert.equal(g.hits.length, 5); assert.equal(ids(g).size, 5);
});
test('Orbit: 6 balls at 2.3 m, one hit per enemy every 0.5 s', () => {
  const g = count('Orbit', 6, (l) => { l.on = l.dummy(2.3, 0); l.dummy(4, 0); });
  assert.ok(g.hits.length > 3 && g.hits.every((h) => h.id === g.on));
  for (let k = 1; k < g.hits.length; k++) assert.ok(g.hits[k].t - g.hits[k - 1].t >= 0.5 - 1e-5);
  assert.equal(g.run.attackStates[DEF_BY_ID.Orbit.index].count, 6);
});
test('Breath front, Tail behind, Wings on both sides', () => {              // the player looks along +z = 0 degrees
  const angles = (id) => [...new Set(count(id, 0.5, every15(2.5)).hits.map(deg))].sort((a, b) => a - b);
  assert.deepEqual(angles('Breath'), [-30, -15, 0, 15, 30]);
  assert.ok(angles('Tail').every((a) => Math.abs(a) >= 145)); assert.ok(angles('Tail').length >= 5);
  const w = angles('Wings'); assert.ok(w.every((a) => Math.abs(Math.abs(a) - 90) <= 30)); assert.ok(w.some((a) => a > 0) && w.some((a) => a < 0));
});
test('Tentacle: two arms sweep the sides, once per swing', () => {
  const g = count('Tentacle', 1.1, every15(3));
  const hit = g.hits.map(deg);
  assert.equal(new Set(hit).size, hit.length, 'double hit in one swing');
  assert.ok(hit.includes(90) && hit.includes(-90)); assert.ok(!hit.includes(0) && !hit.includes(180));
  assert.ok(g.hits.at(-1).t - g.hits[0].t > 0.2, 'the swing takes time');
});
test('Rapid Fire: about 5.5 shots per second, spread over nearby targets', () => {
  const g = count('Rapid Fire', 3.6, (l) => { l.dummy(2, 0); l.dummy(-2.5, 0); l.dummy(0, 3); });
  assert.ok(g.hits.length >= 18 && g.hits.length <= 20, `${g.hits.length}`); assert.equal(ids(g).size, 3);
});
test('Pulse: wave reaches near enemies first and pushes 1 m', () => {
  const g = lab('Pulse'); const a = g.dummy(1, 0), b = g.dummy(3.5, 0); g.run.freezeT = 1e9;
  for (let k = 0; k < 120; k++) g.game.step(DT);
  assert.deepEqual(g.hits.map((h) => h.id), [a, b]); assert.ok(g.hits[1].t > g.hits[0].t + 0.1);
  assert.ok(Math.abs(g.run.enemies.x[g.idx(b)] - 4.5) < 0.05, `x ${g.run.enemies.x[g.idx(b)]}`);
});
test('Ring: only the line at 4.5 m', () => {
  const g = count('Ring', 1.7, (l) => { l.dummy(2.5, 0); l.line = l.dummy(4.5, 0); l.dummy(6, 0); });
  assert.equal(g.hits.length, 3); assert.ok(g.hits.every((h) => h.id === g.line));
});
test('Sharp Shot: needle goes through 3 enemies', () => {
  const g = count('Sharp Shot', 0.85, (l) => { for (let k = 0; k < 5; k++) l.dummy(2 + k * 1.5, 0); });
  assert.equal(g.hits.length, 3); assert.equal(ids(g).size, 3);
});
test('Fleet: 3 gliders cross the whole screen', () => {
  const g = lab('Fleet'); g.dummy(3, 0); g.go(DT);
  assert.equal(g.run.shots.n, 3);
  let min = 0, max = 0; for (let k = 0; k < 170; k++) { g.go(DT); for (let i = 0; i < g.run.shots.n; i++) { min = Math.min(min, g.run.shots.x[i]); max = Math.max(max, g.run.shots.x[i]); } }
  assert.ok(min < -g.run.view.halfW && max > g.run.view.halfW);
});
test('Ray and Helios: 4 diagonal cones that rotate, Helios wider', () => {
  const g = count('Ray', DT, every15(3)), first = g.hits.map(deg);
  for (const a of [45, 135, -45, -135]) assert.ok(first.includes(a)); for (const a of [0, 90, -90, 180]) assert.ok(!first.includes(a));
  assert.ok(count('Ray', 2.3, (l) => polar(l, 0, 3)).hits.length > 0, 'cones do not rotate');
  assert.ok(count('Helios', DT, every15(3)).hits.length > g.hits.length);
});

test('Bastion: closed all round, longer in front than behind', () => {
  const g = count('Bastion', 0.5, (l) => { for (let a = -150; a <= 180; a += 30) polar(l, a, 3); l.f = polar(l, 0, 4.2); l.b = polar(l, 180, 4.2); });
  const s = ids(g); assert.equal(s.size, 13); assert.ok(s.has(g.f) && !s.has(g.b));
});
test('Armed Nef: gliders fire bouncing shots', () => {
  const g = lab('Armed Nef'); for (let k = -3; k <= 3; k++) g.dummy(k * 1.2, 2);
  let balls = 0; for (let k = 0; k < 160; k++) { g.go(DT); for (let i = 0; i < g.run.shots.n; i++) if (g.run.shots.kind[i] === SHOT.bounce) balls++; }
  assert.ok(balls > 0); assert.ok(g.hits.some((h) => near(h.amount, 100)) && g.hits.some((h) => near(h.amount, 250)));
});
test('Radiation: ring radius pulses, cones inside', () => {
  const g = lab('Radiation'); g.dummy(2.1, 2.1); const st = g.run.attackStates[DEF_BY_ID.Radiation.index]; let lo = 9, hi = 0;
  for (let k = 0; k < 120; k++) { g.go(DT); lo = Math.min(lo, st.r); hi = Math.max(hi, st.r); }
  assert.ok(hi - lo > 1.4); assert.ok(g.hits.length > 0);
});
test('Barrage Fire: continuous needles that pierce', () => {
  const g = count('Barrage Fire', 1.8, (l) => { for (let k = 0; k < 3; k++) l.dummy(2 + k * 1.5, 0); });
  assert.ok(g.hits.length >= 24, `${g.hits.length}`);
});
test('Repulsion: tentacles push 1.5 m', () => {
  const g = lab('Repulsion'); const a = g.dummy(2, 0); g.run.freezeT = 1e9; for (let k = 0; k < 60; k++) g.game.step(DT);
  const E = g.run.enemies, i = g.idx(a); assert.ok(Math.abs(Math.hypot(E.x[i] - 2, E.z[i]) - 1.5) < 0.05);
});
test('Impact Salvo: shock wave around the impact', () => {
  const g = count('Impact Salvo', 0.2, (l) => { l.dummy(3, 0); l.side = l.dummy(3, 0.9); l.dummy(3, 3); });
  assert.equal(ids(g).size, 2); assert.ok(ids(g).has(g.side)); assert.ok(g.fx.some((f) => f.attackId === 'Impact Salvo'));
});
test('Burst: balls orbit and shoot outwards', () => {
  const g = count('Burst', 4, (l) => { for (let a = 0; a < 360; a += 10) polar(l, a, 6); });
  assert.ok(g.hits.length > 0 && g.hits.every((h) => Math.hypot(h.x, h.z) > 5));
});
test('Citadel: bastion plus aura, plates stop boss shots', () => {
  const g = count('Citadel', 0.9, (l) => l.dummy(2, 0));
  assert.ok(g.hits.some((h) => near(h.amount, 200)) && g.hits.some((h) => near(h.amount, 40)));
  let through = 0;
  for (let k = 0; k < 72; k++) {
    const l = lab('Citadel'), X = l.run.enemyShots, i = X.add(), a = k * 5 * Math.PI / 180;
    X.x[i] = Math.sin(a) * 4; X.z[i] = Math.cos(a) * 4; X.vx[i] = -Math.sin(a) * 5; X.vz[i] = -Math.cos(a) * 5; X.r[i] = 0.15; X.life[i] = 4; X.dmg[i] = 10;
    l.bus.on('playerHit', () => through++); l.go(1.5);
  }
  assert.ok(through > 5 && through < 50, `${through} of 72 shots reach the player`);
});
test('Stasis Field: half speed inside the ring', () => {
  const walk = (id) => { const g = lab(id); g.run.stats.atk = 0; g.dummy(4, 0); g.go(1, { pin: false }); return 4 - g.run.enemies.x[0]; };
  assert.ok(Math.abs(walk([]) - 2) < 0.02); assert.ok(walk('Stasis Field') < 1.15);
});
test('Sentinel: gliders circle and shoot', () => {
  assert.ok(count('Sentinel', 4, (l) => l.dummy(3.1, 0)).hits.some((h) => near(h.amount, 400)));       // touch
  const far = count('Sentinel', 4, (l) => l.dummy(6.5, 0)).hits; assert.ok(far.length > 3 && far.every((h) => near(h.amount, 100)));  // shots
});
test('Bar, Cross, Cardinal: 2 / 4 / 4 hits per turn, Cardinal adds cones', () => {
  const turns = (id) => count(id, 4 - DT, (l) => polar(l, 30, 2.5)).hits;
  assert.equal(turns('Bar').length, 4); assert.equal(turns('Cross').length, 8);
  const c = turns('Cardinal'); assert.equal(c.filter((h) => near(h.amount, 250)).length, 8); assert.ok(c.some((h) => near(h.amount, 75)));
});
test('Laser: beam hits the line, turns to a new target with limited speed', () => {
  const g = lab('Laser'); g.dummy(2, 0); g.dummy(6, 0); g.dummy(0, 5); g.go(0.4);
  assert.equal(ids(g).size, 2);
  const l = lab('Laser'); const a = l.dummy(3, 0); l.go(0.1); l.run.enemies.x[l.idx(a)] = -3; l.go(0.2);
  const st = l.run.attackStates[DEF_BY_ID.Laser.index]; assert.ok(Math.abs(st.a - Math.PI / 2) < 60 * Math.PI / 180);
});
test('Knock: ball bounces and pushes 1 m', () => {
  const g = lab('Knock'); for (let k = 0; k < 6; k++) g.dummy(2 + k, 0); g.run.freezeT = 1e9; for (let k = 0; k < 60; k++) g.game.step(DT);
  assert.equal(g.hits.length, 5); assert.ok(Math.hypot(g.run.enemies.x[0] - 2, g.run.enemies.z[0]) > 0.5);
});
test('Volley: fan of 5 piercing projectiles', () => {
  const g = lab('Volley'); g.dummy(4, 0); g.go(DT);
  assert.equal(g.run.shots.n, 5); assert.ok(g.run.shots.hits.slice(0, 5).every((h) => h === 3));
});
test('Irradiation: also damages the area between the cones', () => {
  const at = (id) => count(id, DT, (l) => polar(l, 0, 2)).hits.length;
  assert.equal(at('Radiation'), 0); assert.equal(at('Irradiation'), 1);
});
test('fusion frees the state of its ingredients', () => {
  const g = lab(['Orbit', 'Projectile']); g.dummy(3, 0); g.go(1);
  g.run.attacks.length = 0; g.run.attacks.push({ id: 'Burst' }); g.go(DT);
  assert.equal(g.run.attackStates[DEF_BY_ID.Orbit.index].active, false); assert.equal(g.run.attackStates[DEF_BY_ID.Burst.index].active, true);
});
