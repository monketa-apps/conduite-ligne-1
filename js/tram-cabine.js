/* cabines de conduite et rétroviseurs */
import {gameState} from "./state.js";
import {LIGNE_CHOISIE} from "./lignes.js";
import {THREE,$,V} from "./outils.js";
import {pencher} from "./relief.js";
import {VOIE,point,marque} from "./city-trace.js";
import {mat,verre,boite} from "./textures.js";
import {toile,INFOS} from "./tram.js";
import {E,limite,ouvrir} from "./tram-conduite.js";

Object.assign(gameState,{majCabine});   // appelées aussi par les modules chargés avant celui-ci

/* ---------- cabine de conduite (vue conducteur) ---------- */
export const cab=new THREE.Group(),poste=new THREE.Group();poste.position.set(0,2.15,-2.1);cab.add(poste);cab.visible=false;gameState.scene.add(cab);export const lampeCab=new THREE.PointLight(0xffffff,0,2.5,0);gameState.scene.add(lampeCab);
export const touches=[];
/* gouttes du pare-brise (city-ambiance.js) : dans la cabine affichée */
export const pluieVitre=new THREE.Group();poste.add(pluieVitre);
/* la TFS et la Citadis modelées ont leur propre cabine (tram-tfs-cabine.js, tram-citadis-cabine.js), dans la voiture même ; les autres remplacent la voiture par « cab » */
export let enCabine=false;
export const OEIL=V(0,2.25,-5.3);   // les yeux du conducteur dans la TFS modelée
export const posteModele=()=>gameState.rame.modele&&gameState.rame.poste;
export function montrerCabine(oui){
  const p=posteModele(),hote=p?p.groupe:poste;enCabine=oui;cab.visible=oui&&!p;gameState.rame.mods[0].visible=!cab.visible;if(p)p.montrer(oui);
  if(pluieVitre.parent!==hote){hote.add(pluieVitre);pluieVitre.position.set(0,p?p.pluie[0]:0,p?p.pluie[1]:0);pluieVitre.scale.z=p?p.pluie[2]:1;}
}
export const gris=0x5d6b7a,sombre=0x1d232b,noir=0x0c0f13,pale=0xc3ccd4,tissu=0x2b3344;
const basic=o=>new THREE.MeshBasicMaterial(o);
/* place un objet à l'angle th (degrés, + à droite), distance r, hauteur y, tourné vers le conducteur */
function arc(o,th,r,y,face=true){const a=th*Math.PI/180;o.position.set(r*Math.sin(a),y,-r*Math.cos(a));if(face){o.rotation.order="YXZ";o.rotation.y=-a;o.rotation.x=Math.atan2(y,r);}poste.add(o);return o;}
/* pavé aux arêtes adoucies ; les pièces très fines restent de simples boîtes */
const RONDS=new Map();
function arrondi(w,h,l,r){
  const cle=[w,h,l,r].join();let g=RONDS.get(cle);if(g)return g;
  g=new THREE.BoxGeometry(1,1,1,3,3,3);const p=g.attributes.position,n=g.attributes.normal,d=[w/2-r,h/2-r,l/2-r],v=V(0,0,0);
  for(let i=0;i<p.count;i++){const q=[p.getX(i),p.getY(i),p.getZ(i)];v.set(...q.map(t=>Math.abs(t)>.4?Math.sign(t):0)).normalize();   /* face, arête ou coin */
    n.setXYZ(i,v.x,v.y,v.z);p.setXYZ(i,...q.map((t,k)=>Math.sign(t)*d[k]+v.getComponent(k)*r));}
  RONDS.set(cle,g);return g;
}
function bloc(g,w,h,l,x,y,z,c,r=.012){const e=Math.min(w,h,l);if(e<.008)return boite(g,w,h,l,x,y,z,c);
  const m=new THREE.Mesh(arrondi(w,h,l,Math.min(r,e*.4)),c.isMaterial?c:mat(c));m.position.set(x,y,z);g.add(m);return m;}
function cyl(g,r,h,x,y,z,c,axeZ=true){const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,20),c.isMaterial?c:mat(c));if(axeZ)m.rotation.x=Math.PI/2;m.position.set(x,y,z);g.add(m);return m;}
export function ecran(w,h,pw,ph){const c=document.createElement("canvas");c.width=pw;c.height=ph;const t=new THREE.CanvasTexture(c);t.minFilter=THREE.LinearFilter;
  const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),basic({map:t}));return{m,c,x:c.getContext("2d"),t};}
/* bouton rond : bague grise, capuchon coloré, pictogramme */
function bouton(g,x,y,couleur,picto,action,r=.017){
  cyl(g,r*1.35,.008,x,y,.004,0x3b424b);
  const cap=cyl(g,r,.016,x,y,.012,new THREE.MeshPhongMaterial({color:couleur,shininess:60}));
  if(picto){const p=new THREE.Mesh(new THREE.PlaneGeometry(r*1.5,r*1.5),basic({map:toile(64,64,(q)=>{q.fillStyle="#1a1a1a";q.strokeStyle="#1a1a1a";q.lineWidth=5;
      if(picto==="p"){q.strokeRect(14,10,36,44);q.beginPath();q.moveTo(32,10);q.lineTo(32,54);q.stroke();}
      else{q.font="700 38px Arial";q.textAlign="center";q.textBaseline="middle";q.fillText(picto,32,34);}}),transparent:true}));
    p.position.set(x,y,.021);g.add(p);if(action)p.userData={action,cap};if(action)touches.push(p);}
  if(action){cap.userData={action,cap};touches.push(cap);}
  return cap;
}

const vitreCab=verre.clone();vitreCab.opacity=.1;
/* coque : plancher, plafond, cloison arrière, flancs */
bloc(poste,2.35,.06,2.9,0,-1.22,-.35,0x23272d);
bloc(poste,2.35,.06,1.9,0,1.0,.1,0xd5d8d6);
bloc(poste,2.3,2.2,.06,0,-.1,1.15,0xc9ccc9);bloc(poste,.7,1.85,.02,.55,-.28,1.11,0xb4b9b8);bloc(poste,.5,.7,.02,.55,.15,1.09,verre);bloc(poste,.04,.18,.04,.26,-.25,1.08,0x333333);
for(const c of[-1,1]){
  bloc(poste,.07,.8,2.2,c*1.17,-.82,0,c<0?0x66727f:0x8a949d);
  bloc(poste,.06,1.35,.11,c*1.15,.28,.32,pale,.02);
  bloc(poste,.08,.08,2.2,c*1.15,.93,0,pale);bloc(poste,.1,.05,2.2,c*1.15,-.42,0,0x8f989f,.02);
  /* vitre latérale et son joint noir */
  for(const y of[-.385,.88])bloc(poste,.03,.022,1.2,c*1.135,y,-.33,noir);bloc(poste,.03,1.26,.022,c*1.135,.25,.258,noir);
  const v=new THREE.Mesh(new THREE.PlaneGeometry(1.36,1.27),vitreCab);v.rotation.y=-c*Math.PI/2;v.position.set(c*1.15,.25,-.41);poste.add(v);
}
/* pare-brise : montants, traverse, essuie-glace */
function barre(a,b,e,c){const d=b.clone().sub(a),m=new THREE.Mesh(arrondi(e,e,d.length(),e*.35),mat(c));m.position.copy(a).add(b).multiplyScalar(.5);m.quaternion.setFromUnitVectors(V(0,0,1),d.normalize());poste.add(m);return m;}
for(const c of[-1,1]){
  barre(V(c*1.1,-.4,-1.02),V(c*.86,.95,-.83),.11,pale);
  barre(V(c*1.02,-.38,-1.07),V(c*.77,.92,-.87),.025,noir);
}
barre(V(-.86,.93,-.86),V(.86,.93,-.86),.1,0x3a4149);
const BAS=[V(-1.1,-.38,-1.05),V(-.45,-.36,-1.55),V(.45,-.36,-1.55),V(1.1,-.38,-1.05)];
for(let i=0;i<3;i++){const a=BAS[i],b=BAS[i+1];barre(a,b,.05,noir);
  const p=bloc(poste,a.distanceTo(b)+.03,.84,.04,(a.x+b.x)/2,-.8,(a.z+b.z)/2,0x262c34);p.rotation.y=Math.atan2(a.z-b.z,b.x-a.x);}   /* allège sous le pare-brise */
/* store pare-soleil, à demi baissé */
bloc(poste,1.5,.035,.045,0,.86,-.83,0x2b3138,.015);bloc(poste,1.42,.08,.012,0,.81,-.835,0x4a525b);bloc(poste,1.42,.018,.02,0,.765,-.835,noir);bloc(poste,.09,.025,.014,0,.747,-.83,0x59626b);
/* tablette sous le pare-brise : du bord du pupitre (rayon r) jusqu'à la vitre et aux flancs, avec ses bouches de désembuage */
function tablette(G,r,y,c){
  const s=new THREE.Shape();
  s.moveTo(-1.14,.1);s.lineTo(-1.14,1.03);s.lineTo(-.46,1.55);s.lineTo(.46,1.55);s.lineTo(1.14,1.03);s.lineTo(1.14,.1);s.lineTo(r*.995,.1);s.absarc(0,0,r,Math.asin(.1/r),Math.PI-Math.asin(.1/r),false);
  const m=new THREE.Mesh(new THREE.ShapeGeometry(s,24),mat(c));m.rotation.x=-Math.PI/2;m.position.y=y;G.add(m);
  for(const x of[-.3,0,.3]){bloc(G,.25,.008,.07,x,y+.003,-1.43,0x1a1e24);for(let i=0;i<9;i++)bloc(G,.006,.006,.062,x-.108+i*.027,y+.009,-1.43,0x4a525b);}
}
/* bord rond du pupitre */
function jonc(G,r,y,c,e=.014,ouv=1.15){const g=new THREE.TorusGeometry(r,e,8,40,2*ouv);g.rotateZ(Math.PI/2-ouv);g.rotateX(-Math.PI/2);const m=new THREE.Mesh(g,mat(c));m.position.y=y;G.add(m);}


const avantTdb=poste.children.length;
/* planche de bord incurvée */
function manche(r,y,h,c,ouv=1.15){const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,40,1,true,Math.PI-ouv,2*ouv),mat(c,{side:THREE.DoubleSide}));m.position.y=y;poste.add(m);return m;}
function dessus(r0,r1,y,c,ouv=1.15){const m=new THREE.Mesh(new THREE.RingGeometry(r0,r1,40,1,Math.PI/2-ouv,2*ouv),mat(c,{side:THREE.DoubleSide}));m.rotation.x=-Math.PI/2;m.position.y=y;poste.add(m);}
manche(.99,-.53,.37,sombre,1.4);
dessus(.94,1.03,-.343,0xaab4bd,1.47);tablette(poste,1.02,-.352,0x59636d);
jonc(poste,.94,-.357,0xaab4bd,.014,1.47);
manche(1.16,-.95,.55,0x161a20,1.0);

/* écran gauche : ligne */
const eL=ecran(.17,.25,200,300);bloc(eL.m,.195,.275,.02,0,0,-.012,noir);arc(eL.m,-23,.94,-.505);
/* écran central entouré de touches */
const eC=ecran(.29,.215,420,310);{const g=eC.m;bloc(g,.385,.3,.02,0,0,-.012,0x2a3038);
  for(let i=0;i<8;i++){const x=-.122+i*.035;bloc(g,.024,.019,.008,x,.127,.002,0x7d8791);bloc(g,.024,.019,.008,x,-.127,.002,0x7d8791);}
  for(let j=0;j<5;j++){const y=-.078+j*.039;bloc(g,.022,.024,.008,-.17,y,.002,0x7d8791);bloc(g,.022,.024,.008,.17,y,.002,0x7d8791);}
  bloc(g,.028,.024,.012,-.02,.165,0,0xe8721c);arc(g,-5,.93,-.5);}
/* cadran de vitesse à aiguille, sélecteurs et voyants */
const aiguille=new THREE.Group();{const g=new THREE.Group();bloc(g,.135,.29,.02,0,0,-.012,0x262c34);
  cyl(g,.055,.012,0,.07,0,0x111418);
  const d=new THREE.Mesh(new THREE.CircleGeometry(.048,32),basic({map:toile(128,128,(q)=>{q.fillStyle="#14171b";q.fillRect(0,0,128,128);q.strokeStyle=q.fillStyle="#e8eef0";q.font="700 13px Arial";q.textAlign="center";q.textBaseline="middle";
      for(let v=0;v<=80;v+=10){const a=(-225+v/80*270)*Math.PI/180;q.lineWidth=2;q.beginPath();q.moveTo(64+50*Math.cos(a),64+50*Math.sin(a));q.lineTo(64+60*Math.cos(a),64+60*Math.sin(a));q.stroke();if(v%20===0)q.fillText(v,64+38*Math.cos(a),64+38*Math.sin(a));}
      q.fillText("km/h",64,92);})}));d.position.set(0,.07,.008);g.add(d);
  bloc(aiguille,.004,.04,.003,0,.018,0,0xff5a36);aiguille.position.set(0,.07,.012);g.add(aiguille);
  cyl(g,.028,.012,.012,-.035,.004,0xe8e4d8);cyl(g,.01,.022,.012,-.035,.012,noir);
  cyl(g,.028,.012,-.012,-.11,.004,0xe8e4d8);cyl(g,.01,.022,-.012,-.11,.012,noir);
  bouton(g,-.042,-.04,0xf2d36b,"",null,.011);bouton(g,-.042,-.075,0xd8452f,"",null,.011);
  arc(g,11,.93,-.495);}
/* écran vidéo droit et petit afficheur */
export const retro={g:new THREE.RenderTarget(256,320),d:new THREE.RenderTarget(256,320)};
for(const c of[retro.g,retro.d]){c.texture.repeat.y=-1;c.texture.offset.y=1;}
function vitreVideo(w,h,cible,miroir){const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),basic({map:cible.texture}));if(miroir)m.scale.x=-1;m.material.side=THREE.DoubleSide;return m;}
{const g=new THREE.Group();g.add(vitreVideo(.15,.23,retro.d,false));bloc(g,.175,.255,.02,0,0,-.012,0x3a414b);arc(g,23.5,.93,-.5);}
const eD=ecran(.11,.13,160,190);bloc(eD.m,.14,.17,.04,0,0,-.022,noir);arc(eD.m,38,.9,-.52);

/* pupitre de boutons à droite, incliné */
function plaque(th,r,y,w,h,c){const g=new THREE.Group(),a=th*Math.PI/180;g.position.set(r*Math.sin(a),y,-r*Math.cos(a));g.rotation.order="YXZ";g.rotation.y=-a;g.rotation.x=-1.02;bloc(g,w,h,.035,0,0,-.02,c);poste.add(g);return g;}
{const g=plaque(19,.72,-.72,.23,.38,0x333b47);g.scale.setScalar(.9);
  cyl(g,.022,.008,-.07,.145,.004,0xd9dde0);cyl(g,.007,.045,-.07,.145,.025,noir);   // commutateur
  [[0,.15,0xf2f2ee,"☼"],[.06,.135,0xf2f2ee,"≡"],[-.06,.085,0xf2d36b,"▲"],[0,.09,0xf2f2ee,"◊"],[.062,.08,0xbfe0f2,""],
   [-.062,.035,0xf2d36b,"p",ouvrir],[.002,.035,0xf2f2ee,"♪"],[-.06,-.015,0xf29bb0,"p",ouvrir],[.004,-.02,0xbfe0f2,"!"]].forEach(b=>bouton(g,b[0],b[1],b[2],b[3],b[4]));
  cyl(g,.028,.01,-.04,-.085,.005,0xd9dde0);cyl(g,.016,.035,-.04,-.085,.018,noir);bloc(g,.006,.034,.006,-.04,-.085,.037,0xffffff);
  bouton(g,.045,-.08,0xbfe0f2,"");bouton(g,-.035,-.14,0xf2d36b,"");bouton(g,.012,-.15,0xf2f2ee,"");
  cyl(g,.04,.008,.065,-.14,.004,0xf2c318);cyl(g,.014,.03,.065,-.14,.018,0x8d1b12);
  const u=cyl(g,.03,.026,.065,-.14,.04,new THREE.MeshPhongMaterial({color:0xd8261c,shininess:80}));u.userData={action:()=>$("urg").click(),cap:u};touches.push(u);}
{const g=plaque(40,.76,-.7,.13,.26,0x2b323d);g.scale.setScalar(.9);
  bouton(g,-.028,.08,0xd8452f,"");bouton(g,.03,.09,0xf2f2ee,"");bouton(g,-.028,.02,0xf2d36b,"");bouton(g,.03,.028,0xf2f2ee,"");bouton(g,-.028,-.045,0xf2f2ee,"");bouton(g,.03,-.038,0xf2f2ee,"");}
/* poignée noire sous le bord droit */
{const g=new THREE.Group();g.position.set(.56,-.82,-.42);g.rotation.set(-.6,0,.5);cyl(g,.028,.2,0,0,0,noir,false);bloc(g,.07,.05,.07,0,-.11,0,0x2a3038);poste.add(g);}

/* console gauche et manipulateur */
export const manip=new THREE.Group(),consoleG=new THREE.Group();
{const g=consoleG;g.position.set(-.5,-.6,-.53);g.rotation.y=.3;poste.add(g);
  bloc(g,.34,.06,.72,0,-.03,-.06,0x55657a);bloc(g,.27,.012,.5,0,.006,-.14,sombre);
  bloc(g,.27,.006,.045,0,.015,-.19,0xf2a81c);bloc(g,.09,.007,.045,.05,.016,-.19,0xd8452f);
  cyl(g,.035,.01,.045,.017,.02,0xaab3ba,false);cyl(g,.045,.015,.045,.018,.02,noir,false);
  manip.position.set(.045,.02,.02);
  cyl(manip,.014,.09,0,.045,0,0x2a2e35,false);
  const p=new THREE.Mesh(new THREE.CylinderGeometry(.026,.021,.095,16),mat(noir));p.position.y=.13;manip.add(p);
  const t=new THREE.Mesh(new THREE.SphereGeometry(.03,16,12),mat(noir));t.position.y=.18;t.scale.set(1,.8,1.25);manip.add(t);g.add(manip);
  cyl(g,.03,.012,-.07,.012,-.17,0xaab3ba,false);cyl(g,.011,.04,-.07,.028,-.17,noir,false);
  bloc(g,.13,.055,.33,-.075,.035,.16,tissu);                       // accoudoir
  cyl(g,.038,.03,-.02,.02,.36,0x70767e,false);cyl(g,.028,.035,-.02,.022,.36,noir,false);
  bloc(g,.3,.5,.55,0,-.31,-.04,0x434d5c);}
/* bandeau mural gauche : trois boutons et plaque */
{const g=new THREE.Group();g.position.set(-.82,-.46,-.76);g.rotation.y=.85;poste.add(g);bloc(g,.55,.17,.04,0,0,-.022,sombre);
  bouton(g,-.2,.02,0xd9dde0,"");bouton(g,-.135,.02,0xd9dde0,"");bouton(g,-.03,.005,0xf2f2ee,"");
  bloc(g,.1,.06,.012,-.075,.045,.004,0xc9ced2);cyl(g,.008,.03,-.075,.045,.02,noir);bloc(g,.17,.04,.006,.14,-.01,.002,0x8b949c);}
/* armoire technique ventilée et tableau de disjoncteurs */
{const ouies=toile(128,512,(q)=>{q.fillStyle="#9aa3a6";q.fillRect(0,0,128,512);q.fillStyle="#3d464c";for(let y=18;y<500;y+=17){q.fillRect(14,y,44,7);q.fillRect(70,y,44,7);}});
  bloc(poste,.14,1.85,.55,-1.08,-.2,.22,0x8e979b);
  const f=new THREE.Mesh(new THREE.PlaneGeometry(.48,1.6),new THREE.MeshLambertMaterial({map:ouies}));f.rotation.y=Math.PI/2;f.position.set(-1.005,-.08,.22);poste.add(f);
  bloc(poste,.16,.34,.85,-1.04,-.76,-.3,0x39424e);
  for(let j=0;j<2;j++)for(let i=0;i<9;i++){bloc(poste,.02,.09,.045,-.955,-.69-j*.14,-.65+i*.085,noir);bloc(poste,.02,.025,.02,-.94,-.68-j*.14,-.65+i*.085,i%4?0xd9dde0:0xd8452f);}}
/* pédales et marche */
bloc(poste,.52,.05,.3,0,-1.13,-.72,0x9aa3a7);bloc(poste,.5,.02,.26,0,-1.09,-.72,0x2a2e33);
for(const x of[-.12,.12]){bloc(poste,.09,.05,.11,x,-1.06,-.78,0x3b4046);cyl(poste,.022,.02,x,-1.02,-.78,noir,false);}
/* siège du conducteur, dossier haut */
{const pois=toile(128,128,(q)=>{q.fillStyle="#2b3344";q.fillRect(0,0,128,128);q.fillStyle="#56627a";for(let y=4;y<128;y+=9)for(let x=(y%2)*4+2;x<128;x+=9)q.fillRect(x,y,2,2);});
  const t=new THREE.MeshLambertMaterial({map:pois});
  bloc(poste,.5,.11,.46,0,-.76,.02,t);for(const x of[-.23,.23])bloc(poste,.08,.14,.46,x,-.73,.02,t);
  const d=new THREE.Group();d.position.set(0,-.72,.27);d.rotation.x=.1;poste.add(d);
  bloc(d,.46,.72,.11,0,.36,0,t);for(const x of[-.22,.22])bloc(d,.08,.6,.17,x,.34,-.02,t);bloc(d,.3,.2,.1,0,.84,0,t);bloc(d,.5,.9,.04,0,.44,.08,0x1b1f27);
  bloc(poste,.09,.05,.34,.31,-.56,.08,tissu);
  cyl(poste,.07,.36,0,-1.0,.05,0x2a2e33,false);bloc(poste,.42,.05,.42,0,-1.17,.05,0x1b1f23);}
/* rétroviseurs-écrans en hauteur */
function retroviseur(th,y,w,h,cible,miroir){const g=new THREE.Group();g.add(vitreVideo(w,h,cible,miroir));bloc(g,w+.035,h+.035,.035,0,0,-.022,noir);bloc(g,.025,.16,.025,0,h/2+.09,-.03,noir);arc(g,th,1.0,y);return g;}
const miroirs=[retroviseur(-31,.27,.2,.13,retro.g,true),retroviseur(31,.25,.14,.18,retro.d,true)];
const ZOOMS={
  debout:[[96,0,-.33,0],[104,0,-.1,0],[110,-.05,-.06,0,.08]],
  couche:[[76,0,-.31,0],[82,0,-.27,-.06],[90,-.15,-.19,-.07,.07]],
  large:[[76,0,-.31,0],[84,0,-.27,-.03],[92,0,0,0,0]]};export const NOMS_ZOOM=["actuel","A","B"];
gameState.zoom=2;try{const z=localStorage.getItem("tram-zoom");if(z!==null)gameState.zoom=+z;}catch(e){}
if(!ZOOMS.debout[gameState.zoom])gameState.zoom=2;
export function format(){return innerWidth<innerHeight?"debout":innerHeight<=500?"couche":"large";}
export function cadrage(){return ZOOMS[format()][gameState.zoom];}
gameState.libre={};try{gameState.libre=JSON.parse(localStorage.getItem("tram-angle"))||{};}catch(e){}
export function angle(){return gameState.libre[format()]||cadrage()[0];}
export function garderAngle(){try{localStorage.setItem("tram-angle",JSON.stringify(gameState.libre));}catch(e){}}
export function placerMiroirs(portrait){consoleG.position.set(portrait?-.32:-.5,portrait?-.67:-.6,portrait?-.6:-.53);[[-1,.27],[1,.25]].forEach(([c,y],i)=>{const g=miroirs[i];poste.remove(g);arc(g,c*(portrait?21:33),1.0,portrait?y+.14:gameState.zoom&&innerHeight<=500?y-.12:y);tdbCit.add(g);});orienterCabine(portrait);}
{const g=new THREE.Group();bloc(g,.34,.1,.05,0,0,-.03,0x2a3038);bloc(g,.2,.055,.01,-.04,0,0,noir);cyl(g,.014,.012,.12,0,0,0xaab3ba);arc(g,2,1.05,.66);}


const tdbCit=new THREE.Group();for(const o of poste.children.slice(avantTdb))tdbCit.add(o);poste.add(tdbCit);
/* contenu des écrans */
export function ajuste(x,t,max,base){let s=base+1;do{s--;x.font="700 "+s+"px 'Barlow Condensed',Arial";}while(x.measureText(t).width>max&&s>10);return s;}
export function texte(x,t,px,py,taille,c,al="left"){x.fillStyle=c;x.font="700 "+taille+"px 'Barlow Condensed',Arial";x.textAlign=al;x.fillText(t,px,py);}
export function majEcrans(){
  const kmh=Math.round(E.v*3.6),d=Math.round(E.manoeuvre?Math.max(0,gameState.cibleGare-E.s):marque(E.k)-E.s),lim=limite(E.s);
  let x=eC.x;x.fillStyle="#10202e";x.fillRect(0,0,420,310);
  x.fillStyle="#d9e2e8";x.fillRect(0,0,420,44);texte(x,LIGNE_CHOISIE.n+"  "+gameState.noms[gameState.dernier],12,33,32,"#10202e");texte(x,"RAME "+INFOS[gameState.rame.type].num,408,31,24,"#10202e","right");
  texte(x,String(kmh),130,152,104,kmh>lim+3?"#ff6b57":"#ffffff","right");texte(x,"km/h",140,150,26,"#8ea6b5");
  x.strokeStyle="#d5261c";x.lineWidth=9;x.fillStyle="#fff";x.beginPath();x.arc(355,105,38,0,7);x.fill();x.stroke();texte(x,String(lim),355,119,40,"#111","center");
  texte(x,gameState.noms[E.k],12,192,34,"#4fe39a");texte(x,E.portes?"à quai":d+" m",408,192,34,"#ffffff","right");
  {const M=gameState.rame.MODS,pas7=399/M.length;M.forEach((m,i)=>{const px=14+i*pas7,l=pas7-7;x.fillStyle="#33475a";x.fillRect(px,212,l,30);x.fillStyle=E.ouv>.05?"#ffb02e":"#8ea6b5";if(m.trous.length)for(const f of m.trous.length===3?[.2,.5,.8]:m.trous.length===1?[.5]:[.27,.73])x.fillRect(px+l*f-4,218,9,18);});}majAfficheurs(d);
  texte(x,E.ouv>.05?"PORTES OUVERTES":"PORTES FERMÉES",12,272,24,E.ouv>.05?"#ffb02e":"#8ea6b5");
  texte(x,$("ecart").textContent,408,272,24,"#d9e2e8","right");texte(x,(E.auto?"PILOTE AUTO":"CONDUITE MANUELLE")+"   ·   "+E.pax+" à bord   ·   "+E.score+" pts",12,300,19,"#8ea6b5");
  eC.t.needsUpdate=true;
  x=eL.x;x.fillStyle="#dfe5e8";x.fillRect(0,0,200,300);x.fillStyle=LIGNE_CHOISIE.couleur;x.fillRect(0,0,200,34);texte(x,"LIGNE "+LIGNE_CHOISIE.n,100,25,24,"#fff","center");
  const prem=Math.max(0,Math.min(E.k-1,gameState.noms.length-6));
  x.fillStyle=LIGNE_CHOISIE.couleur;x.fillRect(20,54,7,220);
  for(let i=0;i<Math.min(6,gameState.noms.length);i++){const k=prem+i,y=62+i*42;x.beginPath();x.arc(23.5,y,k===E.k?11:7,0,7);x.fillStyle=k===E.k?"#ffb02e":k<E.k?"#9aa5a2":LIGNE_CHOISIE.couleur;x.fill();
    const n=gameState.noms[k].split(" - ")[0];x.font="700 22px 'Barlow Condensed',Arial";texte(x,x.measureText(n).width>150?n.slice(0,14)+".":n,42,y+8,22,k<E.k?"#8a9491":"#10202e");}
  eL.t.needsUpdate=true;
  x=eD.x;x.fillStyle="#0b0c0e";x.fillRect(0,0,160,190);texte(x,LIGNE_CHOISIE.n+" "+gameState.noms[gameState.dernier].toUpperCase(),80,48,ajuste(x,LIGNE_CHOISIE.n+" "+gameState.noms[gameState.dernier].toUpperCase(),148,34),"#ffc14d","center");texte(x,"SERVICE",80,100,24,"#ffc14d","center");texte(x,INFOS[gameState.rame.type].num,80,150,44,"#ffc14d","center");eD.t.needsUpdate=true;
  aiguille.rotation.z=(135-Math.min(80,E.v*3.6)/80*270)*Math.PI/180;
}
const camRetro=new THREE.PerspectiveCamera(52,.8,.5,320);
/* compile en tâche de fond ce que montre la vue conducteur ; compileAsync rend la main au jeu entre deux objets */
gameState.enChauffe=false;
export function chaufferCabine(){return gameState.chauffe=gameState.chauffe.then(async()=>{
  const cible=(c,t)=>{gameState.rendu.setRenderTarget(t);const p=gameState.rendu.compileAsync(gameState.scene,c);gameState.rendu.setRenderTarget(null);return p;};
  const v0=gameState.vue,i0=gameState.image;gameState.enChauffe=true;let p;
  try{gameState.vue=1;gameState.image=0;gameState.cadrer();gameState.camera.fov=120;gameState.camera.updateProjectionMatrix();p=gameState.rendu.compileAsync(gameState.scene,gameState.camera);}
  finally{gameState.vue=v0;gameState.image=i0;gameState.enChauffe=false;gameState.cadrer();}
  await p;
  if(enCabine)return;                       /* déjà en cabine : les rétroviseurs sont dessinés */
  for(let i=0;i<2;i++){viserRetro(i);await cible(camRetro,i?retro.d:retro.g);
    /* dessinés une fois sous le menu : la toile est lissée, pas eux, et la carte graphique les prépare à part */
    if(gameState.enPause()&&!enCabine){gameState.rendu.setRenderTarget(i?retro.d:retro.g);gameState.rendu.render(gameState.scene,camRetro);gameState.rendu.setRenderTarget(null);}
    await new Promise(r=>setTimeout(r,100));}
}).catch(e=>console.warn(e));}
function viserRetro(i){const c=i?1:-1;camRetro.position.copy(point(E.s-1.5,VOIE+c*2.3,2.6));camRetro.lookAt(point(E.s-30,VOIE+c*1.3,1.4));pencher(camRetro);}
const duRetro=[0,0];gameState.instant=0;let retrosVus=false;
export function majRetros(){
  const periode=1000/(gameState.TACTILE?(gameState.eco?5:20):gameState.eco||gameState.niveau>3?10:30);
  if(!retrosVus){retrosVus=true;duRetro[0]=gameState.instant;duRetro[1]=gameState.instant+periode/2;}
  if(gameState.rame.type==="tfs"&&gameState.pliage>.99)return;                      /* rétroviseurs escamotés : rien à dessiner */
  let cache=false;
  for(let i=0;i<2;i++){
    if(gameState.instant<duRetro[i]-4)continue;
    duRetro[i]=Math.max(duRetro[i]+periode,gameState.instant-periode/2);
    if(!cache){cache=true;montrerCabine(false);}
    viserRetro(i);
    gameState.rendu.setRenderTarget(i?retro.d:retro.g);gameState.rendu.render(gameState.scene,camRetro);}
  if(cache){gameState.rendu.setRenderTarget(null);montrerCabine(true);}
}
/* ---------- les cabines Incentro, CAF et TFS, d'après leurs photos ---------- */
const CAB={},aiguilles=[],curseurs=[],leviers=[];
/* afficheurs communs : le cristaux liquides (arrêt, distance) et le terminal de service */
const lcdA=ecran(1,1,256,128),lcdB=ecran(1,1,256,128);
function affiche(G,src,w,h,z=.012){const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),basic({map:src.t}));m.position.z=z;G.add(m);return m;}
function pose(G,o,th,r,y){arc(o,th,r,y);G.add(o);return o;}
function volet(G,th,r,y){const g=new THREE.Group();pose(G,g,th,r,y);return g;}
function courbe(G,r,y,h,c,ouv=1.15){G.add(manche(r,y,h,c,ouv));}
function anneau(G,r0,r1,y,c,ouv=1.15){const m=new THREE.Mesh(new THREE.RingGeometry(r0,r1,40,1,Math.PI/2-ouv,2*ouv),mat(c,{side:THREE.DoubleSide}));m.rotation.x=-Math.PI/2;m.position.y=y;G.add(m);}
/* plaque à coins ronds, face au conducteur */
function galbe(G,w,h,r,c,ep=.04){
  const s=new THREE.Shape(),a=w/2,b=h/2,b0=Math.min(.005,ep*.4);s.moveTo(-a+r,-b);s.lineTo(a-r,-b);s.quadraticCurveTo(a,-b,a,-b+r);s.lineTo(a,b-r);s.quadraticCurveTo(a,b,a-r,b);s.lineTo(-a+r,b);s.quadraticCurveTo(-a,b,-a,b-r);s.lineTo(-a,-b+r);s.quadraticCurveTo(-a,-b,-a+r,-b);
  const m=new THREE.Mesh(new THREE.ExtrudeGeometry(s,{depth:ep-b0,curveSegments:5,bevelThickness:b0,bevelSize:b0,bevelOffset:-b0,bevelSegments:1}),mat(c));m.position.z=-ep;G.add(m);return m;
}
/* cadran rond à aiguille */
function cadran(G,x,y,r){
  cyl(G,r*1.15,.012,x,y,.004,0x14171b);
  const d=new THREE.Mesh(new THREE.CircleGeometry(r,32),basic({map:toile(128,128,q=>{q.fillStyle="#14171b";q.fillRect(0,0,128,128);q.strokeStyle=q.fillStyle="#e8eef0";q.font="700 14px Arial";q.textAlign="center";q.textBaseline="middle";
    for(let v=0;v<=80;v+=10){const a=(-225+v/80*270)*Math.PI/180;q.lineWidth=2;q.beginPath();q.moveTo(64+50*Math.cos(a),64+50*Math.sin(a));q.lineTo(64+60*Math.cos(a),64+60*Math.sin(a));q.stroke();if(v%20===0)q.fillText(v,64+37*Math.cos(a),64+37*Math.sin(a));}q.fillText("km/h",64,94);})}));
  d.position.set(x,y,.012);G.add(d);
  const a=new THREE.Group();a.position.set(x,y,.016);bloc(a,.004,r*.85,.003,0,r*.38,0,0xff5a36);G.add(a);aiguilles.push(a);
}
function touche(G,x,y,w,h,c,signe){bloc(G,w,h,.012,x,y,.005,c);
  if(signe){const p=new THREE.Mesh(new THREE.PlaneGeometry(w*.85,h*.85),basic({map:toile(64,64,q=>{q.fillStyle="#1a1a1a";q.font="700 46px Arial";q.textAlign="center";q.textBaseline="middle";q.fillText(signe,32,35);}),transparent:true}));p.position.set(x,y,.013);G.add(p);}}
const urgence=()=>$("urg").click();
/* gros coup-de-poing rouge */
function champignon(G,x,y,r){cyl(G,r*1.35,.012,x,y,.006,0x9aa1a8);cyl(G,r*.55,.03,x,y,.022,0x8d1b12);
  const u=cyl(G,r,.028,x,y,.045,new THREE.MeshPhongMaterial({color:0xd8261c,shininess:80}));u.userData={action:urgence,cap:u};touches.push(u);}
/* combiné noir et son cordon torsadé */
function combine(G,x,y,z){const g=new THREE.Group();g.position.set(x,y,z);G.add(g);
  bloc(g,.042,.19,.03,0,0,.04,0x2c323a,.015);for(const s of[-1,1])bloc(g,.056,.058,.045,0,s*.085,.028,0x2c323a,.018);
  const boucle=new THREE.TorusGeometry(.018,.005,6,14);
  for(let i=0;i<9;i++){const t=new THREE.Mesh(boucle,mat(0x2c323a));t.position.set(-.03-.012*Math.sin(i*.35),-.11-i*.019,.02);t.rotation.x=1.3;g.add(t);}
}
/* siège noir à haut dossier */
function siegeNoir(G){const t=0x191b20;
  bloc(G,.5,.11,.46,0,-.76,.02,t);for(const x of[-.23,.23])bloc(G,.08,.14,.46,x,-.73,.02,t);
  const d=new THREE.Group();d.position.set(0,-.72,.27);d.rotation.x=.1;G.add(d);
  bloc(d,.46,.72,.11,0,.36,0,t);for(const x of[-.22,.22])bloc(d,.08,.6,.17,x,.34,-.02,t);bloc(d,.3,.2,.1,0,.84,0,t);
  bloc(G,.09,.05,.36,.32,-.54,.06,noir);bloc(G,.04,.25,.04,.32,-.69,.2,t);
  cyl(G,.07,.36,0,-1.0,.05,0x2a2e33,false);bloc(G,.42,.05,.42,0,-1.17,.05,0x1b1f23);
}
/* manipulateur sur console à gauche */
function consoleGauche(G,c,ovales){
  const g=new THREE.Group();g.position.set(-.45,-.66,-.5);g.rotation.y=.28;G.add(g);
  bloc(g,.3,.06,.62,0,-.03,-.04,c);bloc(g,.3,.44,.55,0,-.28,-.02,c);
  const m=new THREE.Group();m.position.set(.03,.02,0);
  bloc(g,.08,.035,.13,.03,.012,0,noir);cyl(m,.016,.1,0,.06,0,0x2a2e35,false);
  const p=new THREE.Mesh(new THREE.CylinderGeometry(.028,.022,.08,16),mat(noir));p.position.y=.13;m.add(p);
  const b=new THREE.Mesh(new THREE.SphereGeometry(.03,16,12),mat(noir));b.position.y=.175;b.scale.set(1,.75,1.2);m.add(b);g.add(m);leviers.push(m);
  ovales.forEach((o,i)=>cyl(g,.017,.014,-.08,.008,-.24+i*.055,o,false));
  return g;
}
/* miroir à coins ronds (rétroviseur vidéo ou glace) */
export function glace(G,cible,w,h,cadre){galbe(G,w+.035,h+.035,Math.min(w,h)*.28,cadre,.035);const v=vitreVideo(w,h,cible,true);v.position.z=.004;G.add(v);}
function nouvelleCabine(){const G=new THREE.Group();poste.add(G);siegeNoir(G);
  bloc(G,.5,.05,.3,0,-1.13,-.72,0x9aa3a7);bloc(G,.5,.02,.26,0,-1.09,-.72,0x2a2e33);return{G,miroirs:[]};}

/* --- Incentro : grand pupitre courbe à cinq façades grises --- */
{const c=nouvelleCabine(),G=c.G,bleu=0x35425e,facade=0x969da6;CAB.incentro=c;
  courbe(G,1.0,-.64,.46,bleu,1.4);anneau(G,.965,1.04,-.405,0x3d4b6b,1.47);jonc(G,.965,-.419,0x3d4b6b,.014,1.47);tablette(G,1.03,-.413,0x2f3a55);courbe(G,1.17,-1.0,.52,0x161c2a,1.0);
  const f=[-40,-20,0,20,40].map(th=>{const g=volet(G,th,.9,-.51);galbe(g,.31,.19,.015,facade,.06);return g;});
  galbe(f[0],.13,.1,.012,0x161b22,.01).position.z=.002;bouton(f[0],-.11,-.06,0xd8452f,"",null,.011);bouton(f[0],.11,-.06,0x1d232b,"",null,.011);
  galbe(f[1],.17,.095,.012,noir,.008).position.z=0;{const m=affiche(f[1],lcdA,.145,.072);m.position.z=.01;}
  for(const y of[-.025,0,.025])for(const x of[-.098,.098])touche(f[1],x,y,.016,.018,0x39424e);
  [[-.11,0xd8452f,""],[-.064,0xd8452f,""],[-.018,0xf2a81c,"p"],[.028,0xf2a81c,"p"],[.074,0xf2d36b,""]].forEach(([x,col,p])=>bouton(f[1],x,-.07,col,p,p?ouvrir:null,.012));
  cadran(f[2],-.02,.022,.056);bouton(f[2],.095,.02,0x2f6fd0,"",null,.012);bouton(f[2],-.11,.03,0xf2f2ee,"",null,.01);
  [[-.1,0xf2a81c],[-.055,0xf2a81c],[-.01,0xf2f2ee],[.035,0xf2f2ee],[.08,0xf2f2ee]].forEach(([x,col])=>bouton(f[2],x,-.065,col,"",null,.011));
  galbe(f[3],.19,.11,.01,noir,.008).position.set(0,.028,0);{const m=affiche(f[3],lcdB,.11,.045);m.position.set(0,.05,.01);}
  for(let j=0;j<2;j++)for(let i=0;i<8;i++)touche(f[3],-.063+i*.018,.01-j*.022,.014,.015,[0xd8452f,0xf2a81c,0x3fb56e][(i+j)%3]);
  for(const x of[-.082,.082])for(let j=0;j<3;j++)touche(f[3],x,.055-j*.024,.014,.016,0x3fb56e);
  champignon(f[3],-.11,-.064,.019);[[-.025,0x2f6fd0],[.02,0x3fb56e],[.066,0xf2f2ee]].forEach(([x,col])=>bouton(f[3],x,-.065,col,"",null,.012));
  galbe(f[4],.17,.12,.012,0x1b222c,.008).position.set(.02,.02,0);{const m=new THREE.Mesh(new THREE.PlaneGeometry(.15,.108),basic({map:eC.t}));m.position.set(.02,.02,.01);f[4].add(m);}
  bouton(f[4],-.115,.04,0xf2a81c,"",null,.011);bouton(f[4],-.115,-.005,0xd8452f,"",null,.011);
  [[-.11,0x3fb56e],[-.066,0xf2f2ee],[-.022,0xf2a81c],[.022,0x2f6fd0],[.066,0xf2f2ee],[.11,0xf2f2ee]].forEach(([x,col])=>bouton(f[4],x,-.068,col,"",null,.011));
  {const g=volet(G,54,.93,-.52);galbe(g,.09,.28,.03,0x55627f,.07);combine(g,0,.02,.0);}
  consoleGauche(G,0x4b5873,[0xf2d36b,0xf2f2ee,0x3fb56e]);
  bloc(G,.3,.06,.6,.6,-.72,-.3,0x4b5873);bloc(G,.3,.4,.6,.6,-.95,-.3,0x39445c);
  {const d=volet(G,31,1.02,.0);glace(d,retro.d,.17,.24,0x14161a);bloc(d,.025,.12,.03,.02,-.19,-.03,noir);
   const g=volet(G,-36,1.02,.07);glace(g,retro.g,.11,.12,0x14161a);bloc(g,.02,.14,.02,0,.13,-.03,noir);c.miroirs=[{g,th:-36,thp:-22,y:.07},{g:d,th:31,thp:21,y:.0}];}
}
/* --- CAF : bloc compact à visière arrondie, écran tactile au centre --- */
{const c=nouvelleCabine(),G=c.G,bleu=0x3a4761;CAB.caf=c;
  const p=volet(G,2,.95,-.51);p.scale.setScalar(.95);
  galbe(p,.92,.36,.13,bleu,.09);galbe(p,.86,.31,.11,0x46546f,.01).position.z=-.008;
  tablette(G,1.03,-.445,0x313c54);courbe(G,1.04,-.75,.62,0x222b40,1.4);jonc(G,1.035,-.452,0x46546f,.014,1.47);
  /* compteur carré en haut à gauche */
  galbe(p,.13,.15,.015,0x14171b,.008).position.set(-.29,.045,0);{const g=new THREE.Group();g.position.set(-.29,.06,.004);p.add(g);cadran(g,0,0,.046);}
  bloc(p,.05,.022,.006,-.29,-.012,.012,0xf28a1c);bouton(p,-.39,.04,0x2f6fd0,"",null,.012);bouton(p,-.385,-.005,0x3fb56e,"",null,.012);
  bouton(p,-.31,-.075,0xf2f2ee,"",null,.012);bouton(p,-.265,-.075,0xf2f2ee,"",null,.012);
  /* écran tactile */
  galbe(p,.3,.23,.014,0x1a2029,.008).position.set(-.05,.015,0);{const m=new THREE.Mesh(new THREE.PlaneGeometry(.27,.2),basic({map:eC.t}));m.position.set(-.05,.015,.01);p.add(m);}
  /* boutons ronds et radio à droite */
  bouton(p,.17,.105,0xf2f2ee,"",null,.017);bouton(p,.245,.105,0xf2f2ee,"",null,.017);champignon(p,.33,.095,.018);
  galbe(p,.24,.14,.012,noir,.008).position.set(.245,-.01,0);{const m=affiche(p,lcdA,.14,.055);m.position.set(.245,.022,.01);}
  for(let j=0;j<2;j++)for(let i=0;i<9;i++)touche(p,.183+i*.0155,-.025-j*.022,.012,.016,j?0xd8452f:0xf2702a);
  for(const x of[.14,.35])for(let j=0;j<3;j++)touche(p,x,.028-j*.03,.016,.022,0x2a9d8f);
  /* rangée basse de boutons lumineux */
  [0x3fb56e,0xf2f2ee,0x14171b,0xf2a81c,0xf2a81c,0x2f6fd0,0xf2a81c,0x14171b,0xf2f2ee,0xf2f2ee].forEach((col,i)=>bouton(p,-.23+i*.052,-.135,col,i===0||i===3?"p":"",i===0||i===3?ouvrir:null,.014));
  {const g=volet(G,28,.9,-.66);galbe(g,.18,.09,.03,bleu,.04);bouton(g,-.045,0,0x3fb56e,"");bouton(g,0,0,0xf2d36b,"");bouton(g,.045,0,0xd8452f,"");}
  consoleGauche(G,0x3a4761,[0xf2a81c,0xf2f2ee,0xf2d36b,0xf2f2ee]);
  {const g=new THREE.Group();g.position.set(.44,-.74,-.4);G.add(g);bloc(g,.24,.05,.5,0,0,0,bleu);bloc(g,.22,.4,.46,0,-.22,0,0x2a3348);
   const m=new THREE.Mesh(new THREE.TorusGeometry(.07,.022,10,24,4.2),mat(noir));m.rotation.x=-Math.PI/2+.25;m.position.set(0,.05,.02);g.add(m);}
  {const d=volet(G,-33,.9,-.32);d.scale.setScalar(.95);glace(d,retro.g,.13,.19,0x3a4761);bloc(d,.03,.17,.03,0,-.19,-.02,0x3a4761);
   const g=volet(G,-31,1.55,.1);glace(g,retro.g,.2,.3,0x14161a);bloc(g,.26,.03,.03,-.13,.18,-.02,noir);
   const h=volet(G,31,1.55,.1);glace(h,retro.d,.2,.3,0x14161a);bloc(h,.26,.03,.03,.13,.18,-.02,noir);
   c.miroirs=[{g:d,th:-33,thp:-23,y:-.32},{g,th:-33,thp:-22,y:.1},{g:h,th:33,thp:22,y:.1}];}
}
/* --- TFS : console en U des années 1980, manette coulissante à gauche --- */
{const c=nouvelleCabine(),G=c.G,bleu=0x66728f,fonce=0x505b76;CAB.tfs=c;
  /* bandeau central étroit */
  const p=volet(G,0,.93,-.535);galbe(p,.62,.155,.02,bleu,.07);
  cadran(p,-.215,.004,.052);
  galbe(p,.21,.115,.008,noir,.008).position.set(-.035,.002,0);{const m=affiche(p,lcdA,.15,.046);m.position.set(-.035,.028,.01);}
  for(let j=0;j<2;j++)for(let i=0;i<9;i++)touche(p,-.11+i*.019,-.012-j*.022,.015,.016,j&&i<2?0xd8452f:i%4===3?0xf2d36b:0xf2f2ee);
  for(let j=0;j<3;j++)touche(p,.09,.042-j*.04,.028,.028,0xf2c318,["■","▤","▥"][j]);
  ["!","T","▲"].forEach((s,i)=>touche(p,.14+i*.048,.015,.028,.028,0xf2c318,s));touche(p,.19,-.04,.03,.03,0xc0271d);
  courbe(G,1.07,-.93,.62,0x3b4357,1.0);anneau(G,.98,1.08,-.62,fonce,1.4);
  /* le bandeau du pare-brise relie les deux ailes, comme sur la vraie console en U */
  courbe(G,1.025,-.54,.2,bleu,1.4);anneau(G,.985,1.09,-.44,0x7683a0,1.47);jonc(G,.985,-.454,0x7683a0,.014,1.47);tablette(G,1.08,-.446,0x4a546c);
  /* les deux ailes de la console */
  const aile=(th,r,y,w,l,ry)=>{const g=new THREE.Group(),a=th*Math.PI/180;g.position.set(r*Math.sin(a),y,-r*Math.cos(a));g.rotation.order="YXZ";g.rotation.y=-a*ry;g.rotation.x=.2;G.add(g);
    const f=new THREE.Group();f.rotation.x=-Math.PI/2;g.add(f);
    const corps=galbe(f,w,l,.09,bleu,.09);corps.position.z=-.09;bloc(f,w-.04,l-.05,.34,0,0,-.26,fonce);return f;};
  const ga=aile(-29,.8,-.63,.34,.46,.55),dr=aile(29,.8,-.62,.36,.46,.55);
  /* à gauche : la manette coulisse dans sa rainure, avec son échelle de couleurs */
  bloc(ga,.022,.32,.006,0,.0,.004,noir);
  [0xf2702a,0xf2a81c,0xf2d36b,0xf2f2ee,0x8fd36a,0x3fb56e].forEach((col,i)=>bloc(ga,.028,.046,.005,.055,-.12+i*.048,.004,col));
  {const b=new THREE.Group();ga.add(b);galbe(b,.085,.07,.025,0xd9dfa4,.06).position.z=.07;bloc(b,.02,.02,.03,0,0,.015,noir);curseurs.push(b);}
  /* à droite : arrêt d'urgence, touches carrées, combiné, commutateur */
  bloc(dr,.13,.028,.004,-.03,.19,.003,0xc0271d);champignon(dr,-.03,.12,.036);
  [[-.1,.02,0xf2f2ee],[-.052,.032,0xf2f2ee],[-.004,.044,0xd9e4c8],[-.11,-.04,0xd9e4c8],[-.062,-.03,0xf2f2ee],[-.014,-.018,0xf2f2ee],[.034,-.006,0xf2d36b],[-.075,-.09,0xbfe0f2]]
    .forEach(([x,y,col])=>touche(dr,x,y,.034,.034,col));
  bouton(dr,-.115,.11,0xf2d36b,"p",ouvrir,.016);bouton(dr,-.115,.06,0xbfe0f2,"p",ouvrir,.016);
  galbe(dr,.085,.27,.03,0x3f4960,.02).position.set(.09,-.03,.015);combine(dr,.09,-.01,.012);
  cyl(dr,.032,.02,.1,.17,.01,0x3b4046);bloc(dr,.012,.045,.03,.1,.17,.03,0x9aa08c);
  /* poste jaune fixé au montant gauche */
  {const g=volet(G,-44.5,1.25,-.2);bloc(g,.095,.15,.05,0,0,-.01,0xd9bc12);galbe(g,.095,.15,.012,0xffe21f,.012);cyl(g,.028,.05,0,0,.02,0xf2c318);cyl(g,.008,.06,0,0,.03,noir);}
  /* rétroviseurs extérieurs : ils se replient dès qu'on roule */
  c.retros=[-1,1].map(s=>{const g=new THREE.Group();poste.add(g);G.add(g);const m=new THREE.Group();g.add(m);
    glace(m,s<0?retro.g:retro.d,.15,.27,0xf1f2ef);bloc(g,.17,.035,.035,-s*.02,.17,-.03,0xd9dcd9);return{g,m,s};});
}
CAB.citadis={G:tdbCit,miroirs:[]};
export const montants=mat(pale);gameState.cabine="citadis";
export function placerRetrosTFS(portrait,f,retros=CAB.tfs.retros){
  for(const{g,m,s}of retros){
    g.position.set(s*(portrait?.66:.98),.04,-1.55);m.position.set(s*(.2*f),0,.12*f);m.rotation.y=-s*.35+s*1.6*f;m.scale.setScalar(1-.75*f);g.visible=f<.98;
  }
}
export function choisirCabine(t){
  gameState.cabine=t;for(const[n,c]of Object.entries(CAB))c.G.visible=n===t;
  montants.color.setHex({citadis:pale,incentro:0xd9d5a8,caf:0xded9ad,tfs:0x454b55}[t]);
  orienterCabine(innerWidth<innerHeight);placerRetrosTFS(innerWidth<innerHeight,0);
}
function orienterCabine(portrait){
  for(const{g,th,thp,y}of CAB[gameState.cabine].miroirs){const r=Math.hypot(g.position.x,g.position.z),a=(portrait?thp:th)*Math.PI/180;g.position.set(r*Math.sin(a),y,-r*Math.cos(a));g.rotation.y=-a;}
}
/* aiguilles, manipulateurs et rétroviseurs */
function majCabine(dt,pliage){
  const cmd=Math.max(-1,Math.min(1,E.urg?-1:E.cmd)),angle=(135-Math.min(80,E.v*3.6)/80*270)*Math.PI/180;
  for(const a of aiguilles)a.rotation.z=angle;
  for(const m of leviers)m.rotation.x=-cmd*.45;
  for(const b of curseurs)b.position.y=cmd*.12;
  if(gameState.cabine==="tfs")placerRetrosTFS(innerWidth<innerHeight,pliage);
  posteModele()?.maj(cmd,angle,pliage);
}
function majAfficheurs(d){
  let x=lcdA.x;x.fillStyle="#9fc46a";x.fillRect(0,0,256,128);const n=gameState.noms[E.k].split(" - ")[0];
  x.font="700 38px 'Barlow Condensed',Arial";texte(x,x.measureText(n).width>240?n.slice(0,13)+".":n,128,42,38,"#17250f","center");
  texte(x,E.portes?"A QUAI":d+" m",128,86,44,"#17250f","center");texte(x,E.ouv>.05?"PORTES OUVERTES":"PORTES FERMEES",128,118,24,"#17250f","center");lcdA.t.needsUpdate=true;
  x=lcdB.x;x.fillStyle="#0e1b12";x.fillRect(0,0,256,128);texte(x,LIGNE_CHOISIE.n+" "+gameState.noms[gameState.dernier].toUpperCase(),128,56,ajuste(x,LIGNE_CHOISIE.n+" "+gameState.noms[gameState.dernier].toUpperCase(),240,50),"#7dff9a","center");texte(x,"RAME "+INFOS[gameState.rame.type].num,128,108,40,"#7dff9a","center");lcdB.t.needsUpdate=true;
}
choisirCabine(gameState.rame.type);
/* toucher un bouton du pupitre */
export const rayon=new THREE.Raycaster();
const vise=(cx,cy,l)=>{rayon.setFromCamera({x:cx/innerWidth*2-1,y:1-cy/innerHeight*2},gameState.camera);
  return rayon.intersectObjects(l).find(o=>{for(let q=o.object;q;q=q.parent)if(!q.visible)return false;return true;});};
/* la manette des rames modelées se prend au doigt ou à la souris */
export const saisir=(cx,cy)=>!!posteModele()&&!!vise(cx,cy,[posteModele().prise]);
export function toucher(cx,cy){
  const h=vise(cx,cy,touches);if(!h)return;
  const u=h.object.userData;u.action();if(u.eclat){u.eclat();return;}u.cap.scale.y=.5;setTimeout(()=>u.cap.scale.y=1,160);
}
