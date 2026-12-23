"""enemy_void_cruiser: two long black prongs reaching forward around a white core. Tier 16 fast."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    void_fork(k, 'D', 'W', 'KW')
    k.prism([(-0.1, 0.1), (0.1, 0.1), (0.12, 0.24), (0.05, 0.46), (-0.05, 0.46), (-0.12, 0.24)], 0.06, 0.24, 'L', 'K', bevel=0.03, edge='M')
    k.pair([(0.17, 0.05), (0.27, 0.24), (0.26, 0.4), (0.15, 0.26)], 0.05, 'K', 'K', 0.05)
    k.box(0, 0.27, 0.05, 0.18, 0.24, 0.27, 'K', 'K')


run('enemy_void_cruiser', build)
