"""prop_bubble_cluster: flat foam patch, open rims with translucent skins"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *  # noqa: E402,F401,F403


def build(body, shell):
    for x, y, r, n in ((-.28, .12, .42, 9), (.36, .26, .30, 8), (.22, -.28, .33, 8), (-.38, -.46, .20, 6), (.68, -.12, .16, 6)):
        body.sweep(ngon(n, r - .03, c=(x, y)), [(-.035, 0), (-.03, .07), (.035, .07)], lambda i, s: (D, M)[s], closed=True)
        shell.dome((x, y), r - .05, r - .05, r * .5, n, 2, M, z=.05)
    body.sweep([(-.28 + .24 * math.cos(math.radians(a)), .12 + .24 * math.sin(math.radians(a))) for a in (105, 125, 145, 165)],
               [(-.02, .20), (.02, .20)], L, width=[.2, 1, 1, .2])


run('prop_bubble_cluster', build, center=True)
