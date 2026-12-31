/* ligne 2 : les autres trams du tronc commun (lignes 1 et 3), les croisées « premier arrivé, premier servi » et les quais de deux rames */
import {gameState} from "./state.js";
import {souffle,V} from "./outils.js";
import {MONDE,LIEUX} from "./donnees.js";
import {lireCm,chemin,point,marque,versRetour,courbeEn,DEMI,LRAME} from "./city-trace.js";
import {TABLES} from "./city-stations.js";
import {FLOTTE,placer} from "./tram.js";
import {E,dire} from "./tram-conduite.js";
import {animerPortes,Q} from "./tram-service.js";
import {dehors} from "./traffic.js";

const D=LIEUX.circulation,RECUL=LRAME+2,VITE=11,LENTE=15/3.6,DUREE=14;   // RECUL : la deuxième rame s'arrête 2 m derrière la première
const A=TABLES[1].aller,R=TABLES[1].retour;
const rails=l=>l.flatMap(i=>lireCm(MONDE.rails[i])),xz=(ch,a,b)=>ch.P.slice(a,b).map(p=>[p.x,p.z]);
/* une voie de la ligne 3 : sa branche, le tronc commun, son autre branche */
function voie3(ch,[avant,apres]){const a=rails(avant),b=rails(apres),d=a[a.length-1],f=b[0];return chemin([...a,...xz(ch,ch.proche(...d,20).s+1,ch.proche(...f,20).s),...b],true);}
const L3N=voie3(A,D.L3N),L3S=voie3(R,D.L3S),L1O=chemin(rails(D.L1O),true),L1E=chemin(rails(D.L1E),true);
/* arrêts : m, repère de l'avant ; double : quai de deux rames */
const double=st=>st[5]-st[4]>80,DOUBLES=new Set(TABLES[1].st.map((st,k)=>double(st)&&TABLES[1].stops[k].n).filter(Boolean));   // Commerce et Hôtel Dieu
function arrets3(ch,T){return T.st.map((st,k)=>{const p=T.aller.pt(st[0]+DEMI),v=ch.proche(p.x,p.z,1.5);return v&&{m:v.s,cd:st[1],double:double(st)};}).filter(Boolean);}
const arret1=(ch,q)=>[{m:ch.proche(...q,8).s,cd:1,double:true}];
const ARRETS=new Map([[L3N,arrets3(L3N,TABLES[1])],[L3S,arrets3(L3S,TABLES[2])],[L1O,arret1(L1O,D.quaiO)],[L1E,arret1(L1E,D.quaiE)]]);

/* ---------- croisées : pour chaque voie, le signal (sg) et la partie en conflit (a, b) ---------- */
const CROISEES=[{c:D.commerce,paires:[[A,L1O],[A,L1E],[R,L1O],[R,L1E],[L3N,L1O],[L3N,L1E],[L3S,L1O],[L3S,L1E]]},{c:D.feltre,paires:[[R,L3N],[R,L3S]]}];
for(const x of CROISEES){
  x.sur=new Map();x.pris=new Map();x.attente=new Map();
  for(const ch of new Set(x.paires.flat())){
    const contre=x.paires.filter(p=>p.includes(ch)).map(p=>p[p[0]===ch?1:0]),o=ch.proche(...x.c,60);let a=null,b=null;
    for(let s=Math.max(0,o.s-45);s<=o.s+45;s++){const p=ch.pt(s);
      if(contre.some(k=>{const v=k.proche(p.x,p.z,4);return v&&v.d<3.1&&(v.d>.6||x.c===D.commerce);})){if(a===null)a=s;b=s;}}   // au-delà de l'aiguille les deux voies n'en font qu'une : on se suit
    if(a===null)continue;
    let sg=a-8;const q=(ARRETS.get(ch)||TABLES[ch===A?1:2].sStop.map(s=>({m:s+DEMI}))).find(q=>q.m<a-1&&sg-q.m<LRAME);
    if(q)sg=q.m+2;                                                   // signal en bout de quai : on attend à quai, portes fermées
    x.sur.set(ch,{x,sg,a,b});}
  x.heurte=(u,v)=>x.paires.some(p=>p.includes(u)&&p.includes(v));
}
let temps=0;
/* premier arrivé, premier servi ; à égalité, le plus proche ; deux voies sans conflit passent ensemble */
export function reserver(x,rames,t){
  for(const id of x.pris.keys())if(!rames.some(r=>r.id===id))x.pris.delete(id);
  for(const id of x.attente.keys())if(!rames.some(r=>r.id===id))x.attente.delete(id);
  for(const r of rames){const p=x.sur.get(r.ch);if(!p)continue;
    const pris=x.pris.get(r.id);
    if(pris){if(r.s-r.long>p.b||r.s<p.sg-150)x.pris.delete(r.id);
      else if(r.v<.1&&r.s<=p.sg&&x.attente.size){if(t-pris.arret>15)x.pris.delete(r.id);}   // réservée puis laissée libre : au suivant
      else pris.arret=t;
      continue;}
    if(r.s>p.sg+1){if(r.s-r.long<=p.b)x.pris.set(r.id,{ch:r.ch,arret:t});x.attente.delete(r.id);continue;}
    const pret=!r.quai&&!(r.prochain<=p.sg&&r.prochain>r.s-12)&&p.sg-r.s<=Math.max(4,r.v*r.v/2+8);
    if(!pret)x.attente.delete(r.id);else if(!x.attente.has(r.id))x.attente.set(r.id,{t,d:p.sg-r.s,ch:r.ch});}
  const refuses=[];
  for(const[id,w]of[...x.attente].sort((a,b)=>a[1].t-b[1].t||a[1].d-b[1].d)){
    if([...x.pris.values(),...refuses].some(p=>x.heurte(p.ch,w.ch)))refuses.push(w);
    else{x.pris.set(id,{ch:w.ch,arret:t});x.attente.delete(id);}}
}
const fermee=(x,ch,id)=>!x.pris.has(id)&&[...x.pris.values(),...[...x.attente].filter(([i])=>i!==id).map(w=>w[1])].some(p=>x.heurte(p.ch,ch));

/* ---------- les rames ---------- */
const TRAMS=Object.entries(FLOTTE.autres).map(([id,r])=>({id,r,ch:null,actif:false,s:0,v:0,i:0,quai:false,t:0,ouv:0,long:r.long,delai:5+Math.random()*25}));
const[T3F,T3D,T1O,T1E]=["l3f","l3d","l1o","l1e"].map(id=>TRAMS.find(t=>t.id===id));
let rames=[];
function relever(){
  const m=E.servi?1e9:cible();
  rames=[{id:"joueur",ch:gameState.aller,s:E.s,v:E.v,long:gameState.rame.long,quai:E.portes||E.ouv>.02,prochain:m},
    {id:"croise",ch:gameState.retour,s:gameState.sCroise,v:Q.v,long:gameState.croise.long,quai:Q.quai&&(Q.t<DUREE-2||Q.ouv>.02),prochain:gameState.repereContre(Q.i)}];
  for(const t of TRAMS)if(t.actif)rames.push({id:t.id,ch:t.ch,s:t.s,v:t.v,long:t.long,quai:t.quai,prochain:(ARRETS.get(t.ch)[t.i]||{m:1e9}).m});
}
/* ce qui se trouve devant s sur la voie ch : distance, vitesse, rame ; on suit la rame de sa queue à son nez */
function devant(ch,s,id,portee=120){
  let m=null;const o=ch.pt(s);
  for(const r of rames){if(r.id===id)continue;const n=r.ch.pt(r.s);if(Math.hypot(n.x-o.x,n.z-o.z)>portee+r.long)continue;
    for(let k=0;k<=r.long+3;k+=4){const u=r.s-Math.min(k,r.long),q=r.ch.pt(u),v=ch.proche(q.x,q.z,2.4);if(!v||v.s<s-.5||m&&v.s-s>=m.d)continue;
      const a=r.ch.pt(u+1),b=ch.pt(v.s+1),c=ch.pt(v.s),cos=(a.x-q.x)*(b.x-c.x)+(a.z-q.z)*(b.z-c.z);if(cos<-.8)continue;   // elle roule sur l'autre voie, en sens inverse
      m={d:v.s-s,v:cos>.7?r.v:0,r};}}
  return m&&m.d<=portee?m:null;
}
/* une rame occupe-t-elle la tête du quai dont le repère est m ? */
function tete(ch,m,id){
  const p=ch.pt(m);
  return rames.find(r=>{if(r.id===id)return false;const q=r.ch.pt(r.s);if(Math.hypot(q.x-p.x,q.z-p.z)>40)return false;const v=ch.proche(q.x,q.z,2.4);
    return v&&v.s>m-30&&v.s<m+(r.v>3?3:9)&&(()=>{const a=r.ch.pt(r.s-1),b=ch.pt(v.s-1),c=ch.pt(v.s);return(q.x-a.x)*(c.x-b.x)+(q.z-a.z)*(c.z-b.z)>.5;})();})||null;
}
/* vitesse permise aux rames animées : courbes, 15 km/h aux croisées, signal fermé, rame devant */
function vitesse(ch,s,id){
  let v=Math.min(VITE,(courbeEn(ch,s,15)||{vmax:99}).vmax/3.6);
  for(const x of CROISEES){const p=x.sur.get(ch);if(!p||s>p.b+LRAME)continue;
    if(s>p.a-LRAME)v=Math.min(v,LENTE);else v=Math.min(v,Math.sqrt(LENTE*LENTE+1.4*(p.a-LRAME-s)));
    if(s<=p.sg+1&&!x.pris.has(id))v=Math.min(v,Math.sqrt(1.4*Math.max(0,p.sg-.8-s)));}
  const d=devant(ch,s,id);if(d)v=Math.min(v,d.d<3?0:Math.sqrt(d.v*d.v+1.2*Math.max(0,d.d-4)));
  return v;
}
function lancer(t,ch,s){
  Object.assign(t,{ch,s,v:6,quai:false,t:0,ouv:0,actif:true});const l=ARRETS.get(ch);t.i=l.findIndex(a=>a.m>s-.5);if(t.i<0)t.i=l.length;
  if(l[t.i]&&l[t.i].m-s<1){t.quai=true;t.v=0;}
  t.r.groupe.visible=true;relever();
}
function retirer(t){t.actif=false;t.r.groupe.visible=false;t.delai=40+Math.random()*70;}
function avancer(t,dt){
  const l=ARRETS.get(t.ch),a=l[t.i];
  if(t.quai){t.t+=dt;t.v=0;t.ouv+=Math.max(-dt/1.4,Math.min(dt/1.4,(t.t>.6&&t.t<DUREE-2.5?1:0)-t.ouv));animerPortes(t.r,a.cd,t.ouv);
    if(t.t>DUREE&&t.ouv<.01){t.quai=false;t.i++;}return;}
  const m=a?a.m-(a.double&&t.s<a.m-30&&tete(t.ch,a.m,t.id)?RECUL:0):1e9,d=m-t.s,but=Math.min(vitesse(t.ch,t.s,t.id),Math.sqrt(1.4*Math.max(0,d))+.2);
  t.v=Math.max(0,t.v+Math.max(-2.2*dt,Math.min(.9*dt,but-t.v)));t.s+=Math.min(t.v*dt,Math.max(0,d));
  if(a&&Math.abs(d)<.4){t.v=0;t.quai=true;t.t=0;}
  if(t.s>t.ch.L-3)retirer(t);
}

/* ---------- le joueur : quai de deux rames ---------- */
const aDouble=k=>DOUBLES.has(gameState.noms[k]);
/* où s'arrêter à la station en cours : en tête, ou 2 m derrière la rame qui l'occupe */
function cible(){const m=marque(E.k);return!E.servi&&aDouble(E.k)&&E.s<m-30&&tete(gameState.aller,m,"joueur")?m-RECUL:m;}
let dit=-1,heurt=0;
function conseiller(){
  if(E.auto||E.servi||dit===E.k||!aDouble(E.k))return;const m=marque(E.k);
  if(m-E.s<220&&cible()<m){dit=E.k;dire("Quai de deux rames, une rame est en tête : arrêtez-vous 2 m derrière elle et ouvrez, ou attendez qu'elle parte.",7);}
}
function heurter(dt){
  heurt-=dt;const g=E.v>.3&&!E.deraille?devant(gameState.aller,E.s,"joueur",8):null;if(!g||g.d>.6||E.v<=g.v)return;
  const ecart=E.v-g.v,kmh=Math.round(E.v*3.6)+" km/h";
  if(heurt<=0){E.score-=300;heurt=6;}
  if(ecart>=20/3.6){gameState.accident.derailer("panne",(g.v?"Collision avec la rame de devant à ":"Collision avec une autre rame à ")+kmh+".",{c:dehors(E.s)});return;}
  if(ecart>1){dire("Choc avec une autre rame",4);gameState.accident.secousse(ecart);}
  E.v=Math.max(0,g.v-.3);E.a=0;E.s=Math.max(0,E.s+g.d-.6);
}

/* ---------- qui circule ---------- */
const mil=CROISEES[0].c,feltre=()=>CROISEES[1].sur.get(R);
const suitTronc=()=>gameState.sens===1?L3N:L3S,contreTronc=()=>gameState.sens===1?L3S:L3N;
let tourDe3=false,guette=false;
/* la rame d'en face est tour à tour de la ligne 2 et de la ligne 3 : renvoie où placer celle de la ligne 2 */
function tour(s){
  tourDe3=!tourDe3;if(!tourDe3||T3F.actif||T3D.actif&&Math.abs(E.s-s)<1)return s;
  const ch=contreTronc(),q=point(Math.min(gameState.LONG,E.s+450)),v=ch.proche(q.x,q.z,3),ici=point(E.s),sur=ch.proche(ici.x,ici.z,8);
  if(!v&&!sur)return s;                                           // hors du tronc : une seule rame, de la ligne 2
  lancer(T3F,ch,v?v.s:LRAME+4);const p=T3F.ch.pt(T3F.s),r=gameState.retour.proche(p.x,p.z,3);
  return Math.max(LRAME+5,Math.min(s,(r?r.s:s)-330));
}
/* une rame de la ligne 3 nous précède parfois : elle attend à la station suivante, ou arrive de sa branche */
function preceder(k){
  if(T3D.actif)return;const ch=suitTronc();
  if(k!==undefined&&k<gameState.dernier){const p=point(marque(k+1)),v=ch.proche(p.x,p.z,1.5),q=ARRETS.get(ch).filter(a=>v&&a.m<=v.s+1).pop(),ici=point(marque(k)),moi=ch.proche(ici.x,ici.z,3);
    if(v&&q&&moi&&Math.abs(q.m-v.s)<1.5){lancer(T3D,ch,q.m);return;}}
  const l=branche(ch);if(l)lancer(T3D,ch,Math.max(LRAME+4,l-140));
}
/* où la ligne 3 rejoint notre voie, sur sa voie ; la même chose sur la nôtre */
const jonctions=new Map([[L3N,A],[L3S,R]].map(([c,n])=>{let s=LRAME;while(s<c.L){const p=c.pt(s),v=n.proche(p.x,p.z,3);if(v&&v.d<1)break;s++;}const p=c.pt(s);return[c,{s,n:n.proche(p.x,p.z,3).s}];}));
const branche=ch=>jonctions.get(ch).s;
function gerer(dt){
  const p=point(E.s),loin=Math.hypot(p.x-mil[0],p.z-mil[1]);
  for(const[t,ch]of[[T1O,L1O],[T1E,L1E]]){
    if(!t.actif){t.delai-=dt;if(loin<700&&t.delai<0)lancer(t,ch,LRAME+4);}
    else if(loin>950)retirer(t);}
  for(const t of[T3F,T3D])if(t.actif){const q=t.ch.pt(t.s);if(Math.hypot(q.x-p.x,q.z-p.z)>950)retirer(t);}
  /* en approchant de la jonction, une fois sur deux, une rame de la ligne 3 arrive devant nous */
  const j=jonctions.get(suitTronc()).n;if(E.s<j-460)guette=true;else if(guette&&E.s<j-250){guette=false;if(Math.random()<.5)preceder();}
}
function reset(k){for(const t of TRAMS)retirer(t);for(const x of CROISEES){x.pris.clear();x.attente.clear();}
  T1O.delai=4+Math.random()*10;T1E.delai=12+Math.random()*14;guette=false;dit=-1;heurt=0;relever();
  if(Math.random()<.5)preceder(k);}

gameState.circ={TRAMS,CROISEES,reset,tour,cible,devant:()=>devant(gameState.aller,E.s,"joueur",200),lancer,preceder,L3N,L3S,L1O,L1E,
  double:aDouble,tete:()=>!!(aDouble(E.k)&&tete(gameState.aller,marque(E.k),"joueur")),
  passages:ch=>CROISEES.map(x=>x.sur.get(ch)).filter(Boolean),
  ferme:(p,id)=>fermee(p.x,id==="joueur"?gameState.aller:gameState.retour,id),
  /* la rame d'en face : vitesse permise, et recul si la tête du quai est prise */
  frein:s=>vitesse(gameState.retour,s,"croise"),
  recul(i,s){const T=gameState.enFaceT(),st=T.st[i],m=st&&st[0]+DEMI;return st&&DOUBLES.has(T.stops[i].n)&&s<m-30&&tete(gameState.retour,m,"croise")?RECUL:0;},
  /* rame à moins de 9 s de la traversée (x, z) */
  alerte(x,z){return TRAMS.some(t=>{if(!t.actif)return false;const v=t.ch.proche(x,z,3.5);if(!v)return false;const d=v.s-t.s,a=ARRETS.get(t.ch)[t.i];
    if(d<-(t.long+8)||d>110)return false;if(d>0&&(t.quai?t.t<DUREE-6||d>50:a&&a.m<v.s-3&&a.m>t.s-1))return false;return d<Math.max(4,t.v)*9+4;});},
  /* place libre devant une voiture : elle laisse passer les trams, sur toutes leurs voies */
  auto(a,position){let libre=1e9;const p=position(a.file,a.d);
    for(const t of TRAMS){if(!t.actif)continue;const n=t.ch.pt(t.s);if(Math.hypot(n.x-p.x,n.z-p.z)>90||t.ch.proche(p.x,p.z,3))continue;
      for(let d=2;d<=16+a.rab;d+=2){const q=position(a.file,a.d+d),v=t.ch.proche(q.x,q.z,2.6);if(v&&v.s>t.s-t.long-3&&v.s<t.s+t.v*4+(t.quai?2:7)){libre=Math.min(libre,Math.max(0,d-5-a.rab));break;}}}
    return libre;},
  /* un imprévu ne se déclenche pas sous la rame qui nous précède */
  libre:s=>!TRAMS.some(t=>{if(!t.actif||t.ch!==suitTronc())return false;const q=t.ch.pt(t.s-t.long),v=gameState.aller.proche(q.x,q.z,3);return v&&v.s>E.s-2&&v.s<s+140;}),
  maj(dt){temps+=dt;relever();for(const x of CROISEES)reserver(x,rames,temps);for(const t of TRAMS)if(t.actif)avancer(t,dt);gerer(dt);conseiller();heurter(dt);
    if(!E.portes&&E.v<.6&&E.ouv<.02){const d=devant(gameState.aller,E.s,"joueur",60);if(d||CROISEES.some(x=>{const p=x.sur.get(gameState.aller);return p&&p.sg-E.s>-2&&p.sg-E.s<30&&fermee(x,gameState.aller,"joueur");}))E.admis+=dt;}},   // attendre son tour n'est pas du retard
  poser(){for(const t of TRAMS)if(t.actif)placer(t.r,t.s,t.ch);}};
for(const t of TRAMS){t.r.groupe.visible=false;gameState.scene.add(t.r.groupe);}
relever();
await souffle(96,'Trams des lignes 1 et 3…');
