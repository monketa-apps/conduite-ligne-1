/* bâtiments et panneaux */
import {gameState} from "./state.js";
import {L1} from "./lignes.js";
import {souffle,THREE} from "./outils.js";
import {MONDE,LIEUX} from "./donnees.js";
import {lire,point,iC,iH,iN} from "./city-trace.js";
import {MODERNE,quad,surfacePlane,parois,bloc3,poutre,tour,dans,centre,aire} from "./textures.js";
import {croixHopital,facade,gonfler as gonfle,mitoyen,murCache} from "./facades.js";
import {yEau,profEau} from "./city-sol.js";
import {peniche} from "./city-peniches.js";
import {RELIEF,SOCLE,altitude} from "./relief.js";

/* ---------- bâtiments ---------- */
const casesBati=new Map();
export function declarer(r,h){
  const xs=r.map(p=>p[0]),zs=r.map(p=>p[1]),o={r,h,pied:RELIEF?r.reduce((s,p)=>s+altitude(p[0],p[1]),0)/r.length:0};
  for(let i=Math.floor(Math.min(...xs)/40);i<=Math.floor(Math.max(...xs)/40);i++)
    for(let j=Math.floor(Math.min(...zs)/40);j<=Math.floor(Math.max(...zs)/40);j++){const k=i+","+j;(casesBati.get(k)||casesBati.set(k,[]).get(k)).push(o);}
}
export function hauteurBati(x,z){for(const o of casesBati.get(Math.floor(x/40)+","+Math.floor(z/40))||[])if(dans(o.r,x,z))return RELIEF?Math.max(.1,o.h+o.pied-altitude(x,z)):o.h;return 0;}
/* toit à pans : contour resserré vers le centre */
function comble(r,y0,y1,retrait,col){
  const c=centre(r),int=r.map(p=>{const dx=c[0]-p[0],dz=c[1]-p[1],l=Math.hypot(dx,dz)||1,k=Math.min(retrait,l*.6)/l;return[p[0]+dx*k,p[1]+dz*k];});
  for(let i=0;i<r.length;i++){const j=(i+1)%r.length;quad("plat",[r[i][0],y0,r[i][1]],[r[j][0],y0,r[j][1]],[int[j][0],y1,int[j][1]],[int[i][0],y1,int[i][1]],col);}
  surfacePlane("plat",[int],y1,col);
}
const gareN=L1&&point(gameState.sStop[iN]);
let gare=null,relais=null,flecheMax=null;const ordinaires=[];
MONDE.bat.forEach(([h,st,code],n)=>{SOCLE.h=null;
  const r=lire(code),c=centre(r),a=aire(r),alea1=(n*7919)%97;
  if(L1){const kx=Math.cos(47.228*Math.PI/180)*111320,X0=(-1.573381+1.555)*kx,Z0=(47.228-47.207066)*110540,X1=(-1.561086+1.555)*kx,Z1=(47.228-47.211098)*110540,l=Math.hypot(X1-X0,Z1-Z0),ux=(X1-X0)/l,uz=(Z1-Z0)/l,u=(c[0]-X0)*ux+(c[1]-Z0)*uz,v=-(c[0]-X0)*uz+(c[1]-Z0)*ux;if(u>750&&u<800&&v>25&&v<60)return;}
  if(L1&&!gare&&st===2&&a>2500&&Math.hypot(c[0]-gareN.x,c[1]-gareN.z)<110){gare=r;declarer(r,12);return;}
  if(L1&&!relais&&a>1500&&Math.hypot(c[0]-662,c[1]+3505)<45){relais=r;declarer(r,11);return;}
  declarer(r,h);
  const file=(LIEUX.quaiPeniches||[]).find(([x,z])=>dans(r,x,z));
  if(file){const m=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
    for(let i=0;i<3;i++){const t=i*.345,f=t+.31,[a,b,d,e]=r.map(p=>[p[0]+file[2],p[1]+file[3]]);peniche([m(b,d,t),m(b,d,f-.06),m(m(b,d,f),m(a,e,f),.5),m(a,e,f-.06),m(a,e,t)],n+i);}return;}
  if(!L1&&profEau(c[0],c[1])===5){peniche(r,n);return;}                         // sur l'Erdre, les « bâtiments » de la carte sont des péniches
  if(RELIEF)SOCLE.h=r.reduce((s,p)=>s+altitude(p[0],p[1]),0)/r.length;   // étages de niveau
  if((LIEUX.modeles||[]).some(([x,z,d])=>Math.hypot(c[0]-x,c[1]-z)<d))return;   // modelé à la main
  if(L1){const q=MONDE.res.spec[n],ro=MONDE.res.st["Romanet"][0];
    if(q==="verre"){parois("mur",r,0,h,0x9fc4d2,MODERNE);for(let y=3.2;y<h;y+=3.2)parois("plat",gonfle(r),y,y+.35,0xe9ecee);surfacePlane("plat",[r],h,0x8b9093);
      parois("plat",r.slice(0,2),2,h-2,0x2f8f7a);return;}
    if(q==="bleu"){parois("plat",r,0,h,0x1f55a0);parois("plat",gonfle(r),h-1.6,h-.9,0xf2f3f4);surfacePlane("plat",[r],h,0x9aa0a6);parois("verre",r.slice(0,2),.3,3,0xbfd8ea);return;}
    if(q==="rouge"){parois("mur",r,0,h,0xb0463a,true);surfacePlane("plat",[r],h,0x6f7479);parois("plat",gonfle(r),h-.4,h+.2,0x8d2f27);return;}
    if(h>=25&&Math.hypot(c[0]-ro[0],c[1]-ro[1])<320){parois("mur",r,0,h,0xd8c7a8,MODERNE);surfacePlane("plat",[r],h,0x77756f);return;}}
  if(st===4){ // logis du château : tuffeau, hauts combles d'ardoise, cheminées de brique
    parois("mur",r,0,h,0xece3cc,true);comble(r,h,h+5.5,4,0x424c58);
    for(let i=0;i<r.length;i+=3){const p=r[i],dx=c[0]-p[0],dz=c[1]-p[1],l=Math.hypot(dx,dz)||1;bloc3("plat",p[0]+dx/l*2,h+4,p[1]+dz/l*2,.9,6,.9,0,0xa44a38);}
    if(!flecheMax||a>flecheMax.a)flecheMax={a,c,h};
    return;
  }
  ordinaires.push([n,r,h,st,a]);mitoyen(r,st===2?h-.6:st===1&&h>=8?h-2.4:h,RELIEF?SOCLE.h:0);
});
/* une fois tous les voisins connus */
for(const[n,r,h,st,a]of ordinaires){
  const alea1=(n*7919)%97,sol=RELIEF?r.reduce((s,p)=>s+altitude(p[0],p[1]),0)/r.length:0,cache=y=>i=>murCache(r,i,y,sol);SOCLE.h=RELIEF?sol:null;
  if(facade(n,r,h,st,a,comble))continue;
  if(st===3){parois("mur",r,0,h,0xa9603f,true,cache(h));surfacePlane("plat",[r],h,0xaab0b0);continue;}
  if(st===2){const col=[0xbfc4c6,0xa7afb6,0xcfccc4][alea1%3];if(h>=4.5){parois("plat",r,0,1,0x6b7176);parois("mur",r,1,h-.6,col,MODERNE,cache(h-.6));}else parois("plat",r,0,h-.6,col);parois("plat",gonfle(r),h-.6,h+.15,0x6f777d);surfacePlane("plat",[r],h,0x8b9093);continue;}
  if(st===1){
    const col=[0xf2e9d4,0xe6dabf,0xf6efe0,0xe2dcd0][alea1%4];
    if(h>=8){parois("mur",r,0,h-2.4,col,true,cache(h-2.4));parois("plat",gonfle(r),h-2.6,h-2.3,0xcfc4aa);
      if(a<1200)comble(r,h-2.4,h,1.5,0x4a535f);else{parois("mur",r,h-2.4,h,0x6a7480,true);surfacePlane("plat",[r],h,0x4a535f);}}
    else{parois("mur",r,0,h,col,true,cache(h));surfacePlane("plat",[r],h,0x4f5862);}
    continue;
  }
  const col=[0xe0dcd2,0xcdbfa9,0xebe7dc,0xbcc5c9,0xd9c3ae][alea1%5],toit=[0x8d5a48,0x5c636b,0x74675e][alea1%3];
  parois("mur",r,0,h,col,h>=14||a>900?MODERNE:true,cache(h));
  if(a<260&&h<9)comble(r,h,h+2.2,2.6,toit);else surfacePlane("plat",[r],h,toit);
}SOCLE.h=null;
if(LIEUX.chu){declarer(LIEUX.chu.contour,LIEUX.chu.h);croixHopital(LIEUX.chu);}
/* texte peint sur un panneau */
const DOS_PANNEAU=new THREE.MeshBasicMaterial({color:0x6b7176});
const texPanneaux=new Map();
export function panneau(txt,w,h,fond,encre,dosUni){
  const cle=[txt,w,h,fond,encre].join('|');
  if(!texPanneaux.has(cle)){
  const c=document.createElement("canvas");c.width=512;c.height=Math.round(512*h/w);const x=c.getContext("2d");
  if(fond){x.fillStyle=fond;x.fillRect(0,0,c.width,c.height);}x.fillStyle=encre;x.textAlign="center";x.textBaseline="middle";
  let t=c.height*.72;do{x.font="700 "+t+"px 'Barlow Condensed',Arial";t-=2}while(x.measureText(txt).width>490&&t>10);
  x.fillText(txt,256,c.height/2);
  texPartagee(cle,c);}
  /* deux faces dos à dos : le texte reste à l'endroit des deux côtés */
  const g=new THREE.PlaneGeometry(w,h),ma=new THREE.MeshBasicMaterial({map:texPanneaux.get(cle),transparent:!fond}),av=new THREE.Mesh(g,ma),ar=new THREE.Mesh(g,dosUni?DOS_PANNEAU:ma);
  ar.rotation.y=Math.PI;av.add(ar);return av;
}
function texPartagee(cle,c){let t=texPanneaux.get(cle);if(!t)texPanneaux.set(cle,t=new THREE.CanvasTexture(c));return t;}
export function poser(obj,x,y,z,yaw,parent=gameState.scene){obj.position.set(x,y,z);obj.rotation.y=yaw;parent.add(obj);return obj;}

/* ---------- Gare de Nantes : la mezzanine vitrée ---------- */
if(gare){
  const r=gare;
  parois("plat",r,0,5.2,0x52616c);parois("verre",r,5.2,6.6,0x8fb4c8);
  parois("plat",r,6.6,7.3,0xeef0ee);parois("mur",r,7.3,11,0xa9c4d2,MODERNE);parois("plat",r,11,12,0xe4e8ea);surfacePlane("plat",[r],11.9,0x9aa1a5);
  let face=null;
  for(let i=0;i<r.length;i++){
    const a=r[i],b=r[(i+1)%r.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]),tx=(b[0]-a[0])/l,tz=(b[1]-a[1])/l;
    let nx=-tz,nz=tx;if(dans(r,(a[0]+b[0])/2+nx*.5,(a[1]+b[1])/2+nz*.5)){nx=-nx;nz=-nz;}
    for(let d=2;d<l;d+=7){const x=a[0]+tx*d+nx*.9,z=a[1]+tz*d+nz*.9;tour(x,z,.3,.3,0,4.6,0xf2f2ee,8);tour(x,z,.3,1.3,4.6,6.6,0xf2f2ee,8);}
    for(let d=0;d<l-2;d+=2.4){const p=(e,y)=>[a[0]+tx*(d+e)+nx*.12,y,a[1]+tz*(d+e)+nz*.12];poutre(p(0,11.05),p(1.2,11.95),.1,0x7d878d);poutre(p(1.2,11.95),p(2.4,11.05),.1,0x7d878d);}
    const m=[(a[0]+b[0])/2,(a[1]+b[1])/2],dist=Math.hypot(m[0]-gareN.x,m[1]-gareN.z);
    if(l>40&&(!face||dist<face.dist))face={dist,m,nx,nz};
  }
  if(face){const yaw=Math.atan2(face.nx,face.nz);
    poser(panneau("GARE DE NANTES",22,2.2,"#e9ecee","#1d3a5f"),face.m[0]+face.nx*.35,9.1,face.m[1]+face.nz*.35,yaw);}
}
/* parc-relais de Babinière : vitrage et couronnement bois */
if(relais){
  parois("mur",relais,0,9.5,0x9fbccb,MODERNE);parois("plat",relais,9.5,11,0xb9874f);surfacePlane("plat",[relais],10.6,0x8f9396);
  for(let i=0;i<relais.length;i++){const a=relais[i],b=relais[(i+1)%relais.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);
    for(let d=0;d<l;d+=2.2){const x=a[0]+(b[0]-a[0])*d/l,z=a[1]+(b[1]-a[1])*d/l;poutre([x,0,z],[x,9.5,z],.22,0xc99a62);}}
}

/* ---------- château des ducs de Bretagne ---------- */
if(L1)(function(){
  const r=lire(MONDE.chateau),bas=yEau(5),pierre=0xddd2b4,n=r.length;
  const angles=[];
  for(let i=0;i<n;i++){
    const a=r[i],b=r[(i+1)%n],l=Math.hypot(b[0]-a[0],b[1]-a[1]),tx=(b[0]-a[0])/l,tz=(b[1]-a[1])/l,yaw=Math.atan2(tx,tz);
    let nx=-tz,nz=tx;if(dans(r,(a[0]+b[0])/2+nx,(a[1]+b[1])/2+nz)){nx=-nx;nz=-nz;}
    quad("plat",[a[0]+nx*.09,bas,a[1]+nz*.09],[b[0]+nx*.09,bas,b[1]+nz*.09],[b[0]+nx*.09,8,b[1]+nz*.09],[a[0]+nx*.09,8,a[1]+nz*.09],i%2?pierre:0xd6caaa);
    bloc3("plat",(a[0]+b[0])/2+nx*.3,8.8,(a[1]+b[1])/2+nz*.3,1.2,1.6,l,yaw,0xcabd98);
    for(let d=.8;d<l;d+=1.7){const x=a[0]+tx*d,z=a[1]+tz*d;bloc3("plat",x+nx*.55,7.6,z+nz*.55,.7,1,.5,yaw,0x9b8f73);}
    for(let d=1;d<l;d+=2.6)bloc3("plat",a[0]+tx*d+nx*.6,10.2,a[1]+tz*d+nz*.6,.6,1.2,1.3,yaw,pierre);
    const p=r[(i+n-1)%n],q=Math.atan2(a[1]-p[1],a[0]-p[0]),s=Math.atan2(b[1]-a[1],b[0]-a[0]);
    let virage=Math.abs(s-q);if(virage>Math.PI)virage=2*Math.PI-virage;
    angles.push({a,virage});
  }
  const tours=[];
  for(const g of angles.sort((x,y)=>y.virage-x.virage)){
    if(tours.length>6)break;
    if(tours.every(t=>Math.hypot(t[0]-g.a[0],t[1]-g.a[1])>36))tours.push(g.a);
  }
  tours.forEach(([x,z],i)=>{
    tour(x,z,9.4,8.2,bas,11.5,pierre);tour(x,z,8.3,9.1,11.5,12.4,0x8f8469);tour(x,z,9.1,9.1,12.4,14.6,pierre);
    for(let k=0;k<18;k++){const t=k/18*2*Math.PI;bloc3("plat",x+9.15*Math.cos(t),13.6,z+9.15*Math.sin(t),.25,.9,.8,-t,0x3a4149);}
    tour(x,z,8.6,0,14.6,i%2?21:18,0x434d59);
    poutre([x,i%2?21:18,z],[x,i%2?23.5:20.5,z],.2,0xd6b14a);
    if(i<2){quad("plat",[x,23.5,z],[x+2.6,23.3,z],[x+2.6,21.9,z],[x,22.1,z],0xf2f0ea);poutre([x,20,z],[x,23.6,z],.12,0x555555);}
  });
  if(flecheMax){const [x,z]=flecheMax.c,y=flecheMax.h+5;tour(x,z,2,2,y,y+4,0xe9e0c8,8);tour(x,z,2.4,0,y+4,y+13,0x434d59,8);poutre([x,y+13,z],[x,y+15.5,z],.25,0xd6b14a);}
})();

/* ---------- abris et auvents relevés sur la carte ---------- */
const gareC=L1&&point(gameState.sStop[iC]),haluC=L1&&point(gameState.sStop[iH]);
export function lesToits(gene){for(const code of MONDE.toits){
  const r=lire(code),c=centre(r),d=p=>p?Math.hypot(c[0]-p.x,c[1]-p.z):1e9;
  if(d(haluC)<70||d(gareN)<40||gene(c,code))continue;   // Gare Nord : ses corolles sont dessinées avec la station
  if(d(gareC)<140){ // abris à toit vert de Commerce
    surfacePlane("plat",[r],3.25,0x3f7f63);parois("plat",r,3.05,3.3,0x2e5f4a);
    for(const p of r)poutre([p[0],0,p[1]],[p[0],3.05,p[1]],.1,0x2a3330);
    parois("verre",r.slice(0,2),.4,2.7,0x9fd0bc);
  }else{
    surfacePlane("plat",[r],3.1,0x8c959a);parois("plat",r,2.95,3.15,0x3a4245);
    for(const p of r)poutre([p[0],0,p[1]],[p[0],2.95,p[1]],.1,0x2a2f31);
  }
}}

await souffle(36,'Stations…');
