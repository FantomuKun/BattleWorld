"""enemy_helium: closed double shell: two cores and two electrons breaking the surface of one dark bubble. Tier 3 swarm."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    for s in (-1, 1):
        k.ball((s * 0.1, 0, 0.17), 0.09, 'LW', 9)
        k.ball((0, s * 0.235, 0.15), 0.07, 'KW', 9, (-20, 25, 90))
    k.ring((0, 0, 0.06), 0.285, 0.028, 'K', 16, 3)
    k.ball((0, 0, 0.05), 0.28, 'KK', 16, scale=(1, 1, 0.5), to='shell')


run('enemy_helium', build)
