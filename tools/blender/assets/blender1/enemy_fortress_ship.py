"""enemy_fortress_ship: hexagonal bastion with corner towers, gate prow and yellow keep. Tier 17 tank."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    fortress(k, 'W', 'M', 'L')
    k.prism(ngon(6, 0.1, 0), 0.38, 0.46, 'Y', 'O', cap=False)
    for x in (-0.05, 0.05): k.box(x, -0.55, 0.045, 0.16, 0.12, 0.19, 'L', 'D')
    for s in (-1, 1):
        k.prism([(s * 0.36, -0.12), (s * 0.5, -0.06), (s * 0.5, 0.14), (s * 0.36, 0.12)], 0.04, 0.14, 'D', 'K', cap=False)
        k.cone((s * 0.13, 0.36, 0.12), (s * 0.13, 0.5, 0.12), 0.07, 0.06, 'DMMD', 6)


run('enemy_fortress_ship', build)
