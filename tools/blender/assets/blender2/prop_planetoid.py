"""prop_planetoid: shallow cracked body, two halves drifting apart, terraces instead of a ball"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *  # noqa: E402,F401,F403


def build(body, shell):
    for side, (dx, dy) in ((1, (.05, .025)), (-1, (-.05, -.025))):
        def half(r, z):
            pts = [(r * math.cos(math.radians(a)), r * math.sin(math.radians(a)) * side) for a in (0, 25, 52, 78, 104, 130, 155, 180)]
            pts = [(x + dx, y + dy, z) for x, y in pts + [(-r * .5, .07), (-r * .1, -.05), (r * .45, .06)]]
            return pts if side > 0 else pts[::-1]
        body.loft([half(.70, 0), half(.68, .10), half(.55, .17), half(.53, .21), half(.34, .25)], [D, M, D, M], top=M)
    for x, y, r, z in ((-.16, .24, .10, .262), (.20, -.62, .06, .15), (-.50, -.30, .05, .17)):     # few, uneven craters
        body.loft([ngon(7, r * 1.25, z=z, c=(x, y)), ngon(7, r, z=z + .015, c=(x, y)), ngon(7, r * .7, z=z, c=(x, y))], [M, lit(D, M, (.5, -.6, .35), .35)], top=M)


run('prop_planetoid', build, center=True)
