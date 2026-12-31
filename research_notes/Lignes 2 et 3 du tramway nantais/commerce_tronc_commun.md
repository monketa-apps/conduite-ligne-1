# Tronc commun des lignes 2 et 3 (Commerce – Pirmil) et terminus Gare de Pont-Rousseau

Conventions et fiabilité, valables pour toutes les sections :

- **[OSM]** : mesure faite sur les deux exports OpenStreetMap de l'utilisateur (lignes 2 et 3, base datée du 26/12/2026). Longueurs, écarts et caps sont calculés sur la géométrie ; précision du tracé de l'ordre du mètre, donc **ne pas lire les écarts de voies au décimètre**. Les liens mènent à l'objet OSM mesuré.
- **[Extrait]** : information lue seulement dans un résultat de moteur de recherche. Les pages n'ont **pas pu être ouvertes** (Wikipédia, metropole.nantes.fr et structurae.net bloqués par le réseau de la session ; les autres sites n'ont pas été essayés). À considérer comme probable, pas comme vérifié dans le texte complet. Aucune photo n'a été consultée.
- **PK** : distance en mètres le long de la voie direction sud, 0 = milieu du quai lignes 2/3 de Commerce. PK négatif = vers le nord.
- **D / G** : à droite / à gauche en roulant **vers le sud** (D = ouest puis nord-ouest après Pirmil ; G = est). La voie direction sud est à D, la voie direction nord à G (circulation à droite).
- « niv. » = étiquette OSM `building:levels`. Aucune hauteur en mètres n'est renseignée pour les bâtiments utiles.

## Vue d'ensemble : profil de voie prêt à modéliser

### Takeaway
Tout le tronc est à double voie, en surface, sur plateforme décrite comme « béton » (aucun tronçon engazonné n'est étiqueté sur le tronc). Le tracé est presque droit de Commerce à Mangin, puis sinueux de Mangin à Pont-Rousseau.

### Cited Findings
Stations (point d'arrêt, voie sud) — [relation OSM ligne 2](https://www.openstreetmap.org/relation/64032) :

| Station | PK | Interdistance | Longueur de quai | Quais |
|---|---|---|---|---|
| Commerce | 17 | – | 87 m | 2 latéraux |
| Hôtel Dieu | 353 | 336 m | 87 m | 2 latéraux |
| Aimé Delrue | 734 | 381 m | 58 m | 2 latéraux |
| Vincent Gâche | 1062 | 328 m | 63 m | 2 latéraux |
| Wattignies | 1376 | 315 m | 58 m | 2 latéraux |
| Mangin | 1645 | 269 m | 59 m | 2 latéraux |
| Pirmil | 2353 | 708 m | 65 m | 2 latéraux, larges (~6 m), partagés avec les bus |
| Gare de Pont-Rousseau (L2) | ~3023 | 670 m | 43 m | central A/B + latéral C |

Le tronc mesure donc environ 2,35 km de Commerce à Pirmil, et 2,8 km jusqu'à la séparation des lignes à Pont-Rousseau (PK 2842) — [OSM](https://www.openstreetmap.org/relation/64032).

Vitesses limites étiquetées, **voie sud uniquement** (la voie nord n'est presque pas renseignée) — [OSM](https://www.openstreetmap.org/relation/64032) :

| PK | km/h | Lieu |
|---|---|---|
| −250 à −174 | 25 | descente vers l'aiguille de la rue de Feltre |
| −66 à 83 | 15 | station Commerce et arrivée sur la croisée ligne 1 |
| 885 à 966 | 40 | pont Audibert, partie sud |
| 966 à 1104 | 20 | fin du pont et station Vincent Gâche |
| 1104 à 1690 | 50 | Vincent Gâche – Mangin |
| 1690 à 1808 | 25 | S de la place Mangin |
| 1808 à 2160 | 50 | pont de Pirmil |
| 2160 à 2568 | 25 | courbes et station Pirmil, pont sur la Sèvre |
| 2568 à 2648 | 10 | sortie du pont sur la Sèvre |
| 2648 à 2828 | 40 | avenue de la Libération |
| 2828 à 2933 | 15 | séparation L2/L3 |
| 2933 à la fin | 10 | avant-gare et voies A/B/C |

Entre 83 et 885 : pas de valeur étiquetée. La voie ligne 1 porte aussi 15 km/h en sortie de croisée vers l'ouest — [way 332468597](https://www.openstreetmap.org/way/332468597).

Courbes principales (rayon lissé sur 30 m, ordre de grandeur) — calcul sur [relation 64032](https://www.openstreetmap.org/relation/64032) :

| PK | Sens | Angle | Rayon |
|---|---|---|---|
| −70 à −50 | gauche | 13° | ~85 m |
| 765 à 780 | droite | 9° | ~95 m (entrée du pont Audibert) |
| 1710 à 1740 | gauche | 20° | ~80 m (place Mangin) |
| 1760 à 1790 | droite | 19° | ~80 m (place Mangin) |
| 2190 à 2235 | droite | 38° | ~60 m (Pirmil) |
| 2265 à 2315 | droite | 41° | ~65 m (Pirmil) |
| 2415 à 2470 | gauche | 30° | ~85 m (entrée pont Sèvre) |
| 2565 à 2595 | droite | 18° | ~85 m (sortie pont Sèvre) |
| 2860 à 2905 | droite | 62° | ~35 m (branche L2 vers la gare) |

Appareils de voie sur le tronc — [OSM](https://www.openstreetmap.org/relation/64032) :
- PK −98 à −78 : communication entre les deux voies, juste au nord de la station Commerce ([way 158055920](https://www.openstreetmap.org/way/158055920)).
- PK 60 à 112 : trois raccordements avec la ligne 1 (section Commerce).
- PK 135 à 166 : seconde communication, au sud de la croisée ([way 466196861](https://www.openstreetmap.org/way/466196861)).
- PK ~463 à 656 : **troisième voie centrale (tiroir) de 193 m entre les deux voies principales**, boulevard Jean-Monnet, le long du CHU. Raccordée aux deux voies par des liaisons aux PK 479–501, 549–569 et 606–627. Les voies principales s'écartent à ~6,7 m d'axe à axe pour lui faire place ([way 158055878](https://www.openstreetmap.org/way/158055878)).
- PK 1314 à 1336 : communication avant Wattignies ([way 158055916](https://www.openstreetmap.org/way/158055916)).
- PK 2242 à 2259 : liaison entre les deux voies dans la courbe de Pirmil, étiquetée « spur », 17 m ([way 158055913](https://www.openstreetmap.org/way/158055913)).

Signaux ferroviaires cartographiés, sens sud : PK 61 (juste avant la croisée ligne 1), 679, 767, 985, 1112, 1196, 1719, 2102, 2652, 2828, 2875. Un miroir de conduite est placé au PK 51, en bout de quai D à Commerce ([node 8530043670](https://www.openstreetmap.org/node/8530043670)) — [OSM](https://www.openstreetmap.org/relation/64032).

Carrefours routiers traversés à niveau (PK de l'axe) — [OSM](https://www.openstreetmap.org/relation/64032) :
- −189 rue de Feltre ; −59 rue d'Orléans (piétonne)
- 250–258 boulevard Jean-Philippot
- 688 rue Marmontel
- 776–784 place Aimé-Delrue
- 997–1006 accès au sud du pont Audibert
- 1124–1134 boulevard Vincent-Gâche
- 1214–1226 voie sans nom
- 1727–1745 place Mangin
- 2115–2140 côte Saint-Sébastien (place Pirmil)
- 2305 et 2405 accès bus de part et d'autre de la station Pirmil
- 2664 et 2856–2880 avenue de la Libération (Rezé)

### Inferences
- Écart courant des deux voies : ~3 à 3,7 m d'axe à axe (mesuré à plusieurs coupes OSM).
- Les quais dessinés à 58–65 m laissent supposer des arrêts pour une seule rame ; les 87 m de Commerce et Hôtel Dieu permettent deux rames d'environ 40 m à la file. Usage réel en exploitation non confirmé.
- Les vitesses étiquetées peuvent servir de référence au gameplay, mais pas de règlement officiel : OSM est contributif.

### Gaps
- Pentes, profil en long, altitude des ponts et dévers : absents des exports.
- Forme des poteaux de caténaire (axiaux ou latéraux) : non trouvée. Hauteur exacte des quais : non trouvée.

## Commerce : croisement avec la ligne 1, quais, abords et séparation au nord

### Takeaway
Les lignes 2/3 coupent la ligne 1 à niveau et à angle droit au PK 82–85, environ 40 m au sud des quais 2/3. Trois raccordements courbes existent (pas de quatrième au nord-ouest). Les quais de la ligne 1 sont à l'ouest de la croisée, perpendiculaires à ceux des lignes 2/3. Les lignes 2 et 3 se séparent 130 m au nord des quais, au niveau de la rue de Feltre.

### Cited Findings
**Croisée ligne 1** [OSM]
- Quatre traversées de rails (2 voies × 2 voies) autour de 47.21387, −1.55529 — [node 296873544](https://www.openstreetmap.org/node/296873544), [node 1703003677](https://www.openstreetmap.org/node/1703003677). Cap du tronc ~150°, cap de la ligne 1 ~62°/242° : croisement à ~88°.
- Sol étiqueté « asphalte » dans la croisée ; pavés (`paving_stones`) sur la ligne 1 côté ouest — [way 156559354](https://www.openstreetmap.org/way/156559354), [way 318023906](https://www.openstreetmap.org/way/318023906).
- Passage piéton à feux au PK 96 côté D, et une traversée des deux voies au PK 119 — [OSM](https://www.openstreetmap.org/relation/64032).

Raccordements (à voie unique, tous des virages à droite dans le sens normal) :

| Position | Mouvement | Longueur | Rayon moyen |
|---|---|---|---|
| Nord-est, [way 156560719](https://www.openstreetmap.org/way/156560719) | L1 venant de l'est → L2/3 vers le nord | 37 m | ~36 m |
| Sud-ouest, [way 509494116](https://www.openstreetmap.org/way/509494116) | L1 venant de l'ouest → L2/3 vers le sud | 30 m | ~28 m |
| Sud-est, [way 51194255](https://www.openstreetmap.org/way/51194255) | L2/3 venant du sud → L1 vers l'est | 39 m | ~31 m |
| Nord-ouest | **aucun raccordement** | – | – |

**Quais lignes 2/3** [OSM]
- Deux quais latéraux de 87 m, PK −43 à 44 — [way 158055960](https://www.openstreetmap.org/way/158055960) (G, direction nord), [way 158056021](https://www.openstreetmap.org/way/158056021) (D, direction sud).
- **Quatre abris par quai**, chacun ~5 × 2 m. Quai D : centrés vers PK −22, −7, 8, 25. Quai G : vers PK −23, −7, 7, 24 — ex. [way 509608516](https://www.openstreetmap.org/way/509608516), [way 509608519](https://www.openstreetmap.org/way/509608519).
- À l'est du quai G : deux quais de bus parallèles de ~33 m à 10 m et 20 m de l'axe, le second avec deux abris 5 × 2 m — [way 509605891](https://www.openstreetmap.org/way/509605891), [way 509605890](https://www.openstreetmap.org/way/509605890).
- Façades à l'ouest à seulement ~12 m de l'axe (4 à 6 niv.) ; façades à l'est à ~31–37 m (4–5 niv., beige, toit à croupes) — [OSM](https://www.openstreetmap.org/relation/64032).

**Quais ligne 1** [OSM]
- À l'ouest de la croisée, perpendiculaires au tronc. Le quai sud va d'environ 40 m à 132 m de l'axe du tronc, soit ~92 m — [way 583065266](https://www.openstreetmap.org/way/583065266).
- Abris des deux côtés des voies, donc quais latéraux : 4 au sud (7×4, 9×3, 12×2,8, 12×2,7 m) et 3 au nord (7×4, 12×2,7, 12×2,8 m), plus un abri 7×4 m à chaque extrémité ouest, à ~114 m — ex. [way 1204966939](https://www.openstreetmap.org/way/1204966939), [way 1204966957](https://www.openstreetmap.org/way/1204966957).

**Histoire et travaux** [Extrait]
- Station ligne 1 de 1985 ; station lignes 2/3 créée en 1992, rénovée en 2016 (date 2016 tirée d'un seul extrait, non recoupée) — [historique du nœud OSM Commerce](https://www.openstreetmap.org/node/303172118/history).
- Été 2021 (20 juin – 29 août) : nouvelle station ligne 1 à la place de l'ancienne, quais allongés pour deux rames simultanées ; 14,9 M€ TTC pour le secteur Commerce — [dossier Semitan 2021](https://semitan.tan.fr/les-travaux-de-lete-2021).
- Projet Feydeau-Commerce achevé en 2023 après quatre ans : allées Brancas et Duguay-Trouin transformées en « quais-jardins » de part et d'autre de la ligne 1, une soixantaine de grands arbres — [vidéo Nantes Métropole](https://metropole.nantes.fr/actualites/2023/logement-urbanisme/feydeau-commerce-quai-jardin).
- Huit fontaines : 5 bassins place du Commerce, 3 côté Feydeau, rails du tramway au milieu — [Nantes Métropole](https://metropole.nantes.fr/actualites/huit-fontaines-touche-finale-de-la-transformation-feydeau-commerce).
- Les nouvelles aubettes prévues pour les lignes 6 et 7 « ressemblent à celles déjà installées à Duchesse-Anne et Commerce » et remplacent des aubettes en verre et métal — [Nantes Métropole, juillet 2026](https://metropole.nantes.fr/actualites/les-nouvelles-aubettes-du-tramway-nantais-se-devoilent).
- Été 2026 (14 juin – 30 août) : ligne 1 coupée entre Commerce et François-Mitterrand pour rénover 1,2 km de voie — [Semitan 2026](https://www.semitan.fr/fr/a-propos/les-travaux-de-lete-2026).

**Séparation des lignes 2 et 3** [OSM]
- Aiguilles au PK −174/−175 (47.21597, −1.55666), contre la rue de Feltre et la place Fernand-Soil — [node 289577181](https://www.openstreetmap.org/node/289577181), [node 1703003846](https://www.openstreetmap.org/node/1703003846).
- La **ligne 2 continue tout droit** vers le nord ; la **ligne 3 part en courbe vers l'ouest**. La voie ligne 3 direction sud rejoint directement la voie sud ; la voie ligne 3 direction nord **coupe la voie sud de la ligne 2** au PK −189 — [node 3133171763](https://www.openstreetmap.org/node/3133171763), [way 918466431](https://www.openstreetmap.org/way/918466431), [way 143112200](https://www.openstreetmap.org/way/143112200).
- Signal cartographié sur la voie ligne 3 nord juste après la bifurcation — [node 8530043661](https://www.openstreetmap.org/node/8530043661).
- Repère : la basilique Saint-Nicolas (83 × 33 m) est à ~70 m à l'ouest, PK −169 — [way 308785798](https://www.openstreetmap.org/way/308785798).

### Inferences
- Le tronc commun débute donc rue de Feltre et non aux quais de Commerce : ~130 m de voie commune au nord de la station.
- Les raccordements ne servent à aucun itinéraire voyageurs des relations OSM lignes 2 et 3 : voies de service (dépôt, déviations). Un tramway en service traverse tout droit.
- L'arrivée sur la croisée est lente (15 km/h), précédée d'un signal au PK 61 : prévoir un arrêt possible entre le bout de quai (PK 44) et la croisée (PK 82). Une rame de ~40 m peut y tenir à peine.
- « Aubettes comme à Commerce » vise vraisemblablement les quais ligne 1 de 2021, pas ceux des lignes 2/3.

### Gaps
- **Priorité à la croisée** : aucune source. Ni règle L1/L2-3, ni type de signal, ni commande des aiguilles. Un choix de gameplay (premier arrivé ou signal commandé) sera une invention à assumer comme telle.
- Aucun « bâtiment de station » trouvé ; seuls des abris sont cartographiés.
- Aspect précis des abris, revêtement des quais, mobilier : non trouvés. Le square Fleuriot-de-Langle est cartographié en pavés (`sett`) sans autre détail ([way 528722229](https://www.openstreetmap.org/way/528722229)).
- Le quai nord de la ligne 1 n'est pas dans les exports ; il est déduit des abris.

## Aspect des stations du tronc et abords

### Takeaway
Toutes les stations de Hôtel Dieu à Mangin suivent le même modèle : deux quais latéraux face à face avec **un seul abri allongé de 10 × 1,6 m par quai**. L'environnement passe du campus hospitalier (boulevard Jean-Monnet) à un large boulevard bordé d'immeubles récents et de 9–11 niveaux sur l'île de Nantes.

### Cited Findings
Toutes les dimensions ci-dessous viennent des objets OSM cités.

**Hôtel Dieu (PK 353)**
- Quais 87 m : [way 158055956](https://www.openstreetmap.org/way/158055956), [way 158056017](https://www.openstreetmap.org/way/158056017). Un abri 10 × 1,6 m par quai ([way 520769029](https://www.openstreetmap.org/way/520769029), [way 520769030](https://www.openstreetmap.org/way/520769030)).
- D : faculté de chirurgie dentaire, 78 × 33 m, 1993, AIA, à 14 m de l'axe ([way 47978351](https://www.openstreetmap.org/way/47978351)) ; en retrait à ~99 m, faculté de médecine et pharmacie, 131 × 48 m ([way 47978345](https://www.openstreetmap.org/way/47978345)).
- G : skatepark Ricordeau, 35 × 16 m, à 11 m, PK 289 ([way 105536284](https://www.openstreetmap.org/way/105536284)) ; restaurant universitaire Le Ricordeau, 44 × 33 m, à 21 m, PK 395 ([way 85437929](https://www.openstreetmap.org/way/85437929)).

**Entre Hôtel Dieu et Aimé Delrue** (boulevard Jean-Monnet, 1 voie sens unique + bande cyclable, côté D, 30 km/h — [way 332223402](https://www.openstreetmap.org/way/332223402))
- D : plateau technique du CHU 77 × 77 m, à 57 m ([way 247462066](https://www.openstreetmap.org/way/247462066)) ; Maison du don 61 × 35 m, à 11 m ([way 47982447](https://www.openstreetmap.org/way/47982447)) ; hôpital femme-enfant-adolescent 222 × 79 m, 5 niv., à 14 m ([way 47982446](https://www.openstreetmap.org/way/47982446)).
- G : immeubles anciens de 3–4 niv. de la chaussée de la Madeleine, qui se rapprochent de 58 à 24 m — [OSM](https://www.openstreetmap.org/way/26731282).

**Aimé Delrue (PK 734)**
- Quais 58 m ([way 520769005](https://www.openstreetmap.org/way/520769005), [way 520769004](https://www.openstreetmap.org/way/520769004)), un abri 10 × 1,6 m par quai.
- D : hôpital femme-enfant-adolescent. G : bureaux de 5 à 7 niv. à toit plat, à 18–28 m — [OSM](https://www.openstreetmap.org/way/520769005).

**Vincent Gâche (PK 1062)**
- Quais 63 m, écrans d'information voyageurs ([way 521384862](https://www.openstreetmap.org/way/521384862), [way 158056028](https://www.openstreetmap.org/way/158056028)), un abri 10 × 1,6 m par quai.
- D : Résidence des Facultés 2, 83 × 39 m, 6 niv., toit plat, à 17 m ([way 74720355](https://www.openstreetmap.org/way/74720355)).
- G : Novotel, 36 × 35 m, 5 niv., à 37 m ([way 74720513](https://www.openstreetmap.org/way/74720513)) ; skatepark près du pont, PK 984–991, à 33–46 m ([way 742805951](https://www.openstreetmap.org/way/742805951)) — niveau relatif non précisé par OSM.
- Au sud, G : ensemble commercial 121 × 78 m, 6 niv., 1998, PK 1139 ; puis îlot Le Nant'île, 9–10 niv., à 18–25 m ([way 355193958](https://www.openstreetmap.org/way/355193958)) ; Neo Verde, 75 × 24 m, 10 niv., 2021, à 27 m ([way 740151700](https://www.openstreetmap.org/way/740151700)) ; résidences Erdre et Maine, 10 niv. ([way 740151710](https://www.openstreetmap.org/way/740151710)).

**Boulevard des Martyrs-Nantais-de-la-Résistance (PK 1104–1690)** : tram au centre, piste cyclable à ~6 m de l'axe de la voie sud, chaussées de part et d'autre, 2 à 3 files par sens vers le PK 1200 — [way 42626537](https://www.openstreetmap.org/way/42626537), [way 130348292](https://www.openstreetmap.org/way/130348292).

**Wattignies (PK 1376)**
- Quais 58 m ([way 521384844](https://www.openstreetmap.org/way/521384844), [way 521384846](https://www.openstreetmap.org/way/521384846)), un abri 10 × 1,6 m par quai.
- G : Établissements Guillouard, halle industrielle 118 × 101 m, 1 niv., à 16 m ([way 74719837](https://www.openstreetmap.org/way/74719837)) ; Le Wattignies, salle 43 × 11 m, 2 niv. ([way 74720225](https://www.openstreetmap.org/way/74720225)). D : maisons basses de 1–2 niv.
- PK 1570, D : square Vertais, 158 × 127 m ([way 51144728](https://www.openstreetmap.org/way/51144728)).

**Mangin (PK 1645)** : voir la section dédiée.

### Inferences
- Un modèle d'abri unique (10 × 1,6 m, une instance par quai) couvre dix quais, de Hôtel Dieu à Mangin.
- Les pistes cyclables contre la plateforme rendent le boulevard propice aux traversées de cyclistes dans le jeu.

### Gaps
- Matériaux, couleurs et forme des abris Hôtel Dieu – Mangin : non trouvés. Aucune rénovation propre à ces stations trouvée, hors Mangin.
- Les textes publics ne décrivent pas ces stations ; une vue de rue reste nécessaire pour les textures.

## Ponts empruntés par le tramway

### Takeaway
Trois franchissements : pont Audibert (Loire, bras de la Madeleine, ~169 m), pont de Pirmil (Loire, bras de Pirmil, ~247 m) et le pont sur la Sèvre (~88 m). Sur Audibert le tram partage un pont-poutre avec la chaussée sud ; à Pirmil il a son propre pont étroit en béton, côté amont.

### Cited Findings
**Pont Général-Audibert (PK 816–985, ouvrages d'approche dès PK 786)**
- Deux ouvrages parallèles : un pont en arc (1923, reconstruit en 1945) et un pont-poutre qui porte le tramway [Extrait] — [Wikipédia](https://fr.wikipedia.org/wiki/Pont_G%C3%A9n%C3%A9ral-Audibert).
- Pont tramway : béton précontraint, hauteur variable, 3 travées continues construites par encorbellement, 1989, piles et culées en béton armé [Extrait] — [Structurae](https://structurae.net/fr/ouvrages/pont-general-audibert-1989). Tablier en poutres-caissons, inauguré le 6 mars 1989 [Extrait] — [Patrimonia](https://patrimonia.nantes.fr/fiches-encyclopediques/pont-du-general-audibert/).
- Longueur 165 m, signalée comme non sourcée [Extrait] — [Wikipédia](https://fr.wikipedia.org/wiki/Pont_G%C3%A9n%C3%A9ral-Audibert) ; mesure OSM 168 m — [way 158055116](https://www.openstreetmap.org/way/158055116).
- Un agrégateur parle de « pont à haubans » : contredit par Structurae et Patrimonia, à écarter — [Around Us](https://aroundus.com/p/7414676-pont-du-general-audibert).

Coupe d'ouest en est, distances à l'axe de la voie sud [OSM] :

| Élément | Position | Source |
|---|---|---|
| Trottoir ouest | D ~10 m | [way 1161085024](https://www.openstreetmap.org/way/1161085024) |
| Chaussée vers le sud, 2 files + bande cyclable, 50 km/h | D ~5–6 m | [way 25778038](https://www.openstreetmap.org/way/25778038) |
| Voie tram sud | 0 | [way 285609258](https://www.openstreetmap.org/way/285609258) |
| Voie tram nord | G ~3–4 m | [way 158055116](https://www.openstreetmap.org/way/158055116) |
| Piste cyclable, 4 m | G ~17 m | [way 285609261](https://www.openstreetmap.org/way/285609261) |
| Chaussée vers le nord, 2 files | G ~23 m | [way 312779490](https://www.openstreetmap.org/way/312779490) |
| Trottoir est | G ~28 m | [way 1495311890](https://www.openstreetmap.org/way/1495311890) |

**Pont de Pirmil (PK 1848–2095)**
- Le pont routier (1947) a été doublé par un « pont de béton étroit » à la fin des années 1980 pour la ligne 2 [Extrait] — [Patrimonia](https://patrimonia.nantes.fr/fiches-encyclopediques/pont-de-pirmil-4-4/), [PSS](https://www.pss-archi.eu/immeubles/FR-44109-67444.html).
- Longueurs divergentes : 300 m × 17,50 m pour le pont routier selon [PSS](https://www.pss-archi.eu/immeubles/FR-44109-67444.html) [Extrait] ; 247 m pour l'ouvrage tram ([way 332223417](https://www.openstreetmap.org/way/332223417)) et 222 m pour la chaussée ([way 24698601](https://www.openstreetmap.org/way/24698601)) selon OSM. **Pour la 3D, suivre OSM**, qui cale sur les berges de l'export.

Coupe d'ouest en est [OSM] :

| Élément | Position |
|---|---|
| Trottoir ouest | D ~27 m ([way 1161100268](https://www.openstreetmap.org/way/1161100268)) |
| Chaussée 4 files, double sens, 30 km/h | axe à D ~18 m ([way 24698601](https://www.openstreetmap.org/way/24698601)) |
| Trottoir est de la chaussée | D ~10 m ([way 1168575356](https://www.openstreetmap.org/way/1168575356)) |
| Voies tram sud / nord | 0 / G ~3 m |
| Piste cyclable double sens | G ~6 m ([way 332223398](https://www.openstreetmap.org/way/332223398)) |

**Pont sur la Sèvre nantaise (PK 2480–2568)** [OSM]
- Trottoir à G ~5 m ([way 1201768565](https://www.openstreetmap.org/way/1201768565)), voies tram à G ~3 et 0 ([way 29013967](https://www.openstreetmap.org/way/29013967)), piste cyclable 1,5 m à D ~6 m ([way 30807692](https://www.openstreetmap.org/way/30807692)), chaussée 2 files vers le nord à D ~10 m, « pont de Pont-Rousseau » ([way 148921264](https://www.openstreetmap.org/way/148921264)).
- La chaussée vers le sud est sur un ouvrage distinct, « pont des Bataillons FFI », 34 à 44 m plus à l'ouest ([way 28115438](https://www.openstreetmap.org/way/28115438)).

**Près d'Aimé Delrue** : pas de pont séparé. Les 4 + 25 m d'ouvrage au PK 786–816 sont l'approche nord du pont Audibert, au-dessus des quais — [way 1512276043](https://www.openstreetmap.org/way/1512276043), [way 141671232](https://www.openstreetmap.org/way/141671232).

### Inferences
- Audibert : l'arc ancien porterait la chaussée est (vers le nord) et le pont-poutre de 1989 le tram plus la chaussée ouest. Déduit du vide de ~10 m entre la voie nord et la piste cyclable, et des deux descriptions ; pas confirmé par une source explicite.
- À Pirmil, le tram est en amont (est) de la route : déduit de la géométrie et du sens de la Loire.
- Une rambarde devrait séparer le tram de la piste cyclable est à Pirmil (~2,5 m entre axe de voie et axe de piste) : hypothèse, à contrôler sur photo.

### Gaps
- Portées des travées, largeur des tabliers, garde-corps, couleurs : non trouvés pour les trois ponts.
- Structure et piles du pont tram de Pirmil et du pont de la Sèvre : non trouvées.
- Un message de forum évoque une rénovation des ponts Pirmil et Audibert à l'été 2028 ([PSS](https://www.pss-archi.eu/forum/viewtopic.php?pid=930052)) : non confirmé.

## Repères : CHU, faculté, île de Nantes, Mangin, Pirmil

### Takeaway
Fin 2026 le CHU Hôtel-Dieu est **toujours en service et en place** ; l'ouverture du nouvel hôpital est repoussée à l'été 2028. La place Mangin a perdu ses quatre ronds-points au profit d'un carrefour en croix à feux, mais ses abords restent en chantier.

### Cited Findings
**Hôtel-Dieu** [Extrait]
- Bâtiment en croix de Michel Roux-Spitz (chantier commencé en 1951, livré en 1964) : ossature métallique, façades parées de béton, 42 m de haut, 76 000 m² — [Monumentum](https://monumentum.fr/architecture-contemporaine-remarquable/acr0001216/nantes-centre-hospitalier-universitaire) ; 42 m, R+12 — [PSS](https://www.pss-archi.eu/immeubles/FR-44109-1288.html).
- Faculté de médecine : ossature poteau-poutre en béton, 30 m, R+8 selon PSS (à vérifier) — [PSS forum](https://www.pss-archi.eu/forum/viewtopic.php?id=32167).
- Ouverture du nouveau CHU reportée à l'été 2028 au plus tôt — [Journal des Entreprises](https://www.lejournaldesentreprises.com/article/le-nouveau-chu-de-nantes-ouvrira-lete-2028-2142526) ; livraison en 2028 sur la page mise à jour en mai 2026 — [Nantes Métropole](https://metropole.nantes.fr/ma-ville-ma-metropole/les-grands-projets/un-nouvel-hopital-innovant-pour-demain). Les pages de 2025 annonçant 2027 sont périmées.
- Libération du site ensuite : hôpital, puis Établissement français du sang (2029), puis facultés de médecine et d'odontologie (vers 2031) — [Nantes Métropole](https://metropole.nantes.fr/ma-ville-ma-metropole/les-grands-projets/hotel-dieu-vers-un-quartier-laboratoire-des-transitions-ecologiques-et-sociales).

**Tripode** [Extrait] : tour de 1972, R+17, 70 m, détruite par implosion le 27 février 2005. **Ne pas la modéliser** — [PSS](https://www.pss-archi.eu/immeubles/FR-44109-164.html).

**Place Mangin**
- Quatre ronds-points remplacés par un seul carrefour en croix à feux ; circulation routière rouverte le 2 novembre 2026 [Extrait] — [Île de Nantes](https://www.iledenantes.com/la-circulation-a-rouvert-sur-la-place-mangin/), [Nantes Métropole, 13/11/2026](https://metropole.nantes.fr/actualites/place-mangin-la-circulation-a-repris-et-les-amenagements-se-poursuivent).
- 54 arbres à planter entre fin décembre 2026 et mars 2027 ; espaces verts jusqu'à mi-2028 [Extrait] — [Île de Nantes](https://www.iledenantes.com/comment-avancent-les-travaux-de-la-ligne-8-sur-lile-de-nantes/). 31 places de stationnement supprimées au nord [Extrait] — [Économie Matin](https://www.economiematin.fr/nantes-place-mangin-stationnement-parvis-ligne-8).
- Quais de Mangin **au nord du carrefour** : 59 m, un abri 10 × 1,6 m chacun ([way 521384837](https://www.openstreetmap.org/way/521384837), [way 158056019](https://www.openstreetmap.org/way/158056019)) [OSM].
- Juste au sud, le tram coupe le futur busway au PK 1727–1729 ([way étiquetée « busway », boulevard Victor-Hugo](https://www.openstreetmap.org/relation/64032)), puis le boulevard et la place jusqu'au PK 1745, dans un S gauche puis droite de ~20° [OSM].
- Deux zones encore étiquetées « chantier » de part et d'autre des voies au PK 1687 (66 × 16 m à D, 67 × 18 m à G), une troisième au PK 1789 G (72 × 23 m) ; boulevard Georges-Mandel et une piste cyclable en construction [OSM] — [relation 64032](https://www.openstreetmap.org/relation/64032).
- Immeubles : **huit plots de 11 niv., 1951**, quatre de chaque côté du tram, ~18–20 × 11–18 m, disposés en quinconce depuis 14–18 m jusqu'à 60–64 m de l'axe, PK 1661–1690 [OSM] — [relation 64032](https://www.openstreetmap.org/relation/64032).

**Pirmil (PK 2353)** [OSM]
- Deux quais latéraux ~75 × 6 m, un côté tram, l'autre côté bus ([way 158056054](https://www.openstreetmap.org/way/158056054), [way 158056009](https://www.openstreetmap.org/way/158056009)). Arrêts de bus de ~20 m accolés ([way 521384816](https://www.openstreetmap.org/way/521384816), [way 521384819](https://www.openstreetmap.org/way/521384819)).
- **Grande toiture métallique sans murs**, emprise 67 × 25 m, PK 2320–2387, à cheval sur les voies (de D 11 à G 14) ; contour découpé ([way 74541756](https://www.openstreetmap.org/way/74541756)). Seconde toiture métallique 55 × 27 m au PK ~2240, G 21–76 ([way 74542596](https://www.openstreetmap.org/way/74542596)). Tracés issus du cadastre 2010.
- Petit bâtiment d'exploitation 20 × 9 m, 1 niv., toit plat, D 21 ([way 74539750](https://www.openstreetmap.org/way/74539750)).
- Abords : Les jardins de Pirmil, 6 niv., G 50 ([way 74538360](https://www.openstreetmap.org/way/74538360)) ; commerce 56 × 47 m, 1 niv., G 36 ([way 74541597](https://www.openstreetmap.org/way/74541597)) ; L'Embarcadère, 5 niv. ([way 336966228](https://www.openstreetmap.org/way/336966228)) ; Jardin Confluent, ~238 × 229 m, à D 56 vers la Loire et la Sèvre ([way 155868494](https://www.openstreetmap.org/way/155868494)).
- Parking-relais de surface, 216 places, rue Esnoul-des-Châtelets [Extrait, annuaire tiers] — [lesvoitures.fr](https://lesvoitures.fr/adresse/parking-relais-nantes-pirmil/).

### Inferences
- Pour l'état de décembre 2026, représenter Mangin avec le nouveau carrefour, des clôtures ou emprises de chantier sur les côtés et peu de jeunes arbres. Le busway existe comme emprise, sans bus ligne 8 en circulation.
- Depuis le tram, la vue la plus reconnaissable du CHU est côté D entre PK 300 et 760 ; le bâtiment en croix lui-même est en retrait derrière les facultés et le plateau technique (sa distance exacte n'a pas été isolée dans l'export).

### Gaps
- Hauteur et piliers des toitures de Pirmil ; continuité réelle au-dessus des voies : à contrôler sur photo.
- Aspect des façades des plots de Mangin et immeuble ayant remplacé le Tripode : non trouvés.

## Gare de Pont-Rousseau : terminus ligne 2 et retournement

### Takeaway
Terminus en impasse à trois voies (A, B, C) terminées par des heurtoirs : la rame **change de cabine**, il n'y a pas de boucle. Il occupe une branche courte à l'ouest, séparée de la ligne 3 au PK 2842, avenue de la Libération.

### Cited Findings
- Terminus ligne 2 fixé ici à la rentrée 2007, la ligne 3 reprenant la branche Neustrie [Extrait] — [techno-science](https://www.techno-science.net/fr/definitions/ligne-2-du-tramway-nantais).
- Séparation au PK 2842, avenue de la Libération : ligne 2 à droite (~62°, R ~35 m, 15 km/h), ligne 3 à gauche. La voie ligne 3 sud coupe la voie ligne 2 nord au PK 2867. Signaux aux PK 2828, 2875, 2876 et 2886 [OSM] — [way 141564605](https://www.openstreetmap.org/way/141564605), [way 923177876](https://www.openstreetmap.org/way/923177876).
- Avant-gare PK 2933–2960 : **communication croisée** (bretelle en X, 27 m) entre les deux voies, 10 km/h ([way 158055892](https://www.openstreetmap.org/way/158055892), [way 158055899](https://www.openstreetmap.org/way/158055899)). Puis la rue de la Gare est traversée à niveau au PK 2988 [OSM].
- Disposition du nord au sud [OSM] :
  1. voie A ([way 158055097](https://www.openstreetmap.org/way/158055097)) ;
  2. quai central ~58 × 4 m desservant A et B, avec abri 22 × 4,4 m ([way 158055032](https://www.openstreetmap.org/way/158055032), [way 84713141](https://www.openstreetmap.org/way/84713141)) ;
  3. voie B ([way 158055092](https://www.openstreetmap.org/way/158055092)) ;
  4. voie C ([way 158055096](https://www.openstreetmap.org/way/158055096)) ;
  5. quai latéral C ~52 × 5 m, sans abri ni banc ([way 522711790](https://www.openstreetmap.org/way/522711790)).
- Les voies B et C se séparent au PK 2971, après la bretelle. Longueur utile à quai : 43 m. Trois heurtoirs ([node 1549457294](https://www.openstreetmap.org/node/1549457294), [node 1702999967](https://www.openstreetmap.org/node/1702999967), [node 1702999966](https://www.openstreetmap.org/node/1702999966)) [OSM].
- Gare SNCF « Rezé – Pont Rousseau » : très petit bâtiment ~9 × 3,6 m au nord-ouest des voies ([way 1189568959](https://www.openstreetmap.org/way/1189568959)) [OSM], ligne Nantes – La Roche-sur-Yon, TER [Extrait] — [Wikipedia](https://en.wikipedia.org/wiki/Rez%C3%A9-Pont-Rousseau_station).
- Abords [OSM] : église Notre-Dame-du-Rosaire, 54 × 35 m, 1960, Jean Rouquet, G 25 au PK 2839 ([way 84145518](https://www.openstreetmap.org/way/84145518)) ; Espace Confluent, barres de 9 niv. à D 20–24 ([way 446112055](https://www.openstreetmap.org/way/446112055), [way 446112054](https://www.openstreetmap.org/way/446112054)).
- Emprise en chantier au PK ~2718 D pour une voie de bus (prolongement du C9), vérifiée en avril 2026 [OSM, note renvoyant à [Nantes Métropole](https://metropole.nantes.fr/actualites/le-prolongement-du-chronobus-c9-se-prepare-a-reze)].
- L'autopont de Rezé démoli en avril 2025 **n'est pas sur ce tracé** (avenue de-Lattre-de-Tassigny) [Extrait] — [Nantes Métropole](https://metropole.nantes.fr/actualites/l-autopont-de-reze-disparait-du-paysage).

### Inferences
- Manœuvre : la rame arrive par la voie sud, choisit A, B ou C par la bretelle, s'arrête au heurtoir ; le conducteur change de cabine ; elle repart et rejoint la voie nord par la bretelle si nécessaire. Déduit du plan de voies.
- La relation OSM ligne 2 vers le nord part de la voie B ([relation 2116451](https://www.openstreetmap.org/relation/2116451)) : bon choix par défaut.
- Quai C sans abri ni banc : probablement secondaire.

### Gaps
- Répartition réelle entre A, B et C et temps de battement : non trouvés. Matériaux et forme des abris : non trouvés.

## Travaux 2025-2026

### Takeaway
Deux coupures Hôtel-Dieu – 8-Mai : été 2025 (courbe de Pirmil) et 19 octobre – 1er novembre 2026 (croisée Mangin). Toutes deux sont passées ; aucune coupure en cours n'a été trouvée fin décembre 2026.

### Cited Findings
Toutes ces informations sont de type [Extrait].

| Date | Travaux | Effet |
|---|---|---|
| 21 juillet – 17 août 2025 | Rénovation de la courbe de Pirmil (un passage toutes les ~3 min) | L2/L3 coupées Hôtel-Dieu – 8-Mai — [Nantes Métropole](https://metropole.nantes.fr/actualites/lignes-de-transport-des-travaux-cet-ete-pour-un-reseau-plus-efficace), [dossier Semitan 2025](https://www.semitan.fr/medias/fichier/dp-semitan-10-06-2025-travaux-de-l-ete-2025_1749559713858-pdf) |
| Depuis janvier 2025 | Réaménagement du secteur Mangin | [Nantes Métropole](https://metropole.nantes.fr/actualites/arrivee-de-la-ligne-8-tout-savoir-sur-la-transformation-du-secteur-mangin) |
| 19 octobre – 1er novembre 2026 | Croisée tram / busway à Mangin | L2/L3 coupées 24 h/24 Hôtel-Dieu – 8-Mai — [C'Nantais](https://cnantais.fr/coupure-tramway-nantes-octobre-2026/), [Nantes Métropole](https://metropole.nantes.fr/actualites/tramway-les-lignes-2-et-3-coupees-pour-preparer-l-arrivee-de-la-ligne-8) |
| Même période | Appareil de dilatation remplacé près de la place Sarrail (Rezé) | [Nantes Métropole](https://metropole.nantes.fr/actualites/tramway-les-lignes-2-et-3-coupees-pour-preparer-l-arrivee-de-la-ligne-8) |
| Septembre 2027 (prévu) | Mise en service de la ligne 8 de busway | [Île de Nantes](https://www.iledenantes.com/comment-avancent-les-travaux-de-la-ligne-8-sur-lile-de-nantes/) |

- Changement physique à la croisée Mangin : 580 m² de pavés refaits et 300 m² d'enrobé posés. L'extrait ne permet pas de savoir laquelle de ces pages donne le chiffre, et une seconde recherche ne l'a pas retrouvé — [Île de Nantes](https://www.iledenantes.com/la-circulation-a-rouvert-sur-la-place-mangin/), [Nantes Métropole](https://metropole.nantes.fr/actualites/place-mangin-la-circulation-a-repris-et-les-amenagements-se-poursuivent).
- Une piste cyclable Sarrail – Pirmil – Mangin était attendue avant fin 2026 — [Nantes Métropole](https://metropole.nantes.fr/actualites/une-nouvelle-piste-cyclable-pour-relier-sarrail-pirmil-et-mangin).

### Inferences
- Service normal très probablement repris le 2 novembre 2026 : fin annoncée de la coupure au 1er novembre, circulation routière rouverte le 2, bilan publié le 13, et aucune mention de prolongation.
- La station Mangin elle-même ne semble pas avoir été déplacée : ses quais OSM sont inchangés et toujours au nord du carrefour.

### Gaps
- Aucune source ne confirme noir sur blanc la reprise du tram le 2 novembre 2026 ni celle du 18 août 2025.
- Détail technique de la courbe de Pirmil (rails, revêtement, rayon modifié ou non) : non trouvé.
- Livraison effective de la piste cyclable Sarrail – Mangin fin décembre 2026 : non vérifiée.
