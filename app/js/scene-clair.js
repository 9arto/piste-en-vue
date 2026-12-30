// Décor clair, « Papier découpé » : paysage en papiers superposés, avion de profil.
Decors.ajoute('clair', ({ calme, tel, TAU, valeurs, rebond, pose: freine }) => {
const P = 720; let g = null;
{ // grain du papier, une petite image répétée
  const c = document.createElement('canvas'); c.width = c.height = 180; const x = c.getContext('2d'), d = x.createImageData(180, 180); let n = 7;
  for (let i = 0; i < d.data.length; i += 4) { n = (n * 16807) % 2147483647; const q = 205 + n % 50; d.data[i] = d.data[i + 1] = d.data[i + 2] = q; d.data[i + 3] = 255; } x.putImageData(d, 0, 0); document.documentElement.style.setProperty('--grain', `url(${c.toDataURL()})`);
}
const onde = (x, L) => L.reduce((s, [n, a, p]) => s + a * Math.sin(x / P * TAU * n + p), 0);
const LOIN = [[2, 13, 1], [5, 9, 2.2], [11, 3, .4]], MONT = [[1, 11, 3], [3, 12, .6], [7, 4, 1.4]], COL = [[2, 7, .3], [3, 6, 2.7]], PRE = [[1, 3, 1], [4, 2, 0]];
function feuille(defil, f, couleur, x1, bas, plus) { // une feuille : ombre portée sur la précédente, puis le papier
  const T = new Path2D(); T.moveTo(-20, bas); for (let x = -20; x <= x1 + 20; x += 7) T.lineTo(x, f(x + defil)); T.lineTo(x1 + 20, bas); T.closePath();
  g.save(); g.translate(0, -5); g.fillStyle = '#12324a12'; g.fill(T); g.translate(0, 2.6); g.fillStyle = '#12324a1f'; g.fill(T); g.restore();
  if (plus) repete(defil, x1, plus); g.fillStyle = couleur; g.fill(T);
}
function repete(defil, x1, L) { for (const [x, fn] of L) for (let q = x - ((defil % P) + P) % P - P; q < x1 + 80; q += P) if (q > -80) { g.save(); g.translate(q, 0); fn(q + defil); g.restore(); } }
const rond = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
const poly = (c, ...a) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < a.length; i += 2) g.lineTo(a[i], a[i + 1]); g.closePath(); g.fill(); };
const maison = (f, w, h, m, t) => X => { const y = f(X) + 5; poly('#12324a22', -w - 1, y, -w - 1, y - h - 3, 0, y - h - w * .8 - 3, w + 1, y - h - 3, w + 1, y); poly(m, -w, y, -w, y - h, w, y - h, w, y); poly(t, -w - 2, y - h, 0, y - h - w * .75, w + 2, y - h); poly('#12324a18', 1, y, 1, y - h, w, y - h, w, y); poly(t, w * .45, y - h - w * .3, w * .45, y - h - w * .8, w * .75, y - h - w * .8, w * .75, y - h - w * .1); poly('#2b6a78', -1.6, y, -1.6, y - 4.4, 1.6, y - 4.4, 1.6, y); g.fillStyle = '#2b6a78'; for (const c of [-1, 1]) g.fillRect(c * w * .62 - 1.3, y - h + 2.2, 2.6, 2.8); poly('#ffffff66', -w - 2, y - h, 0, y - h - w * .75, 0, y - h - w * .75 + 1.4, -w + .4, y - h); };
const pin = (f, e) => X => { const y = f(X) + 3; g.translate(0, y); g.scale(e, e); poly('#24505c', -1.4, 0, -.8, -20, .8, -20, 1.4, 0); g.fillStyle = '#1f6a66'; g.beginPath(); g.ellipse(0, -21, 15, 6, 0, 0, TAU); g.fill(); g.fillStyle = '#2f827a'; g.beginPath(); g.ellipse(-2, -23.5, 10, 4, 0, 0, TAU); g.fill(); };
const mimosa = (f, e) => X => { const y = f(X) + 4; g.translate(0, y); g.scale(e, e); poly('#123f4c', -1.6, 0, -1, -16, 1, -16, 1.6, 0); for (const [x, yy, r] of [[-9, -17, 7], [8, -18, 7.5], [0, -25, 9], [-3, -16, 7]]) rond(x, yy - 1.4, r, '#12324a26'); for (const [x, yy, r] of [[-9, -17, 7], [8, -18, 7.5], [0, -25, 9], [-3, -16, 7]]) rond(x, yy, r, '#f7c01e'); for (const [x, yy, r] of [[-10, -19, 3.2], [7, -21, 3.4], [-1, -28, 4.4], [2, -20, 2.4]]) rond(x, yy, r, '#ffe07a'); };
const fL = x => -74 - onde(x, LOIN), fM = x => -47 - onde(x, MONT) * .8, fC = x => -24 - onde(x, COL), fP = x => -9 - onde(x, PRE);
const D_M = [[90, maison(fM, 6, 8, '#fdf3e4', '#e8745c')], [104, maison(fM, 5, 12, '#ffe3c2', '#d9442f')], [117, maison(fM, 7, 7, '#fff', '#e8745c')], [470, maison(fM, 6, 9, '#fff', '#d9442f')], [484, maison(fM, 5, 7, '#ffe3c2', '#e8745c')]];
const D_C = [[30, .8], [58, 1], [230, .9], [250, .65], [400, 1], [560, .8], [590, 1.05], [612, .7]].map(([x, e]) => [x, pin(fC, e)]);
const D_P = [[10, 1], [38, .75], [190, .9], [330, 1.05], [356, .7], [520, .85], [660, 1]].map(([x, e]) => [x, mimosa(fP, e)]);
function nuage(x, y, e, c) { g.save(); g.translate(x, y); g.scale(e, e); for (const [dy, k] of [[-3, '#12324a14'], [0, c]]) { g.fillStyle = k; g.beginPath(); g.arc(-26, dy, 11, Math.PI, TAU); g.arc(-4, dy - 7, 18, Math.PI * 1.05, TAU); g.arc(24, dy, 13, Math.PI * 1.1, TAU); g.lineTo(37, dy); g.quadraticCurveTo(37, dy + 6, 30, dy + 6); g.lineTo(-32, dy + 6); g.quadraticCurveTo(-37, dy + 6, -37, dy); g.fill(); } g.strokeStyle = '#ffffffcc'; g.lineWidth = 1.6; g.lineCap = 'round'; for (const [x, yy, r] of [[-26, 0, 8], [-4, -7, 14.5], [24, 0, 9.5]]) { g.beginPath(); g.arc(x, yy, r, Math.PI * 1.22, Math.PI * 1.62); g.stroke(); } g.restore(); }

/* Avion de profil, 110 unités de long, nez à droite */
const FUS = new Path2D('M-54 -3 C-46 -9 -30 -10 -10 -10 H30 C44 -10 54 -5 55 0 C54 5 44 8 30 8 H-14 C-34 8 -48 3 -54 -3z');
const VENTRE = new Path2D('M-47 1 C-20 4 20 4 54.5 1 C52 5.5 43 8 30 8 H-14 C-30 8 -40 5 -47 1z');
const DERIVE = new Path2D('M-52 -5 L-59 -30 H-49 L-33 -9z'), AILEP = new Path2D('M-50 -3 L-64 -9 H-56 L-37 -2z');
function avion(tilt, train, vol, roue) {
  g.fillStyle = '#b9311f'; g.save(); g.translate(4, -7); g.transform(1, 0, 0, Math.max(.15, .75 + tilt * .3), 0, 0); g.beginPath(); g.moveTo(12, 0); g.lineTo(-8, -17); g.lineTo(-16, -17); g.lineTo(-10, 0); g.fill(); g.restore(); // aile du fond
  if (train > 0) for (const x of [-9, 34]) { g.save(); g.translate(x, 6); g.rotate((1 - train) * 1.4); g.fillStyle = '#466072'; g.fillRect(-1, 0, 2, 10); rond(0, 11, 4.2, '#12324a'); g.fillStyle = '#dfeae9'; g.save(); g.translate(0, 11); g.rotate(roue); g.fillRect(-1.6, -.7, 3.2, 1.4); g.restore(); g.restore(); }
  g.fillStyle = '#d9442f'; g.fill(DERIVE); g.fillStyle = '#ffcf33'; g.beginPath(); g.arc(-50, -22, 3.4, 0, TAU); g.fill();
  g.save(); g.translate(0, -2.4); g.fillStyle = '#12324a26'; g.fill(FUS); g.restore(); const C = g.createLinearGradient(0, -10, 0, 8); C.addColorStop(0, '#fff'); C.addColorStop(.55, '#fdfaf4'); C.addColorStop(1, '#d5e0e2'); g.fillStyle = C; g.fill(FUS);
  g.save(); g.clip(FUS); g.fillStyle = '#d9442f'; g.fill(VENTRE); g.fillStyle = '#12324a1f'; g.fillRect(-56, 5.6, 112, 3); g.strokeStyle = '#ffcf33'; g.lineWidth = 1.1; g.beginPath(); g.moveTo(-47, .2); g.bezierCurveTo(-20, 3, 20, 3, 55, .2); g.stroke(); g.restore();
  g.strokeStyle = '#ffffff'; g.lineWidth = .9; g.lineCap = 'round'; g.beginPath(); g.moveTo(-8, -8.6); g.lineTo(32, -8.6); g.stroke();
  for (let x = -27; x <= 30; x += 5.2) { g.fillStyle = '#12324a'; g.beginPath(); g.ellipse(x, -3.6, 1.25, 1.7, 0, 0, TAU); g.fill(); rond(x + .4, -4.3, .45, '#bfe3ec'); }
  g.strokeStyle = '#12324a55'; g.lineWidth = .6; for (const x of [-35, 35]) g.strokeRect(x, -6.6, 3.6, 8.4);
  g.fillStyle = '#12324a'; g.beginPath(); g.moveTo(41, -7.4); g.quadraticCurveTo(48.5, -6.4, 51, -2.4); g.lineTo(42, -2.4); g.closePath(); g.fill(); g.strokeStyle = '#bfe3ec'; g.lineWidth = .8; g.beginPath(); g.moveTo(43.4, -6); g.lineTo(46.8, -3.6); g.stroke(); g.strokeStyle = '#fff'; g.beginPath(); g.moveTo(45.6, -6.6); g.lineTo(45.6, -2.4); g.stroke();
  g.fillStyle = '#b9311f'; g.fill(AILEP);
  g.save(); g.translate(2, 2); const k = .8 - tilt * .3; g.transform(1, 0, 0, k, 0, 0); // aile proche : se lève ou s'abaisse avec l'inclinaison
  g.fillStyle = '#12324a30'; g.beginPath(); g.moveTo(15, -2); g.lineTo(-13, 19); g.lineTo(-25, 19); g.lineTo(-14, -2); g.fill();
  g.fillStyle = '#f0866f'; g.beginPath(); g.moveTo(15, 0); g.lineTo(-13, 22); g.lineTo(-24, 22); g.lineTo(-13, 0); g.fill();
  if (vol > 0) { g.save(); g.translate(-15, 5); g.rotate(vol * .17); g.fillStyle = '#ffcf33'; g.beginPath(); g.moveTo(0, 0); g.lineTo(-7.5, 13); g.lineTo(-13, 13); g.lineTo(-6, 0); g.fill(); g.restore(); }
  g.strokeStyle = '#ffd9c8'; g.lineWidth = .8; g.beginPath(); g.moveTo(15, 0); g.lineTo(-13, 22); g.stroke(); poly('#d9442f', -13, 22, -24, 22, -29, 17.5, -26.4, 17.5);
  g.restore();
  // réacteur : mât, nacelle, lèvre d'entrée d'air et soufflante
  poly('#b9311f', -2, 6, 6, 6, 4, 10, -1, 10);
  const N = g.createLinearGradient(0, 8, 0, 16); N.addColorStop(0, '#45708a'); N.addColorStop(.5, '#1d4560'); N.addColorStop(1, '#0d2436'); g.fillStyle = N; g.beginPath(); g.moveTo(-7, 9.6); g.quadraticCurveTo(0, 7.4, 9, 8.2); g.lineTo(9, 15.4); g.quadraticCurveTo(0, 16, -7, 13.6); g.closePath(); g.fill();
  g.fillStyle = '#e9f2f3'; g.beginPath(); g.ellipse(9, 11.8, 2, 3.6, 0, 0, TAU); g.fill(); g.fillStyle = '#0d2436'; g.beginPath(); g.ellipse(9.2, 11.8, 1.1, 2.6, 0, 0, TAU); g.fill();
}
function petit(c) { g.fillStyle = c; g.beginPath(); g.moveTo(-26, -2); g.quadraticCurveTo(-10, -5, 14, -5); g.quadraticCurveTo(26, -4, 27, 0); g.quadraticCurveTo(24, 4, 12, 4); g.lineTo(-8, 4); g.quadraticCurveTo(-22, 3, -26, -2); g.fill(); poly(c, -25, -2, -29, -14, -23, -14, -15, -4); poly('#5f9099', 7, 0, -7, 11, -12, 11, -6, 0); g.fillStyle = '#e6f4f4'; for (let x = -10; x < 16; x += 5) rond(x + 1, -1.4, 1.1, '#e6f4f4'); g.strokeStyle = '#ffffff55'; g.lineWidth = .9; g.beginPath(); g.moveTo(-14, -3.6); g.quadraticCurveTo(2, -4.6, 18, -3.4); g.stroke(); poly('#e6f4f4', 19, -3, 23.6, -1.6, 19, -1.2); g.fillStyle = '#24505c'; g.beginPath(); g.ellipse(0, 7.4, 5.6, 2.7, 0, 0, TAU); g.fill(); }

const v = { tilt: 0, alt: 60, def: 0, piste: 900, train: 0, vol: 0, base: 0, k: 1, xp: 110, cab: 0, dist: 0, vit: 1, trait: 0, trem: 0 }, { anime, avance, pose: fixe, vers } = valeurs(v);
let av = [], fumee = [], roue = 0, pose = false, eclair = 0; const altDe = r => 42 + (7 - r) * 5;
function ballon(x, y, e) { g.save(); g.translate(x, y); g.scale(e, e); const corps = new Path2D('M0 -24 C13 -24 19 -15 18 -7 C17 2 8 8 4 14 H-4 C-8 8 -17 2 -18 -7 C-19 -15 -13 -24 0 -24z'); g.fillStyle = '#d9442f'; g.fill(corps); g.save(); g.clip(corps); g.fillStyle = '#ffcf33'; g.beginPath(); g.ellipse(0, -5, 9.5, 21, 0, 0, TAU); g.fill(); g.fillStyle = '#fdf3e4'; g.beginPath(); g.ellipse(0, -5, 3.4, 21, 0, 0, TAU); g.fill(); g.fillStyle = '#12324a1c'; g.fillRect(5, -26, 16, 42); g.restore(); g.strokeStyle = '#466072'; g.lineWidth = .7; g.beginPath(); g.moveTo(-4, 14); g.lineTo(-3, 19); g.moveTo(4, 14); g.lineTo(3, 19); g.stroke(); poly('#8a5a3a', -3.6, 19, 3.6, 19, 2.8, 24, -2.8, 24); g.restore(); }
function champs(defil, f, x1, bas) { g.lineCap = 'round'; for (const [d, c, l] of [[7, '#ffffff1c', 2.2], [13, '#ffcf3330', 3], [20, '#12324a14', 2]]) { g.strokeStyle = c; g.lineWidth = l; g.setLineDash([60 + d * 4, 34]); g.lineDashOffset = defil; g.beginPath(); for (let x = -20; x <= x1 + 20; x += 7) g.lineTo(x, f(x + defil) + d); g.stroke(); } g.setLineDash([]); }
function manche(x, y, T) { g.save(); g.translate(x, y); g.fillStyle = '#466072'; g.fillRect(-.8, -30, 1.6, 30); for (let i = 0; i < 4; i++) { const b = Math.sin(T * 5 + i) * 1.4; g.fillStyle = i % 2 ? '#fff' : '#d9442f'; g.fillRect(1 + i * 5, -30 + i * .6 + b * i * .35, 5.2, 8 - i * 1.3); } g.restore(); }
function aerogare(x, T) { // tour et aérogare au bord de la piste
  poly('#12324a22', x - 3, -5, x - 3, -28, x + 104, -28, x + 104, -5); poly('#fdf3e4', x, -5, x, -22, x + 100, -22, x + 100, -5); g.fillStyle = '#d9442f'; g.beginPath(); g.moveTo(x - 4, -21); g.quadraticCurveTo(x + 50, -36, x + 104, -21); g.fill(); g.fillStyle = '#2b6a78'; for (let i = 0; i < 9; i++) g.fillRect(x + 6 + i * 10.4, -17, 7, 7);
  const y = x - 34; poly('#12324a22', y - 7, -5, y - 4, -58, y + 9, -58, y + 9, -5); poly('#fff', y - 5, -5, y - 3.5, -55, y + 3.5, -55, y + 5, -5); poly('#2b6a78', y - 8, -55, y - 11, -66, y + 11, -66, y + 8, -55); poly('#d9442f', y - 13, -66, y - 9, -71, y + 9, -71, y + 13, -66); g.fillStyle = '#12324a'; g.fillRect(y - .6, -80, 1.2, 9); if (T % 1.6 < .8) rond(y, -81, 2.2, '#ffcf33');
}
const place = s => { const n = {}; av = s.av.map(d => { const i = n[d] = (n[d] || 0) + 1; return { d: 6 - d, dd: d, x: (i - 1) * 12, y: [4, -14, 16, -4, 20][(d * 2 + i) % 5] + (i - 1) * 16, e: .5 }; }); };
return {
  petales: ['#ffcf33', '#f7c01e', '#ffe07a'],
  debut(s) { pose = false; fumee = []; place(s); fixe({ tilt: s.tilt, alt: altDe(s.r), dist: s.dist, piste: s.dist ? 900 : 190, train: s.train.filter(Boolean).length / 3, vol: s.vol, cab: .05, vit: s.dist ? 1 : 0, trait: 0, trem: 0 }); },
  etat(s) { if (vers.tilt !== s.tilt) anime('tilt', s.tilt, 1200, rebond); const n = s.train.filter(Boolean).length / 3; if (vers.train !== n) anime('train', n, 700, rebond); if (vers.vol !== s.vol) anime('vol', s.vol, 700, rebond); },
  async avance(n, s) { const d = Math.max(0, s.dist), ms = 1200 + n * 500; anime('trait', 1, 300).then(() => anime('trait', 0, ms - 300)); anime('def', v.def + n * 190, ms); if (!d) { anime('piste', 190, ms); v.vit = 0; } await anime('dist', d, ms); },
  descend(s) { anime('alt', altDe(s.r), 1500); },
  degage(d) { const m = av.find(x => x.dd === d && !x.t0); if (m) m.t0 = performance.now(); },
  secousse(f) { v.trem = Math.max(v.trem, f); },
  approche(D) { v.vit = 0; v.alt = 118; v.piste = 420; anime('tilt', 0, 600); v.cab = .09; anime('cab', -.09, D * .95, t => t * t * t); anime('def', v.def + 520, D, t => t); anime('piste', -40, D, t => t); anime('alt', 25.4, D, t => 1 - Math.pow(1 - t, 1.6)); },
  roule(D) { pose = true; v.trem = 1; const t0 = performance.now(); fumee = Array.from({ length: 12 }, (_, i) => ({ t0: t0 + i * 40, x: 14 + i * 5, y: .4 + i % 3 * .6 })); anime('cab', 0, 900, rebond); anime('def', v.def + 285, D, freine); anime('piste', -325, D, freine); },
  async rate(p) { v.trem = 2; eclair = p === 'collision' ? performance.now() : 0; if (p === 'décrochage') { anime('cab', .8, 1700, t => t * t); await anime('alt', 5, 1700, t => t * t); } else await anime('cab', .14, 1100); },
  maj({ t, dt, W, H, hb, jeu, ecran: e, un }) {
    avance(t); v.trem *= Math.exp(-dt * 3); const k = jeu ? 1 : W / 215, base = jeu ? hb - 8 : e === 'fin' ? H * .72 : H * .74, xp = jeu ? 84 : 100, a = un || calme ? 1 : 1 - Math.exp(-dt * 4);
    v.k += (k - v.k) * a; v.base += (base - v.base) * a; v.xp += (xp - v.xp) * a; if (!calme) v.def += dt * 9 * v.vit; roue += dt * 9;
  },
  dessine(ctx, { t, T, W, H, jeu }) {
    g = ctx;
  g.fillStyle = '#c4e6e8'; g.fillRect(0, 0, W, H); const sy = jeu ? v.base - 92 : v.base - 150 * v.k * .92, sx = W * .74;
  for (const [r, c] of [[118, '#cfeceb'], [84, '#dcf2ea'], [54, '#fbe9a6']]) rond(sx, sy, r * (.55 + v.k * .32), c); rond(sx, sy, 34 * (.55 + v.k * .32), '#ffcf33');
  g.save(); g.translate(0, v.base + (calme ? 0 : Math.sin(t * .09) * v.trem * 2.5)); g.scale(v.k, v.k); const x1 = W / v.k, bas = (H - v.base) / v.k + 10, s = v.def;
  for (const [x, y, q, c, m] of [[40, -128, .62, '#eef8f8', .25], [250, -98, .5, '#e2f3f4', .18], [420, -150, .8, '#f8fcfc', .32], [560, -112, .6, '#eef8f8', .22]]) nuage(((x - s * m - T * 2.2) % 640 + 640) % 640 - 60, y, q, c);
  if (!calme) for (let i = 0; i < 6; i++) { const x = (T * 7 + i * 9) % (x1 + 90) - 40, y = -112 - [0, 4, 8, 5, 9, 14][i] + Math.sin(T * .6 + i) * 2, b = Math.sin(T * 7 + i * 1.4) * 2; g.strokeStyle = '#2b6a78'; g.lineWidth = 1; g.beginPath(); g.moveTo(x - 4, y - b); g.quadraticCurveTo(x - 1.6, y - 1.2, x, y); g.quadraticCurveTo(x + 1.6, y - 1.2, x + 4, y - b); g.stroke(); }
  ballon(((250 - s * .08 - T * 1.4) % 560 + 560) % 560 - 40, -(jeu ? 96 : 168) + (calme ? 0 : Math.sin(T * .6) * 3), jeu ? .62 : .9);
  feuille(s * .12, fL, '#8fc3cb', x1, bas); feuille(s * .28, fM, '#5fa3ad', x1, bas, D_M);
  for (const m of av) if (!m.parti) { const y = -v.alt - m.y + Math.sin(T * 1.1 + m.d) * 1.6, x = v.xp + 74 + (m.d - (6 - v.dist)) * 44 + m.x; if (m.t0) { const q = (t - m.t0) / 1500; if (q >= 1 || calme) { m.parti = 1; continue; } const u = q * q; g.save(); g.globalAlpha = 1 - u; g.translate(x + u * 130, y - u * 120); g.rotate(-Math.min(.5, q * 1.2)); g.scale(m.e, m.e); petit('#2b6a78'); g.restore(); } else if (x < x1 + 40) { g.save(); g.translate(x, y); g.scale(m.e, m.e); petit('#2b6a78'); g.restore(); } }
  feuille(s * .55, fC, '#2f8086', x1, bas, D_C); champs(s * .55, fC, x1, bas);
  const xpiste = v.xp + v.piste; feuille(s, fP, '#1d5f69', x1, bas, null);
  if (xpiste < x1 + 40) { aerogare(xpiste + 372, T); manche(xpiste + 60, -5, T); const y = -6; poly('#12324a26', xpiste - 14, y - 4, xpiste + 900, y - 4, xpiste + 900, y, xpiste - 14, y); poly('#eef4f4', xpiste - 10, y, xpiste + 900, y, xpiste + 900, y + 2.4, xpiste - 10, y + 2.4); poly('#40566a', xpiste - 10, y + 2.4, xpiste + 900, y + 2.4, xpiste + 900, bas, xpiste - 10 - (bas - y) * .8, bas); g.fillStyle = '#f8fbfb'; for (let i = 0; i < 30; i++) g.fillRect(xpiste + 8 + i * 30, y + 9, 16, 2.4); for (let i = 0; i < 30; i++) rond(xpiste + i * 30, y - 1.6, 1.7, '#ffcf33'); }
  if (v.trait > .02 && !calme) { g.strokeStyle = '#f8fbfb'; g.lineCap = 'round'; for (let i = 0; i < 9; i++) { const q = (T * 1.9 + i * .37) % 1, x = x1 - q * (x1 + 80), y = -v.alt - 34 + i * 9.5; g.globalAlpha = v.trait * .8; g.lineWidth = 1 + i % 3 * .5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 26 + i % 4 * 9, y); g.stroke(); } g.globalAlpha = 1; }
  fumee = fumee.filter(f => t - f.t0 < 1100); for (const f of fumee) { const q = (t - f.t0) / 1100; if (q < 0) continue; g.globalAlpha = .85 * (1 - q); rond(v.xp - 8 - f.x * q, -8 - 9 * q * f.y, 3 + 8 * q, '#f8fbfb'); g.globalAlpha = 1; }
  if (xpiste < v.xp + 40) { g.globalAlpha = Math.max(0, .3 - (v.alt - 25) * .012); g.fillStyle = '#12324a'; g.beginPath(); g.ellipse(v.xp - 2, -3, 46, 2.6, 0, 0, TAU); g.fill(); g.globalAlpha = 1; }
  g.save(); g.translate(v.xp, -v.alt + (pose || calme ? 0 : Math.sin(T * 1.3) * 1.5)); g.rotate(v.cab + (pose ? 0 : Math.sin(T * .9) * .012)); const q = jeu ? .86 : .92; g.scale(q, q); avion(v.tilt, v.train, v.vol, roue); g.restore();
  g.save(); g.translate(0, 26); repete(s * 1.25 , x1, xpiste < x1 + 40 ? [] : D_P); g.restore(); if (xpiste >= x1 + 40) feuille(s * 1.25, x => fP(x) + 24, '#164a56', x1, bas);
  g.restore();
    const q2 = (t - eclair) / 900; if (eclair && q2 < 1 && !calme) { g.globalAlpha = 1 - q2; g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
  }
};
});
