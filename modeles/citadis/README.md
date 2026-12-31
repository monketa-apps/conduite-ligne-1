# Rame Citadis (modèles 3D)

Trois niveaux du même modèle. Le jeu charge celui du profil graphique choisi (`js/tram-citadis.js`).

| Fichier | Triangles | Textures | Pour |
|---|---|---|---|
| `citadis-eco.glb` | 30 762 | couleur, 512 px dans le jeu | téléphone, petit PC |
| `citadis-standard.glb` | 81 237 | couleur, rugosité, 1024 px dans le jeu | PC sans carte graphique |
| `citadis-ultra.glb` et `4k/` | 608 624 | couleur, rugosité, relief, 4096 px | PC avec carte graphique, rame conduite seulement |

glTF 2.0. 1 unité = 1 m, Y vers le haut, rail à y = 0. L'avant est à z = 0 et la rame s'étend vers +z (46,02 m).
Les images de l'Ultra sont dans `4k/` : garder ce dossier à côté du `.glb`. Dans les `.webp`, la rugosité est rangée dans la transparence (`source/separer.py`) ; un logiciel qui l'ignore affiche une rugosité moyenne.

## Hiérarchie

La racine `Citadis` porte `Caisson_1` à `Caisson_7` et `Soufflet_1` à `Soufflet_6`, à placer un par un en courbe. Préfixes : `Av_`, `C2_` à `C6_`, `Ar_`.

- **Courbe** : le soufflet, son sol et son plafond portent la forme (morph target) `Courbe`, de -1 à 1 pour 24° de lacet. Contrôlé sans jour jusqu'à 11° (`rame.json`).
- **Portes et marchepieds** : 32 vantaux `_Porte_n`, 16 marchepieds `_Marchepied_n` qui sortent de 12 cm. Pas d'animation : à déplacer par le code.
- **Cabine** : `Av_Manette` tourne autour de sa base, `Av_Essuie` porte l'essuie-glace.
- **Écrans du salon** : matière `Ecrans`. Le jeu redessine l'image à chaque arrêt avec la vraie suite du trajet.
- **Bandeau du nez** : matière `Bandeau_lumineux`, vert pour la ligne 1, bleu pour la ligne 3, jamais rouge. Pas de logo de marque.

Contrôlé avec `verifier_faces.py` et `verifier_courbe.py` sur les trois fichiers. Non mesuré : fluidité sur un vrai téléphone ou une vraie carte graphique.

## Refaire les fichiers

```bash
bash modeles/citadis/source/construire.sh <python avec bpy> <dossier de travail> 2
```

0 Éco, 1 Standard, 2 Ultra. `textures.py` peint les images par le calcul (aucune photo), `commandes.py` les commandes gravées, `rame.py` la rame. Il faut `pip install bpy shapely pillow numpy`.
