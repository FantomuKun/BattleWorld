"""border_c_space: lattice barrier between two rails with one octagonal pylon per segment (at x = -2)"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *  # noqa: E402,F401,F403


def build(body, shell):
    for y in (-.20, .20):
        body.sweep([(-2, y), (2, y)], [(-.055, .30), (-.055, .42), (.055, .42), (.055, .30)], lambda i, s: (D, L, D)[s])
    body.sweep([(-2, 0), (2, 0)], [(-.03, .55), (.03, .55)], W)
    body.assert_seamless(axes=(0,))
    n = 8
    for i in range(n):
        a, b = -2 + 4 * i / n, -2 + 4 * (i + 1) / n
        y = .17 if i % 2 else -.17
        body.sweep([(a, y), (b, -y)], [(-.045, .24), (-.045, .34), (.045, .34), (.045, .24)], lambda i, s: (D, M, D)[s])
    body.loft([ngon(8, r, z=z, phase=22.5, c=(-2, 0)) for r, z in ((.37, 0), (.37, .45), (.29, .56), (.19, .56), (.15, .80))],
              [D, L, M, D], top=M)


run('border_c_space', build, fit=False)
