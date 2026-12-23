"""pickup_gear_core: yellow ball held by a rounded triangular frame"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *  # noqa: E402,F401,F403


def tri(r, cut, z):
    """Triangle with blunt corners, tip to the front."""
    out = []
    for k in range(3):
        a = math.radians(-90 + 120 * k)
        c, t = (r * math.cos(a), r * math.sin(a)), (-math.sin(a), math.cos(a))
        out += [(c[0] - t[0] * cut, c[1] - t[1] * cut, z), (c[0] + t[0] * cut, c[1] + t[1] * cut, z)]
    return out


def build(body, shell):
    body.loft([tri(.33, .09, 0), tri(.33, .09, .10), tri(.28, .078, .15), tri(.21, .06, .15), tri(.19, .055, .05)], [M, W, D, K], top=K, bottom=K)
    body.dome((0, 0), .115, .115, .15, 10, 3, [YD, Y, YL], z=.05)


run('pickup_gear_core', build)
