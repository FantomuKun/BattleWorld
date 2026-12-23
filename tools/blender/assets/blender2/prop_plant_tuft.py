"""prop_plant_tuft: flat rosette of broad, blunt, folded leaves"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *  # noqa: E402,F401,F403


def build(body, shell):
    rng = random.Random(3)
    for k in range(11):
        inner = k >= 7
        a = (k - 7) * 90 + 30 if inner else k * 360 / 7 + rng.uniform(-8, 8)
        ln, w = (.44, .10) if inner else (rng.uniform(.60, .76), .15)
        z = .14 if inner else .03
        mid = [(.04, 0, z), (ln * .55, 0, z + .13), (ln * .88, 0, z + .09), (ln, 0, z + .04)]
        hw, m = [.03, w, w * .85, w * .35], xf(rot=(0, 0, a))
        for (p, u), (q, v) in zip(zip(mid, hw), zip(mid[1:], hw[1:])):
            body.poly([(p[0], -u, p[2] - .03), (q[0], -v, q[2] - .03), q, p], M, m)
            body.poly([p, q, (q[0], v, q[2] - .03), (p[0], u, p[2] - .03)], M, m)
        body.sweep([(p[0], 0, p[2]) for p in mid[:3]], [(-.014, .004), (.014, .004)], D, m=m)     # midrib


run('prop_plant_tuft', build, center=True)
