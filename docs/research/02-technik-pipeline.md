# 02 – Technik & Asset-Pipeline

Stand: 2026-12-23. Autor: Research-Agent 2.

**Kennzeichnung:** **[VERIFIZIERT]** = in diesem Container ausgeführt. **[DOKUMENTIERT]** = nur aus Quelle/Source belegt (URL unter „Quellen“, `[Qn]`). **[VORSCHLAG]** = eigene Einschätzung, nicht gemessen.

**Messumgebung:** Linux (Ubuntu 24.04), 4 Cores, 15 GB RAM, keine GPU (WebGL = SwiftShader), Node 22.24.0, Python 3.13.

---

## 1. Empfohlener Stack & Versionen

| Komponente | Wahl | Status |
|---|---|---|
| Blender | **5.2.6 LTS** (offizielles Tarball, nicht das `bpy`-pip-Modul) | VERIFIZIERT |
| Blender-Pfad | `/opt/blender/blender-5.2.6-linux-x64/blender`, Symlink `/usr/local/bin/blender` | VERIFIZIERT |
| Rendering-Library | `three@0.188.0` (`REVISION 188`), exakt pinnen | VERIFIZIERT |
| Renderer | **`WebGLRenderer`** (nicht `WebGPURenderer`) | VERIFIZIERT / DOKUMENTIERT [Q4] |
| Build/Dev-Server | **`vite@8.4.5`** (Node `^20.19 \|\| >=22.12`) | VERIFIZIERT |
| Sprache | Vanilla JS, ES modules, kein Framework, kein TypeScript | VORSCHLAG |
| Tests | vorinstalliertes Playwright + Chromium | VERIFIZIERT |

- **Warum 5.2 LTS statt 5.3:** 5.3.1 ist neuer, aber 5.2 bekommt LTS-Patches (5.2.6 vom Dezember 2026). Für Low-Poly-Skripte braucht es nichts aus 5.3. 5.3 wurde nicht getestet.
- **Warum Vite statt importmap:** Eine importmap muss inline stehen (`<script type="importmap" src>` ist nicht erlaubt [Q1]) und würde die Regel „kein inline JS“ brechen. Vite löst `import ... from 'three'` selbst auf. **[VERIFIZIERT]**: Im Dev-Server und im Build gab es 0 inline `<script>`, 0 `<style>`, 0 `style`-Attribute.
- **Warum nicht `WebGPURenderer`:** `onBeforeCompile` und `ShaderMaterial` werden dort nicht unterstützt [Q4]; beides nutzen wir für Hit-Flash, Wobble und Damage Numbers. Ein Performance-Vergleich wurde nicht gemessen.

### Installation Blender **[VERIFIZIERT]**

```bash
cd "$(mktemp -d)"
B=https://download.blender.org/release/Blender5.2
curl -sS -O $B/blender-5.2.6-linux-x64.tar.xz
curl -sS -O $B/blender-5.2.6.sha256
grep linux-x64 blender-5.2.6.sha256 | sha256sum -c     # cb46b4a3…cde4e  OK
mkdir -p /opt/blender && tar -xJf blender-5.2.6-linux-x64.tar.xz -C /opt/blender   # ~1.2 GB
ln -sf /opt/blender/blender-5.2.6-linux-x64/blender /usr/local/bin/blender
apt-get update && apt-get install -y libopengl0 libegl1   # zieht libegl-mesa0 mit
blender --version                                          # Blender 5.2.6 LTS
```

- Bereits vorhanden waren u. a. `libgl1 libgl1-mesa-dri libsm6 libice6 libxi6 libxext6 libxfixes3 libxrender1 libxkbcommon0 libx11-6`. Auf einem nackten Image müssten diese zusätzlich installiert werden (nicht getestet).
- `ldd` meldet weiterhin `libze_loader.so.1` (Intel oneAPI) und MaterialX-Python-Module als fehlend. Für unsere Skripte ohne Auswirkung.
- Die Installation liegt außerhalb des Repos und überlebt einen neuen Container **nicht**. Für reproduzierbare Sessions obige Zeilen in ein Setup-Skript übernehmen.

---

## 2. Ordnerstruktur **[VORSCHLAG]** (Muster mit Vite VERIFIZIERT)

```text
/
├─ index.html              # nur <link rel="stylesheet"> + <script type="module" src>
├─ style.css
├─ vite.config.js
├─ package.json            # "type": "module"
├─ src/
│  ├─ main.js
│  ├─ engine/    loop.js, assets.js, renderer.js, input.js
│  ├─ entities/  player.js, hordeView.js, projectiles.js, pickups.js
│  ├─ systems/   horde.js (Simulation ohne three-Import), spatialHash.js, spawner.js
│  └─ ui/        hud.js, levelUp.js, damageNumbers.js, ui.css
├─ assets/
│  └─ models/              # *.glb (generiert, eingecheckt)
└─ tools/
   └─ blender/  lib_asset.py, render_preview.py, assets/<name>.py
```

```js
// vite.config.js  [VERIFIZIERT: dev, build, preview]
export default {
  base: './',
  publicDir: 'assets',              // assets/models/x.glb -> URL models/x.glb
  build: { assetsInlineLimit: 0 },
};
```

Scripts: `"dev": "vite"`, `"build": "vite build"`, `"preview": "vite preview"`. CSS **nur** per `<link>` in `index.html` einbinden, nicht per JS-`import` (Vite würde im Dev-Modus `<style>` injizieren [DOKUMENTIERT, Q7]). `.blend`-Dateien und Preview-PNGs nach `tools/blender/out/` schreiben und in `.gitignore` aufnehmen.

### Preload mit Fortschrittsbalken **[VERIFIZIERT]**

```js
import { LoadingManager } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
export async function loadModels(names, onProgress) {
  const manager = new LoadingManager();
  manager.onProgress = (url, done, total) => onProgress(done / total);
  const loader = new GLTFLoader(manager);
  const list = await Promise.all(names.map((n) => loader.loadAsync(`${import.meta.env.BASE_URL}models/${n}.glb`)));
  return Object.fromEntries(names.map((n, i) => [n, list[i]]));
}
```

Der Balken (`<progress>`) zählt Dateien, nicht Bytes.

### Input **[VORSCHLAG, ungetestet]**
- Tastatur über `event.code` (`KeyW`, `ArrowUp`, …), Set gedrückter Tasten, bei `blur` leeren.
- Joystick über Pointer Events (`pointerdown/move/up/cancel`, `setPointerCapture`), deckt Maus und Touch ab; `touch-action: none` auf dem Canvas.
- Ergebnis beider Quellen in **ein** wiederverwendetes `{x, z}`-Objekt, Länge auf ≤ 1 begrenzen.
- Joystick-Position per CSSOM (`el.style.transform`) setzen ist kein inline CSS im HTML. Falls der Lead auch das verbietet: Joystick in die Szene bzw. ein Overlay-Canvas zeichnen.

---

## 3. Blender-Pipeline

### 3.1 Aufruf

```bash
blender --background --python-exit-code 1 --python tools/blender/assets/enemy_blob.py -- <outdir>
```

**Wichtig [VERIFIZIERT]:** Ohne `--python-exit-code 1` endet Blender auch bei einer Python-Exception mit Exit 0. Das Flag muss **vor** `--python` stehen; dahinter wirkt es nicht (Exit 0). Die geforderte Form `blender --background --python script.py` funktioniert; für CI/QA immer das Flag ergänzen. Argumente für das Skript stehen nach `--`.

### 3.2 Getestetes Template: Bibliothek **[VERIFIZIERT]**

`tools/blender/lib_asset.py`

```python
"""Shared helpers for headless asset scripts (tested with Blender 5.2.6 LTS)."""
import bpy, bmesh, math, os
from mathutils import Matrix, Vector

def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = 'METRIC'   # 1 BU = 1 m
    bpy.context.scene.render.fps = 30

def srgb_to_linear(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4

def hex_lin(h):
    """'#RRGGBB' (sRGB) -> linear RGBA, which is what Blender sockets/attributes expect."""
    h = h.lstrip('#')
    return tuple(srgb_to_linear(int(h[i:i+2], 16) / 255) for i in (0, 2, 4)) + (1.0,)

def material(name, hex_color=None, vertex_color=False):
    m = bpy.data.materials.new(name)          # node tree exists already; no use_nodes in 5.x
    m.use_backface_culling = True             # -> glTF doubleSided=false
    bsdf = m.node_tree.nodes['Principled BSDF']
    bsdf.inputs['Roughness'].default_value = 1.0
    bsdf.inputs['Metallic'].default_value = 0.0
    if hex_color:
        bsdf.inputs['Base Color'].default_value = hex_lin(hex_color)
        m.diffuse_color = hex_lin(hex_color)  # Workbench 'MATERIAL' colour
    if vertex_color:
        attr = m.node_tree.nodes.new('ShaderNodeVertexColor')
        attr.layer_name = 'Col'
        m.node_tree.links.new(attr.outputs['Color'], bsdf.inputs['Base Color'])
    return m

def part(bm, kind, mat_index, loc=(0,0,0), scale=(1,1,1), rot=(0,0,0), **kw):
    """Append one primitive to bm, transform baked into vertex coords."""
    M = Matrix.LocRotScale(Vector(loc), __import__('mathutils').Euler(rot), Vector(scale))
    if kind == 'ico':
        r = bmesh.ops.create_icosphere(bm, subdivisions=kw.get('sub', 2), radius=kw.get('r', 1), matrix=M)
    elif kind == 'cube':
        r = bmesh.ops.create_cube(bm, size=kw.get('size', 1), matrix=M)
    elif kind == 'cone':   # cylinder: radius1 == radius2
        r = bmesh.ops.create_cone(bm, cap_ends=True, segments=kw.get('seg', 8), radius1=kw.get('r1', 1),
                                  radius2=kw.get('r2', 0), depth=kw.get('depth', 1), matrix=M)
    verts = r['verts']
    for f in {f for v in verts for f in v.link_faces}:
        f.material_index = mat_index
        f.smooth = False
    return verts

def finish_mesh(name, bm, materials):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me); bm.free()
    for m in materials: me.materials.append(m)
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    return ob

def colors_to_attribute(ob, hex_by_slot, single_material):
    """Bake per-face-slot colours into one corner colour attribute + one material."""
    me = ob.data
    col = me.color_attributes.new(name='Col', type='BYTE_COLOR', domain='CORNER')
    for poly in me.polygons:
        c = hex_lin(hex_by_slot[poly.material_index])
        for li in poly.loop_indices:
            col.data[li].color = c        # .color = linear, .color_srgb = sRGB
    me.color_attributes.active_color = me.color_attributes['Col']
    me.materials.clear(); me.materials.append(single_material)
    for poly in me.polygons: poly.material_index = 0

def apply_and_ground(ob):
    """Apply loc/rot/scale into the mesh, then put the lowest vertex on Z=0.
    X/Y stay where the artist modelled them (origin = body axis, not bbox centre)."""
    ob.data.transform(ob.matrix_basis); ob.matrix_basis = Matrix.Identity(4)
    zmin = min(v.co.z for v in ob.data.vertices)
    ob.data.transform(Matrix.Translation((0, 0, -zmin)))
    ob.data.update()

def tri_count(ob):
    ob.data.calc_loop_triangles(); return len(ob.data.loop_triangles)

def export_glb(path, objects, animations=False):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    bpy.ops.object.select_all(action='DESELECT')
    for o in objects: o.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
    bpy.ops.export_scene.gltf(
        filepath=path, export_format='GLB', use_selection=True,
        export_yup=True, export_apply=False,         # export_apply=True would drop shape keys
        export_materials='EXPORT', export_vertex_color='MATERIAL',
        export_texcoords=False, export_normals=True,   # MeshToonMaterial needs normals
        export_animations=animations, export_animation_mode='ACTIONS',
        export_skins=True, export_morph=True,
        export_cameras=False, export_lights=False, export_extras=True)
```

### 3.3 Getestetes Template: Asset-Skript **[VERIFIZIERT]**

`tools/blender/assets/enemy_blob.py` (erzeugt 194 Dreiecke, 22 KB `.glb`)

```python
import sys, os, math, bmesh
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))
from lib_asset import *

PAL = ['#4CC35A', '#FFFFFF', '#1B1B2F', '#FF8A3D']   # slot 0 body, 1 eye, 2 pupil, 3 nose
out = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else os.path.join(HERE, 'out')

reset_scene()
bm = bmesh.new()                                      # front = -Y, up = +Z, ground = Z 0
part(bm, 'ico', 0, loc=(0, 0, 0.55), scale=(1, 0.9, 0.85), r=0.6, sub=2)
for sx in (-0.2, 0.2):
    part(bm, 'ico', 1, loc=(sx, -0.50, 0.72), r=0.14, sub=1)
    part(bm, 'ico', 2, loc=(sx, -0.62, 0.72), r=0.065, sub=1)
part(bm, 'cone', 3, loc=(0, -0.72, 0.50), rot=(math.pi / 2, 0, 0), r1=0.09, depth=0.3, seg=6)
for sx in (-0.25, 0.25):
    part(bm, 'cube', 0, loc=(sx, 0, 0.06), scale=(0.22, 0.32, 0.12))
ob = finish_mesh('enemy_blob', bm, [material(f'slot{i}', h) for i, h in enumerate(PAL)])
colors_to_attribute(ob, PAL, material('mat_vcol', vertex_color=True))
apply_and_ground(ob)

assert tri_count(ob) <= 300, f'triangle budget exceeded: {tri_count(ob)}'
assert abs(min(v.co.z for v in ob.data.vertices)) < 1e-6
os.makedirs(out, exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(out, 'enemy_blob.blend'), compress=True)
export_glb(os.path.join(out, 'enemy_blob.glb'), [ob])
print(f'OK enemy_blob tris={tri_count(ob)}')
```

### 3.4 Animationen

**Skeletal [VERIFIZIERT]** (2 Bones, Clips `Idle` und `Walk`, in three mit `AnimationMixer` abgespielt):

```python
# rig/ob existieren; Vertex Groups heißen wie die Bones; ob.parent = rig; Armature-Modifier
rig.animation_data_create()
pb = rig.pose.bones['top']; pb.rotation_mode = 'XYZ'
for aname, frames in {'Idle': [(1,0),(16,0.12),(31,0)], 'Walk': [(1,-0.3),(9,0.3),(17,-0.3)]}.items():
    act = bpy.data.actions.new(aname); act.use_fake_user = True
    rig.animation_data.action = act               # Slot entsteht beim ersten keyframe_insert
    for f, a in frames:
        pb.rotation_euler = (a, 0, 0); pb.keyframe_insert('rotation_euler', frame=f)
    tr = rig.animation_data.nla_tracks.new(); tr.name = aname
    tr.strips.new(aname, 1, act)                  # je Clip ein NLA-Track
    rig.animation_data.action = None
    pb.rotation_euler = (0, 0, 0)
export_glb(path, [rig, ob], animations=True)
```

**Shape Key [VERIFIZIERT]** (Clip `Bounce`, 1 Morph Target; auch pro Instanz mit `InstancedMesh.setMorphAt` gerendert):

```python
ob.shape_key_add(name='Basis', from_mix=False)
sq = ob.shape_key_add(name='Squash', from_mix=False)
for p in sq.data:
    p.co = (p.co.x*1.25, p.co.y*1.25, p.co.z*0.65)
for f, val in [(1,0),(8,1),(15,0)]:
    sq.value = val; sq.keyframe_insert('value', frame=f)
ob.data.shape_keys.animation_data.action.name = 'Bounce'
export_glb(path, [ob], animations=True)
```

Empfehlung: Skeletal nur für **Player und Boss**. Swarm-Gegner ohne Rig (Shader-Wobble).

### 3.5 API-Änderungen, die alte Snippets brechen (geprüft in 5.2.6)

| Alt | Neu / Verhalten | Status |
|---|---|---|
| `export_scene.gltf(export_colors=True)` | Fehler „unrecognized“. Jetzt `export_vertex_color='MATERIAL'\|'ACTIVE'\|'NAME'\|'NONE'` | VERIFIZIERT |
| `engine = 'BLENDER_EEVEE_NEXT'` (4.2–4.5) | Fehler. Wieder `'BLENDER_EEVEE'` | VERIFIZIERT |
| `action.fcurves`, `action.groups` | entfernt (slotted actions [Q2]). `anim_utils.action_get_channelbag_for_slot(act, ad.action_slot).fcurves` | VERIFIZIERT |
| `mesh.use_auto_smooth`, `auto_smooth_angle` | entfernt seit 4.1 [Q3]. `poly.smooth` / `mesh.set_sharp_from_angle()` | VERIFIZIERT (Attribut fehlt) |
| `material.use_nodes = True` | `DeprecationWarning`, Entfernung in 6.0 erwartet. Node Tree existiert bereits | VERIFIZIERT |
| Principled `'Emission'`, `'Specular'` | `'Emission Color'`, `'Specular IOR Level'` | VERIFIZIERT |
| `bpy.ops.x({'active_object': ob})` (dict override) | Fehler. `with bpy.context.temp_override(...)` | VERIFIZIERT (Fehler) |
| `create_icosphere(diameter=…)` | `radius=…` | VERIFIZIERT |
| `export_apply=True` | laut Operator-Beschreibung: **verhindert Shape-Key-Export** | DOKUMENTIERT (RNA-Description in 5.2.6) |
| Default View Transform | `AgX` – verfälscht Palettenfarben in Renders. `'Standard'` setzen | VERIFIZIERT (Default) |

Außerdem: Vertex-Farben über `mesh.color_attributes` anlegen (nicht `vertex_colors`). Möglichst `bpy.data` + `bmesh` statt `bpy.ops` (kein Kontext-Ärger headless).

### 3.6 Preview-Rendering ohne GPU **[VERIFIZIERT]** (194-Tri-Testmodell, 512×512)

| Engine | Zeit je Bild (Render / gesamter Prozess) | Ergebnis |
|---|---|---|
| **Cycles CPU**, 16 Samples | 0,5 s / 1,2 s | korrekt, Farben nah an der Palette, **Empfehlung** |
| Workbench | 0,3–1,1 s / 0,9–1,8 s | läuft (mit `EGL_BAD_MATCH`-Meldungen), eigener dunkler Hintergrund, dunklere Farben |
| EEVEE | 14–21 s / 15–22 s | läuft über llvmpipe (gleiche EGL-Meldungen), viel langsamer |

4 Ansichten (game, front, side, top) in **einem** Cycles-Prozess: 1,5 s Render, 2,0 s gesamt. Größere Modelle und Szenen dauern länger (nicht gemessen).

`tools/blender/render_preview.py` **[VERIFIZIERT]**

```python
"""blender --background FILE.blend --python-exit-code 1 --python render_preview.py -- OUT_PREFIX
Writes OUT_PREFIX_{game,front,side,top}.png (Cycles CPU)."""
import bpy, sys, math, time
from mathutils import Vector

prefix = sys.argv[sys.argv.index('--') + 1]
sc = bpy.context.scene
meshes = [o for o in sc.collection.all_objects if o.type == 'MESH']
pts = [o.matrix_world @ Vector(c) for o in meshes for c in o.bound_box]
lo, hi = Vector(map(min, zip(*pts))), Vector(map(max, zip(*pts)))
center, size = (lo + hi) / 2, max(hi - lo)

cam = bpy.data.cameras.new('cam'); cam.type = 'ORTHO'; cam.ortho_scale = size * 1.6
co = bpy.data.objects.new('cam', cam); sc.collection.objects.link(co); sc.camera = co
sun = bpy.data.lights.new('sun', 'SUN'); sun.energy = 2.5
so = bpy.data.objects.new('sun', sun); sc.collection.objects.link(so)
so.rotation_euler = (math.radians(40), math.radians(-25), 0)
sc.world = bpy.data.worlds.new('w')
bg = sc.world.node_tree.nodes['Background']
bg.inputs['Color'].default_value = (0.8, 0.8, 0.85, 1); bg.inputs['Strength'].default_value = 0.6

sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'
sc.cycles.samples = 16; sc.cycles.use_denoising = False
sc.view_settings.view_transform = 'Standard'          # default AgX shifts palette colours
sc.render.resolution_x = sc.render.resolution_y = 512

VIEWS = {'game': (0, -0.64, 0.77), 'front': (0, -1, 0), 'side': (1, 0, 0), 'top': (0, -0.001, 1)}
t = time.time()
for name, d in VIEWS.items():
    d = Vector(d).normalized()
    co.location = center + d * 10
    co.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
    sc.render.filepath = f'{prefix}_{name}.png'
    bpy.ops.render.render(write_still=True)
print(f'OK rendered {len(VIEWS)} views in {time.time() - t:.2f}s')
```

```bash
blender --background out/enemy_blob.blend --python-exit-code 1 --python render_preview.py -- out/enemy_blob
```

Der Winkel der Ansicht `game` ist ein Platzhalter (ca. 50° von oben) und muss an die Kameravorgabe der Art-Recherche angepasst werden. Cycles-Previews beurteilen **Form und Proportion**; die finale Farb-/Toon-Wirkung nur im Browser prüfen.

---

## 4. GLB-Konventionen

Geprüft durch Parsen der Datei und Laden mit `GLTFLoader` **[VERIFIZIERT]**:

| Thema | Ergebnis / Regel |
|---|---|
| Maßstab | 1 BU = 1 m = 1 three-Unit. Testmodell 1,06 m hoch in Blender und in three |
| Achsen | `export_yup=True`: Blender `(x, y, z)` → glTF `(x, z, -y)` |
| **Forward** | **In Blender Richtung −Y modellieren → in three +Z.** Nase des Testmodells bei `maxZ = +0.87` |
| Yaw im Spiel | `yaw = Math.atan2(dx, dz)` dreht +Z zum Ziel |
| Origin | Körperachse bei X=Y=0, tiefster Punkt Z=0. **Nicht** auf die Bounding-Box-Mitte zentrieren (Nase/Waffe verschiebt sonst die Drehachse) |
| Transforms | Vor Export in die Mesh-Daten backen (`apply_and_ground`). Objekt am Weltursprung modellieren |
| Material | **1 Material + Vertex Colors** (`COLOR_0`) für alles, was instanziert wird. 4 Materialien ergaben 4 Primitives = 4 Meshes = 4 Draw Calls; Vertex-Color-Variante 1 |
| Normals | **mitexportieren** (s. u.) |
| Backface | `use_backface_culling = True`, sonst `doubleSided: true` in der Datei |
| Farben | Sockets/Attribute sind **linear**: Hex immer über `hex_lin()`. Rückrechnung der `COLOR_0`-Werte aus der `.glb` ergab exakt die 4 Ausgangs-Hexcodes |
| UVs/Texturen | keine |
| Namen | `snake_case`, Objektname = Dateiname; Clips `Idle`, `Walk`, `Attack`, `Die` |
| Kompression | kein Draco/Meshopt (Testdateien 17–38 KB; Decoder wären unnötig) |

**Normals-Falle [VERIFIZIERT per Screenshot-Vergleich]:** Ohne Normals schrumpft das Testmodell von 552 auf 113 Vertices, `GLTFLoader` setzt dann `flatShading` auf *seinem* `MeshStandardMaterial`. Ersetzt man es durch `MeshToonMaterial`, fehlt das (three aktiviert Flat Shading ohne Normals nur für Lambert/Phong/Standard/Physical, siehe `WebGLPrograms.js` [Q5]) und die Modelle werden gleichmäßig dunkel. Deshalb `export_normals=True`.

`GLTFLoader` liefert `MeshStandardMaterial`. Beim Laden **ersetzen** (Toon/Lambert), nicht das Original verwenden.

---

## 5. Rendering & Shading

### 5.1 Shading: Default ist **Unlit + Rim Shade** (geändert)

> **Korrektur:** Die Art-Analyse (`01-grow-analyse.md`) zeigt flache, unbeleuchtete Formen ohne Schlagschatten. Der frühere Default „Toon“ entfällt. Aktueller Default, Vergleich und Code: **Abschnitt 11.1**.

| Variante | Einsatz jetzt |
|---|---|
| **Unlit + Rim Shade** (`ShaderMaterial`, view-space Normal) | **Default** für Gegner, Spieler, Pickups |
| Reines Unlit (`MeshBasicMaterial`) | flache Effekte: Ring, Kegel, Halos |
| Toon / Lambert / Inverted-Hull-Outline | nicht für diesen Look; in 5.2–5.4 als geprüfte Alternativen dokumentiert. **Keine Lichter, keine Shadow Maps, keine Blob Shadows** |

Normals weiterhin mitexportieren (Rim Shade braucht sie, **Smooth** Normals auf Kugeln).

### 5.2 Farbraum & Tone Mapping

`renderer.toneMapping = NoToneMapping`, `outputColorSpace` bleibt `SRGBColorSpace` (Default). Farben als Hex-String an `new Color('#…')` übergeben. Messung mit Zielfarbe `#4CC35A`, Licht frontal, `Directional = π·0.6` + `Ambient = π·0.4`:

| Tone Mapping | Basic / Toon / Lambert | Standard (roughness 1) |
|---|---|---|
| **NoToneMapping** | **#4CC35A (exakt)** | #51C25E |
| ACESFilmic | #73CA6E | #77C972 |
| AgX | #77B071 | #79B074 |
| Neutral | #33BD47 | #3ABC4C |

**[VERIFIZIERT]** Regel: Summe der auf einer voll beleuchteten Fläche wirkenden Intensität = **π** → Palettenfarbe erscheint 1:1. Mehr clippt/hellt auf, schräge Flächen sind dunkler. Bei Shader-Patches Farbmischungen nach `opaque_fragment` wirken im linearen Raum.

### 5.3 Outlines (nicht Default, siehe 5.1)

- **Empfehlung: Inverted Hull** als zweites `InstancedMesh`, das sich `instanceMatrix` mit dem Body teilt. Gemessen bei 500: Draw Calls 4→5, Tris 104k→201k, CPU-Submit unverändert (~0,3 ms). GPU-Kosten nicht messbar.
- Hull braucht **verschweißte Smooth Normals** (sonst reißt die Kontur an harten Kanten auf):

```js
const g = geo.clone();
for (const k of Object.keys(g.attributes)) if (k !== 'position') g.deleteAttribute(k);
const hull = mergeVertices(g); hull.computeVertexNormals();           // BufferGeometryUtils
// Material: MeshBasicMaterial({ color: 0x1b1b2f, side: BackSide }) + im Vertex Shader nach begin_vertex:
//   transformed += normalize(normal) * 0.04;   // `normal`, nicht `objectNormal` (fehlt bei Basic)
```

- Beobachtung: In dichten, sich durchdringenden Pulks verschwinden die Innenkonturen; nur die Silhouette bleibt. Stärkere Separation hilft.
- Post-Process (`OutlinePass` / eigener Depth-Normal-Edge-Pass): kein Geometrie-Aufschlag, aber zusätzliche Fullscreen-Passes, pixelabhängig (teuer auf Mobile); `OutlinePass` ist für ausgewählte Objekte gedacht. **[DOKUMENTIERT Q6, nicht getestet]**
- Outline als Qualitätsoption schaltbar machen.

### 5.4 Schatten (nicht Default: der Zielbild-Look hat keine Schatten)

**Empfehlung: Blob Shadows** (ein `InstancedMesh`, `CircleGeometry(0.55, 12)`, `opacity 0.25`, `depthWrite:false`).

| 500 Gegner | Draw Calls | Triangles | CPU-Submit (median) |
|---|---|---|---|
| ohne Schatten | 3 | 98k | 0,2–0,3 ms |
| Blob | 4 | 104k | 0,3 ms |
| Shadow Map 1024 (PCF, Gegner cast, Boden receive) | 4 | 195k | 0,4–0,5 ms |

**[VERIFIZIERT]** (CPU-Werte; die GPU-Kosten der Shadow Map sind hier nicht messbar.) Falls Shadow Map für Player/Boss gewünscht: `PCFShadowMap` (`PCFSoftShadowMap` wurde entfernt [Q5]). Shader-Wobble wirkt nicht im Shadow-Depth-Pass ohne eigenes `customDepthMaterial`.

---

## 6. Performance-Architektur

### 6.1 InstancedMesh für Horden

**Empfehlung:** Pro Gegnertyp **ein** `InstancedMesh` mit fester Kapazität; `mesh.count` = Anzahl lebender Gegner (dichtes Array, swap-remove beim Tod).

- **[VERIFIZIERT]** Matrizen direkt in `instanceMatrix.array` schreiben (kein `Object3D` pro Instanz), `setUsage(DynamicDrawUsage)`, `clearUpdateRanges(); addUpdateRange(0, n*16); needsUpdate = true`.
- **[VERIFIZIERT / DOKUMENTIERT Q8]** `frustumCulled = false`. Die Bounding Sphere eines `InstancedMesh` wird einmal berechnet und nicht automatisch aktualisiert; bewegte Instanzen würden sonst falsch gecullt.
- **Hit Flash [VERIFIZIERT]:** `setColorAt` **multipliziert** nur (Weiß = keine Änderung). Deshalb eigenes Instanced-Attribut `aFlash`. `instanceColor` bleibt frei für Tints (Elite etc.); dann vor dem ersten Frame für alle Instanzen setzen.
- Multi-Material: in Blender zu Vertex Colors zusammenfassen (nicht zur Laufzeit mergen).

```js
function patch(material, uniforms) {                      // [VERIFIZIERT]
  material.onBeforeCompile = (s) => {
    s.uniforms.uTime = uniforms.uTime;
    s.vertexShader = 'attribute float aFlash;\nattribute float aPhase;\nuniform float uTime;\nvarying float vFlash;\n'
      + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        vFlash = aFlash;
        float w = sin(uTime * 9.0 + aPhase);
        transformed.x += w * 0.08 * transformed.y;
        transformed.y *= 1.0 + w * 0.05;`);
    s.fragmentShader = 'varying float vFlash;\n' + s.fragmentShader.replace('#include <opaque_fragment>',
      '#include <opaque_fragment>\n gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(1.0), vFlash);');
  };
  material.customProgramCacheKey = () => 'horde';         // je Shader-Variante eigener Key
  return material;
}
```

**Animationsoptionen für Instanzen**

| Option | Bewertung |
|---|---|
| **Shader-Wobble / Squash (Phase pro Instanz)** | **Empfehlung für Swarm/Schnell/Tank.** Praktisch keine CPU-Kosten. VERIFIZIERT |
| Morph Targets per `setMorphAt` | Gut, wenn eine modellierte Pose nötig ist. CPU-Aufwand pro Instanz + `morphTexture.needsUpdate`. Darstellung VERIFIZIERT, Performance nicht gemessen |
| Vertex Animation Textures | Für echte Laufzyklen; eigener Bake-Schritt + Shader. VORSCHLAG, nicht getestet – vorerst nicht |
| `BatchedMesh` | Mehrere Geometrien in einem Draw Call (Multi-Draw), aber kein einfaches Custom-Attribut pro Instanz; bei ≤ 10 Typen unnötig. DOKUMENTIERT Q9 |
| `SkinnedMesh` je Gegner | Nein (Draw Call + Mixer pro Gegner). Nur Player/Boss |

### 6.2 Object Pooling

Alle Gegner, Projektile, Gems, Partikel und Damage Numbers werden beim Start mit Maximalkapazität angelegt. Daten als Struct-of-Arrays (`Float32Array`), „spawn“ = Index belegen, „kill“ = letzten aktiven Eintrag auf den Platz kopieren und `count--` (**alle** Attribute mitkopieren; rückwärts iterieren). Ring-Buffer für rein zeitbasierte Effekte. **[VORSCHLAG]**; Ring-Buffer VERIFIZIERT.

### 6.3 Spatial Hash Grid **[VERIFIZIERT]**

Toroidales Uniform Grid (64×64), pro Sim-Step per Counting Sort neu gebaut, keine Allokation. Zellgröße = **2 × Radius** der normalen Gegner (3×3 Nachbarzellen genügen). Große Objekte (Boss) separat prüfen oder mit größerem Suchradius abfragen. Die Welt darf unbegrenzt sein; weit entfernte Kollisionen in derselben Zelle filtert der Abstandstest.

```js
export class SpatialGrid {
  constructor(maxItems, cellSize, bits = 6) {
    this.inv = 1 / cellSize; this.bits = bits; this.mask = (1 << bits) - 1;
    this.start = new Int32Array((1 << (bits * 2)) + 1);
    this.items = new Int32Array(maxItems);
    this.cell = new Int32Array(maxItems);
  }
  key(cx, cz) { return (cx & this.mask) | ((cz & this.mask) << this.bits); }
  build(x, z, n) {
    const { start, items, cell } = this;
    start.fill(0);
    for (let i = 0; i < n; i++) {
      const k = this.key(Math.floor(x[i] * this.inv), Math.floor(z[i] * this.inv));
      cell[i] = k; start[k]++;
    }
    for (let k = 1; k < start.length; k++) start[k] += start[k - 1];
    for (let i = n - 1; i >= 0; i--) items[--start[cell[i]]] = i;
  }
}
```

> Ersetzt durch **11.6** (Kontaktring, 3 Iterationen, maximal 12 Kontakte).

Separation (erster Stand): Push `(minD - d) / d * 0.5` und maximal **16 Kontakte** pro Gegner (begrenzt den Worst Case). Projektil-Treffer nutzen dasselbe Grid.

### 6.4 Loop: Fixed Timestep **[VERIFIZIERT]**

**Empfehlung:** Simulation fest mit 60 Hz, Rendering per `requestAnimationFrame` mit Interpolation [Q10]. Deterministisch, stabile Kollisionen, korrekt auf 120/144-Hz-Displays. Pause bei Tab-Wechsel. `THREE.Clock` ist deprecated (r183) – `performance.now()`/`rAF`-Zeit oder `THREE.Timer`.

```js
export const STEP = 1 / 60;
export function createLoop(update, render) {
  let last = 0, acc = 0, raf = 0;
  function frame(now) {
    raf = requestAnimationFrame(frame);
    acc += Math.min((now - last) / 1000, 0.1);        // clamp: kein "spiral of death"
    last = now;
    while (acc >= STEP) { update(STEP); acc -= STEP; }
    render(acc / STEP);                                // alpha zwischen prev und current
  }
  const start = () => { if (!raf) { last = performance.now(); acc = 0; raf = requestAnimationFrame(frame); } };
  const stop = () => { cancelAnimationFrame(raf); raf = 0; };
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
  return { start, stop, get running() { return raf !== 0; } };
}
```

(`visibilitychange` wurde im Test durch Überschreiben von `document.hidden` simuliert. Ein Spiel-„Pause“-Zustand, z. B. Level-Up, braucht zusätzlich ein eigenes Flag, damit Tab-Rückkehr ihn nicht aufhebt.)

**Allokationsfrei:** keine `new Vector3/Matrix4/{}`, kein `map/filter/forEach`-Closure, keine Array-Literale und kein String-Bau im Loop; HUD-DOM nur bei Wertänderung schreiben.

### 6.5 Damage Numbers & Partikel

- **Damage Numbers: Instanced Quads + Canvas-Digit-Atlas** in einem `Mesh` mit `InstancedBufferGeometry` und `ShaderMaterial` (Aufsteigen/Ablauf im Shader, Ring-Buffer 600 Ziffern). **[VERIFIZIERT]**, 1 Draw Call. Nicht DOM (Layout-Kosten, Allokationen) und nicht ein `Sprite` pro Zahl (Draw Call pro Zahl). DOM nur für HUD/Menüs.
- **Partikel:** ebenso gepoolt – `InstancedMesh` mit kleinen Low-Poly-Shapes oder `Points`; Additive Blending sparsam. **[VORSCHLAG]**

### 6.6 Restart, Resize, Pixel Ratio

- **Restart:** Pools **wiederverwenden** (Zähler zurücksetzen), geladene Assets cachen, nichts neu erzeugen. Nur beim echten Abbau `geometry/material/texture.dispose()` und `InstancedMesh.dispose()`. **[VERIFIZIERT]**: nach Disposal der Prototyp-Objekte `renderer.info.memory` = 0 Geometries, 0 Textures.
- **Resize [VERIFIZIERT]** (1280×720 → 500×800):

```js
function resize() {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));   // Cap; Qualitätsstufe: 1 / 1.5 / 2
  renderer.setSize(w, h, false);                             // CSS-Größe bleibt im Stylesheet
  camera.aspect = w / h; camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(canvas); resize();
```

Canvas-CSS: `width:100vw; height:100dvh; display:block`. Im Hochformat ggf. Kameraabstand anpassen.

### 6.7 Prototyp-Messwerte **[VERIFIZIERT]**

500 bewegte, sich separierende Gegner (194 Tris, Toon, Blob Shadows, Flash, Damage Numbers), Chromium/SwiftShader, 1280×720, eingeschwungen (600 Steps), Median / p95 über 200 Frames. Timer-Auflösung im Browser 0,1 ms.

| Szenario | sim ms | sync ms | submit ms | Draw Calls | Triangles |
|---|---|---|---|---|---|
| n=100 | 0,0 / 0,1 | 0,0 / 0,1 | 0,3 / 0,4 | 4 | 21 802 |
| **n=500** | 0,1 / 0,2 | 0,0 / 0,2 | 0,3 / 0,4 | 4 | 104 202 |
| n=500 + Outline | 0,1 / 0,2 | 0,0 / 0,1 | 0,3 / 0,5 | 5 | 201 202 |
| n=500 + Shadow Map | 0,1 / 0,2 | 0,0 / 0,2 | 0,4 / 0,8 | 4 | 195 202 |
| n=1000 | 0,2 / 0,4 | 0,1 / 0,2 | 0,3 / 0,4 | 4 | 207 202 |
| n=2000 | 0,5 / 0,6 | 0,1 / 0,2 | 0,3 / 0,5 | 4 | 413 202 |

CPU-Throttling (CDP), n=500, ältere Separations-Parameter (0,35 / 8 Kontakte), median / p95:

| Faktor | sim | sync | submit |
|---|---|---|---|
| ×4 | 0,6 / 1,2 | 0,1 / 0,8 | 1,2 / 2,4 |
| ×6 | 0,6 / 1,6 | 0,1 / 1,4 | 1,6 / 2,7 |

Reine Simulation in Node (alle Gegner am Spieler = Worst Case), finale Parameter (0,5 / 16):

| n | median ms | p95 ms | mittlerer Nearest-Neighbour (Ideal 0,90 m) |
|---|---|---|---|
| 100 | 0,015 | 0,017 | 0,85 |
| 500 | 0,061 | 0,079 | 0,80 |
| 1000 | 0,160 | 0,193 | 0,77 |
| 2000 | 0,407 | 0,433 | 0,72 |

- GC: 20 000 Sim-Steps (n=500, Parameter 0,35/8) → Heap +29 KiB, **0 GC-Events**.
- Browser-Allokation gesamter Frame (Sampling Heap Profiler): **~1,4 KiB/Frame**, überwiegend three.js-intern.
- **Keine FPS-Angabe:** Software-Rendering sagt nichts über echte Hardware. Die CPU-Seite lässt bei 500 viel Reserve; Fill-Rate/GPU ist **ungeprüft**.

---

## 7. Polycount-/Draw-Call-Budget **[VORSCHLAG]** (nicht auf echter Hardware gemessen)

| Asset | Max. Triangles | Hinweis |
|---|---|---|
| Swarm / Schnell | 300 | Ziel 150–250 (Testmodell: 194) |
| Tank | 600 | |
| Boss | 3 000 | Skeletal, ≤ 20 Bones |
| Player (je Wachstumsstufe) | 2 000 | Skeletal, ≤ 20 Bones |
| Waffe / Projektil | 300 / 60 | |
| XP-Gem / Pickup | 20 / 200 | Gems instanziert |
| Deko-Prop | 300 | je Typ instanziert |
| Boden-Tile | 2–50 | keine Texturen nötig |

| Frame-Budget | Ziel | Harte Grenze |
|---|---|---|
| Draw Calls | ≤ 30 | 60 |
| Triangles (inkl. Outline/Schatten) | ≤ 300k | 500k |
| Vertex-Color-Material je instanziertem Asset | 1 | 1 |
| Shader Programs | ≤ 12 | 20 |

Hinweis: Flat Normals vervielfachen Vertices (194 Tris = 552 statt 113). Bei Vertex-Last-Problemen: Normals weglassen **und** `material.flatShading = true` nach dem Erzeugen setzen (bei Toon nicht getestet) oder `MeshLambertMaterial` nutzen.

---

## 8. QA-Messmethode

Weil es keine GPU gibt, prüft QA hier **CPU-Kosten und Zähler**, nicht FPS.

**Hook:** `?bench` startet den rAF-Loop nicht; `window.__test.bench(frames)` ruft `update`, `view.sync`, `renderer.render` einzeln mit `performance.now()` auf, danach `gl.readPixels` (damit sich keine GPU-Queue staut) und liefert Median/p95 sowie `renderer.info`. Nur in Dev/Test-Builds exponieren.

```js
chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });   // [VERIFIZIERT]
// CPU-Throttle:  cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })
// Allokationen:  HeapProfiler.startSampling({ samplingInterval: 256,
//                  includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true })
```

| Akzeptanzkriterium (Container) | Schwelle [VORSCHLAG] |
|---|---|
| Konsole | 0 errors, 0 pageerrors, 0 HTTP ≥ 400 (Warnung „GPU stall due to ReadPixels“ stammt vom Bench und ist zulässig) |
| n=500, ×4 Throttle: `sim + sync` p95 | ≤ 4 ms |
| n=500, ×4 Throttle: `submit` p95 | ≤ 4 ms |
| Draw Calls / Triangles | innerhalb Budget (Abschnitt 7) |
| `geometries`, `textures`, `programs` nach 10 Restarts | unverändert |
| Allokation | ≤ 5 KiB/Frame |
| Stress n=1000/2000 | kein Crash; `sim` p95 < 8 ms |

**Echte Hardware (Pflicht vor Abnahme des 60-FPS-Ziels, offen):** `npm run build && npm run preview -- --host`, auf Ziel-Desktop und Mittelklasse-Smartphone öffnen. Debug-Overlay (`?stats`): rAF-Delta p50/p95, Anteil Frames > 20 ms, Draw Calls, Tris, DPR. Je 60 s bei n=100 und n=500; bestanden, wenn p95 ≤ 17 ms (n=100) und ≤ 20 ms (n=500). DevTools-Performance-Trace auf GC-Spikes prüfen.

**Assets:** je Asset Exit-Code 0, `assert` auf Tri-Budget und Z=0, 4-Ansichten-Preview, plus Kontrolle im Browser.

---

## 9. Risiken

| Risiko | Gegenmaßnahme |
|---|---|
| **GPU-Performance ungeprüft** (Fill-Rate durch Transparenz-Overdraw, Hintergrund, Mobile) | Früh auf echter Hardware testen; Qualitätsstufen (DPR-Cap 1 / 1.5, Gegner-Shells opak, weniger Halos) |
| Blender-Installation geht mit dem Container verloren | Setup-Skript (Abschnitt 1) |
| Alte Blender-Snippets aus Trainingswissen | Tabelle 3.5; `--python-exit-code 1` |
| Cycles-Preview ≠ Browser-Look | Abnahme zusätzlich per Playwright-Screenshot |
| Shader-Patches hängen an three-Chunk-Namen | `three` exakt pinnen; Screenshot-Test nach Updates |
| Gegner überlappen / Balken und Zahlen verdecken dichte Pulks | Kontaktring (11.6); Balken nur kurz nach Treffer; Zahlen pro Frame begrenzen |
| Dunkle Gegner auf Space-Hintergrund unsichtbar | Helle Palette oder heller Rim in hohen Tiers (11.1) |
| Unsortierte Transparenz verschiedener Farben ist falsch geschichtet | Höhen- und `renderOrder`-Band je Gegnertyp (11.2) |
| Keine „Open Sans“ im Container; Canvas-Atlas nutzt Fallback | Font als `woff2` mitliefern, `await document.fonts.load()` vor dem Atlas-Bau |
| WebGL Context Loss auf Mobile | `webglcontextlost` abfangen (`preventDefault`), Spiel pausieren – ungetestet |
| Audio nicht untersucht; Touch nur in Chromium-Emulation getestet | Test auf iOS Safari und Android |

**Nicht verifiziert:** Blender 5.3; EEVEE/Cycles mit komplexen Szenen; `gltf-validator`; VAT und `BatchedMesh`; Post-Process-Outline; `SkinnedMesh` im Bild mit dem neuen Shader (das `shade`-Material hat noch keine Skinning-Chunks); Touch auf echtem Gerät; Kamera-Neigung (Parameter vorhanden, nicht beurteilt); echte FPS.

---

## 11. Nachtrag: GROW!-Look

Prototyp: `scratchpad/r2/look/` (nicht im Repo). Gleiche Umgebung und Kennzeichnung wie oben. **Keine FPS-Aussagen.**

### 11.1 Shading

Verglichen (Screenshot `look/shots/shading_cloud.png`, `shading_space.png`), gemessene Pixel:

| Variante | Gelb Mitte / Rand | Grau Mitte / Rand | Urteil |
|---|---|---|---|
| A Unlit flach | #F7D358 / #F7D358 | #CCCCCC / #CCCCCC | exakt, Kugel = Scheibe, kein Volumen |
| B Soft Lambert (0,35) | #EECB54 / #CCAE47 | #C5C5C5 / #A8A8A8 | Volumen, aber Palette schon in der Mitte verschoben, Licht-Richtung wirkt fremd |
| **C Rim Shade (0,35)** | **#F7D358** / #E6C451 | **#CCCCCC** / #BEBEBE | **Empfehlung:** Mitte exakt, dezentes Volumen |
| D Heller Rim | #F7D358 / #F9DC8D | #CCCCCC / #D7D7D7 | für dunkle Gegner auf Space |

**Empfehlung [VERIFIZIERT]:** C als Default, D (`uMode = 3`) als Variante für Dunkel-auf-Dunkel. Ohne D sind Gegner `#434343` auf Space praktisch unsichtbar. Volumen ist von oben nur schwach sichtbar; wer mehr will, erhöht `uShade` (0,35 → 0,5) oder setzt den weißen Kern-Punkt als zweites Mesh (wie im Molekül). `toneMapping` bleibt `NoToneMapping`.

```js
// Unlit palette shading: exact hex in the centre, volume from the view-space normal. No lights needed.
import { ShaderMaterial, Color, Vector3 } from 'three';
const vert = /* glsl */`
  attribute vec3 color;          // from the .glb (COLOR_0); only the hue source when uUseVColor = 1
  attribute float aFlash;
  varying vec3 vN, vColor; varying float vFlash;
  uniform vec3 uColor; uniform float uUseVColor;
  void main() {
    mat4 m = modelViewMatrix;
    #ifdef USE_INSTANCING
      m = modelViewMatrix * instanceMatrix;
    #endif
    vN = normalize(mat3(m) * normal);
    vColor = mix(uColor, color, uUseVColor);
    vFlash = aFlash;
    gl_Position = projectionMatrix * m * vec4(position, 1.0);
  }`;
const frag = /* glsl */`
  uniform float uMode, uShade, uOpacity; uniform vec3 uLight;
  varying vec3 vN, vColor; varying float vFlash;
  void main() {
    vec3 n = normalize(vN), c = vColor;
    if (uMode == 1.0) c *= mix(1.0 - uShade, 1.0, max(dot(n, uLight), 0.0));          // soft lambert
    if (uMode == 2.0) c *= 1.0 - uShade * pow(1.0 - clamp(n.z, 0.0, 1.0), 1.5);       // rim shade
    if (uMode == 3.0) c = mix(c, vec3(1.0), 0.6 * pow(1.0 - clamp(n.z, 0.0, 1.0), 2.0)); // light rim
    gl_FragColor = vec4(mix(c, vec3(1.0), vFlash), uOpacity);
    #include <alphahash_fragment_custom>
    #include <colorspace_fragment>
  }`;
const HASH = /* glsl */`
    float h = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
    if (gl_FragColor.a < h) discard;
    gl_FragColor.a = 1.0;`;
export function shadeMaterial({ mode = 2, shade = 0.35, opacity = 1, color = '#ffffff', vertexColor = false, hash = false, ...rest } = {}) {
  return new ShaderMaterial({
    uniforms: { uMode: { value: mode }, uShade: { value: shade }, uOpacity: { value: opacity },
      uColor: { value: new Color(color) }, uUseVColor: { value: vertexColor ? 1 : 0 },
      uLight: { value: new Vector3(-0.4, 0.5, 0.77).normalize() } },
    vertexShader: vert, fragmentShader: frag.replace('#include <alphahash_fragment_custom>', hash ? HASH : ''), ...rest,
  });
}
```

Testmodell `molecule.glb` (mit dem Template aus 3.2 erzeugt): Objekte `shell` (3 Icospheres `sub=2`, 240 Tris) und `core` (3 × `sub=1`, 60 Tris), `f.smooth = True`, Vertex Colors. `sub=2`-Kugeln sind stark vergrößert leicht kantig; für Boss `sub=3`.

### 11.2 Transparenz im großen Maßstab

500 Instanzen × 3 Kugeln + Halos, 8 Orbs, 4 Kegel, Ring. Vergleich: `look/shots/blend_compare.png`, `artifact_order.png` **[VERIFIZIERT]**.

| Verfahren | Beobachtung |
|---|---|
| **Alpha Blending, unsortiert, `depthWrite:false`** | **Empfehlung.** Entspricht dem Vorbild; Ring/Kegel bleiben durch Gegner sichtbar. Gleiche Farbe + gleiches Alpha ist mathematisch reihenfolgeunabhängig |
| Alpha, `depthWrite:true` | Bei einer Farbe fast gleich; bei zwei Farben fehlt je nach Reihenfolge die untere Lage (Loch) |
| Additiv | Auf hellem Grau brennt alles zu Weiß aus. Unbrauchbar für niedrige Tiers |
| alphaHash (Screen-Door) | Reihenfolgefrei, aber sichtbares Korn/Muster; ohne TAA nicht sauber |
| Opak, hellere Farbe | Billigste Variante, aber keine Überlappung; Ring/Kegel werden verdeckt. **Fallback-Qualitätsstufe** |

Reihenfolge-Artefakt (gelb **über** dunkel, Alpha 0,55, Überlappungsfarbe): `depthWrite:false` falsch herum `#837A5B`, richtig `#B8A561`; `depthWrite:true` falsch herum `#D1BD7A` (untere Kugel fehlt). Instanzen werden von three **nicht** sortiert; Reihenfolge ändert sich durch swap-remove.

**Regel:** Jeder Gegnertyp (= ein `InstancedMesh`) bekommt ein eigenes **Höhenband** (y) und `renderOrder = 20 + Band` (tiefer = kleiner). Innerhalb eines Typs nur eine Shell-Farbe. Dunkle/weiße Kerne sind **opak** (eigenes Mesh, gemeinsame `instanceMatrix`). Hit-Flash ändert kurz die Farbe einzelner Instanzen; der Reihenfolgefehler dabei ist vernachlässigbar.

**Schichtplan** (`renderOrder` sortiert nur **innerhalb** der opaken bzw. transparenten Liste; three zeichnet immer zuerst opak):

| renderOrder | Ebene | Liste | `depthWrite` | `depthTest` |
|---|---|---|---|---|
| −100 | Hintergrund (Fullscreen) | opak | false | false |
| 19 | Gegner-Kerne | opak | true | true |
| 10 | Kegel / Zonen (y = 0) | transparent | false | true |
| 11 | Ring | transparent | false | true |
| 20–29 | Gegner-Shells je Höhenband | transparent | false | true |
| 40 | Spieler + Halos (ein Quad) | transparent | false | **false** |
| 50 | Orbs (weißer Rand) | transparent | false | false |
| 55 | Projektile **[VORSCHLAG]** | transparent | false | false |
| 80 | HP-Balken | transparent | false | false |
| 90 | Damage Numbers | transparent | false | false |
| – | HUD | DOM | | |

Spieler und Orbs sind absichtlich „immer oben“, damit sie im Pulk lesbar bleiben. **Draw-Call-Fallen [VERIFIZIERT]:** `side: DoubleSide` + `transparent` rendert jedes Mesh zweimal (und erzeugte messbar `getParameters`-Allokationen): `FrontSide` verwenden. 4 Kegel zu **einer** Geometrie mergen. Ergebnis: 17 → **9 Draw Calls**.

### 11.3 HP-Balken und Zahlenformat

**HP-Balken [VERIFIZIERT]:** ein `Mesh` mit `InstancedBufferGeometry`, Attribut `aBar = (x, z, ratio)`, Track und Fill im Fragment Shader (`vUv.x <= ratio`), Versatz nach −z (Bildschirm oben). 1 Draw Call. „Nur beschädigt“ = nur diese Instanzen dicht in den Puffer schreiben und `instanceCount` setzen; keine Allokation. Bei 500 Gegnern sind viele Balken sichtbar störend: Empfehlung **[VORSCHLAG]** Balken nur 1,5 s nach dem letzten Treffer.

**Damage Numbers:** wie 6.5, jetzt Atlas `0-9 . k M B T`, schwarze Outline (`strokeText`, `lineWidth 14`), proportionale Breiten aus `measureText`, Gold für Crit, Ausblenden über Alpha. **Zellbreite 96 px** (bei 64 px blutete `M` in die Nachbarzelle, im Screenshot gefunden). Format wie in der Vorlage: bis 9999 ausgeschrieben, ab 10 000 eine Nachkommastelle.

```js
// Compact numbers as glyph indices, no strings, no allocation. Glyphs: 0-9 then . k M B T
export const GLYPHS = '0123456789.kMBT';
const DOT = 10, K = 11;
export function writeCompact(value, out) {               // out: Uint8Array(>=8); returns length
  let v = value < 0 ? 0 : Math.round(value), suffix = -1, frac = -1;
  if (v >= 10000) {                                      // reference: "7529" but "11.1k"
    let unit = 1000; suffix = K;
    while (suffix < K + 3 && Math.round(v / (unit / 10)) >= 10000) { unit *= 1000; suffix++; }
    const tenths = Math.round(v / (unit / 10));
    v = Math.floor(tenths / 10); frac = tenths % 10;
  }
  let len = 0;
  do { out[len++] = v % 10; v = Math.floor(v / 10); } while (v > 0 && len < 5);
  for (let i = 0, j = len - 1; i < j; i++, j--) { const t = out[i]; out[i] = out[j]; out[j] = t; }
  if (frac >= 0) { out[len++] = DOT; out[len++] = frac; }
  if (suffix >= 0) out[len++] = suffix;
  return len;
}
```

**[VERIFIZIERT]** (Node): 14/14 Fälle (u. a. 9999 → `9999`, 11 100 → `11.1k`, 999 950 → `1.0M`, 1,68e10 → `16.8B`); 5 Mio. Aufrufe in 166 ms, Heap +11 KiB, 0 GC-Events.

### 11.4 Hintergrund

**[VERIFIZIERT]** (`look/shots/background_fade.png`): ein Fullscreen-Dreieck, **ein** Draw Call. fBm wird beim Laden einmal in eine kachelbare 256²-Textur gerechnet; zur Laufzeit 2 Texturzugriffe plus Sterne per Hash. Zwei Parallax-Ebenen (Faktor 0,25 und 0,6), Cross-Fade über `uSpace` (0 = Wolken, 1 = Space, linear im Tier-Übergang animieren). `uZoom` für den Maßstabs-Effekt (11.5). `ShaderMaterial` mit `depthTest:false, depthWrite:false`, `renderOrder -100`; Farben als `new Color('#…')` mit den Werten aus 01 §6.1.

```js
// Geometrie: position = [-1,-1,0, 3,-1,0, -1,3,0], mesh.frustumCulled = false
// Uniforms: uNoise (RGB = 3 unabhängige fBm-Kanäle, RepeatWrapping, Mipmaps), uCenter (Spieler x,z),
//           uHalf (halbe sichtbare Breite/Höhe in m), uZoom, uSpace, 6 Farben
    vertexShader: /* glsl */`
      uniform vec2 uCenter, uHalf; uniform float uZoom; varying vec2 vNear, vFar;
      void main() {
        vec2 p = vec2(position.x, -position.y) * uHalf * uZoom;    // screen -> ground x/z
        vNear = (p + uCenter * 0.6) / 40.0;                         // parallax: moves slower than the ground
        vFar  = (p + uCenter * 0.25) / 90.0;
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }`,
    fragmentShader: /* glsl */`
      uniform sampler2D uNoise; uniform float uSpace;
      uniform vec3 uCloudLo, uCloudHi, uCloudLight, uSpaceLo, uSpaceHi, uNebula;
      varying vec2 vNear, vFar;
      void main() {
        vec3 a = texture2D(uNoise, vFar).rgb, b = texture2D(uNoise, vNear + a.gb * 0.12).rgb;
        vec3 col = vec3(0.0);
        if (uSpace < 1.0) {
          col = mix(uCloudLo, uCloudHi, smoothstep(0.3, 0.7, a.r));
          col = mix(col, uCloudLight, smoothstep(0.55, 0.95, b.r * 0.7 + a.g * 0.3));
        }
        if (uSpace > 0.0) {
          vec3 sp = mix(uSpaceLo, uSpaceHi, a.g);
          sp = mix(sp, uNebula, smoothstep(0.62, 1.0, b.g) * smoothstep(0.4, 0.8, a.b));
          vec2 g = vNear * 70.0, id = mod(floor(g), 512.0);       // round stars from a hashed grid
          float h = fract(sin(dot(id, vec2(12.9898, 78.233))) * 43758.5453);
          sp += step(0.93, h) * (1.0 - smoothstep(0.03, 0.10, length(fract(g) - 0.5)));
          col = mix(col, sp, uSpace);
        }
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,

```

### 11.5 Maßstabswechsel beim Wachstum

| Ansatz | Bewertung |
|---|---|
| Kamera-Zoom je Tier | Welteinheiten wachsen exponentiell (×4 je Tier: 4096 nach 6, 1,2e18 nach 30). Float-Präzision, Grid, Speeds, Effekte brechen. **Nein** |
| Welt umskalieren (alle Positionen ÷ k) | Präzision ok, aber jedes System mit Positionen/Radien muss mitmachen; fehleranfällig. Nein |
| **Gegner-Set tauschen + visueller Zoom** | **Empfehlung.** Welteinheiten, Kamera, Spielergröße (10 % Breite) und Grid bleiben konstant |

Ablauf (nach der Karten-Wahl, 1,2 s): alte Gegner werden reine **Ghosts** (nur Rendering, zweiter View) und schrumpfen samt Abstand zum Spieler auf 0,15; neues Set startet visuell 2,5-fach und setzt sich auf 1; Hintergrund zoomt kurz (`uZoom` bis 1,6) und blendet ggf. um.

```js
// Tier transition by enemy-set swap. World units, camera and grid never change.
// Old enemies become render-only "ghosts" (no collision, no damage) that shrink into the player;
// the new set starts oversized/far out and settles to scale 1.
export const DURATION = 1.2;
const ease = (t) => t * t * (3 - 2 * t);
export function createTransition() {
  const s = { t: DURATION, active: false, ghostScale: 1, newScale: 1, bgZoom: 1 };
  return {
    s,
    start() { s.t = 0; s.active = true; },
    step(dt) {
      if (!s.active) return;
      s.t = Math.min(s.t + dt, DURATION);
      const k = ease(s.t / DURATION);
      s.ghostScale = 1 - 0.85 * k;                 // ghosts: position and size x 1 -> 0.15
      s.newScale = 2.5 - 1.5 * k;                  // new set: 2.5 -> 1
      s.bgZoom = 1 + 0.6 * Math.sin(Math.PI * k);  // short background "zoom out" and back
      if (s.t >= DURATION) s.active = false;
    },
  };
}
```

Regeln für Entities während des Übergangs **[VORSCHLAG]**: Kampf aussetzen (das neue Set wird visuell an anderer Stelle gezeigt als seine Sim-Position), Projektile und Attack-Treffer löschen, Damage Numbers auslaufen lassen (0,75 s), Orbs behalten ihre Position, Enrage-Timer zurücksetzen, Boss stirbt vor dem Übergang. **Grid:** Zellgröße = 2 × größter normaler Gegnerradius (hier 0,8 m), in allen Tiers gleich; Boss (ca. 34 % Screen-Breite) separat prüfen.

**Float [VERIFIZIERT]** (float32-Schrittweite, betrifft GPU-Matrizen und `Float32Array`): 100 m → 0,008 mm; 1 km → 0,06 mm; 10 km → 1 mm; 100 km → 8 mm. Ein Floating Origin ist erst ab ca. 10 km nötig (nicht implementiert).

**[VERIFIZIERT]** im Prototyp: Ablauf sichtbar (`look/shots/transition_strip.png`). Die Ghosts brauchen während des Übergangs 2 zusätzliche Draw Calls (nicht separat vermessen). Ob der Effekt „Wachstum“ gut vermittelt, muss in Bewegung auf echter Hardware beurteilt werden.

### 11.6 Gedränge: Kontaktring

Änderungen: (1) Gegner stoppen bei `PLAYER_R + RADIUS` (0,5 + 0,4 m), (2) harte Projektion aus der Spielerscheibe, (3) **3 Separations-Iterationen** auf demselben Grid, Push 0,5, maximal 12 Kontakte.

**[VERIFIZIERT]** (Node, eingeschwungen; Ideal-Abstand 0,80 m; „Overlap“ = Nachbar näher als 75 % davon):

| n | Stand | mittlerer Nearest Neighbour | Overlap | im Spieler | Sim median / p95 |
|---|---|---|---|---|---|
| 100 | vorher (0,35 / 8) | 0,695 | 5 % | 6 | 0,016 / 0,022 ms |
| 100 | **Kontaktring, 3 Iter.** | **0,772** | **0 %** | **0** | 0,029 / 0,043 ms |
| 500 | vorher (0,35 / 8) | 0,565–0,575 | 53–56 % | 9–11 | 0,106 / 0,162 ms |
| 500 | Stand 6.3 (0,5 / 16) | 0,703 | 5 % | 7 | 0,058 / 0,092 ms |
| 500 | Kontaktring, 1 Iter. | 0,700 | 6 % | 0 | 0,065 / 0,100 ms |
| 500 | Kontaktring, 2 Iter. | 0,751 | 0 % | 0 | 0,119 / 0,176 ms |
| 500 | **Kontaktring, 3 Iter.** | **0,769** | **0 %** | **0** | 0,128 / 0,146 ms |
| 500 | Kontaktring, 5 Iter. | 0,781 | 0 % | 0 | 0,201 / 0,270 ms |

Bilder: `look/shots/crowd_100_before_after.png`, `crowd_500_before_after.png`. Folge: Der Pulk wird breiter (500 Gegner: Radius 8,5 → 10 m), und nur etwa 7 Gegner berühren den Spieler gleichzeitig (Geometrie). **Balancing beachten.** Laut 01 §2.4 sind regulär höchstens 100 Gegner gleichzeitig aktiv.

```js
export function stepHorde(h, dt, tx, tz) {
  const { x, z, px, pz, yaw, flash, grid, n, o } = h;
  const cd = PLAYER_R + RADIUS, stop = o.contact ? cd : o.stop;
  for (let i = 0; i < n; i++) {
    px[i] = x[i]; pz[i] = z[i];
    const dx = tx - x[i], dz = tz - z[i];
    const d = Math.sqrt(dx * dx + dz * dz) || 1;
    if (d > stop) { const m = Math.min(o.speed * dt, d - stop); x[i] += (dx / d) * m; z[i] += (dz / d) * m; }
    yaw[i] = Math.atan2(dx, dz);
    flash[i] = Math.max(0, flash[i] - dt * 6);
  }
  grid.build(x, z, n);                                   // built once; iterations reuse it
  const { start, items, inv } = grid, minD = RADIUS * 2, minD2 = minD * minD;
  for (let it = 0; it < o.iterations; it++) {
    for (let i = 0; i < n; i++) {
      const cx = Math.floor(x[i] * inv), cz = Math.floor(z[i] * inv);
      let ox = 0, oz = 0, contacts = 0;
      scan: for (let gz = cz - 1; gz <= cz + 1; gz++) for (let gx = cx - 1; gx <= cx + 1; gx++) {
        const k = grid.key(gx, gz);
        for (let e = start[k], end = start[k + 1]; e < end; e++) {
          const j = items[e];
          if (j === i) continue;
          const dx = x[i] - x[j], dz = z[i] - z[j], d2 = dx * dx + dz * dz;
          if (d2 < minD2 && d2 > 1e-8) {
            const d = Math.sqrt(d2), p = (minD - d) / d * o.push;
            ox += dx * p; oz += dz * p;
            if (++contacts === o.maxContacts) break scan;
          }
        }
      }
      x[i] += ox; z[i] += oz;
      if (o.contact) {                                   // nobody inside the player disc
        const dx = x[i] - tx, dz = z[i] - tz, d2 = dx * dx + dz * dz;
        if (d2 < cd * cd) { const d = Math.sqrt(d2) || 1; x[i] = tx + dx / d * cd; z[i] = tz + dz / d * cd; }
      }
    }
  }
}
```

### 11.7 Input **[VERIFIZIERT]**

Playwright/Chromium, **31/31 Prüfungen bestanden** (`look/input.test.cjs`): WASD und alle 4 Pfeiltasten, Diagonale normiert, `blur` löscht Tasten, Space = ein Dash; Maus-Joystick (Deadzone 15 %, halbe/volle Auslenkung, außerhalb des Viewports, Loslassen, rechte Taste ignoriert); Spieler bewegt sich im laufenden Loop; **Touch** per CDP `Input.dispatchTouchEvent` (Viewport 390×844, `hasTouch`): Joystick, zweiter Finger = Dash ohne Stick-Änderung, `touchEnd`, `touchCancel`, kein Scrollen/Zoomen. Das Loslassen **nur** des zweiten Fingers wurde nur synthetisch geprüft. Echte Geräte (iOS Safari) sind offen.

Chromium liefert `pointermove` frame-synchron: Tests müssen nach einem Touch-Move 2 `rAF` warten. Der Joystick wird per `element.style.transform` positioniert (CSSOM, kein inline CSS im HTML).

```js
// WASD/arrows + floating pointer joystick (mouse, touch, pen). move = {x, z}, length <= 1.
export function createInput(target, joyEl, knobEl, radius = 60) {
  const keys = new Set(), move = { x: 0, z: 0 };
  let id = null, ox = 0, oy = 0, jx = 0, jz = 0, dashQueued = false;
  const MAP = { KeyW: 'u', ArrowUp: 'u', KeyS: 'd', ArrowDown: 'd', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r' };
  addEventListener('keydown', (e) => {
    if (e.code === 'Space') { if (!e.repeat) dashQueued = true; e.preventDefault(); }
    if (MAP[e.code]) { keys.add(e.code); e.preventDefault(); }
  });
  addEventListener('keyup', (e) => keys.delete(e.code));
  const release = () => { id = null; jx = jz = 0; joyEl.hidden = true; };
  addEventListener('blur', () => { keys.clear(); release(); });
  target.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    if (id !== null) { dashQueued = true; return; }          // second finger = dash
    id = e.pointerId; ox = e.clientX; oy = e.clientY; jx = jz = 0;
    target.setPointerCapture(id);
    joyEl.style.transform = `translate(${ox}px, ${oy}px)`; knobEl.style.transform = 'none'; joyEl.hidden = false;
  });
  target.addEventListener('pointermove', (e) => {
    if (e.pointerId !== id) return;
    let dx = (e.clientX - ox) / radius, dy = (e.clientY - oy) / radius;
    const len = Math.hypot(dx, dy);
    if (len > 1) { dx /= len; dy /= len; }
    if (len < 0.15) { jx = jz = 0; } else { jx = dx; jz = dy; }  // dead zone
    knobEl.style.transform = `translate(${dx * radius}px, ${dy * radius}px)`;
  });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    target.addEventListener(t, (e) => { if (e.pointerId === id) release(); });
  }
  target.addEventListener('contextmenu', (e) => e.preventDefault());
  const has = (a, b) => keys.has(a) || keys.has(b);                 // no iterator allocation per frame
  return {
    read() {
      let x = (has('KeyD', 'ArrowRight') ? 1 : 0) - (has('KeyA', 'ArrowLeft') ? 1 : 0);
      let z = (has('KeyS', 'ArrowDown') ? 1 : 0) - (has('KeyW', 'ArrowUp') ? 1 : 0);
      if (x || z) { const n = Math.hypot(x, z); x /= n; z /= n; } else { x = jx; z = jz; }
      move.x = x; move.z = z; return move;
    },
    consumeDash() { const d = dashQueued; dashQueued = false; return d; },
  };
}
```

`style.css`: `#game { touch-action: none; user-select: none; }`, `body { overscroll-behavior: none; }`, `#joy[hidden] { display: none; }`, `#joy { pointer-events: none; }`.

### 11.8 Messung der Gesamtszene **[VERIFIZIERT]**

Hintergrund, Gegner (Shell + Core), Spieler/Halos, Orbs, Kegel, Ring, HP-Balken, Damage Numbers, 1280×720, 150 Frames, Median / p95 (ms):

| Szenario | Draw Calls | Triangles | sim | sync | submit |
|---|---|---|---|---|---|
| n=100 | 9 | 32 387 | 0,1 / 0,1 | 0,1 / 0,2 | 0,3 / 0,6 |
| **n=500** | 9 | 152 889 | 0,3 / 0,4 | 0,1 / 0,2 | 0,3 / 0,5 |
| n=500, CPU ×4 | 9 | 152 889 | 1,1 / 1,7 | 0,1 / 1,1 | 1,3 / 2,4 |
| n=500, alle Balken | 9 | 153 251 | 0,3 / 0,4 | 0,1 / 0,2 | 0,3 / 0,5 |
| n=1000 | 9 | 303 203 | 0,5 / 0,6 | 0,1 / 0,2 | 0,3 / 0,5 |

- Alle Blend-Varianten: gleiche CPU-Zeiten (sim 0,3, submit 0,3 ms). Die Software-Rasterzeit (SwiftShader) lag bei n=500 zwischen ca. 75 ms (opak) und 90 ms (Alpha); daraus folgt **nichts** für echte GPUs.
- Allokation: ca. **1,5 KiB/Frame** (update + render), größte Posten `sync`, `update` (vermutlich Zahlen-Boxing).
- 300 Tris je Molekül liegen an der Swarm-Grenze (Abschnitt 7); Reserve: Shell `sub=1` testen.

## 12. Quellen

Lokal installierte Sources (`node_modules/three`, Blender 5.2.6) waren die primäre Referenz. `threejs.org`, `developer.blender.org`, `developer.mozilla.org` und weitere Doku-Hosts sind in dieser Session per Netzwerk-Policy gesperrt; [Q1]–[Q4] und [Q10] wurden nur über Suchergebnis-Auszüge geprüft, nicht im Volltext.

- [Q1] importmap (kein `src`): https://developer.mozilla.org/docs/Web/HTML/Element/script/type/importmap ; https://bugzilla.mozilla.org/show_bug.cgi?id=1808360
- [Q2] Blender 5.0 Python API / slotted actions: https://developer.blender.org/docs/release_notes/5.0/python_api/ ; https://docs.blender.org/api/5.0/change_log.html
- [Q3] Blender 4.1 Auto Smooth: https://developer.blender.org/docs/release_notes/4.1/modeling/
- [Q4] WebGPURenderer: https://threejs.org/manual/pages/webgpurenderer.html
- [Q5] three r188 `WebGLPrograms.js`, `WebGLShadowMap.js`: https://github.com/mrdoob/three.js/tree/r188/src/renderers/webgl
- [Q6] `OutlinePass`: https://github.com/mrdoob/three.js/blob/r188/examples/jsm/postprocessing/OutlinePass.js
- [Q7] Vite CSS-Handling: https://vite.dev/guide/features.html#css (nicht abgerufen)
- [Q8] `InstancedMesh`: https://raw.githubusercontent.com/mrdoob/three.js/r188/src/objects/InstancedMesh.js
- [Q9] `BatchedMesh`: https://github.com/mrdoob/three.js/blob/r188/src/objects/BatchedMesh.js
- [Q10] Glenn Fiedler, „Fix Your Timestep!“: https://gafferongames.com/post/fix_your_timestep/
- Blender-Downloads: https://download.blender.org/release/Blender5.2/
