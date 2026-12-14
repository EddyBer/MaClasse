"""Lance tous les tests (t_*.py). Code de sortie 1 si l'un échoue : la publication est alors bloquée."""
import pathlib, subprocess, sys, time
HERE = pathlib.Path(__file__).resolve().parent
tests = sorted(HERE.glob('t_*.py')) if len(sys.argv) < 2 else [HERE / a for a in sys.argv[1:]]
echecs = []
for t in tests:
    t0 = time.time(); print(f'\n=== {t.name} ===', flush=True)
    r = subprocess.run([sys.executable, str(t)], cwd=HERE, capture_output=True, text=True, timeout=600)
    lignes = [l for l in (r.stdout + r.stderr).splitlines() if not l.startswith('[agent-proxy]')]
    print('\n'.join(lignes[-40:]))
    ok = r.returncode == 0
    print(f'--> {"réussi" if ok else "ÉCHEC"} en {time.time() - t0:.0f} s', flush=True)
    if not ok: echecs.append(t.name)
print('\nRésultat :', 'tous les tests sont réussis' if not echecs else 'échecs : ' + ', '.join(echecs))
sys.exit(1 if echecs else 0)
