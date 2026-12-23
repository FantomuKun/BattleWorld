"""enemy_clownfish: stubby dark body with three broad white bands, round paddle fins. Tier 10 swarm, sea path."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    st = [(-0.3, 0.03, 0.1, 0.18), (-0.25, 0.1, 0.05, 0.26), (-0.18, 0.145, 0.03, 0.31), (-0.12, 0.165, 0.02, 0.33), (-0.02, 0.17, 0.02, 0.34), (0.06, 0.15, 0.03, 0.31), (0.13, 0.1, 0.06, 0.26), (0.18, 0.06, 0.09, 0.22)]
    k.loft(st, lambda i, b: 'W' if i in (2, 4, 6) else 'D' if b < 2 else 'K')
    k.eyes(0.11, -0.24, 0.2, 0.045, 'WK')
    k.fin([(0.04, 0.16), (0.14, 0.24), (0.13, 0.34), (0, 0.37), (-0.13, 0.34), (-0.14, 0.24), (-0.04, 0.16)], 0.13, 'D', 'K')
    k.fin([(0.05, 0.31), (0, 0.33), (-0.05, 0.31), (0, 0.2)], 0.16, 'W', thick=0.01)
    k.pair([(0.14, -0.13), (0.27, -0.13), (0.31, -0.05), (0.26, 0.03), (0.15, -0.02)], 0.1, 'D', 'K')


run('enemy_clownfish', build)
