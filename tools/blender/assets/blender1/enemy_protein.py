"""enemy_protein: folded bead chain winding behind a larger head bead. Tier 6 fast."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    k.ball((0, -0.2, 0.14), 0.175, 'KDW', 14, (-20, 12, 58, 90), warp=tear(1.25, 0.4))
    for x, y, r, c in ((0.15, -0.02, 0.135, 'LW'), (-0.06, 0.07, 0.13, 'KD'), (-0.2, 0.2, 0.12, 'LW'), (0.0, 0.27, 0.115, 'KD'), (0.17, 0.33, 0.105, 'LW')):
        k.ball((x, y, 0.1), r, c, 10, (-20, 25, 90))


run('enemy_protein', build)
