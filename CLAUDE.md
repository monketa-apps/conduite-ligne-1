# Conduite de la ligne 1

Simulateur amateur du tramway de Nantes, en français (textes du jeu, commentaires, commits). Three.js r188, sans compilation ni dépendance à installer.

## Fichiers

- `index.html` : tout le jeu (environ 2 Mo : données, décor, rames, circulation, interface). Three.js vient de cdnjs par l'`importmap`. Le fichier contient de très longues lignes de données : chercher avec `grep -n … | cut -c1-300`, ne pas l'afficher en entier.
- `credits.html` : crédits et sources, à tenir à jour si une source ou une bibliothèque change.
- `android/conduite-ligne-1.apk` : application Android, construite en dehors de ce dépôt.

## Publication

- Pousser sur `main` met le jeu public en ligne (GitHub Pages) : seulement avec l'accord du propriétaire.
- Le jeu existe aussi sur Claude.ai, en version publique et en copie privée d'essai. Un changement va d'abord dans la copie privée, puis sur les deux versions publiques une fois validé.
- Les versions ne diffèrent que par le `<title>` (copie privée) et le lien vers `credits.html` (GitHub seulement). Garder tout le reste identique.

## Repères dans le code

- Axes en mètres : x vers l'est, z vers le sud, y vers le haut.
- `ROUTE` (chaussées, trottoirs, files de voitures) est en décimètres, lu par `lire` ; les voies de `MONDE` sont en centimètres, lues par `lireCm`. Les deux sont codés en écarts successifs : ne pas les confondre.
- `aller` est la voie de notre rame, `retour` celle de la rame d'en face. `E` est l'état de notre rame (`E.s` : abscisse de l'avant, `E.v` : vitesse en m/s), `Q` celui de la rame d'en face.
- Deux parcours, chacun dans les deux sens : Babinière–Jamet et Beaujoire–François Mitterrand. Lauriers et Romain Rolland sont sur le second.
- Largeurs de route : 3,5 m à sens unique, 7 m à double sens.
- Voie partagée tram et voitures (Lauriers, Romain Rolland) : `PARTAGES`, `dansPartage`, `partageDe`, `suivre`, `devantRame`. Les voitures n'y touchent jamais une rame. Ce code ne connaît que les voies de la branche François Mitterrand (`BR.tA`, `BR.hR`).
- `VMAX` : aucune rame conduite ne dépasse 70 km/h.
- Les objets répétés sont regroupés en `BatchedMesh` à la fin du chargement (`lotir`, `delotir`) : un objet ajouté ou retiré ensuite doit passer par ces fonctions.
- Le rendu est en WebGPU, avec repli automatique sur WebGL 2 : tout effet doit marcher avec les deux.

## Vérifier un changement

Il n'y a pas de tests dans le dépôt. Ouvrir la page servie en local dans Chromium avec Playwright, puis piloter le jeu par `window.__jeu` (`choisirTrajet`, `partir`, `pas(dt)`, `E`, `trafic`, `camera`). Contrôler au moins :

- aucune erreur dans la console, sur ordinateur et en format téléphone, avec les quatre types de rame ;
- le temps de chargement et le temps par image, comparés à la version précédente ;
- pour les routes et la circulation : aucune voiture hors de la chaussée, bloquée ou au contact d'une rame, dans les deux sens.
