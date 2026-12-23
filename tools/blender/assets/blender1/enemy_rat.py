"""enemy_rat: long dark body, wedge snout with white teeth, small ears, thick ringed tail. Tier 10 fast, land path."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    k.loft([(-0.42, 0.03, 0.06, 0.13), (-0.33, 0.075, 0.04, 0.18), (-0.22, 0.12, 0.03, 0.24), (-0.12, 0.105, 0.04, 0.23), (0.02, 0.145, 0.02, 0.29), (0.14, 0.14, 0.02, 0.28), (0.22, 0.05, 0.07, 0.18)], lambda i, b: 'M' if b == 0 and i < 2 else 'D' if b < 2 else 'K')
    for s in (-1, 1): k.ball((s * 0.115, -0.2, 0.2), 0.06, 'KL', 7, (-10, 35, 90), scale=(1, 1, 0.5), cap=False)
    k.eyes(0.065, -0.31, 0.16, 0.032, 'W')
    k.fin([(-0.03, -0.42), (0, -0.47), (0.03, -0.42)], 0.07, 'W')
    k.tube(bezier([(0, 0.2, 0.11), (0.09, 0.3, 0.08), (0.16, 0.38, 0.06), (0.05, 0.44, 0.05)], 7), [0.045, 0.042, 0.038, 0.034, 0.03, 0.025, 0.018, 0.008], lambda i, j: 'KL'[i % 2], 4, cap=False)
    k.pair([(0.1, -0.12), (0.21, -0.22), (0.23, -0.17), (0.13, -0.05)], 0.02, 'L'); k.pair([(0.1, 0.08), (0.22, 0.03), (0.23, 0.1), (0.12, 0.17)], 0.02, 'L')


run('enemy_rat', build)
