"""pickup_xp_medium: elongated crystal, light outer ring, dark facet ring, larger yellow core"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *  # noqa: E402,F401,F403


def outline(s, z):
    return [(x * s, y * s, z) for x, y in ((0, -.15), (.105, -.06), (.105, .06), (0, .15), (-.105, .06), (-.105, -.06))]


def build(body, shell):
    body.loft([outline(1, 0), outline(.76, .05), outline(.42, .085)],
              [[L, L, W, W, W, L], [Y, Y, YL, YL, YL, Y]], top=YL, bottom=M)


run('pickup_xp_medium', build)
