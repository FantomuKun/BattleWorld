"""enemy_defense_satellite: armoured core with two ribbed solar wings and a forward emitter dish. Tier 15 swarm."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    k.prism(ngon(8, 0.125, -67.5), 0.03, 0.27, 'L', 'K', bevel=0.035, edge='W')
    k.prism(ngon(6, 0.055), 0.27, 0.31, 'K', 'K', cap=False)
    for s in (-1, 1):
        k.box(s * 0.15, 0, 0.1, 0.05, 0.12, 0.17, 'K', 'K')
        k.box(s * 0.255, 0, 0.16, 0.42, 0.12, 0.155, 'D', 'K')
        for i in range(3): k.box(s * 0.255, -0.14 + i * 0.14, 0.13, 0.095, 0.155, 0.17, 'M' if i % 2 else 'L', 'K')
    k.revolve([(0.03, 0.0), (0.1, 0.05), (0.12, 0.07), (0.06, 0.035), (0, 0.035)], 'KWDW', 10, loc=(0, -0.13, 0.17), rot=(62, 0, 0), cap=False)
    k.cone((0, -0.14, 0.17), (0, -0.33, 0.24), 0.02, 0.012, 'K', 4)
    k.box(0, 0.17, 0.05, 0.16, 0.12, 0.17, 'K', 'K')


run('enemy_defense_satellite', build)
