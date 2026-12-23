"""proj_sharp: slim needle, tip to the front, white cutting edges."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    k.hull([(0, -0.25, 0), (0.08, 0.1, 0), (-0.08, 0.1, 0), (0, 0.25, 0), (0, 0.06, 0.05), (0, 0.06, -0.05)], 'W')
    k.hull([(0, -0.17, 0.02), (0.046, 0.09, 0.03), (-0.046, 0.09, 0.03), (0, 0.19, 0.02), (0, 0.06, 0.066)], lambda c, n: 'Y' if n.x < 0 else 'O')


run('proj_sharp', build)
