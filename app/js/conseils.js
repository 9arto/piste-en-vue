/* Piste en vue — CONSEILS DU PREMIER VOL : de petites bulles au bon moment, une seule fois chacune. */
window.App = window.App || {};
(() => {
'use strict';
const TEXTES = {
  lancer: 'Mettez-vous d\'accord sur la stratégie, puis lancez. Ensuite, plus un mot sur vos dés.',
  poser: 'Touchez un dé, puis une case allumée. Chacun doit mettre un dé aux Ailes et un aux Gaz avant la fin de la manche.',
  ailes: 'Ailes : l\'avion penche de l\'écart entre vos deux dés. Jouez des valeurs proches. À 3 crans, il décroche.',
  radio: 'Radio : un 1 écarte l\'avion sur votre case, un 2 celui de la case devant. Ne quittez pas une case occupée.',
  sorti: 'Chaque train ou volet sorti oblige à faire de plus gros totaux de gaz pour avancer.',
  fin: 'Dernière manche : on n\'avance plus. Le total des gaz ne doit pas dépasser vos freins.'
};
let boite = null, courant = '';
const vus = () => App.stock.lire('conseils') || {};
function cree() {
  boite = document.createElement('div'); boite.className = 'conseil'; boite.hidden = true; boite.setAttribute('role', 'status');
  boite.innerHTML = '<p></p><div><button class="texte" data-c="non">Plus de conseils</button><button class="texte" data-c="ok">Compris</button></div>';
  document.getElementById('tel').append(boite);
  boite.addEventListener('click', (e) => { const b = e.target.closest('[data-c]'); if (!b) return; if (b.dataset.c === 'non') App.stock.ecrire('conseils', { non: true }); else note(courant); cache(); });
}
const note = (id) => { const v = vus(); v[id] = true; App.stock.ecrire('conseils', v); };
function cache() { courant = ''; if (boite) boite.hidden = true; }
App.conseils = {
  cache,
  get actifs() { return !vus().non; },
  regle(oui) { App.stock.ecrire('conseils', oui ? {} : { non: true }); if (!oui) cache(); },
  /* Appelé quand le jeu attend : s = tableau, phase, aMoi = c'est à moi de poser. */
  voit(s, phase, aMoi) {
    const v = vus(); if (v.non) return cache();
    const veut = [];
    if (phase === 'des') { if (s.r === 7) veut.push('fin'); if (s.r > 1 && (s.train.some(Boolean) || s.vol)) veut.push('sorti'); veut.push('lancer'); }
    else if (phase === 'jeu' && aMoi) veut.push('poser', 'ailes', 'radio');
    const id = veut.find((k) => !v[k]);
    if (!id) return cache();
    if (courant && courant !== id) note(courant); // on est passé à la suite : la précédente a été lue
    if (!boite) cree(); courant = id; boite.querySelector('p').textContent = TEXTES[id]; boite.hidden = false;
    // Posée juste au-dessus du tableau de bord ; sur petit écran, elle remonte sur la route sans cacher le menu.
    boite.style.top = Math.max(44, document.querySelector('#tel .bord').offsetTop - boite.offsetHeight - 8) + 'px';
  }
};
})();
