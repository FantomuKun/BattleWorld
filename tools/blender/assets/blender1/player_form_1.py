"""player_form_1: particle: the smooth core inside one tilted white ring with dark edges. Tiers 1-4."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    core(k)
    k.ring((0, 0, 0.5), 0.5, 0.05, 'WWWW', 56, 4, rot=(-50, 0, 0), flat=1.1)
    k.ring((0, 0, 0.5), 0.49, 0.036, 'D', 56, 4, rot=(-50, 0, 0), flat=2.6)


run('player_form_1', build, fit=False)
