"""Building blocks for the blender2 assets (pickups, tiles, borders, props).

Conventions: Z up, front = -Y, metres. Rings are listed counter-clockwise seen from above and
paths carry profiles from right to left, so every face normal points outwards by construction
(the game culls backfaces). `run(id, build)` is the entry point of every asset script."""
import json, math, os, random, sys
import bmesh, bpy
from mathutils import Euler, Matrix, Vector

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..', '..'))
sys.path[:0] = [os.path.join(ROOT, 'tools', 'blender'), os.path.join(ROOT, 'tools', 'qa')]
import lib_asset as la          # noqa: E402
import check_assets             # noqa: E402

# The eight model colours (GDD 6.2)
Y, YL, YD = '#F7D358', '#FFE68A', '#C9A63A'
W, L, M, D, K = '#FFFFFF', '#DCDCDC', '#8C8C8C', '#434343', '#0A0A0A'
YELLOWS = {Y, YL, YD}
TAU = math.tau


def xf(loc=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1)):
    """Transform matrix; rot in degrees."""
    return Matrix.LocRotScale(Vector(loc), Euler([math.radians(a) for a in rot]), Vector(scale))


def ngon(n, rx, ry=None, z=0.0, phase=0.0, c=(0, 0)):
    """Regular n-gon ring; phase in degrees, 0 = first corner on +X."""
    ry = rx if ry is None else ry
    p = math.radians(phase)
    return [(c[0] + rx * math.cos(p + TAU * i / n), c[1] + ry * math.sin(p + TAU * i / n), z) for i in range(n)]


def rect(hx, hy, z=0.0, c=(0, 0)):
    return [(c[0] + x * hx, c[1] + y * hy, z) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))]


def blob(rng, n, rx, ry=None, amp=0.15, c=(0, 0)):
    """Irregular 2D outline."""
    ry = rx if ry is None else ry
    out = []
    for i in range(n):
        a, r = TAU * (i + rng.uniform(-.2, .2)) / n, 1 + rng.uniform(-amp, amp)
        out.append((c[0] + rx * r * math.cos(a), c[1] + ry * r * math.sin(a)))
    return out


def scaled(outline, s, z, c=(0, 0)):
    """Ring from a 2D outline, scaled about c, lifted to z."""
    return [(c[0] + (p[0] - c[0]) * s, c[1] + (p[1] - c[1]) * s, z) for p in outline]


def lit(light=M, dark=D, d=(-.55, .6, .58), limit=-.05):
    """Colour picker by face normal: faces turned away from the upper left get the dark tone."""
    d = Vector(d).normalized()
    return lambda normal: light if normal.dot(d) > limit else dark


class Builder:
    """Collects coloured polygons. A colour is a hex string, or a function normal -> hex."""

    def __init__(self):
        self.faces = []                             # (points, colour, smooth)

    def poly(self, pts, col, m=None, smooth=False):
        pts = [Vector(p) for p in pts]
        if m is not None: pts = [m @ p for p in pts]
        if callable(col):
            n = Vector((0, 0, 0))
            for a, b in zip(pts, pts[1:] + pts[:1]): n += a.cross(b)
            col = col(n.normalized())
        self.faces.append((pts, col, smooth))

    def loft(self, rings, cols, top=None, bottom=None, apex=None, m=None, smooth=False):
        """Closed rings from bottom/outside to top/inside. cols[i] colours the band i -> i+1 and may be
        a list (one colour per side). top/bottom colour the flat caps, apex=(point, colour) ends in a tip."""
        n = len(rings[0])
        for i, (a, b) in enumerate(zip(rings, rings[1:])):
            for j in range(n):
                k, c = (j + 1) % n, cols[i]
                self.poly((a[j], a[k], b[k], b[j]), c[j % len(c)] if isinstance(c, (list, tuple)) else c, m, smooth)
        if top: self.poly(rings[-1], top, m, smooth)
        if bottom: self.poly(rings[0][::-1], bottom, m)
        if apex:
            for j in range(n):
                c = apex[1]
                self.poly((rings[-1][j], rings[-1][(j + 1) % n], apex[0]),
                          c[j % len(c)] if isinstance(c, (list, tuple)) else c, m, smooth)

    def dome(self, c, rx, ry, h, seg, steps, col, m=None, smooth=True, phase=0.0, z=0.0, open_top=None):
        """Half ellipsoid without underside; `steps` bands including the tip."""
        cols = col if isinstance(col, list) else [col] * steps
        rings = [ngon(seg, rx * math.cos(a), ry * math.cos(a), z + h * math.sin(a), phase, c)
                 for a in (math.pi / 2 * i / steps for i in range(steps))]
        self.loft(rings, cols[:-1], apex=((c[0], c[1], z + h), cols[-1]), m=m, smooth=smooth)

    def box(self, c, size, side, top, m=None, bevel=0.0, rotz=0.0, bottom=None, bevel_col=None):
        """Box standing on c (centre of its underside)."""
        hx, hy, h = size[0] / 2, size[1] / 2, size[2]
        m = (m or Matrix()) @ xf(c, (0, 0, rotz))
        if bevel:
            self.loft([rect(hx, hy), rect(hx, hy, h - bevel), rect(hx - bevel, hy - bevel, h)],
                      [side, bevel_col or top], top=top, bottom=bottom, m=m)
        else:
            self.loft([rect(hx, hy), rect(hx, hy, h)], [side], top=top, bottom=bottom, m=m)

    def sweep(self, path, prof, col, width=None, height=None, closed=False, caps=None, m=None, smooth=False,
              end_dir=None):
        """Profile [(lateral, z)] ordered right -> left, carried along a path of (x, y[, z]).
        col: colour or function (segment, strip) -> colour. width/height: scale per path point.
        end_dir: fixed direction (x, y) of both end cuts, so that segments join without gaps."""
        P = [Vector((p[0], p[1], p[2] if len(p) > 2 else 0)) for p in path]
        n, rows = len(P), []
        for i, p in enumerate(P):
            prev = P[i - 1] if closed or i else None
            nxt = P[(i + 1) % n] if closed or i < n - 1 else None
            t0 = ((p - prev) if prev is not None else (nxt - p)).to_2d().normalized()
            t1 = ((nxt - p) if nxt is not None else (p - prev)).to_2d().normalized()
            t = (t0 + t1).normalized()
            if end_dir and i in (0, n - 1): t = t0 = Vector(end_dir)
            k = 1 / max(t.dot(t0), .5)              # mitre keeps the ribbon width constant
            lat, w, h = Vector((-t.y, t.x)), width[i] if width else 1, height[i] if height else 1
            rows.append([(p.x + lat.x * o * w * k, p.y + lat.y * o * w * k, p.z + z * h) for o, z in prof])
        for i in range(n if closed else n - 1):
            a, b = rows[i], rows[(i + 1) % n]
            for s in range(len(prof) - 1):
                c = col(i, s) if callable(col) else col
                self.poly((a[s], b[s], b[s + 1], a[s + 1]), c, m, smooth)
        if caps:
            c0, c1 = caps if isinstance(caps, tuple) else (caps, caps)
            self.poly(rows[0], c0, m); self.poly(rows[-1][::-1], c1, m)

    def points(self):
        return [p for f in self.faces for p in f[0]]

    def transform(self, m):
        self.faces = [([m @ p for p in pts], c, s) for pts, c, s in self.faces]

    def clip_tile(self, half=2.0):
        """Cut everything at x, y = +-half (tiles are modelled past their border on purpose)."""
        for axis, sign in ((0, 1), (0, -1), (1, 1), (1, -1)):
            out = []
            for pts, c, s in self.faces:
                res = []
                for a, b in zip(pts, pts[1:] + pts[:1]):
                    da, db = half - sign * a[axis], half - sign * b[axis]
                    da, db = (0 if abs(da) < 1e-5 else da), (0 if abs(db) < 1e-5 else db)
                    if da >= 0: res.append(a)
                    if da * db < 0:
                        # interpolate in a fixed order so that opposite borders get identical points
                        p, q, dp, dq = (a, b, da, db) if da > db else (b, a, db, da)
                        v = p.lerp(q, dp / (dp - dq)); v[axis] = sign * half
                        res.append(v)
                if len(res) > 2 and max(half - sign * p[axis] for p in res) > 1e-5: out.append((res, c, s))
            self.faces = out

    def assert_seamless(self, half=2.0, axes=(0, 1)):
        """Border points on one side must equal those on the opposite side."""
        for axis in axes:
            side = [sorted({tuple(round(p[i], 4) + 0.0 for i in range(3) if i != axis) for p in self.points()
                            if abs(p[axis] - s * half) < 1e-4}) for s in (-1, 1)]
            assert side[0], f'nothing touches the border on axis {axis}'
            assert len(side[0]) == len(side[1]) and all(
                math.dist(a, b) < 5e-4 for a, b in zip(*side)), f'tile not seamless on axis {axis}: {side}'

    def to_object(self, name, loc=(0, 0, 0)):
        bm, slots = bmesh.new(), []
        for pts, col, smooth in self.faces:
            vs = []
            for p in pts:                           # collapsed sweep ends / tips: drop repeated corners
                if not any((p - q).length < 1e-6 for q in vs): vs.append(p)
            if len(vs) < 3: continue
            f = bm.faces.new([bm.verts.new(p) for p in vs])
            if col not in slots: slots.append(col)
            f.material_index, f.smooth = slots.index(col), smooth
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=2e-5)
        bmesh.ops.triangulate(bm, faces=bm.faces)   # the budget counts exactly what gets exported
        bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.calc_area() < 1e-8], context='FACES_ONLY')
        ob = la.finish_mesh(name, bm, [la.material(f'{name}_{i}') for i in range(len(slots))])
        la.colors_to_attribute(ob, slots, la.material(name, vertex_color=True))
        ob.location = loc
        return ob


def run(asset_id, build, center=False, fit=True, pivots=None):
    """build(body, shell) or build(base, lid) fills two Builders; saves .blend, exports .glb, checks it."""
    spec = next(a for a in json.load(open(os.path.join(ROOT, 'docs/spec/assets.json'))) if a['id'] == asset_id)
    names = ('base', 'lid') if asset_id == 'pickup_chest' else ('body', 'shell')
    la.reset_scene()
    parts = [Builder(), Builder()]
    build(*parts)
    parts = [(n, p) for n, p in zip(names, parts) if p.faces]
    pts = [q for _, p in parts for q in p.points()]
    lo, hi = Vector(map(min, zip(*pts))), Vector(map(max, zip(*pts)))
    if not asset_id.startswith('tile_'):
        s = spec['size_m'] / max(hi.x - lo.x, hi.y - lo.y) if fit else 1
        mid = (lo + hi) / 2 if center else Vector((0, 0, 0))
        for _, p in parts: p.transform(Matrix.Scale(s, 4) @ Matrix.Translation((-mid.x, -mid.y, -lo.z)))
        hi = (hi - lo) * s
        pivots = {k: (Vector(v) - Vector((mid.x, mid.y, lo.z))) * s for k, v in (pivots or {}).items()}
        limit = {'prop_': .6, 'borde': 1.2}.get(asset_id[:5])
        assert not limit or hi.z <= limit + 1e-4, f'{asset_id}: {hi.z:.3f} m high, limit {limit}'
    if spec['category'] == 'environment':
        assert not {c for _, p in parts for _, c, _ in p.faces} & YELLOWS, 'yellow is reserved for value'
    objects = []
    for n, p in parts:
        pivot = (pivots or {}).get(n)
        if pivot is not None: p.transform(Matrix.Translation(-pivot))
        objects.append(p.to_object(n, pivot if pivot is not None else (0, 0, 0)))
    tris = sum(la.tri_count(o) for o in objects)
    out = os.path.join(ROOT, 'tools/blender/out'); os.makedirs(out, exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(out, asset_id + '.blend'), compress=True)
    la.export_glb(os.path.join(ROOT, 'assets/models', spec['file']), objects)
    errors = check_assets.check(spec)
    if errors: raise RuntimeError(f'{asset_id}: ' + '; '.join(errors))
    print(f"OK {asset_id} tris={tris}/{spec['max_tris']}")
