"""enemy_ant: three black segments, jaws in front, six long legs, pale band on the abdomen. Tier 9 fast, land path."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    k.loft([(-0.38, 0.05, 0.08, 0.17), (-0.31, 0.11, 0.06, 0.22), (-0.22, 0.1, 0.06, 0.22), (-0.15, 0.03, 0.1, 0.16), (-0.08, 0.065, 0.08, 0.21), (0.03, 0.055, 0.08, 0.2), (0.08, 0.025, 0.1, 0.15),
            (0.14, 0.11, 0.05, 0.24), (0.22, 0.125, 0.04, 0.26), (0.28, 0.105, 0.05, 0.24), (0.39, 0, 0.1, 0.14)], lambda i, b: 'L' if i == 7 and b < 3 else 'D' if b == 0 else 'K')
    k.legs([(0.05, -0.08, 0.19, -0.17, 0.27, -0.32), (0.05, -0.02, 0.22, -0.02, 0.32, 0.05), (0.05, 0.03, 0.2, 0.12, 0.29, 0.31)], 0.026)
    for s in (-1, 1): k.tube([(s * 0.05, -0.35, 0.18), (s * 0.13, -0.42, 0.22), (s * 0.12, -0.52, 0.18)], [0.02, 0.018, 0.012], 'K', 3, cap=False)
    k.eyes(0.075, -0.33, 0.17, 0.034, 'W')


run('enemy_ant', build)
