"""enemy_assault_dinghy: inflatable boat: fat black tube with blunt bow, pale floor, four helmets, yellow outboard cover. Tier 11 tank, sea path."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    P = [(0.29, 0.4), (0.31, 0.1), (0.28, -0.2), (0.14, -0.42), (-0.14, -0.42), (-0.28, -0.2), (-0.31, 0.1), (-0.29, 0.4)]
    k.tube([(x, y, 0.14 + 0.1 * max(0, -y)) for x, y in P], [0.08, 0.125, 0.125, 0.125, 0.125, 0.125, 0.125, 0.08], 'DDKKKK', 6)
    k.prism([(-0.25, 0.36), (0.25, 0.36), (0.25, -0.18), (0.1, -0.38), (-0.1, -0.38), (-0.25, -0.18)][::-1], 0.04, 0.09, 'L', 'K', cap=False)
    for x, y in ((-0.12, -0.12), (0.12, -0.12), (-0.12, 0.13), (0.12, 0.13)):
        k.ball((x, y, 0.16), 0.1, 'KK', 6, (-10, 90), scale=(1.1, 0.8, 1), cap=False); k.ball((x, y - 0.01, 0.26), 0.07, 'W', 7, (-10, 90), cap=False)
    k.box(0, 0.33, 0.52, 0.06, 0.09, 0.2, 'D', 'K')
    k.box(0, 0.45, 0.2, 0.18, 0.05, 0.34, 'Y', 'K', bevel=0.03, edge='O')


run('enemy_assault_dinghy', build)
