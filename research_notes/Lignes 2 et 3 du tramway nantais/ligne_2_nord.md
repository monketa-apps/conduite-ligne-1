# Ligne 2, branche nord : Orvault Grand Val à Place du Cirque

Notes de lieu pour modélisation 3D. État visé : décembre 2026.

**Fiabilité des sources, à lire d'abord**
- **[OSM]** = mesure faite sur l'export OpenStreetMap de la ligne 2 (données du 26/12/2026), relation [64032](https://www.openstreetmap.org/relation/64032). C'est la source la plus sûre pour la géométrie. Précision réaliste : 1 à 2 m.
- **Web** = les pages n'ont pas pu être ouvertes (Wikipédia est bloqué par le réseau de la session, les autres sites n'ont pas été testés). Les faits viennent d'extraits rendus par le moteur de recherche. Ils sont fidèles aux extraits, pas vérifiés sur la page entière.
- **Aucune photo n'a été vue.** Couleurs, formes de toit et textures ne sont donc données que si une source les écrit.
- **PK** = distance en mètres depuis le quai d'Orvault Grand Val, mesurée le long de la voie vers le sud. « Gauche » et « droite » s'entendent en roulant vers le sud.

## 1. À quoi ressemble chaque station ?

### Takeaway
Quatorze stations sur dix-sept ont deux quais latéraux. Boissière, Bourgeonnière et Saint-Félix ont un quai central unique entre deux voies écartées d'environ 6,6 m. L'abri est presque partout du même gabarit (10,2 × 1,6 m au sol) ; Le Cardo, 50 Otages et Place du Cirque font exception.

### Cited Findings

**Gabarits d'abri relevés** — [OSM](https://www.openstreetmap.org/relation/64032)

| Type | Emprise au sol | Où |
|---|---|---|
| A, « courant » | 10,2 × 1,6 m, un par quai (contour à 5 points, un grand côté coupé en 4,8 + 5,4 m) | Orvault (un seul quai), René Cassin, Chêne des Anglais, Santos Dumont, Recteur Schmitt, École Centrale, Facultés, Morrhonnière, Michelet, Motte Rouge, Saint-Mihiel |
| B, « quai central » | un abri de 10,3 × 2,2 m + deux petits de 3,1 × 1,4 m, alignés | Boissière, Bourgeonnière |
| C | un abri de 14,6 × 2,2 m | Saint-Félix |
| D, « centre-ville » | trois abris de 4,9 × 2,0 m par quai, espacés d'environ 15 m | 50 Otages, Place du Cirque |
| E, « grande couverture » | un toit de 60 × 2,6 m environ sur toute la longueur de chaque quai, sans murs (`wall=no`) | Le Cardo |

- Équipement commun : une aubette et une borne d'information par quai, au moins un distributeur de titres, des bancs et des poubelles — [Wikipédia, Tramway de Nantes](https://fr.wikipedia.org/wiki/Tramway_de_Nantes)
- Orvault Grand Val n'a qu'un seul abri, sur le quai de départ — [Wikipédia, Tramway de Nantes](https://fr.wikipedia.org/wiki/Tramway_de_Nantes). Confirmé par OSM : l'abri est sur le quai de droite (sud), l'autre quai est noté `shelter=no`.
- Les nouvelles aubettes (agence landForma, designer Sovann Kim ; 8 m + 4 m + 8 m) sont arrivées à Chantiers Navals, ligne 1, à la rentrée 2026 et équiperont les lignes 6 et 7 — [Nantes Métropole](https://metropole.nantes.fr/actualites/les-nouvelles-aubettes-du-tramway-nantais-se-devoilent). Aucune source ne les signale sur la ligne 2 nord : **ne pas les y poser**.

**Fiche par station** — quais, voies, bâtiments : [OSM](https://www.openstreetmap.org/relation/64032). Longueur = quai tracé.

| Station | PK | Quais | Entraxe voies | Abords relevés |
|---|---|---|---|---|
| Orvault Grand Val | 0 | 2 latéraux, 58-59 m | 2,8 m | À droite (sud) : boulevard Mendès-France. À 25-80 m : centre commercial E.Leclerc Grand Val (côté gauche, PK 100), station-service Leclerc, Quick, commerces. Quai de bus à 27 m. |
| Le Cardo | 656 | 2 latéraux, 60 m, sous toits de 60 m | 3,3 m | Pôle d'échanges. Quais de bus sur la face extérieure des mêmes plateformes. P+R en ouvrage à 50 m. Esplanade du Cardo de part et d'autre. Chronodrive, station de lavage. |
| René Cassin | 1324 | 2 latéraux, 58-59 m | 3,4 m | Station axiale, entre les deux chaussées du bd René Cassin. « Villa Cassin » (5 niveaux, toit plat, 2017), deux immeubles de 8 niveaux à toit plat, gymnase Bout des Landes, mosquée Arrahma. |
| Chêne des Anglais | 1836 | 2 latéraux, 58 m | 3,2 m | Médiathèque Luce Courville (1 niveau), maison de quartier La Mano (toit plat), Ehpad Le Parc de l'Amande, résidence Les Amandiers (2 niveaux, toit plat, 2010). |
| Santos Dumont | 2313 | 2 latéraux, 59-60 m | 3,1 m | Quartier de maisons de 1 à 2 niveaux. « Le Virginia » (4 niveaux, toit plat) tout contre. Rue des Renards à droite. |
| Boissière | 2860 | **1 central**, 57 m, ~3,5 m de large | 6,6 m | Axiale, chaussée de chaque côté. Résidence universitaire de 5 niveaux à toit plat à 12 m. Église Saint-Dominique (PK 2710, 58 m à gauche). Immeuble de 13 niveaux, 42 m, à 110 m à droite. |
| Bourgeonnière | 3402 | **1 central**, 58 m | 6,7 m | Résidences universitaires de 5 niveaux à toit plat à 15 m. « L'orée des facultés » (5 niveaux, toit à deux pans). Église Saint-François-d'Assise (1 niveau, deux pans, PK 3638, 31 m à gauche). |
| Recteur Schmitt | 3947 | 2 latéraux, 59 m | 3,3 m | P+R Recteur Schmitt 1 au contact (2 niveaux, 97 places). Gymnase de la Barboire. Esplanade piétonne pavée. |
| École Centrale Audencia | 4408 | 2 latéraux, 57 m et 48 m | 2,7 m | Résidence Max Schmitt 1 (4 niveaux). Halles de l'École Centrale, dont « Bâtiment G (bassins) » à 12 m, typées industrielles. |
| Facultés | 4850 | 2 latéraux, 59-60 m | 3,0 m | Crous (toit plat) à 9 m, restaurant universitaire Le Tertre à 18 m, théâtre universitaire TU à 86 m, gymnase Audencia à 77 m. |
| Morrhonnière Petit Port | 5344 | 2 latéraux, 56-57 m | 3,3 m | Centre Le Petit Port (dès PK 5154, à gauche, au plus près à 11 m). Résidences étudiantes de 4 niveaux. Platanes. |
| Michelet Sciences | 6048 | 2 latéraux, 54 m | 2,9 m | Fac des sciences côté gauche : bâtiment 2 (5 niveaux, toit plat) à 27 m, bâtiments 3 et 4 (2 niveaux, toit plat). Lycée-collège. Maisons de ville de 2 niveaux, une datée de 1911. |
| Saint-Félix | 6470 | **1 central**, 63 m | 6,5 m | Axiale dans le bd Michelet. Immeubles de 3 à 5 niveaux au contact, un de 7 niveaux à toit plat. Église Saint-Félix (PK 6508, 64 m à gauche). |
| Motte Rouge | 6986 | 2 latéraux, 58-59 m | 3,1 m | Quai de Versailles à droite, Erdre à gauche. Immeubles de 5 à 6 niveaux au contact, un de 8 niveaux à toit plat. Péniches à 10 m. |
| Saint-Mihiel | 7596 | 2 latéraux, 66 m | 3,1 m | Entre immeubles de 4 à 5 niveaux (à droite) et Erdre avec péniches (à gauche). Pont Saint-Mihiel à 55 m au sud du quai (PK 7650). |
| 50 Otages | 8034 | 2 latéraux, 71-72 m | 3,3 m | Allée des Tanneurs piétonne à droite ; cours des 50 Otages à ~30 m à gauche. Parking Talensac à 90 m. |
| Place du Cirque | 8422 | 2 latéraux, 54-55 m | 3,2 m | Allée d'Orléans piétonne à droite ; quai de bus à gauche, puis cours des 50 Otages. Arbres : tilleuls et magnolias. |

- P+R de la ligne au nord : Le Cardo, René Cassin, Santos Dumont, Recteur Schmitt 1 et 2 — [Nantes Métropole](https://www.nantesmetropole.fr/pratique/deplacements/les-parcs-relais-28087.kjsp). Capacités données par un site tiers : René Cassin 65, Santos Dumont 34, Recteur Schmitt 1 : 95, Recteur Schmitt 2 : 45 — [parkinnantes.fr](https://parkinnantes.fr/parcs-relais)
- P+R Le Cardo : 200 à 202 places, couvert, accès contrôlé — [Nantes Métropole](https://www.nantesmetropole.fr/pratique/deplacements/parc-relais-le-cardo-parking-parc-relais-28127.kjsp?RH=PARCS-RELAIS), [Naolib](https://naolib.fr/fr/tarifs/stationnement/le-cardo). OSM le note « multi-storey ».

### Inferences
- Les quais centraux de Boissière, Bourgeonnière et Saint-Félix se déduisent de trois indices OSM concordants : voies écartées de 6,5 m, deux bords de quai situés entre elles, un seul abri principal placé au milieu. Les portes s'y ouvrent donc **à gauche**.
- Le contour identique du type A sur onze stations suggère un modèle unique posé en série (extensions de 1993-1994).

### Gaps
- Couleur, matériau, forme de toit et fabricant des abris de la ligne 2 : **non trouvés**. À prendre sur photo.
- Hauteur des quais, revêtement des quais : non trouvés. Aucune rénovation propre à une station n'a été trouvée.

## 2. Terminus Orvault Grand Val : disposition et retournement

### Takeaway
Deux voies, deux quais latéraux, et deux voies prolongées d'environ 100 m au-delà des quais. Le retournement se fait très probablement **après** les quais. Pas de parc relais à cette station : il est au Cardo.

### Cited Findings
- Terminus composé de deux quais encadrant deux voies ; une légende de photo cite « l'aiguillage après le terminus » — [Wikipédia, Ligne 2](https://fr.wikipedia.org/wiki/Ligne_2_du_tramway_de_Nantes)
- Les deux voies continuent vers l'ouest-nord-ouest : l'une finit à 47.262474, -1.593709, l'autre à 47.262450, -1.593735, à 135 m du milieu du quai, donc ~105 m après son extrémité — [OSM](https://www.openstreetmap.org/relation/64032)
- Vitesse de 10 km/h sur la voie nord au-delà du quai, 50 km/h au départ vers Le Cardo — [OSM](https://www.openstreetmap.org/relation/64032)
- À la sortie, les rames suivent le boulevard Mendès-France puis tournent à gauche vers le pôle du Cardo — [Wikipédia, Ligne 2](https://fr.wikipedia.org/wiki/Ligne_2_du_tramway_de_Nantes)
- Ouverture du terminus le 29 août 1994 ; Bourgeonnière le 14 mars 1994 — [Wikipédia, Ligne 2](https://fr.wikipedia.org/wiki/Ligne_2_du_tramway_de_Nantes)
- La colonne P+R est vide pour cette station — [Ligne 2, copie Kiwix](https://zims-lfr.kiwix.campusafrica.gos.orange.com/wikipedia_fr_all_maxi/A/Ligne_2_du_tramway_de_Nantes)

**Autres points de retournement du tronçon** — [OSM](https://www.openstreetmap.org/relation/64032), sauf mention
- École Centrale Audencia : terminus partiel le plus au nord, avec tiroir de retournement entre cette station et Recteur Schmitt — [Wikipédia, Ligne 2](https://fr.wikipedia.org/wiki/Ligne_2_du_tramway_de_Nantes). OSM : voie de 108 m, 15 km/h, dans l'axe de la route de la Jonelière vers le nord, plus une communication de 19 m juste au nord de la station.
- Communications joignant les deux voies : PK 1630-1652 (avant Chêne des Anglais), 3266-3288 (avant Bourgeonnière), 4346-4364 (avant École Centrale), 5242-5258 (avant Morrhonnière), 6368-6386 (avant Saint-Félix), 7034-7048 (après Motte Rouge), 8080-8106 (après 50 Otages, sur asphalte).

### Inferences
- Cycle probable : descente au quai nord (sans abri), avance vide sur l'arrière-gare, changement de cabine, retour au quai sud (avec abri). L'abri unique « sur le quai de départ » et l'aiguillage « après le terminus » vont dans ce sens.

### Gaps
- Position exacte de la communication d'arrière-gare : absente de l'export OSM (ni aiguille ni heurtoir dessinés). À caler sur photo aérienne.
- Attention : un extrait de recherche attribuait à Orvault un tiroir « route de la Jonelière ». C'est celui d'École Centrale.

## 3. Repères visibles depuis le tram

### Takeaway
Du nord au sud : château d'eau du Bout des Landes, tour de 42 m à Boissière, campus, Petit Port, Erdre avec péniches et île de Versailles, monument aux 50 Otages, Tour Bretagne. Celle-ci est fermée et en chantier ; sa façade neuve n'est **pas** posée.

### Cited Findings

| Repère | Position | Données |
|---|---|---|
| Château d'eau du Bout des Landes | PK 970, 86 m à gauche | 58 m selon [OSM](https://www.openstreetmap.org/relation/64032) ; ~40 m « estimé », vers 1965, selon [PSS](https://www.pss-archi.eu/immeubles/FR-44109-24372.html). **Désaccord.** Deux réservoirs au moins (« Réservoir Nord »). |
| Immeuble, Boissière | PK 2896, 114 m à droite | 13 niveaux, 42 m — [OSM](https://www.openstreetmap.org/relation/64032) |
| Campus du Tertre (Lettres, Droit) | vers Facultés | Plan de Louis Arretche, années 1960 — [Ouest-France](https://agence-api.ouest-france.fr/uploads/article/edde07d10e4735ba80c035d904d8cb1dbe71c12a.pdf?v=152). Droit : 1969-1970, amphis en « paquebot » à gradins — [Patrimonia](https://patrimonia.nantes.fr/home/decouvrir/themes-et-quartiers/faculte-de-droit.html) |
| Centre de loisirs du Petit Port | PK 5150-5350, à gauche | Inauguré en 1984 (AURA, Pellerin et Thabart) — [Archives de Nantes](https://archives.nantes.fr/vie-des-archives/en-coulisses/retour-de-restauration-la-maquette-du-complexe-sportif-du-petit-port/) ; extension piscine des années 2000 (J.-L. Berthomieu) — [Le Moniteur](https://www.lemoniteur.fr/article/nantes-une-nouvelle-piscine-au-petit-port.1847719) ; patinoire rouverte le 15/11/2025 — [Area Études](https://www.areaetudes.net/actualites/262-reouverture-de-la-patinoire-du-petit-port-a-nantes-44.html) |
| Faculté des sciences | PK 5700-6200, à gauche | ~20 ha, Louis Arretche — [Wikipédia](https://fr.wikipedia.org/wiki/Facult%C3%A9_des_sciences_et_techniques_de_Nantes). Bâtiments de 2 à 5 niveaux à toit plat — [OSM](https://www.openstreetmap.org/relation/64032) |
| Pont Général-de-la-Motte-Rouge | part vers l'est à PK ~6895 | Arc métallique unique, 80 m de portée, 12 m de large, flèche 7,30 m, 1885, Jean Résal — [Patrimonia](https://patrimonia.nantes.fr/fiches-encyclopediques/pont-de-la-motte-rouge/), [Wikipédia](https://fr.wikipedia.org/wiki/Pont_G%C3%A9n%C3%A9ral-de-la-Motte-Rouge). Longueur totale estimée ~100 m — [PSS](https://www.pss-archi.eu/immeubles/FR-44109-78916.html). Acier, candélabres et garde-corps repeints en 2014-2015 — [Ouest-France](https://www.ouest-france.fr/pays-de-la-loire/nantes-44000/nouveau-look-pour-le-pont-de-la-motte-rouge-nantes-4179717) |
| Île de Versailles | PK ~7100-7600, à gauche | Jardin japonais de 1987 (équipe Dulieu-Soulard) ; Maison de l'Erdre en façon de maison de thé, très vitrée — [Nantes Métropole](https://metropole.nantes.fr/actualites/a-la-maison-de-l-erdre-un-voyage-poetique-au-coeur-des-jardins-japonais). Maison de l'Erdre : PK 7190, 89 m à gauche, 1 niveau — [OSM](https://www.openstreetmap.org/relation/64032) |
| Pont Saint-Mihiel | PK 7650, à gauche | 3 travées, 5 poutres métalliques, piles en maçonnerie, ~30 × 10 m, 1913 — [Patrimonia](https://patrimonia.nantes.fr/home/decouvrir/themes-et-quartiers/pont-saint-mihiel.html) |
| Hôtel de préfecture | rive opposée, vers PK 7900-8000 | 64 × 22 m, 15 travées × 5 — [Passion Nantes](https://www.passion-nantes.fr/visites/v14-prefecture-de-nantes-ag/) (source unique). Ceineray, 1762-1781 ; façade nord sur le quai Ceineray — [Patrimonia](https://patrimonia.nantes.fr/home/decouvrir/themes-et-quartiers/jean-baptiste-ceineray.html). Tuffeau — [Rousteau-Chambon](https://journals.openedition.org/abpo/1676?file=1) ; soubassement granit (Passion Nantes) |
| Monument aux 50 Otages | extrémité nord du cours, au bord de l'Erdre | 13,5 m ; cinq lances monumentales couvertes de cuivre — [Mérimée](https://pop.culture.gouv.fr/notice/merimee/PA44000061) (d'autres sources comptent 4 ou 6 lances). Deux figures féminines en cuivre, socle en granit bleu ; Fradin et Mazuet, 1952 — [Wikipédia](https://fr.wikipedia.org/wiki/Monument_aux_50-Otages) |
| Tour Bretagne | PK 8318, 62 m à droite | Voir ci-dessous |
| Hôtel La Pérouse | cours des 50 Otages, vers Place du Cirque | Barto + Barto, 1993, bloc de pierre blanche à façade oblique — [CAUE](https://www.caue-observatoire.fr/ouvrage/hotel-la-perouse/). Nombre de niveaux divergent : 7 + comble, R+7 ou R+8 |
| Basilique Saint-Nicolas | PK 8522, 87 m à droite (après Place du Cirque) | Clocher 100 m, 105 m avec la croix — [PSS](https://www.pss-archi.eu/immeubles/FR-44109-433.html) ; 1844-1869, Lassus — [Wikipédia](https://fr.wikipedia.org/wiki/Basilique_Saint-Nicolas_de_Nantes) |

**Tour Bretagne, état de décembre 2026**
- 144 m antennes comprises — [Wikipédia (en)](https://en.wikipedia.org/wiki/Tour_Bretagne) ; corps de bâtiment : 120 m, 32 niveaux, toit plat — [OSM](https://www.openstreetmap.org/relation/64032). Architecte Claude Devorsine, inaugurée le 18/11/1976. Les « 37 étages » parfois cités incluent sans doute les niveaux bas de parking.
- Façade d'origine **brune** ; le projet la remplace par de l'aluminium recyclé aux reflets changeants — [Nantes Métropole](https://metropole.nantes.fr/actualites/5-choses-a-retenir-sur-la-nouvelle-tour-bretagne)
- Curage et désamiantage lancés à l'automne 2025, quasi achevés fin novembre 2026, fin prévue fin 2026 — [Ouest-France](https://www.ouest-france.fr/pays-de-la-loire/nantes-44000/rehabilitation-de-la-tour-bretagne-a-nantes-la-phase-de-desamiantage-quasiment-achevee-56ef3fd2-e367-11f1-a3b1-0c6de532ce7d)
- Dépose des façades annoncée pour enchaîner avec la phase 2 — [Ouest-France, nov. 2025](https://www.ouest-france.fr/pays-de-la-loire/nantes-44000/desamiantage-curage-ce-qui-attend-la-tour-bretagne-a-nantes-dont-les-travaux-ont-debute-cette-semaine-31e790e6-ba63-11f0-a456-5b350733c580). Phase 2 attendue courant 2027, ouverture 2030 — [ICI](https://www.ici.fr/emissions/l-invite-d-ici-matin-ici-loire-ocean/l-invite-d-ici-matin-geoffroy-petit-directeur-regional-du-groupe-giboire-6540179) ; 2029 selon d'autres sources.
- Des palissades délimitent l'esplanade — [Nantes Immo 9](https://www.nantesimmo9.com/actualites/urbanisme-architecture/chantiers-nantes-travaux)

### Inferences
- Choix prudent pour la tour : volume brun d'origine, 120 m, éteint, antennes jusqu'à 144 m, palissades au pied.
- La ligne **ne franchit pas** l'Erdre : elle laisse les ponts de la Motte-Rouge et Saint-Mihiel à gauche et suit la rive droite.

### Gaps
- Couleur du pont de la Motte-Rouge ; aspect exact de la Tour Bretagne (façade en place ou partiellement déposée, bâches, éclairage) ; façades d'Audencia, de Centrale et du Petit Port : non trouvés.
- La position de la préfecture n'est pas mesurée : elle n'est pas nommée dans l'export près de la voie.

## 4. Abords de la voie, section par section

### Takeaway
La plateforme est en béton presque partout selon OSM. La seule partie végétalisée confirmée est le quai de Versailles : ~350 m de sedum entre Motte Rouge et l'île de Versailles. Les courbes serrées sont à la sortie de René Cassin, à Boissière, à Recteur Schmitt et de part et d'autre du boulevard Amiral-Courbet.

### Cited Findings

**Implantation** — [OSM](https://www.openstreetmap.org/relation/64032), chaussées relevées tous les 100 m

| PK | Section | Position des voies |
|---|---|---|
| 0-450 | Bd Mendès-France | Latérale : boulevard à droite (~10 m), allée Mekarski à gauche |
| 450-700 | Entrée du Cardo | Voies à l'écart des rues ; courbe à gauche, traversée de voirie, pôle d'échanges |
| 700-1370 | Bd René Cassin | Axiale, une chaussée de chaque côté (5-11 m) |
| 1370-1750 | Vers Chêne des Anglais | S serré, puis latérale : route de La Chapelle-sur-Erdre à gauche |
| 1750-2000 | Chêne des Anglais | Rue Eugène Thomas à gauche, équipements à droite |
| 2050-2400 | Santos Dumont | Latérale, rue des Renards à droite |
| 2400-3370 | Rue des Renards | Voie partagée puis axiale, voir partie 5 |
| 3450-3870 | Rue de la Bourgeonnière | Axiale, une file de circulation de chaque côté (3-10 m) |
| 3950-4220 | Rue du Recteur Schmitt | Latérale, rue à gauche |
| 4280-4850 | Route de la Jonelière | Latérale, route à droite (4-7 m) |
| 4900-5400 | Bd Guy Mollet, bd du Petit Port | Latérale, boulevard à droite ; pelouse à droite PK 5150-5256 |
| 5450-5650 | Bd Michelet, nord | Latérale, boulevard à droite |
| 5700-6000 | Bd Michelet, campus | Latérale, boulevard à gauche |
| 6100-6500 | Bd Michelet, sud | Axiale, une file de chaque côté |
| 6530-6850 | Bd Amiral Courbet | Axiale, une file de chaque côté (3-7 m) |
| 6900-7950 | Quai de Versailles | Latérale : quai à droite (3-6 m), Erdre à gauche |
| 8000-8450 | Cours des 50 Otages | Côté ouest : allées piétonnes à droite (6-9 m), voitures à gauche (13-30 m) |

**Courbes** (sens sud, rayon minimal approché, tracé OSM) — [OSM](https://www.openstreetmap.org/relation/64032)

| PK | Sens | Angle | Rayon ~ |
|---|---|---|---|
| 430-500 | gauche | 48° | 65 m |
| 1375-1520 | droite | 114° | 60 m |
| 1680-1780 | gauche | 87° | 57 m |
| 1955-2055 | droite | 51° | 103 m |
| 2395-2480 | droite | 52° | 79 m |
| 2895-2950 | gauche | 53° | 47 m |
| 3870-3925 | droite | 36° | 82 m |
| 4220-4275 | droite | 72° | 37 m |
| 6525-6565 | gauche | 46° | 38 m |
| 6850-6930 | droite | 93° | 34 m |
| 7110-7350 | gauche | 86° en 3 temps | 110-127 m |
| 7435-7530 | droite | 48° | 110 m |
| 8180-8245 | gauche | 33° | 95 m |

**Vitesses, sens sud** — [OSM](https://www.openstreetmap.org/relation/64032) (km/h, bornes ±10 m) : 35-410 : 50 · 410-1370 : 30 · 1370-1555 : 25 · 1555-1680 : 40 · 1680-2365 : 25 · 2365-2490 : 30 · 2490-2580 : 50 (douteux, voir partie 5) · 2580-2885 : 30 · 2885-2950 : 25 · 2950-3045 : 30 · 3045-4220 : 40 · 4220-4310 : 15 · 4310-5105 : 40 · 5105-5455 : 30 · 5455-5820 : 50 · 5820-6255 : 40 · 6255-6310 : 20 · 6310-6530 : 40 · 6530-6600 : 15 · 6600-6780 : 30 · 6780-6985 : 15 · 6985-7070 : 30 · au-delà : non renseigné.

**Revêtements**
- Toutes les voies en site propre sont notées `surface=concrete` — [OSM](https://www.openstreetmap.org/relation/64032)
- Quai de Versailles : plateforme végétalisée fin 2023 entre l'entrée de l'île de Versailles et Motte-Rouge — [Nantes Métropole](https://metropole.nantes.fr/actualites/video-cure-de-jouvence-pour-le-quai-de-versailles). Sedum, 2 250 m², 350 m de long, sur une surface auparavant pavée — [Ouest-France](https://www.ouest-france.fr/pays-de-la-loire/nantes-44000/de-lherbe-sur-la-ligne-2-du-tramway-nantais-d182fb34-7688-11ee-8523-b08c52fa99a3), [Hello Gazette](https://hellogazettenantes.fr/transports-la-ligne-2-du-tramway-renovee-se-devoile-en-cette-rentree/). OSM le confirme par trois surfaces d'herbe sur les voies : PK 7084-7116, 7140-7240, 7244-7442. Malgré l'étiquette « concrete », **poser du sedum ici**.
- Petites bandes d'herbe entre les voies juste avant Boissière (PK 2756-2822) et après Bourgeonnière (PK 3440-3504), là où elles s'écartent pour le quai central — [OSM](https://www.openstreetmap.org/relation/64032)
- Saint-Mihiel à Place du Cirque : voie refaite à l'été 2024, « le reste du secteur a été pavé », 5 200 m² de revêtements — [Ouest-France](https://www.ouest-france.fr/pays-de-la-loire/nantes-44000/a-quand-la-reprise-de-la-circulation-des-tramways-ligne-2-a-nantes-e554e6b8-63ae-11ef-9def-0ffd2dc3a11f)
- Cours des 50 Otages : réaménagement Fortier et Rota (concours 1991, inauguré en octobre 1992) — [Patrimonia](https://patrimonia.nantes.fr/fiches-encyclopediques/cours-des-50-otages/), [Auran](https://www.auran.org/dossiers/avant-apres-naissance-et-renaissance-du-cours-des-50-otages). Voies du tram à l'ouest, larges trottoirs pavés — [Wikipédia](https://fr.wikipedia.org/wiki/Cours_des_50-Otages). Un marché non daté prévoit du granit gris pour les plateaux piétons — [Centrale des marchés](https://centraledesmarches.com/marches-publics/Nantes-Metropole-Requalification-du-cours-des-50-Otages-a-Nantes/15094)
- Voitures : zone à trafic limité depuis 2012 — [Carfree](https://carfree.fr/index.php/2014/12/30/les-30-ans-du-tramway-nantais/)

**Arbres à moins de 20 m des voies** — [OSM](https://www.openstreetmap.org/relation/64032) : platanes à Morrhonnière (26) et Saint-Mihiel (6) ; tilleuls et magnolias à 50 Otages (13 et 10) et Place du Cirque (10 et 5) ; 3 tulipiers à Motte Rouge ; ailleurs feuillus sans essence.

**Passages sous la voie** — [OSM](https://www.openstreetmap.org/relation/64032) : deux rues passent sous le bd Amiral Courbet, rue des Quarts de Barbin (PK 6762) et rue Fontaine de Barbin (PK 6800), hauteur limitée à 3,5 m. Le Cens passe en souterrain vers Morrhonnière.

### Inferences
- Le bd Amiral Courbet est en remblai ou sur ouvrage à PK 6760-6930 : les rues passent dessous et la voie y est en `layer=1` jusqu'à Motte Rouge. Après la station, elle descend au niveau de l'eau.

### Gaps
- **Aucune pente chiffrée** (ni OSM ni web). Utiliser un modèle altimétrique IGN.
- Béton lisse, désactivé ou matricé ; couleur ; type de poteaux de ligne aérienne : non trouvés.
- Pavage exact 2024 (teinte, format) : non trouvé.

## 5. Rue des Renards : partage de la voie entre trams et voitures

### Takeaway
La rue est à double sens, une file par sens. Les voitures roulent **sur les rails de leur propre sens**, dans le même sens que le tram, jamais à contresens. Deux zones partagées : 240 m dans les deux sens avant Boissière, puis 92 m en direction du sud seulement, après Boissière.

### Cited Findings
- Les rames « côtoient la circulation générale » dans un site banal jusqu'à Boissière, puis tournent à gauche et continuent rue des Renards — [Wikipédia, Ligne 2](https://fr.wikipedia.org/wiki/Ligne_2_du_tramway_de_Nantes)
- Géométrie actuelle, tirée des tronçons à la fois « rue » et « tram » — [OSM](https://www.openstreetmap.org/relation/64032) :

| Zone | PK | Sens | Longueur | Détails |
|---|---|---|---|---|
| 1 | 2488-2728 | sud **et** nord | 240 m chacun | 1 file par sens, asphalte, **bande cyclable à droite** de chaque file, trottoir |
| 2 | 2952-3044 | sud **seulement** | 92 m | 5 m de large, béton, zone 30, sans marquage de file, **pictogrammes vélo** au sol (pas de bande) |

- Entre les zones et au-delà (jusqu'à PK 3370), le tram est en site propre axial et les voitures roulent sur leur chaussée, à droite des voies dans chaque sens — [OSM](https://www.openstreetmap.org/relation/64032)
- Feux routiers situés aux entrées — [OSM](https://www.openstreetmap.org/relation/64032) :
  - zone 1, vers le sud : PK 2440 et 2472, à droite de la voie ;
  - zone 1, vers le nord : PK 2754, à droite de ce sens ;
  - zone 2, vers le sud : PK 2942 ; un feu vers le nord à PK 2920.
- Signaux tram à PK 2400, 2450, 2466, 2748, 2912 et 2954 ; passages piétons marqués sur les rails à PK 2500, 2568, 2652, 2678, 2728 — [OSM](https://www.openstreetmap.org/relation/64032)
- Principe : à l'approche d'un tram, des feux retiennent les véhicules hors de la section partagée — [Cerema 2016, Nantes](https://doc.cerema.fr/default/digitalCollection/DigitalCollectionInlineDownloadHandler.ashx?parentDocumentId=2089&documentId=2090&_cb=20210720203723)
- Rue des Renards (site n° 46) : un site banal par sens, décalés l'un par rapport à l'autre, ~175 m chacun, entrée avec feux R24 et panneau C20c, zone 30 — [Cerema 2016](https://doc.cerema.fr/default/digitalCollection/DigitalCollectionInlineDownloadHandler.ashx?parentDocumentId=2089&documentId=2090&_cb=20210720203723). R24 = feu rouge clignotant.
- Une partie est classée « 1 voie en site banal + 1 voie en site propre » — [Cerema 2014](https://www.cerema.fr/system/files/documents/2017/10/CEREMA_DterCE_DCAP_Tram_Site_Banal_PHASE1_Rapport_VF_26mai2014_opt_cle1aa2c4.pdf). Cela correspond à la zone 2.
- Vitesse automobile : 30 km/h, sauf un tronçon sud de 91 m noté 50 — [OSM](https://www.openstreetmap.org/relation/64032)

### Inferences
- La limite de 50 sur 91 m est sans doute une erreur ou la vitesse du tram : tout le reste de la rue est à 30.
- Séquence à simuler : tram détecté, feu fermé aux voitures à l'entrée, voitures déjà engagées qui se dégagent devant lui, tram qui suit au pas si besoin, puis réouverture.

### Gaps
- Longueurs : 175 m (Cerema, 2016, extrait) contre 240 m et 92 m (OSM, 2026). Aménagement modifié ou mode de mesure différent : non tranché. Préférer OSM, à contrôler sur photo aérienne.
- Type de feu exact à chaque entrée (R24 clignotant ou tricolore), couleur du sol et trafic : non confirmés. Le panneau B1 « sauf riverains » est cité dans le rapport 2014 pour des sites voisins, **pas** de façon certaine ici.

## 6. Travaux récents, 2023 à 2026

### Takeaway
Les travaux qui ont changé l'aspect datent de 2023 et 2024 (quai de Versailles, cours des 50 Otages). En 2025-2026, aucun gros chantier de voie n'a été trouvé sur ce tronçon ; les changements visibles sont la piétonnisation du quai de Versailles, Nantes Nord et la Tour Bretagne.

### Cited Findings
- **Été 2023** : 880 m de plateforme refaits entre pont Saint-Mihiel et Motte-Rouge, courbes du Cardo et de Chêne des Anglais (300 m de voie), 5 000 m² de revêtements, graisseurs de rail — [Ouest-France](https://www.ouest-france.fr/pays-de-la-loire/nantes-44000/tramway-la-ligne-2-a-repris-du-service-en-temps-et-en-heure-apres-13-7-millions-de-travaux-02c1dedc-45c3-11ee-a014-fc15152f6424), [Semitan](https://www.semitan.fr/fr/actualites/travaux-dete)
- **Depuis juin 2023** : pont Saint-Mihiel fermé définitivement aux voitures — [Nantes Métropole](https://metropole.nantes.fr/actualites/video-cure-de-jouvence-pour-le-quai-de-versailles). Potelets côté rive gauche depuis l'été 2025 — [blog La Méforme d'une ville](https://lameformeduneville.blogspot.com/2025/02/)
- **Été 2024** (23 juin au 1er septembre) : 840 m refaits de Saint-Mihiel à Place du Cirque, courbes de Santos Dumont et Saint-Félix — [Ouest-France](https://www.ouest-france.fr/pays-de-la-loire/nantes-44000/nantes-pourquoi-la-ligne-2-du-tramway-ne-circulera-pas-cet-ete-e1a9ac6c-23e2-11ef-9bcd-06e7ce6da751)
- **Début 2025** : quai de Versailles piéton entre pont Saint-Mihiel et pont Morand, bornes escamotables aux entrées, cyclistes sur l'ancienne chaussée — [Ouest-France](https://www.ouest-france.fr/pays-de-la-loire/nantes-44000/a-nantes-le-quai-de-versailles-devient-une-grande-aire-pietonne-1b15bfca-d1b9-11ef-8aa9-6a8073542db7). OSM concorde : piéton au sud du pont, zone de rencontre à 20 km/h de PK ~7250 au pont, rue à 30 au nord.
- **29 octobre au 5 novembre 2025** : coupure Bourgeonnière-Orvault, câble souterrain surchauffé près de Chêne des Anglais, 150 m remplacés — [ICI](https://www.ici.fr/pays-de-la-loire/loire-atlantique-44/nantes/au-nord-de-nantes-le-trafic-de-la-ligne-2-du-tram-reprendra-mercredi-matin-apres-une-semaine-d-arret-5989768). Pas d'effet visuel signalé.
- **Nantes Nord** (Bout-des-Landes, Chêne-des-Anglais, Boissière) : immeuble dit « le dragon » démoli en décembre 2025 — [Nantes Métropole](https://metropole.nantes.fr/actualites/nantes-nord-ou-en-sommes-nous-sur-les-transformations). À Chêne-des-Anglais : nouvelle place, immeuble de 39 logements au-dessus de commerces, aire de jeux de 1 000 m² **annoncée** pour l'été 2026 — [Le Moniteur, mars 2026](https://www.lemoniteur.fr/pays-de-la-loire/loire-atlantique/loire-atlantique-poursuite-du-chantier-de-transformation-du-quartier-nantes-nord.ASVGMWLQJNDVTAB24ZWC52AFPE.html). Achèvement non vérifié.
- **Coupures 2025 et 2026 des lignes 2 et 3** : au sud d'Hôtel-Dieu, donc hors de ce tronçon — [Nantes Métropole](https://metropole.nantes.fr/actualites/tramway-les-lignes-2-et-3-coupees-pour-preparer-l-arrivee-de-la-ligne-8)
- **Projet, non construit** : branche depuis Recteur Schmitt vers la future ligne 6, horizon 2032 — [Wikipédia](https://fr.wikipedia.org/wiki/Connexion_des_lignes_1_et_2_du_tramway_de_Nantes). Ne pas modéliser.

### Inferences
- Les démolitions de Nantes Nord peuvent laisser dans l'export OSM des immeubles disparus, ou l'inverse.

### Gaps
- Emplacement exact du « dragon » par rapport à la ligne : non trouvé.
- État du sedum en 2026 : pas de source écrite, seule la carte OSM le montre encore en herbe.
