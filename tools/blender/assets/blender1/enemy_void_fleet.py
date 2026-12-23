"""enemy_void_fleet: three pale forks as a stretched spearhead. Tier 17 fast."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    for i, (x, y) in enumerate(((0, -0.3), (-0.23, 0.26), (0.23, 0.26))):
        k.at(x, y, 0.72); void_fork(k, 'W' if i == 0 else 'L', 'D' if i == 0 else 'W', 'DW')
        k.prism([(-0.09, 0.12), (0.09, 0.12), (0.06, 0.4), (-0.06, 0.4)], 0.1, 0.22, 'M' if i == 0 else 'D', 'D', bevel=0.02, edge='L')


run('enemy_void_fleet', build)
