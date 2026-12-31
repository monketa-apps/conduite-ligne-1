/* tracé des voies, relief, lecture des contours */
import {gameState} from "./state.js";
import {L1} from "./lignes.js";
import {LIGNE,ROUTE,MONDE,FRACHON,LIEUX} from "./donnees.js";
import {V} from "./outils.js";

/* ---------- données réelles (© contributeurs OpenStreetMap) ---------- */
const decode=(a,k)=>{const o=[];let x=0,y=0;for(let i=0;i<a.length;i+=2){x+=a[i];y+=a[i+1];o.push([x/k,y/k]);}return o;};
export const lire=a=>decode(a,10),lireCm=a=>decode(a,100);   // contours en décimètres, voies en centimètres
/* le cours John Kennedy, de la sortie du tunnel de Gare Nord au giratoire Carnot : absent des données générées, qui finissaient par un demi-tour (© contributeurs OpenStreetMap) */
if(L1){const coder=p=>{let x=0,y=0;return p.flatMap(q=>{const u=Math.round(q[0]*10),v=Math.round(q[1]*10),d=[u-x,v-y];x=u;y=v;return d;});};
  const AXE=[[800,1178.8],[795.2,1182],[763.5,1201],[751.1,1207.6],[725.9,1222.7],[711.6,1231],[705.6,1235.1],[702.4,1238.1],[700,1241.7],[698.4,1245.8],[697.3,1249.1],[696.6,1253.1],[696.6,1257]];
  /* l'axe décalé de o mètres : + à droite en allant vers le giratoire */
  const bord=o=>AXE.map((p,i)=>{const a=AXE[Math.max(0,i-1)],b=AXE[Math.min(AXE.length-1,i+1)],dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz);return[p[0]-dz/L*o,p[1]+dx/L*o];});
  const F=ROUTE.files,i=n=>ROUTE[n].findIndex(r=>{const c=n==="axes"?r[2]:r,p=lire(c);return p.some(q=>Math.hypot(q[0]-800.2,q[1]-1179.3)<4)&&!p.some(q=>q[1]>1185);});
  const axe=ROUTE.axes[i("axes")][2];axe.push(...coder([lire(axe).pop(),...AXE.slice(1),[698.5,1264.7]]).slice(2));
  ROUTE.sol=ROUTE.sol.filter(an=>!lire(an[0]).every(q=>q[0]>796&&q[0]<801&&q[1]>1174&&q[1]<1183));
  ROUTE.sol.push([coder([...bord(3.5),[691.9,1260.5],[690.6,1264.7],[694,1263.1],[699.2,1261.4],[706.4,1261.3],[702.6,1259.9],[700.7,1258.4],...bord(-3.5).reverse()])]);
  ROUTE.trot.push([coder([...bord(3.5),[691.9,1260.5],[690.6,1264.7],[689.4,1263.4],[690.3,1259.8],...bord(5.2).reverse()])],
    [coder([...bord(-3.5),[700.7,1258.4],[702.6,1259.9],[706.4,1261.1],[706.6,1259.4],[703.6,1258.4],[702.2,1257.6],...bord(-5.2).reverse()])]);
  ROUTE.rives.splice(i("rives"),1,coder([[847.7,1150.2],[825.6,1160.2],...bord(3.1),[692.3,1260.4],[690.9,1265]]),coder([[828.7,1165.7],[804.2,1180.2],...bord(-3.1).slice(1),[700.3,1258.6],[702.4,1260.2],[706.3,1261.5]]));
  /* l'anneau de rive du giratoire s'ouvre au débouché du cours */
  const k=ROUTE.rives.findIndex(r=>lire(r).some(q=>q[0]===699.3&&q[1]===1261.4)),r=lire(ROUTE.rives[k]),n=x=>r.findIndex(q=>q[0]===x&&q[1]<1266&&q[1]>1261);
  ROUTE.rives[k]=coder([...r.slice(n(690.9)),...r.slice(1,n(706.3)+1)]);
  /* le trottoir de l'anneau aussi : deux morceaux, de part et d'autre */
  {const k=ROUTE.trot.findIndex(a=>lire(a[0]).some(q=>q[0]===699&&q[1]===1259.2)),t=lire(ROUTE.trot[k][0]),n=x=>t.findIndex(q=>q[0]===x);
    ROUTE.trot.splice(k,1,[coder([...t.slice(0,n(706.6)+1),...t.slice(n(706.4))])],[coder(t.slice(n(689.4),n(690.6)+1))]);}
  let reste=2;const t=lire(ROUTE.tirets);
  for(let j=1;j<AXE.length;j++){const a=AXE[j-1],b=AXE[j],L=Math.hypot(b[0]-a[0],b[1]-a[1]),m=d=>[a[0]+(b[0]-a[0])*d/L,a[1]+(b[1]-a[1])*d/L];for(;reste<L;reste+=7)t.push(m(reste),m(Math.min(L,reste+3)));reste-=L;}
  ROUTE.tirets=coder(t);
  /* les files 397 (vers le giratoire) et 398 (vers le tunnel), puis leurs raccords à l'anneau */
  F[397][0]=coder([...lire(F[397][0]),...bord(1.6).slice(1)]);F[398][0]=coder([...bord(-1.6).slice(1).reverse(),...lire(F[398][0])]);
  F[1349]=[coder([[695,1257],[694.7,1260.5],[693.8,1264],[692.4,1267.2],[690.4,1269.7]]),[737,738],1];
  F[414][1].push(F.length);F.push([coder([[702.4,1264.3],[700.8,1263.6],[699.4,1262],[698.5,1259.8],[698.2,1257]]),[398],1]);
}
const ASPH=new Map();
for(const an of ROUTE.sol){const r=an.map(a=>decode(a,10)),x=r[0].map(p=>p[0]),z=r[0].map(p=>p[1]);
  for(let i=Math.floor(Math.min(...x)/200);i<=Math.floor(Math.max(...x)/200);i++)for(let j=Math.floor(Math.min(...z)/200);j<=Math.floor(Math.max(...z)/200);j++){const k=i+","+j;(ASPH.get(k)||ASPH.set(k,[]).get(k)).push(r);}}
export function dansAsphalte(x,z){const l=ASPH.get(Math.floor(x/200)+","+Math.floor(z/200));if(!l)return false;
  return l.some(an=>{const k=an.cad||(an.cad=gameState.cadreDe(an.flat()));if(x<k[0]||x>k[1]||z<k[2]||z>k[3])return false;let c=false;for(const r of an)for(let i=0,j=r.length-1;i<r.length;j=i++){const a=r[i],b=r[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])c=!c;}return c;});}
function auDessusDuVide(x,z){if(!FRACHON||!(x>-5320&&x<-4990&&z>590&&z<1290))return false;const d=(p)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])c=!c;}return c;};return x>-5320&&x<-4990&&z>590&&z<1290&&d(FRACHON.trou)&&!d(FRACHON.pont[0]);}
export function ASPHALTE(x,z,m=0){if(auDessusDuVide(x,z))return true;if(dansAsphalte(x,z))return true;if(m>0)for(let k=0;k<8;k++)if(dansAsphalte(x+m*Math.cos(k*.7854),z+m*Math.sin(k*.7854)))return true;return false;}
export const PAS=1,DEMI=23,LRAME=46,VOIE=2;           // VOIE : repère latéral de notre rail (décalage 0 = dec VOIE)
/* tranchée du tram sous le boulevard Benoît Frachon */
export const CUT=LIEUX.tranchee;
/* voie en remblai : Pin Sec et Souillarderie */
export const TALUS=LIEUX.talus;
export function axeT(z){const A=TALUS.axe;if(z<=A[0][1])return A[0][0];for(let i=1;i<A.length;i++)if(z<=A[i][1])return A[i-1][0]+(A[i][0]-A[i-1][0])*(z-A[i-1][1])/(A[i][1]-A[i-1][1]);return A[A.length-1][0];}
export function hTalus(z){const T=TALUS;if(!T||z<=T.z0||z>=T.z3)return 0;const u=z<T.z1?(z-T.z0)/(T.z1-T.z0):z>T.z2?(T.z3-z)/(T.z3-T.z2):1;return T.H*u*u*(3-2*u);}
export function piedT(z,c){const t=c<0?TALUS.g:TALUS.d;return t[Math.max(0,Math.min(t.length-1,Math.floor((z-TALUS.z0)/8)))];}
export function dansTalus(x,z,m=0){if(!TALUS||z<=TALUS.z0||z>=TALUS.z3)return false;const l=x-axeT(z);return Math.abs(l)<piedT(z,l<0?-1:1)+m;}
export const largT=l=>l<0?TALUS.W:TALUS.E;
export function talus(x,z){if(!TALUS||z<=TALUS.z0||z>=TALUS.z3)return 0;const l=x-axeT(z);return Math.abs(l)<=largT(l)+.6?hTalus(z):0;}
/* Gare Nord en trémie et périphérique continu */
export const SOUT=LIEUX.tremie;
if(SOUT){SOUT.cum=[0];for(let i=1;i<SOUT.p.length;i++)SOUT.cum.push(SOUT.cum[i-1]+Math.hypot(SOUT.p[i][0]-SOUT.p[i-1][0],SOUT.p[i][1]-SOUT.p[i-1][1]));}
export function profS(s){const T=SOUT,u=s<T.a?(s-T.a+T.R)/T.R:s>T.b?(T.b+T.R-s)/T.R:1,v=Math.max(0,Math.min(1,u));return T.D*v*v*(3-2*v);}
export function surAxe(x,z){const T=SOUT;let e=1e9,s=0;for(let i=1;i<T.p.length;i++){const a=T.p[i-1],b=T.p[i],dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz))),d=Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t);if(d<e){e=d;s=T.cum[i-1]+(T.cum[i]-T.cum[i-1])*t;}}return[e,s];}
export const profTunnel=(x,z)=>{if(!SOUT||x<790||x>1125||z<1060||z>1190)return 0;const[e,s]=surAxe(x,z);return e<SOUT.w/2+1?profS(s):0;};
/* sous la dalle du parvis de Gare Nord : la route existe, mais pas en surface */
export const couvert=(x,z)=>!!SOUT&&profTunnel(x,z)>=SOUT.D;
/* son parvis pavé et les corolles de ses abris */
export const PARVIS=LIEUX.parvis||[],COROLLES=LIEUX.corolles||[];
export const PERIPH=LIEUX.periph||{files:[],ext:[]};
export function relief(x,z){return tranchee(x,z)+talus(x,z);}
export function tranchee(x,z){if(!CUT)return 0;const d=Math.hypot(x-CUT.x,z-CUT.z);if(d>=CUT.plat+CUT.rampe)return 0;const u=Math.max(0,(d-CUT.plat)/CUT.rampe);return -CUT.prof*(1-u*u*(3-2*u));}
function lisserVoie(P){
  const n=P.length;if(n<12)return;
  const TOL=.3,w=new Float64Array(n).fill(2e-6),x0=P.map(p=>p.x),z0=P.map(p=>p.z);
  for(const i of[0,1,2,n-3,n-2,n-1])w[i]=1e3;
  /* points fixes aux quatre raccords avec les branches : les morceaux se rejoignent exactement */
  if(MONDE.res.i){const[a1,a2,r1,r2]=MONDE.res.i,m=lireCm(MONDE.main),r=lireCm(MONDE.ret),J=[m[a1],m[a2],r[r1],r[r2]];
   for(const k of["hA","tA","hR","tR"]){const l=lireCm(MONDE.res[k]);J.push(l[0],l[l.length-1]);}
   for(const q of J)for(let i=0;i<n;i++)if(Math.hypot(x0[i]-q[0],z0[i]-q[1])<1.5)w[i]=1e3;}
  const C=[-1,3,-3,1],A=[0,1,2,3].map(()=>new Float64Array(n));
  for(let i=0;i<n-3;i++)for(let a=0;a<4;a++)for(let b=a;b<4;b++)A[b-a][i+a]+=C[a]*C[b];
  for(let tour=0;tour<12;tour++){
    const D=new Float64Array(n),L1=new Float64Array(n),L2=new Float64Array(n),L3=new Float64Array(n);
    for(let i=0;i<n;i++){
      const l3=i>2?A[3][i-3]/D[i-3]:0;
      const l2=i>1?(A[2][i-2]-(i>2?l3*L1[i-2]*D[i-3]:0))/D[i-2]:0;
      const l1=i>0?(A[1][i-1]-(i>1?l2*L1[i-1]*D[i-2]:0)-(i>2?l3*L2[i-1]*D[i-3]:0))/D[i-1]:0;
      L1[i]=l1;L2[i]=l2;L3[i]=l3;
      D[i]=A[0][i]+w[i]-(i>0?l1*l1*D[i-1]:0)-(i>1?l2*l2*D[i-2]:0)-(i>2?l3*l3*D[i-3]:0);}
    const res=v0=>{const y=new Float64Array(n);
      for(let i=0;i<n;i++)y[i]=w[i]*v0[i]-(i>0?L1[i]*y[i-1]:0)-(i>1?L2[i]*y[i-2]:0)-(i>2?L3[i]*y[i-3]:0);
      for(let i=n-1;i>=0;i--)y[i]=y[i]/D[i]-(i<n-1?L1[i+1]*y[i+1]:0)-(i<n-2?L2[i+2]*y[i+2]:0)-(i<n-3?L3[i+3]*y[i+3]:0);
      return y;};
    const x=res(x0),z=res(z0);let trop=0;
    for(let i=0;i<n;i++){P[i].x=x[i];P[i].z=z[i];if(Math.hypot(x[i]-x0[i],z[i]-z0[i])>TOL){w[i]*=4;trop++;}}
    if(!trop)break;}
}
export function chemin(pts,lisse){
  const P=[V(pts[0][0],0,pts[0][1])];let parcouru=0,n=1;
  for(let i=1;i<pts.length;i++){
    const [ax,az]=pts[i-1],[bx,bz]=pts[i],l=Math.hypot(bx-ax,bz-az);
    while(l>0&&n*PAS<=parcouru+l){const f=(n*PAS-parcouru)/l;P.push(V(ax+(bx-ax)*f,0,az+(bz-az)*f));n++;}
    parcouru+=l;
  }
  if(!lisse)lisserVoie(P);
  const N=P.length-1;
  function pt(s,off=0,y=0){
    const i=Math.max(0,Math.min(N-1,Math.floor(s/PAS))),f=Math.max(0,Math.min(1,s/PAS-i));
    const a=P[i],b=P[i+1],p=V(a.x+(b.x-a.x)*f,y,a.z+(b.z-a.z)*f);
    if(off){const tx=b.x-a.x,tz=b.z-a.z,l=Math.hypot(tx,tz)||1;p.x+=-tz/l*off;p.z+=tx/l*off;}
    p.y+=relief(p.x,p.z);
    return p;
  }
  /* index spatial pour retrouver l'abscisse la plus proche */
  const C=25;
  /* cases indexées par un nombre, parcourues en anneaux qui s'arrêtent dès que rien de plus près n'est possible */
  const h=new Map();let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;
  P.forEach((p,i)=>{const k=Math.floor(p.x/C)*65536+Math.floor(p.z/C);(h.get(k)||h.set(k,[]).get(k)).push(i);x0=Math.min(x0,p.x);x1=Math.max(x1,p.x);z0=Math.min(z0,p.z);z1=Math.max(z1,p.z);});
  const autour=new Set();for(const k of h.keys())for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)autour.add(k+i*65536+j);
  function proche(x,z,R=60){
    if(x<x0-R||x>x1+R||z<z0-R||z>z1+R)return null;
    const m=Math.ceil(R/C),ci=Math.floor(x/C),cj=Math.floor(z/C);if(m<2&&!autour.has(ci*65536+cj))return null;let b=-1,d=R*R;
    const voir=(i,j)=>{const l=h.get((ci+i)*65536+(cj+j));if(l)for(let n=0;n<l.length;n++){const k=l[n],dx=P[k].x-x,dz=P[k].z-z,e=dx*dx+dz*dz;if(e<d||e===d&&k<b){d=e;b=k}}};
    for(let r=0;r<=m;r++){
      if(!r)voir(0,0);else{for(let i=-r;i<=r;i++){voir(i,-r);voir(i,r);}for(let j=1-r;j<r;j++){voir(-r,j);voir(r,j);}}
      if(b>=0&&d<(r*C)*(r*C))break;}
    return b<0?null:{s:b*PAS,d:Math.sqrt(d)};
  }
  return{P,L:N*PAS,pt,proche};
}
const GARE=LIEUX.arriereGare;gameState.REPERE_GARE=GARE.repere;
gameState.aller=chemin(lireCm(MONDE.main).concat(GARE.aller));gameState.retour=chemin(GARE.retour.concat(lireCm(MONDE.ret)));
/* les quatre voies des branches, et le réseau entier pour dégager le décor */
export const RES=MONDE.res,BR=Object.fromEntries(["hA","tA","hR","tR"].filter(k=>RES[k]).map(k=>[k,chemin(lireCm(RES[k]))]));   // vide pour une ligne sans branche
const VOIES={aller:gameState.aller,retour:gameState.retour,...BR};
/* tronçons partagés entre le tram et les voitures */
export const PARTAGES=LIEUX.partages.map(p=>({...p,voie:VOIES[p.voie],autre:VOIES[p.autre]}));
export const dansPartage=(x,z)=>PARTAGES.some(p=>{const v=p.voie.proche(x,z,14);return!!v&&p.zones.some(([,,,,a,b])=>v.s>a&&v.s<b);});
export const RESEAU=Object.values(VOIES);
export const procheReseau=(x,z,d)=>{for(const c of RESEAU){const r=c.proche(x,z,d);if(r)return r;}return null;};
gameState.LONG=gameState.aller.L;
export function point(s,dec=VOIE,y=0){return gameState.aller.pt(s,dec-VOIE,y);}
/* tranchée élargie : repère le long des voies (a) et en travers (l) */
export const TR=MONDE.tr,[TRX,TRZ]=TR?TR.t:[0,0];
export const trAL=(x,z)=>[(x-CUT.x)*TRX+(z-CUT.z)*TRZ,-(x-CUT.x)*TRZ+(z-CUT.z)*TRX];
export const trMil=a=>{const M=TR.m;if(a<=M[0][0])return M[0][1];for(let i=1;i<M.length;i++)if(a<=M[i][0]){const[u,v]=M[i-1],[p,q]=M[i];return v+(q-v)*(a-u)/(p-u);}return M[M.length-1][1];};
export const trXZ=(a,l)=>[CUT.x+a*TRX-l*TRZ,CUT.z+a*TRZ+l*TRX];
export function dansTranchee(x,z,marge=0){if(!TR)return false;const[a,l]=trAL(x,z);return Math.abs(a)<TR.fin+marge&&Math.abs(l-trMil(a))<TR.W+marge;}
export const tang=s=>point(s+1.5).sub(point(s-1.5)).normalize();
export const cap=f=>Math.atan2(-f.x,-f.z);
/* courbes d'une voie : rayon du cercle passant par trois points espacés de 8 m, et vitesse permise [rayon (m), km/h]
   a, b : début et fin ; r : plus petit rayon ; c : côté extérieur (1 à droite) */
export const SEUILS=[[20,10],[25,15],[50,25],[100,40]];
export const vitesseCourbe=r=>(SEUILS.find(q=>r<q[0])||[0,99])[1];
export function courbes(ch){
  if(ch.courbes)return ch.courbes;const l=ch.courbes=[],P=ch.P,H=8;
  for(let i=H;i<P.length-H;i++){
    const a=P[i-H],b=P[i],d=P[i+H],k=(b.x-a.x)*(d.z-b.z)-(b.z-a.z)*(d.x-b.x),r=Math.hypot(b.x-a.x,b.z-a.z)*Math.hypot(d.x-b.x,d.z-b.z)*Math.hypot(d.x-a.x,d.z-a.z)/(2*Math.abs(k)||1e-9),c=k>0?-1:1,z=l[l.length-1],s=i*PAS;
    if(r>=100)continue;
    if(z&&z.c===c&&s-z.b<15){z.b=s;z.r=Math.min(z.r,r);}else l.push({a:s,b:s,r,c});}
  for(const z of l)z.vmax=vitesseCourbe(z.r);
  return l;
}
/* la courbe la plus lente sous une rame dont l'avant est en s (jusqu'au passage de sa queue), avec « avance » mètres d'anticipation */
export const courbeEn=(ch,s,avance=0)=>courbes(ch).reduce((m,z)=>s>z.a-avance&&s<z.b+LRAME&&(!m||z.vmax<m.vmax)?z:m,null);
gameState.sStop=MONDE.st.map(a=>a[0]);gameState.cote=MONDE.st.map(a=>a[1]);
export const marque=k=>gameState.sStop[k]+DEMI;                 // position d'arrêt de l'avant
export const arret=n=>{const k=LIGNE.stops.findIndex(s=>s.n.startsWith(n));return k<0?0:k;};
/* stations de la ligne 1 au décor particulier ; -1 sur les autres lignes, même pour un nom commun (Commerce) */
const lieu=n=>L1?arret(n):-1;
export const iC=lieu("Commerce"),iG=lieu("Gare Maritime"),iH=lieu("Haluchère"),iN=lieu("Gare Nord"),iCN=lieu("Chantiers");
export const sCentre0=gameState.sStop[arret("Manufacture")];
/* abscisse du sens retour en face d'une abscisse de l'aller */
export function versRetour(s){const p=point(Math.max(0,Math.min(gameState.LONG,s))),r=gameState.retour.proche(p.x,p.z,200);return Math.max(LRAME+5,r?r.s:gameState.retour.L-s);}
/* écart latéral de la voie retour par rapport à la nôtre (négatif = à gauche) */
export function ecartRetour(s){const p=point(s),r=gameState.retour.proche(p.x,p.z,30);if(!r)return null;const q=gameState.retour.pt(r.s),t=tang(s);return (q.x-p.x)*-t.z+(q.z-p.z)*t.x;}
