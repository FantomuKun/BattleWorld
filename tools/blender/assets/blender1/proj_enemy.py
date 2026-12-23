"""proj_enemy: boss shot: black ball with a glowing white core."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    k.ball((0, 0, 0), 0.15, 'KW', 14, (4, 55, 90), scale=(1, 1, 0.6), cap=False)


run('proj_enemy', build)
