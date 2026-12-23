"""prop_wreck_panel: torn hull plate with frame ribs, plate seams and a ripped corner"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *  # noqa: E402,F401,F403


def build(body, shell):
    edge = [(-.72, -.30), (-.46, -.38), (-.10, -.34), (.10, -.42), (.34, -.34), (.40, -.14), (.56, -.10), (.60, .06), (.74, .16), (.66, .40), (.30, .36), (.10, .42), (-.20, .36), (-.62, .42), (-.70, .08)]
    m = xf((0, 0, .06), (3, -7, 8))
    top = [(x, y, .05) for x, y in edge]
    body.loft([[(x, y, 0) for x, y in edge], top], [D], top=M, m=m)
    for x, y0, y1 in ((-.40, -.36, .38), (.02, -.37, .38), (.42, -.10, .37)):                      # ribs
        body.box((x, (y0 + y1) / 2, .05), (.06, y1 - y0, .05), D, M, m=m)
    for x0, x1, y in ((-.70, -.43, .10), (-.37, -.01, -.06), (.05, .39, .12), (.45, .70, .20)):    # seams
        body.poly([(x0, y - .012, .056), (x1, y - .012, .056), (x1, y + .012, .056), (x0, y + .012, .056)], D, m)
    for k, (x, y) in enumerate(((.44, -.24), (.52, -.34), (.68, -.12))):                           # loose shreds
        body.box((x, y, 0), (.13 - .03 * k, .07, .03), D, M, rotz=35 * k + 20)


run('prop_wreck_panel', build, center=True)
