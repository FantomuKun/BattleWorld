"""enemy_helium: closed double shell: one pale bubble in a black ring, two dark cores, two electrons on the rim. Tier 3 swarm."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    for s in (-1, 1):
        k.ball((s * 0.1, 0, 0.17), 0.095, 'KD', 10)
        k.ball((0, s * 0.235, 0.15), 0.075, 'KW', 8, (-20, 25, 90))
    k.revolve([(0.215, 0.03), (0.3, 0.03), (0.3, 0.1), (0.255, 0.13)], 'KKK', 16, cap=False)
    k.ball((0, 0, 0.05), 0.26, 'WW', 16, scale=(1, 1, 0.5), to='shell')


run('enemy_helium', build)
