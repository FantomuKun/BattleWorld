"""pickup_magnet: dark horseshoe, one white and one yellow pole, opening to the front"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *  # noqa: E402,F401,F403


def build(body, shell):
    R, w = .195, .10
    path = [(-R, -.33), (-R, -.17), (-R, .04)] + [(-R * math.cos(math.pi * i / 6), .04 + R * math.sin(math.pi * i / 6)) for i in range(1, 6)] \
        + [(R, .04), (R, -.17), (R, -.33)]
    prof = [(-w, 0), (-w, .10), (-w * .62, .16), (w * .62, .16), (w, .10), (w, 0)]

    def col(i, s):
        if i == 0: return W if s in (1, 2, 3) else L
        if i == len(path) - 2: return Y if s in (1, 2, 3) else YD
        return (K, M, D, M, K)[s]                   # grey bevels keep the dark body readable on dark ground
    # the path starts at the left pole and runs clockwise to the right one
    body.sweep(path, prof, col, caps=(L, YD))
    body.sweep(path, [(w, 0), (-w, 0)], K)


run('pickup_magnet', build, center=True)
