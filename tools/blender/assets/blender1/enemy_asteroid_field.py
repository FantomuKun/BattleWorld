"""enemy_asteroid_field: long comet-like chain of cratered boulders, the largest leading. Tier 19 fast."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    for i, (x, y, r) in enumerate(((0, -0.36, 0.26), (-0.22, -0.02, 0.14), (0.2, 0.03, 0.17), (-0.04, 0.24, 0.15), (0.2, 0.38, 0.1), (-0.2, 0.42, 0.11), (0.03, 0.58, 0.08))): rock(k, x, y, 0.22, r, i * 7 + 2, 'DMLW', 16 if i < 4 else 12, 0.7)
    for x, y, z, r in ((0.06, -0.34, 0.41, 0.07), (-0.09, -0.44, 0.38, 0.05), (0.2, 0.0, 0.34, 0.045), (-0.05, 0.25, 0.33, 0.04), (-0.23, -0.03, 0.32, 0.035)): k.prism(ngon(6, r), z - 0.05, z + 0.005, 'K', 'K', loc=(x, y, 0), cap=False)


run('enemy_asteroid_field', build)
