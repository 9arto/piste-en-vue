// Appli : version, mode hors ligne, sécurité, mémoire. Lancer : node tests/base_test.js
const fs = require('fs'), path = require('path'), APP = path.join(__dirname, '..', 'app'), lit = (f) => fs.readFileSync(path.join(APP, f), 'utf8');
let ko = 0; const ok = (c, m) => { if (!c) { ko++; console.log('ÉCHEC :', m); } };
const sw = lit('sw.js'), html = lit('index.html'), js = fs.readdirSync(path.join(APP, 'js')).map((f) => 'js/' + f), code = js.map(lit).join('\n').replace(/\/\*[\s\S]*?\*\//g, '');
ok(sw.match(/-v([\d.]+)'/)[1] === lit('js/app.js').match(/App\.VERSION = '([\d.]+)'/)[1], 'même version dans sw.js et app.js');
const liste = [...sw.match(/const FILES = \[([\s\S]*?)\]/)[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
for (const f of js) { ok(liste.includes(f), 'hors ligne : ' + f + ' dans sw.js'); ok(html.includes('src="' + f + '"'), f + ' chargé par index.html'); }
for (const f of liste) ok(f === './' || fs.existsSync(path.join(APP, f)), 'fichier absent : ' + f);
ok(/script-src 'self'; style-src 'self';/.test(html) && !/unsafe-/.test(html), 'sécurité stricte'); ok(!/<script>/.test(html), 'aucun script dans la page');
ok(!/\son[a-z]+\s*=\s*["'`]/.test(code + html) && !/\sstyle\s*=\s*["'`\\]/.test(code + html), 'ni onclick="" ni style="" dans le HTML'); ok(!/\beval\(|new Function/.test(code), 'pas de code fabriqué');
ok(!/window\.Moteur|J\u00e9r\u00e9my|Sky\x20Team/i.test(code), 'aucun reste de maquette');
// Mémoire pleine ou illisible : le jeu continue
const App = require('./load.js')(['js/stock.js', 'js/moteur.js', 'js/vol.js'], {});
App.memoire.setItem = () => { throw new Error('pleine'); }; ok(App.stock.ecrire('x', 1) === false, 'mémoire pleine sans plantage'); App.memoire.getItem = () => '{cassé'; ok(App.stock.lire('x') === null, 'mémoire illisible sans plantage');
// Contrastes des deux apparences (4,5 au moins)
const css = lit('css/style.css'), lum = (h) => { const n = h.replace('#', ''), f = n.length < 6 ? [...n].map((x) => x + x).join('') : n, c = [0, 2, 4].map((i) => { const v = parseInt(f.slice(i, i + 2), 16) / 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
for (const t of ['sombre', 'clair']) { const b = css.match(new RegExp('\\[data-theme=' + t + '\\] \\{([\\s\\S]*?)\\n\\}'))[1], v = (n) => b.match(new RegExp('--' + n + ': (#[0-9a-f]{3,6})'))[1];
  for (const [a, f] of [['encre', 'fond'], ['encre', 'salon'], ['encre-2', 'salon'], ['encre-2', 'fond'], ['encre-2', 'bloc'], ['encre', 'bloc'], ['action-encre', 'action'], ['place-encre', 'place'], ['fait', 'bloc']]) { const x = lum(v(a)), y = lum(v(f)), r = (Math.max(x, y) + .05) / (Math.min(x, y) + .05); ok(r >= 4.5 || (a === 'fait' && r >= 3), `contraste ${t} ${a} sur ${f} : ${r.toFixed(2)}`); } }
console.log(ko ? ko + ' échec(s)' : 'base : tout est bon'); process.exitCode = ko ? 1 : 0;
