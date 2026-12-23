"""enemy_glucose: sugar ring: five dark carbons and one white oxygen closed to a hexagon. Tier 6 swarm."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    for i in range(6):
        c = 'LW' if i == 0 else 'KD' if i % 2 else 'KM'
        k.ball(polar(0.2, -30 + 60 * i, 0.09), 0.105 if i else 0.115, c, 10, (-20, 25, 90))
    k.ring((0, 0, 0.07), 0.2, 0.05, 'K', 6, 3)


run('enemy_glucose', build)
