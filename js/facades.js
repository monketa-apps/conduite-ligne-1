/* façades des bâtiments ordinaires : un style selon l'usage, les étages et l'époque, des fenêtres ajustées à chaque mur, des boutiques au rez-de-chaussée */
import {LIEUX} from "./donnees.js";
import {arret} from "./city-trace.js";
import {gameState} from "./state.js";
import {L1} from "./lignes.js";
import {deborder,quad,surfacePlane,parois,dans,centre,STYLES} from "./textures.js";
import {RELIEF,altitude} from "./relief.js";

const {infos={},commerces={}}=LIEUX.facades||{};
/* ---------- murs mitoyens : un mur entièrement caché par un voisin au moins aussi haut n'est pas dessiné ---------- */
const CASE=30,pleins=new Map();
/* sommet : haut des murs, toit non compris */
export function mitoyen(r,sommet,sol=0){
  const o={r,sommet:sommet+sol},xs=r.map(p=>p[0]),zs=r.map(p=>p[1]);
  for(let i=Math.floor(Math.min(...xs)/CASE);i<=Math.floor(Math.max(...xs)/CASE);i++)for(let j=Math.floor(Math.min(...zs)/CASE);j<=Math.floor(Math.max(...zs)/CASE);j++){const k=i+","+j;(pleins.get(k)||pleins.set(k,[]).get(k)).push(o);}
}
export function murCache(r,i,sommet,sol=0){
  const a=r[i],b=r[(i+1)%r.length],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);if(l<.05)return true;
  let nx=dz/l,nz=-dx/l;if(dans(r,(a[0]+b[0])/2+nx*.05,(a[1]+b[1])/2+nz*.05)){nx=-nx;nz=-nz;}
  for(let k=0,n=Math.max(3,Math.ceil(l*2));k<n;k++){const t=(k+.5)/n,x=a[0]+dx*t+nx*.15,z=a[1]+dz*t+nz*.15;
    if(!(pleins.get(Math.floor(x/CASE)+","+Math.floor(z/CASE))||[]).some(o=>o.r!==r&&o.sommet>=sommet+sol-.05&&dans(o.r,x,z)))return false;}
  return true;
}

/* ---------- styles ---------- */
const TUFFEAU=[0xf2e9d4,0xe6dabf,0xf6efe0,0xe2dcd0,0xede2c8,0xdfd3b8],ENDUIT=[0xf3efe4,0xe9dcc0,0xe8cfae,0xdcd8cf,0xf0e2cf,0xd9c3ae,0xe3d9cc],
  BETON=[0xf0f0ec,0xe4e0d6,0xd3d6d6,0xe6d8c4,0xcfc2b2],BUREAUX=[0xe0e4e6,0xcfd6da,0xd9d5cc,0xb9c2c8],TOLE=[0xc9ced1,0xa9b4bb,0xd6d2c6,0x9fb0a6,0xb7a89a];
const ARDOISE=[0x4a535f,0x424b56,0x535b64],TUILE=[0x8d5a48,0x9a6650,0x74675e],GRAVIER=[0x77756f,0x868680,0x6c7074];
/* image : couche de la peinture ; rdc : rangée du rez-de-chaussée ; larg, etage : mesures visées, en mètres */
const GENRES={
  ancien:   {image:STYLES.ancien,   rdc:3,larg:[2.7,3.4],etage:3.1,murs:TUFFEAU,toits:ARDOISE},
  enduit:   {image:STYLES.enduit,   rdc:3,larg:[2.8,3.5],etage:3,  murs:ENDUIT, toits:ARDOISE},
  maison:   {image:STYLES.enduit,   rdc:2,larg:[3,3.8],  etage:2.8,murs:ENDUIT, toits:TUILE},
  residence:{image:STYLES.residence,rdc:1,larg:[3.2,4.2],etage:2.8,murs:BETON,  toits:GRAVIER},
  bureaux:  {image:STYLES.bureaux,  rdc:0,larg:[3,3.6],  etage:3.3,murs:BUREAUX,toits:GRAVIER},
  hangar:   {image:STYLES.hangar,         larg:[4,5],    etage:3.6,murs:TOLE,   toits:[0x8b9093,0x9aa1a5,0x7f868a]}};
function genre(usage,etages,toit,h,ancien,a,k){
  if(usage==="i"||usage==="c"&&a>900&&h<9)return"hangar";
  if(usage==="o"||usage==="p"&&!ancien||usage==="c")return"bureaux";
  if(ancien)return etages>6||toit===0&&etages>4?"residence":etages<4&&k%3===0?"enduit":"ancien";
  if(usage==="h"||a<260&&h<9)return"maison";
  return a>1500&&usage!=="a"?"bureaux":"residence";
}
/* un mur, du sol au toit : des travées et des étages entiers ; un pan trop étroit reste sans fenêtre */
function mur(a,b,y0,y1,image,travees,u0,etages,v0,col,envers){
  const u=image*1024+u0,[g,d]=travees?envers?[u+travees,u]:[u,u+travees]:[image*1024+.01,image*1024+.07];
  quad("mur",[a[0],y0,a[1]],[b[0],y0,b[1]],[b[0],y1,b[1]],[a[0],y1,a[1]],col,[[g,v0],[d,v0],[d,v0+etages],[g,v0+etages]]);
}
/* quai de la Fosse, ligne 1 : balcons et devantures y sont modelés (js/city-arbres.js) */
const fosse=r=>{if(!L1)return false;const v=gameState.aller.proche(...centre(r),50);return!!v&&v.s>gameState.sStop[arret("Médiathèque")]-200;};
/* n : numéro sur la carte. Faux si la carte n'a rien relevé ici : la façade d'avant est gardée. comble : toit à pans (js/city-batiments.js) */
export function facade(n,r,h,st,a,comble){
  if(!infos[n]||fosse(r))return false;
  const[usage,niveaux,toit]=infos[n],k=(n*7919)%9973,ancien=st===1,g=genre(usage,niveaux,toit,h,ancien,a,k),G=GENRES[g],col=G.murs[k%G.murs.length],tuile=G.toits[(k>>3)%G.toits.length];
  const mansarde=ancien&&h>=8&&toit!==0&&g!=="residence"&&g!=="bureaux",haut=mansarde?h-2.4:h,sol=sols(r),boutiques=commerces[n]||[];
  const prevu=niveaux-(mansarde?1:0),etages=Math.max(1,prevu>0&&haut/prevu>2.4&&haut/prevu<4.6?prevu:Math.round(haut/G.etage)),larg=G.larg[0]+(k%7)/6*(G.larg[1]-G.larg[0]);
  const pied=G.rdc===undefined?0:etages>1?Math.min(boutiques.length?3.6:9,haut/etages*(ancien?1.08:1)):haut,sens=r.reduce((s,p,i)=>{const q=r[(i+1)%r.length];return s+p[0]*q[1]-q[0]*p[1];},0)>0;   // sens du contour : les enseignes se lisent de gauche à droite
  const cache=r.map((_,i)=>murCache(r,i,haut,sol));
  r.forEach((_,i)=>{
    if(cache[i])return;
    const[p,q]=deborder(r,i,j=>cache[j]),l=Math.hypot(q[0]-p[0],q[1]-p[1]),t=l<1.5?0:Math.max(1,Math.round(l/larg)),pt=e=>[p[0]+(q[0]-p[0])*e/t,p[1]+(q[1]-p[1])*e/t];
    if(!pied){mur(p,q,0,haut,G.image,t,(k+i*3)%8,Math.max(2,etages+etages%2),0,col,sens);return;}
    if(etages>1)mur(p,q,pied,haut,G.image,t,(k+i*3)%8,etages-1,k%8,col,sens);
    if(!t){mur(p,q,0,pied,G.image,0,0,1,0,col,sens);return;}
    /* rez-de-chaussée : les boutiques à leur place, chacune sur deux travées, l'entrée et les fenêtres entre elles */
    let fait=0;const reste=(e,f)=>{if(f>e)mur(pt(e),pt(f),0,pied,STYLES.rdc,f-e,f-e<2?1:8-((f-e)>>1),1,G.rdc,g==="bureaux"?0xf2f2f0:col,sens);};
    for(const[cote,place,enseigne]of boutiques){if(cote!==i)continue;const L=Math.min(2,t),e=Math.max(fait,Math.min(t-L,Math.round(place*t-L/2)));if(e+L>t)continue;
      reste(fait,e);mur(pt(e),pt(e+L),0,pied,STYLES.rdc,2,enseigne%4*2,1,7-(enseigne>>2),0xffffff,sens);fait=e+L;}
    reste(fait,t);
  });
  if(mansarde){parois("plat",gonfler(r),haut-.2,haut+.1,0xcfc4aa,false,i=>cache[i]);
    if(a<1200)comble(r,haut,h,1.5,tuile);else{r.forEach((p,i)=>{if(!murCache(r,i,h,sol))mur(p,r[(i+1)%r.length],haut,h,STYLES.ancien,0,0,1,0,0x6a7480);});surfacePlane("plat",[r],h,tuile);}}
  else if(g==="maison"&&toit!==0||toit===1&&a<700&&g!=="hangar")comble(r,h,h+2.2,2.6,g==="residence"?TUILE[k%3]:tuile);
  else surfacePlane("plat",[r],h,tuile);
  return true;
}
const sols=r=>RELIEF?r.reduce((s,p)=>s+altitude(p[0],p[1]),0)/r.length:0;
export const gonfler=(r,e=.06)=>{const c=centre(r);return r.map(p=>{const dx=p[0]-c[0],dz=p[1]-c[1],l=Math.hypot(dx,dz)||1;return[p[0]+dx/l*e,p[1]+dz/l*e];});};
