"""enemy_moray_eel: thick spotted ribbon curled into an S, blunt wedge head fringed with white teeth. Tier 10 swarm, sea path."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    P = bezier([(0.02, -0.12, 0.14), (-0.17, 0.0, 0.12), (0.0, 0.1, 0.12), (0.2, 0.13, 0.11), (0.14, 0.3, 0.1), (-0.12, 0.3, 0.09)], 11)
    k.tube(P, [0.105, 0.115, 0.115, 0.11, 0.105, 0.1, 0.095, 0.09, 0.082, 0.065, 0.038, 0.008], 'DDK', 6)
    for i in (2, 4, 6, 8, 10): k.ball(P[i] + Vector((0, 0, 0.075)), 0.045, 'W', 5, (0, 90), cap=False)
    k.at(0.03, 0.0, turn=8)
    k.loft([(-0.38, 0.05, 0.12, 0.2), (-0.29, 0.1, 0.1, 0.26), (-0.18, 0.13, 0.05, 0.3), (-0.06, 0.1, 0.05, 0.26)], 'DDK')
    k.fin([(-0.06, -0.4), (0, -0.37), (0.06, -0.4), (0.075, -0.33), (0.13, -0.32), (0.11, -0.25), (0.16, -0.22), (-0.16, -0.22), (-0.11, -0.25), (-0.13, -0.32), (-0.075, -0.33)], 0.1, 'W')
    k.eyes(0.09, -0.25, 0.23, 0.042, 'WK')


run('enemy_moray_eel', build)
