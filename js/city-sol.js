/* sol, eau, parcs, rues, routes en tranchée */
import {gameState} from "./state.js";
import {L1} from "./lignes.js";
import {souffle,THREE} from "./outils.js";
import {ROUTE,MONDE,FRACHON,LIEUX} from "./donnees.js";
import {lire,lireCm,dansAsphalte,ASPHALTE,TALUS,axeT,hTalus,piedT,dansTalus,largT,talus,SOUT,profS,profTunnel,PERIPH,PARVIS,relief,procheReseau,TR,trAL,trMil,trXZ} from "./city-trace.js";
import {RELIEF,altitude,decouper} from "./relief.js";
import {mat,tri,quad,triangles,surfacePlane,parois,poutre,bloc3,trait,cadreDe,dans,PAVE_VOIE} from "./textures.js";

/* ---------- sol, eau, parcs, rues ---------- */
(function(){
  const v=[];
  /* un triangle de plusieurs kilomètres perd quelques centimètres de précision tout près de la caméra et passe devant la voie : on le coupe */
  const long=(a,b)=>!L1&&Math.hypot(a.x-b.x,a.y-b.y)>400,mi=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2});
  const pose=([a,b,c],n)=>{const l=[Math.hypot(a.x-b.x,a.y-b.y),Math.hypot(b.x-c.x,b.y-c.y),Math.hypot(c.x-a.x,c.y-a.y)],k=l.indexOf(Math.max(...l)),t=k===0?[a,b,c]:k===1?[b,c,a]:[c,a,b];
    if(n<24&&long(t[0],t[1])){const m=mi(t[0],t[1]);pose([t[0],m,t[2]],n+1);pose([m,t[1],t[2]],n+1);return;}
    for(const p of[a,b,c])v.push(p.x,-.05,p.y);};
  /* avec du relief, le sol compte beaucoup plus de triangles : un morceau par carré de 500 m, pour ne dessiner que ceux qu'on voit */
  const carres=new Map(),pli=t=>decouper(t.map(p=>[p.x,-.05,p.y,0,0]),(...t)=>{const k=Math.floor((t[0][0]+t[1][0]+t[2][0])/1500)+","+Math.floor((t[0][2]+t[1][2]+t[2][2])/1500),w=carres.get(k)||carres.set(k,[]).get(k);for(const p of t)w.push(p[0],p[1],p[2]);});
  for(const rings of MONDE.sol)for(const t of triangles(rings.map(lire)))RELIEF?pli(t):pose(t,0);
  const matiere=mat(0x85877a,{side:THREE.DoubleSide}).clone();matiere.userData.pbr="sol";matiere.userData.herbe=true;
  for(const w of RELIEF?carres.values():[v]){const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(w,3));g.setAttribute("genre",new THREE.Float32BufferAttribute(new Array(w.length/3).fill(6),1));g.computeVertexNormals();
    const me=new THREE.Mesh(g,matiere);me.frustumCulled=RELIEF;gameState.scene.add(me);}
  {const f=new THREE.PlaneGeometry(14000,11000,RELIEF?70:1,RELIEF?55:1);f.rotateX(-Math.PI/2);
    /* mailles de 200 m : chaque point descend au plus bas du terrain voisin, pour ne jamais percer le sol */
    if(RELIEF){const p=f.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i)-1600,z=p.getZ(i)-500;let bas=1e9;for(let u=-200;u<=200;u+=40)for(let v=-200;v<=200;v+=40)bas=Math.min(bas,altitude(x+u,z+v));p.setY(i,bas-altitude(x,z));}}
    f.setAttribute("genre",new THREE.Float32BufferAttribute(new Array(f.attributes.position.count).fill(6),1));
    const m=new THREE.Mesh(f,matiere);m.position.set(-1600,-6.6,-500);m.frustumCulled=false;gameState.scene.add(m);}
})();
export const yEau=d=>d>=9?-6.3:d>=5?L1?-3.5:-2:d>=4?-2.8:-.5;
export const eaux=MONDE.eau.map(([d,r])=>({d,r:r.map(lire)}));
if(L1){const kx=Math.cos(47.228*Math.PI/180)*111320,X0=(-1.573381+1.555)*kx,Z0=(47.228-47.207066)*110540,X1=(-1.561086+1.555)*kx,Z1=(47.228-47.211098)*110540,l=Math.hypot(X1-X0,Z1-Z0),ux=(X1-X0)/l,uz=(Z1-Z0)/l;
  for(const e of eaux)e.r=e.r.filter((h,i)=>{if(!i)return true;const x=h.reduce((s,p)=>s+p[0],0)/h.length,z=h.reduce((s,p)=>s+p[1],0)/h.length,u=(x-X0)*ux+(z-Z0)*uz,v=-(x-X0)*uz+(z-Z0)*ux;return!(u>30&&u<175&&v>55&&v<130);});}
/* ponts qui portent la voie : tablier au niveau de la rue, bordures, garde-corps, piles dans l'eau */
const TABLIERS=(MONDE.tabliers||[]).map(r=>r.map(lire));
export const surPont=(x,z)=>TABLIERS.some(t=>{const k=t.cadre||(t.cadre=cadreDe(t[0]));return x>k[0]&&x<k[1]&&z>k[2]&&z<k[3]&&dans(t[0],x,z);});
export const profEau=(x,z)=>{if(surPont(x,z))return 0;for(const e of eaux){const k=e.cadre||(e.cadre=[Math.min(...e.r[0].map(p=>p[0])),Math.max(...e.r[0].map(p=>p[0])),Math.min(...e.r[0].map(p=>p[1])),Math.max(...e.r[0].map(p=>p[1]))]);
  if(x<k[0]||x>k[1]||z<k[2]||z>k[3])continue;if(dans(e.r[0],x,z)&&!e.r.slice(1).some(h=>dans(h,x,z)))return e.d;}return 0;};
for(const e of eaux){
  surfacePlane("eau",e.r,yEau(e.d),!L1&&e.d>=5?0x4a4a34:e.d===5?0x55735a:e.d===4?0x66808c:0x5b7c7c);
  for(const r of e.r)parois("plat",r,yEau(e.d),-.05,e.d===4||e.d===5?0xb3a893:0x6f7352);
}
/* béton clair à dessous arqué, joue brune, garde-corps à barreaux serrés (photos de 2014) ; piles relevées dans LIEUX.ponts, en mètres le long de la voie */
{const sansPont=(x,z)=>{for(const e of eaux)if(dans(e.r[0],x,z)&&!e.r.slice(1).some(h=>dans(h,x,z)))return e.d;return 0;};
  TABLIERS.forEach((t,n)=>{
    const P=(LIEUX.ponts||[])[n]||{piles:[],haut:1.2,fer:0x2a3330};
    /* sous-face : épaisse sur les piles, mince au milieu des travées */
    const dessous=(x,z)=>{const v=gameState.aller.proche(x,z,60);if(!v||!P.piles.length)return-1.3;const d=Math.min(...P.piles.map(s=>Math.abs(s-v.s)))/(P.portee/2);return-1.3-P.arc*Math.max(0,1-d)**2;};
    surfacePlane("aire",t,-.05,0x99958b);
    for(const r of t)for(let i=0;i<r.length;i++){const a=r[i],b=r[(i+1)%r.length],L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.ceil(L/2.5));
      for(let k=0;k<n;k++){const p=u=>[a[0]+(b[0]-a[0])*u/n,a[1]+(b[1]-a[1])*u/n],u=p(k),v=p(k+1),q=(w,y)=>[w[0],y,w[1]];
        const bord=sansPont(...u)||sansPont(...v),haut=bord?.12:-.06;                  // pas de marche là où le tablier rejoint la rue
        quad("plat",q(u,-.75),q(v,-.75),q(v,haut),q(u,haut),0x8d8173);
        quad("plat",q(u,dessous(...u)),q(v,dessous(...v)),q(v,-.75),q(u,-.75),0xcfcabd);
        if(!bord)continue;
        for(const[y,h]of[[1.08,.09],[.16,.05]])quad("plat",q(u,y),q(v,y),q(v,y+h),q(u,y+h),P.fer);
        const m=Math.max(1,Math.round(L/n/.28)),e=.045/(L/n);
        for(let j=0;j<m;j++){const w=f=>[u[0]+(v[0]-u[0])*f,u[1]+(v[1]-u[1])*f],c=w(j/m),d=w(j/m+e*(j?1:2));quad("plat",q(c,.12),q(d,.12),q(d,1.1),q(c,1.1),P.fer);}}}
    for(const s of P.piles){const p=gameState.aller.pt(s,-1.6),q=gameState.aller.pt(s+1,-1.6),d=sansPont(p.x,p.z);if(!d)continue;
      const bas=yEau(d)-.5,h=-1.3-P.arc+.25-bas;bloc3("plat",p.x,bas+h/2,p.z,P.largeur,h,P.epais,Math.atan2(-(q.x-p.x),-(q.z-p.z)),0xb5b1a7);}
  });
}
export const parcs=MONDE.parcs.map(r=>r.map(lire));
/* sols découpés les uns par les autres (outils/sol.py) : une seule couche par matière, rien ne se recouvre */
const SOLS=LIEUX.sols2D,Y_SOL={parc:-.045,aire:-.013,lit:0,bordure:.012};
/* petits pavés des voies de la ligne 2 : le gris des voies, chaque point du contour repéré par rapport à notre voie */
const PAVES_L2=new Set([0x8b8883,0x83786c,0xa89d8a,0x6e6d6b]);
const uvVoie=(x,z)=>{const r=gameState.aller.proche(x,z,60);if(!r)return null;const p=gameState.aller.pt(r.s),q=gameState.aller.pt(r.s,1),nx=q.x-p.x,nz=q.z-p.z;return[100+(x-p.x)*nx+(z-p.z)*nz,r.s+(x-p.x)*nz-(z-p.z)*nx];};
/* en courbe, un côté est coupé en deux tant que son milieu s'écarte de plus de 4 cm de la voie ; le voisin coupe le même côté au même endroit */
const paver=(t,y,n=0)=>{
  if(t.some(p=>!p.u))return tri("lit",...t.map(p=>[p.x,y,p.z]),PAVE_VOIE);
  if(n<14){let pire=.04,k=-1,mil=null;
    for(let i=0;i<3;i++){const a=t[i],b=t[(i+1)%3];if(Math.hypot(a.x-b.x,a.z-b.z)<.6)continue;
      const x=(a.x+b.x)/2,z=(a.z+b.z)/2,u=uvVoie(x,z),e=u?Math.hypot(u[0]-(a.u[0]+b.u[0])/2,u[1]-(a.u[1]+b.u[1])/2):0;if(e>pire){pire=e;k=i;mil={x,z,u};}}
    if(k>=0){const a=t[k],b=t[(k+1)%3],c=t[(k+2)%3];paver([a,mil,c],y,n+1);return paver([mil,b,c],y,n+1);}}
  const o=Math.floor(t[0].u[1]/2.4)*2.4;tri("lit",...t.map(p=>[p.x,y,p.z]),PAVE_VOIE,...t.map(p=>[p.u[0],p.u[1]-o]));};
if(SOLS)for(const[m,col,polys]of SOLS){const fin=Y_SOL[m]>=0;for(const p of polys)if(m==="lit"&&PAVES_L2.has(col))for(const t of triangles(p.map(lireCm)))paver(t.map(q=>({x:q.x,z:q.y,u:uvVoie(q.x,q.y)})),Y_SOL[m]);else surfacePlane(fin?"lit":m,p.map(fin?lireCm:lire),Y_SOL[m],col);}
else{for(const r of parcs)surfacePlane("parc",r,-.04,0x678447);
  for(const r of MONDE.aires)surfacePlane("aire",r.map(lire),-.02,0xa49e92);}
const CHAUSSEES=MONDE.rues.filter(([c,,p])=>c===0&&!p).map(([,w2,,l])=>{const q=lire(l);return{w2,q,k:cadreDe(q)};});
for(const[c,w,pont,l]of MONDE.rues){
  const pts=lire(l);
  const enjambe=c===1&&pont&&pts.some((b,i)=>{if(!i)return false;const a=pts[i-1],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1]))||1;
    for(let k=0;k<=n;k++){const x=a[0]+(b[0]-a[0])*k/n,z=a[1]+(b[1]-a[1])*k/n;if(procheReseau(x,z,2))return true;
      if(CHAUSSEES.some(({w2,q,k})=>{if(x<k[0]-w2||x>k[1]+w2||z<k[2]-w2||z>k[3]+w2)return false;return q.some((v,j)=>{if(!j)return false;const u=q[j-1],dx=v[0]-u[0],dz=v[1]-u[1],t=Math.max(0,Math.min(1,((x-u[0])*dx+(z-u[1])*dz)/(dx*dx+dz*dz||1)));return Math.hypot(x-u[0]-dx*t,z-u[1]-dz*t)<w2/2;});}))return true;}
    return false;});
  if(enjambe)gameState.CALQUE="off";
  if(c===0&&!pont){}else if(c===0||pont)trait(pts,w,[-.025,-.015,-.01][c],[0x4e5155,0x99948a,0x9b978d][c],c===0?"route":"aire");
  else if(c===2){gameState.CALQUE="off";trait(pts,w,-.01,0x6f8069,"aire");gameState.CALQUE=null;}
  if(pont)for(const o of[-w/2,w/2])for(let i=1;i<pts.length;i++){ // tablier
    const a=pts[i-1],b=pts[i],dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz)||1,nx=-dz/L*o,nz=dx/L*o;
    quad("plat",[a[0]+nx,-.9,a[1]+nz],[b[0]+nx,-.9,b[1]+nz],[b[0]+nx,-.03,b[1]+nz],[a[0]+nx,-.03,a[1]+nz],0xa9a69c);
  }
  gameState.CALQUE=null;
}

const TREMIE=[];
if(SOUT){const T=SOUT,total=T.cum[T.cum.length-1],hw=T.hw+.3;
  const pt=(s,o)=>{const sur=u=>{let i=1;while(i<T.p.length-1&&T.cum[i]<u)i++;const a=T.p[i-1],b=T.p[i],t=(u-T.cum[i-1])/(T.cum[i]-T.cum[i-1]);return[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];};
    const a=sur(Math.max(0,s-2)),b=sur(Math.min(total,s+2)),c=sur(s),dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz);return[c[0]-dz/L*o,c[1]+dx/L*o];};
  for(const[d,f]of[[0,T.a],[T.b,total]]){const n=Math.ceil((f-d)/3);
    for(let i=0;i<n;i++){const s0=d+(f-d)*i/n,s1=d+(f-d)*(i+1)/n;if(Math.max(profS(s0),profS(s1))<=.03)continue;
      const q=[pt(s0,-hw),pt(s0,hw),pt(s1,hw),pt(s1,-hw)];let A=0;for(let k=0;k<4;k++){const a=q[k],b=q[(k+1)%4];A+=a[0]*b[1]-b[0]*a[1];}
      TREMIE.push(A>0?q:q.reverse());}}}
let cadreTremie=null;
export function surTremie(x,z){const k=cadreTremie||(cadreTremie=cadreDe(TREMIE.flat()));if(x<k[0]||x>k[1]||z<k[2]||z>k[3])return false;return TREMIE.some(q=>q.every((a,k)=>{const b=q[(k+1)%4];return(b[0]-a[0])*(z-a[1])-(b[1]-a[1])*(x-a[0])>=0;}));}
/* un polygone moins les quadrilatères de la trémie : une liste de morceaux convexes */
function horsTremie(poly){
  { /* loin de toute tranchée : rien à découper, on rend le polygone tel quel */
    let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const v of poly){if(v[0]<x0)x0=v[0];if(v[0]>x1)x1=v[0];if(v[1]<z0)z0=v[1];if(v[1]>z1)z1=v[1];}
    if(!TREMIE.some(q=>{const r=q.bb||(q.bb=[Math.min(q[0][0],q[1][0],q[2][0],q[3][0]),Math.max(q[0][0],q[1][0],q[2][0],q[3][0]),Math.min(q[0][1],q[1][1],q[2][1],q[3][1]),Math.max(q[0][1],q[1][1],q[2][1],q[3][1])]);return!(x0>r[1]||x1<r[0]||z0>r[3]||z1<r[2]);}))return[poly];}
  let lot=[poly];
  for(const q of TREMIE){const suite=[];
    for(const p of lot){if(Math.min(...p.map(v=>v[0]))>Math.max(...q.map(v=>v[0]))||Math.max(...p.map(v=>v[0]))<Math.min(...q.map(v=>v[0]))||Math.min(...p.map(v=>v[1]))>Math.max(...q.map(v=>v[1]))||Math.max(...p.map(v=>v[1]))<Math.min(...q.map(v=>v[1]))){suite.push(p);continue;}
      let reste=p;
      for(let k=0;k<4&&reste.length>2;k++){const a=q[k],b=q[(k+1)%4],cote=v=>(b[0]-a[0])*(v[1]-a[1])-(b[1]-a[1])*(v[0]-a[0]),dehors=[],dedans=[];
        for(let i=0;i<reste.length;i++){const u=reste[i],v=reste[(i+1)%reste.length],cu=cote(u),cv=cote(v);
          if(cu<0)dehors.push(u);else dedans.push(u);
          if(cu*cv<0){const t=cu/(cu-cv),m=[u[0]+(v[0]-u[0])*t,u[1]+(v[1]-u[1])*t];dehors.push(m);dedans.push(m);}}
        if(dehors.length>2)suite.push(dehors);reste=dedans;}}
    lot=suite;}
  return lot;}
if(TR)for(let a=-TR.fin;a<TR.fin-.01;a+=3){const b=Math.min(TR.fin,a+3),ma=trMil(a),mb=trMil(b),p=trXZ((a+b)/2,(ma+mb)/2);if(relief(p[0],p[1])>-.05)continue;
  const w=TR.W+.15,q=[trXZ(a,ma-w),trXZ(a,ma+w),trXZ(b,mb+w),trXZ(b,mb-w)];let A=0;for(let k=0;k<4;k++){const u=q[k],v=q[(k+1)%4];A+=u[0]*v[1]-v[0]*u[1];}TREMIE.push(A>0?q:q.reverse());}
for(const[anneaux,y,col]of(SOLS?[]:ROUTE.trot||[]).map(a=>[a.map(lire),-.013,0xaca89d]).concat(PARVIS.map(a=>[a,-.011,0x9a958a])))for(const t of triangles(anneaux)){const x=(t[0].x+t[1].x+t[2].x)/3,z=(t[0].y+t[1].y+t[2].y)/3;if(Math.abs(talus(x,z))>.2)continue;
  for(const m of horsTremie(t.map(v=>[v.x,v.y])))for(let k=2;k<m.length;k++)tri("aire",[m[0][0],y,m[0][1]],[m[k-1][0],y,m[k-1][1]],[m[k][0],y,m[k][1]],col);}
for(const[,...massifs]of PARVIS)for(const r of massifs)surfacePlane("parc",[r],-.01,0x678447);
for(const anneaux of ROUTE.sol)for(const t of triangles(anneaux.map(lire))){
  for(const m of horsTremie(t.map(v=>[v.x,v.y])))for(let k=2;k<m.length;k++)tri("route",[m[0][0],-.008,m[0][1]],[m[k-1][0],-.008,m[k-1][1]],[m[k][0],-.008,m[k][1]],0x4e5155);}

if(FRACHON){ /* le périphérique à Frachon : fond, deux chaussées, murs, séparateur central, pont de la voie et des rues */
  const A=FRACHON.axe,H=FRACHON.HW,d_=p=>(x,z)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])c=!c;}return c;};
  const sousPont=d_(FRACHON.pont[0]),P=(e,o,y)=>[e[0]-e[4]*o,y,e[1]+e[3]*o],bas=e=>-.06-e[2];
  const bande_=(m,a,b,o0,o1,h,col)=>quad(m,P(a,o0,bas(a)+h),P(a,o1,bas(a)+h),P(b,o1,bas(b)+h),P(b,o0,bas(b)+h),col);
  const mur=(a,b,o,h0,h1,col)=>quad("plat",P(a,o,h0(a)),P(b,o,h0(b)),P(b,o,h1(b)),P(a,o,h1(a)),col);
  for(let i=1;i<A.length;i++){const a=A[i-1],b=A[i];if(a[2]<.12&&b[2]<.12){bande_("route",a,b,-8.6,8.6,.05,0x4e5155);continue;}
    bande_("plat",a,b,-H,H,0,0x8c8577);bande_("route",a,b,-9.4,-1,.03,0x4a4d52);bande_("route",a,b,1,9.4,.03,0x4a4d52);
    for(const o of[-9,-1.4,1.25,8.85])bande_("lit",a,b,o,o+.15,.05,0xe2e2dc);
    if(i%3!==0)for(const o of[-5.27,5.12])bande_("lit",a,b,o,o+.15,.05,0xe2e2dc);
    /* séparateur central en béton */
    for(const o of[-.3,.3])mur(a,b,o,bas,e=>bas(e)+.8,0xc4c0b6);bande_("plat",a,b,-.3,.3,.8,0xd2cec4);
    for(const c of[-1,1]){const o=c*H,m=(a[0]+b[0])/2-(a[4]+b[4])/2*o,n=(a[1]+b[1])/2+(a[3]+b[3])/2*o;
      mur(a,b,o,bas,e=>-.05,i%2?0xa5a197:0x9c988e);
      if(!sousPont(m,n)&&(a[2]+b[2])/2>.5&&!procheReseau(m,n,3.2)&&!ASPHALTE(m,n,.6)){mur(a,b,o+c*.3,()=>-.05,()=>.45,0xb3afa5);quad("plat",P(a,o,.45),P(b,o,.45),P(b,o+c*.3,.45),P(a,o+c*.3,.45),0xc4c0b6);
        poutre(P(a,o+c*.15,1.1),P(b,o+c*.15,1.1),.08,0x3f6b4a);poutre(P(a,o+c*.15,.45),P(a,o+c*.15,1.1),.07,0x3f6b4a);}}
  }
  /* le tablier du pont et ses garde-corps */
  const R=FRACHON.pont[0],ring=R.map(p=>[p[0],p[1]]);
  surfacePlane("plat",[ring],-.035,0x9a968c);surfacePlane("plat",[ring],-.9,0x6f6c65);parois("plat",ring,-.9,-.035,0xb7b3a9);
  const bordTrou=(x,z)=>{let m=1e9;const T=FRACHON.trou;for(let i=0;i<T.length;i++){const a=T[i],b=T[(i+1)%T.length],dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1)));m=Math.min(m,Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t));}return m;};
  for(let i=0;i<R.length;i++){const a=R[i],b=R[(i+1)%R.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]),mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2;
    if(l<3||bordTrou(mx,mz)<.3)continue;                     // côté mur : pas de garde-corps
    const n=Math.ceil(l/2.5);let prec=null;
    for(let k=0;k<=n;k++){const x=a[0]+(b[0]-a[0])*k/n,z=a[1]+(b[1]-a[1])*k/n;if(procheReseau(x,z,2.4)||ASPHALTE(x,z,.4)){prec=null;continue;}poutre([x,-.05,z],[x,1.15,z],.09,0x3f6b4a);if(prec)for(const y of[1.15,.62])poutre([prec[0],y,prec[1]],[x,y,z],.09,0x3f6b4a);prec=[x,z];}
  }
}
/* ---------- bois et pelouses relevés sur la carte ---------- */
export const bois=MONDE.bois.map(r=>r.map(lire));
if(!SOLS)for(const r of bois)surfacePlane("parc",r,-.043,0x4d6a37);
if(!SOLS)for(const r of MONDE.herbe)for(const[a,b,c]of triangles(r.map(lire))){if([a,b,c,{x:(a.x+b.x+c.x)/3,y:(a.y+b.y+c.y)/3}].some(p=>relief(p.x,p.y)<-.3))continue;tri("parc",[a.x,-.046,a.y],[b.x,-.046,b.y],[c.x,-.046,c.y],0x72904c);}

/* ---------- routes en tranchée sous les ponts ---------- */
const creux0=MONDE.creux.map(([w,c,d])=>({w,p:lire(c),d:d.map(v=>v/10)}));
/* routes dessinées sur le plan */
export const DESSINS=!L1?{p1:[],rues:[]}:{p1:[[684, -3484], [624, -3502]],rues:[[[2874.0,-1019.0],[2875.54,-1020.26],[2877.08,-1021.53],[2878.61,-1022.79],[2880.15,-1024.06],[2881.69,-1025.32],[2883.23,-1026.58],[2884.76,-1027.85],[2886.3,-1029.11],[2887.84,-1030.38],[2889.38,-1031.64],[2890.92,-1032.91],[2892.45,-1034.17],[2893.99,-1035.43],[2895.53,-1036.7],[2897.07,-1037.96],[2898.6,-1039.23],[2900.14,-1040.49],[2901.68,-1041.75],[2903.22,-1043.02],[2904.75,-1044.28],[2906.29,-1045.55],[2907.83,-1046.81],[2909.37,-1048.08],[2910.91,-1049.34],[2912.44,-1050.6],[2913.98,-1051.87],[2915.52,-1053.13],[2917.06,-1054.4],[2918.59,-1055.66],[2920.13,-1056.92],[2921.67,-1058.19],[2923.21,-1059.45],[2924.75,-1060.72],[2926.28,-1061.98],[2927.82,-1063.25],[2929.36,-1064.51],[2930.9,-1065.77],[2932.43,-1067.04],[2933.97,-1068.3],[2935.51,-1069.57],[2937.05,-1070.83],[2938.58,-1072.09],[2940.12,-1073.36],[2941.66,-1074.62],[2943.2,-1075.89],[2944.74,-1077.15],[2946.27,-1078.42],[2947.81,-1079.68],[2949.35,-1080.94],[2950.89,-1082.21],[2952.42,-1083.47],[2953.96,-1084.74],[2955.5,-1086.0],[2957.04,-1087.26],[2958.58,-1088.53],[2960.11,-1089.79],[2961.65,-1091.06],[2963.19,-1092.32],[2964.73,-1093.58],[2966.26,-1094.85],[2967.8,-1096.11],[2969.34,-1097.38],[2970.88,-1098.64],[2972.42,-1099.91],[2973.95,-1101.17],[2975.49,-1102.43],[2977.03,-1103.7],[2978.57,-1104.96],[2980.1,-1106.23],[2981.64,-1107.49],[2983.18,-1108.75],[2984.72,-1110.02],[2986.25,-1111.28],[2987.79,-1112.55],[2989.33,-1113.81],[2990.87,-1115.08],[2992.41,-1116.34],[2993.94,-1117.6],[2995.48,-1118.87],[2997.02,-1120.13],[2998.56,-1121.4],[3000.09,-1122.66],[3001.63,-1123.92],[3003.17,-1125.19],[3004.71,-1126.45],[3006.25,-1127.72],[3007.78,-1128.98],[3009.32,-1130.25],[3010.86,-1131.51],[3012.4,-1132.77],[3013.93,-1134.04],[3015.47,-1135.3],[3017.01,-1136.57],[3018.55,-1137.83],[3020.08,-1139.09],[3021.62,-1140.36],[3023.16,-1141.62],[3024.7,-1142.89],[3026.24,-1144.15],[3027.77,-1145.42],[3029.31,-1146.68],[3030.85,-1147.94],[3032.39,-1149.21],[3033.92,-1150.47],[3035.46,-1151.74],[3037.0,-1153.0],[3038.33,-1154.48],[3039.67,-1155.96],[3041.0,-1157.44],[3042.33,-1158.93],[3043.67,-1160.41],[3045.0,-1161.89],[3046.33,-1163.37],[3047.67,-1164.85],[3049.0,-1166.33],[3050.33,-1167.81],[3051.67,-1169.3],[3053.0,-1170.78],[3054.33,-1172.26],[3055.67,-1173.74],[3057.0,-1175.22],[3058.33,-1176.7],[3059.67,-1178.19],[3061.0,-1179.67],[3062.33,-1181.15],[3063.67,-1182.63],[3065.0,-1184.11],[3066.33,-1185.59],[3067.67,-1187.07],[3069.0,-1188.56],[3070.33,-1190.04],[3071.67,-1191.52],[3073,-1193]],[[2789.0,-1668.0],[2790.84,-1668.56],[2792.67,-1669.13],[2794.51,-1669.69],[2796.34,-1670.26],[2798.18,-1670.82],[2800.01,-1671.39],[2801.85,-1671.95],[2803.68,-1672.52],[2805.52,-1673.08],[2807.35,-1673.65],[2809.19,-1674.21],[2811.02,-1674.78],[2812.86,-1675.34],[2814.7,-1675.91],[2816.53,-1676.47],[2818.37,-1677.04],[2820.2,-1677.6],[2822.04,-1678.17],[2823.87,-1678.73],[2825.71,-1679.29],[2827.22,-1679.69],[2828.73,-1680.08],[2830.2,-1680.31],[2831.67,-1680.54],[2833.1,-1680.61],[2834.52,-1680.68],[2835.91,-1680.59],[2837.3,-1680.5],[2838.66,-1680.25],[2840.01,-1680.0],[2841.32,-1679.58],[2842.63,-1679.17],[2843.9,-1678.6],[2845.17,-1678.03],[2846.4,-1677.3],[2847.63,-1676.57],[2848.82,-1675.68],[2850.01,-1674.79],[2851.16,-1673.74],[2852.31,-1672.69],[2853.67,-1671.33],[2855.02,-1669.98],[2856.38,-1668.62],[2857.74,-1667.26],[2859.09,-1665.91],[2860.45,-1664.55],[2861.8,-1663.2],[2863.16,-1661.84],[2864.51,-1660.49],[2865.87,-1659.13],[2867.22,-1657.78],[2868.58,-1656.42],[2869.93,-1655.07],[2871.29,-1653.71],[2872.64,-1652.36],[2874,-1651]],[[2841.0,-1684.0],[2840.65,-1685.9],[2840.3,-1687.8],[2839.95,-1689.7],[2839.6,-1691.6],[2839.25,-1693.5],[2838.9,-1695.4],[2838.55,-1697.3],[2838.2,-1699.2],[2837.85,-1701.1],[2837.5,-1703.0],[2837.15,-1704.9],[2836.8,-1706.8],[2836.45,-1708.7],[2836.1,-1710.6],[2835.75,-1712.5],[2835.4,-1714.4],[2835.05,-1716.3],[2834.7,-1718.2],[2834.35,-1720.1],[2834,-1722]]].map(p=>({w:6.2,p,d:p.map(()=>0)}))};
if(L1)DESSINS.rues[1].file=[[2777, -1672], [2781, -1670], [2785, -1669]].concat(DESSINS.rues[1].p);
DESSINS.pres=(x,z,m)=>DESSINS.rues.concat({p:DESSINS.p1}).some(r=>r.p.some((b,i)=>{if(!i)return false;const a=r.p[i-1],dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1)));return Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t)<m;}));
/* les bouts de tranchée du plan d'origine que ces tracés remplacent */
DESSINS.remplace=c=>c.p.every(q=>DESSINS.pres(q[0],q[1],8));
export const ANCIENS=creux0.filter(c=>!DESSINS.remplace(c)),PASSAGES=ANCIENS.filter(c=>c.p.some(q=>dansTalus(q[0],q[1],60))).concat(DESSINS.rues),creux=ANCIENS.filter(c=>!PASSAGES.includes(c));
export function fond(x,z){ // profondeur de la tranchée la plus proche
  let best=1e9,h=0;
  for(const c of creux)for(let i=1;i<c.p.length;i++){
    const a=c.p[i-1],b=c.p[i],m=c.w/2+6;
    if(x<Math.min(a[0],b[0])-m||x>Math.max(a[0],b[0])+m||z<Math.min(a[1],b[1])-m||z>Math.max(a[1],b[1])+m)continue;
    const dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1))),e=Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t);
    if(e<best){best=e;h=e<c.w/2+6?c.d[i-1]+(c.d[i]-c.d[i-1])*t:0;}
  }
  return h;
}
for(const c of creux)for(let i=1;i<c.p.length;i++){
  const a=c.p[i-1],b=c.p[i],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);if(!l)continue;
  const q=(p,o,y)=>{const e=(p===a?-.9:.9)/l;return[p[0]-dz/l*o+dx*e,y,p[1]+dx/l*o+dz*e];},ya=-.3-c.d[i-1],yb=-.3-c.d[i],h=c.w/2+1.9;
  quad("plat",q(a,-h,ya),q(a,h,ya),q(b,h,yb),q(b,-h,yb),0x8c8577);
  quad("route",q(a,-c.w/2,ya+.25),q(a,c.w/2,ya+.25),q(b,c.w/2,yb+.25),q(b,-c.w/2,yb+.25),0x4e5155);
}
for(const rings of MONDE.fosse)for(const code of rings){
  const r=lire(code);
  if(r.some(p=>dansTalus(p[0],p[1],25))){surfacePlane("plat",[r],-.05,0x85877a);continue;}
  for(let i=0;i<r.length;i++){
    const a=r[i],b=r[(i+1)%r.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.ceil(l/3));
    for(let k=0;k<n;k++){
      const u=[a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n],v=[a[0]+(b[0]-a[0])*(k+1)/n,a[1]+(b[1]-a[1])*(k+1)/n],hu=fond(...u),hv=fond(...v);
      if(hu<.15&&hv<.15)continue;
      quad("plat",[u[0],-.35-hu,u[1]],[v[0],-.35-hv,v[1]],[v[0],-.05,v[1]],[u[0],-.05,u[1]],k%2?0x9d9a8f:0x97948a);
    }
  }
}
/* le remblai : dessus, pentes, tabliers au-dessus des rues, murs de culée, garde-corps */

if(TALUS){const T=TALUS;
  const presRue=z=>PASSAGES.some(r=>r.p.some(p=>Math.abs(p[1]-z)<14));   // maillage fin autour des ponts
  const loin=(a,b,x,z,d)=>x<(a[0]<b[0]?a[0]:b[0])-d||x>(a[0]>b[0]?a[0]:b[0])+d||z<(a[1]<b[1]?a[1]:b[1])-d||z>(a[1]>b[1]?a[1]:b[1])+d;
  const sousRue=(x,z,m)=>PASSAGES.some(r=>r.p.some((b,i)=>{if(!i)return false;const a=r.p[i-1];if(loin(a,b,x,z,r.w/2+m+.01))return false;const dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1)));return Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t)<r.w/2+m;}));
  /* un sommet de pente tombé sur la rue est ramené au pied du mur : bords nets */
  const rabattre=(x,z)=>{let e=1e9,px=0,pz=0,m=0;for(const r of PASSAGES)for(let i=1;i<r.p.length;i++){const a=r.p[i-1],b=r.p[i];if(loin(a,b,x,z,r.w/2+1.3))continue;const dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1))),u=a[0]+dx*t,v=a[1]+dz*t,d=Math.hypot(x-u,z-v);
      if(d-r.w/2<e-m){e=d;px=u;pz=v;m=r.w/2;}}
    m+=1.25;return e<m&&e>.01?[px+(x-px)*m/e,pz+(z-pz)*m/e,true]:[x,z,false];};
  const surf=(l,z)=>{const h=hTalus(z),F=piedT(z,l<0?-1:1),a=Math.abs(l);return a<=largT(l)?h:a>=F?0:h*(F-a)/(F-largT(l));};
  for(let za=T.z0,zb;za<T.z3-.01;za=zb){
    const fin=presRue(za),pas=fin?.6:3,n=fin?8:1;zb=Math.min(T.z3,za+pas);const zc=(za+zb)/2,h=hTalus(zc);if(h<.02)continue;
    const coupes=z=>{const G=piedT(z,-1),D=piedT(z,1),o=[];for(let i=0;i<n;i++)o.push(-G+(G-T.W)*i/n);const m=Math.ceil((T.W+T.E)/(fin?1:5));for(let i=0;i<m;i++)o.push(-T.W+(T.W+T.E)*i/m);for(let i=0;i<=n;i++)o.push(T.E+(D-T.E)*i/n);return o;};
    const A=coupes(zc);
    for(let i=1;i<A.length;i++){
      const l1=A[i-1],l2=A[i],lc=(l1+l2)/2,dessus=lc>-T.W&&lc<T.E,rue=sousRue(axeT(zc)+lc,zc,1.25);
      const q=(l,z,y)=>[axeT(z)+l,y,z],y=(l,z)=>surf(l,z)-.06;
      if(dessus){quad("aire",q(l1,za,y(l1,za)),q(l2,za,y(l2,za)),q(l2,zb,y(l2,zb)),q(l1,zb,y(l1,zb)),0x8d867a);
        if(rue)quad("plat",q(l1,za,hTalus(za)-.9),q(l2,za,hTalus(za)-.9),q(l2,zb,hTalus(zb)-.9),q(l1,zb,hTalus(zb)-.9),0x8b887f);}
      else{const S=[[l1,za],[l2,za],[l2,zb],[l1,zb]].map(([l,z])=>{const[x,nz,r]=rabattre(axeT(z)+l,z);return{p:[x,surf(x-axeT(nz),nz)-.06,nz],r};});
        if(!S.every(v=>v.r))quad(piedT(zc,lc<0?-1:1)-largT(lc)<2?"plat":"parc",S[0].p,S[1].p,S[2].p,S[3].p,piedT(zc,lc<0?-1:1)-largT(lc)<2?0xaaa59a:0x6f8a4a);}
    }
    for(const c of[-1,1]){const bord=c*largT(c),x1=axeT(za)+bord,x2=axeT(zb)+bord,h1=hTalus(za),h2=hTalus(zb);
      if(sousRue(axeT(zc)+bord,zc,1.25))quad("plat",[x1,h1-.9,za],[x2,h2-.9,zb],[x2,h2-.05,zb],[x1,h1-.05,za],0xc4c0b6);
      if(h>1.2){poutre([x1,h1+1.05,za],[x2,h2+1.05,zb],.09,0x454b4f);if(Math.floor(za/3)!==Math.floor(zb/3))poutre([x2,h2,zb],[x2,h2+1.05,zb],.08,0x454b4f);}}
  }
  for(const r of PASSAGES)for(let i=1;i<r.p.length;i++){
    const a=r.p[i-1],b=r.p[i],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(!L)continue;
    const nx=-(b[1]-a[1])/L,nz=(b[0]-a[0])/L,n=Math.ceil(L/.8);
    for(const c of[-1,1]){const o=c*(r.w/2+1.25);
      for(let k=0;k<n;k++){
        const pt=t=>{const x=a[0]+(b[0]-a[0])*t/n+nx*o,z=a[1]+(b[1]-a[1])*t/n+nz*o,l=x-axeT(z),in_=dansTalus(x,z);return{x,z,y:!in_?0:Math.abs(l)<=largT(l)?Math.max(0,hTalus(z)-.9):surf(l,z)};};
        const u=pt(k),v=pt(k+1);if(u.y<.05&&v.y<.05)continue;
        quad("plat",[u.x,-.05,u.z],[v.x,-.05,v.z],[v.x,v.y,v.z],[u.x,u.y,u.z],0xaaa59a);}
    }
  }
}
/* la trémie de Gare Nord : chaussée, murs, parapets, tunnel et ses deux entrées ; le périphérique au-delà */
for(const p of PERIPH.ext)trait(p,6.2,-.024,0x4e5155,"route");
for(const f of PERIPH.files){
  for(let i=1;i<f.length;i++){const a=f[i-1],b=f[i],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(!L)continue;const n=Math.ceil(L/3);
    for(let k=0;k<n;k++){const u=[a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n],v=[a[0]+(b[0]-a[0])*(k+1)/n,a[1]+(b[1]-a[1])*(k+1)/n],mx=(u[0]+v[0])/2,mz=(u[1]+v[1])/2;
      if(Math.max(fond(mx,mz),profTunnel(mx,mz))>.1||surTremie(mx,mz))continue;
      trait([u,v],4.4,-.021,0x4e5155,"route");
      if(profEau(mx,mz)){const nx=-(v[1]-u[1]),nz=v[0]-u[0],l=Math.hypot(nx,nz)||1;
        for(const c of[-2.45,2.45]){const x0=u[0]+nx/l*c,z0=u[1]+nz/l*c,x1=v[0]+nx/l*c,z1=v[1]+nz/l*c;
          quad("plat",[x0,-.9,z0],[x1,-.9,z1],[x1,-.03,z1],[x0,-.03,z0],0xb7b3a9);poutre([x0,-.05,z0],[x0,.9,z0],.09,0x6f7478);poutre([x0,.9,z0],[x1,.9,z1],.09,0x6f7478);}}
    }}
}
if(SOUT){const T=SOUT,total=T.cum[T.cum.length-1];
  const pt=(s,o,y)=>{const sur=u=>{let i=1;while(i<T.p.length-1&&T.cum[i]<u)i++;const a=T.p[i-1],b=T.p[i],t=(u-T.cum[i-1])/(T.cum[i]-T.cum[i-1]);return[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];};
    const a=sur(Math.max(0,s-2)),b=sur(Math.min(total,s+2)),c=sur(s),dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz);return[c[0]-dz/L*o,y,c[1]+dx/L*o];};
  const bande2=(s0,s1,o1,o2,y0,y1,col)=>quad("plat",pt(s0,o1,y0),pt(s0,o2,y0),pt(s1,o2,y1),pt(s1,o1,y1),col);
  const tubes=[],bornes=[0,T.a-T.R,T.a,T.b,T.b+T.R,total];
  for(let k=1;k<bornes.length;k++){const n=Math.max(1,Math.ceil((bornes[k]-bornes[k-1])/3));
    for(let i=0;i<n;i++){
      const s0=bornes[k-1]+(bornes[k]-bornes[k-1])*i/n,s1=bornes[k-1]+(bornes[k]-bornes[k-1])*(i+1)/n,h0=profS(s0),h1=profS(s1),y0=-.03-h0,y1=-.03-h1,dedans=(s0+s1)/2>T.a&&(s0+s1)/2<T.b,creuse=h0>.03||h1>.03;
      quad("route",pt(s0,-T.w/2,y0+.005),pt(s0,T.w/2,y0+.005),pt(s1,T.w/2,y1+.005),pt(s1,-T.w/2,y1+.005),dedans?0x3a3c3f:0x4e5155);
      {const ligne=(o1,o2)=>quad("lit",pt(s0,o1,y0+.025),pt(s0,o2,y0+.025),pt(s1,o2,y1+.025),pt(s1,o1,y1+.025),0xe9e9e2);if((i%3)===0)ligne(-.08,.08);if(creuse){ligne(-T.w/2+.23,-T.w/2+.36);ligne(T.w/2-.36,T.w/2-.23);}}
      if(!creuse)continue;
      for(const c of[-1,1]){const o=c*T.hw;
        bande2(s0,s1,c*T.w/2,o,y0,y1,0x99948a);
        quad("plat",pt(s0,o,y0),pt(s1,o,y1),pt(s1,o,dedans?-.8:0),pt(s0,o,dedans?-.8:0),dedans?0x56544d:i%2?0xa5a197:0x9c988e);
        if(!dedans){const p=c*(T.hw+.3);
          quad("plat",pt(s0,o,.45),pt(s1,o,.45),pt(s1,p,.45),pt(s0,p,.45),0xc4c0b6);
          for(const q of[o,p])quad("plat",pt(s0,q,-.05),pt(s1,q,-.05),pt(s1,q,.45),pt(s0,q,.45),0xb3afa5);
          if(Math.max(h0,h1)>.6){const m=c*(T.hw+.15);poutre(pt(s0,m,1.15),pt(s1,m,1.15),.08,0x3f6b4a);poutre(pt(s0,m,.45),pt(s0,m,1.15),.07,0x3f6b4a);}}
      }
      if(dedans)quad("plat",pt(s0,-T.hw,-.8),pt(s0,T.hw,-.8),pt(s1,T.hw,-.8),pt(s1,-T.hw,-.8),0x2f302c);
      if(dedans&&i%3===1)for(const o of[-2,2])tubes.push(pt(s0,o-.12,-.86),pt(s0,o+.12,-.86),pt(s1,o+.12,-.86),pt(s0,o-.12,-.86),pt(s1,o+.12,-.86),pt(s1,o-.12,-.86));
    }
  }
  /* les tubes lumineux au plafond du tunnel, allumés jour et nuit */
  gameState.scene.add(new THREE.Mesh(new THREE.BufferGeometry().setAttribute("position",new THREE.Float32BufferAttribute(tubes.flat(),3)),new THREE.MeshBasicMaterial({color:0xfff0cf,side:THREE.DoubleSide})));
  const hw=T.hw+.3;
  for(const[s,sens]of[[T.a,-1],[T.b,1]]){
    quad("plat",pt(s,-hw,-.8),pt(s,hw,-.8),pt(s,hw,.55),pt(s,-hw,.55),0xb7b3a9);
    for(let o=-hw;o<=hw+.01;o+=hw/4)poutre(pt(s,o,.55),pt(s,o,1.2),.07,0x3f6b4a);poutre(pt(s,-hw,1.2),pt(s,hw,1.2),.08,0x3f6b4a);
    /* panneau de gabarit, face aux voitures qui descendent */
    const cv=document.createElement("canvas");cv.width=cv.height=64;const g=cv.getContext("2d");g.fillStyle="#fff";g.beginPath();g.arc(32,32,31,0,7);g.fill();g.strokeStyle="#c8102e";g.lineWidth=8;g.beginPath();g.arc(32,32,27,0,7);g.stroke();
    g.fillStyle="#111";g.font="bold 18px sans-serif";g.textAlign="center";g.textBaseline="middle";g.fillText("4,2 m",32,33);
    const d=pt(s+sens*.08,-sens*1.7,-.1),av=pt(s+sens*4,-sens*1.7,-.1),disque=new THREE.Mesh(new THREE.PlaneGeometry(1.1,1.1),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(cv),transparent:true}));
    disque.position.set(d[0],d[1],d[2]);disque.lookAt(av[0],av[1],av[2]);gameState.scene.add(disque);
  }
}
/* l'entrée et la sortie du parking */

if(L1)for(const[x,z,nx,nz]of[[684,-3484,.91,.414],[628.7,-3500.6,-.91,-.414]]){
  const ux=.414,uz=-.91,q=(u,y,d=.2)=>[x+ux*u+nx*d,y,z+uz*u+nz*d];
  quad("plat",q(-3.6,0),q(3.6,0),q(3.6,3.1),q(-3.6,3.1),0x14161a);
  quad("plat",q(-4,3.1,.3),q(4,3.1,.3),q(4,3.7,.3),q(-4,3.7,.3),0x2f5d8a);
  for(const u of[-3.8,3.8])poutre(q(u,0,.3),q(u,3.1,.3),.4,0xd8d5cc);
}
/* tabliers, garde-corps et piles des ponts ferroviaires */
for(const code of MONDE.ponts){
  const pts=lire(code);
  if(pts.some(p=>dansTalus(p[0],p[1],25)))continue;
  const pres=procheReseau;
  for(let i=1;i<pts.length;i++){
    const a=pts[i-1],b=pts[i],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(!L)continue;
    const n=Math.ceil(L/4),nx=-(b[1]-a[1])/L,nz=(b[0]-a[0])/L;
    for(let k=0;k<n;k++){
      const m=t=>[a[0]+(b[0]-a[0])*t/n,a[1]+(b[1]-a[1])*t/n],u=m(k),v=m(k+1),c=m(k+.5);
      if(profEau(...c)===9&&pres(c[0],c[1],2))continue;          // pont en arc dessiné à part
      const q=(p,o,y)=>[p[0]+nx*o,y,p[1]+nz*o];
      quad("plat",q(u,-2.1,-.07),q(u,2.1,-.07),q(v,2.1,-.07),q(v,-2.1,-.07),0x8f8b82);
      quad("plat",q(u,-2.1,-1),q(u,2.1,-1),q(v,2.1,-1),q(v,-2.1,-1),0x8b887f);
      for(const o of[-2.1,2.1]){
        quad("plat",q(u,o,-1),q(v,o,-1),q(v,o,-.05),q(u,o,-.05),0xc4c0b6);
        const g=q(c,o,0);if(pres(g[0],g[2],1.8)||profEau(...c)===9&&pres(c[0],c[1],7))continue;
        if(MONDE.ponts.some(autre=>{if(autre===code)return false;const p=lire(autre);return p.some((e,j)=>{if(!j)return false;const s=p[j-1],dx=e[0]-s[0],dz=e[1]-s[1],t=Math.max(0,Math.min(1,((g[0]-s[0])*dx+(g[2]-s[1])*dz)/(dx*dx+dz*dz||1)));return Math.hypot(g[0]-s[0]-dx*t,g[2]-s[1]-dz*t)<1.95;});}))continue;
        poutre(q(u,o,0),q(u,o,1.05),.08,0x454b4f);poutre(q(u,o,1.05),q(v,o,1.05),.09,0x454b4f);
      }
    }
  }
}
/* piles : sous les tabliers, là où aucune chaussée ne passe */
(function(){
  const surRoute=(x,z)=>creux.some(c=>c.p.some(p=>Math.hypot(p[0]-x,p[1]-z)<c.w/2+1.4));
  for(const code of MONDE.ponts){
    const pts=lire(code);let fait=0;
    if(pts.some(p=>dansTalus(p[0],p[1],25)))continue;
    for(let i=1;i<pts.length;i++){
      const a=pts[i-1],b=pts[i],L=Math.hypot(b[0]-a[0],b[1]-a[1]);
      for(let d=0;d<L;d+=1){
        const x=a[0]+(b[0]-a[0])*d/L,z=a[1]+(b[1]-a[1])*d/L;fait+=1;
        if(fait<9)continue;
        const h=fond(x,z);
        if(h>1&&!surRoute(x,z)&&!profEau(x,z)){poutre([x,-.9,z],[x,-.1-h,z],1.1,0xb5b1a7);fait=0;}
      }
    }
  }
})();

/* parois de la tranchée du tram et pont du boulevard */
for(const rings of MONDE.coupe)for(const code of rings){
  const r=lire(code);
  for(let i=0;i<r.length;i++){
    const a=r[i],b=r[(i+1)%r.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.ceil(l/3));
    for(let k=0;k<n;k++){
      const u=[a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n],v=[a[0]+(b[0]-a[0])*(k+1)/n,a[1]+(b[1]-a[1])*(k+1)/n],hu=relief(...u),hv=relief(...v);
      if(hu>-.15&&hv>-.15)continue;
      quad("plat",[u[0],hu-.1,u[1]],[v[0],hv-.1,v[1]],[v[0],.02,v[1]],[u[0],.02,u[1]],k%2?0xa29e93:0x9b978c);
      if(hu<-1&&hv<-1&&Math.abs(trAL(...u)[0])>8.3){poutre([u[0],.05,u[1]],[u[0],1.05,u[1]],.08,0x454b4f);poutre([u[0],1.05,u[1]],[v[0],1.05,v[1]],.08,0x454b4f);}
    }
  }
}
if(TR)(function(){
  const W=TR.W,pt=(a,l,dy)=>{const[x,z]=trXZ(a,l);return[x,relief(x,z)+dy,z];},sol=(a,l,y)=>{const[x,z]=trXZ(a,l);return[x,y,z];};
  const ruban=(m,g,d,a0,a1,h,col)=>{for(let a=a0;a<a1-.01;a+=3){const b=Math.min(a1,a+3),ma=trMil(a),mb=trMil(b);quad(m,h(a,ma+g),h(a,ma+d),h(b,mb+d),h(b,mb+g),col);}};
  ruban("plat",-W,W,-TR.fin,TR.fin,(a,l)=>pt(a,l,-.1),0x8f8c83);                              // radier béton
  /* une chaussée à sens unique de chaque côté, qui descend avec les voies */
  for(const code of[TR.A,TR.B]){const p=lireCm(code);
    for(let i=1;i<p.length;i++){const a=p[i-1],b=p[i],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nx=-(b[1]-a[1])/l,nz=(b[0]-a[0])/l,
      q=(c,o,dy)=>{const x=c[0]+nx*o,z=c[1]+nz*o;return[x,relief(c[0],c[1])+dy,z];};
      quad("route",q(a,-1.8,-.02),q(a,1.8,-.02),q(b,1.8,-.02),q(b,-1.8,-.02),0x4e5155);
      for(const o of[-1.55,1.55])if(relief(a[0],a[1])<-.05||relief(b[0],b[1])<-.05||!dansAsphalte((a[0]+b[0])/2+nx*o,(a[1]+b[1])/2+nz*o))quad("lit",q(a,o-.07,.0),q(a,o+.07,.0),q(b,o+.07,.0),q(b,o-.07,.0),0xe4e4df);
    }
  }
  for(const c of[-1,1]){
    /* bordure entre le tram et la chaussée, couronnement des murs, trottoir à potelets et séparateur ocre */
    for(let a=-112;a<112;a+=3){const b=a+3;poutre(pt(a,trMil(a)+c*3.55,.04),pt(b,trMil(b)+c*3.55,.04),.2,0xbdb9af);}
    for(let a=-TR.fin;a<TR.fin;a+=3){const b=Math.min(TR.fin,a+3),p=sol(a,trMil(a)+c*(W+.12),.05),q=sol(b,trMil(b)+c*(W+.12),.05);
      if(relief(p[0],p[2])<-.6&&Math.abs(a+1.5)>8.3)poutre(p,q,.3,0xcfcbc1);}
    const g=c<0?-W-1.7:W,d=c<0?-W:W+1.7;
    ruban("aire",g,d,-112,112,(a,l)=>sol(a,l,.01),0xaaa59a);
    ruban("aire",c<0?-W-2.7:W+1.7,c<0?-W-1.7:W+2.7,-112,112,(a,l)=>sol(a,l,.015),0xb08a55);
    for(let a=-108;a<=108;a+=4){if(Math.abs(a)<11)continue;const p=sol(a,trMil(a)+c*(W+1.45),0);poutre(p,[p[0],.8,p[2]],.13,0x3c4245);}
  }
  /* zébras en chevrons où les rampes se séparent */
  /* le pont du boulevard */
  const q=(a,o,y)=>sol(a,o,y);
  quad("route",q(-8,-20,.0),q(8,-20,.0),q(8,20,.0),q(-8,20,.0),0x9a958a);
  quad("aire",q(-5,-20,.02),q(5,-20,.02),q(5,20,.02),q(-5,20,.02),0x4e5155);
  quad("plat",q(-8,-20,-.75),q(8,-20,-.75),q(8,20,-.75),q(-8,20,-.75),0x6c6961);
  const g=trMil(0)-W,d=trMil(0)+W;
  for(const a of[-8,8]){quad("plat",q(a,-20,-.75),q(a,20,-.75),q(a,20,0),q(a,-20,0),0xc4c0b6);
    for(let o=g-.6;o<d+.6;o+=1.6)poutre(q(a,o,0),q(a,o,1.05),.08,0x454b4f);poutre(q(a,g-.6,1.05),q(a,d+.6,1.05),.09,0x454b4f);}
  gameState.CALQUE="off";for(const o of[g-3.4,d+1])for(let a=-4.5;a<4.6;a+=1.2)quad("lit",q(a-.25,o,.045),q(a+.25,o,.045),q(a+.25,o+2.6,.045),q(a-.25,o+2.6,.045),0xecece7);gameState.CALQUE=null;
})();

await souffle(14,'Pose des voies…');
