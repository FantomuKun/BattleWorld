"""enemy_fighter_squadron: five jets in a V. Tier 13 swarm, land and sea path."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    for i, (x, y) in enumerate(((0, -0.32), (-0.27, -0.02), (0.27, -0.02), (-0.5, 0.3), (0.5, 0.3))):
        k.at(x, y, 0.46); mini_jet(k, 'LW'[i % 2])


run('enemy_fighter_squadron', build)
