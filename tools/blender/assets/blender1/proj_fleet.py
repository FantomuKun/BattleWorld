"""proj_fleet: triangular glider, nose to the front, white edge, dark notch at the stern."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    k.prism([(0, -0.225), (0.2, 0.18), (0, 0.1), (-0.2, 0.18)], -0.03, 0.03, 'W', 'L')
    k.hull([(0, -0.15, 0.03), (0.115, 0.1, 0.03), (-0.115, 0.1, 0.03), (0, 0.06, 0.03), (0, 0.03, 0.085)], lambda c, n: 'O' if n.x > 0.1 else 'Y')


run('proj_fleet', build)
