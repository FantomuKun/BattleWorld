"""enemy_virus: bacteriophage: long faceted head in front, ringed tail, base plate and splayed leg fibres. Tier 7 fast."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    r = 0.155
    k.hull([(0, -0.4, 0.17)] + [(r * math.cos(rad(a)), -0.27, 0.17 + r * math.sin(rad(a))) for a in range(0, 360, 60)]
           + [(r * math.cos(rad(a)), -0.09, 0.17 + r * math.sin(rad(a))) for a in range(0, 360, 60)] + [(0, 0.0, 0.17)],
           lambda c, n: 'K' if n.z < 0.3 else 'D' if n.z < 0.7 else 'W')
    k.tube([(0, 0.0, 0.15), (0, 0.055, 0.15), (0, 0.11, 0.15), (0, 0.165, 0.15), (0, 0.22, 0.15)], [0.055, 0.075, 0.055, 0.075, 0.055],
           lambda i, j: 'WK'[i // 2], 6, smooth=False)
    k.prism(ngon(6, 0.095), 0.09, 0.22, 'K', 'K', loc=(0, 0.23, 0), cap=False)
    for sx, y in ((1, 0.08), (-1, 0.08), (1, 0.34), (-1, 0.34)):
        k.tube([(sx * 0.05, 0.23, 0.15), (sx * 0.17, (0.23 + y) / 2, 0.24), (sx * 0.25, y, 0.0)], [0.026, 0.026, 0.02], 'K', 3)


run('enemy_virus', build)
