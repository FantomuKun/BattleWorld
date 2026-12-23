"""enemy_armored_battleship: very broad armoured hull with three twin-gun turrets, belt plates and a yellow command post. Tier 14 tank, sea path."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    k.prism([(0, -0.52), (0.16, -0.38), (0.32, -0.14), (0.35, 0.2), (0.26, 0.42), (0.12, 0.48), (-0.12, 0.48), (-0.26, 0.42), (-0.35, 0.2), (-0.32, -0.14), (-0.16, -0.38)], 0, 0.18, 'M', 'K', bevel=0.045, bz=0.03, edge='L')
    k.pair([(0.3, -0.2), (0.42, -0.1), (0.43, 0.18), (0.33, 0.28)], 0.02, 'K', 'K', 0.12)
    for y, d in ((-0.27, -1), (-0.06, -1), (0.31, 1)):
        z = 0.18 if y != -0.06 else 0.24
        k.prism(ngon(6, 0.135, 0), 0.16, z + 0.1, 'D', 'K', bevel=0.02, edge='K', loc=(0, y, 0), cap=False)
        for x in (-0.06, 0.06): k.box(x, y + d * 0.14, 0.045, 0.17, z + 0.03, z + 0.07, 'K', 'K')
    k.prism([(-0.1, 0.05), (0.1, 0.05), (0.15, 0.11), (0.11, 0.19), (-0.11, 0.19), (-0.15, 0.11)], 0.18, 0.4, 'L', 'K', bevel=0.03, edge='W')
    k.prism(ngon(6, 0.055), 0.4, 0.46, 'Y', 'O', loc=(0, 0.12, 0), cap=False)


run('enemy_armored_battleship', build)
