"""enemy_ladybug: broad spotted dome split down the middle, black head with one yellow face mark. Tier 9 tank, land path."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    k.revolve([(0.94, 0.0), (1, 0.15), (0.72, 0.72), (0, 1)], 'KDD', 16, loc=(0, 0.07, 0.04), scale=(0.44, 0.42, 0.34))
    k.tube([(0, -0.24, 0.285), (0, 0.07, 0.39), (0, 0.375, 0.285), (0, 0.485, 0.1)], 0.028, 'K', 4, cap=False)
    for x, y, z, r in ((0.2, -0.08, 0.31, 0.085), (0.28, 0.14, 0.285, 0.08), (0.14, 0.29, 0.31, 0.075)):
        for s in (-1, 1): k.ball((s * x, y, z - 0.02), r, 'W', 8, (0, 90), scale=(1, 1, 0.75), cap=False)
    k.ball((0, -0.33, 0.1), 0.18, 'KK', 10, scale=(1.25, 0.8, 1))
    k.eyes(0.15, -0.4, 0.2, 0.05, 'W')
    k.ball((0, -0.38, 0.22), 0.055, 'Y', 6, (0, 90), cap=False)
    k.legs([(0.33, -0.2, 0.45, -0.28, 0.5, -0.36), (0.38, 0.05, 0.5, 0.05, 0.55, 0.1), (0.34, 0.3, 0.45, 0.36, 0.49, 0.45)], 0.03)


run('enemy_ladybug', build)
