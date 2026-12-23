"""pickup_gear_heart: abstract dark heart with white edge and a small yellow heart inside"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *  # noqa: E402,F401,F403


HALF = [(0, -.29), (.17, -.13), (.27, .02), (.28, .14), (.21, .23), (.10, .23), (0, .14)]
HEART = HALF + [(-x, y) for x, y in HALF[-2:0:-1]]


def inset(d):
    """Offset the outline inwards by d."""
    n, out = len(HEART), []
    for i, p in enumerate(HEART):
        a, b, c = Vector(HEART[i - 1]), Vector(p), Vector(HEART[(i + 1) % n])
        u, v = (b - a).normalized(), (c - b).normalized()
        k = Vector((-u.y - v.y, u.x + v.x)).normalized()
        out.append(b + k * d / max(k.dot(Vector((-u.y, u.x))), .6))
    return out


def ring(d, z):
    return [(p[0], p[1], z) for p in inset(d)]


def build(body, shell):
    body.loft([ring(0, 0), ring(0, .10), ring(.045, .15), ring(.095, .11)], [M, W, D], top=D, bottom=K)
    small = [(x * .42, y * .42 + .01) for x, y in HEART]
    body.loft([scaled(small, 1, .11, (0, .01)), scaled(small, .72, .17, (0, .01))], [Y], top=YL)


run('pickup_gear_heart', build, center=True)
