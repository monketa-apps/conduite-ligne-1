# Lignes 2 et 3 : conception

Statut : validé par le responsable du projet le 29 décembre 2026.

## But
Choisir la ligne 1, 2 ou 3 dans le menu et la conduire avec tout ce que le jeu sait déjà faire : cabines, rames, voie partagée, courbes et déraillements, collisions et pompiers, imprévus, météo, saisons, profils graphiques, changement de cabine, reprise après coupure.

## Demandé par le responsable du projet
- Décor aussi détaillé que celui de la ligne 1 dès la sortie de chaque ligne.
- Une seule ligne chargée à la fois.
- À Commerce, la ligne 1 est construite (voies, quais, trams qui passent).
- Le tronc commun est aussi parcouru par les trams de l'autre ligne.
- À la croisée de Commerce : **premier arrivé, premier servi**. La première rame qui se présente a la priorité.
- Aucun Citadis sur la ligne 2 : ni à conduire, ni en face, ni en panne.
- Réutiliser le système de voie partagée de Lauriers et Romain Rolland.

## Hors du projet
- Services partiels et prolongements ponctuels (ligne 2 jusqu'à Espace Diderot, demi-lignes).
- Conduite sur les raccordements entre lignes 1 et 2/3 : les voies sont visibles, pas empruntables.
- Coupures pour travaux : service normal.
- Lignes 6, 7 et 8. Application Android, laissée de côté pour le moment.

## Ce qui serait un échec
- La ligne 1 change d'aspect ou de comportement.
- Le jeu devient plus lourd sur téléphone qu'avec la ligne 1.
- Un détail inventé est présenté comme réel : ce qui n'est pas documenté reste sobre et figure dans la liste des points à vérifier.

## Approches étudiées
- **A. Une ligne à la fois (choisie)** : données et lieux propres à chaque ligne, moteur commun. Chargement et mémoire proches d'aujourd'hui ; un rechargement à chaque changement de ligne.
- **B. Tout le réseau d'un coup** : pas de rechargement, mais environ trois fois plus de ville en mémoire. Écartée pour les téléphones.
- **C. Une copie du jeu par ligne** : écartée, chaque correction serait à faire trois fois.

## Les lignes
| | Ligne 2 | Ligne 3 |
|---|---|---|
| Trajet | Orvault Grand Val ↔ Gare de Pont-Rousseau | Marcel Paul ↔ Neustrie |
| Longueur, stations | 11,7 km, 25 | 13,9 km, 32 |
| Durée (GTFS) | 40 à 41 min | 47 min |
| Rames | TFS, Incentro, CAF | TFS, Incentro, Citadis |
| Vitesse maximale | 50 km/h | 50 km/h |
| Couleur | #E30613 | #2581C4 |
| Voie partagée | rue des Renards | boulevard Jean XXIII, rue des Hauts Pavés et rue du Poitou ; rue du 19 Mars 1962 |
| Quais centraux | Boissière, Bourgeonnière, Saint-Félix | Marcel Paul, Ferrière, Longchamp, Rond-Point de Vannes, Félix Faure, Les Couëts |

Les CAF de la ligne 2 (depuis novembre 2026) et la composition du parc reposent sur peu de sources : une seule ligne de réglage à corriger au besoin. La ligne 1 garde son parc et ses 70 km/h.

## Comportement attendu

### Menu et chargement
- « Ligne 2 » puis « Ligne 3 » deviennent actives dans le menu quand elles sont livrées. Choisir une autre ligne que celle chargée recharge la page, avec l'écran de chargement habituel, puis reprend à l'étape du choix du départ.
- La liste des rames ne montre que celles de la ligne. Si la rame enregistrée n'y roule pas, l'Incentro la remplace.
- Ligne, trajet et rame choisis sont gardés d'une visite à l'autre. Un joueur existant retrouve la ligne 1 et ses réglages. La reprise après coupure revient sur la bonne ligne.
- Écran de bord, girouettes, panneaux et bandeau prennent le numéro, la couleur et les terminus de la ligne.

### Conduite
- Limite : la plus basse entre celle de la section (OpenStreetMap), celle de la courbe (règles actuelles du jeu) et 50 km/h ; 30 km/h en voie partagée ; 15 km/h à l'approche de la croisée de Commerce. Section sans valeur : celle de la section voisine dans le même sens.
- Le segment de la rue des Renards noté 50 km/h est traité à 30 (erreur probable de la carte).
- **Arrêt en bout de quai**, comme sur la ligne 1 : l'avant de la rame s'arrête près du bout du quai dans le sens de la marche (5 m avant, au panneau STOP), jamais au milieu. Le calcul existant est réutilisé avec la longueur réelle de chaque quai.
- **Quais doubles** (Commerce et Hôtel Dieu, 87 m) : deux rames TFS, Incentro ou CAF (36 à 39 m chacune) s'y suivent. Avec un Citadis (46 m), la place manque pour une deuxième rame en gardant ces 5 m : elle attend derrière.
- **Deuxième rame à quai : au choix du conducteur** (consigne du responsable du projet). Si la première va bientôt partir, il peut attendre puis prendre sa place en tête de quai. Sinon il s'arrête derrière et ouvre ses portes, avec un arrêt un peu plus long pour les voyageurs qui attendaient au niveau de la première rame.
  - Joueur : les deux arrêts comptent. Derrière une rame, le repère de précision est placé 2 m derrière elle. Une station desservie de l'arrière n'est pas à refaire en tête, et l'attente due à la première rame n'est pas comptée comme un retard.
  - Trams animés : ils attendent si la première rame a déjà fermé ou ferme ses portes, sinon ils ouvrent derrière.
  - Arrêt allongé : environ 10 s de plus, le temps que les voyageurs de la tête de quai remontent à pied (valeur à ajuster en jouant).
- Les portes s'ouvrent du côté du quai, à gauche pour les quais centraux.

### Croisée de Commerce
- Même règle pour le joueur et pour les trams animés : la première rame qui se présente réserve la croisée et la garde jusqu'au passage de sa queue. Une rame arrêtée en station, portes ouvertes, ne réserve rien.
- « Se présenter » : l'avant atteint le signal situé avant la croisée, ou la rame ferme ses portes si le signal est en bout de quai. À égalité, la plus proche passe. Vers le sud, il n'y a qu'environ 38 m entre le quai des lignes 2 et 3 et la croisée : une rame attend donc à quai, portes fermées, plutôt que de s'arrêter la queue en station.
- Deux rames sur des voies parallèles, sans conflit, passent ensemble.
- Le signal du joueur est fermé quand la croisée est prise, ouvert sinon. Le franchir fermé coûte la pénalité existante ; une collision suit les règles d'accident existantes.
- Le même mécanisme sert rue de Feltre, où la voie nord de la ligne 3 coupe la voie sud de la ligne 2.

### Trams animés
- **Ligne 1 à Commerce** : un tram par sens au plus, qui arrive, dessert son quai, réserve la croisée et repart. Animé seulement quand le joueur est proche. Citadis compris.
- **Tronc commun** : le tram d'en face est, à tour de rôle, de la ligne 2 ou de la ligne 3. Celui de l'autre ligne arrive de sa branche et y repart, avec son numéro, sa couleur et un type de rame de sa ligne.
- **Même sens** : un tram de l'autre ligne au plus précède parfois le joueur sur le tronc. Il s'insère à une distance qui laisse freiner, dessert les stations puis quitte le tronc. Le percuter suit les règles d'accident d'une rame en panne.
- Hors du tronc, rien ne change : un seul tram en face.

### Terminus
- Changement de cabine comme sur la ligne 1. Neustrie et Orvault : tiroir après la station. Gare de Pont-Rousseau : cul-de-sac à trois voies, demi-tour à quai. Marcel Paul : la rame ne va pas au-delà de la station. Elle reste à quai, le conducteur change de cabine, et l'aiguillage en X situé avant la station (10 km/h) sert à changer de voie, à l'arrivée ou au départ selon le quai occupé. Les voies au-delà ne servent qu'au dépôt. Confirmé par le responsable du projet.

### Décor
- Bâtiments, rues, arbres, eau, quais, voies et signaux tirés des deux exports, avec les mêmes règles que la ligne 1.
- Abris par familles : modèle courant (parois à lames vert très sombre, toit plat mince, verrière à deux pans, panneau bleu-vert), Commerce (quatre par quai, toit plat gris très mince, parois de verre) et 50 Otages, Pirmil (trois bandes de tôle ondulée, les deux extérieures relevées, poteaux prolongés en longues tiges au-dessus du toit).
- Poteaux de caténaire noirs entre les voies par défaut, latéraux où les photos le montrent.
- **Lieux modelés à la main, ligne 2** : terminus d'Orvault, Le Cardo et son château d'eau, campus et Petit Port, bords de l'Erdre et quai de Versailles (sedum), cours des 50 Otages, Tour Bretagne (façade sombre, palissade), basilique Saint-Nicolas.
- **Tronc commun** : Commerce (voies affleurantes entre dalles grises, bordures de granit, alignement de grands arbres et façades de pierre à l'ouest, quai est bordé par les bus, mâts d'éclairage gris, Tour Bretagne dans l'axe vers le nord) et sa croisée (portique à quatre mâts), Hôtel-Dieu et sa troisième voie, pont Audibert, place Mangin (carrefour à feux de novembre 2026), pont de Pirmil, station Pirmil, pont de Pont-Rousseau sur la Sèvre (tram, piste cyclable et deux files vers le nord sur un même tablier, pont des Bataillons FFI à côté), gare de Pont-Rousseau.
- **Lieux modelés à la main, ligne 3** : terminus de Marcel Paul (quai central au milieu du bois, giratoire, dépôt et sa grande halle blanche derrière), Sillon de Bretagne (tour à gradins en bandes claires et sombres, portiques rectangulaires à la station, route qui coupe les voies en biais avant le passage) et passage de 60 m sous le centre commercial, suivi de la courbe au pied du parking à étages, Sainte-Thérèse, Viarme et Talensac, viaduc de Trocardière (pont à treillis de 78 m, le tram passe entre les deux poutres reliées en haut par des traverses) et son dépôt (hangar blanc bas, une dizaine de voies de remisage garnies de rames), tunnel de Grande Ouche (48 m, à 59 m après le viaduc, en tranchée des deux côtés ; il passe en biais sous la voie ferrée et son passage à niveau ; cette voie ferrée est absente de l'export et reste à récupérer dans OSM), Les Couëts, terminus de Neustrie (parking blanc à lames verticales et rampe circulaire, loggias jaunes, gare de bus à marquises blanches, retournement en gazon derrière la station).
- Marché et chalets de Noël restent à Commerce et Bouffay, visibles depuis la ligne 2 et la ligne 3 pour la partie proche de Commerce.
- **Voie partagée, rue des Renards** : bitume jusqu'aux rails, bande cyclable en pointillés, terre-plein étroit avec bornes rondes et poteaux entre les voies. Vers le nord, les voitures quittent les rails par la droite avant le giratoire ; vers le sud, un feu les retient avant de les rejoindre.
- **Voie partagée, rue du 19 Mars 1962** : une seule voie partagée à la fois, en dalles de béton, l'autre engazonnée. Vers Neustrie, voitures sur les rails pendant environ 155 m (rue des Venelles à rue des Basses Landes) ; vers Marcel Paul, environ 61 m (giratoire à rue des Basses Landes). Le partage est donc défini voie par voie, avec un début et une fin propres à chaque sens. Poteaux de caténaire sur les trottoirs.
- **Voie partagée, de la rue du Poitou presque jusqu'à Alexandre Vincent** : par portions, définies sens par sens. Vers Marcel Paul : rue du Poitou (233 m), rue des Hauts Pavés après le giratoire de Félix Faure (170 m), boulevard Jean XXIII (236 m). Vers Neustrie : rue des Hauts Pavés (186 m), rue du Poitou (161 m). Entre ces portions, les voitures ont leur propre file à droite des rails ; elles y entrent et en sortent avec flèches et marquages au sol. Bande cyclable à droite des portions des Hauts Pavés et de Jean XXIII. Aux deux entrées de la rue du Poitou, un signal de tram et un feu tricolore pour les voitures alternent : quand l'un ouvre, l'autre ferme.
- Pas de relief général dans la première version (choix confirmé par le responsable du projet) : la carte ne donne pas les pentes. Limite visible rue des Renards, qui descend puis remonte nettement dans la réalité et sera plate dans le jeu. Seuls les ponts, passages et tunnels ont un profil, comme sur la ligne 1.

## Contraintes
- Règles de `CLAUDE.md` : modules natifs sans compilation, pas de GLSL, chemins relatifs, modules de 300 à 1 000 lignes, `?v=` partout.
- Une seule projection pour les trois lignes : mêmes coordonnées qu'aujourd'hui, pour que les voies de la ligne 1 tombent juste à Commerce.
- Les données de chaque ligne ne se chargent que si elle est choisie. Taille visée : au plus celle de la ligne 1 (1,43 Mo, 0,4 Mo compressé), hors tronc commun.
- Le tronc commun est construit une fois et sert aux deux lignes.
- Les exports bruts (28 Mo) ne vont pas dans le dépôt. Le script qui les convertit y va, avec la requête Overpass pour les refaire. Attention : Overpass Turbo préfixe certains identifiants par `_fullGeom`.
- Crédits à compléter : date des extraits, GTFS du 3 décembre 2026, photos consultées comme repères sans être reproduites.

## Étapes, chacune jouable et livrée séparément
1. **Moteur multi-lignes.** Séparer de la ligne 1 ce qui lui est propre (données, lieux, parc, vitesses, voies partagées, textes). Aucun changement visible.
2. **Ligne 2 complète**, tronc commun compris, avec Commerce, la croisée et les trams des lignes 1 et 3.
3. **Ligne 3 complète**, qui reprend le tronc commun.

## Vérification
- Étape 1 : `node test/jeu.mjs` passe ; mêmes images qu'avant à des points fixes de la ligne 1, dans les trois profils graphiques.
- Étapes 2 et 3 : les essais existants tournent sur chaque ligne (trajet complet dans les deux sens, reprise, appareil lent). Essais ajoutés : aucun Citadis sur la 2, règle de la croisée, trams de l'autre ligne sur le tronc, voitures et tram en voie partagée, portes du bon côté.
- Temps de chargement et mémoire au plus 20 % au-dessus de la ligne 1 sur le même appareil.
- Aucune erreur dans la console. Relecture visuelle station par station avant livraison.

## À vérifier sur place ou sur photo (sans bloquer)
Intérieur du passage du Sillon et du tunnel de Grande Ouche : photos absentes ou antérieures à 2015 pour la plupart. Une photo récente remplace la version sobre.

## Laissé au réalisateur
Découpage des fichiers, format des données, façon d'animer plusieurs trams, distances d'insertion, simplification du décor lointain.

## Sources
`research_notes/Lignes 2 et 3 du tramway nantais/` et `reports/Lignes 2 et 3 du tramway nantais.md`.
