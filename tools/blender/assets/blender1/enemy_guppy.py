"""enemy_guppy: small dark body carrying a huge striped fan tail. Tier 9 swarm, sea path."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    k.loft([(-0.3, 0, 0.1, 0.16), (-0.24, 0.08, 0.05, 0.22), (-0.14, 0.115, 0.03, 0.26), (0, 0.075, 0.06, 0.22), (0.1, 0.035, 0.09, 0.17)], 'DDKK')
    k.eyes(0.085, -0.2, 0.17, 0.045)
    n = 6
    for i in range(n):
        a0, a1 = 90 - 66 + 132 * i / n, 90 - 66 + 132 * (i + 1) / n
        p, q = polar(0.31, a0), polar(0.31, a1); m = polar(0.35, (a0 + a1) / 2)
        k.fin([(0, 0.03), (p.x, p.y), (m.x, m.y), (q.x, q.y)], 0.12, 'W' if i % 2 == 0 else 'K', thick=0.03)
    k.pair([(0.08, -0.12), (0.19, -0.06), (0.17, 0.0), (0.07, -0.05)], 0.08, 'L', 'K')


run('enemy_guppy', build)
