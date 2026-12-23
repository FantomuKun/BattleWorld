"""enemy_drone: quadcopter: dark hub with a white camera eye, four pale rotor discs on crossed arms. Tier 11 swarm, land path."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    for a in (45, 135): k.box(0, 0, 0.09, 0.66, 0.12, 0.18, 'K', 'K', rot=(0, 0, a))
    for a in (45, 135, 225, 315):
        p = polar(0.31, a)
        k.revolve([(0.15, 0.2), (0.15, 0.23), (0.11, 0.24), (0, 0.24)], 'KKL', 8, loc=(p.x, p.y, 0), cap=False)
        k.box(p.x, p.y, 0.05, 0.28, 0.24, 0.27, 'D', 'D', rot=(0, 0, a + 60))
    k.prism([(-0.09, -0.17), (0.09, -0.17), (0.14, -0.04), (0.11, 0.17), (-0.11, 0.17), (-0.14, -0.04)], 0.06, 0.3, 'D', 'K', bevel=0.04, edge='K')
    k.ball((0, -0.12, 0.27), 0.07, 'WWK', 8, (-10, 20, 55, 90), cap=False)


run('enemy_drone', build)
