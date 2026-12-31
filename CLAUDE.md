# Conduite de la ligne 1 — Guide d'Architecture & Règles (Claude Code)

Simulateur de conduite 3D de la ligne 1 du tramway de Nantes (Naolib / GTFS + OpenStreetMap), jouable sur navigateur mobile, application Android et PC (avec ou sans carte graphique dédiée).

## 1. Stack Technique (Ne pas modifier)

- **Moteur 3D** : Three.js r188 chargé via `<script type="importmap">` dans `index.html`.
- **Rendu** : `THREE.WebGPURenderer` (avec initialisation asynchrone `await renderer.init()`, boucle `renderer.setAnimationLoop(...)` et fallback WebGL 2 natif automatique pour les appareils anciens/mobiles).
- **Shaders & Matériaux** : Utiliser exclusivement les matériaux PBR natifs de Three.js (`MeshStandardMaterial`, `MeshPhysicalMaterial`, `MeshLambertMaterial`) ou TSL (Three Shading Language). Interdiction stricte d'écrire du `ShaderMaterial` / GLSL brut (incompatible avec WebGPU/WGSL).
- **Architecture** : Vanilla JavaScript en ES Modules natifs (`js/*.js`). Aucun bundler ni compilation requise (pas de Vite, Webpack, Node.js, TypeScript ou React).
- **Déploiement** : Direct sur GitHub Pages (`monketa-apps.github.io/conduite-ligne-1/`) et empaqueté dans `android/`. Tous les chemins d'import doivent être strictement relatifs (`./js/...`).

## 2. Cibles Matérielles & Profils Graphiques Adaptatifs

Le moteur détecte automatiquement le matériel au démarrage (via `navigator.gpu?.requestAdapter()` / `adapter.info`, avec repli sur le backend actif de `renderer` et `navigator.hardwareConcurrency`) et permet aussi un choix manuel (Auto / Éco / Standard / Ultra) :

1. **Low — Mobile / Android WebView / Mode « Économie batterie »**
   - `pixelRatio` plafonné (1.0 à 1.5 max).
   - Pas d'ombres temps réel (`shadowMap.enabled = false`).
   - Textures procédurales Canvas 512px, `anisotropy = 2`, pas de `normalMap` ni `roughnessMap` séparées (`MeshLambertMaterial` ou `MeshStandardMaterial` léger).
   - Géométries fusionnées (`InstancedMesh` / `mergeGeometries`) pour limiter les draw calls.
2. **Medium — PC sans GPU dédié (iGPU Intel UHD / Iris / Radeon intégré)**
   - `pixelRatio` plafonné à 1.5.
   - Ombres légères uniquement pour la rame principale si fluide.
   - Textures procédurales 1024px, `anisotropy = 4`, `MeshStandardMaterial` avec `roughnessMap` mais sans `normalMap`.
3. **High — PC avec GPU dédié (NVIDIA / AMD / Apple Silicon Pro-Max)**
   - `pixelRatio` natif complet (jusqu'à 2.0).
   - Ombres douces haute résolution (`PCFSoftShadowMap`) sur la rame, les caténaires et les bâtiments proches.
   - Textures procédurales PBR 2048px, `anisotropy = 16` (`map` + `normalMap` générée par filtre de Sobel + `roughnessMap`), `MeshPhysicalMaterial` (`clearcoat` sur carrosserie et vitres) et reflets dynamiques par temps de pluie.

## 3. Organisation Modulaire (`js/`)

Le code est découpé en modules ES autonomes (~300 à 1 000 lignes max chacun) :

- `index.html` : Structure HTML, CSS du HUD, importmap Three.js r188 et chargement de `./js/main.js`.
- `js/state.js` : État global partagé (`gameState` : vitesse, position sur voie, rame choisie, météo, heure, score, profil graphique, références scène/caméra). Ne doit importer aucun autre module du projet (zéro import circulaire).
- `js/lignes.js` : registre des lignes (couleur, terminus, parc de rames, vitesses) et ligne choisie (`?ligne=`, puis dernier choix, sinon la 1). Une seule ligne est chargée ; en changer recharge la page. N'importe aucun module.
- `js/donnees.js` : charge les deux fichiers de la ligne choisie, `ligne<n>-donnees.js` (carte OpenStreetMap, stations, horaires) et `ligne<n>-lieux.js` (tranchée, talus, trémie, périphérique, voies partagées avec les voitures, arrière-gare ; `null` pour ce que la ligne n'a pas).
- Un lieu modelé à la main de la ligne 1 se place sous la condition `L1` : une station de même nom peut exister sur une autre ligne (Commerce).
- `js/audio.js` : Système WebAudio (gong, roulement sur rails, sons moteurs Citadis / Incentro / CAF / TFS, ouverture/fermeture des portes, alertes).
- `js/textures.js` : Génération procédurale via Canvas 2D et mise en cache (`Map`) des textures et matériaux PBR réalistes (façades nantaises tuffeau/moderne, pavés granit, plateforme engazonnée des voies, asphalte réactif à la pluie, acier des rails, livrées et vitres des rames), `PMREMGenerator` IBL et `disposeTextures()`. Une matière d'origine reçoit `userData.pbr` (famille) ; `habiller()` lui substitue sa version réaliste en Standard et en Ultra.
- Sol des voies pavées : une seule couleur, `PAVE_VOIE` (`js/textures.js`), et des UV qui suivent les rails (`uvPaves`). En Standard et en Ultra, le pavé est dessiné pierre par pierre par `pavesPBR` (dalle de 2,40 m, aucune photo) ; ballast et gazon par `ballastHerbe`, en écarts de teinte multipliés à la couleur du sol (genres 5 et 4), lus par `sansRepetition()`. En Ultra, `creuser()` leur donne un vrai creux (décalage selon le regard et ombre du soleil), d'après l'image `hauteurs`. Le goudron aux croisements est découpé au contour de `ROUTE.sol` par `goudronner()` (`js/city-voies.js`) : ne pas reposer de dalle par-dessus.
- Un poteau ou un mât se dessine dans `poteau(p, …)` (`js/textures.js`) : il peut ainsi être renversé par une rame.
- `js/city.js` : Données OpenStreetMap, bâtiments nantais avec mapping UV réaliste (1 étage ≈ 3,2 m), voirie, voies ferrées, aiguillages, poteaux LAC/caténaires, stations GTFS Naolib, éclairage et effets météo.
- `js/facades.js` : façades des bâtiments ordinaires là où la carte a été relevée (ligne 1 de Chantiers Navals à Moutonnerie, ligne 2 d'Aimé Delrue à Motte Rouge ; `js/ligne<n>-facades.js`, produits par `node outils/facades.mjs <n> <exports>`, à ne pas modifier à la main) : style selon l'usage (`GENRES`), travées et étages entiers, boutiques à leur place. Ailleurs, l'ancienne façade reste. Un mur caché par un voisin n'est pas dessiné. Le CHU a sa façade (`hopital`) et son bloc central en croix (`LIEUX.chu`, `croixHopital`). Les sept images sont les couches d'un tableau de textures (`STYLES`, `facadePBR` dans `js/textures.js`), en 1024 points au plus, même en Ultra, pour la mémoire graphique ; la couche est inscrite dans u, 1024 par couche.
- `js/tram.js` : Modèles 3D des rames (Citadis, Incentro, CAF, TFS), cabine conducteur intérieure, changement de cabine aux terminus (Jamet / François Mitterrand / Babinière / Beaujoire / Ranzay), physique traction/freinage/urgence et portes.
- `js/tram-tfs.js` : rame TFS modelée dans Blender (`modeles/tfs/tfs-eco|standard|ultra.glb`, un fichier par profil graphique), lue une fois le menu affiché. Elle remplace la TFS dessinée par `js/tram.js`, qui reste en secours si le fichier manque.
- `js/tram-tfs-cabine.js` : vue conducteur dans la cabine de la TFS modelée (aiguille, afficheur, touches, manette, rétroviseurs, essuie-glace). Les autres rames gardent les cabines de `js/tram-cabine.js`.
- `js/tram-citadis.js` : rame Citadis modelée (`modeles/citadis/`, un fichier par profil graphique). En Ultra, seule la rame conduite a les images 4K (`modeles/citadis/4k/`, environ 1 Go de mémoire graphique) ; jamais sur écran tactile ni sous 8 Go de mémoire.
- `js/tram-citadis-cabine.js` : pupitre de la Citadis modelée (terminal tactile, cadrans, caméras latérales, manette, essuie-glace) et écrans du salon, redessinés à chaque arrêt.
- `js/personnages.js` : tous les personnages (quais, salons, manifestants, ouvriers, pompiers), dessinés en instances à partir de `modeles/personnages/personnages-eco|standard.glb` (sources dans `source/`). Les gestes sont dans `GESTES` et `POSES` : on place la main, le coude et le poignet suivent.
- `js/vegetation.js` : toute la végétation (arbres, buissons, haies, fleurs, bois), rangée par secteurs de 250 m et dessinée en `InstancedMesh`, un par forme. Une seule forme par plante, sans niveaux de détail (mesuré : 6 % des triangles de l’image au mieux). Distances d'affichage par profil et par type dans `DISTANCES` ; disparition en fondu tramé, matière opaque. Planter avec `planter()` / `planterArbre()` avant `pousser()`.
- `js/voitures.js` : tous les véhicules routiers (SUV et compacte en alternance, camionnette, bus, car, pompiers, mini-pelle ; registre `TYPES`), dessinés en `InstancedMesh` avec trois niveaux de détail par véhicule. Modèles dans `modeles/voiture/` (`<nom>-standard|eco|loin.glb`), faits avec Sculta par `modeles/voiture/source/*.mjs` ; `loin.mjs` refait les versions du lointain. Ne plus dessiner de véhicule à la main ailleurs : `garerVoiture`, `circuler` et `suivre` suffisent.
- `js/traffic.js` : Signalisation tramway (R17 barre horizontale/verticale, losange orange, « ! » bleu clignotant), voie unique, imprévus (piétons, voitures, travaux, rame en panne, manifestation).
- `js/city-abris.js` : stations des lignes autres que la 1, d'après les abris relevés sur la carte (abri à lames, abri de verre, longue couverture, halle de Pirmil), barrières et panneaux.
- `js/city-ligne2.js` : lieux propres à la ligne 2 (abords, Pirmil, croisée et quais de la ligne 1 à Commerce, Tour Bretagne, monuments, ponts). Ses réglages au mètre (sols, mâts, quais) sont dans `js/ligne2-lieux.js`.
- `js/ligne2-sols.js` : sols de la ligne 2 (route, trottoir, pelouse, plateforme, bordures) en polygones qui ne se recouvrent jamais, et relief. Fichier produit par `python3 outils/sol.py 2 <mnt.csv>` (modèle numérique de terrain de Nantes Métropole, Licence Ouverte) : ne pas le modifier à la main, ne pas redessiner de sol par-dessus.
- `js/relief.js` : relief de la ligne 2. Tout le jeu se calcule à plat ; la carte graphique monte ou descend chaque point au dessin. Un nouveau sol passe par `tri()`/`quad()` pour être recoupé sur la grille ; la ligne 1 n'a pas de relief.
- `js/city-peniches.js` : péniches habitées de l'Erdre, dessinées à la place des « bâtiments » relevés sur l'eau.
- `outils/retouches.py` : points de contour retirés de la carte à la demande (avancée de la rive droite, bout de route du quai de l’Erdre) ; `outils/osm.py` les applique.
- `js/circulation.js` : ligne 2 seulement. Trams des lignes 1 et 3 au centre, croisées de Commerce et de la rue de Feltre (premier arrivé, premier servi), quais de deux rames. Les autres modules l'appellent par `gameState.circ?.`, absent sur la ligne 1.
- `js/accidents.js` : Déraillement (plus de 10 km/h au-dessus de la limite au milieu d'une courbe, contrôlé dans `js/tram-conduite.js`, choc à 20 km/h ou plus), collisions en chaîne (la rame déraillée renverse les `POTEAUX`, pousse les véhicules, fait dérailler les autres rames), secousses, intervention des pompiers et fenêtre « Game over ». Les rayons et vitesses des courbes sont dans `js/city-trace.js` (`SEUILS`, `courbes`).
- `js/ui.js` : Contrôles HUD (manipulateur traction/frein tactile et clavier, boutons portes/gong/vue/aide, menus de prise de service, bandeau d'alerte).
- `js/main.js` : Initialisation asynchrone de `WebGPURenderer`, détection du profil matériel, gestion du redimensionnement et boucle `setAnimationLoop`.

## 4. Règles de Développement & Qualité

- **Préserver l'existant** : Ne jamais supprimer ou casser les fonctionnalités déjà en place (mode Économie batterie, commandes clavier `↑` `↓` `Espace` `A` `Z` `E` `R` `Échap`, contrôle tactile mobile, changement de cabine aux terminus, crédits Naolib/OSM).
- **Gestion mémoire** : Toujours libérer les géométries, matériaux et textures (`dispose()`) lors du changement de profil graphique ou de service.
- **Vérification systématique** : Après toute modification, tester via un serveur HTTP local (`python -m http.server` ou `npx serve`) et vérifier l'absence totale d'erreurs console (JS, imports ES Modules, WebGPU/WGSL).
- **Modèles 3D des rames** : dans `modeles/` ; pour en créer ou en modifier un, suivre `.claude/skills/modele-rame-3d/SKILL.md`.
- **Ne rien changer sans le vouloir** : `node test/empreinte.mjs <dossier du jeu de référence> [eco|standard|ultra]` compare la ligne 1 (objets, conduite, images) à une version de référence.
- **Numéro de version** : dès que `js/` change, `node test/jeu.mjs` donne le nouveau `?v=` à mettre partout dans `index.html` (sinon les navigateurs mélangent anciens et nouveaux fichiers).
