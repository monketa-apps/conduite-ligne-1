/* voyageurs à bord et à la descente */
import {gameState} from "./state.js";
import {THREE,reglage,V} from "./outils.js";
import {MONDE} from "./donnees.js";
import {DEMI,VOIE,point} from "./city-trace.js";
import {eclairer,BOITE} from "./textures.js";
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
  const teintes=[0xb0413e,0x2f5d8a,0x444a52,0xd09a3c,0x6d4c7d,0x2e6b57,0xc9c4b8,0x1f2a44],peaux=[0xd8a98a,0xc68e6c,0xe8c1a4,0x8d5a3b,0xb0785a],cheveux=[0x2b1d14,0x5a3a22,0x151515,0xb8935a,0x8a8a8a];
  const blanc=new THREE.MeshLambertMaterial({color:0xffffff}),jambe=new THREE.MeshLambertMaterial({color:0x2a2e35});
  const couleur=new THREE.Color(),o=new THREE.Object3D();
  /* éclairés de l'intérieur, pour rester lisibles derrière les vitres teintées, de jour comme de nuit */
  const clarte=reglage(.34);
  for(const m of[blanc,jambe])eclairer(m,clarte);
  function garnir(r,liste){
    return r.MODS.map((m,i)=>{
      const ici=liste.filter(p=>p.i===i);if(!ici.length)return null;
      const faire=(mat2,n)=>{const im=new THREE.InstancedMesh(BOITE,mat2,n);im.frustumCulled=false;r.mods[i].add(im);return im;};
      const torse=faire(blanc,ici.length),tete=faire(blanc,ici.length),poil=faire(blanc,ici.length),jambes=faire(jambe,ici.length);
      const poser2=(im,k,x,y,z,w,h,l,ry)=>{o.position.set(x,y,z);o.scale.set(w,h,l);o.rotation.set(0,ry||0,0);o.updateMatrix();im.setMatrixAt(k,o.matrix);};
      ici.forEach((p,k)=>{
        const ry=p.travers?Math.PI/2:0,av=p.travers?0:-p.d;    // sens du regard
        const h=p.y;
        if(p.assis){poser2(torse,k,p.x,1.38+h,p.z,.31,.56,.22);poser2(tete,k,p.x,1.82+h,p.z,.25,.27,.25);poser2(poil,k,p.x,1.99+h,p.z-av*.02,.27,.09,.27);poser2(jambes,k,p.x,1.13+h,p.z+av*.16,.27,.14,.4);}
        else{poser2(torse,k,p.x,1.57+h,p.z,.37,.68,.23,ry);poser2(tete,k,p.x,2.05+h,p.z,.23,.25,.23,ry);poser2(poil,k,p.x,2.2+h,p.z,.25,.09,.25,ry);poser2(jambes,k,p.x,.89+h,p.z,.27,.68,.19,ry);}
        torse.setColorAt(k,couleur.set(teintes[Math.random()*teintes.length|0]));tete.setColorAt(k,couleur.set(peaux[Math.random()*peaux.length|0]));
        poil.setColorAt(k,couleur.set(cheveux[Math.random()*cheveux.length|0]));
      });
      return[torse,tete,poil,jambes];
    });
  }
  const par={};
  for(const t of Object.keys(FLOTTE.joueur)){
    const r=FLOTTE.joueur[t],q=placesDe(r);par[t]={portes:q.portes,libres:q.libres,chez:garnir(r,q.libres)};
    /* quelques voyageurs dans la rame croisée */
    const f=FLOTTE.face[t];garnir(f,placesDe(f).places.filter(()=>Math.random()<.22));
  }
  for(const r of Object.values(FLOTTE.autres))garnir(r,placesDe(r).places.filter(()=>Math.random()<.22));
  let montre=-1;
  function montrer(n){
    const{libres,chez}=par[gameState.rame.type];
    n=Math.max(0,Math.min(libres.length,Math.round(n)));if(n===montre)return;montre=n;
    const nb=gameState.rame.MODS.map(()=>0);for(let k=0;k<n;k++)nb[libres[k].i]++;
    chez.forEach((l,i)=>{if(l)for(const im of l){im.count=nb[i];im.visible=nb[i]>0;}});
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
