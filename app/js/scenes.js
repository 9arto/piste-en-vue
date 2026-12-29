// Chef d'orchestre des deux décors (clair et sombre) : une seule horloge, seul le décor visible est dessiné.
(() => {
'use strict';
const calme = matchMedia('(prefers-reduced-motion: reduce)').matches, tel = document.getElementById('tel'), TAU = Math.PI * 2;
const S = {}, toiles = {}; let actif = 'clair', avant = '', finFondu = 0, prec = 0, T = 0, petales = [];
// Valeurs animées d'un décor
function valeurs(v) {
  const vers = { ...v }; let A = [];
  return {
    vers,
    anime: (cle, a, ms, f = t => t * t * (3 - 2 * t)) => new Promise(ok => { vers[cle] = a; A = A.filter(x => x.cle !== cle); if (calme) { v[cle] = a; return ok(); } A.push({ cle, de: v[cle], a, ms, t0: performance.now(), f }); setTimeout(ok, ms + 40); }),
    avance(t) { for (const x of A) { const q = Math.min(1, Math.max(0, (t - x.t0) / x.ms)); v[x.cle] = x.de + (x.a - x.de) * x.f(q); x.fin = q >= 1; } A = A.filter(x => !x.fin); },
    pose(o) { A = []; Object.assign(v, o); Object.assign(vers, v); }
  };
}
const outils = { calme, tel, TAU, valeurs, rebond: t => 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2), pose: t => 1 - Math.pow(1 - t, 2.4), hasard(n) { return () => (n = (n * 16807) % 2147483647) / 2147483647; } };
function dessinePetales(g, W, H, t, couleurs) { // pompons de mimosa qui tombent à la victoire
  petales = petales.filter(p => t - p.t0 < p.ms);
  for (const p of petales) { const q = (t - p.t0) / p.ms; if (q < 0) continue; g.globalAlpha = Math.min(1, (1 - q) * 3); g.fillStyle = couleurs[p.c]; g.beginPath(); g.arc(p.x * W + Math.sin(q * 7 + p.ph) * 22, -20 + q * H * p.v, p.r, 0, TAU); g.fill(); } g.globalAlpha = 1;
}
function image(t) {
  requestAnimationFrame(image); if (document.hidden) return; const dt = Math.min(.05, (t - prec) / 1000 || 0), un = !prec; prec = t; T += dt;
  const W = tel.clientWidth, H = tel.clientHeight, ech = Math.min(devicePixelRatio || 1, 2), jeu = tel.dataset.ecran === 'partie', hb = tel.querySelector('.bord').offsetTop;
  for (const n in S) {
    S[n].maj({ t, dt, T, W, H, hb, jeu, ecran: tel.dataset.ecran, un }); if (n !== actif && !(n === avant && t < finFondu)) continue;
    const { cv, g } = toiles[n], w = Math.round(W * ech), h = Math.round(H * ech); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    g.setTransform(ech, 0, 0, ech, 0, 0); S[n].dessine(g, { t, T, W, H, hb, jeu, ecran: tel.dataset.ecran }); dessinePetales(g, W, H, t, S[n].petales);
  }
}
window.Decors = {
  outils,
  ajoute(nom, fabrique) { const cv = document.createElement('canvas'); cv.className = 'decor'; cv.dataset.n = nom; document.getElementById('scene').append(cv); toiles[nom] = { cv, g: cv.getContext('2d') }; S[nom] = fabrique(outils); },
  demarre() { requestAnimationFrame(image); }
};
const tous = (m, ...a) => { let r; for (const n in S) { const x = S[n][m](...a); if (n === actif) r = x; } return r; };
window.Scene = {
  theme(n) { if (n !== actif) { avant = actif; finFondu = performance.now() + 700; actif = n; } for (const k in toiles) toiles[k].cv.classList.toggle('vu', k === n); },
  debut(s) { petales = []; tous('debut', s); }, etat: s => tous('etat', s), avance: (n, s) => tous('avance', n, s), descend: s => tous('descend', s), degage: d => tous('degage', d), secousse: f => tous('secousse', f), rate: p => tous('rate', p),
  // Atterrissage : même durée dans les deux décors ; « annonce » reçoit les hauteurs, « touche » le contact des roues
  async atterrit(annonce, touche) {
    const D = calme ? 1 : 4300; tous('approche', D); let vivant = true;
    if (!calme) [[.1, 100], [.36, 50], [.56, 30], [.72, 20], [.86, 10]].forEach(([q, n]) => setTimeout(() => vivant && annonce(n), D * q));
    await new Promise(r => setTimeout(r, D)); vivant = false; if (tel.dataset.ecran !== 'fin') return; touche(); tous('roule', calme ? 1 : 3000);
    await new Promise(r => setTimeout(r, calme ? 1 : 1500)); if (tel.dataset.ecran !== 'fin' || calme) return;
    const t = performance.now(); petales = Array.from({ length: 46 }, (_, i) => ({ x: Math.random(), t0: t + i * 90, ms: 3600 + Math.random() * 2600, v: .75 + Math.random() * .4, r: 2.5 + Math.random() * 4.5, ph: Math.random() * 6, c: i % 3 }));
  }
};
})();
