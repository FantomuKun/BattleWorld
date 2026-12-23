"""enemy_carbon: black hexagonal block with four white-tipped bonds. Tier 4 swarm."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    for a in (-45, 45, 135, 225):
        k.ball(polar(0.225, a, 0.06), 0.08, 'LW', 10)
    k.hull([(*p, 0) for p in ngon(6, 0.17)] + [(*p, 0.12) for p in ngon(6, 0.2)] + [(*p, 0.25) for p in ngon(6, 0.12)],
           height_tones('K', 'K', 'D', 0.0, 0.9))
    k.prism(ngon(6, 0.055), 0.25, 0.27, 'M', 'M', cap=False)


run('enemy_carbon', build)
