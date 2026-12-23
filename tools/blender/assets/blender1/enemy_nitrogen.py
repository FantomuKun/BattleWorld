"""enemy_nitrogen: dark dart carrying three white bars, the triple bond. Tier 4 fast."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    k.ball((0, 0, 0.07), 0.2, 'KDD', 14, (-20, 12, 50, 90), warp=tear(1.9, 0.5))
    for x, y0, y1 in ((-0.1, -0.1, 0.13), (0, -0.2, 0.17), (0.1, -0.1, 0.13)):
        k.prism([(-0.028, y0), (0.028, y0), (0.028, y1), (-0.028, y1)], 0.15, 0.285, 'W', 'L', loc=(x, 0, 0), cap=False)
    for s in (-1, 1): k.cone((s * 0.09, 0.1, 0.08), (s * 0.17, 0.33, 0.06), 0.07, 0, 'K', 4)


run('enemy_nitrogen', build)
