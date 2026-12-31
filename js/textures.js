/* matières, textures peintes et géométrie groupée par secteurs */
import {gameState} from "./state.js";
import {L1} from "./lignes.js";
import {souffle,THREE,T,reglage,V} from "./outils.js";
import {ASPHALTE} from "./city-trace.js";
import {RELIEF,SOCLE,altitude,decouper} from "./relief.js";

Object.assign(gameState,{cadreDe});   // appelées aussi par les modules chargés avant celui-ci


const mats={};
gameState.RETOUCHE=null;export const KCAB=reglage(0),KDED=reglage(0),dedans_=new Map();
gameState.SOL=null; /* posée avec l'ambiance */
class MatiereLambert extends THREE.MeshLambertNodeMaterial{
  constructor(p){super(p);this.isMeshLambertMaterial=true;}
  setupDiffuseColor(b){super.setupDiffuseColor(b);if(this.solPart!==undefined&&gameState.SOL)gameState.SOL(b);}
  customProgramCacheKey(){return super.customProgramCacheKey()+(this.solPart!==undefined?"|sol":"");}
}
/* neige posée et sol mouillé, de 0 à 1 : communs à toutes les matières */
export const NEIGE=reglage(0),MOUILLE=reglage(0);
export function updateWeatherMaterials(meteo){NEIGE.value=meteo==="neige"?.93:0;MOUILLE.value=meteo==="pluie"?1:0;}
THREE.MeshLambertMaterial=MatiereLambert;
/* lumière propre : la couleur de la surface, multipliée par un réglage */
export const eclairer=(m,k)=>{m.emissiveNode=T.materialEmissive.add(T.diffuseColor.rgb.mul(k));m.needsUpdate=true;};
export function mat(c,o){const k=c+JSON.stringify(o||{});return mats[k]||(mats[k]=new THREE.MeshLambertMaterial(Object.assign({color:c},o)));}
export const laque=new THREE.MeshPhongMaterial({color:0x123f34,specular:0x6fbfa0,shininess:55});
export const verre=new THREE.MeshPhongMaterial({color:0x10202a,specular:0xbfd8ea,shininess:120,transparent:true,opacity:.3,depthWrite:false,side:THREE.DoubleSide});
export const BOITE=new THREE.BoxGeometry(1,1,1);
export function boite(g,w,h,l,x,y,z,m){const b=new THREE.Mesh(BOITE,m.isMaterial?m:mat(m));b.scale.set(w,h,l);b.position.set(x,y,z);g.add(b);return b;}

/* ---------- géométrie groupée par secteurs de 250 m ---------- */
export const ANISO=window.ANISO={n:4,liste:[]};
{const Toile=THREE.CanvasTexture;THREE.CanvasTexture=class extends Toile{constructor(...a){super(...a);let v=this.anisotropy;
  Object.defineProperty(this,"anisotropy",{get:()=>ANISO.n===16?16:Math.min(v,ANISO.n),set:n=>{v=n;}});ANISO.liste.push(this);}};}
gameState.CALQUE=null;export const CALQUES={on:new THREE.Group(),off:new THREE.Group()};   /* « off » : voirie simplifiée, remplacée par les marquages et non construite */
export function trottoir(pts,w,teinte0){
  if(teinte0===0x99948b){trait(pts,w,-.015,teinte0,"aire");return;}
  trait(pts,w,-.015,0xaca89d,"aire");let reste=.75;                       /* béton à joints */
    for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(!L)continue;const ux=(b[0]-a[0])/L,uz=(b[1]-a[1])/L;
      for(;reste<L;reste+=1.5){const x=a[0]+ux*reste,z=a[1]+uz*reste;trait([[x+uz*w/2,z-ux*w/2],[x-uz*w/2,z+ux*w/2]],.07,-.012,0x77746c,"aire");}reste-=L;}
}
const GENRES=new Map();
function genreSol(m,col){let t=GENRES.get(m);if(!t)GENRES.set(m,t=new Map());let g=t.get(col);if(g===undefined)t.set(col,g=genreDe(m,col));return g;}
/* revêtements relevés hors de la ligne 1 : 1 enrobé, 2 petits pavés, 3 béton, 8 grandes dalles (unies en éco) */
const SOLS_LUS={0x5c5c5e:1,0x8b8883:2,0x83786c:2,0xa89d8a:2,0x6e6d6b:2,0xa39a8a:2,0x96938b:3,0x857a6c:3,0x8a8a86:1,0x77766f:1,0x8e8d8a:8,0xb3aa98:8,0x99958b:3,0xa7a194:3,0xb9b4a6:3,0x6f6f70:1,0x6d7a44:4};
function genreDe(m,col){
  if(m==="plat"||m==="mur"||m==="verre"||m==="rail"||m==="eau")return 0;
  const c=teinte.set(col),h=c.getHex(),l=.3*c.r+.59*c.g+.11*c.b,vert=c.g>c.r*1.08&&c.g>c.b*1.1&&h!==0x6f8069;
  if(l>.76||h===0x77746c)return 0;
  if(h===0xb1ada4||h===0xaeb0aa)return 3.25;   /* les quais */
  if(h===0xb3a48a)return 7;
  if(vert)return 4;
  if(h===0xb7ab91||h===0xb3a68c)return 9;       /* esplanade de Feydeau : pavés en standard et en ultra, unie en éco */
  const lu=SOLS_LUS[h];if(lu)return lu;
  if(m==="parc")return 0;
  if(m==="lit")return h===PAVE_VOIE?2:l>.3?5:0;
  if(l<.42||h===0x6f8069)return 1;
  return h===0x99948b||h===0xb08a55||h===0x9a958a||h===0xb4a488||h===0xb29d78?2:3;
}
/* quatre reliefs qui se répètent sans raccord visible : bitume, pavés, herbe, gravier. Rend la main ligne par ligne.
   fin : version détaillée des profils standard et ultra, pavés de granit en rangs décalés */
function*reliefs(N,fin){
  let g=4321;const h=()=>(g=(g*48271)%2147483647)/2147483647;
  const bruit=(n)=>{const v=Float32Array.from({length:n*n},h);return(x,y)=>{const u=x/N*n,w=y/N*n,i=u|0,j=w|0;let a=u-i,b=w-j;a=a*a*(3-2*a);b=b*b*(3-2*b);
    const q=(k,l)=>v[((l%n)*n)+(k%n)];return (q(i,j)*(1-a)+q(i+1,j)*a)*(1-b)+(q(i,j+1)*(1-a)+q(i+1,j+1)*a)*b;};};
  /* cailloux : cellules irrégulières qui se raccordent d'un bord à l'autre ; renvoie [distance au joint, teinte, position dans la pierre] */
  const pierres=(n,jeu)=>{const P=Array.from({length:n*n},(_,k)=>[(k%n)+.5+(h()-.5)*jeu,(k/n|0)+.5+(h()-.5)*jeu,h()]);
    return(x,y)=>{const u=x/N*n,v=y/N*n,i=u|0,j=v|0;let d1=81,d2=81,t=0,dy=0;
      for(let b=-1;b<2;b++)for(let a=-1;a<2;a++){const I=(i+a+n)%n,J=(j+b+n)%n,p=P[J*n+I],px=p[0]+(i+a-I),py=p[1]+(j+b-J),e=(u-px)*(u-px)+(v-py)*(v-py);
        if(e<d1){d2=d1;d1=e;t=p[2];dy=(v-py)+(u-px);}else if(e<d2)d2=e;}
      return[Math.sqrt(d2)-Math.sqrt(d1),t,dy];};};
  const n1=bruit(8),n2=bruit(32),n3=bruit(256),n4=bruit(16),pave=pierres(8,.35),gravier=pierres(28,.9);
  /* rangs : 16 rangées de 10 pavés, décalées d'un demi-pavé, bords légèrement irréguliers */
  const ton=fin&&Float32Array.from({length:160},h),rangs=(x,y)=>{const w=(n2(x,y)-.5)*.14,v=y/N*16+w,j=Math.floor(v),u=x/N*10+(j&1)*.5+w,i=Math.floor(u),a=u-i,b=v-j;
    const bord=Math.min(Math.min(a,1-a)*1.6,Math.min(b,1-b));return bord<.055?-.8:Math.min(0,(bord-.2)*1.6)+(ton[((j+16)%16)*10+(i+10)%10]-.5)*.6+(n3(x,y)-.5)*.22;};
  const ch=[0,1,2,3].map(()=>new Float32Array(N*N));
  for(let y=0;y<N;y++){for(let x=0;x<N;x++){const k=y*N+x,grain=h();
    ch[0][k]=(n3(x,y)-.5)*.9+(n2(x,y)-.5)*.45+(n1(x,y)-.5)*.35+(grain>.965?.55:grain<.04?-.5:0);
    if(fin)ch[1][k]=rangs(x,y);else{const p=pave(x,y);ch[1][k]=p[0]<.09?-.75:(p[1]-.5)*.55+(n3(x,y)-.5)*.25-p[2]*.08;}
    ch[2][k]=(n1(x,y)-.5)*.55+(n4(x,y)-.5)*.45+(n2(x,y)-.5)*.3;
    const q=gravier(x,y);ch[3][k]=q[0]<.07?-.7:(q[1]-.5)*1.1-q[2]*.3;
  }yield;}
  const e=N/512;
  for(let i=0;i<9000*e*e;i++){let x=h()*N,y=h()*N;const L=(6+h()*12)*(1+(e-1)*.4),dx=(h()-.5)*.9,t=h()<.55?.6:-.55;   /* brins d'herbe */
    for(let j=0;j<L;j++){const X=((x+dx*j)|0)&(N-1),Y=((y-j)|0)&(N-1);ch[2][Y*N+X]=t*(.5+.5*j/L);ch[2][Y*N+((X+1)&(N-1))]=t*(.4+.5*j/L);}
    if(i%2000===0)yield;}
  const d=new Uint8Array(N*N*4);
  for(let c=0;c<4;c++){let m=0;for(const v of ch[c])m+=v;m/=N*N;for(let k=0;k<N*N;k++)d[k*4+c]=Math.max(0,Math.min(255,128+(ch[c][k]-m)*170));yield;}
  return{ch,d};
}
/* d : une image carrée, ou plusieurs l'une derrière l'autre (les façades) */
function texDonnees(d,N,couches=1){
  const t=couches>1?new THREE.DataArrayTexture(d,N,N,couches):new THREE.DataTexture(d,N,N);t.format=d.length===N*N*couches?THREE.RedFormat:THREE.RGBAFormat;t.wrapS=t.wrapT=THREE.RepeatWrapping;
  t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;
  Object.defineProperty(t,"anisotropy",{get:()=>ANISO.n,set:()=>{}});t.needsUpdate=true;return t;
}
export const SOLTEX=(()=>{const g=reliefs(512,false);let e;do e=g.next();while(!e.done);const t=texDonnees(e.value.d,512);ANISO.liste.push(t);return t;})();
function toileFacade(dessin){
  const c=document.createElement("canvas");c.width=c.height=512;const x=c.getContext("2d",{willReadFrequently:true});dessin(x);return x.getImageData(0,0,512,512).data;
}
const facade=()=>toileFacade(x=>{
  x.fillStyle="#fff";x.fillRect(0,0,512,512);
  for(let i=0;i<8;i++)for(let j=0;j<8;j++){const u=i*64,v=j*64;
    x.fillStyle="#d9d4ca";x.fillRect(u+19,v+11,26,41);x.fillStyle="#56646f";x.fillRect(u+22,v+14,20,35);
    x.fillStyle="#e8e6e0";x.fillRect(u+31,v+14,2,35);x.fillRect(u+17,v+51,30,3);}
});
const fenetresAllumees=()=>toileFacade(x=>{
  x.fillStyle="#000";x.fillRect(0,0,512,512);
  let g=12345;const h=()=>(g=(g*48271)%2147483647)/2147483647;
  for(let i=0;i<8;i++)for(let j=0;j<8;j++){if(h()>.34)continue;const u=i*64,v=j*64;
    x.fillStyle=["#ffc466","#ffd58a","#ffb54a","#cfe2ff"][h()*h()*4|0];x.fillRect(u+22,v+14,20,35);
    x.fillStyle="#000";x.fillRect(u+31,v+14,2,35);if(h()<.4)x.fillRect(u+22,v+14,20,6+h()*14);}
});
/* la couche de peinture d'un mur, inscrite dans u : 1024 par couche */
function coucheFacade(){return T.int(T.floor(T.uv().x.div(1024).add(.01)));}
/* façades de l'éco, en 512 : couleur, et fenêtres allumées dans l'alpha */
function murEco(){
  const N=512,d=new Uint8Array(N*N*4*7),nuit=fenetresAllumees(),jour=facade();
  for(let k=0;k<7;k++){const o=k*N*N*4;
    if(k<2){for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=((N-1-y)*N+x)*4,j=o+(y*N+x)*4;for(let c=0;c<3;c++)d[j+c]=jour[i+c];d[j+3]=nuit[i];}}
    else{const g=facadePBR(N,k,false);let e;do e=g.next();while(!e.done);const[a,b]=e.value;d.set(a,o);for(let i=0;i<a.length;i+=4)d[o+i+3]=b[i+2];}}
  const t=texDonnees(d,N,7);ANISO.liste.push(t);
  const m=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide,emissive:0x000000}),a=T.texture(t,T.uv().div(8)).depth(coucheFacade());
  m.colorNode=T.vec4(a.rgb,1);m.emissiveNode=T.materialEmissive.mul(T.vec3(1,.8,.44)).mul(a.a);return m;
}
const couche=n=>new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide,polygonOffset:n>0,polygonOffsetFactor:-n,polygonOffsetUnits:-2*n});
export const MAT={plat:couche(0),parc:couche(1),route:couche(2),aire:couche(3),lit:couche(4),rail:couche(5),passage:couche(5),
  mur:murEco(),
  eau:couche(0),
  verre:new THREE.MeshPhongMaterial({vertexColors:true,transparent:true,opacity:.45,depthWrite:false,side:THREE.DoubleSide,shininess:100,specular:0xbfd8ea})};
/* la famille de chaque matière : habiller() lui donne sa version réaliste en standard et en ultra */
for(const[k,f]of Object.entries({parc:"sol",route:"sol",aire:"sol",lit:"sol",passage:"sol",rail:"railSteel",mur:"facade",eau:"eau",verre:"vitrage"}))MAT[k].userData.pbr=f;
laque.userData.pbr="tramBody";verre.userData.pbr="tramGlass";
export const lots=new Map(),zones=[],teinte=new THREE.Color();
const UV0=[.05,.05];
/* poteaux qu'une rame déraillée peut renverser : chacun retient où sont ses triangles dans la géométrie groupée (voir l'assemblage dans city-arbres.js)
   { x, y, z, poser(M) : le dessine déplacé par la matrice M, butee(dx, dz) : angle où il touche le sol } */
export const POTEAUX=[];let enCours=null;
export function poteau(p,dessin){enCours=[];dessin();POTEAUX.push({x:p.x,y:p.y,z:p.z,l:enCours});enCours=null;}
export function tri(m,a,b,c,col,ua=UV0,ub=UV0,uc=UV0){
  if(gameState.CALQUE==="off")return;
  const k=(gameState.CALQUE||"")+m+":"+Math.floor(a[0]/250)+","+Math.floor(a[2]/250);
  const large_=Math.max(Math.hypot(b[0]-a[0],b[2]-a[2]),Math.hypot(c[0]-a[0],c[2]-a[2]),Math.hypot(c[0]-b[0],c[2]-b[2]));
  let L=lots.get(k);if(!L)lots.set(k,L={m,p:[],c:[],u:[],g:[],cal:gameState.CALQUE});
  const e=Math.max(a[1],b[1],c[1])-Math.min(a[1],b[1],c[1]),q=e<Math.max(.5,.25*large_)?genreSol(m,col):0;
  teinte.set(col);
  const pose=(a,b,c,ua,ub,uc)=>{if(enCours)enCours.push([L,L.p.length]);L.g.push(q,q,q);
    L.p.push(a[0],a[1],a[2],b[0],b[1],b[2],c[0],c[1],c[2]);
    for(let i=0;i<3;i++)L.c.push(teinte.r,teinte.g,teinte.b);
    L.u.push(ua[0],ua[1],ub[0],ub[1],uc[0],uc[1]);};
  if(!RELIEF)return pose(a,b,c,ua,ub,uc);
  if(SOCLE.h!==null){ // étages de niveau ; le pied du mur suit le terrain, enterré de 1,2 m
    const n=(p,u)=>{const d=SOCLE.h-altitude(p[0],p[2]);return SOCLE.net||p[1]>.02?[[p[0],p[1]+d,p[2]],u]:[[p[0],-1.2,p[2]],u===UV0?u:[u[0],(-1.2-d)/3.2]];},A=n(a,ua),B=n(b,ub),C=n(c,uc);
    return pose(A[0],B[0],C[0],A[1],B[1],C[1]);}
  if(Math.max(a[1],b[1],c[1])<1.2)decouper([[...a,...ua],[...b,...ub],[...c,...uc]],(a,b,c)=>pose(a,b,c,a.slice(3),b.slice(3),c.slice(3)));
  else pose(a,b,c,ua,ub,uc);
}
export function quad(m,a,b,c,d,col,u){if(u){tri(m,a,b,c,col,u[0],u[1],u[2]);tri(m,a,c,d,col,u[0],u[2],u[3]);}else{tri(m,a,b,c,col);tri(m,a,c,d,col);}}
const v2=p=>new THREE.Vector2(p[0],p[1]);
export function triangles(rings){
  const c=rings[0].map(v2),h=rings.slice(1).map(r=>r.map(v2)),t=THREE.ShapeUtils.triangulateShape(c,h),tous=c.concat(...h);
  return t.map(i=>i.map(j=>tous[j]));
}
export function surfacePlane(m,rings,y,col){for(const[a,b,c]of triangles(rings))tri(m,[a.x,y,a.y],[b.x,y,b.y],[c.x,y,c.y],col);}
/* parois verticales le long d'un contour ; fenetres=true applique la façade de tuffeau, MODERNE celle de béton et de métal (le décalage de u la signale à la matière) */
export const MODERNE=1024;
/* à côté d'un mur mitoyen non dessiné, un mur déborde de 4 cm : sans cela, le jour passerait par la jointure */
export function deborder(r,i,cache){
  const n=r.length,a=r[i],b=r[(i+1)%n],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,x=(b[0]-a[0])/l*.04,z=(b[1]-a[1])/l*.04;
  return[cache((i+n-1)%n)?[a[0]-x,a[1]-z]:a,cache((i+1)%n)?[b[0]+x,b[1]+z]:b];
}
/* STYLES : couches de la peinture des façades, choisies par u (1024 par couche) */
export const STYLES={ancien:0,bureaux:1,enduit:2,residence:3,hangar:4,rdc:5,hopital:6};
export function parois(m,r,y0,y1,col,fenetres,cache){
  let u=fenetres===MODERNE?MODERNE:0;
  for(let i=0;i<r.length;i++){
    const cote=cache?deborder(r,i,cache):[r[i],r[(i+1)%r.length]],[a,b]=cote,l=Math.hypot(b[0]-a[0],b[1]-a[1]),u1=u+l/3.2;
    if(!cache||!cache(i))quad(m,[a[0],y0,a[1]],[b[0],y0,b[1]],[b[0],y1,b[1]],[a[0],y1,a[1]],col,fenetres?[[u,y0/3.2],[u1,y0/3.2],[u1,y1/3.2],[u,y1/3.2]]:null);
    u=Math.ceil(u1);
  }
}
/* boîte orientée : w en travers, l dans le sens de la marche */
export function bloc3(m,x,y,z,w,h,l,yaw,col){if(y>.3&&y<2.5&&h<3.2&&Math.min(w,l)<1.6&&[0,-.45,.45].some(k=>ASPHALTE(x+k*l*Math.sin(yaw),z+k*l*Math.cos(yaw))))return;
  const co=Math.cos(yaw),si=Math.sin(yaw),p=(i,j,k)=>[x+i*w/2*co+k*l/2*si,y+j*h/2,z-i*w/2*si+k*l/2*co];
  quad(m,p(-1,1,-1),p(1,1,-1),p(1,1,1),p(-1,1,1),col);
  quad(m,p(-1,-1,-1),p(1,-1,-1),p(1,1,-1),p(-1,1,-1),col);quad(m,p(-1,-1,1),p(1,-1,1),p(1,1,1),p(-1,1,1),col);
  quad(m,p(-1,-1,-1),p(-1,-1,1),p(-1,1,1),p(-1,1,-1),col);quad(m,p(1,-1,-1),p(1,-1,1),p(1,1,1),p(1,1,-1),col);
}
/* poutre carrée entre deux points */
export function poutre(a,b,e,col,m="plat"){if(a[1]<.6&&b[1]>.6&&Math.abs(a[0]-b[0])<.3&&Math.abs(a[2]-b[2])<.3&&ASPHALTE(a[0],a[2]))return;
  const d=V(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize(),u=Math.abs(d.y)>.95?V(1,0,0):V(0,1,0);
  const s=u.clone().cross(d).setLength(e/2),t=d.clone().cross(s).setLength(e/2);
  const c=(p,i,j)=>[p[0]+s.x*i+t.x*j,p[1]+s.y*i+t.y*j,p[2]+s.z*i+t.z*j];
  for(const[i,j,k,l]of[[1,1,-1,1],[-1,1,-1,-1],[-1,-1,1,-1],[1,-1,1,1]])quad(m,c(a,i,j),c(a,k,l),c(b,k,l),c(b,i,j),col);
}
export function tour(x,z,r0,r1,y0,y1,col,n=18){
  for(let i=0;i<n;i++){const a=i/n*2*Math.PI,b=(i+1)/n*2*Math.PI,p=(r,t,y)=>[x+r*Math.cos(t),y,z+r*Math.sin(t)];
    quad("plat",p(r0,a,y0),p(r0,b,y0),p(r1,b,y1),p(r1,a,y1),col);
    if(r1>.05)tri("plat",[x,y1,z],p(r1,a,y1),p(r1,b,y1),col);}
}
/* voies pavées : partout le même gris. En standard et en ultra, le pavé dessiné par pavesPBR suit les rails. u : décalage par rapport à l'axe, plus 100 (ailleurs u reste sous 50) ; v : distance le long de la voie, en mètres, ramenée près de 0 pour la précision */
export const PAVE_VOIE=0x84868a;
export const uvPaves=(c,a,b,a2,b2,s,t)=>{if(c!==PAVE_VOIE)return null;const o=Math.floor(s/2.4)*2.4;return[[100+a,s-o],[100+b,s-o],[100+b2,t-o],[100+a2,t-o]];};
/* ruban le long d'un chemin, entre les décalages a et b : facettes courtes en courbe, longues en ligne droite */
export function bande(ch,a,b,y,col,m,s0=0,s1=ch.L,maxi=8){
  const angle=s=>{const p=ch.pt(s),q=ch.pt(s+1);return Math.atan2(q.z-p.z,q.x-p.x);};
  let s=s0,g=ch.pt(s0,a,y),d=ch.pt(s0,b,y);
  while(s<s1-1e-6){
    const h0=angle(s);let t=Math.min(s1,s+1);
    while(t<s1&&t-s<maxi){let e=Math.abs(angle(t)-h0);if(e>Math.PI)e=2*Math.PI-e;if(e>.012)break;t=Math.min(s1,t+1);}
    const g2=ch.pt(t,a,y),d2=ch.pt(t,b,y),c=typeof col==="function"?col(s):col;
    quad(m,[g.x,g.y,g.z],[d.x,d.y,d.z],[d2.x,d2.y,d2.z],[g2.x,g2.y,g2.z],c,m==="lit"?uvPaves(c,a,b,a,b,s,t):null);g=g2;d=d2;s=t;
  }
}
/* ruban le long d'une polyligne quelconque */
export function trait(pts,larg,y,col,m,decal=0){
  const h=larg/2;let s=0;
  for(let i=1;i<pts.length;i++){
    const a=pts[i-1],b=pts[i],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);if(!l)continue;
    const nx=-dz/l,nz=dx/l,ex=dx/l*Math.min(h*.4,.8),ez=dz/l*Math.min(h*.4,.8);
    const p=(q,o,sx,sz)=>[q[0]+nx*o+sx,y,q[1]+nz*o+sz];
    quad(m,p(a,decal-h,-ex,-ez),p(a,decal+h,-ex,-ez),p(b,decal+h,ex,ez),p(b,decal-h,ex,ez),col,m==="lit"?uvPaves(col,decal-h,decal+h,decal-h,decal+h,s-Math.min(h*.4,.8),s+l+Math.min(h*.4,.8)):null);s+=l;
  }
}
export function cadreDe(r){let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const p of r){if(p[0]<x0)x0=p[0];if(p[0]>x1)x1=p[0];if(p[1]<z0)z0=p[1];if(p[1]>z1)z1=p[1];}return[x0-.01,x1+.01,z0-.01,z1+.01,r.length];}
export function dans(r,x,z){let k=r.cad;if(!k||k[4]!==r.length)k=r.cad=cadreDe(r);if(x<k[0]||x>k[1]||z<k[2]||z>k[3])return false;let c=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const a=r[i],b=r[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])c=!c;}return c;}
export const centre=r=>{let x=0,z=0;for(const p of r){x+=p[0];z+=p[1]}return[x/r.length,z/r.length];};
export const aire=r=>{let a=0;for(let i=0;i<r.length;i++){const p=r[i],q=r[(i+1)%r.length];a+=p[0]*q[1]-q[0]*p[1];}return Math.abs(a)/2;};

/* ---------- matières réalistes (PBR) des profils standard (medium) et ultra (high) ; l'éco (low) garde les matières d'origine ---------- */
export async function detectGraphicsProfile(rendu){
  /* WebGPU ne donne souvent que la marque (« amd rdna-3 ») ; WebGL donne le modèle : il est interrogé dans les deux cas */
  const b=rendu.backend,i=b.device&&b.device.adapterInfo||!b.gl&&(await navigator.gpu?.requestAdapter().catch(()=>null))?.info,g=b.gl||document.createElement("canvas").getContext("webgl2"),x=g&&g.getExtension("WEBGL_debug_renderer_info");
  const carte=x&&String(g.getParameter(x.UNMASKED_RENDERER_WEBGL))||(i?[i.vendor,i.architecture,i.device,i.description].join(" "):"");
  if(g&&!b.gl)g.getExtension("WEBGL_lose_context")?.loseContext();
  const logiciel=/swiftshader|llvmpipe|basic render/i.test(carte);   // pas d'accélération graphique : tout est calculé par le processeur
  const profil=matchMedia("(pointer:coarse)").matches?"low":/nvidia|geforce|quadro|radeon (rx|pro)|apple m\d+ (pro|max|ultra)/i.test(carte)&&!(navigator.hardwareConcurrency<=4)?"high":"medium";
  return{profil,carte,logiciel};
}
/* la lumière ambiante vient déjà de l'éclairage de la scène : l'image du ciel n'ajoute que les reflets */
const reflets=Base=>class extends Base{
  setupEnvironment(b){const n=super.setupEnvironment(b);if(n){const s=n.setup;n.setup=c=>{const garde=c.context.irradiance;c.context.irradiance=T.vec3(0).toVar();const o=s.call(n,c);c.context.irradiance=garde;return o;};}return n;}
  setupDiffuseColor(b){super.setupDiffuseColor(b);if(this.solPart!==undefined&&gameState.SOL)gameState.SOL(b);}
  customProgramCacheKey(){return super.customProgramCacheKey()+"|"+this.lotPBR+(this.solPart!==undefined?"|sol":"");}
};
export const Standard=reflets(THREE.MeshStandardNodeMaterial),Verni=reflets(THREE.MeshPhysicalNodeMaterial);
/* filtre de Sobel sur un relief qui se répète : pentes en x et en y, codées de 0 à 255 autour de 128 */
function sobel(h,N,force,sortie,c){
  const m=N-1,q=force*N/512;
  for(let y=0;y<N;y++){const a=((y-1)&m)*N,b=y*N,d=((y+1)&m)*N;
    for(let x=0;x<N;x++){const l=(x-1)&m,r=(x+1)&m,k=(b+x)*4+c;
      sortie[k]=Math.max(0,Math.min(255,128-(h[a+r]+2*h[b+r]+h[d+r]-h[a+l]-2*h[b+l]-h[d+l])*q));
      sortie[k+1]=Math.max(0,Math.min(255,128-(h[d+l]+2*h[d+x]+h[d+r]-h[a+l]-2*h[a+x]-h[a+r])*q));}}
}
/* une façade de 8 travées sur 8 étages : couleur + rugosité, puis pentes + fenêtres allumées. couche : voir STYLES */
function*facadePBR(N,couche,normales){
  const moderne=couche===1;
  const E=N/512,toile=()=>{const c=typeof document==="undefined"?new OffscreenCanvas(N,N):document.createElement("canvas");c.width=c.height=N;const x=c.getContext("2d",{willReadFrequently:true});x.scale(E,E);return x;};
  const C=toile(),R=toile();let g=[12345,777,4242,9091,3131,5757,6464][couche];const h=()=>(g=(g*48271)%2147483647)/2147483647;
  /* chaque élément est peint deux fois : sa couleur, puis relief (rouge), rugosité (vert) et lumière (bleu) */
  const p=(col,x,y,w,l,haut,rug=.88,lum=0)=>{C.fillStyle=col;C.fillRect(x,y,w,l);R.fillStyle="rgb("+[haut*255,rug*255,lum*255].map(Math.round)+")";R.fillRect(x,y,w,l);};
  const gris=(v,t=[1,1,1])=>"rgb("+t.map(k=>Math.round(Math.min(1,v*k)*255))+")";
  const vitre=(x,y,w,l,lum)=>{const v=.42+h()*.2;p(gris(v,[.86,.97,1.1]),x,y,w,l,.3,.08,lum);
    if(h()<.6){const q=w*(.14+h()*.16),t=gris(.72+h()*.2,[1,.97,.9]);for(const X of[x,x+w-q]){C.globalAlpha=.55;C.fillStyle=t;C.fillRect(X,y,q,l);C.globalAlpha=1;}}   /* rideaux derrière la vitre */
    else if(h()<.4){C.globalAlpha=.5;C.fillStyle="#e9e6dc";C.fillRect(x,y,w,l*(.2+h()*.5));C.globalAlpha=1;}};
  const eclaire=()=>h()>.34?0:h()<.8?.75:1;
  if(moderne){
    p("#eceeee",0,0,512,512,.5);
    for(let j=0;j<8;j++)for(let i=0;i<8;i++){const u=i*64,v=j*64;
      if((j+(i>>2))%3===0)for(let k=0;k<64;k+=4)p(k%8?"#d9dde0":"#c3c9cd",u+k,v+53,4,11,k%8?.62:.42,.45);          /* bardage nervuré */
      p("#b9bdbf",u,v+63,64,1,.3);p("#b9bdbf",u,v,1,64,.3);                                                     /* joints des panneaux */
      p("#5b6369",u+5,v+9,54,42,.42,.4);const l=eclaire();for(const X of[6.5,24.5,42.5])vitre(u+X,v+10.5,15.5,39,l);
      p("#cfd3d5",u+3,v+51,58,2,.75);}
  }else if(couche===2){                                                                                        /* enduit taloché, volets battants */
    p("#f4f2ec",0,0,512,512,.5,.86);for(let k=0;k<260;k++){C.globalAlpha=.05;C.fillStyle=h()<.5?"#8f8874":"#fff";C.fillRect(h()*512,h()*512,20+h()*60,10+h()*40);C.globalAlpha=1;}
    for(let j=0;j<8;j++)for(let i=0;i<8;i++){const u=i*64,v=j*64;
      p("#e9e5da",u+18,v+10,28,42,.6);p("#8d877a",u+20.4,v+12.4,23.2,37.5,.3);vitre(u+21,v+13,22,36.5,eclaire());
      for(const X of[21,31.3,41.8])p("#f6f5f0",u+X,v+13,X===31.3?1.5:1.2,36.5,.45,.6);for(const Y of[13,30,48.4])p("#f6f5f0",u+21,v+Y,22,1.1,.45,.6);
      for(const X of[6.5,45.5]){p("#8fa3ad",u+X,v+11,12,40.5,.7,.7);for(const Y of[17,43])p("#74868f",u+X,v+Y,12,2,.76,.7);for(let q=3;q<12;q+=3)p("#7c8f99",u+X+q,v+11,.5,40.5,.6,.7);}
      p("#cbc3b0",u+17,v+51.5,30,2.2,.85);C.globalAlpha=.16;p("#4b463b",u+18,v+53.7,28,2,.5);C.globalAlpha=1;}
  }else if(couche===3){                                                                                        /* résidence : baies et balcons filants, une travée pleine sur quatre */
    p("#f1f1ee",0,0,512,512,.5);
    for(let j=0;j<8;j++)for(let i=0;i<8;i++){const u=i*64,v=j*64;
      p("#cfcfca",u,v+62.6,64,1.4,.42);
      if(i%4===3){p("#8b9094",u+21,v+17,22,25,.35);vitre(u+22,v+18,20,23,eclaire());p("#eef0f0",u+31.4,v+18,1.3,23,.45,.6);continue;}
      p("#c4c5c1",u+4,v+2,56,59,.3);p("#70767a",u+8,v+9,48,52,.28);const l=eclaire();for(const X of[9,25,41])vitre(u+X,v+10,14.4,50,l);
      C.globalAlpha=.42;C.fillStyle="#20262b";C.fillRect(u+4,v+2,56,7);C.fillRect(u+4,v+9,3,52);C.globalAlpha=1;                                     /* ombre de la dalle du dessus */
      if(i%4===0){p("#dfe6e8",u,v+38,64,22,.8,.3);for(let k=0;k<64;k+=16)p("#9aa3a8",u+k,v+37,1,23,.85,.5);}                                       /* garde-corps vitré */
      else for(let k=0;k<64;k+=3)p("#5a6166",u+k,v+38,.9,22,.85,.5);
      p("#6d757a",u,v+36.8,64,1.6,.9,.5);p("#fafaf7",u,v+59.5,64,4.5,.92);C.globalAlpha=.3;C.fillStyle="#30363a";C.fillRect(u,v+63.2,64,.8);C.globalAlpha=1;}
  }else if(couche===4){                                                                                        /* hangar : bardage nervuré, bandeau vitré en haut, portes en bas */
    for(let k=0;k<512;k+=4)p(k%8?"#eceeee":"#d2d6d8",k,0,4,512,k%8?.66:.42,.5);
    for(let j=0;j<8;j++){p("#c2c7ca",0,j*64+63,512,1,.35,.5);
      for(let i=0;i<8;i++){const u=i*64,v=j*64;
        if(j%2===0){if(i%4<3){p("#767d82",u+1,v+14,62,20,.4,.5);const l=eclaire();for(const X of[2.5,22.5,42.5])vitre(u+X,v+15.5,19,17,l);}}
        else if(i%4===1){p("#5f676c",u+5,v+3,54,61,.3,.6);for(let y=5;y<64;y+=5)p("#a3abaf",u+7,v+y,50,4.2,.5,.5);}                              /* porte sectionnelle */
        else if(i%4===3){p("#6b7378",u+24,v+25,16,39,.35,.6);p("#c9ced0",u+25,v+26,14,38,.5,.5);p("#33393d",u+36,v+45,1.6,3,.8,.4);}}
      if(j%2)p("#8f9498",0,j*64+58,8,6,.5);}
  }else if(couche===5){                                                                                        /* rez-de-chaussée : seize boutiques de deux travées, puis ancien, maison, résidence, bureaux */
    const NOMS=["BOULANGERIE","PHARMACIE","CAFÉ","RESTAURANT","BAR","AGENCE","MODE","COIFFEUR","OPTICIEN","ÉPICERIE","À EMPORTER","LIBRAIRIE","FLEURS","TÉLÉPHONIE","DÉCORATION","BOUTIQUE"],
      TONS=["#6b3f2a","#1f7a4a","#24543f","#7a2430","#1d1f22","#1f4e7a","#2a2a2e","#5b4a78","#20607a","#2f6b3a","#b5452a","#24406b","#4a6b3a","#33383d","#8a6a3c","#7a3a52"];
    p("#d9d2c2",0,0,512,512,.5);
    for(let k=0;k<16;k++){const u=k%4*128,v=(k>>2)*64,t=TONS[k];
      p("#d6cfbe",u,v,128,64,.45);p(t,u+4,v+6,120,58,.6,.6);p(t,u+3,v+5,122,13,.8,.55);
      C.fillStyle="#f6f1e4";C.font="700 9.5px Arial, sans-serif";C.textAlign="center";C.textBaseline="middle";C.fillText(NOMS[k],u+64,v+12,112);
      R.fillStyle="rgb(210,140,140)";R.font=C.font;R.textAlign="center";R.textBaseline="middle";R.fillText(NOMS[k],u+64,v+12,112);
      const porte=k%3===0?52:k%3===1?8:96,l=.75;
      for(const[x,w]of porte===52?[[8,41],[79,41]]:porte===8?[[35,41],[79,41]]:[[8,41],[52,41]]){vitre(u+x,v+21,w,34,l);
        for(let q=0;q<w-5;q+=4+h()*4)p(["#c8a26a","#e3ddd0","#a94f3c","#5f7f8c","#d8c24a","#6f8f5a"][h()*6|0],u+x+2+q,v+46+h()*3,3+h()*2,9-h()*3,.3,.5,l*.7);   /* étalage */
        p(t,u+x-1,v+55,w+2,9,.7,.6);}
      p("#1c2226",u+porte,v+20,24,44,.3,.4);vitre(u+porte+2,v+22,20,38,l);p("#d8d8d4",u+porte+(k&1?4:18),v+40,1,8,.9,.3);
      if(k%5===2||k%5===0){for(let q=0;q<120;q+=10)p(q%20?"#f3efe4":t,u+4+q,v+17,10,8,.95,.9);C.globalAlpha=.3;C.fillStyle="#111";C.fillRect(u+4,v+25,120,3);C.globalAlpha=1;}}   /* store */
    for(let i=0;i<8;i++){const u=i*64;let v=256;                                                              /* ancien : soubassement à refends, porte cochère */
      p("#ece4d3",u,v,64,64,.6);for(let y=0;y<56;y+=8)p("#c3b9a3",u,v+y,64,.9,.35);p("#e9e2d0",u,v,64,4,.8);p("#9d9a92",u,v+56,64,8,.65,.8);
      if(i%4===0){p("#d8cfb9",u+13,v+8,38,56,.75);p(["#2f4a3c","#3a2c22"][i>>2],u+17,v+13,30,51,.35,.5);p("#15181b",u+31.6,v+13,.9,51,.2);for(const X of[20,34.5])for(const Y of[17,34,49])p(["#3b5a4a","#4a392c"][i>>2],u+X,v+Y,9.5,12,.42,.5);p("#c9a44c",u+34,v+42,1.5,1.5,.9,.3);}
      else{p("#e4dbc6",u+16,v+9,32,42,.72);p("#8d877a",u+19,v+12,26,37,.3);vitre(u+20,v+13,24,35.5,eclaire());for(const X of[20,31.2,42.8])p("#efeee9",u+X,v+13,1.4,35.5,.45,.6);for(let k=0;k<24;k+=3.4)p("#1a1d20",u+20.5+k,v+13,.8,35.5,.9,.5);p("#d8cfb9",u+15,v+50,34,2,.85);}
      v=320;p("#f4f2ec",u,v,64,64,.5);p("#b9b2a2",u,v+57,64,7,.56);                                            /* maison : porte et fenêtres à volets */
      if(i%4===0){p("#e9e5da",u+18,v+10,28,54,.62);p(["#7a4a30","#355a72"][i>>2],u+21,v+13,22,49,.4,.5);vitre(u+25,v+17,14,12,eclaire());p("#d8d8d4",u+39,v+38,1.4,4,.9,.3);p("#a7a08f",u+16,v+61,32,3,.85);}
      else{p("#e9e5da",u+18,v+12,28,36,.6);vitre(u+21,v+15,22,31,eclaire());for(const X of[21,31.3,41.8])p("#f6f5f0",u+X,v+15,1.3,31,.45,.6);for(const X of[6.5,45.5]){p("#8fa3ad",u+X,v+13,12,35,.7,.7);p("#74868f",u+X,v+19,12,2,.76);p("#74868f",u+X,v+40,12,2,.76);}p("#cbc3b0",u+17,v+48,30,2.2,.85);}
      v=384;p("#dedfdb",u,v,64,64,.5);p("#fafaf7",u,v,64,4,.85);                                               /* résidence : hall vitré, garages */
      if(i%4===0){p("#4c5357",u+6,v+10,52,54,.35,.4);for(const X of[8,34])vitre(u+X,v+12,22,50,.75);p("#d8d8d4",u+30.5,v+34,1,10,.9,.3);p("#d8d8d4",u+33.2,v+34,1,10,.9,.3);}
      else if(i%4===2){p("#8b9094",u+16,v+18,32,20,.35);vitre(u+17,v+19,30,18,eclaire());}
      else{p("#8d9498",u+6,v+16,52,48,.35,.6);for(let y=17;y<64;y+=6)p("#b9bfc1",u+7,v+y,50,5.2,.5,.55);}
      v=448;p("#d5d9db",u,v,64,64,.5);p("#5b6369",u+2,v+6,60,58,.4,.4);const l=eclaire()||.6;for(const X of[3.5,23.5,43.5])vitre(u+X,v+8,17.5,54,l);p("#eceeee",u,v,64,6,.8);   /* bureaux : rez-de-chaussée vitré */
      if(i%4===0){p("#30363a",u+21,v+8,22,56,.3,.4);vitre(u+23,v+14,8.4,50,l);vitre(u+32.6,v+14,8.4,50,l);}}
  }else if(couche===6){                                                                                        /* CHU : béton clair, fenêtres étroites et serrées entre des nervures ; rez-de-chaussée vitré en bas, entrée aux travées 0 et 1 */
    p("#f3f1ea",0,0,512,512,.5);
    for(let j=0;j<7;j++)for(let i=0;i<8;i++){const u=i*64,v=j*64,l=eclaire();
      p("#dcd9d0",u,v+61,64,3,.62);p("#a8a69f",u,v+60.2,64,.8,.35);
      for(const X of[4,25.4,46.8]){p("#4a5157",u+X,v+12,13.4,37,.28);vitre(u+X+1,v+13,11.4,35,l);p("#e9e7df",u+X+1,v+24,11.4,1.4,.45,.6);
        if(h()<.35)p("#e6e2d6",u+X+1,v+13,11.4,6+h()*16,.33,.7,l*.5);p("#fbfaf5",u+X-3.6,v+9,3.2,43,.72);p("#d4d1c7",u+X-.6,v+49,14.6,1.6,.7);}}
    for(let i=0;i<8;i++){const u=i*64,v=448;p("#e6e3da",u,v,64,64,.55);p("#f8f7f2",u,v,64,7,.75);p("#8f9092",u,v+57,64,7,.6);
      if(i<2)continue;p("#4c5357",u+5,v+14,54,40,.3,.4);const l=eclaire();for(const X of[6.5,24.5,42.5])vitre(u+X,v+15.5,15,37,l);}
    p("#4c5357",6,452,116,60,.3,.4);for(const X of[8,36.5,65.5,94])vitre(X,470,26.5,40,.8);p("#2563a8",3,451,122,16,.85,.5);
    C.fillStyle="#fff";R.fillStyle="rgb(225,130,200)";for(const X of[C,R]){X.font="700 11px Arial, sans-serif";X.textAlign="center";X.textBaseline="middle";X.fillText("CHU DE NANTES",64,459.5,112);}
  }else{
    for(let j=0;j<32;j++)for(let i=-1;i<16;i++)p(gris(.93+h()*.07,[1,.985,.95]),i*32+(j&1)*16+.35,j*16+.35,31.3,15.3,.5+h()*.03);   /* pierres de tuffeau */
    C.globalCompositeOperation="destination-over";C.fillStyle="#cfc6b2";C.fillRect(0,0,512,512);C.globalCompositeOperation="source-over";
    R.globalCompositeOperation="destination-over";R.fillStyle="rgb(110,235,0)";R.fillRect(0,0,512,512);R.globalCompositeOperation="source-over";
    for(let j=0;j<8;j++){p("#e9e2d0",0,j*64+60,512,3,.72);p("#bdb39c",0,j*64+63,512,.8,.4);                                       /* bandeau d'étage */
      for(let i=0;i<8;i++){const u=i*64,v=j*64;
        p("#f3ecdc",u+16,v+5,32,53,.66);p("#e4dbc6",u+14.5,v+3.5,35,2.5,.8);p("#8d877a",u+19.4,v+8.4,25.2,48,.3);                     /* encadrement */
        const l=eclaire();vitre(u+20,v+9,24,47,l);
        for(const X of[20,31.2,42.8])p("#efeee9",u+X,v+9,X===31.2?1.7:1.2,47,.45,.6);for(const Y of[9,20,31.5,43,54.6])p("#efeee9",u+20,v+Y,24,1.1,.45,.6);   /* petits bois */
        if(h()<.28)for(const X of[7,44.5]){p(["#8fa3ad","#a9b3a0","#b7b0a2"][j%3],u+X,v+8,12.5,49,.7,.7);for(let k=0;k<49;k+=3)p("#6f7f88",u+X+1,v+8+k,10.5,.7,.55,.7);}   /* volets */
        p("#d8cfb9",u+15,v+57,34,2,.85);
        for(let k=0;k<=26;k+=2.6)p("#15181b",u+18.5+k,v+44,.75,13,.9,.5);p("#15181b",u+18,v+43,28.5,1.3,.95,.5);p("#15181b",u+18,v+55.6,28.5,.8,.95,.5);}         /* garde-corps */
    }
  }
  yield;
  const c=C.getImageData(0,0,N,N).data;yield;const q=R.getImageData(0,0,N,N).data;yield;
  /* une image commence par le haut, une texture par le bas */
  const A=new Uint8Array(N*N*4),B=new Uint8Array(N*N*4),H=new Float32Array(N*N);
  for(let y=0;y<N;y++){for(let x=0;x<N;x++){const s=((N-1-y)*N+x)*4,k=(y*N+x)*4,grain=q[s+1]>200?(h()-.5)*10:0;
    A[k]=c[s]+(grain>0&&c[s]>245?0:grain);A[k+1]=c[s+1]+(grain>0&&c[s+1]>245?0:grain);A[k+2]=c[s+2]+(grain>0&&c[s+2]>245?0:grain);A[k+3]=q[s+1];B[k]=B[k+1]=128;B[k+2]=q[s+2];B[k+3]=255;H[y*N+x]=q[s]/255+grain*.002;}
    if(y%32===0)yield;}
  if(normales)sobel(H,N,150,B,0);
  return[A,B];
}
/* pavés usés des voies, dessinés pierre par pierre : 2,40 m de côté, sans raccord visible, rangs en travers des rails. Rend [couleur, pentes + rugosité] */
function*pavesPBR(N){
  let g=2718;const h=()=>(g=(g*48271)%2147483647)/2147483647,mm=2400/N,P=N*N;for(let i=0;i<9;i++)h();
  /* bruit qui se répète : n mailles par côté, plusieurs finesses */
  const bruit=(n,tours)=>{const o=new Float32Array(P);let f=.5;
    for(let t=0;t<tours&&n<=N;t++,n*=2,f/=2){const v=Float32Array.from({length:n*n},h);
      for(let y=0;y<N;y++){let w=y/N*n;const j=w|0,J=(j+1)%n*n;w-=j;w=w*w*(3-2*w);
        for(let x=0;x<N;x++){let u=x/N*n;const i=u|0,I=(i+1)%n;u-=i;u=u*u*(3-2*u);const a=v[j*n+i],b=v[J+i];o[y*N+x]+=f*(a+(v[j*n+I]-a)*u+(b+(v[J+I]-b)*u-a-(v[j*n+I]-a)*u)*w-.5);}}}
    return o;};
  const large=bruit(3,3);yield;const bosses=bruit(26,3);yield;const eclats=bruit(64,3);yield;const fin=bruit(300,2);yield;const grains=bruit(512,2);yield;
  const H=new Float32Array(P),C=new Float32Array(P*3),R=new Float32Array(P),D=new Float32Array(P).fill(-99);
  /* les joints : sable sombre, un peu de mousse par endroits */
  for(let k=0;k<P;k++){const s=.27+fin[k]*.34+grains[k]*.2+eclats[k]*.12,m=Math.max(0,Math.min(1,large[k]*5-.35))*.5;H[k]=-9+fin[k]*3+eclats[k]*3;R[k]=.96;C[k*3]=s*(1-m*.25);C[k*3+1]=s*(.98+m*.08);C[k*3+2]=s*(.93-m*.3);}
  yield;
  const RANGS=20,pas=2400/RANGS;let ligne=0;
  const bords=[];for(let j=0;j<RANGS;j++)bords.push(ligne=(h()-.5)*9);
  for(let j=0;j<RANGS;j++){
    /* des pierres de 9 à 19 cm, ramenées à la largeur de la dalle */
    const l=[];let total=0;while(total<2330){const w=92+h()*62+(h()<.18?34:0);l.push(w);total+=w;}
    let x0=h()*140;const e=2400/total,bas=j*pas+bords[j],haut=(j+1)*pas+bords[(j+1)%RANGS],onde=h()*6.28;
    const yb=(x,b,k)=>b+Math.sin(x/2400*6.2832*2+k*1.7)*3.5;
    for(const w0 of l){
      const w=w0*e,j1=1.4+h()*2.6,j2=1.4+h()*2.6,j3=1.2+h()*2.6,j4=1.2+h()*2.6,q=()=>(h()-.5)*9;
      const A=[[x0+j1+q(),yb(x0,bas,j)+j3+q()],[x0+w-j2+q(),yb(x0+w,bas,j)+j3+q()],[x0+w-j2+q(),yb(x0+w,haut,j+1)-j4+q()],[x0+j1+q(),yb(x0,haut,j+1)-j4+q()]];
      const cotes=A.map((a,i)=>{const b=A[(i+1)%4],dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy);return[-dy/L,dx/L,(a[0]*dy-a[1]*dx)/L];});
      const cx=x0+w/2,cy=(bas+haut)/2,rond=3.5+h()*6,px=(h()-.5)*.05,py=(h()-.5)*.05,niveau=(h()-.5)*3.2,usure=.5+h()*.5,dec=(h()*N|0)*N+(h()*N|0);
      /* gris de granit : plus ou moins clair, tirant vers le bleu, le beige ou, rarement, le roux */
      const r=h(),clair=.50+(h()+h()-1)*.11,te=r<.5?[.985,1,1.025]:r<.9?[1.012,1,.982]:r<.95?[1.018,1,.978]:[.97,1,1.02],moucheture=.6+h()*.8;
      const xa=Math.floor(Math.min(A[0][0],A[3][0])/mm)-1,xb=Math.max(A[1][0],A[2][0])/mm+1,ya=Math.floor(Math.min(A[0][1],A[1][1])/mm)-1,yz=Math.max(A[2][1],A[3][1])/mm+1;
      for(let Y=ya;Y<=yz;Y++)for(let X=xa;X<=xb;X++){
        const x=X*mm,y=Y*mm,k=((Y%N+N)%N)*N+(X%N+N)%N,kk=(k+dec)%P;
        /* distance au bord, coins arrondis, arête ébréchée */
        let s=0;for(const c of cotes){s+=Math.exp(-(c[0]*x+c[1]*y+c[2])/rond);}
        const d=-Math.log(s)*rond+eclats[kk]*10+fin[kk]*3+bosses[kk]*5;if(d<=0||d<=D[k])continue;D[k]=d;
        const b=1-Math.exp(-d/(4+usure*5.5)),grain=fin[kk],sel=grains[kk],creux=Math.max(0,-bosses[kk]-.13)*usure;
        H[k]=-7+b*(8.5+niveau)+b*((x-cx)*px+(y-cy)*py)+bosses[kk]*7.5*b+eclats[kk]*5+grain*2.2-creux*9;
        /* le dessus, poli, est plus clair ; le pourtour garde la crasse */
        const pt=Math.max(0,sel-.13)*.55-Math.max(0,-.13-sel)*.8;
        const v=(clair+bosses[kk]*.16+eclats[kk]*.13+grain*.12+sel*.08+pt*moucheture+large[k]*.13-creux*.5)*(.6+.4*(1-Math.exp(-d/6)))*(1+(b-.8)*.12);
        for(let c=0;c<3;c++)C[k*3+c]=v*te[c];R[k]=.93-b*.17*usure+eclats[kk]*.12;}
      x0+=w;}
    yield;}
  const A=new Uint8Array(P*4),B=new Uint8Array(P*4);let m=0;
  for(let k=0;k<P;k++){m+=C[k*3+1];}m=.49/(m/P);          // la teinte moyenne ne dépend pas du tirage
  for(let k=0;k<P;k++){for(let c=0;c<3;c++)A[k*4+c]=Math.max(0,Math.min(255,C[k*3+c]*m*255));A[k*4+3]=B[k*4+3]=255;B[k*4+2]=Math.max(0,Math.min(255,R[k]*255));}
  yield;sobel(H,N,4,B,0);return[A,B,hauteur(H,-10,6)];
}
/* ballast et gazon, 2,40 m de côté, sans raccord visible : [écarts de teinte du ballast, ceux du gazon, pentes des deux (ballast en rouge et vert, gazon en bleu et alpha)].
   La teinte se multiplie à la couleur du sol (128 : inchangée), pour servir au ballast gris comme au brun-rouge, et suivre les saisons */
function*ballastHerbe(N){
  let g=6151;const h=()=>(g=(g*48271)%2147483647)/2147483647,mm=2400/N,P=N*N;for(let i=0;i<9;i++)h();
  const H=new Float32Array(P),C=new Float32Array(P*3),S=new Uint8Array(P*4),mod=(x)=>((x%N)+N)%N;
  const sortir=()=>{const d=new Uint8Array(P*4),m=[0,0,0];for(let k=0;k<P*3;k++)m[k%3]+=C[k]/P;
    for(let k=0;k<P;k++){for(let c=0;c<3;c++)d[k*4+c]=Math.min(255,C[k*3+c]/m[c]*128);d[k*4+3]=255;}return d;};
  /* ballast : pierres concassées de 3 à 6 cm, chacune un petit polyèdre ; la plus haute cache les autres */
  H.fill(-60);C.fill(.12);
  const n=56,pas=2400/n;
  for(let e=0;e<4;e++){for(let j=0;j<n;j++){for(let i=0;i<n;i++){
      const x0=(i+h())*pas,y0=(j+h())*pas,r=15+h()*h()*17,z0=(e-3)*7+h()*16,al=.72+h()*.5,ang=h()*3.14,ca=Math.cos(ang),sa=Math.sin(ang),f=[];
      for(let k=0,q=0;k<7;k++){q+=.55+h()*.7;f.push([Math.cos(q),Math.sin(q),r*(.75+h()*.45),1.1+h()*1.6]);}                       // flancs
      for(let k=0;k<3;k++){const q=h()*6.283,p=.08+h()*.42;f.push([Math.cos(q),Math.sin(q),r*(.5+h()*.22)/p,p]);}                  // dessus, à peine penché
      const ton=.74+h()*.46+(h()<.07?.28:0)-(h()<.1?.22:0),ch=(h()-.5)*.10,R=r*1.45,facette=f.map(()=>.9+h()*.2);
      for(let Y=Math.floor((y0-R)/mm);Y<=(y0+R)/mm;Y++)for(let X=Math.floor((x0-R)/mm);X<=(x0+R)/mm;X++){
        const dx=X*mm-x0,dy=Y*mm-y0,u=(dx*ca+dy*sa)*al,v=(-dx*sa+dy*ca)/al;let z=1e9,w=0;
        for(let k=0;k<f.length;k++){const q=f[k],t=(q[2]-u*q[0]-v*q[1])*q[3];if(t<z){z=t;w=k;}}
        if(z<0)continue;const k=mod(Y)*N+mod(X),hz=z0+Math.min(z,r*1.1);if(hz<=H[k])continue;H[k]=hz;
        const s=ton*facette[w]*(w>6?1.05:.9)*(.95+h()*.1);C[k*3]=s*(1+ch);C[k*3+1]=s;C[k*3+2]=s*(1-ch);}
    }if(j%8===0)yield;}}
  /* le creux entre deux pierres reste sombre */
  const flou=(H,r)=>{const o=new Float32Array(P),t=new Float32Array(P),L=2*r+1;
    for(let y=0;y<N;y++){let s=0;for(let x=-r;x<=r;x++)s+=H[y*N+mod(x)];for(let x=0;x<N;x++){t[y*N+x]=s/L;s+=H[y*N+mod(x+r+1)]-H[y*N+mod(x-r)];}}
    for(let x=0;x<N;x++){let s=0;for(let y=-r;y<=r;y++)s+=t[mod(y)*N+x];for(let y=0;y<N;y++){o[y*N+x]=s/L;s+=t[mod(y+r+1)*N+x]-t[mod(y-r)*N+x];}}
    return o;};
  const ombrer=(r,p,mini)=>{const m=flou(H,Math.max(1,Math.round(r/mm)));for(let k=0;k<P;k++){const a=Math.max(mini,Math.min(1.12,1+(H[k]-m[k])*p));C[k*3]*=a;C[k*3+1]*=a;C[k*3+2]*=a;}};
  ombrer(16,.03,.3);yield;sobel(H,N,2.4,S,0);const ballast=sortir(),hb=hauteur(H,-20,32);yield;
  /* gazon : brins courts couchés dans tous les sens, quelques-uns secs, sur un fond de terre et d'ombre */
  H.fill(-14);for(let k=0;k<P;k++){const s=.42+h()*.12;C[k*3]=s*.9;C[k*3+1]=s;C[k*3+2]=s*.8;}
  const touffes=Array.from({length:400},()=>[h(),h(),h()]);
  for(let i=0;i<150000;i++){
    const T=touffes[h()*400|0],pres=h()<.3,x0=(pres?T[0]+(h()+h()-1)*.05:h())*2400,y0=(pres?T[1]+(h()+h()-1)*.05:h())*2400,L=22+h()*42,la=2.1+h()*1.9,z0=h()*13-6+(pres?4:0);
    let a=h()*6.283;const tour=(h()-.5)*.05,sec=h()<.03,v=.62+h()*.62+(pres?(T[2]-.5)*.16:0),ja=sec?1.55:.86+h()*.32,bl=sec?1.05:.72+h()*.5,vv=sec?1.12:1;
    let x=x0,y=y0;for(let d=0;d<L;d+=mm*.9){const q=d/L,l=la*(1-q*q*.8),z=z0+Math.sin(q*2.4)*9,s=v*(.78+q*.32),nx=-Math.sin(a),ny=Math.cos(a);
      for(let o=-l/2;o<=l/2+.01;o+=mm*.9){const k=mod(Math.round((y+ny*o)/mm))*N+mod(Math.round((x+nx*o)/mm));if(z<=H[k])continue;H[k]=z;C[k*3]=s*ja;C[k*3+1]=s*vv;C[k*3+2]=s*bl;}
      x+=Math.cos(a)*mm*.9;y+=Math.sin(a)*mm*.9;a+=tour*mm;}
    if(i%5000===0)yield;}
  ombrer(9,.024,.6);yield;
  /* sans grandes taches : vues de loin, elles dessineraient des rayures régulières */
  for(let c=0;c<3;c++){const V=new Float32Array(P);for(let k=0;k<P;k++)V[k]=C[k*3+c];const M=flou(flou(V,Math.round(45/mm)),Math.round(45/mm));for(let k=0;k<P;k++)C[k*3+c]/=M[k];}yield;sobel(H,N,.9,S,2);
  return[ballast,sortir(),S,hb,hauteur(H,-10,16)];
}
/* hauteurs d'un relief ramenées entre 0 (fond) et 255 (sommet) */
function hauteur(H,bas,haut){return Uint8Array.from(H,h=>Math.max(0,Math.min(255,(h-bas)/(haut-bas)*255)));}
/* toutes les images d'un profil, l'une après l'autre : rien ici ne dépend du reste du jeu, pour pouvoir tourner dans un autre fil */
function*peindre(N,haut){
  const s=yield*reliefs(N,true),o={sol:s.d};let p,a,b,c;[o.paveC,o.paveE,a]=yield*pavesPBR(N);[o.ballast,o.herbe,p,b,c]=yield*ballastHerbe(N);
  if(haut){o.pentes=p;const d=o.hauteurs=new Uint8Array(N*N*4);for(let k=0;k<N*N;k++){d[k*4]=a[k];d[k*4+1]=b[k];d[k*4+2]=c[k];}yield;}
  if(haut){o.n1=new Uint8Array(N*N*4);o.n2=new Uint8Array(N*N*4);for(const[k,c,f]of[[0,0,14],[1,2,20],[2,0,14],[3,2,20]]){sobel(s.ch[k],N,f,k<2?o.n1:o.n2,c);yield;}}
  /* les couches de façades l'une derrière l'autre : f, couleur et rugosité ; e, pentes et lumières, ou les lumières seules (un octet au lieu de quatre) quand il n'y a pas de relief.
     1024 points dans tous les profils : à 2048, elles prendraient à elles seules 256 Mo de mémoire graphique */
  const F=1024,P=F*F;o.f=new Uint8Array(P*4*7);o.e=new Uint8Array(P*(haut?4:1)*7);
  for(let k=0;k<7;k++){const[c,d]=yield*facadePBR(F,k,haut);o.f.set(c,k*c.length);if(haut)o.e.set(d,k*d.length);else for(let i=0;i<P;i++)o.e[k*P+i]=d[i*4+2];yield;}
  return o;
}
const TAILLES={medium:1024,high:2048};
/* dans un fil à part (Web Worker) ; s'il est refusé, par tranches de 8 ms entre les images du jeu. Rien si un autre choix est arrivé entre-temps */
let ouvrier=null;
async function fabriquer(nom,tour){
  const N=TAILLES[nom],haut=nom==="high";ouvrier?.terminate();ouvrier=null;
  try{
    const url=URL.createObjectURL(new Blob([[reliefs,sobel,facadePBR,pavesPBR,ballastHerbe,hauteur,peindre].join("\n")+";const g=peindre("+N+","+haut+");let e;do e=g.next();while(!e.done);postMessage(e.value,Object.values(e.value).map(a=>a.buffer));"],{type:"text/javascript"}));
    const w=ouvrier=new Worker(url),o=await new Promise((oui,non)=>{w.onmessage=e=>oui(e.data);w.onerror=e=>{e.preventDefault();non(e);};});
    w.terminate();URL.revokeObjectURL(url);return o;
  }catch(e){
    const g=peindre(N,haut);
    for(let t=performance.now(),e;;){e=g.next();if(tour!==demande)return null;if(e.done)return e.value;if(performance.now()-t>8){await new Promise(r=>setTimeout(r,8));t=performance.now();}}
  }
}
let demande=0,jeu=null;                // jeu : les textures et matières en place {nom, tex, faites}
const CIEL={rt:null,gen:null};          // reflets : image du ciel, de l'horizon et du sol, refaite quand l'heure ou le temps change
export function majReflets(scene){
  if(!jeu)return;CIEL.gen||=new THREE.PMREMGenerator(gameState.rendu);
  CIEL.rt=CIEL.gen.fromScene(scene,0,.1,2000,{size:jeu.nom==="high"?256:128,renderTarget:CIEL.rt});
  for(const v of[...jeu.faites.values(),...AMIS])if(v.envMap!==CIEL.rt.texture){v.envMap=CIEL.rt.texture;v.needsUpdate=true;}
}
/* matières faites ailleurs (rame TFS) qui reçoivent aussi les reflets du ciel */
export const AMIS=new Set();
export function refleter(m){m.envMap=CIEL.rt?CIEL.rt.texture:null;m.needsUpdate=true;}
export function disposeTextures(){
  if(!jeu)return;for(const v of jeu.faites.values())v.dispose();for(const t of Object.values(jeu.tex))t.dispose();
  CIEL.rt?.dispose();CIEL.gen?.dispose();CIEL.rt=CIEL.gen=null;jeu=null;AMIS.forEach(refleter);
}
/* la version réaliste d'une matière : mêmes couleurs, image et réglages (partagés, ils continuent de suivre l'heure) */
/* une image de 2,40 m lue à deux endroits selon de grandes taches : la répétition ne se voit plus. creux : voir creuser() */
const tache=()=>T.texture(SOLTEX,T.positionWorld.xz.div(31)).level(5).b,AILLEURS=[.37,.61];
export function sansRepetition(t,creux){const q=T.positionWorld.xz.div(2.4),d=T.vec2(...AILLEURS);
  if(creux)return T.texture(t,q.add(creux.xy)).grad(T.dFdx(q),T.dFdy(q));
  return T.mix(T.texture(t,q),T.texture(t,q.add(d)),T.smoothstep(.4,.6,tache()));}
/* Ultra : vrai creux dans le sol. Le regard descend dans le relief jusqu'à toucher la matière, puis repart vers le soleil pour savoir si elle est à l'ombre.
   Rend le décalage à ajouter aux coordonnées de l'image (x, y) et la part de lumière (z) */
const SOLEIL=reglage(new THREE.Vector4(0,1,0,1),"vec4").onRenderUpdate((_,n)=>{const s=gameState.soleil;if(s)n.value.copy(s.position).normalize().setW(Math.min(1,s.intensity/1.8));});
function creuser(X,voie,est,pl){return T.Fn(()=>{
  const{float,vec2,vec3,vec4,select,texture,If,Loop,Break,positionWorld:M}=T,pave=voie?voie.greaterThan(.5):T.bool(false),q=M.xz.div(2.4).toVar(),
    uv=(voie?select(pave,T.uv().div(2.4),q):q).toVar(),gx=T.dFdx(uv).toVar(),gy=T.dFdy(uv).toVar(),px=T.cameraWorldMatrix.mul(vec4(T.dFdx(T.positionView),0)).xz.toVar(),py=T.cameraWorldMatrix.mul(vec4(T.dFdy(T.positionView),0)).xz.toVar();
  const loin=T.positionView.length(),fond=select(pave,float(.026),select(est(5),float(.055),select(est(4),float(.034),select(est(6),float(.026),float(0))))).mul(pl).mul(T.smoothstep(16,34,loin).oneMinus()).mul(NEIGE.mul(.8).oneMinus()).toVar();
  const masque=select(pave,vec3(1,0,0),select(est(5),vec3(0,1,0),vec3(0,0,1))).toVar(),o=vec3(select(pave,vec2(0),vec2(...AILLEURS).mul(T.step(.5,tache()))),1).toVar();
  /* du sol à l'image : les pavés suivent les rails, le reste les points cardinaux */
  const det=px.x.mul(py.y).sub(py.x.mul(px.y)).toVar(),versImage=d=>select(pave,gx.mul(d.x.mul(py.y).sub(d.y.mul(py.x))).add(gy.mul(px.x.mul(d.y).sub(px.y.mul(d.x)))).div(select(det.abs().lessThan(1e-12),float(1),det)),d.div(2.4));
  const lire=p=>texture(X.hauteurs,p).grad(gx,gy).rgb.dot(masque);
  If(fond.greaterThan(.001),()=>{
    const V=T.cameraPosition.sub(M),d=V.xz.div(V.y.max(.02)).negate().toVar();d.mulAssign(T.min(1,float(5).div(d.length().max(.001))));
    const pas=versImage(d).mul(fond).div(20).toVar(),p=uv.add(o.xy).toVar(),z=float(1).toVar(),h=lire(p).toVar(),ha=h.toVar();
    Loop(20,()=>{If(h.greaterThanEqual(z),()=>{Break();});ha.assign(h);p.addAssign(pas);z.subAssign(.05);h.assign(lire(p));});
    const a=h.sub(z).max(0),b=z.add(.05).sub(ha).max(0),t=a.div(a.add(b).max(.0001)).toVar();p.subAssign(pas.mul(t));z.addAssign(t.mul(.05));
    const S=SOLEIL.xyz,l=versImage(S.xz.div(S.y.max(.3))).mul(fond).toVar(),cache=float(0).toVar(),k=float(.06).toVar();
    Loop(8,()=>{cache.assign(cache.max(lire(p.add(l.mul(k))).sub(z.add(k)).mul(5)));k.mulAssign(1.42);});
    o.assign(vec3(p.sub(uv),float(1).sub(cache.min(1).mul(SOLEIL.w).mul(MOUILLE.mul(.7).oneMinus()).mul(.55))));
  });
  return o;})().toVar();}
function realiste(m){
  let v=jeu.faites.get(m);if(v)return v;
  const haut=jeu.nom==="high",f=m.userData.pbr,X=jeu.tex,verni=haut&&(f==="tramBody"||f==="tramGlass");
  v=new(verni?Verni:Standard)();THREE.Material.prototype.copy.call(v,m);jeu.faites.set(m,v);
  v.lotPBR=jeu.id+f;v.color=m.color;v.emissive=m.emissive||v.emissive;v.map=m.map||null;if(m.emissiveNode)eclairer(v,KCAB);
  if(m.solPart!==undefined)v.solPart=m.solPart;if(CIEL.rt)v.envMap=CIEL.rt.texture;
  const{float,vec3,mix,step,smoothstep,texture,positionWorld:M,normalWorldGeometry:ng}=T,plat=T.abs(ng.y);
  if(f==="sol"){
    v.solTex=X.sol;const paves=m===MAT.lit,vert=paves||m===MAT.parc||m.userData.herbe;const creux=haut&&vert&&creuser(X,paves&&step(50,T.uv().x),k=>T.floor(T.attribute("genre","float").add(.5)).equal(k),smoothstep(.3,.75,plat));if(vert)v.sols={creux,pave:paves&&X.paveC,ballast:paves&&X.ballast,herbe:X.herbe};
    const g0=T.floor(T.attribute("genre","float").add(.5)),g=T.select(g0.equal(9),float(2),g0),est=k=>T.step(T.abs(g.sub(k)),.4),pl=smoothstep(.3,.75,plat);
    const ech=float(3).add(est(2).mul(-.6)).add(est(3).mul(1.5)).add(est(4)).sub(est(5)).add(est(6).mul(5)).sub(est(7).mul(2.1)).add(est(8).mul(4)),q=M.xz.div(ech);
    /* sec : mat ; sous la pluie : pellicule d'eau, et flaques presque lisses là où la couleur les pose déjà (gameState.SOL) */
    const herbe=est(4).add(est(6)).min(1),flaque=smoothstep(.52,.6,texture(SOLTEX,M.xz.div(29)).level(4).b).mul(step(.5,g));
    v.roughnessNode=mix(float(.93).sub(est(2).add(est(7)).mul(.12)),mix(float(.42),float(.06),flaque),MOUILLE.mul(pl).mul(herbe.oneMinus())).add(NEIGE.mul(.05)).min(1);v.metalness=0;
    const uvP=paves&&T.uv(),voie=paves&&step(50,uvP.x).mul(pl),relief=paves&&(creux?texture(X.paveE,uvP.div(2.4).add(creux.xy)).grad(T.dFdx(uvP.div(2.4)),T.dFdy(uvP.div(2.4))):texture(X.paveE,uvP.div(2.4)));   // pentes, rugosité
    if(paves)v.roughnessNode=mix(v.roughnessNode,mix(relief.b,mix(float(.42),float(.06),flaque),MOUILLE).add(NEIGE.mul(.05)).min(1),voie);
    if(haut){
      const n1=texture(X.n1,q),n2=texture(X.n2,q),p2=vert&&sansRepetition(X.pentes,creux),pente=n1.rg.mul(est(1).add(est(3)).mul(.6)).add(n1.ba.mul(est(2))).add((vert?p2.ba:n2.rg).mul(est(4).add(est(6).mul(.6)))).add((paves?p2.rg:n2.ba).mul(est(5))).add(n2.ba.mul(est(7)));
      const poids=est(1).add(est(3)).mul(.6).add(est(2)).add(est(4)).add(est(6).mul(vert?.6:0)).add(est(5)).add(est(7)),d=pente.sub(poids.mul(.50196)).mul(2).mul(MOUILLE.mul(flaque).mul(.92).oneMinus()).mul(NEIGE.mul(.7).oneMinus()).mul(smoothstep(12,70,T.positionView.length()).oneMinus());   // au loin le relief scintillerait
      v.normalNode=T.select(plat.greaterThan(.7),T.cameraViewMatrix.transformDirection(vec3(d.x,1,d.y).normalize()),T.normalViewGeometry.mul(T.faceDirection));
      if(paves)v.normalNode=mix(v.normalNode,T.normalMap(vec3(relief.rg,1)),voie.mul(smoothstep(12,70,T.positionView.length()).oneMinus()).mul(NEIGE.mul(.7).oneMinus())).normalize();
    }
  }else if(f==="facade"){
    const u=T.uv(),couche=coucheFacade(),q=u.div(8),a=texture(X.f,q).depth(couche),b=texture(X.e,q).depth(couche),lum=haut?b.b:b.r;
    const socle=step(M.y,.9).mul(step(u.x,512)).mul(smoothstep(.3,.5,a.a)),vitre=smoothstep(.3,.15,a.a);v.map=null;
    v.colorNode=T.vec4(mix(a.rgb,vec3(.46,.47,.5).mul(texture(X.sol,M.xz.add(M.y).div(2)).r.mul(.5).add(.75)),socle),1);   /* soubassement de granit */
    v.roughnessNode=mix(a.a,float(.8),socle);v.metalnessNode=vitre.mul(.7);                                              /* vitres très réfléchissantes */
    v.emissiveNode=T.materialEmissive.mul(mix(vec3(1.3,1,.5),vec3(.8,.88,1),step(.9,lum))).mul(lum);
    if(haut)v.normalNode=T.normalMap(vec3(b.rg,1),T.vec2(1,1));
  }else if(f==="railSteel"){
    /* dessus poli par les roues, flancs rouillés ; les vieilles voies de garage, brunes, restent rouillées */
    const c=T.vertexColor(),neuf=step(c.r,c.b.add(.02)).mul(step(.7,plat));
    v.vertexColors=false;v.colorNode=T.vec4(mix(mix(c.rgb,vec3(.36,.2,.12),step(plat,.7)),vec3(.76,.73,.68),neuf),1);v.envMapIntensity=.45;v.metalnessNode=neuf.mul(.85);v.roughnessNode=mix(float(.92),float(.25),neuf);
  }else if(f==="eau"){v.roughness=L1?.14:.3;v.metalness=L1?.25:0;if(!L1)v.envMapIntensity=.45;}   // Loire et Erdre : brun-vert, opaque
  else if(f==="vitrage"){v.roughness=.08;v.metalness=.3;}
  else if(f==="tramBody"){v.metalness=0;v.roughness=haut?.5:.38;if(verni){v.clearcoat=.6;v.clearcoatRoughness=.08;}}
  else if(f==="tramGlass"){v.metalness=0;v.roughness=haut?.05:.12;if(verni)v.reflectivity=.9;
    /* une vitre vue de biais laisse moins voir l'intérieur et renvoie plus de ciel */
    v.opacityNode=mix(float(m.opacity),float(.8),T.abs(T.dot(T.normalViewGeometry,T.positionViewDirection)).oneMinus().pow(3));}
  else if(f==="cabDashboard"){
    /* plastique plus sombre vers le plancher ; en ultra, un grain, dans le repère de la cabine pour qu'il ne glisse pas quand la rame avance */
    const p=T.positionLocal,ombre=smoothstep(.85,1.95,p.y).mul(.45).add(.55),g=haut?texture(X.sol,T.vec2(p.x.add(p.y),p.z.add(p.y.mul(.6))).mul(2.5)).r.sub(.5):float(0);
    v.metalness=0;v.roughnessNode=float(.6).add(g.mul(.3));v.colorNode=T.vec4(T.materialColor.mul(g.mul(.22).add(1)).mul(ombre),1);}
  return v;
}
const origines=new WeakMap();           // matière d'origine de chaque version réaliste
export function habiller(racines){
  for(const r of racines)r.traverse(o=>{
    if(!o.isMesh)return;
    const vers=m=>{const b=origines.get(m)||m;if(!b.userData.pbr)return m;
      if(b!==m&&m.map&&b.map!==m.map)b.map=m.map;                    // girouette changée entre-temps
      const v=jeu?realiste(b):b;if(v!==b)origines.set(v,b);return v;};
    if(Array.isArray(o.material)){if(o.material.some(m=>vers(m)!==m))o.material=o.material.map(vers);}
    else{const v=vers(o.material);if(v!==o.material)o.material=v;}
  });
}
/* passe au profil demandé ; les images sont calculées pendant que le jeu tourne, puis posées d'un coup */
export async function choisirMatieres(nom,racines,ciel){
  if((jeu?jeu.nom:"low")===nom&&!choisirMatieres.vers||choisirMatieres.vers===nom)return;
  const tour=++demande;choisirMatieres.vers=nom;let tex=null;
  if(nom!=="low"){
    const o=await fabriquer(nom,tour);if(!o||tour!==demande)return;
    tex={};for(const k in o)tex[k]=k==="f"||k==="e"?texDonnees(o[k],1024,7):texDonnees(o[k],TAILLES[nom]);
  }else{ouvrier?.terminate();ouvrier=null;}
  disposeTextures();choisirMatieres.vers=null;
  if(tex){jeu={nom,tex,faites:new Map(),id:nom+tour};majReflets(ciel);}
  habiller(racines);
}

await souffle(8,'Rues et cours d\'eau…');
