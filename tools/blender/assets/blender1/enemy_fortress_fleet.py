"""enemy_fortress_fleet: three bastions locked in a heavy triangle, yellow keep on the leader. Tier 18 tank."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    for i, (x, y) in enumerate(((0, -0.26), (-0.33, 0.28), (0.33, 0.28))):
        k.at(x, y, 0.68); fortress(k, 'W' if i == 0 else 'L', 'M' if i == 0 else 'D', 'Y' if i == 0 else 'W', seg=5)
    k.at(); k.box(0, 0.28, 0.3, 0.12, 0.02, 0.1, 'D', 'K')
    for s in (-1, 1): k.box(s * 0.17, 0.02, 0.1, 0.3, 0.02, 0.1, 'D', 'K', rot=(0, 0, s * 31))


run('enemy_fortress_fleet', build)
