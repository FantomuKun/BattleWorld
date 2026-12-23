"""enemy_patrol_ships: three stubby patrol boats in a triangle, white bows inwards of a black hull line. Tier 12 swarm, sea path."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    for x, y in ((0, -0.3), (-0.34, 0.3), (0.34, 0.3)):
        k.at(x, y, 0.62)
        k.prism(hull_outline(0.24, 1.0, 0.42, 0.85), 0, 0.2, 'L', 'K', bevel=0.05, bz=0.03, edge='W', cap=False)
        k.box(0, 0.08, 0.3, 0.32, 0.2, 0.42, 'D', 'K', bevel=0.04, edge='K')
        k.box(0, 0.05, 0.2, 0.1, 0.42, 0.46, 'W', 'W')
        k.prism(ngon(6, 0.09), 0.2, 0.3, 'K', 'K', loc=(0, -0.2, 0), cap=False); k.box(0, -0.33, 0.05, 0.2, 0.24, 0.29, 'K', 'K')
        k.box(0, 0.38, 0.28, 0.1, 0.2, 0.26, 'M', 'K')


run('enemy_patrol_ships', build)
