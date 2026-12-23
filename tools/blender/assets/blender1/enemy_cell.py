"""enemy_cell: large soft cell: black membrane line, translucent plasma, dark nucleus with yellow nucleolus, organelles. Tier 8 tank."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    f = lambda a: 1 + 0.07 * math.sin(3 * a + 0.6) + 0.05 * math.sin(2 * a + 2)
    def blob(p):
        s = f(math.atan2(p.y, p.x)); return Vector((p.x * s, p.y * s * 0.9, p.z))
    n = 20
    k.tube([(0.46 * f(t) * math.cos(t), 0.46 * 0.9 * f(t) * math.sin(t), 0.07) for t in (math.tau * i / n for i in range(n))], 0.045, 'KDK', 3, closed=True)
    k.ball((0, 0, 0.05), 0.45, 'WW', 20, (-10, 40, 90), warp=blob, scale=(1, 1, 0.5), to='shell')
    k.ball((0.07, 0.04, 0.16), 0.175, 'KDY', 10, (-20, 20, 66, 90))
    for x, y in ((-0.23, 0.13), (-0.2, -0.17), (0.17, -0.23)): k.ball((x, y, 0.2), 0.055, 'K', 5, (0, 90), cap=False)


run('enemy_cell', build)
