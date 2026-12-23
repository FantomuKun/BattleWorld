"""enemy_deuterium: proton and neutron in tandem inside a long oval orbit, white lance tip in front. Tier 3 fast."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    k.ball((0, -0.09, 0.12), 0.12, 'KD', 10); k.ball((0, 0.12, 0.12), 0.12, 'LW', 10)
    k.ring((0, 0.02, 0.1), 0.31, 0.034, 'KDK', 20, 3, scale=(0.62, 1))
    k.cone((0, -0.24, 0.15), (0, -0.45, 0.1), 0.09, 0, 'WLWWLW', 6)


run('enemy_deuterium', build)
