"""enemy_flagship: trimaran: broad centre hull with two outriggers, stacked command bridge, yellow signal deck. Tier 13 tank, sea path."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    k.prism(hull_outline(0.15, 1.0, 0.36, 0.9), 0, 0.2, 'L', 'K', bevel=0.03, bz=0.02, edge='W')
    for s in (-1, 1):
        k.at(s * 0.35, 0.12); k.prism(hull_outline(0.085, 0.66, 0.45, 0.8), 0, 0.15, 'D', 'K', bevel=0.02, edge='L'); k.at()
        [k.box(s * 0.24, y, 0.26, 0.07, 0.11, 0.17, 'K', 'K') for y in (0.04, 0.3)]
    k.prism([(-0.09, -0.1), (0.09, -0.1), (0.2, 0.02), (0.18, 0.24), (-0.18, 0.24), (-0.2, 0.02)], 0.2, 0.38, 'D', 'K', bevel=0.04, edge='M')
    k.prism([(-0.05, -0.04), (0.05, -0.04), (0.09, 0.05), (0.08, 0.14), (-0.08, 0.14), (-0.09, 0.05)], 0.38, 0.52, 'Y', 'K', bevel=0.02, edge='O')
    k.prism(ngon(6, 0.085), 0.2, 0.28, 'K', 'K', loc=(0, -0.24, 0), cap=False)
    for x in (-0.03, 0.03): k.box(x, -0.36, 0.028, 0.18, 0.22, 0.26, 'K', 'K')
    k.prism([(-0.1, 0.3), (0.1, 0.3), (0, 0.46)], 0.2, 0.22, 'K', 'K', cap=False)


run('enemy_flagship', build)
