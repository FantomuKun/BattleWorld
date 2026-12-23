"""weapon_shield_plate: curved plate for Bastion/Citadel, bulging to the front and leaning back so its face shows from above."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    n, A, B = 7, [], []
    def arc(r, z, a): return polar(r, -90 + a, z) + Vector((0, 0.85, 0))
    rows = [(0.98, 0.0), (0.98, 0.07), (0.8, 0.34), (0.74, 0.38), (0.68, 0.36), (0.86, 0.0)]
    pts, faces, cols = [], [], []
    for i in range(n + 1):
        a = -31 + 62 * i / n
        pts += [arc(r, z, a) for r, z in rows]
    m = len(rows)
    for i in range(n):
        for j, c in enumerate('WYWLM'): faces.append((i * m + j, i * m + j + 1, (i + 1) * m + j + 1, (i + 1) * m + j)); cols.append('H' if c == 'Y' and i % 2 else c)
    faces += [tuple(range(m)), tuple(range(n * m, n * m + m))]; cols += 'WW'
    k._emit('body', pts, faces, cols, False, True)


run('weapon_shield_plate', build)
