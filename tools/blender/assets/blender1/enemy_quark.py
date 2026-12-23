"""enemy_quark: black cut crystal with a white table facet. Tier 1 swarm."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    girdle = [polar(0.3, a, 0.16) for a in range(-90, 270, 60)]
    crown = [polar(0.19, a, 0.34) for a in range(-60, 300, 60)]
    base = [polar(0.17, a, 0.0) for a in range(-60, 300, 60)]
    k.hull(girdle + crown + base, lambda c, n: 'M' if n.z > 0.9 else 'D' if n.z > 0.45 else 'K')
    k.prism(ngon(6, 0.125, -60), 0.34, 0.39, 'W', 'L', cap=False)


run('enemy_quark', build)
