"""border_b_world: stone-block wall on a plinth with one square pillar per segment (at x = -2)"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *  # noqa: E402,F401,F403


def build(body, shell):
    body.sweep([(-2, 0), (2, 0)], [(-.28, 0), (-.28, .16), (.28, .16), (.28, 0)], lambda i, s: (D, K, D)[s])
    body.assert_seamless(axes=(0,))
    x, widths = -1.66, (.92, .70, .98, .84)
    for i, w in enumerate(widths):
        body.box((x + w / 2, (.03, -.03, .02, -.02)[i], .10), (w, .46, (.46, .36, .42, .50)[i]), D, M, bevel=.07, bevel_col=(L, M, L, M)[i])
        x += w + .05
    body.box((-2, 0, 0), (.70, .70, .72), D, M, bevel=.05, bevel_col=L)
    body.box((-2, 0, .72), (.44, .44, .12), D, L)


run('border_b_world', build, fit=False)
