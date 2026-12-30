/* Piste en vue — LE VOL À DEUX.
   Un vol est une suite d'évènements, la même sur les deux téléphones : chacun la rejoue et arrive au même tableau de bord.
   Les dés n'y figurent JAMAIS avant d'être posés (l'autre joueur n'en connaît que le nombre).
   Aucune page ni réseau ici : tout est testable sous Node. */
window.App = window.App || {};
(() => {
'use strict';
const M = App.moteur, A = M.BASE, zero = () => 0;
const aero = (P) => M.AEROPORTS[P.ap] || M.AEROPORTS[0];
const sorte = { ailes: 1, gaz: 1, radio: 1, train: 1, freins: 1, volets: 1, cafe: 1 };

/* Vérifie la forme d'un évènement reçu ; renvoie un objet propre, ou null. */
function propre(e) {
  if (!e || typeof e !== 'object') return null;
  if (e.k === 'lance' || e.k === 'relance' || e.k === 'refait' || e.k === 'adieu') return { k: e.k };
  if (e.k === 'roles' || e.k === 'depart') return e.p === 'a' || e.p === 'b' ? { k: e.k, p: e.p } : null;
  if (e.k === 'aero') return Number.isInteger(e.a) && e.a >= 0 && e.a < M.AEROPORTS.length ? { k: e.k, a: e.a } : null;
  if (e.k !== 'pose' || !Array.isArray(e.c)) return null;
  const [k, v, a, x] = e.c;
  if (!Object.prototype.hasOwnProperty.call(sorte, k) || !Number.isInteger(v) || v < 1 || v > 6 || !Number.isInteger(a) || Math.abs(a) > 3) return null;
  if (k === 'train' ? !(x === 0 || x === 1 || x === 2) : x !== undefined && x !== null) return null;
  return { k: 'pose', c: k === 'train' ? [k, v, a, x] : [k, v, a] };
}
const siege = (P, qui) => (qui === P.pil ? 0 : 1); // 0 = pilote, 1 = copilote
/* Case du tableau de bord où va un dé (à demander AVANT de le jouer). */
const place = (s, j, c) => c.k + '-' + (c.k === 'ailes' || c.k === 'gaz' ? j : c.k === 'train' ? c.x : c.k === 'freins' ? s.fr : c.k === 'volets' ? s.vol : c.k === 'radio' ? (j ? 1 + s.radio[1] : 0) : s.conc);
/* Coups permis à un joueur avec ces dés-là. */
const coups = (s, j, des) => { const m = [s.main[0], s.main[1]]; m[j] = des; return M.actions(A, Object.assign({}, s, { main: m }), j); };

function coupValide(P, j, c) {
  const s = P.s, [k, v, a, x] = c, n = s.main[j].length, o = 1 - j;
  if (!n || (s.main[s.tour].length ? s.tour : o) !== j && s.main[o].length) return null;
  const b = v - a; if (b < 1 || b > 6) return null;
  return coups(s, j, [b].concat(Array(n - 1).fill(0))).find((q) => q.i === 0 && q.k === k && q.v === v && q.a === a && q.x === x) || null;
}
function valide(P, qui, e) {
  if (!(e = propre(e)) || (qui !== 'a' && qui !== 'b') || P.phase === 'quitte') return false;
  const j = siege(P, qui);
  if (e.k === 'adieu') return true;
  if (e.k === 'roles') return P.phase === 'salon' && e.p !== P.pil;
  if (e.k === 'aero') return (P.phase === 'salon' || P.phase === 'fini') && e.a !== P.ap;
  if (e.k === 'depart') return P.phase === 'salon' || P.phase === 'fini';
  if (e.k === 'lance') return P.phase === 'des' && !P.pret[j];
  if (P.phase !== 'jeu') return false;
  if (e.k === 'refait') return !!P.droit[j]; // sa réponse à la relance de l'autre (il a pu garder tous ses dés)
  if (P.droit[0] || P.droit[1]) return false; // on attend cette réponse avant de continuer
  if (e.k === 'relance') return P.s.rel > 0 && P.s.main[j].length > 0;
  return !!coupValide(P, j, e.c);
}
function nouvelleManche(P) { M.manche(aero(P), P.s, zero); P.phase = 'des'; P.pret = [0, 0]; P.droit = [0, 0]; P.poses = []; }

App.vol = {
  A, aero, siege, place, coups, propre, valide,
  neuf: () => ({ phase: 'salon', pil: 'a', ap: 0, vol: 0, s: null, pret: [0, 0], droit: [0, 0], poses: [], journal: [], parti: null }),
  /* Applique un évènement (faux = refusé, rien ne change). Après le dernier dé, la phase est « bilan » : appeler suite(). */
  applique(P, qui, e) {
    if (!valide(P, qui, e)) return false;
    e = propre(e); const j = siege(P, qui);
    if (e.k === 'adieu') { P.phase = 'quitte'; P.parti = qui; }
    else if (e.k === 'roles') P.pil = e.p;
    else if (e.k === 'aero') P.ap = e.a;
    else if (e.k === 'depart') { P.pil = e.p; P.vol++; P.s = M.debut(aero(P)); P.journal = []; nouvelleManche(P); }
    else if (e.k === 'lance') { P.pret[j] = 1; if (P.pret[0] && P.pret[1]) P.phase = 'jeu'; }
    else if (e.k === 'relance') { P.s.rel--; P.droit = [0, 0]; if (P.s.main[1 - j].length) P.droit[1 - j] = 1; }
    else if (e.k === 'refait') P.droit[j] = 0;
    else {
      const s = P.s, c = coupValide(P, j, e.c), id = place(s, j, c);
      M.joue(A, s, j, c); s.tour = 1 - j; P.poses.push({ j, v: c.v, a: c.a, id });
      if (s.perdu || !(s.main[0].length || s.main[1].length)) P.phase = 'bilan';
    }
    return true;
  },
  /* Fin de manche : manche suivante, ou fin du vol. */
  suite(P) {
    if (P.phase !== 'bilan') return;
    const s = P.s, r = s.r, fini = M.finManche(A, s);
    // Carnet de la manche, pour le bilan : rejoué à l'identique sur les deux téléphones.
    P.journal.push({ r, dist: s.dist, tilt: s.tilt, train: s.train.filter(Boolean).length, vol: s.vol, fr: s.fr, av: s.av.length, gaz: s.gaz[0] && s.gaz[1] ? s.gaz[0] + s.gaz[1] : 0, perdu: s.perdu, rafale: s.rafale || 0 });
    if (fini) P.phase = 'fini'; else nouvelleManche(P);
  },
  aQui(P) { if (P.phase !== 'jeu') return -1; const s = P.s; return s.main[s.tour].length ? s.tour : 1 - s.tour; }
};
})();
