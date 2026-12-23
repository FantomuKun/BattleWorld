"""enemy_stealth_bomber: flying wing: very wide dark boomerang with notched tail, pale spine, yellow cockpit slit. Tier 13 tank, land path."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    k.prism([(0, -0.3), (0.5, 0.12), (0.46, 0.21), (0.33, 0.13), (0.2, 0.26), (0.1, 0.18), (0, 0.29), (-0.1, 0.18), (-0.2, 0.26), (-0.33, 0.13), (-0.46, 0.21), (-0.5, 0.12)], 0.04, 0.1, 'D', 'K')
    k.pair([(0, -0.3), (0.5, 0.12), (0.485, 0.155), (0, -0.23)], 0.08, 'L', 'K', 0.04)
    k.hull([(0, -0.27, 0.1), (0.12, 0.0, 0.1), (-0.12, 0.0, 0.1), (0.07, 0.2, 0.1), (-0.07, 0.2, 0.1), (0.05, -0.1, 0.22), (-0.05, -0.1, 0.22), (0.03, 0.12, 0.18), (-0.03, 0.12, 0.18)], lambda c, n: 'M' if n.z > 0.8 else 'K')
    k.prism([(0, -0.19), (0.06, -0.11), (0.04, -0.08), (0, -0.13), (-0.04, -0.08), (-0.06, -0.11)], 0.15, 0.24, 'Y', 'Y', cap=False)
    k.pair([(0.15, -0.02), (0.23, 0.05), (0.21, 0.13), (0.14, 0.1)], 0.1, 'K', 'K', 0.04)
    k.pair([(0.27, 0.07), (0.36, 0.13), (0.34, 0.09)], 0.1, 'W', 'W', 0.02)


run('enemy_stealth_bomber', build)
