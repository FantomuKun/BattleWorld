"""enemy_hydrogen: white proton with a single black electron on one open orbit. Tier 3 swarm."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    k.ball((0, 0, 0.13), 0.14, 'LW', 12)
    k.ring((0, 0, 0.13), 0.255, 0.032, 'KDK', 22, 3, rot=(12, 0, 0))
    k.ball(polar(0.255, -50, 0.12), 0.075, 'KD', 10)


run('enemy_hydrogen', build)
