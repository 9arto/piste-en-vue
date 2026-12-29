// Charge les scripts de l'appli dans un bac à sable. Usage : require('./load.js')(['js/moteur.js', 'js/vol.js'], { fetch })
const vm = require('vm'), fs = require('fs'), path = require('path');
module.exports = function load(files, plus) {
  const m = {}, ctx = Object.assign({ console, setTimeout, clearTimeout, setInterval, clearInterval, crypto: require('crypto').webcrypto, AbortController, URL, URLSearchParams, location: { origin: 'http://essai', pathname: '/' } }, plus);
  ctx.window = ctx; ctx.localStorage = { getItem: (k) => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, removeItem: (k) => { delete m[k]; }, m };
  vm.createContext(ctx);
  files.forEach((f) => vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'app', f), 'utf8'), ctx, { filename: f }));
  ctx.App.memoire = ctx.localStorage; return ctx.App;
};
