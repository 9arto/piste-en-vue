/* Piste en vue — CARNET DE VOL et carte des aéroports. Gardés sur ce téléphone seulement. */
window.App = window.App || {};
(() => {
'use strict';
const CAUSES = { 'décrochage': 'Décrochage', collision: 'Collision', 'piste dépassée': 'Piste dépassée', 'trop vite': 'Trop vite', 'pas arrivés': 'Trop court', 'ailes penchées': 'Ailes penchées', train: 'Pas de train', volets: 'Trop peu de volets', 'avions restants': 'Piste occupée' };
const liste = () => App.moteur.AEROPORTS;
const vols = () => { const v = App.stock.lire('carnet'); return Array.isArray(v) ? v.filter((x) => x && typeof x === 'object') : []; };
const reussis = (i) => vols().filter((v) => v.ap === i && v.ok).length;
const ouvert = (i) => i === 0 || reussis(i - 1) > 0 || reussis(i) > 0;

function serie(L) { let n = 0, max = 0; for (const v of L) { n = v.ok ? n + 1 : 0; if (n > max) max = n; } return { n, max }; }
const BADGES = [
  ['Premier posé', 'Réussir un vol', (L) => L.some((v) => v.ok)],
  ['Série de 3', "Trois vols réussis d'affilée", (L) => serie(L).max >= 3],
  ['Habitués', 'Dix vols ensemble ou à l\'entraînement', (L) => L.length >= 10],
  ['Les embruns', 'Se poser à Port-Embruns', (L) => L.some((v) => v.ok && v.ap === 1)],
  ['Sur les sommets', 'Se poser à Haute-Roche', (L) => L.some((v) => v.ok && v.ap === 2)]
];

App.carnet = {
  ouvert,
  note(id, ap, cause) { const L = vols(); if (L.some((v) => v.id === id)) return; L.push({ id, ap, ok: !cause, cause }); App.stock.ecrire('carnet', L.slice(-200)); },
  carte(choisi) {
    return '<div class="pile">' + liste().map((a, i) => {
      const libre = ouvert(i), n = reussis(i);
      return `<button class="aero" data-aero="${i}" aria-pressed="${i === choisi}"${libre ? '' : ' disabled'}><b>${a.nom}</b><span>${libre ? a.texte : `Réussissez ${liste()[i - 1].nom} pour l'ouvrir.`}</span>${n ? `<small>${n} vol${n > 1 ? 's' : ''} réussi${n > 1 ? 's' : ''}</small>` : ''}</button>`;
    }).join('') + '</div>';
  },
  page() {
    const L = vols(), ok = L.filter((v) => v.ok).length, s = serie(L), c = {};
    if (!L.length) return '<p>Aucun vol pour le moment. Le premier s\'écrira ici.</p>';
    L.forEach((v) => { if (!v.ok) c[v.cause] = (c[v.cause] || 0) + 1; });
    const pires = Object.keys(c).sort((a, b) => c[b] - c[a]).slice(0, 3);
    return `<div class="chiffres"><p><b>${L.length}</b>vol${L.length > 1 ? 's' : ''}</p><p><b>${ok}</b>réussi${ok > 1 ? 's' : ''}</p><p><b>${s.n}</b>d'affilée</p><p><b>${s.max}</b>record</p></div>`
      + (pires.length ? `<h3>Ce qui vous coûte le plus</h3><ul class="causes">${pires.map((k) => `<li>${CAUSES[k] || 'Autre'}<b>${c[k]}</b></li>`).join('')}</ul>` : '')
      + `<h3>Badges</h3><ul class="badges">${BADGES.map(([t, d, f]) => `<li${f(L) ? ' class="eu"' : ''}><b>${t}</b><span>${d}</span></li>`).join('')}</ul>`;
  }
};
})();
