"""Outils communs des tests : serveur local sur dist/, navigateur Chromium (Playwright)."""
import asyncio, json, os, pathlib, socket, subprocess, time
HERE = pathlib.Path(__file__).resolve().parent
DIST = HERE.parent / 'dist'
FIX = HERE / 'fixtures'
OUT = HERE / 'sortie'; OUT.mkdir(exist_ok=True)
CHROME = os.environ.get('CHROME') or None   # None : le Chromium installé par Playwright
# Moteur du navigateur : chromium (Chrome, Edge) ou webkit (Safari, iPad)
NAV = os.environ.get('NAVIGATEUR', 'chromium')
CHROMIUM = NAV == 'chromium'
async def lancer(p):
    if CHROMIUM: return await (p.chromium.launch(executable_path=CHROME) if CHROME else p.chromium.launch())
    return await getattr(p, NAV).launch()
PORT = int(os.environ.get('PORT_TEST') or 8765)   # un port par test lancé en parallèle (run_tests.py)
URL = f'http://localhost:{PORT}/index.html'
LISTE="Léa\nNoah\nINÈS\nMARTIN Jules\nSacha MS\nRose-Marie\nTimothée MS\nZoé GS\nAdam GS\nLOUIS-ÉTIENNE GS\nMaëlys MS"
INIT = r"""
(()=>{
 const perm = () => sessionStorage.getItem('perm') || 'granted';
 const real = () => navigator.storage.getDirectory().then(r=>r.getDirectoryHandle('Partage-ecole',{create:true}));
 const fake = { kind:'directory', name:'Ma classe',
   queryPermission: async()=>perm(), requestPermission: async()=>{sessionStorage.setItem('perm','granted');return 'granted'},
   getDirectoryHandle: async(n,o)=>(await real()).getDirectoryHandle(n,o), getFileHandle: async(n,o)=>(await real()).getFileHandle(n,o),
   removeEntry: async(n,o)=>(await real()).removeEntry(n,o), isSameEntry: async()=>true };
 window.showDirectoryPicker = async()=>fake;
 window.print=()=>{window.__printed=(window.__printed||0)+1};
 const put = IDBObjectStore.prototype.put;
 IDBObjectStore.prototype.put = function(v,...a){ if(v && v.key==='disque' && v.handle) v = {...v, handle:'__FAKE__'}; return put.call(this,v,...a); };
 const desc = Object.getOwnPropertyDescriptor(IDBRequest.prototype,'result');
 Object.defineProperty(IDBRequest.prototype,'result',{get(){ const r = desc.get.call(this); if(r && r.key==='disque' && r.handle==='__FAKE__') return {...r, handle:fake}; return r; }});
})();"""
TREE = """async()=>{const root=await navigator.storage.getDirectory();let d;try{d=await root.getDirectoryHandle('Partage-ecole')}catch(e){return []}
const out=[];async function walk(h,p){for await (const [n,c] of h.entries()){if(c.kind==='directory')await walk(c,p+n+'/');else out.push(p+n)}}await walk(d,'');return out.sort()}"""
def server():
    p = subprocess.Popen(['python3', '-m', 'http.server', str(PORT)], cwd=DIST, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    for _ in range(100):   # attend que le serveur réponde
        if p.poll() is not None: raise RuntimeError(f'le serveur de test n’a pas démarré (port {PORT} occupé ?)')
        try: socket.create_connection(('localhost', PORT), 0.2).close(); return p
        except OSError: time.sleep(0.1)
    p.terminate(); raise RuntimeError('le serveur de test ne répond pas')
def check(cond, msg):
    """Vérification : arrête le test avec un message clair si la condition est fausse."""
    if not cond: raise AssertionError(msg)
    print('ok :', msg)
async def newpage(p, w=1440, h=950):
    b=await lancer(p)
    ctx=await b.new_context(viewport={'width':w,'height':h},locale='fr-FR',accept_downloads=True)
    await ctx.add_init_script(INIT)
    pg=await ctx.new_page(); errs=[]
    pg.on('pageerror',lambda e: (errs.append(str(e)), print('erreur de page :', str(e)[:300], flush=True)))
    pg.on('console',lambda m: print('console', m.type, ':', m.text[:300], flush=True) if m.type in ('error','warning') and 'Failed to load resource' not in m.text else None)
    pg.on('console',lambda m: errs.append(m.text) if m.type=='error' else None)
    pg.on('dialog',lambda d: asyncio.ensure_future(d.accept()))
    return b,pg,errs
