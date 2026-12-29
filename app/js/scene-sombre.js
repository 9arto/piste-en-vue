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
const P = s => new Path2D(s), SIL = P('M-72 5 L-10 -4 H10 L72 5 V8 L10 6 H-10 L-72 8z M-1.8 -33 H1.8 L3.4 -9 H-3.4z M-24 -14 L0 -18 L24 -14 V-12 L0 -13 L-24 -12z M-11.5 0 A11.5 11.5 0 1 0 11.5 0 A11.5 11.5 0 1 0 -11.5 0z M-35.8 9 A5.8 5.8 0 1 0 -24.2 9 A5.8 5.8 0 1 0 -35.8 9z M24.2 9 A5.8 5.8 0 1 0 35.8 9 A5.8 5.8 0 1 0 24.2 9z');
const REFLET = P('M3 -11 A11.5 11.5 0 0 1 11 4 L72 5 L10 -4z');
const halo = (g, x, y, r, a = 1) => { g.globalAlpha = a; g.drawImage(lueur, x - r, y - r, r * 2, r * 2); g.globalAlpha = 1; };
const rond = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
function trafic(g, T, ph) { g.fillStyle = '#33233c'; g.fill(SIL); g.fillStyle = '#ffb679b8'; g.fill(REFLET); rond(g, -72, 6, 2.2, '#ff5b4d'); rond(g, 72, 6, 2.2, '#8dffb0'); if ((T + ph) % 1.3 < .12) { rond(g, 0, -33, 3, '#fff'); halo(g, 0, -33, 16, .9); } }
const AILE = P('M9 1 L104 -9 L108 -8 L108 -6 L40 5 L9 8z'), EMP = P('M2 -18 L37 -23 L39 -21 L2 -13z'), DERIVE = P('M-2 -58 H2 L4.5 -14 H-4.5z');
function notre(g, T, train, vol) { // notre avion, 216 unités d'envergure
  for (const c of [-1, 1]) {
    g.save(); g.scale(c, 1); const jour = c > 0;
    if (train > .02) { g.save(); g.translate(21, 8); g.scale(1, train); g.fillStyle = '#6b6478'; g.fillRect(-1.6, 0, 3.2, 17); g.fillStyle = '#17131f'; g.fillRect(-7, 12, 5.4, 12); g.fillRect(1.6, 12, 5.4, 12); g.fillStyle = jour ? '#ffb27a' : '#5d5468'; g.fillRect(5.6, 13, 1.4, 10); g.restore(); }
    g.save(); g.translate(0, 5); for (const [a, b] of [[13, 33], [47, 74]]) { g.fillStyle = jour ? '#f2a27c' : '#6a5573'; const y0 = -a * .075, y1 = -b * .085; g.beginPath(); g.moveTo(a, y0); g.lineTo(b, y1); g.lineTo(b, y1 + 2 + vol * 2); g.lineTo(a, y0 + 2 + vol * 2.6); g.fill(); } g.restore();
    const G = g.createLinearGradient(0, -9, 0, 8); G.addColorStop(0, jour ? '#ffd9b0' : '#8d7490'); G.addColorStop(1, jour ? '#a45a62' : '#3b2f49'); g.fillStyle = G; g.fill(AILE);
    g.fillStyle = jour ? '#e88f70' : '#6d5577'; g.fill(EMP);
    rond(g, 41, 10, 10.5, jour ? '#c97270' : '#4d3e5b'); rond(g, 41, 10, 8, '#1a1523'); halo(g, 41, 10, 9 + Math.sin(T * 40 + c) * .6, .55);
    g.restore(); rond(g, c * 107, -7, 1.9, c < 0 ? '#ff5b4d' : '#8dffb0');
  }
  if (train > .02) { g.fillStyle = '#17131f'; g.fillRect(-3.4, 14, 2.8, 8 * train); g.fillRect(.6, 14, 2.8, 8 * train); }
  const G = g.createRadialGradient(8, -9, 2, 0, 0, 20); G.addColorStop(0, '#fff0dc'); G.addColorStop(.45, '#e9a88f'); G.addColorStop(1, '#5a4563'); g.fillStyle = G; g.beginPath(); g.arc(0, 0, 18, 0, TAU); g.fill(); rond(g, 0, -2, 4.2, '#40324d');
  const D = g.createLinearGradient(-4, 0, 5, 0); D.addColorStop(0, '#a8453f'); D.addColorStop(1, '#ff9a72'); g.fillStyle = D; g.fill(DERIVE); if (T % 1.2 < .1) halo(g, 0, -58, 15);
}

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
    const pr = 1 + Math.sin(T * .9) * .03; halo(g, sx, sy, 62 * pr, .85); rond(g, sx, sy, 17, '#fff3d2');
    if (s) for (let i = 0; i < 5; i++) { const x = ((T * 9 + i * 13) % 520) - 260 + (i % 3) * 5, y = -f * .2 - i % 2 * 7 - i * 3 + Math.sin(T * .5 + i) * 3, b = Math.sin(T * 7 + i * 1.3) * 2.2; g.strokeStyle = '#4a2f50'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x - 5, y - b); g.quadraticCurveTo(x - 2, y - 1.5, x, y); g.quadraticCurveTo(x + 2, y - 1.5, x + 5, y - b); g.stroke(); }
    // Montagnes à l'horizon
    for (const [am, c, d] of [[17, '#c9656a', 0], [10, '#8d4a68', 9]]) { g.fillStyle = c; g.beginPath(); g.moveTo(-L, 2); for (let i = 0; i <= 60; i++) { const x = -L + i * L / 30; g.lineTo(x, -am * (.35 + .4 * Math.abs(Math.sin(i * .47 + d)) + .3 * ligne[(i + d) % 40])); } g.lineTo(L, 2); g.fill(); }
    // Mer et reflets
    const M = g.createLinearGradient(0, 0, 0, H * .55); for (const [q, c] of [[0, '#f59d68'], [.05, '#c26a72'], [.16, '#7a4a78'], [.42, '#37326a'], [1, '#171a40']]) M.addColorStop(q, c); g.fillStyle = M; g.fillRect(-L, 0, 2 * L, B);
    const def = T * .32 + cz * 1.1, k0 = def - Math.floor(def), id0 = Math.floor(def); g.fillStyle = '#ffd7a0';
    for (let i = 0; i < 44; i++) { const z = 70 * Math.pow(.89, i + k0), y = Y(z), n = (i - id0) % 40 + 40; if (y > H) break; const e = Math.min(4, .5 + y * .014), sp = 7 + y * .3; for (let j = 0; j < 4; j++) { const q = ligne[(n + j * 11) % 40], u = ligne[(n * 3 + j * 7) % 40]; g.globalAlpha = (.25 + .55 * Math.abs(Math.sin(T * (1 + u) + n + j * 2))) * Math.min(1, i / 5) * Math.max(.25, 1 - y / H * 1.4); const w = (4 + sp * .5 * u) * (1 - j * .14); g.fillRect(sx + (q - .5) * sp * 2 - w / 2, y, w, e); } g.globalAlpha = .09; g.fillRect((ligne[n % 40] - .5) * 2 * L, y, 14 + y * .16, e); g.fillRect((ligne[(n + 17) % 40] - .5) * 2 * L, y, 10 + y * .12, e); } g.globalAlpha = 1;
    const forme = (pts, dz, c) => { g.fillStyle = c; g.beginPath(); for (const [x, z] of pts) { const q = Math.max(NZ, z + dz - cz); g.lineTo(X(x, q), Y(q)); } g.closePath(); g.fill(); };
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
