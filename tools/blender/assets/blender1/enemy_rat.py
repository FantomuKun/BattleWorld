"""enemy_rat: long dark body with pale back stripe, wedge snout with white teeth, dark paws, tail curled against the rump. Tier 10 fast, land path."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    k.loft([(-0.46, 0.03, 0.06, 0.13), (-0.36, 0.08, 0.04, 0.19), (-0.24, 0.125, 0.03, 0.25), (-0.13, 0.115, 0.04, 0.25), (0.04, 0.165, 0.02, 0.32), (0.2, 0.16, 0.02, 0.31), (0.31, 0.06, 0.07, 0.19)], lambda i, b: ('L' if i > 1 else 'M') if b == 0 else 'D' if b == 1 else 'K')
    for s in (-1, 1): k.ball((s * 0.13, -0.2, 0.22), 0.068, 'KW', 7, (-10, 35, 90), scale=(1, 1, 0.5), cap=False)
    k.eyes(0.07, -0.335, 0.17, 0.034, 'W')
    k.fin([(-0.035, -0.45), (0, -0.52), (0.035, -0.45)], 0.07, 'W')
    k.tube(bezier([(0, 0.29, 0.1), (0.1, 0.38, 0.08), (0.24, 0.32, 0.06), (0.23, 0.2, 0.05)], 7), [0.045, 0.043, 0.04, 0.036, 0.032, 0.027, 0.02, 0.008], lambda i, j: 'KW'[i % 2], 4, cap=False)
    k.pair([(0.1, -0.16), (0.22, -0.28), (0.25, -0.22), (0.14, -0.07)], 0.02, 'K'); k.pair([(0.1, 0.06), (0.24, 0.0), (0.26, 0.08), (0.13, 0.17)], 0.02, 'K')


run('enemy_rat', build)
