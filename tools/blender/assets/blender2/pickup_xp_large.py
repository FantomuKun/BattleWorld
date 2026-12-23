"""pickup_xp_large: cluster of three fully yellow crystals, so the silhouette differs from the single gems"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *  # noqa: E402,F401,F403


def crystal(b, m, r, ln, h):
    rings = [[(0, -ln * s, z), (r * s, 0, z), (0, ln * s, z), (-r * s, 0, z)] for s, z in ((1, h * .45), (.45, h * .85))]
    b.loft(rings, [[YD, YD, Y, Y]], apex=((0, 0, h), [Y, Y, YL, YL]), m=m)
    r0 = rings[0]
    for j in range(4): b.poly((r0[(j + 1) % 4], r0[j], (0, 0, 0)), YD, m)


def build(body, shell):
    crystal(body, xf((0, .01, 0)), .095, .20, .20)
    crystal(body, xf((-.105, -.05, 0), (0, 0, 38)), .065, .125, .14)
    crystal(body, xf((.105, -.05, 0), (0, 0, -38)), .065, .125, .14)


run('pickup_xp_large', build, center=True)
