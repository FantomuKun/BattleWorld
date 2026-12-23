"""proj_bounce: faceted ball in three yellows with white facets."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    k.ico((0, 0, 0), 0.2, lambda c, n: 'W' if abs(n.z) < 0.35 else 'H' if n.x + n.y > 0.75 else 'O' if n.x + n.y < -0.75 else 'Y', 2)


run('proj_bounce', build)
