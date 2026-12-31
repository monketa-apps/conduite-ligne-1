/* caméra, commandes et affichage à l'écran */
import {gameState} from "./state.js";
import {LIGNE_CHOISIE} from "./lignes.js";
import {THREE,$,V} from "./outils.js";
import {LIGNE} from "./donnees.js";
import {DEMI,VOIE,point,tang,cap,marque} from "./city-trace.js";
import {hauteurBati} from "./city-batiments.js";
import {haies,couronnes,signaux} from "./city-arbres.js";
import {MODS} from "./tram.js";
import {E,VUES,limite,dire,partir,ouvrir} from "./tram-conduite.js";
import {cab,poste,lampeCab,manip,NOMS_ZOOM,format,cadrage,angle,garderAngle,placerMiroirs,majEcrans,majRetros,toucher,saisir,montrerCabine,posteModele} from "./tram-cabine.js";

Object.assign(gameState,{cadrer});   // appelées aussi par les modules chargés avant celui-ci


/* ---------- caméra ---------- */
let lacet=.3,tang2=.3,recul=34,pince=0;
export const doigts=new Map(),cv=$("v");
cv.addEventListener("pointerdown",e=>{prise=doigts.size===0&&VUES[gameState.vue]==="conducteur"&&saisir(e.clientX,e.clientY)?{id:e.pointerId,y:e.clientY,cmd:E.cmd}:prise;depart=[e.clientX,e.clientY];doigts.set(e.pointerId,[e.clientX,e.clientY]);cv.setPointerCapture(e.pointerId)});
cv.addEventListener("pointermove",e=>{
  const a=doigts.get(e.pointerId);if(!a)return;
  if(prise?.id===e.pointerId){if(E.auto)commandes(false);E.urg=false;E.cmd=Math.max(-1,Math.min(1,prise.cmd+(prise.y-e.clientY)/(innerHeight*.2)));$("levier").value=Math.round(E.cmd*100);return;}
  if(doigts.size===1&&VUES[gameState.vue]==="conducteur"){tete=Math.max(-2.7,Math.min(2.7,tete+(e.clientX-a[0])*.005));incl=Math.max(-1.1,Math.min(.6,incl+(e.clientY-a[1])*.004));}
  else if(doigts.size===1){lacet-=(e.clientX-a[0])*.006;tang2=Math.max(.02,Math.min(1.3,tang2+(e.clientY-a[1])*.004));}
  doigts.set(e.pointerId,[e.clientX,e.clientY]);
  if(doigts.size===2){const [p,q]=[...doigts.values()],d=Math.hypot(p[0]-q[0],p[1]-q[1]);if(pince)recul=Math.max(10,Math.min(120,recul*pince/d));pince=d;}
});
for(const t of["pointerup","pointercancel"])cv.addEventListener(t,e=>{doigts.delete(e.pointerId);pince=0;if(prise?.id===e.pointerId)prise=null;});
cv.addEventListener("pointerup",e=>{if(VUES[gameState.vue]==="conducteur"&&depart&&Math.hypot(e.clientX-depart[0],e.clientY-depart[1])<7)toucher(e.clientX,e.clientY);depart=null;});
cv.addEventListener("wheel",e=>{if(VUES[gameState.vue]==="conducteur"){if(e.ctrlKey)return;const d=Math.max(-3,Math.min(3,e.deltaY*(e.deltaMode===1?.66:.02)));gameState.libre[format()]=Math.max(45,Math.min(125,angle()+d));garderAngle();ecrireZoom();return;}recul=Math.max(10,Math.min(120,recul*(1+Math.sign(e.deltaY)*.1)))},{passive:true});
let prise=null;let elev=.3;gameState.sQuai=0;let tete=0;let incl=-.3;gameState.image=0;let depart=null;
export function cadrer(){
  const v=VUES[gameState.vue];
  const enCab=v==="conducteur";montrerCabine(enCab);lampeCab.intensity=enCab?(gameState.cabine==="citadis"?.22:.24)*Math.PI*.65:0;cab.updateWorldMatrix(true,true);poste.getWorldPosition(lampeCab.position);
  gameState.camera.fov=enCab?angle():v==="voyageur"?70:55;gameState.camera.near=enCab?.1:.3;gameState.camera.updateProjectionMatrix();
  if(v==="suivi"){
    const c=point(E.s-14,VOIE,2),k=Math.min(1,Math.max(0,-point(E.s-23).y/2.5)),a=cap(tang(E.s-14))+lacet*(1-k),d=recul*(gameState.camera.aspect<1?1.25:1);
    const vers=(e,t)=>c.y+Math.sin(e)*d*t;
    let e=tang2+Math.max(0,.72-tang2)*k;
    const av=point(E.s-3,VOIE,2),pres=couronnes.filter(q=>Math.abs(q[0]-c.x)<d+6&&Math.abs(q[2]-c.z)<d+6);
    for(;e<1.3;e+=.08){let libre=true;
      for(let t=.15;t<=1.001;t+=.085){const x=c.x+Math.sin(a)*Math.cos(e)*d*t,z=c.z+Math.cos(a)*Math.cos(e)*d*t,y=vers(e,t);if(pres.some(q=>q[1]+q[3]*.9+.6>y&&((q[0]-x)**2+(q[2]-z)**2<(q[3]+1)**2||(q[0]-x-(av.x-c.x)*(1-t))**2+(q[2]-z-(av.z-c.z)*(1-t))**2<(q[3]+1)**2))){libre=false;break;}const h=hauteurBati(c.x+Math.sin(a)*Math.cos(e)*d*t,c.z+Math.cos(a)*Math.cos(e)*d*t);if(h&&h+1.5>vers(e,t)){libre=false;break;}}
      if(libre)break;}
    elev+=(e-elev)*.12;
    gameState.camera.position.set(c.x+Math.sin(a)*Math.cos(elev)*d,c.y+Math.sin(elev)*d,c.z+Math.cos(a)*Math.cos(elev)*d);gameState.camera.lookAt(c);
  }else if(enCab){
    const g=gameState.rame.mods[0];cab.position.copy(g.position);cab.rotation.copy(g.rotation);cab.position.add(V(0,0,-(gameState.rame.MODS[0].len-MODS[0].len)/2).applyEuler(g.rotation));cab.updateMatrixWorld(true);
    if(posteModele())g.updateWorldMatrix(true,false),gameState.camera.position.copy(posteModele().oeil).applyMatrix4(g.matrixWorld);else poste.getWorldPosition(gameState.camera.position);gameState.camera.rotation.order="YXZ";gameState.camera.rotation.set(incl+g.rotation.x*Math.cos(tete),g.rotation.y+tete,0);{const R=cadrage()[1];gameState.camera.position.x+=Math.sin(g.rotation.y)*R;gameState.camera.position.z+=Math.cos(g.rotation.y)*R;gameState.camera.position.y+=cadrage()[4]||0;}
    manip.rotation.x=-Math.max(-1,Math.min(1,E.urg?-1:E.cmd))*.45;
    if(gameState.image%5===0)majEcrans();if(!gameState.enChauffe)majRetros();gameState.image++;
  }else if(v==="voyageur"){
    const w=gameState.rame.vue,g=gameState.rame.mods[w.i],p=V(w.x,w.y,w.z).applyMatrix4(g.matrixWorld),q=V(0,1.3,w.z-6.2).applyMatrix4(g.matrixWorld);
    gameState.camera.position.copy(p);gameState.camera.lookAt(q);
  }else if(v==="quai"){
    if(E.s-gameState.sQuai>50||gameState.sQuai-E.s>90)gameState.sQuai=E.s+40;
    let q=null;const cd=gameState.cote[E.k];
    for(const off of[9*cd,6*cd,-9*cd,4.5*cd,3.5*cd]){q=point(gameState.sQuai,VOIE+off,3.2);const axe=point(gameState.sQuai,VOIE);q.y=axe.y+(Math.abs(off)>5&&axe.y>.5?5.4:3.2);if(hauteurBati(q.x,q.z))continue;if(Math.abs(off)>3.5&&haies.some(h=>Math.hypot(h[0]-q.x,h[1]-q.z)<5))continue;const but=point(E.s-12,VOIE,1.8);if(![0,.12,.24,.36].some(t=>couronnes.some(c=>Math.hypot(c[0]-q.x-(but.x-q.x)*t,c[2]-q.z-(but.z-q.z)*t)<c[3]+.6)))break;}
    gameState.camera.position.copy(q);gameState.camera.lookAt(point(E.s-12,VOIE,1.8));
  }else{
    const c=point(E.s-20,VOIE);gameState.camera.position.set(c.x,recul*4,c.z+recul);gameState.camera.lookAt(c);
  }
}

/* ---------- commandes ---------- */
$("levier").addEventListener("input",e=>{if(E.auto)commandes(false);E.cmd=e.target.value/100;E.urg=false;});
export function commandes(auto){E.auto=auto;$("auto").textContent=auto?"Conduire":"Pilote auto";$("auto").classList.toggle("on",auto);
  if(!auto){E.cmd=Math.min(0,E.cmd<0?E.cmd:-.3);$("levier").value=Math.round(E.cmd*100);}}
export function majVue(){const enCab=VUES[gameState.vue]==="conducteur";document.body.classList.toggle("cabine",enCab);$("cam").textContent="Vue : "+VUES[gameState.vue];tete=0;incl=cadrage()[2]-(posteModele()?.16:0);gameState.image=0;placerMiroirs(innerWidth<innerHeight);taille();
  if(enCab)dire("Glissez pour tourner la tête. "+(posteModele()?"La manette et les touches du pupitre fonctionnent.":"Le coup-de-poing rouge et les boutons de porte fonctionnent."),5);}
function changerVue(){gameState.vue=(gameState.vue+1)%VUES.length;majVue();}
$("auto").onclick=()=>{commandes(!E.auto);dire(E.auto?"Pilote automatique.":"À vous : poussez vers Traction.");};
$("portes").onclick=()=>ouvrir();
$("urg").onclick=()=>{if(E.auto)commandes(false);E.urg=true;E.cmd=-1;$("levier").value=-100;};
$("cam").onclick=changerVue;
$("tps").onclick=()=>{gameState.mult=gameState.mult===1?3:gameState.mult===3?6:1;$("tps").textContent="Temps ×"+gameState.mult;};
$("depart").onchange=e=>partir(+e.target.value,gameState.sens);
export const ouvrirDialogue=id=>{if(!$(id).open)$(id).showModal();};gameState.ouvrirDialogue=ouvrirDialogue;
$("aide").onclick=()=>ouvrirDialogue("panneau");
$("fermer").onclick=()=>$("panneau").close();
/* bouton ou Échap : après un terminus, on remet l'aide à la place du score et on repart */
$("panneau").addEventListener("close",()=>{if(!E.fini)return;
  $("cscore").hidden=true;$("ctexte").hidden=false;gameState.titreAide();$("fermer").textContent="Retour à la voie";partir(0,1);});
/* Échap dans le menu : reprend le service en cours, sinon le menu reste ouvert */
$("flotte").addEventListener("cancel",e=>{if(!gameState.enService)e.preventDefault();});
$("flotte").addEventListener("close",()=>{if(!gameState.enService)ouvrirDialogue("flotte");});
export const enPause=()=>$("panneau").open||$("flotte").open||$("perte").open;gameState.enPause=enPause;
addEventListener("keydown",e=>{
  if(enPause()||e.ctrlKey||e.metaKey||e.altKey)return;
  const k=e.key.toLowerCase(),fleche=k==="arrowup"||k==="arrowdown";
  if(!fleche&&![" ","a","z","e","r","escape"].includes(k))return;
  e.preventDefault();
  if(fleche){if(E.auto)commandes(false);E.urg=false;E.cmd=Math.max(-1,Math.min(1,Math.round((E.cmd+(k==="arrowup"?.2:-.2))*5)/5));$("levier").value=Math.round(E.cmd*100);return;}
  if(e.repeat)return;
  if(k===" ")$("urg").click();else if(k==="a")$("auto").click();else if(k==="z")ouvrir();else if(k==="e"){gameState.son.gong();gameState.evt.gong();}else if(k==="escape")$("aide").click();else changerVue();
});
/* Firefox actionne le bouton qui a le focus au relâchement d'Espace */
addEventListener("keyup",e=>{if(e.key===" "&&!enPause())e.preventDefault();});

/* ---------- place des informations ---------- */
const avisV=new THREE.Vector3();
export function placerAvis(){
  let y=$("bas").getBoundingClientRect().top,dx=0,vu=true;
  const accroche=posteModele();
  if(innerWidth>=1000&&document.body.classList.contains("cabine")&&accroche){
    gameState.camera.updateMatrixWorld();avisV.copy(accroche.accroche).applyMatrix4(gameState.rame.mods[0].matrixWorld).applyMatrix4(gameState.camera.matrixWorldInverse);
    if(avisV.z>-.1)vu=false;else{avisV.applyMatrix4(gameState.camera.projectionMatrix);y=Math.min(y,(1-avisV.y)/2*innerHeight);dx=avisV.x*innerWidth/2;}
  }else if(innerWidth>=1000&&document.body.classList.contains("cabine")&&cab.visible){
    /* ordinateur : accrochées au milieu du bord supérieur du tableau de bord, elles restent avec lui quand on tourne la tête */
    gameState.camera.updateMatrixWorld();cab.updateMatrixWorld(true);
    let haut=Infinity;
    poste.traverseVisible(m=>{const g=m.geometry&&m.geometry.parameters;if(!g||!(g.outerRadius>=.9)||!(g.thetaLength>1.5))return;
      avisV.set(0,g.outerRadius,0);m.localToWorld(avisV).applyMatrix4(gameState.camera.matrixWorldInverse);if(avisV.z>-.1){if(haut===Infinity)vu=false;return;}
      avisV.applyMatrix4(gameState.camera.projectionMatrix);const h=(1-avisV.y)/2*innerHeight;if(h<haut){haut=h;dx=avisV.x*innerWidth/2;vu=true;}});
    if(haut<y)y=haut;
  }
  const a=$("avis"),b=Math.round(Math.max(0,Math.min(innerHeight-90,innerHeight-y+6)))+"px",t=dx?"translateX("+Math.round(dx)+"px)":"",v=vu?"":"hidden";
  if(a.style.bottom!==b)a.style.bottom=b;
  if(a.style.transform!==t)a.style.transform=t;
  if(a.style.visibility!==v)a.style.visibility=v;
}
setInterval(placerAvis,200);addEventListener("resize",placerAvis);

/* ---------- affichage ---------- */
function plan(){
  const c=$("plan"),w=c.clientWidth,h=18,r=devicePixelRatio||1;
  if(c.width!==Math.round(w*r)){c.width=w*r;c.height=h*r;}
  const x=c.getContext("2d");x.setTransform(r,0,0,r,0,0);x.clearRect(0,0,w,h);
  const X=s=>6+(s-gameState.sStop[0])/(gameState.sStop[gameState.dernier]-gameState.sStop[0])*(w-12);
  x.fillStyle=LIGNE_CHOISIE.couleur;x.fillRect(6,7,w-12,4);
  gameState.sStop.forEach((s,i)=>{x.fillStyle=i<E.k?"#4fe39a":"#eef4f1";x.beginPath();x.arc(X(s),9,i===E.k?5:3,0,7);x.fill();});
  x.fillStyle="#ffc14d";x.fillRect(Math.max(0,X(E.s-DEMI))-2,1,4,16);
}
export function hud(){
  { const g=signaux.find(g=>g.s>E.s-1),d=g?g.s-E.s:1e9,el=$("sig");
    el.className=d<200?"voir"+(g.stop?" stop":"")+(g.losange?" lo":"")+(g.bientot&&performance.now()%500<280?" ex":""):"";
    if(d<200){const t=Math.max(0,Math.round(d))+" m",a="Signal "+(g.stop?"fermé":"ouvert")+" à "+t;el.lastElementChild.textContent=t;if(el.getAttribute("aria-label")!==a)el.setAttribute("aria-label",a);} }
  $("vit").firstChild.textContent=Math.round(E.v*3.6);
  $("lim").textContent=limite(E.s);
  $("vit").style.color=E.v*3.6>limite(E.s)+3?"var(--alerte)":"";
  const d=marque(E.k)-E.s;
  $("prochain").textContent=gameState.noms[E.k];
  $("dist").textContent=E.portes?"portes ouvertes":Math.abs(d)<1000?Math.round(d)+" m":(d/1000).toFixed(1).replace(".",",")+" km";
  const prevu=LIGNE.stops[E.k].t,ret=!E.servi&&E.t>prevu?Math.round(E.t-prevu):E.ecart;
  const ab=Math.abs(ret),duree=Math.floor(ab/60)+":"+String(ab%60).padStart(2,"0");
  $("ecart").textContent=ab<=45?"à l'heure":(ret>0?"retard ":"avance ")+duree;
  $("pax").textContent=E.pax;$("score").textContent=E.score;
  $("portes").textContent=E.portes?"Fermer les portes":"Ouvrir les portes";
  if(E.manoeuvre){const r=Math.round(gameState.cibleGare-E.s);
    $("prochain").textContent="Arrière-gare";$("dist").textContent=gameState.pretGare()?"changez de cabine":Math.max(0,r)+" m";
    if(gameState.pretGare())$("portes").textContent="Changer de cabine";}
  plan();
}
export function taille(){gameState.rendu.setSize(innerWidth,innerHeight,false);gameState.camera.aspect=innerWidth/innerHeight;
  const dec=($("bas").offsetHeight-$("haut").offsetHeight)/2-(document.body.classList.contains("cabine")?cadrage()[3]*innerHeight:0);gameState.camera.setViewOffset(innerWidth,innerHeight,0,dec,innerWidth,innerHeight);}
let formatVu=format();addEventListener("resize",()=>{const f=format();if(VUES[gameState.vue]==="conducteur"){if(f!==formatVu)incl=cadrage()[2];placerMiroirs(innerWidth<innerHeight);}formatVu=f;ecrireZoom();taille()});taille();
function ecrireZoom(){$("zoom").textContent="Zoom : "+(gameState.libre[format()]?"libre":NOMS_ZOOM[gameState.zoom])+" · "+Math.round(angle())+"°";}
$("zoom").onclick=()=>{if(gameState.libre[format()]){delete gameState.libre[format()];garderAngle();}else gameState.zoom=(gameState.zoom+1)%3;try{localStorage.setItem("tram-zoom",gameState.zoom);}catch(e){}ecrireZoom();incl=cadrage()[2];placerMiroirs(innerWidth<innerHeight);taille();};ecrireZoom();
