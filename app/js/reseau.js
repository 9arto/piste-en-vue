/* Piste en vue — LIAISON avec la base en ligne (Firebase, sans bibliothèque).
   - identité anonyme : aucun compte, aucun mot de passe ; juste un numéro gardé sur ce téléphone ;
   - App.reseau.lire / ecrire / patch / effacer ;
   - App.reseau.flux(chemin, quand) : reçoit les changements en direct et se rouvre tout seul.
   Erreurs : e.type = 'refus' (interdit par les règles) ou 'reseau' (pas de connexion, à réessayer). */
window.App = window.App || {};
App.reseau = {
  KEY: 'piste-en-vue_identite',
  HEURE: { '.sv': 'timestamp' },
  MUET: 45000, // sans nouvelle du flux depuis 45 s (la base en donne toutes les 30 s) : on le rouvre
  moi: null, _enCours: null,

  erreur(type, msg) { const e = new Error(msg || type); e.type = type; return e; },
  async appel(url, opts) {
    const stop = new AbortController(), t = setTimeout(() => stop.abort(), 12000);
    let res, txt;
    try { res = await fetch(url, Object.assign({ signal: stop.signal, cache: 'no-store' }, opts)); txt = await res.text(); }
    catch (e) { throw this.erreur('reseau'); } finally { clearTimeout(t); }
    let j = null; try { j = txt ? JSON.parse(txt) : null; } catch (e) { /* réponse illisible */ }
    if (res.ok) return j;
    const m = j && j.error ? (typeof j.error === 'string' ? j.error : j.error.message || '') : '';
    const e = this.erreur(res.status === 401 || res.status === 403 || res.status === 400 ? 'refus' : 'reseau', m);
    e.expire = /expired|invalid.*token|could not parse auth/i.test(m); e.code = res.status;
    throw e;
  },

  /* ---------- Identité ---------- */
  _garder() { try { localStorage.setItem(this.KEY, JSON.stringify(this.moi)); } catch (e) { /* mémoire indisponible : valable jusqu'à la fermeture */ } },
  _relire() {
    try { const m = JSON.parse(localStorage.getItem(this.KEY) || 'null'); if (m && m.base === App.CONFIG.base && /^[\w-]{1,128}$/.test(m.uid) && m.long) this.moi = m; } catch (e) { /* illisible : nouvelle identité */ }
  },
  jeton(renouveler) {
    if (!this.moi) this._relire();
    if (this.moi && !renouveler && this.moi.fin > Date.now() + 120000) return Promise.resolve(this.moi.court);
    if (!this._enCours) this._enCours = this._demander().finally(() => { this._enCours = null; });
    return this._enCours;
  },
  // referrerPolicy : la page n'envoie pas son adresse, mais Google en a besoin pour vérifier que la clé sert bien sur notre site.
  async _demander() {
    const C = App.CONFIG, cle = '?key=' + encodeURIComponent(C.cle);
    if (this.moi) {
      try {
        const r = await this.appel(C.jeton + '/token' + cle, { method: 'POST', referrerPolicy: 'origin', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'grant_type=refresh_token&refresh_token=' + encodeURIComponent(this.moi.long) });
        Object.assign(this.moi, { court: r.id_token, long: r.refresh_token, fin: Date.now() + Number(r.expires_in) * 1000 });
        this._garder(); return this.moi.court;
      } catch (e) { if (e.type !== 'refus') throw e; this.moi = null; } // identité effacée côté serveur : on en refait une
    }
    const r = await this.appel(C.compte + '/accounts:signUp' + cle, { method: 'POST', referrerPolicy: 'origin', headers: { 'Content-Type': 'application/json' }, body: '{"returnSecureToken":true}' });
    this.moi = { base: C.base, uid: r.localId, court: r.idToken, long: r.refreshToken, fin: Date.now() + Number(r.expiresIn) * 1000 };
    this._garder(); return this.moi.court;
  },
  uid() { return this.moi && this.moi.uid; },

  /* ---------- Lire et écrire ---------- */
  async url(chemin, plus) { return App.CONFIG.base + '/' + chemin + '.json?auth=' + encodeURIComponent(await this.jeton()) + (plus || ''); },
  async requete(methode, chemin, corps, rejoue) {
    try {
      const o = { method: methode };
      if (corps !== undefined) o.body = JSON.stringify(corps);
      return await this.appel(await this.url(chemin, methode === 'GET' ? '' : '&print=silent'), o);
    } catch (e) {
      if (e.expire && !rejoue) { await this.jeton(true); return this.requete(methode, chemin, corps, true); }
      throw e;
    }
  },
  lire(c) { return this.requete('GET', c); },
  ecrire(c, v) { return this.requete('PUT', c, v); },
  patch(c, v) { return this.requete('PATCH', c, v); },
  effacer(c) { return this.requete('DELETE', c); },

  /* ---------- Changements en direct ---------- */
  /* Range une valeur dans la copie locale (null = effacer). Les noms dangereux sont ignorés. */
  ranger(base, chemin, v) {
    const s = String(chemin).split('/').filter(Boolean);
    if (s.some((k) => k === '__proto__' || k === 'constructor' || k === 'prototype')) return base;
    if (!s.length) return v;
    const b = base && typeof base === 'object' ? base : {};
    let o = b;
    s.slice(0, -1).forEach((k) => { if (!Object.prototype.hasOwnProperty.call(o, k) || !o[k] || typeof o[k] !== 'object') o[k] = {}; o = o[k]; });
    const k = s[s.length - 1];
    if (v === null || v === undefined) delete o[k]; else o[k] = v;
    return b;
  },
  /* quand.donnees(copie), quand.lien(true/false), quand.refus() */
  flux(chemin, quand) {
    const F = { es: null, copie: null, ferme: false, essais: 0, vu: Date.now(), n: 0 };
    const lien = (ok) => { if (F.ok !== ok) { F.ok = ok; if (quand.lien) quand.lien(ok); } };
    const plusTard = () => { clearTimeout(F.t); if (!F.ferme) F.t = setTimeout(ouvrir, Math.min(8000, 500 * Math.pow(2, F.essais++))); };
    const couper = () => { if (F.es) { F.es.onerror = null; F.es.close(); F.es = null; } };
    const ouvrir = async () => {
      const n = ++F.n; clearTimeout(F.t); couper(); F.vu = Date.now();
      let url;
      try { url = await this.url(chemin); } catch (e) { if (n === F.n && !F.ferme) { lien(false); plusTard(); } return; }
      if (n !== F.n || F.ferme) return;
      const es = F.es = new EventSource(url);
      const recu = (type) => (ev) => {
        if (es !== F.es) return;
        F.vu = Date.now(); F.essais = 0;
        let m; try { m = JSON.parse(ev.data); } catch (e) { return; }
        if (!m || typeof m.path !== 'string') return;
        if (type === 'put') F.copie = this.ranger(F.copie, m.path, m.data);
        else Object.keys(m.data || {}).forEach((k) => { F.copie = this.ranger(F.copie, m.path + '/' + k, m.data[k]); });
        lien(true); quand.donnees(F.copie);
      };
      es.addEventListener('put', recu('put')); es.addEventListener('patch', recu('patch'));
      es.addEventListener('keep-alive', () => { F.vu = Date.now(); lien(true); });
      es.addEventListener('auth_revoked', () => { if (es === F.es) this.jeton(true).catch(() => {}).then(() => { if (es === F.es) ouvrir(); }); });
      es.addEventListener('cancel', () => { if (es === F.es) { couper(); if (quand.refus) quand.refus(); plusTard(); } });
      es.onerror = () => { if (es === F.es) { couper(); lien(false); plusTard(); } };
    };
    F.rouvrir = () => { if (!F.ferme) { F.essais = 0; ouvrir(); } };
    F.fermer = () => { F.ferme = true; F.n++; clearTimeout(F.t); clearInterval(F.garde); couper(); };
    F.garde = setInterval(() => { if (Date.now() - F.vu > this.MUET) { lien(false); F.essais = 0; ouvrir(); } }, 5000);
    ouvrir();
    return F;
  }
};
