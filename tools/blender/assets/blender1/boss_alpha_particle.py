"""boss_alpha_particle: four giant nucleons locked in a black armour ring, white ram prow in front, pale force field. Boss tier 2."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    r = 0.62
    for x, y, c in ((0, -0.56, 'KDDD'), (0, 0.62, 'KDDD'), (-0.6, 0.03, 'MLLW'), (0.6, 0.03, 'MLLW')):
        p = (x, y, 0.45)
        k.ball(p, r, c, 28, (-20, 0, 22, 52, 90))
        if 'K' in c: k.plus(p, r, 0.6, 0.18)
        else: k.zero(p, r, 0.44, 0.13, 'KDKK', 20, 4)
    k.ico((0, 0.03, 1.05), 0.21, height_tones('D', 'L', 'W'), 2)
    # armour: thick arcs with raised plates, open at the front where the prow sits
    for a0, a1 in ((-52, 2), (14, 76), (104, 166), (178, 232)):
        k.ring((0, 0, 0.42), 1.42, 0.2, 'DKKK', 10, 4, arc=(a0, a1), flat=1.4)
        m = (a0 + a1) / 2
        d = polar(1, m)
        k.prism([(1.33, -0.26), (1.6, -0.17), (1.6, 0.17), (1.33, 0.26)], 0.6, 0.79, 'L', 'M', rot=(0, 0, m), cap=False)
        k.cone(d * 0.9 + Vector((0, 0, 0.42)), d * 1.36 + Vector((0, 0, 0.42)), 0.13, 0.13, 'KDDK', 4, cap=False)
        for e in (a0 + 5, a1 - 5): k.ball(polar(1.42, e, 0.44), 0.23, 'KD', 12, (-20, 30, 90), smooth=False)
    for a in (8, 90, 172):                                            # shards bridging the armour gaps
        k.hull([polar(1.36, a - 5, 0.4), polar(1.36, a + 5, 0.4), polar(1.68, a, 0.4), polar(1.46, a, 0.62), polar(1.46, a, 0.25)], height_tones('K', 'M', 'W', 0, 0.6))
    # prow: ram wedge with two horns
    k.hull([(0, -1.74, 0.3), (0.5, -1.08, 0.28), (-0.5, -1.08, 0.28), (0.3, -0.98, 0.1), (-0.3, -0.98, 0.1), (0, -1.02, 0.86), (0, -1.6, 0.42)],
           lambda c, n: 'W' if n.z > 0.5 else 'L' if n.z > 0 else 'M')
    k.hull([(0, -1.5, 0.62), (0.13, -1.12, 0.72), (-0.13, -1.12, 0.72), (0, -1.08, 0.98)], 'K')
    for s in (-1, 1):
        k.tube(bezier([(s * 0.62, -0.92, 0.45), (s * 0.78, -1.3, 0.47), (s * 0.56, -1.66, 0.4)], 6), [0.17, 0.17, 0.16, 0.14, 0.11, 0.07, 0.015], 'KDDDKK', 6)
    k.ball((0, 0, 0.25), 1.32, 'WWW', 36, scale=(1, 1, 0.5), to='shell')


run('boss_alpha_particle', build)
