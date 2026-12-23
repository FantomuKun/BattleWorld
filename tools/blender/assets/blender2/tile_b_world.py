"""tile_b_world: diagonal contour lines, reads as dunes on land and as swell on water"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *  # noqa: E402,F401,F403


def line(y0, amp, n=8):
    """Runs from the left border to the right one and climbs exactly one period (4 m)."""
    return [(-2 + 4 * i / n, y0 + 4 * i / n - amp * math.sin(TAU * i / n) - .12 * math.sin(2 * TAU * i / n)) for i in range(n + 1)]


def build(body, shell):
    for y0, amp, w, col in ((-2.75, .72, .045, L), (-1.95, .46, .035, D), (-.55, .60, .045, L)):
        for dy in (-4, 0, 4):
            body.sweep([(x, y + dy) for x, y in line(y0, amp)], [(-w, -.01), (w, -.01)], col, end_dir=(1, 0))
    body.clip_tile(); body.assert_seamless()


run('tile_b_world', build)
