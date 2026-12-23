"""enemy_void_armada: five pale crescents in a round swarm. Tier 18 swarm."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    for i in range(5):
        p = polar(0.4, -90 + 72 * i)
        k.at(p.x, p.y, 0.52); void_crescent(k, 'M' if i else 'D', 'W', 'W', seg=3)


run('enemy_void_armada', build)
