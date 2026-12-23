"""enemy_soldier: trooper from above: pale helmet, dark shoulders, backpack, long rifle pointing ahead. Tier 11 fast, land path."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    k.ball((0, 0.06, 0.24), 0.2, 'KDD', 12, (-20, 10, 50, 90), scale=(1.05, 0.62, 0.8))
    k.ball((0, 0.02, 0.36), 0.125, 'DLW', 12, (-20, 5, 45, 90), scale=(1, 1.12, 1))
    k.box(0, 0.22, 0.24, 0.15, 0.16, 0.38, 'M', 'K', bevel=0.03, edge='L')
    k.box(0.1, -0.2, 0.055, 0.5, 0.26, 0.33, 'K', 'K'); k.box(0.1, -0.02, 0.075, 0.16, 0.24, 0.34, 'D', 'K')
    k.tube([(0.19, 0.04, 0.27), (0.21, -0.06, 0.26), (0.11, -0.12, 0.29)], [0.055, 0.05, 0.045], 'D', 5)
    k.tube([(-0.19, 0.04, 0.27), (-0.15, -0.12, 0.26), (0.07, -0.25, 0.29)], [0.055, 0.05, 0.045], 'D', 5)
    k.box(-0.09, -0.13, 0.1, 0.17, 0, 0.08, 'K', 'K'); k.box(0.1, 0.27, 0.1, 0.17, 0, 0.08, 'K', 'K')


run('enemy_soldier', build)
