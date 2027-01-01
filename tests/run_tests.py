"""Lance tous les tests (t_*.py), plusieurs à la fois. Code de sortie 1 si l'un échoue : la publication est alors bloquée.

PARALLELE=4 (par défaut) : nombre de tests lancés ensemble ; PARALLELE=1 pour les lancer l'un après l'autre.
Chaque test a son propre port (PORT_TEST), donc son propre serveur, et son propre navigateur."""
import concurrent.futures, os, pathlib, queue, subprocess, sys, time
HERE = pathlib.Path(__file__).resolve().parent
tests = sorted(HERE.glob('t_*.py')) if len(sys.argv) < 2 else [HERE / a for a in sys.argv[1:]]
# les plus longs d'abord, pour que tout finisse à peu près en même temps (les autres suivent, dans l'ordre)
LONGS = ['t_corbeille.py', 't_nouvelle_annee.py', 't_onedrive_direct.py', 't_sauvegarde_auto.py', 't_emploi_du_temps.py', 't_calendrier.py', 't_sous_domaines.py', 't_fenetres.py', 't_plan.py']
tests.sort(key=lambda t: (LONGS.index(t.name) if t.name in LONGS else len(LONGS), t.name))
N = max(1, min(int(os.environ.get('PARALLELE') or 4), len(tests)))
ports = queue.Queue()
for i in range(N): ports.put(8765 + i)

def lancer(t):
    port = ports.get(); t0 = time.time()
    try:
        r = subprocess.run([sys.executable, str(t)], cwd=HERE, capture_output=True, text=True, timeout=600, env={**os.environ, 'PORT_TEST': str(port)})
        code, sortie = r.returncode, r.stdout + r.stderr
    except subprocess.TimeoutExpired as e:
        sortie = ''.join(x.decode() if isinstance(x, bytes) else x or '' for x in (e.stdout, e.stderr)) + '\nArrêté : plus de 10 minutes.'; code = 1
    finally: ports.put(port)
    return t, code, sortie, time.time() - t0

debut = time.time(); echecs = []
with concurrent.futures.ThreadPoolExecutor(N) as ex:
    for f in concurrent.futures.as_completed([ex.submit(lancer, t) for t in tests]):
        t, code, sortie, duree = f.result()
        lignes = [l for l in sortie.splitlines() if not l.startswith('[agent-proxy]')]
        print(f'\n=== {t.name} ===\n' + '\n'.join(lignes[-60:]))
        print(f'--> {"réussi" if code == 0 else "ÉCHEC"} en {duree:.0f} s', flush=True)
        if code: echecs.append(t.name)
print(f'\nRésultat ({len(tests)} tests, {N} à la fois, {time.time() - debut:.0f} s) :', 'tous les tests sont réussis' if not echecs else 'échecs : ' + ', '.join(sorted(echecs)))
sys.exit(1 if echecs else 0)
