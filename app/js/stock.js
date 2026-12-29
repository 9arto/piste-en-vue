/* Piste en vue — petite mémoire du téléphone : partie en cours, mes dés, apparence. */
window.App = window.App || {};
App.stock = {
  PRE: 'piste-en-vue_',
  lire(k) { try { return JSON.parse(localStorage.getItem(this.PRE + k) || 'null'); } catch (e) { return null; } },
  ecrire(k, v) { try { localStorage.setItem(this.PRE + k, JSON.stringify(v)); return true; } catch (e) { return false; } },
  effacer(k) { try { localStorage.removeItem(this.PRE + k); } catch (e) { /* mémoire indisponible */ } }
};
