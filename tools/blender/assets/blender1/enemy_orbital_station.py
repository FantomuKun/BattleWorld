"""enemy_orbital_station: thick wheel with four spokes and docking modules, white hub with yellow beacon. Tier 15 tank."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    k.ring((0, 0, 0.14), 0.36, 0.07, 'LDKK', 18, 4)
    for a in (0, 90):  k.box(0, 0, 0.075, 0.66, 0.1, 0.17, 'K', 'K', rot=(0, 0, a))
    for a in (45, 135, 225, 315):
        p = polar(0.42, a); k.box(p.x, p.y, 0.17, 0.15, 0.04, 0.27, 'W', 'K', bevel=0.03, edge='L', rot=(0, 0, a))
    k.prism(ngon(8, 0.15, -67.5), 0.04, 0.3, 'L', 'K', bevel=0.03, edge='W')
    k.prism(ngon(6, 0.07), 0.3, 0.36, 'Y', 'O', cap=False)


run('enemy_orbital_station', build)
