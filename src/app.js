(() => {
'use strict';

/* =====================================================================
   Utilitaires
   ===================================================================== */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
const pad = (n) => String(n).padStart(2, '0');
const toISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseISO = (s) => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1); };
const isISO = (s) => /^\d{4}-\d{2}-\d{2}$/.test(String(s || ''));
const todayISO = () => toISO(new Date());
const addDays = (iso, n) => { const d = parseISO(iso); d.setDate(d.getDate() + n); return toISO(d); };
const mondayOf = (iso) => { const d = parseISO(iso); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return toISO(d); };
const premier = (s) => s.replace(/(^|\s)1 (?=\p{L})/u, '$11er ');
const fmtLong = (iso) => isISO(iso) ? premier(cap(parseISO(iso).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))) : 'Date à préciser';
const fmtDay = (iso) => isISO(iso) ? premier(cap(parseISO(iso).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }))) : 'Date à préciser';
const fmtShort = (iso) => isISO(iso) ? premier(cap(parseISO(iso).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' }))) : '—';
const fmtDM = (iso) => premier(parseISO(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }));
const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const nl2br = (s) => esc(s).replace(/\n/g, '<br>');
const plural = (n, one, many) => `${n} ${n > 1 ? many : one}`;
const ilya = (ts) => {
  const d = Math.floor((Date.now() - ts) / 864e5);
  return d <= 0 ? 'aujourd’hui' : d === 1 ? 'hier' : `il y a ${d} jours`;
};
const FIELD_SIZING = !!(window.CSS && CSS.supports && CSS.supports('field-sizing', 'content'));
function autogrow(t) {
  if (FIELD_SIZING || !t || t.tagName !== 'TEXTAREA') return;
  t.style.height = 'auto';
  t.style.height = (t.scrollHeight + 2) + 'px';
}
const autogrowAll = (root) => { if (!FIELD_SIZING) $$('textarea', root).forEach(autogrow); };

const svg = (p) => `<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const I = {
  up: svg('<path d="M8 13V3M4 7l4-4 4 4"/>'),
  down: svg('<path d="M8 3v10M4 9l4 4 4-4"/>'),
  copy: svg('<rect x="5.5" y="5.5" width="8" height="8" rx="1.5"/><path d="M10.5 3.5V3a1.5 1.5 0 0 0-1.5-1.5H3A1.5 1.5 0 0 0 1.5 3v6A1.5 1.5 0 0 0 3 10.5h.5"/>'),
  trash: svg('<path d="M2.5 4h11M6 4V2.5h4V4M4 4l.7 9.5h6.6L12 4"/>'),
  x: svg('<path d="M4 4l8 8M12 4l-8 8"/>'),
  plus: svg('<path d="M8 3v10M3 8h10"/>'),
  star: '<svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true"><path fill="currentColor" d="M8 1.3l2 4.2 4.6.6-3.4 3.2.9 4.6L8 11.7l-4.1 2.2.9-4.6L1.4 6.1 6 5.5z"/></svg>',
};

/* =====================================================================
   Réglages par défaut
   ===================================================================== */
function anneeScolaire() {
  const d = new Date(); const y = d.getFullYear();
  return d.getMonth() >= 7 ? `${y}-${y + 1}` : `${y - 1}-${y}`;
}
const DEFAULT_SETTINGS = () => ({
  key: 'settings',
  classe: 'Classe PS-MS-GS',
  ecole: '',
  annee: anneeScolaire(),
  enseignant: '',
  niveaux: [
    { code: 'TPS', nom: 'Toute petite section', couleur: '#D9C6F0', actif: false },
    { code: 'PS', nom: 'Petite section', couleur: '#F5BCAE', actif: true },
    { code: 'MS', nom: 'Moyenne section', couleur: '#B7DFC6', actif: true },
    { code: 'GS', nom: 'Grande section', couleur: '#BBCFF4', actif: true },
  ],
  jours: [1, 2, 4, 5],
  zone: 'B',
  alsaceMoselle: false,
  domaines: [
    'Langage oral et écrit',
    'Activités physiques',
    'Activités artistiques',
    'Premiers outils mathématiques',
    'Se repérer dans le temps et l’espace',
    'Monde du vivant, de la matière et des objets',
    'Vie affective et relationnelle (EVAR)',
    'Apprendre et vivre ensemble',
  ],
  sousDomaines: {},
  types: ['Atelier dirigé', 'Atelier semi-dirigé', 'Atelier autonome', 'Jeu', 'Manipulation libre', 'Évaluation', 'Collectif'],
  periodes: ['P1', 'P2', 'P3', 'P4', 'P5'],
  liens: [
    { titre: 'Programme de l’école maternelle (Éduscol, version consolidée 2026)', url: 'https://eduscol.education.gouv.fr/sites/default/files/document/programme-cycle-1-consolide-127565.pdf' },
    { titre: 'Enseigner au cycle 1 (Éduscol)', url: 'https://eduscol.education.gouv.fr/4341/enseigner-au-cycle-1' },
    { titre: 'La Digitale : outils libres et gratuits', url: 'https://ladigitale.dev/' },
    { titre: 'ARASAAC : pictogrammes libres', url: 'https://arasaac.org/' },
    { titre: 'Clic images 2.0 : illustrations libres', url: 'https://primabord.eduscol.education.fr/clic-images-2-0' },
    { titre: 'Portail apps.education.fr', url: 'https://portail.apps.education.fr/' },
  ],
  derniereSauvegarde: null,
  theme: 'auto',
  annees: [],
});
function anneesDepuis(nom) {
  const m = String(nom || '').match(/(\d{4})\s*[-–\/]\s*(\d{4})/);
  const y = m ? +m[1] : +anneeScolaire().slice(0, 4);
  return [{ id: uid(), nom: `${y}-${y + 1}`, debut: `${y}-09-01`, fin: `${y + 1}-07-04` }];
}
const OLD_LEVEL_COLORS = { TPS: '#9B59B6', PS: '#E0533F', MS: '#24935F', GS: '#3461D1' };

/* =====================================================================
   Stockage local (IndexedDB)
   ===================================================================== */
const DB = {
  db: null,
  open() {
    return new Promise((res, rej) => {
      if (!('indexedDB' in window)) { rej(new Error('IndexedDB indisponible')); return; }
      const r = indexedDB.open('classe-maternelle', 9);
      r.onupgradeneeded = () => {
        const d = r.result;
        for (const s of ['ateliers', 'journaux', 'rotations', 'files', 'plannings', 'dossiers', 'documents', 'sequences', 'planches', 'programmations', 'progressions', 'plans', 'materiels', 'corbeille']) if (!d.objectStoreNames.contains(s)) d.createObjectStore(s, { keyPath: 'id' });
        if (!d.objectStoreNames.contains('meta')) d.createObjectStore('meta', { keyPath: 'key' });
      };
      r.onsuccess = () => {
        this.db = r.result;
        /* une version plus récente s'ouvre dans un autre onglet : lui laisser la base, puis se recharger */
        this.db.onversionchange = async () => { try { await flushSaves(); } catch (e) { /* */ } this.db.close(); location.reload(); };
        res();
      };
      r.onerror = () => rej(r.error);
      r.onblocked = () => { main.innerHTML = '<h1>Mise à jour en attente</h1><p style="margin-top:12px;max-width:60ch">Ma classe est ouverte dans un autre onglet avec une version plus ancienne. Fermez les autres onglets : l’application s’ouvrira toute seule.</p>'; };
    });
  },
  req(store, mode, fn) {
    return new Promise((res, rej) => {
      const tx = this.db.transaction(store, mode);
      const q = fn(tx.objectStore(store));
      tx.oncomplete = () => res(q ? q.result : undefined);
      tx.onerror = () => rej(tx.error);
      tx.onabort = () => rej(tx.error);
    });
  },
  /* Les fichiers joints sont rangés en ArrayBuffer : Safari refuse les Blob dans la base en navigation
     privée (et certaines versions d'iPad) ; ils redeviennent des Blob à la lecture. */
  fromStore(store, r) { if (store === 'files' && r && r.buf && !r.blob) r.blob = new Blob([r.buf], { type: r.type || '' }); return r; },
  async all(store) { const l = await this.req(store, 'readonly', (s) => s.getAll()); return store === 'files' ? l.map((r) => this.fromStore(store, r)) : l; },
  async get(store, id) { return this.fromStore(store, await this.req(store, 'readonly', (s) => s.get(id))); },
  async put(store, obj) {
    if (store === 'files' && obj && obj.blob instanceof Blob) {
      const { blob, ...rest } = obj;
      obj = { ...rest, type: obj.type || blob.type || '', buf: await blob.arrayBuffer() };
    }
    return this.req(store, 'readwrite', (s) => s.put(obj));
  },
  del(store, id) { return this.req(store, 'readwrite', (s) => s.delete(id)); },
  clear(store) { return this.req(store, 'readwrite', (s) => s.clear()); },
};

/* =====================================================================
   État de l'application
   ===================================================================== */
const S = {
  settings: null, ateliers: [], journaux: [], rotations: [], plannings: [], dossiers: [], documents: [], sequences: [], planches: [], programmations: [], progressions: [], plans: [], materiels: [], corbeille: [], eleves: [], etq: null,
  ui: { af: null, jq: '', rq: '' },
  ctx: {},
  onDlgClose: null,
};
const main = $('#main');
const dlg = $('#dlg');
const dlg2 = $('#dlg2');
/* place le curseur dans un champ de recherche, sauf sur écran tactile : le clavier de l'iPad cacherait la moitié de la fenêtre */
const focusSearch = (el, toEnd) => { if (!el || !matchMedia('(hover: hover) and (pointer: fine)').matches) return; el.focus(); if (toEnd) el.setSelectionRange(el.value.length, el.value.length); };

const activeLevels = () => S.settings.niveaux.filter((n) => n.actif);
const levelOf = (code) => S.settings.niveaux.find((n) => n.code === code);
const levelColor = (code) => (levelOf(code) || {}).couleur || '#CBD2DC';
const gm = (code, cls = '') => {
  const l = levelOf(code);
  return `<span class="gm ${cls}" style="--c:${esc(levelColor(code))}" title="${esc(l ? l.nom : code)}">${esc(code)}</span>`;
};
const findAtelier = (id) => S.ateliers.find((a) => a.id === id);
const isTodo = (a) => !a.domaine || !(a.niveaux && a.niveaux.length);

/* Enregistrement différé : évite d'écrire à chaque frappe */
const pending = new Map();
function setStatus(txt) { const el = $('#save-status'); if (el) el.textContent = txt; }
function saveSoon(store, obj, delay = 450) {
  const k = store + ':' + obj.id;
  if (pending.has(k)) clearTimeout(pending.get(k).t);
  setStatus('Enregistrement…');
  const t = setTimeout(async () => {
    pending.delete(k);
    obj.updatedAt = Date.now();
    try { await DB.put(store, obj); setStatus('Enregistré'); if (['ateliers', 'journaux', 'documents'].includes(store)) diskSyncSoon(); }
    catch (e) { console.error(e); setStatus('Échec de l’enregistrement'); toast('Impossible d’enregistrer. L’espace de stockage du navigateur est peut-être plein.'); }
  }, delay);
  pending.set(k, { t, store, obj });
}
async function flushSaves() {
  const jobs = [...pending.values()];
  pending.clear();
  for (const j of jobs) { clearTimeout(j.t); j.obj.updatedAt = Date.now(); try { await DB.put(j.store, j.obj); } catch (e) { console.error(e); } }
}
async function saveNow(store, obj) { obj.updatedAt = Date.now(); await DB.put(store, obj); }
let settingsTimer = null;
function saveSettings(now) {
  for (const k in feriesCache) delete feriesCache[k];
  clearTimeout(settingsTimer);
  S.settings.modifie = Date.now();
  const go = () => DB.put('meta', S.settings).catch(console.error);
  if (now) return go();
  settingsTimer = setTimeout(go, 400);
}

/* =====================================================================
   Messages
   ===================================================================== */
function toast(msg, sticky) {
  const t = $('#toast');
  t.textContent = msg;
  try { if (t.matches(':popover-open')) t.hidePopover(); t.showPopover(); } catch (e) { /* navigateur ancien */ }
  requestAnimationFrame(() => t.classList.add('on'));
  clearTimeout(toast.tm);
  if (!sticky) toast.tm = setTimeout(() => {
    t.classList.remove('on');
    setTimeout(() => { try { t.hidePopover(); } catch (e) { /* rien */ } }, 250);
  }, 4200);
}

/* =====================================================================
   Fichiers : type, nom, ouverture, téléchargement
   ===================================================================== */
const KIND_LABEL = { pdf: 'PDF', docx: 'Word', doc: 'Word 97', odt: 'ODT', image: 'Image', audio: 'Audio', video: 'Vidéo', autre: 'Fichier' };
const ACCEPT = '.pdf,.docx,.doc,.odt,.png,.jpg,.jpeg,.gif,.webp';
function kindOf(name, type) {
  const ext = (String(name).split('.').pop() || '').toLowerCase();
  type = type || '';
  if (ext === 'pdf' || type === 'application/pdf') return 'pdf';
  if (ext === 'docx') return 'docx';
  if (ext === 'doc') return 'doc';
  if (ext === 'odt') return 'odt';
  if (['png', 'jpg', 'jpeg', 'gif', 'webp'].includes(ext) || type.startsWith('image/')) return 'image';
  if (['mp3', 'wav', 'm4a', 'ogg', 'aac', 'flac'].includes(ext) || type.startsWith('audio/')) return 'audio';
  if (['mp4', 'webm', 'mov', 'm4v'].includes(ext) || type.startsWith('video/')) return 'video';
  return 'autre';
}
const MIME = { pdf: 'application/pdf', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', doc: 'application/msword', odt: 'application/vnd.oasis.opendocument.text' };
function titleFromName(name) {
  const base = String(name).replace(/\.[^.]+$/, '').replace(/[_\-–]+/g, ' ');
  const codes = S.settings.niveaux.map((n) => n.code).join('|');
  const t = base.replace(new RegExp(`(^|\\s)(${codes})(?=\\s|$)`, 'gi'), ' ').replace(/\s+/g, ' ').trim();
  return cap(t) || cap(base.replace(/\s+/g, ' ').trim()) || 'Sans titre';
}
function guessLevels(name) {
  const up = ' ' + String(name).toUpperCase().replace(/[^A-Z0-9]+/g, ' ') + ' ';
  const n = norm(name);
  const out = [];
  for (const l of S.settings.niveaux) {
    if (up.includes(' ' + l.code + ' ')) out.push(l.code);
  }
  if (n.includes('petite section') && !out.includes('PS')) out.push('PS');
  if (n.includes('moyenne section') && !out.includes('MS')) out.push('MS');
  if (n.includes('grande section') && !out.includes('GS')) out.push('GS');
  return out.filter((c) => levelOf(c));
}
const DOMAIN_KEYS = [
  ['phono', 'syllab', 'lettre', 'alphabet', 'prenom', 'graphisme', 'graphique', 'ecriture', 'ecrire', 'lecture', 'album', 'vocabulaire', 'langage', 'comptine', 'rime', 'sons', 'oral', 'conte', 'dictee', 'encodage'],
  ['motricite', 'eps', 'parcours', 'course', 'equilibre', 'lancer', 'sauter', 'ballon', 'danse', 'cirque', 'gymnastique'],
  ['peinture', 'arts', 'plastique', 'dessin', 'musique', 'chant', 'collage', 'modelage', 'sculpture', 'artiste', 'coloriage', 'instrument'],
  ['math', 'maths', 'nombre', 'nombres', 'numeration', 'compter', 'denombrer', 'quantite', 'quantites', 'forme', 'formes', 'solide', 'algorithme', 'motif', 'motifs', 'tri', 'trier', 'classement', 'grandeur', 'longueur', 'masse', 'puzzle', 'tangram', 'calcul', 'domino', 'des'],
  ['temps', 'espace', 'calendrier', 'semaine', 'plan', 'reperage', 'labyrinthe', 'quadrillage', 'chronologie', 'orientation', 'gauche', 'droite'],
  ['vivant', 'plante', 'plantes', 'animal', 'animaux', 'graine', 'graines', 'science', 'sciences', 'eau', 'aimant', 'aimants', 'matiere', 'objets', 'insecte', 'insectes', 'corps', 'sens', 'saison', 'saisons', 'flotte', 'coule', 'germination'],
];
function guessDomaine(name) {
  const tokens = norm(name).split(/[^a-z0-9]+/).filter(Boolean);
  for (let i = 0; i < DOMAIN_KEYS.length; i++) {
    const hit = tokens.some((t) => DOMAIN_KEYS[i].some((k) => (k.length >= 5 ? t.startsWith(k) : t === k)));
    if (hit && S.settings.domaines[i]) return S.settings.domaines[i];
  }
  return '';
}
function guessDate(name) {
  const s = String(name);
  let m = s.match(/(20\d{2})[-_. ](\d{1,2})[-_. ](\d{1,2})/);
  if (m) return `${m[1]}-${pad(+m[2])}-${pad(+m[3])}`;
  m = s.match(/(\d{1,2})[-_. ](\d{1,2})[-_. ](20\d{2}|\d{2})(?!\d)/);
  if (m) { const y = m[3].length === 2 ? '20' + m[3] : m[3]; if (+m[2] >= 1 && +m[2] <= 12 && +m[1] >= 1 && +m[1] <= 31) return `${y}-${pad(+m[2])}-${pad(+m[1])}`; }
  return null;
}
function download(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
async function storeFile(file) {
  const kind = kindOf(file.name, file.type);
  const id = uid();
  const type = file.type || MIME[kind] || '';
  await DB.put('files', { id, name: file.name, type, blob: new Blob([file], { type }) });
  return { id, kind };
}
async function openStoredFile(fileId, name, kind) {
  const f = await DB.get('files', fileId);
  if (!f) { toast('Fichier introuvable.'); return; }
  if (['pdf', 'image', 'audio', 'video'].includes(kind)) {
    const blob = f.blob.type ? f.blob : new Blob([f.blob], { type: MIME[kind] || '' });
    const url = URL.createObjectURL(blob);
    const w = window.open(url, '_blank');
    if (!w) download(blob, name);
    setTimeout(() => URL.revokeObjectURL(url), 180000);
  } else {
    download(f.blob, name || f.name);
    toast('Le fichier a été téléchargé : ouvrez-le avec votre traitement de texte.');
  }
}
let pickCallback = null;
function pickFiles(cb, multiple = true, accept = ACCEPT) {
  const inp = $('#file-input');
  inp.value = ''; inp.multiple = multiple; inp.accept = accept;
  pickCallback = cb;
  inp.click();
}
$('#file-input').addEventListener('change', (e) => {
  const files = Array.from(e.target.files || []);
  const cb = pickCallback; pickCallback = null;
  if (files.length && cb) cb(files);
});

/* =====================================================================
   Bibliothèques embarquées (chargées seulement si besoin)
   ===================================================================== */
/* Dans la version publiée, chaque bibliothèque est un fichier à part (data-src), gardé en cache
   par le navigateur ; dans la version autonome (fichier unique), elle est dans la page. */
const loadedLibs = {};
function loadLib(id) {
  if (!loadedLibs[id]) loadedLibs[id] = new Promise((resolve, reject) => {
    const src = document.getElementById(id);
    const s = document.createElement('script');
    if (src && src.dataset.src) {
      s.src = src.dataset.src;
      s.onload = () => resolve();
      s.onerror = () => { delete loadedLibs[id]; s.remove(); reject(new Error('Outil d’aperçu non chargé : vérifiez la connexion Internet puis réessayez.')); };
      document.head.appendChild(s);
    } else { s.textContent = src ? src.textContent : ''; document.head.appendChild(s); resolve(); }
  });
  return loadedLibs[id];
}
async function getPdfLib() {
  await loadLib('lib-pdfworker');
  await loadLib('lib-pdf');
  return window.pdfjsLib || window['pdfjs-dist/build/pdf'];
}
async function getZip() { await loadLib('lib-jszip'); return window.JSZip; }
async function getDocx() { await getZip(); await loadLib('lib-docx'); return window.docx; }
async function openPdf(blob) {
  const lib = await getPdfLib();
  const data = new Uint8Array(await blob.arrayBuffer());
  return lib.getDocument({ data, isEvalSupported: false }).promise;
}

/* =====================================================================
   Vignettes
   ===================================================================== */
const TW = 360, TH = 450;
function blankCanvas(w = TW, h = TH) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h);
  return [c, x];
}
function wrapText(ctx, text, x, y, maxW, lh, maxY) {
  const words = String(text).split(/\s+/);
  let line = '';
  for (const w of words) {
    const test = line ? line + ' ' + w : w;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, y); y += lh; line = w;
      if (y > maxY) return y;
    } else line = test;
  }
  if (line && y <= maxY) { ctx.fillText(line, x, y); y += lh; }
  return y;
}
async function makeThumb(blob, kind) {
  try {
    if (kind === 'pdf') {
      const pdf = await openPdf(blob);
      const page = await pdf.getPage(1);
      const vp1 = page.getViewport({ scale: 1 });
      const scale = TW / vp1.width;
      const vp = page.getViewport({ scale });
      const [c, x] = blankCanvas(Math.round(vp.width), Math.round(vp.height));
      await page.render({ canvasContext: x, viewport: vp }).promise;
      const pages = pdf.numPages;
      pdf.destroy();
      return { thumb: c.toDataURL('image/jpeg', 0.78), pages };
    }
    if (kind === 'image') {
      const bmp = await createImageBitmap(blob);
      const scale = TW / bmp.width;
      const [c, x] = blankCanvas(TW, Math.round(bmp.height * scale));
      x.drawImage(bmp, 0, 0, c.width, c.height);
      return { thumb: c.toDataURL('image/jpeg', 0.8) };
    }
    if (kind === 'docx') {
      const JSZip = await getZip();
      const zip = await JSZip.loadAsync(blob);
      const xml = zip.file('word/document.xml') ? await zip.file('word/document.xml').async('string') : '';
      const doc = new DOMParser().parseFromString(xml, 'application/xml');
      const W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
      const paras = Array.from(doc.getElementsByTagNameNS(W, 'p'))
        .map((p) => Array.from(p.getElementsByTagNameNS(W, 't')).map((t) => t.textContent).join(''))
        .filter((s) => s.trim());
      const media = Object.keys(zip.files).filter((n) => /^word\/media\/.+\.(png|jpe?g|gif)$/i.test(n)).sort();
      const [c, x] = blankCanvas();
      const m = 26; let y = m;
      if (media.length) {
        try {
          const ib = await zip.file(media[0]).async('blob');
          const bmp = await createImageBitmap(ib);
          const maxW = TW - 2 * m, maxH = 190;
          const s = Math.min(maxW / bmp.width, maxH / bmp.height, 1);
          const w = bmp.width * s, h = bmp.height * s;
          x.drawImage(bmp, (TW - w) / 2, y, w, h);
          y += h + 16;
        } catch (e) { /* image non lisible : on continue avec le texte */ }
      }
      x.fillStyle = '#1D2A47';
      x.textBaseline = 'top';
      if (paras.length) {
        x.font = 'bold 19px Andika, Arial, sans-serif';
        y = wrapText(x, paras[0], m, y, TW - 2 * m, 24, TH - 60);
        y += 8;
        x.font = '13px Andika, Arial, sans-serif';
        x.fillStyle = '#526079';
        for (const p of paras.slice(1)) { if (y > TH - 30) break; y = wrapText(x, p, m, y, TW - 2 * m, 17, TH - 30) + 5; }
      }
      return { thumb: c.toDataURL('image/jpeg', 0.82) };
    }
  } catch (e) { console.warn('Vignette impossible', e); }
  return { thumb: null };
}

/* =====================================================================
   Aperçu complet d'un fichier
   ===================================================================== */
function noPreviewMsg(kind) {
  if (kind === 'doc') return 'Pas d’aperçu pour l’ancien format Word (.doc). Ouvrez-le dans Word, enregistrez-le en .docx ou en PDF, puis utilisez « Remplacer le fichier » pour obtenir l’aperçu.';
  if (kind === 'odt') return 'Pas d’aperçu pour les fichiers .odt. Exportez-le en PDF depuis LibreOffice puis utilisez « Remplacer le fichier ».';
  return 'Pas d’aperçu pour ce type de fichier. Vous pouvez toujours l’ouvrir.';
}
async function renderPreview(box, fileId, kind) {
  const tok = uid();
  box.dataset.tok = tok;
  box.innerHTML = '<p class="muted pv-msg">Chargement de l’aperçu…</p>';
  const alive = () => box.isConnected && box.dataset.tok === tok;
  const f = await DB.get('files', fileId);
  if (!alive()) return;
  if (!f) { box.innerHTML = '<p class="muted pv-msg">Fichier introuvable.</p>'; return; }
  try {
    if (kind === 'pdf') {
      const pdf = await openPdf(f.blob);
      if (!alive()) { pdf.destroy(); return; }
      box.innerHTML = '';
      const n = pdf.numPages, max = Math.min(n, 30);
      const w = Math.min(Math.max(box.clientWidth - 32, 280), 900);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      for (let i = 1; i <= max; i++) {
        const page = await pdf.getPage(i);
        if (!alive()) break;
        const vp1 = page.getViewport({ scale: 1 });
        const vp = page.getViewport({ scale: (w * dpr) / vp1.width });
        const [cv, ctx] = blankCanvas(Math.floor(vp.width), Math.floor(vp.height));
        cv.style.maxWidth = w + 'px';
        cv.setAttribute('aria-label', `Page ${i}`);
        box.appendChild(cv);
        await page.render({ canvasContext: ctx, viewport: vp }).promise;
      }
      if (n > max && alive()) box.insertAdjacentHTML('beforeend', `<p class="muted">Encore ${n - max} pages : ouvrez le PDF pour tout voir.</p>`);
      pdf.destroy();
    } else if (kind === 'docx') {
      const docx = await getDocx();
      box.innerHTML = '';
      const holder = document.createElement('div');
      holder.className = 'docx-holder';
      box.appendChild(holder);
      await docx.renderAsync(f.blob, holder, holder, { className: 'docx', inWrapper: true, breakPages: true, ignoreLastRenderedPageBreak: true, useBase64URL: true, renderHeaders: true, renderFooters: true });
      if (!alive()) return;
      const sec = holder.querySelector('section.docx');
      const wrap = holder.querySelector('.docx-wrapper') || holder;
      if (sec) { const avail = box.clientWidth - 32; const sw = sec.offsetWidth; if (sw > avail && avail > 100) wrap.style.zoom = (avail / sw).toFixed(3); }
    } else if (kind === 'image') {
      const url = URL.createObjectURL(f.blob);
      box.innerHTML = `<img class="pv-img" src="${url}" alt="">`;
    } else if (kind === 'audio' || kind === 'video') {
      const url = URL.createObjectURL(f.blob);
      box.innerHTML = kind === 'audio' ? `<div class="pv-msg"><audio controls src="${url}" style="width:min(420px,100%)"></audio></div>` : `<video class="pv-img" controls src="${url}"></video>`;
    } else {
      box.innerHTML = `<p class="muted pv-msg">${esc(noPreviewMsg(kind))}</p>`;
    }
  } catch (err) {
    console.error(err);
    if (alive()) box.innerHTML = '<p class="muted pv-msg">Impossible d’afficher l’aperçu de ce fichier. Vous pouvez toujours l’ouvrir.</p>';
  }
}


/* =====================================================================
   Navigation
   ===================================================================== */
const routes = {};
function currentRoute() { return (location.hash.slice(1) || 'accueil').split('/'); }
function route() {
  const [name, id] = currentRoute();
  const fn = routes[name] || routes.accueil;
  const key = routes[name] ? name : 'accueil';
  const tabKey = key === 'onedrive' || key === 'annee' ? 'reglages' : key;
  $$('.tab').forEach((t) => { const on = t.dataset.route === tabKey; t.classList.toggle('active', on); if (on) t.setAttribute('aria-current', 'page'); else t.removeAttribute('aria-current'); });
  main.onclick = main.oninput = main.onchange = null;
  if (route.cleanup) { const c = route.cleanup; route.cleanup = null; try { c(); } catch (e) { console.warn(e); } }
  document.body.classList.toggle('journee-on', key === 'journee');
  if (key !== 'journee') S.ui.avantJournee = location.hash || '#accueil';
  fn(id ? decodeURIComponent(id) : null);
}
window.addEventListener('hashchange', () => { route(); window.scrollTo(0, 0); });

function applyBrand() {
  $('#brand-dots').innerHTML = activeLevels().map((l) => `<i style="--c:${esc(l.couleur)}" title="${esc(l.nom)}"></i>`).join('');
  $('#brand-classe').textContent = S.settings.classe || 'Ma classe';
  const an = anneeCourante();
  $('#brand-annee').textContent = [an && an.nom, S.settings.ecole].filter(Boolean).join(', ');
  document.title = (S.settings.classe || 'Ma classe') + ' – ateliers et cahiers journaux';
}

/* Utilisation des ateliers dans les cahiers journaux */
function computeUsage() {
  const map = new Map();
  for (const j of S.journaux) {
    if (j.estModele || !isISO(j.date)) continue;
    for (const c of j.creneaux || []) {
      for (const cell of Object.values(c.cells || {})) {
        for (const id of cell.ateliers || []) {
          const u = map.get(id) || { dates: [], last: '' };
          if (!u.dates.includes(j.date)) u.dates.push(j.date);
          if (j.date > u.last) u.last = j.date;
          map.set(id, u);
        }
      }
    }
  }
  for (const u of map.values()) u.dates.sort();
  return map;
}

/* =====================================================================
   Accueil
   ===================================================================== */
function nextSchoolDay(iso) {
  let d = iso;
  for (let i = 0; i < 21; i++) { d = addDays(d, 1); if (S.settings.jours.includes(parseISO(d).getDay())) return d; }
  return addDays(iso, 1);
}
const isSchoolDay = (iso) => S.settings.jours.includes(parseISO(iso).getDay());
/* =====================================================================
   Calendrier scolaire : jours fériés calculés, vacances par zone, jours sans classe
   ===================================================================== */
const ZONES = { A: 'Zone A : Besançon, Bordeaux, Clermont-Ferrand, Dijon, Grenoble, Limoges, Lyon, Poitiers', B: 'Zone B : Aix-Marseille, Amiens, Lille, Nancy-Metz, Nantes, Nice, Normandie, Orléans-Tours, Reims, Rennes, Strasbourg', C: 'Zone C : Créteil, Montpellier, Paris, Toulouse, Versailles' };
/* Calendriers officiels (arrêtés du 22 octobre 2025 et du 21 juillet 2026). Dates = premier et dernier jour sans classe. */
const VACANCES_OFFICIELLES = {
  2026: {
    communes: [['toussaint', 'Vacances de la Toussaint', '2026-10-17', '2026-11-01'], ['noel', 'Vacances de Noël', '2026-12-19', '2027-01-03'], ['ascension', 'Pont de l’Ascension', '2027-05-06', '2027-05-09'], ['ete', 'Vacances d’été', '2027-07-03', '2027-08-31']],
    A: [['hiver', 'Vacances d’hiver', '2027-02-13', '2027-02-28'], ['printemps', 'Vacances de printemps', '2027-04-10', '2027-04-25']],
    B: [['hiver', 'Vacances d’hiver', '2027-02-20', '2027-03-07'], ['printemps', 'Vacances de printemps', '2027-04-17', '2027-05-02']],
    C: [['hiver', 'Vacances d’hiver', '2027-02-06', '2027-02-21'], ['printemps', 'Vacances de printemps', '2027-04-03', '2027-04-18']],
  },
  2027: {
    communes: [['toussaint', 'Vacances de la Toussaint', '2027-10-23', '2027-11-07'], ['noel', 'Vacances de Noël', '2027-12-18', '2028-01-02'], ['ascension', 'Pont de l’Ascension', '2028-05-25', '2028-05-28'], ['ete', 'Vacances d’été', '2028-07-05', '2028-08-31']],
    A: [['hiver', 'Vacances d’hiver', '2028-02-19', '2028-03-05'], ['printemps', 'Vacances de printemps', '2028-04-22', '2028-05-08']],
    B: [['hiver', 'Vacances d’hiver', '2028-02-05', '2028-02-20'], ['printemps', 'Vacances de printemps', '2028-04-08', '2028-04-23']],
    C: [['hiver', 'Vacances d’hiver', '2028-02-12', '2028-02-27'], ['printemps', 'Vacances de printemps', '2028-04-15', '2028-05-01']],
  },
};
const VAC_ORDRE = ['toussaint', 'noel', 'hiver', 'printemps', 'ascension', 'ete'];
const VAC_NOMS = { toussaint: 'Vacances de la Toussaint', noel: 'Vacances de Noël', hiver: 'Vacances d’hiver', printemps: 'Vacances de printemps', ascension: 'Pont de l’Ascension', ete: 'Vacances d’été' };
const anneeDebutY = (an) => +String(an.debut).slice(0, 4);
const zoneOf = (an) => (an && ZONES[an.zone] ? an.zone : (ZONES[S.settings.zone] ? S.settings.zone : 'B'));
function vacancesOfficielles(an) {
  const V = VACANCES_OFFICIELLES[anneeDebutY(an)]; if (!V) return null;
  return [...V.communes, ...V[zoneOf(an)]].map(([k, nom, debut, fin]) => ({ k, nom, debut, fin }))
    .sort((a, b) => a.debut.localeCompare(b.debut));
}
/* vacances de l'année : celles saisies à la main, sinon le calendrier officiel de la zone */
function vacancesOf(an) {
  if (!an) return [];
  if (Array.isArray(an.vacances)) return an.vacances.filter((v) => isISO(v.debut) && isISO(v.fin)).slice().sort((a, b) => a.debut.localeCompare(b.debut));
  return vacancesOfficielles(an) || [];
}
/* Pâques (algorithme de Meeus) et jours fériés de l'année civile */
function paques(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const mo = Math.floor((h + l - 7 * m + 114) / 31), da = ((h + l - 7 * m + 114) % 31) + 1;
  return `${y}-${String(mo).padStart(2, '0')}-${String(da).padStart(2, '0')}`;
}
var feriesCache = {};
function feries(y) {
  if (feriesCache[y]) return feriesCache[y];
  const p = paques(y); const m = {};
  [['01-01', 'Jour de l’an'], ['05-01', 'Fête du travail'], ['05-08', 'Victoire 1945'], ['07-14', 'Fête nationale'], ['08-15', 'Assomption'], ['11-01', 'Toussaint'], ['11-11', 'Armistice 1918'], ['12-25', 'Noël']].forEach(([d, n]) => { m[`${y}-${d}`] = n; });
  m[addDays(p, 1)] = 'Lundi de Pâques'; m[addDays(p, 39)] = 'Ascension'; m[addDays(p, 50)] = 'Lundi de Pentecôte';
  if (S.settings.alsaceMoselle) { m[addDays(p, -2)] = 'Vendredi saint'; m[`${y}-12-26`] = 'Saint-Étienne'; }
  return (feriesCache[y] = m);
}
const ferieOf = (iso) => (isISO(iso) ? feries(+iso.slice(0, 4))[iso] || null : null);
function vacanceOf(iso) { const an = anneeOf(iso) || anneeOf(addDays(iso, -70)); return vacancesOf(an).find((v) => iso >= v.debut && iso <= v.fin) || null; }
/* autres jours sans classe propres à l'école : pont, journée pédagogique, sortie… */
function jourOffOf(iso) { const an = anneeOf(iso); return an && Array.isArray(an.joursOff) ? an.joursOff.find((x) => isISO(x.date) && iso >= x.date && iso <= (isISO(x.fin) ? x.fin : x.date)) || null : null; }
/* pourquoi il n'y a pas classe ce jour-là (null s'il y a classe) */
function horsClasse(iso) {
  const v = vacanceOf(iso); if (v) return { type: 'vacances', nom: v.nom };
  const f = ferieOf(iso); if (f) return { type: 'ferie', nom: f + ' (férié)' };
  const o = jourOffOf(iso); if (o) return { type: 'off', nom: o.nom || 'Pas de classe' };
  if (!isSchoolDay(iso)) return { type: 'repos', nom: 'Pas de classe ce jour de la semaine' };
  return null;
}
function nextClassDay(iso) { let d = iso; for (let i = 0; i < 120; i++) { d = addDays(d, 1); if (isClassDay(d)) return d; } return nextSchoolDay(iso); }
const classOrNext = (iso) => (isClassDay(iso) ? iso : nextClassDay(iso));
function cellSummary(cell) {
  const parts = [];
  const t = (cell.texte || '').trim().split('\n')[0];
  if (t) parts.push(t.length > 110 ? t.slice(0, 108) + '…' : t);
  const titles = (cell.ateliers || []).map((id) => (findAtelier(id) || {}).titre).filter(Boolean);
  if (titles.length) parts.push(titles.join(', '));
  return parts.join(' — ');
}
function timelineHTML(j) {
  const lv = activeLevels();
  return `<ol class="timeline">${(j.creneaux || []).map((c) => {
    let body = '';
    if (c.commun) { const s = cellSummary(cellOf(c, 'commun')); if (s) body = `<p>${esc(s)}</p>`; }
    else body = `<div class="tl-lv">${lv.map((l) => { const s = cellSummary(cellOf(c, l.code)); return s ? `<p>${gm(l.code, 'sm')}<span>${esc(s)}</span></p>` : ''; }).join('')}</div>`;
    return `<li><span class="tl-time">${esc(c.debut || '')}</span><div><strong>${esc(c.moment || 'Sans titre')}</strong>${body}</div></li>`;
  }).join('')}</ol>`;
}
function miniTile(a) {
  return `<button class="mini" data-act="open-atelier" data-id="${a.id}" title="${esc(a.titre)}">${a.thumb ? `<img src="${a.thumb}" alt="">` : esc(KIND_LABEL[a.fileKind] || 'Fiche')}</button>`;
}
/* =====================================================================
   Anniversaires des élèves
   ===================================================================== */
const CAKE = '<svg class="cake" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M12 3c.8 1 1.2 1.8 1.2 2.4a1.2 1.2 0 0 1-2.4 0c0-.6.4-1.4 1.2-2.4z" fill="#E8A33C"/><path d="M11.4 7.5h1.2V10h-1.2z" fill="currentColor" opacity=".55"/><rect x="5" y="10" width="14" height="4.5" rx="1.6" fill="#F6CADB" stroke="currentColor" stroke-width="1.1"/><rect x="3.5" y="14.5" width="17" height="5.5" rx="1.6" fill="#F1DFC4" stroke="currentColor" stroke-width="1.1"/><path d="M5 12.5c1.2.9 2.3.9 3.5 0s2.3-.9 3.5 0 2.3.9 3.5 0 2.3-.9 3.5 0" fill="none" stroke="#fff" stroke-width="1.1"/></svg>';
function ageAt(naissance, iso) { const [y, m, d] = naissance.split('-').map(Number); const t = parseISO(iso); let a = t.getFullYear() - y; if (t.getMonth() + 1 < m || (t.getMonth() + 1 === m && t.getDate() < d)) a--; return a; }
function ageText(naissance) { const a = ageAt(naissance, todayISO()); if (a >= 1) return plural(a, 'an', 'ans'); const [y, m] = naissance.split('-').map(Number); const t = parseISO(todayISO()); const mo = (t.getFullYear() - y) * 12 + t.getMonth() + 1 - m; return mo > 0 ? mo + ' mois' : ''; }
/* prochain anniversaire à partir d'une date (le 29 février se fête le 28 les autres années) */
function nextBirthday(e, from) {
  if (!isISO(e.naissance)) return null;
  const [y, m, d] = e.naissance.split('-').map(Number); const f = parseISO(from).getFullYear();
  for (const yy of [f, f + 1]) {
    const leap = (yy % 4 === 0 && yy % 100 !== 0) || yy % 400 === 0;
    const iso = `${yy}-${String(m).padStart(2, '0')}-${String(m === 2 && d === 29 && !leap ? 28 : d).padStart(2, '0')}`;
    if (iso >= from) return { date: iso, age: yy - y };
  }
  return null;
}
/* jour de classe : jour travaillé, hors vacances scolaires connues */
const enVacances = (iso) => !!vacanceOf(iso);
const isClassDay = (iso) => isSchoolDay(iso) && !horsClasse(iso);
function prevClassDay(iso) { let d = iso; for (let i = 0; i < 40; i++) { d = addDays(d, -1); if (isClassDay(d)) return d; } return null; }
function birthdaysOn(iso) { return sortedEleves().filter((e) => { const b = nextBirthday(e, iso); return b && b.date === iso; }); }
function birthdaysPanelHTML() {
  if (!S.eleves.length) return '';
  const t = todayISO(); const lim = addDays(t, 30);
  const list = S.eleves.map((e) => ({ e, b: nextBirthday(e, t) })).filter((x) => x.b)
    .sort((a, b) => a.b.date.localeCompare(b.b.date) || a.e.prenom.localeCompare(b.e.prenom, 'fr'));
  const soon = list.filter((x) => x.b.date <= lim);
  const missing = S.eleves.filter((e) => !isISO(e.naissance)).length;
  const row = ({ e, b }) => {
    const today = b.date === t; const school = isClassDay(b.date); const vac = enVacances(b.date);
    const prev = school || today ? null : prevClassDay(b.date);
    const note = school || today ? '' : prev && prev >= t ? `à fêter le ${fmtShort(prev).toLowerCase()}${vac ? ', avant les vacances' : ''}` : vac ? 'pendant les vacances' : '';
    return `<li class="bd${today ? ' today' : ''}"><span class="bd-date">${today ? 'Aujourd’hui' : esc(fmtShort(b.date))}</span><span class="bd-who">${gm(e.niveau, 'sm')}<b>${esc(e.prenom)}</b><span class="muted">${b.age} ans</span></span>${note ? `<small class="bd-note">${esc(note)}</small>` : ''}</li>`;
  };
  const nxt = list[0];
  return `<section class="panel bd-panel"><h2>${CAKE} Anniversaires</h2>
    ${soon.length ? `<ul class="bd-list">${soon.map(row).join('')}</ul>`
      : nxt ? `<p>Aucun anniversaire dans les 30 prochains jours. Le prochain : <b>${esc(nxt.e.prenom)}</b>, ${esc(fmtShort(nxt.b.date).toLowerCase())} (${nxt.b.age} ans).</p>`
      : '<p class="muted">Ajoutez les dates de naissance pour voir arriver les anniversaires.</p>'}
    ${missing ? `<p class="muted small">${plural(missing, 'élève', 'élèves')} sans date de naissance : <a href="#etiquettes" data-act="home-eleves">compléter</a>.</p>` : ''}
  </section>`;
}
routes.accueil = function viewAccueil() {
  const t = todayISO();
  const school = isClassDay(t); const off = school ? null : horsClasse(t);
  const target = school ? t : nextClassDay(t);
  const jt = journalOn(target);
  const next = nextClassDay(target);
  const jn = journalOn(next);
  const lv = activeLevels();
  const todo = S.ateliers.filter(isTodo).length;
  const recent = [...S.ateliers].sort((a, b) => b.createdAt - a.createdAt).slice(0, 8);
  const last = S.settings.derniereSauvegarde;
  const stale = !last || (Date.now() - last) > 14 * 864e5;
  main.innerHTML = `
  <header class="page-head home-head">
    <h1 class="date-big">${esc(fmtDay(t))}</h1>
    ${school ? '' : `<p class="muted">Pas de classe aujourd’hui${off && off.type !== 'repos' ? ' : ' + esc(off.nom.replace(' (férié)', ', jour férié')) : ''}.</p>`}
  </header>
  <div class="dash">
    <section class="panel">
      <div class="panel-head">
        <h2>${target === t ? 'Au programme aujourd’hui' : 'Prochaine journée de classe : ' + esc(fmtDay(target))}</h2>
        ${jt ? `<div class="actions"><a class="btn small primary" href="#journee/${target}" title="Le cahier du jour en grand, avec le créneau en cours">Mode journée</a><a class="btn small" href="#journaux/${jt.id}">Ouvrir le cahier journal</a></div>` : ''}
      </div>
      ${birthdaysOn(target).length ? `<p class="bd-line">${CAKE}Anniversaire${birthdaysOn(target).length > 1 ? 's' : ''} ${target === t ? 'aujourd’hui' : 'ce jour-là'} : ${birthdaysOn(target).map((e) => `<b>${esc(e.prenom)}</b> (${nextBirthday(e, target).age} ans)`).join(', ')}.</p>` : ''}
      ${(() => { const m = matDayTodo(target); if (!m) return ''; const lab = target === t ? 'du jour' : 'de ' + fmtShort(target).toLowerCase(); return `<a class="mt-quick${m.reste ? '' : ' ok'}" href="#materiel/${m.p.lundi}/jour/${target}">${m.reste ? `Matériel ${esc(lab)} : ${m.reste} élément${m.reste > 1 ? 's' : ''} à préparer` : `Matériel ${esc(lab)} : tout est prêt`}<span aria-hidden="true">›</span></a>`; })()}
      ${jt ? timelineHTML(jt) : `<div class="empty"><p>Le cahier journal ${target === t ? 'du jour' : 'de cette journée'} n’est pas encore prêt.</p><button class="btn primary" data-act="home-create" data-date="${target}">Préparer à partir de la journée type</button></div>`}
      <p class="next-line">${jn ? `Le cahier journal du ${esc(fmtDay(next).toLowerCase())} est prêt. <a href="#journaux/${jn.id}">L’ouvrir</a>` : `<button class="add-link" data-act="home-create" data-date="${next}">Préparer aussi le ${esc(fmtDay(next).toLowerCase())}</button>`}</p>
    </section>
    <aside class="side">
      ${psAccueilHTML()}${birthdaysPanelHTML()}
      <section class="panel">
        <h2>Ateliers</h2>
        <div class="count-row">${lv.map((l) => `<a class="count" href="#ateliers" data-act="home-filter" data-code="${l.code}" title="Voir les ateliers ${esc(l.nom)}">${gm(l.code)}<b>${S.ateliers.filter((a) => (a.niveaux || []).includes(l.code)).length}</b></a>`).join('')}</div>
        ${todo ? `<p><a href="#ateliers" data-act="home-todo">${plural(todo, 'fiche à compléter', 'fiches à compléter')}</a> (niveau ou domaine manquant).</p>` : ''}
        ${recent.length ? `<div class="mini-tiles">${recent.map(miniTile).join('')}</div>` : '<p class="muted">Ajoutez vos fiches PDF ou Word depuis l’onglet Ateliers.</p>'}
      </section>
      <section class="panel">
        <h2>Sauvegarde</h2>
        ${Disk.meta.handle && Disk.meta.dataSync ? `<p>Vos données sont enregistrées en continu dans le dossier « ${esc(Disk.meta.nom)} »${Disk.state === 'granted' ? '' : ', à reconnecter (bouton en bas à gauche)'}.</p>` : ''}
        <p>${last ? `Dernière sauvegarde .zip : ${ilya(last)}.` : 'Aucune sauvegarde .zip pour l’instant.'}</p>
        ${stale && !(Disk.meta.handle && Disk.meta.dataSync) ? '<p class="warn">Vos données ne sont enregistrées que dans ce navigateur. Choisissez un dossier de stockage dans les réglages (idéalement votre dossier Nuage), ou exportez une sauvegarde.</p>' : ''}
        <div class="actions" style="margin-top:12px">${Disk.meta.handle ? '' : `<a class="btn primary" href="#onedrive">${I.cloud} Connecter OneDrive</a>`}<button class="btn" data-act="home-backup">Exporter une sauvegarde</button></div>
      </section>
      <section class="panel">
        <h2>Liens utiles</h2>
        <ul class="links">${S.settings.liens.map((l) => `<li><a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.titre)}</a></li>`).join('')}</ul>
        <p style="margin-top:10px"><a class="add-link" href="#reglages">Modifier les liens</a></p>
      </section>
    </aside>
  </div>`;
  main.onclick = async (e) => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const act = b.dataset.act;
    if (act === 'home-create') { const j = await createJournalFromModel(b.dataset.date, 'modele'); location.hash = '#journaux/' + j.id; }
    else if (act === 'home-filter') { atelierFilters().niveaux = [b.dataset.code]; atelierFilters().todo = false; }
    else if (act === 'home-todo') { const F = atelierFilters(); F.todo = true; F.niveaux = activeLevels().map((l) => l.code); }
    else if (act === 'open-atelier') openAtelier(b.dataset.id);
    else if (act === 'home-backup') exportBackup();
    else if (act === 'home-eleves') S.ui.lbTab = 'eleves';
  };
};

/* =====================================================================
   Bibliothèque d'ateliers
   ===================================================================== */
function atelierFilters() {
  if (!S.ui.af) S.ui.af = { q: '', niveaux: activeLevels().map((l) => l.code), domaine: '', sous: [], periode: '', type: '', fav: false, todo: false, tri: 'recent', annee: '' };
  if (S.ui.af.annee && S.ui.af.annee !== 'aucune' && !S.settings.annees.some((x) => x.id === S.ui.af.annee)) S.ui.af.annee = '';
  const codes = activeLevels().map((l) => l.code);
  S.ui.af.niveaux = S.ui.af.niveaux.filter((c) => codes.includes(c));
  if (!S.ui.af.niveaux.length) S.ui.af.niveaux = codes;
  return S.ui.af;
}
function optionList(list, current, emptyLabel) {
  const items = [...list];
  if (current && !items.includes(current)) items.push(current);
  return `<option value="">${esc(emptyLabel)}</option>` + items.map((d) => `<option value="${esc(d)}" ${d === current ? 'selected' : ''}>${esc(d)}</option>`).join('');
}
routes.ateliers = function viewAteliers() {
  const F = atelierFilters();
  const lv = activeLevels();
  main.innerHTML = `
  <header class="page-head">
    <h1>Ateliers</h1>
    <div class="actions">
      <button class="btn quiet" id="lot-on" data-act="lot-on" ${lotEtat().on ? 'hidden' : ''}>Cocher plusieurs fiches</button>
      <button class="btn quiet" data-act="new-blank">Créer une fiche sans fichier</button>
      <button class="btn primary" data-act="pick">${I.plus} Ajouter des fichiers</button>
    </div>
  </header>
  <div class="filters" role="search">
    <input type="search" id="af-q" placeholder="Titre, mot-clé, matériel…" value="${esc(F.q)}" aria-label="Rechercher un atelier">
    <div class="gm-row" aria-label="Niveaux">${lv.map((l) => `<button class="gm" style="--c:${esc(l.couleur)}" data-act="af-niv" data-code="${l.code}" aria-pressed="${F.niveaux.includes(l.code)}" title="${esc(l.nom)}">${esc(l.code)}</button>`).join('')}</div>
    <select id="af-annee" aria-label="Année scolaire"><option value="">Toutes les années</option>${[...S.settings.annees].sort((a, b) => b.debut.localeCompare(a.debut)).map((y) => `<option value="${y.id}" ${F.annee === y.id ? 'selected' : ''}>${esc(y.nom)}</option>`).join('')}<option value="aucune" ${F.annee === 'aucune' ? 'selected' : ''}>Sans année</option></select>
    <select id="af-domaine" aria-label="Domaine">${optionList(S.settings.domaines, F.domaine, 'Tous les domaines')}</select>
    <select id="af-periode" aria-label="Période">${optionList(S.settings.periodes, F.periode, 'Toutes périodes')}</select>
    <select id="af-type" aria-label="Type">${optionList(S.settings.types, F.type, 'Tous les types')}</select>
    <label class="check"><input type="checkbox" id="af-fav" ${F.fav ? 'checked' : ''}> Favoris</label>
    <label class="check"><input type="checkbox" id="af-todo" ${F.todo ? 'checked' : ''}> À compléter</label>
    <select id="af-tri" aria-label="Trier">
      ${[['recent', 'Ajoutés récemment'], ['titre', 'Titre, de A à Z'], ['usage', 'Utilisés récemment'], ['jamais', 'Jamais utilisés d’abord']].map(([v, t]) => `<option value="${v}" ${F.tri === v ? 'selected' : ''}>${t}</option>`).join('')}
    </select>
  </div>
  <div id="af-sous" class="sd-boite"></div>
  <p class="muted" id="af-count" style="margin:-10px 0 14px"></p>
  <div id="af-lot"></div>
  <div class="grid" id="atelier-grid"></div>`;
  renderAtelierGrid();
  const sousPeindre = sousFiltre($('#af-sous'), () => F.domaine, () => F.sous, (l) => { F.sous = l; renderAtelierGrid(); });
  main.oninput = (e) => { if (e.target.id === 'af-q') { F.q = e.target.value; renderAtelierGrid(); } };
  main.onchange = (e) => {
    const t = e.target;
    switch (t.id) {
      case 'af-domaine': F.domaine = t.value; if (F.domaine) F.sous = F.sous.filter((x) => sousDe(F.domaine).includes(x)); sousPeindre(!!F.domaine || F.sous.length > 0); break;
      case 'af-annee': F.annee = t.value; break;
      case 'af-periode': F.periode = t.value; break;
      case 'af-type': F.type = t.value; break;
      case 'af-fav': F.fav = t.checked; break;
      case 'af-todo': F.todo = t.checked; break;
      case 'af-tri': F.tri = t.value; break;
      default: return;
    }
    renderAtelierGrid();
  };
  main.onclick = (e) => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const act = b.dataset.act;
    if (act.startsWith('lot-')) { lotClic(act, b); return; }
    if (act === 'af-niv') {
      const all = activeLevels().map((l) => l.code);
      const code = b.dataset.code;
      if (F.niveaux.length === all.length) F.niveaux = [code];
      else if (F.niveaux.includes(code)) F.niveaux = F.niveaux.filter((c) => c !== code);
      else F.niveaux.push(code);
      if (!F.niveaux.length) F.niveaux = all;
      $$('[data-act="af-niv"]', main).forEach((x) => x.setAttribute('aria-pressed', F.niveaux.includes(x.dataset.code)));
      renderAtelierGrid();
    } else if (act === 'pick') pickFiles(importAteliers);
    else if (act === 'new-blank') createBlankAtelier();
    else if (act === 'open-atelier') openAtelier(b.dataset.id);
    else if (act === 'reset-filters') { S.ui.af = null; routes.ateliers(); }
    else if (act === 'bulk-annee') bulkAnneeDialog(filteredAteliers().list);
  };
};
function filteredAteliers() {
  const F = atelierFilters();
  const all = activeLevels().map((l) => l.code);
  const words = norm(F.q).split(/\s+/).filter(Boolean);
  const usage = computeUsage();
  let list = S.ateliers.filter((a) => {
    if (F.niveaux.length < all.length && !(a.niveaux || []).some((c) => F.niveaux.includes(c))) return false;
    if (F.domaine && a.domaine !== F.domaine) return false;
    if (!sousOK(a, F.sous)) return false;
    if (F.annee === 'aucune' && (a.annees || []).length) return false;
    if (F.annee && F.annee !== 'aucune' && !(a.annees || []).includes(F.annee)) return false;
    if (F.periode && !(a.periodes || []).includes(F.periode)) return false;
    if (F.type && a.type !== F.type) return false;
    if (F.fav && !a.favori) return false;
    if (F.todo && !isTodo(a)) return false;
    if (words.length) {
      const hay = norm([a.titre, (a.tags || []).join(' '), a.materiel, a.objectif, a.notes, a.domaine, sousTexte(a), a.type, a.fileName].join(' '));
      if (!words.every((w) => hay.includes(w))) return false;
    }
    return true;
  });
  const by = {
    recent: (a, b) => b.createdAt - a.createdAt,
    titre: (a, b) => a.titre.localeCompare(b.titre, 'fr', { sensitivity: 'base' }),
    usage: (a, b) => ((usage.get(b.id) || {}).last || '').localeCompare((usage.get(a.id) || {}).last || '') || a.titre.localeCompare(b.titre, 'fr'),
    jamais: (a, b) => ((usage.get(a.id) || {}).last || '').localeCompare((usage.get(b.id) || {}).last || '') || a.titre.localeCompare(b.titre, 'fr'),
  };
  list.sort(by[F.tri] || by.recent);
  return { list, usage };
}
function tileHTML(a, usage) {
  const u = usage.get(a.id);
  const dom = a.domaine ? esc(a.domaine) : '<span class="todo">Domaine à préciser</span>';
  const L = lotEtat();
  return `<button class="tile" data-act="${L.on ? 'lot-coche' : 'open-atelier'}" data-id="${a.id}"${L.on ? ` aria-pressed="${L.ids.has(a.id)}"` : ''}>${L.on ? `<span class="lot-c" aria-hidden="true">${I.check}</span>` : ''}
    <div class="thumb">${a.thumb ? `<img src="${a.thumb}" alt="" loading="lazy">` : `<span class="ext">${esc(a.fileId ? (KIND_LABEL[a.fileKind] || 'Fichier') : 'Fiche')}</span>`}</div>
    ${a.favori ? `<span class="star" title="Favori">${I.star}</span>` : ''}
    <div class="tile-body">
      <div class="gm-row">${(a.niveaux || []).length ? a.niveaux.map((c) => gm(c, 'sm')).join('') : '<span class="dom todo">Niveau à préciser</span>'}</div>
      <h3>${esc(a.titre)}</h3>
      <p class="dom ${a.domaine ? '' : 'todo'}">${dom}</p>
      ${sousTexte(a) ? `<p class="dom sd">${esc(sousTexte(a))}</p>` : ''}
      ${u ? `<p class="dom">Utilisé le ${esc(fmtDM(u.last))}</p>` : ''}
    </div>
  </button>`;
}
function renderAtelierGrid() {
  const grid = $('#atelier-grid'); if (!grid) return;
  const { list, usage } = filteredAteliers();
  lotBarre(list);
  const cnt = $('#af-count');
  if (cnt) cnt.innerHTML = S.ateliers.length ? `${plural(list.length, 'fiche', 'fiches')} sur ${S.ateliers.length}${list.length ? ` <button class="add-link" data-act="bulk-annee">Rattacher ces fiches à une année</button>` : ''}` : '';
  if (!S.ateliers.length) {
    grid.innerHTML = `<div class="grid-empty"><h2>Votre bibliothèque est vide</h2><p class="muted">Glissez ici vos fiches d’ateliers (PDF, Word, images), ou cliquez sur « Ajouter des fichiers ». Vous pouvez en déposer plusieurs à la fois. Si le nom du fichier contient PS, MS ou GS, le niveau est rempli automatiquement.</p><button class="btn primary" data-act="pick">${I.plus} Ajouter des fichiers</button></div>`;
    return;
  }
  if (!list.length) {
    grid.innerHTML = `<div class="grid-empty"><p>Aucun atelier ne correspond à ces filtres.</p><button class="btn" data-act="reset-filters">Effacer les filtres</button></div>`;
    return;
  }
  grid.innerHTML = list.map((a) => tileHTML(a, usage)).join('');
}

/* Import de fichiers en ateliers */
async function importAteliers(files) {
  const list = Array.from(files);
  const created = [];
  for (let i = 0; i < list.length; i++) {
    const file = list[i];
    toast(`Import ${i + 1} sur ${list.length} : ${file.name}`, true);
    try {
      const { id: fileId, kind } = await storeFile(file);
      const { thumb, pages } = await makeThumb(file, kind);
      const a = {
        id: uid(), titre: titleFromName(file.name), niveaux: guessLevels(file.name), domaine: guessDomaine(file.name),
        type: '', periodes: [], objectif: '', materiel: '', notes: '', tags: [], favori: false, annees: anneeIdsPour(todayISO()),
        fileId, fileName: file.name, fileKind: kind, fileSize: file.size, pages: pages || null, thumb,
        createdAt: Date.now() + i, updatedAt: Date.now(),
      };
      await DB.put('ateliers', a);
      S.ateliers.push(a);
      created.push(a);
    } catch (e) { console.error(e); toast(`Échec de l’import de ${file.name}`); }
  }
  if (!created.length) return;
  diskSyncSoon();
  const todo = created.filter(isTodo).length;
  toast(`${plural(created.length, 'atelier ajouté', 'ateliers ajoutés')}.${todo ? ` ${plural(todo, 'fiche est', 'fiches sont')} à compléter (niveau ou domaine).` : ''}`);
  if (currentRoute()[0] === 'ateliers') renderAtelierGrid();
  else location.hash = '#ateliers';
  if (created.length === 1) openAtelier(created[0].id);
}
async function createBlankAtelier() {
  const a = { id: uid(), titre: 'Nouvel atelier', niveaux: [], domaine: '', type: '', periodes: [], objectif: '', materiel: '', notes: '', tags: [], favori: false, annees: anneeIdsPour(todayISO()), fileId: null, fileName: '', fileKind: null, thumb: null, createdAt: Date.now(), updatedAt: Date.now() };
  await DB.put('ateliers', a);
  S.ateliers.push(a);
  renderAtelierGrid();
  openAtelier(a.id, true);
}

/* Après modification d'un atelier, on rafraîchit la vue courante */
function refreshView() {
  const [r] = currentRoute();
  if (r === 'ateliers') renderAtelierGrid();
  else if (r === 'journaux' && S.ctx.journal && $('#jr-editor')) renderJournalEditor(S.ctx.journal);
  else if (r === 'rotations' && S.ctx.rotation && $('#rot-editor')) renderRotationEditor(S.ctx.rotation);
  else if (r === 'planification' && S.ctx.planning && $('#pl-editor')) renderPlanEditor(S.ctx.planning);
  else if (r === 'sequences' && S.ctx.sequence && $('#sq-editor')) renderSeqEditor(S.ctx.sequence);
  else if (r === 'documentation') refreshDocs();
  else if (r === 'accueil') routes.accueil();
}

/* =====================================================================
   Fiche détaillée d'un atelier
   ===================================================================== */
function openAtelier(id, focusTitle) {
  const a = findAtelier(id);
  if (!a) { toast('Cet atelier n’existe plus.'); return; }
  const lv = S.settings.niveaux.filter((n) => n.actif || (a.niveaux || []).includes(n.code));
  const u = computeUsage().get(a.id);
  const sousMemo = {};
  dlg.className = 'wide';
  dlg.innerHTML = `
  <div class="dlg-head"><h2 id="ad-h">${esc(a.titre || 'Sans titre')}</h2><button class="icon-btn" data-act="close" aria-label="Fermer">${I.x}</button></div>
  <div class="ad-body">
    <div class="preview" id="ad-preview">${a.fileId ? '' : `<div class="pv-msg"><p class="muted">Cette fiche n’a pas de fichier joint.</p><p style="margin-top:14px"><button class="btn" data-act="ad-attach">Joindre un fichier</button></p></div>`}</div>
    <form class="ad-form" onsubmit="return false">
      <label class="field"><span>Titre</span><input name="titre" value="${esc(a.titre)}"></label>
      <div class="field"><span>Niveaux</span><div class="gm-row">${lv.map((l) => `<button type="button" class="gm" style="--c:${esc(l.couleur)}" data-act="ad-niv" data-code="${l.code}" aria-pressed="${(a.niveaux || []).includes(l.code)}" title="${esc(l.nom)}">${esc(l.code)}</button>`).join('')}</div></div>
      <label class="field"><span>Domaine d’apprentissage</span><select name="domaine">${optionList(S.settings.domaines, a.domaine, 'À préciser')}</select></label>
      <div class="field"><span>Sous-domaines (un ou plusieurs)</span><div id="ad-sous">${sousChipsHTML(a.domaine, a.sousDomaines, 'ad-sous')}</div></div>
      <label class="field"><span>Type d’atelier</span><select name="type">${optionList(S.settings.types, a.type, 'À préciser')}</select></label>
      <div class="field"><span>Années scolaires</span><div class="chip-row">${[...S.settings.annees].sort((x, y) => x.debut.localeCompare(y.debut)).map((y) => `<button type="button" class="toggle" data-act="ad-an" data-id="${y.id}" aria-pressed="${(a.annees || []).includes(y.id)}">${esc(y.nom)}</button>`).join('')}</div></div>
      <div class="field"><span>Périodes</span><div class="chip-row">${S.settings.periodes.map((p) => `<button type="button" class="toggle" data-act="ad-per" data-p="${esc(p)}" aria-pressed="${(a.periodes || []).includes(p)}">${esc(p)}</button>`).join('')}</div></div>
      <label class="field"><span>Objectif</span><textarea name="objectif" rows="2" placeholder="Ce que l’élève apprend">${esc(a.objectif)}</textarea></label>
      <label class="field"><span>Matériel à préparer</span><textarea name="materiel" rows="3" placeholder="Une ligne par élément">${esc(a.materiel)}</textarea></label>
      <label class="field"><span>Déroulement, variantes, remarques</span><textarea name="notes" rows="4">${esc(a.notes)}</textarea></label>
      <label class="field"><span>Mots-clés, séparés par des virgules</span><input name="tags" value="${esc((a.tags || []).join(', '))}" placeholder="automne, album, pâte à modeler"></label>
      <label class="check"><input type="checkbox" name="favori" ${a.favori ? 'checked' : ''}> Favori</label>
      <div class="usage">${u ? `<strong>Utilisé ${plural(u.dates.length, 'fois', 'fois')}</strong> dans les cahiers journaux :<ul>${u.dates.slice(-8).reverse().map((d) => { const j = journalOn(d); return `<li>${j ? `<a href="#journaux/${j.id}" data-act="goto">${esc(fmtShort(d))}</a>` : esc(fmtShort(d))}</li>`; }).join('')}</ul>` : '<span class="muted">Pas encore utilisé dans un cahier journal.</span>'}</div>
      ${a.fileId ? `<p class="file-line">Fichier : ${esc(a.fileName)}${a.pages ? `, ${plural(a.pages, 'page', 'pages')}` : ''}</p>` : ''}
    </form>
  </div>
  <div class="dlg-foot">
    <button class="btn quiet danger" data-act="ad-delete">Supprimer la fiche</button>
    <span class="spacer"></span>
    ${a.fileId ? `<button class="btn" data-act="ad-replace">Remplacer le fichier</button><button class="btn primary" data-act="ad-open">${a.fileKind === 'pdf' || a.fileKind === 'image' ? 'Ouvrir' : 'Ouvrir dans Word'}</button>` : '<button class="btn" data-act="close">Fermer</button>'}
  </div>`;
  if (!dlg.open) dlg.showModal();
  S.onDlgClose = refreshView;
  autogrowAll(dlg);
  if (focusTitle) { const t = $('input[name=titre]', dlg); t.focus(); t.select(); }
  if (a.fileId) renderPreview($('#ad-preview'), a.fileId, a.fileKind);

  dlg.oninput = (e) => {
    const t = e.target; if (!t.name) return;
    if (t.name === 'titre') { a.titre = t.value; $('#ad-h').textContent = t.value || 'Sans titre'; }
    else if (t.name === 'tags') a.tags = t.value.split(',').map((s) => s.trim()).filter(Boolean);
    else if (['objectif', 'materiel', 'notes'].includes(t.name)) { a[t.name] = t.value; autogrow(t); }
    else return;
    saveSoon('ateliers', a);
  };
  dlg.onchange = (e) => {
    const t = e.target;
    if (t.name === 'domaine') { const av = a.domaine; a.domaine = t.value; sousChangeDomaine(a, av, sousMemo); $('#ad-sous').innerHTML = sousChipsHTML(a.domaine, a.sousDomaines, 'ad-sous'); }
    else if (t.name === 'type') a[t.name] = t.value;
    else if (t.name === 'favori') a.favori = t.checked;
    else return;
    saveSoon('ateliers', a);
  };
  dlg.onclick = async (e) => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    switch (b.dataset.act) {
      case 'close': dlg.close(); break;
      case 'goto': dlg.close(); break;
      case 'ad-niv': {
        const c = b.dataset.code; a.niveaux = a.niveaux || [];
        a.niveaux = a.niveaux.includes(c) ? a.niveaux.filter((x) => x !== c) : [...a.niveaux, c];
        b.setAttribute('aria-pressed', a.niveaux.includes(c)); saveSoon('ateliers', a); break;
      }
      case 'ad-per': {
        const p = b.dataset.p; a.periodes = a.periodes || [];
        a.periodes = a.periodes.includes(p) ? a.periodes.filter((x) => x !== p) : [...a.periodes, p];
        b.setAttribute('aria-pressed', a.periodes.includes(p)); saveSoon('ateliers', a); break;
      }
      case 'ad-an': {
        const id = b.dataset.id; a.annees = a.annees || [];
        a.annees = a.annees.includes(id) ? a.annees.filter((x) => x !== id) : [...a.annees, id];
        b.setAttribute('aria-pressed', a.annees.includes(id)); saveSoon('ateliers', a); break;
      }
      case 'ad-sous': a.sousDomaines = sousBascule(a.sousDomaines, b.dataset.sous); b.setAttribute('aria-pressed', a.sousDomaines.includes(b.dataset.sous)); saveSoon('ateliers', a); break;
      case 'ad-open': openStoredFile(a.fileId, a.fileName, a.fileKind); break;
      case 'ad-replace': case 'ad-attach':
        pickFiles(async (files) => { await attachFileToAtelier(a, files[0]); openAtelier(a.id); }, false); break;
      case 'ad-delete':
        if (confirm(`Mettre la fiche « ${a.titre} » et son fichier à la corbeille ? Vous pourrez la restaurer pendant 30 jours.`)) { await deleteAtelier(a); dlg.close(); toast('Fiche mise à la corbeille.'); }
        break;
    }
  };
}
async function attachFileToAtelier(a, file) {
  toast('Import du fichier…', true);
  const old = a.fileId;
  const { id, kind } = await storeFile(file);
  const { thumb, pages } = await makeThumb(file, kind);
  Object.assign(a, { fileId: id, fileKind: kind, fileName: file.name, fileSize: file.size, thumb, pages: pages || null });
  await saveNow('ateliers', a);
  if (old) await dropFile(old);
  diskSyncSoon();
  toast('Fichier enregistré.');
}
async function deleteAtelier(a) {
  await flushSaves(); const refs = []; const touches = [];
  const retirer = (st, o, avant) => { if (refs.length !== avant) touches.push([st, o]); };
  for (const q of S.sequences) { const n = refs.length; for (const se of q.seances || []) se.ateliers = (se.ateliers || []).filter((x) => { if (x.atelierId !== a.id) return true; refs.push({ k: 'seq', id: q.id, s: se.id, en: x }); return false; }); retirer('sequences', q, n); }
  for (const j of S.journaux) { const n = refs.length; for (const c of j.creneaux || []) for (const [k, cell] of Object.entries(c.cells || {})) if ((cell.ateliers || []).includes(a.id)) { refs.push({ k: 'jr', id: j.id, c: c.id, n: k, a: a.id }); cell.ateliers = cell.ateliers.filter((x) => x !== a.id); } retirer('journaux', j, n); }
  for (const pl of S.plannings) { const n = refs.length; for (const k of Object.keys(pl.cells || {})) pl.cells[k] = pl.cells[k].filter((x) => { if (x.atelierId !== a.id) return true; refs.push({ k: 'pl', id: pl.id, c: k, en: x }); return false; }); retirer('plannings', pl, n); }
  for (const r of S.rotations) { const n = refs.length; for (const [k, cell] of Object.entries(r.cells || {})) if (cell.atelierId === a.id) { refs.push({ k: 'rot', id: r.id, c: k, a: a.id }); cell.atelierId = null; } retirer('rotations', r, n); }
  await corbeilleMettre({ type: 'Atelier', titre: a.titre, objets: [{ st: 'ateliers', o: a }], refs });
  S.ateliers = S.ateliers.filter((x) => x.id !== a.id); await DB.del('ateliers', a.id);
  for (const [st, o] of touches) await saveNow(st, o);
}

/* =====================================================================
   Sélecteur d'atelier (cahier journal, rotations)
   ===================================================================== */
function openPicker(niveau, onPick) {
  const lv = activeLevels();
  const st = { q: '', sous: [], niv: niveau && levelOf(niveau) ? [niveau] : lv.map((l) => l.code) };
  dlg2.className = 'pick';
  dlg2.style.width = '';
  dlg2.innerHTML = `
  <div class="dlg-head"><h2>Choisir un atelier</h2><button class="icon-btn" data-act="close" aria-label="Fermer">${I.x}</button></div>
  <div class="dlg-body picker">
    <input type="search" id="pk-q" placeholder="Rechercher un atelier…" aria-label="Rechercher">
    <div class="gm-row">${lv.map((l) => `<button class="gm" style="--c:${esc(l.couleur)}" data-act="pk-niv" data-code="${l.code}" aria-pressed="${st.niv.includes(l.code)}">${esc(l.code)}</button>`).join('')}</div>
    <div id="pk-sous" class="sd-boite"></div>
    <div class="pk-list" id="pk-list"></div>
  </div>`;
  const render = () => {
    const words = norm(st.q).split(/\s+/).filter(Boolean);
    const all = st.niv.length === lv.length;
    const list = S.ateliers.filter((a) => {
      if (!all && !(a.niveaux || []).some((c) => st.niv.includes(c))) return false;
      if (!sousOK(a, st.sous)) return false;
      if (words.length) { const hay = norm([a.titre, (a.tags || []).join(' '), a.domaine, sousTexte(a)].join(' ')); if (!words.every((w) => hay.includes(w))) return false; }
      return true;
    }).sort((a, b) => a.titre.localeCompare(b.titre, 'fr', { sensitivity: 'base' }));
    $('#pk-list').innerHTML = list.length ? list.map((a) => `<button class="pk-item" data-pick="${a.id}"><span class="pk-th">${a.thumb ? `<img src="${a.thumb}" alt="">` : esc(KIND_LABEL[a.fileKind] || 'Fiche')}</span><span><strong>${esc(a.titre)}</strong><small>${(a.niveaux || []).map((c) => gm(c, 'sm')).join('')} ${esc(a.domaine || '')}${sousTexte(a) ? ' · ' + esc(sousTexte(a)) : ''}</small></span></button>`).join('')
      : `<p class="muted" style="padding:14px 6px">${S.ateliers.length ? 'Aucun atelier trouvé.' : 'Votre bibliothèque est vide : ajoutez d’abord des fiches dans l’onglet Ateliers.'}</p>`;
  };
  render(); sousFiltre($('#pk-sous'), () => '', () => st.sous, (l) => { st.sous = l; render(); });
  dlg2.showModal();
  focusSearch($('#pk-q'));
  dlg2.oninput = (e) => { if (e.target.id === 'pk-q') { st.q = e.target.value; render(); } };
  dlg2.onclick = (e) => {
    const p = e.target.closest('[data-pick]');
    if (p) { dlg2.close(); onPick(p.dataset.pick); return; }
    const b = e.target.closest('[data-act]'); if (!b) return;
    if (b.dataset.act === 'close') dlg2.close();
    if (b.dataset.act === 'pk-niv') {
      const c = b.dataset.code; const all = lv.map((l) => l.code);
      if (st.niv.length === all.length) st.niv = [c];
      else if (st.niv.includes(c)) st.niv = st.niv.filter((x) => x !== c);
      else st.niv.push(c);
      if (!st.niv.length) st.niv = all;
      $$('[data-act="pk-niv"]', dlg2).forEach((x) => x.setAttribute('aria-pressed', st.niv.includes(x.dataset.code)));
      render();
    }
  };
}


/* =====================================================================
   Cahiers journaux : données
   ===================================================================== */
const LEVEL_KEYS = ['TPS', 'PS', 'MS', 'GS'];
function cellOf(c, k) {
  c.cells = c.cells || {};
  if (!c.cells[k]) c.cells[k] = { texte: '', ateliers: [] };
  if (!c.cells[k].ateliers) c.cells[k].ateliers = [];
  return c.cells[k];
}
function creneau(debut, fin, moment, commun, texte = '', parNiveau = {}) {
  const cells = { commun: { texte: commun ? texte : '', ateliers: [] } };
  for (const k of LEVEL_KEYS) cells[k] = { texte: parNiveau[k] || '', ateliers: [] };
  return { id: uid(), debut, fin, moment, commun, cells };
}
function defaultCreneaux() {
  return [
    creneau('08:20', '08:50', 'Accueil', true, 'Accueil échelonné, jeux calmes, étiquettes prénoms'),
    creneau('08:50', '09:20', 'Regroupement', true, 'Rituels : appel, date, météo. Comptine. Vocabulaire du corpus en cours.'),
    creneau('09:20', '10:05', 'Ateliers', false),
    creneau('10:05', '10:35', 'Récréation', true),
    creneau('10:35', '11:15', 'Activités physiques', true),
    creneau('11:15', '11:30', 'Lecture offerte', true, 'Lecture d’album'),
    creneau('13:20', '15:00', 'Début d’après-midi', false, '', { PS: 'Sieste', MS: 'Temps calme, puis ateliers', GS: 'Phonologie, puis ateliers' }),
    creneau('15:00', '15:30', 'Récréation', true),
    creneau('15:30', '16:20', 'Ateliers et bilan de la journée', false),
  ];
}
const modele = () => S.journaux.find((j) => j.estModele && !j.jourSemaine) || S.journaux.find((j) => j.estModele);
/* emploi du temps : une journée type propre à un jour de la semaine (sinon, la journée type commune) */
const JOURS_NOMS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const dayModel = (wd) => S.journaux.find((j) => j.estModele && j.jourSemaine === wd) || null;
const modeleFor = (iso) => (isISO(iso) && dayModel(parseISO(iso).getDay())) || modele();
const modelLabel = (j) => (j.jourSemaine ? `Journée type du ${JOURS_NOMS[j.jourSemaine]}` : 'Journée type');
const journalOn = (iso) => S.journaux.find((j) => !j.estModele && j.date === iso);
const datedJournals = () => S.journaux.filter((j) => !j.estModele).sort((a, b) => (a.date || '').localeCompare(b.date || ''));
function newModel() {
  return { id: 'modele', estModele: true, kind: 'grille', date: null, titre: 'Journée type', creneaux: defaultCreneaux(), materiel: '', bilan: '', demain: '', createdAt: Date.now(), updatedAt: 0 };
}
async function cloneJournal(src, date, { garderAteliers = true, viderBilan = true, viderTextes = false } = {}) {
  const j = JSON.parse(JSON.stringify(src));
  j.id = uid(); j.date = date; j.estModele = false; j.kind = src.kind || 'grille';
  if (src.estModele) j.titre = '';
  for (const c of j.creneaux || []) {
    c.id = uid();
    for (const cell of Object.values(c.cells || {})) {
      delete cell.retires;
      if (!garderAteliers) { cell.ateliers = []; delete cell.enc; delete cell.encPlan; delete cell.dePlan; }
      if (viderTextes) cell.texte = '';
    }
  }
  if (viderBilan) { j.bilan = ''; j.demain = ''; }
  if (j.kind === 'fichier' && src.fileId) {
    const f = await DB.get('files', src.fileId);
    if (f) { const nf = { ...f, id: uid() }; await DB.put('files', nf); j.fileId = nf.id; }
  }
  j.createdAt = j.updatedAt = Date.now();
  return j;
}
async function addJournal(j) { await DB.put('journaux', j); S.journaux.push(j); if (j.kind === 'fichier') diskSyncSoon(); return j; }
async function createJournalFromModel(date, mode) {
  const existing = journalOn(date);
  if (existing) return existing;
  const j = await cloneJournal(modeleFor(date), date, { garderAteliers: mode === 'modele', viderTextes: mode === 'horaires' });
  const p = planFor(date); if (p && j.kind !== 'fichier') prefillJournal(j, p);
  return addJournal(j);
}
function defaultNewDate() {
  let d = todayISO();
  if (isClassDay(d) && !journalOn(d)) return d;
  for (let i = 0; i < 60; i++) { d = nextClassDay(d); if (!journalOn(d)) return d; }
  return nextClassDay(todayISO());
}
async function importJournals(files) {
  const list = Array.from(files);
  let last = null;
  for (let i = 0; i < list.length; i++) {
    const file = list[i];
    toast(`Import ${i + 1} sur ${list.length} : ${file.name}`, true);
    try {
      const { id, kind } = await storeFile(file);
      const j = {
        id: uid(), estModele: false, kind: 'fichier', date: guessDate(file.name) || todayISO(), titre: guessDate(file.name) ? '' : titleFromName(file.name),
        fileId: id, fileName: file.name, fileKind: kind, creneaux: [], materiel: '', bilan: '', demain: '',
        createdAt: Date.now(), updatedAt: Date.now(),
      };
      await addJournal(j); last = j;
    } catch (e) { console.error(e); toast(`Échec de l’import de ${file.name}`); }
  }
  if (!last) return;
  toast(list.length > 1 ? `${plural(list.length, 'cahier journal importé', 'cahiers journaux importés')}. Vérifiez leur date.` : 'Cahier journal importé. Vérifiez sa date.');
  if (location.hash === '#journaux/' + last.id) routes.journaux(last.id); else location.hash = '#journaux/' + last.id;
}

/* =====================================================================
   Cahiers journaux : vue
   ===================================================================== */
routes.journaux = function viewJournaux(id) {
  main.innerHTML = `
  <header class="page-head">
    <h1>Cahiers journaux</h1>
    <div class="actions">
      <button class="btn quiet" data-act="j-import">Importer un PDF ou un Word</button>
      <a class="btn quiet" href="#remplacant">Cahier pour remplaçant</a>
      <button class="btn primary" data-act="j-new">${I.plus} Nouveau cahier journal</button>
    </div>
  </header>
  <div class="jr-layout">
    <aside class="jr-list" aria-label="Liste des cahiers journaux">
      <input type="search" id="jr-q" placeholder="Rechercher (date, thème, atelier…)" value="${esc(S.ui.jq)}" aria-label="Rechercher un cahier journal">
      <div id="jr-items"></div>
    </aside>
    <section id="jr-editor" aria-live="off"></section>
  </div>`;
  let j = id && S.journaux.find((x) => x.id === id);
  if (!j) j = journalOn(todayISO()) || datedJournals().filter((x) => x.date >= todayISO())[0] || datedJournals().slice(-1)[0] || modele();
  S.ctx.journal = j;
  renderJournalList();
  renderJournalEditor(j);
  main.oninput = (e) => { if (e.target.id === 'jr-q') { S.ui.jq = e.target.value; renderJournalList(); } };
  main.onclick = journalListClicks;
};
async function journalListClicks(e) {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const act = b.dataset.act;
  if (act === 'j-new') newJournalDialog();
  else if (act === 'j-import') pickFiles(importJournals);
  else if (act === 'dup-week') duplicateWeek(b.dataset.lundi);
}
function journalSearchText(j) {
  const parts = [fmtLong(j.date), j.titre, j.bilan, j.materiel, j.demain, j.fileName];
  for (const c of j.creneaux || []) { parts.push(c.moment); for (const cell of Object.values(c.cells || {})) { parts.push(cell.texte); for (const id of cell.ateliers || []) parts.push((findAtelier(id) || {}).titre); } }
  return norm(parts.join(' '));
}
function renderJournalList() {
  const box = $('#jr-items'); if (!box) return;
  const active = S.ctx.journal && S.ctx.journal.id;
  const words = norm(S.ui.jq).split(/\s+/).filter(Boolean);
  const list = datedJournals().filter((j) => !words.length || words.every((w) => journalSearchText(j).includes(w)));
  const entries = list.map((j) => {
    const l = isISO(j.date) ? mondayOf(j.date) : '';
    return { ...datedEntry(j.date), id: j.id, sort: j.date || '', group: l,
      groupHTML: `<div class="jr-week-head tr-week"><span>${l ? 'Semaine du ' + esc(fmtDM(l)) : 'Sans date'}</span>${l ? `<button class="add-link" data-act="dup-week" data-lundi="${l}" title="Copier tous les cahiers de cette semaine sur la semaine suivante">Dupliquer</button>` : ''}</div>`,
      html: `<a class="jr-item ${j.id === active ? 'active' : ''}" href="#journaux/${j.id}"><strong>${esc(fmtShort(j.date))}</strong>${j.kind === 'fichier' ? `<span class="tag">${esc(KIND_LABEL[j.fileKind] || 'Fichier')}</span>` : ''}${j.titre ? `<small>${esc(j.titre)}</small>` : ''}</a>` };
  });
  const m = modele();
  watchTree(box);
  box.innerHTML = `
    <a class="jr-item model ${m.id === active ? 'active' : ''}" href="#journaux/${m.id}"><strong>Journée type</strong><small>Le modèle des nouveaux cahiers</small></a>
    ${S.journaux.filter((x) => x.estModele && x.jourSemaine).sort((a, b) => a.jourSemaine - b.jourSemaine).map((x) => `<a class="jr-item model day ${x.id === active ? 'active' : ''}" href="#journaux/${x.id}"><strong>${esc(cap(JOURS_NOMS[x.jourSemaine]))}</strong><small>Journée type de ce jour</small></a>`).join('')}
    ${treeHTML('journaux', entries, { activeId: active, openAll: words.length > 0 })}
    ${list.length ? '' : `<p class="muted" style="padding:10px 4px">${S.ui.jq ? 'Aucun résultat.' : 'Aucun cahier journal pour l’instant. Créez le premier à partir de la journée type.'}</p>`}`;
}
let listTimer = null;
function saveJournal(j, listToo) {
  saveSoon('journaux', j);
  if (listToo) { clearTimeout(listTimer); listTimer = setTimeout(renderJournalList, 500); }
}
function noteField(key, label, j) {
  return `<label class="field"><span>${esc(label)}</span><textarea data-note="${key}" rows="4">${esc(j[key] || '')}</textarea></label>`;
}
function journalTableHTML(j) {
  const lv = activeLevels();
  return `<div class="cj-wrap"><table class="cj">
    <colgroup><col class="c-h"><col class="c-m">${lv.map(() => '<col>').join('')}<col class="c-a"></colgroup>
    <thead><tr>
      <th><div class="th-plain">Horaire</div></th><th><div class="th-plain">Moment</div></th>
      ${lv.map((l) => `<th style="--c:${esc(l.couleur)}"><div class="lvh">${gm(l.code, 'sm')}${esc(l.nom)}</div></th>`).join('')}
      <th><span class="sr">Actions</span></th>
    </tr></thead>
    <tbody>${(j.creneaux || []).map((c) => rowHTML(c, lv)).join('')}</tbody>
  </table></div>
  <button class="btn small add-row" data-act="row-add">${I.plus} Ajouter un créneau</button>`;
}
function rowHTML(c, lv) {
  return `<tr data-cid="${c.id}">
    <td class="td-h"><input type="time" data-f="debut" value="${esc(c.debut || '')}" aria-label="Début"><input type="time" data-f="fin" value="${esc(c.fin || '')}" aria-label="Fin"></td>
    <td class="td-m"><textarea data-f="moment" rows="1" placeholder="Moment" aria-label="Moment de la journée">${esc(c.moment || '')}</textarea>
      <label class="mini-check"><input type="checkbox" data-act="row-commun" ${c.commun ? 'checked' : ''}> Tous ensemble</label></td>
    ${c.commun
      ? `<td colspan="${lv.length}" class="td-commun">${cellHTML(c, 'commun', 'Activité commune à tous les niveaux')}</td>`
      : lv.map((l) => `<td class="td-l" style="--c:${esc(l.couleur)}">${cellHTML(c, l.code, l.code + ' : activité, groupe, consigne…')}</td>`).join('')}
    <td class="td-a"><div class="row-tools">
      <button class="icon-btn" data-act="row-up" title="Monter" aria-label="Monter le créneau">${I.up}</button>
      <button class="icon-btn" data-act="row-down" title="Descendre" aria-label="Descendre le créneau">${I.down}</button>
      <button class="icon-btn" data-act="row-dup" title="Dupliquer le créneau" aria-label="Dupliquer le créneau">${I.copy}</button>
      <button class="icon-btn" data-act="row-del" title="Supprimer le créneau" aria-label="Supprimer le créneau">${I.trash}</button>
    </div></td>
  </tr>`;
}
function cellHTML(c, k, ph) {
  const cell = cellOf(c, k);
  return `<textarea data-f="txt" data-k="${k}" rows="2" placeholder="${esc(ph)}" aria-label="${esc(ph)}">${esc(cell.texte)}</textarea>
    <div class="chips">${cell.ateliers.map((id) => chipHTML(id, k, cell)).join('')}<button class="add-link" data-act="link-atelier" data-k="${k}">+ atelier</button></div>`;
}
function chipHTML(id, k, cell) {
  const a = findAtelier(id); if (!a) return '';
  const enc = (cell && cell.enc && cell.enc[id]) || '';
  const fromPlan = !!(cell && (cell.dePlan || []).includes(id));
  return `<span class="chip${fromPlan ? ' chip-plan' : ''}"${fromPlan ? ' title="Repris de la planification de la semaine"' : ''}><button class="chip-open" data-act="chip-open" data-aid="${id}" title="Voir l’atelier">${esc(a.titre)}</button><button class="chip-enc" data-act="chip-enc" data-aid="${id}" data-k="${k}" data-e="${enc}" title="Encadrement : cliquez pour changer">${esc(enc ? plEnc(enc)[1] : '+ encadrement')}</button><button class="chip-x" data-act="chip-del" data-aid="${id}" data-k="${k}" aria-label="Retirer ${esc(a.titre)}">${I.x}</button></span>`;
}
function renderJournalEditor(j) {
  const ed = $('#jr-editor'); if (!ed) return;
  S.ctx.journal = j;
  const isFile = j.kind === 'fichier';
  ed.innerHTML = `
  <div class="ed-head">
    <div class="ed-title">
      ${j.estModele
        ? (j.jourSemaine ? `<h2 class="ed-date">${esc(modelLabel(j))}</h2><p class="muted">Point de départ des cahiers journaux du ${JOURS_NOMS[j.jourSemaine]}. Les autres jours partent de la journée type commune. <a href="#edt">Voir l’emploi du temps de la semaine</a></p>` : '<h2 class="ed-date">Journée type</h2><p class="muted">Point de départ de chaque nouveau cahier journal : horaires, rituels, activités qui reviennent. Modifiez-la comme une journée normale. Un jour de la semaine peut avoir sa propre journée type : voir l’<a href="#edt">emploi du temps</a>.</p>')
        : `<h2 class="ed-date" id="ed-date-label">${esc(fmtLong(j.date))}</h2>
           <div class="ed-meta"><label class="inline">Date <input type="date" data-jf="date" value="${esc(j.date || '')}"></label>${isFile ? `<span>Fichier : ${esc(j.fileName || '')}</span>` : ''}${(() => { const h = isISO(j.date) && horsClasse(j.date); return h ? `<span class="off-tag" title="Selon le calendrier scolaire">${esc(h.nom)}</span>` : ''; })()}</div>
           <input class="ed-theme" data-jf="titre" value="${esc(j.titre || '')}" placeholder="Thème, projet ou événement du jour (facultatif)" aria-label="Thème du jour">`}
    </div>
    <div class="actions">
      ${j.estModele ? '' : `<a class="btn" href="#remplacant/${esc(j.date)}" title="Un document à laisser en cas d’absence">Pour un remplaçant</a>`}
      ${j.estModele || isFile ? '' : `<a class="btn primary" href="#journee/${esc(j.date)}" title="Le cahier du jour en grand, avec le créneau en cours mis en avant">Mode journée</a>`}
      ${j.estModele ? '' : `<button class="btn" data-act="j-dup">${I.copy} Dupliquer</button>`}
      ${isFile
        ? `<button class="btn" data-act="j-replace">Remplacer le fichier</button><button class="btn primary" data-act="j-open">${j.fileKind === 'pdf' || j.fileKind === 'image' ? 'Ouvrir' : 'Ouvrir dans Word'}</button>`
        : '<button class="btn" data-act="j-print">Imprimer</button><button class="btn" data-act="j-word">Exporter en Word</button>'}
      ${!j.estModele && !isFile ? '<button class="btn quiet" data-act="j-setmodel">En faire la journée type</button>' : ''}
      ${j.estModele ? (j.jourSemaine ? '<button class="btn quiet danger" data-act="j-dropday">Revenir à la journée type commune</button>' : '<button class="btn quiet" data-act="j-resetmodel">Revenir à la journée type d’origine</button>') : '<button class="btn quiet danger" data-act="j-del">Supprimer</button>'}
    </div>
  </div>
  ${isFile || j.estModele ? '' : planNoteHTML(j)}
  ${isFile ? '<div class="preview jr-preview" id="jr-preview"></div>' : journalTableHTML(j)}
  <div class="cj-notes">
    ${noteField('materiel', 'Matériel à préparer', j)}
    ${noteField('bilan', 'Bilan et observations', j)}
    ${noteField('demain', 'Pour demain', j)}
  </div>
  <p class="save-line" id="save-status" aria-live="polite"></p>`;
  autogrowAll(ed);
  if (isFile) renderPreview($('#jr-preview'), j.fileId, j.fileKind);
  $$('.jr-item', main).forEach((x) => x.classList.toggle('active', x.getAttribute('href') === '#journaux/' + j.id));

  ed.oninput = (e) => {
    const t = e.target;
    if (t.dataset.jf) {
      if (t.dataset.jf === 'date') { if (!isISO(t.value)) return; j.date = t.value; $('#ed-date-label').textContent = fmtLong(t.value); }
      else j[t.dataset.jf] = t.value;
      saveJournal(j, true); return;
    }
    if (t.dataset.note) { j[t.dataset.note] = t.value; autogrow(t); saveJournal(j); return; }
    const tr = t.closest('tr[data-cid]'); if (!tr) return;
    const c = j.creneaux.find((x) => x.id === tr.dataset.cid); if (!c) return;
    if (t.dataset.f === 'txt') cellOf(c, t.dataset.k).texte = t.value;
    else if (t.dataset.f) c[t.dataset.f] = t.value;
    else return;
    autogrow(t); saveJournal(j);
  };
  ed.onchange = (e) => {
    const t = e.target;
    if (t.dataset.act === 'row-commun') {
      const c = j.creneaux.find((x) => x.id === t.closest('tr').dataset.cid);
      edtBascule(c, t.checked); saveJournal(j); renderJournalEditor(j);
    }
    if (t.dataset.jf === 'date' && journalOn(j.date) && journalOn(j.date) !== j) toast('Attention : un autre cahier journal existe déjà à cette date.');
  };
  ed.onclick = async (e) => {
    const b = e.target.closest('[data-act]'); if (!b || b.dataset.act === 'row-commun') return;
    const act = b.dataset.act;
    const tr = b.closest('tr[data-cid]');
    const idx = tr ? j.creneaux.findIndex((x) => x.id === tr.dataset.cid) : -1;
    const c = idx >= 0 ? j.creneaux[idx] : null;
    switch (act) {
      case 'row-add': {
        const lastC = j.creneaux[j.creneaux.length - 1];
        j.creneaux.push(creneau(lastC ? lastC.fin : '', '', '', false));
        saveJournal(j); renderJournalEditor(j);
        const rows = $$('tr[data-cid]', ed); const r = rows[rows.length - 1]; if (r) $('textarea[data-f=moment]', r).focus();
        break;
      }
      case 'row-up': if (idx > 0) { [j.creneaux[idx - 1], j.creneaux[idx]] = [j.creneaux[idx], j.creneaux[idx - 1]]; saveJournal(j); renderJournalEditor(j); } break;
      case 'row-down': if (idx >= 0 && idx < j.creneaux.length - 1) { [j.creneaux[idx + 1], j.creneaux[idx]] = [j.creneaux[idx], j.creneaux[idx + 1]]; saveJournal(j); renderJournalEditor(j); } break;
      case 'row-dup': { const copy = JSON.parse(JSON.stringify(c)); copy.id = uid(); j.creneaux.splice(idx + 1, 0, copy); saveJournal(j); renderJournalEditor(j); break; }
      case 'row-del': {
        const hasContent = Object.values(c.cells || {}).some((x) => (x.texte || '').trim() || (x.ateliers || []).length);
        if (!hasContent || confirm(`Supprimer le créneau « ${c.moment || 'sans titre'} » ?`)) { j.creneaux.splice(idx, 1); saveJournal(j); renderJournalEditor(j); }
        break;
      }
      case 'link-atelier': {
        const k = b.dataset.k;
        openPicker(k === 'commun' ? null : k, (aid) => { const cell = cellOf(c, k); if (!cell.ateliers.includes(aid)) cell.ateliers.push(aid); saveJournal(j); renderJournalEditor(j); });
        break;
      }
      case 'chip-open': openAtelier(b.dataset.aid); break;
      case 'chip-del': { const cell = cellOf(c, b.dataset.k); cell.ateliers = cell.ateliers.filter((x) => x !== b.dataset.aid); if (cell.enc) delete cell.enc[b.dataset.aid]; if (cell.encPlan) delete cell.encPlan[b.dataset.aid]; if ((cell.dePlan || []).includes(b.dataset.aid)) { cell.dePlan = cell.dePlan.filter((x) => x !== b.dataset.aid); cell.retires = [...new Set([...(cell.retires || []), b.dataset.aid])]; } saveJournal(j); renderJournalEditor(j); break; }
      case 'chip-enc': {
        const cell = cellOf(c, b.dataset.k); cell.enc = cell.enc || {};
        const i = PL_ENC.findIndex((x) => x[0] === (cell.enc[b.dataset.aid] || '')); const nx = PL_ENC[(i + 1) % PL_ENC.length][0];
        if (nx) cell.enc[b.dataset.aid] = nx; else delete cell.enc[b.dataset.aid];
        saveJournal(j); renderJournalEditor(j); break;
      }
      case 'j-plan-apply': {
        const p = planFor(j.date); if (!p) break;
        const r = prefillJournal(j, p); await saveNow('journaux', j); renderJournalEditor(j);
        toast(`Cahier mis à jour avec la planification${planChangeText(r)}.`); break;
      }
      case 'j-dup': duplicateJournalDialog(j); break;
      case 'j-print': await flushSaves(); printJournal(j); break;
      case 'j-word': await flushSaves(); exportJournalWord(j); break;
      case 'j-open': openStoredFile(j.fileId, j.fileName, j.fileKind); break;
      case 'j-replace': pickFiles(async (files) => {
        const old = j.fileId; const { id, kind } = await storeFile(files[0]);
        Object.assign(j, { fileId: id, fileKind: kind, fileName: files[0].name });
        await saveNow('journaux', j); if (old) await dropFile(old); diskSyncSoon();
        renderJournalEditor(j); renderJournalList(); toast('Fichier remplacé.');
      }, false); break;
      case 'j-dropday':
        if (confirm(`Supprimer la journée type du ${JOURS_NOMS[j.jourSemaine]} ? Les prochains cahiers de ce jour partiront de la journée type commune.`)) {
          await flushSaves(); await corbeilleMettre({ type: 'Journée type', titre: modelLabel(j), objets: [{ st: 'journaux', o: j }] }); await DB.del('journaux', j.id); S.journaux = S.journaux.filter((x) => x !== j);
          location.hash = '#edt';
        }
        break;
      case 'j-setmodel':
        if (confirm(`Remplacer la ${modelLabel(modeleFor(j.date)).toLowerCase()} par l’organisation de cette journée ? Les prochains cahiers journaux partiront de celle-ci.`)) {
          const m = modeleFor(j.date);
          m.creneaux = JSON.parse(JSON.stringify(j.creneaux)).map((x) => ({ ...x, id: uid() }));
          m.materiel = j.materiel || '';
          await saveNow('journaux', m); toast(`${modelLabel(m)} mise à jour.`);
        }
        break;
      case 'j-resetmodel':
        if (confirm('Remplacer la journée type actuelle par la journée type proposée au départ ?')) { j.creneaux = defaultCreneaux(); await saveNow('journaux', j); renderJournalEditor(j); }
        break;
      case 'j-del':
        if (confirm(`Mettre le cahier journal du ${fmtLong(j.date).toLowerCase()} à la corbeille ? Vous pourrez le restaurer pendant 30 jours.`)) {
          await flushSaves();
          await corbeilleMettre({ type: 'Cahier journal', titre: [fmtLong(j.date), j.titre].filter(Boolean).join(' · '), objets: [{ st: 'journaux', o: j }] });
          await DB.del('journaux', j.id);
          S.journaux = S.journaux.filter((x) => x !== j);
          toast('Cahier journal mis à la corbeille.');
          S.ctx.journal = null;
          if (location.hash === '#journaux') routes.journaux(null); else location.hash = '#journaux';
        }
        break;
    }
  };
}

/* Dialogue : nouveau cahier journal */
function newJournalDialog() {
  const def = defaultNewDate();
  const list = datedJournals().reverse();
  dlg.className = ''; dlg.style.width = '';
  dlg.innerHTML = `
  <div class="dlg-head"><h2>Nouveau cahier journal</h2><button class="icon-btn" data-act="close" aria-label="Fermer">${I.x}</button></div>
  <div class="dlg-body stack">
    <label class="field"><span>Date</span><input type="date" id="nj-date" value="${def}"></label>
    <p class="warn" id="nj-warn" hidden></p>
    <fieldset class="field stack" style="gap:8px"><legend>Point de départ</legend>
      <label class="radio"><input type="radio" name="nj-src" value="modele" checked> La journée type de ce jour (emploi du temps), avec ses contenus</label>
      <label class="radio"><input type="radio" name="nj-src" value="horaires"> La journée type de ce jour, horaires seulement</label>
      <label class="radio"><input type="radio" name="nj-src" value="copie" ${list.length ? '' : 'disabled'}> La copie d’un cahier journal existant</label>
      <select id="nj-copy" ${list.length ? '' : 'disabled'} aria-label="Cahier journal à copier">${list.map((j) => `<option value="${j.id}">${esc(fmtLong(j.date))}${j.titre ? ' – ' + esc(j.titre) : ''}</option>`).join('')}</select>
    </fieldset>
  </div>
  <div class="dlg-foot"><span class="spacer"></span><button class="btn" data-act="close">Annuler</button><button class="btn primary" data-act="nj-create">Créer le cahier journal</button></div>`;
  dlg.showModal();
  S.onDlgClose = null;
  const warn = () => { const d = $('#nj-date').value; const ex = isISO(d) && journalOn(d); const w = $('#nj-warn'); w.hidden = !ex; if (ex) w.textContent = 'Un cahier journal existe déjà à cette date : il sera ouvert.'; };
  warn();
  dlg.oninput = (e) => { if (e.target.id === 'nj-date') warn(); if (e.target.id === 'nj-copy') $('input[value=copie]', dlg).checked = true; };
  dlg.onchange = null;
  dlg.onclick = async (e) => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    if (b.dataset.act === 'close') { dlg.close(); return; }
    if (b.dataset.act === 'nj-create') {
      const date = $('#nj-date').value;
      if (!isISO(date)) { toast('Choisissez une date.'); return; }
      const ex = journalOn(date);
      if (ex) { dlg.close(); location.hash = '#journaux/' + ex.id; return; }
      const src = $('input[name=nj-src]:checked', dlg).value;
      let j;
      if (src === 'copie') { const from = S.journaux.find((x) => x.id === $('#nj-copy').value); j = await addJournal(await cloneJournal(from, date, {})); }
      else j = await createJournalFromModel(date, src);
      dlg.close();
      location.hash = '#journaux/' + j.id;
    }
  };
}

/* Dialogue : dupliquer un cahier journal */
function duplicateJournalDialog(j) {
  const def = nextClassDay(j.date);
  dlg.className = ''; dlg.style.width = '';
  dlg.innerHTML = `
  <div class="dlg-head"><h2>Dupliquer le cahier journal</h2><button class="icon-btn" data-act="close" aria-label="Fermer">${I.x}</button></div>
  <div class="dlg-body stack">
    <p class="muted">Copie du ${esc(fmtLong(j.date).toLowerCase())}.</p>
    <label class="field"><span>Date de la copie</span><input type="date" id="dj-date" value="${def}"></label>
    <p class="warn" id="dj-warn" hidden>Un cahier journal existe déjà à cette date. La copie sera créée quand même.</p>
    ${j.kind === 'fichier' ? '<p class="muted">Le fichier est copié lui aussi : téléchargez la copie, modifiez-la dans Word, puis utilisez « Remplacer le fichier ».</p>'
      : `<label class="check"><input type="checkbox" id="dj-at" checked> Garder les ateliers liés</label>
         <label class="check"><input type="checkbox" id="dj-txt"> Vider les textes des créneaux (garder seulement les horaires)</label>`}
    <label class="check"><input type="checkbox" id="dj-clear" checked> Vider « Bilan et observations » et « Pour demain »</label>
  </div>
  <div class="dlg-foot"><span class="spacer"></span><button class="btn" data-act="close">Annuler</button><button class="btn primary" data-act="dj-go">Dupliquer</button></div>`;
  dlg.showModal();
  S.onDlgClose = null;
  const warn = () => { const d = $('#dj-date').value; $('#dj-warn').hidden = !(isISO(d) && journalOn(d)); };
  warn();
  dlg.oninput = (e) => { if (e.target.id === 'dj-date') warn(); };
  dlg.onchange = null;
  dlg.onclick = async (e) => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    if (b.dataset.act === 'close') { dlg.close(); return; }
    if (b.dataset.act === 'dj-go') {
      const date = $('#dj-date').value;
      if (!isISO(date)) { toast('Choisissez une date.'); return; }
      await flushSaves();
      const n = await addJournal(await cloneJournal(j, date, {
        garderAteliers: $('#dj-at') ? $('#dj-at').checked : true,
        viderTextes: $('#dj-txt') ? $('#dj-txt').checked : false,
        viderBilan: $('#dj-clear').checked,
      }));
      dlg.close();
      toast(`Copie créée pour le ${fmtDay(date).toLowerCase()}.`);
      location.hash = '#journaux/' + n.id;
    }
  };
}
async function duplicateWeek(lundi) {
  await flushSaves();
  const items = datedJournals().filter((j) => isISO(j.date) && mondayOf(j.date) === lundi);
  if (!items.length) return;
  const target = addDays(lundi, 7);
  if (!confirm(`Copier les ${plural(items.length, 'cahier journal', 'cahiers journaux')} de la semaine du ${fmtDM(lundi)} sur la semaine du ${fmtDM(target)} ?\nLes bilans et « Pour demain » seront vidés ; les jours déjà remplis ne seront pas touchés.`)) return;
  let n = 0, skip = 0, first = null;
  for (const j of items) {
    const d = addDays(j.date, 7);
    if (journalOn(d)) { skip++; continue; }
    const c = await addJournal(await cloneJournal(j, d, {}));
    if (!first) first = c; n++;
  }
  toast(`${plural(n, 'cahier journal créé', 'cahiers journaux créés')} pour la semaine du ${fmtDM(target)}.${skip ? ` ${plural(skip, 'jour était', 'jours étaient')} déjà rempli${skip > 1 ? 's' : ''}.` : ''}`);
  if (first) location.hash = '#journaux/' + first.id; else renderJournalList();
}

/* =====================================================================
   Impression et export Word
   ===================================================================== */
const PR_CSS = `
.pr{font-family:Arial,Helvetica,sans-serif;color:#000;font-size:9.5pt;line-height:1.3}
.pr table{border-collapse:collapse;width:100%}
.pr-head td{border:0;padding:0 0 6pt 0;vertical-align:bottom}
.pr-title{font-size:15pt;font-weight:bold}
.pr-sub{font-size:11pt;margin-top:2pt}
.pr-class{text-align:right;font-size:9pt}
.pr-t{table-layout:fixed;margin-top:4pt}
.pr-t th,.pr-t td{border:0.75pt solid #808080;padding:3pt 4pt;vertical-align:top;text-align:left}
.pr-t th{font-size:10pt;background:#f3f3f3}
.pr-t ul{margin:2pt 0 0 0;padding-left:11pt}
.pr-t li{margin:0}
.pr-h{width:50pt;white-space:nowrap;font-weight:bold}
.pr-m{width:88pt;font-weight:bold}
.pr-notes{margin-top:8pt;table-layout:fixed}
.pr-notes th,.pr-notes td{border:0.75pt solid #808080;padding:3pt 4pt;vertical-align:top;text-align:left}
.pr-notes td{height:54pt}
.pr-g{width:110pt;font-weight:bold}
.pl-e{margin:0 0 3pt 0;padding:1pt 0 1pt 4pt}
.pr-ph{width:82pt;font-weight:bold}
.pg-d{font-size:11.5pt;font-weight:bold;margin:12pt 0 3pt 0;page-break-after:avoid}
.pg-t{margin-top:2pt}
.pg-t tr{page-break-inside:avoid}
.pg-sh{width:100pt;font-weight:bold}
.pg-sq{width:110pt}
.pg-dt{font-weight:normal;font-size:8pt}
.pg-p{margin:0 0 3pt 0;padding:1.5pt 4pt;border-radius:3pt}
.pg-s{margin:2pt 0 0 0;font-style:italic;color:#444444}
.pg-dr{background:#eeeeee;font-weight:bold;font-size:10pt}
.pg-ref{margin-top:10pt;font-size:8pt;color:#555555}
.pg-sr{background:#f6f6f6;font-weight:bold;font-style:italic}
.pg-gc{font-weight:normal;font-style:italic;font-size:8pt;color:#555555}
.prg-sw{width:62pt}
.prg-pl{margin:0 0 3pt 0}
.prg-on{font-size:8pt;color:#555555}
.prg-zt{margin-top:4pt}
.pr-mat{margin-top:4pt}
.jx{font-family:'Lexend',Arial,sans-serif;color:#2E3650;font-size:8.8pt;line-height:1.35}
.jx .jx-head{border-collapse:collapse;width:100%}
.jx-head td{border:0;padding:0 0 6pt 0;vertical-align:bottom}
.jx-title{font-size:17pt;font-weight:600;color:#2E3650}
.jx-sub{font-size:10pt;color:#6B6876;margin-top:2pt}
.jx-class{text-align:right;font-size:8.5pt;color:#6B6876}
.jx-dot{display:inline-block;width:7pt;height:7pt;border-radius:50%;margin-left:2pt;vertical-align:middle;font-size:1pt;line-height:7pt}
.jx .jx-t{border-collapse:separate;border-spacing:4pt;table-layout:fixed;width:100%}
.jx-t td,.jx-t th{vertical-align:top;text-align:left;padding:5pt 8pt;overflow-wrap:anywhere}
.jx-h{width:82pt;color:#6B6876;font-size:8.3pt;font-weight:normal}
.jx-h b{color:#2E3650;font-weight:600;white-space:nowrap}
.jx-t tr{page-break-inside:avoid;break-inside:avoid}
.jx-t .jx-lv{font-weight:600;font-size:9.5pt;padding-left:0}
.jx-pill{display:inline-block;width:20pt;height:20pt;line-height:20pt;border-radius:50%;text-align:center;font-size:7pt;font-weight:700;margin-right:5pt;vertical-align:middle}
.jx-c{border:1pt solid #E2DBCF;border-radius:11pt}
.jx-l{border-width:1.5pt;border-style:dotted;border-radius:11pt}
.jx-tx{margin:0 0 3pt 0}
.jx-pause{color:#6B6876;background-color:#F6F4F0;background-image:repeating-linear-gradient(135deg,#FFFFFF 0,#FFFFFF 4pt,#F1EEE8 4pt,#F1EEE8 8pt);padding-top:3pt;padding-bottom:3pt}
.jx-pt{float:right;width:7pt;height:7pt;border-radius:50%;margin:1pt 0 0 4pt;font-size:1pt;line-height:7pt}
.jx-at{margin:0 0 4pt 0}
.jx-at b{font-weight:600}
.jx-ob{font-size:7.8pt;color:#6B6876}
.jx-enc{font-size:7.8pt;font-weight:600}
.jx .jx-notes{margin-top:2pt;page-break-inside:avoid;break-inside:avoid}
.pa-day{font-weight:600;font-size:10pt;padding-left:2pt}
.jx-t .pa-c{padding:4pt}
.pa-e{border:1.2pt dotted #BDB6AA;border-radius:9pt;padding:3pt 6pt;margin:0 0 3pt 0;display:flow-root}
.pa-pill{display:inline-block;width:15pt;height:15pt;line-height:15pt;border-radius:50%;text-align:center;font-size:6pt;font-weight:700;color:#2E3650;vertical-align:middle}
.pa-e .pa-pill{float:left;margin:1pt 5pt 0 0}
.pa-tous{width:auto;padding:0 4pt;border-radius:8pt}
.pa-tx{overflow:hidden;font-size:8.3pt;line-height:1.3}
.pa-tx b{font-weight:600}
.pa-enc{font-size:7.5pt}
.pa-leg{margin:4pt 0 0 4pt;font-size:7.8pt;color:#6B6876}
.pa-mat td,.pa-mat th{border:1pt solid #E2DBCF;border-radius:8pt}
.pa-mat th{border:0;font-size:8pt;color:#6B6876;font-weight:600}
.pa-ck{width:16pt}
.pa-mat td.pa-ck{border:0;padding-left:0;padding-right:0;text-align:center}
.pa-box{display:inline-block;width:9pt;height:9pt;border:1.2pt solid #9B96A0;border-radius:3pt;font-size:1pt}
.pa-mu{color:#6B6876}
.jx-notes td{height:40pt}
.pg-t th,.pg-t td{border-color:#CFC8BC}
.pg-dom{font-size:11.5pt;font-weight:bold;margin:12pt 0 3pt 0;padding:3pt 7pt;border-radius:4pt;page-break-after:avoid}
.pg-lv{display:inline-block;min-width:15pt;font-weight:bold}
`;
function prHead(title, sub) {
  const s = S.settings;
  return `<table class="pr-head"><tr><td><div class="pr-title">${esc(title)}</div>${sub ? `<div class="pr-sub">${esc(sub)}</div>` : ''}</td>
    <td class="pr-class">${esc(s.classe || '')}${s.ecole ? '<br>' + esc(s.ecole) : ''}${s.enseignant ? '<br>' + esc(s.enseignant) : ''}</td></tr></table>`;
}
function prCell(cell) {
  const titles = (cell.ateliers || []).map((id) => findAtelier(id)).filter(Boolean);
  return `${nl2br(cell.texte || '')}${titles.length ? `<ul>${titles.map((a) => `<li>${esc(a.titre)}</li>`).join('')}</ul>` : ''}`;
}
/* Couleurs : mélange de deux teintes (t = part de b) */
function mixHex(a, b, t) {
  const p = (h) => { h = String(h || '#cccccc').replace('#', ''); if (h.length === 3) h = h.replace(/./g, '$&$&'); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) || 0); };
  const A = p(a), B = p(b);
  return '#' + A.map((x, i) => Math.round(x + (B[i] - x) * t).toString(16).padStart(2, '0')).join('');
}
/* Cahier journal, style « Pastilles » : fond blanc, police Lexend, pastilles de niveau et cases arrondies */
function jxCell(cell) {
  const t = String(cell.texte || '').trim();
  const ats = (cell.ateliers || []).map((id) => findAtelier(id)).filter(Boolean);
  const ENC_TXT = { atsem: 'Avec l’ATSEM', enseignante: 'Avec l’enseignante', autonomie: 'En autonomie' };
  return `${t ? `<p class="jx-tx">${nl2br(t)}</p>` : ''}${ats.map((a) => { const e = (cell.enc || {})[a.id]; return `<p class="jx-at"><b>${esc(a.titre)}</b>${String(a.objectif || '').trim() ? `<br><span class="jx-ob">${esc(String(a.objectif).trim())}</span>` : ''}${e && ENC_TXT[e] ? `<br><span class="jx-enc" style="color:${plEnc(e)[2]}">${ENC_TXT[e]}</span>` : ''}</p>`; }).join('')}`;
}
const JX_PAUSE = /r[ée]cr[ée]|m[ée]ridien|cantine|repas|d[ée]jeuner|pause/i;
function journalDocHTML(j) {
  const lv = activeLevels(); const s = S.settings;
  const title = 'Cahier journal';
  const sub = [j.estModele ? modelLabel(j) : fmtLong(j.date), j.titre].filter(Boolean).join(' · ');
  const dots = lv.map((l) => `<span class="jx-dot" style="background:${esc(l.couleur)}">&nbsp;</span>`).join('');
  const edge = (l) => mixHex(l.couleur, '#000000', 0.12);
  const pauseRow = (a, b, moment, texte) => `<tr><td class="jx-h"><b>${esc(a)}${b ? ' – ' + esc(b) : ''}</b><br>${esc(moment)}</td><td class="jx-c jx-pause" colspan="${lv.length}">${texte}</td></tr>`;
  const cr = j.creneaux || []; let rows = '';
  cr.forEach((c, i) => {
    /* pause méridienne implicite : trou dans l'emploi du temps autour de midi */
    const prev = cr[i - 1];
    if (prev && prev.fin && c.debut && prev.fin < c.debut && prev.fin <= '13:30' && c.debut >= '11:30' && !cr.some((x) => JX_PAUSE.test(x.moment || '') && /m[ée]rid|cantine|repas|d[ée]jeuner/i.test(x.moment || ''))) rows += pauseRow(prev.fin, c.debut, 'Pause méridienne', '');
    const head = `<td class="jx-h"><b>${esc(c.debut || '')}${c.fin ? ' – ' + esc(c.fin) : ''}</b><br>${esc(c.moment || '')}</td>`;
    if (c.commun && JX_PAUSE.test(c.moment || '')) { rows += `<tr>${head}<td class="jx-c jx-pause" colspan="${lv.length}">${jxCell(cellOf(c, 'commun'))}</td></tr>`; return; }
    rows += `<tr>${head}${c.commun
      ? `<td class="jx-c" colspan="${lv.length}">${jxCell(cellOf(c, 'commun'))}</td>`
      : lv.map((l) => `<td class="jx-l" style="border-color:${edge(l)}"><span class="jx-pt" style="background:${esc(l.couleur)}">&nbsp;</span>${jxCell(cellOf(c, l.code))}</td>`).join('')}</tr>`;
  });
  return `<div class="pr jx"><table class="jx-head"><tr><td><div class="jx-title">${title} ${dots}</div><div class="jx-sub">${esc(sub)}</div></td>
    <td class="jx-class">${[s.ecole, s.classe, s.enseignant].filter(Boolean).map(esc).join('<br>')}</td></tr></table>
  <table class="jx-t"><thead><tr><th class="jx-h"></th>${lv.map((l) => `<th class="jx-lv"><span class="jx-pill" style="background:${esc(l.couleur)}">${esc(l.code)}</span>${esc(l.nom)}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table>
  <table class="jx-t jx-notes"><tr><td class="jx-c"><b>Matériel à préparer</b><br>${nl2br(j.materiel || '')}</td><td class="jx-c"><b>Bilan et observations</b><br>${nl2br(j.bilan || '')}</td><td class="jx-c"><b>Pour demain</b><br>${nl2br(j.demain || '')}</td></tr></table></div>`;
}
/* polices chargées avant de mesurer une mise en page (au plus 2 secondes) */
const policesPretes = (l) => Promise.race([Promise.all(l.map((f) => document.fonts.load(f))).catch(() => {}), new Promise((r) => setTimeout(r, 2000))]);
function printHTML(html) {
  $('#print-root').innerHTML = html;
  setTimeout(() => window.print(), 50);
}
window.addEventListener('afterprint', () => { $('#print-root').innerHTML = ''; });
function printJournal(j) { printHTML(journalDocHTML(j)); }
function wordDoc(title, body) {
  const cond = '<' + '!--[if gte mso 9]><xml><w:WordDocument><w:View>Print</w:View><w:Zoom>100</w:Zoom></w:WordDocument></xml><![endif]--' + '>';
  return `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"><title>${esc(title)}</title>${cond}
  <style>@page WordSection1{size:841.9pt 595.3pt;mso-page-orientation:landscape;margin:40pt 42pt 40pt 42pt}div.WordSection1{page:WordSection1}${PR_CSS}</style></head>
  <body><div class="WordSection1">${body}</div></body></html>`;
}
function exportJournalWord(j) {
  const html = wordDoc('Cahier journal', journalDocHTML(j));
  download(new Blob(['\ufeff', html], { type: 'application/msword' }), `cahier-journal-${j.estModele ? 'journee-type' + (j.jourSemaine ? '-' + JOURS_NOMS[j.jourSemaine] : '') : j.date}.doc`);
  toast('Fichier Word téléchargé. Word peut afficher un message sur le format : acceptez l’ouverture.');
}


/* =====================================================================
   Rotations d'ateliers
   ===================================================================== */
const OLD_GROUP_COLORS = ['#E74C3C', '#F1C40F', '#3498DB', '#2ECC71', '#9B59B6', '#E67E22', '#1ABC9C', '#EC87C0'];
const GROUP_COLORS = ['#F5BCAE', '#F8E3A3', '#BBCFF4', '#B7DFC6', '#D9C6F0', '#F7D2B2', '#B4E2DE', '#F2C7DD'];
function newRotation() {
  const t = todayISO();
  const lundi = mondayOf(classOrNext(t));
  const groupes = [];
  let i = 0;
  for (const l of activeLevels()) for (let g = 1; g <= 2; g++) groupes.push({ id: uid(), nom: `${l.code} – groupe ${g}`, niveau: l.code, couleur: GROUP_COLORS[i++ % GROUP_COLORS.length] });
  return { id: uid(), titre: '', lundi, jours: [...S.settings.jours].sort(), groupes, cells: {}, createdAt: Date.now(), updatedAt: Date.now() };
}
const rotKey = (g, d) => g + '|' + d;
function rotCell(r, g, d) { const k = rotKey(g, d); if (!r.cells[k]) r.cells[k] = { atelierId: null, texte: '' }; return r.cells[k]; }
routes.rotations = function viewRotations(id) {
  main.innerHTML = `
  <header class="page-head">
    <h1>Rotations d’ateliers</h1>
    <div class="actions"><button class="btn primary" data-act="rot-new">${I.plus} Nouvelle rotation</button></div>
  </header>
  <p class="lead muted">Indiquez pour chaque groupe l’atelier du premier jour, puis « Faire tourner » : chaque jour, les ateliers passent au groupe suivant du même niveau.</p>
  <div class="jr-layout">
    <aside class="jr-list" aria-label="Liste des rotations"><div id="rot-items"></div></aside>
    <section id="rot-editor"></section>
  </div>`;
  let r = id && S.rotations.find((x) => x.id === id);
  if (!r) r = [...S.rotations].sort((a, b) => b.lundi.localeCompare(a.lundi))[0];
  S.ctx.rotation = r || null;
  renderRotationList();
  if (r) renderRotationEditor(r);
  else $('#rot-editor').innerHTML = `<div class="empty"><p>Aucune rotation pour l’instant. Une rotation est un tableau groupes × jours, idéal pour organiser les ateliers tournants des trois niveaux.</p><button class="btn primary" data-act="rot-new">Créer la première rotation</button></div>`;
  main.onclick = async (e) => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    if (b.dataset.act === 'rot-new') { const n = newRotation(); await DB.put('rotations', n); S.rotations.push(n); location.hash = '#rotations/' + n.id; }
  };
};
function renderRotationList() {
  const box = $('#rot-items'); if (!box) return;
  const active = S.ctx.rotation && S.ctx.rotation.id;
  const entries = S.rotations.map((r) => {
    const ref = anneeOf(r.lundi) ? r.lundi : addDays(r.lundi, 4);
    return { ...datedEntry(ref), id: r.id, sort: r.lundi, html: `<a class="jr-item ${r.id === active ? 'active' : ''}" href="#rotations/${r.id}"><strong>Semaine du ${esc(fmtDM(r.lundi))}</strong>${r.titre ? `<small>${esc(r.titre)}</small>` : ''}</a>` };
  });
  watchTree(box);
  box.innerHTML = treeHTML('rotations', entries, { activeId: active }) || '<p class="muted" style="padding:6px 4px">Aucune rotation.</p>';
}
function dayISO(r, d) { return addDays(r.lundi, d - 1); }
function renderRotationEditor(r) {
  const ed = $('#rot-editor'); if (!ed) return;
  S.ctx.rotation = r;
  const lvAll = S.settings.niveaux.filter((n) => n.actif || r.groupes.some((g) => g.niveau === n.code));
  ed.innerHTML = `
  <div class="ed-head">
    <div class="ed-title">
      <h2 class="ed-date" id="rot-label">Semaine du ${esc(fmtLong(r.lundi).toLowerCase())}</h2>
      <div class="ed-meta"><label class="inline">Lundi de la semaine <input type="date" data-rf="lundi" value="${esc(r.lundi)}"></label></div>
      <input class="ed-theme" data-rf="titre" value="${esc(r.titre || '')}" placeholder="Thème, album, projet de la semaine (facultatif)" aria-label="Thème">
    </div>
    <div class="actions">
      <button class="btn primary" data-act="rot-turn">Faire tourner</button>
      <button class="btn" data-act="rot-dup">${I.copy} Copier sur la semaine suivante</button>
      <button class="btn" data-act="rot-print">Imprimer</button>
      <button class="btn quiet danger" data-act="rot-del">Supprimer</button>
    </div>
  </div>
  <div class="cj-wrap"><table class="cj rot">
    <colgroup><col class="c-g">${r.jours.map(() => '<col>').join('')}<col class="c-a"></colgroup>
    <thead><tr><th><div class="th-plain">Groupe</div></th>${r.jours.map((d) => `<th><div class="th-plain">${esc(fmtShort(dayISO(r, d)))}</div></th>`).join('')}<th><span class="sr">Actions</span></th></tr></thead>
    <tbody>${r.groupes.map((g) => `<tr data-gid="${g.id}">
      <td class="td-g" style="--c:${esc(levelColor(g.niveau))}">
        <div class="g-line"><input type="color" data-gf="couleur" value="${esc(g.couleur)}" aria-label="Couleur du groupe"><input data-gf="nom" value="${esc(g.nom)}" aria-label="Nom du groupe"></div>
        <select data-gf="niveau" aria-label="Niveau du groupe">${lvAll.map((l) => `<option value="${l.code}" ${l.code === g.niveau ? 'selected' : ''}>${esc(l.code)} – ${esc(l.nom)}</option>`).join('')}</select>
      </td>
      ${r.jours.map((d) => { const cell = rotCell(r, g.id, d); const a = cell.atelierId && findAtelier(cell.atelierId); return `<td class="rc" data-d="${d}">
        ${a ? `<span class="chip"><button class="chip-open" data-act="rc-open" data-aid="${a.id}" title="Voir l’atelier">${esc(a.titre)}</button><button class="chip-x" data-act="rc-clear" aria-label="Retirer l’atelier">${I.x}</button></span>` : `<div class="chips"><button class="add-link" data-act="rc-pick">+ atelier</button></div>`}
        <textarea data-rc="texte" rows="1" placeholder="Note, adulte, lieu…" aria-label="Note">${esc(cell.texte || '')}</textarea></td>`; }).join('')}
      <td class="td-a"><div class="row-tools">
        <button class="icon-btn" data-act="g-up" title="Monter" aria-label="Monter le groupe">${I.up}</button>
        <button class="icon-btn" data-act="g-down" title="Descendre" aria-label="Descendre le groupe">${I.down}</button>
        <button class="icon-btn" data-act="g-del" title="Supprimer le groupe" aria-label="Supprimer le groupe">${I.trash}</button>
      </div></td></tr>`).join('')}</tbody>
  </table></div>
  <button class="btn small add-row" data-act="g-add">${I.plus} Ajouter un groupe</button>
  <p class="save-line" id="save-status" aria-live="polite"></p>`;
  autogrowAll(ed);
  renderRotationList();

  ed.oninput = (e) => {
    const t = e.target;
    if (t.dataset.rf) {
      if (t.dataset.rf === 'lundi') { if (!isISO(t.value)) return; r.lundi = mondayOf(t.value); }
      else r[t.dataset.rf] = t.value;
      saveSoon('rotations', r);
      if (t.dataset.rf === 'titre') { clearTimeout(listTimer); listTimer = setTimeout(renderRotationList, 500); }
      return;
    }
    const tr = t.closest('tr[data-gid]'); if (!tr) return;
    const g = r.groupes.find((x) => x.id === tr.dataset.gid);
    if (t.dataset.gf === 'nom' || t.dataset.gf === 'couleur') g[t.dataset.gf] = t.value;
    else if (t.dataset.rc) { rotCell(r, g.id, +t.closest('td').dataset.d).texte = t.value; autogrow(t); }
    else return;
    saveSoon('rotations', r);
  };
  ed.onchange = (e) => {
    const t = e.target;
    if (t.dataset.rf === 'lundi' && isISO(t.value)) { renderRotationEditor(r); return; }
    if (t.dataset.gf === 'niveau') { const g = r.groupes.find((x) => x.id === t.closest('tr').dataset.gid); g.niveau = t.value; saveSoon('rotations', r); renderRotationEditor(r); }
  };
  ed.onclick = async (e) => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const tr = b.closest('tr[data-gid]');
    const gi = tr ? r.groupes.findIndex((x) => x.id === tr.dataset.gid) : -1;
    const g = gi >= 0 ? r.groupes[gi] : null;
    const d = b.closest('td.rc') ? +b.closest('td.rc').dataset.d : null;
    switch (b.dataset.act) {
      case 'rc-pick': openPicker(g.niveau, (aid) => { rotCell(r, g.id, d).atelierId = aid; saveSoon('rotations', r); renderRotationEditor(r); }); break;
      case 'rc-open': openAtelier(b.dataset.aid); break;
      case 'rc-clear': rotCell(r, g.id, d).atelierId = null; saveSoon('rotations', r); renderRotationEditor(r); break;
      case 'g-add': {
        const lvl = activeLevels()[0];
        r.groupes.push({ id: uid(), nom: `Groupe ${r.groupes.length + 1}`, niveau: lvl ? lvl.code : 'PS', couleur: GROUP_COLORS[r.groupes.length % GROUP_COLORS.length] });
        saveSoon('rotations', r); renderRotationEditor(r); break;
      }
      case 'g-up': if (gi > 0) { [r.groupes[gi - 1], r.groupes[gi]] = [r.groupes[gi], r.groupes[gi - 1]]; saveSoon('rotations', r); renderRotationEditor(r); } break;
      case 'g-down': if (gi >= 0 && gi < r.groupes.length - 1) { [r.groupes[gi + 1], r.groupes[gi]] = [r.groupes[gi], r.groupes[gi + 1]]; saveSoon('rotations', r); renderRotationEditor(r); } break;
      case 'g-del':
        if (confirm(`Supprimer le groupe « ${g.nom} » ?`)) { r.groupes.splice(gi, 1); for (const k of Object.keys(r.cells)) if (k.startsWith(g.id + '|')) delete r.cells[k]; saveSoon('rotations', r); renderRotationEditor(r); }
        break;
      case 'rot-turn': turnRotation(r); break;
      case 'rot-dup': {
        await flushSaves();
        const n = JSON.parse(JSON.stringify(r)); n.id = uid(); n.lundi = addDays(r.lundi, 7); n.createdAt = n.updatedAt = Date.now();
        await DB.put('rotations', n); S.rotations.push(n);
        toast(`Rotation copiée sur la semaine du ${fmtDM(n.lundi)}.`);
        location.hash = '#rotations/' + n.id; break;
      }
      case 'rot-print': await flushSaves(); printHTML(rotationDocHTML(r)); break;
      case 'rot-del':
        if (confirm('Mettre cette rotation à la corbeille ? Vous pourrez la restaurer pendant 30 jours.')) {
          await flushSaves(); await corbeilleMettre({ type: 'Rotation', titre: r.titre || r.nom || 'Rotation d’ateliers', objets: [{ st: 'rotations', o: r }] }); await DB.del('rotations', r.id); S.rotations = S.rotations.filter((x) => x !== r); S.ctx.rotation = null;
          if (location.hash === '#rotations') routes.rotations(null); else location.hash = '#rotations';
        }
        break;
    }
  };
}
function turnRotation(r) {
  const days = r.jours;
  if (days.length < 2) { toast('Il faut au moins deux jours de classe dans la semaine.'); return; }
  const first = days[0];
  const niveaux = [...new Set(r.groupes.map((g) => g.niveau))];
  const firstFilled = r.groupes.some((g) => { const c = r.cells[rotKey(g.id, first)]; return c && (c.atelierId || (c.texte || '').trim()); });
  if (!firstFilled) { toast(`Remplissez d’abord la colonne du ${JOURS[first]} : un atelier par groupe.`); return; }
  const others = days.slice(1).some((d) => r.groupes.some((g) => { const c = r.cells[rotKey(g.id, d)]; return c && (c.atelierId || (c.texte || '').trim()); }));
  if (others && !confirm(`Les jours suivants seront remplacés par la rotation des ateliers du ${JOURS[first]}. Continuer ?`)) return;
  let alone = 0;
  for (const n of niveaux) {
    const gs = r.groupes.filter((g) => g.niveau === n);
    if (gs.length < 2) { alone++; }
    const base = gs.map((g) => ({ ...(r.cells[rotKey(g.id, first)] || { atelierId: null, texte: '' }) }));
    days.forEach((d, k) => {
      if (k === 0) return;
      gs.forEach((g, i) => { r.cells[rotKey(g.id, d)] = { ...base[(((i - k) % gs.length) + gs.length) % gs.length] }; });
    });
  }
  saveSoon('rotations', r);
  renderRotationEditor(r);
  toast(alone ? 'Rotation faite. Un niveau n’a qu’un groupe : ses ateliers sont simplement recopiés.' : 'Rotation faite : chaque groupe passe à l’atelier suivant de son niveau chaque jour.');
}
function rotationDocHTML(r) {
  const head = r.jours.map((d) => `<th>${esc(fmtShort(dayISO(r, d)))}</th>`).join('');
  const rows = r.groupes.map((g) => `<tr><td class="pr-g" style="border-left:5pt solid ${esc(g.couleur)}">${esc(g.nom)}<br><span style="font-weight:normal">${esc(g.niveau)}</span></td>${r.jours.map((d) => { const c = r.cells[rotKey(g.id, d)] || {}; const a = c.atelierId && findAtelier(c.atelierId); return `<td>${a ? `<b>${esc(a.titre)}</b>` : ''}${c.texte ? (a ? '<br>' : '') + nl2br(c.texte) : ''}</td>`; }).join('')}</tr>`).join('');
  return `<div class="pr">${prHead('Rotation des ateliers – semaine du ' + fmtDM(r.lundi), r.titre)}<table class="pr-t"><thead><tr><th class="pr-g">Groupe</th>${head}</tr></thead><tbody>${rows}</tbody></table></div>`;
}

/* =====================================================================
   Réglages et sauvegarde
   ===================================================================== */
routes.reglages = function viewReglages() {
  const s = S.settings;
  const inp = (k, label) => `<label class="field"><span>${esc(label)}</span><input data-s="${k}" value="${esc(s[k] || '')}"></label>`;
  main.innerHTML = `
  <header class="page-head"><div><h1>Réglages et sauvegarde</h1><p class="muted small" id="set-ver">${esc(versionText())}</p></div><div class="actions"><a class="btn" href="${esc(helpURL())}" target="_blank" rel="noopener">Aide et guide d’utilisation</a></div></header>
  <div class="settings">
    <section class="set-sec" id="disk-sec">${diskSectionHTML()}</section>
    <section class="set-sec"><h2>Apparence</h2>
      <div class="day-row">${[['auto', 'Comme l’ordinateur'], ['light', 'Mode jour'], ['dark', 'Mode nuit']].map(([v, t]) => `<label class="radio"><input type="radio" name="theme" value="${v}" ${s.theme === v ? 'checked' : ''}> ${t}</label>`).join('')}</div>
    </section>
    <section class="set-sec"><h2>La classe</h2>
      <div class="form-grid">${inp('classe', 'Nom de la classe')}${inp('ecole', 'École')}${inp('enseignant', 'Enseignante ou enseignant')}</div>
    </section>
    <section class="set-sec" id="annees-sec">${anneesSectionHTML()}</section>
    <section class="set-sec"><h2>Niveaux</h2>
      <p class="muted">Cochez les niveaux présents cette année. Leurs couleurs servent partout : fiches, cahier journal, rotations.</p>
      <table class="set-lv">${s.niveaux.map((n, i) => `<tr>
        <td><input type="checkbox" data-lv="${i}" data-k="actif" ${n.actif ? 'checked' : ''} aria-label="${esc(n.code)} présent cette année"></td>
        <td>${`<span class="gm" style="--c:${esc(n.couleur)}">${esc(n.code)}</span>`}</td>
        <td><input data-lv="${i}" data-k="nom" value="${esc(n.nom)}" aria-label="Nom du niveau"></td>
        <td><input type="color" data-lv="${i}" data-k="couleur" value="${esc(n.couleur)}" aria-label="Couleur du niveau"></td></tr>`).join('')}</table>
    </section>
    <section class="set-sec"><h2>Jours de classe</h2>
      <p class="muted">Utilisés pour proposer la prochaine date et pour les rotations.</p>
      <div class="day-row">${[1, 2, 3, 4, 5, 6].map((d) => `<label class="check"><input type="checkbox" data-day="${d}" ${s.jours.includes(d) ? 'checked' : ''}> ${cap(JOURS[d])}</label>`).join('')}</div>
    </section>
    <section class="set-sec"><h2>Listes</h2>
      <p class="muted">Les domaines proposés suivent le programme de l’école maternelle applicable à la rentrée 2026 : six domaines, auxquels s’ajoute l’éducation à la vie affective et relationnelle. Une ligne par élément.</p>
      <div class="form-grid">
        <label class="field"><span>Domaines d’apprentissage</span><textarea data-list="domaines" rows="9">${esc(s.domaines.join('\n'))}</textarea></label>
        <label class="field"><span>Types d’atelier</span><textarea data-list="types" rows="9">${esc(s.types.join('\n'))}</textarea></label>
        <label class="field"><span>Périodes</span><textarea data-list="periodes" rows="9">${esc(s.periodes.join('\n'))}</textarea></label>
      </div>
      <div class="field" style="margin-top:14px"><span>Sous-domaines, pour chaque domaine</span>
        <p class="muted small">Une ligne par sous-domaine. Modifier une ligne la renomme aussi dans les ateliers et les séquences. Un sous-domaine supprimé reste sur les fiches qui l’utilisent déjà.</p>
        <div id="sd-reglages">${sousReglagesHTML()}</div></div>
      <label class="field" style="margin-top:14px"><span>Liens utiles de l’accueil, sous la forme « Titre | adresse »</span><textarea data-list="liens" rows="7">${esc(s.liens.map((l) => l.titre + ' | ' + l.url).join('\n'))}</textarea></label>
    </section>
    <section class="set-sec"><h2>Sauvegarde</h2>
      <p>Fiches, fichiers, cahiers journaux et rotations sont enregistrés <strong>uniquement dans ce navigateur, sur cet ordinateur</strong>. Rien n’est envoyé sur Internet. Si vous videz les données du navigateur ou changez d’ordinateur, seule une sauvegarde permet de tout récupérer.</p>
      <p class="muted" id="storage-info"></p>
      <div class="actions" style="margin:12px 0"><button class="btn primary" data-act="backup-export">Exporter une sauvegarde (.zip)</button><button class="btn" data-act="backup-import">Restaurer une sauvegarde</button></div>
      <p class="muted">${s.derniereSauvegarde ? `Dernière sauvegarde : ${ilya(s.derniereSauvegarde)}.` : 'Aucune sauvegarde exportée pour l’instant.'} Conseil : une sauvegarde par semaine, rangée sur une clé USB ou dans votre espace en ligne.</p>
      ${/^https?:$/.test(location.protocol) ? '<p class="muted">Sans Internet sur un ordinateur : <a href="Ma-classe.html" download="Ma-classe.html">télécharger la version autonome</a> (un seul fichier, à ouvrir avec Chrome ou Edge, qui fonctionne avec un dossier de l’ordinateur).</p>' : ''}
    </section>
    <section class="set-sec danger-zone"><h2>Tout effacer</h2>
      <p class="muted">Supprime définitivement toutes les données de l’application dans ce navigateur.</p>
      <button class="btn danger" data-act="wipe">Tout effacer…</button>
    </section>
  </div>`;
  storageInfo();
  refreshDiskSection();
  let listT = null, sousT = null;
  const lignes = (t) => [...new Set(t.value.split('\n').map((x) => x.trim()).filter(Boolean))];
  let domAvant = [...s.domaines]; const sousAvant = {};
  const sousRepeindre = () => { S.ui.sdOuverts = $$('.sd-reg[open]', main).map((d) => d.dataset.dom); $('#sd-reglages').innerHTML = sousReglagesHTML(); };
  main.oninput = (e) => {
    const t = e.target;
    if (t.dataset.sdreg) {
      const d = t.dataset.sdreg; sousAvant[d] = sousAvant[d] || [...sousDe(d)];
      clearTimeout(sousT); sousT = setTimeout(() => { (s.sousDomaines = s.sousDomaines || {})[d] = lignes(t); saveSettings(); }, 400); return;
    }
    if (t.dataset.s && t.type !== 'checkbox') { s[t.dataset.s] = t.value; applyBrand(); saveSettings(); }
    else if (t.dataset.an || t.dataset.anp) anneesInput(t);
    else if (t.dataset.disk) { Disk.meta.chemin = t.value; clearTimeout(Disk.ct); Disk.ct = setTimeout(() => Disk.saveMeta(), 400); }
    else if (t.dataset.lv !== undefined && t.dataset.k !== 'actif') {
      const n = s.niveaux[+t.dataset.lv]; n[t.dataset.k] = t.value;
      if (t.dataset.k === 'couleur') t.closest('tr').querySelector('.gm').style.setProperty('--c', t.value);
      applyBrand(); saveSettings();
    } else if (t.dataset.list) {
      clearTimeout(listT);
      listT = setTimeout(() => {
        const lines = t.value.split('\n').map((x) => x.trim()).filter(Boolean);
        if (t.dataset.list === 'liens') s.liens = lines.map((l) => { const [titre, ...u] = l.split('|'); const url = u.join('|').trim(); return { titre: titre.trim() || url, url }; }).filter((l) => /^https?:\/\//.test(l.url));
        else s[t.dataset.list] = lines;
        saveSettings();
      }, 400);
    }
  };
  main.onchange = async (e) => {
    const t = e.target;
    if (t.dataset.sdreg) {
      clearTimeout(sousT); const d = t.dataset.sdreg; const av = sousAvant[d] || [...sousDe(d)]; const ap = lignes(t); delete sousAvant[d];
      const n = await sousRenommer(d, lignesRenommees(av, ap)); (s.sousDomaines = s.sousDomaines || {})[d] = ap; await saveSettings(true);
      if (n) toast(`Sous-domaine renommé dans ${plural(n, 'fiche ou séquence', 'fiches et séquences')}.`);
      sousRepeindre(); return;
    }
    if (t.dataset.list === 'domaines') {
      clearTimeout(listT); const ap = lignes(t); const p = lignesRenommees(domAvant, ap); s.domaines = ap; domAvant = [...ap];
      const n = await domRenommer(p); await saveSettings(true); if (n) toast(`Domaine renommé dans ${plural(n, 'fiche ou séquence', 'fiches et séquences')}.`);
      sousRepeindre(); return;
    }
    if (t.name === 'theme') { s.theme = t.value; applyTheme(); saveSettings(); return; }
    if (t.dataset.cal) { await calChange(t); return; }
    if (t.dataset.s === 'alsaceMoselle') { s.alsaceMoselle = t.checked; await saveSettings(true); refreshAnneesSection(); return; }
    if (t.dataset.diskopt) { Disk.meta[t.dataset.diskopt] = t.checked; await Disk.saveMeta(); if (t.dataset.diskopt === 'lisibles') dataSyncSoon(300); return; }
    if (t.dataset.k === 'actif') {
      const n = s.niveaux[+t.dataset.lv];
      if (!t.checked && activeLevels().length <= 1) { t.checked = true; toast('Gardez au moins un niveau.'); return; }
      n.actif = t.checked; S.ui.af = null; applyBrand(); saveSettings();
    } else if (t.dataset.day) {
      const d = +t.dataset.day;
      s.jours = t.checked ? [...new Set([...s.jours, d])].sort() : s.jours.filter((x) => x !== d);
      if (!s.jours.length) { s.jours = [d]; t.checked = true; toast('Gardez au moins un jour de classe.'); }
      saveSettings();
    }
  };
  main.onclick = async (e) => {
    const sm = e.target.closest('summary'); const det = sm && sm.parentElement.matches('[data-cal-det]') ? sm.parentElement : null;
    if (det) { const id = det.closest('tr[data-anid]').dataset.anid; S.ui.calOpen = { ...(S.ui.calOpen || {}), [id]: !det.open }; return; }
    const b = e.target.closest('[data-act]'); if (!b) return;
    if (b.dataset.act === 'backup-export') { await exportBackup(); routes.reglages(); }
    else if (b.dataset.act === 'backup-import') pickFiles((f) => importBackup(f[0]), false, '.zip');
    else if (b.dataset.act === 'wipe') wipeAll();
    else if (b.dataset.act === 'sd-officiel') { const d = b.closest('.sd-reg').dataset.dom; if (confirm(`Revenir à la liste officielle des sous-domaines pour « ${d} » ?`)) { delete s.sousDomaines[d]; await saveSettings(true); sousRepeindre(); } }
    else if (calClick(b)) return;
    else if (!(await diskClick(b))) anneesClick(b);
  };
};
async function storageInfo() {
  const el = $('#storage-info'); if (!el || !navigator.storage || !navigator.storage.estimate) return;
  try {
    const { usage } = await navigator.storage.estimate();
    const persisted = navigator.storage.persisted ? await navigator.storage.persisted() : false;
    const mo = (usage / 1048576).toFixed(1).replace('.', ',');
    el.textContent = `Espace utilisé : ${mo} Mo pour ${plural(S.ateliers.length, 'fiche', 'fiches')}, ${plural(S.journaux.filter((j) => !j.estModele).length, 'cahier journal', 'cahiers journaux')} et ${plural(S.rotations.length, 'rotation', 'rotations')}. ${persisted ? 'Le navigateur a accepté de conserver ces données durablement.' : 'Le navigateur peut effacer ces données s’il manque de place : pensez aux sauvegardes.'}`;
  } catch (e) { /* rien */ }
}
/* Fichier .zip de sauvegarde ; sans les fiches jointes (PDF, Word), il ne contient que les données */
async function backupZip(avecFichiers) {
  const JSZip = await getZip();
  const zip = new JSZip();
  const files = avecFichiers ? await DB.all('files') : [];
  const data = { app: 'classe-maternelle', version: 5, exportedAt: new Date().toISOString(), settings: S.settings, ateliers: S.ateliers, journaux: S.journaux, rotations: S.rotations, plannings: S.plannings, dossiers: S.dossiers, documents: S.documents, sequences: S.sequences, planches: S.planches, programmations: S.programmations, progressions: S.progressions, plans: S.plans, materiels: S.materiels, corbeille: S.corbeille, eleves: S.eleves, etiquettes: S.etq, files: files.map((f) => ({ id: f.id, name: f.name, type: f.type })), sansFichiers: !avecFichiers };
  zip.file('donnees.json', JSON.stringify(data));
  for (const f of files) zip.file('fichiers/' + f.id, f.blob);
  return zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
}
/* Sauvegarde automatique : une fois par semaine, dans « Sauvegardes/Automatiques » du dossier de stockage.
   Les 8 dernières sont gardées. Les fiches jointes n'y sont pas : elles sont déjà rangées dans le dossier. */
const AUTO_DIR = 'Sauvegardes/Automatiques'; const AUTO_GARDER = 8; const AUTO_DELAI = 7 * 864e5;
let autoBusy = false;
async function autoBackup({ force = false } = {}) {
  if (autoBusy || !Disk.meta.handle || Disk.meta.autoSauvegarde === false || Disk.state !== 'granted') return false;
  if (!force && Date.now() - (Disk.meta.autoDerniere || 0) < AUTO_DELAI) return false;
  autoBusy = true;
  try {
    const d = new Date(); const nom = `Sauvegarde du ${todayISO()} à ${String(d.getHours()).padStart(2, '0')}h${String(d.getMinutes()).padStart(2, '0')}.zip`;
    await Disk.write(`${AUTO_DIR}/${nom}`, await backupZip(false));
    const liste = [...(Disk.meta.autoListe || []).filter((x) => x !== nom), nom];
    while (liste.length > AUTO_GARDER) await removeQuiet(`${AUTO_DIR}/${liste.shift()}`);
    Disk.meta.autoListe = liste; Disk.meta.autoDerniere = Date.now();
    await Disk.saveMeta();
    return true;
  } catch (e) { console.warn('Sauvegarde automatique reportée', e); return false; }
  finally { autoBusy = false; }
}
async function exportBackup() {
  try {
    await flushSaves();
    toast('Préparation de la sauvegarde…', true);
    const blob = await backupZip(true);
    const zname = `sauvegarde-classe-${todayISO()}.zip`;
    const onDisk = await diskWriteBackup(zname, blob);
    if (!onDisk) download(blob, zname);
    S.settings.derniereSauvegarde = Date.now();
    await saveSettings(true);
    toast(onDisk ? `Sauvegarde enregistrée dans « ${Disk.meta.nom} / Sauvegardes ».` : 'Sauvegarde exportée. Rangez le fichier .zip en lieu sûr.');
  } catch (e) { console.error(e); toast('La sauvegarde a échoué.'); }
}
function askChoice(title, text, choices) {
  return new Promise((resolve) => {
    dlg2.className = ''; dlg2.style.width = 'min(520px, calc(100vw - 24px))';
    dlg2.innerHTML = `<div class="dlg-head"><h2>${esc(title)}</h2></div><div class="dlg-body"><p>${esc(text)}</p></div>
      <div class="dlg-foot"><span class="spacer"></span><button class="btn" data-v="">Annuler</button>${choices.map((c, i) => `<button class="btn ${i === choices.length - 1 ? 'primary' : ''}" data-v="${c.v}">${esc(c.t)}</button>`).join('')}</div>`;
    let done = false;
    const finish = (v) => { if (done) return; done = true; dlg2.onclick = null; dlg2.onclose = null; if (dlg2.open) dlg2.close(); resolve(v); };
    dlg2.onclick = (e) => { const b = e.target.closest('[data-v]'); if (b) finish(b.dataset.v || null); };
    dlg2.onclose = () => finish(null);
    dlg2.showModal();
  });
}
async function importBackup(file) {
  try {
    const JSZip = await getZip();
    const zip = await JSZip.loadAsync(file);
    const jf = zip.file('donnees.json');
    if (!jf) { toast('Ce fichier n’est pas une sauvegarde de l’application.'); return; }
    const data = JSON.parse(await jf.async('string'));
    if (data.app !== 'classe-maternelle') { toast('Ce fichier n’est pas une sauvegarde de l’application.'); return; }
    const mode = await askChoice('Restaurer une sauvegarde',
      `Sauvegarde du ${new Date(data.exportedAt).toLocaleDateString('fr-FR')} : ${plural(data.ateliers.length, 'fiche', 'fiches')}, ${plural(data.journaux.filter((j) => !j.estModele).length, 'cahier journal', 'cahiers journaux')}. Remplacer toutes les données actuelles, ou ajouter le contenu de la sauvegarde à l’existant ?`,
      [{ v: 'ajouter', t: 'Ajouter à l’existant' }, { v: 'remplacer', t: 'Tout remplacer' }]);
    if (!mode) return;
    await flushSaves();
    toast('Restauration en cours…', true);
    if (mode === 'remplacer') { for (const st of ['ateliers', 'journaux', 'rotations', 'plannings', 'dossiers', 'documents', 'sequences', 'planches', 'programmations', 'progressions', 'plans', 'materiels', 'corbeille', 'files']) await DB.clear(st); Disk.paths.clear(); }
    for (const fm of data.files || []) {
      const zf = zip.file('fichiers/' + fm.id);
      if (zf) { const b = await zf.async('blob'); await DB.put('files', { id: fm.id, name: fm.name, type: fm.type, blob: new Blob([b], { type: fm.type || '' }) }); }
    }
    for (const a of data.ateliers || []) await DB.put('ateliers', a);
    const hasModel = mode === 'ajouter' && S.journaux.some((j) => j.estModele);
    for (const j of data.journaux || []) { if (j.estModele && hasModel) continue; await DB.put('journaux', j); }
    for (const r of data.rotations || []) await DB.put('rotations', r);
    for (const pl of data.plannings || []) await DB.put('plannings', pl);
    for (const x of data.dossiers || []) await DB.put('dossiers', x);
    for (const x of data.documents || []) await DB.put('documents', x);
    for (const x of data.sequences || []) await DB.put('sequences', x);
    for (const x of data.planches || []) await DB.put('planches', x);
    for (const x of data.programmations || []) await DB.put('programmations', x);
    for (const x of data.progressions || []) await DB.put('progressions', x);
    for (const x of data.plans || []) await DB.put('plans', x);
    for (const x of data.materiels || []) await DB.put('materiels', x);
    for (const x of data.corbeille || []) await DB.put('corbeille', x);
    if (Array.isArray(data.eleves)) {
      const list = mode === 'remplacer' ? data.eleves : [...S.eleves, ...data.eleves.filter((e) => !S.eleves.some((x) => x.id === e.id))];
      await DB.put('meta', { key: 'eleves', list });
    }
    if (data.etiquettes && mode === 'remplacer') await DB.put('meta', { ...data.etiquettes, key: 'etiquettes' });
    if (mode === 'remplacer' && data.settings) { S.settings = mergeSettings(data.settings); await saveSettings(true); }
    await loadAll();
    applyBrand(); applyTheme();
    if (mode === 'remplacer') Sync.authoritative = true;
    dataSyncSoon(500);
    toast('Sauvegarde restaurée.');
    location.hash = '#accueil'; route();
  } catch (e) { console.error(e); toast('Impossible de lire cette sauvegarde.'); }
}
async function wipeAll() {
  const v = prompt('Pour tout effacer définitivement, tapez EFFACER en majuscules.');
  if (v !== 'EFFACER') { if (v !== null) toast('Rien n’a été effacé.'); return; }
  for (const st of ['ateliers', 'journaux', 'rotations', 'plannings', 'dossiers', 'documents', 'sequences', 'planches', 'programmations', 'progressions', 'plans', 'materiels', 'corbeille', 'files', 'meta']) await DB.clear(st);
  await Disk.load(); updateDiskBadge();
  S.settings = DEFAULT_SETTINGS();
  await saveSettings(true);
  await loadAll();
  applyBrand(); applyTheme();
  toast('Toutes les données ont été effacées.');
  location.hash = '#accueil'; route();
}

/* =====================================================================
   Glisser-déposer de fichiers
   ===================================================================== */
const overlay = $('#drop-overlay');
let dragDepth = 0;
const hasFiles = (e) => e.dataTransfer && Array.from(e.dataTransfer.types || []).includes('Files');
window.addEventListener('dragenter', (e) => {
  if (!hasFiles(e) || dlg.open || dlg2.open) return;
  dragDepth++;
  const rt = currentRoute()[0];
  overlay.textContent = rt === 'journaux' ? 'Déposez vos cahiers journaux (PDF, Word)' : rt === 'documentation' ? `Déposez vos documents dans « ${folderLabel(S.ctx.dossier)} »` : 'Déposez vos fiches d’ateliers (PDF, Word, images)';
  overlay.classList.add('on');
});
window.addEventListener('dragleave', (e) => { if (!hasFiles(e)) return; dragDepth--; if (dragDepth <= 0) { dragDepth = 0; overlay.classList.remove('on'); } });
window.addEventListener('dragover', (e) => { if (hasFiles(e)) e.preventDefault(); });
window.addEventListener('drop', (e) => {
  if (!hasFiles(e)) return;
  e.preventDefault(); dragDepth = 0; overlay.classList.remove('on');
  if (dlg.open || dlg2.open) return;
  const files = Array.from(e.dataTransfer.files || []);
  if (!files.length) return;
  const rt = currentRoute()[0];
  if (rt === 'journaux') importJournals(files);
  else if (rt === 'documentation') importDocuments(files, S.ctx.dossier);
  else importAteliers(files);
});

/* =====================================================================
   Démarrage
   ===================================================================== */
dlg.addEventListener('close', () => { dlg.style.width = ''; const cb = S.onDlgClose; S.onDlgClose = null; if (cb) cb(); });
dlg2.addEventListener('close', () => { dlg2.style.width = ''; });
window.addEventListener('beforeunload', (e) => { if (pending.size) { flushSaves(); e.preventDefault(); e.returnValue = ''; } });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flushSaves(); });
/* =====================================================================
   Version et mises à jour : le site publié fournit version.json à côté de la page
   ===================================================================== */
const APP_VERSION = '__APP_VERSION__';
const APP_DATE = '__APP_DATE__';
function versionText() { return APP_VERSION.startsWith('__') ? 'Version de développement' : `Version ${APP_VERSION}${APP_DATE.startsWith('__') ? '' : ' du ' + APP_DATE}`; }
function showVersion() {
  const v = $('#app-ver'); if (!v) return;
  v.textContent = versionText();
}
let updShown = false;
async function checkUpdate() {
  if (updShown || !/^https?:$/.test(location.protocol) || APP_VERSION.startsWith('__')) return;
  try {
    const r = await fetch('version.json?t=' + Date.now(), { cache: 'no-store' }); if (!r.ok) return;
    const j = await r.json(); if (!j.version || j.version === APP_VERSION) return;
    updShown = true;
    const bar = document.createElement('div'); bar.id = 'upd-bar'; bar.setAttribute('role', 'status');
    bar.innerHTML = `<span>Une nouvelle version de Ma classe est disponible${j.date ? ` (${esc(j.date)})` : ''}.</span><button class="btn small primary" type="button" data-upd="go">Recharger</button><button class="icon-btn" type="button" data-upd="later" aria-label="Plus tard">${I.x}</button>`;
    bar.onclick = async (e) => {
      const b = e.target.closest('[data-upd]'); if (!b) return;
      if (b.dataset.upd === 'later') { bar.remove(); setTimeout(() => { updShown = false; }, 3600000); return; }
      b.disabled = true; b.textContent = 'Enregistrement…';
      try { await flushSaves(); } catch (err) { /* */ }
      location.reload();
    };
    document.body.appendChild(bar);
  } catch (e) { /* hors ligne : on réessaiera */ }
}
setInterval(checkUpdate, 15 * 60000);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') checkUpdate(); });

function mergeSettings(saved) {
  const d = DEFAULT_SETTINGS();
  const s = { ...d, ...(saved || {}) };
  s.niveaux = d.niveaux.map((n) => ({ ...n, ...((saved && saved.niveaux || []).find((x) => x.code === n.code) || {}) }));
  for (const n of s.niveaux) if (String(n.couleur).toUpperCase() === OLD_LEVEL_COLORS[n.code]) n.couleur = d.niveaux.find((x) => x.code === n.code).couleur;
  if (!['auto', 'light', 'dark'].includes(s.theme)) s.theme = 'auto';
  if (!Array.isArray(s.annees) || !s.annees.length) s.annees = anneesDepuis(s.annee);
  for (const k of ['domaines', 'types', 'periodes', 'liens', 'jours']) if (!Array.isArray(s[k]) || !s[k].length) s[k] = d[k];
  s.key = 'settings';
  return s;
}
async function loadAll() {
  S.ateliers = (await DB.all('ateliers')).map((a) => ({ niveaux: [], periodes: [], tags: [], annees: [], ...a }));
  S.plannings = await DB.all('plannings');
  S.dossiers = await DB.all('dossiers');
  S.documents = await DB.all('documents');
  S.sequences = await DB.all('sequences');
  S.planches = await DB.all('planches');
  S.programmations = await DB.all('programmations');
  S.progressions = await DB.all('progressions');
  S.plans = await DB.all('plans');
  S.materiels = await DB.all('materiels');
  S.corbeille = await DB.all('corbeille');
  S.journaux = await DB.all('journaux');
  S.rotations = await DB.all('rotations');
  for (const r of S.rotations) {
    let ch = false;
    for (const g of r.groupes || []) { const i = OLD_GROUP_COLORS.indexOf(String(g.couleur).toUpperCase()); if (i >= 0) { g.couleur = GROUP_COLORS[i]; ch = true; } }
    if (ch) await DB.put('rotations', r);
  }
  const el = await DB.get('meta', 'eleves');
  S.eleves = (el && el.list) || [];
  S.elevesModifie = (el && el.modifie) || 0;
  S.etq = { ...etqDefaults(), ...((await DB.get('meta', 'etiquettes')) || {}), key: 'etiquettes' };
  const models = S.journaux.filter((j) => j.estModele && !j.jourSemaine);
  if (!models.length) { const m = newModel(); await DB.put('journaux', m); S.journaux.push(m); }
  S.ui.af = null; S.ctx = {};
}
const helpURL = () => (location.protocol === 'file:' ? 'https://eddyber.github.io/MaClasse/aide/' : 'aide/index.html');
async function init() {
  { const h = document.getElementById('help-link'); if (h) h.href = helpURL(); }
  $('#pr-style').textContent = '#print-root ' + PR_CSS.trim().split('\n').join('\n#print-root ');
  try { await DB.open(); }
  catch (e) {
    console.error(e);
    main.innerHTML = `<h1>Enregistrement impossible</h1><p style="margin-top:12px;max-width:60ch">Ce navigateur bloque l’enregistrement local (navigation privée, ou réglage de sécurité). Ouvrez ce fichier avec Chrome, Edge ou Firefox en fenêtre normale.</p>`;
    return;
  }
  const savedSettings = await DB.get('meta', 'settings');
  S.settings = mergeSettings(savedSettings);
  if (!savedSettings || !Array.isArray(savedSettings.annees) || !savedSettings.annees.length) await DB.put('meta', S.settings);
  await loadAll();
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  Graph.load();
  let gRes = null; try { gRes = await Graph.handleRedirect(); } catch (e) { console.error(e); }
  await Disk.load(); try { await corbeillePurger(); } catch (e) { console.warn(e); } majCorbeille();
  applyBrand();
  applyTheme();
  updateDiskBadge();
  route(); psVerifier();
  showVersion(); setTimeout(checkUpdate, 5000);
  if (gRes) graphAfterRedirect(gRes);
  else if (Disk.state === 'granted') setTimeout(() => dataSync(), 800);
}



/* =====================================================================
   Mode jour / mode nuit
   ===================================================================== */
I.moon = svg('<path d="M13.5 9.5A5.5 5.5 0 0 1 6.5 2.5a5.5 5.5 0 1 0 7 7z"/>');
I.sun = svg('<circle cx="8" cy="8" r="3"/><path d="M8 1.5v1.5M8 13v1.5M1.5 8H3M13 8h1.5M3.4 3.4l1 1M11.6 11.6l1 1M3.4 12.6l1-1M11.6 4.4l1-1"/>');
I.camera = svg('<path d="M2 5.5h2.5L6 3.5h4l1.5 2H14v7H2z"/><circle cx="8" cy="9" r="2.2"/>');
const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');
const isDark = () => S.settings.theme === 'dark' || (S.settings.theme !== 'light' && darkQuery.matches);
function applyTheme() {
  const t = S.settings.theme || 'auto';
  if (t === 'auto') document.documentElement.removeAttribute('data-theme');
  else document.documentElement.setAttribute('data-theme', t);
  try { localStorage.setItem('cm-theme', t); } catch (e) { /* stockage indisponible */ }
  const b = $('#theme-btn');
  const dark = isDark();
  b.innerHTML = dark ? `${I.sun}<span>Mode jour</span>` : `${I.moon}<span>Mode nuit</span>`;
  b.setAttribute('aria-label', dark ? 'Passer en mode jour' : 'Passer en mode nuit');
}
$('#theme-btn').addEventListener('click', () => {
  S.settings.theme = isDark() ? 'light' : 'dark';
  applyTheme(); saveSettings();
  if (currentRoute()[0] === 'reglages') routes.reglages();
});
if (darkQuery.addEventListener) darkQuery.addEventListener('change', () => { if (S.settings) applyTheme(); });

/* =====================================================================
   Élèves
   ===================================================================== */
const levelRank = (code) => { const i = S.settings.niveaux.findIndex((n) => n.code === code); return i < 0 ? 99 : i; };
const sortedEleves = () => [...S.eleves].sort((a, b) => levelRank(a.niveau) - levelRank(b.niveau) || a.prenom.localeCompare(b.prenom, 'fr', { sensitivity: 'base' }));
function nicePrenom(s) {
  s = String(s || '').trim().replace(/\s+/g, ' ');
  if (!s) return s;
  if (s === s.toUpperCase() && s !== s.toLowerCase()) return s.toLowerCase().replace(/(^|[\s\-'’])(\p{L})/gu, (m, p, c) => p + c.toUpperCase());
  return s.charAt(0).toUpperCase() + s.slice(1);
}
function saveEleves() { S.elevesModifie = Date.now(); clearTimeout(saveEleves.t); saveEleves.t = setTimeout(() => DB.put('meta', { key: 'eleves', list: S.eleves, modifie: S.elevesModifie }).catch(console.error), 350); }
function saveEtq() { S.etq.modifie = Date.now(); clearTimeout(saveEtq.t); saveEtq.t = setTimeout(() => DB.put('meta', S.etq).catch(console.error), 350); }
function parseEleves(text, defLevel) {
  const codes = S.settings.niveaux.map((n) => n.code);
  const isUp = (w) => w.length > 1 && w === w.toUpperCase() && w !== w.toLowerCase();
  const out = [];
  for (let line of String(text).split(/\r?\n/)) {
    line = line.trim(); if (!line) continue;
    let niveau = defLevel; let naissance = '';
    line = line.replace(/\b(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})\b|\b(\d{4})-(\d{2})-(\d{2})\b/, (m, d, mo, y, Y, M, D) => {
      const iso = Y ? `${Y}-${M}-${D}` : `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      if (isISO(iso)) naissance = iso; return ' ';
    }).trim();
    const keep = (p) => { const u = p.toUpperCase(); if (codes.includes(u)) { niveau = u; return false; } return true; };
    let parts = line.split(/\t|;/).map((x) => x.trim()).filter(Boolean).filter(keep);
    let prenom = '', nom = '';
    if (parts.length >= 2) {
      [prenom, nom] = parts;
      if (isUp(prenom.replace(/[\s\-']/g, '')) && !isUp(nom.replace(/[\s\-']/g, ''))) [prenom, nom] = [nom, prenom];
    } else if (parts.length === 1) {
      const words = parts[0].split(/\s+/).filter(keep);
      const k = words.findIndex((w) => !isUp(w));
      if (words.length >= 2 && k > 0) { nom = words.slice(0, k).join(' '); prenom = words.slice(k).join(' '); }
      else prenom = words.join(' ');
    }
    if (!prenom) continue;
    out.push({ id: uid(), prenom: nicePrenom(prenom), nom: nicePrenom(nom), niveau, photo: null, sel: true, naissance });
  }
  return out;
}
async function photoFromFile(file) {
  const bmp = await createImageBitmap(file);
  const s = Math.min(bmp.width, bmp.height);
  const c = document.createElement('canvas'); c.width = c.height = 320;
  c.getContext('2d').drawImage(bmp, (bmp.width - s) / 2, (bmp.height - s) / 2, s, s, 0, 0, 320, 320);
  return c.toDataURL('image/jpeg', 0.82);
}

/* =====================================================================
   Étiquettes : réglages
   ===================================================================== */
const ETQ_PRESETS = [
  { id: 'petite', nom: 'Petite : marque-place', w: 70, h: 25 },
  { id: 'moyenne', nom: 'Moyenne : casier, porte-manteau', w: 90, h: 35 },
  { id: 'grande', nom: 'Grande : table', w: 140, h: 50 },
  { id: 'bande', nom: 'Bande : modèle à recopier', w: 190, h: 40 },
  { id: 'carte', nom: 'Carte photo : tableau de présence', w: 60, h: 75 },
  { id: 'custom', nom: 'Sur mesure' },
];
const ETQ_INKS = [['#1F2330', 'Noir'], ['#2B3F8F', 'Bleu'], ['#B23A48', 'Rouge'], ['#2E7D5B', 'Vert'], ['#6A4C9C', 'Violet'], ['#B8661E', 'Orange']];
const ECRITURES = [['capitales', 'Capitales'], ['script', 'Script'], ['cursive', 'Attaché']];
function etqDefaults() {
  return {
    key: 'etiquettes', ecritures: ['capitales'], preset: 'moyenne', w: 90, h: 35, exemplaires: 1,
    encre: '#1F2330', encreNiveau: false, initialeCouleur: false, couleurInitiale: '#B23A48', gras: true,
    fond: 'blanc', couleurFond: '#FFF2CC', cadre: 'pointilles', arrondi: true,
    photo: false, nomInitiale: false, ligneCopie: false, memeTaille: true, tailleTexte: 100, tailleInitiale: 100,
    orientation: 'portrait', marge: 8, espace: 3,
    mode: 'taille', colonnes: 2, lignes: 7, colMax: 0, margeH: 8, margeL: 8, espaceH: 3, espaceV: 3,
    ordre: 'lignes', debut: 1, pageParNiveau: false,
  };
}
function hexToRgb(h) { const m = String(h).replace('#', ''); const n = parseInt(m.length === 3 ? m.split('').map((c) => c + c).join('') : m, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function mixHex(a, b, t) { const A = hexToRgb(a), B = hexToRgb(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); }

/* Mesure des textes (même police que l'impression) */
const mctx = document.createElement('canvas').getContext('2d');
const boxCache = new Map();
const ECR_WEIGHT = { capitales: 1, script: 1.2, cursive: 1.75, copie: 1.1 };
let fontsReady = null;
function ensureFonts() {
  if (!fontsReady) {
    fontsReady = Promise.all([
      document.fonts.load('400 100px Andika', 'Léa'),
      document.fonts.load('700 100px Andika', 'Léa'),
      document.fonts.load('400 100px "Playwrite FR Trad"', 'Léa'),
    ]).catch(() => {}).then(() => { boxCache.clear(); });
  }
  return fontsReady;
}
function etqFont(ecr, o) {
  if (ecr === 'cursive') return { family: "'Playwrite FR Trad'", css: '"Playwrite FR Trad"', weight: 400 };
  return { family: "'Andika'", css: 'Andika', weight: o.gras ? 700 : 400 };
}
function textBox(t, ecr, o) {
  const f = etqFont(ecr, o); const key = ecr + f.weight + '|' + t;
  let b = boxCache.get(key); if (b) return b;
  mctx.font = `${f.weight} 100px ${f.css}`;
  const m = mctx.measureText(t); const x = mctx.measureText('x');
  b = { w: m.width / 100, a: Math.max(m.actualBoundingBoxAscent, x.actualBoundingBoxAscent) / 100, d: Math.max(m.actualBoundingBoxDescent, 0) / 100 };
  boxCache.set(key, b); return b;
}
/* Encombrement du prénom quand la première lettre a sa propre taille */
function textBoxInit(txt, ecr, o) {
  const bx = textBox(txt, ecr, o);
  const k = Math.max(0.3, (+o.tailleInitiale || 100) / 100);
  if (k === 1 || !txt) return bx;
  const bf = textBox(Array.from(txt)[0], ecr, o);
  return { w: bx.w + (k - 1) * bf.w, a: Math.max(bx.a, bf.a * k), d: Math.max(bx.d, bf.d * k) };
}
function etqText(e, o, ecr) {
  let t = nicePrenom(e.prenom);
  if (o.nomInitiale && e.nom) t += ' ' + e.nom.trim().charAt(0).toLocaleUpperCase('fr-FR') + '.';
  return ecr === 'capitales' ? t.toLocaleUpperCase('fr-FR') : t;
}
const num = (v, d) => { const n = Number(v); return Number.isFinite(n) ? n : d; };
function etqLayout(o) {
  const PW = o.orientation === 'paysage' ? 297 : 210, PH = o.orientation === 'paysage' ? 210 : 297;
  const my = Math.max(0, num(o.margeH, num(o.marge, 8))), mx = Math.max(0, num(o.margeL, num(o.marge, 8)));
  const gx = Math.max(0, num(o.espaceH, num(o.espace, 3))), gy = Math.max(0, num(o.espaceV, num(o.espace, 3)));
  let w, h, cols, rows, auto = 0;
  if (o.mode === 'grille') {
    cols = Math.min(10, Math.max(1, Math.round(num(o.colonnes, 2)))); rows = Math.min(25, Math.max(1, Math.round(num(o.lignes, 7))));
    w = Math.floor(((PW - 2 * mx - (cols - 1) * gx) / cols) * 10) / 10;
    h = Math.floor(((PH - 2 * my - (rows - 1) * gy) / rows) * 10) / 10;
    if (w < 10 || h < 8) { cols = rows = 0; }
  } else {
    w = Math.max(10, num(o.w, 90)); h = Math.max(8, num(o.h, 35));
    auto = Math.max(0, Math.floor((PW - 2 * mx + gx) / (w + gx)));
    cols = o.colMax > 0 ? Math.min(auto, Math.round(o.colMax)) : auto;
    rows = Math.max(0, Math.floor((PH - 2 * my + gy) / (h + gy)));
  }
  return { PW, PH, mx, my, gx, gy, w, h, cols, rows, auto, per: cols > 0 && rows > 0 ? cols * rows : 0 };
}
function etqGeometry(o, L) {
  const { w, h } = L;
  const pad = Math.min(6, Math.max(2, Math.min(w, h) * 0.09));
  let tx = pad, ty = pad, tw = w - 2 * pad, th = h - 2 * pad, photo = null;
  if (o.photo) {
    if (w >= h * 1.3) { const s = th; photo = { x: pad, y: pad, s }; tx += s + pad * 0.8; tw -= s + pad * 0.8; }
    else { const s = Math.min(tw, th * 0.55); photo = { x: (w - s) / 2, y: pad, s }; ty += s + pad * 0.6; th -= s + pad * 0.6; }
  }
  th = Math.max(th, 1);
  const keys = [...o.ecritures, ...(o.ligneCopie ? ['copie'] : [])];
  const tot = keys.reduce((n, k) => n + ECR_WEIGHT[k], 0);
  const slots = {}; let y = ty;
  for (const k of keys) { const hh = th * ECR_WEIGHT[k] / tot; slots[k] = { top: y, h: hh }; y += hh; }
  return { pad, tx, ty, tw: Math.max(tw, 1), th, photo, slots };
}
function etqSizes(eleves, o, geo) {
  const base = new Map(); const minE = {};
  for (const e of eleves) {
    const s = {};
    for (const ecr of o.ecritures) {
      const bx = textBoxInit(etqText(e, o, ecr), ecr, o);
      const sh = (geo.slots[ecr].h * 0.88) / Math.max(bx.a + bx.d, 0.1);
      const sw = (geo.tw * 0.95) / Math.max(bx.w, 0.01);
      s[ecr] = { sh, sw, b: Math.min(sh, sw) };
      minE[ecr] = Math.min(minE[ecr] ?? Infinity, s[ecr].b);
    }
    base.set(e.id, s);
  }
  const mult = (+o.tailleTexte || 100) / 100;
  const out = new Map();
  for (const [id, s] of base) {
    const r = {};
    for (const ecr of o.ecritures) r[ecr] = Math.min((o.memeTaille ? minE[ecr] : s[ecr].b) * mult, s[ecr].sw, s[ecr].sh * 1.2);
    out.set(id, r);
  }
  return out;
}
let clipN = 0;
const r2 = (n) => Math.round(n * 100) / 100;
function etqSVG(e, o, L, geo, sz) {
  const { w, h } = L;
  const lvc = levelColor(e.niveau);
  const bg = o.fond === 'niveau' ? mixHex(lvc, '#ffffff', 0.35) : o.fond === 'couleur' ? o.couleurFond : '#ffffff';
  const ink = o.encreNiveau ? mixHex(lvc, '#1F2330', 0.6) : o.encre;
  const rx = o.arrondi ? Math.min(4, h * 0.14) : 0;
  let border = '';
  if (o.cadre === 'trait') border = `stroke="#8E95A5" stroke-width="0.3"`;
  else if (o.cadre === 'pointilles') border = `stroke="#9AA0AD" stroke-width="0.3" stroke-dasharray="1.6 1.2"`;
  else if (o.cadre === 'niveau') border = `stroke="${esc(lvc)}" stroke-width="1.6"`;
  const inset = o.cadre === 'niveau' ? 0.8 : 0.15;
  let out = `<svg class="lb" xmlns="http://www.w3.org/2000/svg" width="${w}mm" height="${h}mm" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(e.prenom)}">`;
  out += `<rect x="${inset}" y="${inset}" width="${r2(w - 2 * inset)}" height="${r2(h - 2 * inset)}" rx="${r2(rx)}" fill="${esc(bg)}" ${border || 'stroke="none"'}/>`;
  if (geo.photo) {
    const p = geo.photo; const id = 'lbc' + (++clipN);
    const prx = Math.min(3, p.s * 0.12);
    if (e.photo) out += `<clipPath id="${id}"><rect x="${r2(p.x)}" y="${r2(p.y)}" width="${r2(p.s)}" height="${r2(p.s)}" rx="${r2(prx)}"/></clipPath><image href="${e.photo}" x="${r2(p.x)}" y="${r2(p.y)}" width="${r2(p.s)}" height="${r2(p.s)}" preserveAspectRatio="xMidYMid slice" clip-path="url(#${id})"/>`;
    else out += `<rect x="${r2(p.x)}" y="${r2(p.y)}" width="${r2(p.s)}" height="${r2(p.s)}" rx="${r2(prx)}" fill="#F1F3F6" stroke="#C9CED8" stroke-width="0.3" stroke-dasharray="1 1"/><text x="${r2(p.x + p.s / 2)}" y="${r2(p.y + p.s / 2 + 1.2)}" text-anchor="middle" font-family="Andika" font-size="${r2(Math.min(4, p.s / 5))}" fill="#9AA0AD">photo</text>`;
  }
  const cx = geo.tx + geo.tw / 2;
  o.ecritures.forEach((ecr) => {
    const size = sz[ecr]; const f = etqFont(ecr, o); const sl = geo.slots[ecr];
    const txt = etqText(e, o, ecr); const bx = textBoxInit(txt, ecr, o);
    const y = sl.top + (sl.h - (bx.a + bx.d) * size) / 2 + bx.a * size;
    const chars = Array.from(txt);
    const first = chars.shift() || '';
    const ki = Math.max(0.3, (+o.tailleInitiale || 100) / 100);
    const tAttr = `${o.initialeCouleur ? ` fill="${esc(o.couleurInitiale)}"` : ''}${ki !== 1 ? ` font-size="${r2(size * ki)}"` : ''}`;
    const body = tAttr ? `<tspan${tAttr}>${esc(first)}</tspan>${esc(chars.join(''))}` : esc(first + chars.join(''));
    out += `<text x="${r2(cx)}" y="${r2(y)}" text-anchor="middle" font-family="${f.family}" font-weight="${f.weight}" font-size="${r2(size)}" fill="${esc(ink)}">${body}</text>`;
  });
  if (o.ligneCopie) {
    const sl = geo.slots.copie;
    const x1 = r2(geo.tx + geo.tw * 0.04), x2 = r2(geo.tx + geo.tw * 0.96);
    out += `<line x1="${x1}" x2="${x2}" y1="${r2(sl.top + sl.h * 0.42)}" y2="${r2(sl.top + sl.h * 0.42)}" stroke="#C9CED8" stroke-width="0.25" stroke-dasharray="1 0.8"/>`;
    out += `<line x1="${x1}" x2="${x2}" y1="${r2(sl.top + sl.h * 0.8)}" y2="${r2(sl.top + sl.h * 0.8)}" stroke="#8E95A5" stroke-width="0.35"/>`;
  }
  return out + '</svg>';
}
function etqBuild(o, eleves = sortedEleves().filter((e) => e.sel !== false)) {
  const L = etqLayout(o);
  const n = Math.min(20, Math.max(1, Math.round(+o.exemplaires || 1)));
  const items = []; for (const e of eleves) for (let i = 0; i < n; i++) items.push(e);
  if (!items.length) return { L, items, pages: [] };
  if (!L.per) return { L, items, pages: [], error: true };
  const geo = etqGeometry(o, L);
  const sizes = etqSizes(eleves, o, geo);
  const groups = [];
  if (o.pageParNiveau) { for (const e of items) { const g = groups[groups.length - 1]; if (g && g.niveau === e.niveau) g.list.push(e); else groups.push({ niveau: e.niveau, list: [e] }); } }
  else groups.push({ list: items });
  const start = Math.min(L.per, Math.max(1, Math.round(num(o.debut, 1)))) - 1;
  const cellAt = (i) => (o.ordre === 'colonnes' ? { r: i % L.rows, c: Math.floor(i / L.rows) } : { r: Math.floor(i / L.cols), c: i % L.cols });
  const pages = [];
  let first = true;
  for (const g of groups) {
    let k = 0;
    while (k < g.list.length) {
      let pos = first ? start : 0; first = false;
      let cells = '';
      while (pos < L.per && k < g.list.length) {
        const { r, c } = cellAt(pos);
        const e = g.list[k++];
        cells += etqSVG(e, o, L, geo, sizes.get(e.id)).replace('<svg class="lb"', `<svg class="lb" style="grid-row:${r + 1};grid-column:${c + 1}"`);
        pos++;
      }
      pages.push(`<div class="lb-page" style="width:${L.PW}mm;height:${L.PH}mm;padding:${L.my}mm ${L.mx}mm"><div class="lb-grid" style="grid-template-columns:repeat(${L.cols},${L.w}mm);grid-template-rows:repeat(${L.rows},${L.h}mm);column-gap:${L.gx}mm;row-gap:${L.gy}mm">${cells}</div></div>`);
    }
  }
  return { L, items, pages };
}
const cm = (mm) => String(Math.round(mm) / 10).replace('.', ',');
function layoutInfo(L, o) {
  if (!L.per) return 'Avec ces réglages, aucune étiquette ne tient sur la page.';
  const base = `${plural(L.cols, 'colonne', 'colonnes')} × ${plural(L.rows, 'ligne', 'lignes')}, soit ${L.per} étiquettes par page.`;
  return o.mode === 'grille' ? `${base} Chaque étiquette mesure ${cm(L.w)} × ${cm(L.h)} cm.` : base;
}

/* =====================================================================
   Étiquettes : vue
   ===================================================================== */
routes.etiquettes = function viewEtiquettes() {
  if (!S.ui.lbTab) S.ui.lbTab = S.eleves.length ? 'etiquette' : 'eleves';
  main.innerHTML = `
  <header class="page-head">
    <h1>Élèves et étiquettes</h1>
    <div class="actions"><span class="muted" id="lb-current"></span><span class="muted" id="lb-summary"></span><button class="btn" data-act="pc-save">Enregistrer la planche</button><button class="btn primary" data-act="lb-print">Imprimer les étiquettes</button></div>
  </header>
  <div class="lb-layout">
    <aside class="lb-side">
      <div class="seg" role="tablist">
        <button role="tab" data-act="lb-tab" data-tab="etiquette" aria-selected="${S.ui.lbTab === 'etiquette'}">L’étiquette</button>
        <button role="tab" data-act="lb-tab" data-tab="eleves" aria-selected="${S.ui.lbTab === 'eleves'}">Les élèves <span id="lb-count"></span></button>
        <button role="tab" data-act="lb-tab" data-tab="planches" aria-selected="${S.ui.lbTab === 'planches'}">Planches <span id="lb-pcount"></span></button>
      </div>
      <div id="lb-panel"></div>
    </aside>
    <section class="lb-preview" aria-label="Aperçu des pages">
      <div id="lb-zoom" class="lb-zoom"></div>
      <p class="muted lb-tip">À l’impression, choisissez l’échelle « 100 % » ou « Taille réelle » pour que les étiquettes aient exactement la taille indiquée. Pour un PDF, choisissez « Enregistrer au format PDF » comme imprimante.</p>
    </section>
  </div>`;
  renderEtqPanel();
  renderEtqPreview();
  main.oninput = etqInput;
  main.onchange = etqInput;
  main.onclick = etqClick;
};
window.addEventListener('resize', () => { if (currentRoute()[0] === 'etiquettes') fitEtqPreview(); });
let etqTimer = null;
function schedulePreview() { clearTimeout(etqTimer); etqTimer = setTimeout(renderEtqPreview, 120); }
function fitEtqPreview() {
  const z = $('#lb-zoom'); if (!z) return;
  const page = $('.lb-page', z); if (!page) { z.style.zoom = ''; return; }
  const pw = (S.etq.orientation === 'paysage' ? 297 : 210) * 3.7795;
  z.style.zoom = Math.min(1, (z.parentElement.clientWidth - 34) / pw).toFixed(3);
}
async function renderEtqPreview() {
  const z = $('#lb-zoom'); if (!z) return;
  await ensureFonts();
  if (!$('#lb-zoom')) return;
  const o = S.etq;
  const { L, items, pages, error } = etqBuild(o);
  const info = $('#lb-layout-info'); if (info) info.textContent = layoutInfo(L, o);
  if (o.mode === 'grille' && L.per) { const wi = $('input[data-o=wcm]', main), hi = $('input[data-o=hcm]', main); if (wi && document.activeElement !== wi) wi.value = Math.round(L.w) / 10; if (hi && document.activeElement !== hi) hi.value = Math.round(L.h) / 10; }
  const csel = $('select[data-o=colMax]', main);
  if (csel && o.mode !== 'grille') { const want = `${L.auto}|${o.colMax}`; if (csel.dataset.k !== want) { csel.dataset.k = want; csel.innerHTML = `<option value="0">Automatique (${L.auto})</option>` + Array.from({ length: Math.max(0, L.auto - 1) }, (_, i) => `<option value="${i + 1}" ${+o.colMax === i + 1 ? 'selected' : ''}>${i + 1}</option>`).join(''); } }
  const pl = S.ui.plancheId && S.planches.find((x) => x.id === S.ui.plancheId);
  const cur = $('#lb-current'); if (cur) cur.innerHTML = pl ? `Planche : <strong>${esc(pl.nom)}</strong>${plancheChanged(pl) ? ' (modifiée)' : ''}` : '';
  const sum = $('#lb-summary');
  const cnt = $('#lb-count'); if (cnt) cnt.textContent = `(${S.eleves.length})`;
  if (!S.eleves.length) {
    z.innerHTML = `<div class="empty lb-empty"><p>Ajoutez d’abord la liste de vos élèves : collez-la depuis un tableur ou tapez un prénom par ligne.</p><button class="btn primary" data-act="el-add">${I.plus} Ajouter des élèves</button></div>`;
    if (sum) sum.textContent = ''; z.style.zoom = ''; return;
  }
  if (!items.length) { z.innerHTML = '<div class="empty lb-empty"><p>Aucun élève coché. Cochez les élèves voulus dans l’onglet « Les élèves ».</p></div>'; if (sum) sum.textContent = ''; z.style.zoom = ''; return; }
  if (error) { z.innerHTML = `<div class="empty lb-empty"><p>${o.mode === 'grille' ? 'Avec autant de colonnes et de lignes, les étiquettes deviennent trop petites. Réduisez le nombre de colonnes ou de lignes, ou les marges.' : `L’étiquette (${cm(L.w)} × ${cm(L.h)} cm) ne tient pas sur une page A4 avec ces marges. Réduisez sa taille, les marges, ou passez en paysage.`}</p></div>`; if (sum) sum.textContent = ''; z.style.zoom = ''; return; }
  z.innerHTML = pages.join('');
  if (sum) sum.textContent = `${plural(items.length, 'étiquette', 'étiquettes')} sur ${plural(pages.length, 'page', 'pages')} (${L.per} par page)`;
  fitEtqPreview();
}
function etqPanelHTML() {
  const o = S.etq;
  const ex = (S.eleves[0] && nicePrenom(S.eleves[0].prenom)) || 'Léa';
  const chk = (k, label) => `<label class="check"><input type="checkbox" data-o="${k}" ${o[k] ? 'checked' : ''}> ${label}</label>`;
  return `
  <div class="lb-sec">
    <h3>Écriture</h3>
    <div class="ecr-row">${ECRITURES.map(([k, t]) => `<button type="button" class="ecr" data-act="ecr" data-e="${k}" aria-pressed="${o.ecritures.includes(k)}">
      <b class="${k === 'cursive' ? 'cur' : ''}">${esc(k === 'capitales' ? ex.toLocaleUpperCase('fr-FR') : ex)}</b><small>${t}</small></button>`).join('')}</div>
    <p class="muted small">Plusieurs écritures cochées s’affichent l’une sous l’autre sur la même étiquette.</p>
  </div>
  <div class="lb-sec">
    <h3>Taille de l’étiquette</h3>
    ${o.mode === 'grille' ? '<p class="muted small">La taille est calculée à partir des colonnes et des lignes choisies dans « Mise en page ».</p>' : ''}
    <select data-o="preset" aria-label="Format" ${o.mode === 'grille' ? 'disabled' : ''}>${ETQ_PRESETS.map((p) => `<option value="${p.id}" ${o.preset === p.id ? 'selected' : ''}>${esc(p.nom)}${p.w ? ` (${String(p.w / 10).replace('.', ',')} × ${String(p.h / 10).replace('.', ',')} cm)` : ''}</option>`).join('')}</select>
    <div class="row2">
      <label class="field"><span>Largeur (cm)</span><input type="number" min="1" max="28" step="0.1" data-o="wcm" value="${o.w / 10}" ${o.mode === 'grille' ? 'disabled' : ''}></label>
      <label class="field"><span>Hauteur (cm)</span><input type="number" min="0.8" max="28" step="0.1" data-o="hcm" value="${o.h / 10}" ${o.mode === 'grille' ? 'disabled' : ''}></label>
    </div>
    <label class="field"><span>Taille des lettres : <output id="lb-tt">${o.tailleTexte} %</output></span><input type="range" min="50" max="130" step="5" data-o="tailleTexte" value="${o.tailleTexte}"></label>
    <label class="field"><span>Taille de la première lettre : <output id="lb-ti">${o.tailleInitiale || 100} %</output></span><input type="range" min="50" max="250" step="10" data-o="tailleInitiale" value="${o.tailleInitiale || 100}"></label>
    ${chk('memeTaille', 'Même taille de lettres sur toutes les étiquettes')}
  </div>
  <div class="lb-sec">
    <h3>Couleur des lettres</h3>
    <div class="swatches">
      ${ETQ_INKS.map(([c, n]) => `<button type="button" class="sw" style="--c:${c}" data-act="ink" data-c="${c}" aria-pressed="${!o.encreNiveau && o.encre.toUpperCase() === c.toUpperCase()}" title="${n}" aria-label="${n}"></button>`).join('')}
      <button type="button" class="sw lvl" data-act="ink-lvl" aria-pressed="${!!o.encreNiveau}" title="Couleur du niveau, foncée" aria-label="Couleur du niveau" style="--a:${esc(mixHex(levelColor('PS'), '#1F2330', 0.6))};--b:${esc(mixHex(levelColor('MS'), '#1F2330', 0.6))};--c:${esc(mixHex(levelColor('GS'), '#1F2330', 0.6))}"></button>
      <label class="sw-custom" title="Autre couleur"><input type="color" data-o="encre" value="${esc(o.encre)}" aria-label="Autre couleur"> Autre</label>
    </div>
    <div class="inline-opt">${chk('initialeCouleur', 'Première lettre d’une autre couleur')}<input type="color" data-o="couleurInitiale" value="${esc(o.couleurInitiale)}" aria-label="Couleur de la première lettre"></div>
    ${chk('gras', 'Lettres épaisses (capitales et script)')}
  </div>
  <div class="lb-sec">
    <h3>Fond et cadre</h3>
    <div class="row2">
      <label class="field"><span>Fond</span><select data-o="fond"><option value="blanc" ${o.fond === 'blanc' ? 'selected' : ''}>Blanc</option><option value="niveau" ${o.fond === 'niveau' ? 'selected' : ''}>Couleur du niveau</option><option value="couleur" ${o.fond === 'couleur' ? 'selected' : ''}>Autre couleur</option></select></label>
      <label class="field"><span>Couleur du fond</span><input type="color" data-o="couleurFond" value="${esc(o.couleurFond)}" style="width:100%"></label>
    </div>
    <label class="field"><span>Cadre</span><select data-o="cadre">${[['pointilles', 'Pointillés pour découper'], ['trait', 'Trait fin'], ['niveau', 'Bordure couleur du niveau'], ['aucun', 'Aucun']].map(([v, t]) => `<option value="${v}" ${o.cadre === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
    ${chk('arrondi', 'Coins arrondis')}
  </div>
  <div class="lb-sec">
    <h3>Ajouts</h3>
    ${chk('photo', 'Photo de l’élève')}
    ${chk('nomInitiale', 'Initiale du nom (pour les prénoms en double)')}
    ${chk('ligneCopie', 'Ligne pour recopier le prénom')}
    <label class="field"><span>Exemplaires par élève</span><input type="number" min="1" max="20" step="1" data-o="exemplaires" value="${o.exemplaires}" style="max-width:110px"></label>
  </div>
  <div class="lb-sec">
    <h3>Mise en page de la feuille A4</h3>
    <div class="chip-row">${[['portrait', 'Portrait'], ['paysage', 'Paysage']].map(([v, t]) => `<button type="button" class="toggle" data-act="orient" data-v="${v}" aria-pressed="${o.orientation === v}">${t}</button>`).join('')}</div>
    <div class="seg seg-sm" role="radiogroup" aria-label="Organisation des étiquettes">
      <button type="button" role="radio" data-act="lmode" data-v="taille" aria-checked="${o.mode !== 'grille'}" aria-selected="${o.mode !== 'grille'}">Selon la taille de l’étiquette</button>
      <button type="button" role="radio" data-act="lmode" data-v="grille" aria-checked="${o.mode === 'grille'}" aria-selected="${o.mode === 'grille'}">Colonnes et lignes</button>
    </div>
    ${o.mode === 'grille' ? `<div class="row2">
      <label class="field"><span>Colonnes</span><input type="number" min="1" max="10" step="1" data-o="colonnes" value="${o.colonnes}"></label>
      <label class="field"><span>Lignes</span><input type="number" min="1" max="25" step="1" data-o="lignes" value="${o.lignes}"></label>
    </div>
    <p class="muted small">Idéal pour une planche d’étiquettes autocollantes : reportez le nombre de colonnes et de lignes, et les marges indiquées sur la boîte.</p>`
    : `<label class="field"><span>Nombre de colonnes</span><select data-o="colMax"><option value="0">Automatique</option></select></label>`}
    <p class="lb-info" id="lb-layout-info"></p>
    <div class="row2">
      <label class="field"><span>Marges haut et bas (mm)</span><input type="number" min="0" max="40" step="0.5" data-o="margeH" value="${num(o.margeH, o.marge)}"></label>
      <label class="field"><span>Marges gauche et droite (mm)</span><input type="number" min="0" max="40" step="0.5" data-o="margeL" value="${num(o.margeL, o.marge)}"></label>
      <label class="field"><span>Espace entre colonnes (mm)</span><input type="number" min="0" max="30" step="0.5" data-o="espaceH" value="${num(o.espaceH, o.espace)}"></label>
      <label class="field"><span>Espace entre lignes (mm)</span><input type="number" min="0" max="30" step="0.5" data-o="espaceV" value="${num(o.espaceV, o.espace)}"></label>
    </div>
    <div class="field"><span>Ordre de remplissage</span><div class="chip-row">${[['lignes', 'Ligne par ligne'], ['colonnes', 'Colonne par colonne']].map(([v, t]) => `<button type="button" class="toggle" data-act="ordre" data-v="${v}" aria-pressed="${(o.ordre || 'lignes') === v}">${t}</button>`).join('')}</div></div>
    <label class="field"><span>Commencer à l’emplacement n°</span><input type="number" min="1" max="250" step="1" data-o="debut" value="${o.debut || 1}" style="max-width:110px"></label>
    <p class="muted small" style="margin-top:-6px">Pour finir une planche autocollante déjà entamée : les emplacements sont comptés dans l’ordre de remplissage choisi.</p>
    ${chk('pageParNiveau', 'Commencer chaque niveau sur une nouvelle page')}
    <p><button class="add-link" data-act="etq-reset">Revenir aux réglages de départ</button></p>
  </div>`;
}
function elevesPanelHTML() {
  const lv = activeLevels();
  const list = sortedEleves();
  const codes = [...lv.map((l) => l.code), ...new Set(list.map((e) => e.niveau).filter((c) => !lv.some((l) => l.code === c)))];
  const nSel = list.filter((e) => e.sel !== false).length;
  return `
  <div class="lb-sec" style="border-top:0;padding-top:0">
    <button class="btn primary" data-act="el-add">${I.plus} Ajouter des élèves</button>
    ${list.length ? `<div class="sel-bar"><span class="muted">${nSel} coché${nSel > 1 ? 's' : ''} sur ${list.length}. Cocher :</span>
      <button class="add-link" data-act="sel-all">tous</button>${lv.map((l) => `<button class="gm sm" style="--c:${esc(l.couleur)}" data-act="sel-lvl" data-code="${l.code}" title="Seulement les ${esc(l.nom)}">${esc(l.code)}</button>`).join('')}<button class="add-link" data-act="sel-none">aucun</button></div>` : ''}
  </div>
  ${codes.map((code) => {
    const grp = list.filter((e) => e.niveau === code); if (!grp.length) return '';
    return `<div class="el-group"><h3>${gm(code, 'sm')} ${esc((levelOf(code) || {}).nom || code)} <span class="muted">(${grp.length})</span></h3>
      ${grp.map((e) => `<div class="el-row" data-eid="${e.id}">
        <input type="checkbox" data-el="sel" ${e.sel !== false ? 'checked' : ''} aria-label="Imprimer une étiquette pour ${esc(e.prenom)}">
        <button type="button" class="el-photo" data-act="el-photo" title="${e.photo ? 'Changer ou retirer la photo' : 'Ajouter une photo'}" aria-label="Photo de ${esc(e.prenom)}">${e.photo ? `<img src="${e.photo}" alt="">` : I.camera}</button>
        <input data-el="prenom" value="${esc(e.prenom)}" aria-label="Prénom" placeholder="Prénom">
        <input data-el="nom" value="${esc(e.nom || '')}" aria-label="Nom" placeholder="Nom">
        <select data-el="niveau" aria-label="Niveau">${S.settings.niveaux.filter((n) => n.actif || n.code === e.niveau).map((n) => `<option value="${n.code}" ${n.code === e.niveau ? 'selected' : ''}>${n.code}</option>`).join('')}</select>
        <button type="button" class="icon-btn" data-act="el-del" title="Retirer de la liste" aria-label="Retirer ${esc(e.prenom)}">${I.trash}</button>
        <label class="el-nais">${CAKE}<span>Né(e) le</span><input type="date" data-el="naissance" value="${esc(isISO(e.naissance) ? e.naissance : '')}" aria-label="Date de naissance de ${esc(e.prenom)}" max="${todayISO()}">${isISO(e.naissance) ? `<small>${ageText(e.naissance)}</small>` : ''}</label>
      </div>`).join('')}</div>`;
  }).join('')}
  ${list.length ? '<p class="muted small" style="margin-top:12px">Les photos restent sur cet ordinateur. Elles sont recadrées en carré automatiquement.</p>' : ''}
  ${list.length || (S.settings.classes || []).length ? '<p style="margin-top:10px"><a class="add-link" href="#annee">Nouvelle année scolaire : passage des élèves et anciennes classes</a></p>' : ''}`;
}
function renderEtqPanel() {
  const p = $('#lb-panel'); if (!p) return;
  const top = p.parentElement.scrollTop;
  p.innerHTML = S.ui.lbTab === 'eleves' ? elevesPanelHTML() : S.ui.lbTab === 'planches' ? planchesPanelHTML() : etqPanelHTML();
  const pc = $('#lb-pcount'); if (pc) pc.textContent = S.planches.length ? `(${S.planches.length})` : '';
  if (S.ui.lbTab === 'planches') renderPlancheThumbs();
  if (S.ui.lbTab === 'etiquette') schedulePreview();
  $$('[data-act="lb-tab"]', main).forEach((b) => b.setAttribute('aria-selected', b.dataset.tab === S.ui.lbTab));
  const cnt = $('#lb-count'); if (cnt) cnt.textContent = `(${S.eleves.length})`;
  p.parentElement.scrollTop = top;
}
function etqInput(e) {
  const t = e.target; const o = S.etq;
  if (t.dataset.o) {
    const k = t.dataset.o;
    if (t.type === 'checkbox') o[k] = t.checked;
    else if (k === 'wcm' || k === 'hcm') {
      const v = parseFloat(String(t.value).replace(',', '.')); if (!(v > 0)) return;
      o[k === 'wcm' ? 'w' : 'h'] = Math.round(v * 10);
      const match = ETQ_PRESETS.find((x) => x.w === o.w && x.h === o.h);
      o.preset = match ? match.id : 'custom';
      const sel = $('select[data-o=preset]', main); if (sel) sel.value = o.preset;
    } else if (k === 'preset') {
      o.preset = t.value; const p = ETQ_PRESETS.find((x) => x.id === t.value);
      if (p && p.w) { o.w = p.w; o.h = p.h; $('input[data-o=wcm]', main).value = p.w / 10; $('input[data-o=hcm]', main).value = p.h / 10; }
    } else if (['tailleTexte', 'tailleInitiale', 'exemplaires', 'marge', 'espace', 'margeH', 'margeL', 'espaceH', 'espaceV', 'colonnes', 'lignes', 'debut', 'colMax'].includes(k)) {
      const v = Number(String(t.value).replace(',', '.')); if (t.value === '' || !Number.isFinite(v)) return; o[k] = v;
      if (k === 'tailleTexte') $('#lb-tt').textContent = v + ' %';
      if (k === 'tailleInitiale') $('#lb-ti').textContent = v + ' %';
    } else {
      o[k] = t.value;
      if (k === 'encre') { o.encreNiveau = false; $$('[data-act=ink],[data-act=ink-lvl]', main).forEach((b) => b.setAttribute('aria-pressed', 'false')); }
      if (k === 'couleurInitiale' && e.type === 'input') { o.initialeCouleur = true; const c = $('input[data-o=initialeCouleur]', main); if (c) c.checked = true; }
      if (k === 'couleurFond' && e.type === 'input') { o.fond = 'couleur'; const s = $('select[data-o=fond]', main); if (s) s.value = 'couleur'; }
    }
    saveEtq(); schedulePreview(); return;
  }
  if (t.dataset.el) {
    const row = t.closest('[data-eid]'); const el = S.eleves.find((x) => x.id === row.dataset.eid); if (!el) return;
    const k = t.dataset.el;
    if (k === 'sel') { if (e.type !== 'change') return; el.sel = t.checked; saveEleves(); schedulePreview(); renderEtqPanelSoon(); return; }
    if (k === 'niveau') { if (e.type !== 'change') return; el.niveau = t.value; saveEleves(); renderEtqPanel(); schedulePreview(); return; }
    if (k === 'naissance') { if (t.value && !isISO(t.value)) return; el.naissance = t.value || ''; saveEleves(); const sm = t.parentElement.querySelector('small'); if (sm) sm.textContent = t.value ? ageText(t.value) : ''; else if (t.value) t.insertAdjacentHTML('afterend', `<small>${ageText(t.value)}</small>`); return; }
    if (e.type !== 'input') return;
    el[k] = t.value; saveEleves(); schedulePreview();
  }
}
let panelTimer = null;
function renderEtqPanelSoon() { clearTimeout(panelTimer); panelTimer = setTimeout(() => { const bar = $('.sel-bar .muted', main); if (bar) { const n = S.eleves.filter((x) => x.sel !== false).length; bar.textContent = `${n} coché${n > 1 ? 's' : ''} sur ${S.eleves.length}. Cocher :`; } }, 50); }
async function etqClick(e) {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const o = S.etq;
  const row = b.closest('[data-eid]');
  const el = row && S.eleves.find((x) => x.id === row.dataset.eid);
  if (await plancheClick(b)) return;
  switch (b.dataset.act) {
    case 'lb-tab': S.ui.lbTab = b.dataset.tab; renderEtqPanel(); break;
    case 'ecr': {
      const k = b.dataset.e;
      const next = o.ecritures.includes(k) ? o.ecritures.filter((x) => x !== k) : [...o.ecritures, k];
      if (!next.length) { toast('Gardez au moins une écriture.'); return; }
      o.ecritures = ECRITURES.map(([x]) => x).filter((x) => next.includes(x));
      $$('[data-act=ecr]', main).forEach((x) => x.setAttribute('aria-pressed', o.ecritures.includes(x.dataset.e)));
      saveEtq(); schedulePreview(); break;
    }
    case 'ink': o.encre = b.dataset.c; o.encreNiveau = false; $('input[data-o=encre]', main).value = b.dataset.c; $$('[data-act=ink],[data-act=ink-lvl]', main).forEach((x) => x.setAttribute('aria-pressed', x === b)); saveEtq(); schedulePreview(); break;
    case 'ink-lvl': o.encreNiveau = true; $$('[data-act=ink],[data-act=ink-lvl]', main).forEach((x) => x.setAttribute('aria-pressed', x === b)); saveEtq(); schedulePreview(); break;
    case 'lmode': if (o.mode !== b.dataset.v) { if (b.dataset.v === 'grille') { const L = etqLayout(o); if (L.cols && L.rows) { o.colonnes = L.cols; o.lignes = L.rows; } } o.mode = b.dataset.v; saveEtq(); renderEtqPanel(); schedulePreview(); } break;
    case 'ordre': o.ordre = b.dataset.v; $$('[data-act=ordre]', main).forEach((x) => x.setAttribute('aria-pressed', x === b)); saveEtq(); schedulePreview(); break;
    case 'orient': o.orientation = b.dataset.v; $$('[data-act=orient]', main).forEach((x) => x.setAttribute('aria-pressed', x === b)); saveEtq(); schedulePreview(); break;
    case 'etq-reset': if (confirm('Revenir aux réglages d’étiquette de départ ?')) { S.etq = etqDefaults(); saveEtq(); renderEtqPanel(); schedulePreview(); } break;
    case 'lb-print': {
      const { pages, L } = etqBuild(o);
      if (!pages.length) { toast(S.eleves.length ? 'Rien à imprimer : vérifiez les élèves cochés et la taille de l’étiquette.' : 'Ajoutez d’abord vos élèves.'); return; }
      await ensureFonts();
      printHTML(`<style>@page{size:A4 ${o.orientation === 'paysage' ? 'landscape' : 'portrait'};margin:0}</style>` + pages.join(''));
      void L; break;
    }
    case 'el-add': addElevesDialog(); break;
    case 'sel-all': S.eleves.forEach((x) => (x.sel = true)); saveEleves(); renderEtqPanel(); schedulePreview(); break;
    case 'sel-none': S.eleves.forEach((x) => (x.sel = false)); saveEleves(); renderEtqPanel(); schedulePreview(); break;
    case 'sel-lvl': S.eleves.forEach((x) => (x.sel = x.niveau === b.dataset.code)); saveEleves(); renderEtqPanel(); schedulePreview(); break;
    case 'el-del': if (el && confirm(`Retirer ${el.prenom} de la liste ? Vous pourrez le restaurer depuis la corbeille pendant 30 jours.`)) { await corbeilleMettre({ type: 'Élève', titre: [el.prenom, el.nom].filter(Boolean).join(' '), objets: [{ st: 'eleves', o: el }] }); S.eleves = S.eleves.filter((x) => x !== el); saveEleves(); renderEtqPanel(); schedulePreview(); } break;
    case 'el-photo': {
      if (!el) return;
      let action = 'remplacer';
      if (el.photo) action = await askChoice(`Photo de ${el.prenom}`, 'Remplacer la photo par une autre, ou la retirer ?', [{ v: 'retirer', t: 'Retirer' }, { v: 'remplacer', t: 'Remplacer' }]);
      if (action === 'retirer') { el.photo = null; saveEleves(); renderEtqPanel(); schedulePreview(); }
      else if (action === 'remplacer') pickFiles(async (files) => {
        try { el.photo = await photoFromFile(files[0]); saveEleves(); renderEtqPanel(); schedulePreview(); if (!S.etq.photo) toast('Photo ajoutée. Cochez « Photo de l’élève » dans l’onglet L’étiquette pour l’afficher.'); }
        catch (err) { console.error(err); toast('Cette image n’a pas pu être lue.'); }
      }, false, 'image/*');
      break;
    }
  }
}
function addElevesDialog() {
  const lv = activeLevels();
  dlg.className = ''; dlg.style.width = 'min(560px, calc(100vw - 24px))';
  dlg.innerHTML = `
  <div class="dlg-head"><h2>Ajouter des élèves</h2><button class="icon-btn" data-act="close" aria-label="Fermer">${I.x}</button></div>
  <div class="dlg-body stack">
    <label class="field"><span>Niveau</span><select id="ae-lvl">${lv.map((l) => `<option value="${l.code}">${esc(l.code)} – ${esc(l.nom)}</option>`).join('')}</select></label>
    <label class="field"><span>Un élève par ligne</span><textarea id="ae-txt" rows="10" placeholder="Léa&#10;Noah&#10;Inès Martin&#10;Sacha GS"></textarea></label>
    <p class="muted small">Vous pouvez coller une colonne depuis un tableur, ou l’export ONDE au format « NOM Prénom ». Un niveau écrit sur la ligne (PS, MS, GS) remplace celui choisi au-dessus.</p>
    <p id="ae-count" class="muted"></p>
  </div>
  <div class="dlg-foot"><span class="spacer"></span><button class="btn" data-act="close">Annuler</button><button class="btn primary" data-act="ae-go">Ajouter</button></div>`;
  dlg.showModal();
  S.onDlgClose = null;
  $('#ae-txt').focus();
  const count = () => { const n = parseEleves($('#ae-txt').value, $('#ae-lvl').value).length; $('#ae-count').textContent = n ? `${plural(n, 'élève reconnu', 'élèves reconnus')}.` : ''; };
  dlg.oninput = count; dlg.onchange = count;
  dlg.onclick = (ev) => {
    const b = ev.target.closest('[data-act]'); if (!b) return;
    if (b.dataset.act === 'close') dlg.close();
    if (b.dataset.act === 'ae-go') {
      const list = parseEleves($('#ae-txt').value, $('#ae-lvl').value);
      if (!list.length) { toast('Tapez au moins un prénom.'); return; }
      S.eleves.push(...list); saveEleves();
      dlg.close();
      toast(`${plural(list.length, 'élève ajouté', 'élèves ajoutés')}.`);
      if (currentRoute()[0] === 'etiquettes') { renderEtqPanel(); schedulePreview(); }
    }
  };
}


/* =====================================================================
   Années scolaires
   ===================================================================== */
const anneesTriees = () => [...S.settings.annees].sort((a, b) => a.debut.localeCompare(b.debut));
const anneeOf = (iso) => S.settings.annees.find((a) => isISO(iso) && a.debut <= iso && iso <= a.fin);
function anneeCourante() {
  const t = todayISO();
  return anneeOf(t) || anneesTriees().filter((a) => a.debut > t)[0] || anneesTriees().slice(-1)[0] || null;
}
function anneeIdsPour(iso) { const a = anneeOf(iso) || anneeCourante(); return a ? [a.id] : []; }
function anneesSectionHTML() {
  const cur = anneeOf(todayISO());
  return `<h2>Années scolaires</h2>
    <p class="muted">Rattachez vos ateliers à une ou plusieurs années pour les retrouver avec le filtre de l’onglet Ateliers. Les nouveaux ateliers sont rattachés automatiquement à l’année en cours.</p>
    <table class="set-lv set-an">
      <thead><tr><th>Nom</th><th>Début</th><th>Fin</th><th></th></tr></thead>
      <tbody>${anneesTriees().map((a) => `<tr data-anid="${a.id}">
        <td><input data-an="nom" value="${esc(a.nom)}" aria-label="Nom de l’année"></td>
        <td><input type="date" data-an="debut" value="${esc(a.debut)}" aria-label="Date de début"></td>
        <td><input type="date" data-an="fin" value="${esc(a.fin)}" aria-label="Date de fin"></td>
        <td class="an-state">${cur && cur.id === a.id ? '<span class="tag">en cours</span>' : ''}${a.fin < a.debut ? '<span class="warn small">La fin est avant le début.</span>' : ''}
          <button class="icon-btn" data-act="an-del" title="Supprimer cette année" aria-label="Supprimer l’année ${esc(a.nom)}">${I.trash}</button></td></tr>${periodesRowHTML(a)}${calendrierRowHTML(a)}`).join('')}</tbody>
    </table>
    <p class="muted small" style="margin-top:8px">Les périodes servent à ranger les séquences, cahiers journaux, planifications et rotations. Les dates proposées suivent le calendrier scolaire de l’année (zone et vacances, à régler dans « Calendrier scolaire ») : chaque période commence au retour des vacances. Si le calendrier n’est pas connu, elles sont approximatives : ajustez-les. Les noms des périodes se changent dans « Listes », plus bas.</p>
    <p style="margin-top:10px"><a class="btn small primary" href="#annee">Préparer la nouvelle année (élèves, plan, vacances)</a> <button class="btn small" data-act="an-add">${I.plus} Ajouter une année scolaire</button></p>
    <label class="check" style="margin-top:12px"><input type="checkbox" data-s="alsaceMoselle" ${S.settings.alsaceMoselle ? 'checked' : ''}> École en Alsace-Moselle (Vendredi saint et 26 décembre fériés)</label>`;
}
/* Réglages : calendrier de chaque année (zone, vacances, jours sans classe en plus) */
function calYearHTML(an) {
  const t = todayISO(); const out = [];
  let m = parseISO(an.debut); m = new Date(m.getFullYear(), m.getMonth(), 1);
  const end = parseISO(an.fin);
  for (let i = 0; i < 12 && m <= end; i++, m = new Date(m.getFullYear(), m.getMonth() + 1, 1)) {
    const first = toISO(m); const lead = (m.getDay() + 6) % 7; const nd = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate();
    let cells = '<span></span>'.repeat(lead);
    for (let d = 1; d <= nd; d++) {
      const iso = addDays(first, d - 1); const h = horsClasse(iso); const wd = parseISO(iso).getDay();
      const cls = iso < an.debut || iso > an.fin ? 'out' : !h ? 'cl' : h.type === 'repos' ? (wd === 0 || wd === 6 ? 'we' : 'rp') : h.type;
      cells += `<span class="cy-d ${cls}${iso === t ? ' now' : ''}" title="${esc(fmtShort(iso))}${h && h.type !== 'repos' ? ' : ' + esc(h.nom) : ''}">${d}</span>`;
    }
    out.push(`<div class="cy-m"><b>${esc(premier(m.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })))}</b><div class="cy-g"><i>L</i><i>M</i><i>M</i><i>J</i><i>V</i><i>S</i><i>D</i>${cells}</div></div>`);
  }
  return `<div class="cy">${out.join('')}</div><p class="cy-leg small"><span class="cy-d cl">1</span> classe <span class="cy-d vacances">1</span> vacances <span class="cy-d ferie">1</span> férié <span class="cy-d off">1</span> autre jour sans classe <span class="cy-d rp">1</span> jour sans classe de la semaine</p>`;
}
function classDaysCount(an) { let n = 0; for (let d = an.debut; d <= an.fin; d = addDays(d, 1)) if (isClassDay(d)) n++; return n; }
function calendrierRowHTML(a) {
  const off = vacancesOfficielles(a); const perso = Array.isArray(a.vacances); const vac = perso ? a.vacances : off || [];
  const jo = Array.isArray(a.joursOff) ? a.joursOff : [];
  const open = (S.ui.calOpen || {})[a.id];
  return `<tr class="an-cal" data-anid="${a.id}"><td colspan="4"><details class="cal-det" data-cal-det ${open ? 'open' : ''}>
    <summary>Calendrier scolaire : zone ${zoneOf(a)}, ${plural(classDaysCount(a), 'jour de classe', 'jours de classe')}${jo.length ? `, ${plural(jo.length, 'jour sans classe ajouté', 'jours sans classe ajoutés')}` : ''}</summary>
    <div class="cal-body">
      <label class="field cal-zone"><span>Zone de vacances</span><select data-cal="zone">${Object.entries(ZONES).map(([k, n]) => `<option value="${k}" ${zoneOf(a) === k ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label>
      <p class="muted small">${perso ? `Vacances modifiées à la main.${off ? ' <button class="add-link" data-act="cal-officiel">Revenir au calendrier officiel</button>' : ''}` : off ? 'Calendrier officiel du ministère pour cette zone. Les jours fériés sont calculés automatiquement (dont le lundi de Pâques, l’Ascension et le lundi de Pentecôte).' : '<span class="warn">Le calendrier officiel de cette année n’est pas encore connu de l’application : saisissez les vacances ci-dessous.</span>'}</p>
      <table class="cal-vac"><thead><tr><th>Vacances</th><th>Premier jour sans classe</th><th>Dernier jour sans classe</th><th></th></tr></thead><tbody>
        ${vac.map((v, i) => `<tr data-vi="${i}"><td><input data-cal="vnom" value="${esc(v.nom || '')}" aria-label="Nom des vacances"></td><td><input type="date" data-cal="vdebut" value="${esc(v.debut || '')}" aria-label="Premier jour sans classe"></td><td><input type="date" data-cal="vfin" value="${esc(v.fin || '')}" aria-label="Dernier jour sans classe"></td><td><button class="icon-btn" data-act="cal-vac-del" aria-label="Retirer ${esc(v.nom || 'ces vacances')}">${I.trash}</button></td></tr>`).join('')}
      </tbody></table>
      <button class="btn small" data-act="cal-vac-add">${I.plus} Ajouter des vacances</button>
      <h4>Autres jours sans classe</h4>
      <p class="muted small">Pont, journée pédagogique, fête de l’école… Ils comptent comme des jours sans classe partout dans l’application.</p>
      ${jo.length ? `<table class="cal-vac"><thead><tr><th>Du</th><th>Au (facultatif)</th><th>Motif</th><th></th></tr></thead><tbody>${jo.map((x, i) => `<tr data-oi="${i}"><td><input type="date" data-cal="odate" value="${esc(x.date || '')}" aria-label="Date"></td><td><input type="date" data-cal="ofin" value="${esc(x.fin || '')}" aria-label="Jusqu’au"></td><td><input data-cal="onom" value="${esc(x.nom || '')}" placeholder="Motif" aria-label="Motif"></td><td><button class="icon-btn" data-act="cal-off-del" aria-label="Retirer ce jour">${I.trash}</button></td></tr>`).join('')}</tbody></table>` : ''}
      <button class="btn small" data-act="cal-off-add">${I.plus} Ajouter un jour sans classe</button>
      ${calYearHTML(a)}
    </div></details></td></tr>`;
}
function calMaterialize(a) { if (!Array.isArray(a.vacances)) a.vacances = (vacancesOfficielles(a) || []).map((v) => ({ ...v })); return a.vacances; }
async function calChange(t) {
  const a = S.settings.annees.find((x) => x.id === t.closest('tr[data-anid]').dataset.anid); if (!a) return;
  const k = t.dataset.cal; const v = t.value;
  if (k === 'zone') { a.zone = v; if (Array.isArray(a.vacances) && vacancesOfficielles(a) && confirm('Remplacer aussi les vacances saisies à la main par le calendrier officiel de cette zone ?')) delete a.vacances; }
  else if (k[0] === 'v') { const i = +t.closest('tr[data-vi]').dataset.vi; const L = calMaterialize(a); if (L[i]) L[i][k.slice(1)] = v; }
  else if (k[0] === 'o') { const i = +t.closest('tr[data-oi]').dataset.oi; const L = a.joursOff || []; if (L[i]) L[i][k.slice(1)] = v; }
  await saveSettings(true); refreshAnneesSection();
}
function calClick(b) {
  const tr = b.closest('tr[data-anid]'); if (!tr) return false;
  const a = S.settings.annees.find((x) => x.id === tr.dataset.anid); if (!a) return false;
  const act = b.dataset.act;
  if (act === 'cal-officiel') { if (!confirm('Revenir au calendrier officiel ? Les vacances modifiées à la main seront remplacées.')) return true; delete a.vacances; }
  else if (act === 'cal-vac-add') calMaterialize(a).push({ k: 'autre', nom: 'Vacances', debut: '', fin: '' });
  else if (act === 'cal-vac-del') calMaterialize(a).splice(+b.closest('tr[data-vi]').dataset.vi, 1);
  else if (act === 'cal-off-add') (a.joursOff = a.joursOff || []).push({ date: '', fin: '', nom: '' });
  else if (act === 'cal-off-del') a.joursOff.splice(+b.closest('tr[data-oi]').dataset.oi, 1);
  else return false;
  saveSettings(true).then(refreshAnneesSection); return true;
}
function refreshAnneesSection() { const sec = $('#annees-sec'); if (sec) sec.innerHTML = anneesSectionHTML(); applyBrand(); }
function anneesInput(t) {
  const a = S.settings.annees.find((x) => x.id === t.closest('tr').dataset.anid); if (!a) return;
  if (t.dataset.anp) {
    if (!isISO(t.value)) return;
    a.periodes = { ...(a.periodes || {}), [t.dataset.anp]: { debut: t.value } };
    saveSettings(); clearTimeout(anneesInput.t); anneesInput.t = setTimeout(refreshAnneesSection, 700); return;
  }
  if (t.dataset.an !== 'nom' && !isISO(t.value)) return;
  a[t.dataset.an] = t.value;
  saveSettings(); applyBrand();
  if (t.dataset.an !== 'nom') { clearTimeout(anneesInput.t); anneesInput.t = setTimeout(refreshAnneesSection, 600); }
}
async function anneesClick(b) {
  if (b.dataset.act === 'an-add') {
    const last = anneesTriees().slice(-1)[0];
    const y = last ? +last.debut.slice(0, 4) + 1 : +anneeScolaire().slice(0, 4);
    S.settings.annees.push({ id: uid(), nom: `${y}-${y + 1}`, debut: `${y}-09-01`, fin: `${y + 1}-07-04` });
    await saveSettings(true); refreshAnneesSection();
  } else if (b.dataset.act === 'an-del') {
    const id = b.closest('tr').dataset.anid; const a = S.settings.annees.find((x) => x.id === id);
    if (S.settings.annees.length <= 1) { toast('Gardez au moins une année scolaire.'); return; }
    const n = S.ateliers.filter((x) => (x.annees || []).includes(id)).length;
    const prg = S.programmations.filter((p) => p.anneeId === id);
    if (!confirm(`Supprimer l’année ${a.nom} ?${n ? ` ${plural(n, 'atelier y est rattaché', 'ateliers y sont rattachés')} : ils seront simplement détachés de cette année, pas supprimés.` : ''}${prg.length || S.progressions.some((x) => x.anneeId === id) ? ' Sa programmation et ses progressions seront supprimées.' : ''}`)) return;
    await corbeilleMettre({ type: 'Année scolaire', titre: a.nom, objets: [{ st: 'annees', o: a }, ...prg.map((o) => ({ st: 'programmations', o })), ...S.progressions.filter((x) => x.anneeId === id).map((o) => ({ st: 'progressions', o }))], refs: S.ateliers.filter((x) => (x.annees || []).includes(id)).map((x) => ({ k: 'an', id: x.id, an: id })) });
    for (const p of prg) await DB.del('programmations', p.id);
    S.programmations = S.programmations.filter((p) => p.anneeId !== id);
    for (const p of S.progressions.filter((x) => x.anneeId === id)) await DB.del('progressions', p.id);
    S.progressions = S.progressions.filter((p) => p.anneeId !== id);
    S.settings.annees = S.settings.annees.filter((x) => x.id !== id);
    for (const at of S.ateliers) if ((at.annees || []).includes(id)) { at.annees = at.annees.filter((x) => x !== id); await saveNow('ateliers', at); }
    await saveSettings(true); refreshAnneesSection();
  }
}
function bulkAnneeDialog(list) {
  if (!list.length) return;
  dlg.className = ''; dlg.style.width = 'min(480px, calc(100vw - 24px))';
  dlg.innerHTML = `
  <div class="dlg-head"><h2>Rattacher à une année</h2><button class="icon-btn" data-act="close" aria-label="Fermer">${I.x}</button></div>
  <div class="dlg-body stack">
    <p>${plural(list.length, 'fiche affichée', 'fiches affichées')} avec les filtres actuels.</p>
    <label class="field"><span>Année scolaire</span><select id="ba-an">${anneesTriees().reverse().map((a) => `<option value="${a.id}" ${anneeCourante() && anneeCourante().id === a.id ? 'selected' : ''}>${esc(a.nom)}</option>`).join('')}</select></label>
    <label class="radio"><input type="radio" name="ba-mode" value="ajouter" checked> Ajouter cette année (les autres rattachements sont gardés)</label>
    <label class="radio"><input type="radio" name="ba-mode" value="retirer"> Retirer cette année</label>
  </div>
  <div class="dlg-foot"><span class="spacer"></span><button class="btn" data-act="close">Annuler</button><button class="btn primary" data-act="ba-go">Appliquer</button></div>`;
  dlg.showModal();
  S.onDlgClose = refreshView;
  dlg.oninput = dlg.onchange = null;
  dlg.onclick = async (e) => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    if (b.dataset.act === 'close') { dlg.close(); return; }
    if (b.dataset.act === 'ba-go') {
      const id = $('#ba-an').value; const add = $('input[name=ba-mode]:checked', dlg).value === 'ajouter';
      let n = 0;
      for (const a of list) {
        const has = (a.annees || []).includes(id);
        if (add && !has) { a.annees = [...(a.annees || []), id]; await saveNow('ateliers', a); n++; }
        if (!add && has) { a.annees = a.annees.filter((x) => x !== id); await saveNow('ateliers', a); n++; }
      }
      dlg.close();
      toast(`${plural(n, 'fiche mise à jour', 'fiches mises à jour')}.`);
    }
  };
}

/* =====================================================================
   Planification de la semaine
   ===================================================================== */
const pKey = (tid, d) => tid + '|' + d;
const planCell = (p, tid, d) => (p.cells[pKey(tid, d)] = p.cells[pKey(tid, d)] || []);
const planDayISO = (p, d) => addDays(p.lundi, d - 1);
function planDefaultTranches() {
  const m = modele();
  let src = (m.creneaux || []).filter((c) => !c.commun);
  if (!src.length) src = m.creneaux || [];
  const t = src.map((c) => ({ id: uid(), debut: c.debut || '', fin: c.fin || '', libelle: c.moment || '' }));
  return t.length ? t : [{ id: uid(), debut: '09:20', fin: '10:05', libelle: 'Ateliers' }];
}
function newPlanning(lundi) {
  return { id: uid(), lundi, titre: '', jours: [...S.settings.jours].sort(), tranches: planDefaultTranches(), cells: {}, createdAt: Date.now(), updatedAt: Date.now() };
}
const planOfWeek = (lundi) => S.plannings.find((p) => p.lundi === lundi);
function planLevelsShown() {
  const all = activeLevels().map((l) => l.code);
  if (!S.ui.planNiv) S.ui.planNiv = all;
  S.ui.planNiv = S.ui.planNiv.filter((c) => all.includes(c));
  if (!S.ui.planNiv.length) S.ui.planNiv = all;
  return S.ui.planNiv;
}
const entryVisible = (en) => en.niveau === 'tous' || planLevelsShown().includes(en.niveau);

routes.planification = function viewPlanification(id) {
  main.innerHTML = `
  <header class="page-head">
    <h1>Planification de la semaine</h1>
    <div class="actions"><button class="btn primary" data-act="pl-new">${I.plus} Nouvelle semaine</button></div>
  </header>
  <p class="lead muted">Placez vos ateliers jour par jour et par tranche horaire, pour chaque niveau. Un atelier absent de la bibliothèque peut être créé directement depuis la grille. « Mettre à jour les cahiers journaux » recopie ensuite tout dans les cahiers de la semaine.</p>
  <div class="jr-layout">
    <aside class="jr-list" aria-label="Semaines planifiées"><div id="pl-items"></div></aside>
    <section id="pl-editor"></section>
  </div>`;
  let p = id && S.plannings.find((x) => x.id === id);
  if (!p) {
    const t = todayISO(); const lundi = mondayOf(classOrNext(t));
    p = planOfWeek(lundi) || [...S.plannings].sort((a, b) => b.lundi.localeCompare(a.lundi))[0];
  }
  S.ctx.planning = p || null;
  renderPlanList();
  if (p) renderPlanEditor(p);
  else $('#pl-editor').innerHTML = `<div class="empty"><p>Aucune semaine planifiée. La grille reprend les tranches horaires d’ateliers de votre journée type ; vous pourrez les modifier.</p><button class="btn primary" data-act="pl-new">Planifier cette semaine</button></div>`;
  main.onclick = async (e) => {
    const b = e.target.closest('[data-act]'); if (!b || b.dataset.act !== 'pl-new') return;
    newPlanningDialog();
  };
};
function renderPlanList() {
  const box = $('#pl-items'); if (!box) return;
  const active = S.ctx.planning && S.ctx.planning.id;
  const entries = S.plannings.map((p) => {
    const n = Object.values(p.cells || {}).reduce((s, c) => s + c.length, 0);
    const ref = anneeOf(p.lundi) ? p.lundi : addDays(p.lundi, 4);
    return { ...datedEntry(ref), id: p.id, sort: p.lundi, html: `<a class="jr-item ${p.id === active ? 'active' : ''}" href="#planification/${p.id}"><strong>Semaine du ${esc(fmtDM(p.lundi))}</strong><small>${p.titre ? esc(p.titre) : plural(n, 'atelier planifié', 'ateliers planifiés')}</small></a>` };
  });
  watchTree(box);
  box.innerHTML = treeHTML('planification', entries, { activeId: active }) || '<p class="muted" style="padding:6px 4px">Aucune semaine planifiée.</p>';
}
function newPlanningDialog(lundiInit) {
  const t = todayISO();
  let lundi = mondayOf(classOrNext(t));
  for (let i = 0; i < 52 && planOfWeek(lundi); i++) lundi = addDays(lundi, 7);
  if (isISO(lundiInit)) lundi = mondayOf(lundiInit);
  const sources = [...S.plannings].sort((a, b) => b.lundi.localeCompare(a.lundi));
  dlg.className = ''; dlg.style.width = 'min(520px, calc(100vw - 24px))';
  dlg.innerHTML = `
  <div class="dlg-head"><h2>Nouvelle semaine</h2><button class="icon-btn" data-act="close" aria-label="Fermer">${I.x}</button></div>
  <div class="dlg-body stack">
    <label class="field"><span>Un jour de la semaine à planifier</span><input type="date" id="np-date" value="${lundi}"></label>
    <p class="muted" id="np-info"></p>
    <fieldset class="field stack" style="gap:8px"><legend>Point de départ</legend>
      <label class="radio"><input type="radio" name="np-src" value="vide" checked> Grille vide, avec les tranches horaires de la journée type</label>
      <label class="radio"><input type="radio" name="np-src" value="copie" ${sources.length ? '' : 'disabled'}> Copie d’une semaine déjà planifiée</label>
      <select id="np-copy" ${sources.length ? '' : 'disabled'} aria-label="Semaine à copier">${sources.map((p) => `<option value="${p.id}">Semaine du ${esc(fmtDM(p.lundi))}${p.titre ? ' – ' + esc(p.titre) : ''}</option>`).join('')}</select>
    </fieldset>
  </div>
  <div class="dlg-foot"><span class="spacer"></span><button class="btn" data-act="close">Annuler</button><button class="btn primary" data-act="np-go">Créer la semaine</button></div>`;
  dlg.showModal();
  S.onDlgClose = null;
  const info = () => {
    const v = $('#np-date').value; if (!isISO(v)) return;
    const l = mondayOf(v); const ex = planOfWeek(l); const an = anneeOf(l) || anneeOf(addDays(l, 4));
    $('#np-info').textContent = `Semaine du ${fmtLong(l).toLowerCase()}${an ? `, année ${an.nom}` : ', hors des années scolaires définies'}.${ex ? ' Cette semaine est déjà planifiée : elle sera ouverte.' : ''}`;
  };
  info();
  dlg.oninput = (e) => { if (e.target.id === 'np-date') info(); if (e.target.id === 'np-copy') $('input[value=copie]', dlg).checked = true; };
  dlg.onchange = null;
  dlg.onclick = async (e) => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    if (b.dataset.act === 'close') { dlg.close(); return; }
    if (b.dataset.act !== 'np-go') return;
    const v = $('#np-date').value; if (!isISO(v)) { toast('Choisissez une date.'); return; }
    const l = mondayOf(v);
    const ex = planOfWeek(l);
    if (ex) { dlg.close(); location.hash = '#planification/' + ex.id; return; }
    let p;
    if ($('input[name=np-src]:checked', dlg).value === 'copie') p = clonePlanning(S.plannings.find((x) => x.id === $('#np-copy').value), l);
    else p = newPlanning(l);
    await DB.put('plannings', p); S.plannings.push(p);
    dlg.close();
    location.hash = '#planification/' + p.id;
  };
}
function clonePlanning(src, lundi) {
  const p = JSON.parse(JSON.stringify(src));
  p.id = uid(); p.lundi = lundi; p.createdAt = p.updatedAt = Date.now();
  for (const k of Object.keys(p.cells)) p.cells[k] = p.cells[k].map((en) => ({ ...en, id: uid() }));
  return p;
}
I.grip = svg('<circle cx="6" cy="4" r="1"/><circle cx="10" cy="4" r="1"/><circle cx="6" cy="8" r="1"/><circle cx="10" cy="8" r="1"/><circle cx="6" cy="12" r="1"/><circle cx="10" cy="12" r="1"/>');
function planChip(en, outils = false) {
  const a = findAtelier(en.atelierId); if (!a) return '';
  const lv = en.niveau === 'tous' ? null : levelOf(en.niveau);
  return `<span class="pchip${outils ? ' outils' : ''}" style="--c:${esc(lv ? lv.couleur : '#D9D2C3')}" data-en="${en.id}">
    ${lv ? gm(en.niveau, 'sm') : '<span class="gm sm" style="--c:#E6DFD1" title="Tous les niveaux">Tous</span>'}
    <button class="chip-open" data-act="pl-open" data-aid="${a.id}" title="Voir l’atelier">${esc(a.titre)}</button>
    <button class="pchip-enc" data-act="pl-enc" data-k="${esc(en.encadrement || '')}" title="Encadrement : cliquez pour changer">${esc(plEnc(en.encadrement)[1])}</button>
    ${outils ? `<button class="pchip-t" data-act="pl-copier" title="Copier ou déplacer" aria-label="Copier ou déplacer ${esc(a.titre)}">${I.copy}</button><button class="pchip-t pchip-drag" data-act="pl-poignee" title="Glisser vers une autre case" aria-label="Déplacer ${esc(a.titre)} en le faisant glisser">${I.grip}</button>` : ''}
    <button class="chip-x" data-act="pl-rm" aria-label="Retirer ${esc(a.titre)}">${I.x}</button></span>`;
}
function planEntriesSorted(list) { return [...list].sort((x, y) => (x.niveau === 'tous' ? -1 : levelRank(x.niveau)) - (y.niveau === 'tous' ? -1 : levelRank(y.niveau))); }
function renderPlanEditor(p) {
  const ed = $('#pl-editor'); if (!ed) return;
  S.ctx.planning = p;
  const shown = planLevelsShown(); const defile = $('.cj-wrap', ed) ? $('.cj-wrap', ed).scrollLeft : 0;
  const an = anneeOf(p.lundi) || anneeOf(addDays(p.lundi, 4));
  ed.innerHTML = `
  <div class="ed-head">
    <div class="ed-title">
      <h2 class="ed-date" id="pl-label">Semaine du ${esc(fmtLong(p.lundi).toLowerCase())}</h2>
      <div class="ed-meta"><label class="inline">Lundi de la semaine <input type="date" data-pf="lundi" value="${esc(p.lundi)}"></label><span>${an ? 'Année ' + esc(an.nom) : 'Hors des années scolaires définies'}</span></div>
      <input class="ed-theme" data-pf="titre" value="${esc(p.titre || '')}" placeholder="Thème, album, projet de la semaine (facultatif)" aria-label="Thème de la semaine">
    </div>
    <div class="actions">
      <button class="btn primary" data-act="pl-journaux" title="Crée les cahiers manquants et met à jour les autres">Mettre à jour les cahiers journaux</button>
      <button class="btn" data-act="pl-word">Exporter en Word</button>
      <button class="btn" data-act="pl-pdf">Exporter en PDF</button>
      <button class="btn" data-act="pl-dup">${I.copy} Copier sur la semaine suivante</button>
      <button class="btn quiet danger" data-act="pl-del">Supprimer</button>
    </div>
  </div>
  <div class="pl-filter"><span class="muted">Afficher :</span>${activeLevels().map((l) => `<button class="gm" style="--c:${esc(l.couleur)}" data-act="pl-niv" data-code="${l.code}" aria-pressed="${shown.includes(l.code)}" title="${esc(l.nom)}">${esc(l.code)}</button>`).join('')}<span class="muted small">Les exports suivent ce choix.</span></div>
  <label class="check pl-auto"><input type="checkbox" data-pl-auto ${S.settings.planAuto !== false ? 'checked' : ''}> Mettre à jour tout seuls les cahiers déjà créés, à partir d’aujourd’hui</label>
  <div class="cj-wrap"><table class="cj plan">
    <colgroup><col class="c-pt">${p.jours.map(() => '<col>').join('')}<col class="c-a"></colgroup>
    <thead><tr><th><div class="th-plain">Tranche horaire</div></th>${p.jours.map((d) => { const h = horsClasse(planDayISO(p, d)); return `<th${h ? ' class="th-off"' : ''}><div class="th-plain th-day">${esc(fmtShort(planDayISO(p, d)))}${h ? `<small class="off-tag">${esc(h.nom)}</small>` : ''}</div></th>`; }).join('')}<th><span class="sr">Actions</span></th></tr></thead>
    <tbody>${p.tranches.map((t) => `<tr data-tid="${t.id}">
      <td class="td-h pt"><div class="pt-times"><input type="time" data-tf="debut" value="${esc(t.debut)}" aria-label="Début"><input type="time" data-tf="fin" value="${esc(t.fin)}" aria-label="Fin"></div>
        <textarea data-tf="libelle" rows="1" placeholder="Libellé" aria-label="Libellé de la tranche">${esc(t.libelle || '')}</textarea></td>
      ${p.jours.map((d) => `<td class="pc${horsClasse(planDayISO(p, d)) ? ' td-off' : ''}" data-d="${d}"><div class="pc-list">${planEntriesSorted(planCell(p, t.id, d)).filter(entryVisible).map((en) => planChip(en, true)).join('')}</div><button class="add-link" data-act="pl-add">+ atelier</button></td>`).join('')}
      <td class="td-a"><div class="row-tools">
        <button class="icon-btn" data-act="pt-up" title="Monter" aria-label="Monter la tranche">${I.up}</button>
        <button class="icon-btn" data-act="pt-down" title="Descendre" aria-label="Descendre la tranche">${I.down}</button>
        <button class="icon-btn" data-act="pt-del" title="Supprimer la tranche" aria-label="Supprimer la tranche">${I.trash}</button>
      </div></td></tr>`).join('')}</tbody>
  </table></div>
  <button class="btn small add-row" data-act="pt-add">${I.plus} Ajouter une tranche horaire</button>
  <section class="pl-mat"><h3>Matériel de la semaine</h3>${planMaterielHTML(p)}</section>
  <p class="save-line" id="save-status" aria-live="polite"></p>`;
  autogrowAll(ed); if (defile) $('.cj-wrap', ed).scrollLeft = defile;
  renderPlanList();
  ed.onpointerdown = (e) => { const h = e.target.closest('.pchip-drag'); if (h && !e.button) planGlisser(p, h, e); };
  ed.oninput = (e) => {
    const t = e.target;
    if (t.dataset.pf) {
      if (t.dataset.pf === 'lundi') return;
      p.titre = t.value; saveSoon('plannings', p); clearTimeout(listTimer); listTimer = setTimeout(renderPlanList, 500); return;
    }
    const tr = t.closest('tr[data-tid]'); if (!tr || !t.dataset.tf) return;
    const tt = p.tranches.find((x) => x.id === tr.dataset.tid); tt[t.dataset.tf] = t.value; autogrow(t); saveSoon('plannings', p);
  };
  ed.onchange = async (e) => {
    const t = e.target;
    if (t.matches('[data-pl-auto]')) { S.settings.planAuto = t.checked; saveSettings(); toast(t.checked ? 'Les cahiers déjà créés suivront la planification.' : 'Les cahiers ne changeront que si vous le demandez.'); return; }
    if (t.dataset.pf === 'lundi' && isISO(t.value)) {
      const l = mondayOf(t.value);
      if (l === p.lundi) return;
      const ex = planOfWeek(l);
      if (ex) { toast(`La semaine du ${fmtDM(l)} est déjà planifiée.`); t.value = p.lundi; return; }
      p.lundi = l; saveSoon('plannings', p); renderPlanEditor(p);
    }
  };
  ed.onclick = async (e) => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const tr = b.closest('tr[data-tid]');
    const ti = tr ? p.tranches.findIndex((x) => x.id === tr.dataset.tid) : -1;
    const tranche = ti >= 0 ? p.tranches[ti] : null;
    const td = b.closest('td.pc'); const d = td ? +td.dataset.d : null;
    switch (b.dataset.act) {
      case 'pl-niv': {
        const all = activeLevels().map((l) => l.code); const c = b.dataset.code; let s = planLevelsShown();
        if (s.length === all.length) s = [c]; else if (s.includes(c)) s = s.filter((x) => x !== c); else s = [...s, c];
        S.ui.planNiv = s.length ? s : all; renderPlanEditor(p); break;
      }
      case 'pl-add': planPicker(p, tranche, d); break;
      case 'pl-open': openAtelier(b.dataset.aid); break;
      case 'pl-enc': {
        const id = b.closest('[data-en]').dataset.en; const en = (p.cells[pKey(tranche.id, d)] || []).find((x) => x.id === id); if (!en) break;
        const snap = planAvant(p); const encAvant = en.encadrement || '';
        const i = PL_ENC.findIndex((x) => x[0] === (en.encadrement || '')); en.encadrement = PL_ENC[(i + 1) % PL_ENC.length][0] || undefined;
        if (!en.encadrement) delete en.encadrement;
        await planApres(p, snap, { aids: [en.atelierId], jours: [d], encAvant }); break;
      }
      case 'pl-rm': { const id = b.closest('[data-en]').dataset.en; const k = pKey(tranche.id, d); const snap = planAvant(p); const en = (p.cells[k] || []).find((x) => x.id === id); if (!en) break; p.cells[k] = p.cells[k].filter((x) => x !== en); await planApres(p, snap, { aids: [en.atelierId], jours: [d], texte: `« ${(findAtelier(en.atelierId) || {}).titre || 'Atelier'} » retiré.` }); break; }
      case 'pl-copier': planCopierDialog(p, b.closest('[data-en]').dataset.en, tranche.id, d); break;
      case 'pl-poignee': if (!planGlisser.vient) planCopierDialog(p, b.closest('[data-en]').dataset.en, tranche.id, d); break; /* simple appui */
      case 'pt-add': { const last = p.tranches[p.tranches.length - 1]; p.tranches.push({ id: uid(), debut: last ? last.fin : '', fin: '', libelle: '' }); saveSoon('plannings', p); renderPlanEditor(p); break; }
      case 'pt-up': if (ti > 0) { [p.tranches[ti - 1], p.tranches[ti]] = [p.tranches[ti], p.tranches[ti - 1]]; saveSoon('plannings', p); renderPlanEditor(p); } break;
      case 'pt-down': if (ti >= 0 && ti < p.tranches.length - 1) { [p.tranches[ti + 1], p.tranches[ti]] = [p.tranches[ti], p.tranches[ti + 1]]; saveSoon('plannings', p); renderPlanEditor(p); } break;
      case 'pt-del': {
        const n = p.jours.reduce((s, dd) => s + (p.cells[pKey(tranche.id, dd)] || []).length, 0);
        if (n && !confirm(`Supprimer cette tranche horaire et ses ${plural(n, 'atelier planifié', 'ateliers planifiés')} ?`)) return;
        const snap = planAvant(p); const aids = p.jours.flatMap((dd) => (p.cells[pKey(tranche.id, dd)] || []).map((x) => x.atelierId)); const jours = p.jours.filter((dd) => (p.cells[pKey(tranche.id, dd)] || []).length);
        p.tranches.splice(ti, 1); for (const dd of p.jours) delete p.cells[pKey(tranche.id, dd)];
        await planApres(p, snap, { aids, jours, texte: 'Tranche horaire supprimée.' }); break;
      }
      case 'pl-word': await flushSaves(); exportPlanWord(p); break;
      case 'pl-pdf': await flushSaves(); await policesPretes(['400 12px Lexend', '600 12px Lexend', '700 12px Lexend']); printHTML(planDocHTML(p, false)); toast('Dans la fenêtre d’impression, choisissez « Enregistrer au format PDF » comme imprimante.'); break;
      case 'pl-journaux': await flushSaves(); planToJournals(p); break;
      case 'pl-dup': {
        await flushSaves();
        const l = addDays(p.lundi, 7); const ex = planOfWeek(l);
        if (ex) { toast(`La semaine du ${fmtDM(l)} est déjà planifiée : je l’ouvre.`); location.hash = '#planification/' + ex.id; return; }
        const n = clonePlanning(p, l); await DB.put('plannings', n); S.plannings.push(n);
        toast(`Planification copiée sur la semaine du ${fmtDM(l)}.`); location.hash = '#planification/' + n.id; break;
      }
      case 'pl-del':
        if (confirm(`Mettre la planification de la semaine du ${fmtDM(p.lundi)} à la corbeille ? Vous pourrez la restaurer pendant 30 jours.`)) {
          await flushSaves(); await corbeilleMettre({ type: 'Planification', titre: `Semaine du ${fmtDM(p.lundi)}${p.titre ? ' · ' + p.titre : ''}`, objets: [{ st: 'plannings', o: p }] }); await DB.del('plannings', p.id); S.plannings = S.plannings.filter((x) => x !== p); S.ctx.planning = null;
          if (location.hash === '#planification') routes.planification(null); else location.hash = '#planification';
        }
        break;
    }
  };
}
function planAteliersSemaine(p) {
  const map = new Map();
  for (const t of p.tranches) for (const d of p.jours) for (const en of planCell(p, t.id, d)) {
    if (!entryVisible(en)) continue;
    const a = findAtelier(en.atelierId); if (!a) continue;
    const m = map.get(a.id) || { a, niveaux: new Set(), jours: new Set() };
    m.niveaux.add(en.niveau); m.jours.add(d); (m.encs = m.encs || new Set()); if (en.encadrement) m.encs.add(en.encadrement); map.set(a.id, m);
  }
  return [...map.values()].sort((x, y) => x.a.titre.localeCompare(y.a.titre, 'fr'));
}
const niveauxLabel = (set) => [...set].map((c) => (c === 'tous' ? 'Tous' : c)).sort((a, b) => levelRank(a) - levelRank(b)).join(', ');
const joursLabel = (p, set) => [...set].sort().map((d) => fmtShort(planDayISO(p, d)).split(' ')[0]).join(', ');
function planMaterielHTML(p) {
  const list = planAteliersSemaine(p);
  if (!list.length) return '<p class="muted">Le matériel des ateliers planifiés s’affichera ici, pour préparer la semaine avec l’ATSEM.</p>';
  return `<p><a class="btn small" href="#materiel/${p.lundi}">Cocher le matériel de la semaine</a></p><div class="mat-list">${list.map(({ a, niveaux, jours }) => `<div class="mat-item">
    <div class="mat-h"><button class="add-link mat-title" data-act="pl-open" data-aid="${a.id}">${esc(a.titre)}</button><span class="muted small">${esc(niveauxLabel(niveaux))}, ${esc(joursLabel(p, jours))}</span></div>
    ${a.materiel ? `<p>${nl2br(a.materiel)}</p>` : '<p class="muted small">Matériel non renseigné dans la fiche.</p>'}</div>`).join('')}</div>`;
}

/* Sélecteur avec création d'atelier (commun avec les séquences) */
function planPicker(p, tranche, d) {
  const where = `${fmtDay(planDayISO(p, d))}, ${tranche.debut || ''}${tranche.fin ? ' – ' + tranche.fin : ''}${tranche.libelle ? ' (' + tranche.libelle + ')' : ''}`;
  atelierPicker({ titre: 'Planifier un atelier', where, niv: S.ui.planPickNiv, anneeIso: p.lundi, onPick: (atelierId, niv) => {
    const snap = planAvant(p); const en = { id: uid(), atelierId, niveau: niv }; planCell(p, tranche.id, d).push(en);
    S.ui.planPickNiv = niv;
    if (niv !== 'tous' && !planLevelsShown().includes(niv)) S.ui.planNiv = [...planLevelsShown(), niv];
    planApres(p, snap, { aids: [atelierId], jours: [d], forces: [en.id] });
  } });
}

/* =====================================================================
   Déplacer ou copier un atelier planifié, et cahiers mis à jour tout seuls
   - planAvant(p) avant un changement, planApres(p, snap, …) après : enregistre, met à jour les cahiers des jours
     touchés (déjà créés, d'aujourd'hui ou à venir), et propose « Annuler ».
   ===================================================================== */
const planAvant = (p) => ({ pid: p.id, cells: clone(p.cells), tranches: clone(p.tranches) });
const planJourNom = (p, d) => JOURS_NOMS[d];
const enListe = (l) => (l.length > 1 ? l.slice(0, -1).join(', ') + ' et ' + l[l.length - 1] : l[0] || '');
async function planApres(p, snap, { aids, jours, forces = [], encAvant = '', texte = '' }) {
  saveSoon('plannings', p); renderPlanEditor(p);
  const auto = { aids: new Set(aids), forces: new Set(forces), encAvant }; const faits = [], passes = []; snap.js = [];
  if (S.settings.planAuto !== false) for (const d of [...new Set(jours)].sort()) {
    const date = planDayISO(p, d); const j = journalOn(date); if (!j || j.kind === 'fichier') continue;
    if (!prefillJournal(j, p, { dry: true, auto }).n) continue;
    if (date < todayISO()) { passes.push(planJourNom(p, d)); continue; }
    const avant = JSON.stringify(j.creneaux); prefillJournal(j, p, { auto });
    snap.js.push({ id: j.id, d, avant, apres: JSON.stringify(j.creneaux) }); faits.push(planJourNom(p, d)); await saveNow('journaux', j);
  }
  const cah = (l) => (l.length > 1 ? 'Cahiers de ' : 'Cahier de ') + enListe(l);
  const t = [texte, faits.length ? `${cah(faits)} mis à jour.` : '', passes.length ? `${cah(passes)} : jour passé, non modifié.` : ''].filter(Boolean).join(' ');
  if (t) planInfo(t, snap);
}
/* petit bandeau en bas de l'écran, avec « Annuler » */
function planInfoFin() { clearTimeout(planInfo.tm); const el = $('#plan-info'); if (el) el.remove(); }
function planInfo(texte, snap) {
  planInfoFin(); const el = document.createElement('div'); el.id = 'plan-info'; el.setAttribute('role', 'status');
  el.innerHTML = `<span>${esc(texte)}</span>${snap ? '<button type="button" class="btn small" data-pi="undo">Annuler</button>' : ''}<button type="button" class="icon-btn" data-pi="x" aria-label="Fermer">${I.x}</button>`;
  el.onclick = async (e) => { const b = e.target.closest('[data-pi]'); if (!b) return; planInfoFin(); if (b.dataset.pi === 'undo') await planDefaire(snap); };
  document.body.appendChild(el); planInfo.tm = setTimeout(planInfoFin, 15000);
}
window.addEventListener('hashchange', planInfoFin);
async function planDefaire(snap) {
  const p = S.plannings.find((x) => x.id === snap.pid); if (!p) return;
  p.cells = clone(snap.cells); p.tranches = clone(snap.tranches); await saveNow('plannings', p); let gardes = 0;
  for (const x of snap.js || []) {
    const j = S.journaux.find((y) => y.id === x.id); if (!j) continue;
    if (JSON.stringify(j.creneaux) !== x.apres) { gardes++; continue; } /* modifié depuis : on n'écrase rien */
    j.creneaux = JSON.parse(x.avant); await saveNow('journaux', j);
  }
  if (S.ctx.planning === p) renderPlanEditor(p);
  toast(gardes ? 'Planification remise comme avant. Un cahier modifié entre-temps a été laissé tel quel.' : 'Annulé : tout est comme avant.');
}
const planDeja = (p, en, tid, d) => (p.cells[pKey(tid, d)] || []).some((x) => x !== en && x.atelierId === en.atelierId && x.niveau === en.niveau);
const planTitre = (en) => (findAtelier(en.atelierId) || {}).titre || 'Atelier';
/* vers = [{ tid, d }] ; déplacer : une seule case */
async function planPlacer(p, enId, de, vers, deplacer) {
  const k0 = pKey(de.tid, de.d); const en = (p.cells[k0] || []).find((x) => x.id === enId); if (!en) return;
  const ok = vers.filter((v) => !(v.tid === de.tid && v.d === de.d) && !planDeja(p, en, v.tid, v.d));
  if (!ok.length) { if (vers.some((v) => v.tid !== de.tid || v.d !== de.d)) toast(`« ${planTitre(en)} » est déjà prévu à cet endroit pour ce niveau.`); return; }
  const snap = planAvant(p); const forces = []; const js = enListe([...new Set(ok.map((v) => planJourNom(p, v.d)))]);
  if (deplacer) { p.cells[k0] = p.cells[k0].filter((x) => x !== en); planCell(p, ok[0].tid, ok[0].d).push(en); forces.push(en.id); }
  else for (const v of ok) { const n = { ...clone(en), id: uid() }; planCell(p, v.tid, v.d).push(n); forces.push(n.id); }
  const t = deplacer ? p.tranches.find((x) => x.id === ok[0].tid) : null;
  await planApres(p, snap, { aids: [en.atelierId], jours: [...(deplacer ? [de.d] : []), ...ok.map((v) => v.d)], forces, texte: deplacer ? `« ${planTitre(en)} » déplacé : ${js}${t && t.debut ? ' à ' + t.debut : ''}.` : `« ${planTitre(en)} » copié : ${js}.` });
}
function planCopierDialog(p, enId, tid, d) {
  const en = (p.cells[pKey(tid, d)] || []).find((x) => x.id === enId); if (!en) return;
  let mode = 'copier'; const sel = new Set();
  dlg.className = ''; dlg.style.width = 'min(640px, calc(100vw - 24px))';
  const peindre = () => {
    dlg.innerHTML = `<div class="dlg-head"><h2>Copier ou déplacer</h2><button class="icon-btn" data-act="close" aria-label="Fermer">${I.x}</button></div>
    <div class="dlg-body stack"><p><b>${esc(planTitre(en))}</b>, ${esc(en.niveau === 'tous' ? 'tous les niveaux' : en.niveau)}, ${esc(planJourNom(p, d))}</p>
      <div class="field" role="radiogroup" aria-label="Que faire"><label class="radio"><input type="radio" name="pc-mode" value="copier" ${mode === 'copier' ? 'checked' : ''}> Copier : l’atelier reste aussi à sa place</label><label class="radio"><input type="radio" name="pc-mode" value="deplacer" ${mode === 'deplacer' ? 'checked' : ''}> Déplacer : l’atelier change de case</label></div>
      <p class="muted">${mode === 'copier' ? 'Touchez une ou plusieurs cases.' : 'Touchez la nouvelle case.'}</p>
      <table class="pc-cibles"><thead><tr><th></th>${p.jours.map((x) => `<th>${esc(cap(planJourNom(p, x)).slice(0, 3))}. ${parseISO(planDayISO(p, x)).getDate()}</th>`).join('')}</tr></thead><tbody>
      ${p.tranches.map((t) => `<tr><th>${esc(t.debut || t.libelle || 'Tranche')}</th>${p.jours.map((x) => { const k = pKey(t.id, x); const ici = t.id === tid && x === d; const deja = !ici && planDeja(p, en, t.id, x); return `<td><button type="button" data-cible="${esc(k)}" aria-pressed="${sel.has(k)}" aria-label="${esc(cap(planJourNom(p, x)))} ${esc(t.debut || t.libelle || '')}" ${ici || deja ? 'disabled' : ''}>${ici ? 'ici' : deja ? 'déjà' : sel.has(k) ? '✓' : ''}</button></td>`; }).join('')}</tr>`).join('')}</tbody></table></div>
    <div class="dlg-foot"><span class="spacer"></span><button class="btn" data-act="close">Annuler</button><button class="btn primary" data-act="pc-ok" ${sel.size ? '' : 'disabled'}>${mode === 'copier' ? 'Copier' : 'Déplacer'}</button></div>`;
  };
  peindre(); dlg.showModal(); S.onDlgClose = null; dlg.oninput = dlg.onkeydown = null;
  dlg.onchange = (e) => { if (e.target.name === 'pc-mode') { mode = e.target.value; if (mode === 'deplacer' && sel.size > 1) sel.clear(); peindre(); } };
  dlg.onclick = async (e) => {
    const c = e.target.closest('[data-cible]');
    if (c) { const k = c.dataset.cible; if (sel.has(k)) sel.delete(k); else { if (mode === 'deplacer') sel.clear(); sel.add(k); } peindre(); const f = $$('[data-cible]', dlg).find((x) => x.dataset.cible === k); if (f) f.focus(); return; }
    const b = e.target.closest('[data-act]'); if (!b) return;
    if (b.dataset.act === 'close') { dlg.close(); return; }
    if (b.dataset.act !== 'pc-ok' || !sel.size) return;
    const vers = p.tranches.flatMap((t) => p.jours.filter((x) => sel.has(pKey(t.id, x))).map((x) => ({ tid: t.id, d: x }))); dlg.close();
    await planPlacer(p, enId, { tid, d }, vers, mode === 'deplacer');
  };
}
/* glisser par la poignée : souris, doigt ou stylet. Un simple appui ouvre « Copier ou déplacer ». */
function planGlisser(p, h, e0) {
  e0.preventDefault(); const chip = h.closest('.pchip'); const td0 = h.closest('td.pc'); const ed = $('#pl-editor'); const wrap = $('.cj-wrap', ed);
  const de = { tid: td0.closest('tr').dataset.tid, d: +td0.dataset.d }; const enId = chip.dataset.en; const r = chip.getBoundingClientRect();
  let bouge = false, ombre = null, cible = null, x = e0.clientX, y = e0.clientY, raf = 0, clos = false; S.ui.plBusy = true;
  const viser = () => {
    const el = document.elementFromPoint(x, y); const td = el && el.closest('#pl-editor td.pc'); const n = td && td !== td0 ? td : null;
    if (n !== cible) { if (cible) cible.classList.remove('pc-cible'); cible = n; if (cible) cible.classList.add('pc-cible'); }
  };
  const boucle = () => {
    if (clos) return; const M = 70; const w = wrap.getBoundingClientRect();
    if (y < M) window.scrollBy(0, -12); else if (y > innerHeight - M) window.scrollBy(0, 12);
    if (x < w.left + 40) wrap.scrollLeft -= 12; else if (x > Math.min(w.right, innerWidth) - 40) wrap.scrollLeft += 12;
    viser(); raf = requestAnimationFrame(boucle);
  };
  const move = (e) => {
    if (e.pointerId !== e0.pointerId) return; x = e.clientX; y = e.clientY;
    if (!bouge) {
      if (Math.hypot(x - e0.clientX, y - e0.clientY) < 6) return;
      bouge = true; ombre = chip.cloneNode(true); ombre.classList.add('pchip-ombre'); ombre.removeAttribute('data-en'); ombre.style.width = r.width + 'px'; document.body.appendChild(ombre); chip.classList.add('pchip-part'); raf = requestAnimationFrame(boucle);
    }
    ombre.style.transform = `translate(${r.left + x - e0.clientX}px,${r.top + y - e0.clientY}px)`; viser();
  };
  const fin = (ok) => {
    if (clos) return; clos = true; cancelAnimationFrame(raf); S.ui.plBusy = false; for (const [n, f] of ev) window.removeEventListener(n, f);
    if (ombre) ombre.remove(); chip.classList.remove('pchip-part'); if (cible) cible.classList.remove('pc-cible');
    if (bouge) { planGlisser.vient = true; setTimeout(() => { planGlisser.vient = false; }, 60); } /* le clic qui suit un glissement ne compte pas */
    if (ok && bouge && cible) planPlacer(p, enId, de, [{ tid: cible.closest('tr').dataset.tid, d: +cible.dataset.d }], true);
  };
  const ev = [['pointermove', move], ['pointerup', (e) => { if (e.pointerId === e0.pointerId) { if (bouge) { x = e.clientX; y = e.clientY; viser(); } fin(true); } }], ['pointercancel', () => fin(false)], ['blur', () => fin(false)], ['hashchange', () => fin(false)], ['keydown', (e) => { if (e.key === 'Escape') fin(false); }]];
  for (const [n, f] of ev) window.addEventListener(n, f);
}

/* =====================================================================
   Pré-remplissage des cahiers journaux à partir de la planification de la semaine
   - à la création d'un cahier, les ateliers planifiés ce jour-là y sont placés, avec leur encadrement ;
   - si la planification change ensuite, le cahier propose de se mettre à jour ;
   - seuls les ateliers venus de la planification peuvent être retirés : un ajout à la main n'est jamais touché.
   ===================================================================== */
function planFor(date) {
  if (!isISO(date)) return null;
  const p = planOfWeek(mondayOf(date)); const d = parseISO(date).getDay();
  return p && (p.jours || []).includes(d) ? p : null;
}
/* auto = { aids, forces, encAvant } : mise à jour automatique, limitée aux ateliers qui viennent de changer (aids).
   Elle respecte ce qui a été retiré (cell.retires) ou réglé (encadrement) à la main dans le cahier. */
function prefillJournal(j, p, { dry = false, auto = null } = {}) {
  const J = dry ? JSON.parse(JSON.stringify(j)) : j;
  const d = parseISO(J.date).getDay(); const codes = activeLevels().map((l) => l.code);
  const want = new Set(); let add = 0, rm = 0, enc = 0;
  for (const t of p.tranches) {
    const entries = (p.cells[pKey(t.id, d)] || []).filter((en) => findAtelier(en.atelierId) && (!auto || auto.aids.has(en.atelierId))); if (!entries.length) continue;
    let c = J.creneaux.find((x) => t.debut && x.debut === t.debut) || J.creneaux.find((x) => t.libelle && norm(x.moment).trim() === norm(t.libelle).trim());
    if (!c) {
      c = creneau(t.debut, t.fin, t.libelle, false);
      const i = J.creneaux.findIndex((x) => (x.debut || '99') > (t.debut || '99'));
      if (i < 0) J.creneaux.push(c); else J.creneaux.splice(i, 0, c);
    }
    for (const en of entries) {
      const keys = c.commun ? ['commun'] : en.niveau === 'tous' ? codes : [en.niveau];
      for (const k of keys) {
        const cell = cellOf(c, k); cell.enc = cell.enc || {}; cell.dePlan = cell.dePlan || [];
        const aid = en.atelierId; want.add(c.id + '|' + k + '|' + aid); const la = cell.ateliers.includes(aid);
        if (auto && !la && (cell.retires || []).includes(aid) && !auto.forces.has(en.id)) continue;
        if (!la) { cell.ateliers.push(aid); add++; if (!cell.dePlan.includes(aid)) cell.dePlan.push(aid); if (cell.retires) cell.retires = cell.retires.filter((x) => x !== aid); }
        const e = en.encadrement || ''; const vu = cell.enc[aid] || ''; const su = (cell.encPlan || {})[aid];
        if (auto && la && vu !== (su !== undefined ? su : auto.encAvant || '')) continue; /* réglé à la main dans le cahier */
        if (e && vu !== e) { cell.enc[aid] = e; enc++; } else if (auto && !e && vu) { delete cell.enc[aid]; enc++; }
        if (e || (auto && su !== undefined)) (cell.encPlan = cell.encPlan || {})[aid] = e;
      }
    }
  }
  for (const c of J.creneaux) for (const [k, cell] of Object.entries(c.cells || {})) for (const aid of [...(cell.dePlan || [])]) {
    if (want.has(c.id + '|' + k + '|' + aid) || (auto && !auto.aids.has(aid))) continue;
    cell.dePlan = cell.dePlan.filter((x) => x !== aid);
    if (cell.ateliers.includes(aid)) { cell.ateliers = cell.ateliers.filter((x) => x !== aid); rm++; }
    if (cell.enc) delete cell.enc[aid]; if (cell.encPlan) delete cell.encPlan[aid];
  }
  return { add, rm, enc, n: add + rm + enc };
}
function planChangeText(r) {
  const parts = [];
  if (r.add) parts.push(plural(r.add, 'atelier ajouté', 'ateliers ajoutés'));
  if (r.rm) parts.push(plural(r.rm, 'atelier retiré', 'ateliers retirés'));
  if (r.enc) parts.push(plural(r.enc, 'encadrement précisé', 'encadrements précisés'));
  return parts.length ? ' : ' + parts.join(', ') : '';
}
function planNoteHTML(j) {
  const p = planFor(j.date); if (!p) return '';
  const r = prefillJournal(j, p, { dry: true });
  const lien = `<a href="#planification/${esc(p.id)}">planification de la semaine du ${esc(fmtDM(p.lundi))}</a>`;
  if (!r.n) return (j.creneaux || []).some((c) => Object.values(c.cells || {}).some((x) => (x.dePlan || []).length)) ? `<p class="jr-plan ok">${I.check || ''}Ateliers repris de la ${lien}.</p>` : '';
  const what = []; if (r.add) what.push(plural(r.add, 'atelier à ajouter', 'ateliers à ajouter')); if (r.rm) what.push(plural(r.rm, 'atelier à retirer', 'ateliers à retirer')); if (r.enc) what.push(plural(r.enc, 'encadrement à préciser', 'encadrements à préciser'));
  return `<div class="jr-plan"><span>La ${lien} prévoit des changements pour ce jour : ${what.join(', ')}. Vos ajouts à la main ne seront pas touchés.</span><button class="btn small primary" data-act="j-plan-apply">Mettre à jour ce cahier</button></div>`;
}
/* Bouton de la planification : crée les cahiers manquants et met à jour les autres */
async function planToJournals(p) {
  const days = p.jours.filter((d) => p.tranches.some((t) => (p.cells[pKey(t.id, d)] || []).length) || journalOn(planDayISO(p, d)));
  if (!days.length) { toast('Aucun atelier planifié cette semaine.'); return; }
  if (!confirm(`Mettre à jour les cahiers journaux de ${plural(days.length, 'jour', 'jours')} avec cette planification ?\nLes cahiers manquants seront créés à partir de la journée type. Les ateliers ajoutés à la main dans les cahiers ne sont jamais retirés.`)) return;
  let tot = { add: 0, rm: 0, enc: 0 }, nCrees = 0; const skipped = [], offs = [];
  for (const d of days) {
    const date = planDayISO(p, d);
    let j = journalOn(date);
    if (!j) { if (!p.tranches.some((t) => (p.cells[pKey(t.id, d)] || []).length)) continue; if (horsClasse(date)) { offs.push(fmtShort(date)); continue; } j = await createJournalFromModel(date, 'modele'); nCrees++; continue; }
    if (j.kind === 'fichier') { skipped.push(fmtShort(date)); continue; }
    const r = prefillJournal(j, p); for (const k of ['add', 'rm', 'enc']) tot[k] += r[k];
    if (r.n) await saveNow('journaux', j);
  }
  const txt = planChangeText(tot);
  toast(`${nCrees ? plural(nCrees, 'cahier journal créé', 'cahiers journaux créés') + ' et pré-rempli' + (nCrees > 1 ? 's' : '') : 'Cahiers journaux à jour'}${txt ? (nCrees ? ' ; autres cahiers' : '') + txt : ''}.${skipped.length ? ` Cahiers en fichier ignorés : ${skipped.join(', ')}.` : ''}${offs.length ? ` Pas de cahier créé pour les jours sans classe : ${offs.join(', ')}.` : ''}`);
}

/* Export Word et PDF */
/* Encadrement d'un atelier planifié : clic sur le bouton de l'étiquette pour passer de l'un à l'autre */
const PL_ENC = [['', 'Encadrement ?', ''], ['atsem', 'ATSEM', '#B5695A'], ['enseignante', 'Enseignante', '#4F6AA3'], ['autonomie', 'Autonomie', '#4E8A66']];
const plEnc = (k) => PL_ENC.find((x) => x[0] === (k || '')) || PL_ENC[0];
/* Export de la planification, style « Pastilles » : grille jours × créneaux, puis matériel à cocher */
/* espaces insécables devant : ; ! ? » et après « : pas de signe seul en début de ligne */
const insec = (t) => String(t || '').replace(/ ([:;!?»]|\d+(?=$|[\s,.)]))/g, '\u00a0$1').replace(/« /g, '«\u00a0');
/* Tailles de l'export, en points à l'échelle 1 ; f(n) rend la longueur. Grille : .pl-g, matériel : .pl-m */
function planCSS(f, avant = '') {
  const r = (sel, css) => sel.split(',').map((x) => `${avant}.pl-f ${x}`).join(',') + `{${css}}`;
  return [
    r('.pl-g .pa-tx', `font-size:${f(8.3)}`), r('.pl-g .pa-enc', `font-size:${f(7.8)}`), r('.pl-g .pa-day', `font-size:${f(10)}`),
    r('.pl-g .pa-pill', `width:${f(15)};height:${f(15)};line-height:${f(15)};font-size:${f(6.6)}`), r('.pl-g .pa-pill.pa-tous', `width:auto;padding:0 ${f(4)};border-radius:${f(8)}`),
    r('.pl-g .pa-e', `padding:${f(3)} ${f(6)};margin:0 0 ${f(3)} 0`), r('.pl-g .pa-e .pa-pill', `margin:${f(1)} ${f(5)} 0 0`),
    r('.pl-g .jx-t .pa-c', `padding:${f(4)}`), r('.pl-g .jx-t td.jx-h,.pl-g .jx-t th.jx-h', `width:${f(74)};font-size:${f(8.3)};padding:${f(5)} ${f(4)}`), r('.pl-g .pa-leg', `font-size:${f(7.8)}`),
    r('.pl-m .jx-t td', `font-size:${f(8.8)};padding:${f(5)} ${f(8)}`), r('.pl-m .pa-mat th', `font-size:${f(8.3)}`), r('.pl-m .pa-enc', `font-size:${f(8)}`),
    r('.pl-m .jx-t td.pa-ck', `padding-left:0;padding-right:0`), r('.pl-m .pa-box', `font-size:1pt`),
    r('.pa-enc', 'white-space:nowrap'),
  ].join('\n');
}
/* feuille étroite (portrait) : pastille au-dessus du titre, marges et colonne des heures réduites */
function planCSSEtroit(f, avant) {
  const r = (sel, css) => `${avant}.pl-f ${sel}{${css}}`;
  return `@container (max-width:929px){${[
    r('.pl-g .pa-tx', `clear:left;padding-top:${f(2)}`), r('.pl-g .pa-e', `padding:${f(3)} ${f(4)};margin:0 0 ${f(3)} 0`), r('.pl-g .jx-t .pa-c', `padding:${f(2.5)}`),
    r('.pl-g .jx-t td.jx-h', `width:${f(56)};padding:${f(4)} ${f(1)};font-size:${f(7.8)}`), r('.pl-g .jx-t th.jx-h', `width:${f(56)};padding:0 ${f(1)}`), r('.pl-g .jx-t td.jx-h b', 'white-space:normal'),
    r('.pl-m .jx-t td', `font-size:${f(8.8)};padding:${f(4)} ${f(5)}`), r('.pl-m .jx-t td.pa-ck', 'padding-left:0;padding-right:0'), r('.pl-m .pa-mat th:last-child', 'width:17%!important'), r('.pl-m .pa-mat th', `padding-left:${f(5)};padding-right:0`),
  ].join('')}}`;
}
const PL_FEUILLES = [['p', 1009, 672], ['q', 680, 995]]; /* A4 paysage et portrait, marges retirées, en px */
/* Assemble l'export. Le texte est aussi grand que possible tant que la grille tient sur une page et qu'aucun mot n'est
   coupé, jamais plus petit que l'échelle 1 ; une semaine vraiment trop remplie passe sur plusieurs pages, sans rétrécir. */
function planFeuilles(grille, mat, word) {
  const root = $('#print-root'); const Z = { g: { p: 1.1, q: 1 }, m: { p: 1, q: 1 } };
  const page = (g, m, css) => `<div class="pr jx pl-f"><style>${css}</style><div class="pl-g"${g}>${grille}</div>${mat ? `<div style="page-break-before:always;break-before:page"></div><div class="pl-m"${m}>${mat}</div>` : ''}</div>`;
  const fv = (n) => `calc(${n}*var(--v))`; const cssV = planCSS(fv, '#print-root ') + '\n' + planCSSEtroit(fv, '#print-root ');
  if (!root.firstChild) { /* sinon une impression est en cours : on garde les tailles par défaut */
    root.innerHTML = page('', '', cssV + '\n#print-root .pl-f td{overflow-wrap:normal!important}');
    for (const [k, W, H] of PL_FEUILLES) {
      root.style.cssText = `display:block;position:absolute;left:0;top:0;visibility:hidden;width:${W}px`;
      for (const [n, max] of [['g', 1.5], ['m', 1.3]]) {
        const el = $('.pl-' + n, root); if (!el) continue; const boites = $$(n === 'g' ? '.pa-tx,td.jx-h' : 'td', el).filter((b) => !/[^\s-]{17,}/.test(b.textContent)); /* un mot interminable ne fait pas rapetisser toute la page */ const lignes = $$('tbody tr', el);
        /* pour une échelle : nombre de mots trop larges pour leur case, et nombre de pages */
        const essai = (z) => {
          el.style.setProperty('--v', z.toFixed(2) + 'pt'); const h = el.getBoundingClientRect().height; let pages = 1;
          if (h > H) { const t = el.getBoundingClientRect().top; const th = $('thead', el).getBoundingClientRect().height + 12; let y = lignes[0].getBoundingClientRect().top - t; for (const l of lignes) { const lh = l.getBoundingClientRect().height + 6; if (y + lh > H) { pages++; y = th; } y += lh; } if (pages === 1) pages = 2; }
          return [boites.filter((b) => b.scrollWidth > b.clientWidth + 1).length, pages];
        };
        const [m1, p1] = essai(1); let z = max; for (; z > 1; z -= 0.03) { const [mz, pz] = essai(z); if (mz <= m1 && pz <= p1) break; }
        Z[n][k] = Math.max(1, +z.toFixed(2));
      }
    }
    root.style.cssText = ''; root.innerHTML = '';
  }
  if (word) return page('', '', planCSS((n) => '§' + n).replace(/(\.pl-[gm])([^{]*)\{([^}]*)\}/g, (x, c, sel, css) => `${c}${sel}{${css.replace(/§([\d.]+)/g, (y, n) => (n * Z[c[4]].p).toFixed(1) + 'pt')}}`));
  const v = (n) => ` style="--p:${(Z[n].p * 400 / 3 / 1009).toFixed(4)};--q:${(Z[n].q * 400 / 3 / 680).toFixed(4)}"`; /* 1 pt = 4/3 px, en part de la largeur */
  return page(v('g'), v('m'), cssV);
}
function planDocHTML(p, word = true) {
  const shown = planLevelsShown(); const s = S.settings;
  const all = activeLevels().map((l) => l.code);
  const lvs = activeLevels().filter((l) => shown.includes(l.code));
  const sub = ['Semaine du ' + fmtDM(p.lundi), p.titre, shown.length < all.length ? 'Niveaux : ' + shown.join(', ') : ''].filter(Boolean).join(' · ');
  const dots = lvs.map((l) => `<span class="jx-dot" style="background:${esc(l.couleur)}">&nbsp;</span>`).join('');
  const head = (t, st) => `<table class="jx-head"><tr><td><div class="jx-title">${esc(t)} ${dots}</div><div class="jx-sub">${esc(st)}</div></td><td class="jx-class">${[s.ecole, s.classe, s.enseignant].filter(Boolean).map(esc).join('<br>')}</td></tr></table>`;
  const TOUS = '#DDD8CF';
  const pill = (en) => { const lv = en.niveau === 'tous' ? null : levelOf(en.niveau); return `<span class="pa-pill${lv ? '' : ' pa-tous'}" style="background:${esc(lv ? lv.couleur : TOUS)}">${esc(lv ? lv.code : 'Tous')}</span>`; };
  const encs = new Set();
  const encHTML = (k) => { const e = plEnc(k); if (!e[0]) return ''; encs.add(e[0]); return `<br><span class="pa-enc" style="color:${e[2]}">${esc(e[1])}</span>`; };
  const cellOut = (list) => planEntriesSorted(list).filter(entryVisible).map((en) => {
    const a = findAtelier(en.atelierId); if (!a) return '';
    const lv = en.niveau === 'tous' ? null : levelOf(en.niveau);
    return `<div class="pa-e" style="border-color:${mixHex(lv ? lv.couleur : TOUS, '#000000', 0.15)}">${pill(en)}<div class="pa-tx"><b>${esc(insec(a.titre))}</b>${encHTML(en.encadrement)}</div></div>`;
  }).join('');
  const rows = p.tranches.map((t) => `<tr><td class="jx-h"><b>${esc(t.debut || '')}${t.fin ? ' – ' + esc(t.fin) : ''}</b>${t.libelle ? '<br>' + esc(insec(t.libelle)) : ''}</td>${p.jours.map((d) => `<td class="jx-c pa-c">${cellOut(planCell(p, t.id, d))}</td>`).join('')}</tr>`).join('');
  const usesTous = p.tranches.some((t) => p.jours.some((d) => planCell(p, t.id, d).some((en) => en.niveau === 'tous' && entryVisible(en))));
  const legend = `<p class="pa-leg">${lvs.map((l) => `<span class="pa-pill" style="background:${esc(l.couleur)}">${esc(l.code)}</span> ${esc(l.nom)}`).join(' &nbsp; ')}${usesTous ? ` &nbsp; <span class="pa-pill pa-tous" style="background:${TOUS}">Tous</span> Tous les niveaux` : ''}${encs.size ? ` &nbsp;·&nbsp; Encadrement : ${PL_ENC.filter((e) => encs.has(e[0])).map((e) => `<span style="color:${e[2]}">${esc(e[1])}</span>`).join(' · ')}` : ''}</p>`;
  const mats = planAteliersSemaine(p);
  const matPage = mats.length ? `${head('Matériel de la semaine', 'Semaine du ' + fmtDM(p.lundi) + ' · à cocher en préparant')}
    <table class="jx-t pa-mat"><thead><tr><th class="pa-ck"></th><th style="width:24%">Atelier</th><th style="width:20%">Niveaux et jours</th><th>Matériel</th>${mats.some((m) => m.encs.size) ? '<th style="width:13%">Encadrement</th>' : ''}</tr></thead>
    <tbody>${mats.map((m) => `<tr><td class="pa-ck"><span class="pa-box">&nbsp;</span></td><td><b>${esc(insec(m.a.titre))}</b></td><td class="pa-mu">${esc(niveauxLabel(m.niveaux))}<br>${esc(joursLabel(p, m.jours))}</td><td>${nl2br(insec(m.a.materiel || ''))}</td>${mats.some((x) => x.encs.size) ? `<td>${[...m.encs].map((k) => plEnc(k)).filter((e) => e[0]).map((e) => `<span class="pa-enc" style="color:${e[2]}">${esc(e[1])}</span>`).join('<br>')}</td>` : ''}</tr>`).join('')}</tbody></table>
    <table class="jx-t jx-notes"><tr><td class="jx-c"><b>À commander ou à demander</b><br>&nbsp;</td></tr></table>` : '';
  const grille = `${head('Planification des ateliers', sub)}
    <table class="jx-t"><thead><tr><th class="jx-h"></th>${p.jours.map((d) => `<th class="pa-day">${esc(premier(fmtShort(planDayISO(p, d))))}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table>
    ${legend}`;
  return planFeuilles(grille, matPage, word);
}
function exportPlanWord(p) {
  const html = wordDoc('Planification de la semaine', planDocHTML(p));
  download(new Blob(['\ufeff', html], { type: 'application/msword' }), `planification-semaine-${p.lundi}.doc`);
  toast('Fichier Word téléchargé. Word peut afficher un message sur le format : acceptez l’ouverture.');
}


/* =====================================================================
   Dossier de stockage : copie rangée de chaque fichier déposé
   (dossier réseau, clé USB, dossier OneDrive ou Nextcloud…)
   ===================================================================== */
I.folder = svg('<path d="M1.8 4.2A1.2 1.2 0 0 1 3 3h3.2l1.5 1.6H13a1.2 1.2 0 0 1 1.2 1.2v6.2A1.2 1.2 0 0 1 13 13.2H3A1.2 1.2 0 0 1 1.8 12z"/>');
I.network = svg('<rect x="2" y="2.5" width="12" height="5" rx="1"/><path d="M8 7.5v3M3 13.5h10M8 10.5v3"/><circle cx="4.5" cy="5" r=".6"/>');
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const Disk = {
  supported: typeof window.showDirectoryPicker === 'function',
  meta: { key: 'disque', handle: null, nom: '', chemin: '', sauvegardes: true, lisibles: true, removals: [], lastSync: null, erreur: '' },
  state: 'none', paths: new Map(), busy: false, again: false,
  async load() {
    const m = await DB.get('meta', 'disque');
    this.meta = { key: 'disque', handle: null, nom: '', chemin: '', sauvegardes: true, lisibles: true, removals: [], lastSync: null, erreur: '', ...(m || {}) };
    const files = await DB.all('files');
    this.paths = new Map(files.filter((f) => f.diskPath).map((f) => [f.id, f.diskPath]));
    await this.check();
  },
  async check() {
    if (!this.meta.handle) { this.state = this.supported ? 'none' : 'unsupported'; return this.state; }
    try { this.state = (await this.meta.handle.queryPermission({ mode: 'readwrite' })) === 'granted' ? 'granted' : 'prompt'; }
    catch (e) { this.state = 'prompt'; }
    return this.state;
  },
  saveMeta() { return DB.put('meta', this.meta).catch(console.error); },
  async choose() {
    const h = await window.showDirectoryPicker({ id: 'ma-classe', mode: 'readwrite' });
    if (h.requestPermission && (await h.requestPermission({ mode: 'readwrite' })) !== 'granted') throw new Error('Autorisation refusée');
    let same = false;
    if (this.meta.handle) { try { same = await this.meta.handle.isSameEntry(h); } catch (e) { same = false; } }
    if (!same) await this.resetPaths();
    this.meta.handle = h; this.meta.nom = h.name; this.meta.erreur = '';
    await this.saveMeta(); this.state = 'granted';
  },
  async resetPaths() {
    this.meta.synced = {}; Sync.idx = null;
    const files = await DB.all('files');
    for (const f of files) if (f.diskPath) { delete f.diskPath; await DB.put('files', f); }
    this.paths.clear(); this.meta.removals = []; this.meta.lisiblesMap = {};
  },
  async reconnect() {
    if (!this.meta.handle) return false;
    try { this.state = (await this.meta.handle.requestPermission({ mode: 'readwrite' })) === 'granted' ? 'granted' : 'prompt'; }
    catch (e) { this.state = 'prompt'; }
    updateDiskBadge();
    return this.state === 'granted';
  },
  async forget() {
    await this.resetPaths();
    this.meta.handle = null; this.meta.nom = ''; this.meta.erreur = ''; this.meta.lastSync = null;
    await this.saveMeta(); await this.check(); updateDiskBadge();
  },
  async dir(parts, create = true) { let d = this.meta.handle; for (const p of parts) d = await d.getDirectoryHandle(p, { create }); return d; },
  async write(path, blob) {
    const parts = path.split('/'); const name = parts.pop();
    const d = await this.dir(parts);
    const fh = await d.getFileHandle(name, { create: true });
    const w = await fh.createWritable(); await w.write(blob); await w.close();
  },
  async remove(path) {
    const parts = path.split('/'); const name = parts.pop();
    try { const d = await this.dir(parts, false); await d.removeEntry(name); }
    catch (e) { if (e.name === 'NotFoundError' || e.name === 'TypeError') return; throw e; }
    for (let i = parts.length; i > 0; i--) {
      try { const parent = await this.dir(parts.slice(0, i - 1), false); await parent.removeEntry(parts[i - 1]); }
      catch (e) { break; }
    }
  },
};
function cleanName(s, max = 90) {
  const t = String(s || '').replace(/[\\/:*?"<>|\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max).trim().replace(/[. ]+$/, '');
  return t || 'Sans titre';
}
function extOf(name, kind) {
  const m = String(name || '').match(/\.([a-z0-9]{1,6})$/i);
  if (m) return '.' + m[1].toLowerCase();
  return { pdf: '.pdf', docx: '.docx', doc: '.doc', odt: '.odt', image: '.jpg' }[kind] || '';
}
const sortCodes = (codes) => [...codes].sort((a, b) => levelRank(a) - levelRank(b));
/* Arborescence :
   Ateliers/<domaine>/<titre> (PS-MS).pdf
   Cahiers journaux/<année scolaire>/<2026-12 décembre>/<2026-12-01 mardi - thème>.docx
   Documentation/<dossiers>/<titre>.pdf
   Sauvegardes/sauvegarde-classe-<date>.zip */
function diskParts(fileId) {
  const a = S.ateliers.find((x) => x.fileId === fileId);
  if (a) {
    const lv = (a.niveaux || []).length ? ` (${sortCodes(a.niveaux).join('-')})` : '';
    return ['Ateliers', cleanName(a.domaine || 'À classer'), cleanName(a.titre + lv) + extOf(a.fileName, a.fileKind)];
  }
  const j = S.journaux.find((x) => x.fileId === fileId && x.kind === 'fichier');
  if (j && isISO(j.date)) {
    const an = anneeOf(j.date); const d = parseISO(j.date);
    return ['Cahiers journaux', cleanName(an ? an.nom : 'Hors année scolaire'), `${j.date.slice(0, 7)} ${MOIS[d.getMonth()]}`,
      cleanName(`${j.date} ${JOURS[d.getDay()]}${j.titre ? ' - ' + j.titre : ''}`) + extOf(j.fileName, j.fileKind)];
  }
  const doc = (S.documents || []).find((x) => x.fileId === fileId);
  if (doc) return ['Documentation', ...dossierChain(doc.dossierId).map((f) => cleanName(f.nom)), cleanName(doc.titre) + extOf(doc.fileName, doc.fileKind)];
  for (const e of S.corbeille) for (const { o } of e.objets) if (o.fileId === fileId) return ['Corbeille', cleanName(o.titre || o.date) + extOf(o.fileName, o.fileKind)];
  return null;
}
function uniquePath(parts, used, id) {
  const base = parts.slice(0, -1).join('/');
  const name = parts[parts.length - 1];
  const m = name.match(/^(.*?)(\.[a-z0-9]{1,6})?$/i);
  const stem = m[1], ext = m[2] || '';
  let path = (base ? base + '/' : '') + name; let n = 2;
  while (used.has(path.toLowerCase()) && used.get(path.toLowerCase()) !== id) path = `${base}/${stem} (${n++})${ext}`;
  used.set(path.toLowerCase(), id);
  return path;
}
async function diskPlan() {
  const files = (await DB.all('files')).sort((a, b) => a.id.localeCompare(b.id));
  const used = new Map(); const plan = [];
  for (const f of files) { const parts = diskParts(f.id); if (parts) plan.push({ f, path: uniquePath(parts, used, f.id) }); }
  return plan;
}
async function diskPendingCount() {
  if (!Disk.meta.handle) return 0;
  return (await diskPlan()).filter(({ f, path }) => f.diskPath !== path).length + (Disk.meta.removals || []).length;
}
let diskTimer = null;
function diskSyncSoon(delay = 1200) {
  if (!Disk.meta.handle) return;
  clearTimeout(diskTimer); diskTimer = setTimeout(() => diskSync(), delay);
}
async function diskSync({ force = false, verbose = false } = {}) {
  if (!Disk.meta.handle) return 0;
  if (Disk.state !== 'granted') await Disk.check();
  if (Disk.state !== 'granted') { updateDiskBadge(); return 0; }
  if (Disk.busy) { Disk.again = true; return 0; }
  Disk.busy = true;
  let n = 0;
  try {
    const plan = await diskPlan();
    const targets = new Set(plan.map((x) => x.path.toLowerCase()));
    const todo = plan.filter(({ f, path }) => force || f.diskPath !== path);
    if (verbose && todo.length) toast(`Écriture de ${plural(todo.length, 'fichier', 'fichiers')} dans « ${Disk.meta.nom} »…`, true);
    for (const { f, path } of todo) {
      await Disk.write(path, f.blob);
      if (f.diskPath && f.diskPath !== path && !targets.has(f.diskPath.toLowerCase())) await Disk.remove(f.diskPath);
      f.diskPath = path; await DB.put('files', f); Disk.paths.set(f.id, path); n++;
    }
    const left = [];
    for (const p of Disk.meta.removals || []) { if (targets.has(p.toLowerCase())) continue; try { await Disk.remove(p); } catch (e) { left.push(p); } }
    Disk.meta.removals = left;
    Disk.meta.lastSync = Date.now(); Disk.meta.erreur = '';
    await Disk.saveMeta();
    if (verbose) toast(n ? `${plural(n, 'fichier écrit', 'fichiers écrits')} dans « ${Disk.meta.nom} ».` : `Le dossier « ${Disk.meta.nom} » est déjà à jour.`);
    if (n && !Sync.busy) dataSyncSoon(600);
  } catch (e) {
    console.error(e);
    Disk.meta.erreur = e.name === 'NotAllowedError' ? 'Autorisation retirée' : (e.message || e.name);
    if (e.name === 'NotAllowedError') Disk.state = 'prompt';
    await Disk.saveMeta();
    toast(`Écriture dans le dossier de stockage impossible (${Disk.meta.erreur}). Les fichiers restent dans l’application et seront écrits plus tard.`);
  } finally {
    Disk.busy = false; updateDiskBadge();
    if (currentRoute()[0] === 'reglages') refreshDiskSection();
    if (Disk.again) { Disk.again = false; diskSyncSoon(300); }
  }
  return n;
}
/* Suppression d'un fichier : dans l'application et dans le dossier */
async function dropFile(id) {
  if (!id) return;
  const path = Disk.paths.get(id);
  if (path) {
    Disk.paths.delete(id);
    let done = false;
    if (Disk.state === 'granted') { try { await Disk.remove(path); done = true; } catch (e) { done = false; } }
    if (!done) { Disk.meta.removals = [...(Disk.meta.removals || []), path]; }
    await Disk.saveMeta();
  }
  await DB.del('files', id);
}
async function diskWriteBackup(name, blob) {
  if (!Disk.meta.handle || !Disk.meta.sauvegardes) return false;
  if (Disk.state !== 'granted') await Disk.check();
  if (Disk.state !== 'granted') return false;
  try { await Disk.write('Sauvegardes/' + name, blob); return true; } catch (e) { console.error(e); return false; }
}
function autoBackupHTML(m) {
  return `<label class="check" style="margin-top:6px"><input type="checkbox" data-diskopt="autoSauvegarde" ${m.autoSauvegarde !== false ? 'checked' : ''}> Sauvegarde automatique chaque semaine dans « ${esc(AUTO_DIR.replace('/', ' / '))} » (les ${AUTO_GARDER} dernières sont gardées)</label>
    <p class="muted small" style="margin:2px 0 0 26px">${m.autoDerniere ? `Dernière : ${esc(ilya(m.autoDerniere))}. ` : ''}<button class="add-link" data-act="auto-now">Faire une sauvegarde maintenant</button></p>`;
}
function updateDiskBadge() {
  const rn = $('#rail-note'); if (rn) rn.textContent = Disk.isGraph() ? `Vos données sont enregistrées dans votre OneDrive, dossier « ${Disk.meta.nom} ».` : Disk.meta.handle ? `Vos données sont enregistrées dans le dossier « ${Disk.meta.nom} ».` : 'Vos données restent sur cet ordinateur, dans ce navigateur.';
  const b = $('#disk-badge'); if (!b) return;
  const need = Disk.meta.handle && (Disk.state === 'prompt' || Disk.meta.erreur);
  b.hidden = !need;
  if (need) b.innerHTML = `${Disk.isGraph() ? I.cloud : I.network}<span>${Disk.state === 'prompt' ? (Disk.isGraph() ? 'Reconnecter OneDrive' : 'Reconnecter le dossier') : (Disk.isGraph() ? 'OneDrive : réessayer' : 'Dossier : réessayer')}</span>`;
}
$('#disk-badge').addEventListener('click', async () => {
  const ok = Disk.state === 'granted' || (await Disk.reconnect());
  if (ok) { await dataSync({ verbose: true }); await diskSync({ verbose: false }); } else toast('Le navigateur n’a pas donné accès au dossier.');
});

/* Section des réglages */
function diskSectionHTML() {
  const m = Disk.meta;
  let state;
  const G = Disk.isGraph(); const local = Disk.supported && !G;
  if (G) state = '';
  else if (!Disk.supported) state = Graph.available() ? '<p class="muted">Sur cet appareil, utilisez « OneDrive en direct » ci-dessus.</p>' : '<p class="warn">Ce navigateur ne sait pas écrire dans un dossier. Ouvrez l’application avec Google Chrome ou Microsoft Edge sur ordinateur pour utiliser cette fonction.</p>';
  else if (!m.handle) state = '<p class="muted">Aucun dossier choisi : les fichiers sont conservés uniquement dans l’application.</p>';
  else if (Disk.state === 'granted') { const last = Math.max(m.lastSync || 0, m.dataSync || 0); state = `<p class="disk-ok">${I.network} Connecté au dossier <strong>${esc(m.nom)}</strong>.${last ? ` Dernier enregistrement : ${esc(new Date(last).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' }))}.` : ''}</p><p class="muted" id="disk-pending"></p>`; }
  else state = `<p class="warn">Dossier <strong>${esc(m.nom)}</strong> choisi, mais le navigateur demande votre accord à chaque nouvelle ouverture de l’application. Cliquez sur « Reconnecter ». Les fichiers déposés entre-temps seront écrits à ce moment-là.</p><p class="muted" id="disk-pending"></p>`;
  return `${graphBlockHTML()}${G || Graph.available() ? '' : `<div class="od-callout">${I.cloud}<div><strong>OneDrive (compte Outlook)</strong><p class="muted small">${m.handle ? `Connecté au dossier « ${esc(m.nom)} ». Revoir la configuration ou vérifier la connexion.` : 'Un assistant pas à pas pour enregistrer tout votre travail dans OneDrive.'}</p></div><a class="btn ${m.handle ? '' : 'primary'}" href="#onedrive">${m.handle ? 'Vérifier OneDrive' : 'Configurer OneDrive'}</a></div>`}
    <h2>${G ? 'Contenu du dossier OneDrive' : Graph.available() ? 'Ou : un dossier de l’ordinateur' : 'Dossier de stockage des fichiers'}</h2>
    <p>Tout le contenu de l’application est enregistré en continu dans ce dossier : cahiers journaux, séquences, planifications, ateliers, documentation, planches d’étiquettes, élèves et réglages, ainsi que les fichiers déposés, rangés automatiquement. Choisissez de préférence un dossier synchronisé avec un cloud (OneDrive, Nuage…) ou un dossier réseau de l’école.</p>
    <p>Sur un autre ordinateur, ou si les données du navigateur sont effacées, choisissez simplement le même dossier : tout est récupéré. Deux ordinateurs reliés au même dossier, à l’école et à la maison, se transmettent leurs modifications ; pour chaque élément, la version la plus récente l’emporte.</p>
    ${state}
    ${m.erreur && m.handle ? `<p class="warn">Dernière erreur : ${esc(m.erreur)}.</p>` : ''}
    ${local || G ? `${local ? `<div class="actions" style="margin:12px 0">
      ${!m.handle ? `<button class="btn primary" data-act="disk-choose">${I.folder} Choisir le dossier…</button>`
        : `${Disk.state !== 'granted' ? '<button class="btn primary" data-act="disk-reconnect">Reconnecter</button>' : '<button class="btn" data-act="disk-sync">Tout réécrire maintenant</button>'}
           <button class="btn" data-act="disk-choose">Choisir un autre dossier…</button>
           <button class="btn quiet danger" data-act="disk-forget">Ne plus utiliser ce dossier</button>`}
    </div>
    <div class="form-grid">
      <label class="field"><span>Chemin réseau, pour mémoire</span><input data-disk="chemin" value="${esc(m.chemin || '')}" placeholder="\\\\serveur-ecole\\classes\\Ma classe"></label>
    </div>` : `<div class="actions" style="margin:12px 0"><button class="btn" data-act="disk-sync">Tout réécrire maintenant</button></div>`}
    <label class="check" style="margin-top:10px"><input type="checkbox" data-diskopt="lisibles" ${m.lisibles !== false ? 'checked' : ''}> Ajouter une copie lisible de chaque cahier journal, séquence, planification (Word) et planche d’étiquettes (page à imprimer)</label>
    <label class="check" style="margin-top:6px"><input type="checkbox" data-diskopt="sauvegardes" ${m.sauvegardes ? 'checked' : ''}> Enregistrer aussi les sauvegardes .zip dans ce dossier</label>
    ${autoBackupHTML(m)}
    <details class="disk-help">
      <summary>Comment le dossier est rangé, et comment choisir un dossier réseau</summary>
      <ul class="disk-tree">
        <li>${I.folder} Ateliers<ul><li>${I.folder} Premiers outils mathématiques<ul><li>Boîte à compter (MS).pdf</li></ul></li><li>${I.folder} À classer <span class="muted">(fiches sans domaine)</span></li></ul></li>
        <li>${I.folder} Cahiers journaux<ul><li>Journée type.doc</li><li>${I.folder} 2026-2027<ul><li>${I.folder} 2026-12 décembre<ul><li>2026-12-01 mardi.doc</li><li>2026-12-03 jeudi.doc</li></ul></li></ul></li></ul></li>
        <li>${I.folder} Documentation<ul><li>${I.folder} Anglais<ul><li>${I.folder} Chansons<ul><li>Hello song.mp3</li></ul></li></ul></li></ul></li>
        <li>${I.folder} Séquences<ul><li>Les couleurs en anglais.doc</li></ul></li>
        <li>${I.folder} Planification<ul><li>${I.folder} 2026-2027<ul><li>Semaine du 2026-11-30.doc</li></ul></li></ul></li>
        <li>${I.folder} Étiquettes<ul><li>Porte-manteaux.html</li></ul></li>
        <li>${I.folder} Sauvegardes<ul><li>sauvegarde-classe-2026-12-01.zip</li></ul></li>
        <li>${I.folder} Données (ne pas modifier) <span class="muted">: tout le contenu de l’application, pour le retrouver ailleurs</span></li>
      </ul>
      <p>Les fichiers suivent les changements faits dans l’application : un atelier qui change de titre, de domaine ou de niveau est déplacé, un document supprimé est retiré du dossier. Ne renommez pas les fichiers directement dans le dossier : l’application les recréerait à leur place.</p>
      <p>Pour un dossier réseau : dans la fenêtre « Choisir le dossier », ouvrez « Ce PC » puis le lecteur réseau (par exemple <strong>Z:</strong>), ou tapez le chemin <strong>\\\\serveur\\partage</strong> dans la barre d’adresse de la fenêtre, puis « Sélectionner le dossier ». Pour des raisons de sécurité, le navigateur ne peut pas utiliser un chemin tapé ailleurs que dans cette fenêtre. Il redemandera votre accord à chaque ouverture de l’application.</p>
    </details>` : ''}`;
}
async function refreshDiskSection() {
  const sec = $('#disk-sec'); if (!sec) return;
  const open = $('details', sec) && $('details', sec).open;
  sec.innerHTML = diskSectionHTML(); odEspaceLire();
  if (open && $('details', sec)) $('details', sec).open = true;
  const p = $('#disk-pending');
  if (p) { const n = await diskPendingCount(); if ($('#disk-pending')) $('#disk-pending').textContent = n ? `${plural(n, 'fichier en attente', 'fichiers en attente')} d’écriture.` : 'Tous les fichiers sont à jour dans le dossier.'; }
}
async function diskClick(b) {
  switch (b.dataset.act) {
    case 'disk-choose':
      try { await Disk.choose(); toast(`Dossier « ${Disk.meta.nom} » choisi.`); await refreshDiskSection(); updateDiskBadge(); await dataAfterChoose(); if (Disk.meta.handle) await diskSync({ verbose: true }); }
      catch (e) { if (e.name !== 'AbortError') { console.error(e); toast('Ce dossier ne peut pas être utilisé. Choisissez-en un autre (pas un dossier système).'); } }
      break;
    case 'disk-reconnect': if (await Disk.reconnect()) { await refreshDiskSection(); await dataSync({ verbose: true }); await diskSync({ verbose: false }); } else toast('Le navigateur n’a pas donné accès au dossier.'); break;
    case 'disk-sync': Disk.meta.lisiblesMap = {}; await dataSync({ verbose: false }); await diskSync({ force: true, verbose: true }); break;
    case 'auto-now': { b.disabled = true; const ok = await autoBackup({ force: true }); toast(ok ? `Sauvegarde enregistrée dans « ${Disk.meta.nom} / Sauvegardes / Automatiques ».` : 'Sauvegarde impossible pour le moment : vérifiez la connexion au dossier.'); await refreshDiskSection(); break; }
    case 'disk-forget':
      if (confirm(`Ne plus copier les fichiers dans « ${Disk.meta.nom} » ? Les fichiers déjà copiés restent dans le dossier.`)) { await Disk.forget(); await refreshDiskSection(); toast('Le dossier de stockage n’est plus utilisé.'); }
      break;
    default: return graphClick(b);
  }
  return true;
}


/* =====================================================================
   Données de l'application dans le dossier de stockage
   Chaque élément (cahier journal, séquence, atelier…) devient un fichier
   JSON ; un index résume l'état. Permet de tout retrouver sur un autre
   ordinateur, et de travailler sur deux ordinateurs reliés au même dossier.
   ===================================================================== */
const DATA_STORES = ['ateliers', 'journaux', 'rotations', 'plannings', 'sequences', 'dossiers', 'documents', 'planches', 'programmations', 'progressions', 'plans', 'materiels', 'corbeille'];
const DATA_DIR = 'Données (ne pas modifier)';
const LISEZ_MOI = `Ce dossier contient toutes les données de l’application « Ma classe » : cahiers journaux, séquences, planifications, ateliers, documentation, élèves et réglages.

Ne modifiez, ne renommez et ne supprimez aucun fichier ici.

Pour tout retrouver sur un autre ordinateur, ou après un effacement du navigateur :
ouvrez Ma-classe.html avec Chrome ou Edge, onglet « Réglages et sauvegarde », « Choisir le dossier… », puis sélectionnez le dossier qui contient celui-ci.

Les versions lisibles des cahiers journaux, séquences et planifications se trouvent dans les dossiers voisins (fichiers .doc à ouvrir avec Word ou LibreOffice).
`;
const Sync = { busy: false, again: false, applying: false, timer: null, authoritative: false };
function fnv(str) { let h = 0x811c9dc5; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); } return (h >>> 0).toString(36) + '-' + str.length.toString(36); }
const uOf = (it) => (it && (it.updatedAt || it.modifie)) || 0;

/* Toute écriture dans la base locale déclenche une publication différée ;
   toute suppression laisse une trace pour la transmettre aux autres ordinateurs. */
DB.keys = function (store) { return this.req(store, 'readonly', (s) => s.getAllKeys()); };
const _dbPut = DB.put.bind(DB), _dbDel = DB.del.bind(DB);
DB.put = async (store, obj) => {
  const r = await _dbPut(store, obj);
  if (!Sync.applying && (DATA_STORES.includes(store) || (store === 'meta' && obj && ['settings', 'eleves', 'etiquettes'].includes(obj.key)))) dataSyncSoon();
  return r;
};
DB.del = async (store, id) => {
  const r = await _dbDel(store, id);
  if (!Sync.applying && DATA_STORES.includes(store)) {
    Disk.meta.suppressions = { ...(Disk.meta.suppressions || {}), [store + '/' + id]: Date.now() };
    Disk.saveMeta(); dataSyncSoon();
  }
  return r;
};

function localItems() {
  const out = new Map();
  for (const st of DATA_STORES) for (const it of S[st] || []) out.set(st + '/' + it.id, it);
  out.set('classe/settings', S.settings);
  out.set('classe/eleves', { key: 'eleves', list: S.eleves, modifie: S.elevesModifie || 0 });
  out.set('classe/etiquettes', S.etq);
  return out;
}
Disk.readFile = async function (path) {
  const parts = path.split('/'); const name = parts.pop();
  const d = await this.dir(parts, false);
  return (await d.getFileHandle(name)).getFile();
};
async function readJSON(path) { try { return JSON.parse(await (await Disk.readFile(path)).text()); } catch (e) { return null; } }
async function removeQuiet(path) { try { await Disk.remove(path); } catch (e) { /* déjà absent */ } }
/* =====================================================================
   OneDrive en direct (Microsoft Graph) : connexion « Se connecter avec Microsoft »,
   utilisable sur ordinateur comme sur iPad. Même rangement que le dossier local.
   ===================================================================== */
const GRAPH = {
  clientId: 'b6ffa5cf-bb51-4bc5-a5be-52c18eb373eb',
  auth: 'https://login.microsoftonline.com/consumers/oauth2/v2.0',
  api: 'https://graph.microsoft.com/v1.0',
  scope: 'openid profile offline_access User.Read Files.ReadWrite',
};
const Graph = {
  KEY: 'mc-graph', tok: null, _ref: null,
  redirect() { return location.origin + location.pathname.replace(/index\.html?$/i, ''); },
  available() { return location.protocol === 'https:' || /^(localhost|127\.0\.0\.1)$/.test(location.hostname); },
  load() { try { this.tok = JSON.parse(localStorage.getItem(this.KEY) || 'null'); } catch (e) { this.tok = null; } return this.tok; },
  save() { try { if (this.tok) localStorage.setItem(this.KEY, JSON.stringify(this.tok)); else localStorage.removeItem(this.KEY); } catch (e) { /* stockage indisponible */ } },
  signedIn() { if (!this.tok) this.load(); return !!(this.tok && this.tok.refresh); },
  account() { if (!this.tok) this.load(); return (this.tok && this.tok.compte) || ''; },
  b64u(buf) { let s = ''; for (const b of new Uint8Array(buf)) s += String.fromCharCode(b); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); },
  rnd(n = 32) { return this.b64u(crypto.getRandomValues(new Uint8Array(n))); },
  err(name, msg) { const e = new Error(msg); e.name = name; return e; },
  /* Départ vers la page de connexion Microsoft ; retour sur la même page */
  async login({ then = '', prompt = '' } = {}) {
    try { await flushSaves(); } catch (e) { /* rien à enregistrer */ }
    const verifier = this.rnd(48); const state = this.rnd(16);
    const challenge = this.b64u(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)));
    const pend = JSON.stringify({ verifier, state, hash: location.hash, then });
    try { sessionStorage.setItem(this.KEY + '-pkce', pend); } catch (e) { /* */ }
    try { localStorage.setItem(this.KEY + '-pkce', pend); } catch (e) { /* */ }
    const q = new URLSearchParams({ client_id: GRAPH.clientId, response_type: 'code', redirect_uri: this.redirect(), scope: GRAPH.scope, code_challenge: challenge, code_challenge_method: 'S256', state, response_mode: 'query' });
    if (prompt) q.set('prompt', prompt);
    if (this.account() && !prompt) q.set('login_hint', this.account());
    location.assign(`${GRAPH.auth}/authorize?${q}`);
  },
  /* Au chargement : retour de la page de connexion (?code=…) */
  async handleRedirect() {
    const p = new URLSearchParams(location.search);
    if (!p.has('code') && !p.has('error')) return null;
    let pend = null;
    try { pend = JSON.parse(sessionStorage.getItem(this.KEY + '-pkce') || localStorage.getItem(this.KEY + '-pkce') || 'null'); } catch (e) { pend = null; }
    try { sessionStorage.removeItem(this.KEY + '-pkce'); localStorage.removeItem(this.KEY + '-pkce'); } catch (e) { /* */ }
    const clean = () => history.replaceState(null, '', this.redirect() + ((pend && pend.hash) || ''));
    const then = (pend && pend.then) || '';
    if (p.has('error')) { clean(); return { error: p.get('error') === 'access_denied' ? 'Connexion annulée.' : (p.get('error_description') || p.get('error')).split(/\r?\n/)[0], then }; }
    if (!pend || pend.state !== p.get('state')) { clean(); return { error: 'Réponse de connexion inattendue : réessayez.', then }; }
    try { await this.tokenRequest({ grant_type: 'authorization_code', code: p.get('code'), code_verifier: pend.verifier, redirect_uri: this.redirect() }); }
    catch (e) { clean(); return { error: e.message, then }; }
    clean();
    try { const me = await this.api('GET', '/me?$select=displayName,userPrincipalName,mail'); this.tok.compte = me.mail || me.userPrincipalName || ''; this.tok.nom = me.displayName || ''; this.save(); }
    catch (e) { /* le nom du compte n'est qu'informatif */ }
    return { ok: true, then };
  },
  async tokenRequest(params) {
    const r = await fetch(`${GRAPH.auth}/token`, { method: 'POST', body: new URLSearchParams({ client_id: GRAPH.clientId, scope: GRAPH.scope, ...params }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw this.err(['invalid_grant', 'interaction_required', 'login_required'].includes(j.error) ? 'NotAllowedError' : 'Error', String(j.error_description || 'Connexion Microsoft refusée').split(/\r?\n/)[0]);
    this.tok = { ...(this.tok || {}), access: j.access_token, exp: Date.now() + (j.expires_in || 3600) * 1000, refresh: j.refresh_token || (this.tok && this.tok.refresh) || null };
    this.save();
  },
  async token() {
    if (!this.tok) this.load();
    if (this.tok && this.tok.access && this.tok.exp - 120000 > Date.now()) return this.tok.access;
    if (!this.tok || !this.tok.refresh) throw this.err('NotAllowedError', 'Connexion Microsoft nécessaire');
    if (!this._ref) this._ref = this.tokenRequest({ grant_type: 'refresh_token', refresh_token: this.tok.refresh }).finally(() => { this._ref = null; });
    try { await this._ref; }
    catch (e) { if (e.name === 'NotAllowedError') { this.tok.refresh = null; this.tok.access = null; this.save(); } throw e; }
    return this.tok.access;
  },
  logout() { this.tok = null; this.save(); },
  async api(method, path, body, { raw = false, type = '' } = {}) {
    for (let attempt = 0; ; attempt++) {
      const t = await this.token();
      const headers = { Authorization: 'Bearer ' + t }; if (type) headers['Content-Type'] = type;
      const r = await fetch(path.startsWith('http') ? path : GRAPH.api + path, { method, headers, body, cache: 'no-store' });
      if (r.status === 401 && attempt === 0) { this.tok.exp = 0; continue; }
      if ((r.status === 429 || r.status >= 500) && attempt < 4) { const s = +r.headers.get('Retry-After') || 2 ** attempt; await new Promise((res) => setTimeout(res, Math.min(s, 30) * 1000)); continue; }
      if (r.status === 404) throw this.err('NotFoundError', 'Introuvable dans OneDrive');
      if (r.status === 401 || r.status === 403) throw this.err('NotAllowedError', 'Accès OneDrive refusé');
      if (!r.ok) { let m = ''; try { m = (await r.json()).error.message; } catch (e) { /* */ } throw this.err('Error', m || 'OneDrive : erreur ' + r.status); }
      if (raw) return r;
      return r.status === 204 ? null : r.json().catch(() => null);
    }
  },
  /* Chemin d'un élément : relatif au dossier choisi (base) ou à la racine du OneDrive */
  p(rel, base = Disk.meta.handle && Disk.meta.handle.path) {
    const parts = [...String(base || '').split('/'), ...String(rel || '').split('/')].filter(Boolean);
    return parts.length ? '/me/drive/root:/' + parts.map(encodeURIComponent).join('/') : '/me/drive/root';
  },
  children(path) { return this.p(path, '') + (path ? ':/children' : '/children'); },
  /* contenu envoyé en octets bruts (ArrayBuffer) : accepté partout, y compris par Safari */
  async write(rel, blob) { return this.api('PUT', this.p(rel) + ':/content', await blob.arrayBuffer(), { type: blob.type || 'application/octet-stream' }); },
  /* étiquette de version d'un fichier (eTag) : change à chaque modification, sans télécharger le contenu */
  async tag(rel) { try { const it = await this.api('GET', this.p(rel) + '?$select=eTag'); return (it && it.eTag) || null; } catch (e) { if (e.name === 'NotFoundError') return null; throw e; } },
  async readFile(rel) {
    const it = await this.api('GET', this.p(rel));
    if (!it || !it.file) throw this.err('NotFoundError', 'Pas un fichier');
    const url = it['@microsoft.graph.downloadUrl'];
    const r = url ? await fetch(url, { cache: 'no-store' }) : await this.api('GET', this.p(rel) + ':/content', undefined, { raw: true });
    if (!r.ok) throw this.err('Error', 'Lecture OneDrive impossible');
    return new File([await r.blob()], it.name, { type: (it.file && it.file.mimeType) || '', lastModified: Date.parse(it.lastModifiedDateTime) || Date.now() });
  },
  async remove(rel) {
    try { await this.api('DELETE', this.p(rel)); } catch (e) { if (e.name !== 'NotFoundError') throw e; }
    /* dossiers devenus vides : retirés un par un, jamais un dossier qui contient encore quelque chose */
    const parts = rel.split('/'); parts.pop();
    while (parts.length) {
      try {
        const it = await this.api('GET', this.p(parts.join('/')) + '?$select=name,folder');
        if (!it.folder || it.folder.childCount !== 0) break;
        await this.api('DELETE', this.p(parts.join('/'))); parts.pop();
      } catch (e) { break; }
    }
  },
  async folders(path) {
    const out = []; let url = this.children(path) + '?$select=name,folder&$top=200';
    while (url) { const j = await this.api('GET', url); for (const it of j.value || []) if (it.folder) out.push({ name: it.name, n: it.folder.childCount || 0 }); url = j['@odata.nextLink'] || ''; }
    return out.sort((a, b) => a.name.localeCompare(b.name, 'fr', { sensitivity: 'base' }));
  },
  async mkdir(path, name) { await this.api('POST', this.children(path), JSON.stringify({ name, folder: {}, '@microsoft.graph.conflictBehavior': 'fail' }), { type: 'application/json' }); },
};
/* Le dossier de stockage peut être un dossier de l'ordinateur ou un dossier OneDrive en direct */
Disk.isGraph = function () { return !!(this.meta.handle && this.meta.handle.graph); };
for (const k of ['write', 'remove', 'readFile']) { const local = Disk[k]; Disk[k] = function (...a) { return this.isGraph() ? Graph[k](...a) : local.apply(this, a); }; }
{
  const check = Disk.check, reconnect = Disk.reconnect;
  Disk.check = async function () { if (this.isGraph()) { this.state = Graph.signedIn() ? 'granted' : 'prompt'; return this.state; } return check.call(this); };
  Disk.reconnect = async function () {
    if (!this.isGraph()) return reconnect.call(this);
    try { await Graph.token(); this.state = 'granted'; updateDiskBadge(); return true; }
    catch (e) { if (e.name === 'NotAllowedError') { await Graph.login({ then: 'sync' }); } this.state = 'prompt'; updateDiskBadge(); return false; }
  };
}
/* Bloc « OneDrive en direct » des réglages */
function graphBlockHTML() {
  if (!Graph.available()) return '';
  const on = Disk.isGraph(); const signed = Graph.signedIn(); const acc = Graph.account();
  let body, acts;
  if (on && signed) {
    const last = Math.max(Disk.meta.lastSync || 0, Disk.meta.dataSync || 0);
    body = `<p class="disk-ok">${I.cloud}<span>Enregistrement en direct dans OneDrive${acc ? ` (${esc(acc)})` : ''}, dossier <strong>${esc(Disk.meta.handle.path)}</strong>.${last ? ` Dernier enregistrement : ${esc(new Date(last).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' }))}.` : ''}</span></p><p class="muted" id="disk-pending"></p>`;
    acts = `<button class="btn" data-act="g-pick">Changer de dossier</button><button class="btn quiet" data-act="g-logout">Se déconnecter</button>`;
  } else if (on) {
    body = `<p class="warn">La connexion à OneDrive a expiré. Reconnectez-vous : vos modifications faites entre-temps seront envoyées à ce moment-là.</p>`;
    acts = `<button class="btn primary" data-act="g-login">Se reconnecter avec Microsoft</button><button class="btn quiet" data-act="g-logout">Se déconnecter</button>`;
  } else if (signed) {
    body = `<p>Connectée${acc ? ` avec <strong>${esc(acc)}</strong>` : ''}. Choisissez maintenant le dossier de la classe dans votre OneDrive : prenez le même que celui de l’ordinateur pour retrouver tout votre travail.</p>`;
    acts = `<button class="btn primary" data-act="g-pick">${I.folder} Choisir le dossier OneDrive</button><button class="btn quiet" data-act="g-logout">Se déconnecter</button>`;
  } else {
    body = '<p>Recommandé : l’application enregistre directement dans votre OneDrive par Internet, sans logiciel à installer. Fonctionne sur ordinateur et sur iPad, avec les mêmes données.</p>';
    acts = `<button class="btn primary" data-act="g-login">Se connecter avec Microsoft</button>`;
  }
  return `<section class="g-block"><h2>${I.cloud} OneDrive en direct</h2>${body}${on && signed ? `<div id="od-espace">${odEspaceHTML()}</div>` : ''}<div class="actions" style="margin:10px 0 18px">${acts}</div></section>`;
}
/* Espace de stockage du OneDrive : total du compte et taille du dossier de la classe (lecture seule) */
const OdEspace = { cle: '', lu: 0, cours: false, info: null, err: '' };
const fmtOctets = (n) => { const u = ['octets', 'Ko', 'Mo', 'Go', 'To']; let i = 0; while (n >= 1024 && i < 4) { n /= 1024; i++; } return `${n.toLocaleString('fr-FR', { maximumFractionDigits: i < 2 || n >= 100 ? 0 : 1 })} ${u[i]}`; };
function odEspaceHTML() {
  const { info: o, err, cours } = OdEspace;
  if (!o) return `<p class="muted small">${err ? esc(err) + ' <button class="add-link" data-act="od-espace">Réessayer</button>' : 'Espace de stockage : lecture en cours…'}</p>`;
  const tot = o.total > 0; const pc = tot ? Math.min(100, (o.used / o.total) * 100) : 0; const reste = Math.max(0, o.total - o.used); const plein = tot && reste <= 0; const bas = tot && reste < o.total * 0.1;
  return `<div class="od-esp"><h3>Espace de stockage</h3>
    ${tot ? `<div class="od-barre${bas ? ' bas' : ''}" role="meter" aria-label="Espace OneDrive utilisé" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(pc)}"><i style="width:${pc.toFixed(1)}%"></i></div>` : ''}
    <p><strong>${fmtOctets(o.used)}${tot ? ` utilisés sur ${fmtOctets(o.total)}` : ' utilisés'}</strong>${tot ? ` (${pc > 0 && pc < 1 ? 'moins de 1' : Math.round(pc)} %). Il reste ${fmtOctets(reste)}.` : '.'}</p>
    ${o.dossier != null ? `<p>Dossier de Ma classe : <strong>${fmtOctets(o.dossier)}</strong>.</p>` : ''}
    ${bas ? `<p class="warn">${plein ? 'Votre OneDrive est plein : vos modifications risquent de ne plus y être enregistrées.' : 'Il reste moins de 10 % de place dans votre OneDrive. Une fois plein, vos modifications ne pourront plus y être enregistrées.'} Supprimez des fichiers dont vous n’avez plus besoin dans OneDrive, puis videz sa corbeille.</p>` : ''}
    <p class="muted small">Le total compte tout votre OneDrive, y compris vos fichiers personnels. ${err ? esc(err) + ' ' : ''}Lu le ${esc(new Date(OdEspace.lu).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' }))}. <button class="add-link" data-act="od-espace"${cours ? ' disabled' : ''}>Actualiser</button></p></div>`;
}
async function odEspaceLire(force) {
  const E = OdEspace; if (!Disk.isGraph() || !Graph.signedIn() || !$('#od-espace')) return;
  const cle = `${Graph.account() || ''}|${Disk.meta.handle.path}`;
  if (E.cle !== cle) { E.cle = cle; E.info = null; E.err = ''; E.lu = 0; E.cours = false; }
  if (E.cours || (!force && Date.now() - E.lu < 3e5)) return;
  const montrer = () => { const el = $('#od-espace'); if (el) el.innerHTML = odEspaceHTML(); };
  E.cours = true; montrer();
  try {
    const d = await Graph.api('GET', '/me/drive?$select=quota'); const q = (d && d.quota) || {};
    if (typeof q.used !== 'number') throw new Error('quota absent');
    const f = await Graph.api('GET', Graph.p('') + '?$select=size').catch(() => null);
    if (E.cle !== cle) return;
    E.info = { used: q.used, total: q.total || 0, dossier: f && typeof f.size === 'number' ? f.size : null }; E.lu = Date.now(); E.err = '';
  } catch (e) { if (E.cle !== cle) return; E.err = navigator.onLine === false ? 'Pas de connexion Internet : espace non lu.' : 'L’espace de stockage n’a pas pu être lu.'; if (!E.info) E.lu = 0; }
  E.cours = false; montrer();
}
async function graphClick(b) {
  switch (b.dataset.act) {
    case 'od-espace': odEspaceLire(true); return true;
    case 'g-login': await Graph.login({ then: Disk.isGraph() ? 'sync' : 'pick', prompt: Graph.signedIn() || Disk.isGraph() ? '' : 'select_account' }); return true;
    case 'g-pick': graphPicker(); return true;
    case 'g-logout':
      if (!confirm('Se déconnecter de OneDrive ? Les données restent dans votre OneDrive et dans cet appareil ; elles ne seront plus envoyées tant que vous ne vous reconnectez pas.')) return true;
      if (Disk.isGraph()) { await Disk.forget(); }
      Graph.logout(); await refreshDiskSection(); updateDiskBadge(); if (currentRoute()[0] === 'onedrive') routes.onedrive(); toast('Déconnectée de OneDrive.');
      return true;
  }
  return false;
}
/* Choix du dossier dans OneDrive */
function graphPicker() {
  const st = { path: Disk.isGraph() ? Disk.meta.handle.path.split('/').filter(Boolean) : [], list: null, err: '', busy: false };
  const suggest = !Disk.isGraph() && Disk.meta.handle ? Disk.meta.nom : 'Ma classe';
  dlg.className = ''; dlg.style.width = 'min(520px, calc(100vw - 24px))';
  const render = () => {
    const crumbs = [`<button class="add-link" data-gp-up="0">OneDrive</button>`, ...st.path.map((n, i) => `<button class="add-link" data-gp-up="${i + 1}">${esc(n)}</button>`)].join(' › ');
    const list = st.err ? `<p class="warn">${esc(st.err)}</p>` : !st.list ? '<p class="muted">Chargement…</p>'
      : st.list.length ? st.list.map((f) => `<button class="g-item" data-gp-in="${esc(f.name)}">${I.folder}<strong>${esc(f.name)}</strong>${!st.path.length && f.name === suggest ? '<span class="tag">suggéré</span>' : ''}<small>${plural(f.n, 'élément', 'éléments')}</small></button>`).join('')
      : '<p class="muted">Aucun sous-dossier.</p>';
    dlg.innerHTML = `<div class="dlg-head"><h2>Dossier de la classe dans OneDrive</h2><button class="icon-btn" data-act="close" aria-label="Fermer">${I.x}</button></div>
    <div class="dlg-body stack"><p class="small">${crumbs}</p><div class="g-list">${list}</div>
      <div class="g-new"><input id="gp-new" placeholder="Nouveau dossier ici" aria-label="Nom du nouveau dossier"><button class="btn" data-act="gp-mk">Créer</button></div></div>
    <div class="dlg-foot"><span class="muted small">${st.path.length ? `Dossier choisi : ${esc(st.path.join(' / '))}` : 'Ouvrez un dossier, puis validez.'}</span><span class="spacer"></span><button class="btn primary" data-act="gp-ok" ${st.path.length && !st.busy ? '' : 'disabled'}>Utiliser ce dossier</button></div>`;
  };
  const load = async () => { st.list = null; st.err = ''; render(); try { st.list = await Graph.folders(st.path.join('/')); } catch (e) { st.err = e.name === 'NotAllowedError' ? 'La connexion a expiré : fermez cette fenêtre et reconnectez-vous.' : 'OneDrive ne répond pas : vérifiez la connexion Internet.'; } render(); };
  dlg.showModal(); S.onDlgClose = null; dlg.oninput = dlg.onchange = null;
  dlg.onkeydown = (e) => { if (e.key === 'Enter' && e.target.id === 'gp-new') { e.preventDefault(); $('[data-act=gp-mk]', dlg).click(); } };
  dlg.onclick = async (e) => {
    const inn = e.target.closest('[data-gp-in]'); if (inn) { st.path.push(inn.dataset.gpIn); load(); return; }
    const up = e.target.closest('[data-gp-up]'); if (up) { st.path = st.path.slice(0, +up.dataset.gpUp); load(); return; }
    const b = e.target.closest('[data-act]'); if (!b) return;
    if (b.dataset.act === 'close') { dlg.close(); return; }
    if (b.dataset.act === 'gp-mk') {
      const name = cleanName($('#gp-new', dlg).value, 60); if (!$('#gp-new', dlg).value.trim()) return;
      try { await Graph.mkdir(st.path.join('/'), name); st.path.push(name); load(); } catch (err) { toast('Ce dossier ne peut pas être créé (le nom existe peut-être déjà).'); }
      return;
    }
    if (b.dataset.act === 'gp-ok') {
      st.busy = true; render();
      const path = st.path.join('/'); const name = st.path[st.path.length - 1];
      /* même dossier que celui de l'ordinateur : les fichiers déjà copiés ne sont pas réécrits */
      const same = Disk.isGraph() ? Disk.meta.handle.path === path : !!(Disk.meta.handle && Disk.meta.nom === name);
      if (!same) await Disk.resetPaths();
      Disk.meta.handle = { graph: true, path, name }; Disk.meta.nom = name; Disk.meta.erreur = '';
      await Disk.saveMeta(); Disk.state = 'granted';
      dlg.close(); toast(`Dossier OneDrive « ${name} » choisi.`);
      await refreshDiskSection(); updateDiskBadge(); if (currentRoute()[0] === 'onedrive') routes.onedrive();
      await dataAfterChoose(); if (Disk.meta.handle) await diskSync({ verbose: true });
      await refreshDiskSection();
    }
  };
  load();
}
/* Après le retour de la page de connexion Microsoft */
async function graphAfterRedirect(res) {
  if (!res) return;
  if (res.error) { toast('Connexion Microsoft : ' + res.error); return; }
  if (Disk.isGraph()) { Disk.state = 'granted'; updateDiskBadge(); await refreshDiskSection(); dataSync({ verbose: true }).then(() => diskSync({ verbose: false })); return; }
  if (currentRoute()[0] !== 'reglages' && currentRoute()[0] !== 'onedrive') location.hash = '#reglages';
  setTimeout(() => graphPicker(), 300);
}
/* Deux appareils sur le même OneDrive : relève régulière des changements */
setInterval(() => { if (Disk.isGraph() && Disk.state === 'granted' && document.visibilityState === 'visible') dataSyncSoon(200); }, 90000);
const clone = (o) => JSON.parse(JSON.stringify(o));
async function readIndex() {
  const path = `${DATA_DIR}/index.json`; const ok = (i) => (i && i.app === 'classe-maternelle' && i.items ? i : null);
  if (!Disk.isGraph()) return ok(await readJSON(path));
  const tag = await Graph.tag(path); const base = Disk.meta.handle.path;
  if (!tag) { Sync.idx = null; return null; }
  /* index inchangé depuis la dernière lecture ou écriture : rien à télécharger */
  if (Sync.idx && Sync.idxTag === tag && Sync.idxBase === base) return clone(Sync.idx);
  let i;
  try { i = JSON.parse(await (await Disk.readFile(path)).text()); }
  catch (e) { if (e.name === 'NotAllowedError') throw e; throw new Error(`index OneDrive illisible pour le moment (${e.name} : ${e.message})`); }
  i = ok(i); if (!i) return null;
  Sync.idx = clone(i); Sync.idxTag = tag; Sync.idxBase = base;
  return i;
}
/* Exécute des tâches avec quelques envois en parallèle (OneDrive par Internet : 4 à la fois) */
async function pool(tasks, n) {
  let i = 0;
  const run = async () => { while (i < tasks.length) { const t = tasks[i++]; await t(); } };
  await Promise.all(Array.from({ length: Math.max(1, Math.min(n, tasks.length)) }, run));
}
const syncParallel = () => (Disk.isGraph() ? 4 : 1);
/* Documents qu'on peut dédoubler sans risque quand deux appareils les ont modifiés en même temps */
const CONFLIT_COPIE = { journaux: 'titre', sequences: 'titre', ateliers: 'titre', plans: 'nom', rotations: 'nom', documents: 'nom' };
const CONFLIT_NOM = { journaux: 'cahier journal', sequences: 'séquence', ateliers: 'atelier', plans: 'plan de classe', rotations: 'rotation', documents: 'document', plannings: 'planification', programmations: 'programmation', progressions: 'progression', planches: 'planche d’étiquettes', dossiers: 'dossier' };
function itemLabel(st, it) {
  const t = it && (it.titre || it.nom || (st === 'journaux' && it.date ? fmtLong(it.date) : '') || (st === 'plannings' && it.lundi ? 'semaine du ' + fmtDM(it.lundi) : '') || (it.periode ? 'période ' + it.periode : ''));
  return `${CONFLIT_NOM[st] || 'élément'}${t ? ' « ' + t + ' »' : ''}`;
}
const emptyIndex = () => ({ app: 'classe-maternelle', version: 1, modifie: 0, items: {}, suppressions: {}, fichiers: {} });
let dataSyncTimer = null;
function dataSyncSoon(delay = 2500) {
  if (!Disk.meta.handle) return;
  clearTimeout(dataSyncTimer); dataSyncTimer = setTimeout(() => dataSync(), delay);
}

const idxDe = (idx, k) => (k.startsWith('corbeille/') ? (idx.corbeille = idx.corbeille || {}) : idx.items);
const idxTous = (idx) => ({ ...idx.items, ...(idx.corbeille || {}) });
async function applyRemote(k, R) {
  const [st, id] = k.split('/');
  if (st === 'classe') {
    if (id === 'settings') { S.settings = mergeSettings(R); await DB.put('meta', S.settings); }
    else if (id === 'eleves') { S.eleves = R.list || []; S.elevesModifie = R.modifie || 0; await DB.put('meta', { key: 'eleves', list: S.eleves, modifie: S.elevesModifie }); }
    else if (id === 'etiquettes') { S.etq = { ...etqDefaults(), ...R, key: 'etiquettes' }; await DB.put('meta', S.etq); }
    return;
  }
  await DB.put(st, R);
  const arr = S[st]; const i = arr.findIndex((x) => x.id === R.id);
  if (i >= 0) arr[i] = R; else arr.push(R);
}
async function applyDelete(k, L) {
  const [st, id] = k.split('/');
  await DB.del(st, id);
  S[st] = S[st].filter((x) => x.id !== id);
  for (const f of L ? [L.fileId, ...(L.fichiers || [])].filter(Boolean) : []) if (!fichierUtilise(f)) { await _dbDel('files', f); Disk.paths.delete(f); }
}
async function restoreMissingFiles(idx) {
  const have = new Set(await DB.keys('files'));
  let n = 0;
  for (const it of [...S.ateliers, ...S.journaux, ...S.documents, ...S.corbeille.flatMap((e) => e.objets.map((x) => x.o))]) {
    if (!it.fileId || have.has(it.fileId)) continue;
    const info = (idx.fichiers || {})[it.fileId]; if (!info || !info.path) continue;
    try {
      const f = await Disk.readFile(info.path);
      const type = f.type || MIME[it.fileKind] || '';
      await _dbPut('files', { id: it.fileId, name: it.fileName || f.name, type, blob: new Blob([f], { type }), diskPath: info.path });
      Disk.paths.set(it.fileId, info.path); have.add(it.fileId); n++;
    } catch (e) { console.warn('Fichier introuvable dans le dossier', info.path); }
  }
  return n;
}
/* Récupère ce qui a changé dans le dossier. mode : 'fusion' (le plus récent gagne) ou 'dossier' (le dossier fait foi) */
async function dataPull(idx, mode = 'fusion') {
  let n = 0;
  Sync.applying = true;
  try {
    const items = localItems();
    const tomb = Disk.meta.suppressions || {};
    const seen = Disk.meta.synced || (Disk.meta.synced = {});   /* empreinte de chaque élément au dernier échange */
    const conflits = [];
    for (const [k, m] of Object.entries(idxTous(idx))) {
      const L = items.get(k);
      const lh = L ? fnv(JSON.stringify(L)) : null;
      if (L && lh === m.h) { seen[k] = m.h; continue; }
      /* modifié des deux côtés depuis le dernier échange */
      const both = mode === 'fusion' && L && seen[k] && lh !== seen[k] && m.h !== seen[k];
      if (L && mode === 'fusion' && uOf(L) >= m.u && !both) continue;
      if (!L && tomb[k] && tomb[k] >= m.u) continue;
      const R = await readJSON(`${DATA_DIR}/${k}.json`);
      if (!R) continue;
      if (both) {
        const [st] = k.split('/'); const field = CONFLIT_COPIE[st];
        const localWins = uOf(L) >= uOf(R);
        const older = clone(localWins ? R : L);
        if (field) {
          /* la version la plus ancienne est gardée à part, rien n'est perdu */
          const copie = { ...older, id: uid(), [field]: `${older[field] || ''} (autre version)`.trim(), updatedAt: Date.now() };
          if (copie.fileId) delete copie.fileId;
          Sync.applying = false; await DB.put(st, copie); S[st].push(copie); Sync.applying = true;
        }
        conflits.push({ label: itemLabel(st, localWins ? L : R), copie: !!field });
        if (localWins) { seen[k] = m.h; continue; }
      }
      await applyRemote(k, R); seen[k] = m.h; n++;
    }
    if (conflits.length) {
      const c = conflits[0];
      toast(conflits.length === 1
        ? `${c.label[0].toUpperCase() + c.label.slice(1)} a été modifié sur deux appareils en même temps. ${c.copie ? 'La version la plus ancienne est gardée à côté, marquée « (autre version) ».' : 'La version la plus récente a été gardée.'}`
        : `${conflits.length} éléments ont été modifiés sur deux appareils en même temps. Les versions les plus anciennes sont gardées à côté, marquées « (autre version) », quand c’est possible.`);
    }
    for (const [k, t] of Object.entries(idx.suppressions || {})) {
      if (k.startsWith('classe/') || idxDe(idx, k)[k]) continue;
      const L = items.get(k);
      if (L && uOf(L) <= t) { await applyDelete(k, L); n++; }
    }
    if (mode === 'dossier') for (const [k, L] of items) if (!k.startsWith('classe/') && !idxDe(idx, k)[k]) { await applyDelete(k, L); n++; }
    n += await restoreMissingFiles(idx);
  } finally { Sync.applying = false; }
  return n;
}
/* Écrit ce qui a changé localement. authoritative : ce navigateur fait foi (supprime du dossier ce qu'il n'a pas). */
async function dataPush(idx, authoritative = false) {
  let n = 0;
  const items = localItems();
  if (!Object.keys(idx.items).length) await Disk.write(`${DATA_DIR}/LISEZ-MOI.txt`, new Blob(['\ufeff' + LISEZ_MOI], { type: 'text/plain' }));
  const seen = Disk.meta.synced || (Disk.meta.synced = {});
  const tasks = [];
  for (const [k, it] of items) {
    const js = JSON.stringify(it); const h = fnv(js);
    const M = idxDe(idx, k); if (M[k] && M[k].h === h) { seen[k] = h; continue; }
    tasks.push(async () => {
      await Disk.write(`${DATA_DIR}/${k}.json`, new Blob([js], { type: 'application/json' }));
      M[k] = { h, u: uOf(it) }; seen[k] = h; n++;
    });
  }
  await pool(tasks, syncParallel());
  for (const [k, t] of Object.entries(Disk.meta.suppressions || {})) {
    if (items.has(k)) continue;
    const M = idxDe(idx, k); if (M[k]) { await removeQuiet(`${DATA_DIR}/${k}.json`); delete M[k]; n++; }
    idx.suppressions[k] = Math.max(idx.suppressions[k] || 0, t);
  }
  if (authoritative) for (const k of Object.keys(idxTous(idx))) if (!items.has(k)) { await removeQuiet(`${DATA_DIR}/${k}.json`); delete idxDe(idx, k)[k]; idx.suppressions[k] = Date.now(); n++; }
  const fich = {}; for (const [id, p] of Disk.paths) fich[id] = { path: p };
  const fichChanged = JSON.stringify(fich) !== JSON.stringify(idx.fichiers || {});
  idx.fichiers = fich;
  if (n || fichChanged) {
    idx.modifie = Date.now();
    const r = await Disk.write(`${DATA_DIR}/index.json`, new Blob([JSON.stringify(idx)], { type: 'application/json' }));
    if (Disk.isGraph()) { Sync.idx = clone(idx); Sync.idxTag = r && r.eTag; Sync.idxBase = Disk.meta.handle.path; }
  }
  for (const k of Object.keys(seen)) if (!items.has(k) && !idxDe(idx, k)[k]) delete seen[k];
  Disk.meta.suppressions = {};
  return n;
}
/* Copies lisibles (Word) des cahiers journaux, séquences et planifications */
async function lisiblesSync() {
  if (Disk.meta.lisibles === false) return 0;
  const map = Disk.meta.lisiblesMap || {}; const next = {}; const used = new Map(); let n = 0;
  const jobs = [];
  for (const j of S.journaux) {
    if (j.kind === 'fichier') continue;
    let parts;
    if (j.estModele) parts = ['Cahiers journaux', 'Journée type.doc'];
    else if (isISO(j.date)) { const an = anneeOf(j.date); const d = parseISO(j.date); parts = ['Cahiers journaux', cleanName(an ? an.nom : 'Hors année scolaire'), `${j.date.slice(0, 7)} ${MOIS[d.getMonth()]}`, cleanName(`${j.date} ${JOURS[d.getDay()]}${j.titre ? ' - ' + j.titre : ''}`) + '.doc']; }
    else continue;
    jobs.push({ k: 'journaux/' + j.id, parts, html: () => wordDoc('Cahier journal', journalDocHTML(j)) });
  }
  for (const q of S.sequences) jobs.push({ k: 'sequences/' + q.id, parts: ['Séquences', cleanName(q.titre) + '.doc'], html: () => wordDoc('Séquence', seqDocHTML(q)) });
  for (const p of S.plannings) {
    const an = anneeOf(p.lundi) || anneeOf(addDays(p.lundi, 4));
    jobs.push({ k: 'plannings/' + p.id, parts: ['Planification', cleanName(an ? an.nom : 'Hors année scolaire'), `Semaine du ${p.lundi}.doc`], html: () => {
      const keep = S.ui.planNiv; S.ui.planNiv = activeLevels().map((l) => l.code);
      try { return wordDoc('Planification de la semaine', planDocHTML(p)); } finally { S.ui.planNiv = keep; }
    } });
  }
  if (S.planches.length) { await ensureFonts(); await ensureFontCSS(); }
  for (const pr of S.progressions) { const an = S.settings.annees.find((a) => a.id === pr.anneeId); if (an && (pr.semaines || []).length && (Object.values(pr.domaines || {}).some((D) => Object.values(D || {}).some((W) => Object.values(W || {}).some(prgCellFilled))) || Object.values(pr.basDom || {}).some((D) => Object.values(D || {}).some(prgZoneFilled)) || Object.values(pr.bas || {}).some(prgZoneFilled))) jobs.push({ k: 'progressions/' + pr.id, parts: ['Progressions', cleanName(an.nom), `Période ${cleanName(pr.periode)}.doc`], html: () => wordDoc('Progression', prgDocHTML(pr, PROGRAMME.map((d) => d.key))) }); }
  for (const pr of S.programmations) { const an = S.settings.annees.find((a) => a.id === pr.anneeId); if (an) jobs.push({ k: 'programmations/' + pr.id, parts: ['Programmation', cleanName('Programmation ' + an.nom) + '.doc'], html: () => wordDoc('Programmation annuelle', progDocHTML(pr)) }); }
  for (const pl of S.planches) jobs.push({ k: 'planches/' + pl.id, parts: ['Étiquettes', cleanName(pl.nom) + '.html'], html: () => plancheFileHTML(pl), html5: true });
  for (const job of jobs) {
    const path = uniquePath(job.parts, used, job.k);
    const html = await job.html(); const h = fnv(html); const old = map[job.k];
    if (!old || old.path !== path || old.h !== h) {
      await Disk.write(path, job.html5 ? new Blob([html], { type: 'text/html' }) : new Blob(['\ufeff', html], { type: 'application/msword' }));
      if (old && old.path !== path) await removeQuiet(old.path);
      n++;
    }
    next[job.k] = { path, h };
  }
  for (const [k, v] of Object.entries(map)) if (!next[k]) { await removeQuiet(v.path); n++; }
  Disk.meta.lisiblesMap = next;
  return n;
}
/* Cycle complet : récupérer, publier, copies lisibles */
async function dataSync({ mode = 'fusion', verbose = false } = {}) {
  if (!Disk.meta.handle) return null;
  if (Disk.state !== 'granted') await Disk.check();
  if (Disk.state !== 'granted') { updateDiskBadge(); return null; }
  if (Sync.busy) { Sync.again = true; return null; }
  Sync.busy = true;
  let pulled = 0, pushed = 0;
  try {
    await flushSaves();
    const idx = (await readIndex()) || emptyIndex();
    const authoritative = Sync.authoritative; Sync.authoritative = false;
    if (!authoritative) pulled = await dataPull(idx, mode);
    await diskSync();
    pushed = await dataPush(idx, authoritative);
    await lisiblesSync();
    Sync.ok = true; Disk.meta.dataSync = Date.now(); Disk.meta.erreur = '';
    await Disk.saveMeta();
    setTimeout(() => autoBackup(), 4000);
    if (pulled) {
      S.ui.af = null; applyBrand(); applyTheme(); majCorbeille();
      if (!dlg.open && !dlg2.open && !S.ui.plBusy) route();
      toast(`${plural(pulled, 'élément récupéré', 'éléments récupérés')} depuis le dossier « ${Disk.meta.nom} ».`);
    } else if (verbose) toast(`Données enregistrées dans « ${Disk.meta.nom} ».`);
  } catch (e) {
    console.error(e);
    Sync.ok = false;
    Disk.meta.erreur = e.name === 'NotAllowedError' ? 'Autorisation retirée' : (e.message || e.name);
    if (e.name === 'NotAllowedError') Disk.state = 'prompt';
    await Disk.saveMeta();
    toast(`Enregistrement des données dans le dossier impossible (${Disk.meta.erreur}). Rien n’est perdu : l’application réessaiera.`);
  } finally {
    Sync.busy = false; updateDiskBadge();
    if (currentRoute()[0] === 'reglages') refreshDiskSection();
    if (Sync.again) { Sync.again = false; dataSyncSoon(500); }
  }
  diskSyncSoon(300); setTimeout(psVerifier, 0);
  return { pulled, pushed };
}
/* Retour sur l'onglet : récupérer ce qu'un autre ordinateur a pu changer */
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && Disk.state === 'granted') dataSyncSoon(400); });
/* Choix d'un dossier qui contient déjà des données */
async function dataAfterChoose() {
  const idx = await readIndex();
  const n = idx ? Object.keys(idx.items).filter((k) => !k.startsWith('classe/')).length : 0;
  if (!n) { await dataSync({ verbose: true }); return; }
  const date = idx.modifie ? new Date(idx.modifie).toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short' }) : '';
  const local = [...localItems().keys()].filter((k) => !k.startsWith('classe/') && !k.startsWith('journaux/modele')).length;
  const choix = await askChoice('Ce dossier contient déjà des données',
    `Il contient ${plural(n, 'élément', 'éléments')} de l’application${date ? `, modifiés le ${date}` : ''}. Ce navigateur en contient ${local}. « Réunir » garde tout et prend la version la plus récente de chaque élément. « Prendre le dossier » remplace le contenu de ce navigateur par celui du dossier.`,
    [{ v: 'dossier', t: 'Prendre le dossier' }, { v: 'fusion', t: 'Réunir les deux' }]);
  if (!choix) { await Disk.forget(); await refreshDiskSection(); toast('Ce dossier n’est pas utilisé. Rien n’a été modifié.'); return; }
  await dataSync({ mode: choix, verbose: true });
}


/* =====================================================================
   Documentation : dossiers, sous-dossiers, documents et liens
   ===================================================================== */
I.link = svg('<path d="M6.5 9.5l3-3M7 4.5l1.2-1.2a2.6 2.6 0 0 1 3.6 3.6L10.6 8M9 11.5l-1.2 1.2a2.6 2.6 0 0 1-3.6-3.6L5.4 8"/>');
const dossierById = (id) => S.dossiers.find((d) => d.id === id);
function dossierChain(id) { const out = []; let d = dossierById(id); let g = 0; while (d && g++ < 60) { out.unshift(d); d = dossierById(d.parentId); } return out; }
const childFolders = (pid) => S.dossiers.filter((d) => (d.parentId || null) === (pid || null)).sort((a, b) => a.nom.localeCompare(b.nom, 'fr', { sensitivity: 'base' }));
const docsIn = (fid) => S.documents.filter((d) => (d.dossierId || null) === (fid || null)).sort((a, b) => a.titre.localeCompare(b.titre, 'fr', { sensitivity: 'base' }));
function descendantIds(id) { const out = [id]; for (const c of S.dossiers.filter((d) => d.parentId === id)) out.push(...descendantIds(c.id)); return out; }
const countDeep = (id) => { const ids = descendantIds(id); return S.documents.filter((d) => ids.includes(d.dossierId)).length; };
const folderLabel = (id) => id ? dossierChain(id).map((f) => f.nom).join(' / ') : 'Documentation (racine)';
const extLabel = (name) => { const m = String(name || '').match(/\.([a-z0-9]{1,6})$/i); return m ? m[1].toUpperCase() : 'Fichier'; };
function docTitle(name) { return cap(String(name).replace(/\.[^.]+$/, '').replace(/_+/g, ' ').replace(/\s+/g, ' ').trim()) || 'Sans titre'; }
function folderOptions(selected, excludeId) {
  const excl = excludeId ? descendantIds(excludeId) : [];
  const walk = (pid, depth) => childFolders(pid).filter((f) => !excl.includes(f.id)).map((f) => `<option value="${f.id}" ${f.id === selected ? 'selected' : ''}>${'\u00a0\u00a0\u00a0'.repeat(depth)}${esc(f.nom)}</option>` + walk(f.id, depth + 1)).join('');
  return `<option value="" ${!selected ? 'selected' : ''}>Documentation (racine)</option>` + walk(null, 1);
}

routes.documentation = function viewDocumentation(id) {
  S.ctx.dossier = id && dossierById(id) ? id : null;
  main.innerHTML = `
  <header class="page-head">
    <h1>Documentation</h1>
    <div class="actions">
      <button class="btn quiet" data-act="dc-folder-new">${I.folder} Nouveau dossier</button>
      <button class="btn quiet" data-act="dc-link">${I.link} Ajouter un lien</button>
      <button class="btn primary" data-act="dc-pick">${I.plus} Ajouter des documents</button>
    </div>
  </header>
  <div class="jr-layout">
    <aside class="jr-list doc-tree" aria-label="Dossiers">
      <input type="search" id="dc-q" placeholder="Rechercher un document…" value="${esc(S.ui.dq || '')}" aria-label="Rechercher dans la documentation">
      <nav id="dc-tree"></nav>
    </aside>
    <section id="dc-main"></section>
  </div>`;
  renderDocTree(); renderDocMain();
  main.oninput = (e) => { if (e.target.id === 'dc-q') { S.ui.dq = e.target.value; renderDocMain(); } };
  main.onchange = null;
  main.onclick = docClick;
};
function renderDocTree() {
  const nav = $('#dc-tree'); if (!nav) return;
  const cur = S.ctx.dossier;
  const walk = (pid, depth) => childFolders(pid).map((f) => `<a class="tree-item ${cur === f.id ? 'active' : ''}" href="#documentation/${f.id}" style="--d:${depth}">${I.folder}<span>${esc(f.nom)}</span><small>${countDeep(f.id) || ''}</small></a>${walk(f.id, depth + 1)}`).join('');
  nav.innerHTML = `<a class="tree-item root ${!cur ? 'active' : ''}" href="#documentation" style="--d:0"><span>Toute la documentation</span><small>${S.documents.length || ''}</small></a>${walk(null, 1)}`;
}
function docTileHTML(d, withPath) {
  const label = d.kind === 'lien' ? 'Lien' : d.fileKind === 'autre' ? extLabel(d.fileName) : (KIND_LABEL[d.fileKind] || 'Fichier');
  return `<button class="tile doc-tile" data-act="dc-open" data-id="${d.id}">
    <div class="thumb">${d.thumb ? `<img src="${d.thumb}" alt="" loading="lazy">` : `<span class="ext">${d.kind === 'lien' ? I.link : ''}${esc(label)}</span>`}</div>
    <div class="tile-body"><h3>${esc(d.titre)}</h3><p class="dom">${esc(withPath ? folderLabel(d.dossierId) : label)}</p></div>
  </button>`;
}
function renderDocMain() {
  const box = $('#dc-main'); if (!box) return;
  const words = norm(S.ui.dq).split(/\s+/).filter(Boolean);
  if (words.length) {
    const list = S.documents.filter((d) => { const hay = norm([d.titre, d.note, (d.tags || []).join(' '), d.fileName, d.url, folderLabel(d.dossierId)].join(' ')); return words.every((w) => hay.includes(w)); })
      .sort((a, b) => a.titre.localeCompare(b.titre, 'fr'));
    box.innerHTML = `<p class="muted" style="margin-bottom:14px">${plural(list.length, 'document trouvé', 'documents trouvés')} dans toute la documentation.</p>
      <div class="grid">${list.map((d) => docTileHTML(d, true)).join('') || '<div class="grid-empty"><p>Aucun document ne correspond.</p></div>'}</div>`;
    return;
  }
  const cur = S.ctx.dossier;
  const chain = dossierChain(cur);
  const subs = childFolders(cur);
  const docs = docsIn(cur);
  box.innerHTML = `
  <div class="doc-head">
    <nav class="crumbs" aria-label="Chemin"><a href="#documentation">Documentation</a>${chain.map((f, i) => ` <span aria-hidden="true">›</span> ${i === chain.length - 1 ? `<strong>${esc(f.nom)}</strong>` : `<a href="#documentation/${f.id}">${esc(f.nom)}</a>`}`).join('')}</nav>
    ${cur ? `<div class="actions"><button class="btn small" data-act="dc-folder-sub">${I.plus} Sous-dossier</button><button class="btn small" data-act="dc-folder-edit">Renommer ou déplacer</button><button class="btn small quiet danger" data-act="dc-folder-del">Supprimer le dossier</button></div>` : ''}
  </div>
  ${subs.length ? `<div class="folder-grid">${subs.map((f) => { const nd = countDeep(f.id); const ns = childFolders(f.id).length; return `<a class="folder-card" href="#documentation/${f.id}">${I.folder}<span><strong>${esc(f.nom)}</strong><small>${[nd ? plural(nd, 'document', 'documents') : '', ns ? plural(ns, 'sous-dossier', 'sous-dossiers') : ''].filter(Boolean).join(', ') || 'Vide'}</small></span></a>`; }).join('')}</div>` : ''}
  ${docs.length ? `<div class="grid">${docs.map((d) => docTileHTML(d)).join('')}</div>`
    : `<div class="grid-empty"><p>${!cur && !S.dossiers.length ? 'Créez vos dossiers, par exemple « Anglais », « Chants et comptines » ou « Projet d’école », puis glissez-y vos documents.' : 'Aucun document ici. Glissez des fichiers sur la page, ou utilisez « Ajouter des documents ».'}</p>
       <div class="actions" style="justify-content:center">${!cur && !S.dossiers.length ? `<button class="btn primary" data-act="dc-folder-new">${I.folder} Créer un dossier</button>` : `<button class="btn primary" data-act="dc-pick">${I.plus} Ajouter des documents</button>`}</div></div>`}`;
}
async function docClick(e) {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const cur = S.ctx.dossier;
  switch (b.dataset.act) {
    case 'dc-pick': pickFiles((files) => importDocuments(files, cur), true, ''); break;
    case 'dc-link': linkDialog(cur); break;
    case 'dc-folder-new': folderDialog(null, cur); break;
    case 'dc-folder-sub': folderDialog(null, cur); break;
    case 'dc-folder-edit': folderDialog(dossierById(cur)); break;
    case 'dc-folder-del': deleteFolder(dossierById(cur)); break;
    case 'dc-open': openDocument(b.dataset.id); break;
  }
}
function refreshDocs() { if (currentRoute()[0] === 'documentation') { renderDocTree(); renderDocMain(); } }
function folderDialog(f, parentDefault) {
  const editing = !!f;
  dlg.className = ''; dlg.style.width = 'min(480px, calc(100vw - 24px))';
  dlg.innerHTML = `
  <div class="dlg-head"><h2>${editing ? 'Renommer ou déplacer le dossier' : 'Nouveau dossier'}</h2><button class="icon-btn" data-act="close" aria-label="Fermer">${I.x}</button></div>
  <div class="dlg-body stack">
    <label class="field"><span>Nom du dossier</span><input id="fd-nom" value="${esc(editing ? f.nom : '')}" placeholder="Ex. : Anglais"></label>
    <label class="field"><span>Dans le dossier</span><select id="fd-parent">${folderOptions(editing ? f.parentId : parentDefault, editing ? f.id : null)}</select></label>
  </div>
  <div class="dlg-foot"><span class="spacer"></span><button class="btn" data-act="close">Annuler</button><button class="btn primary" data-act="fd-go">${editing ? 'Enregistrer' : 'Créer le dossier'}</button></div>`;
  dlg.showModal(); S.onDlgClose = null;
  $('#fd-nom').focus();
  dlg.oninput = dlg.onchange = null;
  dlg.onkeydown = (e) => { if (e.key === 'Enter' && e.target.id === 'fd-nom') { e.preventDefault(); $('[data-act=fd-go]', dlg).click(); } };
  dlg.onclick = async (e) => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    if (b.dataset.act === 'close') { dlg.close(); return; }
    if (b.dataset.act !== 'fd-go') return;
    const nom = $('#fd-nom').value.trim(); const parentId = $('#fd-parent').value || null;
    if (!nom) { toast('Donnez un nom au dossier.'); return; }
    if (S.dossiers.some((x) => x !== f && (x.parentId || null) === parentId && norm(x.nom) === norm(nom))) { toast('Un dossier porte déjà ce nom à cet endroit.'); return; }
    let target;
    if (editing) { f.nom = nom; f.parentId = parentId; f.updatedAt = Date.now(); await DB.put('dossiers', f); target = f; }
    else { target = { id: uid(), nom, parentId, createdAt: Date.now(), updatedAt: Date.now() }; await DB.put('dossiers', target); S.dossiers.push(target); }
    dlg.onkeydown = null; dlg.close();
    diskSyncSoon();
    if (location.hash === '#documentation/' + target.id) refreshDocs(); else location.hash = '#documentation/' + target.id;
  };
}
async function deleteFolder(f) {
  if (!f) return;
  const ids = descendantIds(f.id);
  const docs = S.documents.filter((d) => ids.includes(d.dossierId));
  const nSub = ids.length - 1;
  const what = [docs.length ? plural(docs.length, 'document', 'documents') : '', nSub ? plural(nSub, 'sous-dossier', 'sous-dossiers') : ''].filter(Boolean).join(' et ');
  if (!confirm(`Mettre le dossier « ${f.nom} »${what ? ` et son contenu (${what})` : ''} à la corbeille ? Vous pourrez le restaurer pendant 30 jours.`)) return;
  await corbeilleMettre({ type: 'Dossier', titre: f.nom + (what ? ` (${what})` : ''), objets: [...S.dossiers.filter((x) => ids.includes(x.id)).map((o) => ({ st: 'dossiers', o })), ...docs.map((o) => ({ st: 'documents', o }))] });
  for (const d of docs) await DB.del('documents', d.id);
  for (const id of ids) await DB.del('dossiers', id);
  S.documents = S.documents.filter((d) => !ids.includes(d.dossierId));
  S.dossiers = S.dossiers.filter((x) => !ids.includes(x.id));
  toast('Dossier mis à la corbeille.');
  location.hash = f.parentId ? '#documentation/' + f.parentId : '#documentation';
}
async function importDocuments(files, dossierId) {
  const list = Array.from(files); const created = [];
  for (let i = 0; i < list.length; i++) {
    const file = list[i];
    toast(`Import ${i + 1} sur ${list.length} : ${file.name}`, true);
    try {
      const { id, kind } = await storeFile(file);
      const { thumb, pages } = await makeThumb(file, kind);
      const d = { id: uid(), kind: 'fichier', titre: docTitle(file.name), dossierId: dossierId || null, fileId: id, fileName: file.name, fileKind: kind, fileSize: file.size, thumb, pages: pages || null, note: '', tags: [], url: '', createdAt: Date.now() + i, updatedAt: Date.now() };
      await DB.put('documents', d); S.documents.push(d); created.push(d);
    } catch (e) { console.error(e); toast(`Échec de l’import de ${file.name}`); }
  }
  if (!created.length) return;
  toast(`${plural(created.length, 'document ajouté', 'documents ajoutés')} dans ${dossierId ? '« ' + dossierById(dossierId).nom + ' »' : 'la documentation'}.`);
  diskSyncSoon();
  refreshDocs();
}
function linkDialog(dossierId) {
  dlg.className = ''; dlg.style.width = 'min(520px, calc(100vw - 24px))';
  dlg.innerHTML = `
  <div class="dlg-head"><h2>Ajouter un lien</h2><button class="icon-btn" data-act="close" aria-label="Fermer">${I.x}</button></div>
  <div class="dlg-body stack">
    <label class="field"><span>Adresse du lien</span><input type="url" id="lk-url" placeholder="https://…"></label>
    <label class="field"><span>Titre</span><input id="lk-titre" placeholder="Ex. : Chanson Hello, how are you?"></label>
    <label class="field"><span>Dossier</span><select id="lk-dos">${folderOptions(dossierId)}</select></label>
    <label class="field"><span>Note (facultatif)</span><textarea id="lk-note" rows="2"></textarea></label>
  </div>
  <div class="dlg-foot"><span class="spacer"></span><button class="btn" data-act="close">Annuler</button><button class="btn primary" data-act="lk-go">Ajouter le lien</button></div>`;
  dlg.showModal(); S.onDlgClose = null;
  $('#lk-url').focus();
  dlg.oninput = dlg.onchange = dlg.onkeydown = null;
  dlg.onclick = async (e) => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    if (b.dataset.act === 'close') { dlg.close(); return; }
    if (b.dataset.act !== 'lk-go') return;
    let url = $('#lk-url').value.trim();
    if (url && !/^https?:\/\//i.test(url)) url = 'https://' + url;
    try { new URL(url); } catch (err) { toast('Cette adresse ne semble pas valide.'); return; }
    let titre = $('#lk-titre').value.trim();
    if (!titre) { try { titre = new URL(url).hostname.replace(/^www\./, ''); } catch (err) { titre = url; } }
    const d = { id: uid(), kind: 'lien', titre, url, dossierId: $('#lk-dos').value || null, note: $('#lk-note').value, tags: [], fileId: null, thumb: null, createdAt: Date.now(), updatedAt: Date.now() };
    await DB.put('documents', d); S.documents.push(d);
    dlg.close(); toast('Lien ajouté.'); refreshDocs();
  };
}
function openDocument(id) {
  const d = S.documents.find((x) => x.id === id); if (!d) return;
  const isLink = d.kind === 'lien';
  const openable = ['pdf', 'image', 'audio', 'video'].includes(d.fileKind);
  dlg.className = 'wide'; dlg.style.width = '';
  dlg.innerHTML = `
  <div class="dlg-head"><h2 id="dd-h">${esc(d.titre)}</h2><button class="icon-btn" data-act="close" aria-label="Fermer">${I.x}</button></div>
  <div class="ad-body">
    <div class="preview" id="dd-preview">${isLink ? `<div class="pv-msg link-pv">${I.link}<p><a href="${esc(d.url)}" target="_blank" rel="noopener">${esc(d.url)}</a></p></div>` : ''}</div>
    <form class="ad-form" onsubmit="return false">
      <label class="field"><span>Titre</span><input name="titre" value="${esc(d.titre)}"></label>
      ${isLink ? `<label class="field"><span>Adresse du lien</span><input name="url" type="url" value="${esc(d.url)}"></label>` : ''}
      <label class="field"><span>Dossier</span><select name="dossierId">${folderOptions(d.dossierId)}</select></label>
      <label class="field"><span>Note</span><textarea name="note" rows="4" placeholder="À quoi sert ce document, pour quel niveau…">${esc(d.note || '')}</textarea></label>
      <label class="field"><span>Mots-clés, séparés par des virgules</span><input name="tags" value="${esc((d.tags || []).join(', '))}"></label>
      ${isLink ? '' : `<p class="file-line">Fichier : ${esc(d.fileName)}${d.pages ? `, ${plural(d.pages, 'page', 'pages')}` : ''}${Disk.paths.get(d.fileId) ? `<br>Copie dans le dossier de stockage : ${esc(Disk.paths.get(d.fileId))}` : ''}</p>`}
    </form>
  </div>
  <div class="dlg-foot">
    <button class="btn quiet danger" data-act="dd-del">Supprimer</button><span class="spacer"></span>
    ${isLink ? `<a class="btn primary" href="${esc(d.url)}" target="_blank" rel="noopener">Ouvrir le lien</a>`
      : `<button class="btn" data-act="dd-replace">Remplacer le fichier</button><button class="btn primary" data-act="dd-open">${openable ? 'Ouvrir' : 'Télécharger'}</button>`}
  </div>`;
  if (!dlg.open) dlg.showModal();
  S.onDlgClose = refreshDocs;
  if (!isLink) renderPreview($('#dd-preview'), d.fileId, d.fileKind);
  dlg.onkeydown = null;
  dlg.oninput = (e) => {
    const t = e.target; if (!t.name) return;
    if (t.name === 'titre') { d.titre = t.value; $('#dd-h').textContent = t.value || 'Sans titre'; }
    else if (t.name === 'note' || t.name === 'url') d[t.name] = t.value;
    else if (t.name === 'tags') d.tags = t.value.split(',').map((s) => s.trim()).filter(Boolean);
    else return;
    saveSoon('documents', d);
  };
  dlg.onchange = (e) => { if (e.target.name === 'dossierId') { d.dossierId = e.target.value || null; saveSoon('documents', d); toast(`Déplacé dans « ${folderLabel(d.dossierId)} ».`); } };
  dlg.onclick = async (e) => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    switch (b.dataset.act) {
      case 'close': dlg.close(); break;
      case 'dd-open': openStoredFile(d.fileId, d.fileName, d.fileKind); break;
      case 'dd-replace': pickFiles(async (files) => {
        const old = d.fileId; const { id, kind } = await storeFile(files[0]); const { thumb, pages } = await makeThumb(files[0], kind);
        Object.assign(d, { fileId: id, fileKind: kind, fileName: files[0].name, fileSize: files[0].size, thumb, pages: pages || null });
        await saveNow('documents', d); if (old) await dropFile(old); diskSyncSoon(); openDocument(d.id); toast('Fichier remplacé.');
      }, false, ''); break;
      case 'dd-del':
        if (confirm(`Mettre « ${d.titre} » à la corbeille ? Vous pourrez le restaurer pendant 30 jours.`)) {
          await flushSaves(); await corbeilleMettre({ type: 'Document', titre: d.titre, objets: [{ st: 'documents', o: d }] }); await DB.del('documents', d.id);
          S.documents = S.documents.filter((x) => x !== d); dlg.close(); toast('Document mis à la corbeille.');
        }
        break;
    }
  };
}


/* =====================================================================
   Sélecteur d'atelier commun, avec création d'un nouvel atelier
   ===================================================================== */
function atelierPicker({ titre = 'Choisir un atelier', where = '', niv, anneeIso, onPick }) {
  const lv = activeLevels();
  const st = { niv: niv && (niv === 'tous' || levelOf(niv)) ? niv : (lv[0] ? lv[0].code : 'tous'), q: '', sous: [], neuf: {}, creer: false, autres: !!S.ui.planAutres };
  const an = anneeOf(anneeIso || todayISO()) || anneeCourante();
  dlg2.className = 'pick'; dlg2.style.width = '';
  const render = () => {
    const words = norm(st.q).split(/\s+/).filter(Boolean);
    const list = S.ateliers.filter((a) => {
      if (!st.autres && st.niv !== 'tous' && (a.niveaux || []).length && !(a.niveaux || []).includes(st.niv)) return false;
      if (!sousOK(a, st.sous)) return false;
      if (words.length) { const hay = norm([a.titre, (a.tags || []).join(' '), a.domaine, sousTexte(a)].join(' ')); if (!words.every((w) => hay.includes(w))) return false; }
      return true;
    }).sort((a, b) => a.titre.localeCompare(b.titre, 'fr', { sensitivity: 'base' }));
    const exact = S.ateliers.some((a) => norm(a.titre).trim() === norm(st.q).trim());
    $('#pp-list').innerHTML = (list.length ? list.map((a) => `<button class="pk-item" data-pick="${a.id}"><span class="pk-th">${a.thumb ? `<img src="${a.thumb}" alt="">` : esc(KIND_LABEL[a.fileKind] || 'Fiche')}</span><span><strong>${esc(a.titre)}</strong><small>${(a.niveaux || []).map((c) => gm(c, 'sm')).join('')} ${esc(a.domaine || '')}${sousTexte(a) ? ' · ' + esc(sousTexte(a)) : ''}</small></span></button>`).join('')
      : `<p class="muted" style="padding:10px 6px">${S.ateliers.length ? 'Aucun atelier ne correspond.' : 'Votre bibliothèque est vide.'}</p>`)
      + (st.q.trim() && !exact ? `<button class="pk-item pk-create" data-act="pp-create-q"><span class="pk-th">${I.plus}</span><span><strong>Créer l’atelier « ${esc(st.q.trim())} »</strong><small>Il sera ajouté à la bibliothèque.</small></span></button>` : '');
  };
  const formHTML = () => `
    <div class="pp-form stack">
      <label class="field"><span>Titre de l’atelier</span><input id="pp-titre" value="${esc(st.q.trim())}" placeholder="Ex. : Tri de boutons par couleur"></label>
      <div class="row2">
        <label class="field"><span>Domaine</span><select id="pp-dom">${optionList(S.settings.domaines, guessDomaine(st.q), 'À préciser')}</select></label>
        <label class="field"><span>Type</span><select id="pp-type">${optionList(S.settings.types, '', 'À préciser')}</select></label>
      </div>
      <div class="field"><span>Sous-domaines (un ou plusieurs)</span><div id="pp-sousn"></div></div>
      <label class="field"><span>Objectif (facultatif)</span><textarea id="pp-obj" rows="2"></textarea></label>
      <label class="field"><span>Matériel à préparer (facultatif)</span><textarea id="pp-mat" rows="3" placeholder="Une ligne par élément"></textarea></label>
      <p class="muted small">Niveau : celui choisi en haut.${an ? ` Année : ${esc(an.nom)}.` : ''} Vous pourrez joindre une fiche PDF ou Word plus tard depuis l’onglet Ateliers.</p>
      <div class="actions"><button class="btn" data-act="pp-back">Retour à la liste</button><button class="btn primary" data-act="pp-save">Créer et ajouter</button></div>
    </div>`;
  const paint = () => {
    dlg2.innerHTML = `
    <div class="dlg-head"><h2>${st.creer ? 'Créer un atelier' : esc(titre)}</h2><button class="icon-btn" data-act="close" aria-label="Fermer">${I.x}</button></div>
    <div class="dlg-body picker">
      ${where ? `<p class="muted">${esc(where)}</p>` : ''}
      <div class="gm-row" role="radiogroup" aria-label="Pour quel niveau ?"><span class="muted small">Pour :</span>${lv.map((l) => `<button class="gm" style="--c:${esc(l.couleur)}" data-act="pp-niv" data-code="${l.code}" aria-pressed="${st.niv === l.code}">${esc(l.code)}</button>`).join('')}<button class="gm" style="--c:#E6DFD1" data-act="pp-niv" data-code="tous" aria-pressed="${st.niv === 'tous'}">Tous</button></div>
      ${st.creer ? formHTML() : `<input type="search" id="pp-q" placeholder="Rechercher ou taper le nom d’un nouvel atelier…" value="${esc(st.q)}" aria-label="Rechercher un atelier">
      <label class="check small"><input type="checkbox" id="pp-autres" ${st.autres ? 'checked' : ''}> Montrer aussi les ateliers des autres niveaux</label>
      <div id="pp-sous" class="sd-boite"></div>
      <div class="pk-list" id="pp-list"></div>
      <p><button class="add-link" data-act="pp-new">${I.plus} Créer un nouvel atelier</button></p>`}
    </div>`;
    if (!st.creer) { render(); sousFiltre($('#pp-sous'), () => '', () => st.sous, (l) => { st.sous = l; render(); }); focusSearch($('#pp-q'), true); }
    else { st.neuf = { domaine: $('#pp-dom').value, sousDomaines: [] }; neufSous(); $('#pp-titre').focus(); }
  };
  const memo = {}; const neufSous = () => { $('#pp-sousn').innerHTML = sousChipsHTML(st.neuf.domaine, st.neuf.sousDomaines, 'pp-sous'); };
  const done = (atelierId) => { dlg2.close(); onPick(atelierId, st.niv); };
  paint();
  dlg2.showModal();
  dlg2.oninput = (e) => { if (e.target.id === 'pp-q') { st.q = e.target.value; render(); } };
  dlg2.onchange = (e) => { if (e.target.id === 'pp-dom') { const av = st.neuf.domaine; st.neuf.domaine = e.target.value; sousChangeDomaine(st.neuf, av, memo); neufSous(); } else if (e.target.id === 'pp-autres') { st.autres = e.target.checked; S.ui.planAutres = st.autres; render(); } };
  dlg2.onkeydown = (e) => { if (e.key === 'Enter' && e.target.id === 'pp-q') { const first = $('#pp-list .pk-item'); if (first) { e.preventDefault(); first.click(); } } };
  dlg2.onclick = async (e) => {
    const pk = e.target.closest('[data-pick]'); if (pk) { done(pk.dataset.pick); return; }
    const b = e.target.closest('[data-act]'); if (!b) return;
    switch (b.dataset.act) {
      case 'close': dlg2.close(); break;
      case 'pp-niv': st.niv = b.dataset.code; $$('[data-act=pp-niv]', dlg2).forEach((x) => x.setAttribute('aria-pressed', x === b)); if (!st.creer) render(); break;
      case 'pp-new': case 'pp-create-q': st.creer = true; paint(); break;
      case 'pp-sous': st.neuf.sousDomaines = sousBascule(st.neuf.sousDomaines, b.dataset.sous); neufSous(); break;
      case 'pp-back': st.q = $('#pp-titre').value; st.creer = false; paint(); break;
      case 'pp-save': {
        const t = $('#pp-titre').value.trim();
        if (!t) { toast('Donnez un titre à l’atelier.'); $('#pp-titre').focus(); return; }
        const a = {
          id: uid(), titre: t, niveaux: st.niv === 'tous' ? activeLevels().map((l) => l.code) : [st.niv],
          domaine: $('#pp-dom').value, sousDomaines: st.neuf.sousDomaines, type: $('#pp-type').value, periodes: [], objectif: $('#pp-obj').value, materiel: $('#pp-mat').value,
          notes: '', tags: [], favori: false, annees: an ? [an.id] : [],
          fileId: null, fileName: '', fileKind: null, thumb: null, createdAt: Date.now(), updatedAt: Date.now(),
        };
        await DB.put('ateliers', a); S.ateliers.push(a);
        toast(`Atelier « ${t} » créé et ajouté à la bibliothèque.`);
        done(a.id); break;
      }
    }
  };
}

/* =====================================================================
   Séquences : séquence → séances → ateliers
   ===================================================================== */
const newSeance = (n) => ({ id: uid(), titre: `Séance ${n}`, commentaire: '', ateliers: [] });
function newSequence() {
  return { id: uid(), titre: 'Nouvelle séquence', commentaire: '', domaine: '', niveaux: [], annees: anneeIdsPour(todayISO()), periodes: [], seances: [newSeance(1)], createdAt: Date.now(), updatedAt: Date.now() };
}
routes.sequences = function viewSequences(id) {
  main.innerHTML = `
  <header class="page-head">
    <h1>Séquences</h1>
    <div class="actions"><button class="btn primary" data-act="sq-new">${I.plus} Nouvelle séquence</button></div>
  </header>
  <p class="lead muted">Une séquence regroupe des séances ; chaque séance contient ses ateliers. Les commentaires servent pour les objectifs, le déroulement ou les adaptations. Un atelier absent de la bibliothèque peut être créé directement depuis une séance.</p>
  <div class="jr-layout">
    <aside class="jr-list" aria-label="Liste des séquences">
      <input type="search" id="sq-q" placeholder="Rechercher une séquence…" value="${esc(S.ui.sq || '')}" aria-label="Rechercher une séquence">
      <div id="sq-items"></div>
    </aside>
    <section id="sq-editor"></section>
  </div>`;
  let q = id && S.sequences.find((x) => x.id === id);
  if (!q) q = [...S.sequences].sort((a, b) => b.updatedAt - a.updatedAt)[0];
  S.ctx.sequence = q || null;
  renderSeqList();
  if (q) renderSeqEditor(q);
  else $('#sq-editor').innerHTML = `<div class="empty"><p>Aucune séquence pour l’instant. Par exemple : « Les couleurs en anglais », 5 séances, avec pour chacune ses ateliers par niveau.</p><button class="btn primary" data-act="sq-new">Créer la première séquence</button></div>`;
  main.oninput = (e) => { if (e.target.id === 'sq-q') { S.ui.sq = e.target.value; renderSeqList(); } };
  main.onchange = null;
  main.onclick = async (e) => {
    const b = e.target.closest('[data-act]'); if (!b || b.dataset.act !== 'sq-new') return;
    const n = newSequence(); await DB.put('sequences', n); S.sequences.push(n);
    location.hash = '#sequences/' + n.id;
    setTimeout(() => { const t = $('.seq-title'); if (t) { t.focus(); t.select(); } }, 60);
  };
};
function seqSearchText(q) {
  const parts = [q.titre, q.commentaire, q.domaine, sousTexte(q)];
  for (const s of q.seances || []) { parts.push(s.titre, s.commentaire); for (const en of s.ateliers || []) parts.push((findAtelier(en.atelierId) || {}).titre); }
  return norm(parts.join(' '));
}
function renderSeqList() {
  const box = $('#sq-items'); if (!box) return;
  const words = norm(S.ui.sq).split(/\s+/).filter(Boolean);
  const active = S.ctx.sequence && S.ctx.sequence.id;
  const list = S.sequences.filter((q) => !words.length || words.every((w) => seqSearchText(q).includes(w)));
  const yIds = new Set(S.settings.annees.map((a) => a.id));
  const pNames = new Set(S.settings.periodes || []);
  const entries = [];
  for (const q of list) {
    const ys = (q.annees || []).filter((y) => yIds.has(y)); const ps = (q.periodes || []).filter((p) => pNames.has(p));
    const html = `<a class="jr-item ${q.id === active ? 'active' : ''}" href="#sequences/${q.id}"><strong>${esc(q.titre)}</strong><small>${[q.domaine, (q.niveaux || []).length ? sortCodes(q.niveaux).join(', ') : '', plural((q.seances || []).length, 'séance', 'séances')].filter(Boolean).map(esc).join(' · ')}</small></a>`;
    for (const y of ys.length ? ys : ['']) for (const p of ps.length ? ps : ['']) entries.push({ y, p, id: q.id, sort: norm(q.titre), html });
  }
  watchTree(box);
  box.innerHTML = treeHTML('sequences', entries, { activeId: active, openAll: words.length > 0 })
    || `<p class="muted" style="padding:6px 4px">${S.ui.sq ? 'Aucun résultat.' : 'Aucune séquence.'}</p>`;
}
function seqAteliers(q) {
  const map = new Map();
  (q.seances || []).forEach((s, i) => { for (const en of s.ateliers || []) { const a = findAtelier(en.atelierId); if (!a) continue; const m = map.get(a.id) || { a, niveaux: new Set(), seances: new Set() }; m.niveaux.add(en.niveau); m.seances.add(i + 1); map.set(a.id, m); } });
  return [...map.values()].sort((x, y) => Math.min(...x.seances) - Math.min(...y.seances));
}
function renderSeqEditor(q) {
  const ed = $('#sq-editor'); if (!ed) return;
  S.ctx.sequence = q; const sousMemo = {};
  const lv = S.settings.niveaux.filter((n) => n.actif || (q.niveaux || []).includes(n.code));
  const mats = seqAteliers(q);
  ed.innerHTML = `
  <div class="ed-head">
    <div class="ed-title">
      <input class="seq-title" data-sf="titre" value="${esc(q.titre)}" aria-label="Titre de la séquence" placeholder="Titre de la séquence">
    </div>
    <div class="actions">
      <button class="btn" data-act="sq-word">Exporter en Word</button>
      <button class="btn" data-act="sq-pdf">Exporter en PDF</button>
      <button class="btn" data-act="sq-dup">${I.copy} Dupliquer</button>
      <button class="btn quiet danger" data-act="sq-del">Supprimer</button>
    </div>
  </div>
  <div class="seq-meta">
    <div class="field"><span>Niveaux</span><div class="gm-row">${lv.map((l) => `<button class="gm" style="--c:${esc(l.couleur)}" data-act="sq-niv" data-code="${l.code}" aria-pressed="${(q.niveaux || []).includes(l.code)}" title="${esc(l.nom)}">${esc(l.code)}</button>`).join('')}</div></div>
    <label class="field"><span>Domaine</span><select data-sf="domaine">${optionList(S.settings.domaines, q.domaine, 'À préciser')}</select></label>
    <div class="field sq-sous"><span>Sous-domaines (un ou plusieurs)</span><div id="sq-sous">${sousChipsHTML(q.domaine, q.sousDomaines, 'sq-sous')}</div></div>
    <div class="field"><span>Périodes</span><div class="chip-row">${S.settings.periodes.map((p) => `<button class="toggle" data-act="sq-per" data-p="${esc(p)}" aria-pressed="${(q.periodes || []).includes(p)}">${esc(p)}</button>`).join('')}</div></div>
    <div class="field"><span>Années scolaires</span><div class="chip-row">${anneesTriees().map((y) => `<button class="toggle" data-act="sq-an" data-id="${y.id}" aria-pressed="${(q.annees || []).includes(y.id)}">${esc(y.nom)}</button>`).join('')}</div></div>
  </div>
  ${seqProgLinksHTML(q)}
  <label class="field seq-com"><span>Commentaire de la séquence</span><textarea data-sf="commentaire" rows="3" placeholder="Objectifs, compétences visées, album support, évaluation prévue…">${esc(q.commentaire || '')}</textarea></label>
  <ol class="seances">${(q.seances || []).map((s, i) => `<li class="seance" data-sid="${s.id}">
    <div class="se-num" aria-hidden="true">${i + 1}</div>
    <div class="se-body">
      <input class="se-title" data-ef="titre" value="${esc(s.titre)}" aria-label="Titre de la séance ${i + 1}" placeholder="Titre de la séance">
      <textarea data-ef="commentaire" rows="2" placeholder="Commentaire : déroulement, consignes, différenciation, bilan…" aria-label="Commentaire de la séance">${esc(s.commentaire || '')}</textarea>
      <div class="se-ateliers"><span class="muted small">Ateliers :</span>${planEntriesSorted(s.ateliers || []).map((en) => planChip(en)).join('')}<button class="add-link" data-act="se-add">+ atelier</button></div>
    </div>
    <div class="row-tools">
      <button class="icon-btn" data-act="se-up" title="Monter" aria-label="Monter la séance">${I.up}</button>
      <button class="icon-btn" data-act="se-down" title="Descendre" aria-label="Descendre la séance">${I.down}</button>
      <button class="icon-btn" data-act="se-dup" title="Dupliquer la séance" aria-label="Dupliquer la séance">${I.copy}</button>
      <button class="icon-btn" data-act="se-del" title="Supprimer la séance" aria-label="Supprimer la séance">${I.trash}</button>
    </div>
  </li>`).join('')}</ol>
  <button class="btn small add-row" data-act="se-new">${I.plus} Ajouter une séance</button>
  <section class="pl-mat"><h3>Matériel de la séquence</h3>${mats.length ? `<div class="mat-list">${mats.map(({ a, niveaux, seances }) => `<div class="mat-item"><div class="mat-h"><button class="add-link mat-title" data-act="pl-open" data-aid="${a.id}">${esc(a.titre)}</button><span class="muted small">${esc(niveauxLabel(niveaux))}, séance${seances.size > 1 ? 's' : ''} ${[...seances].join(', ')}</span></div>${a.materiel ? `<p>${nl2br(a.materiel)}</p>` : '<p class="muted small">Matériel non renseigné dans la fiche.</p>'}</div>`).join('')}</div>` : '<p class="muted">Le matériel des ateliers de la séquence s’affichera ici.</p>'}</section>
  <p class="save-line" id="save-status" aria-live="polite"></p>`;
  autogrowAll(ed);
  renderSeqList();
  ed.oninput = (e) => {
    const t = e.target;
    if (t.dataset.sf) { const av = q.domaine; q[t.dataset.sf] = t.value; if (t.dataset.sf === 'domaine') { sousChangeDomaine(q, av, sousMemo); $('#sq-sous').innerHTML = sousChipsHTML(q.domaine, q.sousDomaines, 'sq-sous'); } if (t.dataset.sf === 'commentaire') autogrow(t); saveSoon('sequences', q); if (t.dataset.sf !== 'commentaire') { clearTimeout(listTimer); listTimer = setTimeout(renderSeqList, 400); } return; }
    const li = t.closest('[data-sid]'); if (!li || !t.dataset.ef) return;
    const s = q.seances.find((x) => x.id === li.dataset.sid); s[t.dataset.ef] = t.value; autogrow(t); saveSoon('sequences', q);
  };
  ed.onchange = null;
  ed.onclick = async (e) => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const li = b.closest('[data-sid]');
    const si = li ? q.seances.findIndex((x) => x.id === li.dataset.sid) : -1;
    const s = si >= 0 ? q.seances[si] : null;
    const toggle = (key, v) => { q[key] = q[key] || []; q[key] = q[key].includes(v) ? q[key].filter((x) => x !== v) : [...q[key], v]; b.setAttribute('aria-pressed', q[key].includes(v)); saveSoon('sequences', q); renderSeqList(); };
    switch (b.dataset.act) {
      case 'sq-niv': toggle('niveaux', b.dataset.code); break;
      case 'sq-sous': toggle('sousDomaines', b.dataset.sous); break;
      case 'sq-per': toggle('periodes', b.dataset.p); break;
      case 'sq-an': toggle('annees', b.dataset.id); break;
      case 'se-new': q.seances.push(newSeance(q.seances.length + 1)); saveSoon('sequences', q); renderSeqEditor(q); { const all = $$('.se-title', ed); const last = all[all.length - 1]; if (last) { last.focus(); last.select(); } } break;
      case 'se-up': if (si > 0) { [q.seances[si - 1], q.seances[si]] = [q.seances[si], q.seances[si - 1]]; saveSoon('sequences', q); renderSeqEditor(q); } break;
      case 'se-down': if (si >= 0 && si < q.seances.length - 1) { [q.seances[si + 1], q.seances[si]] = [q.seances[si], q.seances[si + 1]]; saveSoon('sequences', q); renderSeqEditor(q); } break;
      case 'se-dup': { const c = JSON.parse(JSON.stringify(s)); c.id = uid(); c.titre = s.titre + ' (copie)'; c.ateliers = c.ateliers.map((x) => ({ ...x, id: uid() })); q.seances.splice(si + 1, 0, c); saveSoon('sequences', q); renderSeqEditor(q); break; }
      case 'se-del':
        if ((!(s.ateliers || []).length && !(s.commentaire || '').trim()) || confirm(`Supprimer « ${s.titre} » ?`)) { q.seances.splice(si, 1); saveSoon('sequences', q); renderSeqEditor(q); }
        break;
      case 'se-add': {
        const one = (q.niveaux || []).length === 1 ? q.niveaux[0] : undefined;
        const an = S.settings.annees.find((y) => (q.annees || []).includes(y.id));
        atelierPicker({ titre: 'Ajouter un atelier à la séance', where: `${q.titre} – ${s.titre}`, niv: one || S.ui.planPickNiv, anneeIso: an ? an.debut : todayISO(), onPick: (aid, niv) => {
          s.ateliers = s.ateliers || []; s.ateliers.push({ id: uid(), atelierId: aid, niveau: niv }); S.ui.planPickNiv = niv;
          saveSoon('sequences', q); renderSeqEditor(q);
        } });
        break;
      }
      case 'pl-open': openAtelier(b.dataset.aid); break;
      case 'pl-rm': { const id = b.closest('[data-en]').dataset.en; s.ateliers = s.ateliers.filter((x) => x.id !== id); saveSoon('sequences', q); renderSeqEditor(q); break; }
      case 'sq-word': await flushSaves(); download(new Blob(['\ufeff', wordDoc('Séquence', seqDocHTML(q))], { type: 'application/msword' }), `sequence-${cleanName(q.titre).replace(/\s+/g, '-').toLowerCase()}.doc`); toast('Fichier Word téléchargé. Word peut afficher un message sur le format : acceptez l’ouverture.'); break;
      case 'sq-pdf': await flushSaves(); printHTML(seqDocHTML(q)); toast('Dans la fenêtre d’impression, choisissez « Enregistrer au format PDF » comme imprimante.'); break;
      case 'sq-dup': {
        await flushSaves();
        const c = JSON.parse(JSON.stringify(q)); c.id = uid(); c.titre = q.titre + ' (copie)'; c.createdAt = c.updatedAt = Date.now();
        c.seances = c.seances.map((x) => ({ ...x, id: uid(), ateliers: (x.ateliers || []).map((en) => ({ ...en, id: uid() })) }));
        await DB.put('sequences', c); S.sequences.push(c); toast('Séquence dupliquée.'); location.hash = '#sequences/' + c.id; break;
      }
      case 'sq-del':
        if (confirm(`Mettre la séquence « ${q.titre} » à la corbeille ? Les ateliers restent dans la bibliothèque. Vous pourrez la restaurer pendant 30 jours.`)) {
          await flushSaves(); await corbeilleMettre({ type: 'Séquence', titre: q.titre, objets: [{ st: 'sequences', o: q }], refs: S.programmations.flatMap((p) => Object.entries(p.cells || {}).filter(([, c]) => (c.seqs || []).includes(q.id)).map(([c]) => ({ k: 'prg', id: p.id, c, q: q.id }))) }); await DB.del('sequences', q.id); S.sequences = S.sequences.filter((x) => x !== q); S.ctx.sequence = null;
          for (const pr of S.programmations) { let ch = false; for (const c of Object.values(pr.cells || {})) if ((c.seqs || []).includes(q.id)) { c.seqs = c.seqs.filter((x) => x !== q.id); ch = true; } if (ch) await saveNow('programmations', pr); }
          if (location.hash === '#sequences') routes.sequences(null); else location.hash = '#sequences';
        }
        break;
    }
  };
}
function seqDocHTML(q) {
  const meta = [q.domaine, sousTexte(q) ? 'Sous-domaines : ' + sousTexte(q) : '', (q.niveaux || []).length ? 'Niveaux : ' + sortCodes(q.niveaux).join(', ') : '', (q.periodes || []).length ? 'Périodes : ' + q.periodes.join(', ') : '',
    S.settings.annees.filter((y) => (q.annees || []).includes(y.id)).map((y) => y.nom).join(', ')].filter(Boolean).join(' – ');
  const rows = (q.seances || []).map((s, i) => {
    const ats = planEntriesSorted(s.ateliers || []).map((en) => { const a = findAtelier(en.atelierId); if (!a) return ''; const l = en.niveau === 'tous' ? null : levelOf(en.niveau); return `<p class="pl-e" style="border-left:4pt solid ${esc(l ? l.couleur : '#D9D2C3')}"><b>${esc(l ? l.code : 'Tous')}</b> ${esc(a.titre)}</p>`; }).join('');
    const mat = [...new Set((s.ateliers || []).map((en) => findAtelier(en.atelierId)).filter((a) => a && a.materiel).map((a) => a.materiel.trim()))].join('\n');
    return `<tr><td style="width:26pt;text-align:center"><b>${i + 1}</b></td><td style="width:22%"><b>${esc(s.titre)}</b>${s.commentaire ? `<br>${nl2br(s.commentaire)}` : ''}</td><td style="width:30%">${ats}</td><td>${nl2br(mat)}</td></tr>`;
  }).join('');
  return `<div class="pr">${prHead('Séquence : ' + q.titre, meta)}
    ${q.commentaire ? `<p style="margin:2pt 0 8pt">${nl2br(q.commentaire)}</p>` : ''}
    <table class="pr-t"><thead><tr><th style="width:26pt">N°</th><th style="width:22%">Séance et commentaire</th><th style="width:30%">Ateliers</th><th>Matériel</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}

/* =====================================================================
   Planches d'étiquettes enregistrées
   ===================================================================== */
I.check = svg('<path d="M3 8.5l3 3 7-7"/>');
I.cloud = svg('<path d="M4.5 12.5h7.2a2.8 2.8 0 0 0 .4-5.6A4 4 0 0 0 4.4 6a3.3 3.3 0 0 0 .1 6.5z"/>');
I.printer = svg('<path d="M4.5 6V2.5h7V6M4.5 11.5h-2V6h11v5.5h-2M4.5 9.5h7v4h-7z"/>');
function plancheSnapshot() {
  const { key, modifie, ...options } = S.etq;
  return { options: JSON.parse(JSON.stringify(options)), eleveIds: sortedEleves().filter((e) => e.sel !== false).map((e) => e.id) };
}
function plancheChanged(pl) {
  const s = plancheSnapshot();
  return JSON.stringify(s.options) !== JSON.stringify(pl.options) || JSON.stringify(s.eleveIds) !== JSON.stringify(pl.eleveIds);
}
const plancheOptions = (pl) => ({ ...etqDefaults(), ...pl.options, key: 'etiquettes' });
const plancheEleves = (pl) => sortedEleves().filter((e) => (pl.eleveIds || []).includes(e.id));
function plancheSummary(pl) {
  const o = plancheOptions(pl); const L = etqLayout(o);
  const n = plancheEleves(pl).length * Math.max(1, Math.round(+o.exemplaires || 1));
  const ecr = o.ecritures.map((k) => (ECRITURES.find((x) => x[0] === k) || [k, k])[1].toLowerCase()).join(' et ');
  return `${plural(n, 'étiquette', 'étiquettes')}, ${cm(L.w)} × ${cm(L.h)} cm, ${ecr}`;
}
function planchesPanelHTML() {
  const list = [...S.planches].sort((a, b) => a.nom.localeCompare(b.nom, 'fr', { sensitivity: 'base' }));
  return `
  <div class="lb-sec" style="border-top:0;padding-top:0">
    <button class="btn primary" data-act="pc-save">${I.plus} Enregistrer la planche actuelle</button>
    <p class="muted small">Une planche garde tous les réglages de l’étiquette, la mise en page et la liste des élèves cochés. Par exemple : porte-manteaux, casiers, cahiers de liaison, tableau des présences.${Disk.meta.handle ? ' Chaque planche est aussi enregistrée comme page prête à imprimer dans le dossier « Étiquettes » de votre espace de stockage.' : ''}</p>
  </div>
  ${list.length ? `<div class="pc-list">${list.map((pl) => {
    const miss = (pl.eleveIds || []).length - plancheEleves(pl).length;
    return `<div class="pc-card ${S.ui.plancheId === pl.id ? 'active' : ''}" data-plid="${pl.id}">
      <button class="pc-thumb" data-act="pc-open" title="Ouvrir cette planche" aria-label="Ouvrir la planche ${esc(pl.nom)}"><div class="pc-zoom" data-thumb="${pl.id}"></div></button>
      <div class="pc-info">
        <strong>${esc(pl.nom)}</strong>
        <small>${esc(plancheSummary(pl))}</small>
        ${miss > 0 ? `<small class="warn">${plural(miss, 'élève n’est', 'élèves ne sont')} plus dans la liste.</small>` : ''}
        <div class="pc-actions">
          <button class="btn small" data-act="pc-open">Ouvrir</button>
          <button class="btn small" data-act="pc-print">${I.printer} Imprimer</button>
          <button class="icon-btn" data-act="pc-rename" title="Renommer" aria-label="Renommer ${esc(pl.nom)}">${svg('<path d="M10.5 2.5l3 3-8 8H2.5v-3z"/>')}</button>
          <button class="icon-btn" data-act="pc-dup" title="Dupliquer" aria-label="Dupliquer ${esc(pl.nom)}">${I.copy}</button>
          <button class="icon-btn" data-act="pc-del" title="Supprimer" aria-label="Supprimer ${esc(pl.nom)}">${I.trash}</button>
        </div>
      </div>
    </div>`;
  }).join('')}</div>` : '<div class="empty"><p>Aucune planche enregistrée. Réglez vos étiquettes et cochez les élèves, puis cliquez sur « Enregistrer la planche actuelle ».</p></div>'}`;
}
async function renderPlancheThumbs() {
  await ensureFonts();
  for (const box of $$('[data-thumb]', main)) {
    const pl = S.planches.find((x) => x.id === box.dataset.thumb); if (!pl) continue;
    const o = plancheOptions(pl); const { pages, L } = etqBuild(o, plancheEleves(pl));
    box.innerHTML = pages[0] || '<p class="muted small" style="padding:8px">Vide</p>';
    box.style.zoom = (96 / (L.PW * 3.7795)).toFixed(4);
  }
}
function nameDialog(title, value, label, onOk, extraHTML = '') {
  dlg.className = ''; dlg.style.width = 'min(480px, calc(100vw - 24px))';
  dlg.innerHTML = `
  <div class="dlg-head"><h2>${esc(title)}</h2><button class="icon-btn" data-act="close" aria-label="Fermer">${I.x}</button></div>
  <div class="dlg-body stack"><label class="field"><span>${esc(label)}</span><input id="nd-nom" value="${esc(value)}"></label>${extraHTML}</div>
  <div class="dlg-foot"><span class="spacer"></span><button class="btn" data-act="close">Annuler</button><button class="btn primary" data-act="nd-ok">Enregistrer</button></div>`;
  dlg.showModal(); S.onDlgClose = null;
  const inp = $('#nd-nom'); inp.focus(); inp.select();
  dlg.oninput = dlg.onchange = null;
  dlg.onkeydown = (e) => { if (e.key === 'Enter' && e.target.id === 'nd-nom') { e.preventDefault(); $('[data-act=nd-ok]', dlg).click(); } };
  dlg.onclick = async (e) => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    if (b.dataset.act === 'close') { dlg.close(); return; }
    if (b.dataset.act !== 'nd-ok') return;
    const v = $('#nd-nom').value.trim(); if (!v) { toast('Donnez un nom.'); return; }
    const extra = {}; $$('input[type=radio]:checked', dlg).forEach((r) => { extra[r.name] = r.value; });
    dlg.onkeydown = null; dlg.close(); await onOk(v, extra);
  };
}
function savePlancheDialog() {
  if (!S.eleves.some((e) => e.sel !== false)) { toast('Cochez au moins un élève avant d’enregistrer la planche.'); return; }
  const cur = S.ui.plancheId && S.planches.find((x) => x.id === S.ui.plancheId);
  const extra = cur ? `<label class="radio"><input type="radio" name="mode" value="maj" checked> Mettre à jour « ${esc(cur.nom)} »</label><label class="radio"><input type="radio" name="mode" value="nouvelle"> Créer une nouvelle planche</label>` : '';
  nameDialog('Enregistrer la planche', cur ? cur.nom : '', 'Nom de la planche', async (nom, ex) => {
    const snap = plancheSnapshot();
    if (cur && ex.mode !== 'nouvelle') { Object.assign(cur, { nom }, snap); await saveNow('planches', cur); toast(`Planche « ${nom} » mise à jour.`); }
    else {
      if (S.planches.some((x) => norm(x.nom) === norm(nom)) && !confirm(`Une planche s’appelle déjà « ${nom} ». En créer une autre avec le même nom ?`)) return;
      const pl = { id: uid(), nom, ...snap, createdAt: Date.now(), updatedAt: Date.now() };
      await DB.put('planches', pl); S.planches.push(pl); S.ui.plancheId = pl.id; toast(`Planche « ${nom} » enregistrée.`);
    }
    if (S.ui.lbTab === 'planches') { renderEtqPanel(); renderPlancheThumbs(); }
    schedulePreview();
  }, extra);
}
function openPlanche(pl) {
  S.etq = plancheOptions(pl); saveEtq();
  for (const e of S.eleves) e.sel = (pl.eleveIds || []).includes(e.id);
  saveEleves();
  S.ui.plancheId = pl.id; S.ui.lbTab = 'etiquette';
  renderEtqPanel(); schedulePreview();
  const miss = (pl.eleveIds || []).length - plancheEleves(pl).length;
  toast(`Planche « ${pl.nom} » ouverte.${miss > 0 ? ` ${plural(miss, 'élève n’est', 'élèves ne sont')} plus dans la liste.` : ''}`);
}
async function printPlanche(pl) {
  await ensureFonts();
  const o = plancheOptions(pl); const { pages } = etqBuild(o, plancheEleves(pl));
  if (!pages.length) { toast('Cette planche est vide ou sa mise en page ne tient pas sur la page.'); return; }
  printHTML(`<style>@page{size:A4 ${o.orientation === 'paysage' ? 'landscape' : 'portrait'};margin:0}</style>` + pages.join(''));
}
async function plancheClick(b) {
  const card = b.closest('[data-plid]'); const pl = card && S.planches.find((x) => x.id === card.dataset.plid);
  switch (b.dataset.act) {
    case 'pc-save': savePlancheDialog(); return true;
    case 'pc-open': if (pl) openPlanche(pl); return true;
    case 'pc-print': if (pl) printPlanche(pl); return true;
    case 'pc-rename': if (pl) nameDialog('Renommer la planche', pl.nom, 'Nom de la planche', async (nom) => { pl.nom = nom; await saveNow('planches', pl); renderEtqPanel(); renderPlancheThumbs(); schedulePreview(); }); return true;
    case 'pc-dup': if (pl) { const c = { ...JSON.parse(JSON.stringify(pl)), id: uid(), nom: pl.nom + ' (copie)', createdAt: Date.now(), updatedAt: Date.now() }; await DB.put('planches', c); S.planches.push(c); renderEtqPanel(); renderPlancheThumbs(); toast('Planche dupliquée.'); } return true;
    case 'pc-del':
      if (pl && confirm(`Mettre la planche « ${pl.nom} » à la corbeille ? Les élèves et leurs photos ne sont pas supprimés. Vous pourrez la restaurer pendant 30 jours.`)) {
        await corbeilleMettre({ type: 'Planche d’étiquettes', titre: pl.nom, objets: [{ st: 'planches', o: pl }] }); await DB.del('planches', pl.id); S.planches = S.planches.filter((x) => x !== pl);
        if (S.ui.plancheId === pl.id) S.ui.plancheId = null;
        renderEtqPanel(); renderPlancheThumbs(); schedulePreview(); toast('Planche mise à la corbeille.');
      }
      return true;
  }
  return false;
}
/* Page autonome, prête à imprimer, pour le dossier de stockage */
let fontCSSCache = null;
function fontFaceCSS() {
  if (fontCSSCache !== null) return fontCSSCache;
  const st = $$('style').find((x) => x.textContent.includes('@font-face'));
  return st ? (st.textContent.match(/@font-face\{[^}]*\}/g) || []).join('\n') : '';
}
/* Les polices de la version publiée sont des fichiers à part : pour une page autonome,
   on les recopie dans la page (une seule fois par session). */
async function ensureFontCSS() {
  if (fontCSSCache !== null) return fontCSSCache;
  let css = fontFaceCSS();
  const urls = [...new Set([...css.matchAll(/url\((?!data:)['"]?([^'")]+)['"]?\)/g)].map((m) => m[1]))];
  for (const u of urls) {
    try {
      const b = await (await fetch(u)).blob();
      const data = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(b); });
      css = css.split(u).join(data);
    } catch (e) { /* police non intégrée : la page utilisera une police de l'ordinateur */ }
  }
  fontCSSCache = css;
  return css;
}
function plancheFileHTML(pl) {
  const o = plancheOptions(pl); const { pages, items } = etqBuild(o, plancheEleves(pl));
  return `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(pl.nom)} – étiquettes</title>
<style>${fontFaceCSS()}
@page{size:A4 ${o.orientation === 'paysage' ? 'landscape' : 'portrait'};margin:0}
*{-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{margin:0;background:#ECE6D8;font-family:Andika,Arial,sans-serif;color:#37405A}
.bar{padding:14px 18px;font-size:15px}
.lb-page{background:#fff;box-sizing:border-box;margin:0 auto 18px;box-shadow:0 2px 10px rgba(0,0,0,.18);overflow:hidden}
.lb-grid{display:grid;justify-content:center;align-content:start}
.lb{display:block;overflow:visible}
@media print{body{background:#fff}.bar{display:none}.lb-page{margin:0;box-shadow:none;break-after:page;page-break-after:always}.lb-page:last-child{break-after:auto;page-break-after:auto}}
</style></head><body><div class="bar"><strong>${esc(pl.nom)}</strong> : ${plural(items.length, 'étiquette', 'étiquettes')}. Pour imprimer : Ctrl + P, avec l’échelle « 100 % » ou « Taille réelle ».</div>${pages.join('')}</body></html>`;
}

/* =====================================================================
   Assistant de connexion OneDrive (compte Outlook)
   ===================================================================== */
const OD_LINKS = {
  telecharger: 'https://www.microsoft.com/microsoft-365/onedrive/download',
  enLigne: 'https://onedrive.live.com/',
  offres: 'https://www.microsoft.com/fr-fr/microsoft-365/onedrive/compare-onedrive-plans',
};
const OD_STEPS = [[1, 'Votre compte Outlook'], [2, 'Le dossier de la classe'], [3, 'Vérification'], [4, 'C’est prêt']];
routes.onedrive = function viewOneDrive() {
  if (Graph.available() && !S.ui.odLocal) {
    main.innerHTML = `<header class="page-head"><div><p class="crumb-top"><a href="#reglages">Réglages et sauvegarde</a> › OneDrive</p><h1>Connecter mon espace OneDrive</h1></div></header>
    <p class="lead muted">Connectez-vous avec votre compte Microsoft (Outlook, Hotmail, Live), puis choisissez le dossier de la classe. L’application y enregistre en continu tout votre travail, depuis l’ordinateur comme depuis l’iPad.</p>
    ${graphBlockHTML()}${Disk.supported && !Disk.isGraph() ? '<p class="muted small">Autre méthode, sur ordinateur seulement : <button class="add-link" data-act="od-local">passer par le dossier OneDrive de l’ordinateur</button>.</p>' : ''}`;
    odEspaceLire();
    main.onclick = async (e) => { const b = e.target.closest('[data-act]'); if (!b) return; if (b.dataset.act === 'od-local') { S.ui.odLocal = true; routes.onedrive(); return; } await graphClick(b); };
    main.onchange = main.oninput = null;
    return;
  }
  if (!S.ui.od) S.ui.od = { step: Disk.meta.handle ? 3 : 1, ok1: !!Disk.meta.handle, verif: null, webOk: false };
  renderOD();
  main.onclick = odClick; main.onchange = odChange; main.oninput = null;
};
function odDone() {
  const st = S.ui.od; const h = !!Disk.meta.handle;
  return { 1: st.ok1 || h, 2: h, 3: !!(st.verif && st.verif.ok), 4: false };
}
function renderOD() {
  if (currentRoute()[0] !== 'onedrive') return;
  const st = S.ui.od; const done = odDone();
  main.innerHTML = `
  <header class="page-head"><div><p class="crumb-top"><a href="#reglages">Réglages et sauvegarde</a> › OneDrive</p><h1>Connecter mon espace OneDrive</h1></div></header>
  <p class="lead muted">Votre adresse Outlook est un compte Microsoft ; son espace de stockage en ligne s’appelle OneDrive. En quatre étapes, l’application y enregistrera en continu tout votre travail : cahiers journaux, séquences, ateliers, documentation, élèves, étiquettes.</p>
  ${Disk.supported ? '' : '<p class="warn od-warn">Ce navigateur ne peut pas écrire dans un dossier de l’ordinateur. Ouvrez Ma-classe.html avec Google Chrome ou Microsoft Edge pour faire cette configuration.</p>'}
  <div class="od-layout">
    <ol class="od-steps">${OD_STEPS.map(([n, t]) => `<li><button class="od-step ${st.step === n ? 'active' : ''} ${done[n] ? 'done' : ''}" data-act="od-go" data-n="${n}" ${st.step === n ? 'aria-current="step"' : ''}><span class="od-num">${done[n] && st.step !== n ? I.check : n}</span><span>${t}</span></button></li>`).join('')}</ol>
    <section class="od-body">${odStepHTML(st.step)}</section>
  </div>`;
  if (st.step === 4) odSize();
}
function odNav(prev, next, nextOk, nextLabel = 'Étape suivante') {
  return `<div class="actions od-nav">${prev ? '<button class="btn" data-act="od-prev">Étape précédente</button>' : ''}<span class="spacer"></span>${next ? `<button class="btn primary" data-act="${next}" ${nextOk ? '' : 'disabled'}>${nextLabel}</button>` : ''}</div>`;
}
function odStepHTML(n) {
  const st = S.ui.od; const m = Disk.meta;
  if (n === 1) return `
    <h2>1. Votre compte Outlook sur cet ordinateur</h2>
    <ol class="od-list">
      <li>Repérez l’icône en forme de nuage <strong>OneDrive</strong> dans la barre des tâches, près de l’horloge. OneDrive est déjà installé sur Windows 10 et 11. Si vous ne le trouvez pas, <a href="${OD_LINKS.telecharger}" target="_blank" rel="noopener">téléchargez OneDrive sur le site de Microsoft</a>.</li>
      <li>Cliquez sur le nuage, puis connectez-vous avec votre adresse Outlook (qui se termine par exemple par @outlook.fr, @hotmail.fr ou @live.fr) et son mot de passe.</li>
      <li>Gardez les options proposées. Un dossier <strong>« OneDrive - Personnel »</strong> apparaît ensuite dans l’Explorateur de fichiers.</li>
    </ol>
    <p class="muted small">Sur un Mac, installez OneDrive depuis l’App Store ; son dossier apparaît dans le Finder.</p>
    <div class="od-note">${I.cloud}<p><strong>Espace disponible.</strong> Un compte Outlook gratuit comprend 5 Go sur OneDrive : de quoi stocker plusieurs milliers de fiches PDF ou Word. Seules les vidéos prennent vraiment de la place. Pour plus d’espace, Microsoft propose des abonnements : <a href="${OD_LINKS.offres}" target="_blank" rel="noopener">voir les offres</a>.</p></div>
    <label class="check od-confirm"><input type="checkbox" data-od="ok1" ${st.ok1 ? 'checked' : ''}> OneDrive est connecté à mon compte Outlook sur cet ordinateur</label>
    ${odNav(false, 'od-next', st.ok1 || !!m.handle)}`;
  if (n === 2) return `
    <h2>2. Le dossier de la classe</h2>
    <ol class="od-list">
      <li>Ouvrez l’Explorateur de fichiers et cliquez sur <strong>« OneDrive - Personnel »</strong> dans la colonne de gauche.</li>
      <li>Créez un nouveau dossier nommé <strong>Ma classe</strong>.</li>
      <li>Faites un clic droit sur ce dossier et choisissez <strong>« Toujours conserver sur cet appareil »</strong>. Vos fichiers restent ainsi disponibles, même sans Internet.</li>
      <li>Cliquez sur le bouton ci-dessous. Dans la fenêtre qui s’ouvre, allez dans « OneDrive - Personnel », sélectionnez « Ma classe », puis « Sélectionner le dossier ». Acceptez ensuite la demande du navigateur pour autoriser la modification des fichiers.</li>
    </ol>
    ${m.handle ? `<p class="disk-ok od-chosen">${I.check} Dossier choisi : <strong>${esc(m.nom)}</strong></p>` : ''}
    <div class="actions"><button class="btn ${m.handle ? '' : 'primary'}" data-act="od-choose" ${Disk.supported ? '' : 'disabled'}>${I.folder} ${m.handle ? 'Choisir un autre dossier…' : 'Choisir le dossier « Ma classe »…'}</button></div>
    <p class="muted small" style="margin-top:12px">Vous utilisez déjà l’application sur un autre ordinateur ? Choisissez le même dossier « Ma classe » : l’application proposera de récupérer tout son contenu.</p>
    ${odNav(true, 'od-next', !!m.handle)}`;
  if (n === 3) {
    const v = st.verif;
    const rows = v ? v.res.map((r) => `<li class="od-check ${r.ok === true ? 'ok' : r.ok === false ? 'ko' : 'run'}"><span class="od-ico">${r.ok === true ? I.check : r.ok === false ? I.x : '…'}</span><span>${esc(r.label)}${r.detail ? `<small>${esc(r.detail)}</small>` : ''}</span></li>`).join('') : '';
    const heure = v && v.at ? v.at.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : '';
    return `
    <h2>3. Vérification</h2>
    <p>L’application écrit un fichier test dans le dossier « ${esc(m.nom || 'Ma classe')} », le relit, puis y enregistre tout votre travail.</p>
    <div class="actions" style="margin:14px 0"><button class="btn ${v && v.ok ? '' : 'primary'}" data-act="od-verify" ${v && v.running ? 'disabled' : ''}>${v ? 'Relancer la vérification' : 'Lancer la vérification'}</button></div>
    ${rows ? `<ul class="od-checks">${rows}</ul>` : ''}
    ${v && v.ok === false ? '<p class="warn">La vérification a échoué. Vérifiez que OneDrive est bien lancé et que vous avez accepté l’autorisation du navigateur, ou choisissez de nouveau le dossier à l’étape 2.</p>' : ''}
    ${v && v.ok ? `<div class="od-note">${I.cloud}<div><p><strong>Dernier contrôle, en ligne.</strong> Ouvrez OneDrive dans votre navigateur. Dans « ${esc(m.nom)} », vous devez voir le dossier « Données (ne pas modifier) » et le fichier « verification-connexion.txt », créé à ${esc(heure)}. La mise en ligne prend en général moins d’une minute.</p>
      <p style="margin-top:10px"><a class="btn small" href="${OD_LINKS.enLigne}" target="_blank" rel="noopener">Ouvrir OneDrive en ligne</a></p></div></div>
      <label class="check od-confirm"><input type="checkbox" data-od="webOk" ${st.webOk ? 'checked' : ''}> Je vois bien le dossier en ligne</label>` : ''}
    ${odNav(true, 'od-next', !!(v && v.ok))}`;
  }
  return `
    <h2>4. C’est prêt</h2>
    <p class="disk-ok">${I.check} Tout votre travail est enregistré dans OneDrive, dans le dossier « ${esc(m.nom)} ».</p>
    <div class="od-grid">
      <div class="od-card"><h3>Au quotidien</h3><p>Chaque modification est enregistrée dans les secondes qui suivent. À chaque ouverture de l’application, le navigateur redemande l’accès : cliquez sur « Reconnecter le dossier », en bas à gauche.</p></div>
      <div class="od-card"><h3>Sur un autre ordinateur</h3><p>À l’école ou à la maison, refaites les étapes 1 et 2 avec le même compte Outlook et le même dossier. Choisissez « Prendre le dossier » pour tout récupérer. Les deux ordinateurs se transmettent ensuite leurs modifications.</p></div>
      <div class="od-card"><h3>Place utilisée</h3><p id="od-size">Calcul en cours…</p></div>
    </div>
    <div class="stack" style="margin-top:18px">
      <label class="check"><input type="checkbox" data-diskopt="lisibles" ${m.lisibles !== false ? 'checked' : ''}> Ajouter une copie lisible de chaque cahier journal, séquence, planification et planche d’étiquettes</label>
      <label class="check"><input type="checkbox" data-diskopt="sauvegardes" ${m.sauvegardes ? 'checked' : ''}> Enregistrer aussi les sauvegardes .zip dans OneDrive</label>
    ${autoBackupHTML(m)}
    </div>
    ${odNav(true, 'od-finish', true, 'Terminer')}`;
}
async function odSize() {
  try {
    const files = await DB.all('files');
    let bytes = files.reduce((n, f) => n + ((f.blob && f.blob.size) || 0), 0);
    for (const it of localItems().values()) bytes += JSON.stringify(it).length;
    const mo = bytes / 1048576;
    const el = $('#od-size'); if (!el) return;
    const pct = mo / 5120 * 100;
    el.textContent = `${mo < 1 ? 'Moins de 1 Mo' : `Environ ${mo.toFixed(mo < 10 ? 1 : 0).replace('.', ',')} Mo`}, sur les 5 Go d’un compte gratuit${pct >= 1 ? ` (${Math.round(pct)} %)` : ' (moins de 1 %)'}.`;
  } catch (e) { /* rien */ }
}
async function odVerify() {
  const st = S.ui.od;
  const res = []; st.verif = { running: true, res }; renderOD();
  const step = async (label, fn) => {
    const r = { label, ok: null }; res.push(r); renderOD();
    try { const d = await fn(); r.ok = true; if (d) r.detail = d; } catch (e) { console.error(e); r.ok = false; r.detail = e.message || e.name; }
    renderOD(); return r.ok;
  };
  const stamp = new Date();
  const txt = `Vérification de la connexion de l’application « Ma classe ».\n${stamp.toLocaleString('fr-FR')}\n`;
  let ok = await step('Accès au dossier autorisé', async () => {
    if (!Disk.meta.handle) throw new Error('Aucun dossier choisi : revenez à l’étape 2.');
    if (Disk.state !== 'granted' && !(await Disk.reconnect())) throw new Error('Le navigateur n’a pas donné l’accès.');
  });
  ok = ok && await step('Écriture d’un fichier test', () => Disk.write('verification-connexion.txt', new Blob(['﻿' + txt], { type: 'text/plain' })));
  ok = ok && await step('Relecture du fichier test', async () => {
    const back = (await (await Disk.readFile('verification-connexion.txt')).text()).replace(/^﻿/, '');
    if (back !== txt) throw new Error('Le contenu relu est différent.');
  });
  ok = ok && await step('Enregistrement de tout votre travail', async () => {
    for (let i = 0; i < 100 && Sync.busy; i++) await new Promise((r) => setTimeout(r, 100));
    const r = await dataSync();
    if (!r) throw new Error(Disk.meta.erreur || 'L’enregistrement n’a pas pu se faire.');
    await diskSync();
    const n = [...localItems().keys()].length;
    return `${plural(n, 'élément enregistré', 'éléments enregistrés')} et ${plural(Disk.paths.size, 'fichier copié', 'fichiers copiés')}.`;
  });
  st.verif = { ok, res, at: stamp }; renderOD();
}
async function odClick(e) {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const st = S.ui.od; const done = odDone();
  switch (b.dataset.act) {
    case 'od-go': { const n = +b.dataset.n; if (n <= st.step || (n === 2 && done[1]) || (n === 3 && done[2]) || (n === 4 && done[3])) { st.step = n; renderOD(); } else toast('Terminez d’abord l’étape en cours.'); break; }
    case 'od-prev': st.step = Math.max(1, st.step - 1); renderOD(); break;
    case 'auto-now': { b.disabled = true; const ok = await autoBackup({ force: true }); toast(ok ? 'Sauvegarde automatique enregistrée.' : 'Sauvegarde impossible pour le moment.'); renderOD(); break; }
    case 'od-next': st.step = Math.min(4, st.step + 1); renderOD(); if (st.step === 3 && !st.verif) odVerify(); break;
    case 'od-choose':
      try {
        await Disk.choose(); st.verif = null; st.webOk = false;
        await refreshDiskSection(); updateDiskBadge();
        await dataAfterChoose();
        if (Disk.meta.handle) { st.ok1 = true; st.step = 3; renderOD(); odVerify(); } else renderOD();
      } catch (err) { if (err.name !== 'AbortError') { console.error(err); toast('Ce dossier ne peut pas être utilisé. Choisissez le dossier « Ma classe » dans OneDrive.'); } }
      break;
    case 'od-verify': odVerify(); break;
    case 'od-finish': location.hash = '#reglages'; toast('OneDrive est configuré.'); break;
  }
}
async function odChange(e) {
  const t = e.target; const st = S.ui.od;
  if (t.dataset.od) { st[t.dataset.od] = t.checked; renderOD(); return; }
  if (t.dataset.diskopt) { Disk.meta[t.dataset.diskopt] = t.checked; await Disk.saveMeta(); if (t.dataset.diskopt === 'lisibles') dataSyncSoon(300); }
}

/* =====================================================================
   Périodes des années scolaires et arborescence Année › Période
   ===================================================================== */
/* Débuts de période officiels connus (zone B : Aix-Marseille, Nice, Lille, Nantes…) */
const PERIODES_CONNUES = { 2026: ['2026-09-01', '2026-11-02', '2027-01-04', '2027-03-08', '2027-05-03'] };
const nextMonday = (iso) => { let d = iso; for (let i = 0; i < 7 && parseISO(d).getDay() !== 1; i++) d = addDays(d, 1); return d; };
function defaultPeriodStarts(an, n) {
  const y = +String(an.debut).slice(0, 4);
  if (n === 5) {
    /* chaque période commence au premier jour de classe après les vacances de la zone */
    const v = vacancesOf(an); const k = ['toussaint', 'noel', 'hiver', 'printemps'].map((x) => v.find((w) => w.k === x));
    if (k.every(Boolean)) { const st = k.map((w) => { let d = addDays(w.fin, 1); for (let i = 0; i < 10 && !(isSchoolDay(d) && !ferieOf(d)); i++) d = addDays(d, 1); return d; }); if (an.debut < st[0]) return [an.debut, ...st]; }
  }
  if (n === 5 && PERIODES_CONNUES[y] && an.debut < PERIODES_CONNUES[y][1]) return [an.debut, ...PERIODES_CONNUES[y].slice(1)];
  if (n === 5) return [an.debut, nextMonday(`${y}-11-02`), nextMonday(`${y + 1}-01-03`), nextMonday(`${y + 1}-03-01`), nextMonday(`${y + 1}-04-27`)];
  const total = Math.max(1, Math.round((parseISO(an.fin) - parseISO(an.debut)) / 864e5));
  return Array.from({ length: n }, (_, i) => addDays(an.debut, Math.round((total * i) / n)));
}
function periodesOf(an) {
  const names = S.settings.periodes || [];
  const starts = defaultPeriodStarts(an, names.length);
  const saved = an.periodes || {};
  const list = names.map((nom, i) => ({ nom, debut: saved[nom] && isISO(saved[nom].debut) ? saved[nom].debut : starts[i] }));
  list.forEach((p, i) => { p.fin = i < list.length - 1 ? addDays(list[i + 1].debut, -1) : an.fin; });
  return list;
}
function periodeOf(iso) {
  const an = anneeOf(iso); if (!an) return null;
  const list = periodesOf(an); let found = list[0] || null;
  for (const p of list) if (p.debut <= iso) found = p;
  return found ? found.nom : null;
}
const fmtCourt = (iso) => premier(parseISO(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }));
function periodesRowHTML(a) {
  return `<tr class="an-per" data-anid="${a.id}"><td colspan="4"><div class="an-per-list"><span class="muted small">Débuts des périodes :</span>${periodesOf(a).map((p) => `<label class="an-per-item"><span>${esc(p.nom)}</span><input type="date" data-anp="${esc(p.nom)}" value="${esc(p.debut)}" aria-label="Début de la période ${esc(p.nom)} (${esc(a.nom)})"><small class="muted">jusqu’au ${esc(fmtCourt(p.fin))}</small></label>`).join('')}</div></td></tr>`;
}

/* Arborescence repliable. entries : { y: id d'année ou '', p: nom de période ou '', id, sort, html, group?, groupHTML? } */
function treeHTML(kind, entries, { activeId = null, openAll = false } = {}) {
  const yOrder = [...anneesTriees().map((a) => a.id), ''];
  const pOrder = [...(S.settings.periodes || []), ''];
  const curY = (anneeOf(todayISO()) || {}).id || '';
  const curP = periodeOf(todayISO()) || '';
  const act = activeId && entries.find((e) => e.id === activeId);
  const st = (S.ui.tree = S.ui.tree || {});
  const isOpen = (key, def) => (openAll ? true : key in st ? st[key] : def);
  let out = '';
  for (const y of yOrder) {
    const ey = entries.filter((e) => e.y === y); if (!ey.length) continue;
    const an = S.settings.annees.find((a) => a.id === y);
    const yKey = `${kind}|${y}`;
    const yOpen = isOpen(yKey, (act && act.y === y) || y === curY || (!curY && y === yOrder[yOrder.length - 2]));
    const pers = an ? periodesOf(an) : [];
    let inner = '';
    for (const p of pOrder) {
      const ep = ey.filter((e) => e.p === p).sort((a, b) => a.sort.localeCompare(b.sort, 'fr'));
      if (!ep.length) continue;
      const pd = pers.find((x) => x.nom === p);
      const pKey = `${yKey}|${p}`;
      const pOpen = isOpen(pKey, (act && act.y === y && act.p === p) || (y === curY && p === curP));
      let items = ''; let g = null;
      for (const e of ep) { if (e.group !== undefined && e.group !== g) { g = e.group; items += e.groupHTML || ''; } items += e.html; }
      inner += `<details class="tr-p" data-tk="${esc(pKey)}" ${pOpen ? 'open' : ''}><summary><span class="tr-t">${p ? esc(p) : 'Sans période'}</span>${pd ? `<small class="tr-d">${esc(fmtCourt(pd.debut))} – ${esc(fmtCourt(pd.fin))}</small>` : ''}<span class="tr-n">${ep.length}</span></summary><div class="tr-items">${items}</div></details>`;
    }
    out += `<details class="tr-y" data-tk="${esc(yKey)}" ${yOpen ? 'open' : ''}><summary><span class="tr-t">${an ? esc(an.nom) : 'Hors année scolaire'}</span><span class="tr-n">${new Set(ey.map((e) => e.id)).size}</span></summary><div class="tr-in">${inner}</div></details>`;
  }
  return out;
}
function watchTree(box) {
  if (box.dataset.tw) return;
  box.dataset.tw = '1';
  box.addEventListener('click', (e) => {
    const sm = e.target.closest('summary'); const d = sm && sm.parentElement;
    if (!d || !d.dataset.tk || !box.contains(d)) return;
    setTimeout(() => { (S.ui.tree = S.ui.tree || {})[d.dataset.tk] = d.open; }, 0);
  });
}
const datedEntry = (iso) => { const an = anneeOf(iso); return { y: an ? an.id : '', p: an ? periodeOf(iso) || '' : '' }; };

/* =====================================================================
   Programmation annuelle : grille rubriques × périodes
   Structure officielle : programme de l'école maternelle, version consolidée
   (BO n° 41 du 31 octobre 2024 et BO n° 19 du 7 mai 2026), programme EVAR
   (BO n° 6 du 6 février 2025). Domaine › sous-domaine › rubrique.
   ===================================================================== */
const R = (key, titre, groupe) => ({ key, titre, groupe: groupe || '' });
const PG_G_PHONO = 'Acquérir les habiletés phonologiques et le principe alphabétique';
const PG_G_ECRITS = 'Écouter et comprendre différentes formes d’écrits';
const PG_G_PRODUIRE = 'Produire de premiers écrits';
const PROGRAMME = [
  { key: 'langage', court: 'Langage oral et écrit', titre: 'Le développement et la structuration du langage oral et écrit', sous: [
    { key: 'oral', titre: 'Acquérir le langage oral', rubs: [R('vocabulaire', 'Enrichir son vocabulaire'), R('syntaxe', 'Développer sa syntaxe'), R('articuler', 'Articuler distinctement'), R('discours', 'Produire des discours variés')] },
    { key: 'lire', titre: 'Passer de l’oral à l’écrit : se préparer à apprendre à lire', rubs: [R('phono', PG_G_PHONO), R('diversite', 'S’éveiller à la diversité linguistique'), R('ecrits', PG_G_ECRITS)] },
    { key: 'ecrire', titre: 'Passer de l’oral à l’écrit : se préparer à apprendre à écrire', rubs: [R('geste', 'Apprendre le geste d’écriture'), R('premiers', PG_G_PRODUIRE)] },
  ] },
  { key: 'physique', court: 'Activités physiques', titre: 'Agir, s’exprimer, comprendre à travers les activités physiques', sous: [
    { key: 'deplacer', titre: 'Se déplacer', rubs: [] },
    { key: 'equilibres', titre: 'Construire des équilibres', rubs: [] },
    { key: 'exprimer', titre: 'S’exprimer avec son corps', rubs: [] },
    { key: 'cooperer', titre: 'Coopérer et s’opposer', rubs: [] },
  ] },
  { key: 'arts', court: 'Activités artistiques', titre: 'Agir, s’exprimer, comprendre à travers les activités artistiques', sous: [
    { key: 'visuels', titre: 'Arts visuels', rubs: [R('dessiner', 'Dessiner'), R('graphisme', 'S’exercer au graphisme artistique'), R('compositions', 'Réaliser des compositions planes ou en volume'), R('images', 'Observer, comprendre et transformer des images')] },
    { key: 'sonores', titre: 'Les univers sonores', rubs: [R('voix', 'Jouer avec sa voix et acquérir un répertoire de comptines et de chansons'), R('instruments', 'Explorer des instruments, utiliser les sonorités du corps'), R('ecoute', 'Affiner son écoute')] },
    { key: 'spectacle', titre: 'Le spectacle vivant', rubs: [R('pratiquer', 'Pratiquer'), R('spectateur', 'Fréquenter et devenir spectateur et spectatrice')] },
  ] },
  { key: 'maths', court: 'Premiers outils mathématiques', titre: 'L’acquisition des premiers outils mathématiques', sous: [
    { key: 'nombres', titre: 'Découvrir les nombres', rubs: [R('quantite', 'Exprimer une quantité par un nombre'), R('rang', 'Exprimer un rang ou une position par un nombre')] },
    { key: 'problemes', titre: 'Utiliser les nombres pour résoudre des problèmes', rubs: [] },
    { key: 'formes', titre: 'Explorer les solides et les formes planes', rubs: [] },
    { key: 'grandeurs', titre: 'Explorer des grandeurs : la longueur, la masse', rubs: [R('longueur', 'La longueur'), R('masse', 'La masse')] },
    { key: 'motifs', titre: 'Se familiariser avec les motifs organisés', rubs: [] },
  ] },
  { key: 'reperes', court: 'Se repérer dans le temps et l’espace', titre: 'Se repérer dans le temps et l’espace', sous: [
    { key: 'temps', titre: 'Se repérer dans le temps', rubs: [R('chronologie', 'S’approprier la notion de chronologie'), R('duree', 'Construire la notion de durée')] },
    { key: 'espace', titre: 'Se repérer dans l’espace', rubs: [R('experience', 'Faire l’expérience de l’espace'), R('representer', 'Représenter l’espace'), R('environnement', 'Découvrir l’environnement proche')] },
  ] },
  { key: 'monde', court: 'Monde du vivant, de la matière et des objets', titre: 'Découvrir le monde du vivant, de la matière et des objets', sous: [
    { key: 'vivant', titre: 'Découvrir le monde du vivant', rubs: [R('animaux', 'Découvrir les animaux et les végétaux'), R('corps', 'Découvrir le corps humain et la santé')] },
    { key: 'matiere', titre: 'Découvrir le monde de la matière et des objets', rubs: [R('objets', 'Découvrir les objets et les matériaux'), R('etats', 'Découvrir les états de la matière et les mélanges')] },
  ] },
  { key: 'evar', court: 'Vie affective et relationnelle (EVAR)', titre: 'Éducation à la vie affective et relationnelle (EVAR)', sous: [
    { key: 'corps', titre: 'Se connaître, vivre et grandir avec son corps', rubs: [] },
    { key: 'relations', titre: 'Rencontrer les autres et construire des relations, s’y épanouir', rubs: [] },
    { key: 'societe', titre: 'Trouver sa place dans la société, y être libre et responsable', rubs: [] },
  ] },
];
const PG_AUTRES = { key: 'autres', court: '', titre: 'Projets, sorties et temps forts', sous: [], horsProgramme: true };
const PG_REFS = 'Références : programme d’enseignement de l’école maternelle (BO n° 41 du 31 octobre 2024 et BO n° 19 du 7 mai 2026) ; programme d’éducation à la vie affective et relationnelle (BO n° 6 du 6 février 2025).';
const pgDomains = () => [...PROGRAMME, PG_AUTRES];
/* Exports : la couleur est portée par le domaine ; les niveaux sont des nuances discrètes de cette couleur */
const DOM_COLORS = { langage: '#F2B8C6', physique: '#F7CFA0', arts: '#D9C2EE', maths: '#B8D8F2', reperes: '#F1DE9A', monde: '#BFE3C4', evar: '#B5E0DC', autres: '#DDD8CF' };
const domCol = (k) => DOM_COLORS[k] || '#DDD8CF';
const domInk = (k) => mixHex(domCol(k), '#1E2433', 0.68);
/* sous-domaine n° j : liseré d'une nuance différente */
const sousEdge = (k, j) => mixHex(domCol(k), '#1E2433', [0.1, 0.32, 0.5, 0.2, 0.42][j % 5]);
/* niveau n° i (PS, MS, GS…) : de plus en plus soutenu ; fort = en-tête */
const lvTint = (k, i, fort) => mixHex(domCol(k), '#FFFFFF', fort ? 0.62 - i * 0.14 : 0.86 - i * 0.1);
const pgDomHead = (d) => `<div class="pg-dom" style="background:${domCol(d.key)};color:${domInk(d.key)}">${esc(d.titre)}${d.horsProgramme ? ' (hors programme)' : ''}</div>`;
function pgDomMatches(d, label) {
  if (!label || d.horsProgramme) return false;
  const i = PROGRAMME.indexOf(d); const n = norm(label).trim();
  return [d.court, d.titre, S.settings.domaines[i]].some((x) => x && norm(x).trim() === n);
}
function pgDomLabel(d) { if (d.horsProgramme) return ''; return S.settings.domaines.find((x) => pgDomMatches(d, x)) || d.court; }
/* Arbre d'un domaine : nœuds { key, titre, header, rows[] } ; une ligne = { id, titre, caption, groupe, officiel } */
function pgTree(pr, d) {
  const custom = (pr.lignes || []).filter((l) => l.domaine === d.key);
  const cRow = (l) => ({ id: l.id, titre: l.titre, caption: '', groupe: '', officiel: false });
  const nodes = d.sous.map((s) => {
    const base = `${d.key}.${s.key}`;
    const extra = custom.filter((l) => l.sous === s.key).map(cRow);
    if (s.rubs.length === 0 && !extra.length) return { key: base, titre: s.titre, header: false, rows: [{ id: base, titre: s.titre, caption: '', groupe: '', officiel: true }] };
    if (s.rubs.length === 1 && !extra.length) return { key: base, titre: s.titre, header: false, rows: [{ id: `${base}.${s.rubs[0].key}`, titre: s.titre, caption: s.rubs[0].titre, groupe: '', officiel: true }] };
    const rows = s.rubs.length ? s.rubs.map((r) => ({ id: `${base}.${r.key}`, titre: r.titre, caption: '', groupe: r.groupe, officiel: true })) : [{ id: base, titre: 'Ensemble du sous-domaine', caption: '', groupe: '', officiel: true }];
    return { key: base, titre: s.titre, header: true, rows: [...rows, ...extra] };
  });
  const loose = custom.filter((l) => !l.sous || !d.sous.some((s) => s.key === l.sous)).map(cRow);
  if (loose.length) nodes.push({ key: `${d.key}._`, titre: d.horsProgramme ? '' : 'Lignes ajoutées', header: !d.horsProgramme, rows: loose });
  return nodes;
}
const pgRows = (pr, d) => pgTree(pr, d).flatMap((n) => n.rows.map((r) => ({ ...r, sous: n.titre })));
const pgOf = (anneeId) => S.programmations.find((p) => p.anneeId === anneeId);
const pgKey = (rowId, per) => rowId + '|' + per;
function pgCell(pr, rowId, per) { const k = pgKey(rowId, per); if (!pr.cells[k]) pr.cells[k] = { niv: {}, seqs: [] }; const c = pr.cells[k]; c.niv = c.niv || {}; c.seqs = c.seqs || []; return c; }
const pgCellFilled = (c) => !!c && (Object.values(c.niv || {}).some((v) => String(v || '').trim()) || (c.seqs || []).some((id) => S.sequences.some((q) => q.id === id)));
const pgRowTitle = (pr, rowId) => { for (const d of pgDomains()) { const r = pgRows(pr, d).find((x) => x.id === rowId); if (r) return { d, r }; } return null; };
const pgRowLabel = (r) => (r.titre === r.sous || !r.sous ? r.titre : `${r.sous} › ${r.titre}`);
function newProgrammation(anneeId) { return { id: uid(), anneeId, cells: {}, lignes: [], createdAt: Date.now(), updatedAt: Date.now() }; }
/* Ancienne grille (un niveau de moins) : le contenu d'un sous-domaine passe dans sa première rubrique */
const PG_ALIAS = {
  'langage.lire.sons': 'langage.lire.phono', 'langage.lire.syllabes': 'langage.lire.phono', 'langage.lire.nomlettres': 'langage.lire.phono', 'langage.lire.sonlettres': 'langage.lire.phono',
  'langage.lire.supports': 'langage.lire.ecrits', 'langage.lire.textes': 'langage.lire.ecrits', 'langage.lire.parcours': 'langage.lire.ecrits',
  'langage.ecrire.oralecrit': 'langage.ecrire.premiers', 'langage.ecrire.produire': 'langage.ecrire.premiers',
  'physique.deplacer.r': 'physique.deplacer', 'physique.equilibres.r': 'physique.equilibres', 'physique.exprimer.r': 'physique.exprimer', 'physique.cooperer.r': 'physique.cooperer',
};
function pgMerge(pr, from, to) {
  let changed = false;
  for (const k of Object.keys(pr.cells || {})) {
    if (!k.startsWith(from + '|')) continue;
    const per = k.slice(from.length + 1); const src = pr.cells[k];
    if (pgCellFilled(src)) {
      const t = pgCell(pr, to, per);
      for (const [lv, v] of Object.entries(src.niv || {})) if (String(v || '').trim()) t.niv[lv] = [t.niv[lv], v].filter((x) => String(x || '').trim()).join('\n');
      for (const id of src.seqs || []) if (!t.seqs.includes(id)) t.seqs.push(id);
    }
    delete pr.cells[k]; changed = true;
  }
  return changed;
}
function pgMigrate(pr) {
  let changed = false;
  for (const [from, to] of Object.entries(PG_ALIAS)) if (pgMerge(pr, from, to)) changed = true;
  for (const d of PROGRAMME) for (const s of d.sous) {
    if (!s.rubs.length) continue;
    const old = `${d.key}.${s.key}`; const target = `${old}.${s.rubs[0].key}`;
    for (const k of Object.keys(pr.cells || {})) {
      if (!k.startsWith(old + '|')) continue;
      const per = k.slice(old.length + 1); const src = pr.cells[k];
      if (pgCellFilled(src)) {
        const t = pgCell(pr, target, per);
        for (const [lv, v] of Object.entries(src.niv || {})) if (String(v || '').trim()) t.niv[lv] = [t.niv[lv], v].filter((x) => String(x || '').trim()).join('\n');
        for (const id of src.seqs || []) if (!t.seqs.includes(id)) t.seqs.push(id);
      }
      delete pr.cells[k]; changed = true;
    }
  }
  return changed;
}

routes.programmation = function viewProgrammation(id) {
  const an = (id && S.settings.annees.find((a) => a.id === id)) || anneeCourante();
  S.ui.pgAn = an ? an.id : null;
  if (S.ui.pgPer === undefined) S.ui.pgPer = '';
  const pr = an && pgOf(an.id);
  if (pr && pgMigrate(pr)) saveSoon('programmations', pr);
  S.ctx.programmation = pr || null;
  main.innerHTML = `
  <header class="page-head">
    <h1>Programmation annuelle</h1>
    <div class="actions">
      <label class="inline pg-an">Année scolaire <select id="pg-an">${anneesTriees().map((a) => `<option value="${a.id}" ${an && a.id === an.id ? 'selected' : ''}>${esc(a.nom)}</option>`).join('')}</select></label>
      ${pr ? `<button class="btn" data-act="pg-export">Exporter en Word ou PDF</button>` : ''}
    </div>
  </header>
  <p class="lead muted">Les lignes suivent le programme officiel : domaine, sous-domaine, puis rubrique. Une colonne par période. Chaque case se remplit pour la PS, la MS et la GS, et peut recevoir vos séquences.</p>
  <section id="pg-editor"></section>`;
  if (!an) { $('#pg-editor').innerHTML = '<div class="empty"><p>Définissez d’abord une année scolaire dans « Réglages et sauvegarde ».</p><a class="btn primary" href="#reglages">Ouvrir les réglages</a></div>'; return; }
  if (pr) renderPgEditor(pr); else renderPgEmpty(an);
  main.onchange = (e) => { if (e.target.id === 'pg-an') location.hash = '#programmation/' + e.target.value; };
};
function renderPgEmpty(an) {
  const others = S.programmations.filter((p) => p.anneeId !== an.id).map((p) => ({ p, a: S.settings.annees.find((y) => y.id === p.anneeId) })).filter((x) => x.a).sort((x, y) => y.a.debut.localeCompare(x.a.debut));
  $('#pg-editor').innerHTML = `<div class="empty pg-empty">
    <p>Pas encore de programmation pour ${esc(an.nom)}.</p>
    <div class="actions"><button class="btn primary" data-act="pg-create">Commencer la programmation ${esc(an.nom)}</button></div>
    ${others.length ? `<div class="pg-copy"><p class="muted">Ou partir d’une autre année : les textes sont recopiés ; les séquences, propres à chaque année, ne le sont pas.</p>
      <div class="actions"><select id="pg-src" aria-label="Programmation à recopier">${others.map((x) => `<option value="${x.p.id}">${esc(x.a.nom)}</option>`).join('')}</select><button class="btn" data-act="pg-copy">Recopier cette programmation</button></div></div>` : ''}
  </div>`;
  main.onclick = async (e) => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    let pr;
    if (b.dataset.act === 'pg-create') pr = newProgrammation(an.id);
    else if (b.dataset.act === 'pg-copy') {
      const src = S.programmations.find((p) => p.id === $('#pg-src').value); if (!src) return;
      pgMigrate(src);
      pr = newProgrammation(an.id);
      pr.lignes = (src.lignes || []).map((l) => ({ ...l }));
      for (const [k, c] of Object.entries(src.cells || {})) pr.cells[k] = { niv: { ...(c.niv || {}) }, seqs: [] };
    } else return;
    await DB.put('programmations', pr); S.programmations.push(pr);
    routes.programmation(an.id);
    if (b.dataset.act === 'pg-copy') toast('Programmation recopiée. Rattachez maintenant les séquences de cette année.');
  };
}
function pgSuggestions(pr, d, per) {
  if (d.horsProgramme) return [];
  const attached = new Set(); for (const r of pgRows(pr, d)) for (const id of (pr.cells[pgKey(r.id, per)] || {}).seqs || []) attached.add(id);
  return S.sequences.filter((q) => !attached.has(q.id) && pgDomMatches(d, q.domaine) && (q.periodes || []).includes(per) && (q.annees || []).includes(pr.anneeId));
}
function pgCellHTML(pr, d, row, per, nSug) {
  const c = pr.cells[pgKey(row.id, per)] || { niv: {}, seqs: [] };
  const seqs = (c.seqs || []).map((id) => S.sequences.find((q) => q.id === id)).filter(Boolean);
  return `<td class="pg-cell" data-per="${esc(per)}">
    ${activeLevels().map((l) => `<div class="pg-lv" style="--c:${esc(l.couleur)}"><span class="gm sm" style="--c:${esc(l.couleur)}" title="${esc(l.nom)}">${esc(l.code)}</span><textarea data-lv="${l.code}" rows="1" placeholder="Objectifs, notions, supports…" aria-label="${esc(row.titre)}, ${esc(per)}, ${esc(l.nom)}">${esc((c.niv || {})[l.code] || '')}</textarea></div>`).join('')}
    <div class="pg-seqs">${seqs.map((q) => `<span class="chip pg-chip" title="${esc([q.domaine, (q.niveaux || []).length ? sortCodes(q.niveaux).join(', ') : ''].filter(Boolean).join(' – '))}"><button class="chip-open" data-act="pg-seq-open" data-sid="${q.id}">${esc(q.titre)}</button><button class="chip-x" data-act="pg-seq-rm" data-sid="${q.id}" aria-label="Détacher ${esc(q.titre)}">${I.x}</button></span>`).join('')}
      <button class="add-link" data-act="pg-seq">+ séquence${nSug ? ` <span class="pg-sug" title="Séquences du même domaine et de la même période, pas encore rattachées">${nSug} suggérée${nSug > 1 ? 's' : ''}</span>` : ''}</button></div>
  </td>`;
}
function pgRowHeadHTML(r, showGroup) {
  if (!r.officiel) return `<th class="pg-rh pg-rh-u" scope="row"><div class="pg-rh-c"><textarea data-rowtitle rows="1" aria-label="Intitulé de la ligne">${esc(r.titre)}</textarea><button class="icon-btn" data-act="pg-row-del" title="Supprimer cette ligne" aria-label="Supprimer la ligne ${esc(r.titre)}">${I.trash}</button></div></th>`;
  return `<th class="pg-rh ${r.groupe ? 'pg-rh-g' : ''}" scope="row">${showGroup ? `<small class="pg-grp">${esc(r.groupe)}</small>` : ''}<span>${esc(r.titre)}</span>${r.caption ? `<small class="pg-cap">${esc(r.caption)}</small>` : ''}</th>`;
}
function renderPgEditor(pr) {
  const ed = $('#pg-editor'); if (!ed) return;
  const an = S.settings.annees.find((a) => a.id === pr.anneeId);
  const pers = periodesOf(an);
  const shown = S.ui.pgPer && pers.some((p) => p.nom === S.ui.pgPer) ? pers.filter((p) => p.nom === S.ui.pgPer) : pers;
  const fold = (S.ui.pgFold = S.ui.pgFold || {});
  const doms = pgDomains().filter((d) => !d.horsProgramme || (pr.lignes || []).some((l) => l.domaine === d.key));
  const cols = shown.length + 1;
  let filled = 0, total = 0;
  for (const d of pgDomains()) for (const r of pgRows(pr, d)) for (const p of pers) { total++; if (pgCellFilled(pr.cells[pgKey(r.id, p.nom)])) filled++; }
  const nFill = (rows) => rows.reduce((n, r) => n + pers.filter((p) => pgCellFilled(pr.cells[pgKey(r.id, p.nom)])).length, 0);
  const fillTxt = (n) => (n ? `${n} case${n > 1 ? 's' : ''} remplie${n > 1 ? 's' : ''}` : '');
  const body = doms.map((d) => {
    const tree = pgTree(pr, d);
    const sug = Object.fromEntries(shown.map((p) => [p.nom, pgSuggestions(pr, d, p.nom).length]));
    let html = `<tr class="pg-dom" data-dom="${d.key}"><th colspan="${cols}"><div class="pg-dom-in">
        <button class="pg-fold" data-act="pg-fold" data-fk="${d.key}" aria-expanded="${!fold[d.key]}"><span class="pg-chev" aria-hidden="true"></span><span>${esc(d.titre)}</span></button>
        ${d.horsProgramme ? '<span class="tag">hors programme</span>' : ''}<small class="muted">${fillTxt(nFill(tree.flatMap((n) => n.rows)))}</small>
        <button class="add-link" data-act="pg-row-add" data-dom="${d.key}">+ ligne</button></div></th></tr>`;
    if (fold[d.key]) return html;
    for (const n of tree) {
      const sk = n.key.split('.')[1];
      if (n.header) {
        html += `<tr class="pg-sub"><th colspan="${cols}"><div class="pg-dom-in"><button class="pg-fold" data-act="pg-fold" data-fk="${esc(n.key)}" aria-expanded="${!fold[n.key]}"><span class="pg-chev" aria-hidden="true"></span><span>${esc(n.titre)}</span></button><small class="muted">${fillTxt(nFill(n.rows))}</small>${sk !== '_' ? `<button class="add-link" data-act="pg-row-add" data-dom="${d.key}" data-sous="${esc(sk)}">+ ligne</button>` : ''}</div></th></tr>`;
        if (fold[n.key]) continue;
      }
      let prevG = '';
      for (const r of n.rows) {
        const showG = r.groupe && r.groupe !== prevG; prevG = r.groupe;
        html += `<tr data-row="${esc(r.id)}" data-dom="${d.key}" class="${n.header ? 'pg-in' : ''}">${pgRowHeadHTML(r, showG)}${shown.map((p) => pgCellHTML(pr, d, r, p.nom, sug[p.nom])).join('')}</tr>`;
      }
    }
    return html;
  }).join('');
  ed.innerHTML = `
  <div class="pg-bar">
    <div class="chip-row" role="group" aria-label="Périodes affichées">
      <button class="toggle" data-act="pg-per" data-v="" aria-pressed="${shown.length > 1}">Toute l’année</button>
      ${pers.map((p) => `<button class="toggle" data-act="pg-per" data-v="${esc(p.nom)}" aria-pressed="${shown.length === 1 && shown[0].nom === p.nom}">${esc(p.nom)}</button>`).join('')}
    </div>
    <span class="muted small">${filled} case${filled > 1 ? 's' : ''} remplie${filled > 1 ? 's' : ''} sur ${total}</span>
    <span class="spacer"></span>
    <button class="add-link" data-act="pg-fold-all">${Object.values(fold).some(Boolean) ? 'Tout déplier' : 'Replier les domaines'}</button>
  </div>
  <div class="cj-wrap pg-wrap"><table class="pg ${shown.length === 1 ? 'pg-one' : ''}">
    <colgroup><col class="pg-c-row">${shown.map(() => '<col>').join('')}</colgroup>
    <thead><tr><th class="pg-corner"><div class="th-plain">Sous-domaine et rubrique</div></th>${shown.map((p) => `<th><div class="pg-ph"><strong>${esc(p.nom)}</strong><small>${esc(fmtCourt(p.debut))} – ${esc(fmtCourt(p.fin))}</small></div></th>`).join('')}</tr></thead>
    <tbody>${body}</tbody>
  </table></div>
  <p class="pg-foot"><button class="btn small" data-act="pg-row-add" data-dom="autres">${I.plus} Ajouter une ligne hors programme (projet, sortie, temps fort…)</button></p>
  <p class="muted small pg-ref">${esc(PG_REFS)}</p>
  <p class="save-line" id="save-status" aria-live="polite"></p>`;
  autogrowAll(ed);
  ed.oninput = (e) => {
    const t = e.target; const tr = t.closest('tr[data-row]'); if (!tr) return;
    if (t.dataset.lv) { const c = pgCell(pr, tr.dataset.row, t.closest('td').dataset.per); c.niv[t.dataset.lv] = t.value; autogrow(t); saveSoon('programmations', pr); }
    else if (t.hasAttribute('data-rowtitle')) { const l = (pr.lignes || []).find((x) => x.id === tr.dataset.row); if (l) { l.titre = t.value; autogrow(t); saveSoon('programmations', pr); } }
  };
  ed.onclick = async (e) => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const tr = b.closest('tr[data-row]'); const td = b.closest('td.pg-cell');
    const d = pgDomains().find((x) => x.key === (b.dataset.dom || (tr && tr.dataset.dom)));
    switch (b.dataset.act) {
      case 'pg-per': S.ui.pgPer = b.dataset.v; renderPgEditor(pr); break;
      case 'pg-fold': fold[b.dataset.fk] = !fold[b.dataset.fk]; renderPgEditor(pr); break;
      case 'pg-fold-all': { const any = Object.values(fold).some(Boolean); if (any) for (const k of Object.keys(fold)) fold[k] = false; else for (const x of pgDomains()) fold[x.key] = true; renderPgEditor(pr); break; }
      case 'pg-row-add': {
        const l = { id: 'c-' + uid(), domaine: b.dataset.dom, sous: b.dataset.sous || '', titre: b.dataset.dom === 'autres' ? 'Projet ou temps fort' : 'Nouvelle ligne' };
        pr.lignes = [...(pr.lignes || []), l]; fold[l.domaine] = false; if (l.sous) fold[`${l.domaine}.${l.sous}`] = false;
        saveSoon('programmations', pr); renderPgEditor(pr);
        const ta = $(`tr[data-row="${l.id}"] textarea[data-rowtitle]`, ed); if (ta) { ta.focus(); ta.select(); }
        break;
      }
      case 'pg-row-del': {
        const l = (pr.lignes || []).find((x) => x.id === tr.dataset.row); if (!l) return;
        const used = Object.keys(pr.cells).some((k) => k.startsWith(l.id + '|') && pgCellFilled(pr.cells[k]));
        if (used && !confirm(`Supprimer la ligne « ${l.titre} » et son contenu ?`)) return;
        pr.lignes = pr.lignes.filter((x) => x !== l); for (const k of Object.keys(pr.cells)) if (k.startsWith(l.id + '|')) delete pr.cells[k];
        saveSoon('programmations', pr); renderPgEditor(pr); break;
      }
      case 'pg-seq': pgSeqPicker(pr, d, tr.dataset.row, td.dataset.per); break;
      case 'pg-seq-open': await flushSaves(); location.hash = '#sequences/' + b.dataset.sid; break;
      case 'pg-seq-rm': { const c = pgCell(pr, tr.dataset.row, td.dataset.per); c.seqs = c.seqs.filter((x) => x !== b.dataset.sid); saveSoon('programmations', pr); renderPgEditor(pr); break; }
      case 'pg-export': pgExportDialog(pr); break;
    }
  };
  main.onclick = (e) => { const b = e.target.closest('[data-act="pg-export"]'); if (b) pgExportDialog(pr); };
}
/* Rattacher une séquence : met aussi à jour son domaine, sa période et son année */
async function pgAttach(pr, d, rowId, per, q) {
  const c = pgCell(pr, rowId, per);
  if (!c.seqs.includes(q.id)) c.seqs.push(q.id);
  const changes = [];
  if (!(q.periodes || []).includes(per)) { q.periodes = [...(q.periodes || []), per]; changes.push(`période ${per}`); }
  if (!(q.annees || []).includes(pr.anneeId)) { q.annees = [...(q.annees || []), pr.anneeId]; const an = S.settings.annees.find((a) => a.id === pr.anneeId); changes.push(`année ${an ? an.nom : ''}`); }
  if (!q.domaine && !d.horsProgramme) { q.domaine = pgDomLabel(d); changes.push('domaine'); }
  if (changes.length) await saveNow('sequences', q);
  await saveNow('programmations', pr);
  return changes;
}
function pgSeqPicker(pr, d, rowId, per) {
  const an = S.settings.annees.find((a) => a.id === pr.anneeId);
  const pd = periodesOf(an).find((p) => p.nom === per);
  const row = pgRowTitle(pr, rowId);
  const lv = activeLevels();
  const st = { q: '', creer: false, niv: lv.map((l) => l.code) };
  const cellSeqs = () => pgCell(pr, rowId, per).seqs;
  dlg2.className = 'pick'; dlg2.style.width = '';
  const item = (q) => `<button class="pk-item pg-pk" data-pick="${q.id}"><span><strong>${esc(q.titre)}</strong><small>${(q.niveaux || []).length ? sortCodes(q.niveaux).map((c) => gm(c, 'sm')).join('') : ''} ${esc([q.domaine, (q.periodes || []).join(', '), S.settings.annees.filter((y) => (q.annees || []).includes(y.id)).map((y) => y.nom).join(', ')].filter(Boolean).join(' · '))}</small></span></button>`;
  const render = () => {
    const words = norm(st.q).split(/\s+/).filter(Boolean);
    const ok = (q) => !cellSeqs().includes(q.id) && (!words.length || words.every((w) => seqSearchText(q).includes(w)));
    const sug = pgSuggestions(pr, d, per).filter(ok);
    const sugIds = new Set(sug.map((q) => q.id));
    const rest = S.sequences.filter((q) => ok(q) && !sugIds.has(q.id)).sort((a, b) => a.titre.localeCompare(b.titre, 'fr'));
    const exact = S.sequences.some((q) => norm(q.titre).trim() === norm(st.q).trim());
    $('#pgp-list').innerHTML = (sug.length ? `<p class="pk-sec">Suggérées : même domaine, même période</p>${sug.map(item).join('')}` : '')
      + (rest.length ? `<p class="pk-sec">${sug.length ? 'Autres séquences' : 'Séquences'}</p>${rest.map(item).join('')}` : '')
      + (!sug.length && !rest.length ? `<p class="muted" style="padding:10px 6px">${S.sequences.length ? 'Aucune séquence ne correspond.' : 'Aucune séquence pour l’instant.'}</p>` : '')
      + (st.q.trim() && !exact ? `<button class="pk-item pk-create" data-act="pgp-create-q"><span class="pk-th">${I.plus}</span><span><strong>Créer la séquence « ${esc(st.q.trim())} »</strong><small>Elle sera rangée dans ce domaine, cette période et cette année.</small></span></button>` : '');
  };
  const paint = () => {
    dlg2.innerHTML = `
    <div class="dlg-head"><h2>${st.creer ? 'Nouvelle séquence' : 'Rattacher une séquence'}</h2><button class="icon-btn" data-act="close" aria-label="Fermer">${I.x}</button></div>
    <div class="dlg-body picker">
      <p class="muted">${esc(row ? pgRowLabel(row.r) : '')} – ${esc(per)}${pd ? ` (${esc(fmtCourt(pd.debut))} – ${esc(fmtCourt(pd.fin))})` : ''}</p>
      ${st.creer ? `<div class="stack">
        <label class="field"><span>Titre de la séquence</span><input id="pgp-titre" value="${esc(st.q.trim())}" placeholder="Ex. : Les couleurs en anglais"></label>
        <div class="field"><span>Niveaux</span><div class="gm-row">${lv.map((l) => `<button class="gm" style="--c:${esc(l.couleur)}" data-act="pgp-niv" data-code="${l.code}" aria-pressed="${st.niv.includes(l.code)}">${esc(l.code)}</button>`).join('')}</div></div>
        <p class="muted small">${d.horsProgramme ? 'Sans domaine.' : `Domaine : ${esc(pgDomLabel(d))}.`} Période : ${esc(per)}. Année : ${esc(an.nom)}. Vous compléterez les séances dans l’onglet Séquences.</p>
        <div class="actions"><button class="btn" data-act="pgp-back">Retour à la liste</button><span class="spacer"></span><button class="btn primary" data-act="pgp-save">Créer et rattacher</button></div></div>`
      : `<input type="search" id="pgp-q" placeholder="Rechercher ou taper le titre d’une nouvelle séquence…" value="${esc(st.q)}" aria-label="Rechercher une séquence">
        <div class="pk-list" id="pgp-list"></div>
        <p><button class="add-link" data-act="pgp-new">${I.plus} Créer une nouvelle séquence</button></p>`}
    </div>`;
    if (st.creer) $('#pgp-titre').focus(); else { render(); focusSearch($('#pgp-q')); }
  };
  const done = async (q) => {
    const ch = await pgAttach(pr, d, rowId, per, q);
    dlg2.close(); renderPgEditor(pr);
    toast(`« ${q.titre} » rattachée.${ch.length ? ` Ajouté à la séquence : ${ch.join(', ')}.` : ''}`);
  };
  paint(); dlg2.showModal();
  dlg2.oninput = (e) => { if (e.target.id === 'pgp-q') { st.q = e.target.value; render(); } };
  dlg2.onchange = null;
  dlg2.onkeydown = (e) => { if (e.key === 'Enter' && e.target.id === 'pgp-q') { const f = $('#pgp-list .pk-item'); if (f) { e.preventDefault(); f.click(); } } };
  dlg2.onclick = async (e) => {
    const pk = e.target.closest('[data-pick]'); if (pk) { const q = S.sequences.find((x) => x.id === pk.dataset.pick); if (q) await done(q); return; }
    const b = e.target.closest('[data-act]'); if (!b) return;
    switch (b.dataset.act) {
      case 'close': dlg2.close(); break;
      case 'pgp-new': case 'pgp-create-q': st.creer = true; paint(); break;
      case 'pgp-back': st.q = $('#pgp-titre').value; st.creer = false; paint(); break;
      case 'pgp-niv': { const c = b.dataset.code; st.niv = st.niv.includes(c) ? st.niv.filter((x) => x !== c) : [...st.niv, c]; b.setAttribute('aria-pressed', st.niv.includes(c)); break; }
      case 'pgp-save': {
        const titre = $('#pgp-titre').value.trim(); if (!titre) { toast('Donnez un titre à la séquence.'); return; }
        const q = { ...newSequence(), titre, niveaux: sortCodes(st.niv), domaine: pgDomLabel(d), annees: [pr.anneeId], periodes: [per] };
        await DB.put('sequences', q); S.sequences.push(q);
        await done(q); break;
      }
    }
  };
}
/* Export Word ou PDF */
function pgExportDialog(pr) {
  const an = S.settings.annees.find((a) => a.id === pr.anneeId);
  const pers = periodesOf(an);
  const o = (S.ui.pgExp = S.ui.pgExp || { scope: 'annee', vides: false, seqs: true, refs: true });
  dlg.className = ''; dlg.style.width = 'min(520px, calc(100vw - 24px))';
  dlg.innerHTML = `
  <div class="dlg-head"><h2>Exporter la programmation ${esc(an.nom)}</h2><button class="icon-btn" data-act="close" aria-label="Fermer">${I.x}</button></div>
  <div class="dlg-body stack">
    <label class="field"><span>Contenu</span><select id="pe-scope">
      <option value="annee" ${o.scope === 'annee' ? 'selected' : ''}>Toute l’année : un tableau par domaine, les périodes en colonnes</option>
      ${pers.map((p) => `<option value="${esc(p.nom)}" ${o.scope === p.nom ? 'selected' : ''}>Période ${esc(p.nom)} seule : PS, MS et GS en colonnes</option>`).join('')}
    </select></label>
    <label class="check"><input type="checkbox" id="pe-seqs" ${o.seqs ? 'checked' : ''}> Indiquer les séquences rattachées</label>
    <label class="check"><input type="checkbox" id="pe-vides" ${o.vides ? 'checked' : ''}> Garder les lignes et domaines vides</label>
    <label class="check"><input type="checkbox" id="pe-refs" ${o.refs ? 'checked' : ''}> Ajouter les références officielles (BO) en bas du document</label>
    <p class="muted small">Le document reprend les intitulés officiels des domaines, sous-domaines et rubriques : il peut être présenté tel quel lors d’une visite de l’IEN.</p>
  </div>
  <div class="dlg-foot"><span class="spacer"></span><button class="btn" data-act="pe-pdf">Exporter en PDF</button><button class="btn primary" data-act="pe-word">Exporter en Word</button></div>`;
  dlg.showModal(); S.onDlgClose = null;
  dlg.oninput = dlg.onchange = dlg.onkeydown = null;
  dlg.onclick = async (e) => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    if (b.dataset.act === 'close') { dlg.close(); return; }
    Object.assign(o, { scope: $('#pe-scope').value, seqs: $('#pe-seqs').checked, vides: $('#pe-vides').checked, refs: $('#pe-refs').checked });
    await flushSaves();
    const html = progDocHTML(pr, o);
    dlg.close();
    if (b.dataset.act === 'pe-word') {
      download(new Blob(['﻿', wordDoc('Programmation annuelle', html)], { type: 'application/msword' }), `programmation-${an.nom}${o.scope === 'annee' ? '' : '-' + o.scope}.doc`);
      toast('Fichier Word téléchargé. Word peut afficher un message sur le format : acceptez l’ouverture.');
    } else { printHTML(html); toast('Dans la fenêtre d’impression, choisissez « Enregistrer au format PDF » comme imprimante.'); }
  };
}
function progDocHTML(pr, o = { scope: 'annee', vides: false, seqs: true, refs: true }) {
  pgMigrate(pr);
  const an = S.settings.annees.find((a) => a.id === pr.anneeId);
  const pers = periodesOf(an);
  const lv = activeLevels();
  const fmtL = (iso) => premier(parseISO(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }));
  const seqTitles = (c) => ((c && c.seqs) || []).map((id) => S.sequences.find((q) => q.id === id)).filter(Boolean).map((q) => esc(q.titre));
  const seqLine = (c) => { const t = seqTitles(c); return o.seqs && t.length ? `<p class="pg-s">Séquence${t.length > 1 ? 's' : ''} : ${t.join(' ; ')}</p>` : ''; };
  const lvText = (c, code) => nl2br(String(((c && c.niv) || {})[code] || '').trim());
  const label = (r, showG) => `${showG ? `<span class="pg-gc">${esc(r.groupe)}</span><br>` : ''}${esc(r.titre)}${r.caption ? `<br><span class="pg-gc">${esc(r.caption)}</span>` : ''}`;
  const sub = `Classe de ${lv.map((l) => l.nom.toLowerCase()).join(', ').replace(/, ([^,]*)$/, ' et $1')}`;
  /* parcourt l'arbre en ne gardant que les lignes utiles ; rend aussi les intitulés de sous-domaine */
  const walk = (d, keep, rowHTML, subHTML) => {
    let out = ''; let j = -1;
    for (const n of pgTree(pr, d)) {
      j++;
      const rows = n.rows.filter(keep); if (!rows.length) continue;
      if (n.header && n.titre) out += subHTML(n.titre, j);
      let prevG = '';
      for (const r of rows) { const showG = r.groupe && r.groupe !== prevG; prevG = r.groupe; out += rowHTML(r, showG, j); }
    }
    return out;
  };
  let body = '';
  if (o.scope === 'annee') {
    body = prHead(`Programmation annuelle – année scolaire ${an.nom}`, sub);
    for (const d of pgDomains()) {
      const keep = (r) => o.vides || pers.some((p) => pgCellFilled(pr.cells[pgKey(r.id, p.nom)]));
      const rows = walk(d, keep,
        (r, showG, j) => `<tr><td class="pg-sh" style="border-left:4pt solid ${sousEdge(d.key, j)};background:${mixHex(domCol(d.key), '#FFFFFF', 0.88)}">${label(r, showG)}</td>${pers.map((p) => { const c = pr.cells[pgKey(r.id, p.nom)]; return `<td>${lv.map((l, i) => { const t = lvText(c, l.code); return t ? `<p class="pg-p" style="background:${lvTint(d.key, i)}"><span class="pg-lv" style="color:${domInk(d.key)}">${esc(l.code)}</span> ${t}</p>` : ''; }).join('')}${seqLine(c)}</td>`; }).join('')}</tr>`,
        (t, j) => `<tr><td class="pg-sr" colspan="${pers.length + 1}" style="background:${mixHex(domCol(d.key), '#FFFFFF', 0.55)};color:${domInk(d.key)};border-left:4pt solid ${sousEdge(d.key, j)}">${esc(t)}</td></tr>`);
      if (!rows) continue;
      body += `${pgDomHead(d)}
      <table class="pr-t pg-t"><thead><tr><th class="pg-sh" style="background:${mixHex(domCol(d.key), '#FFFFFF', 0.6)};color:${domInk(d.key)}">Sous-domaine et rubrique</th>${pers.map((p) => `<th style="background:${mixHex(domCol(d.key), '#FFFFFF', 0.6)};color:${domInk(d.key)}">${esc(p.nom)}<br><span class="pg-dt">${esc(fmtCourt(p.debut))} – ${esc(fmtCourt(p.fin))}</span></th>`).join('')}</tr></thead><tbody>${rows}</tbody></table>`;
    }
  } else {
    const p = pers.find((x) => x.nom === o.scope);
    const ncol = lv.length + 1 + (o.seqs ? 1 : 0);
    body = prHead(`Programmation – période ${p.nom}, année scolaire ${an.nom}`, `${sub} – du ${fmtL(p.debut)} au ${fmtL(p.fin)}`);
    let rowsAll = '';
    for (const d of pgDomains()) {
      const keep = (r) => o.vides || pgCellFilled(pr.cells[pgKey(r.id, p.nom)]);
      const rows = walk(d, keep,
        (r, showG, j) => { const c = pr.cells[pgKey(r.id, p.nom)]; return `<tr><td class="pg-sh" style="border-left:4pt solid ${sousEdge(d.key, j)};background:${mixHex(domCol(d.key), '#FFFFFF', 0.88)}">${label(r, showG)}</td>${lv.map((l, i) => `<td style="background:${mixHex(domCol(d.key), '#FFFFFF', 0.93 - i * 0.06)}">${lvText(c, l.code)}</td>`).join('')}${o.seqs ? `<td class="pg-sq">${seqTitles(c).join('<br>')}</td>` : ''}</tr>`; },
        (t, j) => `<tr><td class="pg-sr" colspan="${ncol}" style="background:${mixHex(domCol(d.key), '#FFFFFF', 0.55)};color:${domInk(d.key)};border-left:4pt solid ${sousEdge(d.key, j)}">${esc(t)}</td></tr>`);
      if (!rows) continue;
      rowsAll += `<tr><td class="pg-dr" colspan="${ncol}" style="background:${domCol(d.key)};color:${domInk(d.key)}">${esc(d.titre)}${d.horsProgramme ? ' (hors programme)' : ''}</td></tr>${rows}`;
    }
    if (rowsAll) body += `<table class="pr-t pg-t"><thead><tr><th class="pg-sh">Sous-domaine et rubrique</th>${lv.map((l, i) => `<th style="background:${mixHex('#CFC8BC', '#FFFFFF', 0.75 - i * 0.18)}">${esc(l.code)} – ${esc(l.nom)}</th>`).join('')}${o.seqs ? '<th class="pg-sq">Séquences</th>' : ''}</tr></thead><tbody>${rowsAll}</tbody></table>`;
  }
  if (!/<table class="pr-t/.test(body)) body += '<p>Aucune case remplie pour l’instant.</p>';
  if (o.refs) body += `<p class="pg-ref">${esc(PG_REFS)}</p>`;
  return `<div class="pr">${body}</div>`;
}
/* Dans l'éditeur de séquence : où la séquence est rattachée */
function seqProgLinksHTML(q) {
  const out = [];
  for (const pr of S.programmations) {
    const an = S.settings.annees.find((a) => a.id === pr.anneeId); if (!an) continue;
    for (const [k, c] of Object.entries(pr.cells || {})) {
      if (!(c.seqs || []).includes(q.id)) continue;
      const [rowId, per] = k.split('|'); const rt = pgRowTitle(pr, rowId); if (!rt) continue;
      out.push(`<a href="#programmation/${an.id}">${esc(an.nom)} › ${esc(per)} › ${esc(rt.r.titre)}</a>`);
    }
  }
  return out.length ? `<p class="muted small seq-prog">Dans la programmation : ${out.join(', ')}</p>` : '';
}

/* =====================================================================
   Progressions : par période et par domaine, semaine par semaine
   ===================================================================== */
const PRG_BAS = [['comptines', 'Comptines et chansons'], ['albums', 'Albums'], ['projet', 'Projet artistique']];
const prgOf = (anneeId, per) => S.progressions.find((x) => x.anneeId === anneeId && x.periode === per);
function prgSchoolDays(lundi, p) {
  const out = []; for (let i = 0; i < 6; i++) { const d = addDays(lundi, i); if (S.settings.jours.includes(parseISO(d).getDay()) && d >= p.debut && d <= p.fin) out.push(d); }
  return out;
}
function prgDefaultWeeks(an, p) {
  const inVac = (d) => !isClassDay(d);
  const out = [];
  for (let l = mondayOf(p.debut); l <= p.fin; l = addDays(l, 7)) { const days = prgSchoolDays(l, p); if (days.length && !days.every(inVac)) out.push({ id: uid(), lundi: l }); }
  return out;
}
function newProgression(an, p) {
  return { id: uid(), anneeId: an.id, periode: p.nom, semaines: prgDefaultWeeks(an, p), domaines: {}, basDom: {}, createdAt: Date.now(), updatedAt: Date.now() };
}
/* Comptines, albums, projet artistique : propres à chaque domaine */
function prgBas(pr, dom, k) {
  const B = (pr.basDom = pr.basDom || {}); const D = (B[dom] = B[dom] || {});
  const z = (D[k] = D[k] || { texte: '', docs: [] }); z.docs = z.docs || []; return z;
}
const prgZoneFilled = (z) => !!z && (String(z.texte || '').trim() || (z.docs || []).length);
/* Ancienne version : zones communes à la période, rangées dans leur domaine naturel */
/* Cellule : objectifs numérotés et activités ciblées reliées aux objectifs */
function prgNorm(c) {
  if (!c) return { objs: [], acts: [] };
  if (!Array.isArray(c.objs)) {
    c.objs = String(c.obj || '').split('\n').map((t) => t.trim()).filter(Boolean).map((texte) => ({ id: uid(), texte }));
    c.acts = String(c.act || '').trim() || (c.liens || []).length ? [{ id: uid(), texte: String(c.act || '').trim(), objIds: [], liens: c.liens || [] }] : [];
    delete c.obj; delete c.act; delete c.liens;
  }
  c.acts = c.acts || [];
  for (const a of c.acts) { a.objIds = a.objIds || []; a.liens = a.liens || []; }
  return c;
}
function prgMigrateCells(pr) {
  let ch = false;
  for (const D of Object.values(pr.domaines || {})) for (const W of Object.values(D || {})) for (const c of Object.values(W || {})) if (c && !Array.isArray(c.objs)) { prgNorm(c); ch = true; }
  return ch;
}
function prgMigrate(pr) {
  const cells = prgMigrateCells(pr);
  if (!pr.bas) return cells;
  const home = { comptines: 'langage', albums: 'langage', projet: 'arts' };
  for (const [k, z] of Object.entries(pr.bas)) {
    if (!prgZoneFilled(z)) continue;
    const t = prgBas(pr, home[k] || 'langage', k);
    t.texte = [t.texte, z.texte].filter((x) => String(x || '').trim()).join('\n');
    for (const id of z.docs || []) if (!t.docs.includes(id)) t.docs.push(id);
  }
  delete pr.bas; return true;
}
function prgCell(pr, dom, wid, lv) {
  const D = (pr.domaines[dom] = pr.domaines[dom] || {}); const W = (D[wid] = D[wid] || {});
  const c = (W[lv] = W[lv] || { objs: [], acts: [] }); return prgNorm(c);
}
const prgCellFilled = (c) => { if (!c) return false; prgNorm(c); return c.objs.some((o) => String(o.texte || '').trim()) || c.acts.some((a) => String(a.texte || '').trim() || a.liens.length); };
function prgCellDocHTML(c) {
  const objs = c.objs.filter((o) => String(o.texte || '').trim());
  const num = (id) => c.objs.filter((o) => String(o.texte || '').trim()).findIndex((o) => o.id === id) + 1;
  const acts = c.acts.filter((a) => String(a.texte || '').trim() || a.liens.length);
  let h = '';
  if (objs.length) h += `<p class="prg-pl"><b>Objectifs</b></p>${objs.map((o, i) => `<p class="prg-pl">${i + 1}. ${nl2br(o.texte.trim())}</p>`).join('')}`;
  if (acts.length) h += `<p class="prg-pl" style="margin-top:4pt"><b>Activités ciblées</b></p>${acts.map((a) => { const ns = a.objIds.map(num).filter((n) => n > 0).sort((x, y) => x - y); const links = a.liens.map(prgLinkTitle).filter(Boolean).map(esc); return `<p class="prg-pl">• ${nl2br(String(a.texte || '').trim())}${ns.length ? ` <span class="prg-on">(obj. ${ns.join(', ')})</span>` : ''}${links.length ? `<br><i>${links.join(' ; ')}</i>` : ''}</p>`; }).join('')}`;
  return h;
}
const prgWeekFilled = (pr, wid) => Object.values(pr.domaines || {}).some((D) => Object.values((D || {})[wid] || {}).some(prgCellFilled));
function prgWeekLabel(w, p) {
  const days = p ? prgSchoolDays(w.lundi, p) : [];
  const a = days[0] || w.lundi, b = days[days.length - 1] || addDays(w.lundi, 4);
  const da = parseISO(a), db = parseISO(b);
  const jour = (d) => (d.getDate() === 1 ? '1er' : String(d.getDate()));
  const range = a === b ? fmtCourt(a) : da.getMonth() === db.getMonth() ? `${jour(da)} – ${fmtCourt(b)}` : `${fmtCourt(a)} – ${fmtCourt(b)}`;
  return { titre: `Semaine du ${fmtDM(w.lundi)}`, range };
}
function prgLinkTitle(l) {
  if (l.t === 's') { const q = S.sequences.find((x) => x.id === l.id); return q ? q.titre : null; }
  const a = findAtelier(l.id); return a ? a.titre : null;
}
function prgDocTitle(id) { const d = S.documents.find((x) => x.id === id); return d ? d.titre : null; }

routes.progressions = function viewProgressions() {
  const st = (S.ui.prg = S.ui.prg || {});
  const an = S.settings.annees.find((a) => a.id === st.an) || anneeCourante();
  if (!an) { main.innerHTML = '<header class="page-head"><h1>Progressions</h1></header><div class="empty"><p>Définissez d’abord une année scolaire dans « Réglages et sauvegarde ».</p><a class="btn primary" href="#reglages">Ouvrir les réglages</a></div>'; return; }
  st.an = an.id;
  const pers = periodesOf(an);
  if (!pers.some((p) => p.nom === st.per)) st.per = (anneeOf(todayISO()) === an && periodeOf(todayISO())) || (pers[0] || {}).nom;
  if (!PROGRAMME.some((d) => d.key === st.dom)) st.dom = PROGRAMME[0].key;
  const p = pers.find((x) => x.nom === st.per);
  let pr = prgOf(an.id, p.nom);
  if (!pr) { pr = newProgression(an, p); S.progressions.push(pr); DB.put('progressions', pr).catch(console.error); }
  else if (prgMigrate(pr)) saveSoon('progressions', pr);
  S.ctx.progression = pr;
  main.innerHTML = `
  <header class="page-head">
    <h1>Progressions</h1>
    <div class="actions">
      <label class="inline pg-an">Année scolaire <select id="prg-an">${anneesTriees().map((a) => `<option value="${a.id}" ${a.id === an.id ? 'selected' : ''}>${esc(a.nom)}</option>`).join('')}</select></label>
      <button class="btn" data-act="prg-export">Exporter en Word ou PDF</button>
    </div>
  </header>
  <div class="prg-sel">
    <div class="chip-row" role="group" aria-label="Période">${pers.map((x) => `<button class="toggle prg-per" data-act="prg-per" data-v="${esc(x.nom)}" aria-pressed="${x.nom === p.nom}"><b>${esc(x.nom)}</b> <small>${esc(fmtCourt(x.debut))} – ${esc(fmtCourt(x.fin))}</small></button>`).join('')}</div>
    <div class="chip-row" role="group" aria-label="Domaine">${PROGRAMME.map((d) => { const n = Object.values(pr.domaines[d.key] || {}).filter((W) => Object.values(W || {}).some(prgCellFilled)).length + (Object.values(((pr.basDom || {})[d.key]) || {}).some(prgZoneFilled) ? 1 : 0); return `<button class="toggle" data-act="prg-dom" data-v="${d.key}" aria-pressed="${d.key === st.dom}" title="${esc(d.titre)}">${esc(d.court)}${n ? ` <span class="prg-n">${n}</span>` : ''}</button>`; }).join('')}</div>
  </div>
  <section id="prg-editor"></section>`;
  renderPrgEditor(pr, an, p);
  main.onchange = (e) => { if (e.target.id === 'prg-an') { st.an = e.target.value; st.per = null; routes.progressions(); } };
  main.onclick = async (e) => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    if (b.dataset.act === 'prg-per') { await flushSaves(); st.per = b.dataset.v; routes.progressions(); }
    else if (b.dataset.act === 'prg-dom') { await flushSaves(); st.dom = b.dataset.v; routes.progressions(); }
    else if (b.dataset.act === 'prg-export') prgExportDialog(pr, an, p);
  };
};
function prgObjToggles(c, a) {
  return c.objs.map((o, i) => `<button type="button" class="prg-ot" data-act="prg-act-obj" data-oid="${o.id}" aria-pressed="${a.objIds.includes(o.id)}" title="${esc(o.texte || 'Objectif ' + (i + 1))}" aria-label="Relier à l’objectif ${i + 1}">${i + 1}</button>`).join('');
}
function prgCellInnerHTML(c) {
  const objs = c.objs.length ? c.objs : [{ id: uid(), texte: '', nouveau: true }];
  const acts = c.acts.length ? c.acts : [{ id: uid(), texte: '', objIds: [], liens: [], nouveau: true }];
  return `<div class="prg-cols">
    <div class="prg-col prg-col-o"><div class="prg-ch">Objectifs / compétences</div>
      ${objs.map((o, i) => `<div class="prg-obj" data-oid="${o.id}" ${o.nouveau ? 'data-new="1"' : ''}><span class="prg-on-b">${i + 1}</span><textarea data-f="obj" rows="1" aria-label="Objectif ${i + 1}" placeholder="Objectif ou compétence">${esc(o.texte || '')}</textarea>${o.nouveau ? '' : `<button class="chip-x" data-act="prg-obj-del" aria-label="Supprimer l’objectif ${i + 1}">${I.x}</button>`}</div>`).join('')}
      <button class="add-link" data-act="prg-obj-add">+ objectif</button></div>
    <div class="prg-col prg-col-a"><div class="prg-ch">Activités ciblées</div>
      ${acts.map((a) => `<div class="prg-act" data-aid="${a.id}" ${a.nouveau ? 'data-new="1"' : ''} data-objs="${esc(a.objIds.join(' '))}">
        <div class="prg-act-top"><textarea data-f="act" rows="1" aria-label="Activité ciblée" placeholder="Activité ciblée">${esc(a.texte || '')}</textarea>${a.nouveau ? '' : `<button class="chip-x" data-act="prg-act-del" aria-label="Supprimer l’activité">${I.x}</button>`}</div>
        <div class="prg-act-objs" ${c.objs.length ? '' : 'hidden'}><span class="prg-ol">Relier aux objectifs :</span><span class="prg-ots">${prgObjToggles(c, a)}</span></div>
        <div class="prg-links">${prgLinksHTML(a)}<button class="add-link" data-act="prg-add-at">+ atelier</button><button class="add-link" data-act="prg-add-seq">+ séquence</button></div>
      </div>`).join('')}
      <button class="add-link" data-act="prg-act-add">+ activité</button></div>
  </div>`;
}
function prgLinksHTML(c) {
  return (c.liens || []).map((l, i) => { const t = prgLinkTitle(l); if (!t) return ''; return `<span class="chip prg-chip ${l.t === 's' ? 'is-seq' : ''}"><span class="prg-kind">${l.t === 's' ? 'Séquence' : 'Atelier'}</span><button class="chip-open" data-act="prg-link-open" data-i="${i}">${esc(t)}</button><button class="chip-x" data-act="prg-link-rm" data-i="${i}" aria-label="Retirer ${esc(t)}">${I.x}</button></span>`; }).join('');
}
function renderPrgEditor(pr, an, p) {
  const ed = $('#prg-editor'); if (!ed) return;
  const st = S.ui.prg; const dom = PROGRAMME.find((d) => d.key === st.dom);
  const lv = activeLevels();
  const weeks = [...pr.semaines].sort((a, b) => a.lundi.localeCompare(b.lundi));
  const D = pr.domaines[dom.key] || {};
  ed.innerHTML = `
  <div class="prg-head">
    <h2>${esc(dom.titre)}</h2>
    <p class="muted">Période ${esc(p.nom)}, du ${esc(fmtDM(p.debut))} au ${esc(fmtDM(p.fin))} : ${plural(weeks.length, 'semaine', 'semaines')}.</p>
  </div>
  <div class="cj-wrap"><table class="prg">
    <colgroup><col class="prg-c-w">${lv.map(() => '<col>').join('')}</colgroup>
    <thead><tr><th><div class="th-plain">Semaine</div></th>${lv.map((l) => `<th style="--c:${esc(l.couleur)}"><div class="lvh">${gm(l.code, 'sm')}${esc(l.nom)}</div></th>`).join('')}</tr></thead>
    <tbody>${weeks.map((w, i) => { const L = prgWeekLabel(w, p); return `<tr data-wid="${w.id}">
      <th class="prg-wh" scope="row"><span class="prg-num">S${i + 1}</span><strong>${esc(L.titre)}</strong><small>${esc(L.range)}</small>
        <button class="icon-btn" data-act="prg-week-del" title="Supprimer cette semaine" aria-label="Supprimer la ${esc(L.titre.toLowerCase())}">${I.trash}</button></th>
      ${lv.map((l) => `<td class="prg-cell" data-lv="${l.code}" style="--c:${esc(l.couleur)}">${prgCellInnerHTML(prgNorm(((D[w.id] || {})[l.code])))}</td>`).join('')}</tr>`; }).join('')}</tbody>
  </table></div>
  ${weeks.length ? '' : '<p class="muted" style="margin-top:10px">Aucune semaine dans cette période.</p>'}
  <p class="prg-weeks-act"><button class="btn small" data-act="prg-week-add">${I.plus} Ajouter une semaine</button><span class="muted small">La liste des semaines est commune à tous les domaines de la période.</span></p>
  <section class="prg-bas">
    <h3>${esc(dom.court)} : ressources de la période ${esc(p.nom)}</h3>
    <p class="muted small">Propres à ce domaine et à cette période.</p>
    <div class="prg-bas-grid">${PRG_BAS.map(([k, t]) => { const z = ((pr.basDom || {})[dom.key] || {})[k] || { texte: '', docs: [] }; return `<div class="prg-zone" data-zone="${k}">
      <h4>${esc(t)}</h4>
      <textarea data-zone-txt rows="4" aria-label="${esc(t)}" placeholder="Une ligne par ${k === 'albums' ? 'album' : k === 'comptines' ? 'comptine ou chanson' : 'élément'}">${esc(z.texte || '')}</textarea>
      <div class="prg-links">${(z.docs || []).map((id) => { const tt = prgDocTitle(id); return tt ? `<span class="chip prg-chip"><span class="prg-kind">Document</span><button class="chip-open" data-act="prg-doc-open" data-id="${id}">${esc(tt)}</button><button class="chip-x" data-act="prg-doc-rm" data-id="${id}" aria-label="Retirer ${esc(tt)}">${I.x}</button></span>` : ''; }).join('')}<button class="add-link" data-act="prg-doc-add">+ document</button></div>
    </div>`; }).join('')}</div>
  </section>
  <p class="save-line" id="save-status" aria-live="polite"></p>`;
  autogrowAll(ed);
  ed.oninput = (e) => {
    const t = e.target;
    if (t.hasAttribute('data-zone-txt')) { prgBas(pr, dom.key, t.closest('[data-zone]').dataset.zone).texte = t.value; autogrow(t); saveSoon('progressions', pr); return; }
    const td = t.closest('td.prg-cell'); if (!td || !t.dataset.f) return;
    const cell = prgCell(pr, dom.key, td.closest('tr').dataset.wid, td.dataset.lv);
    if (t.dataset.f === 'obj') { const o = prgGetObj(cell, t.closest('.prg-obj')); o.texte = t.value; if (t.closest('.prg-obj').dataset.created) { delete t.closest('.prg-obj').dataset.created; prgRefreshToggles(td, cell); } }
    else { prgGetAct(cell, t.closest('.prg-act')).texte = t.value; }
    autogrow(t); saveSoon('progressions', pr);
  };
  /* survol d'un objectif : met en évidence les activités qui y sont reliées */
  ed.onmouseover = (e) => {
    const o = e.target.closest('.prg-obj'); const td = e.target.closest('td.prg-cell');
    $$('.prg-act.hl, .prg-obj.hl', ed).forEach((x) => x.classList.remove('hl'));
    if (o && td) { o.classList.add('hl'); $$('.prg-act', td).forEach((a) => { if ((a.dataset.objs || '').split(' ').includes(o.dataset.oid)) a.classList.add('hl'); }); }
    const a = e.target.closest('.prg-act');
    if (a && td) { a.classList.add('hl'); (a.dataset.objs || '').split(' ').filter(Boolean).forEach((id) => { const x = $(`.prg-obj[data-oid="${id}"]`, td); if (x) x.classList.add('hl'); }); }
  };
  ed.onclick = async (e) => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const td = b.closest('td.prg-cell'); const tr = b.closest('tr[data-wid]');
    const cell = td ? prgCell(pr, dom.key, tr.dataset.wid, td.dataset.lv) : null;
    const zone = b.closest('[data-zone]');
    const actEl = b.closest('.prg-act');
    const act = actEl && cell ? prgGetAct(cell, actEl) : null;
    const rerender = () => { td.innerHTML = prgCellInnerHTML(cell); autogrowAll(td); };
    const w = tr && pr.semaines.find((x) => x.id === tr.dataset.wid);
    const where = w ? `${dom.court} – ${prgWeekLabel(w, p).titre} – ${td ? td.dataset.lv : ''}` : '';
    switch (b.dataset.act) {
      case 'prg-add-at':
        atelierPicker({ titre: 'Lier un atelier', where, niv: td.dataset.lv, anneeIso: w.lundi, onPick: (aid) => { if (!act.liens.some((l) => l.t === 'a' && l.id === aid)) act.liens.push({ t: 'a', id: aid }); saveSoon('progressions', pr); rerender(); } });
        break;
      case 'prg-add-seq': prgSeqPicker({ an, per: p.nom, dom, niv: td.dataset.lv, where, onPick: (sid) => { if (!act.liens.some((l) => l.t === 's' && l.id === sid)) act.liens.push({ t: 's', id: sid }); saveSoon('progressions', pr); rerender(); } }); break;
      case 'prg-link-open': { const l = act.liens[+b.dataset.i]; if (!l) return; if (l.t === 's') { await flushSaves(); location.hash = '#sequences/' + l.id; } else openAtelier(l.id); break; }
      case 'prg-link-rm': act.liens.splice(+b.dataset.i, 1); saveSoon('progressions', pr); rerender(); break;
      case 'prg-act-obj': {
        const oid = b.dataset.oid; act.objIds = act.objIds.includes(oid) ? act.objIds.filter((x) => x !== oid) : [...act.objIds, oid];
        b.setAttribute('aria-pressed', act.objIds.includes(oid)); actEl.dataset.objs = act.objIds.join(' '); saveSoon('progressions', pr); break;
      }
      case 'prg-obj-add': { cell.objs.push({ id: uid(), texte: '' }); rerender(); const all = $$('.prg-obj textarea', td); all[all.length - 1].focus(); saveSoon('progressions', pr); break; }
      case 'prg-obj-del': {
        const oid = b.closest('.prg-obj').dataset.oid; const o = cell.objs.find((x) => x.id === oid);
        if (o && String(o.texte || '').trim() && !confirm('Supprimer cet objectif ? Les activités qui y étaient reliées sont conservées.')) return;
        cell.objs = cell.objs.filter((x) => x.id !== oid); for (const a of cell.acts) a.objIds = a.objIds.filter((x) => x !== oid);
        saveSoon('progressions', pr); rerender(); break;
      }
      case 'prg-act-add': { cell.acts.push({ id: uid(), texte: '', objIds: [], liens: [] }); rerender(); const all = $$('.prg-act textarea', td); all[all.length - 1].focus(); saveSoon('progressions', pr); break; }
      case 'prg-act-del': {
        if ((String(act.texte || '').trim() || act.liens.length) && !confirm('Supprimer cette activité ciblée ?')) return;
        cell.acts = cell.acts.filter((x) => x !== act); saveSoon('progressions', pr); rerender(); break;
      }
      case 'prg-week-del': {
        const L = prgWeekLabel(w, p);
        if (prgWeekFilled(pr, w.id) && !confirm(`Supprimer la ${L.titre.toLowerCase()} et ce qui y est saisi, dans tous les domaines de la période ?`)) return;
        pr.semaines = pr.semaines.filter((x) => x !== w); for (const D2 of Object.values(pr.domaines)) delete D2[w.id];
        saveSoon('progressions', pr); renderPrgEditor(pr, an, p); toast(`${L.titre} retirée de la période ${p.nom}.`); break;
      }
      case 'prg-week-add': prgWeekAddDialog(pr, an, p); break;
      case 'prg-doc-add': { const z = prgBas(pr, dom.key, zone.dataset.zone); prgDocPicker(z.docs, (id) => { if (!z.docs.includes(id)) z.docs.push(id); saveSoon('progressions', pr); renderPrgEditor(pr, an, p); }); break; }
      case 'prg-doc-open': openDocument(b.dataset.id); S.onDlgClose = () => renderPrgEditor(pr, an, p); break;
      case 'prg-doc-rm': { const z = prgBas(pr, dom.key, zone.dataset.zone); z.docs = z.docs.filter((x) => x !== b.dataset.id); saveSoon('progressions', pr); renderPrgEditor(pr, an, p); break; }
    }
  };
}
/* Les éléments « nouveau » affichés dans une case vide sont créés à la première saisie */
function prgGetObj(cell, el) {
  let o = cell.objs.find((x) => x.id === el.dataset.oid);
  if (!o) { o = { id: el.dataset.oid, texte: '' }; cell.objs.push(o); delete el.dataset.new; el.dataset.created = '1'; }
  return o;
}
function prgGetAct(cell, el) {
  let a = cell.acts.find((x) => x.id === el.dataset.aid);
  if (!a) { a = { id: el.dataset.aid, texte: '', objIds: [], liens: [] }; cell.acts.push(a); delete el.dataset.new; }
  return a;
}
function prgRefreshToggles(td, cell) {
  for (const el of $$('.prg-act', td)) { const a = cell.acts.find((x) => x.id === el.dataset.aid) || { objIds: [] }; $('.prg-ots', el).innerHTML = prgObjToggles(cell, a); $('.prg-act-objs', el).hidden = !cell.objs.length; }
}
function prgWeekAddDialog(pr, an, p) {
  const last = [...pr.semaines].sort((a, b) => b.lundi.localeCompare(a.lundi))[0];
  let def = last ? addDays(last.lundi, 7) : mondayOf(p.debut);
  for (let i = 0; i < 30 && pr.semaines.some((x) => x.lundi === def); i++) def = addDays(def, 7);
  dlg.className = ''; dlg.style.width = 'min(440px, calc(100vw - 24px))';
  dlg.innerHTML = `
  <div class="dlg-head"><h2>Ajouter une semaine</h2><button class="icon-btn" data-act="close" aria-label="Fermer">${I.x}</button></div>
  <div class="dlg-body stack">
    <label class="field"><span>Un jour de la semaine à ajouter</span><input type="date" id="pw-date" value="${def}"></label>
    <p class="muted small" id="pw-info"></p>
  </div>
  <div class="dlg-foot"><span class="spacer"></span><button class="btn" data-act="close">Annuler</button><button class="btn primary" data-act="pw-go">Ajouter</button></div>`;
  dlg.showModal(); S.onDlgClose = null; dlg.onchange = dlg.onkeydown = null;
  const info = () => { const v = $('#pw-date').value; if (!isISO(v)) return; const l = mondayOf(v); const ex = pr.semaines.some((x) => x.lundi === l); $('#pw-info').textContent = ex ? `La semaine du ${fmtDM(l)} est déjà dans la liste.` : `Semaine du ${fmtDM(l)}${l > p.fin || addDays(l, 6) < p.debut ? ', en dehors des dates de la période' : ''}${(() => { const days = [0, 1, 2, 3, 4].map((i) => addDays(l, i)); return days.every((d) => !isClassDay(d)) ? ', sans jour de classe (vacances ou fériés)' : ''; })()}.`; };
  info(); dlg.oninput = info;
  dlg.onclick = (e) => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    if (b.dataset.act === 'close') { dlg.close(); return; }
    const v = $('#pw-date').value; if (!isISO(v)) { toast('Choisissez une date.'); return; }
    const l = mondayOf(v); if (pr.semaines.some((x) => x.lundi === l)) { toast('Cette semaine est déjà dans la liste.'); return; }
    pr.semaines.push({ id: uid(), lundi: l }); saveSoon('progressions', pr); dlg.close(); renderPrgEditor(pr, an, p);
  };
}
function prgSeqPicker({ an, per, dom, niv, where, onPick }) {
  const lv = activeLevels();
  const st = { q: '', creer: false, niv: niv ? [niv] : lv.map((l) => l.code) };
  dlg2.className = 'pick'; dlg2.style.width = '';
  const item = (q) => `<button class="pk-item pg-pk" data-pick="${q.id}"><span><strong>${esc(q.titre)}</strong><small>${(q.niveaux || []).length ? sortCodes(q.niveaux).map((c) => gm(c, 'sm')).join('') : ''} ${esc([q.domaine, (q.periodes || []).join(', ')].filter(Boolean).join(' · '))}</small></span></button>`;
  const render = () => {
    const words = norm(st.q).split(/\s+/).filter(Boolean);
    const ok = (q) => !words.length || words.every((w) => seqSearchText(q).includes(w));
    const sug = S.sequences.filter((q) => ok(q) && pgDomMatches(dom, q.domaine) && (q.periodes || []).includes(per) && (q.annees || []).includes(an.id));
    const ids = new Set(sug.map((q) => q.id));
    const rest = S.sequences.filter((q) => ok(q) && !ids.has(q.id)).sort((a, b) => a.titre.localeCompare(b.titre, 'fr'));
    const exact = S.sequences.some((q) => norm(q.titre).trim() === norm(st.q).trim());
    $('#ps-list').innerHTML = (sug.length ? `<p class="pk-sec">Suggérées : ce domaine, cette période</p>${sug.map(item).join('')}` : '') + (rest.length ? `<p class="pk-sec">${sug.length ? 'Autres séquences' : 'Séquences'}</p>${rest.map(item).join('')}` : '')
      + (!sug.length && !rest.length ? `<p class="muted" style="padding:10px 6px">${S.sequences.length ? 'Aucune séquence ne correspond.' : 'Aucune séquence pour l’instant.'}</p>` : '')
      + (st.q.trim() && !exact ? `<button class="pk-item pk-create" data-act="ps-create-q"><span class="pk-th">${I.plus}</span><span><strong>Créer la séquence « ${esc(st.q.trim())} »</strong><small>Rangée dans ce domaine, cette période et cette année.</small></span></button>` : '');
  };
  const paint = () => {
    dlg2.innerHTML = `<div class="dlg-head"><h2>${st.creer ? 'Nouvelle séquence' : 'Lier une séquence'}</h2><button class="icon-btn" data-act="close" aria-label="Fermer">${I.x}</button></div>
    <div class="dlg-body picker"><p class="muted">${esc(where)}</p>
    ${st.creer ? `<div class="stack"><label class="field"><span>Titre de la séquence</span><input id="ps-titre" value="${esc(st.q.trim())}"></label>
      <div class="field"><span>Niveaux</span><div class="gm-row">${lv.map((l) => `<button class="gm" style="--c:${esc(l.couleur)}" data-act="ps-niv" data-code="${l.code}" aria-pressed="${st.niv.includes(l.code)}">${esc(l.code)}</button>`).join('')}</div></div>
      <p class="muted small">Domaine : ${esc(pgDomLabel(dom))}. Période : ${esc(per)}. Année : ${esc(an.nom)}.</p>
      <div class="actions"><button class="btn" data-act="ps-back">Retour à la liste</button><span class="spacer"></span><button class="btn primary" data-act="ps-save">Créer et lier</button></div></div>`
    : `<input type="search" id="ps-q" placeholder="Rechercher ou taper le titre d’une nouvelle séquence…" value="${esc(st.q)}" aria-label="Rechercher une séquence"><div class="pk-list" id="ps-list"></div><p><button class="add-link" data-act="ps-new">${I.plus} Créer une nouvelle séquence</button></p>`}</div>`;
    if (st.creer) $('#ps-titre').focus(); else { render(); focusSearch($('#ps-q')); }
  };
  paint(); dlg2.showModal();
  dlg2.oninput = (e) => { if (e.target.id === 'ps-q') { st.q = e.target.value; render(); } };
  dlg2.onchange = null;
  dlg2.onkeydown = (e) => { if (e.key === 'Enter' && e.target.id === 'ps-q') { const f = $('#ps-list .pk-item'); if (f) { e.preventDefault(); f.click(); } } };
  dlg2.onclick = async (e) => {
    const pk = e.target.closest('[data-pick]'); if (pk) { dlg2.close(); onPick(pk.dataset.pick); return; }
    const b = e.target.closest('[data-act]'); if (!b) return;
    switch (b.dataset.act) {
      case 'close': dlg2.close(); break;
      case 'ps-new': case 'ps-create-q': st.creer = true; paint(); break;
      case 'ps-back': st.q = $('#ps-titre').value; st.creer = false; paint(); break;
      case 'ps-niv': { const c = b.dataset.code; st.niv = st.niv.includes(c) ? st.niv.filter((x) => x !== c) : [...st.niv, c]; b.setAttribute('aria-pressed', st.niv.includes(c)); break; }
      case 'ps-save': {
        const titre = $('#ps-titre').value.trim(); if (!titre) { toast('Donnez un titre à la séquence.'); return; }
        const q = { ...newSequence(), titre, niveaux: sortCodes(st.niv), domaine: pgDomLabel(dom), annees: [an.id], periodes: [per] };
        await DB.put('sequences', q); S.sequences.push(q); dlg2.close(); toast(`Séquence « ${titre} » créée.`); onPick(q.id); break;
      }
    }
  };
}
function prgDocPicker(already, onPick) {
  const st = { q: '' };
  dlg2.className = 'pick'; dlg2.style.width = '';
  dlg2.innerHTML = `<div class="dlg-head"><h2>Ajouter un document</h2><button class="icon-btn" data-act="close" aria-label="Fermer">${I.x}</button></div>
  <div class="dlg-body picker"><input type="search" id="pd-q" placeholder="Rechercher dans la documentation…" aria-label="Rechercher un document"><div class="pk-list" id="pd-list"></div>
  <p class="muted small">Les documents viennent de l’onglet Documentation. Pour en ajouter un nouveau, déposez-le d’abord dans un de ses dossiers.</p></div>`;
  const render = () => {
    const words = norm(st.q).split(/\s+/).filter(Boolean);
    const list = S.documents.filter((d) => !already.includes(d.id) && (!words.length || words.every((w) => norm([d.titre, d.note, (d.tags || []).join(' '), folderLabel(d.dossierId)].join(' ')).includes(w))))
      .sort((a, b) => folderLabel(a.dossierId).localeCompare(folderLabel(b.dossierId), 'fr') || a.titre.localeCompare(b.titre, 'fr'));
    $('#pd-list').innerHTML = list.map((d) => `<button class="pk-item" data-pick="${d.id}"><span class="pk-th">${d.thumb ? `<img src="${d.thumb}" alt="">` : esc(d.kind === 'lien' ? 'Lien' : (KIND_LABEL[d.fileKind] || 'Doc'))}</span><span><strong>${esc(d.titre)}</strong><small>${I.folder} ${esc(folderLabel(d.dossierId))}</small></span></button>`).join('')
      || `<p class="muted" style="padding:10px 6px">${S.documents.length ? 'Aucun document ne correspond.' : 'La documentation est vide pour l’instant.'}</p>`;
  };
  render(); dlg2.showModal(); focusSearch($('#pd-q'));
  dlg2.oninput = (e) => { if (e.target.id === 'pd-q') { st.q = e.target.value; render(); } };
  dlg2.onchange = null;
  dlg2.onkeydown = (e) => { if (e.key === 'Enter' && e.target.id === 'pd-q') { const f = $('#pd-list .pk-item'); if (f) { e.preventDefault(); f.click(); } } };
  dlg2.onclick = (e) => {
    const pk = e.target.closest('[data-pick]'); if (pk) { dlg2.close(); onPick(pk.dataset.pick); return; }
    const b = e.target.closest('[data-act]'); if (b && b.dataset.act === 'close') dlg2.close();
  };
}
/* Export */
function prgDocHTML(pr, domKeys) {
  prgMigrate(pr);
  const an = S.settings.annees.find((a) => a.id === pr.anneeId); const p = periodesOf(an).find((x) => x.nom === pr.periode);
  const lv = activeLevels(); const weeks = [...pr.semaines].sort((a, b) => a.lundi.localeCompare(b.lundi));
  const fmtL = (iso) => premier(parseISO(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }));
  let body = prHead(`Progressions – période ${pr.periode}, année scolaire ${an.nom}`, p ? `Du ${fmtL(p.debut)} au ${fmtL(p.fin)}` : '');
  let any = false;
  for (const k of domKeys) {
    const d = PROGRAMME.find((x) => x.key === k); const D = pr.domaines[k] || {};
    const used = weeks.filter((w) => Object.values(D[w.id] || {}).some(prgCellFilled));
    const zones = PRG_BAS.map(([zk, t]) => { const z = ((pr.basDom || {})[k] || {})[zk] || {}; const docs = (z.docs || []).map(prgDocTitle).filter(Boolean).map(esc); return { t, html: `${nl2br(String(z.texte || '').trim())}${docs.length ? `${String(z.texte || '').trim() ? '<br>' : ''}<i>${docs.join(' ; ')}</i>` : ''}` }; });
    const zHas = zones.some((z) => z.html);
    if (domKeys.length > 1 && !used.length && !zHas) continue;
    any = true;
    const showWeeks = domKeys.length === 1 || used.length;
    body += pgDomHead(d);
    const ink = domInk(k);
    if (showWeeks) body += `<table class="pr-t pg-t"><thead><tr><th class="prg-sw" style="background:${mixHex(domCol(k), '#FFFFFF', 0.6)};color:${ink}">Semaine</th>${lv.map((l, i) => `<th style="background:${lvTint(k, i, true)};color:${ink}">${esc(l.code)} – ${esc(l.nom)}</th>`).join('')}</tr></thead><tbody>
    ${(domKeys.length > 1 ? used : weeks).map((w) => { const L = prgWeekLabel(w, p); return `<tr><td class="prg-sw" style="background:${mixHex(domCol(k), '#FFFFFF', 0.88)}"><b style="color:${ink}">S${weeks.indexOf(w) + 1}</b><br>${esc(L.range)}</td>${lv.map((l, i) => { const c = prgNorm((D[w.id] || {})[l.code]); return `<td style="background:${mixHex(domCol(k), '#FFFFFF', 0.93 - i * 0.06)}">${prgCellFilled(c) ? prgCellDocHTML(c) : ''}</td>`; }).join('')}</tr>`; }).join('')}
    </tbody></table>`;
    if (zHas) body += `<table class="pr-t pg-t prg-zt"><thead><tr>${zones.map((z) => `<th style="background:${mixHex(domCol(k), '#FFFFFF', 0.6)};color:${ink}">${esc(z.t)}</th>`).join('')}</tr></thead><tbody><tr>${zones.map((z) => `<td>${z.html}</td>`).join('')}</tr></tbody></table>`;
  }
  if (!any) body += '<p>Rien de saisi pour l’instant.</p>';
  return `<div class="pr">${body}</div>`;
}
function prgExportDialog(pr, an, p) {
  const dom = PROGRAMME.find((d) => d.key === S.ui.prg.dom);
  dlg.className = ''; dlg.style.width = 'min(500px, calc(100vw - 24px))';
  dlg.innerHTML = `<div class="dlg-head"><h2>Exporter la progression</h2><button class="icon-btn" data-act="close" aria-label="Fermer">${I.x}</button></div>
  <div class="dlg-body stack">
    <label class="radio"><input type="radio" name="px" value="un" checked> ${esc(dom.court)}, période ${esc(p.nom)}</label>
    <label class="radio"><input type="radio" name="px" value="tous"> Tous les domaines de la période ${esc(p.nom)} (les domaines vides sont omis)</label>
    <p class="muted small">Comptines, albums et projet artistique figurent sous chaque domaine.</p>
  </div>
  <div class="dlg-foot"><span class="spacer"></span><button class="btn" data-act="px-pdf">Exporter en PDF</button><button class="btn primary" data-act="px-word">Exporter en Word</button></div>`;
  dlg.showModal(); S.onDlgClose = null; dlg.oninput = dlg.onchange = dlg.onkeydown = null;
  dlg.onclick = async (e) => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    if (b.dataset.act === 'close') { dlg.close(); return; }
    const all = $('input[name=px]:checked', dlg).value === 'tous';
    await flushSaves(); const html = prgDocHTML(pr, all ? PROGRAMME.map((d) => d.key) : [dom.key]); dlg.close();
    if (b.dataset.act === 'px-word') { download(new Blob(['﻿', wordDoc('Progression', html)], { type: 'application/msword' }), `progression-${an.nom}-${p.nom}${all ? '' : '-' + dom.key}.doc`); toast('Fichier Word téléchargé. Word peut afficher un message sur le format : acceptez l’ouverture.'); }
    else { printHTML(html); toast('Dans la fenêtre d’impression, choisissez « Enregistrer au format PDF » comme imprimante.'); }
  };
}

/* =====================================================================
   Plan de classe : on dessine la pièce avec des formes, puis on y place les élèves.
   Unités : centimètres. Les élèves posés près d'une table la suivent quand on la déplace.
   ===================================================================== */
const PL_CAT = [
  { k: 'table', n: 'Table', f: 'rect', w: 120, h: 60, c: '#F1DFC4', g: 'Mobilier', seat: true, lab: '' },
  { k: 'table-ronde', n: 'Table ronde', f: 'ellipse', w: 110, h: 110, c: '#F1DFC4', g: 'Mobilier', seat: true, lab: '' },
  { k: 'table-hexa', n: 'Table hexagonale', f: 'hexa', w: 130, h: 115, c: '#F1DFC4', g: 'Mobilier', seat: true, lab: '' },
  { k: 'banc', n: 'Banc', f: 'rect', w: 160, h: 35, c: '#E8D3B0', g: 'Mobilier', seat: true, lab: '' },
  { k: 'bureau', n: 'Bureau', f: 'rect', w: 140, h: 70, c: '#D9CBB3', g: 'Mobilier', seat: true, lab: 'Bureau' },
  { k: 'meuble', n: 'Meuble', f: 'rect', w: 120, h: 40, c: '#E2DBCF', g: 'Mobilier', lab: 'Meuble' },
  { k: 'tableau', n: 'Tableau', f: 'rect', w: 200, h: 14, c: '#59647F', g: 'Mobilier', lab: '' },
  { k: 'lavabo', n: 'Lavabo', f: 'rect', w: 70, h: 45, c: '#CFE3F2', g: 'Mobilier', lab: 'Lavabo' },
  { k: 'regroupement', n: 'Coin regroupement', f: 'zone', w: 260, h: 200, c: '#DCE7F7', g: 'Coins', lab: 'Coin regroupement' },
  { k: 'lecture', n: 'Coin lecture', f: 'zone', w: 200, h: 150, c: '#F6E3EC', g: 'Coins', lab: 'Coin lecture' },
  { k: 'dinette', n: 'Coin dînette', f: 'zone', w: 200, h: 150, c: '#FBE9D8', g: 'Coins', lab: 'Coin dînette' },
  { k: 'construction', n: 'Coin construction', f: 'zone', w: 200, h: 150, c: '#E6E0F3', g: 'Coins', lab: 'Coin construction' },
  { k: 'peinture', n: 'Coin peinture', f: 'zone', w: 180, h: 140, c: '#FFF2C6', g: 'Coins', lab: 'Coin peinture' },
  { k: 'coin', n: 'Autre coin', f: 'zone', w: 200, h: 150, c: '#E4F1E8', g: 'Coins', lab: 'Coin' },
  { k: 'porte', n: 'Porte', f: 'porte', w: 90, h: 90, c: '#FFFFFF', g: 'Pièce', lab: '' },
  { k: 'fenetre', n: 'Fenêtre', f: 'rect', w: 150, h: 12, c: '#BFDDF2', g: 'Pièce', lab: '' },
  { k: 'mur', n: 'Mur', f: 'rect', w: 300, h: 15, c: '#8C8FA3', g: 'Pièce', lab: '' },
  { k: 'rect', n: 'Rectangle', f: 'rect', w: 120, h: 80, c: '#EDE7DC', g: 'Formes', lab: '' },
  { k: 'cercle', n: 'Cercle', f: 'ellipse', w: 100, h: 100, c: '#EDE7DC', g: 'Formes', lab: '' },
  { k: 'texte', n: 'Texte', f: 'texte', w: 160, h: 40, c: 'transparent', g: 'Formes', lab: 'Texte' },
];
const PL_COLORS = ['#F1DFC4', '#F5BCAE', '#B7DFC6', '#BBCFF4', '#F7E7A6', '#DCCCF0', '#F6CADB', '#CFE3F2', '#E2DBCF', '#FFFFFF', '#8C8FA3', '#59647F'];
const plCat = (k) => PL_CAT.find((c) => c.k === k) || PL_CAT[0];
const plDark = (hex) => { const h = String(hex || '').replace('#', ''); if (h.length !== 6) return false; const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)); return 0.299 * r + 0.587 * g + 0.114 * b < 140; };
const plRad = (d) => d * Math.PI / 180;

function newPlan(nom) {
  const an = anneeCourante();
  return { id: uid(), nom: nom || 'Ma classe', anneeId: an ? an.id : '', w: 900, h: 700, grille: true, aimant: true, taille: 22, elements: [], eleves: [], createdAt: Date.now(), updatedAt: Date.now() };
}
function plNorm(p) {
  p.elements = p.elements || []; p.eleves = p.eleves || [];
  p.w = +p.w || 900; p.h = +p.h || 700; p.taille = +p.taille || 22;
  if (p.grille === undefined) p.grille = true; if (p.aimant === undefined) p.aimant = true;
  if (!p.classe) p.eleves = p.eleves.filter((s) => S.eleves.some((e) => e.id === s.id));
  return p;
}
/* identifiant d'une place ; les anciennes n'en ont pas : un élève n'y avait qu'une place */
const plCle = (s) => s.k || s.id;
const plPlaces = (p, id) => p.eleves.filter((s) => s.id === id);
/* meuble ou coin où se trouve une place */
const plLieu = (p, s) => p.elements.find((x) => x.id === s.parent) || plSeatAt(p, s);
const plLieuNom = (el) => (!el ? 'sans table' : el.label ? `« ${el.label} »` : plCat(el.k).n.toLowerCase());
/* élèves encore à asseoir : aucune place, ou seulement dans des coins */
const plDebout = (p) => sortedEleves().filter((e) => plPlaces(p, e.id).every((s) => { const l = plLieu(p, s); return l && plCat(l.k).f === 'zone'; }));
/* Géométrie : point dans le repère d'une forme (tournée autour de son centre) */
function plCenter(el) { return { x: el.x + el.w / 2, y: el.y + el.h / 2 }; }
function plRot(pt, c, deg) { const a = plRad(deg), cs = Math.cos(a), sn = Math.sin(a), dx = pt.x - c.x, dy = pt.y - c.y; return { x: c.x + dx * cs - dy * sn, y: c.y + dx * sn + dy * cs }; }
function plLocal(el, pt) { return plRot(pt, plCenter(el), -(el.rot || 0)); }
function plSeatAt(p, pt) {
  /* la table la plus proche dont le contour (élargi de 40 cm) contient le point */
  let best = null, bd = Infinity;
  for (const el of p.elements) {
    if (!plCat(el.k).seat) continue;
    const l = plLocal(el, pt); const m = 40;
    if (l.x < el.x - m || l.x > el.x + el.w + m || l.y < el.y - m || l.y > el.y + el.h + m) continue;
    const c = plCenter(el); const d = Math.hypot(pt.x - c.x, pt.y - c.y);
    if (d < bd) { bd = d; best = el; }
  }
  /* sinon le coin qui contient le point (le dernier posé est au-dessus) */
  if (!best) for (const el of p.elements) { if (plCat(el.k).f !== 'zone') continue; const l = plLocal(el, pt); if (l.x >= el.x && l.x <= el.x + el.w && l.y >= el.y && l.y <= el.y + el.h) best = el; }
  return best;
}
/* Dessin SVG */
function plShapeSVG(el) {
  const cat = plCat(el.k); const f = cat.f; const { x, y, w, h } = el; const fill = el.c || cat.c;
  const stroke = plDark(fill) ? fill : mixHex(fill === 'transparent' ? '#FFFFFF' : fill, '#37405A', 0.45);
  switch (f) {
    case 'ellipse': return `<ellipse cx="${x + w / 2}" cy="${y + h / 2}" rx="${w / 2}" ry="${h / 2}" fill="${fill}" stroke="${stroke}" stroke-width="2.5"/>`;
    case 'hexa': return `<polygon points="${[[0.25, 0], [0.75, 0], [1, 0.5], [0.75, 1], [0.25, 1], [0, 0.5]].map(([a, b]) => `${x + a * w},${y + b * h}`).join(' ')}" fill="${fill}" stroke="${stroke}" stroke-width="2.5" stroke-linejoin="round"/>`;
    case 'zone': return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="18" fill="${fill}" stroke="${mixHex(fill, '#37405A', 0.35)}" stroke-width="2.5" stroke-dasharray="10 7"/>`;
    case 'porte': return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="transparent"/><path d="M${x} ${y}H${x + w}" stroke="#FFFDF8" stroke-width="10"/><path d="M${x} ${y}V${y + h}" stroke="#59647F" stroke-width="4"/><path d="M${x + w} ${y}A${w} ${h} 0 0 1 ${x} ${y + h}" fill="none" stroke="#59647F" stroke-width="2" stroke-dasharray="6 5"/>`;
    case 'texte': return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="transparent"/>`;
    default: return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${Math.min(6, w / 6, h / 6)}" fill="${fill}" stroke="${stroke}" stroke-width="2.5"/>`;
  }
}
function plLabelSVG(el) {
  const t = String(el.label || '').trim(); if (!t) return '';
  const cat = plCat(el.k); const c = plCenter(el); const fill = el.c || cat.c;
  let r = ((el.rot || 0) % 360 + 360) % 360; if (r > 90 && r < 270) r -= 180; /* texte toujours lisible */
  const side = Math.abs(Math.sin(plRad(r))) > 0.7;
  const room = side ? el.h : el.w; const fs = cat.f === 'texte' ? Math.max(14, Math.min(60, el.h * 0.7)) : Math.max(12, Math.min(cat.f === 'zone' ? 26 : 22, (side ? el.w : el.h) * 0.5, room / Math.max(4, t.length * 0.55)));
  const y = cat.f === 'zone' ? (side ? c.y : el.y + 14 + fs) : c.y + fs * 0.35;
  const col = cat.f === 'texte' ? '#37405A' : plDark(fill) ? '#FFFFFF' : mixHex(fill === 'transparent' ? '#FFFFFF' : fill, '#1E2433', 0.75);
  return `<text pointer-events="none" x="${c.x}" y="${cat.f === 'zone' && !side ? y : c.y + fs * 0.35}" font-size="${fs.toFixed(1)}" text-anchor="middle" fill="${col}" font-weight="${cat.f === 'zone' || cat.f === 'texte' ? 700 : 600}" transform="rotate(${r} ${c.x} ${c.y})">${esc(t)}</text>`;
}
function plStudentSVG(p, s, sel) {
  const e = plEleves(p).find((x) => x.id === s.id); if (!e) return '';
  const lv = levelOf(e.niveau); const col = lv ? lv.couleur : '#E2DBCF';
  const fs = p.taille; const t = e.prenom; const w = Math.max(fs * 1.6, t.length * fs * 0.56 + fs * 0.9); const h = fs * 1.55;
  return `<g data-st="${esc(s.id)}" data-sk="${esc(plCle(s))}" transform="translate(${s.x} ${s.y})" class="pl-st${sel ? ' sel' : ''}"><rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="${h / 2}" fill="${col}" stroke="${sel ? '#2E3650' : mixHex(col, '#37405A', 0.4)}" stroke-width="${sel ? 3.5 : 1.8}"/><text y="${fs * 0.36}" font-size="${fs}" text-anchor="middle" font-weight="700" fill="#2E3650">${esc(t)}</text></g>`;
}
function plSVG(p, { sel = null, print = false } = {}) {
  const pad = 30; const W = p.w, H = p.h;
  let grid = '';
  if (p.grille) { for (let x = 50; x < W; x += 50) grid += `M${x} 0V${H}`; for (let y = 50; y < H; y += 50) grid += `M0 ${y}H${W}`; }
  const els = p.elements.map((el) => `<g data-el="${esc(el.id)}" class="pl-el" transform="rotate(${el.rot || 0} ${el.x + el.w / 2} ${el.y + el.h / 2})">${plShapeSVG(el)}</g>`).join('');
  const labels = p.elements.map(plLabelSVG).join('');
  const sts = p.eleves.map((s) => plStudentSVG(p, s, sel && sel.k === 'st' && sel.id === plCle(s))).join('');
  let over = '';
  const se = sel && sel.k === 'el' && p.elements.find((e) => e.id === sel.id);
  if (se && !print) {
    const c = plCenter(se); const k = 1 / (S.ui.plZoom || 1);
    over = `<g transform="rotate(${se.rot || 0} ${c.x} ${c.y})" class="pl-over"><rect x="${se.x - 4}" y="${se.y - 4}" width="${se.w + 8}" height="${se.h + 8}" fill="none" stroke="#3E6CB0" stroke-width="2.5" stroke-dasharray="8 6"/>
      <line x1="${c.x}" y1="${se.y - 4}" x2="${c.x}" y2="${se.y - 46}" stroke="#3E6CB0" stroke-width="2"/>
      <circle data-h="rt" cx="${c.x}" cy="${se.y - 52}" r="${13 * Math.max(1, k)}" fill="#FFFFFF" stroke="#3E6CB0" stroke-width="3"/>
      <rect data-h="rs" x="${se.x + se.w - 10 * Math.max(1, k)}" y="${se.y + se.h - 10 * Math.max(1, k)}" width="${20 * Math.max(1, k)}" height="${20 * Math.max(1, k)}" rx="4" fill="#3E6CB0"/></g>`;
  }
  return `<svg ${print ? '' : 'id="pl-svg"'} xmlns="http://www.w3.org/2000/svg" viewBox="${-pad} ${-pad} ${W + pad * 2} ${H + pad * 2}" font-family="Andika, Lexend, Arial, sans-serif" style="width:100%;height:auto;display:block">
    <rect x="0" y="0" width="${W}" height="${H}" fill="#FFFFFF"/>${grid ? `<path d="${grid}" stroke="#E9E3D8" stroke-width="1.2" fill="none"/>` : ''}
    <rect x="0" y="0" width="${W}" height="${H}" fill="none" stroke="#37405A" stroke-width="8"/>
    ${els}${labels}${sts}${over}</svg>`;
}

/* Vue */
function plCurrent() {
  const list = S.plans || []; let p = list.find((x) => x.id === S.ui.planId);
  if (!p) { const an = anneeCourante(); const act = list.filter((x) => !x.classe); p = act.filter((x) => !an || x.anneeId === an.id).sort((a, b) => b.updatedAt - a.updatedAt)[0] || act[0] || list[0]; }
  if (p) S.ui.planId = p.id; return p ? plNorm(p) : null;
}
routes.plan = function viewPlan(id) {
  if (id) S.ui.planId = id;
  S.plans = S.plans || [];
  const p = plCurrent();
  if (!p) {
    main.innerHTML = `<header class="page-head"><h1>Plan de classe</h1></header>
      <div class="empty"><p>Dessinez votre classe avec des tables, des coins et des meubles, puis placez-y les élèves en les faisant glisser.</p>
      <button class="btn primary" data-act="pl-new">${I.plus} Créer le plan de la classe</button></div>`;
    main.onclick = (e) => { if (e.target.closest('[data-act=pl-new]')) plCreate(); };
    return;
  }
  S.ui.plSel = S.ui.plSel && S.ui.plSel.plan === p.id ? S.ui.plSel : null;
  const an = (S.settings.annees || []).find((a) => a.id === p.anneeId);
  const others = [...S.plans].sort((a, b) => String(b.anneeId).localeCompare(String(a.anneeId)) || a.nom.localeCompare(b.nom, 'fr'));
  const groups = [...PL_CAT.reduce((m, c) => m.set(c.g, [...(m.get(c.g) || []), c]), new Map())];
  main.innerHTML = `
  <header class="page-head">
    <div><h1>Plan de classe</h1><p class="muted small">${an ? esc(an.nom) + ' · ' : ''}${esc(String(p.w / 100).replace('.', ','))} m × ${esc(String(p.h / 100).replace('.', ','))} m</p></div>
    <div class="actions">
      ${S.plans.length > 1 ? `<select data-pl="choix" aria-label="Plan affiché">${others.map((x) => `<option value="${esc(x.id)}" ${x.id === p.id ? 'selected' : ''}>${esc(x.nom)}${x.classe ? esc(` (archivé${psArchive(x.classe) ? ', ' + psArchive(x.classe).nom : ''})`) : ''}</option>`).join('')}</select>` : ''}
      <button class="btn" data-act="pl-new">${I.plus} Nouveau plan</button>
      <button class="btn" data-act="pl-dup">${I.copy} Dupliquer</button>
      <button class="btn quiet danger" data-act="pl-del" aria-label="Supprimer le plan" title="Supprimer le plan">${I.trash}</button>
      <button class="btn primary" data-act="pl-pdf">Imprimer ou PDF</button>
    </div>
  </header>
  <div class="pl-tools" role="toolbar" aria-label="Ajouter une forme">
    ${groups.map(([g, cs]) => `<div class="pl-tg"><span class="pl-tgl">${esc(g)}</span>${cs.map((c) => `<button class="pl-tb" data-add="${c.k}" title="Ajouter : ${esc(c.n)}">${plIcon(c)}<span>${esc(c.n)}</span></button>`).join('')}</div>`).join('')}
  </div>
  <div class="pl-layout">
    <div class="pl-stage-wrap">
      <div class="pl-zoom"><button class="icon-btn" data-act="pl-undo" title="Annuler (Ctrl+Z)" aria-label="Annuler">↶</button><span class="spacer"></span><button class="icon-btn" data-act="pl-zo" aria-label="Dézoomer">−</button><button class="btn quiet small" data-act="pl-zf">Ajuster</button><button class="icon-btn" data-act="pl-zi" aria-label="Zoomer">+</button></div>
      <div class="pl-stage" id="pl-stage"></div>
      <p class="muted small pl-help">Cliquez sur une forme pour la modifier ; tirez le carré bleu pour la redimensionner, le rond pour la faire tourner. Glissez un prénom de la liste sur le plan ; un élève posé près d’une table ou dans un coin le suit quand il bouge.</p>
    </div>
    <aside class="pl-side"><div id="pl-props"></div><div id="pl-kids"></div></aside>
  </div>`;
  plDraw(p); plProps(p); plKids(p);
  plBind(p);
};
function plIcon(c) {
  const fill = c.c === 'transparent' ? '#FFFFFF' : c.c; const st = mixHex(fill, '#37405A', 0.45);
  const m = { rect: `<rect x="3" y="7" width="18" height="10" rx="2" fill="${fill}" stroke="${st}"/>`, ellipse: `<circle cx="12" cy="12" r="8" fill="${fill}" stroke="${st}"/>`, hexa: `<polygon points="7,4 17,4 22,12 17,20 7,20 2,12" fill="${fill}" stroke="${st}"/>`, zone: `<rect x="3" y="5" width="18" height="14" rx="4" fill="${fill}" stroke="${st}" stroke-dasharray="3 2"/>`, porte: `<path d="M5 4V20M5 4H19" stroke="#59647F" stroke-width="2"/><path d="M19 4A14 16 0 0 1 5 20" fill="none" stroke="#59647F" stroke-dasharray="2 2"/>`, texte: `<text x="12" y="17" font-size="15" text-anchor="middle" font-weight="700" fill="#37405A">T</text>` };
  const k = c.k === 'tableau' || c.k === 'fenetre' || c.k === 'mur' ? `<rect x="2" y="10" width="20" height="4" rx="1" fill="${fill}" stroke="${st}"/>` : m[c.f] || m.rect;
  return `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">${k}</svg>`;
}
function plDraw(p) {
  const st = $('#pl-stage'); if (!st) return;
  st.innerHTML = plSVG(p, { sel: S.ui.plSel });
  const z = S.ui.plZoom || 1; const svg = $('#pl-svg'); svg.style.width = (z * 100) + '%';
}
function plSelEl(p) { const s = S.ui.plSel; return s && s.k === 'el' ? p.elements.find((e) => e.id === s.id) : null; }
function plSelSt(p) { const s = S.ui.plSel; return s && s.k === 'st' ? p.eleves.find((e) => plCle(e) === s.id) : null; }
function plProps(p) {
  const box = $('#pl-props'); if (!box) return;
  const el = plSelEl(p); const sst = plSelSt(p);
  if (el) {
    const cat = plCat(el.k);
    box.innerHTML = `<div class="pl-card"><div class="pl-card-h"><h2>${esc(cat.n)}</h2><button class="icon-btn" data-act="pl-unsel" aria-label="Fermer">${I.x}</button></div>
      <label class="field"><span>Texte affiché</span><input data-pf="label" value="${esc(el.label || '')}" placeholder="${cat.seat ? 'Ex. : Table des bleus' : 'Aucun'}"></label>
      ${cat.f === 'texte' ? '' : `<div class="field"><span>Couleur</span><div class="pl-sw">${PL_COLORS.map((c) => `<button data-act="pl-col" data-c="${c}" style="--c:${c}" aria-label="Couleur ${c}" aria-pressed="${(el.c || cat.c) === c}"></button>`).join('')}</div></div>`}
      <div class="pl-2"><label class="field"><span>Largeur (cm)</span><input type="number" min="5" step="5" data-pf="w" value="${Math.round(el.w)}"></label><label class="field"><span>${cat.f === 'texte' ? 'Hauteur' : 'Profondeur'} (cm)</span><input type="number" min="5" step="5" data-pf="h" value="${Math.round(el.h)}"></label></div>
      <div class="field"><span>Rotation : ${Math.round(el.rot || 0)}°</span><div class="pl-rot"><button class="btn small" data-act="pl-r" data-d="-90">↺ 90°</button><button class="btn small" data-act="pl-r" data-d="-15">↺ 15°</button><button class="btn small" data-act="pl-r" data-d="15">↻ 15°</button><button class="btn small" data-act="pl-r" data-d="90">↻ 90°</button></div></div>
      ${cat.f === 'zone' && !p.classe && S.eleves.length ? '<div class="actions"><button class="btn small" data-act="pl-coin">Placer toute la classe dans ce coin</button></div>' : ''}
      <div class="actions wrap"><button class="btn small" data-act="pl-front">Devant</button><button class="btn small" data-act="pl-back">Derrière</button><button class="btn small" data-act="pl-dupel">${I.copy} Dupliquer</button><button class="btn small quiet danger" data-act="pl-delel">${I.trash} Supprimer</button></div></div>`;
  } else if (sst) {
    const e = plEleves(p).find((x) => x.id === sst.id) || {}; const lv = levelOf(e.niveau); const par = plLieu(p, sst); const np = plPlaces(p, sst.id);
    box.innerHTML = `<div class="pl-card"><div class="pl-card-h"><h2>${esc(e.prenom || '')}</h2><button class="icon-btn" data-act="pl-unsel" aria-label="Fermer">${I.x}</button></div>
      <p class="muted">${lv ? esc(lv.nom) : ''}${par ? ` · ${esc(plLieuNom(par))}` : ''}</p>
      ${np.length > 1 ? `<p class="small">${np.length} places sur ce plan : ${esc(np.map((x) => plLieuNom(plLieu(p, x))).join(', '))}.</p>` : ''}
      <div class="actions"><button class="btn small quiet danger" data-act="pl-unplace">${np.length > 1 ? 'Retirer cette place' : 'Retirer du plan'}</button></div></div>`;
  } else {
    box.innerHTML = `<div class="pl-card"><h2>Le plan</h2>
      <label class="field"><span>Nom</span><input data-pp="nom" value="${esc(p.nom)}"></label>
      <div class="pl-2"><label class="field"><span>Largeur (m)</span><input type="number" min="2" max="40" step="0.1" data-pp="w" value="${p.w / 100}"></label><label class="field"><span>Profondeur (m)</span><input type="number" min="2" max="40" step="0.1" data-pp="h" value="${p.h / 100}"></label></div>
      <label class="field"><span>Taille des prénoms</span><input type="range" min="14" max="40" step="1" data-pp="taille" value="${p.taille}"></label>
      <label class="check"><input type="checkbox" data-pp="grille" ${p.grille ? 'checked' : ''}> Quadrillage (carreaux de 50 cm)</label>
      <label class="check"><input type="checkbox" data-pp="aimant" ${p.aimant ? 'checked' : ''}> Aligner sur des pas de 10 cm</label></div>`;
  }
}
function plKids(p) {
  const box = $('#pl-kids'); if (!box) return;
  if (p.classe) { box.innerHTML = '<div class="pl-card"><h2>Plan archivé</h2><p class="muted">C’est le plan d’une ancienne classe. Dupliquez-le pour réutiliser la pièce et les meubles avec vos élèves actuels.</p></div>'; return; }
  if (!S.eleves.length) { box.innerHTML = '<div class="pl-card"><h2>Élèves</h2><p class="muted">Ajoutez d’abord vos élèves dans <a href="#etiquettes">Élèves et étiquettes</a>.</p></div>'; return; }
  const placed = new Set(p.eleves.map((s) => s.id)); const left = plDebout(p).length; const nb = (id) => plPlaces(p, id).length;
  const lv = activeLevels();
  box.innerHTML = `<div class="pl-card"><div class="pl-card-h"><h2>Élèves</h2><span class="muted small">${placed.size} placé${placed.size > 1 ? 's' : ''} sur ${S.eleves.length}</span></div>
    ${left && p.elements.some((e) => plCat(e.k).seat) ? `<button class="btn small" data-act="pl-auto">${left === 1 ? 'Placer 1 élève' : `Placer ${left} élèves`} autour des tables</button>` : ''}
    ${p.eleves.length ? '<button class="btn small quiet" data-act="pl-clear">Retirer tous les élèves</button>' : ''}
    ${lv.map((l) => { const list = sortedEleves().filter((e) => e.niveau === l.code); if (!list.length) return ''; return `<div class="pl-lv"><h3><i style="--c:${esc(l.couleur)}"></i>${esc(l.nom)}</h3><div class="pl-chips">${list.map((e) => `<button class="pl-chip${placed.has(e.id) ? ' on' : ''}" data-kid="${esc(e.id)}" style="--c:${esc(l.couleur)}" title="${placed.has(e.id) ? 'Déjà placé : cliquez pour le retrouver, glissez pour lui donner une autre place' : 'Glissez sur le plan'}">${esc(e.prenom)}${nb(e.id) > 1 ? ' ×' + nb(e.id) : placed.has(e.id) ? ' ✓' : ''}</button>`).join('')}</div></div>`; }).join('')}
    <p class="muted small">Glissez un prénom sur le plan, autant de fois que nécessaire : par exemple au coin regroupement, puis à une table. Pour changer une place, déplacez le prénom sur le plan ; pour la retirer, glissez-le hors de la pièce.</p></div>`;
}
/* Historique pour « Annuler » */
function plSnap(p) {
  const u = S.ui.plUndo && S.ui.plUndo.id === p.id ? S.ui.plUndo : (S.ui.plUndo = { id: p.id, stack: [] });
  u.stack.push(JSON.stringify({ elements: p.elements, eleves: p.eleves, w: p.w, h: p.h }));
  if (u.stack.length > 60) u.stack.shift();
}
function plSave(p) { saveSoon('plans', p); }
async function plCreate(copyOf) {
  const p = copyOf ? { ...JSON.parse(JSON.stringify(copyOf)), id: uid(), nom: copyOf.nom + ' (copie)', createdAt: Date.now(), updatedAt: Date.now() } : newPlan(S.plans.length ? 'Nouveau plan' : 'Ma classe');
  delete p.classe; if (copyOf && copyOf.classe) { const an = anneeCourante(); p.anneeId = an ? an.id : ''; p.eleves = p.eleves.filter((s) => S.eleves.some((e) => e.id === s.id)); }
  if (copyOf) { const map = new Map(); p.elements.forEach((e) => { const n = uid(); map.set(e.id, n); e.id = n; }); p.eleves.forEach((s) => { s.parent = map.get(s.parent) || null; }); }
  S.plans.push(p); await DB.put('plans', p); S.ui.planId = p.id; S.ui.plSel = null;
  if (location.hash === '#plan/' + p.id) routes.plan(p.id); else location.hash = '#plan/' + encodeURIComponent(p.id);
}
function plAdd(p, k) {
  const cat = plCat(k); plSnap(p);
  const n = p.elements.filter((e) => e.k === k).length;
  const el = { id: uid(), k, x: Math.round((p.w - cat.w) / 2 + (n % 6) * 30), y: Math.round((p.h - cat.h) / 2 + (n % 6) * 30), w: cat.w, h: cat.h, rot: 0, c: cat.c, label: cat.seat && k !== 'bureau' ? '' : cat.lab };
  if (cat.f === 'zone') p.elements.unshift(el); else p.elements.push(el);
  S.ui.plSel = { plan: p.id, k: 'el', id: el.id };
  plSave(p); plDraw(p); plProps(p);
}
function plAuto(p) {
  /* répartit les élèves non placés autour des tables, niveau par niveau */
  const kids = plDebout(p); if (!kids.length) return;
  plSnap(p);
  const tables = p.elements.filter((e) => plCat(e.k).seat && e.k !== 'bureau');
  const fs = p.taille; const avg = kids.reduce((n, k) => n + k.prenom.length, 0) / kids.length;
  const chipW = avg * fs * 0.56 + fs * 0.9 + 10; const off = fs * 1.05;
  for (const t of tables) {
    const c = plCenter(t); const f = plCat(t.k).f; const spots = [];
    if (f === 'rect') {
      /* le long des deux grands côtés (et des petits s'ils sont assez larges) */
      const long = t.w >= t.h; const L = long ? t.w : t.h, S2 = long ? t.h : t.w;
      const n = Math.max(1, Math.floor(L / chipW));
      for (const side of [-1, 1]) for (let i = 0; i < n; i++) { const u = -L / 2 + L * (i + 0.5) / n; const v = side * (S2 / 2 + off); spots.push(long ? { x: c.x + u, y: c.y + v } : { x: c.x + v, y: c.y + u }); }
      if (S2 >= chipW * 0.9) for (const side of [-1, 1]) { const u = side * (L / 2 + chipW / 2 + 4); spots.push(long ? { x: c.x + u, y: c.y } : { x: c.x, y: c.y + u }); }
    } else {
      const rx = t.w / 2 + off, ry = t.h / 2 + off; const per = Math.PI * (3 * (rx + ry) - Math.sqrt((3 * rx + ry) * (rx + 3 * ry)));
      const n = Math.max(2, Math.floor(per / (chipW * 0.95)));
      for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * 2 * Math.PI - Math.PI / 2; spots.push({ x: c.x + rx * Math.cos(a), y: c.y + ry * Math.sin(a) }); }
    }
    const taken = p.eleves.filter((s) => s.parent === t.id);
    for (const sp of spots) {
      if (!kids.length) break;
      const pt = plRot(sp, c, t.rot || 0);
      if (taken.some((s) => Math.hypot(s.x - pt.x, s.y - pt.y) < chipW * 0.8)) continue;
      const k = kids.shift(); const s = { id: k.id, k: uid(), x: Math.round(pt.x), y: Math.round(pt.y), parent: t.id }; p.eleves.push(s); taken.push(s);
    }
  }
  if (kids.length) toast(`${plural(kids.length, 'élève n’a', 'élèves n’ont')} pas trouvé de place : ajoutez une table.`);
  plSave(p); plDraw(p); plKids(p);
}
/* place toute la classe dans un coin, en rangées ; ceux qui y sont déjà gardent leur place */
function plRemplirCoin(p, el) {
  const la = new Set(p.eleves.filter((s) => { const l = plLieu(p, s); return l && l.id === el.id; }).map((s) => s.id)); const kids = sortedEleves().filter((e) => !la.has(e.id));
  if (!kids.length) { toast('Toute la classe est déjà dans ce coin.'); return; }
  plSnap(p); const fs = p.taille; const larg = (e) => Math.max(fs * 1.6, e.prenom.length * fs * 0.56 + fs * 0.9); const W = Math.max(...kids.map(larg)) + 8, H = fs * 1.55 + 8;
  const haut = el.label ? 46 : 8; const nc = Math.max(1, Math.floor((el.w - 12) / W)), nl = Math.max(1, Math.floor((el.h - haut - 8) / H)); const c = plCenter(el); const pris = p.eleves.filter((s) => la.has(s.id));
  for (let i = 0; i < nc * nl && kids.length; i++) {
    const pt = plRot({ x: el.x + el.w * ((i % nc) + 0.5) / nc, y: el.y + haut + (el.h - haut - 8) * (Math.floor(i / nc) + 0.5) / nl }, c, el.rot || 0);
    if (pris.some((s) => Math.abs(s.x - pt.x) < W * 0.8 && Math.abs(s.y - pt.y) < H * 0.8)) continue;
    p.eleves.push({ id: kids.shift().id, k: uid(), x: Math.round(pt.x), y: Math.round(pt.y), parent: el.id });
  }
  if (kids.length) toast(`${plural(kids.length, 'élève n’a', 'élèves n’ont')} pas trouvé de place : agrandissez le coin ou réduisez la taille des prénoms, puis recommencez.`);
  plSave(p); plDraw(p); plProps(p); plKids(p);
}
function plPrintHTML(p) {
  const an = (S.settings.annees || []).find((a) => a.id === p.anneeId);
  const lv = activeLevels().filter((l) => p.eleves.some((s) => (plEleves(p).find((e) => e.id === s.id) || {}).niveau === l.code));
  return `<div class="pr jx">${prHead('Plan de classe', [p.nom, an && an.nom].filter(Boolean).join(' · '))}
    <div class="pl-print">${plSVG(p, { print: true })}</div>
    ${lv.length ? `<p class="pa-leg">${lv.map((l) => `<span class="pa-pill" style="background:${esc(l.couleur)}">${esc(l.code)}</span> ${esc(l.nom)}`).join(' &nbsp; ')}</p>` : ''}</div>`;
}
function plBind(p) {
  const svgPt = (e) => { const svg = $('#pl-svg'); const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY; return pt.matrixTransform(svg.getScreenCTM().inverse()); };
  const snap = (v) => (p.aimant ? Math.round(v / 10) * 10 : Math.round(v));
  const stage = $('#pl-stage');
  let drag = null;
  stage.onpointerdown = (e) => {
    if (e.button > 0) return;
    const svg = $('#pl-svg'); if (!svg) return;
    const P = svgPt(e); const h = e.target.closest('[data-h]'); const st = e.target.closest('[data-st]'); const g = e.target.closest('[data-el]');
    const el = plSelEl(p);
    if (h && el) drag = { mode: h.dataset.h, el, start: P, snap0: JSON.stringify(el) };
    else if (st) { const s = p.eleves.find((x) => plCle(x) === st.dataset.sk); S.ui.plSel = { plan: p.id, k: 'st', id: plCle(s) }; drag = { mode: 'st', s, start: P, o: { x: s.x, y: s.y } }; }
    else if (g) { const it = p.elements.find((x) => x.id === g.dataset.el); S.ui.plSel = { plan: p.id, k: 'el', id: it.id }; drag = { mode: 'move', el: it, start: P, o: { x: it.x, y: it.y }, kids: p.eleves.filter((s) => s.parent === it.id).map((s) => ({ s, x: s.x, y: s.y })) }; }
    else { S.ui.plSel = null; plDraw(p); plProps(p); return; }
    drag.before = JSON.stringify({ elements: p.elements, eleves: p.eleves, w: p.w, h: p.h }); drag.moved = false;
    stage.setPointerCapture(e.pointerId); S.ui.plBusy = true;
    plDraw(p); plProps(p); e.preventDefault();
  };
  stage.onpointermove = (e) => {
    if (!drag) return;
    const P = svgPt(e); const dx = P.x - drag.start.x, dy = P.y - drag.start.y;
    if (!drag.moved && Math.hypot(dx, dy) < 3) return;
    drag.moved = true;
    if (drag.mode === 'move') {
      const nx = snap(drag.o.x + dx), ny = snap(drag.o.y + dy); const rx = nx - drag.o.x, ry = ny - drag.o.y;
      drag.el.x = nx; drag.el.y = ny; for (const k of drag.kids) { k.s.x = k.x + rx; k.s.y = k.y + ry; }
    } else if (drag.mode === 'st') { drag.s.x = Math.round(drag.o.x + dx); drag.s.y = Math.round(drag.o.y + dy); }
    else if (drag.mode === 'rt') {
      const el = drag.el; const c = plCenter(el); let a = Math.atan2(P.y - c.y, P.x - c.x) * 180 / Math.PI + 90;
      a = Math.round(a / 15) * 15; a = ((a % 360) + 360) % 360; const da = a - (el.rot || 0);
      for (const s of p.eleves.filter((x) => x.parent === el.id)) { const r = plRot(s, c, da); s.x = Math.round(r.x); s.y = Math.round(r.y); }
      el.rot = a;
    } else if (drag.mode === 'rs') {
      const el = drag.el; const o = JSON.parse(drag.snap0); const c0 = plCenter(o); const a = plRad(o.rot || 0);
      const Q = plRot({ x: o.x, y: o.y }, c0, o.rot || 0); /* coin opposé, fixe */
      const vx = (P.x - Q.x) * Math.cos(-a) - (P.y - Q.y) * Math.sin(-a); const vy = (P.x - Q.x) * Math.sin(-a) + (P.y - Q.y) * Math.cos(-a);
      const w = Math.max(10, snap(vx)), hh = Math.max(5, snap(vy));
      const nc = { x: Q.x + (w / 2) * Math.cos(a) - (hh / 2) * Math.sin(a), y: Q.y + (w / 2) * Math.sin(a) + (hh / 2) * Math.cos(a) };
      el.w = w; el.h = hh; el.x = Math.round(nc.x - w / 2); el.y = Math.round(nc.y - hh / 2);
    }
    plDraw(p);
  };
  const end = (e) => {
    if (!drag) return;
    const d = drag; drag = null; S.ui.plBusy = false;
    try { stage.releasePointerCapture(e.pointerId); } catch (err) { /* */ }
    if (!d.moved) { plDraw(p); plProps(p); return; }
    const u = S.ui.plUndo && S.ui.plUndo.id === p.id ? S.ui.plUndo : (S.ui.plUndo = { id: p.id, stack: [] }); u.stack.push(d.before);
    if (d.mode === 'st') {
      const s = d.s;
      if (s.x < -40 || s.y < -40 || s.x > p.w + 40 || s.y > p.h + 40) { p.eleves = p.eleves.filter((x) => x !== s); S.ui.plSel = null; plKids(p); }
      else { const t = plSeatAt(p, s); s.parent = t ? t.id : null; }
    }
    plSave(p); plDraw(p); plProps(p);
  };
  stage.onpointerup = end; stage.onpointercancel = end;

  /* glisser un prénom de la liste vers le plan (souris ou doigt) */
  const side = $('.pl-side');
  side.onpointerdown = (e) => {
    const chip = e.target.closest('[data-kid]'); if (!chip || e.button > 0) return;
    const id = chip.dataset.kid; const e0 = { x: e.clientX, y: e.clientY }; let ghost = null;
    chip.setPointerCapture(e.pointerId);
    const mv = (ev) => {
      if (!ghost && Math.hypot(ev.clientX - e0.x, ev.clientY - e0.y) < 6) return;
      if (!ghost) { ghost = chip.cloneNode(true); ghost.classList.add('pl-ghost'); document.body.appendChild(ghost); }
      ghost.style.left = ev.clientX + 'px'; ghost.style.top = ev.clientY + 'px';
    };
    const up = (ev) => {
      chip.removeEventListener('pointermove', mv); chip.removeEventListener('pointerup', up); chip.removeEventListener('pointercancel', up);
      try { chip.releasePointerCapture(ev.pointerId); } catch (err) { /* */ }
      if (!ghost) { /* simple clic : retrouver l'élève sur le plan */ const l = plPlaces(p, id); if (l.length) { const i = l.findIndex((x) => S.ui.plSel && S.ui.plSel.id === plCle(x)); const c = plCle(l[(i + 1) % l.length]); S.ui.plSel = { plan: p.id, k: 'st', id: c }; plDraw(p); plProps(p); const g = $(`#pl-svg [data-sk="${CSS.escape(c)}"]`); if (g && g.scrollIntoView) g.scrollIntoView({ block: 'center', inline: 'center', behavior: 'smooth' }); } return; }
      ghost.remove();
      const over = document.elementFromPoint(ev.clientX, ev.clientY); if (!over || !over.closest('#pl-stage')) return;
      const P = svgPt(ev); plSnap(p);
      const pt = { x: Math.round(Math.max(0, Math.min(p.w, P.x))), y: Math.round(Math.max(0, Math.min(p.h, P.y))) }; const t = plSeatAt(p, pt);
      /* chaque dépôt ajoute une place ; déjà à cette table ou dans ce coin : il y change seulement de place */
      let s = t && plPlaces(p, id).find((x) => { const l = plLieu(p, x); return l && l.id === t.id; }); if (!s) { s = { id, k: uid() }; p.eleves.push(s); }
      Object.assign(s, pt, { parent: t ? t.id : null });
      S.ui.plSel = { plan: p.id, k: 'st', id: plCle(s) }; plSave(p); plDraw(p); plProps(p); plKids(p);
    };
    chip.addEventListener('pointermove', mv); chip.addEventListener('pointerup', up); chip.addEventListener('pointercancel', up);
    e.preventDefault();
  };

  main.onclick = async (e) => {
    const add = e.target.closest('[data-add]'); if (add) { plAdd(p, add.dataset.add); return; }
    const b = e.target.closest('[data-act]'); if (!b) return;
    const el = plSelEl(p);
    switch (b.dataset.act) {
      case 'pl-new': plCreate(); break;
      case 'pl-dup': plCreate(p); toast('Plan dupliqué.'); break;
      case 'pl-del':
        if (!confirm(`Mettre le plan « ${p.nom} » à la corbeille ? Vous pourrez le restaurer pendant 30 jours.`)) break;
        await flushSaves(); await corbeilleMettre({ type: 'Plan de classe', titre: p.nom, objets: [{ st: 'plans', o: p }] }); S.plans = S.plans.filter((x) => x !== p); await DB.del('plans', p.id); S.ui.planId = null; location.hash = '#plan'; routes.plan(); break;
      case 'pl-pdf': await flushSaves(); printHTML(plPrintHTML(p)); break;
      case 'pl-undo': {
        const u = S.ui.plUndo && S.ui.plUndo.id === p.id && S.ui.plUndo.stack.pop();
        if (!u) { toast('Rien à annuler.'); break; }
        Object.assign(p, JSON.parse(u)); S.ui.plSel = null; plSave(p); plDraw(p); plProps(p); plKids(p); break;
      }
      case 'pl-zi': S.ui.plZoom = Math.min(3, (S.ui.plZoom || 1) * 1.25); plDraw(p); break;
      case 'pl-zo': S.ui.plZoom = Math.max(0.5, (S.ui.plZoom || 1) / 1.25); plDraw(p); break;
      case 'pl-zf': S.ui.plZoom = 1; plDraw(p); break;
      case 'pl-unsel': S.ui.plSel = null; plDraw(p); plProps(p); break;
      case 'pl-col': if (el) { plSnap(p); el.c = b.dataset.c; plSave(p); plDraw(p); plProps(p); } break;
      case 'pl-r': if (el) {
        plSnap(p); const c = plCenter(el); const d = +b.dataset.d;
        for (const s of p.eleves.filter((x) => x.parent === el.id)) { const r = plRot(s, c, d); s.x = Math.round(r.x); s.y = Math.round(r.y); }
        el.rot = (((el.rot || 0) + d) % 360 + 360) % 360; plSave(p); plDraw(p); plProps(p);
      } break;
      case 'pl-front': if (el) { plSnap(p); p.elements = [...p.elements.filter((x) => x !== el), el]; plSave(p); plDraw(p); } break;
      case 'pl-back': if (el) { plSnap(p); p.elements = [el, ...p.elements.filter((x) => x !== el)]; plSave(p); plDraw(p); } break;
      case 'pl-dupel': if (el) {
        plSnap(p); const n = { ...el, id: uid(), x: el.x + 30, y: el.y + 30 }; p.elements.splice(p.elements.indexOf(el) + 1, 0, n);
        S.ui.plSel = { plan: p.id, k: 'el', id: n.id }; plSave(p); plDraw(p); plProps(p);
      } break;
      case 'pl-delel': if (el) {
        plSnap(p); p.elements = p.elements.filter((x) => x !== el); p.eleves.forEach((s) => { if (s.parent === el.id) s.parent = null; });
        S.ui.plSel = null; plSave(p); plDraw(p); plProps(p);
      } break;
      case 'pl-unplace': { const s = plSelSt(p); if (s) { plSnap(p); p.eleves = p.eleves.filter((x) => x !== s); S.ui.plSel = null; plSave(p); plDraw(p); plProps(p); plKids(p); } break; }
      case 'pl-clear': if (confirm('Retirer tous les élèves du plan ? Les formes restent en place.')) { plSnap(p); p.eleves = []; S.ui.plSel = null; plSave(p); plDraw(p); plProps(p); plKids(p); } break;
      case 'pl-auto': plAuto(p); break;
      case 'pl-coin': if (el) plRemplirCoin(p, el); break;
    }
  };
  let typing = null;
  main.oninput = (e) => {
    const t = e.target; const el = plSelEl(p);
    if (t.dataset.pf && el) {
      if (typing !== el.id + t.dataset.pf) { plSnap(p); typing = el.id + t.dataset.pf; }
      if (t.dataset.pf === 'label') el.label = t.value;
      else { const v = Math.max(5, Math.min(4000, +t.value || 0)); if (v) { const c = plCenter(el); el[t.dataset.pf] = v; el.x = Math.round(c.x - el.w / 2); el.y = Math.round(c.y - el.h / 2); } }
      plSave(p); plDraw(p); return;
    }
    if (t.dataset.pp) {
      const k = t.dataset.pp;
      if (k === 'nom') { p.nom = t.value; const o = $(`select[data-pl=choix] option[value="${CSS.escape(p.id)}"]`); if (o) o.textContent = t.value; }
      else if (k === 'w' || k === 'h') { const v = Math.round((parseFloat(String(t.value).replace(',', '.')) || 0) * 100); if (v >= 200 && v <= 4000) p[k] = v; else return; }
      else if (k === 'taille') p.taille = +t.value;
      else p[k] = t.checked;
      plSave(p); plDraw(p);
    }
  };
  main.onchange = (e) => {
    const t = e.target;
    if (t.dataset.pl === 'choix') { S.ui.plSel = null; location.hash = '#plan/' + encodeURIComponent(t.value); return; }
    if (t.dataset.pf || t.dataset.pp) { typing = null; if (t.dataset.pp === 'w' || t.dataset.pp === 'h') routes.plan(); else plProps(p); }
  };
}
document.addEventListener('keydown', (e) => {
  if (currentRoute()[0] !== 'plan' || dlg.open || dlg2.open) return;
  if (e.target.closest && e.target.closest('input, textarea, select, [contenteditable]')) return;
  const p = plCurrent(); if (!p) return;
  const el = plSelEl(p); const s = plSelSt(p);
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); $('[data-act=pl-undo]').click(); return; }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd' && el) { e.preventDefault(); $('[data-act=pl-dupel]').click(); return; }
  if ((e.key === 'Delete' || e.key === 'Backspace') && (el || s)) { e.preventDefault(); $(el ? '[data-act=pl-delel]' : '[data-act=pl-unplace]').click(); return; }
  const mv = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
  if (mv && (el || s)) {
    e.preventDefault(); const st = e.shiftKey ? 50 : 10; plSnap(p);
    if (el) { el.x += mv[0] * st; el.y += mv[1] * st; for (const k of p.eleves.filter((x) => x.parent === el.id)) { k.x += mv[0] * st; k.y += mv[1] * st; } }
    else { s.x += mv[0] * st; s.y += mv[1] * st; }
    plSave(p); plDraw(p);
  }
  if (e.key === 'Escape' && (el || s)) { S.ui.plSel = null; plDraw(p); plProps(p); }
});

/* =====================================================================
   Matériel de la semaine : tiré des fiches des ateliers planifiés, à cocher.
   Les coches et les ajouts sont rangés à part (une fiche par semaine, store « materiels »),
   pour qu'une coche sur l'iPad ne gêne jamais une modification de la planification.
   ===================================================================== */
const matId = (lundi) => 'mat-' + lundi;
function matRec(lundi, create) {
  let r = S.materiels.find((x) => x.id === matId(lundi));
  if (!r && create) { r = { id: matId(lundi), lundi, coches: {}, extras: [], createdAt: Date.now(), updatedAt: Date.now() }; S.materiels.push(r); }
  if (r) { r.coches = r.coches || {}; r.extras = r.extras || []; }
  return r;
}
/* Une ligne du champ « matériel » = un élément ; les virgules séparent aussi, sauf entre parenthèses */
function matLines(txt) {
  const out = [];
  for (let l of String(txt || '').split(/\r?\n|;|•/)) {
    l = l.replace(/^\s*[-–*·]\s*/, '').trim(); if (!l) continue;
    let depth = 0, cur = '';
    for (const ch of l) {
      if (ch === '(') depth++; if (ch === ')') depth = Math.max(0, depth - 1);
      if (ch === ',' && !depth) { if (cur.trim()) out.push(cur.trim()); cur = ''; } else cur += ch;
    }
    if (cur.trim()) out.push(cur.trim());
  }
  return out.map((x) => x[0].toUpperCase() + x.slice(1));
}
const matKey = (aid, line) => aid + '|' + norm(line).replace(/\s+/g, ' ').trim();
const dayShort = (p, d) => fmtShort(planDayISO(p, d)).split(' ')[0].toLowerCase();
/* Ateliers de la semaine, avec leurs jours, niveaux et encadrements */
function matUses(p) {
  const m = new Map();
  for (const d of [...p.jours].sort((a, b) => a - b)) for (const t of p.tranches) for (const en of p.cells[pKey(t.id, d)] || []) {
    const a = findAtelier(en.atelierId); if (!a) continue;
    const x = m.get(a.id) || { a, uses: [] }; x.uses.push({ d, niveau: en.niveau, enc: en.encadrement || '' }); m.set(a.id, x);
  }
  return [...m.values()].sort((x, y) => x.uses[0].d - y.uses[0].d || x.a.titre.localeCompare(y.a.titre, 'fr'));
}
function matItems(p) {
  const out = [];
  for (const x of matUses(p)) for (const texte of matLines(x.a.materiel)) out.push({ key: matKey(x.a.id, texte), texte, a: x.a, uses: x.uses, first: x.uses[0].d });
  return out;
}
const lvTag = (n) => (n === 'tous' ? 'Tous' : n);
function matDayTodo(iso) {
  const p = planOfWeek(mondayOf(iso)); if (!p) return null;
  const d = parseISO(iso).getDay(); if (!(p.jours || []).includes(d)) return null;
  const rec = matRec(p.lundi); const items = matItems(p).filter((it) => it.first === d);
  if (!items.length) return null;
  return { p, total: items.length, reste: items.filter((it) => !(rec && rec.coches[it.key])).length };
}
function matDefaultMonday() {
  const t = todayISO(); const wd = parseISO(t).getDay();
  return mondayOf(wd === 6 ? addDays(t, 2) : wd === 0 ? addDays(t, 1) : t);
}
function matBox(on, text, note, attrs) {
  return `<button type="button" class="mt-ck${on ? ' on' : ''}" role="checkbox" aria-checked="${on}" ${attrs}><span class="mt-box" aria-hidden="true">${on ? '✓' : ''}</span><span class="mt-lab"><span class="mt-t">${text}</span>${note ? `<small>${note}</small>` : ''}</span></button>`;
}
const fmtDMc = (iso) => premier(parseISO(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }));
routes.materiel = function viewMateriel() {
  const [, l, mode, jour] = currentRoute();
  const lundi = isISO(l) ? mondayOf(l) : matDefaultMonday();
  if (mode === 'jour' || mode === 'atelier') S.ui.matVue = mode;
  const vue = S.ui.matVue || 'atelier';
  const focus = mode === 'jour' && isISO(jour) ? jour : '';
  const p = planOfWeek(lundi); const rec = matRec(lundi);
  const items = p ? matItems(p) : []; const extras = rec ? rec.extras : [];
  const prev = matRec(addDays(lundi, -7)); const reports = prev ? prev.extras.filter((x) => !x.fait) : [];
  const isOn = (k) => !!(rec && rec.coches[k]);
  const total = items.length + extras.length; const prets = items.filter((it) => isOn(it.key)).length + extras.filter((x) => x.fait).length;
  const last = Math.max(0, ...Object.values((rec && rec.coches) || {}), ...extras.map((x) => x.fait || 0));
  const hide = !!S.ui.matHide;
  const nav = (dl, txt, cur) => `<a class="btn${cur ? ' cur' : ''}" href="#materiel/${addDays(lundi, dl)}${vue === 'jour' ? '/jour' : ''}">${txt}</a>`;
  let body;
  if (!p) body = `<div class="empty"><p>Aucune planification pour la semaine du ${esc(fmtDM(lundi))}. Le matériel vient des ateliers planifiés.</p><a class="btn primary" href="#planification">Ouvrir la planification</a></div>`;
  else if (!items.length && !matUses(p).length) body = '<div class="empty"><p>Aucun atelier planifié cette semaine.</p></div>';
  else if (vue === 'atelier') {
    const ats = matUses(p);
    body = `<div class="mt-cards">${ats.map(({ a, uses }) => {
      const lines = matLines(a.materiel); const encs = [...new Set(uses.map((u) => u.enc).filter(Boolean))];
      const tags = [...new Set(uses.map((u) => `${lvTag(u.niveau)} ${dayShort(p, u.d)}`))];
      const lis = lines.map((t) => { const k = matKey(a.id, t); return hide && isOn(k) ? '' : matBox(isOn(k), esc(t), '', `data-mk="${esc(k)}"`); }).join('');
      const allOn = lines.length && lines.every((t) => isOn(matKey(a.id, t)));
      if (hide && allOn) return '';
      return `<section class="mt-card"><button class="add-link mt-at" data-act="mt-open" data-aid="${esc(a.id)}">${esc(a.titre)}</button>
        <div class="mt-tags">${tags.map((t) => { const lv = levelOf(t.split(' ')[0]); return `<span class="mt-tag" style="--c:${esc(lv ? lv.couleur : '#DDD8CF')}">${esc(t)}</span>`; }).join('')}${encs.map((e) => `<span class="mt-enc" data-e="${e}">${esc(plEnc(e)[1])}</span>`).join('')}</div>
        ${lines.length ? lis : `<p class="muted small">Aucun matériel noté dans la fiche. <button class="add-link" data-act="mt-open" data-aid="${esc(a.id)}">Compléter la fiche</button></p>`}</section>`;
    }).join('')}</div>`;
  } else {
    const days = [...p.jours].sort((a, b) => a - b);
    body = `<div class="mt-days">${days.map((d) => {
      const iso = planDayISO(p, d); const its = items.filter((it) => it.first === d);
      const lis = its.map((it) => {
        if (hide && isOn(it.key)) return '';
        const today = it.uses.filter((u) => u.d === d); const autres = [...new Set(it.uses.filter((u) => u.d !== d).map((u) => dayShort(p, u.d)))];
        const encs = [...new Set(today.map((u) => u.enc).filter(Boolean))].map((e) => plEnc(e)[1]);
        const note = [it.a.titre, [...new Set(today.map((u) => lvTag(u.niveau)))].join(', '), ...encs, autres.length ? 'aussi ' + autres.join(', ') : ''].filter(Boolean).join(' · ');
        return matBox(isOn(it.key), esc(it.texte), esc(note), `data-mk="${esc(it.key)}"`);
      }).join('');
      const n = its.filter((it) => isOn(it.key)).length;
      return `<section class="mt-day${iso === focus ? ' focus' : ''}" data-day="${iso}"><div class="mt-day-h"><b>${esc(cap(fmtDay(iso)))}</b><span class="muted small">${its.length ? `${n}/${its.length}` : ''}</span></div>
        <p class="muted small mt-veille">à sortir la veille</p>${its.length ? lis || '<p class="muted small">Tout est prêt.</p>' : '<p class="muted small">Rien de nouveau à sortir.</p>'}</section>`;
    }).join('')}</div>`;
  }
  const side = `<section class="mt-card"><h2>À acheter ou à demander</h2>
      ${extras.map((x) => `<div class="mt-x">${matBox(!!x.fait, esc(x.texte), '', `data-mx="${esc(x.id)}"`)}<button class="icon-btn" data-act="mt-xdel" data-id="${esc(x.id)}" aria-label="Retirer ${esc(x.texte)}">${I.x}</button></div>`).join('')}
      <form class="mt-add" data-act="mt-add"><input id="mt-new" placeholder="Ex. : gouache bleue, glaçons…" aria-label="Élément à ajouter"><button class="btn small" type="submit">Ajouter</button></form></section>
    ${reports.length ? `<section class="mt-card"><h2>Pas encore fait la semaine dernière</h2>${reports.map((x) => matBox(false, esc(x.texte), 'semaine du ' + esc(fmtDM(prev.lundi)), `data-mp="${esc(x.id)}"`)).join('')}<p class="muted small">Cochez quand c’est fait, ou reportez-le dans cette semaine.</p><button class="btn small" data-act="mt-report">Reporter dans cette semaine</button></section>` : ''}`;
  main.innerHTML = `
  <header class="page-head">
    <div><p class="crumb-top"><a href="#planification">Planification</a> › semaine du ${esc(fmtDM(lundi))}</p><h1>Matériel de la semaine</h1>
      <p class="muted">${vue === 'jour' ? 'Ce qu’il faut sortir pour chaque jour de classe ; un même matériel n’apparaît qu’au premier jour où il sert.' : 'Le matériel noté dans chaque fiche atelier, pour les ateliers planifiés cette semaine.'}</p></div>
    <div class="actions">${nav(-7, '‹ ' + esc(fmtDMc(addDays(lundi, -7))))}${nav(0, esc(fmtDMc(lundi)) + ' – ' + esc(fmtDMc(addDays(lundi, 4))), true)}${nav(7, esc(fmtDMc(addDays(lundi, 7))) + ' ›')}
      ${p ? '<button class="btn primary" data-act="mt-print">Imprimer</button>' : ''}</div>
  </header>
  ${total ? `<div class="mt-prog"><div class="mt-bar"><i style="width:${Math.round(prets * 100 / total)}%"></i></div><b>${prets} sur ${total} prêt${prets > 1 ? 's' : ''}</b>${last ? `<span class="muted small">dernière coche : ${esc(fmtShort(toISO(new Date(last))).toLowerCase())} à ${esc(new Date(last).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }))}</span>` : ''}</div>` : ''}
  ${p ? `<div class="mt-seg" role="group" aria-label="Affichage"><a class="seg${vue === 'atelier' ? ' on' : ''}" href="#materiel/${lundi}/atelier">Par atelier</a><a class="seg${vue === 'jour' ? ' on' : ''}" href="#materiel/${lundi}/jour">Par jour</a><button class="seg${hide ? ' on' : ''}" data-act="mt-hide" aria-pressed="${hide}">Masquer ce qui est prêt</button></div>` : ''}
  <div class="mt-layout"><div class="mt-main">${body}</div><aside class="mt-side">${side}</aside></div>`;
  if (focus) { const el = $(`.mt-day[data-day="${focus}"]`); if (el) setTimeout(() => el.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' }), 60); }
  const save = (r) => { r.updatedAt = Date.now(); saveSoon('materiels', r); };
  main.onclick = async (e) => {
    const ck = e.target.closest('[data-mk],[data-mx],[data-mp]');
    if (ck) {
      if (ck.dataset.mk) { const r = matRec(lundi, true); if (r.coches[ck.dataset.mk]) delete r.coches[ck.dataset.mk]; else r.coches[ck.dataset.mk] = Date.now(); save(r); }
      else if (ck.dataset.mx) { const x = rec.extras.find((y) => y.id === ck.dataset.mx); if (x) { x.fait = x.fait ? 0 : Date.now(); save(rec); } }
      else { const x = prev.extras.find((y) => y.id === ck.dataset.mp); if (x) { x.fait = Date.now(); save(prev); } }
      routes.materiel(); return;
    }
    const b = e.target.closest('[data-act]'); if (!b) return;
    switch (b.dataset.act) {
      case 'mt-open': openAtelier(b.dataset.aid); break;
      case 'mt-hide': S.ui.matHide = !S.ui.matHide; routes.materiel(); break;
      case 'mt-xdel': rec.extras = rec.extras.filter((x) => x.id !== b.dataset.id); save(rec); routes.materiel(); break;
      case 'mt-report': { const r = matRec(lundi, true); for (const x of reports) { r.extras.push({ id: uid(), texte: x.texte, fait: 0 }); x.fait = Date.now(); } save(r); save(prev); routes.materiel(); break; }
      case 'mt-print': printHTML(matPrintHTML(p, matRec(lundi), vue)); break;
    }
  };
  main.onsubmit = (e) => {
    if (!e.target.closest('[data-act=mt-add]')) return; e.preventDefault();
    const v = $('#mt-new').value.trim(); if (!v) return;
    const r = matRec(lundi, true); r.extras.push({ id: uid(), texte: v, fait: 0 }); save(r); routes.materiel(); setTimeout(() => { const i = $('#mt-new'); if (i) i.focus(); }, 0);
  };
  main.oninput = main.onchange = null;
};
function matPrintHTML(p, rec, vue) {
  const on = (k) => !!(rec && rec.coches[k]); const box = (v) => `<span class="pa-box">${v ? '✓' : '&nbsp;'}</span>`;
  const items = matItems(p); let rows;
  if (vue === 'jour') rows = [...p.jours].sort((a, b) => a - b).map((d) => { const its = items.filter((it) => it.first === d); return its.length ? `<tr><td colspan="3" class="mt-pd"><b>${esc(cap(fmtDay(planDayISO(p, d))))}</b> · à sortir la veille</td></tr>${its.map((it) => `<tr><td class="pa-ck">${box(on(it.key))}</td><td>${esc(it.texte)}</td><td class="pa-mu">${esc(it.a.titre)}</td></tr>`).join('')}` : ''; }).join('');
  else rows = matUses(p).map(({ a, uses }) => { const ls = matLines(a.materiel); return ls.length ? `<tr><td colspan="3" class="mt-pd"><b>${esc(a.titre)}</b> · ${esc([...new Set(uses.map((u) => `${lvTag(u.niveau)} ${dayShort(p, u.d)}`))].join(', '))}</td></tr>${ls.map((t) => `<tr><td class="pa-ck">${box(on(matKey(a.id, t)))}</td><td>${esc(t)}</td><td></td></tr>`).join('')}` : ''; }).join('');
  const ex = (rec && rec.extras) || [];
  return `<div class="pr jx">${prHead('Matériel de la semaine', 'Semaine du ' + fmtDM(p.lundi))}
    <table class="jx-t pa-mat"><tbody>${rows}${ex.length ? `<tr><td colspan="3" class="mt-pd"><b>À acheter ou à demander</b></td></tr>${ex.map((x) => `<tr><td class="pa-ck">${box(x.fait)}</td><td>${esc(x.texte)}</td><td></td></tr>`).join('')}` : ''}</tbody></table></div>`;
}

/* =====================================================================
   Mode journée : le cahier du jour en grand, créneau en cours mis en avant
   ===================================================================== */
const hhmm = (d) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
const minOf = (s) => { const m = /^(\d{1,2}):(\d{2})/.exec(s || ''); return m ? +m[1] * 60 + +m[2] : null; };
function prevClassDayFrom(iso) { let d = iso; for (let i = 0; i < 120; i++) { d = addDays(d, -1); if (isClassDay(d)) return d; } return addDays(iso, -1); }
/* bornes de chaque créneau (fin = fin saisie, sinon début du suivant) */
function jnSlots(j) {
  const cs = (j.creneaux || []).map((c) => ({ c, a: minOf(c.debut), b: minOf(c.fin) }));
  cs.forEach((x, i) => { if (x.b == null || (x.a != null && x.b <= x.a)) { const n = cs.slice(i + 1).find((y) => y.a != null); x.b = n ? n.a : x.a != null ? x.a + 30 : null; } });
  return cs;
}
/* état de la journée à l'heure donnée : créneau en cours, ou prochain créneau */
function jnState(j, now) {
  const cs = jnSlots(j); const m = now.getHours() * 60 + now.getMinutes();
  let cur = -1, next = -1;
  cs.forEach((x, i) => { if (x.a != null && x.b != null && x.a <= m && m < x.b && cur < 0) cur = i; });
  if (cur < 0) next = cs.findIndex((x) => x.a != null && x.a > m);
  return { cs, m, cur, next };
}
function jnCellHTML(cell) {
  if (!cell) return '';
  const t = String(cell.texte || '').trim();
  const ats = (cell.ateliers || []).map((id) => findAtelier(id)).filter(Boolean);
  return `${t ? `<p class="jn-tx">${nl2br(t)}</p>` : ''}${ats.length ? `<div class="jn-ats">${ats.map((a) => { const e = (cell.enc || {})[a.id]; const E = plEnc(e); return `<button class="jn-at" data-act="jn-at" data-id="${a.id}">${a.thumb ? `<img src="${a.thumb}" alt="">` : ''}<span><b>${esc(a.titre)}</b>${String(a.objectif || '').trim() ? `<small>${esc(String(a.objectif).trim())}</small>` : ''}${e ? `<em style="--c:${E[2]}">${esc(E[1])}</em>` : ''}</span></button>`; }).join('')}</div>` : ''}`;
}
function jnCreneauHTML(x, i) {
  const c = x.c; const lv = activeLevels();
  let body;
  if (c.commun) body = jnCellHTML(cellOf(c, 'commun')) || '<p class="muted">—</p>';
  else {
    const cols = lv.map((l) => ({ l, h: jnCellHTML(cellOf(c, l.code)) })).filter((y) => y.h);
    body = cols.length ? `<div class="jn-lv" style="--n:${cols.length}">${cols.map(({ l, h }) => `<div class="jn-lvc" style="--c:${esc(l.couleur)}"><div class="jn-lvh">${gm(l.code, 'sm')} ${esc(l.nom)}</div>${h}</div>`).join('')}</div>` : '<p class="muted">—</p>';
  }
  return `<section class="jn-c" data-i="${i}">
    <div class="jn-time"><b>${esc(c.debut || '')}</b>${c.fin || x.b != null ? `<span>${esc(c.fin || '')}</span>` : ''}</div>
    <div class="jn-body"><h2><span>${esc(c.moment || 'Sans titre')}</span><span class="jn-badge" hidden></span></h2>${body}</div>
    <div class="jn-prog" aria-hidden="true"><i></i></div>
  </section>`;
}
let jnWake = null;
async function jnKeepAwake(on) {
  try {
    if (on && 'wakeLock' in navigator && document.visibilityState === 'visible') { if (!jnWake) { jnWake = await navigator.wakeLock.request('screen'); jnWake.addEventListener('release', () => { jnWake = null; }); } }
    else if (!on && jnWake) { const w = jnWake; jnWake = null; await w.release(); }
  } catch (e) { jnWake = null; }
}
routes.journee = function viewJournee(iso) {
  const t = todayISO();
  const d = isISO(iso) ? iso : classOrNext(t);
  const j = journalOn(d); const off = horsClasse(d);
  const bds = birthdaysOn(d);
  const fsOk = !!(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen);
  main.innerHTML = `<div class="jn${d === t ? ' jn-today' : ''}">
    <header class="jn-head">
      <div class="jn-nav">
        <button class="icon-btn jn-arrow" data-act="jn-go" data-d="${prevClassDayFrom(d)}" aria-label="Jour de classe précédent">‹</button>
        <div><h1>${esc(fmtDay(d))}</h1>${j && j.titre ? `<p class="jn-theme">${esc(j.titre)}</p>` : ''}</div>
        <button class="icon-btn jn-arrow" data-act="jn-go" data-d="${nextClassDay(d)}" aria-label="Jour de classe suivant">›</button>
        ${d !== t ? `<button class="btn small" data-act="jn-go" data-d="${classOrNext(t)}">Aujourd’hui</button>` : ''}
      </div>
      <div class="jn-clock" id="jn-clock" aria-live="off">${hhmm(new Date())}</div>
      <div class="jn-tools">
        ${fsOk ? '<button class="btn small" data-act="jn-fs">Plein écran</button>' : ''}
        ${j ? `<a class="btn small" href="#journaux/${j.id}">Modifier</a>` : ''}
        <button class="btn small" data-act="jn-quit">Quitter</button>
      </div>
    </header>
    ${off ? `<p class="jn-off">${esc(off.nom)}. <button class="add-link" data-act="jn-go" data-d="${nextClassDay(d)}">Voir le prochain jour de classe</button></p>` : ''}
    ${bds.length ? `<p class="bd-line jn-bd">${CAKE} Anniversaire${bds.length > 1 ? 's' : ''} : ${bds.map((e) => `<b>${esc(e.prenom)}</b> (${nextBirthday(e, d).age} ans)`).join(', ')}</p>` : ''}
    ${j ? (j.kind === 'fichier' ? `<div class="empty"><p>Le cahier de ce jour est un fichier.</p><a class="btn primary" href="#journaux/${j.id}">L’ouvrir</a></div>` : `<div class="jn-list">${jnSlots(j).map(jnCreneauHTML).join('')}</div>
      ${String(j.materiel || '').trim() ? `<section class="jn-foot"><h3>Matériel</h3><p>${nl2br(j.materiel.trim())}</p></section>` : ''}`)
      : `<div class="empty"><p>Pas encore de cahier journal pour ce jour.</p><button class="btn primary" data-act="jn-create">Le préparer à partir de la journée type${planFor(d) ? ' et de la planification' : ''}</button></div>`}
  </div>`;
  let lastCur = null;
  const tick = (first) => {
    const now = new Date(); const ck = $('#jn-clock'); if (!ck) return;
    ck.textContent = hhmm(now);
    if (!j || j.kind === 'fichier' || d !== todayISO()) return;
    const st = jnState(j, now);
    $$('.jn-c', main).forEach((el) => {
      const i = +el.dataset.i; const x = st.cs[i]; const badge = $('.jn-badge', el);
      const isCur = i === st.cur; const isNext = i === st.next; const past = x.b != null && x.b <= st.m && !isCur;
      el.classList.toggle('now', isCur); el.classList.toggle('next', isNext); el.classList.toggle('past', past);
      if (isCur) { const left = x.b - st.m; badge.hidden = false; badge.textContent = `En cours · encore ${left} min`; el.style.setProperty('--p', Math.round(((st.m - x.a) / Math.max(1, x.b - x.a)) * 100) + '%'); }
      else if (isNext) { badge.hidden = false; badge.textContent = `Ensuite · dans ${x.a - st.m} min`; }
      else badge.hidden = true;
    });
    const focus = st.cur >= 0 ? st.cur : st.next;
    if (focus !== lastCur) { lastCur = focus; const el = $(`.jn-c[data-i="${focus}"]`, main); if (el && el.scrollIntoView) el.scrollIntoView({ block: first ? 'start' : 'nearest', behavior: first ? 'auto' : 'smooth' }); }
  };
  tick(true);
  const timer = setInterval(() => tick(false), 15000);
  const vis = () => { if (document.visibilityState === 'visible') { tick(false); jnKeepAwake(true); } };
  document.addEventListener('visibilitychange', vis);
  jnKeepAwake(true);
  route.cleanup = () => { clearInterval(timer); document.removeEventListener('visibilitychange', vis); jnKeepAwake(false); const fe = document.fullscreenElement || document.webkitFullscreenElement; if (fe) (document.exitFullscreen || document.webkitExitFullscreen).call(document); };
  main.onclick = async (e) => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const act = b.dataset.act;
    if (act === 'jn-go') location.hash = '#journee/' + b.dataset.d;
    else if (act === 'jn-quit') { location.hash = S.ui.avantJournee && !S.ui.avantJournee.startsWith('#journee') ? S.ui.avantJournee : '#accueil'; }
    else if (act === 'jn-at') openAtelier(b.dataset.id);
    else if (act === 'jn-create') { await createJournalFromModel(d, 'modele'); routes.journee(d); }
    else if (act === 'jn-fs') {
      const el = document.documentElement; const fe = document.fullscreenElement || document.webkitFullscreenElement;
      try { if (fe) await (document.exitFullscreen || document.webkitExitFullscreen).call(document); else await (el.requestFullscreen || el.webkitRequestFullscreen).call(el); } catch (err) { toast('Le plein écran n’est pas disponible ici : ajoutez l’application à l’écran d’accueil de l’iPad.'); }
    }
  };
};

/* =====================================================================
   Vue période : les semaines d'une période sur un écran
   ===================================================================== */
const seqCol = (q) => domCol((PROGRAMME.find((d) => pgDomMatches(d, q.domaine)) || {}).key);
function planAtelierIds(p) { const ids = new Set(); if (!p) return ids; for (const t of p.tranches || []) for (const d of p.jours || []) for (const en of p.cells[pKey(t.id, d)] || []) if (findAtelier(en.atelierId)) ids.add(en.atelierId); return ids; }
function planCount(p) { let n = 0; if (!p) return 0; for (const t of p.tranches || []) for (const d of p.jours || []) n += (p.cells[pKey(t.id, d)] || []).filter((en) => findAtelier(en.atelierId)).length; return n; }
function periodeWeeks(an, p) {
  const out = [];
  for (let l = mondayOf(p.debut); l <= p.fin; l = addDays(l, 7)) {
    const all = [0, 1, 2, 3, 4, 5].map((i) => addDays(l, i)).filter((d) => d >= p.debut && d <= p.fin && d >= an.debut && d <= an.fin && isSchoolDay(d));
    const days = all.filter(isClassDay);
    const offs = all.filter((d) => !isClassDay(d)).map((d) => ({ d, h: horsClasse(d) }));
    out.push({ lundi: l, days, offs, vac: !days.length ? (offs[0] && offs[0].h ? offs[0].h.nom : 'Pas de classe') : null });
  }
  out.forEach((w, i) => { w.suite = !!(w.vac && i && out[i - 1].vac === w.vac); });
  return out;
}
function periodeData(an, p) {
  const weeks = periodeWeeks(an, p);
  const pr = prgOf(an.id, p.nom);
  for (const w of weeks) {
    w.plan = planOfWeek(w.lundi); w.n = planCount(w.plan); w.ids = planAtelierIds(w.plan);
    w.jours = w.days.map((d) => ({ d, j: journalOn(d) }));
    const pw = pr && (pr.semaines || []).find((x) => x.lundi === w.lundi);
    w.doms = pw ? PROGRAMME.filter((d) => Object.values(((pr.domaines || {})[d.key] || {})[pw.id] || {}).some(prgCellFilled)) : [];
  }
  const cls = weeks.filter((w) => !w.vac);
  const seqs = S.sequences.filter((q) => ((q.periodes || []).includes(p.nom) && (!(q.annees || []).length || q.annees.includes(an.id)))
    || cls.some((w) => (q.seances || []).some((s) => (s.ateliers || []).some((en) => w.ids.has(en.atelierId)))));
  const rows = seqs.map((q) => {
    const cells = weeks.map((w) => { if (w.vac) return null; const nums = []; (q.seances || []).forEach((s, i) => { if ((s.ateliers || []).some((en) => w.ids.has(en.atelierId))) nums.push(i + 1); }); return nums; });
    return { q, cells, planned: cells.some((c) => c && c.length) };
  }).sort((a, b) => (b.planned - a.planned) || a.q.titre.localeCompare(b.q.titre, 'fr'));
  const t = todayISO();
  const gaps = {
    plan: cls.filter((w) => !w.n).length,
    jour: cls.reduce((s, w) => s + w.jours.filter((x) => !x.j && x.d >= t).length, 0),
    prg: cls.filter((w) => !w.doms.length).length,
    seq: rows.filter((r) => !r.planned).length,
  };
  return { weeks, rows, gaps, pr };
}
function periodeCourante(an) {
  const pers = periodesOf(an); const d = classOrNext(todayISO());
  return (pers.find((p) => p.debut <= d && d <= p.fin) || pers[0] || {}).nom;
}
routes.periode = function viewPeriode() {
  const [, aid, per] = currentRoute();
  const st = (S.ui.per = S.ui.per || {});
  const an = S.settings.annees.find((a) => a.id === (aid ? decodeURIComponent(aid) : st.an)) || anneeOf(classOrNext(todayISO())) || anneeCourante();
  if (!an) { main.innerHTML = '<header class="page-head"><h1>Période</h1></header><div class="empty"><p>Définissez d’abord une année scolaire dans « Réglages et sauvegarde ».</p></div>'; return; }
  const pers = periodesOf(an);
  let pn = per ? decodeURIComponent(per) : st.an === an.id ? st.per : null;
  if (!pers.some((x) => x.nom === pn)) pn = (anneeOf(todayISO()) === an || anneeOf(classOrNext(todayISO())) === an) ? periodeCourante(an) : (pers[0] || {}).nom;
  st.an = an.id; st.per = pn;
  const p = pers.find((x) => x.nom === pn); if (!p) { main.innerHTML = '<div class="empty"><p>Aucune période définie.</p></div>'; return; }
  const pi = pers.indexOf(p);
  const { weeks, rows, gaps } = periodeData(an, p);
  const t = todayISO(); const curW = mondayOf(t);
  const cls = weeks.filter((w) => !w.vac); const nDays = cls.reduce((s, w) => s + w.days.length, 0);
  const href = (a, n) => `#periode/${encodeURIComponent(a.id)}/${encodeURIComponent(n)}`;
  const gap = (n, one, many, ok) => `<span class="pv-gap${n ? '' : ' ok'}">${n ? plural(n, one, many) : '✓ ' + ok}</span>`;
  let wi = 0;
  const head = weeks.map((w) => w.suite ? '' : w.vac ? `<th class="pv-vac" rowspan="${4 + Math.max(1, rows.length)}"><span>${esc(w.vac)}</span></th>`
    : `<th class="pv-wk${w.lundi === curW ? ' cur' : ''}"><b>S${++wi}</b><span>${esc(fmtDMc(w.days[0]))}${w.days.length > 1 ? ' – ' + esc(fmtDMc(w.days[w.days.length - 1])) : ''}</span><small>${plural(w.days.length, 'jour', 'jours')}</small>${w.offs.filter((o) => o.h && o.h.type !== 'repos').map((o) => `<small class="off-tag" title="${esc(o.h.nom)}">${esc(fmtShort(o.d).split(' ')[0])} : ${esc(o.h.nom.replace(' (férié)', ''))}</small>`).join('')}</th>`).join('');
  const rowCells = (fn) => weeks.map((w) => (w.vac ? '' : `<td class="${w.lundi === curW ? 'cur' : ''}">${fn(w)}</td>`)).join('');
  main.innerHTML = `
  <header class="page-head">
    <h1>Période</h1>
    <div class="actions">
      <select id="pv-an" aria-label="Année scolaire">${anneesTriees().map((a) => `<option value="${a.id}" ${a.id === an.id ? 'selected' : ''}>${esc(a.nom)}</option>`).join('')}</select>
      <button class="btn small" data-act="pv-print">Imprimer</button>
    </div>
  </header>
  <div class="pv-pers chip-row" role="group" aria-label="Période">${pi > 0 ? `<a class="icon-btn" href="${href(an, pers[pi - 1].nom)}" aria-label="Période précédente">‹</a>` : ''}${pers.map((x) => `<a class="toggle" href="${href(an, x.nom)}" aria-pressed="${x.nom === p.nom}">${esc(x.nom)}</a>`).join('')}${pi < pers.length - 1 ? `<a class="icon-btn" href="${href(an, pers[pi + 1].nom)}" aria-label="Période suivante">›</a>` : ''}</div>
  <p class="lead muted">Du ${esc(fmtLong(p.debut).toLowerCase())} au ${esc(fmtLong(p.fin).toLowerCase())} : ${plural(cls.length, 'semaine de classe', 'semaines de classe')}, ${plural(nDays, 'jour de classe', 'jours de classe')}.</p>
  <div class="pv-gaps"><span class="muted">À prévoir :</span>${gap(gaps.plan, 'semaine sans planification', 'semaines sans planification', 'toutes les semaines sont planifiées')}${gap(gaps.jour, 'cahier journal à préparer', 'cahiers journaux à préparer', 'cahiers journaux prêts')}${gap(gaps.prg, 'semaine vide dans les progressions', 'semaines vides dans les progressions', 'progressions remplies')}${gap(gaps.seq, 'séquence de la période jamais planifiée', 'séquences de la période jamais planifiées', 'séquences planifiées')}</div>
  <div class="pv-wrap"><table class="pv" id="pv-table">
    <thead><tr><th class="pv-rh"></th>${head}</tr></thead>
    <tbody>
      <tr><th class="pv-rh">Planification</th>${rowCells((w) => w.n ? `<a class="pv-plan" href="#planification/${w.plan.id}"><b>${w.n}</b> atelier${w.n > 1 ? 's' : ''}${w.plan.titre ? `<small>${esc(w.plan.titre)}</small>` : ''}</a>` : `<button class="pv-hole" data-act="pv-plan" data-l="${w.lundi}">${w.plan ? 'Grille vide' : 'À planifier'}</button>`)}</tr>
      <tr><th class="pv-rh">Cahiers journaux</th>${rowCells((w) => `<div class="pv-days">${[...w.jours, ...w.offs.filter((o) => o.h && o.h.type !== 'repos').map((o) => ({ d: o.d, off: o.h }))].sort((x, y) => x.d.localeCompare(y.d)).map(({ d, j, off }) => off ? `<span class="pv-day off" title="${esc(fmtDay(d))} : ${esc(off.nom)}">${esc(fmtShort(d).slice(0, 3))}<i>${parseISO(d).getDate()}</i></span>` : `<button class="pv-day${j ? ' on' : ''}${d === t ? ' today' : ''}${!j && d < t ? ' late' : ''}" data-act="pv-day" data-d="${d}" title="${esc(fmtDay(d))}${j ? ' : cahier prêt' : ' : pas de cahier'}">${esc(fmtShort(d).slice(0, 3))}<i>${parseISO(d).getDate()}</i></button>`).join('')}</div>`)}</tr>
      <tr><th class="pv-rh">Progressions</th>${rowCells((w) => w.doms.length ? `<a class="pv-doms" href="#progressions" data-act="pv-prg" title="${esc(w.doms.map((d) => d.court).join(', '))}">${w.doms.map((d) => `<i style="--c:${domCol(d.key)}">${esc(d.court.slice(0, 2))}</i>`).join('')}</a>` : '<a class="pv-hole" href="#progressions" data-act="pv-prg">Vide</a>')}</tr>
      <tr class="pv-sep"><th class="pv-rh">Séquences</th>${rowCells(() => '')}</tr>
      ${rows.length ? rows.map((r) => `<tr class="pv-seq"><th class="pv-rh"><a href="#sequences/${r.q.id}" style="--c:${seqCol(r.q)}">${esc(r.q.titre)}</a>${r.planned ? '' : '<small class="pv-warn">jamais planifiée</small>'}</th>${weeks.map((w, i) => (w.vac ? '' : `<td class="${w.lundi === curW ? 'cur' : ''}">${r.cells[i] && r.cells[i].length ? `<span class="pv-bar" style="--c:${seqCol(r.q)}" title="Séance${r.cells[i].length > 1 ? 's' : ''} ${r.cells[i].join(', ')}">S. ${r.cells[i].join(', ')}</span>` : ''}</td>`)).join('')}</tr>`).join('')
        : `<tr><th class="pv-rh"></th><td colspan="${cls.length}" class="muted">Aucune séquence rattachée à cette période. Rattachez-les dans l’onglet Séquences (champ « Périodes »).</td></tr>`}
    </tbody>
  </table></div>
  <p class="muted small">Une séquence apparaît dans une semaine dès qu’un atelier d’une de ses séances y est planifié. Les jours fériés, les vacances et les jours sans classe viennent du calendrier scolaire (Réglages).</p>`;
  main.onchange = (e) => { if (e.target.id === 'pv-an') location.hash = '#periode/' + encodeURIComponent(e.target.value); };
  main.onclick = async (e) => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const act = b.dataset.act;
    if (act === 'pv-plan') { e.preventDefault(); const ex = planOfWeek(b.dataset.l); if (ex) { location.hash = '#planification/' + ex.id; return; } newPlanningDialog(b.dataset.l); }
    else if (act === 'pv-day') { const j = journalOn(b.dataset.d); if (j) location.hash = '#journaux/' + j.id; else if (confirm(`Préparer le cahier journal du ${fmtDay(b.dataset.d).toLowerCase()} à partir de la journée type${planFor(b.dataset.d) ? ' et de la planification' : ''} ?`)) { const nj = await createJournalFromModel(b.dataset.d, 'modele'); location.hash = '#journaux/' + nj.id; } }
    else if (act === 'pv-prg') { S.ui.prg = { ...(S.ui.prg || {}), an: an.id, per: p.nom }; }
    else if (act === 'pv-print') printHTML(`<div class="pr pv-pr">${prHead('Période ' + p.nom, `${an.nom} · du ${fmtDM(p.debut)} au ${fmtDM(p.fin)}`)}${$('#pv-table').outerHTML}</div>`);
  };
};

/* =====================================================================
   Sous-domaines : listes réglables par domaine (S.settings.sousDomaines[domaine]), sinon ceux du programme officiel
   ===================================================================== */
function sousOfficiels(dom) {
  const n = norm(dom).trim(); if (!n) return [];
  const d = PROGRAMME.find((x) => !x.horsProgramme && [x.court, x.titre].some((y) => y && norm(y).trim() === n)) || PROGRAMME.find((x) => pgDomMatches(x, dom));
  return d ? d.sous.map((x) => x.titre) : [];
}
const sousPerso = (dom) => Array.isArray((S.settings.sousDomaines || {})[dom]);
const sousDe = (dom) => (!dom ? [] : sousPerso(dom) ? S.settings.sousDomaines[dom] : sousOfficiels(dom));
const sousTexte = (o) => (o.sousDomaines || []).join(', ');
/* cases à cocher des sous-domaines d'une fiche ou d'une séquence (ceux retirés des réglages restent visibles s'ils sont choisis) */
function sousChipsHTML(dom, choisis, act) {
  const sel = choisis || []; const list = [...sousDe(dom), ...sel.filter((x) => !sousDe(dom).includes(x))];
  if (!dom) return '<p class="muted small">Choisissez d’abord un domaine.</p>';
  if (!list.length) return '<p class="muted small">Aucun sous-domaine pour ce domaine. Ajoutez-en dans Réglages et sauvegarde, rubrique « Listes ».</p>';
  return `<div class="chip-row">${list.map((x) => `<button type="button" class="toggle" data-act="${act}" data-sous="${esc(x)}" aria-pressed="${sel.includes(x)}">${esc(x)}</button>`).join('')}</div>`;
}
/* changement de domaine : ne garde que les sous-domaines du nouveau ; revenir à l'ancien domaine les retrouve */
function sousChangeDomaine(o, avant, memo) {
  memo[avant || ''] = o.sousDomaines || [];
  o.sousDomaines = memo[o.domaine || ''] || (o.sousDomaines || []).filter((x) => sousDe(o.domaine).includes(x));
}
const sousBascule = (list, v) => ((list || []).includes(v) ? list.filter((x) => x !== v) : [...(list || []), v]);
const sousOK = (a, choisis) => !choisis.length || (a.sousDomaines || []).some((x) => choisis.includes(x));
/* filtre repliable, commun à la page Ateliers et aux fenêtres « + atelier » */
function sousFiltreHTML(dom, choisis, ouvert) {
  const groupes = (dom ? [dom] : S.settings.domaines).map((d) => [d, sousDe(d)]).filter(([, l]) => l.length);
  if (!groupes.length) return '';
  return `<details class="sd-filtre" ${ouvert ? 'open' : ''}><summary>Sous-domaines${choisis.length ? ` <b class="sd-n">${choisis.length}</b>` : ''}</summary>
    <div class="sd-corps">${groupes.map(([d, l]) => `${dom ? '' : `<h4>${esc(d)}</h4>`}<div class="chip-row">${l.map((x) => `<button type="button" class="toggle" data-act="sd-f" data-sous="${esc(x)}" aria-pressed="${choisis.includes(x)}">${esc(x)}</button>`).join('')}</div>`).join('')}
    ${choisis.length ? '<p><button type="button" class="add-link" data-act="sd-vide">Effacer les sous-domaines choisis</button></p>' : ''}</div></details>`;
}
/* branche le filtre dans une boîte ; changer(liste) est appelé à chaque choix */
function sousFiltre(box, getDom, get, changer) {
  if (!box) return;
  const peindre = (ouvert) => { const c = $('.sd-corps', box); const y = c ? c.scrollTop : 0; box.innerHTML = sousFiltreHTML(getDom(), get(), ouvert); const n = $('.sd-corps', box); if (n) n.scrollTop = y; };
  peindre(get().length > 0);
  box.onclick = (e) => {
    const b = e.target.closest('[data-act]'); if (!b) return; e.stopPropagation();
    changer(b.dataset.act === 'sd-vide' ? [] : sousBascule(get(), b.dataset.sous)); peindre(true);
  };
  return peindre;
}
/* réglages : renommer une ligne renomme aussi dans les fiches et les séquences. Rend les paires [ancien, nouveau]. */
function lignesRenommees(avant, apres) {
  if (avant.length !== apres.length) return [];
  return avant.map((x, i) => [x, apres[i]]).filter(([x, y]) => x !== y && !apres.includes(x) && !avant.includes(y));
}
async function sousRenommer(dom, paires) {
  let n = 0;
  for (const [store, list] of [['ateliers', S.ateliers], ['sequences', S.sequences]]) for (const o of list) {
    if (o.domaine !== dom || !(o.sousDomaines || []).some((x) => paires.some(([p]) => p === x))) continue;
    o.sousDomaines = o.sousDomaines.map((x) => (paires.find(([p]) => p === x) || [x, x])[1]); await saveNow(store, o); n++;
  }
  /* créneaux de l'emploi du temps et des cahiers */
  const cles = PROGRAMME.map((x) => x.key).filter((k) => edtDomNom(k) === dom);
  for (const j of paires.length ? S.journaux : []) {
    let ch = false;
    for (const c of j.creneaux || []) for (const o of [c, c.tous, ...Object.values(c.plus || {}), ...Object.values(c.cells || {})]) for (const k of cles) {
      const l = o && o.sousDomaines && o.sousDomaines[k]; if (!l || !l.some((x) => paires.some(([p]) => p === x))) continue;
      o.sousDomaines[k] = l.map((x) => (paires.find(([p]) => p === x) || [x, x])[1]); ch = true;
    }
    if (ch) await saveNow('journaux', j);
  }
  return n;
}
async function domRenommer(paires) {
  let n = 0;
  for (const [a, b] of paires) {
    const sd = (S.settings.sousDomaines = S.settings.sousDomaines || {}); const l = sousPerso(a) ? sd[a] : sousOfficiels(a); delete sd[a]; sd[b] = l;
    for (const [store, list] of [['ateliers', S.ateliers], ['sequences', S.sequences]]) for (const o of list) if (o.domaine === a) { o.domaine = b; await saveNow(store, o); n++; }
  }
  return n;
}
function sousReglagesHTML() {
  return S.settings.domaines.map((d) => `<details class="sd-reg" data-dom="${esc(d)}" ${(S.ui.sdOuverts || []).includes(d) ? 'open' : ''}><summary>${esc(d)} <span class="muted small">${sousDe(d).length ? plural(sousDe(d).length, 'sous-domaine', 'sous-domaines') : 'aucun sous-domaine'}</span></summary>
    <textarea data-sdreg="${esc(d)}" rows="${Math.max(3, sousDe(d).length + 1)}" aria-label="Sous-domaines : ${esc(d)}" placeholder="Une ligne par sous-domaine">${esc(sousDe(d).join('\n'))}</textarea>
    ${sousPerso(d) && sousOfficiels(d).length ? '<p><button class="add-link" data-act="sd-officiel">Revenir à la liste officielle</button></p>' : ''}</details>`).join('');
}

/* =====================================================================
   Emploi du temps : journées types par jour de la semaine, vue de la semaine, volumes horaires
   ===================================================================== */
const EDT_CATS = [
  ...PROGRAMME.map((d) => ({ key: d.key, nom: d.court, officiel: d.titre })),
  { key: 'ateliers', nom: 'Ateliers (plusieurs domaines)' },
  { key: 'vie', nom: 'Accueil, rituels, vie de classe' },
  { key: 'sieste', nom: 'Sieste et temps calme' },
  { key: 'recre', nom: 'Récréation' },
  { key: 'pause', nom: 'Pause méridienne (hors temps de classe)' },
];
/* couleur d'une case : choisie par la maîtresse (c.couleur), jamais déduite des domaines */
const EDT_COULEURS = [['#F5BCAE', 'Corail'], ['#F2B8C6', 'Rose'], ['#F7CFA0', 'Abricot'], ['#F1DE9A', 'Jaune'], ['#D5E3A4', 'Vert tilleul'], ['#BFE3C4', 'Vert'], ['#B5E0DC', 'Turquoise'], ['#B8D8F2', 'Bleu ciel'], ['#BBCFF4', 'Bleu'], ['#CFC6F0', 'Violet'], ['#E3C9EC', 'Mauve'], ['#DDD3C2', 'Sable']];
const edtCouleur = (c) => (/^#[0-9a-f]{6}$/i.test(c.couleur || '') ? c.couleur.toUpperCase() : '');
const edtFonce = (h) => { const v = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); return 0.299 * v[0] + 0.587 * v[1] + 0.114 * v[2] < 130; };
const edtCatOf = (k) => EDT_CATS.find((c) => c.key === k) || null;
const EDT_GUESS = [
  ['pause', /m[ée]ridien/], ['recre', /r[ée]cr[ée]/], ['sieste', /sieste|repos|^(?!.*atelier).*temps calme/], ['physique', /motricit|activit[ée]s? physique|sport|danse|parcours|jeux? collectif|gym|piscine|v[ée]lo/],
  ['vie', /accueil|rituel|appel|habillage|hygi[èe]ne|toilette|cantine|repas|go[uû]ter|passage|rangement/],
  ['langage', /langage|phonolog|lecture|album|graphisme|[ée]criture|vocabulaire|conte|comptine|po[ée]sie|pr[ée]nom/],
  ['maths', /math|nombre|compt|forme|grandeur|num[ée]ra|quantit/], ['arts', /art|peinture|dessin|musique|chant|chorale|modelage/],
  ['monde', /monde|science|vivant|mati[èe]re|objet|explor|d[ée]couvr|jardin/], ['reperes', /rep[èe]re|espace|calendrier/], ['evar', /evar|vie affective|[ée]motion/],
  ['ateliers', /atelier/],
];
function edtGuess(t) { const n = norm(String(t || '')); for (const [k, re] of EDT_GUESS) if (re.test(n)) return k; return null; }
const edtCell = (c, k) => (c.cells || {})[k] || {};
const edtKeys = (c) => (c.commun ? ['commun'] : activeLevels().map((l) => l.code));
/* domaines choisis à la main pour une activité (« domaine », au singulier : ancienne forme) */
function edtChosen(c, k) {
  const src = k === 'commun' ? c : edtCell(c, k);
  if (Array.isArray(src.domaines) && src.domaines.length) return src.domaines.filter(edtCatOf);
  return src.domaine && edtCatOf(src.domaine) ? [src.domaine] : [];
}
/* domaines devinés : ceux des ateliers rattachés, sinon d'après les textes */
function edtAuto(c, k) {
  const cell = edtCell(c, k); const out = [];
  for (const id of cell.ateliers || []) { const a = findAtelier(id); const d = a && PROGRAMME.find((x) => pgDomMatches(x, a.domaine)); if (d && !out.includes(d.key)) out.push(d.key); }
  if (out.length) return out;
  const g = k === 'commun' ? edtGuess(c.moment) || edtGuess(cell.texte) : edtGuess(cell.texte) || edtChosen(c, 'commun')[0] || edtGuess(c.moment);
  return [g || 'autres'];
}
/* domaines et sous-domaines d'un créneau : D.tous (pour tous les niveaux) et D[niveau] (en plus, pour ce niveau).
   Chaque partie = { d: [domaines], s: { domaine: [sous-domaines] } }. Rangement :
   - activité commune : c.domaines, c.sousDomaines et c.plus[niveau] ; - une activité par niveau : c.tous et cells[niveau] */
function edtLireDoms(c) {
  const part = (d, s) => ({ d: [...(d || [])].filter(edtCatOf), s: JSON.parse(JSON.stringify(s || {})) });
  const t = c.tous || {}; const D = { tous: c.commun ? part(edtChosen(c, 'commun'), c.sousDomaines) : part(t.domaines, t.sousDomaines) };
  for (const l of activeLevels()) { const p = (c.plus || {})[l.code] || {}; D[l.code] = c.commun ? part(p.domaines, p.sousDomaines) : part(edtChosen(c, l.code), edtCell(c, l.code).sousDomaines); }
  return D;
}
/* ne garde que ce qui n'est pas déjà commun, et les sous-domaines dont le domaine est choisi */
function edtPropre(D, k) {
  const H = k === 'tous' ? { d: [], s: {} } : D.tous; const P = D[k] || { d: [], s: {} };
  const d = EDT_CATS.map((z) => z.key).filter((z) => P.d.includes(z) && !H.d.includes(z)); const s = {};
  for (const z of EDT_CATS.map((y) => y.key)) { const l = (d.includes(z) || H.d.includes(z) ? P.s[z] || [] : []).filter((y) => !(H.s[z] || []).includes(y)); if (l.length) s[z] = l; }
  return { d, s, vide: !d.length && !Object.keys(s).length };
}
function edtEcrireDoms(c, D) {
  const mettre = (o, p) => { delete o.domaine; if (p.d.length) o.domaines = p.d; else delete o.domaines; if (Object.keys(p.s).length) o.sousDomaines = p.s; else delete o.sousDomaines; return o; };
  const T = edtPropre(D, 'tous'); const lv = activeLevels().map((l) => l.code);
  if (c.commun) {
    mettre(c, T); delete c.tous; const plus = { ...(c.plus || {}) };
    lv.forEach((k) => { const p = edtPropre(D, k); if (p.vide) delete plus[k]; else plus[k] = mettre({}, p); });
    if (Object.keys(plus).length) c.plus = plus; else delete c.plus;
  } else {
    if (T.vide) delete c.tous; else c.tous = mettre({}, T); delete c.plus; delete c.sousDomaines; c.cells = c.cells || {};
    lv.forEach((k) => { mettre((c.cells[k] = c.cells[k] || { texte: '', ateliers: [] }), edtPropre(D, k)); });
  }
}
/* « tous ensemble » ou une activité par niveau : les choix suivent ; ce que tous les niveaux ont devient commun */
function edtBascule(c, commun) {
  if (!!c.commun === !!commun) return;
  const D = edtLireDoms(c); const lv = activeLevels().map((l) => l.code);
  if (commun && lv.length) {
    D[lv[0]].d.filter((z) => lv.every((k) => D[k].d.includes(z))).forEach((z) => { if (!D.tous.d.includes(z)) D.tous.d.push(z); });
    for (const z of D.tous.d) { const l = (D[lv[0]].s[z] || []).filter((y) => lv.every((k) => (D[k].s[z] || []).includes(y))); if (l.length) D.tous.s[z] = [...new Set([...(D.tous.s[z] || []), ...l])]; }
    if (!D.tous.d.length) D.tous.d = edtChosen(c, 'commun');
  }
  if (!commun && edtPropre(D, 'tous').vide) lv.forEach((k) => { if (edtPropre(D, k).vide) { D[k].d = edtChosen(c, k); D[k].s = { ...(edtCell(c, k).sousDomaines || {}) }; } });
  if (!commun) { delete c.domaines; delete c.domaine; }
  c.commun = !!commun; edtEcrireDoms(c, D);
}
/* domaines d'une activité : 'commun', ou un niveau (ceux de tous, plus les siens), sinon devinés */
function edtDoms(c, code) {
  const D = edtLireDoms(c); const p = code !== 'commun' && D[code] ? edtPropre(D, code).d : [];
  const base = D.tous.d.length ? D.tous.d : c.commun ? edtAuto(c, 'commun') : [];
  const out = [...(base[0] === 'autres' && p.length ? [] : base), ...p.filter((z) => !base.includes(z))];
  return out.length ? out : edtAuto(c, code);
}
/* nom d'un domaine de l'emploi du temps dans les réglages, et ses sous-domaines */
function edtDomNom(key) {
  const d = PROGRAMME.find((x) => x.key === key); if (!d) return ''; const l = S.settings.domaines;
  return l.find((x) => [d.court, d.titre].some((y) => y && norm(y).trim() === norm(x).trim())) || l.find((x) => pgDomMatches(d, x)) || d.titre;
}
const edtSousDe = (key) => sousDe(edtDomNom(key));
const edtSousListe = (s) => EDT_CATS.flatMap((z) => (s || {})[z.key] || []);
const edtDays = () => [...S.settings.jours].filter((d) => d >= 1 && d <= 6).sort((a, b) => a - b);
const fmtHM = (m) => `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`;
const fmtDur = (x) => { const m = Math.round(x); return m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ' ' + String(m % 60).padStart(2, '0') : ''}` : `${m} min`; };
const edtSlots = (wd) => jnSlots(dayModel(wd) || modele()).filter((x) => x.a != null && x.b != null && x.b > x.a).sort((p, q) => p.a - q.a);
function edtVolumes() {
  const lv = activeLevels(); const vol = {}; const tot = {}; const phys = {}; const recre = [];
  lv.forEach((l) => { vol[l.code] = {}; tot[l.code] = 0; phys[l.code] = []; });
  for (const wd of edtDays()) {
    const half = { am: 0, pm: 0 }; const physDay = {};
    for (const x of edtSlots(wd)) {
      if (lv.length && lv.every((l) => edtDoms(x.c, l.code)[0] === 'pause')) continue; /* pas du temps de classe */
      const d = x.b - x.a;
      /* plusieurs domaines dans une activité : la durée est partagée à parts égales */
      for (const l of lv) { const ks = edtDoms(x.c, l.code); ks.forEach((k) => { vol[l.code][k] = (vol[l.code][k] || 0) + d / ks.length; }); tot[l.code] += d; if (ks.includes('physique')) physDay[l.code] = true; }
      if (lv.length && lv.every((l) => edtDoms(x.c, l.code)[0] === 'recre')) half[x.a < 12 * 60 ? 'am' : 'pm'] += d;
    }
    lv.forEach((l) => { if (!physDay[l.code]) phys[l.code].push(wd); });
    for (const h of ['am', 'pm']) if (half[h] > 30 || half[h] < 15) recre.push({ wd, h, m: half[h] });
  }
  return { lv, vol, tot, phys, recre };
}
/* ---- fusion entre jours : chaque créneau porte ses groupes de jours fusionnés, c.fus = [[1, 2], [4, 5]] ---- */
const edtSig = (c) => JSON.stringify([c.moment || '', !!c.commun, edtCouleur(c), edtKeys(c).map((k) => [String(edtCell(c, k).texte || '').trim(), edtCell(c, k).ateliers || [], edtDoms(c, k), edtCell(c, k).modalites || [], String(edtCell(c, k).note || '').trim()]), ((D) => Object.keys(D).map((k) => { const p = edtPropre(D, k); return [k, p.d, edtSousListe(p.s)]; }))(edtLireDoms(c))]);
const edtFusHas = (c, d1, d2) => (c.fus || []).some((g) => g.includes(d1) && g.includes(d2));
function edtFusSet(c, retirer, groupe) {
  const g = (c.fus || []).map((x) => x.filter((d) => !retirer.includes(d))).filter((x) => x.length > 1);
  if (groupe.length > 1) g.push([...groupe]);
  if (g.length) c.fus = g; else delete c.fus;
}
/* mise en place : blocs { days, x, lane, lanes }, pauses, et horaires où commence ou finit un créneau */
function edtLayout() {
  const days = edtDays();
  const cols = days.map((wd) => {
    const cs = edtSlots(wd).map((x) => ({ ...x, lane: 0 })); const ends = [];
    cs.forEach((x) => { let i = ends.findIndex((e) => e <= x.a); if (i < 0) i = ends.length; ends[i] = x.b; x.lane = i; x.seul = !cs.some((y) => y.c !== x.c && y.a < x.b && x.a < y.b); });
    const gaps = []; let fin = null;
    cs.forEach((x) => { if (fin != null && x.a - fin >= 45) gaps.push({ a: fin, b: x.a }); fin = Math.max(fin || 0, x.b); });
    return { wd, own: !!dayModel(wd), m: dayModel(wd) || modele(), cs, gaps, lanes: Math.max(1, ends.length) };
  });
  const blocs = [], pauses = []; const faits = new Set();
  cols.forEach((col, i) => {
    col.cs.forEach((x) => {
      if (faits.has(col.wd + '|' + x.c.id)) return;
      const ds = [col.wd];
      for (let j = i + 1; x.seul && j < cols.length; j++) {
        const y = cols[j].cs.find((z) => z.a === x.a && z.b === x.b && z.seul);
        if (!y || !edtFusHas(x.c, cols[j - 1].wd, cols[j].wd) || !edtFusHas(y.c, cols[j - 1].wd, cols[j].wd) || edtSig(x.c) !== edtSig(y.c)) break;
        ds.push(cols[j].wd); faits.add(cols[j].wd + '|' + y.c.id);
      }
      blocs.push({ days: ds, x });
    });
    col.gaps.forEach((g) => {
      if (faits.has(`p${col.wd}|${g.a}|${g.b}`)) return; let n = 1;
      for (let j = i + 1; j < cols.length && cols[j].gaps.some((h) => h.a === g.a && h.b === g.b); j++) { faits.add(`p${cols[j].wd}|${g.a}|${g.b}`); n++; }
      pauses.push({ i, n, ...g });
    });
  });
  const T = [...new Set(cols.flatMap((c) => c.cs.flatMap((x) => [x.a, x.b])))].sort((a, b) => a - b);
  return { days, cols, blocs, pauses, T };
}
/* lignes « Domaines : … » et « Sous-domaines : … » d'une partie ; avant = « Pour tous » ou « GS en plus » */
function edtLigneDoms(ks, s, avant = '') {
  const off = ks.map((z) => { const d = edtCatOf(z); return d && (d.officiel || (avant && d.nom)); }).filter(Boolean); const sd = edtSousListe(s);
  const lg = (n, l, a) => `<b>${a ? `${esc(a)}, ${n.toLowerCase()}` : n}${l.length > 1 ? 's' : ''} :</b> ${esc(l.join(', '))}`;
  const out = [off.length ? lg('Domaine', off, avant) : '', sd.length ? lg('Sous-domaine', sd, off.length ? '' : avant) : ''].filter(Boolean);
  return out.length ? `<span class="edt-off">${out.join('<br>')}</span>` : '';
}
function edtActHTML(c, k, pr) {
  const cell = edtCell(c, k); const tx = String(cell.texte || '').trim(); const note = String(cell.note || '').trim();
  const ats = (cell.ateliers || []).map(findAtelier).filter(Boolean).map((a) => a.titre);
  const mods = edtMods(cell); const D = edtLireDoms(c); const commun = k === 'commun'; const P = edtPropre(D, commun ? 'tous' : k);
  const tous = !commun && D.tous.d.length > 0; /* les domaines communs sont écrits une seule fois, en bas de la case */
  const ks = tous ? P.d : edtDoms(c, k); const plus = commun ? activeLevels().map((l) => [l.code, edtPropre(D, l.code)]).filter(([, p]) => !p.vide) : [];
  const doms = edtLigneDoms(ks, P.s, tous ? 'En plus' : '') + plus.map(([n, p]) => edtLigneDoms(p.d, p.s, n + ' en plus')).join('');
  return `${mods.length ? `<span class="edt-mod">${esc(mods.map((z) => z[1]).join(' · '))}</span>` : ''}${tx ? `<span class="edt-tx">${nl2br(tx)}</span>` : ''}${ats.length ? `<span class="edt-tx">${esc(ats.join(' · '))}</span>` : ''}
    ${note ? `<span class="edt-note">${nl2br(note)}</span>` : ''}
    ${doms || (!pr && !tous && (ks[0] === 'ateliers' || ks[0] === 'autres') ? '<span class="edt-off todo"><b>Domaine :</b> à préciser</span>' : '')}`;
}
function edtGridHTML(pr = false) {
  const { days, cols, blocs, pauses, T } = edtLayout(); const lv = activeLevels();
  if (!T.length) return '<p class="muted">Aucun créneau avec des horaires.</p>';
  const ppm = pr ? 0.3 : 0.9; const px = (n) => (pr ? `calc(${n}*var(--u))` : n + 'px'); const row = (m) => T.indexOf(m) + 2;
  const enPause = (a, b) => cols.every((c) => !c.cs.some((x) => x.a < b && a < x.b));
  /* les lignes ont une hauteur minimale liée à la durée, puis grandissent avec le texte */
  const rows = T.slice(1).map((m, i) => { const h = (m - T[i]) * ppm; return `minmax(${px(Math.round(Math.max(pr ? 13 : 20, enPause(T[i], m) ? Math.min(h, pr ? 20 : 60) : h)))},auto)`; }).join(' ');
  const debutCol = []; let n = 2; cols.forEach((c) => { debutCol.push(n); n += c.lanes; });
  const bloc = ({ days: ds, x }) => {
    const c = x.c; const i = days.indexOf(ds[0]); const j = days.indexOf(ds[ds.length - 1]);
    const c1 = debutCol[i] + (x.seul ? 0 : x.lane); const c2 = x.seul ? debutCol[j] + cols[j].lanes : c1 + 1;
    const hach = c.commun && ['recre', 'pause'].includes(edtDoms(c, 'commun')[0]); const coul = edtCouleur(c); const tag = pr ? 'div' : 'button';
    const inner = c.commun ? edtActHTML(c, 'commun', pr)
      : `<span class="edt-lv">${lv.map((l) => `<span class="edt-l" style="--lc:${esc(l.couleur)}"><b>${esc(l.code)}</b>${edtActHTML(c, l.code, pr)}</span>`).join('')}</span>${((T) => edtLigneDoms(T.d, T.s, 'Pour tous'))(edtPropre(edtLireDoms(c), 'tous'))}`;
    return `<${tag} class="edt-b${hach && !coul ? ' recre' : ''}${coul && edtFonce(coul) ? ' fonce' : ''}${ds.length > 1 ? ' fus' : ''}" data-wd="${ds[0]}" data-jours="${ds.join(' ')}" ${pr ? '' : `data-act="edt-slot" data-cid="${esc(c.id)}"`} style="grid-row:${row(x.a)}/${row(x.b)};grid-column:${c1}/${c2};${coul ? `background:${coul}` : ''}">
      <span class="edt-h"><b>${esc(c.moment || 'Sans titre')}</b><i>${esc(c.debut || '')}${c.fin ? ' – ' + esc(c.fin) : ''}</i></span>${inner}</${tag}>`;
  };
  return `<div class="edt-grid" style="grid-template-columns:${px(pr ? 40 : 52)} ${cols.map((c) => `repeat(${c.lanes},minmax(0,${(1 / c.lanes).toFixed(3)}fr))`).join(' ')};grid-template-rows:auto ${rows} auto;${pr ? '' : `min-width:${52 + days.length * 190}px`}">
    ${cols.map((col, i) => `<div class="edt-dh" style="grid-column:${debutCol[i]}/span ${col.lanes}"><b>${esc(cap(JOURS_NOMS[col.wd]))}</b>${pr ? '' : `<span class="edt-badge${col.own ? ' own' : ''}">${col.own ? 'journée propre' : 'journée type commune'}</span>
      <span class="edt-acts">${col.own ? `<a class="add-link" href="#journaux/${col.m.id}">Modifier</a> · <button class="add-link" data-act="edt-drop" data-wd="${col.wd}">Revenir à la commune</button>` : `<button class="add-link" data-act="edt-perso" data-wd="${col.wd}">Personnaliser ce jour</button>`}</span><button class="add-link" data-act="edt-new" data-wd="${col.wd}">+ créneau</button>`}</div>
    <div class="edt-col" style="grid-row:2/${T.length + 1};grid-column:${debutCol[i]}/span ${col.lanes}"></div>`).join('')}
    ${T.map((m, i) => `<div class="edt-t" style="grid-row:${i + 2}">${fmtHM(m).replace(/ 00$/, '')}</div>`).join('')}
    ${pauses.map((g) => `<div class="edt-gap" style="grid-row:${row(g.a)}/${row(g.b)};grid-column:${debutCol[g.i]}/${debutCol[g.i + g.n - 1] + cols[g.i + g.n - 1].lanes}"><span>Pause méridienne</span></div>`).join('')}
    ${blocs.map(bloc).join('')}
  </div>`;
}
function edtVolumesHTML(v) {
  const cats = EDT_CATS.concat([{ key: 'autres', nom: 'Domaine à préciser' }]).filter((c) => v.lv.some((l) => v.vol[l.code][c.key]));
  const nb = edtDays().length;
  return `<table class="edt-vol"><thead><tr><th>Domaine</th>${v.lv.map((l) => `<th><span class="edt-dot" style="background:${esc(l.couleur)}"></span>${esc(l.nom)}</th>`).join('')}</tr></thead><tbody>
    ${cats.map((c) => `<tr><th>${esc(c.nom)}</th>${v.lv.map((l) => { const m = v.vol[l.code][c.key] || 0; return `<td>${m ? `<b>${fmtDur(m)}</b> <small>${Math.round((m / Math.max(1, v.tot[l.code])) * 100)} %</small>` : '<span class="muted">—</span>'}</td>`; }).join('')}</tr>`).join('')}
    </tbody><tfoot><tr><th>Temps de classe par semaine (${plural(nb, 'jour', 'jours')})</th>${v.lv.map((l) => `<td><b>${fmtDur(v.tot[l.code])}</b></td>`).join('')}</tr></tfoot></table>`;
}
function edtChecksHTML(v) {
  const items = [];
  const noPhys = v.lv.filter((l) => v.phys[l.code].length);
  items.push(noPhys.length ? `<li class="ko">Pas d’activité physique prévue : ${noPhys.map((l) => `${esc(l.code)} le ${v.phys[l.code].map((d) => JOURS_NOMS[d]).join(', ')}`).join(' ; ')}.</li>` : '<li class="ok">Une activité physique chaque jour, pour chaque niveau.</li>');
  items.push(v.recre.length ? `<li class="ko">Récréations hors de la fourchette de 15 à 30 minutes par demi-journée : ${v.recre.map((r) => `${JOURS_NOMS[r.wd]} ${r.h === 'am' ? 'matin' : 'après-midi'} (${r.m} min)`).join(', ')}.</li>` : '<li class="ok">Récréations de 15 à 30 minutes par demi-journée.</li>');
  const autres = v.lv.some((l) => v.vol[l.code].autres);
  if (autres) items.push('<li class="ko">Certains créneaux n’ont pas de domaine : touchez-les dans la grille pour le choisir.</li>');
  return `<ul class="edt-checks">${items.join('')}</ul><p class="muted small">Les domaines sont devinés d’après les ateliers rattachés, le nom et le contenu des créneaux ; touchez un créneau pour les corriger. Quand une activité a plusieurs domaines, sa durée est partagée à parts égales. Repères : 24 heures d’enseignement par semaine ; récréations de 15 à 30 minutes par demi-journée à l’école maternelle.</p>`;
}
/* donne à un jour sa propre journée type, copie de la journée commune */
function edtMakeOwn(wd) {
  const m = JSON.parse(JSON.stringify(modele()));
  Object.assign(m, { id: 'modele-' + wd, jourSemaine: wd, titre: 'Journée type du ' + JOURS_NOMS[wd], createdAt: Date.now(), updatedAt: Date.now() });
  m.creneaux.forEach((c) => { c.id = uid(); });
  S.journaux.push(m); return m;
}
/* modalités de travail d'une activité (surtout pour les ateliers) */
const EDT_MODS = [['dirige', 'Dirigé'], ['semi', 'Semi-dirigé'], ['autonomie', 'En autonomie'], ['atsem', 'Avec l’ATSEM']];
const edtMods = (cell) => EDT_MODS.filter(([k]) => (cell.modalites || []).includes(k));
/* fenêtre d'un créneau : tout se modifie ici, sur un brouillon enregistré à la fin. cid vide : nouveau créneau */
function edtSlotDialog(wd, cid) {
  const L = edtLayout(); const neuf = !cid; const lv = activeLevels(); const clone = (o) => JSON.parse(JSON.stringify(o));
  const bl = neuf ? null : L.blocs.find((b) => b.x.c.id === cid && b.days.includes(wd)); if (!neuf && !bl) return;
  const x = bl && bl.x; const m = wd ? dayModel(wd) || modele() : modele(); const commune = !m.jourSemaine;
  const c = neuf ? creneau('', '', '', true) : clone(x.c); c.cells = c.cells || {};
  const cell = (k) => (c.cells[k] = c.cells[k] || { texte: '', ateliers: [] });
  const pareil = (d) => (neuf ? null : L.cols.find((col) => col.wd === d).cs.find((y) => y.a === x.a && y.b === x.b && y.seul) || (d === wd ? x : null));
  let sel = neuf ? (wd ? [wd] : [...L.days]) : [...bl.days];
  let portee = S.ui.edtPortee || 'tous';
  /* choix des domaines : D est le brouillon, chaque boîte .edt-dm est redessinée seule (sans toucher au reste de la fenêtre) */
  let D = edtLireDoms(c); const nTous = lv.length > 1 ? `les ${lv.length} niveaux` : 'la classe';
  const domCorps = (k) => {
    const H = k === 'tous' ? { d: [], s: {} } : D.tous; const P = D[k];
    const puce = (act, on, her, data, txt) => `<button type="button" class="edt-chip ${act === 'edt-dom' ? 'dom' : 'sd'}" data-act="${act}" ${data} aria-pressed="${on || her}" ${her ? 'disabled title="Déjà choisi pour tous les niveaux"' : ''}>${esc(txt)}</button>`;
    const auto = (P.d.length || H.d.length || (k === 'tous') !== !!c.commun ? [] : edtAuto(c, k === 'tous' ? 'commun' : k)).map((z) => (edtCatOf(z) || {}).officiel || (edtCatOf(z) || {}).nom).filter(Boolean);
    const sous = EDT_CATS.filter((z) => P.d.includes(z.key) || H.d.includes(z.key)).map((z) => {
      const ch = P.s[z.key] || [], he = H.s[z.key] || []; const of = edtSousDe(z.key); const l = [...of, ...[...new Set([...he, ...ch])].filter((y) => !of.includes(y))];
      return l.length ? `<div class="edt-sds"><b>${esc(z.nom)} : sous-domaines</b><div class="edt-chips">${l.map((y) => puce('edt-sd', ch.includes(y), he.includes(y), `data-k="${z.key}" data-s="${esc(y)}"`, y)).join('')}</div></div>` : '';
    }).join('');
    return `<div class="edt-chips">${EDT_CATS.map((z) => puce('edt-dom', P.d.includes(z.key), H.d.includes(z.key), `data-k="${z.key}"`, z.officiel || z.nom)).join('')}</div>${sous}
      ${auto.length ? `<small class="muted">Sans choix, deviné automatiquement : ${esc(auto.join(', '))}.</small>` : ''}`;
  };
  const domNb = (k) => { const p = edtPropre(D, k); return p.d.length + edtSousListe(p.s).length; };
  const ouverts = new Set(lv.map((l) => l.code).filter((k) => domNb(k) || (!c.commun && !D.tous.d.length)));
  const domBoite = (k) => (k === 'tous' ? `<div class="field edt-tous"><span>Domaines et sous-domaines pour ${esc(nTous)}</span><div class="edt-dm" data-dm="tous">${domCorps('tous')}</div></div>`
    : `<details class="edt-plus" data-plus="${k}" ${ouverts.has(k) ? 'open' : ''}><summary>${c.commun ? `<span class="edt-dot" style="background:${esc((lv.find((z) => z.code === k) || {}).couleur)}"></span>` : ''}Domaines et sous-domaines en plus pour les ${esc(k)}<b class="sd-n" ${domNb(k) ? '' : 'hidden'}>${domNb(k)}</b></summary><div class="edt-dm" data-dm="${k}">${domCorps(k)}</div></details>`);
  const domPeindre = (b) => {
    const { act, k, s: sd } = b.dataset; const dm = b.closest('.edt-dm').dataset.dm;
    $$('.edt-dm', dlg).forEach((z) => { z.innerHTML = domCorps(z.dataset.dm); });
    $$('.edt-plus', dlg).forEach((z) => { const n = domNb(z.dataset.plus); const t = $('.sd-n', z); t.textContent = n; t.hidden = !n; });
    const f = $$(`.edt-dm[data-dm="${dm}"] [data-act=${act}][data-k="${k}"]`, dlg).find((z) => z.dataset.s === sd); if (f) f.focus({ preventScroll: true });
  };
  const zone = (k) => {
    const l = lv.find((z) => z.code === k); const ce = cell(k);
    const ats = (ce.ateliers || []).map(findAtelier).filter(Boolean);
    return `<div class="edt-zone" data-zone="${k}">${l ? `<h3><span class="edt-dot" style="background:${esc(l.couleur)}"></span>${esc(l.nom)}</h3>` : ''}
      <label class="field"><span>Activité</span><textarea rows="2" data-tx placeholder="Ce que font les élèves">${esc(ce.texte || '')}</textarea></label>
      <div class="edt-chips">${ats.map((a) => `<span class="chip">${esc(a.titre)}<button type="button" class="chip-x" data-act="edt-at-del" data-id="${a.id}" aria-label="Retirer l’atelier ${esc(a.titre)}">×</button></span>`).join('')}<button type="button" class="add-link" data-act="edt-at-add">+ atelier</button></div>
      <div class="field"><span>Modalité</span><div class="edt-chips">${EDT_MODS.map(([z, n]) => `<button type="button" class="edt-chip mod" data-act="edt-tog" data-k="${z}" aria-pressed="${(ce.modalites || []).includes(z)}">${n}</button>`).join('')}</div></div>
      ${l ? domBoite(k) : ''}
      <label class="field"><span>Commentaire</span><textarea rows="2" data-note placeholder="Organisation, lieu, intervenant…">${esc(ce.note || '')}</textarea></label></div>`;
  };
  const lire = () => {
    $$('[data-c]', dlg).forEach((i) => { c[i.dataset.c] = i.value.trim(); });
    $$('.edt-zone', dlg).forEach((z) => {
      const k = z.dataset.zone; const ce = cell(k);
      const on = (q) => $$(`.edt-chip.${q}[aria-pressed=true]`, z).map((y) => y.dataset.k); const mettre = (o, n, v) => { if (v.length) o[n] = v; else delete o[n]; };
      ce.texte = $('[data-tx]', z).value.trim(); mettre(ce, 'modalites', on('mod')); mettre(ce, 'note', $('[data-note]', z).value.trim());
    });
    edtEcrireDoms(c, D); $$('.edt-plus', dlg).forEach((z) => { if (z.open) ouverts.add(z.dataset.plus); else ouverts.delete(z.dataset.plus); });
    sel = $$('.edt-chip.jour[aria-pressed=true]', dlg).map((z) => +z.dataset.d);
    const p = $('input[name=edt-portee]:checked', dlg); if (p) portee = p.value;
  };
  const peindre = () => {
    const sc = $('.dlg-body', dlg) ? $('.dlg-body', dlg).scrollTop : 0;
    dlg.innerHTML = `<div class="dlg-head"><h2>${neuf ? 'Ajouter un créneau' : 'Modifier le créneau'}</h2><button class="icon-btn" data-act="close" aria-label="Fermer">${I.x}</button></div>
    <div class="dlg-body edt-dlg">
      <div class="edt-hor"><label class="field"><span>Début</span><input type="time" data-c="debut" value="${esc(c.debut || '')}"></label><label class="field"><span>Fin</span><input type="time" data-c="fin" value="${esc(c.fin || '')}"></label><label class="field edt-nom"><span>Moment</span><input data-c="moment" value="${esc(c.moment || '')}" placeholder="Ex. : Ateliers"></label></div>
      <div class="field"><span>Couleur de la case</span><div class="edt-chips edt-couls" role="radiogroup" aria-label="Couleur de la case">${[['', 'Sans couleur'], ...EDT_COULEURS].map(([h, n]) => `<button type="button" role="radio" class="edt-coul${h ? '' : ' sans'}" data-act="edt-coul" data-h="${h}" aria-checked="${edtCouleur(c) === h}" aria-label="${n}" title="${n}" style="${h ? `background:${h}` : ''}"></button>`).join('')}
        <label class="edt-autre${edtCouleur(c) && !EDT_COULEURS.some(([h]) => h === edtCouleur(c)) ? ' on' : ''}"><input type="color" data-coul value="${(edtCouleur(c) || '#F5BCAE').toLowerCase()}"> Autre couleur</label></div></div>
      <div class="field"><span>${neuf ? 'Jours concernés' : 'Jours de cette case (plusieurs jours qui se suivent : case fusionnée)'}</span><div class="edt-chips">${L.days.map((d) => { const ok = neuf || (d === wd || x.seul) && pareil(d); return `<button type="button" class="edt-chip jour" data-act="edt-tog" data-d="${d}" aria-pressed="${sel.includes(d)}" ${ok ? '' : 'disabled title="Pas de créneau aux mêmes horaires ce jour-là"'}>${esc(cap(JOURS_NOMS[d]))}</button>`; }).join('')}</div></div>
      ${!neuf && commune ? `<div class="field" role="radiogroup" aria-label="Portée des changements"><span>Appliquer les changements</span>
        <label class="radio"><input type="radio" name="edt-portee" value="tous" ${portee === 'tous' ? 'checked' : ''}> à tous les jours qui suivent la journée type commune</label>
        <label class="radio"><input type="radio" name="edt-portee" value="jours" ${portee === 'jours' ? 'checked' : ''}> seulement aux jours choisis ci-dessus</label></div>` : ''}
      <label class="check"><input type="checkbox" data-commun ${c.commun ? 'checked' : ''}> Tous ensemble (décochez pour une activité par niveau)</label>
      ${c.commun ? zone('commun') : ''}${domBoite('tous')}${c.commun ? (lv.length > 1 ? `<div class="edt-pluss">${lv.map((l) => domBoite(l.code)).join('')}</div>` : '') : lv.map((l) => zone(l.code)).join('')}
    </div>
    <div class="dlg-foot">${neuf ? '' : '<button class="btn quiet danger" data-act="edt-del">Supprimer</button>'}<button class="btn primary" data-act="edt-save">Enregistrer</button></div>`;
    $('.dlg-body', dlg).scrollTop = sc;
  };
  dlg.className = ''; dlg.style.width = 'min(760px, calc(100vw - 24px))'; dlg.innerHTML = '';
  peindre(); dlg.showModal();
  /* journées types visées : [{ md, s }], s = créneau à modifier ou à retirer. Crée la journée propre d'un jour s'il le faut. */
  const cibles = (change) => {
    const out = new Map(); const communs = L.days.filter((d) => !dayModel(d));
    const tous = neuf ? communs.length && communs.every((d) => sel.includes(d)) : commune && (portee === 'tous' || communs.every((d) => sel.includes(d)));
    if (tous) out.set(modele(), neuf ? null : x.c);
    for (const d of sel) {
      let md = dayModel(d); if (!md && tous) continue;
      let s = neuf ? null : pareil(d).c; if (!neuf && !change(s)) continue;
      if (!md) { md = edtMakeOwn(d); if (!neuf) s = jnSlots(md).find((y) => y.a === x.a && y.b === x.b).c; }
      out.set(md, s);
    }
    return out;
  };
  const finir = async (ms) => { S.ui.edtPortee = portee; for (const md of ms) await saveNow('journaux', md); dlg.close(); routes.edt(); };
  const noms = (ds) => ds.map((d) => JOURS_NOMS[d]).join(', ');
  /* la couleur se met à jour sur place : redessiner la fenêtre retirerait le champ, et l'iPad fermerait son sélecteur */
  const teinte = (h) => {
    if (h) c.couleur = h.toUpperCase(); else delete c.couleur;
    const v = edtCouleur(c); $$('.edt-coul', dlg).forEach((z) => z.setAttribute('aria-checked', z.dataset.h === v));
    $('.edt-autre', dlg).classList.toggle('on', !!v && !EDT_COULEURS.some(([z]) => z === v));
  };
  const surCouleur = (e) => { if (e.target.matches('[data-coul]')) teinte(e.target.value); };
  dlg.addEventListener('input', surCouleur); dlg.addEventListener('change', surCouleur);
  dlg.addEventListener('close', () => { dlg.removeEventListener('input', surCouleur); dlg.removeEventListener('change', surCouleur); }, { once: true });
  dlg.onchange = (e) => { if (e.target.matches('[data-commun]')) { lire(); edtBascule(c, e.target.checked); D = edtLireDoms(c); lv.forEach((l) => { if (domNb(l.code)) ouverts.add(l.code); }); peindre(); } };
  dlg.onclick = async (e) => {
    const b = e.target.closest('[data-act]'); if (!b) return; const act = b.dataset.act;
    if (act === 'close') { dlg.close(); return; }
    if (act === 'edt-tog') { b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'); return; }
    if (act === 'edt-dom' || act === 'edt-sd') {
      const P = D[b.closest('.edt-dm').dataset.dm]; const k = b.dataset.k;
      if (act === 'edt-dom') P.d = sousBascule(P.d, k); else P.s[k] = sousBascule(P.s[k], b.dataset.s);
      domPeindre(b); return;
    }
    if (act === 'edt-coul') { teinte(b.dataset.h); return; }
    lire();
    if (act === 'edt-at-del' || act === 'edt-at-add') {
      const k = b.closest('.edt-zone').dataset.zone; const ce = cell(k);
      if (act === 'edt-at-del') { ce.ateliers = ce.ateliers.filter((id) => id !== b.dataset.id); peindre(); }
      else openPicker(k === 'commun' ? null : k, (id) => { ce.ateliers = ce.ateliers || []; if (!ce.ateliers.includes(id)) ce.ateliers.push(id); peindre(); });
      return;
    }
    if (!sel.length) { toast('Choisissez au moins un jour.'); return; }
    if (act === 'edt-del') {
      const tous = commune && portee === 'tous';
      if (!confirm(`Supprimer « ${x.c.moment || 'ce créneau'} » ${tous ? 'de tous les jours qui suivent la journée type commune' : 'le ' + noms(sel)} ?`)) return;
      const cs = cibles(() => true); cs.forEach((s, md) => { md.creneaux = md.creneaux.filter((z) => z !== s); });
      await finir(cs.keys()); return;
    }
    if (act !== 'edt-save') return;
    if (minOf(c.debut) == null || minOf(c.fin) == null || minOf(c.fin) <= minOf(c.debut)) { toast('Indiquez une heure de début et une heure de fin, dans l’ordre.'); return; }
    if (!neuf) {
      const pos = sel.map((d) => L.days.indexOf(d));
      if (pos.some((p, i) => i && p !== pos[i - 1] + 1)) { toast('Pour fusionner, choisissez des jours qui se suivent.'); return; }
      const autres = sel.filter((d) => edtSig(pareil(d).c) !== edtSig(x.c));
      if (autres.length && !confirm(`Le contenu de ce créneau est différent : ${noms(autres)}. Le remplacer par celui-ci ?`)) return;
    }
    const pris = ['debut', 'fin', 'moment', 'commun', 'couleur', 'domaine', 'domaines', 'sousDomaines', 'tous', 'plus', 'cells'];
    const etat = (s) => JSON.stringify([s.debut, s.fin, edtSig(s)]); const cs = cibles((s) => etat(s) !== etat(c));
    cs.forEach((s, md) => {
      if (!s) { s = { id: uid() }; md.creneaux.push(s); }
      for (const k of pris) { if (c[k] === undefined) delete s[k]; else s[k] = clone(c[k]); }
      md.creneaux.sort((p, q) => (minOf(p.debut) ?? 1e4) - (minOf(q.debut) ?? 1e4));
    });
    const ms = new Set(cs.keys());
    if (!neuf) {
      const fin = (d) => jnSlots(dayModel(d) || modele()).filter((y) => y.a === minOf(c.debut) && y.b === minOf(c.fin));
      for (const d of L.days) fin(d).forEach((y) => { const av = JSON.stringify(y.c.fus); edtFusSet(y.c, sel, sel); if (av !== JSON.stringify(y.c.fus)) ms.add(dayModel(d) || modele()); });
    }
    await finir(ms);
  };
}
/* fusionne d'un coup tous les créneaux identiques de jours qui se suivent, ou sépare tout */
async function edtFuseAll(oui) {
  const ms = new Set(edtDays().map((d) => dayModel(d) || modele())); ms.forEach((m) => (m.creneaux || []).forEach((c) => { delete c.fus; }));
  if (oui) {
    const { cols } = edtLayout(); const faits = new Set();
    cols.forEach((col, i) => col.cs.filter((x) => x.seul).forEach((x) => {
      if (faits.has(col.wd + '|' + x.c.id)) return; const g = [col.wd]; const cs = new Set([x.c]);
      for (let j = i + 1; j < cols.length; j++) { const y = cols[j].cs.find((z) => z.seul && z.a === x.a && z.b === x.b && edtSig(z.c) === edtSig(x.c)); if (!y) break; g.push(cols[j].wd); cs.add(y.c); faits.add(cols[j].wd + '|' + y.c.id); }
      if (g.length > 1) cs.forEach((c) => { c.fus = [...(c.fus || []), g]; });
    }));
  }
  for (const m of ms) await saveNow('journaux', m);
  routes.edt();
}
/* impression : la grille suit la largeur réelle de la feuille (unité --u, en part de la largeur), en paysage comme en
   portrait : l'iPad et certaines imprimantes gardent le portrait. Deux tailles de texte sont calculées, une par format. */
function edtPrintHTML() {
  const root = $('#print-root'); const tailles = {};
  const html = `<div class="edt-feuille"><div class="pr edt-pr">${prHead('Emploi du temps', anneeCourante() ? anneeCourante().nom : '')}${edtGridHTML(true)}</div></div>`;
  root.innerHTML = html; const el = $('.edt-pr', root);
  for (const [n, W, H] of [['p', 1000, 655], ['q', 680, 930]]) {
    root.style.cssText = `display:block;position:absolute;left:0;top:0;visibility:hidden;width:${W}px`;
    let z = 1; for (; z > 0.4; z -= 0.02) { el.style.setProperty('--u', z.toFixed(2) + 'px'); if (el.getBoundingClientRect().height <= H) break; }
    tailles[n] = (z * 100 / W).toFixed(4);
  }
  root.style.cssText = ''; root.innerHTML = '';
  return html.replace('class="edt-feuille"', `class="edt-feuille" style="--p:${tailles.p};--q:${tailles.q}"`);
}
const edtPrint = () => printHTML(edtPrintHTML());
routes.edt = function viewEdt() {
  const v = edtVolumes(); const { blocs } = edtLayout(); const fus = blocs.some((b) => b.days.length > 1);
  main.innerHTML = `
  <header class="page-head"><h1>Emploi du temps</h1>
    <div class="actions"><button class="btn primary" data-act="edt-new">${I.plus} Ajouter un créneau</button><button class="btn" data-act="edt-fuse">Fusionner les cases identiques</button>${fus ? '<button class="btn" data-act="edt-unfuse">Tout séparer</button>' : ''}<button class="btn" data-act="edt-print">Imprimer</button></div></header>
  <p class="lead muted">La semaine type, jour par jour. Touchez une case pour la modifier : horaires, activité, couleur, domaines, modalité, commentaire, fusion avec les jours voisins. Les nouveaux cahiers journaux reprennent les horaires et les contenus de leur jour.</p>
  <div class="edt-wrap">${edtGridHTML()}</div>
  <h2 class="sec-title">Volumes horaires par semaine</h2>
  <div class="edt-volwrap">${edtVolumesHTML(v)}${edtChecksHTML(v)}</div>`;
  main.onclick = async (e) => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const wd = +b.dataset.wd; const act = b.dataset.act;
    if (act === 'edt-slot') edtSlotDialog(wd, b.dataset.cid);
    else if (act === 'edt-new') edtSlotDialog(wd || 0, null);
    else if (act === 'edt-fuse') edtFuseAll(true);
    else if (act === 'edt-unfuse') edtFuseAll(false);
    else if (act === 'edt-perso') {
      const m = edtMakeOwn(wd); await saveNow('journaux', m);
      toast(`Le ${JOURS_NOMS[wd]} a maintenant sa propre journée type.`); location.hash = '#journaux/' + m.id;
    } else if (act === 'edt-drop') {
      const m = dayModel(wd); if (!m || !confirm(`Supprimer la journée type du ${JOURS_NOMS[wd]} ? Ce jour suivra de nouveau la journée type commune.`)) return;
      await flushSaves(); await corbeilleMettre({ type: 'Journée type', titre: modelLabel(m), objets: [{ st: 'journaux', o: m }] }); await DB.del('journaux', m.id); S.journaux = S.journaux.filter((x) => x !== m); routes.edt();
    } else if (act === 'edt-print') edtPrint();
  };
};

/* =====================================================================
   Nouvelle année scolaire : change SEULEMENT les élèves, le plan de classe et le calendrier (année + vacances).
   - préparation : S.settings.passage (faite à l'avance, appliquée à la rentrée) ;
   - anciennes classes : S.settings.classes = [{ id, anneeId, nom, le, eleves }] ; un plan archivé porte p.classe = id ;
   - retour en arrière : entrée « passage » de la corbeille, pendant 30 jours.
   Les identifiants dérivent de celui de la préparation : deux appareils qui l'appliquent obtiennent la même chose.
   ===================================================================== */
const PS_PART = 'part';
const psArchive = (id) => (S.settings.classes || []).find((x) => x.id === id) || null;
/* élèves d'un plan : ceux de sa classe archivée, sinon la classe actuelle */
const plEleves = (p) => (p.classe ? (psArchive(p.classe) || { eleves: [] }).eleves : S.eleves);
const psFait = () => S.corbeille.filter((e) => e.passage).sort((a, b) => b.supprimeLe - a.supprimeLe)[0] || null;
function psSuivant(code) { const l = activeLevels().map((x) => x.code); const i = l.indexOf(code); return i < 0 ? code : l[i + 1] || PS_PART; }
const psDest = (P, e) => P.choix[e.id] || psSuivant(e.niveau);
const psDu = () => { const P = S.settings.passage; return P && todayISO() >= P.debut ? P : null; };
function psAnneeDefauts(y) {
  const a = S.settings.annees.find((x) => anneeDebutY(x) === y); if (a) return { debut: a.debut, fin: a.fin, zone: zoneOf(a) };
  const av = S.settings.annees.find((x) => anneeDebutY(x) === y - 1);
  return { debut: `${y}-09-01`, fin: `${y + 1}-07-04`, zone: zoneOf(av || anneeCourante()) };
}
function psBrouillon() {
  if (S.ui.ps) return S.ui.ps;
  if (S.settings.passage) return (S.ui.ps = clone(S.settings.passage));
  const t = todayISO(); const com = anneesTriees().filter((a) => a.debut <= t).slice(-1)[0]; const y = com ? anneeDebutY(com) : +anneeScolaire().slice(0, 4);
  /* rentrée récente et classe précédente pas encore archivée : c'est l'année qui vient de commencer qu'on prépare */
  const recent = com && t < addDays(com.debut, 60) && S.settings.annees.some((a) => anneeDebutY(a) === y - 1) && !(S.settings.classes || []).some((c) => c.y === y - 1);
  const yn = recent ? y : y + 1;
  return (S.ui.ps = { id: uid(), y: yn, ...psAnneeDefauts(yn), quand: 'rentree', choix: {}, nouveaux: [], effacer: true, places: true });
}
/* l'année et ses vacances : créées si besoin, sinon mises à jour */
function psAnnee(P) {
  let a = S.settings.annees.find((x) => anneeDebutY(x) === P.y);
  if (!a) { a = { id: 'an-' + P.id, nom: `${P.y}-${P.y + 1}`, debut: P.debut, fin: P.fin }; S.settings.annees.push(a); }
  a.debut = P.debut; a.fin = P.fin; if (zoneOf(a) !== P.zone) a.zone = P.zone;
  return a;
}
async function psAppliquer(P) {
  await flushSaves(); await autoBackup({ force: true });
  const cid = 'pass-' + P.id;
  if (psArchive(P.id)) { S.settings.passage = null; await saveSettings(true); return; } /* déjà fait sur l'autre appareil */
  /* si l'opération avait été interrompue, on repart de la liste d'origine, jamais d'une liste à moitié changée */
  let ent = S.corbeille.find((x) => x.id === cid); const avant = clone(ent ? ent.passage.eleves : S.eleves);
  const an = psAnnee(P); const old = S.settings.annees.find((x) => anneeDebutY(x) === P.y - 1); const nom = old ? old.nom : `${P.y - 1}-${P.y}`;
  const plans = S.plans.filter((p) => !p.classe && p.anneeId !== an.id && !String(p.id).startsWith('pl-' + P.id));
  if (!ent) {
    ent = { id: cid, type: 'Changement d’année', titre: `Classe ${nom}, avant le passage en ${an.nom}`, objets: [], refs: [], fichiers: [], supprimeLe: Date.now(), updatedAt: Date.now(), passage: { id: P.id, nom: an.nom, eleves: avant, plans: plans.map((p) => p.id) } };
    await DB.put('corbeille', ent); S.corbeille.push(ent);
  }
  const reste = avant.filter((e) => psDest(P, e) !== PS_PART).map((e) => ({ ...e, niveau: psDest(P, e) })); const ids = new Set(reste.map((e) => e.id));
  const archive = { id: P.id, y: P.y - 1, anneeId: old ? old.id : '', nom, le: Date.now(), eleves: avant.map((e) => {
    const o = { id: e.id, prenom: e.prenom, nom: e.nom || '', niveau: e.niveau }; if (ids.has(e.id)) return o;
    o.parti = true; if (!P.effacer) { if (e.naissance) o.naissance = e.naissance; if (e.photo) o.photo = e.photo; } return o;
  }) };
  for (const p of plans) {
    const nid = `pl-${P.id}-${p.id}`;
    if (!S.plans.some((x) => x.id === nid)) {
      const n = { ...clone(p), id: nid, anneeId: an.id, createdAt: Date.now(), updatedAt: Date.now() };
      n.eleves = P.places ? (n.eleves || []).filter((s) => ids.has(s.id)) : []; S.plans.push(n); await saveNow('plans', n);
    }
    p.classe = P.id; await saveNow('plans', p);
  }
  S.eleves = [...reste, ...P.nouveaux.filter((e) => !ids.has(e.id)).map((e) => clone(e))]; S.elevesModifie = Date.now(); clearTimeout(saveEleves.t);
  await DB.put('meta', { key: 'eleves', list: S.eleves, modifie: S.elevesModifie });
  S.settings.classes = [...(S.settings.classes || []), archive]; S.settings.passage = null; await saveSettings(true);
  S.ui.ps = null; S.ui.planId = null; S.ui.plSel = null; applyBrand(); majCorbeille();
}
/* retour en arrière : chaque élève retrouve son niveau ; les nouveaux et les plans créés vont dans la corbeille */
async function psAnnuler(e) {
  await flushSaves(); const A = e.passage; const act = new Map(S.eleves.map((x) => [x.id, x])); const ids = new Set(A.eleves.map((x) => x.id));
  const neufs = S.eleves.filter((x) => !ids.has(x.id));
  if (neufs.length) await corbeilleMettre({ type: 'Élèves', titre: `Élèves ajoutés en ${A.nom}`, objets: neufs.map((o) => ({ st: 'eleves', o })) });
  const pn = S.plans.filter((p) => String(p.id).startsWith(`pl-${A.id}-`));
  if (pn.length) await corbeilleMettre({ type: 'Plan de classe', titre: `Plan de classe ${A.nom}`, objets: pn.map((o) => ({ st: 'plans', o })) });
  for (const p of pn) { S.plans = S.plans.filter((x) => x !== p); await DB.del('plans', p.id); }
  for (const p of S.plans) if (p.classe === A.id) { delete p.classe; await saveNow('plans', p); }
  S.eleves = A.eleves.map((o) => { const c = act.get(o.id); return c ? { ...c, niveau: o.niveau } : clone(o); }); S.elevesModifie = Date.now(); clearTimeout(saveEleves.t);
  await DB.put('meta', { key: 'eleves', list: S.eleves, modifie: S.elevesModifie });
  S.settings.classes = (S.settings.classes || []).filter((x) => x.id !== A.id); S.settings.passage = null; await saveSettings(true);
  S.corbeille = S.corbeille.filter((x) => x !== e); await DB.del('corbeille', e.id);
  S.ui.ps = null; S.ui.planId = null; S.ui.plSel = null; applyBrand(); majCorbeille();
}
/* le jour de la rentrée. Relié à un dossier : seulement après un échange réussi, pour connaître l'état des autres appareils */
let psBusy = false;
async function psVerifier() {
  const P = psDu(); if (!P || psBusy || dlg.open || dlg2.open || S.ui.plBusy || (Disk.meta.handle && !Sync.ok)) return;
  psBusy = true;
  try {
    await psAppliquer(clone(P)); toast(`Bonne rentrée ! La classe ${P.y}-${P.y + 1} est en place : élèves, plan de classe et vacances.`, true);
    if (['accueil', 'etiquettes', 'plan', 'annee', 'remplacant', 'corbeille'].includes(currentRoute()[0] || 'accueil')) route();
  } catch (e) { console.error(e); } finally { psBusy = false; }
}
setInterval(() => { if (S.settings && psDu()) { if (Disk.meta.handle) dataSyncSoon(); else psVerifier(); } }, 10 * 60000);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && S.settings && !Disk.meta.handle) psVerifier(); });
function psAccueilHTML() {
  if (psDu()) return '<section class="panel ps-info"><p>C’est la rentrée : la nouvelle classe que vous avez préparée se mettra en place dès que OneDrive sera joignable.</p><a class="btn small" href="#annee">Voir ou faire le passage maintenant</a></section>';
  const f = psFait(); return f && Date.now() - f.supprimeLe < 7 * 864e5 ? `<section class="panel ps-info"><p>La classe ${esc(f.passage.nom)} est en place : élèves, plan de classe et vacances.</p><a class="btn small" href="#annee">Vérifier ou annuler</a></section>` : '';
}
function psResumeHTML(P) {
  const lv = activeLevels(); const par = (k) => S.eleves.filter((e) => psDest(P, e) === k); const partis = par(PS_PART); const plans = S.plans.filter((p) => !p.classe && p.anneeId !== (S.settings.annees.find((a) => anneeDebutY(a) === P.y) || {}).id);
  const vac = vacancesOfficielles({ debut: P.debut, zone: P.zone }); const ex = S.settings.annees.find((a) => anneeDebutY(a) === P.y);
  return `<ul>${lv.map((l) => { const n = par(l.code).length; const x = P.nouveaux.filter((e) => e.niveau === l.code).length; return `<li><b>${esc(l.nom)}</b> : ${plural(n + x, 'élève', 'élèves')}${x ? ` (dont ${plural(x, 'nouveau', 'nouveaux')})` : ''}</li>`; }).join('')}
    <li><b>Quittent la classe</b> : ${partis.length ? `${partis.length} (${esc(partis.map((e) => e.prenom).join(', '))})` : 'personne'}</li>
    <li><b>Plan de classe</b> : ${plans.length ? `${plural(plans.length, 'plan archivé', 'plans archivés')}, ${plans.length > 1 ? 'copiés' : 'copié'} pour la nouvelle année avec les mêmes meubles` : 'aucun plan à reprendre'}</li>
    <li><b>Calendrier</b> : année ${P.y}-${P.y + 1}, du ${esc(fmtDM(P.debut))} au ${esc(fmtDM(P.fin))}, ${ex && Array.isArray(ex.vacances) ? 'vacances déjà saisies à la main' : vac ? `vacances officielles de la zone ${P.zone}` : 'vacances à saisir'}</li></ul>
    <p class="muted">Ne changent pas : ateliers, séquences, cahiers journaux, emploi du temps, planifications, programmation, progressions, rotations et documents.</p>`;
}
routes.annee = function viewAnnee() {
  const P = psBrouillon(); const lv = activeLevels(); const prep = S.settings.passage; const fait = psFait(); const t = todayISO(); const passe = P.debut <= t;
  const ex = S.settings.annees.find((a) => anneeDebutY(a) === P.y); const perso = ex && Array.isArray(ex.vacances);
  const vac = perso ? vacancesOf(ex) : vacancesOfficielles({ debut: P.debut, zone: P.zone });
  const opts = (v, part) => [...lv.map((l) => [l.code, l.nom]), ...(part ? [[PS_PART, 'Quitte la classe']] : [])].map(([k, n]) => `<option value="${k}" ${k === v ? 'selected' : ''}>${esc(n)}</option>`).join('');
  const codes = [...new Set(sortedEleves().map((e) => e.niveau))]; const classes = [...(S.settings.classes || [])].sort((a, b) => b.le - a.le); const base = anneeDebutY(anneesTriees().filter((a) => a.debut <= t).slice(-1)[0] || { debut: t });
  main.innerHTML = `<header class="page-head"><h1>Nouvelle année scolaire</h1></header>
  <p class="lead muted">Prépare la classe suivante. Seuls les élèves, le plan de classe et les dates de vacances changent ; tout le reste est conservé tel quel.</p>
  ${fait ? `<div class="ps-note"><p>Le passage en ${esc(fait.passage.nom)} a été fait le ${esc(new Date(fait.supprimeLe).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }))}. Vous pouvez revenir en arrière pendant ${CORB_JOURS} jours.</p><button class="btn small" data-act="ps-undo">Annuler le passage</button></div>` : ''}
  ${prep ? `<div class="ps-note"><p>La classe ${prep.y}-${prep.y + 1} est prête. ${passe ? 'La date de rentrée est passée.' : `Elle se mettra en place toute seule le ${esc(fmtDM(prep.debut))}.`}</p><button class="btn small" data-act="ps-non">Abandonner la préparation</button></div>` : ''}
  <section class="ps-sec"><h2>1. L’année et les vacances</h2>
    <div class="ps-row"><label class="field"><span>Année</span><select data-ps="y">${[...new Set([base, base + 1, P.y])].sort().map((y) => `<option value="${y}" ${y === P.y ? 'selected' : ''}>${y}-${y + 1}</option>`).join('')}</select></label>
      <label class="field"><span>Rentrée des élèves</span><input type="date" data-ps="debut" value="${esc(P.debut)}"></label><label class="field"><span>Dernier jour</span><input type="date" data-ps="fin" value="${esc(P.fin)}"></label>
      <label class="field"><span>Zone de vacances</span><select data-ps="zone">${Object.entries(ZONES).map(([k, n]) => `<option value="${k}" ${P.zone === k ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label></div>
    ${vac ? `<ul class="ps-vac">${vac.map((v) => `<li><b>${esc(v.nom)}</b> du ${esc(fmtDM(v.debut))} au ${esc(fmtDM(v.fin))}</li>`).join('')}</ul><p class="muted small">${perso ? 'Vacances saisies à la main dans les réglages.' : 'Calendrier officiel.'} Vous pourrez ajuster les dates et ajouter des jours sans classe dans Réglages, « Calendrier scolaire ».</p>`
      : '<p class="warn">Le calendrier officiel de cette année n’est pas encore connu de l’application. Après validation, saisissez les vacances dans Réglages, « Calendrier scolaire ».</p>'}</section>
  <section class="ps-sec"><h2>2. Les élèves</h2>
    ${codes.length ? codes.map((c) => { const g = sortedEleves().filter((e) => e.niveau === c); return `<div class="ps-grp"><h3>${gm(c, 'sm')} ${esc((levelOf(c) || {}).nom || c)} <span class="muted">(${g.length})</span></h3><div class="ps-els">${g.map((e) => `<label class="ps-el"><span>${esc([e.prenom, e.nom].filter(Boolean).join(' '))}</span><select data-ps-el="${esc(e.id)}" aria-label="L’an prochain : ${esc(e.prenom)}">${opts(psDest(P, e), true)}</select></label>`).join('')}</div></div>`; }).join('') : '<p class="muted">Aucun élève dans la liste actuelle.</p>'}
    <div class="ps-grp"><h3>Nouveaux élèves <span class="muted">(${P.nouveaux.length})</span></h3>
      ${P.nouveaux.length ? `<div class="ps-els">${P.nouveaux.map((e) => `<div class="ps-el"><span>${esc([e.prenom, e.nom].filter(Boolean).join(' '))}${e.naissance ? ` <small class="muted">${esc(parseISO(e.naissance).toLocaleDateString('fr-FR'))}</small>` : ''}</span><select data-ps-nv="${esc(e.id)}" aria-label="Niveau de ${esc(e.prenom)}">${opts(e.niveau)}</select><button class="icon-btn" data-act="ps-nv-del" data-id="${esc(e.id)}" aria-label="Retirer ${esc(e.prenom)}">${I.trash}</button></div>`).join('')}</div>` : ''}
      <div class="ps-row"><label class="field ps-txt"><span>Un élève par ligne</span><textarea id="ps-txt" rows="4" placeholder="Léa&#10;MARTIN Inès 12/03/2024&#10;Sacha MS">${esc(S.ui.psTxt || '')}</textarea></label><label class="field"><span>Niveau</span><select id="ps-lv">${opts(S.ui.psLv || (lv[0] || {}).code)}</select></label></div>
      <button class="btn small" data-act="ps-nv-add">${I.plus} Ajouter à la liste</button> <span class="muted small">Vous pourrez aussi les ajouter plus tard, dans « Élèves et étiquettes ».</span></div>
    <label class="check"><input type="checkbox" data-ps="effacer" ${P.effacer ? 'checked' : ''}> Pour les élèves qui partent, garder seulement le prénom, le nom, le niveau et la place sur le plan (effacer photo et date de naissance)</label></section>
  <section class="ps-sec"><h2>3. Le plan de classe</h2><p>Le plan actuel est archivé avec l’ancienne classe. Le nouveau garde la pièce et les meubles.</p>
    <label class="check"><input type="checkbox" data-ps="places" ${P.places ? 'checked' : ''}> Laisser à leur place les élèves qui restent (sinon, toutes les places sont vides)</label></section>
  <section class="ps-sec"><h2>4. Résumé</h2><div id="ps-resume">${psResumeHTML(P)}</div>
    ${passe ? '' : `<div class="field" role="radiogroup" aria-label="Quand changer de classe"><label class="radio"><input type="radio" name="ps-quand" value="rentree" ${P.quand !== 'tout' ? 'checked' : ''}> Changer de classe tout seul à la rentrée, le ${esc(fmtDM(P.debut))}</label><label class="radio"><input type="radio" name="ps-quand" value="tout" ${P.quand === 'tout' ? 'checked' : ''}> Changer de classe maintenant</label></div>`}
    <p><button class="btn primary" data-act="ps-ok">${passe || P.quand === 'tout' ? 'Passer à la nouvelle année' : prep ? 'Enregistrer les changements' : 'Enregistrer la préparation'}</button></p></section>
  ${classes.length ? `<section class="ps-sec"><h2>Anciennes classes</h2>${classes.map((c) => `<details class="ps-old" data-id="${esc(c.id)}"><summary>${esc(c.nom)} <span class="muted small">${plural(c.eleves.length, 'élève', 'élèves')}</span></summary>${[...new Set(c.eleves.map((e) => e.niveau))].sort((a, b) => levelRank(a) - levelRank(b)).map((k) => `<p>${gm(k, 'sm')} ${c.eleves.filter((e) => e.niveau === k).map((e) => `${esc([e.prenom, e.nom].filter(Boolean).join(' '))}${e.parti ? ' <small class="muted">(parti)</small>' : ''}`).join(', ')}</p>`).join('')}
    <p>${S.plans.filter((p) => p.classe === c.id).map((p) => `<a class="btn small" href="#plan/${encodeURIComponent(p.id)}">Plan : ${esc(p.nom)}</a> `).join('')}<button class="btn small quiet danger" data-act="ps-old-del">Mettre cette liste à la corbeille</button></p></details>`).join('')}</section>` : ''}`;
  const resume = () => { $('#ps-resume').innerHTML = psResumeHTML(P); };
  const redessiner = () => { const y = window.scrollY; routes.annee(); window.scrollTo(0, y); };
  main.oninput = (e) => { if (e.target.id === 'ps-txt') S.ui.psTxt = e.target.value; };
  main.onchange = (e) => {
    const x = e.target; const k = x.dataset.ps;
    if (x.dataset.psEl) { P.choix[x.dataset.psEl] = x.value; resume(); }
    else if (x.dataset.psNv) { P.nouveaux.find((n) => n.id === x.dataset.psNv).niveau = x.value; resume(); }
    else if (x.id === 'ps-lv') S.ui.psLv = x.value;
    else if (x.name === 'ps-quand') { P.quand = x.value; redessiner(); }
    else if (k === 'effacer' || k === 'places') P[k] = x.checked;
    else if (k === 'y') { P.y = +x.value; Object.assign(P, psAnneeDefauts(P.y)); redessiner(); }
    else if (k === 'zone') { P.zone = x.value; redessiner(); }
    else if (k && isISO(x.value)) { P[k] = x.value; resume(); }
  };
  main.onclick = async (e) => {
    const b = e.target.closest('[data-act]'); if (!b) return; const act = b.dataset.act;
    const ajouter = () => { const l = parseEleves($('#ps-txt').value, $('#ps-lv').value); P.nouveaux.push(...l); S.ui.psTxt = ''; return l.length; };
    if (act === 'ps-nv-add') { if (!ajouter()) { toast('Tapez au moins un prénom.'); return; } redessiner(); }
    else if (act === 'ps-nv-del') { P.nouveaux = P.nouveaux.filter((n) => n.id !== b.dataset.id); redessiner(); }
    else if (act === 'ps-non') { if (!confirm('Abandonner la préparation ? La classe actuelle ne change pas, et l’année reste dans votre calendrier.')) return; S.settings.passage = null; S.ui.ps = null; await saveSettings(true); routes.annee(); toast('Préparation abandonnée.'); }
    else if (act === 'ps-undo') { const f = psFait(); if (!f || !confirm(`Annuler le passage en ${f.passage.nom} ? Les élèves retrouvent leur niveau et l’ancien plan revient. Les élèves ajoutés et le nouveau plan vont dans la corbeille.`)) return; b.disabled = true; await psAnnuler(f); routes.annee(); toast('Passage annulé : la classe est comme avant.'); }
    else if (act === 'ps-old-del') {
      const c = psArchive(b.closest('[data-id]').dataset.id); if (!c || !confirm(`Mettre la liste ${c.nom} à la corbeille ? Les prénoms n’apparaîtront plus sur l’ancien plan de classe.`)) return;
      await corbeilleMettre({ type: 'Ancienne classe', titre: `Classe ${c.nom}`, objets: [{ st: 'classes', o: c }] }); S.settings.classes = S.settings.classes.filter((x) => x !== c); await saveSettings(true); routes.annee();
    } else if (act === 'ps-ok') {
      ajouter();
      if (!isISO(P.debut) || !isISO(P.fin) || P.fin <= P.debut || anneeDebutY(P) !== P.y) { toast('Vérifiez la date de rentrée et le dernier jour de l’année.'); redessiner(); return; }
      if (P.debut > todayISO() && P.quand !== 'tout') { psAnnee(P); S.settings.passage = clone(P); S.ui.ps = null; await saveSettings(true); applyBrand(); routes.annee(); window.scrollTo(0, 0); toast(`C’est prêt. La classe changera le ${fmtDM(P.debut)}.`); return; }
      resume(); if (!confirm(`Passer maintenant à la classe ${P.y}-${P.y + 1} ? Vous pourrez revenir en arrière pendant ${CORB_JOURS} jours.`)) { redessiner(); return; }
      b.disabled = true; psBusy = true; try { await psAppliquer(clone(P)); } finally { psBusy = false; }
      routes.annee(); window.scrollTo(0, 0); toast(`La classe ${P.y}-${P.y + 1} est en place.`);
    }
  };
};

/* =====================================================================
   Corbeille : ce qui est supprimé y reste 30 jours, avec ses fichiers (rangés dans « Corbeille » du dossier de stockage)
   entrée = { id, type, titre, objets: [{ st, o }], refs, fichiers, supprimeLe }
   ===================================================================== */
const CORB_JOURS = 30;
const fichierUtilise = (id, sauf) => [S.ateliers, S.journaux, S.documents].some((l) => l.some((x) => x.fileId === id)) || S.corbeille.some((e) => e !== sauf && (e.fichiers || []).includes(id));
async function corbeilleMettre({ type, titre, objets, refs = [] }) {
  const e = { id: uid(), type, titre: titre || 'Sans titre', objets: JSON.parse(JSON.stringify(objets)), refs, fichiers: objets.map((x) => x.o.fileId).filter(Boolean), supprimeLe: Date.now(), updatedAt: Date.now() };
  await DB.put('corbeille', e); S.corbeille.push(e); diskSyncSoon(); majCorbeille();
  return e;
}
async function corbeilleEffacer(e) {
  S.corbeille = S.corbeille.filter((x) => x !== e); await DB.del('corbeille', e.id);
  for (const f of e.fichiers || []) if (!fichierUtilise(f)) await dropFile(f);
  majCorbeille();
}
async function corbeillePurger() {
  const limite = Date.now() - CORB_JOURS * 864e5;
  for (const e of S.corbeille.filter((x) => x.supprimeLe < limite)) await corbeilleEffacer(e);
}
/* remet un élément à sa place ; rend un message si ce n'est pas possible */
async function corbeilleRestaurer(e) {
  if (e.passage) { await psAnnuler(e); return ''; }
  for (const { st, o } of e.objets) {
    if (st === 'journaux' && o.estModele && o.jourSemaine && dayModel(o.jourSemaine)) return `Le ${JOURS_NOMS[o.jourSemaine]} a déjà une journée type. Supprimez-la d’abord pour retrouver celle-ci.`;
    if (st === 'plannings' && planOfWeek(o.lundi)) return 'Cette semaine a déjà une planification. Supprimez-la d’abord pour retrouver celle-ci.';
    if (st === 'programmations' && S.programmations.some((x) => x.anneeId === o.anneeId)) return 'Cette année a déjà une programmation.';
  }
  let elv = false, reg = false;
  for (const { st, o: src } of e.objets) {
    const o = JSON.parse(JSON.stringify(src));
    if (st === 'eleves') { if (!S.eleves.some((x) => x.id === o.id)) { S.eleves.push(o); elv = true; } continue; }
    if (st === 'classes') { if (!psArchive(o.id)) { S.settings.classes = [...(S.settings.classes || []), o]; reg = true; } continue; }
    if (st === 'annees') { if (!S.settings.annees.some((x) => x.id === o.id)) { S.settings.annees.push(o); reg = true; } continue; }
    if (S[st].some((x) => x.id === o.id)) continue;
    if (st === 'journaux' && !o.estModele && journalOn(o.date)) o.titre = `${o.titre || ''} (restauré)`.trim();
    const dossierLa = (id) => S.dossiers.some((x) => x.id === id) || e.objets.some((x) => x.st === 'dossiers' && x.o.id === id);
    if (st === 'documents' && o.dossierId && !dossierLa(o.dossierId)) o.dossierId = null;
    if (st === 'dossiers' && o.parentId && !dossierLa(o.parentId)) o.parentId = null;
    S[st].push(o); await saveNow(st, o);
  }
  if (elv) await saveEleves(); if (reg) await saveSettings(true);
  /* remet les liens retirés au moment de la suppression, là où c'est encore possible */
  const touches = new Map(); const note = (st, o) => touches.set(st + o.id, [st, o]); const par = (st, id) => S[st].find((x) => x.id === id);
  for (const r of e.refs || []) {
    if (r.k === 'seq') { const q = par('sequences', r.id); const s = q && (q.seances || []).find((x) => x.id === r.s); if (s && !(s.ateliers || []).some((x) => x.id === r.en.id)) { s.ateliers = [...(s.ateliers || []), r.en]; note('sequences', q); } }
    else if (r.k === 'jr') { const j = par('journaux', r.id); const c = j && (j.creneaux || []).find((x) => x.id === r.c); const cell = c && (c.cells || {})[r.n]; if (cell && !(cell.ateliers || []).includes(r.a)) { cell.ateliers = [...(cell.ateliers || []), r.a]; note('journaux', j); } }
    else if (r.k === 'pl') { const p = par('plannings', r.id); if (p && !((p.cells || {})[r.c] || []).some((x) => x.id === r.en.id)) { (p.cells[r.c] = p.cells[r.c] || []).push(r.en); note('plannings', p); } }
    else if (r.k === 'rot') { const t = par('rotations', r.id); const c = t && (t.cells || {})[r.c]; if (c && !c.atelierId) { c.atelierId = r.a; note('rotations', t); } }
    else if (r.k === 'prg') { const p = par('programmations', r.id); const c = p && (p.cells || {})[r.c]; if (c && !(c.seqs || []).includes(r.q)) { c.seqs = [...(c.seqs || []), r.q]; note('programmations', p); } }
    else if (r.k === 'an') { const a = par('ateliers', r.id); if (a && !(a.annees || []).includes(r.an)) { a.annees = [...(a.annees || []), r.an]; note('ateliers', a); } }
  }
  for (const [st, o] of touches.values()) await saveNow(st, o);
  S.corbeille = S.corbeille.filter((x) => x !== e); await DB.del('corbeille', e.id); diskSyncSoon(); majCorbeille();
  return '';
}
function majCorbeille() { const el = $('#corb-link'); if (el) el.textContent = S.corbeille.length ? `Corbeille (${S.corbeille.length})` : 'Corbeille'; }
routes.corbeille = function viewCorbeille() {
  const list = [...S.corbeille].sort((a, b) => b.supprimeLe - a.supprimeLe);
  const reste = (e) => Math.max(1, Math.ceil((e.supprimeLe + CORB_JOURS * 864e5 - Date.now()) / 864e5));
  main.innerHTML = `<header class="page-head"><h1>Corbeille</h1>${list.length ? '<div class="actions"><button class="btn quiet danger" data-act="co-vider">Vider la corbeille</button></div>' : ''}</header>
  <p class="lead muted">Ce que vous supprimez reste ici ${CORB_JOURS} jours, avec ses fichiers, puis est effacé. La corbeille est la même sur tous vos appareils reliés à OneDrive.</p>
  ${list.length ? `<ul class="corb">${list.map((e) => `<li data-id="${e.id}"><div><strong>${esc(e.titre)}</strong><small>${esc(e.type)} · ${e.passage ? 'fait' : 'supprimé'} le ${esc(new Date(e.supprimeLe).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }))} · encore ${plural(reste(e), 'jour', 'jours')}</small></div>
    <div class="actions"><button class="btn small" data-act="co-rest">Restaurer</button><button class="btn small quiet danger" data-act="co-del">Effacer</button></div></li>`).join('')}</ul>` : '<div class="empty"><p>La corbeille est vide.</p></div>'}`;
  main.onclick = async (ev) => {
    const b = ev.target.closest('[data-act]'); if (!b) return; const li = b.closest('[data-id]'); const e = li && S.corbeille.find((x) => x.id === li.dataset.id);
    if (b.dataset.act === 'co-vider') { if (!confirm(`Effacer définitivement ${plural(S.corbeille.length, 'élément', 'éléments')} ? Cette action ne peut pas être annulée.`)) return; for (const x of [...S.corbeille]) await corbeilleEffacer(x); toast('Corbeille vidée.'); }
    else if (b.dataset.act === 'co-del' && e) { if (!confirm(`Effacer définitivement « ${e.titre} » ?`)) return; await corbeilleEffacer(e); }
    else if (b.dataset.act === 'co-rest' && e) { if (e.passage && !confirm(`Annuler le passage en ${e.passage.nom} et retrouver l’ancienne classe ?`)) return; b.disabled = true; const pb = await corbeilleRestaurer(e); toast(pb || `« ${e.titre} » est restauré.`); }
    else return;
    if (currentRoute()[0] === 'corbeille') routes.corbeille();
  };
};

/* =====================================================================
   Plusieurs ateliers à la fois : cocher des fiches, puis tout modifier d'un coup
   ===================================================================== */
const lotEtat = () => (S.ui.lot = S.ui.lot || { on: false, ids: new Set(), avant: null });
const LOT_CHAMPS = ['domaine', 'sousDomaines', 'niveaux', 'periodes', 'annees', 'type'];
function lotBarre(list) {
  const el = $('#af-lot'); if (!el) return; const L = lotEtat();
  if (L.on) { const vus = new Set(list.map((a) => a.id)); for (const id of [...L.ids]) if (!vus.has(id)) L.ids.delete(id); } /* jamais de fiche cochée mais cachée par un filtre */
  const n = L.ids.size;
  el.innerHTML = !L.on ? '' : `<div class="lot"><strong>${n ? plural(n, 'fiche cochée', 'fiches cochées') : 'Touchez les fiches à cocher'}</strong>
    <button class="btn small" data-act="lot-tout">${n && n === list.length ? 'Tout décocher' : `Tout cocher (${list.length})`}</button>
    <button class="btn small primary" data-act="lot-modif" ${n ? '' : 'disabled'}>Modifier…</button>
    <button class="btn small quiet danger" data-act="lot-del" ${n ? '' : 'disabled'}>Mettre à la corbeille</button>
    ${L.avant ? '<button class="btn small" data-act="lot-undo">Annuler la dernière modification</button>' : ''}
    <span class="spacer"></span><button class="btn small" data-act="lot-fin">Terminer</button></div>`;
}
async function lotClic(act, b) {
  const L = lotEtat(); const { list } = filteredAteliers();
  if (act === 'lot-on') { L.on = true; L.ids.clear(); L.avant = null; }
  else if (act === 'lot-fin') { L.on = false; L.ids.clear(); L.avant = null; }
  else if (act === 'lot-coche') { const id = b.dataset.id; if (L.ids.has(id)) L.ids.delete(id); else L.ids.add(id); b.setAttribute('aria-pressed', L.ids.has(id)); lotBarre(list); return true; }
  else if (act === 'lot-tout') { const tout = L.ids.size === list.length; L.ids = new Set(tout ? [] : list.map((a) => a.id)); }
  else if (act === 'lot-modif') { lotDialogue(S.ateliers.filter((a) => L.ids.has(a.id))); return true; }
  else if (act === 'lot-undo') {
    let n = 0; for (const { id, v } of L.avant || []) { const a = findAtelier(id); if (!a) continue; for (const k of LOT_CHAMPS) { if (v[k] === undefined) delete a[k]; else a[k] = JSON.parse(JSON.stringify(v[k])); } await saveNow('ateliers', a); n++; }
    L.avant = null; toast(`${plural(n, 'fiche remise', 'fiches remises')} comme avant.`);
  } else if (act === 'lot-del') {
    const l = S.ateliers.filter((a) => L.ids.has(a.id)); if (!confirm(`Mettre ${plural(l.length, 'fiche', 'fiches')} à la corbeille ? Vous pourrez les restaurer pendant ${CORB_JOURS} jours.`)) return true;
    for (const a of l) await deleteAtelier(a); L.ids.clear(); toast(`${plural(l.length, 'fiche mise', 'fiches mises')} à la corbeille.`);
  } else return false;
  const m = $('#lot-on'); if (m) m.hidden = L.on; renderAtelierGrid(); return true;
}
function lotDialogue(list) {
  if (!list.length) return; const lv = activeLevels();
  const domCommun = list.every((a) => a.domaine === list[0].domaine) ? list[0].domaine : '';
  const st = { domaine: null, modes: {}, sel: { sousDomaines: [], niveaux: [], periodes: [], annees: [] } };
  const domCible = () => (st.domaine !== null ? st.domaine : domCommun);
  const groupe = (k, titre, items, vide) => `<div class="field lot-g" data-k="${k}"><span>${titre}</span>${items.length ? `<select data-mode aria-label="${titre} : que faire">${[['', 'Ne pas changer'], ['ajouter', 'Ajouter'], ['retirer', 'Retirer'], ['remplacer', 'Remplacer par']].map(([v, n]) => `<option value="${v}" ${(st.modes[k] || '') === v ? 'selected' : ''}>${n}</option>`).join('')}</select>
    <div class="chip-row">${items.map(([v, n]) => `<button type="button" class="toggle" data-v="${esc(v)}" aria-pressed="${st.sel[k].includes(v)}">${esc(n)}</button>`).join('')}</div>` : `<p class="muted small">${vide}</p>`}</div>`;
  const sous = () => groupe('sousDomaines', 'Sous-domaines', sousDe(domCible()).map((x) => [x, x]), domCible() ? 'Ce domaine n’a pas de sous-domaine.' : 'Ces fiches n’ont pas toutes le même domaine : choisissez d’abord un domaine ci-dessus.');
  dlg.className = ''; dlg.style.width = 'min(640px, calc(100vw - 24px))';
  dlg.innerHTML = `<div class="dlg-head"><h2>Modifier ${plural(list.length, 'fiche', 'fiches')}</h2><button class="icon-btn" data-act="close" aria-label="Fermer">${I.x}</button></div>
  <div class="dlg-body stack">
    <label class="field"><span>Domaine</span><select id="lot-dom"><option value="*">Ne pas changer${domCommun ? ` (${esc(domCommun)})` : ''}</option>${S.settings.domaines.map((d) => `<option>${esc(d)}</option>`).join('')}</select></label>
    <div id="lot-sous">${sous()}</div>
    ${groupe('niveaux', 'Niveaux', lv.map((l) => [l.code, l.code]))}
    ${groupe('periodes', 'Périodes', S.settings.periodes.map((p) => [p, p]))}
    ${groupe('annees', 'Années scolaires', anneesTriees().map((a) => [a.id, a.nom]))}
    <label class="field"><span>Type d’atelier</span><select id="lot-type"><option value="*">Ne pas changer</option>${S.settings.types.map((d) => `<option>${esc(d)}</option>`).join('')}</select></label>
  </div>
  <div class="dlg-foot"><span class="spacer"></span><button class="btn" data-act="close">Annuler</button><button class="btn primary" data-act="lot-go">Appliquer</button></div>`;
  dlg.showModal(); S.onDlgClose = refreshView; dlg.oninput = null;
  dlg.onchange = (e) => {
    const g = e.target.closest('.lot-g'); if (g) st.modes[g.dataset.k] = e.target.value;
    else if (e.target.id === 'lot-dom') { st.domaine = e.target.value === '*' ? null : e.target.value; st.sel.sousDomaines = st.sel.sousDomaines.filter((x) => sousDe(domCible()).includes(x)); $('#lot-sous').innerHTML = sous(); }
  };
  dlg.onclick = async (e) => {
    const t = e.target.closest('.lot-g .toggle');
    if (t) { const k = t.closest('.lot-g').dataset.k; st.sel[k] = sousBascule(st.sel[k], t.dataset.v); t.setAttribute('aria-pressed', st.sel[k].includes(t.dataset.v)); if (!st.modes[k] && st.sel[k].length) { st.modes[k] = 'ajouter'; $('[data-mode]', t.closest('.lot-g')).value = 'ajouter'; } return; }
    const b = e.target.closest('[data-act]'); if (!b) return;
    if (b.dataset.act === 'close') { dlg.close(); return; }
    if (b.dataset.act !== 'lot-go') return;
    b.disabled = true; const type = $('#lot-type').value; const avant = [];
    for (const a of list) {
      const v = {}; for (const k of LOT_CHAMPS) if (a[k] !== undefined) v[k] = JSON.parse(JSON.stringify(a[k])); const h = JSON.stringify(LOT_CHAMPS.map((k) => a[k]));
      if (st.domaine !== null && a.domaine !== st.domaine) { a.domaine = st.domaine; if (a.sousDomaines) a.sousDomaines = a.sousDomaines.filter((x) => sousDe(a.domaine).includes(x)); }
      if (type !== '*') a.type = type;
      for (const k of ['sousDomaines', 'niveaux', 'periodes', 'annees']) {
        const m = st.modes[k], sel = st.sel[k]; if (!m || (!sel.length && m !== 'remplacer')) continue;
        const cur = a[k] || []; a[k] = m === 'ajouter' ? [...cur, ...sel.filter((x) => !cur.includes(x))] : m === 'retirer' ? cur.filter((x) => !sel.includes(x)) : [...sel];
        if (k === 'niveaux') a[k] = sortCodes(a[k]);
      }
      if (JSON.stringify(LOT_CHAMPS.map((k) => a[k])) !== h) { await saveNow('ateliers', a); avant.push({ id: a.id, v }); }
    }
    if (avant.length) lotEtat().avant = avant;
    dlg.close(); toast(avant.length ? `${plural(avant.length, 'fiche mise à jour', 'fiches mises à jour')}.` : 'Aucune fiche à changer.');
  };
}

/* =====================================================================
   Cahier pour remplaçant : un document à imprimer, à partir de ce qui existe déjà
   ===================================================================== */
const RP_TEXTES = [
  ['contacts', 'Personnes à contacter', 'ATSEM, direction, collègues, téléphone de l’école…'],
  ['arrivee', 'Arrivée, sortie, cantine et garderie', 'Horaires, qui vient chercher, listes, portail…'],
  ['sante', 'Santé et besoins particuliers', 'Allergies, PAI, traitements, aménagements…'],
  ['habitudes', 'Habitudes de la classe', 'Rituels, responsables du jour, règles, signaux pour le calme…'],
  ['securite', 'Sécurité', 'Point de rassemblement, clés, trousse de secours…'],
  ['divers', 'Autres consignes', 'Où trouver le matériel, ce qu’il faut laisser pour mon retour…'],
];
const RP_PARTIES = [['textes', 'Consignes'], ['edt', 'Emploi du temps de la semaine'], ['cahiers', 'Cahier journal de chaque jour'], ['ateliers', 'Fiches des ateliers prévus (objectif, matériel, déroulement)'], ['eleves', 'Liste des élèves, avec des cases de présence'], ['plan', 'Plan de classe']];
const rpData = () => { const r = (S.settings.remplacant = S.settings.remplacant || {}); r.textes = r.textes || {}; r.sans = r.sans || []; return r; };
function rpJours(debut, n) { const out = []; let d = classOrNext(debut); while (out.length < n) { out.push(d); d = nextClassDay(d); } return out; }
/* cahier du jour, ou à défaut la journée type complétée par la planification (sans rien enregistrer) */
async function rpCahier(d) {
  const j = journalOn(d); if (j) return { j, pret: true };
  const c = await cloneJournal(modeleFor(d), d, {}); const p = planFor(d); if (p) prefillJournal(c, p); return { j: c, pret: false };
}
async function rpHTML(jours) {
  const r = rpData(); const avec = (k) => !r.sans.includes(k); const sec = []; const s = S.settings;
  const du = jours.length > 1 ? `Du ${fmtLong(jours[0]).toLowerCase()} au ${fmtLong(jours[jours.length - 1]).toLowerCase()}` : fmtLong(jours[0]);
  const txt = RP_TEXTES.filter(([k]) => String(r.textes[k] || '').trim());
  if (avec('textes')) sec.push(`<div class="pr">${prHead('Cahier pour remplaçant', du)}${txt.length ? `<div class="rp-txt">${txt.map(([k, n]) => `<div><h3>${n}</h3><p>${nl2br(r.textes[k].trim())}</p></div>`).join('')}</div>` : '<p>Aucune consigne écrite.</p>'}</div>`);
  if (avec('edt')) sec.push(edtPrintHTML());
  const cahiers = []; for (const d of jours) cahiers.push([d, await rpCahier(d)]);
  if (avec('cahiers')) for (const [d, { j, pret }] of cahiers) sec.push(j.kind === 'fichier' ? `<div class="pr">${prHead('Cahier journal', fmtLong(d))}<p>Le cahier de ce jour est un fichier joint (${esc(j.fileName || '')}) : il est à imprimer à part.</p></div>` : `${pret ? '' : '<p class="rp-note">Cahier non préparé : journée type habituelle, avec les ateliers planifiés.</p>'}${journalDocHTML(j)}`);
  if (avec('ateliers')) {
    const map = new Map();
    for (const [d, { j }] of cahiers) for (const c of j.creneaux || []) for (const k of c.commun ? ['commun'] : activeLevels().map((l) => l.code)) for (const id of ((c.cells || {})[k] || {}).ateliers || []) { const a = findAtelier(id); if (!a) continue; const m = map.get(id) || { a, q: new Set() }; m.q.add(`${fmtShort(d)}${c.debut ? ' à ' + c.debut : ''}${k === 'commun' ? '' : ', ' + k}`); map.set(id, m); }
    if (map.size) sec.push(`<div class="pr">${prHead('Ateliers prévus', du)}<table class="pr-t rp-at"><thead><tr><th style="width:24%">Atelier</th><th style="width:22%">Objectif</th><th style="width:22%">Matériel</th><th>Déroulement</th></tr></thead><tbody>${[...map.values()].map(({ a, q }) => `<tr><td><b>${esc(a.titre)}</b><br>${[...q].map(esc).join('<br>')}${a.fileId ? '<br><i>Fiche jointe à imprimer à part</i>' : ''}</td><td>${nl2br(a.objectif || '')}</td><td>${nl2br(a.materiel || '')}</td><td>${nl2br(a.notes || '')}</td></tr>`).join('')}</tbody></table></div>`);
  }
  if (avec('eleves') && S.eleves.length) sec.push(`<div class="pr">${prHead('Élèves de la classe', `${plural(S.eleves.length, 'élève', 'élèves')} · ${activeLevels().map((l) => `${l.code} : ${S.eleves.filter((e) => e.niveau === l.code).length}`).join(', ')}`)}<table class="pr-t rp-el" style="--h:${Math.max(11, Math.min(17, Math.floor(370 / S.eleves.length)))}pt"><thead><tr><th style="width:24pt">N°</th><th>Prénom</th><th>Nom</th><th style="width:46pt">Niveau</th>${jours.map((d) => `<th style="width:${jours.length > 3 ? 56 : 72}pt">${esc(fmtShort(d))}</th>`).join('')}<th>Remarques</th></tr></thead><tbody>${sortedEleves().map((e, i) => `<tr><td>${i + 1}</td><td><b>${esc(e.prenom)}</b></td><td>${esc(e.nom || '')}</td><td>${esc(e.niveau || '')}</td>${jours.map(() => '<td></td>').join('')}<td></td></tr>`).join('')}</tbody></table></div>`);
  const plan = avec('plan') && plCurrent(); if (plan) sec.push(plPrintHTML(plan));
  return sec.map((h, i) => `<div class="rp-sec${i ? ' suite' : ''}">${h}</div>`).join('');
}
routes.remplacant = function viewRemplacant(iso) {
  const r = rpData(); const st = (S.ui.rp = S.ui.rp || { debut: '', n: 1 }); if (isISO(iso)) { st.debut = iso; st.n = 1; } if (!isISO(st.debut)) st.debut = classOrNext(todayISO());
  const vide = { edt: !edtDays().length, eleves: !S.eleves.length, plan: !(S.plans || []).length };
  const etat = () => rpJours(st.debut, st.n).map((d) => `<li>${esc(fmtLong(d))} : ${journalOn(d) ? `<a href="#journaux/${journalOn(d).id}">cahier journal prêt</a>` : '<span class="muted">pas encore de cahier, la journée type sera imprimée</span>'}</li>`).join('');
  main.innerHTML = `<header class="page-head"><h1>Cahier pour remplaçant</h1><div class="actions"><a class="btn" href="#journaux">Cahiers journaux</a><button class="btn primary" data-act="rp-print">Imprimer ou PDF</button></div></header>
  <p class="lead muted">Un document prêt à laisser en cas d’absence. Il reprend ce qui est déjà dans l’application ; vous n’écrivez que les consignes, une fois pour toutes.</p>
  <div class="rp">
    <section><h2 class="sec-title">Jours d’absence</h2><div class="rp-dates"><label class="field"><span>Premier jour</span><input type="date" id="rp-d" value="${st.debut}"></label><label class="field"><span>Nombre de jours de classe</span><select id="rp-n">${[1, 2, 3, 4, 5, 6, 7, 8].map((n) => `<option ${n === st.n ? 'selected' : ''}>${n}</option>`).join('')}</select></label></div><ul id="rp-etat">${etat()}</ul></section>
    <section><h2 class="sec-title">À imprimer</h2><div class="stack">${RP_PARTIES.map(([k, n]) => `<label class="check"><input type="checkbox" data-rp="${k}" ${vide[k] ? 'disabled' : r.sans.includes(k) ? '' : 'checked'}> ${n}${vide[k] ? ' <span class="muted">(rien à imprimer pour l’instant)</span>' : ''}</label>`).join('')}</div></section>
    <section class="rp-large"><h2 class="sec-title">Consignes</h2><p class="muted small">Seules les rubriques remplies sont imprimées. Ces textes sont gardés avec vos données, dans votre OneDrive si vous l’avez connecté.</p><div class="rp-champs">${RP_TEXTES.map(([k, n, ph]) => `<label class="field"><span>${n}</span><textarea rows="4" data-rpt="${k}" placeholder="${ph}">${esc(r.textes[k] || '')}</textarea></label>`).join('')}</div></section>
  </div>`;
  main.oninput = (e) => { const k = e.target.dataset.rpt; if (k) { r.textes[k] = e.target.value; saveSettings(); } };
  main.onchange = (e) => {
    const t = e.target;
    if (t.id === 'rp-d') { if (isISO(t.value)) st.debut = t.value; } else if (t.id === 'rp-n') st.n = +t.value;
    else if (t.dataset.rp) { r.sans = t.checked ? r.sans.filter((x) => x !== t.dataset.rp) : [...r.sans, t.dataset.rp]; saveSettings(); return; } else return;
    $('#rp-etat').innerHTML = etat();
  };
  main.onclick = async (e) => {
    const b = e.target.closest('[data-act=rp-print]'); if (!b) return;
    await flushSaves(); const h = await rpHTML(rpJours(st.debut, st.n)); if (!h) { toast('Cochez au moins une partie à imprimer.'); return; }
    printHTML(h); toast('Dans la fenêtre d’impression, choisissez « Enregistrer au format PDF » comme imprimante pour obtenir un PDF.');
  };
};

init();
})();

