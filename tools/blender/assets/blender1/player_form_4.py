"""player_form_4: planet: wide ring floating clear of the core, one steep orbit across it, three moons on the ring. Tiers 15-17."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    core(k)
    k.revolve([(0.585, -0.012), (0.68, -0.012), (0.68, 0.012), (0.655, 0.022), (0.61, 0.022), (0.585, 0.012)], 'KKKWK', 56, loc=(0, 0, 0.5), loop=True, smooth=False)
    k.ring((0, 0, 0.5), 0.6, 0.034, 'WDDW', 48, 4, rot=(0, 48, 24))
    for a, r in ((-68, 0.105), (62, 0.085), (172, 0.12)):
        k.ball(polar(0.635, a, 0.5), r, 'KDWW', 16, (-20, 4, 24, 52, 90))


run('player_form_4', build, fit=False)
