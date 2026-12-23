"""enemy_debris_field: long stream of wreckage: torn wing plate ahead, struts, panels and chunks trailing. Tier 18 fast."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    k.prism([(0, -0.62), (0.2, -0.36), (0.12, -0.3), (0.22, -0.12), (0.02, -0.04), (-0.04, -0.16), (-0.2, -0.1), (-0.14, -0.4)], 0.1, 0.18, 'W', 'D', rot=(0, 0, 0))
    k.prism([(0, -0.5), (0.1, -0.34), (0.05, -0.2), (-0.08, -0.22), (-0.07, -0.38)], 0.18, 0.22, 'D', 'K', cap=False)
    for x, y, l, t in ((-0.22, 0.06, 0.4, 28), (0.2, 0.12, 0.34, -20), (-0.04, 0.45, 0.36, 12)): k.box(x, y, 0.06, l, 0.1, 0.17, 'L', 'D', rot=(0, 0, t))
    for x, y, w, l, t in ((0.0, 0.14, 0.19, 0.24, 16), (-0.2, 0.36, 0.15, 0.18, -30), (0.2, 0.4, 0.14, 0.16, 35)):
        k.box(x, y, w, l, 0.08, 0.15, 'W', 'D', rot=(0, 0, t)); k.box(x, y, w * 0.72, l * 0.3, 0.15, 0.17, 'D', 'D', rot=(0, 0, t))
    for i, (x, y, r) in enumerate(((0.27, -0.16, 0.08), (-0.28, -0.22, 0.07), (0.08, 0.32, 0.09), (-0.1, 0.62, 0.06), (0.16, 0.6, 0.065))): rock(k, x, y, 0.12, r, i + 3, 'DMLW', 10)


run('enemy_debris_field', build)
