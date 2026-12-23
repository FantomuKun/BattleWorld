"""enemy_co2: O=C=O in one line along the travel axis, double bonds as twin bars, tapered front oxygen. Tier 5 fast."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    k.ball((0, -0.19, 0.1), 0.14, 'LWW', 12, (-20, 12, 45, 90), warp=tear(1.75, 0.55))
    k.ball((0, 0.265, 0.1), 0.105, 'LWW', 12, (-20, 12, 45, 90))
    k.ball((0, 0.03, 0.12), 0.115, 'KKD', 12, (-20, 12, 50, 90))
    for x in (-0.055, 0.055): k.prism([(-0.024, -0.2), (0.024, -0.2), (0.024, 0.28), (-0.024, 0.28)], 0.06, 0.16, 'K', 'K', loc=(x, 0, 0), cap=False)


run('enemy_co2', build)
