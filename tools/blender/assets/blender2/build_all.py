"""Builds every blender2 asset. Usage: python3 build_all.py [id ...]   (set BLENDER to override the binary)
Stops with a non-zero exit code at the first failing asset."""
import glob, os, subprocess, sys

here = os.path.dirname(os.path.abspath(__file__))
scripts = sorted(f for f in glob.glob(os.path.join(here, '*.py')) if os.path.basename(f) not in ('_shared.py', 'build_all.py'))
if sys.argv[1:]: scripts = [os.path.join(here, i + '.py') for i in sys.argv[1:]]
for s in scripts:
    r = subprocess.run([os.environ.get('BLENDER', 'blender'), '--background', '--python-exit-code', '1', '--python', s],
                       capture_output=True, text=True)
    ok = [l for l in r.stdout.splitlines() if l.startswith('OK ')]
    if r.returncode or not ok:
        print(r.stdout[-3000:], r.stderr[-3000:], f'FAILED {os.path.basename(s)} (exit {r.returncode})', sep='\n')
        sys.exit(r.returncode or 1)
    print(ok[-1], flush=True)
print(f'built {len(scripts)} assets')
