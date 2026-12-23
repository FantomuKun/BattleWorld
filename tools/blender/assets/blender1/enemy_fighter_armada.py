"""enemy_fighter_armada: seven jets as one long spearhead. Tier 14 fast, land path."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    for i, (x, y) in enumerate(((0, -0.44), (-0.19, -0.15), (0.19, -0.15), (0, 0.07), (-0.2, 0.33), (0.2, 0.33), (0, 0.5))):
        k.at(x, y, 0.36, z=0.05 * (i % 3)); mini_jet(k, 'WL'[i in (1, 2, 4, 5)], 'KD'[i in (1, 2, 4, 5)], 'K')


run('enemy_fighter_armada', build)
