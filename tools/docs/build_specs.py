"""Generates docs/spec/*.json and docs/ASSETS.md from the research data (single source of truth).
Run: python3 tools/docs/build_specs.py"""
import json, os, re, collections
R = os.path.join(os.path.dirname(__file__), '..', '..')
rd = lambda p: json.load(open(os.path.join(R, 'docs/research/data', p), encoding='utf8'))
OUT = os.path.join(R, 'docs/spec'); os.makedirs(OUT, exist_ok=True)

# Fictional or brand-like reference names get our own identity; natural-science/generic names stay.
RENAME = {
 "Captain's Corvette": 'Command Corvette', "Captain's Tank": 'Command Tank', 'Armed Zodiac': 'Assault Dinghy',
 'Mistral Fighter': 'Jet Fighter', 'Mega Tank': 'Heavy Tank', 'Mega Tank Squadron': 'Heavy Tank Squadron',
 'Mechanical Titan': 'Walker Colossus', 'T Fighter': 'Star Fighter', 'T Fighter Squadron': 'Star Fighter Squadron',
 'Stellar Destroyer': 'Void Cruiser', 'Stellar Battleship': 'Void Battleship', 'Luna': 'Moon', 'Terra': 'Earth',
 'Imperial Fleet': 'Void Fleet', 'Imperial Armada': 'Void Armada', 'Imperial Parade': 'Void Procession',
 'The Empire': 'Void Dominion', 'Death Star': 'War Moon', 'The Sun': 'Sun', 'Orbital Station': 'Orbital Station'}
slug = lambda s: re.sub(r'[^a-z0-9]+', '_', s.lower()).strip('_')
BAND = lambda t: 'A_micro' if t <= 8 else 'B_world' if t <= 14 else 'C_space'
SIZE = {'swarm': 0.6, 'fast': 0.7, 'tank': 1.0}              # diameter in m; 1 m = player core = 10 % screen width
ROLES = {2: ['fast', 'tank'], 3: ['swarm', 'fast', 'tank'], 4: ['swarm', 'fast', 'swarm', 'tank']}

tiers = collections.defaultdict(list)
for x in rd('enemies.json')['tier_enemies']:
    if x['tier'] <= 20: tiers[(x['tier'], (x['path'] or '').lower())].append(x)

assets, enemies = {}, []
def add(i, cat, owner, size, tris, note, band=None):
    if i in assets: return
    assets[i] = dict(id=i, category=cat, owner=owner, size_m=size, max_tris=tris, note=note, file=f'{i}.glb',
                     **({'band': band} if band else {}))
for (t, path), xs in sorted(tiers.items()):
    reg = sorted((x for x in xs if not x['boss']), key=lambda x: x['hp'])
    rows = list(zip(reg, ROLES[len(reg)])) + [(x, 'boss') for x in xs if x['boss']]
    for x, role in rows:
        name = RENAME.get(x['name'], x['name']); i = ('boss_' if role == 'boss' else 'enemy_') + slug(name)
        enemies.append(dict(id=i, name=name, tier=t, path=path or None, role=role, level=x['level'], hp=x['hp'], dmg=x['dmg']))
        group = bool(re.search(r'(Squadron|Fleet|Armada|Battalion|Ships|Frigates|Procession|Dominion|Field)$', name))
        if role == 'boss': add(i, 'boss', 'blender1', 3.4, 3000, f'Boss Tier {t}; telegraph-taugliche Vorderseite', BAND(t))
        else: add(i, 'enemy', 'blender1', 1.2 if group else SIZE[role], 450 if group else 300,
                  f'Tier {t}, {role}' + ('; Formation aus vereinfachten Einzelmodellen' if group else ''), BAND(t))

for n, (a, b, d) in enumerate([(1, 4, 'Teilchen-Kern: glatte Leuchtkugel mit einem Ring'), (5, 8, 'Molekuel/Zelle: Kern mit gebundenen Satellitenkugeln'),
        (9, 14, 'Organismus: Kern mit Segmentpanzer'), (15, 17, 'Raumkoerper: Kern mit Orbitalringen'), (18, 20, 'Stern: Kern mit Korona-Zacken')], 1):
    add(f'player_form_{n}', 'player', 'blender1', 1.1 if n == 1 else 1.35, 2000, f'Tier {a}-{b}. {d}. Kerndurchmesser immer 1,0 m, Anbauten ragen bis zur Gesamtgroesse heraus')
for i, s, tr, n in [('proj_basic', .24, 60, 'kleine Kugel, weisser Rand als eigenes Farbband'), ('proj_orb', .65, 160, 'Orbit-Kugel, weisser Rand'),
        ('proj_sharp', .5, 60, 'schlanke Nadel, zeigt nach vorn'), ('proj_bounce', .4, 100, 'facettierte Kugel'), ('proj_clone', .8, 80, 'Quader mit weissen Kanten'),
        ('proj_fleet', .45, 60, 'Dreiecks-Gleiter'), ('proj_enemy', .3, 60, 'dunkle Kugel mit hellem Kern (Bossschuss)'),
        ('weapon_tentacle_segment', .4, 80, 'aneinanderreihbares Segment'), ('weapon_bar', 6.0, 120, 'Leuchtbalken, Pivot Mitte'),
        ('weapon_shield_plate', 1.0, 80, 'gebogene Platte fuer Bastion/Citadel')]: add(i, 'weapon', 'blender1', s, tr, n)
for i, s, tr, n in [('pickup_xp_small', .22, 24, 'Oktaeder grau-weiss, gelber Kern'), ('pickup_xp_medium', .3, 32, 'wie small, zwei Facettenringe'),
        ('pickup_xp_large', .4, 48, 'voll gelb'), ('pickup_heal', .5, 120, 'weisses Plus mit gelbem Kern'), ('pickup_magnet', .6, 160, 'Hufeisen dunkel, Pole weiss/gelb'),
        ('pickup_chest', .9, 400, 'Kiste dunkel mit gelben Baendern; Objekte base und lid getrennt, Lid-Pivot am Scharnier'),
        ('pickup_orb_small', .4, 120, 'Bonus-Orb'), ('pickup_orb_big', .9, 240, 'Bonus-Orb gross mit Ring'),
        ('pickup_gear_matrix', .6, 160, 'Ausruestungs-Drop: Wuerfelgitter'), ('pickup_gear_core', .6, 160, 'Ausruestungs-Drop: Kern'),
        ('pickup_gear_heart', .6, 160, 'Ausruestungs-Drop: Herz, abstrakt'), ('pickup_gear_element', .6, 160, 'Ausruestungs-Drop: Hexagon')]: add(i, 'pickup', 'blender2', s, tr, n)
for band, ps in {'A_micro': ['membrane_fold', 'bubble_cluster', 'fiber', 'crystal', 'spore', 'droplet'],
                 'B_world': ['rock', 'plant_tuft', 'coral', 'crate_stack', 'buoy', 'ruin_block'],
                 'C_space': ['asteroid_small', 'asteroid_large', 'wreck_panel', 'dust_ring', 'satellite_debris', 'planetoid']}.items():
    add(f'tile_{band.lower()}', 'environment', 'blender2', 4.0, 64, 'Offenes Relief-Ornament auf 4x4 m, nahtlos in X/Y, keine geschlossene Flaeche (Hintergrund-Shader bleibt sichtbar), flach, Oberkante Z<=0', band)
    add(f'border_{band.lower()}', 'environment', 'blender2', 4.0, 200, 'Grenzsegment 4 m lang, kachelbar, max. 1,2 m hoch', band)
    for p in ps: add(f'prop_{p}', 'environment', 'blender2', 1.5, 300, 'Deko ohne Kollision, dunkler/heller als Gegner-Kontrast, max. 0,6 m hoch', band)

A = rd('attacks.json'); base = [a for a in A['base'] if not a['tier'] or a['tier'] <= 20]
have = {a['id'] for a in base}; fus = []; grew = True
while grew:
    grew = False
    for f in A['fusions']:
        if f['id'] not in have and all(x in have for x in f['from']): have.add(f['id']); fus.append(f); grew = True
json.dump(enemies, open(f'{OUT}/enemies.json', 'w'), indent=1); json.dump(list(assets.values()), open(f'{OUT}/assets.json', 'w'), indent=1, ensure_ascii=False)
json.dump(dict(base=base, fusions=fus), open(f'{OUT}/attacks.json', 'w'), indent=1)
SRC = os.path.join(R, 'src/data'); os.makedirs(SRC, exist_ok=True)   # runtime copies for the game
for n, d in (('enemies', enemies), ('assets', [{k: a[k] for k in ('id', 'category', 'size_m', 'file')} for a in assets.values()]), ('attacks', dict(base=base, fusions=fus))):
    json.dump(d, open(f'{SRC}/{n}.json', 'w'), separators=(',', ':'), ensure_ascii=False)

cnt = collections.Counter((a['owner'], a['category']) for a in assets.values())
md = ['# Asset-Liste v1 (Tier 1–20)', '', '> Generiert mit `python3 tools/docs/build_specs.py`, nicht von Hand ändern. Maschinenlesbar: `docs/spec/assets.json`.', '',
 '**Gilt für alle Assets:** 1 BU = 1 m. Maß = größte Ausdehnung in der Draufsicht (Toleranz ±10 %). Vorderseite −Y in Blender (= +Z in three.js). '
 'Origin auf der Körperachse, tiefster Punkt Z = 0. Transforms angewendet. Höchstens zwei Mesh-Objekte: `body` (opak) und optional `shell` (durchscheinend, eine Farbe); Truhe: `base` und `lid`. Je Objekt ein Material mit Vertex Colors, Normals exportiert, keine Texturen. '
 'Dateiname = ID. Tris ist die harte Obergrenze über alle Objekte. Farben nur aus der Palette im GDD, Abschnitt 6.', '',
 'Ausnahmen beim Pivot: `weapon_bar` Mitte, `proj_*` Körpermitte, `tile_*` Oberkante bei Z ≤ 0.', '', f'**Summe: {len(assets)} Assets** – ' + ', '.join(f'{o}/{c}: {n}' for (o, c), n in sorted(cnt.items())), '']
for o, title in (('blender1', 'Blender-Agent 1: Charakter, Gegner, Bosse, Waffen'), ('blender2', 'Blender-Agent 2: Umgebung und Loot')):
    md += [f'## {title}', '', '| ID | Kategorie | Band | Maß (m) | Max. Tris | Vorgabe |', '|---|---|---|---|---|---|']
    md += [f"| `{a['id']}` | {a['category']} | {a.get('band', '–')} | {a['size_m']} | {a['max_tris']} | {a['note']} |" for a in assets.values() if a['owner'] == o] + ['']
open(os.path.join(R, 'docs/ASSETS.md'), 'w').write('\n'.join(md))
print(len(assets), dict(cnt)); print(len(enemies), collections.Counter(e['role'] for e in enemies)); print([a['id'] for a in base]); print([f['id'] for f in fus])
