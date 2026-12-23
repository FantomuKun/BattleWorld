"""tile_c_space: star chart with orbit circles, dashed inner orbit and a cross-shaped star"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *  # noqa: E402,F401,F403


def build(body, shell):
    line = [(-.035, -.01), (.035, -.01)]
    for cx in (-2, 2):
        for cy in (-2, 2): body.sweep(ngon(16, 1.30, c=(cx, cy)), line, W, closed=True)
    for k in range(8):
        a = [math.radians(45 * k + d) for d in (11, 34)]
        body.sweep([(.82 * math.cos(t), .82 * math.sin(t)) for t in a], line, M)
    for k in range(4):
        m = xf(rot=(0, 0, 90 * k))
        body.poly([(.30, 0, -.01), (.05, .05, -.01), (0, 0, -.01), (.05, -.05, -.01)], W, m)
    for x, y in ((-2 + 1.30 * math.cos(math.radians(45)), -2 + 1.30 * math.sin(math.radians(45))), (2 - 1.30 * math.cos(math.radians(45)), 2 - 1.30 * math.sin(math.radians(45)))):
        body.poly(ngon(4, .11, z=0, c=(x, y)), L)
    body.clip_tile(); body.assert_seamless()


run('tile_c_space', build)
