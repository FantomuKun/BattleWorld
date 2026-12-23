"""boss_walker_colossus: walking war machine seen from above: plated torso, white visor, huge forward fists, shoulder cannons, reactor back. Boss tier 14, land path."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    # legs: one foot forward, one back
    for s, y in ((-1, -0.55), (1, 0.75)):
        k.prism([(s * 0.42 - 0.3, y - 0.45), (s * 0.42 + 0.3, y - 0.45), (s * 0.42 + 0.36, y + 0.35), (s * 0.42 - 0.36, y + 0.35)], 0, 0.3, 'K', 'K', bevel=0.08, edge='D')
        for i in (-1, 0, 1): k.box(s * 0.42 + i * 0.2, y - 0.52, 0.14, 0.24, 0, 0.2, 'M', 'K', bevel=0.03)
        k.cone((s * 0.42, y, 0.2), (s * 0.4, 0.1, 1.0), 0.2, 0.26, 'D', 8, cap=False)
    # torso
    k.prism([(-0.4, -0.52), (0.4, -0.52), (0.78, -0.2), (0.72, 0.42), (0.42, 0.72), (-0.42, 0.72), (-0.72, 0.42), (-0.78, -0.2)], 1.0, 1.6, 'D', 'K', bevel=0.16, edge='M')
    k.prism([(-0.26, -0.5), (0.26, -0.5), (0.42, -0.2), (0.3, 0.16), (-0.3, 0.16), (-0.42, -0.2)], 1.6, 1.74, 'L', 'D', bevel=0.07, edge='W')
    # head
    k.prism([(-0.15, -0.84), (0.15, -0.84), (0.25, -0.62), (0.21, -0.34), (-0.21, -0.34), (-0.25, -0.62)], 1.35, 1.82, 'D', 'K', bevel=0.07, edge='M')
    k.prism([(-0.17, -0.88), (0.17, -0.88), (0.27, -0.66), (0.19, -0.66), (0.12, -0.78), (-0.12, -0.78), (-0.19, -0.66), (-0.27, -0.66)], 1.5, 1.72, 'W', 'W', cap=False)
    k.prism([(0, -0.7), (0.05, -0.5), (0, -0.3), (-0.05, -0.5)], 1.82, 1.94, 'K', 'K', cap=False)
    # reactor and exhaust stacks
    k.revolve([(0.36, 1.5), (0.36, 1.78), (0.28, 1.84), (0.2, 1.76), (0, 1.76)], 'KDKW', 20, loc=(0, 0.42, 0), cap=False)
    for a in (0, 60, 120): k.box(0, 0.42, 0.06, 0.56, 1.78, 1.84, 'K', 'K', rot=(0, 0, a))
    for s in (-1, 1):
        for y in (0.62, 0.86): k.tube([(s * 0.42, y - 0.15, 1.4), (s * 0.48, y + 0.05, 1.62), (s * 0.5, y + 0.22, 1.7)], [0.1, 0.1, 0.115], lambda i, j: 'DM'[i], 8)
    for s in (-1, 1):
        # shoulder drum with armour plates
        k.ball((s * 1.0, 0.06, 1.3), 0.44, 'KKDM', 18, (-30, 0, 24, 58, 90))
        k.prism([(s * 0.7, -0.32), (s * 1.3, -0.36), (s * 1.52, 0.0), (s * 1.34, 0.42), (s * 0.74, 0.4)], 1.56, 1.72, 'L', 'K', bevel=0.09, edge='W')
        k.prism(ngon(10, 0.15), 1.72, 1.78, 'K', 'K', loc=(s * 1.08, 0.04, 0), cap=False)
        k.cone((s * 1.4, 0.05, 1.6), (s * 1.78, 0.32, 1.72), 0.13, 0, 'LWLD', 4)
        # arm
        k.tube([(s * 1.1, -0.1, 1.2), (s * 1.3, -0.5, 1.05), (s * 1.2, -0.95, 0.95)], [0.22, 0.2, 0.2], 'DDDKKK', 8)
        k.prism([(s * 0.98, -0.98), (s * 1.46, -0.98), (s * 1.42, -0.52), (s * 1.06, -0.52)], 0.85, 1.25, 'M', 'K', bevel=0.06, edge='L')
        # fist
        k.box(s * 1.18, -1.2, 0.62, 0.42, 0.62, 1.2, 'D', 'K', bevel=0.09, edge='M')
        for i in range(4): k.box(s * 1.18 + (i - 1.5) * 0.155, -1.5, 0.13, 0.3, 0.66, 1.08, 'L', 'K', bevel=0.035, edge='W')
        k.box(s * 0.82, -1.3, 0.15, 0.34, 0.66, 1.0, 'L', 'K', bevel=0.035, edge='W', rot=(0, 0, -s * 24))
        # shoulder cannon
        k.box(s * 0.62, 0.1, 0.24, 0.6, 1.6, 1.92, 'K', 'K', bevel=0.05, edge='D')
        k.tube([(s * 0.62, -0.18, 1.78), (s * 0.62, -0.72, 1.78)], [0.085, 0.075], 'K', 8); k.tube([(s * 0.62, -0.68, 1.78), (s * 0.62, -0.84, 1.78)], [0.12, 0.12], 'W', 8)


run('boss_walker_colossus', build)
