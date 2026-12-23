"""player_form_5: star: twelve long corona flames, alternately long and short, white-hot centre. Tiers 18-20."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    core(k)
    n = 14
    for i in range(n):
        a = 360 * i / n - 90; long = i % 2 == 0
        L = 0.735 if long else 0.62
        P = [polar(r, a + da, z) for da, r, z in ((-13, 0.33, 0.85), (-7, 0.43, 0.745), (0, 0.52, 0.64), (8, (L + 0.52) / 2, 0.57), (17, L, 0.53))]
        k.tube(P, [0.01, 0.062, 0.085, 0.055, 0.004] if long else [0.01, 0.045, 0.065, 0.042, 0.004], 'WWOO' if long else 'OOOO', 4, flat=0.8)
    k.ball((0, 0, 0.5), 0.512, 'W', 28, (69, 90), cap=False)


run('player_form_5', build, fit=False)
