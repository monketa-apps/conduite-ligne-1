---
name: modele-rame-3d
description: Use when creating, redoing, improving, checking or exporting a 3D model of a tram or other articulated rail vehicle (Blender, bpy, .blend, .glb, three.js), including its nose, livery, cab, passenger saloon, underside, bellows, or its Éco / Standard / Ultra versions. Also for symptoms such as floor invisible in game, faces seen from behind, gaps between cars in curves, bogie poking through the skirt, model too heavy. Déclencheurs : refaire une rame, modéliser une rame, version éco/standard/ultra, trous en courbe, plancher à l'envers.
---

# Modèle 3D d'une rame articulée

## Principe
Un **seul script** décrit la rame ; la finesse est un paramètre. On obtient trois modèles qui restent la même rame, et on corrige un défaut une fois pour les trois.
On copie les **photos**, plan compris, pas seulement leur ambiance. On contrôle **comme le jeu** (une seule face dessinée, rame pliée), parce que les rendus de Blender cachent ces défauts.

À lire avant de modéliser : [realisme.md](realisme.md), liste de tout ce qui rend une rame crédible, zone par zone.
À lire avant d'exporter ou en cas d'anomalie : [pieges.md](pieges.md).
Exemple complet dans le dépôt : `modeles/*/source/` (scripts) et `modeles/*/README.md`.

## Outils (`scripts/`)
Installer une fois, hors du dépôt : `python3 -m venv v && v/bin/pip install bpy shapely pillow numpy` et `npm i three@0.188`.

| Commande | Sert à |
|---|---|
| `node scripts/extraire_rame.mjs <type> <dossier> <node_modules>` | tirer la rame actuelle du jeu : `.glb` nommé + `rame.json` |
| `node scripts/angles_voies.mjs [type]` | angle réel de chaque articulation sur les voies du jeu |
| `scripts/formes.py` | bibliothèque : `panneau`, `tube`, `coude`, `tour`, `soufflet`, `cadre_bout`, `orienter`, `regrouper`, `exporter` ; lancée seule, elle fabrique une mini-rame d'exemple |
| `python scripts/forme_courbe.py <blend> <rame.json> <sortie>` | rendre le soufflet déformable |
| `python scripts/verifier_faces.py <glb> <rame.json>` | faces à l'envers vues du salon, de la cabine, du dehors, de la fosse |
| `python scripts/verifier_courbe.py <glb> <rame.json>` | jours, contacts entre caisses, pièces qui percent les flancs, rame pliée |
| `python scripts/rendus.py <blend> <rame.json> <png> [vues]` | planche d'images légendées |
| `node scripts/relever_scene.cjs <url> <sortie.json>` | copier des organes qu'un jeu dessine lui-même (voir pieges.md) |
| `python scripts/infos_glb.py <glb>...` | triangles, objets, oublis courants |

Les deux contrôles rendent le code 1 en cas de défaut. `rame.json` se copie d'un modèle existant ou sort de l'extraction ; y relever sur le modèle `demi_largeur`, `sol` (hauteurs par zone), `soufflet_y`, `lacet_max` et les noms de matières de `vitres`.

## Déroulé
1. **Partir de l'existant.** Extraire la rame du jeu : dimensions, noms, portes et pivots sont ceux que le jeu attend. Les garder.
2. **Demander les photos** : face à hauteur de pare-brise, profil de la cabine, trois-quarts, cabine intérieure, salon dans l'allée depuis le milieu, dessous. Prises de loin avec du zoom, sans contre-jour. Demander aussi la livrée voulue. Sans photo d'une zone, la faire plausible et le dire.
3. **Relever le plan avant de modéliser** : pour chaque voiture, d'un bout à l'autre, lister à gauche et à droite portes, sièges (combien, dans quel sens), cloisons, marches, soufflet. Faire valider cette liste si la photo ne montre pas tout. Une voiture arrière est l'avant tourné de 180°, pas un miroir : gauche et droite s'échangent.
4. **Modeler en Ultra** : nez, flancs et livrée, portes et marchepieds, toit, cabine, salon, dessous, articulations. Viser le réalisme avant les triangles.
5. **Comparer à la photo**, même angle, côte à côte, et lister chaque écart avant de corriger.
6. **Articulations** : `forme_courbe.py`, en dernier.
7. **Standard et Éco**, par le paramètre de finesse (tableau ci-dessous).
8. **Contrôles** sur les `.glb` réels des trois niveaux : `infos_glb`, `verifier_faces`, `verifier_courbe`, rendus, puis chargement dans le jeu avec la console ouverte.
9. **Livrer** : trois `.glb`, trois `.blend`, une planche, un README (axes, nœuds, animations, formule du soufflet, triangles) et les **sources dans le dépôt**. Une machine distante est effacée : ce qui n'est pas poussé est perdu.

## Les trois niveaux

| | Ultra | Standard | Éco |
|---|---|---|---|
| Pour | PC avec carte graphique | PC sans carte graphique | téléphone, économie de batterie |
| Triangles (ordre de grandeur) | 90 000 à 160 000 | 45 000 à 60 000 | moins de 25 000, limite testée par le jeu |
| Pièces fixes | séparées, faciles à retoucher | jointes par voiture et matière | idem |
| Arrondis (roue / tube / coin) | 24 / 8 / 5 côtés | 14 / 5 / 3 | 10 / 3 / 2 |
| Textures | couleur, rugosité, relief | couleur, rugosité | couleur, moitié de taille |
| Vis, boulons, étiquettes | en volume | dans la texture | absents ou dans la texture |
| Cordons, câbles | spirale, tous les brins | annelé, brins principaux | tube simple |
| Barres de siège | une par siège | une par siège | une pour deux |
| Dessous | complet | sans la petite visserie | gros volumes, une galette par roue |

- Ce qui ne change **jamais** d'un niveau à l'autre : silhouette, couleurs, livrée, plan des sièges, portes, marchepieds, noms des nœuds, soufflet déformable.
- Budget Éco : trier les morceaux par surface visible et prendre les plus grands jusqu'à la limite ; réduire (`Decimate`) les morceaux ronds, jamais les plaques texturées.
- Après chaque allègement, regarder de près : un cadre supprimé emporte parfois son bouton.
- Supprimer d'abord les faces enfouies (rien de visible à moins de 5 cm du côté de l'endroit).

## Fini quand
- [ ] chaque photo a son rendu au même angle, écarts listés puis corrigés
- [ ] plan des sièges relu voiture par voiture, à gauche et à droite
- [ ] `verifier_faces` et `verifier_courbe` au code 0 sur les **trois** `.glb`, et au code 1 sur un fichier fautif
- [ ] rendus regardés un par un : extérieur, cabine, salon, dessous, articulation pliée des deux côtés
- [ ] animations : portes et marchepieds aux deux extrêmes, aucune piste `weights`
- [ ] chargement dans le jeu aux trois qualités sans erreur console
- [ ] sources, README et `rame.json` poussés
- [ ] ce qui est estimé, simplifié ou non testé est dit à l'utilisateur
