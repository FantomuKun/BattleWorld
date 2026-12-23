"""boss_dna: double helix along the travel axis: white strand, dark strand, toned base pairs; the front fork opens into two fangs. Boss tier 6."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    Rh, turns, y0, y1, z, n = 0.74, 1.5, -0.95, 1.62, 0.9, 36
    def strand(t, ph): a = math.tau * turns * t + ph; return Vector((Rh * math.cos(a), y0 + (y1 - y0) * t, z + Rh * math.sin(a)))
    P0 = math.pi                                                      # strands leave the ring left and right
    for ph, c in ((P0, 'WWLLLL'), (P0 + math.pi, 'DDKKKD')):
        k.tube([strand(i / n, ph) for i in range(n + 1)], 0.135, c, 6)
        for i in range(12): k.ball(strand((i + 0.5) / 12, ph), 0.19, 'LW' if ph == P0 else 'KD', 7, (-20, 30, 90), smooth=False)
        k.ball(strand(1, ph), 0.25, 'LWW' if ph == P0 else 'KKD', 14)
    for i in range(12):                                               # base pairs: two tones meeting in the middle
        t = (i + 0.5) / 12; a, b = strand(t, P0), strand(t, P0 + math.pi); m = (a + b) / 2
        ca, cb = (('L', 'D'), ('M', 'K'), ('W', 'M'))[i % 3]
        k.cone(a, m, 0.09, 0.09, ca, 4, cap=False); k.cone(m, b, 0.09, 0.09, cb, 4, cap=False)
        k.ico(m, 0.1, 'K')
    # helicase clamp around the fork
    k.tube([(0.88 * math.cos(a), -1.0, z + 0.88 * math.sin(a)) for a in (math.tau * i / 24 for i in range(24))], 0.17, 'KDDK', 4, closed=True, up=(0, 1, 0), flat=1.3)
    for i in range(6):
        a = math.tau * (i + 0.5) / 6
        k.ball((0.94 * math.cos(a), -1.02, z + 0.94 * math.sin(a)), 0.25, 'KDL', 9, (-60, 0, 50, 90))
    for s, c in ((-1, 'WWLLLL'), (1, 'DDKKKD')):
        F = bezier([(s * 0.5, -1.0, z), (s * 0.72, -1.3, z), (s * 0.5, -1.62, z - 0.1), (s * 0.12, -1.78, z - 0.2)], 10)
        k.tube(F, [0.19, 0.2, 0.2, 0.2, 0.19, 0.18, 0.165, 0.14, 0.11, 0.07, 0.01], c, 6)
    k.ball((0, -1.05, z), 0.3, 'KDW', 16, (-30, 0, 45, 90))


run('boss_dna', build)
