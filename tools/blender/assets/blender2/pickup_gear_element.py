"""pickup_gear_element: white hexagon frame filled by one large yellow gem"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *  # noqa: E402,F401,F403


def build(body, shell):
    r = .30
    body.loft([ngon(6, r, z=0), ngon(6, r, z=.12), ngon(6, r * .92, z=.15), ngon(6, r * .80, z=.15), ngon(6, r * .78, z=.08)],
              [M, L, W, K], top=K, bottom=K)
    body.loft([ngon(6, r * .70, z=.08), ngon(6, r * .64, z=.14), ngon(6, r * .34, z=.20)],
              [YD, [Y, Y, Y, YD, YD, Y]], top=YL)


run('pickup_gear_element', build)
