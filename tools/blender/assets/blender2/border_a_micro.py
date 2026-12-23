"""border_a_micro: wavy membrane wall with one round node per segment (at x = -2, closes joints and corners)"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *  # noqa: E402,F401,F403


def build(body, shell):
    n = 12
    path = [(-2 + 4 * i / n, -.11 * math.sin(TAU * i / 6)) for i in range(n + 1)]
    prof = [(-.22, 0), (-.25, .30), (-.11, .50), (.11, .50), (.25, .30), (.22, 0)]
    body.sweep(path, prof, lambda i, s: (D, D, L, M, D)[s], end_dir=(1, 0))
    body.assert_seamless(axes=(0,))
    body.dome((-2, 0), .37, .37, .74, 12, 3, [D, M, M])


run('border_a_micro', build, fit=False)
