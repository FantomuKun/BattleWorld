"""enemy_destroyer: one knife-slim warship with raked bow, two gun turrets and a white bow wave. Tier 13 fast, sea path."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    k.prism(hull_outline(0.1, 0.72, 0.5, 0.75), 0, 0.12, 'D', 'K', bevel=0.022, bz=0.015, edge='W')
    k.prism([(-0.03, -0.07), (0.03, -0.07), (0.07, 0.0), (0.065, 0.12), (-0.065, 0.12), (-0.07, 0.0)], 0.12, 0.25, 'L', 'K', bevel=0.02, edge='W')
    k.box(0, 0.02, 0.1, 0.03, 0.25, 0.3, 'K', 'K'); k.box(0, 0.09, 0.05, 0.05, 0.24, 0.32, 'K', 'K')
    for y, d in ((-0.13, -1), (0.22, 1)):
        k.prism(ngon(8, 0.05), 0.12, 0.18, 'M', 'K', loc=(0, y, 0), cap=False); k.box(0, y + d * 0.07, 0.028, 0.12, 0.14, 0.17, 'K', 'K')
    k.pair([(0.02, -0.33), (0.13, -0.06), (0.2, 0.16), (0.11, 0.08), (0.08, -0.02)], 0.0, 'W')


run('enemy_destroyer', build)
