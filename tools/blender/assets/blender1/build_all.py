"""Rebuild all blender1 assets, one Blender process each. Stops with exit code 1 on the first failure.
Usage: python3 tools/blender/assets/blender1/build_all.py [id ...] [-j N] [-k]   (-k keeps going; also runs inside Blender with --python)"""
import glob, os, subprocess, sys, time
from concurrent.futures import ThreadPoolExecutor
HERE = os.path.dirname(os.path.abspath(__file__))


def build(path):
    p = subprocess.run(['blender', '--background', '--python-exit-code', '1', '--python', path], capture_output=True, text=True)
    lines = [l for l in p.stdout.splitlines() if l.startswith('BUILT ')]
    return path, p.returncode == 0 and bool(lines), lines[0] if lines else (p.stdout + p.stderr)[-3000:]


def main():
    args = sys.argv[1:] if 'blender' not in os.path.basename(sys.argv[0]) else sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    jobs = os.cpu_count() or 2
    if '-j' in args: i = args.index('-j'); jobs = int(args[i + 1]); del args[i:i + 2]
    keep = '-k' in args; args = [a for a in args if a != '-k']; bad = []
    files = [os.path.join(HERE, a + '.py') for a in args] or sorted(
        f for f in glob.glob(os.path.join(HERE, '*.py')) if os.path.basename(f).split('_')[0] in ('player', 'enemy', 'boss', 'proj', 'weapon'))
    t = time.time(); pool = ThreadPoolExecutor(jobs)
    for path, ok, msg in pool.map(build, files):
        print(msg, flush=True)
        if not ok:
            print(f'FAILED {os.path.basename(path)}', flush=True); bad.append(path)
            if keep: continue
            pool.shutdown(cancel_futures=True); sys.exit(1)
    if bad: sys.exit(1)
    print(f'OK built {len(files)} assets in {time.time() - t:.0f}s')


if __name__ == '__main__': main()
