"""prop_fiber: loose tangle of four crossing strands"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *  # noqa: E402,F401,F403


def build(body, shell):
    rng = random.Random(4)
    for k, (rot, off, ln) in enumerate(((12, -.12, .75), (68, .10, .68), (128, -.05, .72), (-28, .22, .55))):
        n, ph = 10, rng.uniform(0, 6)
        path = [(-ln + 2 * ln * i / n, off + .15 * math.sin(ph + TAU * i / n * .9), .02 + .09 * k * math.sin(math.pi * i / n)) for i in range(n + 1)]
        w = [.35, .8] + [1] * (n - 3) + [.8, .35]
        body.sweep(path, [(-.055, 0), (-.03, .07), (.03, .07), (.055, 0)],
                   lambda i, s, k=k: D if s == 0 else (M, M, D, M)[k], width=w, m=xf(rot=(0, 0, rot)), caps=D)


run('prop_fiber', build, center=True)
