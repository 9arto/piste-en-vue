/* Piste en vue — LA PARTIE : relie les deux téléphones (ou un seul, contre l'ordinateur).
   En ligne, vols/CODE contient : joueurs/a et b, coups/c0000, c0001… (chacun écrit une seule fois), presence/a et b.
   Mes dés restent dans la mémoire de CE téléphone ; ils ne sont jamais envoyés. */
window.App = window.App || {};
(() => {
'use strict';
const V = App.vol, LETTRES = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', attend = (ms) => new Promise((r) => setTimeout(r, ms));
const cle = (n) => 'c' + String(n).padStart(4, '0');
const hasard = (n) => { // nombre au hasard de 0 à n-1, sans favoriser aucun
  if (typeof crypto === 'undefined' || !crypto.getRandomValues) return Math.floor(Math.random() * n);
  const t = new Uint8Array(1), max = 256 - 256 % n; do crypto.getRandomValues(t); while (t[0] >= max); return t[0] % n;
};
const de = () => 1 + hasard(6);
const SOUS_TITRE = { reseau: 'Pas de connexion. Vérifiez le réseau, puis réessayez.', code: "Ce code n'existe pas, ou la partie est déjà complète.", config: "Le jeu à deux n'est pas encore branché." };

const J = App.partie = {
  LETTRES, SOUS_TITRE, hasard,
  P: null, code: '', moi: 'a', solo: false, autreLa: false, enLigne: true, des: null, n: 0,
  quand: () => {}, // quand(type, détail) : 'coup' {qui,e}, 'tout', 'salon', 'lien', 'presence', 'fermee'
  branchee: () => !!(App.CONFIG && App.CONFIG.base),
  autre: () => (J.moi === 'a' ? 'b' : 'a'),
  siege: () => V.siege(J.P, J.moi),
  lien: () => location.origin + location.pathname + '#' + J.code,

  _raz(code, moi, solo) { J.ferme(); Object.assign(J, { P: V.neuf(), code, moi, solo, autreLa: solo, enLigne: true, des: null, n: 0, deux: solo, vuAutre: undefined, envoi: null, controle: false, recus: {}, gen: J.gen + 1 }); },
  gen: 0, flux: null,
  ferme() { J.gen++; if (J.flux) J.flux.fermer(); J.flux = null; clearInterval(J.pouls); clearTimeout(J.absent); J.P = null; J.envoi = null; },

  /* ---------- Créer, rejoindre, reprendre ---------- */
  async creer() {
    if (!J.branchee()) throw App.reseau.erreur('config');
    await App.reseau.jeton();
    for (let i = 0; i < 6; i++) {
      const code = Array.from({ length: 5 }, () => LETTRES[hasard(LETTRES.length)]).join('');
      try { await App.reseau.ecrire('vols/' + code, { cree: App.reseau.HEURE, joueurs: { a: App.reseau.uid() } }); }
      catch (e) { if (e.type === 'refus' && i < 5) continue; throw e; } // code déjà pris : un autre
      const vieux = App.stock.lire('vol'); if (vieux && vieux.code !== code) App.reseau.effacer('vols/' + vieux.code).catch(() => {});
      J._ouvre(code, 'a'); return code;
    }
  },
  async rejoindre(texte) {
    if (!J.branchee()) throw App.reseau.erreur('config');
    const code = String(texte || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (code.length !== 5 || [...code].some((l) => !LETTRES.includes(l))) throw App.reseau.erreur('code');
    const connu = App.stock.lire('vol'); if (connu && connu.code === code) { await App.reseau.jeton(); return J._ouvre(code, connu.moi); }
    await App.reseau.jeton();
    try { await App.reseau.ecrire('vols/' + code + '/joueurs/b', App.reseau.uid()); }
    catch (e) { throw e.type === 'refus' ? App.reseau.erreur('code') : e; }
    J._ouvre(code, 'b');
  },
  aReprendre() { const v = App.stock.lire('vol'); return v && /^[A-Z0-9]{5}$/.test(v.code) && (v.moi === 'a' || v.moi === 'b') && Date.now() - v.t < 86400000 && J.branchee() ? v : null; },
  reprendre() { const v = J.aReprendre(); if (v) J._ouvre(v.code, v.moi); return !!v; },
  _ouvre(code, moi) {
    J._raz(code, moi, false); const g = J.gen; App.stock.ecrire('vol', { code, moi, t: Date.now() });
    J.flux = App.reseau.flux('vols/' + code, {
      donnees: (d) => { if (g === J.gen) J._recoit(d); },
      lien: (ok) => { if (g === J.gen) J._lien(ok); },
      refus: () => { if (g === J.gen) J._disparue(); }
    });
    const bat = () => { if (g === J.gen && document.visibilityState === 'visible') App.reseau.ecrire('vols/' + code + '/presence/' + moi, App.reseau.HEURE).catch(() => {}); };
    bat(); J.pouls = setInterval(bat, 15000); J.bat = bat;
  },
  _lien(ok) {
    if (J.enLigne !== ok) { J.enLigne = ok; J.quand('lien'); }
    if (!ok && !J.controle) J._controle();
  },
  async _controle() { // coupure : la base est-elle injoignable, ou la partie a-t-elle été effacée ?
    const g = J.gen; J.controle = true;
    while (g === J.gen && !J.enLigne) {
      try { if (!await App.reseau.lire('vols/' + J.code) && g === J.gen) J._disparue(); break; }
      catch (e) { if (e.type === 'refus') { if (g === J.gen) J._disparue(); break; } }
      await attend(3000);
    }
    if (g === J.gen) J.controle = false;
  },
  _disparue() { App.stock.effacer('vol'); J.ferme(); J.quand('fermee'); },
  _recoit(d) {
    if (!d || !d.joueurs) return J._disparue(); // partie effacée
    const deux = !!(d.joueurs.a && d.joueurs.b); if (deux !== J.deux) { J.deux = deux; J.quand('salon'); }
    const p = (d.presence || {})[J.autre()]; // l'autre donne signe de vie toutes les 15 s ; 0 = appli quittée
    if (p !== J.vuAutre) { J.vuAutre = p; clearTimeout(J.absent); J._presence(!!p); if (p) J.absent = setTimeout(() => J._presence(false), 40000); }
    const uid = d.joueurs, L = d.coups || {};
    for (const k of Object.keys(L)) if (!J.recus[k] && L[k]) J.recus[k] = { qui: L[k].u === uid.a ? 'a' : L[k].u === uid.b ? 'b' : '', e: L[k].e };
    J._avance();
  },
  _presence(la) { if (J.autreLa !== la) { J.autreLa = la; J.quand('presence'); } },

  /* ---------- Suite des évènements ---------- */
  _avance() {
    const L = []; let x;
    while ((x = J.recus[cle(J.n)])) {
      J.n++; let e = null; try { e = V.propre(JSON.parse(x.e)); } catch (err) { /* illisible : ignoré, pareil sur les deux téléphones */ }
      if (e && V.applique(J.P, x.qui, e)) { V.suite(J.P); L.push({ qui: x.qui, e }); }
    }
    if (!L.length) return;
    J.accorde(); L.forEach((c) => J.quand('coup', c));
  },
  _pose(n, qui, e) { J.recus[cle(n)] = { qui, e }; J._avance(); },
  /* Propose un évènement. Vrai = il compte, sur les deux téléphones. Sans réseau, il attend son retour. */
  propose(e) {
    if (J.envoi) return Promise.resolve(false);
    const g = J.gen, p = J._propose(e, g).finally(() => { if (J.envoi === p) J.envoi = null; });
    J.envoi = p; return p;
  },
  async _propose(e, g, qui = J.moi) {
    const txt = JSON.stringify(e);
    for (let refus = 0; ;) {
      if (g !== J.gen || !V.valide(J.P, qui, e)) return false;
      const n = J.n, ch = 'vols/' + J.code + '/coups/' + cle(n);
      if (J.solo) { J._pose(n, qui, txt); return true; }
      try { await App.reseau.ecrire(ch, { u: App.reseau.uid(), e: txt }); if (g !== J.gen) return false; J._lien(true); J._pose(n, qui, txt); return true; }
      catch (err) {
        if (g !== J.gen) return false;
        if (err.type !== 'refus') { J._lien(false); await attend(1200); continue; }
      }
      // Refusé : la place est déjà prise, par l'autre joueur, ou par ce même envoi dont la réponse s'est perdue.
      try {
        const d = await App.reseau.lire('vols/' + J.code); if (g !== J.gen) return false;
        const c = d && d.coups && d.coups[cle(n)]; J._recoit(d); if (g !== J.gen) return false;
        if (c && c.u === App.reseau.uid() && c.e === txt) return true;
        if (!c && ++refus > 3) return false;
      } catch (err) { if (g !== J.gen) return false; if (err.type === 'refus') { J._disparue(); return false; } J._lien(false); await attend(1200); }
    }
  },

  /* ---------- Mes dés, gardés sur ce téléphone ---------- */
  accorde() { // les met d'accord avec le nombre de dés que je dois avoir
    const P = J.P; if (P.phase !== 'jeu') return;
    const j = J.siege(), voulu = P.s.main[j].length, k = [J.code, P.vol, P.s.r].join('/'), miens = P.poses.filter((p) => p.j === j);
    let d = J.des || (J.solo ? null : App.stock.lire('des'));
    if (!d || d.cle !== k || !Array.isArray(d.main) || d.main.some((v) => !(v >= 1 && v <= 6))) d = { cle: k, n: miens.length, main: [] };
    for (; d.n < miens.length; d.n++) { const p = miens[d.n], i = d.main.indexOf(p.v - p.a); d.main.splice(i < 0 ? 0 : i, d.main.length ? 1 : 0); }
    while (d.main.length < voulu) d.main.push(de()); d.main.length = voulu;
    J.des = d; if (!J.solo) App.stock.ecrire('des', d);
  },
  main: () => (J.des && J.P && J.P.phase === 'jeu' ? J.des.main : []),
  async relance(indices) { // utilise un jeton, ou profite de celui que l'autre vient d'utiliser (liste vide = garder ses dés)
    if (!indices.length && !J.P.droit[J.siege()]) return false;
    const ok = await J.propose({ k: J.P.droit[J.siege()] ? 'refait' : 'relance' }) || (J.P && J.P.droit[J.siege()] && await J.propose({ k: 'refait' }));
    if (!ok || !J.des) return false;
    indices.forEach((i) => { if (i < J.des.main.length) J.des.main[i] = de(); }); if (!J.solo) App.stock.ecrire('des', J.des); return true;
  },

  async quitter() {
    const { code, solo, moi, P } = J; if (!P) return;
    App.stock.effacer('vol'); App.stock.effacer('des');
    if (solo) return J.ferme();
    const seul = !J.deux, n = J.n, uid = App.reseau.uid(); J.ferme();
    if (seul) return App.reseau.effacer('vols/' + code).catch(() => {});
    if (P.phase === 'quitte') return App.reseau.effacer('vols/' + code).catch(() => {});
    (async () => { // prévient l'autre ; si la place est prise par un coup qui arrive au même moment, la suivante
      for (let i = 0; i < 4; i++) try { await App.reseau.ecrire('vols/' + code + '/coups/' + cle(n + i), { u: uid, e: '{"k":"adieu"}' }); return; } catch (e) { if (e.type !== 'refus') return; }
    })();
    App.reseau.ecrire('vols/' + code + '/presence/' + moi, 0).catch(() => {});
  },

  /* ---------- S'entraîner avec un copilote simulé ---------- */
  entrainement(a) {
    J._raz('SOLO', 'a', true); J.robot = null; const g = J.gen, part = () => g === J.gen && J.propose({ k: 'depart', p: 'a' });
    return a ? J.propose({ k: 'aero', a }).then(part) : part();
  },
  async joueRobot(pause) { // appelé par l'écran quand il a fini de tout montrer
    if (!J.solo || J.robotOccupe) return; const g = J.gen, P = J.P, j = 1 - J.siege();
    if (P.phase === 'des' && P.pret[1 - j] && !P.pret[j]) { J.robot = [de(), de(), de(), de()]; await attend(350); if (g === J.gen) J._propose({ k: 'lance' }, g, 'b'); return; }
    if (P.droit[j]) { await attend(700); if (g === J.gen) J._propose({ k: 'refait' }, g, 'b'); return; }
    if (P.droit[1 - j] || V.aQui(P) !== j) return;
    J.robotOccupe = true; await attend(pause); J.robotOccupe = false; if (g !== J.gen || V.aQui(J.P) !== j) return;
    const s = JSON.parse(JSON.stringify(P.s)); s.main[j] = J.robot.slice(); s.rel = 0;
    const c = App.moteur.choisit(V.A, s, j, 'habitue'); J.robot.splice(c.i, 1);
    J._propose({ k: 'pose', c: c.k === 'train' ? [c.k, c.v, c.a, c.x] : [c.k, c.v, c.a] }, g, 'b');
  }
};
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (!J.flux) return;
    if (document.visibilityState === 'visible') { J.bat(); J.flux.rouvrir(); }
    else App.reseau.ecrire('vols/' + J.code + '/presence/' + J.moi, 0).catch(() => {});
  });
}
})();
