"""enemy_debris: wreckage knot: torn hull plate, bent strut, broken panel and a chunk. Tier 15 swarm."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    k.prism([(-0.26, -0.12), (-0.1, -0.25), (0.02, -0.16), (0.16, -0.22), (0.2, 0.02), (0.06, 0.06), (0.1, 0.2), (-0.12, 0.16), (-0.24, 0.08)], 0.08, 0.15, 'L', 'K', rot=(8, -10, 0))
    k.prism([(-0.2, -0.1), (-0.1, -0.18), (0.0, -0.12), (0.02, 0.04), (-0.14, 0.06)], 0.15, 0.19, 'D', 'K', rot=(8, -10, 0), cap=False)
    k.box(0.06, 0.04, 0.07, 0.62, 0.17, 0.24, 'K', 'K', rot=(0, 6, 52))
    k.box(0.16, 0.16, 0.2, 0.16, 0.2, 0.25, 'W', 'D', rot=(-12, 8, 20))
    k.box(0.16, 0.16, 0.2, 0.03, 0.25, 0.265, 'K', 'K', rot=(-12, 8, 20))
    rock(k, -0.15, 0.2, 0.12, 0.12, 4)
    k.cone((0.08, -0.12, 0.14), (0.27, -0.27, 0.2), 0.05, 0, 'KDWK', 4)
    for x, y in ((-0.17, -0.02), (0.04, -0.1)): k.ball((x, y, 0.17), 0.026, 'W', 5, (0, 90), cap=False)


run('enemy_debris', build)
