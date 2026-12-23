"""proj_basic: small shot: yellow disc-like ball with a white rim band."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    k.ball((0, 0, 0), 0.12, 'WY', 14, (4, 43, 90), scale=(1, 1, 0.5), cap=False)


run('proj_basic', build)
