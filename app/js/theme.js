/* Piste en vue — APPARENCE : auto (suit le téléphone), clair ou sombre. Chargé dans <head> : pas de flash au démarrage. */
window.App = window.App || {};
(() => {
  const CLE = 'piste-en-vue_theme', nuit = matchMedia('(prefers-color-scheme: dark)'), FOND = { clair: '#c2e3e5', sombre: '#855f76' };
  let mode = 'auto'; try { const v = JSON.parse(localStorage.getItem(CLE)); if (v === 'clair' || v === 'sombre') mode = v; } catch (e) { /* mémoire indisponible */ }
  const T = App.theme = {
    get mode() { return mode; }, get vu() { return mode === 'auto' ? (nuit.matches ? 'sombre' : 'clair') : mode; },
    quand: () => {},
    choisit(m) { mode = m; try { localStorage.setItem(CLE, JSON.stringify(m)); } catch (e) { /* idem */ } T.applique(); },
    applique() { document.documentElement.dataset.theme = T.vu; const m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = FOND[T.vu]; T.quand(T.vu, mode); }
  };
  nuit.addEventListener('change', () => { if (mode === 'auto') T.applique(); });
  T.applique();
})();
