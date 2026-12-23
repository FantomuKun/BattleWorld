"""enemy_fry: hatchling: clear pale sliver with oversized eyes, dark spine and yolk sac. Tier 9 fast, sea path."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    k.loft([(-0.38, 0.03, 0.08, 0.15), (-0.31, 0.1, 0.04, 0.22), (-0.2, 0.125, 0.03, 0.25), (-0.04, 0.1, 0.04, 0.22), (0.14, 0.055, 0.07, 0.17), (0.26, 0.025, 0.1, 0.14)], lambda i, b: 'K' if b == 0 and i > 1 else 'W' if b < 2 else 'D')
    k.eyes(0.115, -0.28, 0.15, 0.075, 'WK', 8)
    k.fin([(0, 0.2), (0.12, 0.36), (0, 0.31), (-0.12, 0.36)], 0.1, 'D')
    k.pair([(0.09, -0.12), (0.22, -0.02), (0.08, 0.0)], 0.08, 'D')


run('enemy_fry', build)
