"""enemy_destroyer_fleet: three slim destroyers in line, the leader far ahead, the followers closed up. Tier 14 fast, sea path."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    for i, (x, y) in enumerate(((0, -0.26), (-0.17, 0.24), (0.17, 0.24))):
        k.at(x, y, 0.68); mini_ship(k, 0.12, 1.0, 'D' if i == 0 else 'L', 'L' if i == 0 else 'D', bow=0.45)
        k.prism(ngon(6, 0.05), 0.16, 0.24, 'K', 'K', loc=(0, 0.33, 0), cap=False)


run('enemy_destroyer_fleet', build)
