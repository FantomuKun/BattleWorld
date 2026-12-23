"""enemy_frigates: three slim frigates abreast, the middle one leading. Tier 13 swarm, sea path."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    for i, (x, y) in enumerate(((0, -0.14), (-0.37, 0.13), (0.37, 0.13))):
        k.at(x, y, 0.92); mini_ship(k, 0.145, 1.0, 'L' if i else 'D', 'D' if i else 'L')
        k.box(0, 0.33, 0.17, 0.13, 0.16, 0.18, 'K', 'K')


run('enemy_frigates', build)
