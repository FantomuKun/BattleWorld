"""enemy_ribosome: two subunits clamped on a thread: dark large dome, pale small cap. Tier 7 swarm."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    k.ball((0, 0.07, 0.07), 0.29, 'KDM', 16, (-20, 12, 52, 90), scale=(1, 0.72, 0.8))
    k.ball((0, -0.15, 0.06), 0.225, 'MLW', 14, (-20, 12, 50, 90), scale=(1, 0.62, 0.8))
    k.tube(bezier([(-0.33, -0.12, 0.1), (-0.2, -0.045, 0.2), (0, -0.05, 0.25), (0.2, -0.045, 0.2), (0.33, 0.02, 0.1)], 8), 0.03, 'K', 3)


run('enemy_ribosome', build)
