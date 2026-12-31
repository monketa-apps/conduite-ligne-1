/* accidents : déraillement, chocs, intervention des pompiers et fin de partie */
import {personnage} from "./personnages.js";
import {gameState} from "./state.js";
import {THREE,$,V} from "./outils.js";
import {VOIE,relief,point,tang,cap} from "./city-trace.js";
import {boite,POTEAUX} from "./textures.js";
import {hauteurBati} from "./city-batiments.js";
import {placer} from "./tram.js";
import {E,dire,partir} from "./tram-conduite.js";
import {majVue} from "./ui.js";
import {son} from "./audio.js";
import {ouvrirMenu} from "./ui-menu.js";
import {dehors} from "./traffic.js";
import {suivre as habiller} from "./voitures.js";

export const DUREE_SECOURS=120;   // immobilisation après un choc avec une personne (s)
const borne=(v,m=0,M=1)=>Math.max(m,Math.min(M,v)),doux=u=>1-(1-borne(u))**3,hasard=(a,b)=>a+Math.random()*(b-a);

/* ---------- étincelles, débris et poussière : trois lots de petits objets ---------- */
function lot(n,geo,m,poids,vie,gonfle){
  const im=new THREE.InstancedMesh(geo,m,n),l=[],o=new THREE.Object3D();let k=0;
  im.count=0;im.visible=false;im.frustumCulled=false;gameState.scene.add(im);
  return{jeter(p,v,t){l[k++%n]={p:p.clone(),v,t,age:0,r:hasard(0,6)};},vider(){l.length=k=0;im.count=0;im.visible=false;},
    maj(dt){if(!l.length)return;let vivants=0;
      l.forEach((q,i)=>{q.age+=dt;const u=q.age/vie;
        if(u<1){vivants++;q.v.y-=poids*dt;q.p.addScaledVector(q.v,dt);const sol=relief(q.p.x,q.p.z)+.05;if(q.p.y<sol){q.p.y=sol;q.v.multiplyScalar(.4);q.v.y=Math.abs(q.v.y);}}
        o.position.copy(q.p);o.rotation.set(q.r+q.age*(gonfle?.4:5),q.r,0);o.scale.setScalar(u<1?q.t*(gonfle?.4+gonfle*u*(1-u*u):1-u*u):0);o.updateMatrix();im.setMatrixAt(i,o.matrix);});
      im.count=l.length;im.instanceMatrix.needsUpdate=true;im.visible=vivants>0;if(!vivants)l.length=k=0;}};
}
const PETIT=new THREE.BoxGeometry(1,.5,1.6);
const etincelles=lot(90,PETIT,new THREE.MeshBasicMaterial({color:0xffb340}),9,.7,0);
const debris=lot(60,PETIT,new THREE.MeshLambertMaterial({color:0x59636b}),9.8,6,0);
const poussiere=lot(70,new THREE.IcosahedronGeometry(1,1),new THREE.MeshLambertMaterial({color:0x9a9082,transparent:true,opacity:.3,depthWrite:false}),-.25,2.6,3);
const elan=(f,h)=>V(hasard(-f,f),hasard(.2,1)*h,hasard(-f,f));
function eclater(p,force){
  for(let i=0;i<12+force*30;i++)debris.jeter(p,elan(2+force*4,2+force*4),hasard(.06,.2));
  for(let i=0;i<force*14;i++)poussiere.jeter(p,elan(2,1.2),hasard(.4,.9));
  for(let i=0;i<force*30;i++)etincelles.jeter(p,elan(5,4),hasard(.04,.09));
  son.fracas(force);
}

/* ---------- petit choc : la rame tangue et s'immobilise ---------- */
let coup=null;
function secousse(v){coup={t:0,f:borne(v/5,.25)};const p=point(E.s,VOIE,1);eclater(p,borne(v/12,.1,.45));}

/* ---------- déraillement ---------- */
let D=null;
/* d'autres rames, des poteaux et des véhicules peuvent être heurtés pendant la glissade : voir « collisions en chaîne » */
/* type : « courbe » (part tout droit), « voiture » (projetée devant la rame) ou « panne » (la rame se met en accordéon)
   c : côté où part la rame (1 à droite) ; auto : groupe de la voiture heurtée ; ev : la rame en panne heurtée */
function derailer(type,texte,{c=1,auto=null,seule=false,ev=null,exces=10}={}){
  if(E.deraille)return;
  const s0=E.s,v0=E.v,t=tang(s0).setY(0).normalize(),p0=gameState.aller.pt(s0),lat=V(-t.z,0,t.x);
  const derive=u=>c*(type==="courbe"?.006*u*u:type==="voiture"?Math.min(2.4,.008*u*u):0);
  const sur=u=>p0.clone().addScaledVector(t,u).addScaledVector(lat,derive(u));
  /* elle s'arrête avant les façades */
  let libre=type==="panne"?1.5+v0*.2:Math.min(38,Math.max(5,v0*v0/9));
  const marge=type==="voiture"?8:1;
  for(let u=1;u<libre+marge;u++){const p=sur(u);if([-1.6,0,1.6].some(k=>hauteurBati(p.x+lat.x*k,p.z+lat.z*k))){libre=Math.max(1.5,u-marge-.5);break;}}
  Object.assign(E,{deraille:true,cmd:0,urg:false,a:0});$("levier").value=0;
  D={type,c,auto,seule,ev,evs:ev?ev.s:0,s0,v0,t:0,fin:0,dit:false,vue:gameState.vue,dec:v0*v0/(2*libre),duree:v0?4*libre/v0:2,k:0,epaves:[],chutes:[],pousses:[],pli:0,roulis:type==="courbe"?borne(.2+exces*.012,.2,.5):type==="voiture"?.2:.14,
    pt(s){if(s<=s0||type==="panne")return plier(gameState.aller.pt(s),s,E.s-s,c);const p=sur(s-s0);p.y=relief(p.x,p.z);return p;},
    ptPanne:s=>plier(gameState.aller.pt(s),s,s-ev.s,-c)};
  $("perte-txt").textContent=texte;
  gameState.vue=0;majVue();dire("Déraillement !",6);
  if(auto){auto.rotation.order="YXZ";D.lacet=auto.rotation.y;}
  eclater(point(s0,VOIE,1),borne(v0/14,.4));
}
/* accordéon : les caisses partent d'un côté puis de l'autre, de moins en moins loin du choc */
function plier(p,s,x,c){if(!D.pli)return p;const t=tang(s),l=c*D.pli*Math.cos(Math.PI*x/11)*Math.exp(-Math.abs(x)/22);p.x-=t.z*l;p.z+=t.x*l;return p;}
function glisser(dt){
  D.t+=dt;enchainer(dt);
  if(E.v>0){
    E.v=Math.max(0,E.v-D.dec*dt);E.s+=E.v*dt;if(D.ev)D.ev.s=D.evs+Math.max(0,E.s-D.s0-1);   // les nez s'enfoncent d'un mètre
    for(let i=0;i<60*dt;i++)if(Math.random()<.9){const p=D.pt(E.s-hasard(0,16));p.y+=.15;etincelles.jeter(p,elan(3.5,3),hasard(.03,.08));if(Math.random()<.5)poussiere.jeter(p,elan(1.5,.8),hasard(.3,.8));}
  }else{
    D.fin+=dt;if(Math.random()<8*dt){const p=D.pt(E.s-hasard(0,3));p.y+=1;poussiere.jeter(p,V(hasard(-.3,.3),1.1,hasard(-.3,.3)),hasard(.4,.8));}
    if(D.fin>1.8&&(D.fin>7||calme())&&!D.dit){D.dit=true;$("perte-score").textContent=E.score;gameState.ouvrirDialogue("perte");}
  }
  if(D.type==="panne")D.pli=Math.min(1.2,D.v0*.09)*doux(D.t/.9);
}
function incliner(r,roulis,vif=D.v0?E.v/D.v0:0){
  const z=r.mods.map((_,i)=>roulis(i)),leve=a=>Math.abs(Math.sin(a))*1.15;   // la caisse pivote sur sa roue extérieure
  r.mods.forEach((g,i)=>{g.rotation.z=z[i];g.rotation.x+=Math.sin(D.t*31+i)*.018*vif;g.position.y+=leve(z[i])+Math.abs(Math.sin(D.t*23+i*2))*.07*vif;});
  r.soufflets.forEach((o,i)=>{const a=(z[i]+z[i+1])/2;o.rotation.z=a;o.position.y+=leve(a);});
}
/* la voiture heurtée part en tonneau devant la rame ; elle tourne autour de son milieu, pas de ses roues */
function projeter(){
  const u=borne(D.t/1.3),g=D.auto,fort=D.v0>9,a=-D.c*(fort?Math.PI:Math.PI/2)*doux(u);
  g.rotation.set(0,D.lacet+D.c*1.1*doux(u),a);
  const m=D.pt(E.s+2.2+4.5*doux(u));m.y+=(Math.abs(Math.sin(a))>.5?.89:.78)+Math.min(1.8,D.v0*.12)*4*u*(1-u);
  g.position.copy(m.sub(V(0,.78,0).applyEuler(g.rotation)));
}

/* ---------- collisions en chaîne : la rame déraillée emporte ce qu'elle touche ---------- */
/* les autres rames : ch, sa voie ; s, son avant ; v, sa vitesse ; r, son modèle */
const CROISE={get r(){return gameState.croise;},get ch(){return gameState.retour;},get s(){return gameState.sCroise;},set s(s){gameState.sCroise=s;},get v(){return gameState.Q.v;},set v(v){gameState.Q.v=v;}};
function autres(){
  const l=[CROISE,...(gameState.circ?gameState.circ.TRAMS.filter(t=>t.actif):[])],ev=!D.ev&&gameState.evt.liste().find(e=>e.type==="panne"&&e.etat!=="fini"&&gameState.panne.groupe.visible);
  if(ev)l.push(D.arretee||(D.arretee={r:gameState.panne,ch:gameState.aller,s:ev.s+gameState.panne.long,v:0}));
  return l;
}
/* l'axe d'une rame, un point par mètre depuis l'avant, avec son sens de marche */
function axe(ch,s,long){
  const l=[];for(let d=0;d<=long;d++){const p=ch.pt(s-d),q=ch.pt(s-d-.5),n=Math.hypot(p.x-q.x,p.z-q.z)||1;l.push({x:p.x,y:p.y,z:p.z,tx:(p.x-q.x)/n,tz:(p.z-q.z)/n});}
  return l;
}
const penche=d=>D.type==="panne"?0:D.roulis*D.k*Math.exp(-d*.04);   // inclinaison de notre rame à d mètres de l'avant
const LARGE=1.25,HAUT=2.2;   // demi-largeur d'une rame ; ce qu'elle gagne de côté en se penchant, par radian
/* la rame heurtée quitte ses rails : poussée de côté, ou pliée en accordéon par un choc de face */
function percuter(a,{p,q,j,cote,cos}){
  const lx=-q.tz,lz=q.tx,e=(q.x-p.x)*lx+(q.z-p.z)*lz,c=Math.sign(Math.abs(e)>.3?e:D.c*(lx*-p.tz+lz*p.tx))||1,face=Math.abs(cote)<1.2&&cos>.7;
  const choc=Math.hypot(E.v*p.tx-a.v*q.tx,E.v*p.tz-a.v*q.tz),w={a,c,nx:lx*c,nz:lz*c,face,recul:j,l:0,mini:face?0:Math.min(1.4,.5+choc*.04),t:0,v0:a.v,choc,
    dec:a.v*a.v/(2*(face?.8:1.5+a.v*.3)),
    pt(s){const x=a.s-w.recul-s,u=a.ch.pt(s),l=face?Math.min(1.2,choc*.06)*doux(w.t/.9)*Math.cos(Math.PI*x/11)*Math.exp(-Math.abs(x)/22):w.l*Math.exp(-((x/12)**2));u.x+=w.nx*l;u.z+=w.nz*l;return u;},
    penche:d=>Math.min(.38,.15+choc*.01)*doux(w.t/.8)*Math.exp(-Math.abs(d-w.recul)/15)};
  D.epaves.push(w);freiner(face?.8:1.5+choc*.25);
  if(D.epaves.length===1)$("perte-txt").textContent+=" Elle a percuté une autre rame, qui a déraillé aussi.";
  eclater(V((p.x+q.x)/2,p.y+1,(p.z+q.z)/2),borne(choc/14,.3));
}
const freiner=reste=>{if(E.v>0)D.dec=Math.max(D.dec,E.v*E.v/(2*reste));};
function heurterRames(moi,dt){
  for(const a of autres()){
    const w=D.epaves.find(w=>w.a.r===a.r),nez=a.ch.pt(a.s);
    if(w){w.t+=dt;a.v=Math.max(0,a.v-w.dec*dt);a.s+=a.v*dt;}
    else if(a===CROISE&&Math.hypot(nez.x-moi[0].x,nez.z-moi[0].z)>80)gameState.majCroise(dt);
    else{a.v=Math.max(0,a.v-2.7*dt);a.s+=a.v*dt;}   // son conducteur freine en urgence
    if(w&&w.face||Math.hypot(nez.x-moi[0].x,nez.z-moi[0].z)>110)continue;
    let pire=null;const lui=axe(a.ch,a.s,a.r.long);
    for(let i=0;i<moi.length;i++)for(let j=0;j<lui.length;j++){
      const p=moi[i],q=lui[j],x=q.x-p.x,z=q.z-p.z;if(x*x+z*z>20)continue;
      const cos=Math.abs(p.tx*q.tx+p.tz*q.tz),cote=x*-p.tz+z*p.tx,R=LARGE*(1+cos)+(cote*D.c>0?HAUT*penche(i):0);
      const long=w?Math.abs(x*q.tx+z*q.tz):Math.abs(x*p.tx+z*p.tz),ecart=w?x*w.nx+z*w.nz:Math.abs(cote);
      if(long<(w?1.3:.8)&&ecart<R&&(!pire||R-ecart>pire.trop))pire={p,q,j,cote,cos,trop:R-ecart};}
    if(!w){if(pire)percuter(a,pire);continue;}
    if(pire)w.recul+=(pire.j-w.recul)*Math.min(1,6*dt);
    const veut=Math.max(w.mini,pire?pire.trop:0);if(veut<=w.l)continue;
    const l=Math.min(veut,w.l+8*dt),q=lui[Math.min(lui.length-1,Math.round(w.recul))];
    if(l>3.2||hauteurBati(q.x+w.nx*(l+1.5),q.z+w.nz*(l+1.5)))freiner(.4);else w.l=l;   // coincée contre une façade : tout s'arrête
  }
}
/* poteaux et véhicules, le long d'une rame ; bord : inclinaison à d mètres de l'avant, c : côté où elle penche */
function balayer(corps,v,bord,c){
  const o=corps[0],touche=(x,z,l,r)=>{for(let i=0;i<corps.length;i++){const p=corps[i],dx=x-p.x,dz=z-p.z,cote=dx*-p.tz+dz*p.tx;
    if(Math.abs(dx*p.tx+dz*p.tz)<l&&Math.abs(cote)<r+(cote*c>0?HAUT*bord(i):0))return{p,cote};}return null;};
  for(const P of POTEAUX){
    if(Math.abs(P.x-o.x)>60||Math.abs(P.z-o.z)>60||D.chutes.some(q=>q.P===P))continue;const t=touche(P.x,P.z,.6,1.3);if(!t)continue;
    const{p}=t,k=borne(t.cote/1.3,-1),x=p.tx*.6-p.tz*k,z=p.tz*.6+p.tx*k,n=Math.hypot(x,z)||1;
    D.chutes.push({P,t:0,dx:x/n,dz:z/n,plie:v<5,max:v<5?.12+v*.07:P.butee(x/n,z/n)});eclater(V(P.x,P.y+.6,P.z),borne(v/25,.12,.5));
  }
  for(const{a,p:q}of gameState.trafic.aPortee(o.x,o.z,60)){
    const t=touche(q.x,q.z,1.6,2.1);if(!t)continue;
    const g=new THREE.Group(),c=Math.sign(t.cote)||1,{p}=t,e=2+v*.25,f=q.dx===undefined?[-a.hx,-a.hz]:[-q.dx,-q.dz];
    gameState.trafic.enlever(a);g.position.set(q.x,q.y,q.z);g.rotation.y=Math.atan2(...f);gameState.scene.add(g);habiller(g,...a.modele);
    D.pousses.push({g,v:v>.3?V(p.tx*v-p.tz*c*e,0,p.tz*v+p.tx*c*e):V(0,0,0),lacet:v>.3?c*hasard(1,2.2):0});if(v>.3)eclater(V(q.x,q.y+.5,q.z),borne(v/18,.15,.6));
  }
}
const BAS=new THREE.Matrix4(),AXE=V(0,0,0);
function enchainer(dt){
  const moi=axe(D,E.s,gameState.rame.long);
  heurterRames(moi,dt);
  balayer(moi,E.v,penche,D.c);
  for(const w of D.epaves)balayer(axe(w,w.a.s,w.a.r.long),w.a.v,w.penche,w.c);
  for(const q of D.chutes){if(q.t>1.3)continue;q.t+=dt;const{P}=q;
    BAS.makeRotationAxis(AXE.set(q.dz,0,-q.dx),q.max*(q.plie?doux(q.t/.5):Math.min(1,.15*Math.min(1,q.t*8)+.85*(q.t/1.2)**2))).setPosition(0,0,0);
    P.poser(BAS.premultiply(new THREE.Matrix4().makeTranslation(P.x,P.y,P.z)).multiply(new THREE.Matrix4().makeTranslation(-P.x,-P.y,-P.z)));}
  for(const q of D.pousses){const n=q.v.length();if(!n)continue;const p=q.g.position,x=p.x+q.v.x*dt,z=p.z+q.v.z*dt;
    if(hauteurBati(x+q.v.x/n*2,z+q.v.z/n*2)){q.v.setScalar(0);continue;}
    p.x=x;p.z=z;q.g.rotation.y+=q.lacet*dt*Math.min(1,n/4);q.v.setLength(Math.max(0,n-7*dt));}
}
/* tout est retombé : la fenêtre de fin peut s'ouvrir */
const calme=()=>D.chutes.every(q=>q.t>1.3)&&D.epaves.every(w=>!w.a.v&&w.t>1)&&D.pousses.every(q=>!q.v.length());

/* ---------- les pompiers ---------- */
let S=null,convoi=null;
function creerConvoi(){
  const camion=new THREE.Group();habiller(camion,0,"pompiers");
  const hommes=Array.from({length:4},()=>{const g=new THREE.Group();personnage(g,{modele:"pompier",dos:true});return g;});
  const brancard=new THREE.Group();boite(brancard,.6,.08,2,0,.85,0,0xff7a1a);boite(brancard,.5,.2,1.7,0,1,.1,0xf4f4f4);
  convoi={camion,hommes,brancard,tous:[camion,...hommes,brancard]};
  for(const g of convoi.tous){g.visible=false;gameState.scene.add(g);gameState.lotir(g,[g]);}
}
/* s : abscisse de la personne à secourir ; cacher : appelé quand elle est sur le brancard */
function secourir(s,cacher){
  if(E.secours>0)return;
  if(!convoi)creerConvoi();
  E.secours=DUREE_SECOURS;S={s,c:dehors(s),cacher,charge:false,sirene:false,t:0};
  son.fracas(.15);dire("PCC : rame immobilisée, les pompiers arrivent.",7);
}
/* le camion arrive et repart par notre voie, la seule place toujours libre devant la rame */
function intervenir(dt){
  const e=DUREE_SECOURS-E.secours,{camion,hommes,brancard}=convoi,c=S.c;S.t+=dt;
  if(E.secours<=0){if(!S.charge)S.cacher();for(const g of convoi.tous)g.visible=false;S=null;dire("PCC : intervention terminée, vous pouvez repartir.",6);return;}
  if(e>6&&!S.sirene){S.sirene=true;son.sirene();}
  const loin=e<16?1-doux((e-8)/8):e>108?((e-108)/12)**2:0,sc=E.s+8.5+75*loin;
  camion.visible=e>8;camion.position.copy(point(sc));camion.rotation.y=cap(tang(sc))+Math.PI;
  const depart=E.s+5.5,retour=e>85;
  if(retour&&!S.charge){S.charge=true;S.cacher();}
  hommes.forEach((g,i)=>{
    const cote=i%2?.5:-.5,rang=i<2?-1.1:1.1;
    if(e<17){g.s=depart+rang;g.l=1.9+cote*.6;}
    g.visible=e>17&&!(retour&&Math.abs(g.s-depart-rang)<.1)&&e<108;
    const bs=(retour?depart:S.s)+rang*(retour?1:.7),bl=(retour?2.1:2.6)+cote,ds=bs-g.s,dl=bl-g.l,n=Math.hypot(ds,dl),pas=Math.min(n,2.4*dt),marche=n>.05;
    if(marche&&e>17){g.s+=ds/n*pas;g.l+=dl/n*pas;}
    const p=point(g.s,VOIE+c*g.l);g.position.copy(p);
    const accroupi=!marche&&!retour;g.userData.perso.pose=accroupi?"accroupi":retour?"brancard":"debout";
    g.rotation.y=cap(tang(g.s))+(accroupi?c*cote*Math.PI:ds<0?Math.PI:0);
  });
  brancard.visible=retour&&hommes[0].visible;
  if(brancard.visible){const m=(hommes[0].s+hommes[2].s)/2;brancard.position.copy(point(m,VOIE+c*(hommes[0].l+hommes[1].l)/2));brancard.rotation.y=cap(tang(m));}
}

gameState.accident={derailer,secousse,secourir,
  bilan:()=>D&&{rames:D.epaves.length,poteaux:D.chutes.map(q=>q.P),vehicules:D.pousses.length},   // ce qui a été heurté, pour les essais
  maj(dt){
    if(coup&&(coup.t+=dt)>1.6)coup=null;
    if(D)glisser(dt);else if(S)intervenir(dt);
    etincelles.maj(dt);debris.maj(dt);poussiere.maj(dt);
  },
  /* après la mise en place des rames sur leur voie, à chaque image */
  poser(){
    if(coup&&!D)gameState.rame.mods.forEach((g,i)=>{const a=coup.f*Math.exp(-coup.t*3.2-i*.3);g.rotation.x+=Math.sin(coup.t*19-i*.8)*.035*a;g.position.y+=Math.abs(Math.sin(coup.t*19-i*.8))*.06*a;});
    if(!D)return;
    const k=D.k=doux(D.t/Math.max(.8,D.duree*.6)),sens=i=>D.type==="panne"&&i%2?-1:1;
    placer(gameState.rame,E.s,D);incliner(gameState.rame,i=>-D.c*sens(i)*D.roulis*k*Math.exp(-i*.45));
    if(D.ev&&D.ev.etat!=="fini"){const r=gameState.panne,n=r.mods.length-1;placer(r,D.ev.s+r.long,{pt:D.ptPanne});incliner(r,i=>D.c*sens(n-i)*D.roulis*k*Math.exp(-(n-i)*.6));}
    if(D.auto&&D.auto.parent)projeter();
    for(const w of D.epaves){placer(w.a.r,w.a.s,w);incliner(w.a.r,i=>-w.c*w.penche((w.a.r.MODS[i].a+w.a.r.MODS[i].b)/2),w.v0?w.a.v/w.v0:0);}
  },
  reset(){
    coup=null;etincelles.vider();debris.vider();poussiere.vider();
    if(S){S=null;for(const g of convoi.tous)g.visible=false;}
    if(!D)return;
    for(const r of[gameState.rame,gameState.panne,...D.epaves.map(w=>w.a.r)])for(const g of[...r.mods,...r.soufflets])g.rotation.z=0;
    for(const q of D.chutes)q.P.poser(new THREE.Matrix4());
    for(const q of D.pousses){gameState.scene.remove(q.g);gameState.liberer(q.g);}
    if(D.auto&&D.seule){gameState.scene.remove(D.auto);gameState.liberer(D.auto);}   // les voitures des imprévus sont retirées par eux
    gameState.vue=D.vue;D=null;majVue();if($("perte").open)$("perte").close();
  }};

/* ---------- fin de partie ---------- */
$("perte").addEventListener("cancel",e=>e.preventDefault());
$("perte").addEventListener("close",()=>{if(E.deraille)gameState.ouvrirDialogue("perte");});   // Échap deux fois ferme quand même la fenêtre
const recommencer=()=>partir(...gameState.depart);
$("recommencer").onclick=recommencer;
$("perte-service").onclick=()=>{recommencer();gameState.enService=false;ouvrirMenu(1);};
