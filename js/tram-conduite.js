/* conduite : traction, freinage, urgence, portes, limites de vitesse */
import {gameState} from "./state.js";
import {LIGNE_CHOISIE} from "./lignes.js";
import {souffle,$,alea} from "./outils.js";
import {LIGNE,MONDE} from "./donnees.js";
import {LRAME,point,marque,arret,versRetour,courbeEn,courbes} from "./city-trace.js";
import {signaux,majSignaux} from "./city-arbres.js";
import {rameSuivante} from "./tram.js";

/* ---------- conduite ---------- */
gameState.noms=LIGNE.stops.map(s=>s.n);gameState.dernier=gameState.noms.length-1;
gameState.noms.slice(0,gameState.dernier).forEach((n,i)=>$("depart").add(new Option(n,i)));
export const E={s:0,v:0,a:0,k:0,t:0,cmd:0,auto:true,urg:false,portes:false,ouv:0,quai:0,servi:false,score:0,pax:0,t0:0,exces:0,brusque:false,fini:false,monte:0,descend:0,ecart:0,deraille:false,secours:0};gameState.E=E;
gameState.mult=1;gameState.vue=0;gameState.evt=null;gameState.bord=null;
export const VUES=["suivi","conducteur","voyageur","quai","ciel"];
export function entre(s,a,b,m=0){const x=gameState.sStop[arret(a)],y=gameState.sStop[arret(b)];return s>Math.min(x,y)-m&&s<Math.max(x,y)+m;}
export function limite(s){return Math.min(limiteVoie(s),gameState.evt&&gameState.evt.limite(s)||99);}
/* limite permanente, celle des panneaux : la ligne, et 10 m avant chaque courbe serrée */
export function limiteVoie(s){const z=courbeEn(gameState.aller,s,10);return Math.min(limiteLigne(s),z?z.vmax:99);}
function limiteLigne(s){
  if(MONDE.vit){let v=99;const l=MONDE.vit[gameState.sens-1];   // la plus basse sous la rame, jusqu'au passage de sa queue
    for(let i=0;i<l.length&&l[i][0]<=Math.max(s,0);i++)if(i+1===l.length||l[i+1][0]>s-gameState.rame.long)v=Math.min(v,l[i][1]);
    return v;}
  if(gameState.sens===1?s>gameState.sStop[gameState.dernier]+45:s<gameState.sStop[0]-45)return 20;          // arrière-gare
  for(const[a,b,m,v]of LIGNE_CHOISIE.vitesses)if(entre(s,a,b,m))return v;
  return LIGNE_CHOISIE.vmax;
}
gameState.tMsg=0;export function dire(t,d=4){$("msg").textContent=t;gameState.tMsg=d;}
export function partir(k,d=1){
  gameState.depart=[k,d];
  if(d!==gameState.sens)gameState.basculer(d,0);E.manoeuvre=false;gameState.toutLeMonde();
  Object.assign(E,{s:marque(k),v:0,a:0,k,t:LIGNE.stops[k].t,cmd:0,urg:false,portes:false,ouv:0,quai:0,servi:false,score:0,pax:12+k,exces:0,brusque:false,fini:false,ecart:0,admis:0,deraille:false,secours:0});if(gameState.accident)gameState.accident.reset();
  gameState.attentes.forEach(f=>f.forEach(p=>{p.visible=true;p.position.copy(p.userData.ds)}));
  $("depart").value=k;$("levier").value=0;gameState.placerCroise(versRetour(marque(k)+250));
  if(gameState.evt)gameState.evt.reset(k);if(gameState.sigTram)gameState.sigTram.reset(k);if(gameState.bord)gameState.bord.reset();gameState.circ?.reset(k);
  dire(E.auto?"Pilote automatique. Touchez Conduire pour prendre la main.":"Ouvrez les portes à "+gameState.noms[k]+".",6);
}
/* où s'arrêter : au repère, ou derrière la rame qui occupe la tête d'un quai de deux rames (ligne 2) */
const repere=()=>gameState.circ?gameState.circ.cible():marque(E.k);
export function ouvrir(){
  if(E.deraille)return;
  if(E.manoeuvre){
    if(gameState.pretGare())gameState.changerCabine();
    else dire(E.v>.1?"Arrêtez la rame au repère.":"Avancez encore de "+Math.round(gameState.cibleGare-E.s)+" m jusqu'au repère.");
    return;
  }
  if(E.portes){if(E.quai<4||gameState.bord.occupes()&&E.quai<12){dire("Les voyageurs montent encore.");return}E.portes=false;return}
  if(E.v>.1){dire("Arrêtez la rame avant d'ouvrir.");return}
  const d=repere()-E.s;
  if(Math.abs(d)>8){dire(d>0?"Avancez encore de "+Math.round(d)+" m.":"Vous avez dépassé le repère.");return}
  E.portes=true;E.quai=0;
  if(!E.servi){
    E.ecart=Math.round(E.t-LIGNE.stops[E.k].t);
    E.servi=true;
    const prec=Math.round(Math.max(0,100-Math.max(0,Math.abs(d)-1)*14)),brut=E.t-LIGNE.stops[E.k].t,ret=brut>0?Math.max(0,brut-E.admis):brut,ponct=Math.abs(ret)<=45?50:0,conf=E.brusque?0:30;
    const premier=LIGNE.stops[E.k].t===E.t;
    if(!premier)E.score+=prec+ponct+conf;
    E.descend=E.k===gameState.dernier?E.pax:Math.round(E.pax*alea()*.3);E.monte=E.k===gameState.dernier?0:4+(alea()*10|0);
    E.pax+=E.monte-E.descend;
    
    E.brusque=false;
  }
}
function suivant(){
  if(E.k===gameState.dernier){if(gameState.sens===1){if(!E.manoeuvre)gameState.entrerGare();}else terminer();return}
  E.k++;E.servi=false;
}
function terminer(){
  E.fini=true;E.v=0;
  $("ctitre").textContent="Terminus "+gameState.noms[gameState.dernier];$("depart").value=0;
  $("ctexte").hidden=true;$("cscore").hidden=false;$("cscore").innerHTML="<p>Score : <b>"+E.score+"</b> points"+(E.auto?" (pilote automatique)":"")+".</p><p>Aller-retour terminé. Choisissez une station de départ pour repartir.</p>";
  $("fermer").textContent="Repartir de "+gameState.nord;gameState.ouvrirDialogue("panneau");
}
function pilote(){
  if(E.manoeuvre&&E.v<.1&&gameState.cibleGare-E.s<8){if(!E.tp)E.tp=E.t;else if(E.t-E.tp>3){gameState.changerCabine();return 0}return -.6}
  if(E.portes){if(E.quai>(gameState.circ&&marque(E.k)-E.s>30?19:9)&&(E.t>=LIGNE.stops[E.k].t+10||E.quai>40))ouvrir();return 0}
  if(!E.servi&&Math.abs(repere()-E.s)<=8&&E.v<.1){ouvrir();return -1}
  let but=limite(E.s)/3.6-.5;
  const avance=MONDE.vit?8:0;   // limites au mètre : la baisse peut commencer jusqu'à 8 m avant le point sondé
  for(let d=8;d<=200;d+=8){const l=limite(E.s+d)/3.6-.5;if(l<but)but=Math.min(but,Math.sqrt(l*l+2*.6*(d-avance)));}
  const d=repere()-E.s;
  if(!E.servi)but=Math.min(but,d>.3?Math.sqrt(2*.65*d)+.15:0);
  if(E.manoeuvre){const r=gameState.cibleGare-E.s;but=Math.min(but,r>.3?Math.sqrt(r)+.15:0);}
  for(const g of signaux){if(!g.stop)continue;const e=g.s-E.s-4;if(e<-3.5||e>200||e<=E.v*E.v/4-6)continue;
    /* un signal dont la demande est prise va s'ouvrir : on ne freine que s'il reste fermé tout près, ou si le carrefour est occupé */
    if(g.bloque||g.ferme||e<(g.demande?8:E.v*E.v/2+8))but=Math.min(but,Math.sqrt(2*.55*Math.max(0,e)));}
  let frein=0;const obs=gameState.evt.obstacle();
  if(obs!==null){const e=obs-5;but=Math.min(but,e>0?Math.sqrt(2*.55*e):0);const besoin=E.v*E.v/(2*Math.max(e,1));if(besoin>.5&&E.v>.5)frein=-Math.min(1,besoin*1.35/1.3);}
  const autre=gameState.circ?.devant();
  if(autre){const libre=autre.d-3,vs=Math.sqrt(autre.v*autre.v+1.1*Math.max(0,libre));if(autre.d<200)but=Math.min(but,libre>0?vs:0);const besoin=(E.v*E.v-autre.v*autre.v)/(2*Math.max(libre,1));if(besoin>.6&&E.v>.3)frein=Math.min(frein,-Math.min(1,besoin));}
  const dv=[gameState.evt.devant(),gameState.trafic.devantRame(gameState.aller,E.s)].reduce((a,b)=>!a||b&&b.d<a.d?b:a);if(dv){const vs=Math.sqrt(dv.v*dv.v+Math.max(0,dv.d-14));but=Math.min(but,vs);if(E.v>vs+.6)frein=Math.min(frein,-.6);}
  if(but<.05&&E.v<.3)return -.6;
  if(frein)return frein;
  const reel=!E.servi&&d<60&&d>0?-E.v*E.v/(2*Math.max(d,.5))/1.3:0;
  return Math.max(-1,Math.min(1,(but-E.v)*.9+(but<E.v?reel:0)));
}
export function attendre(){   // la rame d'en face patiente à l'entrée de la voie unique tant que la nôtre y est ou s'en approche
  if(!gameState.unique||!gameState.sigTram||E.s<gameState.unique.a-250||E.s-LRAME>gameState.unique.b+20)return false;
  const q=gameState.retour.pt(gameState.sCroise),r=gameState.aller.proche(q.x,q.z,8);
  return !!(r&&r.s>gameState.unique.b+4&&r.s<gameState.sigTram.uniqueB+12);
}
const MARGE_COURBE=10;   // km/h au-dessus de la limite d'une courbe : jusque-là des points en moins, au-delà la rame déraille
const VMAX=70/3.6;   // vitesse maximale des rames, en m/s
export function pas(dt){
  if(E.fini)return;
  if(E.deraille){dt/=gameState.mult;gameState.accident.maj(dt);gameState.trafic.maj(dt);   // l'accident se voit à vitesse réelle, même en temps accéléré
    if(gameState.retour.pt(gameState.sCroise).distanceToSquared(point(E.s))>6400)gameState.majCroise(dt);return;}
  E.t+=dt;majSignaux(dt);
  if(E.auto){E.cmd=pilote();$("levier").value=Math.round(E.cmd*100);}
  if(E.fini)return;
  if(E.secours>0){if(E.v>0)E.urg=true;else E.secours=Math.max(0,E.secours-dt);}
  let cmd=E.urg?-2.2:E.cmd;if(E.secours>0)cmd=Math.min(cmd,0);
  if(E.portes||E.ouv>.02){cmd=Math.min(cmd,0);if(E.cmd>.05&&!E.auto)dire("Refermez les portes pour repartir.",2);}
  const vise=cmd>0?Math.min(cmd*1.2*Math.min(1,9/(E.v+3)),(VMAX-E.v)*1.5):cmd*1.3;   // la traction s'efface à l'approche de 70 km/h
  E.a+=Math.max(-2.5*dt,Math.min(1.8*dt,vise-E.a));if(E.urg)E.a=-2.7;
  const avant=E.s;
  E.v=Math.max(0,Math.min(VMAX,E.v+(E.a-(E.v>0?.02+E.v*E.v*.00012:0))*dt));
  if(E.v===0&&E.a<0){E.a=0;E.urg=false;}
  E.s+=E.v*dt;
  if(E.a<-1.55&&E.v>1&&!gameState.evt.urgence())E.brusque=true;
  if(E.v*3.6>limite(E.s)+3){E.exces+=dt;if(E.exces>1){E.exces=0;E.score-=5;dire("Trop vite",2);}}
  /* tout se joue au milieu de la courbe, sur la vitesse affichée */
  const kmh=Math.round(E.v*3.6),z=courbes(gameState.aller).find(z=>{const m=(z.a+z.b)/2;return avant<m&&E.s>=m&&kmh>z.vmax+MARGE_COURBE;});
  if(z){gameState.accident.derailer("courbe","Courbe de "+Math.round(z.r)+" m de rayon prise à "+kmh+" km/h : elle est limitée à "+z.vmax+" km/h, et la rame déraille au-delà de "+(z.vmax+MARGE_COURBE)+" km/h.",{c:z.c,exces:kmh-z.vmax});return;}
  for(const g of signaux)if(g.stop&&avant<g.s&&E.s>=g.s){E.score-=200;dire("Signal d'arrêt franchi");}
  /* portes et voyageurs */
  E.ouv+=Math.max(-dt/1.4,Math.min(dt/1.4,(E.portes?1:0)-E.ouv));
  if(E.portes)E.quai+=dt;
  else if(E.servi&&E.ouv<.02&&(E.v>.5||E.s-marque(E.k)>12))suivant();
  gameState.bord.maj(dt);gameState.evt.maj(dt);if(E.deraille)return;gameState.trafic.maj(dt);gameState.circ?.maj(dt);if(E.deraille)return;gameState.accident.maj(dt);
  if(!E.servi&&E.s-marque(E.k)>14){E.score-=150;dire("Station "+gameState.noms[E.k]+" manquée");suivant();}
  if(E.s>gameState.LONG-5){E.s=gameState.LONG-5;E.v=0;if(!E.manoeuvre&&!E.fini)terminer();}
  gameState.majCroise(dt);
  if(gameState.sCroise>gameState.retour.L-5||gameState.retour.pt(gameState.sCroise).distanceToSquared(point(E.s))>810000){rameSuivante();gameState.placerCroise(gameState.circ?gameState.circ.tour(versRetour(E.s+450)):versRetour(E.s+450));}
}

await souffle(68,'Cabines…');
