"""enemy_war_moon: cratered pale moon clamped by three armour jaws with gun spikes, yellow furnace on top. Tier 20 tank."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    c = (0, 0, 0.3)
    k.ball(c, 0.4, 'DMLL', 14, (-12, 12, 34, 62, 90), cap=False)
    for lon, lat, r in ((-32, 48, 0.085), (92, 42, 0.1), (212, 50, 0.07), (62, 66, 0.05)): blot(k, c, 0.4, lon, lat, ngon(5, r), 'D', 0.012)
    for a in (-90, 30, 150):
        d = polar(1, a); q = Vector((-d.y, d.x, 0))
        k.prism([(p.x, p.y) for p in (d * 0.27 + q * 0.07, d * 0.38 + q * 0.15, d * 0.5 + q * 0.09, d * 0.5 - q * 0.09, d * 0.38 - q * 0.15, d * 0.27 - q * 0.07)], 0.2, 0.62, 'W', 'D', cap=False)
        k.cone(d * 0.47 + Vector((0, 0, 0.45)), d * 0.66 + Vector((0, 0, 0.42)), 0.07, 0, 'LWLD', 4)
    k.prism(ngon(6, 0.13, 0), 0.62, 0.74, 'K', 'K', cap=False); k.prism(ngon(6, 0.085, 0), 0.74, 0.78, 'Y', 'O', cap=False)


run('enemy_war_moon', build)
