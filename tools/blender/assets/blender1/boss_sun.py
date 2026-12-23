"""boss_sun: white star with spiralling dark granulation that winds into a torn black maw with a white-hot core, long flares thrown forward, short corona behind, pale halo. Boss tier 20."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *

R, C = 1.05, Vector((0, 0.2, 1.0))
TILT = rad(43)                                                        # maw axis: from straight up towards the front
AX, EX = Vector((0, -math.sin(TILT), math.cos(TILT))), Vector((1, 0, 0)); EY = AX.cross(EX)


def at(polar_deg, lon_deg, r):
    a, b = rad(polar_deg), rad(lon_deg)
    return C + (AX * math.cos(a) + (EX * math.cos(b) + EY * math.sin(b)) * math.sin(a)) * r


def cap(k, deg, col, r, side):
    """Plate on the maw axis; deg(i) gives the polar angle of each outline point."""
    n = len(deg); pts = [at(0, 0, r)] + [at(d, 360 * i / n, r) for i, d in enumerate(deg)] + [at(d, 360 * i / n, R - 0.03) for i, d in enumerate(deg)]
    faces = [(0, 1 + i, 1 + (i + 1) % n) for i in range(n)] + [(1 + i, 1 + n + i, 1 + n + (i + 1) % n, 1 + (i + 1) % n) for i in range(n)]
    k._emit('body', pts, faces, [col] * n + [side] * n, False, False)


def build(k):
    # surface: filaments spiralling out of the maw, twisted grid so that tone borders are smooth curves; gaps break them into granulation
    rings = [26, 37, 48, 59, 71, 84, 98, 112, 128]; n = 56; m = len(rings) - 1
    pts = [at(a, 360 * i / n + 78 * (1 - (1 - j / m) ** 1.7), R) for j, a in enumerate(rings) for i in range(n)]
    faces, cols = [], []
    for j in range(m):
        for i in range(n):
            q, t = i // 7, 'WLDDDLW'[i % 7]
            if t == 'D' and (j + q * 3) % 5 == 4: t = 'L'                      # gap in the filament
            elif t == 'D' and (j >= 6 or (j + q * 3) % 5 == 0): t = 'M'    # filament ends fade
            elif t == 'W' and (j + q * 2) % 6 == 1: t = 'L'
            faces.append((j * n + i, (j + 1) * n + i, (j + 1) * n + (i + 1) % n, j * n + (i + 1) % n)); cols.append(t)
    k._emit('body', pts, faces, cols, True, False)
    # maw: white-hot torn lip, black throat, glowing core
    cap(k, [36 if i % 2 else 28 for i in range(22)], 'W', R + 0.05, 'L')
    cap(k, [30 if i % 2 else 22 for i in range(22)], 'K', R + 0.08, 'K')
    cap(k, [14 if i % 2 else 8 for i in range(14)], 'W', R + 0.12, 'L')
    # corona: broad tongues all swept one way, longest straight ahead, dark short ones in the gaps
    o = Vector((0, 0.2, 0)); m = 30
    for i in range(m):
        long = i % 2 == 0; a = -98 + 360 * i / m; f = abs((360 * i / m + 180) % 360 - 180); g = max(0, 1 - f / 85)   # f: angle of the tip from the front
        L = (1.62 if i % 4 == 0 else 1.46) + (0.68 if i == 0 else 0.5 if i % 4 == 0 else 0.4) * g if long else 1.3 + 0.2 * g
        w = (1 + 0.45 * g) if long else 1
        P = [o + polar(r, a + b, h) for b, r, h in ((-9, 0.86, 1.3), (-5, 1.02, 1.1), (0, 1.02 + (L - 1.02) * 0.3, 0.98), (5, 1.02 + (L - 1.02) * 0.65, 0.93), (13 - 5 * g, L, 0.92))]
        k.tube(P, [0.03, 0.12 * w, 0.13 * w, 0.085 * w, 0.006] if long else [0.03, 0.1, 0.1, 0.06, 0.006], (lambda i, j: 'MMLWW'[i]) if long else 'DDMM', 4)
    k.revolve([(0.96, 0.86), (1.3, 0.86), (1.3, 0.88), (0.96, 0.88)], 'WWWW', 48, loc=(0, 0.2, 0), loop=True, to='shell')


run('boss_sun', build)
