"""enemy_neutrino: ghost particle: pale translucent mass, three black armour arcs, small yellow core. Tier 1 tank."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    for a in (-90, 30, 150):
        k.ring((0, 0, 0.16), 0.43, 0.085, 'DKKK', 5, 4, arc=(a - 43, a + 43), flat=1.3)
    k.ball((0, 0, 0.26), 0.17, 'KWY', 12, (-20, 14, 55, 90))
    k.ball((0, 0, 0.06), 0.42, 'WW', 18, scale=(1, 1, 0.55), to='shell')


run('enemy_neutrino', build)
