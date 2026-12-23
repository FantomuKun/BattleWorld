"""enemy_light_tank_squadron: four light tanks in a diamond. Tier 13 swarm, land path."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    for i, (x, y) in enumerate(((0, -0.36), (-0.37, 0.0), (0.37, 0.0), (0, 0.3))):
        k.at(x, y, 0.44); mini_tank(k, 'LW'[i % 2], 'D', 0.42, 1, 'W' if i % 2 == 0 else None)


run('enemy_light_tank_squadron', build)
