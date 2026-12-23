"""enemy_hunter_armada: six small three-hulled hunters in a round pack. Tier 14 swarm, sea path."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    for i in range(6):
        p = polar(0.42 if i < 5 else 0, -90 + 72 * i)
        k.at(p.x, p.y, 0.42)
        k.prism([(0, -0.5), (0.13, -0.1), (0.11, 0.42), (-0.11, 0.42), (-0.13, -0.1)], 0, 0.2, 'L' if i % 2 else 'D', 'K', bevel=0.03, edge='W', cap=False)
        k.box(0, 0.12, 0.13, 0.24, 0.2, 0.32, 'K', 'K')
        k.box(0, 0.16, 0.66, 0.13, 0.08, 0.13, 'M', 'K')
        for s in (-1, 1): k.prism([(s * 0.32, -0.2), (s * 0.39, 0.02), (s * 0.37, 0.44), (s * 0.27, 0.44), (s * 0.25, 0.02)], 0, 0.15, 'K', 'K', cap=False)


run('enemy_hunter_armada', build)
