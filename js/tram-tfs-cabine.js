/* cabine de la TFS modelée dans Blender : ce qui bouge, s'affiche ou se touche, posé sur le pupitre de la voiture avant
   positions relevées dans modeles/tfs (repère de la voiture) */
import {gameState} from "./state.js";
import {LIGNE_CHOISIE} from "./lignes.js";
import {THREE,$} from "./outils.js";
import {INFOS} from "./tram.js";
import {E,limite,ouvrir,dire} from "./tram-conduite.js";
import {OEIL,touches,ecran,ajuste,texte,retro,glace,placerRetrosTFS,format,angle,garderAngle} from "./tram-cabine.js";

const L=1320,H=430,LARG=.648,HAUT=.2147;                                  // image du tableau de bord (points), plaque (mètres)
export const CACHE=new THREE.MeshBasicMaterial({visible:false}),ECLAT=new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.45,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4});
/* zone sensible, qui s'éclaire quand on la touche */
export function zone(g,x,y,z,w,h,action){
  const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),CACHE);m.position.set(x,y,z);g.add(m);touches.push(m);
  m.userData={action,eclat(){m.material=ECLAT;setTimeout(()=>{m.material=CACHE;},180);}};return m;
}
export const clic=id=>()=>$(id).click(),gong=()=>{gameState.son.gong();gameState.evt.gong();};
export const cadrer=d=>()=>{gameState.libre[format()]=Math.max(45,Math.min(125,angle()+d));garderAngle();dire(d<0?"Vue rapprochée.":"Vue élargie.",2);};

/* le tableau peint, sans son aiguille fixe : la vraie est posée dessus */
function tableau(image){
  const c=document.createElement("canvas");c.width=image.width;c.height=image.height;const x=c.getContext("2d");x.drawImage(image,0,0);x.scale(c.width/L,c.height/H);
  x.strokeStyle="#0f1114";x.lineWidth=13;x.beginPath();x.moveTo(89,227);x.lineTo(146,169);x.stroke();
  x.strokeStyle="#b9812b";x.lineWidth=4;x.beginPath();x.arc(150,165,39,2.05,2.7);x.stroke();
  x.fillStyle="#eef1f3";x.font="700 22px Arial";x.textAlign="center";x.textBaseline="middle";x.fillText("0",102,213);
  const t=new THREE.CanvasTexture(c);t.anisotropy=8;return t;
}
export function creerPoste(r,image){
  const groupe=new THREE.Group();groupe.position.copy(OEIL);groupe.visible=false;r.mods[0].add(groupe);
  const pupitre=new THREE.Group();pupitre.position.copy(OEIL).negate();groupe.add(pupitre);
  const tdb=new THREE.Group();tdb.position.set(0,1.6414,-6.3223);tdb.rotation.x=-.4845;pupitre.add(tdb);
  const X=x=>(x/L-.5)*LARG,Y=y=>(.5-y/H)*HAUT,carre=(x,y,w,h,f)=>zone(tdb,X(x),Y(y),.014,w/L*LARG,h/H*HAUT,f);
  tdb.add(new THREE.Mesh(new THREE.PlaneGeometry(LARG,HAUT),new THREE.MeshLambertMaterial({map:tableau(image)})));
  /* compteur */
  const aiguille=new THREE.Group();aiguille.position.set(X(150),Y(165),.004);tdb.add(aiguille);
  const tige=new THREE.Mesh(new THREE.PlaneGeometry(.0035,.047),new THREE.MeshBasicMaterial({color:0xff5a36}));tige.position.y=.019;aiguille.add(tige);
  const moyeu=new THREE.Mesh(new THREE.CircleGeometry(.0065,20),new THREE.MeshBasicMaterial({color:0x3a4046}));moyeu.position.z=.001;aiguille.add(moyeu);
  /* afficheur, sur un boîtier qui dépasse de 1 cm : trois pages, que le clavier fait défiler */
  const lcd=ecran(317/L*LARG,95/H*HAUT,384,116);lcd.m.position.set(X(542.5),Y(141.5),.012);lcd.t.minFilter=THREE.LinearMipmapLinearFilter;tdb.add(lcd.m);let page=0,vu="";
  const suivante=()=>{page=(page+1)%3;};
  function afficher(){
    const n=gameState.noms[E.k].split(" - ")[0],d=Math.max(0,Math.round(gameState.sStop[E.k]+23-E.s)),kmh=Math.round(E.v*3.6);
    const l=[[n,E.ouv>.05?"PORTES OUVERTES":E.portes?"À QUAI":d+" m"],[LIGNE_CHOISIE.n+" "+gameState.noms[gameState.dernier],"RAME "+INFOS.tfs.num],[kmh+" km/h","LIMITE "+Math.round(limite(E.s))+" · "+E.score+" pts"]][page];
    if(l.join()===vu)return;vu=l.join();const x=lcd.x;x.fillStyle="#9fc46a";x.fillRect(0,0,384,116);
    texte(x,l[0],192,50,ajuste(x,l[0],364,50),"#17250f","center");texte(x,l[1],192,102,ajuste(x,l[1],364,44),"#17250f","center");lcd.t.needsUpdate=true;
  }
  carre(540,254,428,54,suivante);carre(540,318,428,54,suivante);
  carre(862,90,90,90,cadrer(-6));carre(862,212,90,90,clic("aide"));carre(862,334,90,90,cadrer(6));
  carre(1020,130,90,90,gong);carre(1125,130,90,90,clic("tps"));carre(1230,130,90,90,clic("auto"));carre(1125,300,90,90,clic("urg"));
  /* aile droite */
  const plat=new THREE.Group();plat.position.y=1.592;plat.rotation.x=-Math.PI/2;pupitre.add(plat);
  const poser=(x,z,f)=>{zone(plat,x,-z,0,.034,.026,f).rotation.z=-.35;};
  for(const[x,z]of[[.498,-5.934],[.472,-5.858]])poser(x,z,ouvrir);
  for(const[x,z]of[[.571,-6.026],[.545,-5.951]])poser(x,z,gong);
  poser(.524,-6.009,clic("auto"));poser(.592,-5.968,clic("tps"));poser(.451,-5.917,clic("aide"));poser(.566,-5.893,clic("cam"));
  zone(plat,.53,6.124,.05,.12,.12,clic("urg"));                             // coup-de-poing
  /* rétroviseurs : images filmées, repliées en roulant */
  const retros=[-1,1].map(s=>{const g=new THREE.Group(),m=new THREE.Group();g.add(m);groupe.add(g);glace(m,s<0?retro.g:retro.d,.15,.27,0xf1f2ef);return{g,m,s};});
  /* manette : vert devant (traction), jaune puis orange derrière (frein) */
  const prise=new THREE.Mesh(new THREE.BoxGeometry(.15,.12,.15),CACHE);let repos=null,lame=null;
  /* essuie-glace : le balai suit le bout des bras, qui tournent autour de leur pied */
  const PIED=[0,1.27],BOUT=[.51,1.78],R=Math.hypot(BOUT[0]-PIED[0],BOUT[1]-PIED[1]);let u0=null;
  return{groupe,prise,oeil:OEIL,accroche:new THREE.Vector3(0,1.77,-6.45),pluie:[-.39,-1.23,.25],
    brancher(){prise.removeFromParent();r.manette.add(prise);new THREE.Box3().setFromBufferAttribute(r.manette.children[0].geometry.attributes.position).getCenter(prise.position);repos=r.manette.position.clone();
      lame?.dispose();lame=r.essuie.geometry.clone();lame.userData.base=lame.attributes.position.array.slice();r.essuie.geometry=lame;r.essuie.frustumCulled=false;u0=null;},
    montrer(oui){groupe.visible=oui;r.pare.visible=!oui;},                    // vue de la cabine, la vitre teintée assombrirait la voie
    maj(cmd,a,pliage){
      aiguille.rotation.z=a;const dz=cmd>0?-cmd*.09:-cmd*.16;
      r.manette.position.set(repos.x+(.045+dz)*.17,repos.y,repos.z+.045+dz);
      placerRetrosTFS(innerWidth<innerHeight,pliage,retros);if(innerWidth>=innerHeight)for(const q of retros)q.g.position.x=q.s*.87;   // entre les deux montants
      if(groupe.visible)afficher();
    },
    essuyer(x){
      x=Math.max(-BOUT[0],Math.min(BOUT[0],x));if(x===u0)return;u0=x;
      const p=lame.attributes.position,b=lame.userData.base,dx=x-BOUT[0],dy=Math.sqrt(R*R-x*x)-(BOUT[1]-PIED[1]);
      for(let i=0;i<p.count;i++){const w=Math.max(0,Math.min(1,(b[i*3]-PIED[0])/(BOUT[0]-PIED[0]-.03)));p.setXY(i,b[i*3]+w*dx,b[i*3+1]+w*dy);}
      p.needsUpdate=true;
    }};
}
