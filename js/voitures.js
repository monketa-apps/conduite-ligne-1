/* tous les véhicules routiers du jeu : circulation, imprévus, accidents, secours, chantier et stationnement (modeles/voiture, faits avec Sculta).
   De près le modèle détaillé, puis le modèle éco, puis au loin le même en très allégé. Des blocs simples servent de secours si un fichier n'arrive pas */
import {gameState} from "./state.js";
import {THREE,T} from "./outils.js";
import {KDED,NEIGE,AMIS,Standard,Verni,refleter} from "./textures.js";

/* demi : demi-longueur (m) ; peintures : seulement si la carrosserie change de couleur ; loin : les blocs [largeur, hauteur, longueur, x, y, z, couleur ou 0 = peinture, resserrement du haut] de la forme de secours */
const NOIR=0x141516,VITRES=0x101418,BAS=0x18191b,roues=(x,y,...Z)=>Z.flatMap(z=>[-x,x].map(x=>[.25,2*y,2*y,x,y,z,NOIR]));
export const TYPES={
  suv:{fichier:"voiture",demi:2.26,peintures:[0xf2f2ef,0x17191c,0x1f4fa8],loin:[[1.8,.72,4.46,0,.72,0,0],[1.78,.16,4.42,0,.30,0,BAS],[1.64,.53,3.1,0,1.34,.5,VITRES,.8],...roues(.8,.33,-1.325,1.342)]},
  compacte:{demi:2.18,peintures:[0x6a1020,0xe8b400,0xf2f2ef],loin:[[1.8,.70,4.3,0,.62,0,0],[1.6,.46,2.8,0,1.19,.35,VITRES,.78],...roues(.78,.33,-1.28,1.395)]},
  camionnette:{demi:2.54,peintures:[0x55585d,0xf2f2ef],loin:[[1.9,.8,5,0,.72,0,0],[1.86,.8,3.6,0,1.52,.65,0,.9],[1.7,.5,.8,0,1.4,-1.35,VITRES,.85],...roues(.82,.34,-1.6,1.5)]},
  bus:{demi:6.03,loin:[[2.5,.95,12,0,.8,0,0xf2f2ef],[2.48,1.15,11.9,0,1.85,0,VITRES],[2.5,.5,12,0,2.7,0,0xf2f2ef],...roues(1.12,.48,-3.3,2.6)]},
  car:{demi:6.6,loin:[[2.5,1.35,13.1,0,1.02,0,0x4f9a1f],[2.48,1.3,13,0,2.35,0,VITRES],[2.5,.5,13.1,0,3.3,0,0x4f9a1f],...roues(1.12,.5,-3.9,2.6,3.95)]},
  pompiers:{demi:2.83,loin:[[2,.9,5.6,0,.85,0,0xc4161c],[1.95,1.1,3.9,0,1.85,.8,0xf2f2ef],[1.8,.6,.8,0,1.6,-1.5,VITRES,.85],...roues(.9,.35,-1.8,1.7)]},
  pelle:{demi:1.8,loin:[[1.5,.42,1.9,0,.21,0,NOIR],[1.4,.8,1.7,0,.95,.1,0xf08c36],[.9,1.2,1,-.2,1.9,0,VITRES],[.2,.2,2.2,.1,1.7,-1.5,0xf08c36]]}};
export const groupe=new THREE.Group();gameState.scene.add(groupe);
/* par profil : fichier, portée (m) et nombre au plus ; idem pour l'éco, avec la portée de ceux qui roulent, sans limite de nombre. Les suivants passent au niveau d'en dessous */
const PLAN={low:{eco:[60,16,200]},medium:{standard:[38,10],eco:[95,30,200]},high:{standard:[60,20],eco:[150,60,200]}},LOIN=520;
const MODELES={},blanche=new THREE.Color();
const garees=[],mobiles=[],suivies=[];let etages=[],actives=[],centre=null;

/* ---------- qui est où ---------- */
const teinte=(type,k)=>{const p=TYPES[type].peintures;return p?p[k%p.length]:0xffffff;};
/* avant vers -z ; k choisit la peinture ; sans type précisé, une voiture sur deux */
export function garerVoiture(x,y,z,yaw,k,type=garees.length&1?"compacte":"suv"){const m=new THREE.Matrix4().makeRotationY(yaw).setPosition(x,y,z);garees.push({m,x,z,type,c:teinte(type,k),feux:0});centre=null;}
/* circulation : l'appelant tient à jour m et vu */
export function circuler(k,type){const v={m:new THREE.Matrix4(),type,c:teinte(type,k),feux:1,vu:false};mobiles.push(v);return v;}
/* le véhicule suit un groupe de la scène ; il disparaît quand ce groupe en est retiré */
export function suivre(o,k,type){suivies.push({o,m:o.matrixWorld,type,c:teinte(type,k),feux:1});}

/* ---------- matière : teinte et etat (peint, rugosité, métal, verni) sont portés par les sommets, la peinture par chaque voiture ---------- */
function matiere(nom,vitre){
  const teinte=T.attribute("teinte","vec4"),etat=T.attribute("etat","vec4"),peinture=T.attribute("peinture","vec4"),{float,vec3,mix,step,smoothstep}=T;
  const o=vitre?{transparent:true,opacity:.42,depthWrite:false}:{},m=nom==="low"?new THREE.MeshLambertMaterial(o):new(nom==="high"?Verni:Standard)(o);
  const c=mix(teinte.rgb,peinture.rgb,etat.x),lampe=step(.9,teinte.a).mul(peinture.w);
  const gyro=step(.2,teinte.a).mul(step(teinte.a,.9)).mul(step(T.fract(T.time.mul(2.5).add(step(.5,teinte.a).mul(.5))),.5));   // gyrophares : la droite et la gauche en alternance
  /* la neige ne tient que sur celles qui sont garées, et sur la carrosserie seulement */
  const neige=NEIGE.mul(.85).mul(peinture.w.oneMinus()).mul(etat.w).mul(smoothstep(.55,.85,T.normalWorldGeometry.y));
  m.colorNode=T.vec4(mix(c,vec3(.95,.975,1.04),neige),1);m.emissiveNode=c.mul(lampe.mul(mix(float(.55),float(1),step(.001,KDED))).add(gyro.mul(1.6)));
  if(nom!=="low"){m.roughnessNode=mix(etat.y,float(.9),neige);m.metalnessNode=etat.z;if(nom==="high"){m.clearcoatNode=etat.w.mul(neige.oneMinus());m.clearcoatRoughnessNode=float(.05);}}
  return m;
}
/* ---------- géométries ---------- */
function volumes(blocs){                             // la forme de secours : mêmes gabarits, quelques blocs
  const P=[],N=[],C=[],E=[],I=[],q=new THREE.Color();
  for(const[w,h,l,x,y,z,c,haut=1]of blocs){const g=new THREE.BoxGeometry(w,h,l),a=g.attributes.position,n=P.length/3;q.set(c||0xffffff);
    for(let i=0;i<a.count;i++){const s=a.getY(i)>0?haut:1;P.push(a.getX(i)*s+x,a.getY(i)+y,a.getZ(i)*s+z);C.push(q.r*255,q.g*255,q.b*255,0);E.push(c?0:255,90,0,255);}
    N.push(...g.attributes.normal.array);for(const i of g.index.array)I.push(i+n);g.dispose();}
  const g=new THREE.BufferGeometry(),at=(n,t,k,norme)=>g.setAttribute(n,new THREE.BufferAttribute(t,k,norme));
  at("position",new Float32Array(P),3);at("normal",new Float32Array(N),3);at("teinte",new Uint8Array(C),4,true);at("etat",new Uint8Array(E),4,true);g.setIndex(I);return g;
}
async function lire(fichier){
  return MODELES[fichier]||=(async()=>{
    const{ouvrir,reunir,texel}=await import("./tram-tfs.js"),rep=await fetch("./modeles/voiture/"+fichier+".glb");if(!rep.ok)throw new Error("modèle de voiture : "+rep.status);
    const G=ouvrir(await rep.arrayBuffer()),LAMPE=/^(Phares|Feux|Ecran.*)$/,VERNI=/^(Peinture|Blanc|Vert|Rouge|Jaune|Orange|Noir_brillant|Optique|Vitre_sombre)$/;
    const aspect=(M,r)=>({lum:LAMPE.test(M.name)?255:M.name==="Gyro_d"?170:M.name.startsWith("Gyro")?85:0,e:[M.name==="Peinture"?255:0,texel(r.roughnessFactor??1),texel(r.metallicFactor??1),VERNI.test(M.name)?255:0]});
    const faire=vitre=>{const l=G.meshes[0].primitives.filter(p=>(G.materials[p.material].name==="Vitre")===vitre).map(p=>({p,o:[0,0,0]}));if(!l.length)return null;const g=reunir(G,l,aspect);g.deleteAttribute("uv");return g;};
    return{corps:faire(false),vitres:faire(true)};
  })().catch(e=>{delete MODELES[fichier];throw e;});
}
/* ---------- niveaux de détail ---------- */
function lot(max,geos,mats){
  const p=new THREE.InstancedBufferAttribute(new Float32Array(max*4),4).setUsage(THREE.DynamicDrawUsage),lots=[];
  geos.forEach((g,i)=>{if(!g)return;const q=new THREE.BufferGeometry();q.setIndex(g.index);for(const n in g.attributes)q.setAttribute(n,g.attributes[n]);q.setAttribute("peinture",p);
    const im=new THREE.InstancedMesh(q,mats[i],max);im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);im.frustumCulled=false;im.count=0;im.visible=false;im.castShadow=im.receiveShadow=!i;groupe.add(im);lots.push(im);});
  return{max,n:0,p,lots};
}
/* geos(type) : [corps, vitres] ou rien ; max : tous types confondus */
function etage([portee,max,roule],geos,mats){
  const types={};for(const t in TYPES){const g=geos(t);if(g)types[t]=lot(Math.min(max+(roule?40:0),garees.concat(mobiles).filter(v=>v.type===t).length+12),g,mats);}
  return{d2:portee*portee,max,roule:roule&&roule*roule,n:0,types};
}
const lotsDe=e=>Object.values(e.types);
let mats=[];
function monter(nom,modeles){
  for(const e of etages)for(const t of lotsDe(e))for(const im of t.lots){groupe.remove(im);im.geometry.dispose();im.dispose();}
  for(const m of mats){AMIS.delete(m);m.dispose();}
  mats=[matiere(nom,false),matiere(nom,true)];if(nom!=="low")for(const m of mats){AMIS.add(m);refleter(m);}
  etages=Object.entries(PLAN[nom]).map(([f,p])=>etage(p,t=>{const m=modeles[t+"-"+f];return m&&[m.corps,m.vitres];},mats));
  etages.push(etage([LOIN,1e4],t=>loins[t]?[loins[t].corps,loins[t].vitres]:[volumes(TYPES[t].loin),null],mats));centre=null;
}
const loins={};
/* pendant l'écran de chargement : les modèles du lointain (0,3 Mo) sont là dès la première image, et le téléchargement des modèles éco commence */
export async function preparerVoitures(){
  await Promise.all(Object.entries(TYPES).map(async([t,{fichier=t}])=>{try{loins[t]=await lire(fichier+"-loin");}catch(e){console.warn("Forme simple gardée pour "+t+".",e);}lire(fichier+"-eco").catch(()=>{});}));
}
let tour=0;
/* appelé à chaque changement de profil graphique (low, medium, high) */
export async function choisirVoitures(nom){
  const moi=++tour,modeles={};
  await Promise.all(Object.keys(PLAN[nom]).flatMap(f=>Object.entries(TYPES).map(async([t,{fichier=t}])=>{
    try{modeles[t+"-"+f]=await lire(fichier+"-"+f);}catch(e){console.warn("Forme simple gardée pour "+t+".",e);}})));
  if(moi!==tour)return;
  monter(nom,modeles);
  /* préparé d'avance par la carte graphique : pas d'à-coup à la première voiture croisée */
  for(const e of etages)for(const t of lotsDe(e))for(const im of t.lots){im.count=1;im.visible=true;}
  try{await gameState.rendu.compileAsync(groupe,gameState.camera,gameState.scene);}catch(e){console.warn(e);}
}
/* avant chaque image ; portee : 1 par temps clair, moins dans le brouillard ou sur un appareil lent.
   Rien n'est écarté selon le champ de vision : les rétroviseurs montrent aussi ce qui est derrière */
export function majVoitures(portee){
  if(!etages.length)monter("low",{});
  const{x,z}=gameState.camera.position,R=LOIN*portee;
  if(!centre||Math.hypot(x-centre[0],z-centre[1])>20){centre=[x,z];actives=garees.filter(v=>Math.hypot(v.x-x,v.z-z)<LOIN+20);}
  for(let i=suivies.length-1;i>=0;i--){const v=suivies[i];let p=v.o,vu=true;for(;p.parent;p=p.parent)vu&&=p.visible;
    if(p!==gameState.scene){suivies.splice(i,1);continue;}v.vu=vu;if(vu)v.o.updateWorldMatrix(true,false);}
  const l=[];for(const s of[actives,mobiles,suivies])for(const v of s){if(v.vu===false)continue;const e=v.m.elements;v.d2=(e[12]-x)**2+(e[14]-z)**2;if(v.d2<R*R)l.push(v);}
  l.sort((a,b)=>a.d2-b.d2);for(const e of etages){e.n=0;for(const t of lotsDe(e))t.n=0;}
  for(const v of l){
    const e=etages.find((e,i)=>{const t=e.types[v.type];if(!t||t.n>=t.max)return false;if(e.roule&&v.feux)return v.d2<e.roule;return e.n<e.max&&(v.d2<e.d2||i===etages.length-1);});if(!e)continue;
    const t=e.types[v.type];for(const im of t.lots)im.setMatrixAt(t.n,v.m);blanche.set(v.c);t.p.setXYZW(t.n++,blanche.r,blanche.g,blanche.b,v.feux);if(!e.roule||!v.feux)e.n++;
  }
  for(const e of etages)for(const t of lotsDe(e)){for(const im of t.lots){im.count=t.n;im.visible=t.n>0;im.instanceMatrix.needsUpdate=true;}t.p.needsUpdate=true;}
}
/* contrôle : combien à chaque niveau, du plus proche au plus lointain */
export const comptes=()=>({garees:garees.length,suivies:suivies.length,niveaux:etages.map(e=>lotsDe(e).reduce((s,t)=>s+t.n,0)),types:etages.map(e=>Object.fromEntries(Object.entries(e.types).filter(([,t])=>t.n).map(([k,t])=>[k,t.n])))});
