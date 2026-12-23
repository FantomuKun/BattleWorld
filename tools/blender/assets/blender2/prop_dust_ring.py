"""prop_dust_ring: broken ring of dust arcs and pebbles"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *  # noqa: E402,F401,F403


def build(body, shell):
    rng = random.Random(9)
    for r, a0, a1, n, w in ((.62, 20, 150, 7, .07), (.62, 185, 285, 5, .05), (.46, 80, 230, 7, .04), (.46, 285, 390, 5, .05)):
        path = [(r * math.cos(math.radians(a0 + (a1 - a0) * i / n)), r * math.sin(math.radians(a0 + (a1 - a0) * i / n))) for i in range(n + 1)]
        body.sweep(path, [(-w, 0), (0, .05), (w, 0)], lambda i, s: (D, M)[s], width=[0] + [1] * (n - 1) + [0], height=[0] + [1] * (n - 1) + [0])
    for k in range(13):
        a, r = math.radians(k * 27.7 + rng.uniform(-6, 6)), rng.uniform(.40, .70)
        s = rng.uniform(.035, .075)
        o = blob(rng, 5, s, s, .15, (r * math.cos(a), r * math.sin(a)))
        c = (r * math.cos(a), r * math.sin(a))
        body.loft([scaled(o, 1, .02, c), scaled(o, .6, .02 + s, c)], [D], top=M)


run('prop_dust_ring', build)
