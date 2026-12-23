"""boss_command_tank: fortress on four track pods: white dozer blade in front, twin main cannon, side turrets, radar, exhausts. Boss tier 11, land path."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    # tracks: four pods with raised cleats
    for sx in (-1, 1):
        for y, l in ((-0.72, 1.3), (0.72, 1.3)):
            k.box(sx * 1.12, y, 0.56, l, 0, 0.5, 'K', 'K', bevel=0.08)
            for i in range(7): k.box(sx * 1.12, y - l / 2 + 0.17 + i * (l - 0.34) / 6, 0.6, 0.07, 0.4, 0.54, 'M', 'D')
        k.prism([(0.84, -0.95), (1.3, -0.8), (1.3, -0.2), (0.84, 0.05)] if sx > 0 else [(-0.84, -0.95), (-1.3, -0.8), (-1.3, -0.2), (-0.84, 0.05)], 0.5, 0.66, 'D', 'K', bevel=0.06, edge='L')
        k.prism([(sx * 0.84, 0.25), (sx * 1.3, 0.4), (sx * 1.3, 1.05), (sx * 0.84, 1.2)], 0.5, 0.66, 'D', 'K', bevel=0.06, edge='L')
    # hull
    k.prism([(-0.55, -1.32), (0.55, -1.32), (0.92, -0.95), (0.92, 1.1), (0.65, 1.42), (-0.65, 1.42), (-0.92, 1.1), (-0.92, -0.95)], 0.2, 0.82, 'D', 'K', bevel=0.12, edge='M')
    # blade
    k.prism([(-1.42, -1.38), (-1.42, -1.55), (-0.7, -1.62), (0, -1.8), (0.7, -1.62), (1.42, -1.55), (1.42, -1.38), (0.7, -1.42), (0, -1.55), (-0.7, -1.42)], 0.05, 0.62, 'W', 'L', cap=False)
    for x in (-1.15, -0.72, -0.3, 0.3, 0.72, 1.15): k.cone((x, -1.5 - 0.12 * (1 - abs(x) / 1.4), 0.4), (x, -1.86 + 0.12 * abs(x), 0.34), 0.1, 0, 'KDDK', 4)
    for x in (-0.6, 0.6): k.box(x, -1.32, 0.16, 0.4, 0.3, 0.5, 'M', 'K')
    # main turret
    k.prism(ngon(20, 0.84, 0), 0.82, 0.92, 'K', 'K', loc=(0, 0.12, 0), cap=False)
    k.prism([(-0.42, -0.66), (0.42, -0.66), (0.74, -0.2), (0.7, 0.55), (0.4, 0.82), (-0.4, 0.82), (-0.7, 0.55), (-0.74, -0.2)], 0.92, 1.32, 'L', 'D', bevel=0.14, edge='W', loc=(0, 0.1, 0))
    for x in (-0.2, 0.2):
        k.tube([(x, -0.45, 1.14), (x, -1.0, 1.14), (x, -1.02, 1.14), (x, -1.55, 1.14)], [0.15, 0.15, 0.105, 0.105], lambda i, j: 'D' if i < 2 else 'K', 10)
        k.tube([(x, -1.5, 1.14), (x, -1.72, 1.14)], [0.15, 0.15], 'W', 10)
    k.box(0, -0.56, 0.72, 0.24, 0.98, 1.36, 'D', 'K', bevel=0.05)
    k.prism(ngon(14, 0.24), 1.32, 1.42, 'D', 'K', bevel=0.05, edge='K', loc=(-0.3, 0.2, 0))
    k.prism(ngon(14, 0.13), 1.42, 1.46, 'W', 'W', loc=(-0.3, 0.2, 0), cap=False)
    k.box(0.32, 0.12, 0.3, 0.44, 1.32, 1.44, 'M', 'K', bevel=0.04, edge='D')
    for i in range(3): k.box(0.32, 0.0 + i * 0.12, 0.24, 0.045, 1.44, 1.46, 'K', 'K')
    # radar dish on the back of the turret
    k.cone((0, 0.62, 1.3), (0, 0.62, 1.5), 0.07, 0.07, 'K', 8, cap=False)
    k.revolve([(0.05, 1.46), (0.3, 1.58), (0.33, 1.6), (0.1, 1.52), (0, 1.52)], 'KWLK', 16, loc=(0, 0.62, 0), scale=(1, 0.62, 1), cap=False)
    # side turrets
    for sx in (-1, 1):
        k.prism(ngon(12, 0.27), 0.66, 0.86, 'M', 'K', bevel=0.06, edge='L', loc=(sx * 1.1, -0.42, 0))
        k.box(sx * 1.1, -0.82, 0.1, 0.56, 0.7, 0.8, 'K', 'K'); k.box(sx * 1.1, -1.08, 0.15, 0.1, 0.68, 0.82, 'W', 'L')
        k.prism(ngon(12, 0.22), 0.66, 0.8, 'M', 'K', bevel=0.05, edge='L', loc=(sx * 1.1, 0.72, 0))
        for d in (-0.07, 0.07): k.box(sx * 1.1 + d, 0.42, 0.06, 0.4, 0.68, 0.76, 'K', 'K')
        # exhausts and engine deck
        k.tube([(sx * 0.62, 1.2, 0.7), (sx * 0.62, 1.5, 0.78), (sx * 0.62, 1.66, 0.86)], [0.13, 0.13, 0.14], lambda i, j: 'DM'[i], 10)
        k.cone((sx * 0.72, 0.95, 0.9), (sx * 0.86, 1.3, 1.75), 0.022, 0.008, 'K', 4)
    for i in range(5): k.box(0, 1.02 + i * 0.085, 0.7, 0.045, 0.82, 0.88, 'K', 'K')


run('boss_command_tank', build)
