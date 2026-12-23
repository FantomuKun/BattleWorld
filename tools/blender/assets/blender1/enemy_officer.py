"""enemy_officer: broad flared coat, white peaked cap with black visor, yellow shoulder boards. Tier 11 tank, land path."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    k.prism([(-0.3, -0.12), (0.3, -0.12), (0.5, 0.16), (0.42, 0.36), (0.2, 0.3), (0, 0.4), (-0.2, 0.3), (-0.42, 0.36), (-0.5, 0.16)], 0.02, 0.2, 'D', 'K', bevel=0.05, edge='M')
    k.ball((0, -0.02, 0.2), 0.36, 'KDD', 10, (-20, 12, 50, 90), scale=(1, 0.55, 0.75))
    for s in (-1, 1):
        k.box(s * 0.25, -0.03, 0.17, 0.13, 0.36, 0.42, 'Y', 'O', rot=(0, 0, s * 12))
        k.tube([(s * 0.33, 0.0, 0.25), (s * 0.36, -0.16, 0.22), (s * 0.24, -0.28, 0.2)], [0.085, 0.08, 0.07], 'DDKK', 5)
        k.ball((s * 0.22, -0.31, 0.2), 0.075, 'W', 6, (0, 90), cap=False)
    k.revolve([(0.15, 0.42), (0.225, 0.52), (0.225, 0.55), (0.15, 0.6), (0, 0.6)], 'KKLW', 12, loc=(0, 0, 0), cap=False)
    k.prism([(-0.17, -0.12), (0, -0.33), (0.17, -0.12)], 0.44, 0.48, 'K', 'K', cap=False)
    k.prism([(0, -0.17), (0.045, -0.11), (0, -0.05), (-0.045, -0.11)], 0.6, 0.62, 'K', 'K', cap=False)


run('enemy_officer', build)
