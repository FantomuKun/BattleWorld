"""enemy_goldfish: fat round body, flowing three-lobed veil tail, yellow cap on the head. Tier 9 tank, sea path."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    k.loft([(-0.47, 0.07, 0.12, 0.24), (-0.4, 0.17, 0.06, 0.36), (-0.24, 0.26, 0.02, 0.46), (-0.05, 0.27, 0.02, 0.48), (0.1, 0.17, 0.08, 0.38), (0.2, 0.06, 0.15, 0.28)], lambda i, b: 'L' if b == 0 else 'W' if b == 1 else 'D', 10)
    k.ball((0, -0.27, 0.4), 0.13, 'Y', 9, (0, 90), scale=(1, 0.9, 0.8), cap=False)
    k.eyes(0.2, -0.34, 0.27, 0.07, 'WK', 7)
    k.pair([(0.02, 0.12), (0.2, 0.2), (0.46, 0.42), (0.34, 0.5), (0.13, 0.42)], 0.18, 'D', 'K', 0.04)
    k.fin([(-0.05, 0.14), (0.05, 0.14), (0.1, 0.5), (0, 0.44), (-0.1, 0.5)], 0.23, 'M', 'K', 0.03)
    k.pair([(0.22, -0.18), (0.45, -0.1), (0.46, 0.04), (0.24, -0.02)], 0.12, 'D', 'K')


run('enemy_goldfish', build)
