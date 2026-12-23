"""enemy_amino_acid: branched molecule: dark centre, pale amine left, double-oxygen acid right, yellow side group behind. Tier 6 tank."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    k.ball((0, 0, 0.15), 0.18, 'KD', 12)
    k.ball((-0.27, -0.06, 0.12), 0.135, 'LW', 9)
    for p in ((-0.42, -0.17, 0.08), (-0.4, 0.09, 0.08)): k.ball(p, 0.085, 'LW', 8)
    k.ball((0.27, -0.06, 0.1), 0.13, 'KD', 9)
    for p in ((0.4, -0.2, 0.1), (0.4, 0.1, 0.1)): k.ball(p, 0.105, 'KM', 8, (-20, 30, 90))
    k.ball((0, 0.26, 0.1), 0.125, 'OY', 9)
    k.ball((0, -0.22, 0.06), 0.085, 'LW', 8)


run('enemy_amino_acid', build)
