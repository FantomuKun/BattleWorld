"""enemy_heavy_tank: wide plated hull, twin guns, big square turret, black skirts. Tier 13 fast, land path."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    for s in (-1, 1):
        k.box(s * 0.165, 0.05, 0.11, 0.6, 0, 0.18, 'K', 'K', bevel=0.02)
        for i in range(3): k.box(s * 0.17, -0.14 + i * 0.19, 0.125, 0.15, 0.17, 0.21, 'D', 'K')
    k.prism([(-0.06, -0.33), (0.06, -0.33), (0.12, -0.22), (0.12, 0.37), (-0.12, 0.37), (-0.12, -0.22)], 0.04, 0.22, 'M', 'K', bevel=0.03, edge='L')
    k.prism([(-0.08, -0.14), (0.08, -0.14), (0.135, -0.04), (0.12, 0.22), (-0.12, 0.22), (-0.135, -0.04)], 0.22, 0.34, 'D', 'K', bevel=0.03, edge='W')
    for s in (-1, 1): k.box(s * 0.055, -0.3, 0.05, 0.38, 0.25, 0.3, 'K', 'K'); k.box(s * 0.055, -0.48, 0.08, 0.07, 0.24, 0.31, 'W', 'L')
    k.prism(ngon(8, 0.055), 0.34, 0.37, 'W', 'L', loc=(0.05, 0.08, 0), cap=False)


run('enemy_heavy_tank', build)
