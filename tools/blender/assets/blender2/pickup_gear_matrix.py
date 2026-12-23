"""pickup_gear_matrix: 3 x 3 lattice of blocks, centre block yellow"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *  # noqa: E402,F401,F403


def build(body, shell):
    s, p = .16, .22
    body.box((0, 0, 0), (.52, .52, .05), K, K, bottom=K)
    for i in (-1, 0, 1):
        for j in (-1, 0, 1):
            mid, corner = i == j == 0, abs(i) + abs(j) == 2
            side, top, h = (YD, Y, .19) if mid else (L, W, .13) if corner else (D, M, .09)
            body.box((i * p, j * p, .03), (s, s, h), side, top)


run('pickup_gear_matrix', build)
