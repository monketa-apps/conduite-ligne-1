# Étape 1 : moteur multi-lignes. Plan de réalisation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** le jeu sait charger une ligne parmi plusieurs, sans que rien ne change sur la ligne 1.

**Architecture:** un registre (`js/lignes.js`) dit quelle ligne est choisie et ce qui lui est propre ; `js/donnees.js` devient un aiguillage qui importe les seules données de cette ligne. Le code des lieux modelés à la main de la ligne 1 reste où il est, derrière une condition `L1` : le déplacer changerait l'ordre de construction, donc les tirages au hasard et l'aspect. Une petite ligne d'essai, absente du jeu, prouve que le moteur ne dépend plus de la ligne 1.

**Tech Stack:** Three.js r188 (WebGPURenderer), modules ES natifs, Node 22 et Playwright pour les essais.

**Spec:** `docs/superpowers/specs/2026-12-29-lignes-2-et-3-design.md`

## Global Constraints

- « Aucun changement visible » sur la ligne 1 : ni aspect, ni comportement, dans les trois profils graphiques.
- Règles de `CLAUDE.md` : modules natifs sans compilation, pas de GLSL, chemins relatifs, modules de 300 à 1 000 lignes, `?v=` partout.
- « Une seule projection pour les trois lignes : mêmes coordonnées qu'aujourd'hui. »
- « Les données de chaque ligne ne se chargent que si elle est choisie. »
- Un joueur existant retrouve la ligne 1 et ses réglages : les clés `tram-*` déjà enregistrées gardent leur nom et leur sens.
- Les lignes 2 et 3 restent « Bientôt » et inactives dans le menu.
- `js/` reste à plat : `test/jeu.mjs` lit ce dossier sans sous-dossiers.
- Android : hors du plan, rien à modifier dans `android/`.
- Tout commit qui touche `js/` : nouveaux modules ajoutés à l'importmap de `index.html`, puis `?v=` mis à la valeur donnée par `node test/jeu.mjs`.

## Review Focus

1. Adresse avec une ligne inconnue ou pas encore ouverte (`?ligne=7`, `?ligne=2`, `?ligne=abc`) : la ligne 1 se charge. (Tâche 2)
2. Trajet enregistré qui n'existe pas sur la ligne chargée : le premier trajet de la ligne est pris, au lieu d'un jeu à moitié installé. (Tâche 3)
3. Stockage du navigateur bloqué (navigation privée) : le jeu démarre et le choix de ligne marche, par l'adresse. (Tâche 2)
4. Rame enregistrée absente de la ligne : l'Incentro la remplace, sans effacer le choix fait pour la ligne 1. (Tâche 3)
5. Relance après coupure de la carte graphique sur une autre ligne : on revient sur la même ligne, au même endroit. (Tâche 4)

## Fichiers

| Fichier | Rôle |
|---|---|
| `test/empreinte.mjs` (créé) | compare la ligne 1 de deux dossiers du jeu : scène, conduite, images |
| `test/ligne-essai.js` (créé) | données d'une ligne minuscule, servies seulement pendant les essais |
| `js/lignes.js` (créé) | registre des lignes et ligne choisie ; n'importe rien |
| `js/donnees.js` (réécrit) | aiguillage vers les données de la ligne choisie |
| `js/ligne1-donnees.js` (renommé depuis `donnees.js`) | données OSM et GTFS de la ligne 1, contenu inchangé |
| `js/ligne1-lieux.js` (créé) | tranchée, talus, trémie, périphérique, tronçons partagés, arrière-gare de la ligne 1 |

---

### Task 1: Filet de sécurité

**Files:**
- Create: `test/empreinte.mjs`

**Interfaces:**
- Produces: `node test/empreinte.mjs <dossier de référence> [eco|standard|ultra]` : compare ce dossier au dépôt courant ; code de sortie 0 si tout est identique, 1 sinon avec la liste des écarts. Sans profil : les trois.

- [ ] **Step 1: Figer le hasard et le temps.** Avant le chargement (`addInitScript`) : `Math.random` remplacé par un générateur à graine fixe, date fixée au 15 juin 2026 à 12 h, `localStorage["tram-graph"]` au profil voulu. Une fois `window.__jeu` présent et `#chargement` retiré, les nouvelles images animées sont suspendues (`requestAnimationFrame` sans effet) et le générateur reprend sa graine. En standard et en ultra, attendre que les matières détaillées soient posées avant de mesurer.

- [ ] **Step 2: Relever trois empreintes par dossier.**
  - *Scène* : pour chaque objet affichable, dans l'ordre de `scene.traverse` : type, `visible`, `matrixWorld`, condensé SHA-256 de chaque attribut de géométrie, des matrices d'instances et de la couleur des matières.
  - *Conduite* : pour les 4 trajets (`Babinière|Jamet` et `Beaujoire|François Mitterrand`, sens 1 et 2) : `limiteVoie(s)` tous les mètres, stations, horaires, positions d'arrêt, puis 600 s de pilote automatique au pas de 0,05 s avec `s`, `v`, `score`, `sCroise` toutes les secondes.
  - *Images* : 640 × 360, vues « conducteur » et « suivi », aux stations Babinière, Haluchère, Gare Nord, Commerce, Gare Maritime, Jamet, Lauriers. Comparaison des pixels.

- [ ] **Step 3: Vérifier que l'outil est stable.**

```bash
REF=/tmp/claude-0/s/201893112364/scratchpad/ref; mkdir -p $REF && git archive HEAD index.html js | tar -x -C $REF
node test/empreinte.mjs $REF
```
Attendu : `identique` pour eco, standard et ultra. Un écart ici est un hasard ou un temps mal figé : le corriger avant de continuer, sans ajouter de tolérance.

- [ ] **Step 4: Vérifier qu'il voit une différence.** Dans une copie, passer `TALUS.H` de 5 à 5.1 : attendu, code 1 et écart de scène signalé.

- [ ] **Step 5: Commit** : `git add test/empreinte.mjs`, « Essai : comparer la ligne 1 avant et après ».

### Task 2: Registre des lignes et chargement au choix

**Files:**
- Create: `js/lignes.js`
- Rename: `js/donnees.js` → `js/ligne1-donnees.js` (`git mv`, contenu inchangé)
- Create: `js/donnees.js`
- Modify: `js/ui-menu.js`, `js/main.js`, `index.html`
- Test: `test/jeu.mjs`

**Interfaces:**
- Produces, dans `js/lignes.js` :
  - `LIGNES` : tableau de `{n, couleur, nom, ouverte, nords, ouests, parc, vitesses, vmax}`. Ligne 1 : `couleur:"#007a45"`, nom actuel du menu, `nords:["Babinière","Beaujoire"]`, `ouests:["Jamet","François Mitterrand"]`, `parc` = le tableau `PARC` actuel de `tram.js`, `vitesses:[["Manufacture","Médiathèque",40,30],["Haluchère - Batignolles","Landreau",0,70]]` (de, à, marge en m, km/h ; la première qui convient l'emporte), `vmax:50` (hors de ces sections). Lignes 2 et 3 : `n`, `couleur`, `nom:"Bientôt"`, `ouverte:false`, comme aujourd'hui.
  - `LIGNE_CHOISIE` : l'entrée retenue. Ordre : `?ligne=` de l'adresse, puis `localStorage["tram-ligne"]`, puis 1. Une valeur inconnue ou non ouverte donne 1.
  - `L1` : booléen, `LIGNE_CHOISIE.n===1`.
  - `changerLigne(n)` : enregistre `tram-ligne`, puis recharge la page avec `?ligne=n`, les autres paramètres de l'adresse étant gardés.
  - `cleLigne(nom)` : `nom` sur la ligne 1, `nom+"-"+n` ailleurs.
- `js/donnees.js` exporte toujours `LIGNE, ROUTE, MONDE, FRACHON`, obtenus par `await import("./ligne"+n+"-donnees.js")`.

- [ ] **Step 1: Écrire l'essai « choix de la ligne »** dans `test/jeu.mjs` (avant les deux derniers essais, qui tournent seuls). `ouvrir` reçoit un paramètre `suite=""` ajouté à l'adresse.

```js
for(const q of["","?ligne=7","?ligne=2","?ligne=abc"]){const p=await ouvrir(q);
  assert.equal(await p.evaluate(()=>__jeu.trajet),"Babinière|Jamet|1",q);
  assert.deepEqual(await p.$$eval("#lignes button",l=>l.map(b=>b.disabled)),[false,true,true]);}
```
Plus un cas où `Storage.prototype.getItem` et `setItem` lèvent une erreur : le jeu démarre sur la ligne 1.

- [ ] **Step 2: Lancer** `node test/jeu.mjs`. Le cas du stockage bloqué peut échouer pour une lecture non protégée : la protéger là où elle se trouve. Les autres cas passent déjà et servent de garde.

- [ ] **Step 3: Écrire `js/lignes.js` et `js/donnees.js`**, renommer les données, ajouter les deux nouveaux modules à l'importmap et aux `modulepreload`.

- [ ] **Step 4: Brancher le menu.** `ui-menu.js` importe `LIGNES` et supprime le sien. Clic sur la ligne chargée : étape 2, comme aujourd'hui. Clic sur une autre ligne ouverte : note `sessionStorage["tram-menu"]="2"`, puis `changerLigne(n)`. Dans `main.js`, `demarrer` ouvre alors `ouvrirMenu(2)` au lieu de `ouvrirMenu(0)` et efface la note.

- [ ] **Step 5: Vérifier.** `node test/jeu.mjs` : tous les essais `ok`. `node test/empreinte.mjs $REF` : `identique` trois fois.

- [ ] **Step 6: Commit** : « Registre des lignes et données chargées au choix ».

### Task 3: Parc, trajets, vitesses et couleurs propres à la ligne

**Files:**
- Modify: `js/tram.js`, `js/tram-service.js`, `js/tram-conduite.js`, `js/tram-cabine.js`, `js/city-stations.js`, `js/ui.js`, `js/main.js`
- Test: `test/jeu.mjs`

**Interfaces:**
- Consumes: `LIGNE_CHOISIE`, `cleLigne` (tâche 2).
- Produces: `NORDS`, `OUESTS`, `PARCOURS` gardent leur nom dans `tram-service.js`, tirés du registre. `listeRames()` ne montre que les types de `LIGNE_CHOISIE.parc`.

- [ ] **Step 1: Écrire l'essai « réglages enregistrés »** : avec `tram-trajet="Orvault|Pont-Rousseau|1"`, puis `"n'importe quoi"`, le jeu démarre sur `Babinière|Jamet|1`. Avec `tram-rame="zzz"`, sur le Citadis. Avec `tram-trajet="Beaujoire|François Mitterrand|2"` et `tram-rame="tfs"`, ces deux choix sont repris.

- [ ] **Step 2: Lancer** : attendu, échec des trajets inconnus (`choisirTrajet` sort sans rien installer).

- [ ] **Step 3: `choisirTrajet`** : un parcours inconnu est remplacé par `PARCOURS[0]`, sens 1, départ 0. Les clés `tram-trajet` et `tram-rame` passent par `cleLigne`. Rame par défaut : `citadis` si le parc en a, sinon `incentro`.

- [ ] **Step 4: Lire le registre** au lieu des valeurs écrites en dur :
  - `tram.js` : `PARC` ; destinations de départ des girouettes (`ouests[0]` et `nords[0]`) ; ne construire dans `FLOTTE` que les types du parc ; `composerFile` ne retire la rame du joueur que si elle est dans la liste ; `DEPOTS` et ses rames garées sous `L1`.
  - `tram-conduite.js` : `limiteLigne` parcourt `vitesses`, puis `vmax` ; les 20 km/h d'arrière-gare restent.
  - Couleur : bandeau « LIGNE n » et liste de l'écran de bord (`tram-cabine.js` 197 à 200), `ui.js` 123, panneaux de station (`city-stations.js` 34, 107, 244, 309), variable CSS `--vert`.

- [ ] **Step 5: Vérifier** `node test/jeu.mjs` et `node test/empreinte.mjs $REF` : tout `ok`, `identique`. **Commit** : « Parc, trajets, vitesses et couleurs lus dans le registre ».

### Task 4: Tracé et lieux détachés de la ligne 1

**Files:**
- Create: `js/ligne1-lieux.js`, `test/ligne-essai.js`
- Modify: `js/donnees.js`, `js/city-trace.js`, `js/city-sol.js`, `js/city-voies.js`, `js/city-batiments.js`, `js/city-stations.js`, `js/city-decor.js`, `js/city-arbres.js`, `js/city-ambiance.js`, `js/traffic.js`, `js/tram-service.js`
- Test: `test/jeu.mjs`

**Interfaces:**
- `js/donnees.js` exporte aussi `LIEUX`, importé de `./ligne<n>-lieux.js` : `{tranchee, talus, tremie, periph, partages, arriereGare}`. Toute entrée peut être `null`, sauf `partages` (`[]`) et `arriereGare` (obligatoire).
  - `tranchee`, `talus`, `tremie`, `periph` : valeurs actuelles de `CUT`, `TALUS`, `SOUT` (sans `cum`), `PERIPH`.
  - `partages` : `[{voie, autre, zones}]`, où `voie` et `autre` sont `"aller"`, `"retour"`, `"hA"`, `"tA"`, `"hR"` ou `"tR"` et `zones` garde le format actuel de `PARTAGES`. Ligne 1 : `[{voie:"tA",autre:"hR",zones:[[1040,1150,1050,1119,1000,1168],[1430,1554,1464,1537,1412,1602]]}]`.
  - `arriereGare` : `{repere, aller, retour}`, valeurs actuelles de `REPERE_GARE`, `NORD_A`, `RET_AV`.
- `MONDE.res` : `hA`, `tA`, `hR`, `tR`, `gare`, `i` peuvent manquer (ligne sans branche). `BR` ne contient que les voies présentes, `RESEAU` aussi.
- `city-trace.js` garde tous ses exports, avec les mêmes noms et signatures ; `PARTAGES` devient la liste avec ses voies résolues : `[{voie, autre, zones}]`, où `voie` et `autre` sont des objets `chemin`.

- [ ] **Step 1: Écrire la ligne d'essai.** `test/ligne-essai.js` exporte `LIGNE, ROUTE, MONDE, FRACHON, LIEUX` : deux voies parallèles à 3,4 m, 1 600 m avec une courbe de 60 m de rayon, 4 stations (« Nord », « Commerce », « Place », « Sud »), un seul parcours `Nord|Sud`, une rue partagée de 150 m avec une file de voitures, une rue qui traverse, 6 bâtiments, tous les autres tableaux de `MONDE` et `ROUTE` vides, lieux à `null`. La station « Commerce » vérifie qu'un lieu de la ligne 1 n'apparaît pas sur la seule foi de son nom.

- [ ] **Step 2: Écrire l'essai « ligne d'essai ».** Playwright intercepte `js/lignes.js` pour y ajouter `{n:9, couleur:"#e30613", nom:"Essai", ouverte:true, nords:["Nord"], ouests:["Sud"], parc:["incentro","tfs"], vitesses:[], vmax:50}`, et sert `test/ligne-essai.js` pour `ligne9-donnees.js` et `ligne9-lieux.js`. Vérifier :
  - `?ligne=9` charge sans erreur, `ligne1-donnees.js` n'est jamais demandé ;
  - les 4 stations sont desservies dans chaque sens, changement de cabine compris, à 50,5 km/h au plus, et 40,5 km/h au plus dans la courbe de 60 m ;
  - ni Citadis dans le menu, dans `TOUTES`, en face, ni en panne après 30 tirages ;
  - avec `tram-rame="citadis"`, la rame est l'Incentro et la clé `tram-rame` n'est pas modifiée ;
  - une voiture passe sur les rails du tronçon partagé (`dansPartage` vrai) ;
  - clic sur l'autre ligne dans le menu : rechargement, puis étape 2 affichée ;
  - reprise après coupure en station 2 : même ligne, même `k`.

- [ ] **Step 3: Lancer** : attendu, échec au chargement.

- [ ] **Step 4: Tracé.** Créer `ligne1-lieux.js` par déplacement des valeurs. Dans `city-trace.js`, sans lieu correspondant : `hTalus`, `talus`, `tranchee`, `profTunnel` renvoient 0, `dansTalus` et `dansTranchee` renvoient `false`, `surAxe` renvoie `[1e9,0]`. `auDessusDuVide` renvoie `false` si `FRACHON` est `null`. `lisserVoie` ne fixe les raccords que si `MONDE.res.i` existe. `voiesDe` renvoie les voies principales quand la ligne n'a qu'un parcours.

- [ ] **Step 5: Lieux modelés à la main.** Passer sous `if(L1)` les blocs qui portent un nom de lieu ou des coordonnées de la ligne 1 :
  - `city-sol` : trémie, Frachon, remblai, périphérique, parking (231) ;
  - `city-voies` : teintes de `solVoie` (ailleurs, la teinte par défaut `0x78726a`), `REELS` ;
  - `city-batiments` : mezzanine de la gare, parc-relais, château, corolles et abris de Commerce ;
  - `city-stations` : `QUAI_LOIRE`, types « commerce », « haluchere », « gare », « mediatheque », Chantiers Navals, teintes et panneaux des branches ;
  - `city-decor` : Haluchère, pont sur l'Erdre, quai sur pilotis, `LOIRE`, dépôts, passerelle ;
  - `city-arbres` : boulevard de Stalingrad, esplanade, grue, détails relevés sur la ligne ;
  - `city-ambiance` : lampes et sapins de lieux nommés.

  Ce que d'autres modules importent garde sa forme, vide : `LOIRE={lampes:[],rue:[]}` complété des champs réellement lus, `DESSINS={p1:[],rues:[],remplace:()=>false}`. Les boucles sur `BR` ne parcourent que les voies présentes. Ne changer ni l'ordre des blocs ni aucun tirage au hasard.

- [ ] **Step 6: Voie partagée.** `dansPartage`, `partageDe` (`traffic.js` 360 à 371) et les plots (`city-stations.js` 201 à 210) parcourent `PARTAGES` au lieu de `BR.tA` et `BR.hR`. Le partage propre à chaque sens viendra à l'étape 3 du projet.

- [ ] **Step 7: Vérifier.** `node test/jeu.mjs` : tout `ok`. `node test/empreinte.mjs $REF` : `identique` trois fois. Contrôle : `grep -nE "arret\(\"" js/*.js`, chaque ligne trouvée est sous `L1` ou dans une fonction appelée sous `L1` (`arret` renvoie 0 pour un nom inconnu : hors de `L1`, le lieu se poserait à la première station).

- [ ] **Step 8: Commit** : « Tracé et lieux de la ligne 1 détachés du moteur ».

### Task 5: Contrôle final et notice

**Files:**
- Modify: `CLAUDE.md` (partie 3), `README.md`

- [ ] **Step 1: Notice.** Dans `CLAUDE.md` : rôle de `lignes.js`, `donnees.js`, `ligne<n>-donnees.js`, `ligne<n>-lieux.js`, règle « un lieu de la ligne 1 se place sous `L1` », et l'essai `test/empreinte.mjs`. Dans `README.md` : une phrase sur `test/empreinte.mjs`.
- [ ] **Step 2: Poids et durée.** Temps jusqu'à `window.__jeu` (médiane de 5 chargements, en alternant les deux dossiers) et mémoire JavaScript : au plus 5 % au-dessus de la référence.
- [ ] **Step 3: Relecture à l'œil** des images de la ligne 1 et d'une image de la ligne d'essai ; aucune erreur dans la console.
- [ ] **Step 4: Commit et envoi** sur `claude/magical-ride-tiig5s`. Pas de demande de fusion sans accord.

## Reste à faire avant d'ouvrir la ligne 2 (relevé à la relecture finale)

1. Manifestation : ses deux stations sont écrites en dur (`traffic.js`, « Gare Nord » et « Médiathèque ») ; ailleurs elle n'a jamais lieu. Les lire dans le registre.
2. Trémie et périphérique : les zones de recherche sont celles de la ligne 1 (`profTunnel` et `auDessusDuVide` dans `city-trace.js`, plantation dans `city-arbres.js`). Les calculer d'après les données.
3. Aide : « Au terminus Jamet ou François Mitterrand » (`index.html`) à remplir selon la ligne.
4. Écran de chargement : « ligne 1 » s'affiche un instant sur toute ligne ; texte neutre.
5. Vitesses : un nom de station mal écrit dans `vitesses` passe inaperçu ; le vérifier dans `test/jeu.mjs`.
6. Rame préférée : la reprendre d'une ligne à l'autre quand elle y circule.
7. Couleurs des lignes 2 et 3 : prendre celles du document de conception.
