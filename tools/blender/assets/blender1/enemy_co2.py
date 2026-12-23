"""enemy_co2: O=C=O in one line along the travel axis, double bonds as twin rails, tapered front oxygen, lone pairs swept back as fins. Tier 5 fast."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    k.ball((0, -0.17, 0.12), 0.2, 'MLW', 14, (-20, 12, 45, 90), warp=tear(1.3, 0.45))
    k.ball((0, 0.27, 0.12), 0.175, 'MLW', 12, (-20, 12, 45, 90))
    k.ball((0, 0.07, 0.15), 0.145, 'KKD', 12, (-20, 12, 45, 90))
    for x in (-0.085, 0.085): k.prism([(-0.04, -0.15), (0.04, -0.15), (0.04, 0.24), (-0.04, 0.24)], 0.06, 0.18, 'K', 'K', loc=(x, 0, 0), cap=False)
    for s in (-1, 1): k.cone((s * 0.11, 0.2, 0.11), (s * 0.31, 0.38, 0.08), 0.085, 0.03, 'KDDK', 4)


run('enemy_co2', build)
