"""prop_asteroid_small: drift of flat rock splinters"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *  # noqa: E402,F401,F403


def build(body, shell):
    rng = random.Random(21)
    for c, rx, ry, h, n in (((-.34, .18), .32, .22, .20, 8), ((.26, .30), .22, .16, .15, 7), ((.12, -.18), .27, .19, .18, 8),
                            ((-.42, -.36), .16, .12, .10, 6), ((.58, -.08), .13, .17, .10, 6), ((.44, -.50), .10, .08, .07, 5)):
        o = blob(rng, n, rx, ry, .16, c)
        body.loft([scaled(o, .8, 0, c), scaled(o, 1, h * .5, c), scaled(o, .55, h, (c[0] - .02, c[1] + .02))], [D, lit(M, D, limit=.35)], top=M)


run('prop_asteroid_small', build, center=True)
