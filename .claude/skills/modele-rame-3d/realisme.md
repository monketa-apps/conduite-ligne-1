# Ce qui rend une rame crédible, zone par zone

Les cotes sont des points de départ en mètres, à remplacer par celles des photos.

## Nez
- Peau d'un seul tenant, avec arrondis verticaux entre la face et les joues ; le profil recule en montant.
- Pare-brise et vitres d'angle : vraies vitres en retrait de 12 mm, dans un entourage noir arrondi qui **rejoint la vitre latérale**.
- Pare-chocs en plusieurs pans, bas de caisse à facettes, sans jour au bout du pare-chocs ni ancien châssis qui dépasse.
- Phares, clignotants et feux en relief : platine, cercle chromé, optique bombée. Avant : phares allumés. Arrière : feux rouges allumés, phares éteints.
- Essuie-glace complet (bras, axe, balai), trappe avec joint, numéro de parc, catadioptres, feux latéraux.
- Rétroviseurs sur bras coudé **aux deux bouts**, miroir visible des deux côtés.
- Girouette : panneau séparé à texture 0-1, pour que le jeu change la destination.

## Flancs et livrée
- Vitres, joints, bandes et couleurs issus du même découpage (`panneau`) : rien ne se chevauche, rien ne scintille.
- Bandes de couleur alignées avec le nez et continues **sur les portes** ; relever leur hauteur sous les vitres. Limite du gris au même niveau sur le nez et les flancs.
- Grande courbe décorative : départ, sommet et retombée relevés sur la photo, coupée net aux portes.
- Baguettes de vitres, ouïes, encadrements, bande basse en relief de 2 cm, vis tous les 50 cm.
- Une voiture basse a ses vitres basses. Creux de la jupe au droit des bogies.
- Toit galbé dans le prolongement du nez, coffres avec grilles, pantographe posé sur ses isolateurs.

## Matières
- Aucune couleur unie : patine neutre qui **multiplie** la couleur (saleté qui monte du bas, coulures verticales fines sous les vitres, vis).
- Bas de caisse : poussière claire de freins. Métal du dessous : noir gras, rouille, poussière. Sol : granité. Toit plus terne.
- Même densité de texture partout (`uv_monde`). Textures peintes par script : aucune photo de l'utilisateur dans les fichiers, surtout si le dépôt est public.

## Portes et marchepieds
- Un nœud par vantail, vitres arrondies propres à la porte, joint central, **panneau intérieur** (sinon la livrée se lit à l'envers dans le salon), poignées encastrées.
- Marchepied : relevé contre la caisse en marche, déplié portes ouvertes. Charnière en bas, dessus antidérapant, bord jaune. Vérifier que **tous** s'ouvrent vers l'extérieur, y compris sur la voiture retournée.
- La jupe descend sous le marchepied : pas de filet de jour sous la porte.

## Cabine
- Console en U à vraies courbes, rebord arrondi, joints fins entre ses parties, dessous fermé.
- Reprendre la **disposition** de la photo : compteur, radio, touches alignées et encadrées par couleur, arrêt d'urgence bombé séparé de son étiquette.
- Poignée de conduite moulée dans sa rainure avec son échelle de couleurs, commutateur, combiné galbé sur berceau, cordon qui pend.
- Pédale encastrée, siège rembourré sur pied, boîtiers des montants, caisson de girouette, vitre de la porte du salon.
- Doublure sombre : l'envers de la carrosserie ne se voit ni par les vitres ni depuis le siège.

## Salon
- Partir du **plan** relevé : de quel côté sont les places par deux et les places seules, face à face ou non, combien de fois le motif se répète entre deux portes. Le couloir est décalé vers le côté le moins large. Ne jamais remplir par des paires partout.
- Siège : dossier galbé (creux lombaire puis inclinaison), bord arrondi, tissu bordé, coque arrière, assise à bourrelet, socle, arceau au-dessus. Siège seul = une assise et une texture d'un seul coussin.
- Cloisons encadrées sur soubassement à picots, panneau là où la photo montre une cloison et non un dos de siège nu.
- Marches encastrées entre de hautes cloisons, nez clairs, contremarches à picots, rampes cintrées (`coude`).
- Plafond : grille centrale, corniches inclinées, plans de lignes, grandes mains courantes aux portes. Barres verticales du sol au plafond.
- Équipements : valideurs, alarmes près des portes, affiches, numéro intérieur, panneau de vidéosurveillance, porte de cabine.
- Garnitures découpées autour des vitres : pas de bande noire, rien qui dépasse au-dessus des bogies.

## Dessous
- Bogies : roues à boudin, essieux, réducteurs, moteur, châssis, ressorts, disques, patins magnétiques, boîtes d'essieu, carénages aux angles abattus.
- Entre les bogies : coffres à couvercle vissé et étiquette, grille de ventilation, réservoirs sanglés, faisceaux de câbles de couleurs, tuyaux, longerons, traverses ; tôles de fond là où le plancher est bas.
- Rien ne traverse le plancher : comparer chaque hauteur au sol **et aux marches** de la zone.
- Si le jeu ajoute ses propres organes, reprendre les siens (voir pieges.md) et nommer les pièces comme il les filtre.

## Articulations
- Soufflet plissé, plus long que l'écart d'au moins 5 cm de chaque côté, plateau tournant au sol, encadrement intérieur.
- Sol et plafond de l'articulation presque aussi larges que le soufflet, sans en dépasser : le plafond doit rester sous la partie rétrécie du haut.
- Cadre noir au bout de chaque caisse : sinon une tranche claire apparaît en courbe.
- Soufflet, sol et plafond déformables ensemble. Bogies d'articulation assez étroits pour tourner sous la jupe.
- Écart entre caisses proche du réel : un jeu trop grand se voit autant qu'un trou.
