# conduite-ligne-1

Simulateur de conduite de la ligne 1 du tramway de Nantes (projet amateur, non officiel).

- [Jouer](https://monketa-apps.github.io/conduite-ligne-1/)
- [Crédits et sources](https://monketa-apps.github.io/conduite-ligne-1/credits.html)

## Avant de publier

`node test/jeu.mjs` vérifie un trajet complet, la reprise après une coupure et la vitesse sur un appareil lent. Il donne aussi le numéro de version (`?v=`) à mettre dans `index.html` quand `js/` a changé.

`node test/empreinte.mjs <dossier d'une version de référence>` vérifie que la ligne 1 est restée identique : mêmes objets, même conduite, mêmes images.

## Application Android

`bash android/construire.sh` la reconstruit avec la version actuelle du jeu. L'application `android/conduite-ligne-1.apk` du dépôt est encore la 1.6, avec l'ancien jeu.
