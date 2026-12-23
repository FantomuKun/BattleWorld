"""prop_membrane_fold: three soft serpentine folds lying side by side"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *  # noqa: E402,F401,F403


def build(body, shell):
    prof = [(-.17, 0), (-.12, .16), (0, .22), (.12, .16), (.17, 0)]
    for y, x0, x1, ph, h in ((-.42, -.55, .62, .4, .8), (0, -.75, .75, 1.2, 1), (.42, -.62, .50, 2.1, .85)):
        n = 9
        path = [(x0 + (x1 - x0) * i / n, y + .11 * math.sin(ph + 2.6 * TAU * i / n / 2)) for i in range(n + 1)]
        taper = [.25, .75] + [1] * (n - 3) + [.75, .25]
        body.sweep(path, prof, lambda i, s: M if s != 3 else D, width=taper, height=[t * h for t in taper], smooth=False)


run('prop_membrane_fold', build, center=True)
