/* accidents : déraillement, chocs, intervention des pompiers et fin de partie */
import {gameState} from "./state.js";
import {THREE,$,V} from "./outils.js";
import {VOIE,relief,point,tang,cap} from "./city-trace.js";
import {boite} from "./textures.js";
import {hauteurBati} from "./city-batiments.js";
import {placer} from "./tram.js";
import {E,dire,partir} from "./tram-conduite.js";
import {majVue} from "./ui.js";
import {son} from "./audio.js";
import {ouvrirMenu} from "./ui-menu.js";
import {dehors} from "./traffic.js";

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
  D={type,c,auto,seule,ev,evs:ev?ev.s:0,s0,v0,t:0,fin:0,dit:false,vue:gameState.vue,dec:v0*v0/(2*libre),pli:0,roulis:type==="courbe"?borne(.2+exces*.012,.2,.5):type==="voiture"?.2:.14,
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
  D.t+=dt;
  if(E.v>0){
    E.v=Math.max(0,E.v-D.dec*dt);E.s+=E.v*dt;if(D.ev)D.ev.s=D.evs+Math.max(0,E.s-D.s0-1);   // les nez s'enfoncent d'un mètre
    for(let i=0;i<60*dt;i++)if(Math.random()<.9){const p=D.pt(E.s-hasard(0,16));p.y+=.15;etincelles.jeter(p,elan(3.5,3),hasard(.03,.08));if(Math.random()<.5)poussiere.jeter(p,elan(1.5,.8),hasard(.3,.8));}
  }else{
    D.fin+=dt;if(Math.random()<8*dt){const p=D.pt(E.s-hasard(0,3));p.y+=1;poussiere.jeter(p,V(hasard(-.3,.3),1.1,hasard(-.3,.3)),hasard(.4,.8));}
    if(D.fin>1.8&&!D.dit){D.dit=true;$("perte-score").textContent=E.score;gameState.ouvrirDialogue("perte");}
  }
  if(D.type==="panne")D.pli=Math.min(1.2,D.v0*.09)*doux(D.t/.9);
}
function incliner(r,roulis){
  const z=r.mods.map((_,i)=>roulis(i)),vif=D.v0?E.v/D.v0:0,leve=a=>Math.abs(Math.sin(a))*1.15;   // la caisse pivote sur sa roue extérieure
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

/* ---------- les pompiers ---------- */
let S=null,convoi=null;
function creerConvoi(){
  const camion=new THREE.Group(),rouge=0xc4161c,BLEU=new THREE.MeshBasicMaterial({color:0x2f7dff}),PHARE=new THREE.MeshBasicMaterial({color:0xfff6d8}),bleus=[];
  boite(camion,2.3,.3,7,0,.6,0,0x22262a);boite(camion,2.35,1.9,1.9,0,1.7,-2.5,rouge);boite(camion,2.35,2.1,4.7,0,1.8,1.1,rouge);
  boite(camion,2.1,.8,.06,0,2.05,-3.46,0x14222c);for(const c of[-1,1]){boite(camion,.05,.7,1.1,c*1.18,2.1,-2.6,0x14222c);boite(camion,.05,.35,6.7,c*1.19,1.05,0,0xf2e63a);
    for(const z of[-.2,1.1,2.4])boite(camion,.05,1,1.1,c*1.19,2.05,z,0xaab2b8);
    for(const z of[-2.3,1.9]){const r=new THREE.Mesh(new THREE.CylinderGeometry(.48,.48,.32,16),new THREE.MeshLambertMaterial({color:0x141516}));r.rotation.z=Math.PI/2;r.position.set(c*1.03,.48,z);camion.add(r);}
    boite(camion,.4,.2,.06,c*.8,.95,-3.46,PHARE);bleus.push(boite(camion,.45,.22,.35,c*.75,2.78,-2.5,BLEU));boite(camion,.08,.08,4.6,c*.3,3.05,1.1,0xc9ced2);}
  for(let i=0;i<8;i++)boite(camion,.6,.06,.08,0,3.05,-1+i*.6,0xc9ced2);
  const hommes=Array.from({length:4},()=>{const g=new THREE.Group();
    boite(g,.3,.7,.24,0,.35,0,0x1b2233);boite(g,.46,.7,.3,0,1.05,0,0x1b2233);boite(g,.48,.08,.32,0,.9,0,0xf2e63a);boite(g,.48,.08,.32,0,1.2,0,0xf2e63a);
    boite(g,.25,.26,.25,0,1.53,0,0xd8a98a);boite(g,.36,.16,.4,0,1.72,0,0xd9dde0);return g;});
  const brancard=new THREE.Group();boite(brancard,.6,.08,2,0,.85,0,0xff7a1a);boite(brancard,.5,.2,1.7,0,1,.1,0xf4f4f4);
  convoi={camion,hommes,brancard,bleus,tous:[camion,...hommes,brancard]};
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
  const e=DUREE_SECOURS-E.secours,{camion,hommes,brancard,bleus}=convoi,c=S.c;S.t+=dt;
  if(E.secours<=0){if(!S.charge)S.cacher();for(const g of convoi.tous)g.visible=false;S=null;dire("PCC : intervention terminée, vous pouvez repartir.",6);return;}
  if(e>6&&!S.sirene){S.sirene=true;son.sirene();}
  const loin=e<16?1-doux((e-8)/8):e>108?((e-108)/12)**2:0,sc=E.s+8.5+75*loin;
  camion.visible=e>8;camion.position.copy(point(sc));camion.rotation.y=cap(tang(sc))+Math.PI;
  bleus.forEach((b,i)=>{b.visible=(S.t*3+i*.5)%1<.5;});
  const depart=E.s+5.5,retour=e>85;
  if(retour&&!S.charge){S.charge=true;S.cacher();}
  hommes.forEach((g,i)=>{
    const cote=i%2?.5:-.5,rang=i<2?-1.1:1.1;
    if(e<17){g.s=depart+rang;g.l=1.9+cote*.6;}
    g.visible=e>17&&!(retour&&Math.abs(g.s-depart-rang)<.1)&&e<108;
    const bs=(retour?depart:S.s)+rang*(retour?1:.7),bl=(retour?2.1:2.6)+cote,ds=bs-g.s,dl=bl-g.l,n=Math.hypot(ds,dl),pas=Math.min(n,2.4*dt),marche=n>.05;
    if(marche&&e>17){g.s+=ds/n*pas;g.l+=dl/n*pas;}
    const p=point(g.s,VOIE+c*g.l);g.position.copy(p);
    const accroupi=!marche&&!retour;g.scale.y=accroupi?.68:1;
    g.position.y+=marche?Math.abs(Math.sin(S.t*8+i))*.05:0;
    g.rotation.y=cap(tang(g.s))+(accroupi?c*cote*Math.PI:ds<0?Math.PI:0);g.rotation.x=accroupi?-.18-.1*Math.sin(S.t*4+i):0;
  });
  brancard.visible=retour&&hommes[0].visible;
  if(brancard.visible){const m=(hommes[0].s+hommes[2].s)/2;brancard.position.copy(point(m,VOIE+c*(hommes[0].l+hommes[1].l)/2));brancard.rotation.y=cap(tang(m));}
}

gameState.accident={derailer,secousse,secourir,
  maj(dt){
    if(coup&&(coup.t+=dt)>1.6)coup=null;
    if(D)glisser(dt);else if(S)intervenir(dt);
    etincelles.maj(dt);debris.maj(dt);poussiere.maj(dt);
  },
  /* après la mise en place des rames sur leur voie, à chaque image */
  poser(){
    if(coup&&!D)gameState.rame.mods.forEach((g,i)=>{const a=coup.f*Math.exp(-coup.t*3.2-i*.3);g.rotation.x+=Math.sin(coup.t*19-i*.8)*.035*a;g.position.y+=Math.abs(Math.sin(coup.t*19-i*.8))*.06*a;});
    if(!D)return;
    const duree=2*(D.dec?D.v0/D.dec:1),k=doux(D.t/Math.max(.8,duree*.6)),sens=i=>D.type==="panne"&&i%2?-1:1;
    placer(gameState.rame,E.s,D);incliner(gameState.rame,i=>-D.c*sens(i)*D.roulis*k*Math.exp(-i*.45));
    if(D.ev&&D.ev.etat!=="fini"){const r=gameState.panne,n=r.mods.length-1;placer(r,D.ev.s+r.long,{pt:D.ptPanne});incliner(r,i=>D.c*sens(n-i)*D.roulis*k*Math.exp(-(n-i)*.6));}
    if(D.auto&&D.auto.parent)projeter();
  },
  reset(){
    coup=null;etincelles.vider();debris.vider();poussiere.vider();
    if(S){S=null;for(const g of convoi.tous)g.visible=false;}
    if(!D)return;
    for(const r of[gameState.rame,gameState.panne])for(const g of[...r.mods,...r.soufflets])g.rotation.z=0;
    if(D.auto&&D.seule){gameState.scene.remove(D.auto);gameState.liberer(D.auto);}   // les voitures des imprévus sont retirées par eux
    gameState.vue=D.vue;D=null;majVue();if($("perte").open)$("perte").close();
  }};

/* ---------- fin de partie ---------- */
$("perte").addEventListener("cancel",e=>e.preventDefault());
$("perte").addEventListener("close",()=>{if(E.deraille)gameState.ouvrirDialogue("perte");});   // Échap deux fois ferme quand même la fenêtre
const recommencer=()=>partir(...gameState.depart);
$("recommencer").onclick=recommencer;
$("perte-service").onclick=()=>{recommencer();gameState.enService=false;ouvrirMenu(1);};
