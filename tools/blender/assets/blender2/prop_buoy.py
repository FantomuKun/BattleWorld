"""prop_buoy: toppled channel buoy: broad float drum, thin lattice mast with cross-shaped top mark, chain"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *  # noqa: E402,F401,F403


def build(body, shell):
    m = xf((-.36, .06, .24), (0, 82, 16))           # local Z runs along the lying axis
    def ring(r, z): return ngon(12, r, z=z, phase=15)
    body.loft([ring(.18, -.17), ring(.24, -.12), ring(.24, -.04), ring(.24, .04), ring(.24, .12), ring(.18, .17)], [D, M, D, M, D], top=M, bottom=D, m=m)
    a = xf((-.36, .06, 0), (0, 0, 16))
    for y0, y1 in ((-.15, -.03), (.15, .03)):
        body.sweep([(.15, y0, .20), (.78, y1, .10)], [(-.022, 0), (-.022, .04), (.022, .04), (.022, 0)], lambda i, s: (D, M, D)[s], m=a)
    for x, w in ((.32, .26), (.52, .16)): body.box((x, 0, .16 if x < .4 else .13), (.04, w, .05), D, M, m=a)
    for r in (45, -45): body.box((.90, 0, .06), (.34, .07, .07), D, M, m=a, rotz=r)
    path = [(-.62, -.14), (-.60, -.32), (-.44, -.44), (-.24, -.40), (-.05, -.46), (.12, -.38)]
    for i, (p, q) in enumerate(zip(path, path[1:])):
        c, ang = ((p[0] + q[0]) / 2, (p[1] + q[1]) / 2), math.degrees(math.atan2(q[1] - p[1], q[0] - p[0]))
        body.box((c[0], c[1], 0), (.18, .09 if i % 2 else .045, .05), D, M, rotz=ang)


run('prop_buoy', build, center=True)
