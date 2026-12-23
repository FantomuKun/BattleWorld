"""pickup_orb_big: large yellow core and glow disc in a closed white ring with four yellow pointers"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *  # noqa: E402,F401,F403


def build(body, shell):
    n = 16
    body.loft([ngon(n, .375, z=.04), ngon(n, .375, z=.14), ngon(n, .345, z=.17), ngon(n, .285, z=.17)], [D, W, W])
    body.dome((0, 0), .20, .20, .24, 10, 3, [YD, Y, YL], z=.04)
    for k in range(4):                              # pointers break the round outline: no enemy or projectile does
        m = xf(rot=(0, 0, 90 * k))
        q = [(.33, -.085, .20), (.45, 0, .20), (.33, .085, .20)]
        body.loft([[(x, y, .10) for x, y, _ in q], q], [YD], top=Y, m=m)
    shell.dome((0, 0), .30, .30, .12, 10, 2, Y, z=.02)


run('pickup_orb_big', build)
