"""player_form_3: organism: overlapping shell lobes flare past the core, tail plate behind, open face with two long feelers. Tiers 9-14."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    core(k)
    lobe = [(0.36, -0.115), (0.52, -0.13), (PLAYER_OUT, 0.03), (0.6, 0.13), (0.36, 0.115)]     # x = outwards, y = towards the tail
    for i, a in enumerate((-28, 6, 40)):
        f = (0.97, 1.0, 0.95)[i]
        for s in (1, -1):
            o = [(x * f, y * s) for x, y in lobe]
            k.prism(o if s > 0 else o[::-1], 0.5, 0.62, 'D', 'K', bevel=0.05, edge='W', rot=(0, 0, a if s > 0 else 180 - a))
    k.prism([(-0.1, 0.36), (0.1, 0.36), (0.13, 0.52), (0, 0.7), (-0.13, 0.52)], 0.5, 0.64, 'D', 'K', bevel=0.05, edge='W')
    for i in range(3):
        a = -42 + 34 * i
        for lon in ((a, a + 28), (180 - a - 28, 180 - a)): cap_patch(k, 0.5, lon, (6, 46), 'DDM', (4, 3), 0.045, 'W')
    cap_patch(k, 0.5, (63, 117), (6, 42), 'DDM', (5, 3), 0.045, 'W')
    for s in (-1, 1):
        k.tube(bezier([(s * 0.1, -0.3, 0.84), (s * 0.17, -0.47, 0.8), (s * 0.27, -0.6, 0.74), (s * 0.4, -0.65, 0.7)], 8), [0.05, 0.05, 0.046, 0.042, 0.038, 0.034, 0.032, 0.03, 0.03], 'K', 6)
        k.ball((s * 0.41, -0.645, 0.7), 0.055, 'KW', 10)


run('player_form_3', build, fit=False)
