"""prop_satellite_debris: snapped solar wing, bent boom and half of a broken dish"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *  # noqa: E402,F401,F403


def build(body, shell):
    m = xf((-.30, .16, .05), (0, 5, 14))
    body.box((0, 0, 0), (.80, .42, .04), D, M, m=m)
    for i in range(4):
        for j in range(2): body.poly(rect(.082, .085, .046, (-.285 + .19 * i, -.10 + .20 * j)), D, m)
    m = xf((.52, .40, 0), (0, 0, -32))              # torn-off end of the wing
    body.box((0, 0, 0), (.30, .40, .04), D, M, m=m)
    for j in range(2): body.poly(rect(.10, .08, .046, (0, -.10 + .20 * j)), D, m)
    body.sweep([(.10, .12), (.26, -.06), (.22, -.24)], [(-.03, .02), (-.02, .08), (.02, .08), (.03, .02)], lambda i, s: (D, M, D)[s], caps=D)
    def half(r, z): return [(r * math.cos(math.radians(a)), r * math.sin(math.radians(a)), z) for a in (-20, 12, 44, 76, 108, 140, 172, 200)]
    body.loft([half(.12, 0), half(.33, .12), half(.29, .12), half(.10, .03)], [D, M, lit(M, D, (.3, -.8, .5), .3)], top=M, m=xf((.24, -.46, 0), (0, 0, -25)))


run('prop_satellite_debris', build, center=True)
