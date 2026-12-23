"""enemy_ammonia: NH3: dark nitrogen on a tripod of three white hydrogens. Tier 5 swarm."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    k.ball((0, 0, 0.16), 0.19, 'KDD', 16, (-20, 12, 50, 90))
    for a in (-90, 30, 150): k.ball(polar(0.215, a, 0.07), 0.105, 'LW', 12)
    k.ball((0, 0, 0.3), 0.07, 'MM', 8, (0, 40, 90), cap=False)


run('enemy_ammonia', build)
