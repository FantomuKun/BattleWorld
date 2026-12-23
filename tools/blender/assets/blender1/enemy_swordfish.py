"""enemy_swordfish: heavy crescent-finned body behind a long white sword, yellow flank stripe. Tier 10 tank, sea path."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    k.loft([(-0.27, 0.05, 0.1, 0.2), (-0.18, 0.15, 0.05, 0.3), (-0.04, 0.215, 0.02, 0.38), (0.12, 0.185, 0.03, 0.36), (0.26, 0.1, 0.08, 0.28), (0.37, 0.035, 0.13, 0.22)], lambda i, b: 'D' if b == 0 else 'K' if b == 1 else 'L')
    k.cone((0, -0.24, 0.15), (0, -0.56, 0.13), 0.045, 0, 'WLWW', 4)
    k.eyes(0.14, -0.17, 0.22, 0.045, 'WK')
    k.pair([(0.13, -0.1), (0.36, 0.0), (0.45, 0.17), (0.3, 0.09), (0.14, 0.04)], 0.1, 'D', 'K', 0.04)
    k.pair([(0, 0.33), (0.2, 0.36), (0.36, 0.5), (0.16, 0.45), (0, 0.43)], 0.15, 'D', 'K', 0.04)
    k.fin([(0, -0.1), (0.035, 0.05), (0, 0.24), (-0.035, 0.05)], 0.3, 'L', thick=0.11)
    k.pair([(0.095, -0.06), (0.14, 0.0), (0.125, 0.16), (0.085, 0.16)], 0.3, 'Y', thick=0.055)


run('enemy_swordfish', build)
