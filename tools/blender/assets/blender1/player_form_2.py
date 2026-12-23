"""player_form_2: molecule: the core with five white satellite spheres standing off on dark bonds. Tiers 5-8."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    core(k)
    for a, r in ((-90, 0.15), (-20, 0.175), (52, 0.14), (128, 0.175), (200, 0.14)):
        c = polar(PLAYER_OUT - r, a, 0.72)
        k.cone(polar(0.3, a, 0.66), c, 0.1, 0.075, 'K', 10, smooth=True, cap=False)
        k.ball(c - Vector((0, 0, 0.02)), r + 0.012, 'KK', 20, (-40, 0, 12), cap=True)
        k.ball(c, r, 'MLWW', 20, (-10, 6, 28, 52, 90))


run('player_form_2', build, fit=False)
