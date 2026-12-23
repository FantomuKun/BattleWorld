"""enemy_corvette: single stout warship: wide hull, angular bridge, ringed helipad behind, one bow gun. Tier 12 swarm, sea path."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    k.prism(hull_outline(0.17, 0.62, 0.4, 0.9), 0, 0.13, 'D', 'K', bevel=0.03, bz=0.02, edge='W')
    k.prism([(-0.06, -0.12), (0.06, -0.12), (0.13, -0.02), (0.12, 0.08), (-0.12, 0.08), (-0.13, -0.02)], 0.13, 0.27, 'L', 'K', bevel=0.03, edge='W')
    k.box(0, 0.02, 0.18, 0.03, 0.27, 0.33, 'K', 'K')
    k.prism(ngon(8, 0.055), 0.13, 0.19, 'W', 'K', loc=(0, -0.17, 0), cap=False); k.box(0, -0.24, 0.03, 0.12, 0.15, 0.18, 'W', 'L')
    k.revolve([(0.1, 0.13), (0.1, 0.145), (0.065, 0.145), (0.065, 0.13)], 'WWW', 12, loc=(0, 0.19, 0), cap=False)
    k.pair([(0.15, -0.04), (0.26, 0.05), (0.26, 0.16), (0.15, 0.14)], 0.05, 'K')


run('enemy_corvette', build)
