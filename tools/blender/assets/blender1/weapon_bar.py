"""weapon_bar: light bar along the travel axis, centred: white hull, yellow core, light nodes."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    def shape(w, l): return [(-w, -l + w), (0, -l), (w, -l + w), (w, l - w), (0, l), (-w, l - w)]
    k.prism(shape(0.165, 3.0), -0.08, 0.05, 'W', 'L')
    k.prism(shape(0.095, 2.9), 0.05, 0.08, 'Y', 'O', cap=False)
    for y in (-2.4, -1.2, 0, 1.2, 2.4): k.prism([(-0.095, y), (0, y - 0.2), (0.095, y), (0, y + 0.2)], 0.08, 0.095, 'H', 'O', cap=False)


run('weapon_bar', build)
