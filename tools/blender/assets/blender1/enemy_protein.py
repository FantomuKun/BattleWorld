"""enemy_protein: folded bead chain winding behind a larger head bead. Tier 6 fast."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    P = bezier([(0, -0.23, 0.1), (0.14, -0.07, 0.09), (-0.12, 0.06, 0.09), (0.1, 0.2, 0.08), (-0.05, 0.31, 0.07)], 6)
    k.ball(P[0], 0.145, 'KDW', 12, (-20, 12, 60, 90), warp=tear(1.25, 0.35))
    for i, p in enumerate(P[1:]): k.ball(p, 0.118 - 0.008 * i, 'LW' if i % 2 == 0 else 'KD', 9, (-20, 25, 90))


run('enemy_protein', build)
