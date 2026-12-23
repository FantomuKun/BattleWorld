"""proj_orb: orbiting ball: white rim band, yellow body, light top."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    k.ball((0, 0, 0), 0.325, 'WYH', 24, (4, 41, 64, 90), scale=(1, 1, 0.55), cap=False)


run('proj_orb', build)
