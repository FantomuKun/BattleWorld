"""enemy_oxygen: fat white O ring around a black core, two lone electron pairs outside. Tier 4 swarm."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    k.ring((0, 0, 0.1), 0.185, 0.075, 'WLMM', 18, 4)
    k.ball((0, 0, 0.08), 0.085, 'KD', 10)
    for a in (-25, 25, 155, 205): k.ico(polar(0.275, a, 0.09), 0.045, 'K')


run('enemy_oxygen', build)
