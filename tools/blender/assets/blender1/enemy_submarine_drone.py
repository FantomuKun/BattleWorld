"""enemy_submarine_drone: round white pod with one big lens, black guard ring and two side thrusters. Tier 11 swarm, sea path."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    k.ball((0, 0, 0.14), 0.2, 'DLW', 14, (-20, 12, 48, 90))
    k.ring((0, 0, 0.14), 0.235, 0.04, 'KDK', 16, 3)
    k.ball((0, -0.17, 0.2), 0.095, 'KKW', 10, (-20, 10, 62, 90), cap=False)
    for s in (-1, 1):
        k.at(s * 0.31, 0.02)
        k.loft([(-0.13, 0.045, 0.08, 0.2), (0.0, 0.07, 0.06, 0.24), (0.15, 0.05, 0.08, 0.21)], 'DKK', 6)
        k.at()


run('enemy_submarine_drone', build)
