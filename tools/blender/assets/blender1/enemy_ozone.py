"""enemy_ozone: O3: three equal heavy atoms bent at 117 degrees with pale halos, yellow core in the apex atom. Tier 5 tank."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    a = 58.5
    for p, c in (((0, -0.1, 0.15), 'KDY'), ((-0.32 * math.sin(rad(a)), 0.1, 0.12), 'KDW'), ((0.32 * math.sin(rad(a)), 0.1, 0.12), 'KDW')):
        k.ball(p, 0.17, c, 10, (-20, 12, 62, 90))
        k.ball((p[0], p[1], 0.03), 0.25, 'WW', 11, scale=(1, 1, 0.6), to='shell')


run('enemy_ozone', build)
