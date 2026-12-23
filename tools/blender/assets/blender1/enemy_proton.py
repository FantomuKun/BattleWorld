"""enemy_proton: dark ball with a raised white plus sign. Tier 2 swarm."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _shared import *


def build(k):
    k.ball((0, 0, 0.1), 0.3, 'KDD', 18, (-20, 14, 50, 90))
    k.plus((0, 0, 0.1), 0.3, 0.62, 0.2)


run('enemy_proton', build)
