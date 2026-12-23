"""prop_spore: flat gilled spore cap with a few loose grains"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *  # noqa: E402,F401,F403


def build(body, shell):
    n = 9
    body.poly(ngon(n, .47, z=.03), D)
    for k in range(n):
        r = .56 + .05 * math.sin(k * 2.4)
        a, b = math.radians(360 / n * k + 5), math.radians(360 / n * (k + 1) - 5)
        def wedge(r0, r1, z, s=0): return [(q * math.cos(t), q * math.sin(t), z) for q, t in ((r0, a + s), (r1, a + s), (r1, b - s), (r0, b - s))]
        body.loft([wedge(.15, r, 0), wedge(.15, r - .03, .10), wedge(.19, r - .12, .17, .06)], [D, M], top=M)
    for x, y, r, rot in ((-.74, -.34, .11, 20), (.70, .42, .10, 60), (.66, -.48, .08, 0), (-.62, .48, .07, 45)):
        body.dome((0, 0), r, r * .62, r * .6, 6, 1, M, m=xf((x, y, 0), (0, 0, rot)), smooth=False)


run('prop_spore', build, center=True)
