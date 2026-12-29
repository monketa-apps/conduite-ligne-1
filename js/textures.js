/* matières, textures peintes et géométrie groupée par secteurs */
import {gameState} from "./state.js";
import {souffle,THREE,T,reglage,V} from "./outils.js";
import {ASPHALTE} from "./city-trace.js";

Object.assign(gameState,{cadreDe});   // appelées aussi par les modules chargés avant celui-ci


const mats={};
gameState.RETOUCHE=null;export const KCAB=reglage(0),KDED=reglage(0),dedans_=new Map();
gameState.SOL=null; /* posée avec l'ambiance */
class MatiereLambert extends THREE.MeshLambertNodeMaterial{
  constructor(p){super(p);this.isMeshLambertMaterial=true;}
  setupDiffuseColor(b){super.setupDiffuseColor(b);if(this.solPart!==undefined&&gameState.SOL)gameState.SOL(b);}
  customProgramCacheKey(){return super.customProgramCacheKey()+(this.solPart!==undefined?"|sol":"");}
}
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
const VARIANTE=1;
export function trottoir(pts,w,teinte0){
  if(VARIANTE===0||teinte0===0x99948b){trait(pts,w,-.015,teinte0,"aire");return;}
  if(VARIANTE===1){trait(pts,w,-.015,0xaca89d,"aire");let reste=.75;                       /* béton à joints */
    for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(!L)continue;const ux=(b[0]-a[0])/L,uz=(b[1]-a[1])/L;
      for(;reste<L;reste+=1.5){const x=a[0]+ux*reste,z=a[1]+uz*reste;trait([[x+uz*w/2,z-ux*w/2],[x-uz*w/2,z+ux*w/2]],.07,-.012,0x77746c,"aire");}reste-=L;}}
  else if(VARIANTE===2){trait(pts,w,-.015,0x8f8c86,"aire");for(const o of[-w/2+.09,w/2-.09])trait(pts,.18,-.012,0xd8d5cc,"aire",o);}  /* bordures en pierre */
  else trait(pts,w,-.015,0xb3a48a,"aire");                                                  /* béton désactivé */
}
const GENRES=new Map();
function genreSol(m,col){let t=GENRES.get(m);if(!t)GENRES.set(m,t=new Map());let g=t.get(col);if(g===undefined)t.set(col,g=genreDe(m,col));return g;}
function genreDe(m,col){
  if(m==="plat"||m==="mur"||m==="verre"||m==="rail"||m==="eau")return 0;
  const c=teinte.set(col),h=c.getHex(),l=.3*c.r+.59*c.g+.11*c.b,vert=c.g>c.r*1.08&&c.g>c.b*1.1&&h!==0x6f8069;
  if(l>.76||h===0x77746c)return 0;
  if(h===0xb1ada4||h===0xaeb0aa)return 3.25;   /* les quais */
  if(h===0xb3a48a)return 7;
  if(vert)return 4;
  if(m==="parc")return 0;
  if(m==="lit")return h===0xb29d78||h===0x9e988c?2:l>.3?5:0;
  if(l<.42||h===0x6f8069)return 1;
  return h===0x99948b||h===0xb08a55||h===0x9a958a||h===0xb4a488||h===0xb29d78?2:3;
}
export const SOLTEX=(()=>{
  const N=512,d=new Uint8Array(N*N*4);let g=4321;const h=()=>(g=(g*48271)%2147483647)/2147483647;
  const bruit=(n)=>{const v=Float32Array.from({length:n*n},h);return(x,y)=>{const u=x/N*n,w=y/N*n,i=u|0,j=w|0;let a=u-i,b=w-j;a=a*a*(3-2*a);b=b*b*(3-2*b);
    const q=(k,l)=>v[((l%n)*n)+(k%n)];return (q(i,j)*(1-a)+q(i+1,j)*a)*(1-b)+(q(i,j+1)*(1-a)+q(i+1,j+1)*a)*b;};};
  /* cailloux : cellules irrégulières qui se raccordent d'un bord à l'autre ; renvoie [distance au joint, teinte, position dans la pierre] */
  const pierres=(n,jeu)=>{const P=Array.from({length:n*n},(_,k)=>[(k%n)+.5+(h()-.5)*jeu,(k/n|0)+.5+(h()-.5)*jeu,h()]);
    return(x,y)=>{const u=x/N*n,v=y/N*n,i=u|0,j=v|0;let d1=81,d2=81,t=0,dy=0;
      for(let b=-1;b<2;b++)for(let a=-1;a<2;a++){const I=(i+a+n)%n,J=(j+b+n)%n,p=P[J*n+I],px=p[0]+(i+a-I),py=p[1]+(j+b-J),e=(u-px)*(u-px)+(v-py)*(v-py);
        if(e<d1){d2=d1;d1=e;t=p[2];dy=(v-py)+(u-px);}else if(e<d2)d2=e;}
      return[Math.sqrt(d2)-Math.sqrt(d1),t,dy];};};
  const n1=bruit(8),n2=bruit(32),n3=bruit(256),n4=bruit(16),pave=pierres(8,.35),gravier=pierres(28,.9);
  const ch=[0,1,2,3].map(()=>new Float32Array(N*N));
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const k=y*N+x,grain=h();
    ch[0][k]=(n3(x,y)-.5)*.9+(n2(x,y)-.5)*.45+(n1(x,y)-.5)*.35+(grain>.965?.55:grain<.04?-.5:0);
    const p=pave(x,y);ch[1][k]=p[0]<.09?-.75:(p[1]-.5)*.55+(n3(x,y)-.5)*.25-p[2]*.08;
    ch[2][k]=(n1(x,y)-.5)*.55+(n4(x,y)-.5)*.45+(n2(x,y)-.5)*.3;
    const q=gravier(x,y);ch[3][k]=q[0]<.07?-.7:(q[1]-.5)*1.1-q[2]*.3;
  }
  for(let i=0;i<9000;i++){let x=h()*N,y=h()*N;const L=6+h()*12,dx=(h()-.5)*.9,t=h()<.55?.6:-.55;   /* brins d'herbe */
    for(let j=0;j<L;j++){const X=((x+dx*j)|0)&(N-1),Y=((y-j)|0)&(N-1);ch[2][Y*N+X]=t*(.5+.5*j/L);ch[2][Y*N+((X+1)&(N-1))]=t*(.4+.5*j/L);}}
  for(let c=0;c<4;c++){let m=0;for(const v of ch[c])m+=v;m/=N*N;for(let k=0;k<N*N;k++)d[k*4+c]=Math.max(0,Math.min(255,128+(ch[c][k]-m)*170));}
  const t=new THREE.DataTexture(d,N,N,THREE.RGBAFormat);t.wrapS=t.wrapT=THREE.RepeatWrapping;
  t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;
  Object.defineProperty(t,"anisotropy",{get:()=>ANISO.n,set:()=>{}});t.needsUpdate=true;ANISO.liste.push(t);return t;
})();
function toileFacade(dessin){
  const c=document.createElement("canvas");c.width=c.height=512;const x=c.getContext("2d");dessin(x);
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;t.repeat.set(1/8,1/8);return t;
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
const couche=n=>new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide,polygonOffset:n>0,polygonOffsetFactor:-n,polygonOffsetUnits:-2*n});
export const MAT={plat:couche(0),parc:couche(1),route:couche(2),aire:couche(3),lit:couche(4),rail:couche(5),passage:couche(5),
  mur:new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide,map:facade(),emissive:0x000000,emissiveMap:fenetresAllumees()}),
  eau:couche(0),
  verre:new THREE.MeshPhongMaterial({vertexColors:true,transparent:true,opacity:.45,depthWrite:false,side:THREE.DoubleSide,shininess:100,specular:0xbfd8ea})};
export const lots=new Map(),zones=[],teinte=new THREE.Color();
const UV0=[.05,.05];
export function tri(m,a,b,c,col,ua=UV0,ub=UV0,uc=UV0){
  if(gameState.CALQUE==="off")return;
  const k=(gameState.CALQUE||"")+m+":"+Math.floor(a[0]/250)+","+Math.floor(a[2]/250);
  const large_=Math.max(Math.hypot(b[0]-a[0],b[2]-a[2]),Math.hypot(c[0]-a[0],c[2]-a[2]),Math.hypot(c[0]-b[0],c[2]-b[2]));
  let L=lots.get(k);if(!L)lots.set(k,L={m,p:[],c:[],u:[],g:[],cal:gameState.CALQUE});
  {const e=Math.max(a[1],b[1],c[1])-Math.min(a[1],b[1],c[1]),q=e<Math.max(.5,.25*large_)?genreSol(m,col):0;L.g.push(q,q,q);}
  teinte.set(col);
  L.p.push(a[0],a[1],a[2],b[0],b[1],b[2],c[0],c[1],c[2]);
  for(let i=0;i<3;i++)L.c.push(teinte.r,teinte.g,teinte.b);
  L.u.push(ua[0],ua[1],ub[0],ub[1],uc[0],uc[1]);
}
export function quad(m,a,b,c,d,col,u){if(u){tri(m,a,b,c,col,u[0],u[1],u[2]);tri(m,a,c,d,col,u[0],u[2],u[3]);}else{tri(m,a,b,c,col);tri(m,a,c,d,col);}}
const v2=p=>new THREE.Vector2(p[0],p[1]);
export function triangles(rings){
  const c=rings[0].map(v2),h=rings.slice(1).map(r=>r.map(v2)),t=THREE.ShapeUtils.triangulateShape(c,h),tous=c.concat(...h);
  return t.map(i=>i.map(j=>tous[j]));
}
export function surfacePlane(m,rings,y,col){for(const[a,b,c]of triangles(rings))tri(m,[a.x,y,a.y],[b.x,y,b.y],[c.x,y,c.y],col);}
/* parois verticales le long d'un contour ; fenetres=true applique la façade */
export function parois(m,r,y0,y1,col,fenetres){
  let u=0;
  for(let i=0;i<r.length;i++){
    const a=r[i],b=r[(i+1)%r.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]),u1=u+l/3.2;
    quad(m,[a[0],y0,a[1]],[b[0],y0,b[1]],[b[0],y1,b[1]],[a[0],y1,a[1]],col,fenetres?[[u,y0/3.1],[u1,y0/3.1],[u1,y1/3.1],[u,y1/3.1]]:null);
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
/* ruban le long d'un chemin, entre les décalages a et b : facettes courtes en courbe, longues en ligne droite */
export function bande(ch,a,b,y,col,m,s0=0,s1=ch.L,maxi=8){
  const angle=s=>{const p=ch.pt(s),q=ch.pt(s+1);return Math.atan2(q.z-p.z,q.x-p.x);};
  let s=s0,g=ch.pt(s0,a,y),d=ch.pt(s0,b,y);
  while(s<s1-1e-6){
    const h0=angle(s);let t=Math.min(s1,s+1);
    while(t<s1&&t-s<maxi){let e=Math.abs(angle(t)-h0);if(e>Math.PI)e=2*Math.PI-e;if(e>.012)break;t=Math.min(s1,t+1);}
    const g2=ch.pt(t,a,y),d2=ch.pt(t,b,y),c=typeof col==="function"?col(s):col;
    quad(m,[g.x,g.y,g.z],[d.x,d.y,d.z],[d2.x,d2.y,d2.z],[g2.x,g2.y,g2.z],c);g=g2;d=d2;s=t;
  }
}
/* ruban le long d'une polyligne quelconque */
export function trait(pts,larg,y,col,m,decal=0){
  const h=larg/2;
  for(let i=1;i<pts.length;i++){
    const a=pts[i-1],b=pts[i],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);if(!l)continue;
    const nx=-dz/l,nz=dx/l,ex=dx/l*Math.min(h*.4,.8),ez=dz/l*Math.min(h*.4,.8);
    const p=(q,o,sx,sz)=>[q[0]+nx*o+sx,y,q[1]+nz*o+sz];
    quad(m,p(a,decal-h,-ex,-ez),p(a,decal+h,-ex,-ez),p(b,decal+h,ex,ez),p(b,decal-h,ex,ez),col);
  }
}
export function cadreDe(r){let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const p of r){if(p[0]<x0)x0=p[0];if(p[0]>x1)x1=p[0];if(p[1]<z0)z0=p[1];if(p[1]>z1)z1=p[1];}return[x0-.01,x1+.01,z0-.01,z1+.01,r.length];}
export function dans(r,x,z){let k=r.cad;if(!k||k[4]!==r.length)k=r.cad=cadreDe(r);if(x<k[0]||x>k[1]||z<k[2]||z>k[3])return false;let c=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const a=r[i],b=r[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])c=!c;}return c;}
export const centre=r=>{let x=0,z=0;for(const p of r){x+=p[0];z+=p[1]}return[x/r.length,z/r.length];};
export const aire=r=>{let a=0;for(let i=0;i<r.length;i++){const p=r[i],q=r[(i+1)%r.length];a+=p[0]*q[1]-q[0]*p[1];}return Math.abs(a)/2;};

await souffle(8,'Rues et cours d\'eau…');
