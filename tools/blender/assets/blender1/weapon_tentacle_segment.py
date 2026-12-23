"""weapon_tentacle_segment: chain link for the tentacle: yellow bead with white collar, overlaps the next link by its rear neck."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    k.revolve([(0.07, -0.2), (0.125, -0.13), (0.15, 0.0), (0.12, 0.13), (0.07, 0.2)], 'WYYO', 8, rot=(90, 0, 0), start=-90)


run('weapon_tentacle_segment', build)
