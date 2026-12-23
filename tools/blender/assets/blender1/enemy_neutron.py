"""enemy_neutron: pale drop with a black zero ring and a dark tail collar. Tier 2 fast."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    k.ball((0, 0, 0.09), 0.21, 'DLW', 14, (-20, 8, 45, 90), warp=tear(1.75, 0.42))
    k.zero((0, -0.03, 0.09), 0.21, 0.46, 0.17)
    k.cone((0, 0.12, 0.1), (0, 0.34, 0.08), 0.13, 0.19, 'K', 8)


run('enemy_neutron', build)
