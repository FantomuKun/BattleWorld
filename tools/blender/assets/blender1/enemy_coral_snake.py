"""enemy_coral_snake: thick banded body rolled into a broad coil, raised head in front with yellow neck band. Tier 10 tank, land path."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    n = 24; P, R = [], []
    for i in range(n + 1):
        t = i / n; a = -60 + 610 * t; r = 0.13 + 0.27 * min(1, t * 1.25)
        P.append(polar(r, a, 0.3 - 0.2 * t)); R.append(0.085 if t < 0.85 else 0.085 * (1 - (t - 0.85) / 0.15 * 0.9))
    k.tube(P, R, lambda i, j: 'KKWDDW'[i % 6], 4, phase=0)
    k.tube([P[0], (0.02, -0.26, 0.36), (0, -0.35, 0.37)], [0.085, 0.08, 0.075], lambda i, j: 'KY'[i], 6, cap=False)
    k.loft([(-0.55, 0.045, 0.31, 0.38), (-0.48, 0.1, 0.29, 0.43), (-0.4, 0.105, 0.29, 0.45), (-0.33, 0.07, 0.3, 0.43)], 'DKK')
    k.eyes(0.08, -0.45, 0.41, 0.035, 'W')


run('enemy_coral_snake', build)
