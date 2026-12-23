"""pickup_heal: white plus filled by a yellow plus, on a black backing plate (outline on light ground)"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *  # noqa: E402,F401,F403


def plus(a, w, z):
    q = ((w, -a), (w, -w), (a, -w), (a, w), (w, w), (w, a))
    return [(x, y, z) for x, y in q + tuple((-x, -y) for x, y in q)]


def build(body, shell):
    body.loft([plus(.25, .115, 0), plus(.25, .115, .06), plus(.218, .083, .06), plus(.218, .083, .12)], [K, K, L], top=W)
    body.loft([plus(.150, .046, .12), plus(.145, .042, .15)], [YD], top=Y)


run('pickup_heal', build)
