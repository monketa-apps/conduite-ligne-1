/* quais, stations et branches */
import {gameState} from "./state.js";
import {LIGNE_CHOISIE,L1} from "./lignes.js";
import {souffle,THREE,alea} from "./outils.js";
import {LIGNE,MONDE,LIEUX} from "./donnees.js";
import {lire,COROLLES,DEMI,VOIE,talus,RES,BR,PARTAGES,RESEAU,point,tang,cap,arret,iC,iH,iN,iCN,versRetour} from "./city-trace.js";
import {boite,tri,quad,surfacePlane,parois,bloc3,poutre,poteau,tour,bande,dans,centre} from "./textures.js";
import {enRoute,distVoie,mat_hors_route} from "./city-voies.js";
import {personnage} from "./personnages.js";
import {hauteurBati,panneau,poser,lesToits} from "./city-batiments.js";
import {abriPose,largeurQuai,equiper} from "./city-abris.js";

/* ---------- quais et stations ---------- */
const quais=MONDE.quais.map(q=>q.map(lire));
/* quai central : un abri au milieu, dessiné une fois, avec le sens 1 */
const central=a=>a&&a[6]||0;
export const surQuai=p=>quais.some(q=>dans(q[0],p.x,p.z));
gameState.attentes=[];export const gens=[],decors=[];
/* on attend face à sa voie ; quelques-uns regardent de côté */
const regarder=(p,voie,part)=>{const a=2*part-1;p.rotation.y=Math.atan2(voie.x-p.position.x,voie.z-p.position.z)+.3*a+1.1*a**3;};
export function personne(){
  alea();                                                  // tirage gardé : le décor qui suit ne bouge pas
  return habitant();
}
const losange=new THREE.CanvasTexture((()=>{const c=document.createElement("canvas");c.width=c.height=128;const x=c.getContext("2d");
  x.translate(64,64);x.rotate(Math.PI/4);x.fillStyle="#fff";x.fillRect(-44,-44,88,88);x.fillStyle="#0b6b42";x.fillRect(-38,-38,76,76);x.rotate(-Math.PI/4);x.fillStyle="#fff";x.font="700 56px Arial";x.textAlign="center";x.textBaseline="middle";x.fillText("T",0,3);return c;})());
/* abri noir à verrière en gradins (modèle de la Souillarderie) */
function abri(ch,s,cd,o,nom,groupe){
  const av=ch.pt(s+2,0).sub(ch.pt(s-2,0)).normalize(),yaw=cap(av);
  const en=(d,lat,y)=>{const p=ch.pt(s+d,cd*lat,y);return[p.x,p.y,p.z];};
  const fer=0x191d20,vitre=0xa8c8d8,lat=o+1.9;
  for(let i=0;i<3;i++){
    const d=-3+i*2.6,y=2.65+i*.17;
    quad("verre",en(d,lat-1.1,y),en(d,lat+.7,y+.12),en(d+2.6,lat+.7,y+.12),en(d+2.6,lat-1.1,y),vitre);
    poutre(en(d,lat-1.1,y),en(d,lat+.7,y+.12),.09,fer);poutre(en(d,lat-1.1,y),en(d+2.6,lat-1.1,y),.11,fer);poutre(en(d,lat+.7,y+.12),en(d+2.6,lat+.7,y+.12),.11,fer);
    poutre(en(d+.15,lat+.6,.34),en(d+.15,lat+.6,y+.1),.11,fer);
  }
  poutre(en(4.65,lat+.6,.34),en(4.65,lat+.6,3.09),.11,fer);
  quad("verre",en(-2.6,lat+.55,.55),en(2.4,lat+.55,.55),en(2.4,lat+.55,2.35),en(-2.6,lat+.55,2.35),vitre);
  const b=en(0,lat+.25,.8);bloc3("plat",b[0],b[1],b[2],.4,.08,3,yaw,0x52585c);
  const t=en(.2,lat+.5,2.5),n=panneau(nom,3.6,.46,LIGNE_CHOISIE.couleur,"#ffffff");
  poser(n,t[0],t[1],t[2],yaw-cd*Math.PI/2,groupe);
}
/* Gare Nord : un pied gris, une corolle blanche, un vitrage vert en équerre et son banc (photos de 2026) */
function corolles(ch,places,nom,dest,groupe){
  places.forEach(([x,z,R],i)=>{
    const s=ch.proche(x,z,15).s,q=ch.pt(s),t=ch.pt(s+1.5).sub(ch.pt(s-1.5)).normalize(),c=Math.sign((z-q.z)*t.x-(x-q.x)*t.z),yaw=cap(t);
    const en=(d,l,y)=>[x+t.x*d-t.z*c*l,y,z+t.z*d+t.x*c*l];   // d le long de la voie, l en s'en éloignant
    const blanc=0xf1f1ec,vert=0x1f9a35,cadre=0xc9ccc8;
    tour(x,z,.19,.19,.34,2.7,0x858785,12);tour(x,z,.19,.62,2.7,3.35,blanc,14);tour(x,z,.62,R,3.35,3.72,blanc,20);tour(x,z,R,R*.93,3.72,3.84,blanc,20);
    const mur=(a,b)=>{quad("verre",en(...a,.42),en(...b,.42),en(...b,2.45),en(...a,2.45),vert);for(const y of[.4,2.47])poutre(en(...a,y),en(...b,y),.06,cadre);};
    mur([-2.8,0],[-.2,0]);mur([-2.8,0],[-2.8,-1.3]);
    const b=en(-1.6,-.4,.82);bloc3("plat",b[0],b[1],b[2],.4,.07,1.8,yaw,0xe4e6e2);for(const d of[-2.4,-.8])poutre(en(d,-.4,.34),en(d,-.4,.8),.07,cadre);
    const angle=yaw-c*Math.PI/2;
    poser(panneau(nom,2.5,.32,"#26363a","#ffffff"),...en(-1.5,0,2.68),angle,groupe);poser(panneau(dest,2.5,.2,"#eef0ee","#16201c"),...en(-1.5,0,2.42),angle,groupe);
    if(i%2===0){const p=en(1.2,0,1.42);bloc3("plat",p[0],p[1],p[2],.12,2,1.7,yaw,0x3a9c96);}   // le plan du réseau
  });
}
/* panneau de Chantiers Navals : le nom sur fond vert, la ligne 1 et ses terminus sur fond blanc */
function panneauNavals(dest){
  const c=document.createElement("canvas");c.width=512;c.height=160;const x=c.getContext("2d");
  x.fillStyle="#1f3b30";x.fillRect(0,0,512,92);x.fillStyle="#ffffff";x.fillRect(0,92,512,68);x.textBaseline="middle";
  x.textAlign="center";x.font="700 62px 'Barlow Condensed',Arial";x.fillText("Chantiers Navals",256,48,490);
  x.fillStyle="#00935a";x.fillRect(12,102,48,48);x.fillStyle="#ffffff";x.font="700 40px Arial";x.fillText("1",36,128);
  x.fillStyle="#16201c";x.textAlign="left";x.font="600 36px 'Barlow Condensed',Arial";x.fillText(dest,74,128,428);
  const g=new THREE.PlaneGeometry(2.3,.72),m=new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c)}),a=new THREE.Mesh(g,m),b=new THREE.Mesh(g,m),gr=new THREE.Group();
  a.position.z=.02;b.position.z=-.02;b.rotation.y=Math.PI;gr.add(a,b);return gr;
}
/* le quai clair, sa bande podotactile et ses deux abris */
function demiStation(ch,s,cd,o,dest,groupe){
  const bord=(a,b,y,col)=>bande(ch,cd>0?a:-b,cd>0?b:-a,y,col,"aire",s-27,s+27);
  bord(1.5,o+3.4,.356,0xaeb0aa);bord(1.95,2.45,.36,0x5d6164);
  const lat=o+1.9,blanc=0xeef0ec,bois=0x7c3f2a,vitre=0xbfd6de;
  const en=(d,l,y)=>{const p=ch.pt(s+d,cd*l,y);return[p.x,p.y,p.z];};
  const profil=[[lat+.75,.34],[lat+.75,2.55],[lat+.6,2.93],[lat+.25,3.1],[lat-1.5,3.28]];   // la ferme blanche, en crosse
  for(const d0 of[-15,3]){
    const L=11;
    for(let d=d0;d<=d0+L+.01;d+=L/8){
      for(let i=1;i<profil.length;i++)poutre(en(d,...profil[i-1]),en(d,...profil[i]),.1,blanc);
    }
    for(const[l,y]of[profil[2],profil[4]])poutre(en(d0,l,y),en(d0+L,l,y),.14,blanc);
    quad("plat",en(d0,lat+.3,3.22),en(d0,lat-1.5,3.38),en(d0+L,lat-1.5,3.38),en(d0+L,lat+.3,3.22),0xdfe2df);
    for(let d=d0+.1;d<d0+L-.3;d+=.55)quad("plat",en(d,lat+.3,3.07),en(d,lat-1.45,3.24),en(d+.36,lat-1.45,3.24),en(d+.36,lat+.3,3.07),bois);
    quad("verre",en(d0,lat+.72,.5),en(d0+L,lat+.72,.5),en(d0+L,lat+.72,2.45),en(d0,lat+.72,2.45),vitre);
    quad("verre",en(d0,lat+.25,3.14),en(d0,lat+1.1,3.34),en(d0+L,lat+1.1,3.34),en(d0+L,lat+.25,3.14),vitre);
    for(const d of[d0+2.6,d0+8.4]){
      const b=en(d,lat+.3,.82),av=ch.pt(s+d+1).sub(ch.pt(s+d-1)).normalize();
      bloc3("plat",b[0],b[1],b[2],.5,.09,2.2,cap(av),bois);
      for(const e of[-.95,.95])poutre(en(d+e,lat+.3,.34),en(d+e,lat+.3,.8),.09,blanc);
    }
    const t=en(d0,lat-.35,2.45),av=ch.pt(s+d0+1).sub(ch.pt(s+d0-1)).normalize();
    poser(panneauNavals(dest),t[0],t[1],t[2],cap(av),groupe);
    const u=en(d0+L/2,lat+.66,2.05),w=ch.pt(s+d0+L/2+1).sub(ch.pt(s+d0+L/2-1)).normalize();
    poser(panneauNavals(dest),u[0],u[1],u[2],cap(w)-cd*Math.PI/2,groupe);
  }
}
/* le second quai, côté Loire, pour le sens vers Beaujoire et Babinière */
const QUAI_LOIRE=[-771.5,2040.5];
LIGNE.stops.forEach((st,k)=>{
  const s=gameState.sStop[k],cd=gameState.cote[k],o=MONDE.st[k][2],decor=new THREE.Group(),foule=new THREE.Group();
  gameState.scene.add(decor,foule);decors.push({g:decor,c:point(s),R:600});gens.push({g:foule,c:point(s),R:260});
  const special=k===iC?"commerce":k===iH?"haluchere":k===iN?"gare":L1&&k===arret("Médiathèque")?"mediatheque":"";
  
  if(k===iCN)demiStation(gameState.aller,s,cd,o,"François Mitterrand / Jamet",decor);
  else if(special==="gare"){
    corolles(gameState.aller,COROLLES[0],st.n,"François Mitterrand / Jamet",decor);corolles(gameState.retour,COROLLES[1],st.n,"Beaujoire / Babinière",decor);
  }else if(special===""){if(L1){   // ailleurs, tout vient de la carte : equiper()
    const large=central(MONDE.st[k]);
    for(const d of[-12,9])abri(gameState.aller,s+d,cd,large?large/2-1.7:o,st.n,decor);
    const autre=MONDE.st2&&MONDE.st2[LIGNE.stops.length-1-k],sr=autre?autre[0]:versRetour(s);
    if(!(large&&central(autre)))for(const d of[-10,11])abri(gameState.retour,sr+d,autre?autre[1]:cd,central(autre)?central(autre)/2-1.7:o,st.n,decor);
    if(!large)for(let d=-22;d<22;d+=2){ // garde-corps noir au fond du quai
      const a=point(s+d,VOIE+cd*(o+3)),b=point(s+d+2,VOIE+cd*(o+3));
      if((d>-16&&d<-6)||(d>5&&d<15))continue;
      poutre([a.x,a.y+.34,a.z],[a.x,a.y+1.35,a.z],.06,0x17191b);poutre([a.x,a.y+1.35,a.z],[b.x,b.y+1.35,b.z],.06,0x17191b);poutre([a.x,a.y+.8,a.z],[b.x,b.y+.8,b.z],.04,0x17191b);
    }}
  }else if(special==="mediatheque"){ // deux abris face à face, bancs et candélabres (vue satellite)
    const sr=versRetour(s+1.6);
    abri(gameState.aller,s,cd,o,st.n,decor);abri(gameState.retour,sr,cd,o,st.n,decor);
    
    for(const[ch,s0]of[[gameState.aller,s],[gameState.retour,sr]]){
      const en=(d,lat,y)=>{const q=ch.pt(s0+d,cd*lat,y);return[q.x,q.y,q.z];};
      for(const d of[-17,-9,15,23]){const b=en(d,o+2.7,.62),av=ch.pt(s0+d+1).sub(ch.pt(s0+d-1));
        bloc3("plat",b[0],b[1],b[2],.5,.14,1.5,cap(av.normalize()),0x8a4a3c);
        for(const e of[-.55,.55])poutre(en(d+e,o+2.7,.34),en(d+e,o+2.7,.6),.1,0x26292b);}
      for(const d of[-24,19]){poutre(en(d,o+2.9,.34),en(d,o+2.9,4.3),.14,0x3a4245);
        poutre(en(d,o+2.9,4.3),en(d,o+2.2,4.75),.1,0x3a4245);poutre(en(d,o+2.2,4.75),en(d,o+1.5,4.65),.18,0x3a4245);}
    }
  }else{
    for(const d of[-13,10]){const p=point(s+d,VOIE+cd*(o+2.6));
      poutre([p.x,p.y+.34,p.z],[p.x,p.y+3.1,p.z],.1,0x23302c);
      poser(panneau(st.n,3.4,.46,LIGNE_CHOISIE.couleur,"#ffffff"),p.x,p.y+2.85,p.z,cap(tang(s+d))-cd*Math.PI/2,decor);}
  }
  /* signal de station en losange */
  if(L1){const l=point(s+20,VOIE+cd*(o+1.2));poutre([l.x,l.y+.34,l.z],[l.x,l.y+3,l.z],.09,0x23302c);
  poser(new THREE.Mesh(new THREE.PlaneGeometry(.9,.9),new THREE.MeshBasicMaterial({map:losange,transparent:true,side:THREE.DoubleSide})),l.x,l.y+3.35,l.z,cap(tang(s+20)),decor);}
  /* repère d'arrêt de l'avant */
  
  const file=[];
  for(let i=0;i<13;i++){const p=personne(),ds=-20+alea()*40;p.position.copy(point(s+ds,VOIE+cd*(o+.3+alea()*.9),.34));regarder(p,point(s+ds,VOIE),alea());p.userData.ds=p.position.clone();foule.add(p);file.push(p);}
  gameState.attentes.push(file);
});
/* ---------- sens retour : ses quais, ses repères d'arrêt et ses voyageurs ---------- */
export function habitant(){
  const g=new THREE.Group();personnage(g);return g;
}
gameState.sens=1;gameState.cibleGare=0;
export const TABLES={1:{aller:gameState.aller,retour:gameState.retour,sStop:gameState.sStop,cote:gameState.cote,st:MONDE.st,stops:LIGNE.stops,attentes:gameState.attentes}};
(function(){
  const n=LIGNE.stops.length,st2=[],att2=[];
  const sur=(s,cd,o)=>surQuai(gameState.retour.pt(s,cd*o));
  for(let j=0;j<n;j++){
    const k=n-1-j,nom=LIGNE.stops[k].n;let sr=versRetour(gameState.sStop[k]),cd=0,o=2.8;
    /* de quel côté est le quai de ce sens-ci ? */
    for(const c of[1,-1]){for(const x of[1.7,2.1,2.5,3,3.6,4.4,5.2])
      if([-15,-7.5,0,7.5,15].filter(d=>sur(sr+d,c,x)).length>=3){cd=c;o=x;break;}
      if(cd)break;}
    if(cd){   // la rame s'arrête au milieu du quai quand elle en dépasserait
      const la=d=>[1.7,2.2,2.8,3.6,4.4,5.2].some(x=>sur(sr+d,cd,x));
      let z=null;for(let d=0;d<=30&&z===null;d++){if(la(d))z=d;else if(la(-d))z=-d;}
      if(z!==null){let a=z,b=z;while(a>-80&&la(a-1))a--;while(b<80&&la(b+1))b++;if(a>-21||b<21)sr+=(a+b)/2;}
    }
    let quaiAjoute=!cd;if(quaiAjoute)cd=1;
    const reel=MONDE.st2&&MONDE.st2[j];if(reel){[sr,cd,o]=reel;quaiAjoute=false;}   // quai relevé sur la carte pour ce sens
    if(k===iCN){sr=gameState.retour.proche(QUAI_LOIRE[0],QUAI_LOIRE[1],40).s;cd=1;o=1.7;quaiAjoute=false;}
    st2.push([sr,cd,o,quaiAjoute?0:1]);
    const decor=new THREE.Group(),foule=new THREE.Group(),pos=gameState.retour.pt(sr);
    gameState.scene.add(decor,foule);decors.push({g:decor,c:pos,R:600});gens.push({g:foule,c:pos,R:260});
    
    if(quaiAjoute&&L1){for(const d of[-10,11])abri(gameState.retour,sr+d,cd,o,nom,decor);}
    if(k===iCN)demiStation(gameState.retour,sr,cd,o,"Beaujoire / Babinière",decor);
    const cap2=s=>cap(gameState.retour.pt(s+1.5).sub(gameState.retour.pt(s-1.5)).normalize());
    
    if(L1){const l=gameState.retour.pt(sr+20,cd*(o+1.2));poutre([l.x,l.y+.34,l.z],[l.x,l.y+3,l.z],.09,0x23302c);
    poser(new THREE.Mesh(new THREE.PlaneGeometry(.9,.9),new THREE.MeshBasicMaterial({map:losange,transparent:true,side:THREE.DoubleSide})),l.x,l.y+3.35,l.z,cap2(sr+20),decor);}
    const file=[];
    for(let i=0;i<13;i++){const p=habitant(),ds=-20+Math.random()*40,q=gameState.retour.pt(sr+ds,cd*(o+.3+Math.random()*.9),.34);p.position.copy(q);regarder(p,gameState.retour.pt(sr+ds,0),Math.random());p.userData.ds=q.clone();foule.add(p);file.push(p);}
    att2.push(file);
  }
  TABLES[2]={aller:gameState.retour,retour:gameState.aller,sStop:st2.map(a=>a[0]),cote:st2.map(a=>a[1]),st:st2,attentes:att2};
})();
/* arrière-gare de Jamet : le repère où l'on change de cabine */
{const s=gameState.aller.proche(gameState.REPERE_GARE[0],gameState.REPERE_GARE[1],40).s,g=new THREE.Group(),q=gameState.aller.pt(s,1.9);
  g.position.copy(q);g.rotation.y=cap(gameState.aller.pt(s+1.5).sub(gameState.aller.pt(s-1.5)).normalize());
  boite(g,.09,2.6,.09,0,1.3,0,0x222222);
  const a=panneau("STOP",.9,.5,"#ffffff","#c0262d",true);a.position.y=2.85;g.add(a);
  const b=panneau("CHANGEMENT DE CABINE",2.2,.34,"#ffc14d","#111111",true);b.position.y=2.35;g.add(b);
  gameState.scene.add(g);decors.push({g,c:q,R:600});}

await souffle(42,'Branches Beaujoire et Mitterrand…');
/* ---------- branches Beaujoire et François Mitterrand : voies, caténaire, stations ---------- */
export const TOUTES_FILES=[...gameState.attentes,...TABLES[2].attentes];
export const GARES={};
{const A0=TABLES[1],R0=TABLES[2],n=LIGNE.stops.length;
  LIGNE.stops.forEach((st,k)=>{const j=n-1-k,a=A0.st[k],r=R0.st[j];
    GARES[st.n]={A:{reel:a.length>4&&a,p:A0.aller.pt(a[0]),cd:a[1],o:a[2],m:a[3],file:gameState.attentes[k]},R:{reel:MONDE.st2&&MONDE.st2[j],p:R0.aller.pt(r[0]),cd:r[1],o:r[2],m:r[3],file:R0.attentes[j]}};});}
const capCh=(ch,s)=>cap(ch.pt(s+1.5).sub(ch.pt(s-1.5)).normalize());
/* les stations nouvelles présentes sur une voie, dans l'ordre de parcours */
export function arretsSur(ch,cle){
  const l=[];
  for(const[nom,q]of Object.entries(RES.st)){const p=q[cle],v=ch.proche(p[0],p[1],20);if(v)l.push({nom,s:v.s});}
  if(L1)for(const nom of["Haluchère - Batignolles","Croix Bonneau"]){const p=GARES[nom].A.p,v=ch.proche(p.x,p.z,20);if(v)l.push({nom,s:v.s});}
  return l.sort((a,b)=>a.s-b.s);
}
/* revêtement de la plate-forme, tronçon par tronçon, d'après les photos */
/* la partie d'une branche qui lui est propre : ailleurs elle se confond avec la ligne de Babinière, déjà dessinée */
const confondu=(ch,s)=>{const p=ch.pt(s);return[gameState.aller,gameState.retour].some(c=>{const v=c.proche(p.x,p.z,3);if(!v)return false;const q=c.pt(v.s);return Math.hypot(q.x-p.x,q.z-p.z)<.08;});};
function propre(ch){let a=0,b=ch.L;while(a<b&&confondu(ch,a))a+=1;while(b>a&&confondu(ch,b))b-=1;return[Math.max(0,a-1),Math.min(ch.L,b+1)];}
const VERT_V=0x587a38,BALLAST_V=0x85675a,BITUME_V=0x6f6e70,BETON_V=0xa9a49a;
for(const[ch,cle]of[[BR.tA,0],[BR.hR,1],[BR.hA,0],[BR.tR,1]].filter(b=>b[0])){
  const l=arretsSur(ch,cle),sDe=n=>{const x=l.find(a=>a.nom===n);return x?x.s:null;};
  const sHv=sDe("Halvêque"),sBe=sDe("Beaujoire"),sLa=sDe("Lauriers"),sMe=sDe("Mendès France - Bellevue");
  const teinteV=s=>{
    if(sMe!==null&&Math.abs(s-sMe)<65)return BETON_V;
    if(sBe!==null&&Math.abs(s-sBe)<110)return BITUME_V;
    if(sLa!==null&&sMe!==null&&s>Math.min(sLa,sMe)+40&&s<Math.max(sLa,sMe)-40)return BITUME_V;
    if(sHv!==null&&sBe!==null&&s>Math.min(sHv,sBe)-90&&s<Math.max(sHv,sBe))return BALLAST_V;
    return VERT_V;
  };
  const[c0,c1]=propre(ch);
  bande(ch,-1.5,1.5,-.014,teinteV,"lit",c0,c1);
  for(const r of[-.72,.72])bande(ch,r-.05,r+.05,.039,0x3a3c3e,"rail",c0,c1);
  bande(ch,-.035,.035,5.55,0x55585c,"plat",c0,c1,12);
}
/* Lauriers et Romain Rolland : le tram et les voitures partagent la voie. le terre-plein entre les voies porte des plots */
for(const{voie,autre,zones}of PARTAGES)for(const[a,b,qa,qb]of zones)for(let s=a+2;s<b;s+=4){
  const p=voie.pt(s),v=autre.proche(p.x,p.z,9);if(!v)continue;const q=autre.pt(v.s),mx=(p.x+q.x)/2,mz=(p.z+q.z)/2,L=Math.hypot(q.x-p.x,q.z-p.z),ux=(q.x-p.x)/L,uz=(q.z-p.z)/L;
  /* plots ronds, deux rangées à quai quand le terre-plein est assez large */
  for(const o of L>5.4?[-.75,.75]:[0]){const cx=mx+ux*o,cz=mz+uz*o,N=8,rang=[[.3,0],[.22,.13],[0,.19]];
    for(let k=0;k<2;k++)for(let i=0;i<N;i++){const f=(j,[R,y])=>[cx+R*Math.cos(j*6.2832/N),y-.01,cz+R*Math.sin(j*6.2832/N)];
      if(k)tri("plat",f(i+1,rang[1]),f(i,rang[1]),f(i,rang[2]),0x4b4e50);else quad("plat",f(i+1,rang[0]),f(i,rang[0]),f(i,rang[1]),f(i+1,rang[1]),0x3f4244);}}
  /* longues pointes blanches en travers des rails, là où les files rejoignent ou quittent la voie */
  if(s<qa||s>qb){const tx=-uz*.16,tz=ux*.16;
    for(const[w,e]of[[p,-1],[q,1]])tri("passage",[w.x+ux*e*-1.55+tx,.024,w.z+uz*e*-1.55+tz],[w.x+ux*e*-1.55-tx,.024,w.z+uz*e*-1.55-tz],[w.x+ux*e*1.4,.024,w.z+uz*e*1.4],0xe9e9e2);}
}
/* poteaux de caténaire des branches */
for(const[ch,autre]of[[BR.tA,BR.hR],[BR.hA,BR.tR]].filter(b=>b[0])){
  for(let s=18;s<ch.L-4;s+=33){
    if(confondu(ch,s))continue;
    const p0=ch.pt(s),t=ch.pt(s+1.5).sub(ch.pt(s-1.5)).normalize(),v=autre.proche(p0.x,p0.z,12);let e=null;
    if(v){const q=autre.pt(v.s);e=(q.x-p0.x)*-t.z+(q.z-p0.z)*t.x;}
    const entre=e!==null&&Math.abs(e)>2.9&&Math.abs(e)<9,off=entre?e/2:(e!==null&&e<0&&e>=-2.9?e-1.8:e!==null&&e>=0&&e<=2.9?-2.4:-2.4);
    const p=mat_hors_route(ch,s,off,0),b=entre?ch.pt(s,e):p;
    if(!p)continue;
    if(hauteurBati(p.x,p.z))continue;
    poteau(p,()=>{poutre([p.x,p.y,p.z],[p.x,p.y+6.6,p.z],.18,0x2f3a36);
      poutre([p0.x,p0.y+5.9,p0.z],[b.x,b.y+5.9,b.z],.07,0x2f3a36);});
  }
}
/* ---- stations ---- */
function gareNouvelle(chs,pos,nom){
  let ch=null,v=null;for(const c of chs){const r=c.proche(pos[0],pos[1],40);if(r&&(!v||r.d<v.d)){ch=c;v=r;}}
  let sr=v.s,cd=0,o=2.8;
  const sur=(s,c,x)=>surQuai(ch.pt(s,c*x));
  for(const c of[1,-1]){for(const x of[1.7,2.1,2.5,3,3.6,4.4,5.2])
    if([-15,-7.5,0,7.5,15].filter(d=>sur(sr+d,c,x)).length>=3){cd=c;o=x;break;}
    if(cd)break;}
  if(cd){
    const la=d=>[1.7,2.2,2.8,3.6,4.4,5.2].some(x=>sur(sr+d,cd,x));
    let z=null;for(let d=0;d<=30&&z===null;d++){if(la(d))z=d;else if(la(-d))z=-d;}
    if(z!==null){let a=z,b=z;while(a>-80&&la(a-1))a--;while(b<80&&la(b+1))b++;if(a>-21||b<21)sr+=(a+b)/2;}
  }
  const quaiAjoute=!cd;if(quaiAjoute)cd=1;
  const decor=new THREE.Group(),foule=new THREE.Group(),p0=ch.pt(sr);
  gameState.scene.add(decor,foule);decors.push({g:decor,c:p0,R:600});gens.push({g:foule,c:p0,R:260});
  
  
  const en=(d,lat,y)=>{const p=ch.pt(sr+d,cd*lat,y);return[p.x,p.y,p.z];};
  const nomme=(d,lat,y)=>{const t=en(d,lat,y);if(distVoie(t[0],t[2])<1.6)return;poser(panneau(nom,3.4,.44,LIGNE_CHOISIE.couleur,"#ffffff"),t[0],t[1],t[2],capCh(ch,sr+d)-cd*Math.PI/2,decor);};
  const autreVoie=(d,lat)=>{const p=ch.pt(sr+d,cd*lat);return RESEAU.some(c=>{if(c===ch)return false;const r=c.proche(p.x,p.z,1.7);return !!r;});};
  const mats=(ds,lat,h,col,e)=>{for(const d of ds){if(autreVoie(d,lat))continue;poteau(ch.pt(sr+d,cd*lat,.34),()=>poutre(en(d,lat,.34),en(d,lat,h),e,col));}};
  const gardeCorps=lat=>{for(let d=-22;d<22;d+=2){if((d>-16&&d<-6)||(d>5&&d<15))continue;const a=en(d,lat,.34),b=en(d+2,lat,.34);
    poutre(a,[a[0],a[1]+1,a[2]],.06,0x17191b);poutre([a[0],a[1]+1,a[2]],[b[0],b[1]+1,b[2]],.06,0x17191b);poutre([a[0],a[1]+.5,a[2]],[b[0],b[1]+.5,b[2]],.04,0x17191b);}};
  if(nom==="Mendès France - Bellevue"){ /* toits sombres ondulés, forêt de grands mâts clairs, jardinières et pins */
    const haut=d=>3.15+.32*Math.sin(d*.75);
    for(let d=-18;d<18;d+=1.5){
      quad("plat",en(d,o+.8,haut(d)),en(d,o+2.7,haut(d)+.12),en(d+1.5,o+2.7,haut(d+1.5)+.12),en(d+1.5,o+.8,haut(d+1.5)),0x2b2f33);
      poutre(en(d,o+.8,haut(d)),en(d+1.5,o+.8,haut(d+1.5)),.14,0x1c1f22);}
    for(let d=-16;d<=16;d+=8){poutre(en(d,o+2.5,.34),en(d,o+2.5,haut(d)+.1),.14,0x1c1f22);poutre(en(d,o+2.5,haut(d)),en(d,o+.9,haut(d)-.05),.1,0x1c1f22);}
    mats([-24,-17,-10,-3,4,11,18,25],o+3.1,8.6,0xb9bfc3,.13);
    for(const d of[-9,9]){const b=en(d,o+1.9,.62);bloc3("plat",b[0],b[1],b[2],.45,.1,2.4,capCh(ch,sr+d),0x8a5a34);}
    for(const d of[-22,22]){if(autreVoie(d,o+3.4))continue;const b=en(d,o+3.4,.75);bloc3("plat",b[0],b[1],b[2],1.1,.8,3.4,capCh(ch,sr+d),0x55585c);bloc3("plat",b[0],b[1]+.65,b[2],.9,.55,3.1,capCh(ch,sr+d),0x3f6b2f);}
    for(const d of[-31,31]){const b=en(d,o+6.2,.34);if(autreVoie(d,o+6.2)||surQuai({x:b[0],z:b[2]})||enRoute(b[0],b[2],1))continue;tour(b[0],b[2],.3,.24,0,3,0x6a4a33,8);
      for(let i=0;i<4;i++)tour(b[0],b[2],2.6-i*.45,.3,2.6+i*1.3,4.6+i*1.3,0x2f5230,10);}
    nomme(0,o+2.35,2.5);gardeCorps(o+3);
  }else if(nom==="François Mitterrand"||nom==="Schoelcher"){ /* abris à sous-face en bois, grands mâts gris */
    for(const d0 of[-13,4]){
      quad("plat",en(d0,o+.7,3.05),en(d0,o+2.8,3.25),en(d0+9,o+2.8,3.25),en(d0+9,o+.7,3.05),0x2d3236);
      quad("plat",en(d0,o+.75,2.96),en(d0,o+2.75,3.16),en(d0+9,o+2.75,3.16),en(d0+9,o+.75,2.96),0xa9773f);
      for(const d of[d0+.5,d0+4.5,d0+8.5])poutre(en(d,o+2.4,.34),en(d,o+2.4,3.2),.13,0x8d9499);
      quad("verre",en(d0+.6,o+2.5,.55),en(d0+8.4,o+2.5,.55),en(d0+8.4,o+2.5,2.3),en(d0+.6,o+2.5,2.3),0xa8c8d8);
      const b=en(d0+4.5,o+2.15,.8);bloc3("plat",b[0],b[1],b[2],.4,.08,3.4,capCh(ch,sr+d0+4.5),0x8a5a34);
      nomme(d0+4.5,o+1.1,2.62);
    }
    mats([-22,-1,22],o+3.2,9,0x8d9499,.2);gardeCorps(o+3.1);
  }else{
    for(const d of[-12,9])abri(ch,sr+d,cd,o,nom,decor);
    gardeCorps(o+3);
    if(nom==="Beaujoire"){
      mats([-24,0,24],o+3.3,7.6,0x1f2a26,.17);
      for(const d of[-24,0,24])for(const k of[-.5,.5]){const b=en(d+k,o+3.3,7.6);bloc3("plat",b[0],b[1],b[2],.3,.2,.5,capCh(ch,sr+d),0x2a3330);}
      const k=en(27,o+3.6,1.55);if(!hauteurBati(k[0],k[2])&&!autreVoie(27,o+3.6)){const y=capCh(ch,sr+27);
        bloc3("plat",k[0],k[1],k[2],2.6,2.6,6,y,0x17191c);bloc3("plat",k[0],k[1]+.55,k[2],2.66,.7,4.6,y,0x6f8794);bloc3("plat",k[0],k[1]+1.35,k[2],2.8,.16,6.3,y,0x2a2e33);}
    }
    if(nom==="Romanet"){ /* lampadaires courbes vert sombre */
      for(const d of[-24,-8,8,24]){if(autreVoie(d,o+3.2))continue;
        poutre(en(d,o+3.2,.34),en(d,o+3.2,5),.15,0x1f3b30);poutre(en(d,o+3.2,5),en(d,o+2.5,5.6),.12,0x1f3b30);poutre(en(d,o+2.5,5.6),en(d,o+1.5,5.45),.12,0x1f3b30);
        const b=en(d,o+1.5,5.36);bloc3("plat",b[0],b[1],b[2],.5,.14,.3,capCh(ch,sr+d),0x1f3b30);}
      mats([-30,30],o+3,8.4,0x17191b,.19);
    }
  }
  /* losange de station, repère d'arrêt de l'avant */
  const l=en(20,o+1.2,.34);poutre(l,[l[0],3,l[2]],.09,0x23302c);
  poser(new THREE.Mesh(new THREE.PlaneGeometry(.9,.9),new THREE.MeshBasicMaterial({map:losange,transparent:true,side:THREE.DoubleSide})),l[0],3.35,l[2],capCh(ch,sr+20),decor);
  
  const file=[];
  for(let i=0;i<13;i++){const p=habitant(),ds=-20+Math.random()*40,q=ch.pt(sr+ds,cd*(o+.3+Math.random()*.9),.34);p.position.copy(q);regarder(p,ch.pt(sr+ds,0),Math.random());p.userData.ds=q.clone();foule.add(p);file.push(p);}
  TOUTES_FILES.push(file);
  return{p:ch.pt(sr),cd,o,m:quaiAjoute?0:1,file,nouvelle:true};
}
for(const[nom,q]of Object.entries(RES.st))GARES[nom]={A:gareNouvelle([BR.hA,BR.tA],q[0],nom),R:gareNouvelle([BR.hR,BR.tR],q[1],nom)};
/* revêtement des quais : enrobé, sauf où une photo montre autre chose */
const solQuai=nom=>(LIEUX.solQuais||{})[nom]||0x77766f;
/* ---------- des quais identiques à tous les arrêts ---------- */
(function(){
  const DEDANS=1.5,anciens=quais.splice(0),poses=[],axes=[];
  /* abri à toit vert, comme à Commerce, posé sur le quai */
  function abriVert(ch,s,cd,groupe,nom){
    const en=(d,l,y)=>{const p=ch.pt(s+d,cd*l,y);return[p.x,p.y,p.z];};
    quad("plat",en(-4.5,2.5,3.1),en(-4.5,4.9,3.3),en(4.5,4.9,3.3),en(4.5,2.5,3.1),0x3f7f63);
    quad("plat",en(-4.5,2.5,3.02),en(-4.5,4.9,3.22),en(4.5,4.9,3.22),en(4.5,2.5,3.02),0x2e5f4a);
    for(const d of[-4.5,4.5])poutre(en(d,2.5,3.06),en(d,4.9,3.26),.12,0x2e5f4a);
    for(const d of[-4,0,4])poutre(en(d,4.6,.34),en(d,4.6,3.2),.11,0x2a3330);
    quad("verre",en(-4,4.65,.55),en(4,4.65,.55),en(4,4.65,2.4),en(-4,4.65,2.4),0x9fd0bc);
    const b=en(0,4.3,.8),av=ch.pt(s+1).sub(ch.pt(s-1)).normalize();bloc3("plat",b[0],b[1],b[2],.4,.08,4,cap(av),0x2e5f4a);
    const t=en(0,4.5,2.6);poser(panneau(nom,3.4,.46,LIGNE_CHOISIE.couleur,"#ffffff"),t[0],t[1],t[2],cap(av)-cd*Math.PI/2,groupe);
  }
  for(const[nom,g]of Object.entries(GARES))for(const sensQ of["A","R"]){
    const G=g[sensQ];let ch=null,v=null;
    for(const k of(sensQ==="A"?[gameState.aller,BR.hA,BR.tA]:[gameState.retour,BR.hR,BR.tR]).filter(c=>c)){const r=k.proche(G.p.x,G.p.z,6);if(r&&(!v||r.d<v.d)){ch=k;v=r;}}
    if(!ch)continue;
    const cd=G.cd,reel=G.reel;let DEHORS=reel&&reel[6]?reel[6]/2+.06:L1&&/^Gare Nord/.test(nom)?8.4:5.1;const double=L1&&/^(Commerce|Haluch)/.test(nom),L=double?100:54;   // Gare Nord : le quai va jusque sous les corolles
    /* une rue qui traverse coupe le quai : il glisse alors de l'autre côté */
    const barre=t=>{let n=0;for(let l=1.75;l<DEHORS;l+=.5){const p=ch.pt(v.s+t,cd*l);if(enRoute(p.x,p.z,0))n++;}return n>=4;};
    let a=-L/2,b=L/2;
    for(let t=-L/2;t<=0;t++)if(barre(t))a=t+1;
    for(let t=L/2;t>=0;t--)if(barre(t))b=t-1;
    if(a>-L/2){const c=a+L;while(b<c&&!barre(b+1))b++;}
    if(b<L/2){const c=b-L;while(a>c&&!barre(a-1))a--;}
    let s0=v.s+a,s1=v.s+b;                               // et il reste entier au terminus
    if(reel){s0=reel[0]+reel[4];s1=reel[0]+reel[5];}
    if(s0<0){s1=Math.min(ch.L,s1-s0);s0=0;}
    if(s1>ch.L){s0=Math.max(0,s0-(s1-ch.L));s1=ch.L;}
    if(!L1&&!(reel&&reel[6]))DEHORS=largeurQuai(ch,s0,s1,cd,nom,sensQ);
    const S=[];for(let s=s0;s<s1;s+=2)S.push(s);S.push(s1);
    const pt=(s,l,y)=>{const p=ch.pt(s,cd*l,y);return[p.x,p.y,p.z];};
    const ring=S.map(s=>pt(s,DEDANS,0)).concat(S.slice().reverse().map(s=>pt(s,DEHORS,0))).map(p=>[p[0],p[2]]);
    poses.push([ring]);for(const s of S)axes.push(ch.pt(s,cd*3.3));
    /* l'avant de la rame s'arrête à 5 m du bout du quai, dans le sens de marche */
    { const bout=nom==="Chantiers Navals"?Math.min(ch.L,v.s+27):s1,avant=Math.min(bout-5,ch.L-7),centre=avant-DEMI,delta=centre-v.s;
      G.p=ch.pt(centre);
      for(const p of G.file){const d=p.userData.ds,q=ch.proche(d.x,d.z,6);if(!q)continue;const n=ch.pt(Math.max(bout-53,Math.min(bout-1,q.s+delta)),cd*q.d,.34);d.copy(n);p.position.copy(n);}
      const m=ch.pt(avant,cd*1.7),r=new THREE.Group(),g2=new THREE.Group();r.position.copy(m);r.rotation.y=cap(ch.pt(avant+1.5).sub(ch.pt(avant-1.5)).normalize());
      boite(r,.08,2,.08,0,1.3,0,0x222222);const h=panneau("STOP",.8,.45,"#ffc14d","#111111",true);h.position.y=2.4;r.add(h);g2.add(r);gameState.scene.add(g2);decors.push({g:g2,c:m,R:600}); }
    if(nom!=="Chantiers Navals"){                        // ses deux demi-stations dessinent déjà leur quai
      for(let i=1;i<S.length;i++){const p=S[i-1],q=S[i],col=L1?0xb1ada4:solQuai(nom);
        const bandeQ=(l0,l1,y,c)=>quad("aire",pt(p,l0,y),pt(p,l1,y),pt(q,l1,y),pt(q,l0,y),c);
        bandeQ(DEDANS,DEHORS,.34,col);bandeQ(DEDANS,DEDANS+.3,.356,0xffffff);L1?bandeQ(DEDANS+.45,DEDANS+.9,.355,0x5d6164):bandeQ(DEDANS+.4,DEDANS+.8,.355,0xe2dfd4);if(!reel||!reel[6])bandeQ(DEHORS-.2,DEHORS,.355,0xd6d2c8);
        for(const l of[DEDANS,DEHORS])quad("plat",pt(p,l,0),pt(q,l,0),pt(q,l,.34),pt(p,l,.34),0x8f8b82);}
      for(const s of[s0,s1])quad("plat",pt(s,DEDANS,0),pt(s,DEHORS,0),pt(s,DEHORS,.34),pt(s,DEDANS,.34),0x8f8b82);
    }
    if(!L1){const rang=LIGNE.stops.findIndex(x=>x.n===nom),autre=GARES[nom].A.reel,central=!!(reel&&reel[6]);
      if(!(central&&sensQ==="R"&&autre&&autre[6])){const decor=new THREE.Group();gameState.scene.add(decor);decors.push({g:decor,c:ch.pt((s0+s1)/2),R:600});
        equiper({ch,cd,s0,s1,dehors:DEHORS,nom,sens:sensQ,central,groupe:decor,rang});}}
    if(double){                                          // quais de deux rames : des abris tout du long
      const decor=new THREE.Group();gameState.scene.add(decor);decors.push({g:decor,c:ch.pt(v.s),R:600});
      if(/^Commerce/.test(nom))for(const d of[-36,-13,13,36])abriVert(ch,v.s+d,cd,decor,nom);
      else for(const d of[-36,-14,10,32])abri(ch,v.s+d,cd,G.o,nom,decor);
    }
  }
  /* les quais de la carte loin du tram (bus, gare) restent */
  const loin=p=>axes.every(q=>Math.hypot(p[0]-q.x,p[1]-q.z)>9);
  const gene=r=>{const xs=r.map(p=>p[0]),zs=r.map(p=>p[1]),x0=Math.min(...xs),x1=Math.max(...xs),z0=Math.min(...zs),z1=Math.max(...zs);
    for(let x=x0;x<=x1;x+=.7)for(let z=z0;z<=z1;z+=.7)if(dans(r,x,z)&&enRoute(x,z,0))return true;
    return RESEAU.some(c=>c.proche((x0+x1)/2,(z0+z1)/2,45));};
  for(const q of anciens)if(q[0].every(loin)&&!gene(q[0])){const c=centre(q[0]),dy=talus(c[0],c[1]);surfacePlane("aire",q,.34+dy,0xb1ada4);for(const r of q)parois("plat",r,dy,.34+dy,0xaaa59a);poses.push(q);}
  quais.push(...poses);
  lesToits(L1?c=>axes.some(q=>Math.hypot(c[0]-q.x,c[1]-q.z)<13):(c,code)=>abriPose(code));
})();
/* panneau de changement de cabine à l'arrière-gare François Mitterrand */
if(RES.gare){const ch=BR.tA,s=ch.proche(RES.gare[0],RES.gare[1],40).s,g=new THREE.Group(),q=ch.pt(s,1.9);
  g.position.copy(q);g.rotation.y=capCh(ch,s);
  boite(g,.09,2.6,.09,0,1.3,0,0x222222);
  const a=panneau("STOP",.9,.5,"#ffffff","#c0262d",true);a.position.y=2.85;g.add(a);
  const b=panneau("CHANGEMENT DE CABINE",2.2,.34,"#ffc14d","#111111",true);b.position.y=2.35;g.add(b);
  gameState.scene.add(g);decors.push({g,c:q,R:600});}
