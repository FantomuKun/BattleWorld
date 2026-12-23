// Loader page: 1. the real, mixed set of files; 2. a list with a broken file (a blob, nothing is stored in assets/models).
import { Mesh, MeshBasicMaterial, Object3D } from 'three';
import ASSETS from '../../src/data/assets.json' with { type: 'json' };
import { createStage } from '../../src/engine/renderer.js';
import { assets, createAssets } from '../../src/engine/assets.js';

const steps = [], out = {};
const t0 = performance.now();
await assets.preload((f, id) => steps.push([f, id]));
out.ms = Math.round(performance.now() - t0);
out.total = ASSETS.length; out.missing = [...assets.missing]; out.failed = [...assets.failed]; out.steps = steps.length; out.last = steps.at(-1)[0]; out.rising = steps.every((s, i) => i === 0 || s[0] > steps[i - 1][0]);
out.parts = Object.fromEntries(ASSETS.map((a) => { const p = assets.get(a.id); return [a.id, Object.keys(p).filter((k) => p[k])]; }));
out.pivot = assets.get('pickup_chest').lid?.userData.pivot;
const again = assets.preload((f) => { out.again = f; }); await again;

const url = (name) => performance.getEntriesByType('resource').map((r) => r.name).find((n) => new RegExp(`${name}[^/]*\\.glb$`).test(n));
const junk = URL.createObjectURL(new Blob([new Uint8Array(400).fill(7)])), good = url('enemy_quark');
const short = URL.createObjectURL(new Blob([(await (await fetch(good)).arrayBuffer()).slice(0, 900)]));
const pick = (id) => ASSETS.find((a) => a.id === id);
const broken = createAssets([pick('enemy_quark'), pick('enemy_gluon'), pick('enemy_ant'), pick('enemy_proton')], new Map([['enemy_quark.glb', junk], ['enemy_gluon.glb', short], ['enemy_proton.glb', good]]));
const seen = []; await broken.preload((f) => seen.push(f));
out.broken = { failed: broken.failed.map((f) => f.id), missing: [...broken.missing], last: seen.at(-1), steps: seen.length, usable: ['enemy_quark', 'enemy_gluon', 'enemy_ant', 'enemy_proton'].map((id) => broken.get(id).body.attributes.position.count > 0) };

// picture: chest closed, half open, open, then the two placeholders for the broken files and a real model
const stage = createStage(document.getElementById('game')); stage.renderer.setClearColor('#949494'); stage.resize(); stage.cam.follow(0, 0);
const material = new MeshBasicMaterial({ vertexColors: true }), chest = assets.get('pickup_chest');
[0, 0.9, 1.9].forEach((open, i) => {
  const root = new Object3D(), lid = new Mesh(chest.lid, material);
  lid.position.fromArray(chest.lid.userData.pivot); lid.rotation.x = -open; root.add(new Mesh(chest.base, material), lid); root.position.set(-2.4 + i * 2.4, 0, -2); root.scale.setScalar(1.8); root.rotation.x = 0.7; stage.scene.add(root);
});
['enemy_quark', 'enemy_gluon', 'enemy_proton'].forEach((id, i) => { const m = new Mesh(broken.get(id).body, material); m.position.set(-2.4 + i * 2.4, 0, 2); m.scale.setScalar(1.5); stage.scene.add(m); });
stage.scene.updateMatrixWorld(true); stage.render();
// the hinge line stays where it is, the front edge rises
const lid = new Mesh(chest.lid, material); lid.position.fromArray(chest.lid.userData.pivot); lid.rotation.x = -1.2; lid.updateMatrixWorld(true);
const v = chest.lid.attributes.position; let front = 0, back = 0; for (let i = 0; i < v.count; i++) { if (v.getZ(i) > v.getZ(front)) front = i; if (Math.hypot(v.getY(i), v.getZ(i)) < Math.hypot(v.getY(back), v.getZ(back))) back = i; }
const p = lid.position.clone(), world = (i) => p.clone().set(v.getX(i), v.getY(i), v.getZ(i)).applyMatrix4(lid.matrixWorld);
out.hinge = { frontRise: world(front).y - (v.getY(front) + chest.lid.userData.pivot[1]), backMove: world(back).distanceTo(p.clone().set(v.getX(back), v.getY(back), v.getZ(back)).add(lid.position)) };
(function loop() { stage.render(); requestAnimationFrame(loop); })();
window.result = out; document.body.dataset.ready = '1';
