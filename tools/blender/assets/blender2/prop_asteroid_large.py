"""prop_asteroid_large: flat, irregular rock slab with one off-centre crater and a small one on the flank"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *  # noqa: E402,F401,F403


def build(body, shell):
    rng = random.Random(5)
    c = (0, 0)
    o = blob(rng, 13, .72, .55, .12, c)
    body.loft([scaled(o, .85, 0, c), scaled(o, 1, .14, c), scaled(o, .80, .30, c)], [D, lit(M, D, limit=.3)], top=M)
    x, y, r = -.20, .10, .24                        # crater: raised rim, wall shaded on the upper left
    o = blob(rng, 10, r, r * .85, .08, (x, y))
    body.loft([scaled(o, 1.15, .30, (x, y)), scaled(o, 1, .335, (x, y)), scaled(o, .72, .305, (x, y))], [M, lit(D, M, (.5, -.6, .35), .35)], top=M)
    x, y, r = .52, -.12, .11                         # small second one, half on the sloping flank
    body.loft([ngon(7, r * 1.2, z=.22, c=(x, y)), ngon(7, r, z=.32, c=(x, y)), ngon(7, r * .7, z=.29, c=(x, y))], [M, lit(D, M, (.5, -.6, .35), .35)], top=M)


run('prop_asteroid_large', build, center=True)
