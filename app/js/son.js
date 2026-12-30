/* Piste en vue — LES SONS, fabriqués sur place (aucun fichier). Coupés depuis le menu.
   « ambient » : le bouton silencieux de l'iPhone les coupe, et la musique en cours continue. */
window.App = window.App || {};
(() => {
'use strict';
let ac = null, sortie = null, bruit = null, actif = App.stock.lire('son') !== false;
const Ctx = window.AudioContext || window.webkitAudioContext;

function prepare() { // l'iPhone n'ouvre le son que sur un geste
  if (!actif || !Ctx) return;
  try {
    if (!ac) {
      if (navigator.audioSession) navigator.audioSession.type = 'ambient';
      ac = new Ctx(); sortie = ac.createGain(); sortie.gain.value = .5; sortie.connect(ac.destination);
      bruit = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = bruit.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ac.state !== 'running') ac.resume().catch(() => {});
  } catch (e) { ac = null; }
}
['pointerdown', 'touchend', 'click'].forEach((n) => document.addEventListener(n, prepare, true));

/* Enveloppe commune : monte vite, redescend en douceur. */
function env(t, duree, fort, attaque = .006) {
  const g = ac.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(fort, t + attaque); g.gain.exponentialRampToValueAtTime(.0001, t + duree); g.connect(sortie); return g;
}
function note(f, quand, duree, fort = .2, forme = 'sine', vers) {
  const t = ac.currentTime + quand, o = ac.createOscillator(); o.type = forme; o.frequency.setValueAtTime(f, t); if (vers) o.frequency.exponentialRampToValueAtTime(vers, t + duree);
  o.connect(env(t, duree, fort)); o.start(t); o.stop(t + duree + .02);
}
function souffle(quand, duree, fort, f, vers, q = 1, attaque) {
  const t = ac.currentTime + quand, s = ac.createBufferSource(), b = ac.createBiquadFilter(); s.buffer = bruit; s.loop = true;
  b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (vers) b.frequency.exponentialRampToValueAtTime(vers, t + duree);
  s.connect(b); b.connect(env(t, duree, fort, attaque)); s.start(t); s.stop(t + duree + .02);
}
const choc = (quand, f = 1800, fort = .35) => { souffle(quand, .05, fort, f, f * .6, 1.4); note(f / 8, quand, .09, fort * .6, 'triangle', f / 14); };

const SONS = {
  des() { for (let i = 0; i < 4; i++) { const q = i * .07; choc(q + .2, 2000 + i * 180, .25); choc(q + .34, 1500 + i * 120, .14); } },
  pose() { choc(0, 1700, .5); },
  autre() { choc(0, 950, .42); },
  train() { note(90, 0, .45, .18, 'sawtooth', 140); choc(.45, 700, .5); },
  volets() { note(220, 0, .4, .12, 'sawtooth', 330); choc(.4, 1200, .3); },
  freins() { souffle(0, .25, .25, 3200, 1400, 3); choc(.22, 900, .35); },
  radio() { note(1180, 0, .09, .16); note(1570, .11, .12, .16); souffle(.24, .2, .12, 2400, 1800, 2); },
  cafe() { note(520, 0, .1, .14, 'sine', 780); note(690, .12, .14, .14, 'sine', 1040); },
  avance() { souffle(0, 1.1, .4, 260, 900, .8, .4); },
  alarme() { [0, .22, .44].forEach((q) => note(880, q, .14, .12, 'square')); },
  manche() { note(660, 0, .5, .16); note(880, .14, .7, .13); },
  roues() { souffle(0, .5, .5, 1500, 300, 1); note(120, 0, .25, .35, 'triangle', 50); souffle(.3, .9, .2, 500, 200, .7); },
  gagne() { [523, 659, 784, 1047].forEach((f, i) => note(f, i * .13, .8, .15, 'triangle')); },
  rate() { note(330, 0, .35, .18, 'triangle'); note(247, .26, .35, .18, 'triangle'); note(165, .52, .9, .2, 'triangle', 120); }
};

App.son = {
  get actif() { return actif; },
  regle(oui) { actif = !!oui; App.stock.ecrire('son', actif); if (actif) { prepare(); this.joue('pose'); } },
  joue(nom) { if (!actif || !ac || ac.state !== 'running' || document.visibilityState !== 'visible') return; try { SONS[nom](); } catch (e) { /* un son raté ne bloque jamais le jeu */ } }
};
})();
