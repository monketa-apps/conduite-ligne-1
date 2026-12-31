# Modèles 3D des rames

Méthode et outils communs : `.claude/skills/modele-rame-3d/`. Chaque rame a son dossier : trois `.glb`, `rame.json`, `README.md`, `source/`.

| Rame | État | Voitures ou caissons | Longueur (m) | Articulations, z (m) | Lacet maximal sur les voies du jeu (°) | Écart entre caisses dans le jeu (m) |
|---|---|---|---|---|---|---|
| `tfs` | fait, dans le jeu sur la branche `claude/magical-ride-tiig5s` | 3 | 39,15 | 14,442 ; 24,708 | 15,8 (placée par ses pivots) | 0,48 |
| `citadis` | fait, dans le jeu (`js/tram-citadis.js`) | 7 | 46,02 | 7,699 ; 12,745 ; 19,270 ; 26,752 ; 33,278 ; 38,323 | 10,7 | 0,26, varie de 0,18 à 0,31 |
| `incentro` | à faire | 5 | 36,19 | 8,548 ; 15,899 ; 20,293 ; 27,644 | 13,1 | 0,39, varie de 0,31 à 0,44 |
| `caf` | à faire | 5 | 38,11 | 7,656 ; 16,704 ; 21,402 ; 30,450 | 13,4 | 0,70, varie de 0,60 à 0,74 |

Mesuré avec `angles_voies.mjs` et `extraire_rame.mjs` le 30 décembre 2026. Dans ces trois rames, les caissons sans bogie sont suspendus entre leurs voisins : leur soufflet doit aussi pouvoir s'étirer de quelques centimètres. Pour l'intégration, prendre exemple sur `js/tram-tfs.js` (lecture du `.glb`, niveaux, portes, soufflet) et sur `rame.pivots` dans `js/tram.js`.
