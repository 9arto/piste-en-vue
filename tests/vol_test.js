// Règles et vol à deux : 400 vols joués au hasard, rejoués sur deux téléphones. Lancer : node tests/vol_test.js
const fs = require('fs'), path = require('path');
const App = require('./load.js')(['js/moteur.js', 'js/vol.js']), M = App.moteur, V = App.vol, A = M.BASE;
let ko = 0; const ok = (c, m) => { if (!c) { ko++; console.log('ÉCHEC :', m); } };
const copie = (x) => JSON.parse(JSON.stringify(x)), de = () => 1 + Math.floor(Math.random() * 6), egal = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// 1. Les règles de l'appli sont celles de la simulation
const lit = (p) => fs.readFileSync(path.join(__dirname, '..', p), 'utf8'), corps = (t, n) => { const i = t.indexOf('function ' + n + '('); return t.slice(i, t.indexOf('\n}', i)); };
for (const n of ['actions', 'joue', 'finManche', 'note']) ok(corps(lit('app/js/moteur.js'), n) === corps(lit('tools/simulation.js'), n), 'règles identiques à la simulation : ' + n);

// 2. Vols entiers : jamais bloqués, mêmes tableaux de bord des deux côtés, dés jamais dans les évènements avant d'être posés
const fins = {};
for (let g = 0; g < 400; g++) {
  const P = V.neuf(), Q = V.neuf(); let mains = [], n = 0;
  const joue = (qui, e) => { const t = JSON.parse(JSON.stringify(e)), r = V.applique(P, qui, e); V.suite(P); V.applique(Q, qui, t); V.suite(Q); return r; };
  ok(joue('a', { k: 'depart', p: g % 2 ? 'b' : 'a' }), 'départ');
  while (P.phase !== 'fini' && n++ < 200) {
    if (P.phase === 'des') { ok(!V.valide(P, 'a', { k: 'pose', c: ['gaz', 3, 0] }), 'pas de dé avant le lancer'); joue('a', { k: 'lance' }); ok(P.phase === 'des', 'on attend les deux'); joue('b', { k: 'lance' }); mains = [0, 1].map(() => [de(), de(), de(), de()]); continue; }
    const j = V.aQui(P), qui = ['a', 'b'].find((x) => V.siege(P, x) === j), autre = qui === 'a' ? 'b' : 'a';
    if (P.s.rel && Math.random() < .1) { const r = P.s.rel; ok(joue(qui, { k: 'relance' }) && P.s.rel === r - 1, 'relance'); mains[j] = mains[j].map(de); if (P.s.main[1 - j].length) { ok(!V.valide(P, qui, { k: 'relance' }) && !V.coups(P.s, j, mains[j]).some((c) => V.valide(P, qui, { k: 'pose', c: [c.k, c.v, c.a, c.x] })), 'on attend sa réponse'); ok(joue(autre, { k: 'refait' }), "l'autre relance aussi"); ok(!V.valide(P, autre, { k: 'refait' }), 'une seule fois'); } }
    const L = V.coups(P.s, j, mains[j]); ok(L.length > 0, 'toujours un coup possible');
    const c = Math.random() < .75 ? M.choisit(A, Object.assign(copie(P.s), { rel: 0, main: j ? [[], mains[1]] : [mains[0], []] }), j, 'habitue') : L[Math.floor(Math.random() * L.length)], b = mains[j][c.i], e = { k: 'pose', c: c.k === 'train' ? [c.k, c.v, c.a, c.x] : [c.k, c.v, c.a] };
    ok(!V.valide(P, autre, e) || !P.s.main[j].length, 'pas à son tour'); ok(joue(qui, e), 'coup accepté ' + JSON.stringify(e)); mains[j].splice(mains[j].indexOf(b), 1);
    ok(egal(P, Q), 'mêmes tableaux de bord'); if (ko > 8) break;
  }
  ok(P.phase === 'fini', 'vol terminé'); fins[P.s.perdu || 'posés'] = (fins[P.s.perdu || 'posés'] || 0) + 1; if (ko > 8) break;
}

// 3. Évènements faux ou malveillants : refusés sans rien changer
const P = V.neuf(); V.applique(P, 'a', { k: 'depart', p: 'a' }); V.applique(P, 'a', { k: 'lance' }); V.applique(P, 'b', { k: 'lance' }); const avant = JSON.stringify(P);
for (const [q, e] of [['b', { k: 'pose', c: ['gaz', 3, 0] }], ['a', { k: 'pose', c: ['volets', 1, 0] }], ['a', { k: 'pose', c: ['gaz', 7, 0] }], ['a', { k: 'pose', c: ['gaz', 3, 1] }], ['a', { k: 'pose', c: ['train', 5, 0, 0] }], ['a', { k: 'pose', c: ['train', 5, 0, 9] }], ['a', { k: 'pose', c: ['freins', 4, 0] }], ['a', { k: 'pose', c: ['__proto__', 3, 0] }], ['a', { k: 'pose', c: 'gaz' }], ['', { k: 'lance' }], ['a', null], ['a', 'x'], ['a', { k: 'refait' }], ['a', { k: 'depart', p: 'b' }], ['a', { k: 'constructor' }], ['a', { k: 'pose', c: ['gaz', '3', 0] }]]) ok(!V.applique(P, q, e) && JSON.stringify(P) === avant, 'refusé : ' + q + ' ' + JSON.stringify(e));
ok(V.applique(P, 'b', { k: 'adieu' }) && P.phase === 'quitte' && !V.valide(P, 'a', { k: 'lance' }), 'départ d\'un joueur');

/* Aéroports : choix partagé, rafales bornées, carnet de manche */
{
  const P = V.neuf();
  ok(!V.applique(P, 'a', { k: 'aero', a: 3 }) && !V.applique(P, 'a', { k: 'aero', a: '1' }), 'aéroport inconnu refusé');
  ok(V.applique(P, 'b', { k: 'aero', a: 2 }) && P.ap === 2, 'choix d\'aéroport au salon');
  ok(V.applique(P, 'a', { k: 'depart', p: 'a' }) && P.s.av.length === 7 && P.s.rel === 1 && P.journal.length === 0, 'départ de Haute-Roche');
  ok(!V.applique(P, 'a', { k: 'aero', a: 0 }), 'pas de changement en vol');
  const s = M.debut(M.AEROPORTS[2]); s.r = 4; s.tilt = 2; M.manche(M.AEROPORTS[2], s); ok(s.tilt === 2 && s.rafale === 0, 'le vent ne fait pas décrocher');
  s.tilt = -1; M.manche(M.AEROPORTS[2], s); ok(s.tilt === 0 && s.rafale === 1, 'rafale d\'un cran');
  P.phase = 'bilan'; V.suite(P); ok(P.journal.length === 1 && P.journal[0].r === 1, 'carnet de la manche');
}

console.log(ko ? ko + ' échec(s)' : 'vol : tout est bon ' + JSON.stringify(fins)); process.exitCode = ko ? 1 : 0;
