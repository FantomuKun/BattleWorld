"""prop_droplet: flat spilled puddle with a rim, a soft highlight and satellite drops"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *  # noqa: E402,F401,F403


def build(body, shell):
    rng = random.Random(11)
    def drop(c, rx, ry, n, h, amp):
        o = blob(rng, n, rx, ry, amp, c)
        body.loft([scaled(o, 1, 0, c), scaled(o, .93, h * .7, c), scaled(o, .74, h, c)], [D, M], top=M, smooth=False)
    drop((-.05, .02), .52, .40, 14, .12, .12)
    drop((.62, .30), .15, .13, 8, .09, .05); drop((.52, -.40), .11, .10, 7, .07, .05); drop((-.66, -.30), .10, .09, 7, .07, .05)
    drop((-.52, .46), .07, .07, 6, .05, .05)
    arc = [(-.05 + .30 * math.cos(math.radians(a)), .02 + .22 * math.sin(math.radians(a))) for a in (100, 122, 144, 166, 188)]
    body.sweep(arc, [(-.03, .125), (.03, .125)], L, width=[.2, 1, 1.2, 1, .2])


run('prop_droplet', build, center=True)
