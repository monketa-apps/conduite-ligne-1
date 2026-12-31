/* état partagé par tous les modules ; ce fichier n'en importe aucun.
   Chaque valeur est posée par le module indiqué, au moment où il est chargé. */
export const gameState={
  /* city-trace.js */
  REPERE_GARE:undefined,
  aller:undefined,   // voie de notre rame
  retour:undefined,   // voie de la rame d'en face
  LONG:undefined,   // longueur du trajet (m)
  sStop:undefined,   // position des stations
  cote:undefined,
  /* main.js */
  rendu:undefined,   // moteur de rendu
  scene:undefined,   // la scène
  camera:undefined,   // la caméra
  GAREES:undefined,
  soleil:undefined,
  TACTILE:undefined,   // écran tactile
  eco:undefined,   // mode économie de batterie
  niveau:undefined,   // niveau de qualité automatique
  /* tram-cabine.js */
  chauffe:Promise.resolve(),   // préparation de la cabine en tâche de fond : ce qu'elle lit n'est libéré qu'après
  saison:Math.floor(((new Date().getMonth()+1)%12)/3),   // 0 hiver, 1 printemps, 2 été, 3 automne
  /* textures.js */
  RETOUCHE:undefined,
  SOL:undefined,
  CALQUE:undefined,
  cadreDe:undefined,
  /* city-stations.js */
  attentes:undefined,
  sens:undefined,   // sens du trajet (1 ou 2)
  cibleGare:undefined,
  /* city-arbres.js */
  unique:undefined,
  sigTram:undefined,   // signaux du tram
  /* tram.js */
  rame:undefined,   // la rame choisie
  croise:undefined,   // le modèle de la rame d'en face
  panne:undefined,   // la rame en panne
  pliage:undefined,
  sCroise:undefined,   // position de la rame d'en face
  /* tram-conduite.js */
  noms:undefined,   // noms des stations
  dernier:undefined,   // numéro du terminus
  E:undefined,   // notre rame : s position de l'avant (m), v vitesse (m/s), a accélération, cmd manipulateur, k station visée, t heure de service, score, pax voyageurs
  mult:undefined,   // accélération du temps
  vue:undefined,   // vue affichée
  evt:undefined,   // imprévus
  bord:undefined,
  tMsg:undefined,
  depart:undefined,   // [station, sens] de la prise de service, pour recommencer
  /* tram-cabine.js */
  zoom:undefined,
  libre:undefined,
  enChauffe:undefined,
  instant:undefined,
  cabine:undefined,
  majCabine:undefined,
  /* ui.js */
  sQuai:undefined,
  image:undefined,
  cadrer:undefined,
  ouvrirDialogue:undefined,
  enPause:undefined,
  /* audio.js */
  son:undefined,
  /* accidents.js */
  accident:undefined,   // déraillement, chocs, pompiers
  /* traffic.js */
  trafic:undefined,   // circulation automobile
  /* tram-service.js */
  liberer:undefined,
  titreAide:undefined,
  pretGare:undefined,
  basculer:undefined,
  toutLeMonde:undefined,
  entrerGare:undefined,
  changerCabine:undefined,
  Q:undefined,   // la rame d'en face
  DUREE_QUAI:undefined,
  enFaceT:undefined,
  repereContre:undefined,
  placerCroise:undefined,
  majCroise:undefined,
  nord:undefined,
  ouest:undefined,
  /* circulation.js (ligne 2) */
  circ:undefined,   // trams des lignes 1 et 3, croisées, quais de deux rames
  /* ui-menu.js */
  enService:undefined,
  /* lots.js */
  lotir:undefined,
  lotirSignaux:undefined,
  delotir:undefined,
};
