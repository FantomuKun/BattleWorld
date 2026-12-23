"""pickup_orb_small: yellow core in a closed dark ring with a white edge"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *  # noqa: E402,F401,F403


def build(body, shell):
    n = 12
    body.loft([ngon(n, .20, z=0), ngon(n, .20, z=.10), ngon(n, .165, z=.13), ngon(n, .125, z=.10)], [M, W, D])
    body.dome((0, 0), .10, .10, .12, 8, 2, [YD, Y], z=.07)


run('pickup_orb_small', build)
