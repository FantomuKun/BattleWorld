"""enemy_jet_fighter: broad twin-tail delta with canards, black canopy, white wing edges, yellow engine glow. Tier 12 tank, land and sea path."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    k.prism([(0, -0.22), (0.13, -0.16), (0.5, 0.2), (0.5, 0.31), (0.16, 0.36), (-0.16, 0.36), (-0.5, 0.31), (-0.5, 0.2), (-0.13, -0.16)], 0.1, 0.15, 'D', 'K', cap=False)
    k.pair([(0.13, -0.16), (0.5, 0.2), (0.5, 0.25), (0.13, -0.08)], 0.12, 'W', 'L', 0.045)
    k.loft([(-0.54, 0, 0.12, 0.17), (-0.4, 0.05, 0.08, 0.22), (-0.2, 0.09, 0.06, 0.29), (0.05, 0.13, 0.05, 0.27), (0.4, 0.13, 0.06, 0.24)], 'LMDK')
    k.hull([(0, -0.4, 0.21), (0.05, -0.24, 0.26), (-0.05, -0.24, 0.26), (0, -0.05, 0.28), (0, -0.24, 0.32)], 'K')
    k.pair([(0.06, -0.3), (0.21, -0.18), (0.2, -0.13), (0.07, -0.18)], 0.16, 'D', 'K')
    for s in (-1, 1):
        k.prism([(s * 0.13, 0.2), (s * 0.26, 0.4), (s * 0.27, 0.5), (s * 0.15, 0.42)], 0.2, 0.34, 'L', 'K', cap=False)
        k.tube([(s * 0.075, 0.38, 0.16), (s * 0.075, 0.45, 0.16)], [0.065, 0.055], 'K', 8); k.ball((s * 0.075, 0.45, 0.15), 0.055, 'YY', 7, (0, 45, 90), cap=False)


run('enemy_jet_fighter', build)
