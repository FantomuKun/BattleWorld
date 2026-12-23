"""enemy_soldier_battalion: nine troopers in a tight square, rifles ahead. Tier 12 swarm, land path."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    for i in range(9):
        k.at((i % 3 - 1) * 0.4, (i // 3 - 1) * 0.4, 0.68)
        mini_soldier(k, 'KD'[(i + i // 3) % 2])


run('enemy_soldier_battalion', build)
