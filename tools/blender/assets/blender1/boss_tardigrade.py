"""boss_tardigrade: water bear: plump segmented body, dorsal plates, eight clawed legs, round snout with stylets. Boss tier 8."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    segs = ((-0.92, 0.62, 0.42, 0.64), (-0.45, 0.82, 0.46, 0.74), (0.1, 0.92, 0.5, 0.82), (0.64, 0.86, 0.48, 0.78), (1.1, 0.64, 0.42, 0.64))
    for i, (y, w, l, h) in enumerate(segs):                           # half-width, half-length, height
        k.ball((0, y, 0.5), 1, 'KKDM', 24, (-20, -4, 18, 44, 90), scale=(w, l, h))
        k.ball((0, y + 0.03, 0.5), 1, 'KLW', 24, (40, 47, 62, 90), scale=(w * 1.03, l * 0.98, h * 1.045), cap=False)
    # head and snout
    k.ball((0, -1.27, 0.48), 1, 'KDMM', 24, (-20, 0, 24, 50, 90), scale=(0.5, 0.36, 0.5))
    k.ball((0, -1.54, 0.42), 1, 'KDL', 18, (-20, 5, 40, 90), scale=(0.27, 0.2, 0.3))
    k.tube([(0.1 * math.cos(a), -1.68, 0.5 + 0.1 * math.sin(a)) for a in (math.tau * i / 10 for i in range(10))], 0.035, 'K', 4, closed=True, up=(0, 1, 0))
    for s in (-1, 1):
        k.ball((s * 0.29, -1.38, 0.82), 0.115, 'WWK', 12, (-20, 20, 48, 90))
        k.cone((s * 0.42, -1.4, 0.6), (s * 0.55, -1.6, 0.62), 0.045, 0, 'K', 5)
        # legs: three pairs reach sideways and forward, the last pair trails behind
        for y, w, dx, dy in ((-0.66, 0.7, 0.44, -0.36), (-0.06, 0.86, 0.4, -0.14), (0.54, 0.84, 0.4, 0.14), (1.12, 0.48, 0.3, 0.42)):
            a, b, c = Vector((s * w * 0.7, y, 0.52)), Vector((s * (w + dx * 0.45), y + dy * 0.35, 0.45)), Vector((s * (w + dx), y + dy, 0.2))
            k.tube([a, (a + b) / 2, b, (b + c) / 2, c, c + (c - b) * 0.12], [0.29, 0.29, 0.28, 0.26, 0.23, 0.13], lambda i, j: 'DDMMKK'[i] if i != 2 else 'K', 7)
            d = (c - b); d.z = 0; d.normalize(); q = Vector((-d.y, d.x, 0))
            for o in (-0.12, -0.04, 0.04, 0.12):
                k.cone(c + q * o + d * 0.04, c + q * o * 1.9 + d * 0.25 + Vector((0, 0, -0.12)), 0.05, 0, 'W', 4, cap=False)
    k.ball((0, 1.42, 0.42), 1, 'KDM', 16, scale=(0.3, 0.22, 0.36))


run('boss_tardigrade', build)
