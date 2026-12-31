/* toute la végétation : rangée par secteurs de 250 m, comme la ville, puis triée plante par plante selon la distance ; un appel de dessin par forme pour toute la ligne */
import {gameState} from "./state.js";
import {THREE,T,reglage} from "./outils.js";
import {ASPHALTE} from "./city-trace.js";
import {surFerG} from "./city-voies.js";
import {BOITE} from "./textures.js";

/* masquée à, en mètres. Une seule forme par plante : une version allégée au loin ne gagnait que 6 % des triangles de l'image au mieux, pour deux appels de plus. La plante s'efface sur le dernier cinquième : voir fondu */
const DISTANCES={
  eco:     {grand:400,petit:300,buisson:150,haie:200,fleur:50,herbe:40,bois:550},
  standard:{grand:500,petit:350,buisson:150,haie:200,fleur:50,herbe:40,bois:600},
  ultra:   {grand:500,petit:350,buisson:180,haie:250,fleur:60,herbe:40,bois:700}};
const COTE=250,PAS=3,TOUR=.09,AUTOUR=150,secteurs=new Map();   // on refait le tri quand la caméra a bougé de PAS mètres ou tourné de TOUR radians ; à moins de AUTOUR mètres on garde tout, pour les rétroviseurs
const portees=Object.fromEntries(Object.keys(DISTANCES.eco).map(t=>[t,{fin:0}]));let vue=null;
/* appelé à chaque changement de profil graphique : eco, standard ou ultra */
export function choisirVegetation(profil){for(const t in portees)portees[t].fin=DISTANCES[profil][t];vue=null;}
choisirVegetation("eco");
/* fondu tramé, calculé à chaque image par la carte graphique : une part croissante des points de l'écran n'est plus dessinée. La matière reste opaque : ni tri ni mélange des couleurs.
   sol : x et z de la plante, une position par forme ; fin : distance où elle a disparu */
const oeil=reglage(new THREE.Vector4(0,0,0,1));   // x, z, hauteur en plus, portée
function fondu(){
  const fin=T.attribute("fin","float"),d=T.attribute("sol","vec2").sub(oeil.xy).length().sub(oeil.z).div(oeil.w);
  return T.interleavedGradientNoise(T.screenCoordinate.xy).lessThan(T.varying(fin.sub(d).div(fin.mul(.2)).clamp(0,1)));
}
/* boule unité à la lumière douce : la normale est la position */
const douce=g=>{g.setAttribute("normal",g.attributes.position.clone());return g;};
const FORMES={boite:BOITE,boule:new THREE.IcosahedronGeometry(1,1),facettes:douce(new THREE.IcosahedronGeometry(1,0)),taille:new THREE.LatheGeometry([[.7,2],[1.55,2.7],[1.5,3.8],[.35,4.7],[0,4.7]].map(([x,y])=>new THREE.Vector2(x,y)),9)};
const lots=Object.fromEntries(Object.keys(FORMES).map(f=>[f,{max:0,n:0,im:null}])),objet=new THREE.Object3D(),teinte=new THREE.Color(),regard=new THREE.Vector3();

/* e : centre p, dimensions w h l, rotation r, couleur c ; forme : une clé de FORMES */
export function planter(type,e,forme="boule"){
  const{x,y,z}=e.p;
  if(forme==="boite"){if(type!=="haie"&&surFerG(x,z,2))return;}
  else if(y<=9&&(ASPHALTE(x,z,Math.min(.9,e.w*.5))||surFerG(x,z,Math.min(2.4,e.w*.7)+.6)))return;
  objet.position.copy(e.p);objet.rotation.set(0,e.r||0,0);objet.scale.set(e.w,e.h,e.l);objet.updateMatrix();teinte.set(e.c);
  const k=Math.floor(x/COTE)+","+Math.floor(z/COTE);let s=secteurs.get(k);
  if(!s)secteurs.set(k,s={x:(Math.floor(x/COTE)+.5)*COTE,z:(Math.floor(z/COTE)+.5)*COTE,portees:new Set(),l:[]});
  s.portees.add(portees[type]);s.l.push({x,z,p:portees[type],m:Float32Array.from(objet.matrix.elements),c:teinte.toArray(),L:lots[forme]});
  lots[forme].max++;
}
/* un arbre : tronc de hauteur h et houppiers ; grand s'il dépasse 7 m */
export function planterArbre(tronc,houppiers){
  const type=Math.max(...houppiers.map(e=>e.p.y+e.h))>7?"grand":"petit";
  planter(type,tronc,"boite");for(const e of houppiers)planter(type,e);
}
/* une fois tout planté */
export function pousser(){
  const matiere=new THREE.MeshLambertMaterial({color:0xffffff}),groupe=new THREE.Group();matiere.maskNode=fondu();groupe.name="vegetation";
  for(const[f,L]of Object.entries(lots)){if(!L.max)continue;
    const g=FORMES[f].clone();L.sol=new THREE.InstancedBufferAttribute(new Float32Array(L.max*2),2);L.fin=new THREE.InstancedBufferAttribute(new Float32Array(L.max),1);g.setAttribute("sol",L.sol);g.setAttribute("fin",L.fin);
    const im=L.im=new THREE.InstancedMesh(g,matiere,L.max);im.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(L.max*3),3);im.frustumCulled=false;groupe.add(im);}
  gameState.scene.add(groupe);
}
/* avant chaque image ; portee : 1 par temps clair, moins dans le brouillard ou sur un appareil lent */
export function majVegetation(portee){
  const c=gameState.camera,{x,y,z}=c.position,champ=Math.atan(Math.tan(c.fov*Math.PI/360)/c.zoom*c.aspect);c.getWorldDirection(regard);
  const plus=Math.min(600,Math.max(0,y));oeil.value.set(x,z,plus,portee);   // vue d'en haut : on voit plus loin, comme pour la ville
  if(vue&&vue.portee===portee&&vue.champ===champ&&Math.hypot(x-vue.x,y-vue.y,z-vue.z)<PAS&&regard.angleTo(vue.regard)<TOUR)return;
  vue={x,y,z,portee,champ,regard:regard.clone()};const l=Math.hypot(regard.x,regard.z),fx=regard.x/l,fz=regard.z/l,bord=l<.7?-1:Math.cos(Math.min(Math.PI,champ+2*TOUR)),marge=2*PAS/portee;
  for(const f in lots)lots[f].n=0;
  for(const s of secteurs.values()){
    const D=Math.hypot(Math.max(0,Math.abs(s.x-x)-COTE/2),Math.max(0,Math.abs(s.z-z)-COTE/2));let loin=0;for(const p of s.portees)loin=Math.max(loin,p.fin);
    if(D-plus-2*PAS>=loin*portee)continue;
    for(const e of s.l){
      const dx=e.x-x,dz=e.z-z,D=Math.hypot(dx,dz),{L}=e;
      if((D-plus)/portee>=e.p.fin+marge||D>AUTOUR&&dx*fx+dz*fz<bord*D-6)continue;   // trop loin, ou hors du champ de vision
      L.im.instanceMatrix.array.set(e.m,L.n*16);L.im.instanceColor.array.set(e.c,L.n*3);L.sol.setXY(L.n,e.x,e.z);L.fin.setX(L.n++,e.p.fin);
    }
  }
  for(const f in lots){const{im,n,sol,fin}=lots[f];if(!im)continue;
    if(!n)im.instanceMatrix.array.fill(0,0,16);im.count=n||1;   // jamais vide : la carte graphique garde le programme prêt
    for(const[b,t]of[[im.instanceMatrix,16],[im.instanceColor,3],[sol,2],[fin,1]]){b.clearUpdateRanges();b.addUpdateRange(0,im.count*t);b.needsUpdate=true;}}
}
/* contrôle : secteurs, plantes, et combien par forme */
export const comptesVegetation=()=>({secteurs:secteurs.size,plantes:[...secteurs.values()].reduce((s,q)=>s+q.l.length,0),formes:Object.fromEntries(Object.entries(lots).map(([f,L])=>[f,L.n]))});
