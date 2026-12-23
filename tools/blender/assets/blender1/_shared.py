"""Builders shared by all blender1 assets (player, enemies, bosses, weapons).

An asset script defines build(k) and calls run('<id>', build). `k` is a Kit: every method appends one
part to the opaque `body` (default) or to the translucent `shell` (to='shell').

Colours are one-letter codes. Banded parts take one letter per band, listed from the bottom up:
  Y yellow  H light yellow  O dark yellow  W white  L light  M mid  D dark  K black
M nearly equals the ground of band A, so use it inside a shape and never as its outline.
"""
import json, math, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, '..', '..', '..', '..'))
sys.path.insert(0, os.path.join(ROOT, 'tools', 'blender'))
import bpy, bmesh
from mathutils import Euler, Matrix, Vector
import lib_asset as lib

HEX = {'Y': '#F7D358', 'H': '#FFE68A', 'O': '#C9A63A', 'W': '#FFFFFF',
       'L': '#DCDCDC', 'M': '#8C8C8C', 'D': '#434343', 'K': '#0A0A0A'}
CODES = 'YHOWLMDK'
SLOT = {c: i for i, c in enumerate(CODES)}
LATS = {2: (-20, 38, 90), 3: (-20, 12, 48, 90), 4: (-20, 5, 30, 60, 90), 5: (-22, 0, 20, 42, 66, 90)}
PLAYER_OUT = 0.68      # radius reached by the parts around the 1.0 m core of player forms 2-5 (list: 1.35 m overall)
rad = math.radians


def polar(r, deg, z=0.0):
    """Point at angle deg in the ground plane; 0 = +X, -90 = front (-Y)."""
    return Vector((r * math.cos(rad(deg)), r * math.sin(rad(deg)), z))


def tear(stretch=1.5, pinch=0.5):
    """Warp for ball(): pull the front (-Y) half of the unit sphere into a rounded tip."""
    def f(p):
        if p.y < 0:
            p.x *= 1 - pinch * p.y * p.y
            p.y *= stretch
        return p
    return f


def ngon(n, r, start=-90.0, sx=1.0, sy=1.0):
    return [(r * sx * math.cos(rad(start + 360 * i / n)), r * sy * math.sin(rad(start + 360 * i / n))) for i in range(n)]


def plus_outline(a, w):
    """Plus sign: arm length a, half stroke w."""
    return [(w, -a), (w, -w), (a, -w), (a, w), (w, w), (w, a), (-w, a), (-w, w), (-a, w), (-a, -w), (-w, -w), (-w, -a)]


def height_tones(low, mid, high, a=0.2, b=0.75):
    """Colour function for hull()/ico(): tone by how far a facet looks upwards."""
    return lambda c, n: high if n.z > b else mid if n.z > a else low


class Kit:
    def __init__(self):
        self.bm = {'body': bmesh.new(), 'shell': bmesh.new()}
        self.M = Matrix.Identity(4)

    def at(self, x=0, y=0, scale=1.0, turn=0.0, z=0.0):
        """Place all following parts: k.at(x, y, scale, turn in degrees); k.at() returns to the origin."""
        self.M = Matrix.LocRotScale(Vector((x, y, z)), Euler((0, 0, rad(turn))), Vector((scale,) * 3))
        return self

    # -- plumbing ---------------------------------------------------------------------------------
    def _emit(self, to, pts, faces, cols, smooth, closed):
        """faces = index tuples, cols = code per face. Winding is made to point outwards here."""
        bm = self.bm[to]
        vs = [bm.verts.new(self.M @ Vector(p)) for p in pts]
        fs = []
        for f, c in zip(faces, cols):
            bf = bm.faces.new([vs[i] for i in f])
            bf.material_index = SLOT[c]; bf.smooth = smooth
            fs.append(bf)
        if closed:
            bmesh.ops.recalc_face_normals(bm, faces=fs)
        else:                              # open part: orient away from its own centre (convex parts only)
            mid = sum((v.co for v in vs), Vector()) / len(vs)
            for bf in fs: bf.normal_update()
            if sum(bf.calc_area() * bf.normal.dot(bf.calc_center_median() - mid) for bf in fs) < 0:
                bmesh.ops.reverse_faces(bm, faces=fs)
        for bf in fs: bf.normal_update()
        return vs

    # -- round parts ------------------------------------------------------------------------------
    def revolve(self, prof, cols, seg=12, loc=(0, 0, 0), scale=(1, 1, 1), rot=(0, 0, 0), warp=None,
                smooth=True, cap=True, to='body', start=-90.0, loop=False):
        """Spin (r, z) points around Z, listed bottom to top; r = 0 is a pole. cols: one code per band."""
        if len(cols) == 1: cols = cols * (len(prof) if loop else len(prof) - 1)
        M = Matrix.LocRotScale(Vector(loc), Euler([rad(a) for a in rot]), Vector(scale))
        pts, rows = [], []
        for r, z in prof:
            if r < 1e-6:
                rows.append([len(pts)] * seg); pts.append(Vector((0, 0, z)))
            else:
                rows.append(list(range(len(pts), len(pts) + seg)))
                pts += [polar(r, start + 360 * i / seg, z) for i in range(seg)]
        if warp: pts = [warp(p) for p in pts]
        pts = [M @ p for p in pts]
        faces, fc = [], []
        pairs = list(zip(rows, rows[1:])) + ([(rows[-1], rows[0])] if loop else [])
        for (a, b), c in zip(pairs, cols):
            for i in range(seg):
                j = (i + 1) % seg
                f = []
                for v in (a[i], a[j], b[j], b[i]):
                    if v not in f: f.append(v)
                faces.append(tuple(f)); fc.append(c)
        if cap and not loop:
            for row, c in ((rows[0], cols[0]), (rows[-1], cols[-1])):
                if len(set(row)) > 1: faces.append(tuple(row)); fc.append(c)
        return self._emit(to, pts, faces, fc, smooth, cap or loop)

    def ball(self, loc, r, cols, seg=12, lats=None, **kw):
        """Sphere without its never-visible underside. Bands of tone from rim (first) to top (last)."""
        lats = lats or LATS[len(cols)]
        s = kw.pop('scale', (1, 1, 1))
        prof = [(0.0 if l == 90 else math.cos(rad(l)), math.sin(rad(l))) for l in lats]
        return self.revolve(prof, cols, seg, loc, [r * c for c in s], **kw)

    def ring(self, loc, R, r, cols='W', seg=20, sides=4, rot=(0, 0, 0), scale=(1, 1), flat=1.0, arc=None, **kw):
        """Torus. With 4 sides: cols = outer-top, inner-top, inner-bottom, outer-bottom. arc=(from, to) degrees."""
        E = Euler([rad(a) for a in rot]).to_matrix()
        a0, a1 = arc or (-90, 270)
        n = seg if not arc else seg + 1
        P = [E @ Vector((R * scale[0] * math.cos(rad(a0 + (a1 - a0) * i / seg)),
                         R * scale[1] * math.sin(rad(a0 + (a1 - a0) * i / seg)), 0)) + Vector(loc) for i in range(n)]
        return self.tube(P, r, cols, sides, closed=not arc, up=E @ Vector((0, 0, 1)), flat=flat, **kw)

    def tube(self, P, r, cols='W', sides=5, closed=False, up=None, flat=1.0, phase=None, smooth=True, to='body', cap=True):
        """Sweep a polygon along P. r: number or one per point. cols: one code, one per side, or f(segment, side)."""
        P = [Vector(p) for p in P]; n = len(P)
        R = [r] * n if isinstance(r, (int, float)) else list(r)
        phase = (-30 if sides == 3 else 0) if phase is None else phase
        u = Vector(up) if up else Vector((0, 0, 1))
        pts = []
        for i, p in enumerate(P):
            t = (P[(i + 1) % n] - P[i - 1]) if closed else (P[min(i + 1, n - 1)] - P[max(i - 1, 0)])
            t.normalize()
            w = u - t * u.dot(t)
            if w.length < 1e-3: w = Vector((0, 1, 0)) - t * t.y
            w.normalize()
            if not up: u = w                               # parallel transport
            v = t.cross(w)
            for j in range(sides):
                a = rad(phase + 360 * j / sides)
                pts.append(p + v * (R[i] * math.cos(a)) + w * (R[i] * flat * math.sin(a)))
        col = cols if callable(cols) else (lambda i, j: cols[j % len(cols)])
        faces, fc = [], []
        for i in range(n if closed else n - 1):
            a, b = i * sides, ((i + 1) % n) * sides
            for j in range(sides):
                k = (j + 1) % sides
                faces.append((a + j, a + k, b + k, b + j)); fc.append(col(i, j))
        if not closed and cap:
            faces += [tuple(range(sides)), tuple(range((n - 1) * sides, n * sides))]; fc += [col(0, 0), col(n - 2, 0)]
        return self._emit(to, pts, faces, fc, smooth, closed or cap)

    def cone(self, a, b, ra, rb, cols='D', seg=6, smooth=False, to='body', cap=True):
        """Frustum from a to b; rb = 0 gives a spike. cols: one code or one per side."""
        a, b = Vector(a), Vector(b)
        if rb > 1e-6: return self.tube([a, b], [ra, rb], cols, seg, smooth=smooth, to=to, cap=cap)
        t = (b - a).normalized(); w = Vector((0, 0, 1)) - t * t.z
        w = w.normalized() if w.length > 1e-3 else Vector((0, 1, 0))
        v = t.cross(w)
        pts = [a + v * (ra * math.cos(math.tau * j / seg)) + w * (ra * math.sin(math.tau * j / seg)) for j in range(seg)] + [b]
        faces = [(j, (j + 1) % seg, seg) for j in range(seg)]; fc = [cols[j % len(cols)] for j in range(seg)]
        if cap: faces.append(tuple(range(seg))); fc.append(cols[0])
        return self._emit(to, pts, faces, fc, smooth, cap)

    def loft(self, st, cols, sides=8, to='body', smooth=True):
        """Body along Y through stations (y, half width, z low, z high[, x shift]); half width 0 makes a point.
        cols(i, band) -> code, or one code per band: 0 top, 1 shoulder, 2 flank, 3 belly side, 4 belly."""
        def band(j):
            a = (j + 1) * 360 / sides
            return int(abs(a - 90 if a <= 270 else a - 450) / (360 / sides) + 0.01)
        col = cols if callable(cols) else (lambda i, b: cols[min(b, len(cols) - 1)])
        pts, rows = [], []
        for q in st:
            y, w, z0, z1 = q[:4]; x = q[4] if len(q) > 4 else 0.0
            if w <= 1e-6: rows.append([len(pts)] * sides); pts.append(Vector((x, y, (z0 + z1) / 2))); continue
            rows.append(list(range(len(pts), len(pts) + sides)))
            for j in range(sides):
                a = rad((j + 0.5) * 360 / sides)
                pts.append(Vector((x + w * math.cos(a) / math.cos(rad(180 / sides)), y, (z0 + z1) / 2 + (z1 - z0) / 2 * math.sin(a))))
        faces, fc = [], []
        for i in range(len(rows) - 1):
            for j in range(sides):
                n = (j + 1) % sides; f = []
                for v in (rows[i][j], rows[i][n], rows[i + 1][n], rows[i + 1][j]):
                    if v not in f: f.append(v)
                faces.append(tuple(f)); fc.append(col(i, band(j)))
        for q, i in ((rows[0], 0), (rows[-1], len(rows) - 2)):
            if len(set(q)) > 1: faces.append(tuple(q)); fc.append(col(i, 2))
        return self._emit(to, pts, faces, fc, smooth, True)

    # -- faceted parts ----------------------------------------------------------------------------
    def prism(self, outline, z0, z1, top='L', side='D', bevel=0.0, bz=None, edge=None, loc=(0, 0, 0), rot=(0, 0, 0),
              cap=True, to='body', smooth=False, shrink=None):
        """Extruded polygon. bevel insets the top rim (star-shaped outlines), bz = bevel height, edge = its colour."""
        M = Matrix.LocRotScale(Vector(loc), Euler([rad(a) for a in rot]), Vector((1, 1, 1)))
        n = len(outline); cx = sum(p[0] for p in outline) / n; cy = sum(p[1] for p in outline) / n
        layers = [[(x, y, z0) for x, y in outline]]
        if bevel:
            layers.append([(x, y, z1 - (bevel if bz is None else bz)) for x, y in outline])
            q = []
            for x, y in outline:
                d = math.hypot(x - cx, y - cy); s = (d - bevel) / d
                q.append((cx + (x - cx) * s, cy + (y - cy) * s, z1))
            layers.append(q)
        else:
            layers.append([(x, y, z1) for x, y in outline])
        pts = [M @ Vector(p) for l in layers for p in l]; faces, fc = [], []
        for l in range(len(layers) - 1):
            c = (edge or side) if l == 1 else side
            for i in range(n):
                j = (i + 1) % n
                faces.append((l * n + i, l * n + j, (l + 1) * n + j, (l + 1) * n + i)); fc.append(c)
        faces.append(tuple(range((len(layers) - 1) * n, len(layers) * n))); fc.append(top)
        if cap: faces.append(tuple(range(n))); fc.append(side)
        return self._emit(to, pts, faces, fc, smooth, cap)

    def hull(self, points, col, to='body', loc=(0, 0, 0), smooth=False):
        """Convex hull. col: code or f(centre, normal) -> code."""
        t = bmesh.new()
        for p in points: t.verts.new(Vector(p) + Vector(loc))
        r = bmesh.ops.convex_hull(t, input=t.verts)
        junk = {g for g in r['geom_interior'] if isinstance(g, bmesh.types.BMVert)}
        if junk: bmesh.ops.delete(t, geom=list(junk), context='VERTS')
        bmesh.ops.recalc_face_normals(t, faces=t.faces)
        bmesh.ops.dissolve_limit(t, angle_limit=0.02, verts=t.verts, edges=t.edges)
        return self._copy(t, col, to, smooth)

    def ico(self, loc, r, col, sub=1, scale=(1, 1, 1), rot=(0, 0, 0), smooth=False, to='body', cut=None):
        """Icosphere (sub 1 = 20, sub 2 = 80 triangles). cut drops facets whose centre is below that height."""
        t = bmesh.new()
        M = Matrix.LocRotScale(Vector(loc), Euler([rad(a) for a in rot]), Vector(scale))
        bmesh.ops.create_icosphere(t, subdivisions=sub, radius=r, matrix=M)
        if cut is not None:
            bmesh.ops.delete(t, geom=[f for f in t.faces if f.calc_center_median().z < loc[2] + cut], context='FACES')
        return self._copy(t, col, to, smooth)

    def _copy(self, t, col, to, smooth):
        t.verts.index_update(); t.normal_update()
        pts = [v.co.copy() for v in t.verts]; faces = [tuple(v.index for v in f.verts) for f in t.faces]
        fc = [col(f.calc_center_median(), f.normal) if callable(col) else col for f in t.faces]
        closed = all(len(e.link_faces) == 2 for e in t.edges)
        t.free()
        return self._emit(to, pts, faces, fc, smooth, closed)

    def box(self, x, y, w, l, z0, z1, top='L', side='D', bevel=0.0, edge=None, cap=False, **kw):
        """Block centred at x, y; bevel > 0 slopes the upper rim inwards."""
        o = [(-w / 2, -l / 2), (w / 2, -l / 2), (w / 2, l / 2), (-w / 2, l / 2)]
        return self.prism(o, z0, z1, top, side, bevel=bevel, bz=bevel * 0.6, edge=edge, loc=(x, y, 0), cap=cap, **kw)

    def fin(self, pts, z=0.1, col='D', side=None, thick=0.03):
        """Thin flat plate lying in the ground plane, for fins, wings and ears."""
        return self.prism(pts, z, z + thick, col, side or col, cap=False)

    def pair(self, pts, z=0.1, col='D', side=None, thick=0.03):
        """fin() plus its mirror image at x -> -x."""
        for s in (1, -1): self.fin([(s * x, y) for x, y in pts], z, col, side, thick)

    def legs(self, legs, r=0.022, col='K', z=0.12):
        """Bent legs on both sides, each (hip x, y, knee x, y, foot x, y)."""
        for a, b, c, d, e, f in legs:
            for s in (-1, 1): self.tube([(s * a, b, z), (s * c, d, z + 0.05), (s * e, f, 0.0)], [r, r, r * 0.7], col, 3, cap=False)

    def eyes(self, x, y, z, r, cols='WK', seg=6):
        for s in (-1, 1): self.ball((s * x, y, z), r, cols, seg, (-10, 38, 90) if len(cols) > 1 else (-10, 90), cap=False)

    # -- recurring motifs -------------------------------------------------------------------------
    def plus(self, loc, r, a=0.55, w=0.2, top='W', side='L', cap=False):
        """Proton mark: plus sign lying on top of a ball of radius r at loc."""
        x, y, z = loc
        return self.prism(plus_outline(a * r, w * r), z + 0.78 * r, z + 1.04 * r, top, side, loc=(x, y, 0), cap=cap)

    def zero(self, loc, r, R=0.42, w=0.13, cols='KKKK', seg=12, sides=3):
        """Neutron mark: ring lying on top of a ball of radius r at loc."""
        x, y, z = loc
        return self.ring((x, y, z + 0.92 * r), R * r, w * r, cols, seg, sides)


def core(k, top='H'):
    """The yellow player core, 1.0 m across and identical in all five forms; centre at Z 0.5."""
    k.ball((0, 0, 0.5), 0.5, 'OYYY' + top, 48, (-40, -4, 20, 42, 64, 90))


def cap_patch(k, r, lon, lat, cols, n=(4, 3), thick=0.05, edge='K', c=(0, 0, 0.5)):
    """Raised plate lying on a sphere of radius r: lon/lat ranges in degrees, tones along lat."""
    (a0, a1), (b0, b1) = lon, lat; nx, ny = n
    def p(i, j, rr):
        a, b = a0 + (a1 - a0) * i / nx, b0 + (b1 - b0) * j / ny
        return polar(rr * math.cos(rad(b)), a, rr * math.sin(rad(b))) + Vector(c)
    w = nx + 1
    pts = [p(i, j, r + thick) for j in range(ny + 1) for i in range(w)]; faces, fc = [], []
    for j in range(ny):
        for i in range(nx): faces.append((j * w + i, j * w + i + 1, (j + 1) * w + i + 1, (j + 1) * w + i)); fc.append(cols[j % len(cols)])
    rim = [i for i in range(w)] + [j * w + nx for j in range(1, ny + 1)] + [ny * w + i for i in range(nx - 1, -1, -1)] + [j * w for j in range(ny - 1, 0, -1)]
    m = len(pts); pts += [(pts[i] - Vector(c)) * ((r - 0.02) / (r + thick)) + Vector(c) for i in rim]
    for q in range(len(rim)):
        z = (q + 1) % len(rim); faces.append((rim[q], m + q, m + z, rim[z])); fc.append(edge)
    vs = k._emit('body', pts, faces, fc, True, True)
    mid = Vector(c); f = vs[w + 1].link_faces[0]           # open sheet: make sure the outside faces out
    if f.normal.dot(f.calc_center_median() - mid) < 0:
        bmesh.ops.reverse_faces(k.bm['body'], faces=list({f for v in vs for f in v.link_faces}))


# -- toy vehicles, about 1 m long, front = -Y; place them with k.at() ---------------------------------
def hull_outline(w, l, bow=0.32, stern=0.8, mid=0.0):
    """Ship plan: half beam w, length l, bow = pointed share of the length, stern = transom width / beam."""
    r = [(0, -l / 2), (w * 0.62, -l / 2 + bow * l * 0.5), (w, -l / 2 + bow * l), (w, l * 0.3), (w * stern, l / 2)]
    return r + [(-x, y) for x, y in r[:0:-1]]


def mini_tank(k, hull='L', turret='D', w=0.5, guns=1, top='W'):
    k.box(0, 0.03, w + 0.3, 0.94, 0, 0.2, 'K', 'K')
    k.prism([(-w / 2, -0.36), (-w * 0.3, -0.5), (w * 0.3, -0.5), (w / 2, -0.36), (w / 2, 0.46), (-w / 2, 0.46)], 0.1, 0.3, hull, 'D', cap=False)
    k.prism(ngon(6, w * 0.42, 0, 1, 1.15), 0.3, 0.46, turret, 'K', loc=(0, 0.08, 0), cap=False)
    for i in range(guns): k.box((i - (guns - 1) / 2) * 0.17, -0.42, 0.085, 0.66, 0.34, 0.42, turret, 'K')
    if top: k.prism(ngon(5, w * 0.17), 0.46, 0.5, top, top, loc=(0, 0.1, 0), cap=False)


def mini_jet(k, body='L', wing='D', canopy='K', sweep=0.32, span=0.46):
    k.prism([(0, -0.24), (span, sweep - 0.08), (span, sweep + 0.06), (0.12, 0.27), (-0.12, 0.27), (-span, sweep + 0.06), (-span, sweep - 0.08)], 0.08, 0.13, wing, 'K', cap=False)
    k.hull([(0, -0.55, 0.12), (0.085, -0.2, 0.07), (-0.085, -0.2, 0.07), (0.1, 0.4, 0.08), (-0.1, 0.4, 0.08), (0.05, -0.15, 0.24), (-0.05, -0.15, 0.24), (0.06, 0.4, 0.2), (-0.06, 0.4, 0.2)], lambda c, n: body if n.z > 0.2 else 'D')
    k.hull([(0, -0.36, 0.17), (0.04, -0.2, 0.22), (-0.04, -0.2, 0.22), (0, -0.05, 0.25), (0, -0.2, 0.28)], canopy)
    k.pair([(0.06, 0.3), (0.24, 0.42), (0.24, 0.5), (0.06, 0.46)], 0.12, wing, 'K')


def mini_ship(k, w=0.15, l=1.0, deck='L', house='D', gun='K', side='K', bow=0.32):
    k.prism(hull_outline(w, l, bow), 0, 0.16, deck, side, bevel=0.03, bz=0.02, edge='W', cap=False)
    k.box(0, 0.06, w * 1.15, l * 0.26, 0.16, 0.32, house, 'K', bevel=0.02)
    k.box(0, 0.0, w * 0.75, l * 0.09, 0.32, 0.42, 'W', 'D')
    k.prism(ngon(6, w * 0.42), 0.16, 0.24, gun, gun, loc=(0, -l * 0.22, 0), cap=False)
    k.box(0, -l * 0.3, w * 0.22, l * 0.14, 0.19, 0.23, gun, gun)


def mini_soldier(k, coat='D', helmet='LW', pack='M'):
    k.ball((0, 0.02, 0.2), 0.3, coat * 2, 7, (-10, 30, 90), scale=(1, 0.62, 0.6), cap=False)
    k.ball((0, -0.02, 0.36), 0.18, helmet, 6, (-10, 40, 90), cap=False)
    k.box(0.14, -0.24, 0.09, 0.4, 0.24, 0.32, 'K', 'K')


# -- space: our own families. "Void" = open forks and crescents around a bright core, "Fortress" = hexagonal bastions --
def star_fighter(k, body='L', wing='D', edge='W', glow='W', detail=True):
    """Needle hull between forward-swept wings, one large engine."""
    k.pair([(0.05, 0.16), (0.36, -0.2), (0.42, -0.3), (0.41, -0.06), (0.12, 0.36), (0.05, 0.36)], 0.08, wing, 'K', 0.05)
    if detail: k.pair([(0.35, -0.19), (0.42, -0.3), (0.41, -0.06), (0.35, 0.03)], 0.12, edge, 'L', 0.025)
    k.hull([(0, -0.5, 0.12), (0.075, -0.12, 0.06), (-0.075, -0.12, 0.06), (0.1, 0.34, 0.06), (-0.1, 0.34, 0.06), (0.05, -0.05, 0.22), (-0.05, -0.05, 0.22), (0.065, 0.32, 0.22), (-0.065, 0.32, 0.22)], lambda c, n: body if n.z > 0.25 else 'D')
    k.prism([(0, -0.24), (0.035, -0.12), (0, 0.04), (-0.035, -0.12)], 0.17, 0.25, 'K', 'K', cap=False)
    k.prism(ngon(5, 0.09, 90), 0.08, 0.24, glow, 'K', loc=(0, 0.38, 0), cap=False)


def void_fork(k, body='D', edge='W', core='W'):
    """Two long prongs reaching forward around a core: the cruiser of the void family."""
    k.pair([(0.05, 0.12), (0.075, -0.22), (0.12, -0.5), (0.2, -0.12), (0.185, 0.2), (0.09, 0.42), (0.0, 0.3)], 0.04, body, 'K', 0.1)
    k.pair([(0.15, -0.35), (0.2, -0.12), (0.185, 0.2), (0.09, 0.42), (0.14, 0.18), (0.155, -0.1)], 0.13, edge, edge, 0.03)
    k.ball((0, 0.02, 0.1), 0.072, core, 6, (-10, 35, 90), cap=False)


def void_crescent(k, body='D', edge='W', core='W', seg=5, horn=0.5):
    """Broad crescent, horns forward, core in the opening: the heavy line of the void family."""
    out = [polar(0.5, a) for a in [-52 + 142 * i / seg for i in range(seg + 1)]]
    inn = [polar(0.31, a) + Vector((0, -0.05, 0)) for a in [90 - 128 * i / seg for i in range(seg)]]
    o = [(p.x, p.y) for p in out + inn]
    k.pair(o, 0.0, edge, 'L', 0.12)
    c = [(x * 0.93, y * 0.93 + (0.012 if y > 0 else 0)) for x, y in o[:seg + 1]] + [(x * 1.12, y * 1.12 + 0.02) for x, y in o[seg + 1:]]
    k.pair(c, 0.1, body, 'K', 0.08)
    if seg > 3: k.ball((0, 0.02, 0.08), 0.15, ('K' if core != 'K' else 'W') + core, 10, (-10, 30, 90), cap=False)
    else: k.ball((0, 0.02, 0.08), 0.15, core, 6, (0, 90), cap=False)


def fortress(k, wall='L', roof='D', keep='W', towers=6, seg=6):
    """Hexagonal bastion with corner towers and a gate prow in front."""
    k.prism(ngon(6, 0.4), 0, 0.2, roof, 'K', bevel=0.07, bz=0.03, edge=wall, cap=False)
    for i in range(6):
        p = polar(0.38, -60 + 60 * i - 30)
        if i != 0: k.prism(ngon(seg, 0.115), 0, 0.3, wall, 'K', loc=(p.x, p.y, 0), cap=False)
    k.prism([(-0.13, -0.3), (-0.09, -0.52), (0.09, -0.52), (0.13, -0.3)], 0, 0.26, wall, 'K', cap=False)
    k.prism(ngon(6, 0.17, 0), 0.2, 0.38, keep, 'K', cap=False)


def blot(k, c, R, lon, lat, outline, col, thick=0.02, side=None):
    """Patch on a sphere: star-shaped outline in metres on the tangent plane (x = east, y = north), bent to the surface."""
    c = Vector(c); d = polar(math.cos(rad(lat)), lon, math.sin(rad(lat)))
    e = Vector((-math.sin(rad(lon)), math.cos(rad(lon)), 0)); n = d.cross(e)
    P = lambda x, y, r: c + (d * R + e * x + n * y).normalized() * r
    m = len(outline)
    pts = [P(0, 0, R + thick)] + [P(x / 2, y / 2, R + thick) for x, y in outline] + [P(x, y, R + thick) for x, y in outline] + [P(x, y, R - 0.03) for x, y in outline]
    faces, fc = [], []
    for i in range(m):
        j = (i + 1) % m
        faces += [(0, 1 + i, 1 + j), (1 + i, 1 + m + i, 1 + m + j, 1 + j), (1 + m + i, 1 + 2 * m + i, 1 + 2 * m + j, 1 + m + j)]; fc += [col, col, side or col]
    vs = k._emit('body', pts, faces, fc, True, True)
    f = vs[0].link_faces[0]
    if f.normal.dot(d) < 0: bmesh.ops.reverse_faces(k.bm['body'], faces=list({f for v in vs for f in v.link_faces}))


def crater(k, c, R, lon, lat, r, rim='L', floor='D', seg=14, h=0.05):
    """Raised ring with a darker floor."""
    d = polar(math.cos(rad(lat)), lon, math.sin(rad(lat)))
    blot(k, c, R, lon, lat, ngon(seg, r), floor, 0.012)
    e = Vector((-math.sin(rad(lon)), math.cos(rad(lon)), 0)); n = d.cross(e); o = Vector(c) + d * math.sqrt(R * R - r * r)
    k.tube([o + e * r * math.cos(math.tau * i / seg) + n * r * math.sin(math.tau * i / seg) for i in range(seg)], h, rim, 3, closed=True, up=d)


def rock(k, x, y, z, r, seed, tones='KDML', n=14, flat=0.75):
    """Irregular convex boulder."""
    import random
    q = random.Random(seed); pts = []
    for i in range(n):
        t = 1 - 2 * (i + 0.5) / n; a = i * 2.39996 + q.random() * 0.5; s = r * (0.8 + 0.4 * q.random()); w = math.sqrt(1 - t * t)
        pts.append((w * math.cos(a) * s, w * math.sin(a) * s, t * s * flat))
    k.hull(pts, lambda c, m: tones[3] if m.z > 0.86 else tones[2] if m.z > 0.55 else tones[1] if m.z > 0.1 else tones[0], loc=(x, y, z))


def bezier(pts, n):
    """n+1 points on a Catmull-Rom spline through pts."""
    P = [Vector(p) for p in pts]; P = [2 * P[0] - P[1]] + P + [2 * P[-1] - P[-2]]
    out, m = [], len(P) - 3
    for i in range(n + 1):
        x = min(i / n * m, m - 1e-9); s = int(x); t = x - s
        a, b, c, d = P[s:s + 4]
        out.append(0.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return out


def run(asset_id, build, fit=True):
    """Build, size to the asset list, check the budget, save out/<id>.blend, export assets/models/<id>.glb."""
    spec = next(a for a in json.load(open(os.path.join(ROOT, 'docs', 'spec', 'assets.json'))) if a['id'] == asset_id)
    lib.reset_scene()
    k = Kit(); build(k)
    obs = []
    for name, bm in k.bm.items():
        if not bm.faces: bm.free(); continue
        ob = lib.finish_mesh(name, bm, [lib.material(c, HEX[c]) for c in CODES])
        if name == 'shell' and len({p.material_index for p in ob.data.polygons}) != 1:
            raise SystemExit(f'{asset_id}: shell needs exactly one colour')
        lib.colors_to_attribute(ob, [HEX[c] for c in CODES], lib.material(name, vertex_color=True))
        obs.append(ob)
    pts = [v.co for o in obs for v in o.data.vertices]
    lo = [min(p[i] for p in pts) for i in range(3)]; hi = [max(p[i] for p in pts) for i in range(3)]
    size = max(hi[0] - lo[0], hi[1] - lo[1])
    s = spec['size_m'] / size if fit else 1.0
    centred = asset_id.startswith('proj_') or asset_id == 'weapon_bar'
    dz = -(lo[2] + hi[2]) / 2 if centred else -lo[2]      # one shift for body and shell together
    for o in obs: o.data.transform(Matrix.Scale(s, 4) @ Matrix.Translation((0, 0, dz))); o.data.update()
    tris = sum(lib.tri_count(o) for o in obs)
    if tris > spec['max_tris']: raise RuntimeError(f"{asset_id}: {tris} tris > {spec['max_tris']}")
    if abs(size * s / spec['size_m'] - 1) > 0.1 + 1e-6: raise RuntimeError(f'{asset_id}: size {size * s:.3f} m, list {spec["size_m"]}')
    for m in list(bpy.data.materials):
        if not m.users: bpy.data.materials.remove(m)
    # BW_OUT redirects both files, to test a rebuild without touching the accepted models
    alt = os.environ.get('BW_OUT'); models = alt or os.path.join(ROOT, 'assets', 'models')
    out = alt or os.path.join(ROOT, 'tools', 'blender', 'out'); os.makedirs(out, exist_ok=True)
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(out, asset_id + '.blend'))
    lib.export_glb(os.path.join(models, asset_id + '.glb'), obs)
    print(f'BUILT {asset_id}: {tris}/{spec["max_tris"]} tris, {size * s:.3f} m, fit x{s:.3f}, {"+".join(o.name for o in obs)}')
