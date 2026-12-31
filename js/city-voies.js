/* voies, rails et passages à niveau */
import {gameState} from "./state.js";
import {L1} from "./lignes.js";
import {souffle} from "./outils.js";
import {MONDE,LIEUX,ROUTE} from "./donnees.js";
import {lire,lireCm,ASPHALTE,couvert,VOIE,CUT,dansTalus,talus,dansPartage,relief,RESEAU,procheReseau,point,arret,iG,iH,sCentre0,ecartRetour} from "./city-trace.js";
import {quad,poutre,poteau,bande,trait,tri,triangles,uvPaves,PAVE_VOIE} from "./textures.js";

/* ---------- voies ---------- */
const FERG=new Map();
for(const code of MONDE.rails.concat(MONDE.fer)){const v=lireCm(code);for(let i=1;i<v.length;i++){const a=v[i-1],b=v[i];
  for(let x=Math.floor((Math.min(a[0],b[0])-6)/30);x<=Math.floor((Math.max(a[0],b[0])+6)/30);x++)for(let z=Math.floor((Math.min(a[1],b[1])-6)/30);z<=Math.floor((Math.max(a[1],b[1])+6)/30);z++){const k=x+","+z;(FERG.get(k)||FERG.set(k,[]).get(k)).push([a,b]);}}}
export function surFerG(x,z,d){return(FERG.get(Math.floor(x/30)+","+Math.floor(z/30))||[]).some(([a,b])=>{const dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1)));return Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t)<d;});}
const solVoie=s=>{
  if(s>gameState.sStop[arret("Duchesse")]+40&&s<gameState.sStop[arret("Bouffay")]-62)return 0x587a38;   // pelouse devant le château
  if(s>gameState.sStop[iG]+60)return 0x85675a;                                               // ballast brun-rouge vers Jamet
  if(s>gameState.sStop[arret("Médiathèque")]+25&&s<gameState.sStop[iG]+60)return PAVE_VOIE;   // quai de la Fosse
  if(s>sCentre0-60)return PAVE_VOIE;
  if(Math.abs(s-gameState.sStop[iH])<450)return 0x587a38;
  return 0x78726a;
};
const pavee=(x,z)=>{if(LIEUX.sols2D)return false;const r=gameState.aller.proche(x,z,60);return!!r&&solVoie(r.s)===PAVE_VOIE;};   // là, les pavés continuent aux croisements : ni goudron ni dalle par-dessus
for(const ch of[gameState.aller,gameState.retour]){
  const zone=ch===gameState.aller?s=>solVoie(s):s=>{const q=ch.pt(s);const r=gameState.aller.proche(q.x,q.z,60);return solVoie(r?r.s:gameState.LONG-s);};
  if(!LIEUX.sols2D)bande(ch,-1.5,1.5,0,zone,"lit",0,ch.L,2);   // sinon le sol des voies est dans sols2D (city-sol.js)
  for(const r of[-.72,.72])bande(ch,r-.05,r+.05,.04,0x3a3c3e,"rail");
  bande(ch,-.035,.035,5.55,0x55585c,"plat",0,ch.L,12);
  let c0=null,c1=null; // fond de la tranchée
  for(let s=0;s<ch.L;s+=2){const q=ch.pt(s);if(q.y<-.1){if(c0===null)c0=s;c1=s;}}
  if(c0!==null)bande(ch,-3.3,3.3,-.06,0x77675c,"lit",c0,c1,4);
}
for(const[c,w,pont,l]of MONDE.rues){
  if(c!==0||pont)continue;
  const pts=lire(l),ech=[];
  for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.ceil(L);
    for(let k=i>1?1:0;k<=n&&n;k++){const x=a[0]+(b[0]-a[0])*k/n,z=a[1]+(b[1]-a[1])*k/n;let d=99;
      for(const ch of RESEAU){const r=ch.proche(x,z,8);if(r){const q=ch.pt(r.s);if(Math.abs(q.y)<.2)d=Math.min(d,Math.hypot(q.x-x,q.z-z));}}
      ech.push({x,z,d});}}
  for(let i=0;i<ech.length;){if(ech[i].d>1.5+w/2){i++;continue;}
    let j=i,mini=99;while(j<ech.length&&ech[j].d<=1.5+w/2){mini=Math.min(mini,ech[j].d);j++;}
    if(mini<1.2&&j-i<60){
      const bord=k=>{const a=ech[Math.max(0,k-1)],b=ech[Math.min(ech.length-1,k+1)],L=Math.hypot(b.x-a.x,b.z-a.z)||1,nx=-(b.z-a.z)/L*w/2,nz=(b.x-a.x)/L*w/2,p=ech[k];return[[p.x+nx,.012,p.z+nz],[p.x-nx,.012,p.z-nz]];};
      for(let k=Math.max(1,i);k<Math.min(ech.length,j+1);k++){if(ASPHALTE(ech[k].x,ech[k].z,.1)||pavee(ech[k].x,ech[k].z))continue;const u=bord(k-1),v=bord(k);quad("passage",u[0],u[1],v[1],v[0],0x4e5155);}
    }
    i=j;}
}
/* le goudron relevé, reposé sur le sol des voies et coupé au contour exact de la route : la forme est convexe, ses points sont [x,z] */
const GOUDRON=new Map();
if(!LIEUX.sols2D)for(const an of ROUTE.sol)for(const t of triangles(an.map(lire))){const x=t.map(p=>p.x),z=t.map(p=>p.y),p=t.map(p=>[p.x,p.y]);
  for(let i=Math.floor(Math.min(...x)/20);i<=Math.max(...x)/20;i++)for(let j=Math.floor(Math.min(...z)/20);j<=Math.max(...z)/20;j++){const k=i+","+j;(GOUDRON.get(k)||GOUDRON.set(k,[]).get(k)).push(p);}}
function goudronner(forme,y,col){
  const x=forme.map(p=>p[0]),z=forme.map(p=>p[1]),mx=x.reduce((a,b)=>a+b)/x.length,mz=z.reduce((a,b)=>a+b)/z.length,vus=new Set();
  for(let i=Math.floor(Math.min(...x)/20);i<=Math.max(...x)/20;i++)for(let j=Math.floor(Math.min(...z)/20);j<=Math.max(...z)/20;j++)for(const t of GOUDRON.get(i+","+j)||[])vus.add(t);
  for(let r of vus){
    for(let k=0;k<forme.length&&r.length>2;k++){const a=forme[k],b=forme[(k+1)%forme.length],c=(u,v)=>(b[0]-a[0])*(v-a[1])-(b[1]-a[1])*(u-a[0]),sens=Math.sign(c(mx,mz)),n=[];
      for(let i=0;i<r.length;i++){const u=r[i],v=r[(i+1)%r.length],cu=c(...u)*sens,cv=c(...v)*sens;if(cu>=0)n.push(u);if(cu*cv<0){const f=cu/(cu-cv);n.push([u[0]+(v[0]-u[0])*f,u[1]+(v[1]-u[1])*f]);}}
      r=n;}
    for(let i=2;i<r.length;i++)tri("passage",[r[0][0],y,r[0][1]],[r[i-1][0],y,r[i-1][1]],[r[i][0],y,r[i][1]],col);}
}
const ENTRE=4.6;
if(!LIEUX.sols2D)for(let s=0;s<gameState.LONG-3;s+=3){const e=ecartRetour(s),f=ecartRetour(s+3);if(e===null||f===null||Math.abs(e)<3.05||Math.abs(e)>ENTRE||Math.abs(f)<3.05||Math.abs(f)>ENTRE||e*f<0)continue;
  const p=(u,d)=>{const q=point(u,VOIE+d,-.003);return[q.x,q.y,q.z];},c=solVoie(s+1.5),g=Math.sign(e);
  if(ecartRetour(s+1.5)===null)continue;
  if(c!==PAVE_VOIE&&Math.abs(p(s,0)[1])<.1)goudronner([p(s,g*1.45),p(s,e-g*1.45),p(s+3,f-g*1.45),p(s+3,g*1.45)].map(q=>[q[0],q[2]]),.012,0x4e5155);
  quad("lit",p(s,g*1.45),p(s,e-g*1.45),p(s+3,f-g*1.45),p(s+3,g*1.45),c,uvPaves(c,g*1.45,e-g*1.45,g*1.45,f-g*1.45,s,s+3));}
export const REELS=!L1?MONDE.reels||[]:[[-3702,2610,1],[-3655,2588,0],[-3900,2497,0],[-4019,2427,0],[-1315,2298,0],[-1292,2288,0],[-4305,2255,0],[-4318,2226,0],[-1055,2164,0],[-981,2130,1],[-2423,2126,0],[-2445,2114,0],[-901,2092,1],[-3100,2036,0],[-3171,2044,1],[-4126,1883,0],[-4113,1858,0],[-3969,1558,0],[-3977,1524,0],[616,1277,1],[-4320,1204,0],[-4345,1189,0],[904,1128,0],[-4497,1126,0],[-4525,1118,0],[1255,1042,0],[-5019,968,0],[-5047,960,0],[1601,946,0],[-5198,918,0],[-5227,910,0],[1910,868,0],[-5450,848,0],[-5477,840,0],[-5727,758,0],[-5757,750,0],[-5917,714,0],[-5944,708,0],[-6176,667,0],[-6203,664,0],[2624,429,0],[2758,94,0],[2928,-442,0],[2633,-3288,0],[2485,-3401,0],[2237,-3405,0],[-4295,2168,0],[-4248,2089,0],[2527,-2249,0],[2266,-2527,0],[2523,-3054,0],[1735,905,1],[345,1432,0],[1905,-2774,1],[-7,1555,0],[-3475,2384,0],[2423,-2858,0],[2405,-2824,0],[-169,1649,1],[-3617,2539,0],[738,-3402,1]];
/* là où le plan du jeu n'a pas la rue, on pose la traversée goudronnée en travers des voies */
export function traversee(x,z){const pts=[];let t=null,dm=99;
  for(const ch of RESEAU){const v=ch.proche(x,z,14);if(!v)continue;const q=ch.pt(v.s),d=Math.hypot(q.x-x,q.z-z);if(d>14)continue;pts.push([q.x,q.z]);
    if(d<dm){dm=d;const a=ch.pt(v.s-2),b=ch.pt(v.s+2),l=Math.hypot(b.x-a.x,b.z-a.z)||1;t=[(b.x-a.x)/l,(b.z-a.z)/l];}}
  if(!t)return null;
  let ux=-t[1],uz=t[0],w=6,pres0=9;
  for(const[c,lw,pont,l]of MONDE.rues){if(c!==0||pont)continue;const p=lire(l);for(let i=1;i<p.length;i++){const a=p[i-1],b=p[i],dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz);if(!L||Math.abs(x-a[0])>L+20||Math.abs(z-a[1])>L+20)continue;
    const k=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(L*L))),d=Math.hypot(x-a[0]-dx*k,z-a[1]-dz*k);
    if(d<pres0&&Math.abs(dx*t[1]-dz*t[0])/L>.57){pres0=d;ux=dx/L;uz=dz/L;w=lw;}}}
  /* centre des voies et demi-largeur à franchir */
  const n=pts.map(p=>(p[0]-x)*-t[1]+(p[1]-z)*t[0]),mil=(Math.min(...n)+Math.max(...n))/2,cx=x-t[1]*mil,cz=z+t[0]*mil,
    demi=(Math.max(...n)-Math.min(...n))/2/Math.max(.57,Math.abs(ux*-t[1]+uz*t[0]))+1.8;
  return{pts,ux,uz,w:Math.max(4,w),cx,cz,demi};}
export const voies=MONDE.rails.map(lireCm);
export const surLigne=procheReseau;
for(const v of voies){const poser_=(lot)=>{let L=0;for(let i=1;i<lot.length;i++)L+=Math.hypot(lot[i][0]-lot[i-1][0],lot[i][1]-lot[i-1][1]);
    const relie=p=>voies.some(w=>w!==v&&w.some(q=>Math.hypot(q[0]-p[0],q[1]-p[1])<1.5));
    if(L<18||L<40&&!relie(lot[0])&&!relie(lot[lot.length-1]))return;
    for(let i=1;i<lot.length;i++){const a=lot[i-1],b=lot[i];if(!LIEUX.sols2D){const pv=pavee((a[0]+b[0])/2,(a[1]+b[1])/2);trait([a,b],2.4,-.005,pv?PAVE_VOIE:0x8d867a,"lit");}for(const r of[-.72,.72])trait([a,b],.1,.035,0x4a4c4e,"rail",r);}};
  let lot=[];for(let i=1;i<v.length;i++){const a=v[i-1],b=v[i];if(surLigne((a[0]+b[0])/2,(a[1]+b[1])/2,1.2)||a[0]>1300&&a[0]<2700&&a[1]>500&&a[1]<1300&&ASPHALTE((a[0]+b[0])/2,(a[1]+b[1])/2,.5)){if(lot.length>1)poser_(lot);lot=[];continue;}if(!lot.length)lot.push(a);lot.push(b);}
  if(lot.length>1)poser_(lot);
}
/* voies ferrées voisines */
for(const code of MONDE.fer){
  const v=lireCm(code);
  for(let i=1;i<v.length;i++){
    const a=v[i-1],b=v[i],mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2;
    if(surLigne(mx,mz,2.6))continue;
    const n=dansTalus(mx,mz,30)?Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/4):1;
    for(let k=0;k<n;k++){const u=[a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n],v=[a[0]+(b[0]-a[0])*(k+1)/n,a[1]+(b[1]-a[1])*(k+1)/n],dy=talus((u[0]+v[0])/2,(u[1]+v[1])/2);
      if(n===1){trait([u,v],3,dy-.008,0x7b6d60,"lit");for(const r of[-.72,.72])trait([u,v],.09,dy+.03,0x6b4a39,"rail",r);
        const dx=v[0]-u[0],dz=v[1]-u[1],l=Math.hypot(dx,dz);if(!LIEUX.sols2D&&Math.abs(dy)<.1&&l&&!(relief((u[0]+v[0])/2,(u[1]+v[1])/2)<-.05)){const x=-dz/l*1.55,z=dx/l*1.55;goudronner([[u[0]+x,u[1]+z],[v[0]+x,v[1]+z],[v[0]-x,v[1]-z],[u[0]-x,u[1]-z]],.012,0x4e5155);}}   // la rue traverse la voie ferrée
      else{const dx=v[0]-u[0],dz=v[1]-u[1],l=Math.hypot(dx,dz)||1,nx=-dz/l,nz=dx/l,ya=talus(u[0],u[1]),yb=talus(v[0],v[1]);
        const ruban=(o,la,h,col,m)=>quad(m,[u[0]+nx*(o-la/2),ya+h,u[1]+nz*(o-la/2)],[u[0]+nx*(o+la/2),ya+h,u[1]+nz*(o+la/2)],[v[0]+nx*(o+la/2),yb+h,v[1]+nz*(o+la/2)],[v[0]+nx*(o-la/2),yb+h,v[1]+nz*(o-la/2)],col);
        ruban(0,3,-.008,0x7b6d60,"lit");for(const r of[-.72,.72])ruban(r,.09,.03,0x6b4a39,"rail");}}
  }
}
{/* au croisement d'une rue : u et v, bouts du tronçon ; a et b, le même tronçon décalé en travers */
  const encastre=(u,v,y,dec)=>{const dx=v[0]-u[0],dz=v[1]-u[1],l=Math.hypot(dx,dz);if(l<.05)return;
  const plein=ASPHALTE((u[0]+v[0])/2,(u[1]+v[1])/2,.2);if(!plein&&(LIEUX.sols2D||pavee(u[0],u[1])||dansPartage(u[0],u[1])))return;   // sinon la rue mord sur un bout du tronçon
  const rails=(w,h,c)=>{for(const r of[-.72,.72])trait([u,v],w,y+h,c,h>.04?"rail":"passage",r);};
  if(LIEUX.sols2D){rails(.17,.004,0x3b3e41);rails(.085,.048,0xc3c9cd);return;}
  if(pavee(u[0],u[1])){rails(.085,.048,0xc3c9cd);return;}
  if(dansPartage(u[0],u[1])){trait([u,v],3.5,y+.012,0x4e5155,"passage");rails(.17,.018,0x3b3e41);rails(.075,.048,0xa9afb3);return;}   // bitume jusqu'aux rails
  dec=dec||((p,o)=>[p[0]-dz/l*o,p[1]+dx/l*o]);
  const forme=(a,b)=>[dec(u,a),dec(u,b),dec(v,b),dec(v,a)];
  goudronner(forme(-1.55,1.55),y+.012,0x4e5155);for(const r of[-.72,.72])goudronner(forme(r-.085,r+.085),y+.018,0x3b3e41);if(plein)rails(.075,.048,0xa9afb3);};
  for(const ch of RESEAU)for(let s=0;s<ch.L-1;s+=1.5){const f=Math.min(ch.L,s+1.5),p=ch.pt(s),q=ch.pt(f);
    if(p.y<-.1||Math.abs(p.y)>.1||![.2,.5,.8].some(k=>ASPHALTE(p.x+(q.x-p.x)*k,p.z+(q.z-p.z)*k,1.6)))continue;
    const u=[p.x,p.z],v=[q.x,q.z];encastre(u,v,p.y,(w,o)=>{const r=ch.pt(w===u?s:f,o);return[r.x,r.z];});}
  for(const v of MONDE.rails.map(lireCm))for(let i=1;i<v.length;i++){const a=v[i-1],b=v[i],L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.ceil(L/1.5)||1;
    for(let k=0;k<n;k++){const u=[a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n],w=[a[0]+(b[0]-a[0])*(k+1)/n,a[1]+(b[1]-a[1])*(k+1)/n],mx=(u[0]+w[0])/2,mz=(u[1]+w[1])/2;
      if(!surLigne(mx,mz,1.2)&&!(mx>1300&&mx<2700&&mz>500&&mz<1300)&&ASPHALTE(mx,mz,1.6))encastre(u,w,0);}}
}
const chaussees0=[];for(const r of MONDE.rues){if(r[0]!==0||r[2])continue;const p=lire(r[3]);for(let i=1;i<p.length;i++)chaussees0.push([p[i-1],p[i],r[1]/2]);}
export function enRoute(x,z,m=.2){if(ASPHALTE(x,z,m))return true;return voisins(x,z).some(([a,b,w])=>{if(x<Math.min(a[0],b[0])-20||x>Math.max(a[0],b[0])+20||z<Math.min(a[1],b[1])-20||z>Math.max(a[1],b[1])+20)return false;const dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1)));return Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t)<w+m;});}
/* écarte un mât qui tomberait sur la chaussée : de l'autre côté de la voie, ou plus loin */
export function distVoie(x,z){let d=99;for(const c of RESEAU){const v=c.proche(x,z,6);if(!v)continue;const q=c.pt(v.s);d=Math.min(d,Math.hypot(q.x-x,q.z-z));}return d;}
export function mat_hors_route(ch,s,off,dec){const p=ch.pt(s,dec+off);if(!enRoute(p.x,p.z)&&distVoie(p.x,p.z)>=1.35)return p;
  for(const k of[-1,1.5,-1.5,2.2,-2.2,3,-3]){const q=ch.pt(s,dec+off*k);if(enRoute(q.x,q.z))continue;
    if(RESEAU.some(c=>{const v=c.proche(q.x,q.z,4);if(!v)return false;const r=c.pt(v.s);return Math.hypot(r.x-q.x,r.z-q.z)<1.7;}))continue;return q;}
  return null;}
/* tronçons de chaussée voisins d'un point (cases de 40 m, marge de 20 m) */
const GRILLES=[],VIDE=[];
export function voisins(x,z,ponts){let g=GRILLES[+!!ponts];
  if(!g){g=GRILLES[+!!ponts]=new Map();for(const r of MONDE.rues){if(r[0]!==0||(!ponts&&r[2]))continue;const p=lire(r[3]);
    for(let i=1;i<p.length;i++){const a=p[i-1],b=p[i],t=[a,b,r[1]/2];if(couvert((a[0]+b[0])/2,(a[1]+b[1])/2))continue;
      for(let u=Math.floor((Math.min(a[0],b[0])-20)/40);u<=Math.floor((Math.max(a[0],b[0])+20)/40);u++)
        for(let v=Math.floor((Math.min(a[1],b[1])-20)/40);v<=Math.floor((Math.max(a[1],b[1])+20)/40);v++){const k=u*65536+v;(g.get(k)||g.set(k,[]).get(k)).push(t);}}}}
  return g.get(Math.floor(x/40)*65536+Math.floor(z/40))||VIDE;}
await souffle(22,'Caténaires…');
/* mât anthracite : un bras au-dessus des deux fils, tenu par deux haubans partis du sommet (photos de 2024 et 2026) */
function matHaubane(p,a,b,entre){
  const F=0x24292b,y=p.y,poids=q=>Math.hypot(q.x-p.x,q.z-p.z),loin=poids(a)>poids(b)?a:b,pres_=loin===a?b:a,bras=(q,plus)=>{const l=poids(q)||1;return[q.x+(q.x-p.x)/l*plus,y+6.05,q.z+(q.z-p.z)/l*plus];};
  poutre([p.x,y,p.z],[p.x,y+7.7,p.z],.2,F);
  const u=bras(loin,.55),dv=(pres_.x-p.x)*(loin.x-p.x)+(pres_.z-p.z)*(loin.z-p.z),v=entre&&dv<0?bras(pres_,.55):null;
  for(const w of v?[u,v]:[u]){poutre([p.x,y+6.05,p.z],w,.08,F);poutre([p.x,y+7.6,p.z],w,.03,F);}
  for(const q of entre?[a,b]:[a])poutre([q.x,y+6.05,q.z],[q.x,y+5.58,q.z],.05,F);
}
/* poteaux de caténaire */
const dansZone=(l,s)=>(l||[]).find(z=>s>z[0]&&s<z[1]);
for(let s=15;s<gameState.LONG;s+=33){
  if(dansZone(LIEUX.sansMat,s))continue;
  const cote=dansZone(LIEUX.matsDeCote,s);
  const e=ecartRetour(s),entre=e!==null&&Math.abs(e)>2.9&&Math.abs(e)<9,off=cote?cote[2]:entre?e/2:(e!==null&&e<0&&e>=-2.9?e-1.8:-2.4);
  const p=mat_hors_route(gameState.aller,s,off,0),a=point(s,VOIE),b=point(s,VOIE+(entre?e:0));if(!p)continue;
  if(CUT&&Math.hypot(p.x-CUT.x,p.z-CUT.z)<CUT.plat)continue;   // sous le pont, pas de poteau
  poteau(p,()=>{
    if(!L1)return matHaubane(p,a,b,entre);
    poutre([p.x,p.y,p.z],[p.x,p.y+6.6,p.z],.18,0x343b3d);
    poutre([a.x,a.y+5.9,a.z],[entre?b.x:p.x,(entre?b.y:p.y)+5.9,entre?b.z:p.z],.07,0x343b3d);});
}

await souffle(26,'Bâtiments…');
