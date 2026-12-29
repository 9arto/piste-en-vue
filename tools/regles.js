/* Mini-évaluateur des règles Firebase (Realtime Database), pour tester sans Firebase.
   Les règles viennent de docs/firebase-regles.json : le même fichier que celui posé dans la console. */
const fs = require('fs'), path = require('path');
if (!String.prototype.matches) Object.defineProperty(String.prototype, 'matches', { value(re) { return re.test(this); } });

const at = (o, segs) => segs.reduce((v, s) => (v && typeof v === 'object' && Object.prototype.hasOwnProperty.call(v, s) ? v[s] : null), o);
const segs = (p) => String(p).split('/').filter(Boolean);
/* Écrit une valeur dans une copie, en retirant les branches vides comme le fait Firebase. */
function poser(o, s, v) {
  if (!s.length) return v === undefined ? null : v;
  const c = o && typeof o === 'object' ? Object.assign({}, o) : {};
  const n = poser(c[s[0]], s.slice(1), v);
  if (n === null || n === undefined || (typeof n === 'object' && !Object.keys(n).length)) delete c[s[0]]; else c[s[0]] = n;
  return Object.keys(c).length ? c : null;
}
class Snap {
  constructor(root, s) { this.r = root; this.s = s; }
  get v() { return at(this.r, this.s); }
  val() { return this.v; }
  exists() { return this.v !== null && this.v !== undefined; }
  child(p) { return new Snap(this.r, this.s.concat(segs(p))); }
  parent() { return new Snap(this.r, this.s.slice(0, -1)); }
  hasChild(p) { return this.child(p).exists(); }
  hasChildren(l) { return l ? l.every((k) => this.hasChild(k)) : !!this.v && typeof this.v === 'object'; }
  isString() { return typeof this.v === 'string'; }
  isNumber() { return typeof this.v === 'number'; }
  isBoolean() { return typeof this.v === 'boolean'; }
}
module.exports = function Regles(fichier) {
  const R = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'docs', fichier || 'firebase-regles.json'), 'utf8')).rules;
  const cache = {};
  function vrai(expr, ctx, vars) {
    if (typeof expr === 'boolean') return expr;
    if (expr === undefined) return undefined;
    const noms = Object.keys(vars), k = noms.join() + '|' + expr;
    const f = cache[k] || (cache[k] = new Function('auth', 'now', 'root', 'data', 'newData', ...noms, 'return (' + expr + ');'));
    try { return f(ctx.auth, ctx.now, ctx.root, ctx.data, ctx.newData, ...noms.map((n) => vars[n])) === true; } catch (e) { return false; } // une erreur = refus
  }
  function descendre(noeud, seg, vars) {
    if (!noeud || typeof noeud !== 'object') return [null, vars];
    if (Object.prototype.hasOwnProperty.call(noeud, seg)) return [noeud[seg], vars];
    const j = Object.keys(noeud).find((k) => k[0] === '$');
    return j ? [noeud[j], Object.assign({}, vars, { [j]: seg })] : [null, vars];
  }
  function lire(base, chemin, auth, now) {
    const s = segs(chemin); let n = R, vars = {};
    for (let i = 0; i <= s.length; i++) {
      const d = new Snap(base, s.slice(0, i));
      if (n && vrai(n['.read'], { auth, now, root: new Snap(base, []), data: d }, vars)) return true;
      if (i < s.length) [n, vars] = descendre(n, s[i], vars);
    }
    return false;
  }
  /* majs = { chemin: valeur } (toutes ensemble ou aucune). Renvoie la nouvelle base, ou null si refusé. */
  function ecrire(base, majs, auth, now) {
    let apres = base;
    const temps = (v) => (v && typeof v === 'object' ? ('.sv' in v ? now : Object.fromEntries(Object.entries(v).map(([k, x]) => [k, temps(x)]))) : v);
    for (const c of Object.keys(majs)) apres = poser(apres, segs(c), temps(majs[c]));
    const ctx = (s) => ({ auth, now, root: new Snap(base, []), data: new Snap(base, s), newData: new Snap(apres, s) });
    for (const c of Object.keys(majs)) {
      const s = segs(c); let n = R, vars = {}, permis = false;
      for (let i = 0; i <= s.length; i++) {
        const ici = s.slice(0, i), x = ctx(ici);
        if (n && vrai(n['.write'], x, vars)) permis = true;
        if (n && n['.validate'] !== undefined && x.newData.exists() && at(apres, s) !== null && !vrai(n['.validate'], x, vars)) return null;
        if (i < s.length) [n, vars] = descendre(n, s[i], vars);
      }
      if (!permis) return null;
      const sous = (nn, vv, ss) => { // valide tout ce qui est écrit sous le chemin
        const val = at(apres, ss);
        if (val === null || typeof val !== 'object') return true;
        return Object.keys(val).every((k) => {
          const [n2, v2] = descendre(nn, k, vv), s2 = ss.concat(k);
          if (n2 && n2['.validate'] !== undefined && !vrai(n2['.validate'], ctx(s2), v2)) return false;
          return sous(n2, v2, s2);
        });
      };
      if (!sous(n, vars, s)) return null;
    }
    return { base: apres };
  }
  return { lire, ecrire, at, segs };
};
