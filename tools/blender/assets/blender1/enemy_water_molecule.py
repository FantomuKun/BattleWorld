"""enemy_water_molecule: H2O: one large pale oxygen, two small dark hydrogens at 104.5 degrees. Tier 5 swarm."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    k.ball((0, 0.06, 0.1), 0.2, 'MLW', 16, (-20, 12, 45, 90))
    for a in (-90 - 52.25, -90 + 52.25): k.ball(polar(0.235, a, 0.08) + Vector((0, 0.06, 0)), 0.125, 'KDM', 12, (-20, 14, 58, 90))


run('enemy_water_molecule', build)
