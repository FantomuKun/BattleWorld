"""boss_jupiter: giant with dark and pale bands, one great storm eye turned to the front, thin bright ring, four moons. Boss tier 19."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    R = 1.34; z = 1.2; k.at(0, 0.05)
    lat = [-90, -72, -58, -46, -36, -28, -18, -8, 0, 8, 18, 27, 36, 47, 60, 74, 90]
    band = 'DMDLWLDWLMDWLDMD'
    st = [(R * math.sin(rad(a)), max(0.0, R * math.cos(rad(a))) if abs(a) < 90 else 0, z - R * math.cos(rad(a)), z + R * math.cos(rad(a))) for a in lat]
    k.loft(st, lambda i, b: band[i], 40)
    c = (0, 0, z)
    # great storm, facing forward
    for w, h, col, t in ((0.52, 0.34, 'K', 0.015), (0.43, 0.27, 'W', 0.035), (0.31, 0.185, 'D', 0.055), (0.2, 0.11, 'W', 0.075), (0.085, 0.085, 'K', 0.095)):
        blot(k, c, R, -90, 48, [(w * math.cos(rad(a)), h * math.sin(rad(a))) for a in range(0, 360, 20)], col, t)
    for lon, la, w, h, col in ((40, 52, 0.16, 0.07, 'W'), (125, 40, 0.2, 0.08, 'K'), (150, 62, 0.13, 0.06, 'W'), (65, 30, 0.13, 0.055, 'K'), (-20, 30, 0.12, 0.06, 'W'), (200, 34, 0.13, 0.06, 'K')):
        t = math.atan2(-math.sin(rad(la)) * math.cos(rad(lon)), -math.sin(rad(lon)))   # long axis along the bands
        E = [(w * math.cos(rad(a)), h * math.sin(rad(a))) for a in range(0, 360, 40)]
        blot(k, c, R, lon, la, [(x * math.cos(t) - y * math.sin(t), x * math.sin(t) + y * math.cos(t)) for x, y in E], col, 0.02)
    # ring and moons, the two inner moons guard the front
    k.revolve([(1.47, 0.98), (1.58, 0.98), (1.58, 1.01), (1.47, 1.01)], 'DDWW', 64, loop=True, smooth=False)
    for a, r, col in ((-122, 0.2, 'DLW'), (-58, 0.2, 'DLW'), (28, 0.15, 'DML'), (160, 0.17, 'DML')):
        p = polar(1.54, a, 1.02); k.ball(p, r, col, 16, (-30, 8, 46, 90)); k.ball(p + Vector((0.05, 0.02, r * 0.9)), r * 0.28, 'K', 7, (0, 90), cap=False)


run('boss_jupiter', build)
