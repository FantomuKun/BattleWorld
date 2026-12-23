"""tile_a_micro: embossed cell-wall network (periodic Voronoi cells) on 4 x 4 m"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *  # noqa: E402,F401,F403


CELLS = [(-.66, -.81), (1.36, -.45), (0, 1.64), (2.73, 1.76)]        # one period; the pattern repeats every 4 m
WALL = .055


def cell(i):
    """Voronoi polygon of cell i, clipped against all neighbours including the periodic copies."""
    c, poly = Vector(CELLS[i]), [Vector(p) for p in ((-6, -6), (6, -6), (6, 6), (-6, 6))]
    for j, q in enumerate(CELLS):
        for dx in (-4, 0, 4):
            for dy in (-4, 0, 4):
                o = Vector((q[0] + dx, q[1] + dy))
                if (o - c).length < 1e-6: continue
                n, mid, out = o - c, (o + c) / 2, []
                for a, b in zip(poly, poly[1:] + poly[:1]):
                    da, db = (mid - a).dot(n), (mid - b).dot(n)
                    if da >= 0: out.append(a)
                    if da * db < 0: out.append(a.lerp(b, da / (da - db)))
                poly = out
    return poly


def inset(poly, d):
    out = []
    for i, p in enumerate(poly):
        u, v = (p - poly[i - 1]).normalized(), (poly[(i + 1) % len(poly)] - p).normalized()
        k = Vector((-u.y - v.y, u.x + v.x)).normalized()
        out.append(p + k * d / k.dot(Vector((-u.y, u.x))))
    return out


def build(body, shell):
    tone = lit(L, D, limit=.58)                                # one flank light, the other dark: reads as a raised wall
    for i in range(len(CELLS)):
        poly = cell(i); inner = inset(poly, WALL)
        for dx in (-4, 0, 4):
            for dy in (-4, 0, 4):
                n = len(poly)
                for j in range(n):
                    k = (j + 1) % n
                    body.poly([(p.x + dx, p.y + dy, z) for p, z in ((poly[j], 0), (poly[k], 0), (inner[k], -.03), (inner[j], -.03))], tone)
    body.clip_tile(); body.assert_seamless()


run('tile_a_micro', build)
