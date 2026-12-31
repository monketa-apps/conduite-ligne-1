/* cabine de la Citadis modelée dans Blender : ce qui bouge, s'affiche ou se touche, posé sur le pupitre de la voiture avant, et les écrans du salon
   positions relevées dans modeles/citadis/source (repère de la voiture) */
import {gameState} from "./state.js";
import {LIGNE_CHOISIE} from "./lignes.js";
import {LIGNE} from "./donnees.js";
import {THREE,V} from "./outils.js";
import {INFOS,nezCitadis} from "./tram.js";
import {marque} from "./city-trace.js";
import {E,limite,ouvrir} from "./tram-conduite.js";
import {ecran,retro} from "./tram-cabine.js";
import {CACHE,zone,clic,gong,cadrer} from "./tram-tfs-cabine.js";

const OEIL=V(-.12,1.74,-2.12),Z0=3.7845;                                  // yeux du conducteur ; milieu de la voiture dans le fichier
/* cadre posé sur le pupitre : point, vers la droite, vers le bas, vers le conducteur */
function cadre(g,p,x,y,n,h){
  const c=new THREE.Group(),N=V(...n);c.matrix.makeBasis(V(...x),V(...y).negate(),N);c.quaternion.setFromRotationMatrix(c.matrix);c.position.set(p[0],p[1],p[2]-Z0).addScaledVector(N,h);g.add(c);return c;
}
const ENTETE="#051a38",FOND="#0a2a5a",VERT="#35d07f",JAUNE="#ffe27a",CIEL="#9fe3ff",PASSE="#5d7597";
const heure=()=>new Date().toLocaleTimeString("fr-FR",{hour:"2-digit",minute:"2-digit"});
const minutes=k=>{const s=LIGNE.stops,p=Math.max(0,E.k-1),t=(s[k].t-s[p].t)/60;return Math.max(1,Math.round(t));};
/* écrans du salon, dans l'image de 4096 × 2560 : plan de la ligne (haut), prochain arrêt (milieu), heure des valideurs (bas) */
function plan(x){
  const noms=gameState.noms,n=noms.length,k=E.k,couleur=LIGNE_CHOISIE.n===1?VERT:LIGNE_CHOISIE.couleur;
  x.textBaseline="middle";const ecrire=(t,X,Y,s,c,al="left",g=700)=>{x.fillStyle=c;x.font=g+" "+s+"px Arial,sans-serif";x.textAlign=al;x.fillText(t,X,Y);};
  const rond=(X,Y,r,c)=>{x.beginPath();x.arc(X,Y,r,0,7);x.fillStyle=c;x.fill();x.lineWidth=8;x.strokeStyle=FOND;x.stroke();},trait=(a,b,Y,e,c)=>{x.fillStyle=c;x.fillRect(a,Y-e/2,b-a,e);};
  for(const o of[0,1024]){x.fillStyle=FOND;x.fillRect(0,o,4096,1024);x.fillStyle=ENTETE;x.fillRect(0,o,4096,190);
    x.beginPath();x.arc(123,o+95,73,0,7);x.fillStyle=couleur;x.fill();ecrire(String(LIGNE_CHOISIE.n),123,o+101,118,LIGNE_CHOISIE.n===1?"#04140b":"#fff","center");
    ecrire(noms[n-1],240,o+101,108,"#fff");ecrire(heure(),4046,o+101,108,CIEL,"right");}
  /* toute la ligne, noms en biais */
  const X=i=>110+i*3420/(n-1),Y=880;trait(X(0),X(k),Y,26,PASSE);trait(X(k),X(n-1),Y,26,couleur);
  noms.forEach((t,i)=>{const fort=i===k||i===n-1;rond(X(i),Y,fort?34:22,i===k?JAUNE:i<k?PASSE:"#fff");
    x.save();x.translate(X(i)+6,Y-48);x.rotate(-52*Math.PI/180);let s=fort?70:62;do x.font=(fort?700:400)+" "+s+"px Arial,sans-serif";while(x.measureText(t).width>780&&--s>30);ecrire(t,14,0,s,i===k?JAUNE:i<k?"#7f97ba":"#fff","left",fort?700:400);x.restore();});
  /* prochain arrêt et suivants */
  const o=1024,quai=E.portes;ecrire(quai?"Arrêt":k===n-1?"Terminus":"Prochain arrêt",60,o+300,88,"#9fb4d6","left",400);let s=240;do x.font="700 "+s+"px Arial,sans-serif";while(x.measureText(noms[k]).width>3300&&--s>80);ecrire(noms[k],55,o+480,s,JAUNE);
  if(!quai)ecrire(minutes(k)+" min",4040,o+480,170,"#fff","right");
  const suite=[];for(let i=k-1;i<=Math.min(k+4,n-1);i++)suite.push(i);const place=j=>320+j*572,fin=k+4<n-1;
  if(k>0)trait(place(0),place(1),o+740,34,PASSE);trait(place(1),place(suite.length-1),o+740,34,couleur);
  if(fin)for(let j=0;j<6;j++){x.beginPath();x.arc(place(5)+60+j*98,o+740,9,0,7);x.fillStyle=couleur;x.fill();}
  const arret=(i,px)=>{if(i<0)return;const p=i<k;rond(px,o+740,40,p?PASSE:i===k?JAUNE:"#fff");let t=noms[i].split(" - ")[0].replace("François ","F. "),q=66;do x.font="700 "+q+"px Arial,sans-serif";while(x.measureText(t).width>560&&--q>30);ecrire(t,px,o+852,q,p?"#7f97ba":"#fff","center");if(!p&&!(quai&&i===k))ecrire(minutes(i)+" min",px,o+942,60,CIEL,"center",400);};
  suite.forEach((i,j)=>arret(i,place(j)));if(fin)arret(n-1,3800);
  x.fillStyle="#0b1420";x.fillRect(90,2480,260,64);ecrire(heure(),220,2514,56,CIEL,"center");
}
let modeles=[],vu="";
export function annoncer(l){if(l)modeles=l,vu="";
  const cle=[gameState.noms.join(),E.k,!!E.portes,heure()].join();if(cle===vu||!modeles.length)return;vu=cle;
  for(const{tex}of modeles){const c=tex.ecran.image,x=c.getContext("2d");x.save();x.scale(c.width/4096,c.height/2560);plan(x);x.restore();tex.ecran.needsUpdate=true;}}

/* cadrans sans aiguille : la vraie est posée dessus */
const CADRANS=[{p:[[.1115,1.1413,.7296],[.9914,0,.1311],[-.0405,-.9512,.3059],[-.1247,.3086,.943]],fond:"#8a8069",u:"bar",max:16,v:()=>.52-.05*Math.max(0,-E.cmd)},
  {p:[[.2143,1.1255,.7549],[.9579,0,.2872],[-.0886,-.9512,.2956],[-.2731,.3086,.9111]],fond:"#7f8483",u:"V",max:1000,v:()=>.765-.05*Math.max(0,E.cmd)*Math.min(1,E.v/4)},
  {p:[[.1885,1.0286,.7804],[.9695,0,.2451],[-.0756,-.9512,.2992],[-.2331,.3086,.9222]],fond:"#7f8483",u:"km/h",max:80,v:()=>Math.min(80,E.v*3.6)/80}];
function plaque({fond,u,max}){
  const c=document.createElement("canvas");c.width=c.height=256;const x=c.getContext("2d");x.scale(.25,.25);x.fillStyle=fond;x.fillRect(0,0,1024,1024);x.strokeStyle=x.fillStyle="#1b1c1d";x.textAlign="center";x.textBaseline="middle";
  for(let i=0;i<=40;i++){const a=(135+i*6.75)*Math.PI/180,g=i%5===0;x.lineWidth=g?16:7;x.beginPath();x.moveTo(512+Math.cos(a)*490,512+Math.sin(a)*490);x.lineTo(512+Math.cos(a)*(g?400:440),512+Math.sin(a)*(g?400:440));x.stroke();
    if(g){x.font="400 84px Arial";x.fillText(max*i/40,512+Math.cos(a)*318,512+Math.sin(a)*318);}}
  x.font="400 84px Arial";x.fillText(u,512,730);const t=new THREE.CanvasTexture(c);t.anisotropy=8;return t;
}
const TOUCHES=[["Auto","auto"],["Temps","tps"],["Aide","aide"],["Vue","cam"],["−",cadrer(-6)],["+",cadrer(6)]];
export function creerPoste(r){
  const groupe=new THREE.Group();groupe.position.copy(OEIL);groupe.visible=false;r.mods[0].add(groupe);
  const pupitre=new THREE.Group();pupitre.position.copy(OEIL).negate();groupe.add(pupitre);
  /* cadrans : le disque est plus haut dans l'Éco, dont le pupitre a de plus grosses facettes */
  const cadrans=CADRANS.map(q=>{const g=cadre(pupitre,...q.p,0),d=new THREE.Group();g.add(d);d.add(new THREE.Mesh(new THREE.CircleGeometry(.036,40),new THREE.MeshLambertMaterial({map:plaque(q)})));
    const a=new THREE.Group();a.position.z=.0012;d.add(a);const tige=new THREE.Mesh(new THREE.PlaneGeometry(.0022,.036),new THREE.MeshBasicMaterial({color:0xd8402a}));tige.position.y=.0125;a.add(tige,new THREE.Mesh(new THREE.CircleGeometry(.0034,16),new THREE.MeshBasicMaterial({color:0x17191b})));
    return{d,a,v:q.v};});
  /* caméras latérales : images filmées, en direct */
  const camera=(p,w,h,cible)=>{const g=new THREE.PlaneGeometry(w,h),u=g.attributes.uv,k=(1-w/h/.8)/2;for(let i=0;i<4;i++)u.setX(i,u.getX(i)?k:1-k);cadre(pupitre,...p,.0135).add(new THREE.Mesh(g,new THREE.MeshBasicMaterial({map:cible.texture})));};   // image retournée, comme un rétroviseur
  camera([[-.4241,1.081,.7399],[.9998,0,-.0223],[.0069,-.9512,.3085],[.0212,.3086,.951]],.125,.199,retro.g);camera([[.3954,1.0836,.8838],[.7257,0,.688],[-.2123,-.9512,.224],[-.6544,.3086,.6903]],.133,.2055,retro.d);
  /* terminal tactile */
  const L=.262,H=.1965,lcd=ecran(L,H,1024,768),term=cadre(pupitre,[-.1353,1.0758,.7396],[1,0,.0051],[-.0016,-.9512,.3086],[-.0048,.3086,.9512],.0175);lcd.t.minFilter=THREE.LinearMipmapLinearFilter;lcd.t.anisotropy=8;term.add(lcd.m);
  TOUCHES.forEach(([,f],i)=>zone(term,(-.5+(24+i*164+78)/1024)*L,(.5-(646+46)/768)*H,.003,156/1024*L,100/768*H,typeof f==="string"?clic(f):f));
  let dessin="";
  function afficher(){
    const n=gameState.noms,k=E.k,d=Math.max(0,Math.round(E.manoeuvre?gameState.cibleGare-E.s:marque(k)-E.s)),kmh=Math.round(E.v*3.6),lim=Math.round(limite(E.s)),ouv=E.ouv>.05,ecart=document.getElementById("ecart").textContent,tps=document.getElementById("tps").textContent.replace("Temps ","");
    const cle=[n[k],n.length,d,kmh,lim,ouv,E.portes,ecart,tps,E.auto,E.score,E.urg,heure()].join();if(cle===dessin)return;dessin=cle;
    const x=lcd.x,e=(t,X,Y,s,c,al="left",m=9999)=>{x.fillStyle=c;x.textAlign=al;x.textBaseline="alphabetic";let q=s;do x.font="700 "+q+"px 'Barlow Condensed',Arial";while(x.measureText(t).width>m&&--q>12);x.fillText(t,X,Y);};
    x.fillStyle="#0b0e11";x.fillRect(0,0,1024,768);x.fillStyle="#1a2026";x.fillRect(0,0,1024,78);x.fillStyle=LIGNE_CHOISIE.couleur;x.fillRect(0,0,14,78);
    e("Ligne "+LIGNE_CHOISIE.n+"  ·  "+n[n.length-1],34,56,48,"#e9edef","left",760);e(heure(),996,56,48,"#c3ccd2","right");
    e(E.manoeuvre?"Arrière-gare":E.portes?"À quai":"Prochain arrêt",32,128,36,"#8b979f");e(n[k],32,200,74,"#f3f5f6","left",640);e(ouv?"PORTES OUVERTES":d+" m",32,262,50,ouv?"#ffb02e":"#7fd29a");e(ecart,32,312,36,"#aab4bb","left",600);
    e(String(kmh),850,228,150,kmh>lim+3?"#ff6b57":"#fff","right");e("km/h",862,228,40,"#8b979f");
    x.beginPath();x.arc(900,294,46,0,7);x.fillStyle="#fff";x.fill();x.lineWidth=11;x.strokeStyle="#d5261c";x.stroke();e(String(lim),900,312,50,"#111","center");
    x.fillStyle="#2a3238";x.fillRect(32,356,960,3);const p=Math.max(0,Math.min(k-1,n.length-5)),nb=Math.min(5,n.length);
    x.fillStyle="#59656d";x.fillRect(90,420,(nb-1)*211,7);x.fillStyle="#7fd29a";x.fillRect(90,420,Math.max(0,Math.min(nb-1,k-p-(E.portes?0:.5)))*211,7);
    for(let i=0;i<nb;i++){const X=90+i*211,q=p+i;x.beginPath();x.arc(X,423,15,0,7);x.fillStyle=q<k?"#7fd29a":q===k?"#ffb02e":"#0b0e11";x.fill();x.lineWidth=5;x.strokeStyle="#e9edef";x.stroke();e(n[q].split(" - ")[0],X,480,34,q===k?"#ffb02e":"#c3ccd2","center",196);}
    e(E.urg?"FREINAGE D'URGENCE":E.auto?"Pilote automatique":"Conduite manuelle",32,566,40,E.urg?"#ff6b57":"#aab4bb");e("Rame "+INFOS.citadis.num+"  ·  "+E.score+" pts",992,566,40,"#aab4bb","right");
    TOUCHES.forEach(([t],i)=>{const X=24+i*164,on=i===0&&E.auto;x.fillStyle=on?"#1f5a3a":"#1b2127";x.beginPath();x.roundRect(X,642,156,100,12);x.fill();x.lineWidth=3;x.strokeStyle=on?"#7fd29a":"#48545d";x.stroke();e(i===1?"Temps "+tps:t,X+78,i>3?714:706,i>3?66:42,"#eef2f4","center",146);});
    lcd.t.needsUpdate=true;
  }
  /* tablette de droite : portes, gong et coup-de-poing, à leur place gravée */
  const TN=V(-.02,1,.07).normalize(),tablette=(a,b)=>{const x=.315+.503*a+.864*b,z=1.07+.864*a-.503*b;return[x,.932-.07*(z-1.1)+.02*(x-.4),z];};
  const poser=(a,b,h,c,f)=>zone(cadre(pupitre,tablette(a,b),[.864,.0173,-.503],[.503,-.05,.864],TN.toArray(),h),0,0,0,c,c,f);
  for(const b of[0,.047,.094])poser(0,b,.013,.045,ouvrir);poser(.05,0,.013,.045,gong);poser(.355,.078,.05,.085,clic("urg"));
  /* manette : poussée vers l'avant (traction), tirée (frein) */
  const prise=new THREE.Mesh(new THREE.BoxGeometry(.15,.2,.17),CACHE);prise.position.y=.09;
  /* essuie-glace : le balai reste droit et suit le bout du bras, qui tourne autour de son pied, le long du pare-brise bombé */
  const PIED=[-.395,1.165],BOUT=[-.80,1.95],R=Math.hypot(BOUT[0]-PIED[0],BOUT[1]-PIED[1]);let u0=null,lame=null,manette=null;
  return{groupe,prise,oeil:OEIL,accroche:V(0,1.27,-3.0),pluie:[-.06,.5,1],
    brancher(M){manette=r.manette;prise.removeFromParent();manette.add(prise);for(const c of cadrans)c.d.position.z=M.fichier==="eco"?.0165:.0092;
      lame?.dispose();lame=r.essuie.geometry.clone();lame.userData.base=lame.attributes.position.array.slice();r.essuie.geometry=lame;r.essuie.frustumCulled=false;u0=null;},
    montrer(oui){groupe.visible=oui;r.pare.visible=!oui;},                    // vue de la cabine, la vitre teintée assombrirait la voie
    maj(cmd){manette.rotation.x=-cmd*.4;if(gameState.image%15===0)annoncer();if(!groupe.visible)return;for(const c of cadrans)c.a.rotation.z=(135-270*c.v())*Math.PI/180;afficher();},
    essuyer(x){
      const cx=BOUT[0]+(.5-x/1.03)*(.40-BOUT[0]);if(cx===u0)return;u0=cx;
      const p=lame.attributes.position,b=lame.userData.base,dx=cx-BOUT[0],dy=Math.sqrt(Math.max(0,R*R-(cx-PIED[0])**2))-(BOUT[1]-PIED[1]);
      for(let i=0;i<p.count;i++){const X=b[i*3],Y=b[i*3+1],w=Math.max(0,Math.min(1,(PIED[0]-.03-X)/(PIED[0]-.03-BOUT[0]))),nx=X+w*dx,ny=Y+w*dy;p.setXYZ(i,nx,ny,b[i*3+2]+nezCitadis(nx,ny)-nezCitadis(X,Y));}
      p.needsUpdate=true;
    }};
}
