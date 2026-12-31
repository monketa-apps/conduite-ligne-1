/* la ville : les modules du décor, l'un après l'autre (chacun s'appuie sur les précédents) */
import {LIGNE_CHOISIE} from "./lignes.js";
await import("./city-sol.js");
await import("./city-voies.js");
await import("./city-batiments.js");
await import("./city-stations.js");
await import("./city-decor.js");
if(LIGNE_CHOISIE.n===2)await import("./city-ligne2.js");
await import("./city-arbres.js");
