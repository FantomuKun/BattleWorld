"""boss_command_corvette: long warship: white ram bow, twin-gun turret, missile cells, stepped bridge, side guns, white bow wave, helipad. Boss tier 11, sea path."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    H = [(0, -1.74), (0.16, -1.42), (0.38, -0.95), (0.52, -0.4), (0.56, 0.3), (0.54, 1.1), (0.44, 1.62)]
    full = lambda s, dy=0: [(x * s, y + dy) for x, y in H] + [(-x * s, y + dy) for x, y in H[:0:-1]]
    k.prism(full(1.0), 0.0, 0.42, 'L', 'K', bevel=0.07, bz=0.05, edge='W')
    k.prism([(0, -1.76), (0.2, -1.36), (0.33, -1.02), (0, -1.16), (-0.33, -1.02), (-0.2, -1.36)], 0.36, 0.46, 'W', 'L', cap=False)
    k.prism([(0, -1.6), (0.07, -1.35), (0, -1.2), (-0.07, -1.35)], 0.46, 0.49, 'K', 'K', cap=False)
    # white bow waves and stern wake: broad outline that says "ship at speed"
    for s in (-1, 1):
        k.prism([(s * 0.1, -1.6), (s * 0.5, -0.98), (s * 0.95, -0.1), (s * 1.2, 0.62), (s * 0.84, 0.16), (s * 0.5, -0.4)], 0, 0.06, 'W', 'L', cap=False)
        k.prism([(s * 0.5, 0.42), (s * 0.78, 0.86), (s * 0.98, 1.5), (s * 0.7, 1.24), (s * 0.5, 0.95)], 0, 0.06, 'W', 'L', cap=False)
        for y in (-0.12, 0.66):                                       # side sponsons with guns
            k.prism([(s * 0.46, y - 0.26), (s * 0.72, y - 0.12), (s * 0.72, y + 0.14), (s * 0.46, y + 0.26)], 0.12, 0.4, 'D', 'K', bevel=0.03, edge='M')
            k.prism(ngon(10, 0.1), 0.4, 0.5, 'K', 'K', bevel=0.02, edge='D', loc=(s * 0.6, y, 0))
            k.box(s * 0.6, y - 0.18, 0.05, 0.26, 0.42, 0.48, 'K', 'K', rot=(0, 0, 0))
    # bow turret
    k.prism(ngon(16, 0.27), 0.4, 0.48, 'K', 'K', loc=(0, -0.78, 0), cap=False)
    k.prism([(-0.13, -0.24), (0.13, -0.24), (0.23, 0.0), (0.18, 0.2), (-0.18, 0.2), (-0.23, 0.0)], 0.48, 0.7, 'D', 'K', bevel=0.06, edge='M', loc=(0, -0.78, 0))
    for x in (-0.08, 0.08): k.tube([(x, -0.95, 0.6), (x, -1.34, 0.62)], [0.05, 0.04], 'K', 8); k.box(x, -1.34, 0.1, 0.09, 0.57, 0.68, 'W', 'L')
    # missile cells
    k.box(0, -0.33, 0.62, 0.36, 0.4, 0.5, 'D', 'K', bevel=0.03, edge='K')
    for i in range(4):
        for j in range(2): k.box(-0.21 + i * 0.14, -0.41 + j * 0.16, 0.09, 0.1, 0.5, 0.53, 'W', 'L')
    # bridge
    k.prism([(-0.26, -0.3), (0.26, -0.3), (0.44, -0.08), (0.44, 0.5), (-0.44, 0.5), (-0.44, -0.08)], 0.4, 0.78, 'M', 'D', bevel=0.09, edge='L', loc=(0, 0.2, 0))
    k.prism([(-0.17, -0.22), (0.17, -0.22), (0.3, 0.0), (0.26, 0.26), (-0.26, 0.26), (-0.3, 0.0)], 0.78, 1.04, 'L', 'K', bevel=0.07, edge='W', loc=(0, 0.2, 0))
    k.prism([(-0.15, -0.245), (0.15, -0.245), (0.31, -0.01), (0.31, 0.03), (0.13, -0.19), (-0.13, -0.19), (-0.31, 0.03), (-0.31, -0.01)], 0.84, 0.99, 'K', 'K', loc=(0, 0.18, 0), cap=False)
    k.cone((0, 0.3, 1.0), (0, 0.3, 1.36), 0.09, 0.05, 'K', 8, cap=False)
    k.box(0, 0.3, 0.62, 0.08, 1.3, 1.38, 'W', 'K', rot=(0, 0, 18)); k.ball((0, 0.3, 1.38), 0.085, 'KD', 10, (0, 40, 90), cap=False)
    # funnels, launchers, helipad
    for s in (-1, 1):
        k.box(s * 0.2, 0.62, 0.2, 0.2, 0.5, 0.92, 'K', 'D', bevel=0.04, edge='M')
        for i in range(3): k.tube([(s * (0.33 + i * 0.075), 0.98, 0.5), (s * (0.36 + i * 0.075), 0.74, 0.56)], [0.035, 0.035], 'WK' if i % 2 else 'K', 6)
    k.prism([(-0.42, 0.86), (0.42, 0.86), (0.42, 1.5), (0.34, 1.58), (-0.34, 1.58), (-0.42, 1.5)], 0.4, 0.45, 'D', 'K', cap=False)
    k.revolve([(0.27, 0.45), (0.27, 0.47), (0.22, 0.47), (0.22, 0.45)], 'WWW', 24, loc=(0, 1.22, 0), cap=False)
    for x in (-0.08, 0.08): k.box(x, 1.22, 0.045, 0.24, 0.45, 0.47, 'W', 'W')
    k.box(0, 1.22, 0.14, 0.045, 0.45, 0.47, 'W', 'W')


run('boss_command_corvette', build)
