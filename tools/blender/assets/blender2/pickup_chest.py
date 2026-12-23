"""pickup_chest: dark chest with yellow bands; `lid` opens around X at its hinge, treasure inside `base`"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *  # noqa: E402,F401,F403


HINGE = (0, .27, .32)


def build(base, lid):
    hx, hy = .45, .30
    # base: outer walls, light rim, inner walls, floor
    base.loft([rect(hx - .03, hy - .03), rect(hx - .03, hy - .03, .26), rect(hx, hy, .26), rect(hx, hy, .32),
               rect(hx - .06, hy - .06, .32), rect(hx - .06, hy - .06, .16)], [D, M, M, L, K], top=YD, bottom=K)
    base.loft([rect(hx - .10, hy - .10, .16), rect(hx - .2, hy - .16, .25)], [YD], top=Y)
    for x in (-.24, .24):
        for y in (-hy + .025, hy - .025):
            base.box((x, y, 0), (.10, .05, .255), YD, YD)
    # lid: barrel vault between two end caps, bands and lock stand proud of it
    def vault(o, z0=.32):
        prof = [(-hy + .02 - o, z0), (-hy + .03 - o, z0 + .10), (-.15, z0 + .2 + o), (.15, z0 + .2 + o), (hy - .03 + o, z0 + .10), (hy - .02 + o, z0)]
        return prof

    def bar(x0, x1, o, col, end):
        lid.sweep([(x0, 0), (x1, 0)], vault(o), col, caps=end)
    bar(-hx + .025, hx - .025, 0, lambda i, s: D if s in (0, 4) else M if s == 3 else D, K)
    for x in (-.24, .24): bar(x - .055, x + .055, .02, lambda i, s: (YD, Y, YL, Y, YD)[s], YD)
    lid.poly([(x, y, z) for x, y, z in rect(hx - .025, hy - .02, .32)][::-1], M)          # underside, seen when open
    lid.box((0, -hy - .005, .27), (.15, .07, .15), YD, Y)
    lid.box((0, -hy - .02, .32), (.05, .06, .11), K, K)


run('pickup_chest', build, pivots={'lid': HINGE})
