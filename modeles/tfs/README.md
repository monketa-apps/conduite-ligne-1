# Rame TFS (modèles 3D)

Trois niveaux du même modèle. Le jeu de conduite ne les charge pas encore.

| Fichier | Triangles | Objets maillés | Textures |
|---|---|---|---|
| `tfs-eco.glb` | 24 950 | 375 | couleur, réduites |
| `tfs-standard.glb` | 58 210 | 393 | couleur, rugosité |
| `tfs-ultra.glb` | 156 114 | 546 | couleur, rugosité, relief |

glTF 2.0 sans compression (seule extension : `KHR_materials_emissive_strength`). 1 unité = 1 m, Y vers le haut, rail à y = 0. L'avant est à z = 0 et la rame s'étend vers +z (39,15 m). x va de -1,45 à 1,45 rétroviseurs et marchepieds compris.

## Hiérarchie

La racine `TFS` porte cinq nœuds, à placer un par un en courbe :

| Nœud | z d'origine | Préfixe des pièces |
|---|---|---|
| `Voiture_avant` | 6,96 | `Av_` |
| `Soufflet_1` (avec son bogie) | 14,44 | `S1_` |
| `Voiture_centrale` | 19,58 | `Ce_` |
| `Soufflet_2` (avec son bogie) | 24,71 | `S2_` |
| `Voiture_arriere` | 32,19 | `Ar_` |

- **Portes** : `Av_Porte_1..10`, `Ce_Porte_1..8`, `Ar_Porte_1..10`, un nœud par vantail, fermé au repos. Pas d'animation : à déplacer par le code. `Porte_1` et `Porte_6` des voitures d'extrémité sont à un seul vantail, les autres vont par deux.
- **Marchepieds** : `Av_` et `Ar_Marchepied_1..6`, `Ce_Marchepied_1..4`, pivot sur la charnière. L'animation `Scene` (de 1/24 s à 1 s) les fait passer de rabattus (en marche, demi-largeur 1,194 m) à dépliés (portes ouvertes, 1,384 m) : rotation de 90° autour de z, négative du côté +x, positive du côté -x.
- **Girouette** : maillages `Av_Girouette` et `Ar_Girouette`, matière `Girouette`. L'image affiche « 1 Jamet » : remplacer la texture pour changer la destination.
- **Dessous** : relevé dans l'Atelier Tramway (coffres, câbles, tuyaux, réservoirs, bogies, étiquettes), une pièce par voiture et par matière, nommée `<préfixe>_<matière>_Chassis`, matières `Dessous_*`. Ultra : complet, 73 728 triangles ; Standard : 18 000 ; Éco : environ 2 500, gros volumes seulement. L'usure est portée par les couleurs de sommets. Tout masquer : les noms finissant par `_Chassis`. La jupe est ouverte entre les bogies moteurs.
- **Sièges** : du milieu vers une cabine, carré de 4 à gauche et duo à droite, trois fois, séparés par les portes. Voiture centrale : un carré et un duo entre les deux portes, puis un siège seul de chaque côté en haut des marches. Le couloir est donc décalé vers les duos.
- **Faces** : planchers tournés vers le haut, parois vers le couloir, matières `Sol` et `Habillage_creme` visibles des deux côtés. `verifier.py` contrôle qu'aucune face vue du salon, de la cabine, du dehors ou de la fosse n'est à l'envers.
- **Vitres** : matières `Vitres` et `Nez_vitrage`, transparentes.

Non mesuré : fluidité dans un jeu, et passage en courbe serrée (l'écart entre voitures est étroit).
