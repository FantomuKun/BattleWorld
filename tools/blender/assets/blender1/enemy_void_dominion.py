"""enemy_void_dominion: five forks nested behind each other as one long arrow. Tier 20 fast."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    for i, (x, y, s) in enumerate(((0, -0.3, 0.74), (-0.2, 0.06, 0.6), (0.2, 0.06, 0.6), (-0.1, 0.42, 0.5), (0.1, 0.42, 0.5))):
        k.at(x, y, s, z=0.05 * (i == 0)); void_fork(k, 'W' if i in (0, 3, 4) else 'M', 'D' if i in (0, 3, 4) else 'W', 'KW')


run('enemy_void_dominion', build)
