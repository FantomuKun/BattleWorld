// Primitive stand-ins in target size, two tones from the palette. Front is +Z, lowest point y = 0 (see docs/ASSETS.md for the exceptions).
import { BoxGeometry, Color, ConeGeometry, CylinderGeometry, DodecahedronGeometry, Float32BufferAttribute, IcosahedronGeometry,
         OctahedronGeometry, SphereGeometry, TorusGeometry } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import ENEMIES from '../data/enemies.json' with { type: 'json' };

const ROLE = new Map(ENEMIES.map((e) => [e.id, e.role]));
const YELLOW = ['#F7D358', '#C9A63A'], LIGHT = ['#DCDCDC', '#8C8C8C'], MID = ['#8C8C8C', '#434343'], DARK = ['#434343', '#0A0A0A'], WHITE = ['#FFFFFF', '#DCDCDC'];
const color = new Color();

// Upper half in the first tone, lower half in the second; faceted normals.
function paint(geometry, [top, bottom]) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry;
  g.deleteAttribute('uv'); g.computeVertexNormals(); g.computeBoundingBox();
  const p = g.attributes.position, mid = (g.boundingBox.min.y + g.boundingBox.max.y) / 2, out = [];
  for (let i = 0; i < p.count; i += 3) {
    const y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3;
    color.set(y >= mid ? top : bottom);
    for (let k = 0; k < 3; k++) out.push(color.r, color.g, color.b);
  }
  g.setAttribute('color', new Float32BufferAttribute(out, 3));
  return g;
}
const join = (...parts) => mergeGeometries(parts);
const ball = (tones, detail = 1, r = 1) => paint(new IcosahedronGeometry(r, detail), tones);
const ring = (tones, r, tube) => paint(new TorusGeometry(r, tube, 6, 20).rotateX(Math.PI / 2), tones);

function shape(a) {
  const { id, category } = a, role = ROLE.get(id);
  if (role === 'swarm') return ball(LIGHT);
  if (role === 'fast') return paint(new ConeGeometry(0.6, 2, 6).rotateX(Math.PI / 2), MID);
  if (role === 'tank') return join(paint(new DodecahedronGeometry(1), DARK), ball(YELLOW, 1, 0.45).translate(0, 0.75, 0));
  if (role === 'boss') return join(ball(DARK, 2, 0.7), ring(YELLOW, 0.88, 0.12), ball(WHITE, 1, 0.22).translate(0, 0.45, 0.45));
  if (category === 'player') return join(ball(YELLOW, 3, 0.5), ring(['#FFE68A', '#C9A63A'], a.size_m / 2 - 0.03, 0.03));   // core always 1.0 m
  if (id === 'weapon_bar') return paint(new BoxGeometry(6, 0.3, 0.45), YELLOW);
  if (id === 'weapon_shield_plate') return paint(new BoxGeometry(1, 0.5, 0.16), YELLOW);
  if (id === 'proj_clone') return paint(new BoxGeometry(1, 1, 1), YELLOW);
  if (id === 'proj_fleet' || id === 'proj_sharp') return paint(new ConeGeometry(id === 'proj_sharp' ? 0.25 : 0.8, 2, 4).rotateX(Math.PI / 2), YELLOW);
  if (id === 'proj_enemy') return join(ball(DARK, 1), ball(WHITE, 1, 0.5).translate(0, 0.7, 0));
  if (category === 'weapon') return ball(YELLOW, 1);
  if (id === 'pickup_heal') return join(paint(new BoxGeometry(2, 0.6, 0.7), WHITE), paint(new BoxGeometry(0.7, 0.6, 2), WHITE), ball(YELLOW, 1, 0.45).translate(0, 0.2, 0));
  if (id === 'pickup_magnet') return paint(new TorusGeometry(0.7, 0.3, 6, 12, Math.PI).rotateX(-Math.PI / 2), DARK);
  if (id.startsWith('pickup_xp')) return paint(new OctahedronGeometry(1), id.endsWith('large') ? YELLOW : LIGHT);
  if (id.startsWith('pickup_orb')) return join(ball(YELLOW, 2, 0.75), ring(WHITE, 0.88, 0.12));
  if (id === 'pickup_gear_matrix') return paint(new BoxGeometry(1, 1, 1), YELLOW);
  if (id === 'pickup_gear_core') return ball(YELLOW, 0);
  if (id === 'pickup_gear_heart') return paint(new ConeGeometry(0.8, 1.6, 4).rotateX(Math.PI), YELLOW);
  if (id === 'pickup_gear_element') return paint(new CylinderGeometry(1, 1, 0.5, 6), YELLOW);
  if (id.startsWith('tile_')) return paint(new TorusGeometry(1.6, 0.03, 3, 4).rotateX(Math.PI / 2), MID);
  if (id.startsWith('border_')) return paint(new BoxGeometry(4, 0.8, 0.5), DARK);
  return paint(new DodecahedronGeometry(1), MID);        // props
}

const CENTRED = /^(proj_|weapon_bar$|weapon_tentacle)/;
export function placeholder(a) {
  const out = { body: null, shell: null, base: null, lid: null };
  if (a.id === 'pickup_chest') {
    const s = a.size_m;
    out.base = paint(new BoxGeometry(s, s * 0.42, s * 0.64).translate(0, s * 0.21, 0), DARK);
    out.lid = paint(new BoxGeometry(s, s * 0.22, s * 0.64).translate(0, s * 0.11, s * 0.32), YELLOW);
    out.lid.userData.pivot = [0, s * 0.42, -s * 0.32];
    return out;
  }
  const g = shape(a);
  g.computeBoundingBox();
  const { min, max } = g.boundingBox, k = a.size_m / Math.max(max.x - min.x, max.z - min.z);
  g.scale(k, k, k);
  if (a.id.startsWith('tile_')) g.translate(0, -max.y * k, 0);
  else if (!CENTRED.test(a.id)) g.translate(0, -min.y * k, 0);
  g.computeBoundingSphere();
  out.body = g;
  return out;
}
