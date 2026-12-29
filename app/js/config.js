/* Piste en vue — adresse de la base en ligne (Firebase). Projet « piste-en-vue ». Vide = jeu à deux non branché.
   Ces valeurs ne sont pas secrètes : ce sont les règles de la base (docs/firebase-regles.json) qui protègent les parties.
   Le serveur d'essai (tools/serveur_essai.js) sert sa propre version de ce fichier. */
window.App = window.App || {};
App.CONFIG = { cle: 'AIzaSyDIbXLBZKEeKfmP9ibKsmLMKD-T-5-CWHc', base: 'https://piste-en-vue-default-rtdb.europe-west1.firebasedatabase.app', compte: 'https://identitytoolkit.googleapis.com/v1', jeton: 'https://securetoken.googleapis.com/v1' };
