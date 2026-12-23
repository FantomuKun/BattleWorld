"""enemy_aphid: plump pale pear-shaped body, tiny head, long feelers, two rear tubes. Tier 9 swarm, land path."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    k.loft([(-0.2, 0, 0.1, 0.2), (-0.16, 0.09, 0.06, 0.24), (-0.05, 0.15, 0.04, 0.3), (0.09, 0.21, 0.03, 0.37), (0.2, 0.17, 0.04, 0.32), (0.29, 0, 0.12, 0.2)],
           lambda i, b: 'W' if b == 0 else 'L' if b == 1 else 'D', 10)
    k.ball((0, -0.2, 0.13), 0.085, 'KD', 8)
    k.legs([(0.1, -0.08, 0.22, -0.13, 0.29, -0.22), (0.15, 0.02, 0.27, 0.02, 0.34, 0.06), (0.15, 0.13, 0.25, 0.2, 0.29, 0.31)], 0.026)
    for s in (-1, 1):
        k.tube([(s * 0.04, -0.24, 0.18), (s * 0.13, -0.33, 0.2), (s * 0.2, -0.3, 0.14)], [0.02, 0.018, 0.012], 'K', 3, cap=False)
        k.cone((s * 0.09, 0.2, 0.28), (s * 0.13, 0.33, 0.3), 0.035, 0.022, 'K', 4)


run('enemy_aphid', build)
