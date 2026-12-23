"""enemy_mouse: round pale body, two big round ears, thin curled tail. Tier 10 swarm, land path."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    k.loft([(-0.29, 0, 0.08, 0.13), (-0.2, 0.09, 0.04, 0.2), (-0.09, 0.14, 0.03, 0.26), (0.05, 0.19, 0.02, 0.32), (0.18, 0.15, 0.03, 0.28), (0.25, 0.04, 0.08, 0.18)], 'WLDD')
    for s in (-1, 1): k.ball((s * 0.15, -0.08, 0.24), 0.11, 'KM', 9, (-10, 35, 90), scale=(1, 0.95, 0.4), cap=False)
    k.eyes(0.07, -0.19, 0.19, 0.035, 'K')
    k.ico((0, -0.3, 0.11), 0.034, 'K')
    k.tube(bezier([(0, 0.22, 0.1), (0.08, 0.33, 0.08), (0.2, 0.32, 0.06), (0.24, 0.22, 0.05)], 6), [0.03, 0.028, 0.025, 0.022, 0.02, 0.016, 0.01], 'K', 3, cap=False)


run('enemy_mouse', build)
