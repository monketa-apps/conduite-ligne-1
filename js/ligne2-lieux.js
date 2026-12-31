/* ligne 2 : ce qui complète la carte, relevé à la main */
import {MONDE} from "./ligne2-donnees.js";

const[[[d1,f1]],[[d2,f2],[d3,f3]]]=MONDE.partages;   // en mètres sur chaque voie, de Boissière à Santos Dumont
export const LIEUX={tranchee:null,talus:null,tremie:null,periph:null,parvis:null,corolles:null,
  /* rue des Renards : les deux sens partagés, avec leur terre-plein à plots, puis le seul sens vers Pont-Rousseau */
  partages:[{voie:"aller",autre:"retour",zones:[[d1,f1,d1+28,f1-28,d1,f1]]},{voie:"retour",autre:"aller",zones:[[0,0,0,0,d2,f2],[0,0,0,0,d3,f3]]}],
  /* Orvault : la liaison entre les deux voies de l'arrière-gare fait partie des voies relevées */
  arriereGare:{repere:MONDE.gare,aller:[],retour:[]}};
