/* ligne 2 : ce qui complète la carte, relevé à la main */
import {MONDE} from "./ligne2-donnees.js";
import {FACADES} from "./ligne2-facades.js";
import {SOLS,PONTS,RELIEF} from "./ligne2-sols.js";

const[[[d1,f1]],[[d2,f2],[d3,f3]]]=MONDE.partages;   // en mètres sur chaque voie, de Boissière à Santos Dumont
const ENROBE=0x5c5c5e,PAVE=0x8b8883,PAVE_BRUN=0x83786c,PAVE_BEIGE=0xa89d8a,PAVE_FONCE=0x6e6d6b,BETON=0x96938b,DALLE=0xa7a194,BRUN=0x857a6c,GRIS=0x8a8a86,GRANIT=0x8e8d8a,CLAIR=0xb3aa98,GAZON=0x587a38,SEDUM=0x6d7a44;
/* la carte s'arrête à 200 m de Commerce : la ligne 1 continue vers Médiathèque (tracé de ligne1-donnees.js) */
{const coder=p=>{let x=0,y=0;return p.flatMap(q=>{const u=Math.round(q[0]*100),v=Math.round(q[1]*100),d=[u-x,v-y];x=u;y=v;return d;});};
  const fin=i=>{let x=0,y=0;const r=MONDE.rails[i],n=[];for(let k=0;k<r.length;k+=2)n.push([(x+=r[k])/100,(y+=r[k+1])/100]);return n;};
  MONDE.rails.push(coder([fin(46).pop(),[-213.8,1678.3],[-231.5,1695.9],[-260.4,1728.8],[-289.1,1758],[-320.1,1784.8],[-353.8,1809.4],[-393,1833.5]]),
    coder([[-390,1835.4],[-349.1,1810.3],[-314.2,1784.3],[-284.6,1758.3],[-258.1,1731],[-230.1,1699.1],[-212.3,1681.2],fin(41)[0]]));}
if(PONTS)MONDE.tabliers=PONTS;
/* le CHU (Hôtel-Dieu) : la carte n'en donne que l'emprise ; le socle a trois étages, la croix treize, 42 m (photo de Wikimedia Commons, article de Wikipédia) */
MONDE.bat[4131][0]=10.2;
export const LIEUX={facades:FACADES,
  chu:{h:42,pignons:[0,3,6,9],contour:[[63,1823],[79,1826],[65,1912],[125,1922],[121.7,1941.7],[51,1929.6],[33,2039],[15.2,2036],[33.2,1926.6],[-13.3,1918.7],[-10,1899],[49,1909]]},
  sols2D:SOLS,altitudes:RELIEF,tranchee:null,talus:null,tremie:null,periph:null,parvis:null,corolles:null,
  /* rue des Renards : les deux sens partagés, avec leur terre-plein à plots, puis le seul sens vers Pont-Rousseau */
  partages:[{voie:"aller",autre:"retour",zones:[[d1,f1,d1+28,f1-28,d1,f1]]},{voie:"retour",autre:"aller",zones:[[0,0,0,0,d2,f2],[0,0,0,0,d3,f3]]}],
  /* Orvault : la liaison entre les deux voies de l'arrière-gare fait partie des voies relevées */
  arriereGare:{repere:MONDE.gare,aller:[],retour:[]},
  /* ce qui suit est en mètres le long du sens vers Orvault, d'après les photos et OpenStreetMap (research_notes/) */
  /* sol de la voie : [jusqu'à, couleur], le relief de chaque couleur est dans textures.js */
  sols:[[56,DALLE],[64,GAZON],[70,DALLE],[96,GAZON],[102,DALLE],[140,GAZON],[486,ENROBE],[582,BRUN],[882,PAVE],[955,BETON],[1205,BETON],[1560,BRUN],[2060,ENROBE],[2258,BETON],[2560,ENROBE],[2900,BETON],[2985,ENROBE],
    [3560,GRANIT],[4080,CLAIR],[4289,PAVE_BRUN],[4487,SEDUM],[4491,CLAIR],[4591,SEDUM],[4615,CLAIR],[4647,SEDUM],[6500,BETON],[7560,GRIS],[8690,BETON],[9400,PAVE_BEIGE],[9775,BETON],[10010,PAVE_FONCE],[11610,BETON],[12000,PAVE_BEIGE]],
  /* tronc commun et Commerce, pour circulation.js : numéros des tronçons de MONDE.rails mis bout à bout ; quais de la ligne 1 : là où s'arrête l'avant */
  circulation:{L3N:[[22],[12,7,8,6,10]],L3S:[[11,9,2,3],[26,27]],L1O:[31,45,36,42,46,48],L1E:[49,41,39,37,32],commerce:[-20,1562],feltre:[-128,1324],quaiO:[-137.6,1627.8],quaiE:[-60,1584.2]},
  /* bâtiments modelés dans city-ligne2.js : château d'eau du Bout des Landes, Petite Gare */
  modeles:[[-1964,-3970,25],[423.6,3830,12]],
  /* long « bâtiment » de la carte au bord de l'eau : trois péniches à la file [x, z, décalage] */
  quaiPeniches:[[140.6,359.3,-.9,.1]],
  /* revêtement des voies voisines : [x, z, rayon, couleur] ; Commerce et rue de Feltre, Pont-Rousseau */
  autresVoies:[[-60,1480,330,GRANIT],[450,3870,90,DALLE]],
  toitsModeles:[[-108,1615,42]],   // abris de la ligne 1 à Commerce
  herbeEntre:[[8222,8296],[8905,8982]],
  /* ville : dallage et enrobé jusqu'aux façades ; ailleurs, une bande de trottoir de chaque côté [de, à, largeur, couleur] */
  abords:[[0,60,12,0xa7a194],[0,600,14,0x99958b],[600,955,36,0x77766f],[1210,2060,30,0x99958b],[2262,2900,36,0x99958b],[2900,3560,36,GRANIT],[3560,4060,36,CLAIR],[4060,6500,30,0x99958b],[6500,11860,4.5,0x99958b]],
  /* le quai de l'Erdre est pavé jusqu'à l'eau : [de, à, largeur, couleur] */
  quai:[3800,4720,60,CLAIR],
  /* mâts : [de, à, écart] sur le côté dans les courbes de Pirmil et à Pont-Rousseau, aucun sous la halle de Pirmil */
  matsDeCote:[[0,150,2.6],[738,880,2.6]],sansMat:[[652,738]],
  /* du nord au sud sur la carte : Pirmil, Sèvre, Audibert */
  ponts:[{piles:[1015,1075,1135],portee:60,arc:2,largeur:9,epais:4.5,fer:0x33393c},{piles:[511,536],portee:25,arc:.2,largeur:16,epais:1.2,fer:0xb9bcb6},{piles:[2122,2170],portee:48,arc:2.4,largeur:15,epais:6,fer:0x1f2426}],
  /* halle de Pirmil : contour de la carte ; écarts mesurés depuis notre voie */
  halles:[{nom:"Pirmil",s0:659.2,s1:726.2,droite:[3,10.6],milieu:[-6.8,3,666.3,714.4],gauche:[-14.4,-7]}],
  /* largeur des quais quand elle dépasse l'abri [vers Orvault, vers Pont-Rousseau] */
  quais:{"Pirmil":[8.1,8.6],"Le Cardo":[5.8,6.2],"Commerce":[5.8,5.8],"Place du Cirque":[5.2,5.2],"50 Otages":[5.4,5.2]},
  /* quais ouverts sur la rue : ni barrière ni caisson */
  ouverts:["Pirmil","Le Cardo","Commerce","Place du Cirque","50 Otages","Saint-Mihiel","Gare de Pont-Rousseau"],
  solQuais:{"Gare de Pont-Rousseau":0xa7a194,"Pirmil":PAVE,"Commerce":GRANIT,"Place du Cirque":CLAIR,"50 Otages":CLAIR,"Saint-Mihiel":PAVE_BRUN,"Orvault Grand Val":0xa7a194,"Le Cardo":0xa7a194}};
