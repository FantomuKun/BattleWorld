"""enemy_lithium: heavy trefoil nucleus, thick outer orbit, three electrons, the loose valence one yellow. Tier 3 tank."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    for a, c in ((-90, 'KD'), (30, 'ML'), (150, 'KD')): k.ball(polar(0.115, a, 0.17), 0.135, c, 9, (-20, 20, 90))
    k.ring((0, 0, 0.12), 0.4, 0.055, 'DKK', 18, 3)
    for a, c in ((-90, 'OY'), (30, 'KW'), (150, 'KW')): k.ball(polar(0.41, a, 0.14), 0.1, c, 8, (-20, 30, 90))


run('enemy_lithium', build)
