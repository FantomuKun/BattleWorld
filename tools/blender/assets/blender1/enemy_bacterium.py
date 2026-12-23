"""enemy_bacterium: short pale rod bristling with black pili, dark coiled nucleoid, one flagellum. Tier 8 swarm."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    rod = lambda p: Vector((p.x, p.y + (0.3 if p.y > 0.01 else -0.3 if p.y < -0.01 else 0), p.z))
    k.ball((0, -0.03, 0.09), 0.18, 'DLW', 14, (-20, 12, 48, 90), warp=rod)
    for a in range(-90, 270, 30):
        q = polar(0.16, a); q.y += 0.05 * (q.y > 0.01) - 0.05 * (q.y < -0.01) - 0.03; d = polar(1, a)
        k.cone((q.x, q.y, 0.09), (q.x + d.x * 0.09, q.y + d.y * 0.09, 0.07), 0.042, 0, 'K', 3, cap=False)
    k.tube([(-0.055, -0.14, 0.265), (0.055, -0.085, 0.285), (-0.055, -0.03, 0.29), (0.055, 0.025, 0.285), (-0.04, 0.08, 0.265)], 0.03, 'K', 3)
    k.tube(bezier([(0, 0.18, 0.09), (0.05, 0.23, 0.08), (-0.03, 0.28, 0.07), (0.02, 0.32, 0.06)], 6), 0.026, 'K', 3)


run('enemy_bacterium', build)
