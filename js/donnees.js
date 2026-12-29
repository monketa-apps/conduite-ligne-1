/* les données de la ligne choisie, et d'elle seule */
import {LIGNE_CHOISIE} from "./lignes.js";
const de=quoi=>import("./ligne"+LIGNE_CHOISIE.n+"-"+quoi+".js");
export const [{LIGNE,ROUTE,MONDE,FRACHON},{LIEUX}]=await Promise.all([de("donnees"),de("lieux")]);
