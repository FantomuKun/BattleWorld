"""boss_aircraft_carrier: huge flight deck with angled runway, white markings, island tower, parked jets, black ram bow. Boss tier 14, sea path."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    D = [(-0.1, -1.72), (0.34, -1.6), (0.62, -1.3), (0.66, -0.5), (0.86, -0.3), (0.86, 0.72), (0.66, 0.95), (0.62, 1.6), (0.5, 1.7), (-0.52, 1.7), (-0.62, 1.55), (-0.66, 1.2), (-0.98, 0.95), (-0.98, -0.42), (-0.66, -0.85), (-0.56, -1.4)]
    k.loft([(-1.74, 0.03, 0.12, 0.4), (-1.35, 0.3, 0.05, 0.6), (-0.6, 0.5, 0.0, 0.62), (0.9, 0.52, 0.0, 0.62), (1.55, 0.4, 0.05, 0.6)], 'DKKK', 8, smooth=False)
    k.prism(D, 0.6, 0.76, 'D', 'K', bevel=0.05, bz=0.02, edge='W')
    k.prism([(-0.28, -1.68), (0, -1.76), (0.28, -1.68), (0.42, -1.5), (-0.38, -1.5)][::-1], 0.56, 0.78, 'W', 'L', cap=False)
    def paint(pts, c='W', h=0.0): k.prism(pts, 0.75, 0.772 + h, c, c, cap=False)
    # angled landing strip with dashes
    a = Vector((0.3, 1.6)); b = Vector((-0.72, -0.72)); d = (b - a).normalized(); q = Vector((-d.y, d.x))
    strip = lambda t0, t1, o0, o1: [tuple(a + d * t + q * o) for t, o in ((t0, o0), (t1, o0), (t1, o1), (t0, o1))]
    L = (b - a).length
    paint(strip(0.02, L, -0.25, 0.25), 'K'); paint(strip(0.02, L, -0.29, -0.24), 'W', 0.006); paint(strip(0.02, L, 0.24, 0.29), 'W', 0.006)
    for i in range(6): paint(strip(0.18 + i * 0.4, 0.4 + i * 0.4, -0.025, 0.025), 'W', 0.012)
    for i in range(4): paint(strip(0.1, 0.24, -0.19 + i * 0.105, -0.13 + i * 0.105), 'W', 0.014)
    # bow catapults
    for x in (0.12, 0.4): paint([(x - 0.02, -1.42), (x + 0.02, -1.42), (x + 0.02, -0.45), (x - 0.02, -0.45)], 'L', 0.004)
    # lifts
    for x, y in ((0.7, 0.38), (0.7, -0.12)): k.box(x, y, 0.27, 0.34, 0.74, 0.782, 'M', 'K', bevel=0.02, edge='L')
    # island
    k.at(0.62, 0.72)
    k.prism([(-0.13, -0.3), (0.12, -0.3), (0.17, -0.15), (0.17, 0.3), (-0.15, 0.3)], 0.76, 1.12, 'L', 'K', bevel=0.05, edge='W')
    k.prism([(-0.09, -0.24), (0.08, -0.24), (0.12, -0.12), (0.12, 0.02), (-0.1, 0.02)], 1.12, 1.32, 'D', 'K', bevel=0.03, edge='M')
    k.box(0, -0.25, 0.2, 0.05, 1.18, 1.28, 'W', 'W')
    k.cone((0.02, 0.14, 1.1), (0.02, 0.14, 1.55), 0.07, 0.03, 'K', 8, cap=False)
    k.box(0.02, 0.14, 0.4, 0.07, 1.44, 1.52, 'W', 'K', rot=(0, 0, 35)); k.revolve([(0.02, 1.1), (0.11, 1.2), (0.03, 1.16), (0, 1.16)], 'KWD', 12, loc=(-0.05, 0.22, 0), cap=False)
    # flank guns
    for x, y, t in ((-0.98, -0.3, -60), (-0.95, 1.0, -120), (0.8, -0.62, 60), (0.6, 1.5, 120)):
        k.at(x, y, turn=t); k.prism(ngon(8, 0.12), 0.5, 0.86, 'M', 'K', bevel=0.03, edge='L'); [k.box(o, -0.2, 0.045, 0.26, 0.76, 0.82, 'K', 'K') for o in (-0.045, 0.045)]
    # parked and launching jets
    for x, y, t, s in ((0.12, -0.75, 0, 0.5), (0.41, -1.12, 0, 0.5), (0.4, -0.45, 0, 0.42), (-0.28, -1.15, 0, 0.42), (-0.7, 0.42, 24, 0.44), (-0.42, 0.92, 24, 0.44)):
        k.at(x, y, s, t, z=0.74); mini_jet(k, 'W', 'L', 'K')


run('boss_aircraft_carrier', build)
