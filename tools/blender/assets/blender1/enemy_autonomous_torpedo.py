"""enemy_autonomous_torpedo: long dark cylinder, white warhead, band marks, cruciform fins and propeller. Tier 11 fast, sea path."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    z = 0.13
    k.loft([(-0.36, 0, z, z), (-0.34, 0.055, z - 0.055, z + 0.055), (-0.27, 0.095, z - 0.095, z + 0.095), (-0.16, 0.1, z - 0.1, z + 0.1), (-0.12, 0.1, z - 0.1, z + 0.1), (0.1, 0.1, z - 0.1, z + 0.1), (0.14, 0.1, z - 0.1, z + 0.1), (0.24, 0.06, z - 0.06, z + 0.06)],
           lambda i, b: 'W' if i < 3 else 'K' if i == 3 else 'W' if i == 5 else 'D' if b < 2 else 'K')
    k.pair([(0.05, 0.12), (0.21, 0.22), (0.21, 0.3), (0.05, 0.27)], z - 0.015, 'K')
    k.pair([(0.09, -0.08), (0.17, 0.0), (0.09, 0.03)], z - 0.015, 'K')
    k.box(0, 0.2, 0.03, 0.17, z, z + 0.2, 'L', 'K')
    for a in (20, 80, 140): k.box(0, 0.34, 0.04, 0.2, z - 0.015, z + 0.02, 'M', 'K', rot=(0, 0, a))
    k.box(0, 0.3, 0.05, 0.12, z - 0.03, z + 0.03, 'K', 'K')


run('enemy_autonomous_torpedo', build)
