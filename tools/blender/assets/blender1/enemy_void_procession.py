"""enemy_void_procession: one great crescent escorted by three forks, yellow eye. Tier 19 tank."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    k.at(0, 0.04, 0.78); void_crescent(k, 'M', 'W', 'K', seg=4); k.ball((0, 0.0, 0.19), 0.08, 'Y', 7, (-10, 45, 90), cap=False)
    for x, y in ((-0.5, 0.0), (0.5, 0.0), (0, 0.6)): k.at(x, y, 0.62); void_fork(k, 'L', 'D', 'W')


run('enemy_void_procession', build)
