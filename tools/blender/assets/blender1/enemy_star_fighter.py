"""enemy_star_fighter: needle hull between forward-swept wings, white wing tips, one big engine. Tier 15 fast."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    star_fighter(k, 'L', 'D', 'W', 'W')
    k.pair([(0.085, 0.24), (0.2, 0.4), (0.2, 0.5), (0.085, 0.42)], 0.16, 'D', 'K', 0.05)
    k.pair([(0.055, -0.1), (0.085, 0.0), (0.085, 0.22), (0.055, 0.22)], 0.19, 'K', 'K', 0.03)


run('enemy_star_fighter', build)
