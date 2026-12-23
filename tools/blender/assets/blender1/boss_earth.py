"""boss_earth: dark ocean world, Africa and Europe facing up in pale grey, white cloud bands, pale atmosphere, orbital ring that opens into two pincers in front, one small moon. Boss tier 18."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    R = 1.2; c = (0, 0.1, 1.0)
    k.ball(c, R, 'LMDDDD', 48, (-24, -4, 7, 24, 44, 66, 90))
    def geo(lon0, lat0, outline, col, side, thick):
        """Outline in geographic degrees; Africa faces the camera, north is up on screen."""
        a, b = rad(75), rad(12); view, north = Vector((0, -math.cos(a), math.sin(a))), Vector((0, math.sin(a), math.cos(a)))
        def P(lon, lat):
            u, f = rad(lon - 20), rad(lat)
            return Vector((1, 0, 0)) * math.cos(f) * math.sin(u) + north * (math.cos(b) * math.sin(f) - math.sin(b) * math.cos(f) * math.cos(u)) + view * (math.sin(b) * math.sin(f) + math.cos(b) * math.cos(f) * math.cos(u))
        d = P(lon0, lat0); mlon, mlat = math.degrees(math.atan2(d.y, d.x)), math.degrees(math.asin(d.z))
        e = Vector((-math.sin(rad(mlon)), math.cos(rad(mlon)), 0)); n = d.cross(e); pts = []
        for (x0, y0), (x1, y1) in zip(outline, outline[1:] + outline[:1]):
            for t in (0, 0.5) if max(abs(x1 - x0), abs(y1 - y0)) > 13 else (0,):
                q = P(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t); w = q.dot(d); pts.append((R * q.dot(e) / w, R * q.dot(n) / w))
        blot(k, c, R, mlon, mlat, pts, col, thick, side)
    for lon0, lat0, o in (
        (19, 8, [(-6, 35), (10, 37), (20, 32), (32, 31), (36, 22), (43, 12), (51, 11), (40, -5), (40, -16), (33, -27), (20, -35), (12, -17), (9, 0), (5, 5), (-8, 5), (-17, 14), (-14, 26)]),
        (22, 53, [(-9, 38), (-2, 44), (-5, 49), (4, 52), (10, 58), (5, 62), (20, 70), (40, 67), (46, 50), (38, 46), (28, 41), (22, 37), (16, 41), (12, 44), (3, 42)]),
        (72, 45, [(44, 50), (39, 67), (70, 72), (100, 68), (100, 50), (96, 25), (88, 22), (78, 9), (72, 20), (62, 25), (56, 27), (48, 31), (36, 36), (38, 46)]),
        (46, 23, [(36, 34), (49, 32), (56, 26), (59, 22), (52, 16), (44, 13), (39, 21)]),
        (-52, -12, [(-35, -6), (-39, -19), (-49, -28), (-60, -36), (-67, -20), (-68, 0), (-60, 9), (-49, 3)]),
        (-38, 72, [(-21, 71), (-42, 60), (-52, 68), (-58, 77), (-35, 82), (-18, 79)]),
        (47, -19, [(44, -24), (50, -14), (49, -25)])): geo(lon0, lat0, o, 'L', 'M', 0.03)
    for lon0, lat0, w, h in ((-14, -24, 17, 4.5), (-4, -40, 22, 4), (-34, 30, 15, 4.5), (-22, 46, 11, 3.5), (72, -10, 15, 4.5), (62, -36, 20, 4.5), (24, 3, 13, 3), (72, 56, 15, 3.5)):
        geo(lon0, lat0, [(lon0 - w, lat0 - h * 0.5), (lon0 - w * 0.4, lat0 - h), (lon0 + w * 0.3, lat0 - h * 0.7), (lon0 + w, lat0 + h * 0.4), (lon0 + w * 0.3, lat0 + h), (lon0 - w * 0.45, lat0 + h * 0.5)], 'W', 'L', 0.055)
    # orbital ring: broken in front, ending in two pincers
    n = 40; P = [Vector(c) + polar(1.56, -58 + 296 * i / n, -0.25) for i in range(n + 1)]
    k.tube(P, 0.085, lambda i, j: ('W' if j < 2 else 'D') if i % 4 else 'D', 4, flat=0.6)
    for a in range(-40, 230, 45):
        p = Vector(c) + polar(1.56, a, -0.2); k.box(p.x, p.y, 0.3, 0.24, p.z - 0.1, p.z + 0.14, 'L', 'D', bevel=0.05, edge='W', rot=(0, 0, a))
        k.box(p.x, p.y, 0.09, 0.14, p.z + 0.14, p.z + 0.18, 'K', 'K', rot=(0, 0, a))
    for s in (-1, 1):
        q = [Vector(c) + Vector((s * x, y, -0.25)) for x, y in ((0.95, -1.18), (0.72, -1.46), (0.4, -1.68), (0.08, -1.76))]
        k.tube(bezier(q, 7), [0.13, 0.17, 0.17, 0.155, 0.13, 0.1, 0.06, 0.01], 'WLDD', 6)
        k.ball(q[0], 0.2, 'DLW', 12, (-30, 10, 50, 90))
    k.ball((1.22, 1.2, 1.35), 0.2, 'DLW', 16, (-24, 8, 44, 90)); k.ball((1.17, 1.16, 1.53), 0.05, 'D', 7, (0, 90), cap=False)
    k.revolve([(1.1, 0.9), (1.36, 0.9), (1.36, 0.92), (1.1, 0.92)], 'WWWW', 48, loc=(0, 0.1, 0), loop=True, to='shell')


run('boss_earth', build)
