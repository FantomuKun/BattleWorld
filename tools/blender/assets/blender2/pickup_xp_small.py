"""pickup_xp_small: single light diamond with a small yellow core"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *  # noqa: E402,F401,F403


def build(body, shell):
    r = .11
    body.loft([ngon(4, r, z=.08), ngon(4, r * .50, z=.11)], [[W, L, L, W]],
              apex=((0, 0, .135), [Y, YL, YL, Y]))
    for j, (a, b) in enumerate(zip(ngon(4, r, z=.08), ngon(4, r, z=.08, phase=90))):
        body.poly((b, a, (0, 0, 0)), M)


run('pickup_xp_small', build)
