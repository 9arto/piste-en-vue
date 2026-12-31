/* Serveur d'essai : sert l'appli et imite Firebase (identité anonyme, lecture, écriture, direct) avec les VRAIES règles
   de docs/firebase-regles.json. Tout reste en mémoire sur ce Mac. Lancer : node tools/serveur_essai.js [port] */
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const Regles = require('./regles.js');
const TYPES = { html: 'text/html', js: 'text/javascript', css: 'text/css', png: 'image/png', svg: 'image/svg+xml', webmanifest: 'application/manifest+json' };

module.exports = function serveur(opts) {
  opts = opts || {};
  const R = Regles(), APP = path.join(__dirname, '..', 'app');
  const E = { base: null, flux: new Set(), jetons: {}, decalage: 0, panne: false, ecritures: 0, lectures: 0, refus: [] };
  const heure = () => Date.now() + E.decalage, alea = () => crypto.randomBytes(14).toString('hex');
  const donner = (uid) => { const j = 'j-' + alea(); E.jetons[j] = { uid, fin: heure() + 3600000 }; return j; };
  const qui = (u) => { const j = E.jetons[u.searchParams.get('auth')]; return !j ? undefined : j.fin < heure() ? 'expire' : { uid: j.uid }; };
  const envoyer = (f, type, d) => f.res.write('event: ' + type + '\ndata: ' + JSON.stringify(d) + '\n\n');

  E.ecrire = (chemins, auth) => {
    const r = R.ecrire(E.base, chemins, auth, heure());
    if (!r) { E.refus.push(Object.keys(chemins)); return false; }
    E.base = r.base; E.ecritures++;
    E.flux.forEach((f) => {
      if (!R.lire(E.base, f.chemin, f.auth, heure())) { envoyer(f, 'cancel', null); f.res.end(); E.flux.delete(f); return; }
      const maj = {}; let tout = false;
      Object.keys(chemins).forEach((c) => {
        const a = R.segs(c), b = R.segs(f.chemin), n = Math.min(a.length, b.length);
        if (a.slice(0, n).join('/') !== b.slice(0, n).join('/')) return;
        if (a.length <= b.length) tout = true; else maj[a.slice(b.length).join('/')] = R.at(E.base, a);
      });
      const l = Object.keys(maj);
      if (tout) envoyer(f, 'put', { path: '/', data: R.at(E.base, R.segs(f.chemin)) });
      else if (l.length === 1) envoyer(f, 'put', { path: '/' + l[0], data: maj[l[0]] });
      else if (l.length) envoyer(f, 'patch', { path: '/', data: maj });
    });
    return true;
  };

  const srv = http.createServer((req, res) => {
    const u = new URL(req.url, 'http://x'), p = decodeURIComponent(u.pathname);
    const json = (code, v) => { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(v === undefined ? '' : JSON.stringify(v)); };
    let corps = ''; req.setEncoding('utf8');
    req.on('data', (d) => { corps += d; if (corps.length > 5e5) req.destroy(); });
    req.on('end', () => {
      if (/^\/(db|auth)\//.test(p) && E.panne) return json(503, { error: 'panne' });
      if (p === '/auth/accounts:signUp') { const uid = alea(); return json(200, { localId: uid, idToken: donner(uid), refreshToken: 'long-' + uid, expiresIn: '3600' }); }
      if (p === '/auth/token') { const uid = (new URLSearchParams(corps).get('refresh_token') || '').replace('long-', ''); return json(200, { id_token: donner(uid), refresh_token: 'long-' + uid, expires_in: '3600' }); }
      if (p.startsWith('/db/')) {
        const chemin = p.slice(4).replace(/\.json$/, ''), auth = qui(u);
        if (auth === 'expire') return json(401, { error: 'Auth token is expired' });
        if (!auth) return json(401, { error: 'Permission denied' });
        if (req.method === 'GET') {
          if (!R.lire(E.base, chemin, auth, heure())) { E.refus.push('lire ' + chemin); return json(401, { error: 'Permission denied' }); }
          E.lectures++;
          const v = R.at(E.base, R.segs(chemin));
          if (!/event-stream/.test(req.headers.accept || '')) return json(200, v);
          res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' });
          const f = { res, chemin, auth }; E.flux.add(f); envoyer(f, 'put', { path: '/', data: v });
          res.on('close', () => E.flux.delete(f));
          return;
        }
        let v = null; try { v = req.method === 'DELETE' ? null : JSON.parse(corps); } catch (e) { return json(400, { error: 'Invalid data' }); }
        const maj = {};
        if (req.method === 'PATCH') Object.keys(v || {}).forEach((k) => { maj[chemin + '/' + k] = v[k]; }); else maj[chemin] = v;
        if (!E.ecrire(maj, auth)) return json(401, { error: 'Permission denied' });
        res.writeHead(204); return res.end();
      }
      if (p === '/js/config.js' && !opts.reel) { res.writeHead(200, { 'Content-Type': TYPES.js, 'Cache-Control': 'no-store' }); return res.end("window.App = window.App || {}; App.CONFIG = { cle: 'essai', base: location.origin + '/db', compte: location.origin + '/auth', jeton: location.origin + '/auth' };"); }
      const f = path.join(APP, p === '/' ? 'index.html' : path.normalize(p));
      if (!f.startsWith(APP) || (opts.sansSW && p === '/sw.js') || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return json(404, { error: 'absent' });
      res.writeHead(200, { 'Content-Type': TYPES[f.split('.').pop()] || 'application/octet-stream', 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(res);
    });
  });
  const battre = setInterval(() => E.flux.forEach((f) => envoyer(f, 'keep-alive', null)), 20000);
  E.couperFlux = () => { E.flux.forEach((f) => f.res.destroy()); E.flux.clear(); };
  E.expirer = () => { Object.values(E.jetons).forEach((j) => { j.fin = 0; }); };
  E.fermer = () => { clearInterval(battre); E.couperFlux(); srv.close(); srv.closeAllConnections(); };
  E.pret = new Promise((ok) => srv.listen(opts.port || (opts.reel ? 8765 : 0), opts.hote || '127.0.0.1', () => { E.port = srv.address().port; E.adresse = 'http://' + (opts.reel ? 'localhost' : '127.0.0.1') + ':' + E.port + '/'; /* vraie base : la clé Google n'accepte que localhost:8765 */ ok(E); }));
  return E;
};
if (require.main === module) module.exports({ port: Number(process.argv[2]) || 8791, hote: process.env.HOTE }).pret.then((E) => console.log('Essai : ' + E.adresse));
