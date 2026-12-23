"""enemy_barracuda: long silver lance with underslung jaw, dark back bars and forked tail. Tier 10 fast, sea path."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    st = [(-0.36, 0.035, 0.06, 0.14), (-0.27, 0.07, 0.04, 0.19), (-0.17, 0.095, 0.03, 0.22), (-0.09, 0.1, 0.03, 0.23), (-0.02, 0.1, 0.03, 0.23), (0.05, 0.095, 0.03, 0.22), (0.12, 0.08, 0.04, 0.2), (0.19, 0.065, 0.05, 0.18), (0.29, 0.03, 0.08, 0.15)]
    k.loft(st, lambda i, b: ('K' if i % 2 == 0 and i > 1 else 'L') if b == 0 else 'W' if b == 1 else 'D')
    k.prism([(-0.045, -0.3), (0, -0.44), (0.045, -0.3)], 0.03, 0.08, 'K', 'K', cap=False)
    k.eyes(0.07, -0.26, 0.15, 0.036, 'K')
    k.fin([(0, 0.24), (0.17, 0.42), (0.04, 0.35), (0, 0.34), (-0.04, 0.35), (-0.17, 0.42)], 0.1, 'D', 'K')
    k.pair([(0.085, -0.1), (0.19, 0.02), (0.08, -0.02)], 0.06, 'D', 'K'); k.pair([(0.07, 0.12), (0.15, 0.23), (0.055, 0.2)], 0.06, 'D', 'K')


run('enemy_barracuda', build)
