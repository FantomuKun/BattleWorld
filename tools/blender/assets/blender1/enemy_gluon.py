"""enemy_gluon: dark arrowhead pulling a white coil, the curl that stands for a gluon. Tier 1 fast."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    k.hull([(0, -0.38, 0.12), (0.22, -0.07, 0.1), (-0.22, -0.07, 0.1), (0, -0.1, 0.0)], 'K')
    k.hull([(0, -0.33, 0.13), (0.15, -0.09, 0.13), (-0.15, -0.09, 0.13), (0, -0.12, 0.27)], lambda c, n: 'D' if n.x < 0 else 'M')
    n = 24
    coil = [(0.15 * (1 - 0.3 * t) * math.cos(math.tau * 2.1 * t + 1.6), -0.07 + 0.38 * t,
             0.16 + 0.12 * math.sin(math.tau * 2.1 * t + 1.6)) for t in (i / n for i in range(n + 1))]
    k.tube(coil, [0.055 - 0.012 * i / n for i in range(n + 1)], 'WLWL', 4)


run('enemy_gluon', build)
