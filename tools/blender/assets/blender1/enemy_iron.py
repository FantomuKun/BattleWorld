"""enemy_iron: body-centred cubic cell: four corner atoms on a black frame, big centre atom with yellow cap. Tier 4 tank."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    s = 0.3
    k.prism([(-s, -s), (s, -s), (s, s), (-s, s)], 0.02, 0.17, 'K', 'K', cap=True)
    for x in (-s, s):
        for y in (-s, s): k.ball((x, y, 0.13), 0.2, 'DML', 9, (-20, 18, 52, 90), smooth=False)
    k.ball((0, 0, 0.2), 0.215, 'KLY', 10, (-20, 25, 62, 90), smooth=False)


run('enemy_iron', build)
