"""enemy_red_blood_cell: biconcave disc squeezed to a drop as in a capillary: dark rim, pale crest, deep dimple. Tier 8 fast."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    k.revolve([(0.8, 0), (1, 0.3), (0.84, 0.62), (0.66, 0.62), (0.36, 0.3), (0, 0.24)], 'KDLKD', 20, scale=(0.25, 0.28, 0.22), warp=tear(1.5, 0.4))


run('enemy_red_blood_cell', build)
