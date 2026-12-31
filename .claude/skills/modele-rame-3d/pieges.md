# Pièges rencontrés et solutions

| Symptôme | Cause | Solution |
|---|---|---|
| Plancher ou parois invisibles dans le jeu, organes vus à travers | Blender montre les deux côtés d'une face, le jeu un seul ; « recalculer les normales » se trompe sur les surfaces ouvertes | `orienter()` sur planchers, plafonds, garnitures ; matière à deux faces pour ce qui se voit des deux côtés ; `verifier_faces.py` |
| Jour côté extérieur en courbe | soufflet rigide | `forme_courbe.py`, puis dans le jeu `morphTargetInfluences[0] = lacet / lacet_forme` |
| Le soufflet se redresse quand une porte s'ouvre | l'animation exportée contient une piste `weights` à 0 | `export_morph_animation=False` |
| La forme « Courbe » a disparu | un joint, une triangulation ou un modificateur est passé après | la créer en dernier ; appliquer les modificateurs avant |
| Faux trous dans un sens de courbe après import du `.glb` | Blender borne la forme importée à 0 | `slider_min = -1` (fait dans `commun.py`) |
| Triangles clairs dans les plis du soufflet | plafond de l'articulation plus large que le haut du soufflet | le rétrécir ; recouper sol et plafond pour qu'ils plient |
| Boîtes d'essieu à travers la jupe en courbe | bogie d'articulation aussi large que la caisse | resserrer ce qui dépasse des roues (environ 1,02 m de demi-largeur pour une caisse de 1,20 m) |
| Caisses qui se touchent | écart trop court pour l'angle | contact quand tan(lacet / 2) = demi-écart / demi-largeur ; comparer à `angles_voies.mjs` |
| L'angle ou l'écart diffère du calcul | le jeu place les caisses par leur milieu, pas par les bogies : l'écart varie de quelques centimètres | placer par les pivots, ou étirer aussi le soufflet |
| Seize petites animations, une seule jouée | export par objet | `export_animation_mode="SCENE"`, `export_anim_scene_split_object=False` |
| Portes de la voiture arrière du mauvais côté | miroir au lieu d'une rotation | rotation de 180° ; un miroir retourne aussi les faces et les textes |
| Couleurs délavées après extraction du jeu | couleurs sRGB lues comme linéaires | convertir avant l'export |
| Pièce éditée en Blender qui se déchire | sommets non soudés à l'import | souder par distance (0,2 mm) avant toute retouche |
| Noms en `.001` | objet recréé sans supprimer l'ancien | supprimer avant de recréer ; `infos_glb.py` les liste |
| Objet attendu absent en Standard ou Éco | il a été joint à un autre de même matière | chercher par matière ou par nœud, pas par nom de maillage |
| Image qui ne montre pas la correction | le script a échoué, l'ancien fichier est resté | lire le journal et la date du fichier avant de juger l'image |
| Grain sur les rendus | trop peu d'échantillons | débruiteur activé, 8 à 14 échantillons ; ce n'est pas la texture |
| Le jeu ralentit alors que les triangles sont bons | trop d'objets à dessiner | `regrouper()` ; surveiller surtout les portes |

## Reprendre des organes dessinés par le jeu
Un modèle rendu par une autre session peut être inchangé alors que le jeu, lui, dessine autre chose : comparer d'abord les fichiers (`infos_glb.py`, liste des objets), puis lire dans le code ce qui est **retiré** et **ajouté** au chargement.
1. Lancer une copie locale du jeu dans Chromium et atteindre la scène.
2. Parcourir la scène : pour chaque maillage, positions multipliées par `matrixWorld` (et par la matrice de chaque instance), index, UV, couleurs de sommets, matière, textures (`canvas.toDataURL`).
3. Passer dans le repère du modèle par une permutation d'axes sans miroir ; vérifier avec une porte connue.
4. Séparer en morceaux connexes, attribuer chacun à sa voiture ou à son soufflet selon sa position.
5. Garder les couleurs de sommets : elles portent l'usure et multiplient la couleur de base.
6. Nommer les pièces comme le filtre du jeu, pour qu'il les retire et ne les dessine pas en double. Le vérifier dans le jeu.

## Méthode
- Un contrôle ne vaut que s'il **échoue sur un fichier fautif** : garder un ancien modèle pour l'essayer.
- Contrôler les `.glb` livrés, pas seulement les `.blend`.
- Lancer les trois niveaux et les rendus en parallèle ; planches de 4 à 6 vues plutôt qu'une image à la fois.
- Lors de l'envoi à une autre session : lien figé sur le commit, ce qui change, ce qu'elle doit vérifier chez elle, et rappel que rien n'est publié sans accord.
- Une page compilée ne se retouche pas : la modification serait écrasée à la prochaine version. Passer par ses sources.
