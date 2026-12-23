"""enemy_heavy_tank_squadron: four twin-gun heavy tanks in a closed block, yellow hatch on the lead vehicle. Tier 14 tank, land path."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    for i, (x, y) in enumerate(((-0.29, -0.24), (0.29, -0.24), (-0.29, 0.36), (0.29, 0.36))):
        k.at(x, y, 0.56); mini_tank(k, 'M' if i in (0, 3) else 'L', 'D', 0.62, 2, 'Y' if i == 0 else 'W')


run('enemy_heavy_tank_squadron', build)
