// Décor sombre, « Heure dorée » : vue du cockpit au couchant, puis avion vu de derrière à l'atterrissage.
// Dessiné en 2D simple (pas de WebGL, qui peut manquer et laissait un fond vide).
Decors.ajoute('sombre', ({ calme, TAU, valeurs, rebond, pose, hasard }) => {
const v = { tilt: 0, alt: 3, z: 0, hy: .5, trem: 0, vit: 0, avY: 1, cab: 0, sol: 1, train: 0, vol: 0 }, { anime, avance, pose: fixe, vers } = valeurs(v);
const zDe = d => 30 - d * 6, hDe = r => .95 + (7 - r) * .42, PZ = 40, F = .92; let fuite = 0, av = [], fumee = [], eclair = 0, ox = 0, touche = false;

/* ---------- Nuages, calculés une seule fois ---------- */
const nuages = (() => {
  const w = 400, h = 230, c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), I = x.createImageData(w, h), R = hasard(11), N = 64, G = Float32Array.from({ length: N * N }, R);
  const ns = (a, b) => { const i = Math.floor(a), j = Math.floor(b); let f = a - i, k = b - j; f = f * f * (3 - 2 * f); k = k * k * (3 - 2 * k); const q = (m, n) => G[(n & 63) * N + (m & 63)]; return (q(i, j) * (1 - f) + q(i + 1, j) * f) * (1 - k) + (q(i, j + 1) * (1 - f) + q(i + 1, j + 1) * f) * k; };
  const fb = (a, b) => { let s = 0, p = .5; for (let i = 0; i < 5; i++) { s += p * ns(a, b); const t = a * 1.6 + b * 1.2 + 3; b = b * 1.6 - a * 1.2 + 7; a = t; p *= .5; } return s; };
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const X = (i / w - .5) * 2.1, y = (1 - j / h) * 1.25, q = 1 / (y + .13), a = X * q * .75 + 20, b = q * 1.35 + 9, d = fb(a, b), e = fb(a - .06, b + .2);
    let m = Math.max(0, Math.min(1, (d - .47) / .2)); m = m * m * (3 - 2 * m) * Math.min(1, y * 7) * Math.min(1, (1.25 - y) * 4); const l = Math.max(0, Math.min(1, .45 + (d - e) * 4.2)), k = (j * w + i) * 4, haut = Math.min(1, y * .9);
    I.data[k] = (120 + 135 * l) * (1 - haut * .32); I.data[k + 1] = (62 + 112 * l) * (1 - haut * .3); I.data[k + 2] = 104 + 28 * l; I.data[k + 3] = m * 225;
  }
  x.putImageData(I, 0, 0); return c;
})();
const lueur = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), G = x.createRadialGradient(32, 32, 0, 32, 32, 32); G.addColorStop(0, '#fff'); G.addColorStop(.16, '#ffe7b8'); G.addColorStop(.34, '#ffc06a70'); G.addColorStop(1, '#ff9a4000'); x.fillStyle = G; x.fillRect(0, 0, 64, 64); return c; })();

/* ---------- Monde fixe ---------- */
const R = hasard(5), ligne = Array.from({ length: 40 }, () => R());
const iles = [[-5, 7, 2.6, .9], [4.5, 11, 3.2, 1.2], [-3.2, 15, 1.7, .7], [6.5, 19, 2.6, 1], [-8, 22, 4, 1.4], [2.4, 26, 1.3, .6], [-4.5, 30, 2, .8]].map(([x, z, a, b]) => Array.from({ length: 18 }, (_, i) => { const t = i / 18 * TAU, r = .78 + R() * .34; return [x + Math.cos(t) * a * r, z + Math.sin(t) * b * r]; }));
const cote = Array.from({ length: 33 }, (_, i) => { const x = -11 + i * .6875; return [x, PZ - 3.4 + Math.abs(x) * .22 + (R() - .5) * .9]; });
const champs = Array.from({ length: 34 }, () => { const c = R() < .5 ? -1 : 1; return [c * (1.5 + R() * 6.5), PZ - 1.4 + R() * 17, .5 + R() * 1.3, .5 + R() * 1.5, Math.floor(R() * 3)]; });
const maisons = Array.from({ length: 70 }, () => { const c = R() < .5 ? -1 : 1; return [c * (1.7 + R() * 7), PZ - 1.8 + R() * 17, R() * 6]; });
const arbres = Array.from({ length: 30 }, () => { const c = R() < .5 ? -1 : 1; return [c * (1.15 + R() * R() * 5), PZ - 1.2 + R() * 17, .26 + R() * .2]; }).sort((a, b) => b[1] - a[1]);

/* ---------- Avions vus de derrière ---------- */
const halo = (g, x, y, r, a = 1) => { g.globalAlpha = a; g.drawImage(lueur, x - r, y - r, r * 2, r * 2); g.globalAlpha = 1; };
const rond = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
/* Un seul dessin pour tous les avions, 216 unités d'envergure : volumes en dégradé, soleil à droite. */
const P = s => new Path2D(s);
const AILE = P('M10 0 C40 -2.5 75 -6 104 -9.6 L105.5 -16 Q107 -17.6 108 -15.4 L108.4 -8 Q108 -6.6 105 -6.2 C80 -1.5 50 5 30 8.6 C22 10.4 14 11.4 8 11z');
const BORD = P('M10 .6 C40 -2 75 -5.6 104 -9.2 L105.8 -15.6');
const EMP = P('M4 -12 C16 -14 28 -17.5 40 -21.6 Q42.4 -22.2 42 -20.4 C32 -15.6 18 -10 6 -7.6z');
const DERIVE = P('M-4.6 -12 C-3.6 -30 -2.8 -48 -1.7 -59 Q0 -62.5 1.7 -59 C2.8 -48 3.6 -30 4.6 -12z');
const degrade = (g, x0, y0, x1, y1, ...c) => { const G = g.createLinearGradient(x0, y0, x1, y1); c.forEach((k, i) => G.addColorStop(i / (c.length - 1), k)); return G; };
const boule = (g, x, y, r, ...c) => { const G = g.createRadialGradient(x + r * .5, y - r * .45, r * .1, x, y, r * 1.08); c.forEach((k, i) => G.addColorStop(i / (c.length - 1), k)); return G; };
const JOUR = { aile: ['#ffe2bd', '#d98a78', '#8a4f66'], nuit: ['#b08aa0', '#66496a', '#3a2b4c'], coque: ['#fff4e2', '#eab29a', '#9a6478', '#4a3658'], derive: ['#7c3552', '#c9534c', '#ffab7c'], nac: ['#ffd9b4', '#b8707a', '#4a3456'], filet: '#fff1d8' };
const LOIN = { aile: ['#8d5a70', '#4f3456', '#372647'], nuit: ['#4c3459', '#35254a', '#2a1d3c'], coque: ['#c98a7c', '#744a68', '#46305a', '#2b1e40'], derive: ['#33234a', '#4a2f55', '#a5626a'], nac: ['#b57672', '#5c3b60', '#2a1d3e'], filet: '#ffc491' };
function appareil(g, T, C, train, vol) {
  for (const c of [-1, 1]) {
    g.save(); g.scale(c, 1); const jour = c > 0;
    if (train > .02) { g.save(); g.translate(21, 8); g.scale(1, train); g.strokeStyle = '#6b6478'; g.lineCap = 'round'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 18); g.moveTo(-4, 18); g.lineTo(4, 18); g.moveTo(0, 8); g.lineTo(-7, 2); g.stroke(); g.fillStyle = '#17131f'; for (const x of [-7.4, 2]) { g.beginPath(); g.roundRect ? g.roundRect(x, 11.5, 5.4, 13, 2.6) : g.rect(x, 11.5, 5.4, 13); g.fill(); } if (jour) { g.fillStyle = '#ffb27a'; g.fillRect(5.9, 14, 1.2, 8); } g.restore(); }
    g.save(); g.translate(0, 3);
    for (const [a, b] of [[14, 36], [46, 74]]) { const y0 = 9 - a * .14, y1 = 9 - b * .15; g.fillStyle = jour ? '#c9786c' : '#4d3a5c'; g.beginPath(); g.moveTo(a, y0); g.lineTo(b, y1); g.quadraticCurveTo(b + .5, y1 + 2 + vol * 2.4, b - 2, y1 + 1.6 + vol * 2.6); g.lineTo(a + 2, y0 + 1.8 + vol * 3.4); g.closePath(); g.fill(); }
    g.fillStyle = degrade(g, 0, -12, 0, 11, ...(jour ? C.aile : C.nuit)); g.fill(AILE);
    g.strokeStyle = C.filet; g.globalAlpha = jour ? .85 : .25; g.lineWidth = .9; g.stroke(BORD); g.globalAlpha = 1;
    g.fillStyle = degrade(g, 0, -22, 0, -7, ...(jour ? C.aile : C.nuit)); g.fill(EMP);
    // carénages de volets, mât et réacteur (nacelle, tuyère, cône central)
    g.fillStyle = C.nuit[2]; for (const x of [27, 60]) { g.beginPath(); g.ellipse(x, 9.4 - x * .15, 1.7, 3.8, 0, 0, TAU); g.fill(); }
    g.fillRect(39.4, 1, 3.2, 6);
    g.fillStyle = boule(g, 41, 12.5, 10.4, ...(jour ? C.nac : C.nuit)); g.beginPath(); g.arc(41, 12.5, 10.4, 0, TAU); g.fill();
    g.fillStyle = boule(g, 41, 12.5, 7.4, '#4a3346', '#1a1220', '#0e0a14'); g.beginPath(); g.arc(41, 12.5, 7.4, 0, TAU); g.fill();
    g.fillStyle = boule(g, 41, 12.5, 4, jour ? '#e8b49a' : '#8d7490', '#4a3650', '#231a2c'); g.beginPath(); g.arc(41, 12.5, 4, 0, TAU); g.fill();
    halo(g, 41, 12.5, 6.5 + Math.sin(T * 40 + c) * .5, .5);
    g.restore(); g.restore();
    rond(g, c * 107.6, -12.6, 1.7, c < 0 ? '#ff5b4d' : '#8dffb0'); halo(g, c * 107.6, -12.6, 6, .3);
  }
  if (train > .02) { g.fillStyle = '#17131f'; for (const x of [-4, 1]) { g.beginPath(); g.roundRect ? g.roundRect(x, 15, 3, 8 * train, 1.4) : g.rect(x, 15, 3, 8 * train); g.fill(); } }
  g.fillStyle = degrade(g, -4, 0, 4.6, 0, ...C.derive); g.fill(DERIVE);
  // fuselage qui se resserre vers le cône de queue
  g.fillStyle = boule(g, 0, 0, 17, ...C.coque); g.beginPath(); g.ellipse(0, 0, 16, 17.5, 0, 0, TAU); g.fill();
  g.fillStyle = boule(g, 0, -3.4, 10, ...C.coque); g.beginPath(); g.ellipse(0, -3.4, 9.6, 10.4, 0, 0, TAU); g.fill();
  g.strokeStyle = '#3a2440'; g.globalAlpha = .28; g.lineWidth = .7; g.beginPath(); g.ellipse(0, -3.4, 9.6, 10.4, 0, 0, TAU); g.stroke(); g.globalAlpha = 1;
  rond(g, 0, -5.6, 3.4, '#8a6076'); rond(g, 0, -5.6, 2.2, '#1d1428');
  g.strokeStyle = C.filet; g.lineWidth = .9; g.globalAlpha = .9; g.beginPath(); g.ellipse(0, 0, 15.6, 17.1, 0, -1.1, .5); g.stroke(); g.globalAlpha = 1;
  rond(g, 0, 12.4, 1.1, '#fff'); if (T % 1.2 < .1) halo(g, 0, -61, 15);
}
function trafic(g, T, ph) { g.scale(.68, .68); appareil(g, T + ph, LOIN, 0, 0); }
const notre = (g, T, train, vol) => appareil(g, T, JOUR, train, vol);

return {
  petales: ['#ffd691', '#ffb45c', '#fff0cf'],
  debut(s) {
    fumee = []; touche = false; fuite = 0; const n = {}, vus = s.av.map(d => s.av.filter(e => e < d).length);
    fixe({ tilt: s.tilt, alt: hDe(s.r), z: zDe(s.dist), trem: 0, vit: 0, avY: 1, cab: 0, sol: 1, train: s.train.filter(Boolean).length / 3, vol: s.vol });
    av = s.av.map((d, k) => { const i = n[d] = (n[d] || 0) + 1, j = (vus[k] + i - 1) % 6; return { d, x: [-150, 40, 200, -60, -330, 400][j], y: -[14, 30, 20, 38, 26, 34][j], r: [-4, 2, 5, -2, 3, -3][j], ph: j * .37 }; }).sort((a, b) => b.d - a.d);
  },
  etat(s) { if (vers.tilt !== s.tilt) anime('tilt', s.tilt, 1300, rebond); vers.train = v.train = s.train.filter(Boolean).length / 3; vers.vol = v.vol = s.vol; },
  async avance(n, s) { v.trem = .4; const ms = 1200 + n * 500; v.z += fuite; fuite = 0; anime('vit', 1, 350).then(() => anime('vit', 0, ms - 350)); await anime('z', zDe(Math.max(0, s.dist)), ms); },
  descend(s) { anime('alt', hDe(s.r), 1700); },
  degage(d) { const a = av.find(x => x.d === d && !x.t0); if (a) a.t0 = performance.now(); },
  secousse(f) { v.trem = Math.max(v.trem, f); },
  approche(D) { v.z = 25; fuite = 0; anime('tilt', 0, 700); anime('z', 39.9, D, t => t * (1.35 - .35 * t)); v.alt = 3; anime('alt', .82, D, t => 1 - Math.pow(1 - t, 1.55)); v.sol = 1; anime('sol', 0, D, t => 1 - Math.pow(1 - t, 1.55)); v.avY = 1; anime('avY', 0, D * .34, pose); anime('cab', 1, D * .9, t => t * t); },
  roule(D) { touche = true; v.trem = 2.4; const t = performance.now(); fumee = Array.from({ length: 18 }, (_, i) => ({ t0: t + Math.floor(i / 2) * 55, c: i % 2 ? 1 : -1, a: Math.random() })); anime('cab', 0, 1300); anime('z', 46.2, D, x => 1 - Math.pow(1 - x, 2.5)); },
  async rate(p) { v.trem = 3; eclair = p === 'collision' ? performance.now() : 0; if (p === 'décrochage') { anime('alt', .3, 1700, t => t * t); await anime('tilt', Math.sign(v.tilt || 1) * 10, 1700, t => t * t); } else await new Promise(r => setTimeout(r, calme ? 1 : 1100)); },
  maj({ t, dt, W, H, hb, ecran, un }) {
    avance(t); v.trem *= Math.exp(-dt * 2.6); const but = ecran === 'partie' ? (hb * .64 + 10) / H : ecran === 'fin' ? .45 : .5; v.hy += (but - v.hy) * (un || calme ? 1 : 1 - Math.exp(-dt * 4)); if (ecran !== 'fin' && !calme) fuite += (3.2 - fuite) * dt * .035; ox = (W - 390) * .2;
  },
  dessine(g, { t, T, W, H, hb, jeu, ecran }) {
    const f = W * F, s = calme ? 0 : 1, ang = -(v.tilt * .1 + s * (Math.sin(T * .7) * .006 + Math.sin(T * 1.13) * .004)), sec = s * (Math.sin(t * .09) + Math.sin(t * .143)) * v.trem * 2.4, hy = v.hy * H + sec, h = v.alt, cz = v.z + fuite, L = W * 1.25, B = H * 1.2;
    const X = (x, z) => x / z * f, Y = z => h / z * f, NZ = .16;
    g.save(); g.beginPath(); g.rect(0, 0, W, jeu ? Math.min(H, hb + 60) : H); g.clip(); g.fillStyle = '#191b45'; g.fillRect(0, 0, W, H); g.translate(W / 2, hy); g.rotate(ang);
    // Ciel
    const C = g.createLinearGradient(0, -H * .62, 0, 0); for (const [q, c] of [[0, '#191b45'], [.34, '#3a2c62'], [.58, '#84496f'], [.78, '#d3615f'], [.92, '#f79a5b'], [1, '#ffc37a']]) C.addColorStop(q, c); g.fillStyle = C; g.fillRect(-L, -B, 2 * L, B + 1);
    const sx = f * .24, sy = -f * .085; g.globalCompositeOperation = 'lighter'; const S = g.createRadialGradient(sx, sy, 4, sx, sy, W * .85); S.addColorStop(0, '#ffb35c99'); S.addColorStop(.25, '#ff8a4640'); S.addColorStop(1, '#ff703000'); g.fillStyle = S; g.fillRect(-L, -B, 2 * L, B + 1); g.globalCompositeOperation = 'source-over';
    const zoom = 1 + cz * .004, nw = W * 2.1 * zoom, nh = H * .62 * zoom; g.drawImage(nuages, -nw / 2 + Math.sin(T * .02) * 40, -nh, nw, nh);
    const pr = 1 + Math.sin(T * .9) * .03; halo(g, sx, sy, 62 * pr, .85); const D = g.createRadialGradient(sx, sy, 0, sx, sy, 20); D.addColorStop(0, '#fffaec'); D.addColorStop(.72, '#fff0c8'); D.addColorStop(1, '#ffd69100'); rond(g, sx, sy, 20, D);
    if (s) for (let i = 0; i < 5; i++) { const x = ((T * 9 + i * 13) % 520) - 260 + (i % 3) * 5, y = -f * .2 - i % 2 * 7 - i * 3 + Math.sin(T * .5 + i) * 3, b = Math.sin(T * 7 + i * 1.3) * 2.2; g.strokeStyle = '#4a2f50'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x - 5, y - b); g.quadraticCurveTo(x - 2, y - 1.5, x, y); g.quadraticCurveTo(x + 2, y - 1.5, x + 5, y - b); g.stroke(); }
    // Montagnes à l'horizon
    for (const [am, c, d] of [[17, '#c9656a', 0], [10, '#8d4a68', 9]]) { g.fillStyle = c; g.beginPath(); g.moveTo(-L, 2); const hz = i => -am * (.35 + .4 * Math.abs(Math.sin(i * .47 + d)) + .3 * ligne[(i + d) % 40]); g.lineTo(-L, hz(0)); for (let i = 1; i < 60; i++) g.quadraticCurveTo(-L + i * L / 30, hz(i), -L + (i + .5) * L / 30, (hz(i) + hz(i + 1)) / 2); g.lineTo(L, hz(60)); g.lineTo(L, 2); g.fill(); }
    // Mer et reflets
    const M = g.createLinearGradient(0, 0, 0, H * .55); for (const [q, c] of [[0, '#f59d68'], [.05, '#c26a72'], [.16, '#7a4a78'], [.42, '#37326a'], [1, '#171a40']]) M.addColorStop(q, c); g.fillStyle = M; g.fillRect(-L, 0, 2 * L, B);
    const def = T * .32 + cz * 1.1, k0 = def - Math.floor(def), id0 = Math.floor(def); g.fillStyle = '#ffd7a0';
    const trait = (x, y, w, e) => { g.beginPath(); g.ellipse(x, y, w * .62, e * .42, 0, 0, TAU); g.fill(); };
    for (let i = 0; i < 44; i++) { const z = 70 * Math.pow(.89, i + k0), y = Y(z), n = (i - id0) % 40 + 40; if (y > H) break; const e = Math.min(4, .5 + y * .014), sp = 7 + y * .3; for (let j = 0; j < 4; j++) { const q = ligne[(n + j * 11) % 40], u = ligne[(n * 3 + j * 7) % 40]; g.globalAlpha = (.25 + .55 * Math.abs(Math.sin(T * (1 + u) + n + j * 2))) * Math.min(1, i / 5) * Math.max(.25, 1 - y / H * 1.4); const w = (4 + sp * .5 * u) * (1 - j * .14); trait(sx + (q - .5) * sp * 2, y, w, e); } g.globalAlpha = .09; trait((ligne[n % 40] - .5) * 2 * L, y, 18 + y * .2, e); trait((ligne[(n + 17) % 40] - .5) * 2 * L, y, 13 + y * .15, e); } g.globalAlpha = 1;
    const forme = (pts, dz, c) => { g.fillStyle = c; g.beginPath(); const p = pts.map(([x, z]) => { const q = Math.max(NZ, z + dz - cz); return [X(x, q), Y(q)]; }), n = p.length, m = i => [(p[i][0] + p[(i + 1) % n][0]) / 2, (p[i][1] + p[(i + 1) % n][1]) / 2]; g.moveTo(...m(n - 1)); for (let i = 0; i < n; i++) g.quadraticCurveTo(...p[i], ...m(i)); g.fill(); };
    const Q = (x0, x1, z0, z1, c) => { z0 = Math.max(NZ, z0 - cz); z1 = z1 - cz; if (z1 <= z0) return; g.fillStyle = c; g.beginPath(); g.moveTo(X(x0, z0), Y(z0)); g.lineTo(X(x1, z0), Y(z0)); g.lineTo(X(x1, z1), Y(z1)); g.lineTo(X(x0, z1), Y(z1)); g.fill(); };
    for (const p of iles) if (p[4][1] > cz + .3) { forme(p, -.14, '#ffc99a66'); forme(p, 0, '#51405c'); forme(p.map(([x, z]) => [x, z]), .12, '#46385a'); }
    // Val-Mimosa : côte, champs, lumières
    const fond = [[11, PZ + 17], [-11, PZ + 17]]; forme([...cote, ...fond], -.45 + Math.sin(T * .8) * .08, '#ffdcb473'); forme([...cote, ...fond], -.15, '#d98f6d');
    const y1 = Y(Math.max(NZ, PZ + 17 - cz)), y0 = Math.max(y1 + 6, Math.min(H * .6, Y(Math.max(NZ, PZ - 3 - cz)))), G = g.createLinearGradient(0, y1, 0, y0); G.addColorStop(0, '#a55d64'); G.addColorStop(.35, '#5c4660'); G.addColorStop(1, '#2f3049'); forme([...cote, ...fond], .12, G);
    for (const [x, z, w, d, c] of champs) Q(x - w / 2, x + w / 2, z, z + d, ['#6d4e5c80', '#3a3f5480', '#84595a66'][c]);
    // Piste
    const pg = g.createLinearGradient(0, y1, 0, y0); pg.addColorStop(0, '#8a5560'); pg.addColorStop(.4, '#40364d'); pg.addColorStop(1, '#231f31'); Q(-1.02, 1.02, PZ - .5, PZ + 16.5, '#3d4a4a8c'); Q(-.7, .7, PZ, PZ + 16, pg);
    for (const c of [-1, 1]) Q(c * .64 - .018, c * .64 + .018, PZ, PZ + 16, '#fff0dcd9'); for (let i = 0; i < 8; i++) { const x = -.54 + i * .145 + (i > 3 ? .06 : 0); Q(x - .038, x + .038, PZ + .14, PZ + .85, '#fff0dc'); } for (let z = 1.3; z < 15.6; z += .9) Q(-.022, .022, PZ + z, PZ + z + .5, '#fff0dce0'); for (const c of [-1, 1]) Q(c * .3 - .07, c * .3 + .07, PZ + 2.2, PZ + 2.9, '#fff0dc');
    // Bâtiments, arbres
    const bat = (x, z, fn) => { const q = z - cz; if (q < .5) return; g.save(); g.translate(X(x, q), Y(q)); const e = f / q / 100; g.scale(e, e); fn(); g.restore(); };
    bat(2.15, PZ + 11.2, () => { g.fillStyle = '#2b2438'; g.beginPath(); g.moveTo(-85, 0); g.lineTo(-85, -30); g.quadraticCurveTo(0, -56, 85, -30); g.lineTo(85, 0); g.fill(); g.fillStyle = '#ffce87'; for (let i = 0; i < 9; i++) g.fillRect(-76 + i * 17.4, -22, 12, 13); g.fillStyle = '#ff9a72'; g.fillRect(-85, -33, 170, 3); });
    bat(-1.75, PZ + 11.6, () => { g.fillStyle = '#2b2438'; g.fillRect(-8, -92, 16, 92); g.beginPath(); g.moveTo(-15, -92); g.lineTo(-21, -112); g.lineTo(21, -112); g.lineTo(15, -92); g.fill(); g.fillStyle = '#ffdc9c'; g.fillRect(-17, -108, 34, 11); g.fillStyle = '#2b2438'; g.fillRect(-19, -118, 38, 7); g.fillRect(-1, -132, 2, 14); if (T % 1.6 < .8) halo(g, 0, -133, 12); });
    for (const [x, z, e] of arbres) bat(x, z, () => { g.scale(e * 2.2, e * 2.2); g.fillStyle = '#241f33'; g.fillRect(-1.5, -26, 3, 26); g.beginPath(); g.ellipse(0, -28, 19, 8, 0, 0, TAU); g.fill(); g.fillStyle = '#8a5262'; g.beginPath(); g.ellipse(5, -32, 11, 3.4, 0, 0, TAU); g.fill(); });
    // Lumières
    for (const [x, z, p] of maisons) { const q = z - cz; if (q > .5) halo(g, X(x, q), Y(q), Math.min(7, 1.6 + 9 / q), .45 + .3 * Math.sin(T * 1.7 + p)); }
    const feu = (x, z, m, a) => { const q = z - cz; if (q > .22) halo(g, X(x, q), Y(q) - 2 / q, Math.min(20, 1.4 + m / q), a); };
    for (let z = 0; z <= 16; z += .8) { feu(-.76, PZ + z, 13, .95); feu(.76, PZ + z, 13, .95); } const lap = T * 1.6 % 1; for (let i = 0; i < 8; i++) { const eclat = Math.max(0, 1 - Math.abs(i / 8 - lap) * 5); feu(0, PZ - 3 + i * .36, 12 + eclat * 16, .55 + .45 * eclat); } for (let i = 0; i < 4; i++) feu(-1.12 - i * .1, PZ + 1.7, 7, 1);
    // Trafic
    if (ecran !== 'fin') for (const a of av) { if (a.fini) continue; const k = Math.max(.02, a.d * 6 - (30 - cz)) / 6, D = 1 + k * 1.05, e = (jeu ? .62 : .82) / D; let x = a.x / D, y = a.y * (jeu ? 1 : 1.7) / D + s * Math.sin(T * .8 + a.ph * 9) * 2, r = a.r * .017, al = Math.min(1, Math.max(0, 5.8 - k)); if (a.t0) { const q = Math.min(1, (t - a.t0) / 2000), c = a.x < 0 ? -1 : 1; if (q >= 1 || calme) { a.fini = 1; continue; } r += c * Math.min(.65, q * 2.2); x += c * q * q * 330; y -= q * q * 130; al *= 1 - q * q * q; } g.save(); g.globalAlpha = al; g.translate(x, y); g.rotate(r); g.scale(e, e); g.save(); trafic(g, T, a.ph); g.restore(); g.restore(); }
    // Vitesse
    if (v.vit > .02 && s) { g.strokeStyle = '#ffe9c9'; g.lineCap = 'round'; for (let i = 0; i < 22; i++) { const a = i / 22 * TAU + ligne[i], q = (T * 1.5 + ligne[(i * 3) % 40]) % 1, r0 = 30 + q * q * W * .7; g.globalAlpha = v.vit * .5 * q; g.lineWidth = .6 + q * 1.8; g.beginPath(); g.moveTo(Math.cos(a) * r0, Math.sin(a) * r0 * .7); g.lineTo(Math.cos(a) * (r0 + 14 + q * 44), Math.sin(a) * (r0 + 14 + q * 44) * .7); g.stroke(); } g.globalAlpha = 1; }
    // Notre avion à l'atterrissage
    if (ecran === 'fin' && v.avY < .999 && v.tilt < 4) {
      const Z = 1.85, e = W / 390 * .98, solY = h / Z * f, ry = .82 / Z * f + v.avY * H * .5 - v.cab * 5 + (touche ? 0 : Math.sin(T * 1.6) * 2.5), rx = touche ? 0 : Math.sin(T * .9) * 5 * v.sol;
      g.globalAlpha = .55 * (1 - v.sol * .75); g.fillStyle = '#0f0c18'; g.beginPath(); g.ellipse(rx, solY + 1, 92 * e * (1 + v.sol * .3), 6 * e, 0, 0, TAU); g.fill(); g.globalAlpha = 1;
      if (v.sol < .5) { g.globalCompositeOperation = 'lighter'; const q = 1 - v.sol * 2, l = g.createLinearGradient(0, solY, 0, solY - 90); l.addColorStop(0, `rgba(255,214,145,${.0 * q})`); l.addColorStop(.5, `rgba(255,214,145,${.2 * q})`); l.addColorStop(1, 'rgba(255,214,145,0)'); g.fillStyle = l; g.beginPath(); g.moveTo(-34, solY); g.lineTo(-16, solY - 90); g.lineTo(16, solY - 90); g.lineTo(34, solY); g.fill(); g.globalCompositeOperation = 'source-over'; }
      g.save(); g.translate(rx, ry - 24 * e); g.rotate(s * (touche ? 0 : Math.sin(T * 1.1) * .018)); g.scale(e, e); notre(g, T, v.train, v.vol); g.restore();
      for (const p of fumee) { const q = (t - p.t0) / 1500; if (q < 0 || q > 1) continue; g.globalAlpha = .5 * (1 - q); rond(g, rx + p.c * (21 + 46 * q * (.4 + p.a)) * e, solY - 3 + q * 46 * p.a - q * 16, (5 + 26 * q) * e, '#ffe6cf'); } g.globalAlpha = 1;
    }
    g.restore(); const q = (t - eclair) / 900; if (eclair && q < 1 && s) { g.globalAlpha = 1 - q; g.fillStyle = '#ffd9a8'; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
  }
};
});
