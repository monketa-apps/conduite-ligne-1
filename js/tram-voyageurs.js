/* voyageurs à bord et à la descente */
import {gameState} from "./state.js";
import {THREE,V} from "./outils.js";
import {MONDE} from "./donnees.js";
import {DEMI,VOIE,point} from "./city-trace.js";
import {garnir,clarte} from "./personnages.js";
import {personne} from "./city-stations.js";
import {FLOTTE} from "./tram.js";
import {E} from "./tram-conduite.js";

/* avance vers un but ; vrai une fois arrivé */
export function marcher(obj,but,pas2){const d=but.clone().sub(obj.position),l=d.length();if(l<=pas2){obj.position.copy(but);return true;}
  obj.rotation.y=Math.atan2(d.x,d.z);obj.position.addScaledVector(d,pas2/l);return false;}
/* ---------- voyageurs à bord, et ceux qui descendent ---------- */
gameState.bord=(()=>{
  /* les places de chaque rame : sièges, debout, et devant les portes */
  function placesDe(r){
    const places=[],portes=[];
    r.MODS.forEach((m,i)=>{
      for(const z of m.trous)portes.push({i,z});
      for(const{z,d,xs,h=0}of m.rangs)for(const x of xs||[-.92,-.56,.56,.92])places.push({i,x,y:m.sol(z)+h,z:z+.02*d,d,assis:true,rang:Math.random()});
      for(let z=m.z0+.55;z<m.z1-.4;z+=.85)places.push({i,x:(m.allee?m.allee(z):0)+(Math.random()-.5)*(m.large||.36),y:m.sol(z),z,d:Math.random()<.5?1:-1,assis:false,rang:.25+Math.random()});
      for(const z of m.trous)for(const x of[-.66,.66])places.push({i,x,y:m.sol(z),z:z+(Math.random()-.5)*.7,d:x<0?1:-1,assis:false,travers:true,rang:.35+Math.random()});
    });
    /* la place du siège « voyageur » reste dégagée */
    const libres=places.filter(p=>!(p.i===r.vue.i&&p.z>r.vue.z-1.8)).sort((a,b)=>a.rang-b.rang);
    return{places,portes,libres};
  }
  /* les places d'une rame, dans l'ordre où elles se remplissent ; éclairées de l'intérieur, lisibles derrière les vitres teintées */
  const asseoir=(r,liste)=>garnir(liste.map(p=>({hote:r.mods[p.i],x:p.x,y:p.y+.55,z:p.z,assis:p.assis,yaw:p.travers?p.d*Math.PI/2:p.d>0?Math.PI:0})));
  const par={};
  for(const t of Object.keys(FLOTTE.joueur)){
    const r=FLOTTE.joueur[t],q=placesDe(r);par[t]={portes:q.portes,libres:q.libres,chez:asseoir(r,q.libres)};
    /* quelques voyageurs dans la rame croisée */
    const f=FLOTTE.face[t];asseoir(f,placesDe(f).places.filter(()=>Math.random()<.22));
  }
  for(const r of Object.values(FLOTTE.autres))asseoir(r,placesDe(r).places.filter(()=>Math.random()<.22));
  let montre=-1;
  function montrer(n){
    const{libres,chez}=par[gameState.rame.type];
    n=Math.max(0,Math.min(libres.length,Math.round(n)));if(n===montre)return;montre=n;
    chez.n=n;
  }

  /* ceux qui descendent : ils sortent par les portes, gagnent le fond du quai et s'éloignent */
  const sortants=new THREE.Group();gameState.scene.add(sortants);window.__sortants=sortants;
  const marcheurs=Array.from({length:16},()=>{const p=personne();p.visible=false;sortants.add(p);return{p,route:[],attente:0};});
  const porte=(j,dehors)=>{const portes=par[gameState.rame.type].portes,d=portes[j%portes.length];return V(gameState.cote[E.k]*(dehors?1.5:1.05),dehors?.34:.55+gameState.rame.MODS[d.i].sol(d.z),d.z).applyMatrix4(gameState.rame.mods[d.i].matrixWorld);};
  let etat=null,montants=[];
  function maj(dt){
    if(E.portes&&(!etat||etat.k!==E.k)){
      gameState.rame.groupe.updateMatrixWorld(true);
      etat={k:E.k,t:0,descend:E.descend,sortis:0,n:Math.min(E.descend,marcheurs.length),ferme:false};
      montants=gameState.attentes[E.k].slice(0,E.monte).filter(p=>p.visible).map((p,i)=>{let j=0,dmin=1e9;
        par[gameState.rame.type].portes.forEach((_,q)=>{const d=porte(q,true).distanceToSquared(p.position);if(d<dmin){dmin=d;j=q;}});return{p,j,t:.9+i*.2,etape:0};});
    }
    if(etat&&E.portes&&etat.k===E.k){
      etat.t+=dt;
      while(etat.sortis<etat.n&&etat.t>.35+etat.sortis*.24){
        const m=marcheurs.find(x=>!x.p.visible)||marcheurs[etat.sortis%marcheurs.length],portes=par[gameState.rame.type].portes,j=(etat.sortis*5+1)%portes.length,d=portes[j];
        const s=E.s-DEMI+((gameState.rame.MODS[d.i].a+gameState.rame.MODS[d.i].b)/2-DEMI)*-1,cd=gameState.cote[E.k],o2=MONDE.st[E.k][2],fond=s+(Math.random()-.5)*4;
        m.p.position.copy(porte(j,false));m.p.visible=true;
        m.route=[porte(j,true),point(fond,VOIE+cd*(o2+1.55),.34),point(fond+(Math.random()<.5?-1:1)*(7+Math.random()*9),VOIE+cd*(o2+1.55),.34)];
        etat.sortis++;
      }
      for(const x of montants){if(!x.p.visible||etat.t<x.t)continue;
        if(marcher(x.p,porte(x.j,x.etape===0),(x.etape?2:3.2)*dt)){if(x.etape)x.p.visible=false;else x.etape=1;}}
    }
    if(etat&&!E.portes&&!etat.ferme){etat.ferme=true;for(const x of montants)x.p.visible=false;montants=[];}
    for(const m of marcheurs){if(!m.p.visible||!m.route.length)continue;if(marcher(m.p,m.route[0],1.9*dt)){m.route.shift();if(!m.route.length)m.p.visible=false;}}
    let n=E.pax;
    if(etat&&E.portes&&etat.k===E.k)n+=-montants.filter(x=>x.p.visible).length+(etat.n?etat.descend*(1-etat.sortis/etat.n):0);
    montrer(n);
    const h=window.__jeu?window.__jeu.amb.choix.h:"midi";clarte.value=h==="nuit"?.85:h==="midi"?.62:.7;
  }
  return{maj,montrer,sortants,occupes:()=>montants.some(x=>x.p.visible),
    changer(){etat=null;montants=[];for(const m of marcheurs){m.p.visible=false;m.route=[];}montre=-1;montrer(E.pax);},
    reset(){etat=null;montants=[];for(const m of marcheurs){m.p.visible=false;m.route=[];}montrer(E.pax);},
    etat:()=>({abord:montre,places:par[gameState.rame.type].libres.length,marcheurs:marcheurs.filter(m=>m.p.visible).length})};
})();
