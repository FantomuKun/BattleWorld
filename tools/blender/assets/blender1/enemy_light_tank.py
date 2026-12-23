"""enemy_light_tank: slim wedge hull, narrow black tracks, small turret with one long white-tipped gun. Tier 12 fast, land path."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    for s in (-1, 1):
        k.prism([(s * 0.13, -0.24), (s * 0.21, -0.19), (s * 0.21, 0.32), (s * 0.13, 0.35)], 0, 0.15, 'K', 'K', bevel=0.02, edge='D')
        for i in range(5): k.box(s * 0.175, -0.13 + i * 0.1, 0.095, 0.03, 0.14, 0.165, 'M', 'D')
    k.prism([(0, -0.34), (0.13, -0.2), (0.14, 0.32), (-0.14, 0.32), (-0.13, -0.2)], 0.05, 0.21, 'L', 'D', bevel=0.03, edge='W')
    k.prism([(-0.05, -0.12), (0.05, -0.12), (0.105, 0.02), (0.08, 0.15), (-0.08, 0.15), (-0.105, 0.02)], 0.21, 0.31, 'D', 'K', bevel=0.025, edge='M')
    k.box(0, -0.28, 0.045, 0.38, 0.235, 0.28, 'K', 'K'); k.box(0, -0.46, 0.075, 0.07, 0.225, 0.29, 'W', 'L')
    k.prism(ngon(7, 0.04), 0.31, 0.33, 'W', 'L', loc=(0, 0.06, 0), cap=False)


run('enemy_light_tank', build)
