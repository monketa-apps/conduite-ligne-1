/* toute la végétation : rangée par secteurs de 250 m, comme la ville, puis triée plante par plante selon la distance ; un appel de dessin par forme pour toute la ligne */
import {gameState} from "./state.js";
import {THREE,T,reglage} from "./outils.js";
import {ASPHALTE} from "./city-trace.js";
import {surFerG} from "./city-voies.js";
import {BOITE} from "./textures.js";

/* en mètres : haute qualité jusqu'à, qualité réduite jusqu'à, masquée à ; rien ne change d'un coup : voir fondu */
const DISTANCES={grand:[80,400,500],petit:[60,250,350],buisson:[40,120,180],haie:[60,180,250],fleur:[15,40,60],herbe:[15,30,40],bois:[100,500,700]};
/* l'éco et le standard masquent plus tôt ; la plante s'efface alors sur le dernier cinquième */
const PORTEES={grand:400,petit:300,buisson:150,haie:200,fleur:50,herbe:40,bois:550};
const COTE=250,PAS=3,TOUR=.09,AUTOUR=150,secteurs=new Map();   // on refait le tri quand la caméra a bougé de PAS mètres ou tourné de TOUR radians ; à moins de AUTOUR mètres on garde tout, pour les rétroviseurs
const portees=Object.fromEntries(Object.keys(DISTANCES).map(t=>[t,[0,0,0]]));let vue=null;
/* appelé à chaque changement de profil graphique */
export function choisirVegetation(ultra){
  for(const[t,[haute,reduite,fin]]of Object.entries(DISTANCES)){const f=ultra?fin:PORTEES[t];portees[t].splice(0,3,haute,ultra?reduite:Math.min(reduite,f*.8),f);}
  vue=null;
}
choisirVegetation(false);
/* fondu tramé, calculé à chaque image par la carte graphique : une part croissante des points de l'écran n'est plus dessinée. La matière reste opaque : ni tri ni mélange des couleurs.
   sol : x et z de la plante, une position par forme ; plage : apparaît de x à y mètres, s'efface de z à w. Deux qualités qui se relaient se partagent les mêmes points, sans trou ni doublon */
const oeil=reglage(new THREE.Vector4(0,0,0,1));   // x, z, hauteur en plus, portée
function fondu(){
  const sol=T.attribute("sol","vec2"),plage=T.attribute("plage","vec4"),d=sol.sub(oeil.xy).length().sub(oeil.z).div(oeil.w);
  const entre=T.varying(d.sub(plage.x).div(plage.y.sub(plage.x)).clamp(0,1)),sort=T.varying(d.sub(plage.z).div(plage.w.sub(plage.z)).clamp(0,1));
  const point=T.interleavedGradientNoise(T.screenCoordinate.xy);
  return point.greaterThanEqual(entre.oneMinus()).and(point.lessThan(sort.oneMinus()));
}
/* boule unité à la lumière douce : la normale est la position */
const douce=g=>{g.setAttribute("normal",g.attributes.position.clone());return g;};
const taille=n=>new THREE.LatheGeometry([[.7,2],[1.55,2.7],[1.5,3.8],[.35,4.7],[0,4.7]].map(([x,y])=>new THREE.Vector2(x,y)),n);
const FORMES={boite:BOITE,boule:new THREE.IcosahedronGeometry(1,1),facettes:douce(new THREE.IcosahedronGeometry(1,0)),losange:douce(new THREE.OctahedronGeometry(1,0)),taille:taille(9),tailleLoin:taille(5)};
const lots=Object.fromEntries(Object.keys(FORMES).map(f=>[f,{max:0,n:0,im:null}])),objet=new THREE.Object3D(),teinte=new THREE.Color(),regard=new THREE.Vector3();

/* e : centre p, dimensions w h l, rotation r, couleur c ; pres et loin : formes en haute qualité et en qualité réduite */
export function planter(type,e,pres="boule",loin="facettes"){
  const{x,y,z}=e.p;
  if(pres==="boite"){if(type!=="haie"&&surFerG(x,z,2))return;}
  else if(y<=9&&(ASPHALTE(x,z,Math.min(.9,e.w*.5))||surFerG(x,z,Math.min(2.4,e.w*.7)+.6)))return;
  objet.position.copy(e.p);objet.rotation.set(0,e.r||0,0);objet.scale.set(e.w,e.h,e.l);objet.updateMatrix();teinte.set(e.c);
  const k=Math.floor(x/COTE)+","+Math.floor(z/COTE);let s=secteurs.get(k);
  if(!s)secteurs.set(k,s={x:(Math.floor(x/COTE)+.5)*COTE,z:(Math.floor(z/COTE)+.5)*COTE,types:new Set(),l:[]});
  s.types.add(portees[type]);s.l.push({x,z,d:portees[type],m:Float32Array.from(objet.matrix.elements),c:teinte.toArray(),pres:lots[pres],loin:lots[loin]});
  lots[pres].max++;if(loin!==pres)lots[loin].max++;
}
/* un arbre : tronc de hauteur h et houppiers ; grand s'il dépasse 7 m */
export function planterArbre(tronc,houppiers){
  const type=Math.max(...houppiers.map(e=>e.p.y+e.h))>7?"grand":"petit";
  planter(type,tronc,"boite","boite");for(const e of houppiers)planter(type,e);
}
/* une fois tout planté */
export function pousser(){
  const matiere=new THREE.MeshLambertMaterial({color:0xffffff}),groupe=new THREE.Group();matiere.maskNode=fondu();groupe.name="vegetation";
  for(const[f,L]of Object.entries(lots)){if(!L.max)continue;
    const g=FORMES[f].clone();L.sol=new THREE.InstancedBufferAttribute(new Float32Array(L.max*2),2);L.plage=new THREE.InstancedBufferAttribute(new Float32Array(L.max*4),4);g.setAttribute("sol",L.sol);g.setAttribute("plage",L.plage);
    const im=L.im=new THREE.InstancedMesh(g,matiere,L.max);im.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(L.max*3),3);im.frustumCulled=false;groupe.add(im);}
  gameState.scene.add(groupe);
}
function poser(L,e,a,b,c,d){
  L.im.instanceMatrix.array.set(e.m,L.n*16);L.im.instanceColor.array.set(e.c,L.n*3);L.sol.setXY(L.n,e.x,e.z);L.plage.setXYZW(L.n++,a,b,c,d);
}
/* avant chaque image ; portee : 1 par temps clair, moins dans le brouillard ou sur un appareil lent */
export function majVegetation(portee){
  const c=gameState.camera,{x,y,z}=c.position,champ=Math.atan(Math.tan(c.fov*Math.PI/360)/c.zoom*c.aspect);c.getWorldDirection(regard);
  const plus=Math.min(600,Math.max(0,y));oeil.value.set(x,z,plus,portee);   // vue d'en haut : on voit plus loin, comme pour la ville
  if(vue&&vue.portee===portee&&vue.champ===champ&&Math.hypot(x-vue.x,y-vue.y,z-vue.z)<PAS&&regard.angleTo(vue.regard)<TOUR)return;
  vue={x,y,z,portee,champ,regard:regard.clone()};const l=Math.hypot(regard.x,regard.z),fx=regard.x/l,fz=regard.z/l,bord=l<.7?-1:Math.cos(Math.min(Math.PI,champ+2*TOUR)),marge=2*PAS/portee;
  for(const f in lots)lots[f].n=0;
  for(const s of secteurs.values()){
    const D=Math.hypot(Math.max(0,Math.abs(s.x-x)-COTE/2),Math.max(0,Math.abs(s.z-z)-COTE/2));let loin=0;for(const d of s.types)loin=Math.max(loin,d[2]);
    if(D-plus-2*PAS>=loin*portee)continue;
    for(const e of s.l){
      const dx=e.x-x,dz=e.z-z,D=Math.hypot(dx,dz),d=(D-plus)/portee,[haute,reduite,fin]=e.d;
      if(d>=fin+marge||D>AUTOUR&&dx*fx+dz*fz<bord*D-6)continue;   // trop loin, ou hors du champ de vision
      if(e.pres===e.loin){poser(e.pres,e,-2,-1,reduite,fin);continue;}
      const relais=haute*.75;   // d'une qualité à l'autre, sur le dernier quart
      if(d<haute+marge)poser(e.pres,e,-2,-1,relais,haute);
      if(d>relais-marge)poser(e.loin,e,relais,haute,reduite,fin);
    }
  }
  for(const f in lots){const{im,n,sol,plage}=lots[f];if(!im)continue;
    if(!n)im.instanceMatrix.array.fill(0,0,16);im.count=n||1;   // jamais vide : la carte graphique garde le programme prêt
    for(const[b,t]of[[im.instanceMatrix,16],[im.instanceColor,3],[sol,2],[plage,4]]){b.clearUpdateRanges();b.addUpdateRange(0,im.count*t);b.needsUpdate=true;}}
}
/* contrôle : secteurs, plantes, et combien par forme */
export const comptesVegetation=()=>({secteurs:secteurs.size,plantes:[...secteurs.values()].reduce((s,q)=>s+q.l.length,0),formes:Object.fromEntries(Object.entries(lots).map(([f,L])=>[f,L.n]))});
