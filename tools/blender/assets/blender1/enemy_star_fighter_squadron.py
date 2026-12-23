"""enemy_star_fighter_squadron: five star fighters, one in each corner and the leader in the middle. Tier 16 swarm."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    for i, (x, y) in enumerate(((0, 0), (-0.36, -0.3), (0.36, -0.3), (-0.36, 0.34), (0.36, 0.34))):
        k.at(x, y, 0.54 if i else 0.6); star_fighter(k, 'W' if i == 0 else 'L', 'K' if i == 0 else 'D')


run('enemy_star_fighter_squadron', build)
