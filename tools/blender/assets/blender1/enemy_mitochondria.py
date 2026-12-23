"""enemy_mitochondria: broad bean cut open: dark hull, pale matrix, cristae folding in from both walls, one yellow DNA dot. Tier 7 tank."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    bend = lambda p: Vector((p.x, p.y + 0.16 * p.x * p.x, p.z))
    k.revolve([(0.92, 0), (1, 0.4), (0.88, 0.85), (0.82, 0.72), (0, 0.72)], 'KDKL', 22, scale=(0.5, 0.33, 0.3), warp=bend)
    fold = [(-0.032, 0), (0.032, 0), (0.032, 0.3), (0, 0.345), (-0.032, 0.3)]
    for i, x in enumerate((-0.28, -0.17, -0.06, 0.05, 0.16)):
        up = i % 2; s = math.sqrt(1 - (x / 0.42) ** 2); y = 0.16 * x * x + (0.27 if up else -0.27) * s
        k.prism([(px * (1 if not up else -1), py * (0.85 * s) * (-1 if up else 1)) for px, py in fold], 0.2, 0.27, 'D', 'K', loc=(x, y, 0), cap=False)
    k.ico((0.29, 0.01, 0.23), 0.065, height_tones('O', 'Y', 'H'))


run('enemy_mitochondria', build)
