"""prop_crystal: low fan of roof-shaped crystals growing from one corner"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *  # noqa: E402,F401,F403


def build(body, shell):
    for ang, r0, ln, w, h in ((14, .10, 1.20, .17, .24), (58, .16, .92, .14, .20), (100, .12, 1.02, .16, .26), (150, .10, .62, .12, .16), (-28, .12, .66, .12, .16)):
        def ring(s, z): return [(x, y * s, z) for x, y in ((r0, -w * .7), (ln - w * 1.1, -w), (ln, -w * .3), (ln, w * .3), (ln - w * 1.1, w), (r0, w * .7))]
        ridge = [(r0 + .04, 0, h), (ln - w * 1.5, 0, h), (ln - w * 1.4, 0, h), (ln - w * 1.4, 0, h), (ln - w * 1.5, 0, h), (r0 + .04, 0, h)]
        body.loft([ring(1, 0), ring(1, h * .35), ridge], [D, lit(M, D, (-.5, .75, .3), .1)], m=xf(rot=(0, 0, ang)))
    body.dome((.02, .02), .24, .22, .14, 7, 2, [D, M], smooth=False)


run('prop_crystal', build, center=True)
