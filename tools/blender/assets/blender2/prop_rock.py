"""prop_rock: group of three low split boulders"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *  # noqa: E402,F401,F403


def build(body, shell):
    rng = random.Random(7)
    for c, rx, ry, h, n in (((-.22, .06), .50, .40, .34, 9), ((.46, -.12), .30, .34, .24, 8), ((.12, -.46), .24, .17, .14, 7)):
        o = blob(rng, n, rx, ry, .13, c)
        t = (c[0] - rx * .12, c[1] + ry * .14)
        body.loft([scaled(o, 1, 0, c), scaled(o, .90, h * .55, c), [(x + t[0] - c[0], y + t[1] - c[1], z + rng.uniform(-.03, .03)) for x, y, z in scaled(o, .52, h * .95, c)]],
                  [D, lit(M, D, limit=.25)], apex=((t[0], t[1], h), M))


run('prop_rock', build, center=True)
