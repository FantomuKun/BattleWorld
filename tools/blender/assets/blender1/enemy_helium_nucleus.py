"""enemy_helium_nucleus: four packed nucleons, two plus-marked protons and two pale neutrons, yellow bond in the gap. Tier 2 tank."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    r = 0.265
    for sx, sy, c in ((1, 1, 'KD'), (-1, -1, 'KD'), (1, -1, 'MLW'), (-1, 1, 'MLW')):
        p = (sx * 0.235, sy * 0.235, 0.1)
        k.ball(p, r, c, 12 if c == 'KD' else 10, (-20, 12, 90) if c == 'KD' else (-20, 14, 58, 90))
        if c == 'KD': k.plus(p, r, 0.6, 0.2)
    k.ico((0, 0, 0.3), 0.105, height_tones('O', 'Y', 'H'))


run('enemy_helium_nucleus', build)
