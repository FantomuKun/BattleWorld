"""Validates exported .glb files against docs/spec/assets.json.
Usage: python3 tools/qa/check_assets.py [--owner blender1|blender2] [--ids a,b] [--allow-missing]"""
import argparse, json, os, struct, sys
import numpy as np
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
PALETTE = ['F7D358', 'FFE68A', 'C9A63A', 'FFFFFF', 'DCDCDC', '8C8C8C', '434343', '0A0A0A']
PAL = np.array([[int(h[i:i + 2], 16) for i in (0, 2, 4)] for h in PALETTE], float)
CT = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}

def load(path):
    d = open(path, 'rb').read(); n = struct.unpack('<I', d[12:16])[0]
    j = json.loads(d[20:20 + n]); return j, d[20 + n + 8:]

def acc(j, b, i):
    a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; dt = np.dtype(CT[a['componentType']]); c = NC[a['type']]
    off = v.get('byteOffset', 0) + a.get('byteOffset', 0); st = v.get('byteStride', dt.itemsize * c)
    if st == dt.itemsize * c: arr = np.frombuffer(b, dt, a['count'] * c, off).reshape(-1, c)
    else: arr = np.stack([np.frombuffer(b, dt, c, off + k * st) for k in range(a['count'])])
    return arr.astype(float) / np.iinfo(dt).max if a.get('normalized') else arr

def check(a):
    e = []; p = os.path.join(R, 'assets/models', a['file'])
    if not os.path.exists(p): return ['MISSING']
    j, b = load(p); tris = 0; pts = []; names = []
    if j.get('images') or j.get('textures'): e.append('has textures')
    for n in j['nodes']:
        chest_lid = a['id'] == 'pickup_chest' and n.get('name') == 'lid'
        for k, d in (('rotation', [0, 0, 0, 1]), ('scale', [1, 1, 1]), ('translation', [0, 0, 0])):
            if k in n and not np.allclose(n[k], d, atol=1e-4) and not (chest_lid and k == 'translation'): e.append(f"node {n.get('name')}: {k} not applied {n[k]}")
        if 'mesh' not in n: continue
        names.append(n.get('name')); prims = j['meshes'][n['mesh']]['primitives']
        if len(prims) != 1: e.append(f"{n.get('name')}: {len(prims)} primitives, expected 1")
        for q in prims:
            at = q['attributes']; P = acc(j, b, at['POSITION']) + np.array(n.get('translation', [0, 0, 0]))
            if not np.isfinite(P).all(): e.append('non-finite vertices')
            pts.append(P); I = acc(j, b, q['indices']).astype(int).reshape(-1, 3); tris += len(I)
            area = np.linalg.norm(np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]]), axis=1)
            if (area < 1e-9).any(): e.append(f'{(area < 1e-9).sum()} degenerate triangles')
            if 'NORMAL' not in at: e.append('no normals')
            if 'COLOR_0' not in at: e.append('no vertex colours'); continue
            c = acc(j, b, at['COLOR_0'])[:, :3]
            s = np.where(c <= .0031308, c * 12.92, 1.055 * np.clip(c, 0, 1) ** (1 / 2.4) - .055) * 255
            dist = np.abs(s[:, None] - PAL[None]).max(2).min(1)
            if dist.max() > 2.5: e.append('colour outside palette: #%02x%02x%02x' % tuple(np.round(s[dist.argmax()]).astype(int)))
            if n.get('name') == 'shell' and len(np.unique(np.round(s), axis=0)) > 1: e.append('shell must have exactly one colour')
    ok = {'base', 'lid'} if a['id'] == 'pickup_chest' else {'body', 'shell'}
    if not names or set(names) - ok or len(names) != len(set(names)) or not ({'base', 'body'} & set(names)): e.append(f'mesh objects {names}, allowed {sorted(ok)}')
    P = np.concatenate(pts); lo, hi = P.min(0), P.max(0); ext = hi - lo; size = max(ext[0], ext[2])
    if tris > a['max_tris']: e.append(f"{tris} tris > {a['max_tris']}")
    tol = .001 if a['id'].startswith('tile_') else .1
    if abs(size - a['size_m']) > a['size_m'] * tol + 1e-4: e.append(f"size {size:.3f} m, expected {a['size_m']}")
    if a['id'].startswith('tile_'):
        if hi[1] > 1e-4: e.append(f'tile top at {hi[1]:.3f}')
    elif a['id'].startswith('proj_') or a['id'] == 'weapon_bar':
        if abs(lo[1] + hi[1]) / 2 > .05 * a['size_m']: e.append(f'pivot not centred in height ({lo[1]:.3f}..{hi[1]:.3f})')
    elif abs(lo[1]) > 1e-3: e.append(f'lowest point {lo[1]:.4f}, expected 0')
    a['_t'] = tris; return e

if __name__ == '__main__':
    q = argparse.ArgumentParser(); q.add_argument('--owner'); q.add_argument('--ids'); q.add_argument('--allow-missing', action='store_true'); o = q.parse_args()
    L = json.load(open(os.path.join(R, 'docs/spec/assets.json'))); ids = set(o.ids.split(',')) if o.ids else None
    known = {a['file'] for a in L}; bad = miss = good = 0
    for a in L:
        if (o.owner and a['owner'] != o.owner) or (ids and a['id'] not in ids): continue
        r = check(a)
        if r == ['MISSING']: miss += 1; (None if o.allow_missing else print('MISSING', a['id'])); continue
        if r: bad += 1; print('FAIL', a['id'], '|', '; '.join(r))
        else: good += 1
    for f in sorted(os.listdir(os.path.join(R, 'assets/models'))):
        if f.endswith('.glb') and f not in known: bad += 1; print('FAIL unknown file', f)
    print(f'ok {good}  fail {bad}  missing {miss}'); sys.exit(1 if bad or (miss and not o.allow_missing) else 0)
