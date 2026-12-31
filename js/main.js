/* démarrage : moteur de rendu, chargement des modules dans l'ordre, profil graphique et boucle d'affichage */
(async()=>{   // tout s'importe ici : un fichier qui n'arrive pas est signalé à l'écran (voir la fin)
const {gameState}=await import("./state.js"),{LIGNE_CHOISIE,cleLigne}=await import("./lignes.js");
const {souffle,THREE,$}=await import("./outils.js");
document.documentElement.style.setProperty("--vert",LIGNE_CHOISIE.couleur);
document.title=$("chtitre").textContent="Conduite de la ligne "+LIGNE_CHOISIE.n;$("pastille").textContent=LIGNE_CHOISIE.n;$("aideterminus").textContent=LIGNE_CHOISIE.ouests.join(" ou ");
await import("./donnees.js");
const {marque}=await import("./city-trace.js");
/* ---------- scène ---------- */
/* coupures récentes de la carte graphique {n, t, partie} : le jeu se relance seul là où il en était, avec un affichage allégé */
let coupure={n:0};try{const c=JSON.parse(sessionStorage.getItem("tram-coupure"));if(c&&Date.now()-c.t<6e5)coupure=c;}catch(e){}
const reprise=coupure.partie&&coupure.partie.n===LIGNE_CHOISIE.n?coupure.partie:null,reduit=coupure.n>0;const noter=()=>{coupure.t=Date.now();sessionStorage.setItem("tram-coupure",JSON.stringify(coupure));};
if(coupure.partie){delete coupure.partie;noter();}   // une seule fois : recharger soi-même la page ne rejoue pas la reprise
const rendu=new THREE.WebGPURenderer({canvas:$("v"),antialias:true,alpha:false,forceWebGL:coupure.n>1});   // deuxième coupure : on passe à WebGL
gameState.rendu=rendu;
/* à fixer avant init() : sinon three.js crée la toile sans lissage des contours */
rendu.outputColorSpace=THREE.LinearSRGBColorSpace;
await rendu.init();
let cartePerdue=false;
rendu.onDeviceLost=info=>{rendu._onDeviceLost(info);if(cartePerdue)return;cartePerdue=true;
  const v=document.createElement("div");v.id="perdu";v.setAttribute("role","alertdialog");
  v.style.cssText="position:fixed;inset:0;z-index:100;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;padding:24px;background:#0d1b16;color:#fff;font:600 16px/1.45 system-ui,sans-serif;text-align:center";
  v.innerHTML="<div>L'affichage a été interrompu par l'appareil.<br>Relancez le jeu pour reprendre.</div>";
  const b=document.createElement("button");b.textContent="Relancer le jeu";b.style.cssText="padding:12px 22px;border:0;border-radius:10px;background:#00935a;color:#fff;font:inherit;cursor:pointer";
  let garde=false;try{if(gameState.enService)coupure.partie=partie();}catch(e){}   // coupure pendant le chargement : rien à reprendre
  coupure.n++;try{noter();garde=true;}catch(e){}
  const repartir=()=>{try{noter();}catch(e){}
    try{const u=new URL(location.href);u.searchParams.set("ligne",LIGNE_CHOISIE.n);history.replaceState(null,"",u);}catch(e){}   // la même ligne, même si une autre a été choisie dans un autre onglet
    location.reload();};   // l'heure est celle de la relance : l'appareil a pu dormir longtemps
  b.onclick=repartir;v.appendChild(b);document.body.appendChild(v);
  if(!garde||coupure.n>3)return;                // trois relances de suite : on laisse la main
  v.firstChild.textContent="L'affichage a été interrompu par l'appareil. Le jeu reprend tout seul…";
  const relancer=()=>{if(!document.hidden)repartir();};
  setTimeout(relancer,1500);document.addEventListener("visibilitychange",()=>setTimeout(relancer,1500));};
rendu.setPixelRatio(Math.min(devicePixelRatio,1.5));
const scene=new THREE.Scene();gameState.scene=scene;
scene.background=new THREE.Color(0xa9c9e3);
scene.fog=new THREE.Fog(0xa9c9e3,220,900);
const camera=new THREE.PerspectiveCamera(55,1,.3,1400);gameState.camera=camera;
const GAREES=[];gameState.GAREES=GAREES;
scene.add(new THREE.HemisphereLight(0xdcecff,0x55604c,.8*Math.PI));
const soleil=new THREE.DirectionalLight(0xfff2dc,.58*Math.PI);gameState.soleil=soleil;soleil.position.set(.4,1,.55);scene.add(soleil);

/* l'ordre compte : le décor se construit étape par étape */
const {ANISO,CALQUES,zones,detectGraphicsProfile,choisirMatieres}=await import("./textures.js");
await import("./city.js");
const {gens,TABLES}=await import("./city-stations.js");
const {signaux,PORTEE,trierZones}=await import("./city-arbres.js");
const {TOUTES,FLOTTE,rameSuivante,animerRetros,placer}=await import("./tram.js");
const {E,partir,pas}=await import("./tram-conduite.js");
const {cab,touches,chaufferCabine}=await import("./tram-cabine.js");
const {pencher}=await import("./relief.js");
const {cadrer,commandes,majVue,enPause,placerAvis,hud,taille}=await import("./ui.js");
const {son}=await import("./audio.js");
await import("./tram-voyageurs.js");
const {trafic}=await import("./traffic.js");
const {amb}=await import("./city-ambiance.js");
const {animerPortes,choisirRame,listeRames,changerCabine,Q,choisirTrajet}=await import("./tram-service.js");
if(LIGNE_CHOISIE.n===2)await import("./circulation.js");
const {ouvrirMenu,preparerMenu}=await import("./ui-menu.js");
await import("./accidents.js");
const {choisirTFS}=await import("./tram-tfs.js"),{choisirCitadis}=await import("./tram-citadis.js"),{choisirVoitures,majVoitures,preparerVoitures}=await import("./voitures.js"),{choisirPersonnages,majPersonnages}=await import("./personnages.js"),{majVegetation,choisirVegetation}=await import("./vegetation.js");
await preparerVoitures();

const TACTILE=matchMedia("(pointer:coarse)").matches;gameState.TACTILE=TACTILE;
/* profil graphique : éco (batterie), standard ou ultra ; « auto » le choisit d'après la carte graphique */
const CHOIX_GRAPH={auto:"Auto",eco:"Éco (batterie)",standard:"Standard",ultra:"Ultra"};
/* la page choisit d'après la carte graphique ; low, medium et high de textures.js sont l'éco, le standard et l'ultra du menu */
const materiel=await detectGraphicsProfile(rendu),LOGICIEL=materiel.logiciel;
let choixGraph="auto";try{const c=localStorage.getItem("tram-graph"),e=localStorage.getItem("tram-eco");choixGraph=CHOIX_GRAPH[c]?c:TACTILE&&e==="0"?"standard":"auto";}catch(e){}
const profil=()=>choixGraph!=="auto"?choixGraph:{low:"eco",medium:"standard",high:"ultra"}[materiel.profil];
gameState.eco=false;let plafond=1;gameState.niveau=1;let niveauEco=0;   // plafond : le meilleur niveau que la qualité automatique peut atteindre
function choisirProfil(){const p=profil();gameState.eco=p==="eco";plafond=p==="ultra"?0:1;gameState.niveau=LOGICIEL?4:plafond;niveauEco=LOGICIEL?2:0;
  const n=gameState.eco?2:p==="ultra"?16:4;if(ANISO.n!==n){ANISO.n=n;for(const t of ANISO.liste)if(t.image)t.needsUpdate=true;}}
choisirProfil();
const mesure={attente:3000,parfait:0,echecs:[],fenetre:{n:0,bons:0,ms:0}};
function demarrer(d){
  listeRames();choisirRame(d&&FLOTTE.joueur[d.r]?d.r:gameState.rame.type);
  {let t=d&&d.tr;if(!t)try{t=localStorage.getItem(cleLigne("tram-trajet"));}catch(e){}choisirTrajet(t||"");}
  let page=0;try{page=+sessionStorage.getItem("tram-menu")||0;sessionStorage.removeItem("tram-menu");}catch(e){}   // on vient de changer de ligne
  preparerMenu();if(!d||!d.s)ouvrirMenu(page);else gameState.enService=true;
  E.auto=true;partir(d&&d.k>=0&&d.k<gameState.dernier?d.k:0,d&&d.sens?d.sens:gameState.sens);
  if(d&&d.s){Object.assign(E,d.e,{fini:false,secours:0},d.e.deraille&&{deraille:false,v:0});commandes(E.auto);if(E.manoeuvre)gameState.entrerGare();}
  function dessinerImage(){majVoitures(PORTEE.v*PORTEE.q);majPersonnages(PORTEE.v*PORTEE.q);majVegetation(PORTEE.v*PORTEE.q);const droite=pencher(camera);rendu.render(scene,camera);droite();}
  let prec=performance.now();
  (function boucle(now){
    if(now-prec<1000/(enPause()?20:qualite().fps)-3){requestAnimationFrame(boucle);return;}if(cartePerdue){son.maj(true);return;}if(now>prec)mesurer(now-prec);gameState.instant=now;
    const dt=Math.min(.5,Math.max(0,(now-prec)/1000));prec=now;
    /* appareil lent : le temps écoulé est découpé en pas de 0,05 s au plus, le tram garde sa vraie vitesse */
    if(!enPause()){const n=Math.ceil(dt/.05)||1;for(let i=0;i<n*gameState.mult;i++)pas(dt/n);}
    if(gameState.tMsg>0){gameState.tMsg-=dt;if(gameState.tMsg<=0)$("msg").textContent="";}
    animerPortes(gameState.rame,gameState.cote[E.k],E.ouv);
    placer(gameState.rame,E.s,gameState.aller);placer(gameState.croise,gameState.sCroise,gameState.retour);gameState.circ?.poser();gameState.accident.poser();animerRetros(Math.min(.05,dt));
    gameState.rame.groupe.updateMatrixWorld(true);
    son.maj(enPause());cadrer();if(gameState.enService&&!enPause())amb.horloge(dt*gameState.mult);amb.maj(Math.min(.05,dt));trierZones(camera.position.y);suivreOmbres();hud();if(!document.getElementById("chargement"))dessinerImage();if(gameState.enService&&document.body.classList.contains("cabine"))placerAvis();
    requestAnimationFrame(boucle);
  })(prec);
  window.__jeu={dessinerImage,choisirTrajet,get trajet(){return gameState.nord+"|"+gameState.ouest+"|"+gameState.sens},trier(){camera.updateProjectionMatrix();trierZones(camera.position.y)},get sens(){return gameState.sens},get cibleGare(){return gameState.cibleGare},get Q(){return Q},TABLES,changerCabine,get LONGUEUR(){return gameState.LONG},get sStopActuel(){return gameState.sStop},get nomsActuels(){return gameState.noms},get signauxTram(){return gameState.sigTram},choisirRame,get rame(){return gameState.rame},get croise(){return gameState.croise},get panne(){return gameState.panne},rameSuivante,FLOTTE,cab,amb,son,E,pas,partir,marque,sStop:gameState.sStop,signaux,touches,evt:gameState.evt,get matieres(){return matVoulue},bord:gameState.bord,trafic,camera,set vue(v){gameState.vue=v;majVue()},LONG:gameState.LONG,sCroise:()=>gameState.sCroise,rendu};
}

await import("./lots.js");
/* ---------- qualité automatique et mode économie ---------- */
const NIVEAUX=[{r:2,v:1,fps:60},{r:1.5,v:1,fps:60},{r:1.2,v:1,fps:60},{r:1,v:.8,fps:60},{r:.85,v:.65,fps:60},{r:.85,v:.65,fps:30},{r:.6,v:.5,fps:30}];
const ECOS=[{r:1.25,v:1,fps:30},{r:1,v:.8,fps:30},{r:.85,v:.65,fps:30}];
const qualite=()=>gameState.eco?ECOS[niveauEco]:NIVEAUX[gameState.niveau];
let leger=false,decorPret=false,matVoulue=null;
function matieres(nom){matVoulue=nom;if(decorPret)choisirMatieres(nom,[scene,...TOUTES.map(r=>r.groupe)],amb.miroir).then(()=>nom===matVoulue&&choisirPersonnages(nom)).then(()=>nom===matVoulue&&choisirVoitures(nom)).then(()=>nom===matVoulue&&choisirCitadis(nom)).then(()=>nom===matVoulue&&choisirTFS(nom)).then(()=>{mesure.attente=3000;});}   // un choix dépassé par un autre s'arrête là
gameState.surRame=()=>{if(decorPret&&matVoulue)choisirCitadis(matVoulue);};
function appliquerQualite(){
  const q=qualite();PORTEE.q=q.v;rendu.setPixelRatio(Math.min(devicePixelRatio,q.r)*(gameState.eco&&devicePixelRatio<1.5?.75:1));taille();   // écran de densité 1 : les plafonds ne changent rien, l'éco réduit donc l'image
  /* en auto, les ombres sont la première chose retirée quand l'appareil peine vraiment */
  const p=choixGraph==="auto"&&gameState.niveau>1&&profil()==="ultra"?"standard":profil();
  $("graph").textContent="Graphismes : "+CHOIX_GRAPH[choixGraph]+(choixGraph==="auto"?" ("+CHOIX_GRAPH[p].split(" ")[0]+")":"");
  ombres(p==="ultra"&&!reduit);choisirVegetation(p==="ultra");
  /* matières réalistes : retirées pour de bon, en auto, sur un appareil qui peine (jusqu'au prochain choix du joueur) */
  if(reduit||choixGraph==="auto"&&(LOGICIEL||gameState.niveau>2))leger=true;
  matieres(p==="eco"||leger?"low":p==="ultra"?"high":"medium");
}
/* ombres du soleil, réglage ultra seulement : un carré de 220 m devant la caméra */
const OMBRE={demi:110,taille:2048,suivi:new THREE.Group(),avant:new THREE.Vector3(),droite:new THREE.Vector3(),haut:new THREE.Vector3(),signaux:null};
scene.add(OMBRE.suivi);OMBRE.suivi.add(soleil,soleil.target);   // le soleil garde sa position relative, que les changements d'heure modifient
{const o=soleil.shadow,c=o.camera;c.left=c.bottom=-OMBRE.demi;c.right=c.top=OMBRE.demi;c.near=-250;c.far=250;c.updateProjectionMatrix();o.mapSize.set(OMBRE.taille,OMBRE.taille);o.normalBias=.08;o.bias=-.0004;}
function porterOmbres(){
  OMBRE.signaux=gameState.sigTram;const interieur=new Set();cab.traverse(m=>interieur.add(m));
  scene.traverse(m=>{if(!m.isMesh||interieur.has(m))return;const x=[].concat(m.material)[0];if(!x.transparent&&!x.isMeshBasicMaterial&&!x.isMeshBasicNodeMaterial)m.castShadow=m.receiveShadow=true;});
}
function ombres(oui){
  if(soleil.castShadow===oui)return;
  soleil.castShadow=rendu.shadowMap.enabled=oui;if(oui)porterOmbres();else soleil.shadow.dispose();
  const vues=new Set();scene.traverse(m=>{if(m.isMesh)for(const x of[].concat(m.material))vues.add(x);});for(const x of vues)x.needsUpdate=true;
}
function suivreOmbres(){
  if(!soleil.castShadow)return;if(OMBRE.signaux!==gameState.sigTram)porterOmbres();   // les signaux sont recréés à chaque trajet
  const p=OMBRE.suivi.position,{avant,droite,haut}=OMBRE,pas=2*OMBRE.demi/OMBRE.taille;
  camera.getWorldDirection(avant);avant.y=0;if(avant.lengthSq()>1e-6)avant.normalize();p.copy(camera.position).addScaledVector(avant,OMBRE.demi*.6);p.y=0;
  /* déplacement par pixels entiers de l'ombre, sinon ses bords scintillent */
  avant.copy(soleil.position).normalize();droite.set(0,1,0).cross(avant).normalize();haut.copy(avant).cross(droite);
  for(const v of[droite,haut]){const d=p.dot(v);p.addScaledVector(v,Math.round(d/pas)*pas-d);}
}
if(reduit){gameState.niveau=4;niveauEco=2;mesure.echecs=[2,2,2,2];}   // après une coupure, on ne remonte pas la qualité
/* part des images affichées à temps, par tranches de 4 s : la qualité baisse ou remonte d'après elle */
function mesurer(ms){
  mesure.lentes=ms>500?(mesure.lentes||0)+1:0;   // une image très lente est un à-coup, plusieurs de suite un appareil trop juste
  if(enPause()||document.hidden||ms>500&&mesure.lentes<3){mesure.attente=2000;return;}
  if(mesure.attente>0){mesure.attente-=ms;return;}
  const bon=ms<=1350/qualite().fps?1:0;
  const f=mesure.fenetre;f.n++;f.bons+=bon;f.ms+=ms;
  if(f.ms<4000)return;
  const part=f.bons/f.n;mesure.fenetre={n:0,bons:0,ms:0};
  if(gameState.eco){if(part<.95&&niveauEco<ECOS.length-1){niveauEco++;appliquerQualite();}return;}
  if(part<.95&&gameState.niveau<NIVEAUX.length-1){mesure.echecs[gameState.niveau]=(mesure.echecs[gameState.niveau]||0)+1;gameState.niveau=Math.min(NIVEAUX.length-1,gameState.niveau+(f.ms/f.n>100?3:1));   // moins de 10 images/s : on saute des étapes
    mesure.parfait=0;appliquerQualite();}
  else if(part>=.99){if(++mesure.parfait>=8&&gameState.niveau>plafond&&(mesure.echecs[gameState.niveau-1]||0)<2){gameState.niveau--;mesure.parfait=0;appliquerQualite();}}
  else mesure.parfait=0;
}
$("graph").onclick=()=>{const l=Object.keys(CHOIX_GRAPH);choixGraph=l[(l.indexOf(choixGraph)+1)%l.length];try{localStorage.setItem("tram-graph",choixGraph);}catch(e){}
  leger=false;choisirProfil();mesure.echecs=[];mesure.parfait=0;mesure.attente=2000;appliquerQualite();};
appliquerQualite();
await souffle(98,'Mise en service…');
const partie=()=>({n:LIGNE_CHOISIE.n,tr:gameState.nord+"|"+gameState.ouest+"|"+gameState.sens,r:gameState.rame.type,sens:gameState.sens,s:E.s,k:E.k,e:{...E}});
window.claude?.hot?.snapshot(partie);
/* 1 et 2 : une fois le décor posé, on ne recalcule plus ce qui ne bouge jamais, on saute les groupes cachés,
   et chaque lot d'objets répétés reçoit sa vraie sphère englobante pour être écarté quand il est hors champ */
{scene.updateMatrixWorld(true);scene.matrixAutoUpdate=false;
  const saute=function(force){if(this.visible)THREE.Object3D.prototype.updateMatrixWorld.call(this,force);};
  const foules=new Set(gens.map(d=>d.g)),mx=new THREE.Matrix4(),c=new THREE.Vector3();
  function borner(m){
    const base=m.geometry;if(!base.boundingSphere)base.computeBoundingSphere();
    const centres=[],rayons=[],boite=new THREE.Box3();
    for(let i=0;i<m.count;i++){m.getMatrixAt(i,mx);const k=mx.getMaxScaleOnAxis();if(!k)continue;const p=base.boundingSphere.center.clone().applyMatrix4(mx);centres.push(p);rayons.push(base.boundingSphere.radius*k);boite.expandByPoint(p);}
    if(!centres.length)return;
    boite.getCenter(c);let r=0;centres.forEach((p,i)=>{r=Math.max(r,p.distanceTo(c)+rayons[i]);});
    const g=new THREE.BufferGeometry();g.setIndex(base.index);for(const n in base.attributes)g.setAttribute(n,base.attributes[n]);
    for(const gr of base.groups)g.addGroup(gr.start,gr.count,gr.materialIndex);
    g.boundingSphere=new THREE.Sphere(c.clone(),r+.5);m.geometry=g;m.frustumCulled=true;}
  const figer=o=>o.traverse(e=>{e.matrixAutoUpdate=false;if(e.isInstancedMesh&&!e.frustumCulled)borner(e);});
  for(const q of zones){if(!foules.has(q.o))figer(q.o);q.o.updateMatrixWorld=saute;}
  for(const o of scene.children)if(o.isLOD)figer(o);
  for(const k in CALQUES)CALQUES[k].matrixAutoUpdate=false;
}
window.claude?.hot?.ready?window.claude.hot.ready(d=>demarrer(d||reprise)):demarrer(window.claude?.hot?.data||reprise);
/* 3 : tous les programmes graphiques sont compilés avant la première image, pour éviter un à-coup au changement de météo */
/* vitres et objets transparents double face dessinés en une passe, comme en r128 */
scene.traverse(o=>{for(const m of[].concat(o.material||[]))if(m.transparent&&m.side===THREE.DoubleSide)m.forceSinglePass=true;});
/* la caméra et les secteurs sont en place avant la compilation : elle prépare ce que montre la première image */
cadrer();trierZones(camera.position.y);majVoitures(1);majPersonnages(1);majVegetation(1);
try{await rendu.compileAsync(scene,camera);}catch(e){console.warn(e);}
document.getElementById("chargement").remove();
/* la cabine et ses rétroviseurs sont préparés pendant que le menu est affiché, par petits morceaux */
setTimeout(chaufferCabine,300);
/* de même pour les textures détaillées : le jeu démarre avec les matières simples */
setTimeout(()=>{decorPret=true;matieres(matVoulue);},900);
})().catch(e=>{console.error(e);const t=document.getElementById("chtexte");if(t)t.textContent="Le chargement a échoué : rechargez la page.";});
