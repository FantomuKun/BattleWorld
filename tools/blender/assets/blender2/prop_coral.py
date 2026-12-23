"""prop_coral: low, irregular branching coral fan growing from one foot"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *  # noqa: E402,F401,F403


def build(body, shell):
    prof = [(-.07, 0), (-.045, .11), (.045, .11), (.07, 0)]
    def branch(p, ang, ln, w, plan):
        q = (p[0] + ln * math.cos(ang), p[1] + ln * math.sin(ang))
        body.sweep([p, q], prof, lambda i, s: (D, M, M)[s], width=[w, w * .85], height=[w ** .5, (w * .85) ** .5])
        body.dome(q, .072 * w, .072 * w, .118 * w ** .5, 6, 1, M, smooth=False)
        for d, s, sub in plan: branch(q, ang + math.radians(d), ln * s, w * .84, sub)
    tip = []
    branch((-.05, -.55), math.radians(96), .30, 1.7, [
        (-42, 1.0, [(-34, .8, [(-25, .75, tip), (38, .8, tip)]), (30, .95, [(-20, .7, tip), (30, .6, tip)])]),
        (12, 1.15, [(-24, .85, tip), (28, .9, [(-30, .6, tip), (24, .7, tip)])]),
        (58, .95, [(-22, .9, tip), (36, .8, [(-28, .7, tip)])])])
    o = blob(random.Random(2), 7, .20, .13, .1, (-.05, -.56))
    body.loft([scaled(o, 1, 0, (-.05, -.56)), scaled(o, .6, .08, (-.05, -.56))], [D], top=M)


run('prop_coral', build, center=True)
