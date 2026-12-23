"""enemy_void_battleship: broad crescent with horns ahead, black core with yellow eye held in the opening. Tier 16 tank."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    void_crescent(k, 'D', 'W', 'K', seg=5)
    k.ball((0, -0.0, 0.2), 0.07, 'Y', 8, (-10, 45, 90), cap=False)
    k.box(0, 0.24, 0.12, 0.24, 0.06, 0.24, 'M', 'K', bevel=0.02, edge='L')
    for s in (-1, 1):
        for a in (28,): p = polar(0.4, a); k.prism(ngon(6, 0.055), 0.18, 0.26, 'L', 'K', loc=(s * p.x, p.y + 0.01, 0), cap=False)
        k.cone((s * 0.1, 0.42, 0.1), (s * 0.13, 0.58, 0.1), 0.06, 0.045, 'K', 6)


run('enemy_void_battleship', build)
