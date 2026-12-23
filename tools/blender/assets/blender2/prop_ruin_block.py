"""prop_ruin_block: broken wall corner with a toppled column drum"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *  # noqa: E402,F401,F403


def build(body, shell):
    def stone(x, y, z, sx, sy, h, rot=0): body.box((x, y, z), (sx, sy, h), D, M, bevel=.035, rotz=rot)
    stone(-.50, .36, 0, .44, .30, .26); stone(-.05, .37, 0, .42, .28, .20); stone(.40, .35, 0, .40, .30, .12, 4)
    stone(-.57, -.02, 0, .29, .42, .20); stone(-.56, -.42, 0, .30, .30, .11, -7)
    stone(-.42, .36, .26, .34, .26, .16, 6)
    stone(.56, -.02, 0, .20, .16, .10, 33)
    body.loft([ngon(10, .19, z=0), ngon(10, .19, z=.34)], [lit(M, D, (0, 0, 1), .1)], top=M, bottom=D, m=xf((.02, -.30, .18), (0, 90, -24)))


run('prop_ruin_block', build, center=True)
