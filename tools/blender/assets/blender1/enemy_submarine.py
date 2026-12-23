"""enemy_submarine: broad whale-back hull, black sail with white mast, wide bow and stern planes, yellow deck hatch. Tier 12 tank, sea path."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    k.loft([(-0.5, 0, 0.12, 0.2), (-0.46, 0.11, 0.07, 0.29), (-0.34, 0.2, 0.02, 0.37), (-0.1, 0.225, 0.0, 0.4), (0.15, 0.2, 0.01, 0.37), (0.36, 0.1, 0.08, 0.28), (0.48, 0.03, 0.14, 0.2)], lambda i, b: 'M' if b == 0 else 'D' if b == 1 else 'K', 10)
    k.prism([(0, -0.24), (0.075, -0.16), (0.075, 0.04), (0, 0.12), (-0.075, 0.04), (-0.075, -0.16)], 0.36, 0.56, 'K', 'K', bevel=0.02, edge='D')
    k.box(0, -0.09, 0.04, 0.1, 0.56, 0.6, 'W', 'W')
    k.pair([(0.17, -0.3), (0.4, -0.22), (0.4, -0.12), (0.19, -0.14)], 0.18, 'L', 'K', 0.04)
    k.pair([(0.05, 0.28), (0.34, 0.36), (0.36, 0.5), (0.03, 0.46)], 0.17, 'L', 'K', 0.04)
    k.prism(ngon(8, 0.06), 0.36, 0.42, 'Y', 'O', loc=(0, 0.2, 0), cap=False)
    k.pair([(0.06, -0.4), (0.13, -0.36), (0.13, -0.28), (0.07, -0.3)], 0.3, 'W', thick=0.075)


run('enemy_submarine', build)
