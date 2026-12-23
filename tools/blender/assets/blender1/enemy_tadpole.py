"""enemy_tadpole: round black head with big eyes and a waving tail. Tier 9 swarm, sea path."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    k.ball((0, -0.11, 0.1), 0.19, 'KDD', 14, (-20, 14, 55, 90), scale=(1, 1.08, 0.9))
    k.eyes(0.11, -0.2, 0.2, 0.062)
    P = bezier([(0, 0.03, 0.12), (0.08, 0.14, 0.1), (-0.08, 0.23, 0.08), (0.06, 0.33, 0.06)], 8)
    k.tube(P, [0.1, 0.09, 0.08, 0.075, 0.07, 0.06, 0.045, 0.03, 0.006], 'DKKD', 4, flat=0.5)
    k.ball((0, -0.06, 0.24), 0.06, 'M', 8, (-10, 90), cap=False)


run('enemy_tadpole', build)
