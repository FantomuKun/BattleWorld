"""prop_crate_stack: three scattered cargo crates with plank frames"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *  # noqa: E402,F401,F403


def build(body, shell):
    def crate(x, y, z, s, h, rot, planks):
        m = xf((x, y, z), (0, 0, rot))
        a = s / 2
        body.loft([rect(a, a, 0), rect(a, a, h), rect(a - .07, a - .07, h), rect(a - .07, a - .07, h - .03)], [D, M, D], top=D, m=m)
        for k in range(planks):
            w = (2 * a - .14) / planks
            body.box((-a + .07 + w * (k + .5), 0, h - .03), (w - .03, 2 * a - .16, .018), D, M, m=m)
    crate(-.34, .12, 0, .72, .34, 14, 3)
    crate(.40, .26, 0, .60, .28, -21, 3)
    crate(.22, -.42, 0, .50, .24, 38, 2)
    crate(-.26, .16, .34, .46, .22, -12, 2)


run('prop_crate_stack', build, center=True)
