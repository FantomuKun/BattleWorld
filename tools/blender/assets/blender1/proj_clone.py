"""proj_clone: block with white chamfered edges."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    s, b = 0.4, 0.075
    P = [(x * (s - b * (i != 0)), y * (s - b * (i != 1)), z * (s - b * (i != 2))) for x in (-1, 1) for y in (-1, 1) for z in (-1, 1) for i in range(3)]
    k.hull(P, lambda c, n: 'W' if max(map(abs, n)) < 0.99 else 'H' if n.z > 0.9 else 'Y')


run('proj_clone', build)
