AL-QUR’ĀN AL-KARĪM — Atelier 3 JavaScript

Fichiers :
- index.html : structure de la page
- style.css : design responsive
- quran.js : appels API, affichage, recherche, tri, hasard et audio

Pour lancer :
1. Décompressez le dossier.
2. Ouvrez-le dans VS Code.
3. Lancez index.html avec Live Server (recommandé).
   Vous pouvez aussi lancer un serveur local depuis le dossier :
   python -m http.server 8000
   puis ouvrir http://localhost:8000

Une connexion Internet est nécessaire pour récupérer les données de Quran.com.
Les pistes audio sont chargées uniquement quand vous cliquez sur « Écouter »,
afin d'éviter 114 requêtes audio simultanées.
