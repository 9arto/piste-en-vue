// Règles de la base en ligne : un intrus ne lit et n'écrit rien, un coup posé ne change plus. Lancer : node tests/regles_test.js
const R = require('../tools/regles.js')(); let ko = 0, base = null, t = 1e12;
const U = (uid) => (uid ? { uid } : null), TS = { '.sv': 'timestamp' };
const ecrit = (uid, c, v) => { const r = R.ecrire(base, { [c]: v }, U(uid), t); if (r) base = r.base; return !!r; };
const lit = (uid, c) => R.lire(base, c, U(uid), t);
const oui = (x, m) => { if (!x) { ko++; console.log('ÉCHEC (devait passer) :', m); } }, non = (x, m) => { if (x) { ko++; console.log('ÉCHEC (devait être refusé) :', m); } };
const V = 'vols/K7MFX', coup = (u, e) => ({ u, e: e || '{"k":"lance"}' });
non(ecrit(null, V, { cree: TS, joueurs: { a: 'A' } }), 'créer sans identité'); non(ecrit('A', V, { cree: TS, joueurs: { a: 'Z' } }), "créer au nom d'un autre"); non(ecrit('A', V, { cree: 5, joueurs: { a: 'A' } }), 'fausse date');
non(ecrit('A', 'vols/OUPS', { cree: TS, joueurs: { a: 'A' } }), 'code mal formé'); non(ecrit('A', V, { cree: TS, joueurs: { a: 'A', b: 'B' } }), "asseoir quelqu'un d'office"); non(ecrit('A', V, { cree: TS, joueurs: { a: 'A' }, x: 1 }), 'champ inconnu');
oui(ecrit('A', V, { cree: TS, joueurs: { a: 'A' } }), 'créer'); non(ecrit('Z', V, { cree: TS, joueurs: { a: 'Z' } }), 'voler un code pris');
non(ecrit('A', V + '/coups/c0000', coup('A')), 'jouer seul'); non(ecrit('A', V + '/joueurs/b', 'A'), 'jouer contre soi'); non(ecrit('B', V + '/joueurs/b', 'Z'), "inscrire un autre"); non(lit('B', V), 'lire avant de rejoindre');
non(ecrit('B', 'vols/AAAAA/joueurs/b', 'B'), "rejoindre un code qui n'existe pas"); oui(ecrit('B', V + '/joueurs/b', 'B'), 'rejoindre'); non(ecrit('C', V + '/joueurs/b', 'C'), 'troisième joueur'); non(ecrit('A', V + '/joueurs/b', null), 'expulser');
oui(lit('A', V) && lit('B', V), 'les deux lisent'); non(lit('C', V) || lit('C', V + '/coups') || lit(null, V) || lit('A', 'vols') || lit('A', ''), 'intrus ou liste des parties');
oui(ecrit('B', V + '/coups/c0000', coup('B')), 'jouer'); non(ecrit('A', V + '/coups/c0000', coup('A')), 'écraser un coup'); non(ecrit('B', V + '/coups/c0000', null), 'effacer un coup'); non(ecrit('B', V + '/coups', null), 'effacer tous les coups');
non(ecrit('A', V + '/coups/c0001', coup('B')), "jouer au nom de l'autre"); non(ecrit('C', V + '/coups/c0001', coup('C')), 'intrus qui joue'); non(ecrit('A', V + '/coups/x1', coup('A')), 'numéro mal formé'); non(ecrit('A', V + '/coups/c0001', coup('A', 'x'.repeat(80))), 'coup trop long'); non(ecrit('A', V + '/coups/c0001', { u: 'A', e: 'x', z: 1 }), 'champ en trop');
oui(ecrit('A', V + '/presence/a', TS) && ecrit('A', V + '/presence/a', 0), 'présence'); non(ecrit('A', V + '/presence/b', TS), "présence de l'autre"); non(ecrit('A', V + '/presence/a', 5), 'fausse présence');
non(ecrit('C', V, null), 'intrus qui efface'); t += 172800001; oui(ecrit('C', V, null), 'vieille partie nettoyée après 2 jours');
t = 1e12; ecrit('A', V, { cree: TS, joueurs: { a: 'A' } }); oui(ecrit('A', V, null), 'le créateur efface');
console.log(ko ? ko + ' échec(s)' : 'règles : tout est bon'); process.exitCode = ko ? 1 : 0;
