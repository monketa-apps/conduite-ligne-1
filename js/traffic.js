/* imprévus, circulation, voie partagée et signaux du tram */
import {gameState} from "./state.js";
import {souffle,THREE,$} from "./outils.js";
import {LIGNE_CHOISIE,L1} from "./lignes.js";
import {LIGNE,ROUTE,MONDE,FRACHON} from "./donnees.js";
import {lire,ASPHALTE,DEMI,LRAME,VOIE,dansTalus,SOUT,profTunnel,PERIPH,relief,dansPartage,RESEAU,PARTAGES,point,TRX,TRZ,trAL,dansTranchee,tang,cap,marque,versRetour,ecartRetour,courbes} from "./city-trace.js";
import {mat,BOITE,boite} from "./textures.js";
import {profEau,DESSINS,fond} from "./city-sol.js";
import {REELS,traversee,distVoie,voisins} from "./city-voies.js";
import {hauteurBati,panneau} from "./city-batiments.js";
import {personne} from "./city-stations.js";
import {signaux} from "./city-arbres.js";
import {toile,FLOTTE,panneNouvelle,placer} from "./tram.js";
import {E,entre,limite,limiteVoie,dire,attendre} from "./tram-conduite.js";
import {son} from "./audio.js";

/* ---------- imprévus sur la ligne ---------- */
const FEU_PANNE=new THREE.MeshBasicMaterial({color:0xffa31a}),feuxPanne=[];
for(const r of Object.values(FLOTTE.panne))for(const[i,s]of[[0,-1],[r.MODS.length-1,1]])for(const x of[-.86,.86])for(const y of[1.55,r.type==="citadis"?3.0:2.66])
  feuxPanne.push(boite(r.mods[i],.3,.2,.1,x,y,s*(r.MODS[i].len/2+(y>2?-(r.type==="citadis"?1.7:r.nl*.75):.05)),FEU_PANNE));
feuxPanne.forEach(o=>o.userData.vif=o.userData.panne=true);
const ORANGE=new THREE.MeshBasicMaterial({color:0xffa31a}),VITRE=new THREE.MeshPhongMaterial({color:0x14222c,specular:0x9ab8cc,shininess:90});
const PHARE=new THREE.MeshBasicMaterial({color:0xfff6d8}),FEU=new THREE.MeshBasicMaterial({color:0xd8261c});
/* côté opposé à l'autre voie */
export function dehors(s){const p=point(s),r=gameState.retour.proche(p.x,p.z,30);if(!r)return 1;const q=gameState.retour.pt(r.s);return point(s,VOIE+3).distanceToSquared(q)>point(s,VOIE-3).distanceToSquared(q)?1:-1;}
function carrosserie(v,c){
  boite(v,1.78,.52,4.1,0,.72,0,c);boite(v,1.66,.52,2.1,0,1.24,.25,VITRE);boite(v,1.7,.08,1.7,0,1.53,.3,c);
  for(const x of[-.82,.82])for(const z of[-.55,.3,1.15])boite(v,.06,.5,.09,x,1.24,z,c);
  for(const x of[-.86,.86])for(const z of[-1.35,1.35]){const r=new THREE.Mesh(new THREE.CylinderGeometry(.34,.34,.24,16),mat(0x141516));r.rotation.z=Math.PI/2;r.position.set(x,.36,z);v.add(r);
    const j=new THREE.Mesh(new THREE.CylinderGeometry(.18,.18,.26,12),mat(0xb8bec4));j.rotation.z=Math.PI/2;j.position.set(x,.36,z);v.add(j);}
  for(const x of[-.62,.62]){boite(v,.36,.16,.06,x,.78,-2.07,PHARE);boite(v,.36,.16,.06,x,.78,2.07,FEU);}
}
const CHOC_FORT=20/3.6;   // à partir de 20 km/h d'écart, un choc avec une voiture ou une rame fait dérailler
gameState.evt=(()=>{
  let actifs=true;try{actifs=localStorage.getItem("tram-imprevus")!=="0";}catch(e){}
  let liste=[],clignote=0;
  const hasard=(a,b)=>a+Math.random()*(b-a);
  const groupe=(s,lat=0)=>{const g=new THREE.Group();g.position.copy(point(s,VOIE+lat));g.rotation.y=cap(tang(s));gameState.scene.add(g);return g;};
  const degage=(s,lat)=>{const p=point(s,VOIE+lat);return !hauteurBati(p.x,p.z)&&!profEau(p.x,p.z);};

  /* --- les objets de chaque imprévu --- */
  function voiture(ev){
    const g=ev.g=groupe(ev.s),v=ev.objet=new THREE.Group();v.rotation.y=Math.atan2(-ev.dir[0],-ev.dir[1])-g.rotation.y;g.add(v);
    ev.avant=[-Math.sin(v.rotation.y),-Math.cos(v.rotation.y)];ev.cote=ev.avant[0]<0?-1:1;
    const c=[0xc0392b,0x2b5fa8,0xe8e8e6,0x6d7278,0xd9a22b][Math.random()*5|0];
    carrosserie(v,c);
    ev.feux=[];
    for(const x of[-.86,.86])for(const z of[-2.02,2.02])ev.feux.push(boite(v,.13,.13,.13,x,.9,z,ORANGE));
  }
  function partirDeLaVoie(ev){
    ev.depart=true;ev.x=0;ev.vit=.4;
    const c=point(ev.s,VOIE),[ux,uz]=ev.dir;
    const voie=trafic.sortie(c.x,c.z,ux,uz);if(!voie)return;       // pas de chaussée de ce côté : elle se dégage tout droit
    const r=ev.g.rotation.y+ev.objet.rotation.y,hx=-Math.sin(r),hz=-Math.cos(r);
    ev.g.rotation.y=r;ev.objet.rotation.y=0;
    ev.hote=trafic.inviter(voie,{g:ev.g,x:ev.g.position.x,z:ev.g.position.z,hx,hz});
  }
  function pieton(ev){
    const g=ev.g=groupe(ev.s),p=ev.objet=personne();boite(p,.09,.15,.03,.14,1.3,-.2,PHARE);p.position.set(-4.6*ev.cote,0,0);p.rotation.y=Math.PI/2*ev.cote;g.add(p);ev.lat=-4.6;
  }
  function travaux(ev){
    const g=ev.g=new THREE.Group();gameState.scene.add(g);ev.feux=[];ev.ouvriers=[];
    const c=dehors(ev.s+ev.L/2);
    const pose=(s,lat)=>{const h=groupe(s,lat*c);g.add(h);return h;};
    for(let d=0;d<=ev.L;d+=3.4){
      if(degage(ev.s+d,2.15*c)){const h=pose(ev.s+d,2.15);
        for(let k=0;k<4;k++)boite(h,.09,.34,.7,0,.72,-1.05+k*.7,k%2?0xf4f4f4:0xd8261c);
        for(const z of[-1.2,1.2]){boite(h,.09,.9,.09,0,.45,z,0x55595d);boite(h,.5,.07,.14,0,.04,z,0x55595d);}
        if(Math.round(d/3.4)%3===0)ev.feux.push(boite(h,.17,.17,.17,0,1.02,0,ORANGE));}
    }
    for(let d=-9;d<=ev.L+6;d+=d<0||d>ev.L-3?3:11){if(!degage(ev.s+d,1.75*c))continue;const h=pose(ev.s+d,1.72);
      const k=new THREE.Mesh(new THREE.ConeGeometry(.17,.62,10),mat(0xff6a13));k.position.y=.33;h.add(k);
      boite(h,.2,.09,.2,0,.32,0,0xf4f4f4);boite(h,.4,.05,.4,0,.03,0,0x2a2e35);}
    for(let i=0;i<5;i++){const d=ev.L*(.16+i*.17)+hasard(-2,2),lat=hasard(2.8,3.7);if(!degage(ev.s+d,lat*c))continue;
      const h=pose(ev.s+d,lat),w=new THREE.Group();h.add(w);
      boite(w,.3,.7,.22,0,.35,0,0x33404f);boite(w,.46,.68,.3,0,1.04,0,0xff7a1a);boite(w,.48,.1,.32,0,.98,0,0xe6f04a);boite(w,.25,.27,.25,0,1.53,0,0xd8a98a);boite(w,.36,.15,.36,0,1.72,0,i%2?0xffffff:0xffd21f);
      const manche=boite(w,.05,1.15,.05,.34,.75,-.2,0x8a5a34);manche.rotation.x=.5;w.rotation.y=hasard(-3,3);ev.ouvriers.push({w,phase:i*1.7});}
    if(degage(ev.s+ev.L*.55,4.3*c)){const h=pose(ev.s+ev.L*.55,4.2),j=0xf2b705;   // mini-pelle
      for(const x of[-.55,.55])boite(h,.32,.36,2,x,.2,0,0x22262a);
      boite(h,1.35,.5,1.6,0,.66,.1,j);boite(h,.8,.9,.8,-.22,1.35,.4,VITRE);boite(h,.86,.08,.86,-.22,1.84,.4,j);boite(h,.5,.55,.5,.34,1.05,.5,j);
      const b1=boite(h,.18,.18,1.7,.34,1.6,-.9,j);b1.rotation.x=.55;const b2=boite(h,.14,.14,1.35,.34,1.45,-2.05,j);b2.rotation.x=-.8;boite(h,.55,.3,.42,.34,.85,-2.4,0x4a4e52);}
    const rond=(txt,fin)=>{const t=toile(128,128,x=>{x.fillStyle="#fff";x.beginPath();x.arc(64,64,62,0,7);x.fill();x.strokeStyle=fin?"#333":"#d8261c";x.lineWidth=fin?6:14;x.beginPath();x.arc(64,64,54,0,7);x.stroke();
      x.fillStyle="#111";x.font="700 62px Arial";x.textAlign="center";x.textBaseline="middle";x.fillText(txt,64,68);});
      return new THREE.Mesh(new THREE.CircleGeometry(.48,32),new THREE.MeshBasicMaterial({map:t}));};
    const panneauSur=(s,obj,y,sous)=>{const lat=degage(s,2.2*c)?2.2:1.8,h=pose(s,lat);boite(h,.08,y,.08,0,y/2,0,0x55595d);obj.position.set(0,y,.06);h.add(obj);
      if(sous){sous.position.set(0,y-.75,.06);h.add(sous);}};
    panneauSur(ev.s-28,panneau("TRAVAUX",1.5,.42,"#ffd21f","#111111",true),2.3);
    panneauSur(ev.s-4,rond("15"),2.75,panneau("15 km/h",1.1,.34,"#ffd21f","#111111",true));
    panneauSur(ev.s+ev.L+4,rond("//",true),2.4,panneau("FIN",.8,.34,"#ffffff","#111111",true));
  }
  function manif(ev){
    const g=ev.g=groupe(ev.s),c=ev.cote=dehors(ev.s+8),N=84;
    const blanc=new THREE.MeshLambertMaterial({color:0xffffff}),noirJ=new THREE.MeshLambertMaterial({color:0x2a2e35});
    const faire=m=>{const im=new THREE.InstancedMesh(BOITE,m,N);im.frustumCulled=false;g.add(im);return im;};
    ev.im=[faire(noirJ),faire(blanc),faire(blanc)];
    const couleur=new THREE.Color(),vives=[0xe0b000,0xd8261c,0x2f5d8a,0x444a52,0x2e8b57,0x6d4c7d,0xe8e8e6];
    ev.gens=Array.from({length:N},(_,i)=>{const bord2=Math.random()<.2;
      const x=c*(bord2?hasard(2.2,4.6):hasard(-2.1,2.1)),z=-hasard(0,17);
      ev.im[1].setColorAt(i,couleur.set(vives[Math.random()*vives.length|0]));ev.im[2].setColorAt(i,couleur.set([0xd8a98a,0xc68e6c,0xe8c1a4,0x8d5a3b][Math.random()*4|0]));
      return{x,z,but:c*hasard(3.3,6),retard:hasard(0,6),phase:hasard(0,7)};});
    /* banderoles unies et drapeaux, sans slogan */
    ev.porte=[];
    const banderole=(x,z,teinte)=>{const b=new THREE.Group();b.position.set(x,0,z);g.add(b);
      for(const u of[-1.15,1.15])boite(b,.05,2.5,.05,u,1.25,0,0x8a5a34);boite(b,2.3,.7,.04,0,2.2,0,teinte);boite(b,2.3,.12,.05,0,2.2,0,0xf4f4f4);
      ev.porte.push({o:b,x,but:c*hasard(4,5),retard:hasard(1,4)});};
    banderole(-.4*c,.3,0xf2b705);banderole(.5*c,-6,0xd8261c);banderole(-.2*c,-12,0x2f5d8a);
    for(let i=0;i<9;i++){const b=new THREE.Group(),x=c*hasard(-2,2);b.position.set(x,0,-hasard(1,17));g.add(b);
      boite(b,.04,2.7,.04,0,1.6,0,0x8a5a34);boite(b,.62,.42,.03,.31,2.74,0,vives[i%3]);ev.porte.push({o:b,x,but:c*hasard(3.5,6),retard:hasard(0,5)});}
  }
  const o=new THREE.Object3D();
  function bougerFoule(ev,dt){
    if(ev.disperse)ev.td+=dt;
    let reste=0;
    ev.gens.forEach((p,i)=>{
      if(ev.disperse&&ev.td>p.retard&&Math.abs(p.x-p.but)>.05)p.x+=Math.sign(p.but-p.x)*Math.min(1.3*dt,Math.abs(p.but-p.x));
      if(p.x*ev.cote<2.2)reste++;
      if(p.chute)p.chute=Math.min(1,p.chute+dt/.6);   // renversée par la rame : couchée au bord de la voie
      const saut=p.chute?0:Math.abs(Math.sin(ev.t*3+p.phase))*.06,a=(p.chute||0)*Math.PI/2,si=Math.sin(a),co=Math.cos(a),k=p.parti?0:1;
      const mettre=(n,y,w,h,l)=>{o.position.set(p.x+ev.cote*si*y,co*y+.18*si+saut,p.z);o.rotation.z=-ev.cote*a;o.scale.set(w*k,h*k,l*k);o.updateMatrix();ev.im[n].setMatrixAt(i,o.matrix);};
      mettre(0,.33,.3,.66,.22);mettre(1,1.01,.43,.72,.28);mettre(2,1.53,.26,.28,.26);
    });
    for(const im of ev.im)im.instanceMatrix.needsUpdate=true;
    for(const b of ev.porte)if(ev.disperse&&ev.td>b.retard&&Math.abs(b.x-b.but)>.05){b.x+=Math.sign(b.but-b.x)*Math.min(1.5*dt,Math.abs(b.but-b.x));b.o.position.x=b.x;}
    return reste;
  }

  /* la rame entre dans la foule : les plus proches tombent sur le côté, tout le monde s'écarte */
  function renverser(ev){
    ev.disperse=true;ev.td=ev.td||0;
    const touches=ev.gens.filter(p=>p.x*ev.cote<2.2).sort((a,b)=>b.z-a.z).slice(0,2);
    touches.forEach((p,i)=>{p.x=p.but=2.25*ev.cote;p.z=-1-i*1.3;p.chute=.01;});
    gameState.accident.secourir(ev.s+1.6,()=>{for(const p of touches)p.parti=true;});
  }

  /* --- répartition sur le parcours --- */
  function creer(type,s,extra){return Object.assign({type,s,t:0,etat:"prevu",cote:Math.random()<.5?1:-1,L:Math.round(hasard(90,130))},extra);}
  function jeter(ev){if(ev.hote)trafic.retirerInvite(ev.hote);if(ev.g){gameState.delotir(ev.g);gameState.scene.remove(ev.g);gameState.liberer(ev.g);ev.g=null;}if(ev.type==="panne")gameState.panne.groupe.visible=false;}
  /* un endroit de plain-pied, avec de la place des deux côtés pour arriver et repartir */
  const plat=s=>{const p=point(s);return Math.abs(relief(p.x,p.z))<.3&&!dansTalus(p.x,p.z,5)&&!(gameState.unique&&s>gameState.unique.a-150&&s<gameState.unique.b+150);};
  const enTravers=(s,x,z)=>{const t=tang(s),l=Math.hypot(x,z)||1;return Math.abs(t.x*x+t.z*z)/l<.85;};
  /* la chaussée dessinée : une voiture ne tombe que là où l'on voit une rue de part et d'autre de la voie */
  let chaussees=null;
  function surRue(x,z,s){
    if(!chaussees){chaussees=[];for(const r of MONDE.rues){if(r[0]!==0)continue;const p=lire(r[3]);for(let i=1;i<p.length;i++)chaussees.push([p[i-1][0],p[i-1][1],p[i][0],p[i][1],r[1]/2+.8]);}}
    return chaussees.some(([ax,az,bx,bz,l])=>{if(x<Math.min(ax,bx)-l||x>Math.max(ax,bx)+l||z<Math.min(az,bz)-l||z>Math.max(az,bz)+l)return false;
      const dx=bx-ax,dz=bz-az,t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1)));return Math.hypot(x-ax-t*dx,z-az-t*dz)<l&&(s===undefined||enTravers(s,dx/(Math.hypot(dx,dz)||1),dz/(Math.hypot(dx,dz)||1)));});
  }
  /* les rues (avec circulation) qui croisent la voie que l'on suit */
  function rues(){
    const l=[];
    for(const c of trafic.traversees()){if(c.partage)continue;
      const sur=[];for(const[x,z]of c.pts){const r=gameState.aller.proche(x,z,3.3);if(r)sur.push(r.s);}
      if(!sur.length||c.pts.length<2)continue;
      const s=(Math.min(...sur)+Math.max(...sur))/2,a=c.pts[0],b=c.pts[c.pts.length-1],n=Math.hypot(b[0]-a[0],b[1]-a[1])||1,dir=[(b[0]-a[0])/n,(b[1]-a[1])/n];
      const m=point(s);
      if(plat(s)&&enTravers(s,dir[0],dir[1])&&[-9,-4.5,0,4.5,9].every(d=>surRue(m.x+dir[0]*d,m.z+dir[1]*d,d?undefined:s)))l.push({s,dir});
    }
    return l;
  }
  /* les passages piétons : ces mêmes rues, et les chemins qui traversent les voies */
  function passages(){
    const l=rues().map(r=>r.s);
    for(const r of MONDE.rues){if(r[0]!==1||r[2])continue;const p=lire(r[3]);
      for(let i=1;i<p.length;i++){const[ax,az]=p[i-1],[bx,bz]=p[i],n=Math.hypot(bx-ax,bz-az);if(!n||!gameState.aller.proche((ax+bx)/2,(az+bz)/2,n/2+2))continue;
        for(let d=0;d<=n;d+=1){const v=gameState.aller.proche(ax+(bx-ax)*d/n,az+(bz-az)*d/n,.8);if(!v)continue;if(plat(v.s)&&enTravers(v.s,bx-ax,bz-az))l.push(v.s);break;}}}
    return l.filter(s=>degage(s,4.6)&&degage(s,-4.6)&&degage(s,2.6)&&degage(s,-2.6));
  }
  const auHasard=l=>l[Math.random()*l.length|0];
  function reset(k){
    liste.forEach(jeter);liste=[];if(!actifs)return;
    const voitures=rues(),pietons=passages(),creux=[];
    for(let j=k;j<gameState.dernier;j++){
      const de=gameState.sStop[j]+DEMI,vers=gameState.sStop[j+1],ici={j};
      const a=de+135,b=vers-125;
      if(b>=a+10){const s=hasard(a,b),p=point(s);
        if(!(gameState.unique&&s>gameState.unique.a-150&&s<gameState.unique.b+150)&&Math.abs(relief(p.x,p.z))<=.3&&relief(point(s+90).x,point(s+90).z)>=-.3)Object.assign(ici,{a,b,s});}
      const v=voitures.filter(x=>x.s>de+80&&x.s<vers-50),w=pietons.filter(x=>x>de+60&&x<vers-40);
      if(v.length)ici.voiture=auHasard(v);
      if(w.length)ici.pieton=auHasard(w);
      /* la manifestation : uniquement au centre-ville */
      const zone=LIGNE_CHOISIE.manif, ma=de+50,mb=vers-45;
      if(mb>ma){const s=hasard(ma,mb);if(zone&&entre(s,...zone)&&entre(s+17,...zone)&&plat(s))ici.manif=s;}
      creux.push(ici);
    }
    const pris=new Set(),centre=creux.filter(c=>c.manif!==undefined);
    if(centre.length){const c=auHasard(centre);liste.push(creer("manif",c.manif));pris.add(c.j);}
    /* un imprévu dès les premières stations, puis environ un intervalle sur trois */
    const possible=(c,t)=>t==="voiture"?!!c.voiture:t==="pieton"?c.pieton!==undefined:c.s!==undefined;
    const reste=creux.filter(c=>!pris.has(c.j)&&["voiture","pieton","travaux"].some(t=>possible(c,t)));
    const sacs=["pieton","travaux","voiture","panne","pieton","travaux","voiture"].sort(()=>Math.random()-.5),voulu=Math.min(sacs.length,Math.max(1,Math.round(creux.length*.4)));
    const choisis=reste.length?[reste.shift()]:[];
    reste.sort(()=>Math.random()-.5);
    for(const c of reste){if(choisis.length>=voulu)break;if(choisis.every(d=>Math.abs(d.j-c.j)>1))choisis.push(c);}
    choisis.forEach((c,i)=>{
      let n=sacs.findIndex(t=>possible(c,t));if(n<0)return;const type=sacs.splice(n,1)[0];
      if(type==="voiture")liste.push(creer(type,c.voiture.s,{dir:c.voiture.dir}));
      else if(type==="pieton")liste.push(creer(type,c.pieton));
      else liste.push(creer(type,Math.max(c.a,type==="travaux"?Math.min(c.s,c.b-60):c.s)));
    });
    liste.sort((a,b)=>a.s-b.s);
  }

  /* point d'arrêt imposé par un imprévu : distance restante depuis l'avant de la rame */
  const bloque=ev=>ev.etat!=="fini"&&ev.etat!=="prevu"&&(ev.type==="pieton"?Math.abs(ev.lat)<1.9&&!ev.part:ev.type==="travaux"?false:!ev.libre);
  const face=ev=>ev.type==="voiture"?ev.s-1.3:ev.s;
  function obstacle(){for(const ev of liste){if(!bloque(ev))continue;const e=face(ev)-E.s;if(e>-3&&e<300)return e;}return null;}
  function limite(s){for(const ev of liste)if(ev.type==="travaux"&&ev.etat!=="fini"&&s>ev.s-6&&s<ev.s+ev.L+LRAME)return 15;return 0;}
  /* ecart : vitesse du choc, par rapport à ce qui est heurté */
  function choc(ev,texte,ecart=E.v){
    ev.choc=true;E.score-=300;const c=dehors(ev.s),fort=ecart>=CHOC_FORT,vit=Math.round(E.v*3.6)+" km/h";
    if(ev.type==="pieton"){   // la rame freine d'urgence et reste sur place jusqu'à la fin de l'intervention
      const v=ev.jet=Math.min(5,E.v*.3);ev.blesse=.01;ev.lat0=ev.lat*ev.cote;ev.bord=c;gameState.accident.secourir(ev.s+v,()=>{if(ev.g)ev.objet.visible=false;});return;}
    if(fort&&ev.type==="voiture"){if(ev.hote){trafic.retirerInvite(ev.hote);ev.hote=null;}
      ev.g.rotation.y+=ev.objet.rotation.y;ev.objet.rotation.y=0;ev.objet.position.set(0,0,0);gameState.accident.derailer("voiture","Collision avec une voiture à "+vit+".",{c,auto:ev.g});return;}
    if(fort&&ev.type==="panne"){gameState.accident.derailer("panne","Collision avec la rame de devant à "+vit+".",{c,ev});return;}
    E.v=0;E.a=0;E.urg=false;E.cmd=0;$("levier").value=0;if(face(ev)-E.s>-3)E.s=Math.min(E.s,face(ev)-.8);
    dire(texte,4);gameState.accident.secousse(ecart);
    if(ev.type==="voiture"){ev.t=0;ev.pousse=Math.min(1.4,.3+ecart*.2);ev.pousseCote=c;}   // poussée de côté, elle repart ensuite
    else if(ev.type==="manif")renverser(ev);
  }
  function fin(ev,bravo){ev.etat="fini";if(bravo&&!ev.choc){E.score+=50;dire(bravo,3);}}

  function maj(dt){
    clignote+=dt;const allume=clignote%.8<.45;
    for(const f of feuxPanne)f.visible=allume;
    for(const ev of liste){
      const d=face(ev)-E.s;
      if(ev.etat==="fini"){
        if(ev.type==="travaux"&&d<-ev.L-300||ev.type!=="travaux"&&ev.type!=="panne"&&d<-200)jeter(ev);
        continue;
      }
      if(ev.etat==="prevu"){
        if(d>40&&d<330&&gameState.circ&&!gameState.circ.libre(ev.s))continue;
        if(ev.type==="pieton"){
          if(d<Math.max(40,E.v*2.2+E.v*E.v/2.4+8)&&d>5){ev.etat="actif";ev.lat=-4.6;pieton(ev);gameState.lotir(ev.g,[ev.g]);dire("Attention, un piéton traverse !",3);}
        }else if(d<330&&d>40){
          ev.etat="actif";ev.libre=false;
          if(ev.type==="voiture")voiture(ev);else if(ev.type==="travaux")travaux(ev);else if(ev.type==="manif")manif(ev);
          else{panneNouvelle();ev.v=0;ev.attente=0;}
          if(ev.g)gameState.lotir(ev.g,[ev.g]);
          dire("PCC : "+{voiture:"un véhicule est arrêté sur la voie.",travaux:"travaux sur la voie, 15 km/h.",manif:"manifestation en centre-ville, soyez prêt à vous arrêter.",panne:"une rame est en panne devant vous."}[ev.type],5);
        }else if(d<=40)ev.etat="fini";   // trop près pour être annoncé
        continue;
      }
      if(!ev.g&&ev.type!=="panne")continue;
      ev.t+=dt;
      if(ev.type==="pieton"){
        const c=ev.cote;
        if(ev.blesse){
          const u=ev.blesse=Math.min(1,ev.blesse+dt/.7),p=ev.objet;
          p.position.set(ev.lat0+(2.6*ev.bord-ev.lat0)*u,.2*u+Math.sin(Math.PI*u)*.5,-ev.jet*u);p.rotation.z=Math.PI/2*u;
          if(!(E.secours>0)){fin(ev,"");jeter(ev);}
          continue;}
        const longe=d<1&&d>-LRAME-1&&ev.lat<=-1.55;   // il attend que la rame soit passée
        if(!ev.part){
          if(ev.lat<0&&!longe)ev.lat=Math.min(0,ev.lat+2.3*dt);
          if(ev.lat>-.1&&E.v<.7)ev.attente=(ev.attente||0)+dt;
          if(ev.attente>.8||ev.gong&&(ev.gong+=dt)>1.6||ev.t>16)ev.part=true;
        }else if(!longe)ev.lat+=2.5*dt;
        if(d<.8&&d>-1.5&&Math.abs(ev.lat)<1.5&&E.v>.3){choc(ev,"");continue;}
        ev.objet.position.set(ev.lat*c,Math.abs(Math.sin(ev.t*7))*(ev.part||ev.lat<0?.05:0),0);
        if(ev.lat>4.6){fin(ev,"Piéton évité");ev.lat=9;}
      }else if(ev.type==="voiture"){
        for(const f of ev.feux)f.visible=allume&&!ev.hote;
        if(ev.pousse>0){const p=Math.min(ev.pousse,2.5*dt);ev.pousse-=p;const t=tang(ev.s);ev.g.position.addScaledVector(t,p);ev.g.rotation.y+=ev.pousseCote*p*.3;}
        if(!ev.depart){
          if(E.v<.3&&d<70&&d>-2)ev.attente=(ev.attente||0)+dt;
          if(E.auto&&ev.attente>1&&!ev.gong){son.gong();gong();}
          if(ev.gong&&(ev.gong+=dt)>2.2||ev.attente>14||ev.choc&&ev.t>2&&E.v<.1)partirDeLaVoie(ev);
          if(!ev.choc&&d<0&&d>-3&&E.v>.3)choc(ev,"Voiture heurtée");
        }else if(ev.hote){
          const c=point(ev.s,VOIE),q=ev.g.position,h=ev.hote;
          if(h.phase!=="attend"&&(h.fini||h.phase==="roule"||Math.hypot(q.x-c.x,q.z-c.z)>3.7)){ev.libre=true;fin(ev,"Voie dégagée");}
          else if(!ev.choc&&d<0&&d>-3&&E.v>.3)choc(ev,"Voiture heurtée");
        }else{ev.vit=Math.min(6,ev.vit+2.2*dt);ev.x+=ev.vit*dt;ev.objet.position.set(ev.avant[0]*ev.x,0,ev.avant[1]*ev.x);
          if(ev.x*Math.abs(ev.avant[0])>6){ev.g.visible=false;ev.libre=true;fin(ev,"Voie dégagée");}else if(!ev.choc&&d<0&&d>-3&&E.v>.3&&ev.x<3.5)choc(ev,"Voiture heurtée");}
      }else if(ev.type==="travaux"){
        for(const f of ev.feux)f.visible=allume;
        for(const w of ev.ouvriers)w.w.rotation.x=Math.max(0,Math.sin(ev.t*3+w.phase))*.22;
        if(E.s>ev.s&&E.s<ev.s+ev.L+LRAME&&E.v*3.6>18.5)ev.faute=true;
        if(E.s>ev.s+ev.L+LRAME)fin(ev,ev.faute?"":"Vitesse respectée dans les travaux");
      }else if(ev.type==="manif"){
        const reste=bougerFoule(ev,dt);
        if(!ev.libre){
          if(!ev.disperse&&E.v<.3&&d<70&&d>-2){ev.disperse=true;ev.td=0;dire("La foule libère la voie, patientez.",4);}
          if(ev.disperse&&reste===0&&!(E.secours>0)){ev.libre=true;dire("La voie est libre, repartez au pas.",4);}
          if(!ev.choc&&d<0&&d>-3&&E.v>.3)choc(ev,"Choc dans la foule");
        }else if(E.s>ev.s+22+LRAME)fin(ev,"Manifestation passée sans incident");
      }else{ /* rame en panne */
        if(!ev.libre){
          if(E.v<.3&&d<130&&d>-2){ev.attente+=dt;if(!ev.dit){ev.dit=true;dire("PCC : patientez, les techniciens interviennent.",5);}}
          if(!ev.choc&&d<.3&&d>-3&&E.v>.3){choc(ev,"Choc avec la rame en panne");if(E.deraille)return;}
          if(ev.attente>11){ev.libre=true;ev.v=0;dire("PCC : la panne est réparée, la rame repart.",5);}
        }else{ev.v=Math.min(11,ev.v+.8*dt);ev.s+=ev.v*dt;
          const g=ev.s-E.s;if(g<.8&&g>-3&&E.v>ev.v){if(!ev.choc&&E.v-ev.v>1)choc(ev,"Choc avec la rame devant",E.v-ev.v);if(E.deraille)return;E.s=Math.min(E.s,ev.s-.8);E.v=Math.min(E.v,ev.v);}   // on ne la traverse pas
          if(ev.s-E.s>380||ev.s+LRAME>gameState.LONG-20){gameState.panne.groupe.visible=false;fin(ev,ev.faute?"":"Attente maîtrisée");}}
        if(ev.etat!=="fini")placer(gameState.panne,ev.s+gameState.panne.long,gameState.aller);
      }
      /* le temps perdu à cause d'un imprévu ne compte pas comme du retard */
      if(ev.etat==="actif"&&!(E.secours>0)&&(ev.type==="travaux"?E.s>ev.s-60&&E.s<ev.s+ev.L+LRAME:d<150&&d>-LRAME&&E.v<7))E.admis+=dt*(ev.type==="travaux"?.7:1);
      if(E.deraille)return;
    }
    heurterCirculation();
    bandeau();
  }
  /* les voitures de la circulation, sur les voies partagées */
  let heurtee=null;
  function heurterCirculation(){
    const q=E.v>.3&&!E.deraille?trafic.devantRame(gameState.aller,E.s):null;
    if(!q||q.d>.2||E.v-q.v<.3){if(!q||q.d>3)heurtee=null;return;}
    const ecart=E.v-q.v,fort=ecart>=CHOC_FORT;
    if(fort){
      const g=new THREE.Group(),p=trafic.enlever(q.a);g.position.set(p.x,p.y,p.z);g.rotation.y=Math.atan2(-p.dx,-p.dz);carrosserie(g,0x6d7278);gameState.scene.add(g);
      E.score-=300;gameState.accident.derailer("voiture","Collision avec une voiture à "+Math.round(E.v*3.6)+" km/h.",{c:dehors(E.s),auto:g,seule:true});return;}
    E.v=Math.max(0,q.v-.5);E.a=0;
    if(heurtee!==q.a){heurtee=q.a;E.score-=300;dire("Voiture heurtée",4);gameState.accident.secousse(ecart);}
  }
  /* bandeau d'alerte */
  let affiche="";
  function bandeau(){
    let txt="",klaxon=false;
    for(const ev of liste){
      if(ev.etat!=="actif")continue;const d=face(ev)-E.s,m=Math.max(0,Math.round(d/10)*10)+" m";
      if(ev.type==="pieton"){if(!ev.part&&d<130){txt="Piéton sur la voie : freinez !";klaxon=true;}}
      else if(ev.type==="voiture"){if(!ev.libre&&d<300){txt=d>25?"Voiture sur la voie à "+m:"Voiture sur la voie : klaxonnez";klaxon=true;}}
      else if(ev.type==="travaux"){if(d>0&&d<300)txt="Travaux à "+m+" : 15 km/h";else if(d<=0&&d>-ev.L-LRAME)txt="Travaux : 15 km/h";}
      else if(ev.type==="manif"){if(!ev.libre&&d<300)txt=ev.disperse?"Manifestation : patientez":"Manifestation à "+m+" : arrêtez-vous";}
      else if(!ev.libre&&d<300)txt=d<60&&E.v<.3?"Rame en panne : patientez":"Rame en panne à "+m+" : arrêtez-vous";
      if(txt)break;
    }
    if(E.secours>0){klaxon=false;txt="Rame immobilisée, pompiers : encore "+Math.ceil(E.secours/10)*10+" s";}
    else if(!txt){const z=courbes(gameState.aller).find(z=>E.s<z.b+LRAME&&z.a-E.s<200);if(z)txt=(z.a>E.s?"Courbe à "+Math.round((z.a-E.s)/10)*10+" m : ":"Courbe : ")+limiteVoie(z.a+1)+" km/h";}
    const cle=txt+klaxon;if(cle===affiche)return;affiche=cle;
    $("al-txt").textContent=txt;$("al-gong").hidden=!klaxon;$("alerte").classList.toggle("voir",!!txt);
  }
  function gong(){for(const ev of liste)if(ev.etat==="actif"&&(ev.type==="pieton"||ev.type==="voiture")&&!ev.gong&&face(ev)-E.s<110&&face(ev)-E.s>-3)ev.gong=.01;}
  function bouton2(){$("imprevus").textContent=actifs?"Imprévus : oui":"Imprévus : non";$("imprevus").setAttribute("aria-pressed",actifs);}
  $("imprevus").onclick=()=>{actifs=!actifs;try{localStorage.setItem("tram-imprevus",actifs?"1":"0");}catch(e){}bouton2();
    reset(E.servi?E.k:Math.max(0,E.k-1));bandeau();};
  $("al-gong").onclick=()=>{son.gong();gong();};
  bouton2();
  return{reset(k){reset(k);affiche="?";bandeau();},maj,gong,limite,obstacle,
    devant:()=>{for(const ev of liste)if(ev.type==="panne"&&ev.libre&&ev.etat!=="fini"){const d=ev.s-E.s;if(d>-3&&d<200)return{d,v:ev.v};}return null;},
    voitureEn:s=>liste.some(e=>e.type==="voiture"&&e.etat==="actif"&&!e.libre&&Math.abs(s-e.s)<9),
    panneEn:s=>liste.some(e=>e.type==="panne"&&e.etat!=="fini"&&s>e.s-8&&s<e.s+LRAME+8),
    urgence:()=>{const e=obstacle();return e!==null&&e<130;},
    liste:()=>liste.map(ev=>({type:ev.type,s:Math.round(ev.s),etat:ev.etat,choc:!!ev.choc})),
    forcer(type,s,extra){liste.forEach(jeter);liste=[creer(type,s,extra)];}};
})();

await souffle(74,'Circulation…');
/* ---------- trafic sur les routes voisines ---------- */
export const trafic=await(async()=>{
  /* 1. le réseau routier : des files qui se suivent, chacune avec ses suites (aucune voiture n'arrive à un bout) */
  const lanes=[],carrefours=[],LS=sur=>{const o=[0];for(let i=1;i<sur.length;i++)o.push(o[i-1]+Math.hypot(sur[i][0]-sur[i-1][0],sur[i][1]-sur[i-1][1]));return o;};
  const pres=(ch,x,z)=>{const v=ch.proche(x,z,70);if(!v)return[99,0];const q=ch.pt(v.s);return[Math.hypot(q.x-x,q.z-z),v.s];};
  const long2=(ligne,x,z,ux,uz,m)=>ligne.some((b,i)=>{if(!i)return false;const a=ligne[i-1],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)||1,t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(l*l)));
    return Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t)<m&&Math.abs(dx*ux+dz*uz)/l>.8;});
  /* un morceau de file (points i à k) qui roule sur les rails d'un tronçon partagé : son signal est à l'entrée ;
     « suite » : la file y était déjà avant ce morceau, il n'y a plus rien à attendre */
  function partageDe(q,i,k){
    if(!dansPartage(q[(i+k)>>1].x,q[(i+k)>>1].z))return null;
    let voie=null,entree=null,autre=null;
    for(let j=i;j<k&&!voie;j++)for(const[c,a_]of PARTAGES.flatMap(p=>[[p.voie,p.autre],[p.autre,p.voie]])){const v=c.proche(q[j].x,q[j].z,3);if(!v)continue;const a=c.pt(v.s-1),b=c.pt(v.s+1),l=Math.hypot(b.x-a.x,b.z-a.z);
      if(((b.x-a.x)*q[j].ux+(b.z-a.z)*q[j].uz)/l>.93&&Math.abs((q[j].x-a.x)*(b.z-a.z)-(q[j].z-a.z)*(b.x-a.x))/l<1.1){voie=c;autre=a_;entree=j;break;}}
    if(!voie)return null;
    const o={x:q[entree].x,z:q[entree].z,pts:[],sa:null,sr:null,etat:"eteint",partage:true,suite:entree===0};
    if(!o.suite){for(let j=i;j<entree;j++)if(pres(autre,q[j].x,q[j].z)[0]<1.4){o.pts.push([q[j].x,q[j].z]);break;}
      const e=voie.pt(voie.proche(q[entree].x,q[entree].z,3).s);o.pts.push([e.x,e.z]);}
    return o;}
  let reprise=performance.now();
  const ajouter=async(ligne,suites,genre,creux)=>{
    if(performance.now()-reprise>150){await souffle(76);reprise=performance.now();}
    const cum=LS(ligne),total=cum[cum.length-1],n=Math.max(1,Math.ceil(total/2)),q=[];
    let j=1;
    for(let k=0;k<=n;k++){const s=total*k/n;while(j<ligne.length-1&&cum[j]<s)j++;
      const a=ligne[j-1],b=ligne[j],f=Math.max(0,Math.min(1,(s-cum[j-1])/(cum[j]-cum[j-1]||1))),x=a[0]+(b[0]-a[0])*f,z=a[1]+(b[1]-a[1])*f,l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,ux=(b[0]-a[0])/l,uz=(b[1]-a[1])/l;
      let y=0;
      if(a.length>2)y=a[2]+(b[2]-a[2])*f;
      else if(dansTranchee(x,z)&&Math.abs(ux*TRX+uz*TRZ)>.7)y=relief(x,z);
      if(creux||SOUT&&long2(SOUT.p,x,z,ux,uz,4)||long2(DESSINS.p1,x,z,ux,uz,4)){const p=Math.max(fond(x,z),profTunnel(x,z));if(p>0)y=-p;}
      q.push({x,z,y,s,ux,uz});}
    /* les passages sur les voies */
    const d=q.map(e=>{if(e.y<-2||dansTalus(e.x,e.z,1.5)||dansTranchee(e.x,e.z)&&Math.abs(e.ux*TRX+e.uz*TRZ)<=.7&&Math.abs(trAL(e.x,e.z)[0])<9)return 9;return Math.min(...RESEAU.map(c=>pres(c,e.x,e.z)[0]));});
    const cr=[];
    for(let i=0;i<q.length;){if(d[i]>=3.3){i++;continue;}let k=i;const pts=[];while(k<q.length&&d[k]<3.3){pts.push([q[k].x,q[k].z]);k++;}
      const s0=q[i].s,s1=k<q.length?q[k].s:total;
      const commun=partageDe(q,i,k);if(commun){carrefours.push(commun);cr.push({s0,s1,o:commun});}
      else if(s1-s0<=48){const mx=pts.reduce((a,p)=>a+p[0],0)/pts.length,mz=pts.reduce((a,p)=>a+p[1],0)/pts.length;
        let o=carrefours.find(o=>!o.partage&&Math.abs(o.x-mx)<13&&Math.abs(o.z-mz)<13);
        if(!o){o={x:mx,z:mz,pts:[],sa:null,sr:null,etat:"eteint"};carrefours.push(o);}o.pts.push(...pts);cr.push({s0,s1,o});}
      i=k;}
    const m=q[q.length>>1];
    lanes.push({i:lanes.length,q,L:total,suites,genre,cr,cx:m.x,cz:m.z,p:(()=>{const o=[];let j=1;for(let s=0;s<=total;s+=2){while(j<q.length-1&&q[j].s<s)j++;const a=q[j-1],b=q[j],f=Math.max(0,Math.min(1,(s-a.s)/(b.s-a.s||1)));o.push({x:a.x+(b.x-a.x)*f,z:a.z+(b.z-a.z)*f,y:a.y+(b.y-a.y)*f});}if(o.length<2)o.push({x:q[q.length-1].x,z:q[q.length-1].z,y:q[q.length-1].y});return o;})(),croisements:cr.map(c=>({d0:c.s0,d1:c.s1,o:c.o}))});
  };
  for(const[code,suites,genre]of ROUTE.files)await ajouter(lire(code),suites,genre,false);
  if(FRACHON)for(const sn of[1,-1]){const L_=FRACHON.axe.map(([x,z,p,ux,uz])=>[x-uz*sn*3.6,z+ux*sn*3.6,-p]);await ajouter(sn>0?L_:L_.reverse(),[],0,false);}
  for(const p of PERIPH.files)await ajouter(p.map(q=>q.slice()),[],0,true);   // le périphérique, dans sa tranchée
  const preds=lanes.map(()=>[]);for(const l of lanes)for(const j of l.suites)preds[j].push(l.i);
  /* un trajet : les points tous les 2 m des files traversées l'une après l'autre */
  const choisir=(l,plan)=>{const S=lanes[l].suites;if(!S.length)return null;
    if(plan&&plan.length){const j=plan.shift();if(S.includes(j))return j;}
    const a=lanes[l].q[lanes[l].q.length-1],poids=S.map(j=>{const q=lanes[j].q,b=q[q.length-1];return lanes[j].genre===2?.04:.4+2*Math.max(0,a.ux*b.ux+a.uz*b.uz);});
    let t=Math.random()*poids.reduce((s,v)=>s+v,0);for(let k=0;k<S.length;k++){t-=poids[k];if(t<=0)return S[k];}return S[S.length-1];};
  function pousser(c,l,avecCroisements){
    const q=lanes[l].q,s0=c.s;
    for(let i=1;i<q.length;i++){const a=q[i-1],b=q[i],d=b.s-a.s;
      while(c.p.length*2<=c.s+d+1e-6){const f=d?Math.max(0,Math.min(1,(c.p.length*2-c.s)/d)):0;c.p.push({x:a.x+(b.x-a.x)*f,z:a.z+(b.z-a.z)*f,y:a.y+(b.y-a.y)*f});}
      c.s+=d;}
    if(avecCroisements!==false)for(const k of lanes[l].cr){const der=c.croisements[c.croisements.length-1],d0=s0+k.s0,d1=s0+k.s1;
      if(der&&der.o===k.o&&d0<der.d1+2)der.d1=Math.max(der.d1,d1);else c.croisements.push({d0,d1,o:k.o});}
    c.L=Math.max(0,(c.p.length-1)*2);c.der=l;
  }
  function chemin(l,plan){const c={p:[],s:0,L:0,croisements:[],autos:[],der:l,plan:plan||null,debut:l};pousser(c,l);return c;}
  function prolonger(c,d){let n=0;while(c.L<d+120&&n++<60){const j=choisir(c.der,c.plan);if(j===null)break;pousser(c,j);}}
  /* la longueur déjà parcourue est oubliée au fur et à mesure, sans dépasser le bout d'une rue sans suite */
  function oublier(a){const c=a.file,d=Math.min(a.d,c.L);if(d<300)return;const k=Math.floor((d-60)/2),m=k*2;c.p.splice(0,k);a.d-=m;c.s-=m;c.L-=m;
    c.croisements=c.croisements.filter(x=>x.d1>m);for(const x of c.croisements){x.d0-=m;x.d1-=m;}}
  const files=lanes;
  /* les abords de chaque traversée, pour y planter les signaux */
  const abords=[];for(const l of lanes){if(!l.cr.length)continue;const c={p:[],s:0,L:0,croisements:[],der:l.i};
    const avant=preds[l.i][0];if(avant!==undefined){const p2=preds[avant][0];if(p2!==undefined&&lanes[avant].L<20)pousser(c,p2,false);pousser(c,avant,false);}
    pousser(c,l.i);if(l.suites.length)pousser(c,l.suites[0],false);abords.push(c);}
  /* 3. un petit parc de voitures, redéployé autour de la rame */
  const N=24,groupe=new THREE.Group();gameState.scene.add(groupe);
  const faire=(m,n)=>{const im=new THREE.InstancedMesh(BOITE,m,n);im.frustumCulled=false;groupe.add(im);return im;};
  const peinture=new THREE.MeshLambertMaterial({color:0xffffff});
  const caisse=faire(peinture,N),toit=faire(peinture,N),vitres=faire(mat(0x1b2a35),N),roues=faire(mat(0x141516),N*4),
    phares=faire(new THREE.MeshBasicMaterial({color:0xfff6d8}),N*2),feux=faire(new THREE.MeshBasicMaterial({color:0xd8261c}),N*2);
  const teintes=[0xc0392b,0x2b5fa8,0xe8e8e6,0xf4f4f2,0x6d7278,0x222428,0x9aa1a7,0xd9a22b,0x3f7d5a],couleur=new THREE.Color();
  const autos=Array.from({length:N},(_,i)=>{couleur.set(teintes[i%teintes.length]);caisse.setColorAt(i,couleur);toit.setColorAt(i,couleur);
    return{i,file:null,d:0,v:0,v0:8+Math.random()*5,fourgon:i%7===3};});
  const o=new THREE.Object3D(),rien=new THREE.Matrix4().makeScale(0,0,0);
  const position=(f,d)=>{const i=Math.min(f.p.length-2,Math.max(0,Math.floor(d/2))),a=f.p[i],b=f.p[i+1],u=d/2-i;
    return{x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u,z:a.z+(b.z-a.z)*u,dx:b.x-a.x,dy:b.y-a.y,dz:b.z-a.z};};
  function retirer(a){if(!a.file)return;a.file.autos.splice(a.file.autos.indexOf(a),1);a.file=null;}
  const loinDeTous=(a,x,z,m)=>!autos.concat(invites).some(b=>b!==a&&b.file&&(q=>Math.hypot(q.x-x,q.z-z)<m)(position(b.file,b.d)));
  function placer2(a,proches,partout){
    const bons=proches.filter(f=>f.genre===0&&f.L>6);
    if(!bons.length)return;
    const total=bons.reduce((s,f)=>s+f.L,0);
    for(let essai=0;essai<6;essai++){
      let t=Math.random()*total,f=bons[0];for(const g of bons){f=g;t-=g.L;if(t<=0)break;}
      const d=Math.random()*f.L,p=position(f,d),ec=Math.hypot(p.x-gameState.camera.position.x,p.z-gameState.camera.position.z);
      if(!partout&&(ec<90||enVue(p.x,p.z))||ec>330)continue;
      if(!loinDeTous(a,p.x,p.z,13)||f.croisements.some(c=>d>c.d0-9&&d<c.d1+5))continue;
      retirer(a);a.file=chemin(f.i);a.d=d;a.v=a.v0;a.file.autos.push(a);prolonger(a.file,d);a.fige=0;return;
    }
  }
  /* la voiture qui précède sur le même trajet */
  function devantDe(a){
    const ici_=[];for(const b of autos.concat(invites))if(b!==a&&b.file&&b.x===undefined)ici_.push([b,position(b.file,b.d)]);
    for(let k=3;k<=34;k+=2){const p=position(a.file,a.d+k);
      for(const[b,q]of ici_)if(Math.abs(q.x-p.x)<1.7&&Math.abs(q.z-p.z)<1.7&&Math.abs(q.y-p.y)<1.2&&Math.hypot(q.x-p.x,q.z-p.z)<1.7&&q.dx*p.dx+q.dz*p.dz>0)return{d:a.d+k,v:b.v,feu:b.feu};}
    return null;
  }
  let dernier2=null,proches=[],horloge=0;
  const regard=new THREE.Vector3();
  /* vrai si le point est dans le champ du conducteur et assez près pour qu'on le voie surgir */
  function enVue(x,z){gameState.camera.getWorldDirection(regard);const dx=x-gameState.camera.position.x,dz=z-gameState.camera.position.z,d=Math.hypot(dx,dz);
    if(d<60)return true;if(d>300)return false;return (dx*regard.x+dz*regard.z)/(d*(Math.hypot(regard.x,regard.z)||1))>.35;}
  /* 4. signaux routiers des traversées : mât sombre, deux feux rouges à visière, panneau et plaque ; éteints au repos, rouge clignotant à l'approche d'une rame */
  const poteaux=[];
  const troncons=[];for(const r of MONDE.rues){if(r[0]!==0||r[2])continue;const p=lire(r[3]);for(let i=1;i<p.length;i++)troncons.push([p[i-1],p[i],r[1]/2]);}
  function surChaussee(x,z,m){if(ASPHALTE(x,z,m))return true;return voisins(x,z).some(([a,b,w])=>{const dx=b[0]-a[0],dz=b[1]-a[1];if(x<Math.min(a[0],b[0])-20||x>Math.max(a[0],b[0])+20||z<Math.min(a[1],b[1])-20||z>Math.max(a[1],b[1])+20)return false;
    const t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1)));return Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t)<w+m;});}
  for(const c of carrefours)c.etat="eteint";
  const cases=new Map();
  for(const f of files)for(let i=1;i<f.p.length;i++){const a=f.p[i-1],b=f.p[i];
    for(let x=Math.floor((Math.min(a.x,b.x)-2)/10);x<=Math.floor((Math.max(a.x,b.x)+2)/10);x++)for(let z=Math.floor((Math.min(a.z,b.z)-2)/10);z<=Math.floor((Math.max(a.z,b.z)+2)/10);z++){
      const k=x+","+z;(cases.get(k)||cases.set(k,[]).get(k)).push([a,b]);}}
  const dansFile=(x,z)=>(cases.get(Math.floor(x/10)+","+Math.floor(z/10))||[]).some(([a,b])=>{const dx=b.x-a.x,dz=b.z-a.z,t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1)));return Math.hypot(x-a.x-dx*t,z-a.z-dz*t)<1.7;});
  for(const f of abords)for(const c of f.croisements){if(c.o.suite)continue;
    let pose=null;
    /* sur le bord : d'abord à droite de la file (au plus près), sinon à gauche ; jamais sur une chaussée ni sur une voie */
    cherche:for(const cote of[1,-1])for(const recul of[3.4,4.5,6,8,10.5,13,16])for(let e=2;e<=(cote>0?9:11);e+=.3){
      const d=c.d0-recul;if(d<1)continue;const p=position(f,d),l=Math.hypot(p.dx,p.dz)||1,ux=p.dx/l,uz=p.dz/l,x=p.x-uz*cote*e,z=p.z+ux*cote*e;
      if(surChaussee(x,z,.9)||dansFile(x,z)||BITUME(x,z)||RESEAU.some(c=>pres(c,x,z)[0]<2.4)||hauteurBati(x,z))continue;
      pose={x,z,ux,uz,c:c.o,px:p.x,pz:p.z};break cherche;
    }
    if(pose&&!poteaux.some(q=>Math.hypot(q.x-pose.x,q.z-pose.z)<9&&q.ux*pose.ux+q.uz*pose.uz>.6))poteaux.push(pose);
  }
  /* les passages réels que les files de voitures n'équipent pas : deux feux, un par sens */
  for(const[x,z]of REELS){
    if(poteaux.some(q=>Math.hypot(q.px-x,q.pz-z)<28))continue;
    if(!ASPHALTE(x,z,6))continue;
    const r=traversee(x,z);if(!r)continue;
    const c={d0:0,d1:0,pts:r.pts,sa:null,sr:null,etat:"eteint",reel:true};carrefours.push(c);
    for(const sn of[1,-1]){const ux=r.ux*sn,uz=r.uz*sn,lat=Math.min(1.8,r.w/4),px=r.cx-ux*(r.demi+1.5)-uz*lat,pz=r.cz-uz*(r.demi+1.5)+ux*lat;
      cherche:for(const cote of[1,-1])for(const recul of[0,1,2.5,4.5,7,10,13])for(let e=2;e<=(cote>0?9:12);e+=.3){
        const mx=px-ux*recul-uz*cote*e,mz=pz-uz*recul+ux*cote*e;
        if(Math.abs((mx-r.cx)*-uz+(mz-r.cz)*ux)<r.w/2+.8||surChaussee(mx,mz,.9)||dansFile(mx,mz)||BITUME(mx,mz)||RESEAU.some(k=>pres(k,mx,mz)[0]<2.4)||hauteurBati(mx,mz)||profEau(mx,mz))continue;
        poteaux.push({x:mx,z:mz,ux,uz,c,px,pz});break cherche;}}
  }
  for(let i=poteaux.length-1;i>=0;i--){const q=poteaux[i];if(Math.hypot(q.x-q.px,q.z-q.pz)<=9)continue;
    let m=null;cherche:for(let r=2;r<=9;r+=.25)for(let a=0;a<6.28;a+=.1){const x=q.px+r*Math.cos(a),z=q.pz+r*Math.sin(a);
      if(surChaussee(x,z,.5)||dansFile(x,z)||BITUME(x,z)||RESEAU.some(c=>pres(c,x,z)[0]<2.2)||hauteurBati(x,z)||profEau(x,z))continue;m=[x,z];break cherche;}
    if(m){q.x=m[0];q.z=m[1];}else poteaux.splice(i,1);}
  const mats2=new THREE.Group();gameState.scene.add(mats2);
  const nb=poteaux.length,serie=(geo,m,n)=>{const im=new THREE.InstancedMesh(geo,m,n);im.frustumCulled=false;mats2.add(im);return im;};
  const DISQUE=new THREE.CircleGeometry(.5,18),BLANC=new THREE.MeshBasicMaterial({color:0xffffff});
  const corps=serie(BOITE,mat(0x1b2723),nb*11),lampes=serie(DISQUE,BLANC,nb*2),lignes=serie(BOITE,new THREE.MeshLambertMaterial({color:0xe9e9e4}),nb),
    plaques=serie(BOITE,new THREE.MeshLambertMaterial({color:0xdcddda}),nb);
  const bleu=toile(64,64,x=>{x.fillStyle="#1456b8";x.fillRect(0,0,64,64);x.strokeStyle="#fff";x.lineWidth=3;x.strokeRect(2,2,60,60);x.fillStyle="#fff";x.beginPath();x.moveTo(32,8);x.lineTo(59,55);x.lineTo(5,55);x.fill();
    x.fillStyle="#15181a";x.fillRect(22,29,20,19);x.fillRect(27,25,10,4);x.fillRect(31,19,2,6);x.fillRect(24,48,4,4);x.fillRect(36,48,4,4);x.fillStyle="#fff";x.fillRect(25,33,6,7);x.fillRect(33,33,6,7);});
  const panneaux=serie(new THREE.PlaneGeometry(.6,.6),new THREE.MeshBasicMaterial({map:bleu}),nb);
  const repere=new THREE.Object3D(),piece=new THREE.Object3D(),m5=new THREE.Matrix4(),teinte2=new THREE.Color();
  poteaux.forEach((q,i)=>{
    repere.position.set(q.x,0,q.z);repere.rotation.set(0,Math.atan2(-q.ux,-q.uz),0);repere.updateMatrix();   // face aux voitures qui arrivent
    const met=(im,k,x,y,z,w,h,l)=>{piece.position.set(x,y,z);piece.scale.set(w,h,l);piece.updateMatrix();im.setMatrixAt(k,m5.multiplyMatrices(repere.matrix,piece.matrix));};
    let k=i*11;
    met(corps,k++,0,.3,0,.2,.6,.2);met(corps,k++,0,1.9,0,.11,3.2,.11);            // pied renflé et fût
    met(corps,k++,0,2.5,.2,.4,.82,.2);                                            // caisson des deux feux, en avant du mât
    for(const y of[2.69,2.31]){
      met(corps,k++,0,y+.165,.41,.34,.035,.24);                                   // casquette et ses joues
      for(const x of[-.165,.165])met(corps,k++,x,y+.07,.36,.025,.19,.13);}
    for(const y of[2.77,2.23])met(corps,k++,0,y,.07,.07,.07,.16);                 // pattes de fixation
    [2.69,2.31].forEach((y,j)=>met(lampes,i*2+j,0,y,.306,.27,.27,1));
    met(panneaux,i,0,1.76,.075,1,1,1);met(plaques,i,0,1.31,.07,.5,.26,.02);
    /* ligne d'arrêt peinte en travers de la file */
    piece.position.set(q.px+q.ux*.3,.0,q.pz+q.uz*.3);piece.scale.set(2.8,.012,.45);piece.rotation.y=Math.atan2(q.ux,q.uz);piece.updateMatrix();lignes.setMatrixAt(i,piece.matrix);piece.rotation.y=0;
    q.vu=null;
  });
  /* tricolores : mât au bord droit, potence au-dessus de la file, répétiteur à mi-hauteur, panneau piéton */
  const tri=poteaux.map((q,i)=>({q,i})).filter(({q})=>Math.hypot(q.x-2266,q.z+2524)<45),nt=tri.length;
  const mats3=serie(BOITE,mat(0x9aa0a3),nt*3),boitiers=serie(BOITE,mat(0x23282b),nt*2),feux3=serie(DISQUE,BLANC,nt*6);
  const pieton=toile(64,64,x=>{x.fillStyle="#1456b8";x.fillRect(0,0,64,64);x.fillStyle="#fff";x.beginPath();x.moveTo(32,7);x.lineTo(60,55);x.lineTo(4,55);x.fill();x.fillStyle="#15181a";x.beginPath();x.arc(33,23,4,0,7);x.fill();
    x.strokeStyle="#15181a";x.lineWidth=5;x.beginPath();x.moveTo(33,29);x.lineTo(30,40);x.lineTo(23,50);x.moveTo(30,40);x.lineTo(40,50);x.moveTo(33,30);x.lineTo(42,37);x.stroke();});
  const pann3=serie(new THREE.PlaneGeometry(.55,.55),new THREE.MeshBasicMaterial({map:pieton}),nt);
  const vide=new THREE.Matrix4().makeScale(0,0,0);
  tri.forEach(({q,i},n)=>{
    for(let k=0;k<11;k++)corps.setMatrixAt(i*11+k,vide);
    for(let j=0;j<2;j++)lampes.setMatrixAt(i*2+j,vide);
    panneaux.setMatrixAt(i,vide);plaques.setMatrixAt(i,vide);
    repere.position.set(q.x,0,q.z);repere.rotation.set(0,Math.atan2(-q.ux,-q.uz),0);repere.updateMatrix();
    const vers=Math.sign((q.px-q.x)*-q.uz+(q.pz-q.z)*q.ux)||-1,bras=Math.hypot(q.px-q.x,q.pz-q.z)+.4;
    const met=(im,k,x,y,z,w,h,l)=>{piece.position.set(x,y,z);piece.scale.set(w,h,l);piece.updateMatrix();im.setMatrixAt(k,m5.multiplyMatrices(repere.matrix,piece.matrix));};
    met(mats3,n*3,0,2.75,0,.16,5.5,.16);met(mats3,n*3+1,vers*bras/2,5.3,0,bras+.3,.11,.11);met(mats3,n*3+2,0,.25,0,.28,.5,.28);
    [[vers*bras,5.35,.14],[0,2.9,.16]].forEach(([x,y,z],t)=>{met(boitiers,n*2+t,x,y,z,t?.3:.42,t?.82:1.12,.22);
      for(let c=0;c<3;c++)met(feux3,n*6+t*3+c,x,y+(1-c)*(t?.25:.34),z+.116,t?.19:.27,t?.19:.27,1);});
    met(pann3,n,0,1.85,.095,1,1,1);
  });
  const TEINTES=[[0xff2a1f,0x3a0e0c],[0xffb01c,0x3a2806],[0x35e07a,0x0b3018]];
  let chrono=0;
  function tricolores(dt){
    chrono+=dt;let change=false;
    tri.forEach(({q},n)=>{const rouge=q.c.etat==="rouge";
      if(!rouge)q.depuis=null;else if(q.depuis==null)q.depuis=chrono;
      const phase=!rouge?2:chrono-q.depuis<2.5?1:0;               // vert, puis orange, puis rouge
      if(phase===q.phase)return;q.phase=phase;change=true;
      for(let t=0;t<2;t++)for(let c=0;c<3;c++)feux3.setColorAt(n*6+t*3+c,teinte2.set(TEINTES[c][c===phase?0:1]));});
    if(change&&feux3.instanceColor)feux3.instanceColor.needsUpdate=true;
  }
  tricolores(0);
  /* 10 s avant le passage : distance parcourue en 10 s à la vitesse et à l'accélération du moment (50 m au moins dès qu'elle roule) */
  const PREAVIS=10;
  function dans2(s,avant,v,a,enRoute){
    if(s===null)return false;
    const d=s-avant;
    return d>-(LRAME+8)&&d<(enRoute?Math.max(50,v*PREAVIS+a*PREAVIS*PREAVIS/2):6);
  }
  function demande(sa){   // notre rame demande-t-elle le passage à la traversée située en sa ?
    if(sa===null)return false;
    const enRoute=E.v>.3||Math.abs(E.s-marque(E.k))>12||E.cmd>.05&&!E.portes&&E.ouv<.02&&!E.fini;   // arrêtée hors station (signal) : elle peut repartir à tout moment
    /* traversée juste après l'arrêt : trop près pour 10 s au départ, le signal se déclenche quand le départ est proche (heure de départ atteinte) */
    const aQuai=E.servi&&Math.abs(E.s-marque(E.k))<=12&&(!E.portes||E.t>=LIGNE.stops[E.k].t||E.quai>=30);
    if(aQuai&&sa-E.s<50&&sa-E.s>-(LRAME+8))return true;
    if(dans2(sa,E.s,E.v,Math.max(0,E.a),enRoute)){
      /* un arrêt avant la traversée : le signal attend que la rame en reparte */
      const q=marque(E.k)-E.s,arretAvant=!E.servi&&q>-8&&marque(E.k)<sa-3&&E.v*E.v/1.5<=Math.max(0,q)+6;
      if(!arretAvant)return true;
    }
    return false;
  }
  function demandeEnFace(sr){
    if(attendre())return dans2(sr,gameState.sCroise,0,0,false);
    const d=sr-gameState.sCroise;
    if(gameState.Q.quai)return gameState.Q.i<gameState.enFaceT().sStop.length-1&&gameState.Q.t>gameState.DUREE_QUAI-6&&d<50&&d>-(LRAME+8)||dans2(sr,gameState.sCroise,0,0,false);
    const m=gameState.repereContre(gameState.Q.i);if(m<sr-3&&m-gameState.sCroise<=gameState.Q.v*gameState.Q.v/1.6+6)return dans2(sr,gameState.sCroise,0,0,false);
    return dans2(sr,gameState.sCroise,Math.max(gameState.Q.v,4),0,true);
  }
  function alerte(c){   // une rue en biais coupe la voie sur 40 m : on surveille aussi ses deux bouts (hors ligne 1)
    return demande(c.sa)||demandeEnFace(c.sr)||c.bouts[0].some(demande)||c.bouts[1].some(demandeEnFace)||gameState.panne.groupe.visible&&c.sa!==null&&gameState.evt.panneEn(c.sa)||c.sa!==null&&!!gameState.evt&&gameState.evt.voitureEn(c.sa)||!!gameState.circ&&(c.x!==undefined?gameState.circ.alerte(c.x,c.z):gameState.circ.alerte(...c.pts[0]));
  }
  const DERRIERE={etat:"rouge"};   // à l'arrêt derrière une rame : l'attente est normale
  let battement=0;
  function regler(dt){
    battement=(battement+dt)%1;const eclat=battement<.55;
    for(const c of carrefours)c.etat=alerte(c)?"rouge":"eteint";
    let change=false;
    poteaux.forEach((q,i)=>{const e=q.c.etat==="rouge"&&eclat;if(e===q.vu)return;q.vu=e;change=true;
      for(let j=0;j<2;j++)lampes.setColorAt(i*2+j,teinte2.set(e?0xff2a1f:0x3a0e0c));});
    if(change)lampes.instanceColor.needsUpdate=true;
    tricolores(dt);
  }
  poteaux.forEach((q,i)=>{for(let j=0;j<2;j++)lampes.setColorAt(i*2+j,teinte2.set(0x3a0e0c));q.vu=false;});
  function maj(dt){
    const cx=gameState.camera.position.x,cz=gameState.camera.position.z,saut=!dernier2||Math.hypot(cx-dernier2[0],cz-dernier2[1])>150;
    horloge-=dt;
    if(saut||horloge<0){horloge=1;proches=files.filter(f=>Math.hypot(f.cx-cx,f.cz-cz)<260+f.L/2);}
    dernier2=[cx,cz];
    regler(dt);
    const lesRames=rames();
    /* la densité suit la longueur de route disponible autour */
    const voulu=Math.min(N,Math.round(proches.reduce((s,f)=>s+f.L,0)/75));
    for(const a of autos){
      if(a.essai){}
      else if(a.i>=voulu&&(!a.file||saut||(q=>!enVue(q.x,q.z))(position(a.file,a.d)))){retirer(a);}
      else{
        if(saut)placer2(a,proches,true);
        else if(!a.file)placer2(a,proches,false);
        else{const q=position(a.file,a.d),ec=Math.hypot(q.x-cx,q.z-cz);
          if((ec>360||a.d>a.file.L-1||a.fige>45&&ec>120)&&(ec>360||!enVue(q.x,q.z))){retirer(a);placer2(a,proches,false);}}
      }
      if(a.file){
        const f=a.file;let libre=1e9;oublier(a);prolonger(f,a.d);
        const devant=devantDe(a);
        if(devant)libre=devant.d-a.d-7;
        if(a.force>0){a.force-=dt;libre=1e9;}
        for(const c of f.croisements){const ligne=c.d0-6;if(a.d>ligne+1.5||surVoies(f,ligne))continue;
          /* au rouge clignotant on s'arrête, sauf si l'on est trop près pour le faire ; et on ne s'arrête jamais sur les voies */
          if(c.o.etat==="rouge"&&ligne-a.d>=a.v*a.v/12-1.5||devant&&devant.v<2&&devant.d<c.d1+9)libre=Math.min(libre,ligne-a.d);}
        libre=Math.min(libre,priorite(a,dt));libre=Math.min(libre,suivre(a,lesRames));if(gameState.circ)libre=Math.min(libre,gameState.circ.auto(a,position));
        const cible=Math.max(0,Math.min(Math.max(a.v0,a.presse),libre>0?Math.sqrt(2*3.2*libre):0));
        const rouge=f.croisements.find(c=>c.o.etat==="rouge"&&Math.abs(c.d0-6-a.d)<3);
        a.feu=a.v<1&&(rouge&&rouge.o||devant&&devant.feu&&devant.feu.etat==="rouge"&&devant.feu||a.bloqueFeu||a.suit&&DERRIERE);
        a.v=cible<a.v?Math.max(cible,a.v-9*dt):Math.min(cible,a.v+2.4*dt);
        a.d+=a.v*dt;
        a.fige=a.v<.2&&!a.feu?(a.fige||0)+dt:0;if(a.fige>18&&!(a.force>0))a.force=2.5;
      }
      dessiner(a);
    }
    for(let k=invites.length-1;k>=0;k--)mener(invites[k],dt);
    for(const im of[caisse,toit,vitres,roues,phares,feux])im.instanceMatrix.needsUpdate=true;
  }
  /* ---- voie partagée avec le tram ---- */
  /* les rames présentes : voie, abscisse de l'avant, vitesse */
  const rames=()=>{const l=[[gameState.aller,E.s,E.v],[gameState.retour,gameState.sCroise,gameState.Q.v]];if(gameState.evt)for(const e of gameState.evt.liste())if(e.type==="panne"&&e.etat!=="fini"&&gameState.panne.groupe.visible)l.push([gameState.aller,e.s+LRAME,0]);return l;};
  const partage=a=>a.file.croisements.find(c=>c.o.partage&&a.d>c.d0-12&&a.d<c.d1+3);
  /* derrière une rame on la suit, devant elle on dégage : renvoie la place libre */
  function suivre(a,l){
    a.suit=false;a.presse=0;const c=partage(a);if(!c)return 1e9;
    const p=position(a.file,a.d);let libre=1e9;
    for(const[ch,s,v]of l){
      const r=ch.proche(p.x,p.z,8);if(!r)continue;const u=ch.pt(r.s-1),w=ch.pt(r.s+1);if((w.x-u.x)*p.dx+(w.z-u.z)*p.dz<0)continue;
      const queue=s-LRAME-r.s,cote=Math.hypot((u.x+w.x)/2-p.x,(u.z+w.z)/2-p.z);
      if(queue>-2){if(queue<60){libre=Math.min(libre,Math.max(0,queue-5.5));if(queue<14)a.suit=true;}}
      else if(r.s<s+3){if(cote>2.4){const n=position(a.file,a.d+3),m=ch.proche(n.x,n.z,9);   // à sa hauteur : celle qui arrive attend, celle qui s'écarte continue
        if(m&&Math.hypot(ch.pt(m.s).x-n.x,ch.pt(m.s).z-n.z)<cote-.1){libre=0;a.suit=true;}}}
      else if(r.s-s<45)a.presse=Math.max(a.presse,Math.min(15,v+3));
    }
    return libre;
  }
  /* la voiture qui roule devant une rame, sur la même voie */
  function devantRame(ch,s){
    let m=null;
    for(const a of autos.concat(invites)){if(!a.file||a.x!==undefined||!partage(a))continue;const p=position(a.file,a.d),r=ch.proche(p.x,p.z,3);if(!r||r.s<s-1||r.s-s>90)continue;
      const u=ch.pt(r.s-1),w=ch.pt(r.s+1);if(Math.hypot((u.x+w.x)/2-p.x,(u.z+w.z)/2-p.z)>2.4)continue;
      const d=r.s-s-2.3;if(!m||d<m.d)m={d,a,v:(w.x-u.x)*p.dx+(w.z-u.z)*p.dz<0?0:a.v};}
    return m;
  }
  /* ---- qui passe en premier ---- */
  const invites=[];
  const surVoies=(f,d)=>f.croisements.find(c=>d>c.d0-4&&d<c.d1+3);
  const ici=a=>a.x!==undefined?{x:a.x,y:0,z:a.z}:position(a.file,a.d);
  const plusLoin=(a,m)=>a.x!==undefined&&a.phase!=="roule"?{x:a.x+a.hx*m*.6,z:a.z+a.hz*m*.6}:position(a.file,Math.min(a.file.L-.1,a.d+m));
  function priorite(a,dt){
    if(a.passe>0){a.passe-=dt;return 1e9;}
    const enCommun=(a.file.croisements.find(c=>a.d>c.d0-4&&a.d<c.d1+3)||{o:{}}).o.partage;
    if(!enCommun&&surVoies(a.file,a.d))return 1e9;   // on ne s'arrête jamais sur les voies, sauf dans un tronçon partagé
    const p=ici(a),moi=[];let libre=1e9,feu=false;
    for(const b of autos.concat(invites)){
      if(b===a||!b.file||b.file===a.file&&b.x===undefined)continue;
      if(enCommun){const c=surVoies(b.file,b.d);if(!c||c.o.partage)continue;}   // sur les rails partagés, on ne cède qu'à celle qui traverse déjà
      const q=ici(b);if(Math.abs(q.x-p.x)>36||Math.abs(q.z-p.z)>36||Math.abs(q.y-p.y)>1.5)continue;
      if(!moi.length)for(let k=0;k<=18;k+=2)moi.push(plusLoin(a,k));
      const prio=b.x!==undefined&&b.phase==="sort"||surVoies(b.file,b.d),arrete=b.v<.3,lui=[];
      for(let m=0;m<=(arrete?2:16);m+=2)lui.push(plusLoin(b,m));
      let touche=null,somme=1e9;            // le point de rencontre le plus proche, le même vu des deux voitures
      for(let k=0;k<moi.length;k++)for(let m=0;m<lui.length;m++){const t=2*(k+m)+.1*Math.abs(k-m);if(t<somme&&Math.hypot(moi[k].x-lui[m].x,moi[k].z-lui[m].z)<2.5){somme=t;touche=[k*2,m*2];}}
      if(!touche)continue;
      const[k,m]=touche,plusTard=k>m||k===m&&(a.i||0)>(b.i||0);
      if(k<=3&&!(m<=3&&plusTard))continue;   // déjà engagée : elle dégage
      if(!(prio||arrete||m<=3||plusTard))continue;
      let g=Math.max(0,k-4.5);
      const c=surVoies(a.file,a.d+g);if(c){if(c.d0-6<a.d-.5)continue;g=Math.max(0,c.d0-6-a.d);}
      if(g<libre){libre=g;feu=b.feu&&b.feu.etat==="rouge"?b.feu:false;}
    }
    a.bloqueFeu=feu;a.attente=libre<1&&a.v<.5&&!feu?(a.attente||0)+dt:0;
    if(a.attente>7){a.attente=0;a.passe=3;return 1e9;}   // personne ne reste bloqué indéfiniment
    return libre;
  }
  /* ---- la voiture qui libère les voies ---- */
  function sortie(x,z,ux,uz){
    let best=null;
    for(const f of files){
      if(Math.abs(f.cx-x)>f.L/2+40||Math.abs(f.cz-z)>f.L/2+40)continue;
      for(let d=2;d<f.L;d+=2){
        const p=position(f,d),wx=p.x-x,wz=p.z-z,devant=wx*ux+wz*uz,cote=Math.abs(wx*uz-wz*ux);
        if(devant<3.2||devant>15||cote>5||Math.abs(p.y)>.3)continue;
        const l=Math.hypot(p.dx,p.dz)||1;if(Math.abs((p.dx*ux+p.dz*uz)/l)>.45)continue;
        const dm=d+7;if(f.genre===2||f.croisements.some(c=>dm>c.d0-9&&d<c.d1+6))continue;
        const note=devant+.3*cote;if(!best||note<best.note)best={f,d:dm,note};
      }
    }
    return best;
  }
  function inviter(voie,o){
    const inv={file:chemin(voie.f.i),d:voie.d,v:0,v0:7,i:999,reserve:true,phase:"attend",t:0,g:o.g,x:o.x,z:o.z,hx:o.hx,hz:o.hz};
    prolonger(inv.file,inv.d);inv.file.autos.push(inv);invites.push(inv);return inv;
  }
  function retirerInvite(inv){
    let k=invites.indexOf(inv);if(k>=0)invites.splice(k,1);
    k=inv.file.autos.indexOf(inv);if(k>=0)inv.file.autos.splice(k,1);
    inv.fini=true;
  }
  /* retire de la circulation une voiture accidentée et dit où elle était */
  function enlever(a){const p=position(a.file,a.d);if(a.g){a.g.visible=false;retirerInvite(a);}else{retirer(a);dessiner(a);}return p;}
  const degageVoie=inv=>{const p=position(inv.file,inv.d);return loinDeTous(inv,p.x,p.z,9);};
  function mener(inv,dt){
    inv.t+=dt;
    if(inv.phase==="attend"){
      if(degageVoie(inv)||inv.t>12){
        const p=position(inv.file,inv.d),l=Math.hypot(p.dx,p.dz)||1,k=.45*Math.hypot(p.x-inv.x,p.z-inv.z);
        inv.B=[[inv.x,inv.z],[inv.x+inv.hx*k,inv.z+inv.hz*k],[p.x-p.dx/l*k,p.z-p.dz/l*k],[p.x,p.z]];
        let n=0,a=inv.B[0];for(let i=1;i<=20;i++){const b=bz(inv.B,i/20);n+=Math.hypot(b[0]-a[0],b[1]-a[1]);a=b;}
        inv.len=n;inv.s=0;inv.phase="sort";
      }
    }else if(inv.phase==="sort"){
      inv.v=Math.min(4.5,inv.v+2*dt);inv.s+=inv.v*dt;
      const u=Math.min(1,inv.s/inv.len),a=bz(inv.B,u),b=bz(inv.B,Math.min(1,u+.03)),av=bz(inv.B,Math.max(0,u-.03));
      const dx=b[0]-av[0],dz=b[1]-av[1],l=Math.hypot(dx,dz)||1;inv.x=a[0];inv.z=a[1];inv.hx=dx/l;inv.hz=dz/l;
      if(u>=1){inv.phase="roule";inv.reserve=false;delete inv.x;}
    }else{
      oublier(inv);prolonger(inv.file,inv.d);
      const f=inv.file;let libre=1e9;const devant=devantDe(inv);
      if(devant)libre=devant.d-inv.d-7;
      for(const c of f.croisements){const ligne=c.d0-6;if(inv.d<=ligne+1.5&&!surVoies(f,ligne)&&c.o.etat==="rouge"&&ligne-inv.d>=inv.v*inv.v/12-1.5)libre=Math.min(libre,ligne-inv.d);}
      libre=Math.min(libre,priorite(inv,dt));libre=Math.min(libre,suivre(inv,rames()));
      const cible=Math.max(0,Math.min(inv.v0,libre>0?Math.sqrt(2*3.2*libre):0));
      inv.v=cible<inv.v?Math.max(cible,inv.v-9*dt):Math.min(cible,inv.v+2.4*dt);inv.d+=inv.v*dt;
      const p=position(f,inv.d),q=position(f,inv.d+2),r=position(f,inv.d-2);
      inv.g.position.set(p.x,p.y,p.z);inv.g.rotation.y=Math.atan2(r.x-q.x,r.z-q.z);
      if(inv.d>f.L-1||Math.hypot(p.x-gameState.camera.position.x,p.z-gameState.camera.position.z)>260){inv.g.visible=false;retirerInvite(inv);}
      return;
    }
    if(inv.x!==undefined){inv.g.position.x=inv.x;inv.g.position.z=inv.z;inv.g.rotation.y=Math.atan2(-inv.hx,-inv.hz);}
  }
  function bz(B,t){const u=1-t;return[0,1].map(k=>u*u*u*B[0][k]+3*u*u*t*B[1][k]+3*u*t*t*B[2][k]+t*t*t*B[3][k]);}
  const base=new THREE.Matrix4(),local=new THREE.Object3D(),m4=new THREE.Matrix4();
  function dessiner(a){
    const i=a.i,mettre=(im,k,x,y,z,w,h,l)=>{if(!a.file){im.setMatrixAt(k,rien);return;}local.position.set(x,y,z);local.scale.set(w,h,l);local.updateMatrix();im.setMatrixAt(k,m4.multiplyMatrices(base,local.matrix));};
    if(a.file){const p=position(a.file,a.d);const av=position(a.file,a.d+2),ar=position(a.file,a.d-2),dx=av.x-ar.x,dz=av.z-ar.z;o.position.set(p.x,.02+p.y,p.z);o.rotation.set(Math.atan2(av.y-ar.y,Math.hypot(dx,dz)||1),Math.atan2(-dx,-dz),0,"YXZ");o.updateMatrix();base.copy(o.matrix);}
    const F=a.fourgon;
    mettre(caisse,i,0,.68,0,1.78,.62,F?4.6:4.1);
    mettre(vitres,i,0,1.23,F?-1.15:.25,1.6,.5,F?1.3:2.1);
    mettre(toit,i,0,F?1.45:1.52,F?.55:.3,F?1.8:1.62,F?1:.1,F?3.2:1.6);
    let k=i*4;for(const x of[-.82,.82])for(const z of[-1.35,1.35])mettre(roues,k++,x,.31,z,.24,.62,.62);
    const bout=F?2.31:2.06;
    mettre(phares,i*2,-.6,.76,-bout,.36,.15,.05);mettre(phares,i*2+1,.6,.76,-bout,.36,.15,.05);
    mettre(feux,i*2,-.6,.8,bout,.34,.15,.05);mettre(feux,i*2+1,.6,.8,bout,.34,.15,.05);
  }
  /* abscisses des traversées sur les deux voies du trajet choisi */
  function itineraire(){
    for(const c of carrefours){c.sa=c.sr=null;c.etat="eteint";c.bouts=[[],[]];
      for(const[x,z]of c.pts){const[da,sa]=pres(gameState.aller,x,z),[dr,sr]=pres(gameState.retour,x,z);if(da<3.3){c.sa=sa;c.bouts[0].push(sa);}if(dr<3.3){c.sr=sr;c.bouts[1].push(sr);}}
      c.bouts=L1?[[],[]]:c.bouts.map(l=>l.length?[Math.min(...l),Math.max(...l)]:l);}
    for(const q of poteaux)q.vu=null;
  }
  itineraire();
  const essai=plan=>{const a=autos[0];retirer(a);a.essai=true;const l=plan[0];a.file=chemin(l,plan.slice(1));a.d=0;a.v=0;a.file.autos.push(a);prolonger(a.file,0);return true;};
  const suivi=()=>{const a=autos[0];if(!a.file)return null;const p=position(a.file,a.d);return{x:p.x,y:p.y,z:p.z,v:a.v,d:a.d,L:a.file.L,der:a.file.der,reste:a.file.plan.length,fige:a.fige||0};};
  return{essai,suivi,devantRame,enlever,voitures:()=>autos.filter(a=>a.file).map(a=>{const p=position(a.file,a.d),v=position(a.file,a.d+2),w=position(a.file,a.d-2),dx=v.x-w.x,dz=v.z-w.z,l=Math.hypot(dx,dz)||1;return[p.x,p.y,p.z,dx/l,dz/l,a.fourgon?2.3:2.05];}),sortie,inviter,retirerInvite,itineraire,maj,groupe,mats2,demande,demandeEnFace,traversees:()=>carrefours,feux:()=>poteaux.map(q=>({x:q.x,z:q.z,ux:q.ux,uz:q.uz,etat:q.c.etat,sa:q.c.sa,sr:q.c.sr})),etat:()=>({files:files.length,km:Math.round(files.reduce((s,f)=>s+f.L,0)/100)/10,
    croisements:carrefours.length,roulent:autos.filter(a=>a.file).length,
    arretees:autos.filter(a=>a.file&&a.v<.3).length,
    /* contrôle : voiture sur une voie en même temps que la rame */
    conflits:autos.filter(a=>{if(!a.file)return false;const c=a.file.croisements.find(c=>a.d>c.d0-1&&a.d<c.d1+1);return c&&!c.o.partage&&(c.o.sa!==null&&c.o.sa<E.s&&c.o.sa>E.s-LRAME||c.o.sr!==null&&c.o.sr<gameState.sCroise&&c.o.sr>gameState.sCroise-LRAME);}).map(a=>a.i)})};
})();gameState.trafic=trafic;

/* ---------- signaux de tramway : à chaque traversée de route et aux entrées de la voie unique ---------- */
export function creerSignaux(){
  /* 1. les traversées : rues ouvertes aux voitures qui coupent la voie au niveau du sol, plus celles qui ont des feux */
  const coupes=trafic.traversees().map(c=>c.sa).filter(s=>s!==null);
  for(let s=0;s<gameState.LONG-4;s+=4){const a=point(s),b=point(s+4),dx=b.x-a.x,dz=b.z-a.z;
    if(fond(a.x,a.z)>.3||Math.abs(relief(a.x,a.z))>.2)continue;
    for(const[p,q]of voisins(a.x,a.z,true)){const ex=q[0]-p[0],ez=q[1]-p[1],den=dx*ez-dz*ex;
      if(Math.abs(den)<.35*Math.hypot(dx,dz)*Math.hypot(ex,ez)||!den)continue;
      const t=((p[0]-a.x)*ez-(p[1]-a.z)*ex)/den,u=((p[0]-a.x)*dz-(p[1]-a.z)*dx)/den;
      if(t>=0&&t<1&&u>=0&&u<1)coupes.push(s+4*t);}}
  const carrefours=[];
  for(const s of coupes.sort((a,b)=>a-b)){const c=carrefours[carrefours.length-1];if(c&&s-c.b<=32)c.b=Math.max(c.b,s);else carrefours.push({a:s,b:s});}

  /* 2. les signaux : les nôtres (aller) et ceux de la rame d'en face (retour) */
  const signe=(ch,s)=>{const q=ch.pt(s),q2=ch.pt(s+2),l=Math.hypot(q2.x-q.x,q2.z-q.z)||1;return{ux:(q2.x-q.x)/l,uz:(q2.z-q.z)/l};};
  const chaussees=[];for(const r of MONDE.rues){if(r[0]!==0||r[2])continue;const p=lire(r[3]);for(let i=1;i<p.length;i++)chaussees.push([p[i-1],p[i],r[1]/2]);}
  const surRoute=(x,z)=>ASPHALTE(x,z,.4)||voisins(x,z).some(([a,b,w])=>{if(x<Math.min(a[0],b[0])-20||x>Math.max(a[0],b[0])+20||z<Math.min(a[1],b[1])-20||z>Math.max(a[1],b[1])+20)return false;const dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1)));return Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t)<w+.3;});
  const surVoie=(x,z)=>RESEAU.some(c=>{const v=c.proche(x,z,4);if(!v)return false;const q=c.pt(v.s);return Math.hypot(q.x-x,q.z-z)<1.7;});
  const poser=(ch,s,o)=>{
    const e=ch===gameState.aller?ecartRetour(s):null;let lat=e!==null&&e>1&&e<4.8?-2.2:2.2;
    let p=ch.pt(s,lat);if(hauteurBati(p.x,p.z)){const p2=ch.pt(s,-lat);if(!hauteurBati(p2.x,p2.z))p=p2;}
    /* jamais dans une chaussée : on recule le mât avant la rue, ou on l'écarte */
    if(surRoute(p.x,p.z)){const gare=gameState.sStop.map((_,k)=>marque(k));
      trouve:for(const loin of L1?[9]:[2.3,9])for(const ds of[0,-2,-4,-6,-8,-11,-14,-18,-22,-28,-35,-45,-60,-80,2,4,7])for(const l of[1,.82,1.35,1.7,2.3,3,3.7,4.5,5.5,6.5].filter(k=>k<=loin).flatMap(k=>[lat*k,-lat*k])){   // ailleurs que sur la ligne 1 : reculer de quelques mètres plutôt que passer de l'autre côté de la rue
        const s2=s+ds;if(ch===gameState.aller&&gare.some(m=>m>s2-2&&m<s))continue;
        const q=ch.pt(s2,l);if(surRoute(q.x,q.z)||hauteurBati(q.x,q.z)||surVoie(q.x,q.z)||!L1&&distVoie(q.x,q.z)<2.15)continue;p=q;s=s2;break trouve;}}
    if(distVoie(p.x,p.z)<2.15){
      cote:for(const strict of[true,false])for(const ds of[0,-3,3,-6,6,-10,10,-15,15,-22])for(const l of[2.3,-2.3,2.8,-2.8,3.5,-3.5,4.4,-4.4,5.5,-5.5,7,-7]){
        const q=ch.pt(s+ds,l);if(distVoie(q.x,q.z)<2.15||hauteurBati(q.x,q.z)||(strict&&(surRoute(q.x,q.z)||BITUME(q.x,q.z))))continue;p=q;break cote;}}
    return Object.assign({s,x:p.x,z:p.z,stop:true,losange:false,occupe:false,demande:false,bloque:0,t:0},signe(ch,s),o);};
  const notres=[],enFace=[];
  for(const c of carrefours){
    if(c.a<marque(0)+12)continue;
    const pc=point(c.a),biais=Math.hypot(pc.x-2266,pc.z+2524)<40?5:0;
    let s=c.a-8-biais;for(let k=0;k<gameState.sStop.length;k++){const m=marque(k);if(c.a>m-4&&c.a-m<30&&s<m+2)s=m+2;}
    notres.push(poser(gameState.aller,s,{c}));
    enFace.push(poser(gameState.retour,versRetour(c.b+8+biais),{c,sr:versRetour(c.b)}));
  }
  let uniqueB=null;
  if(gameState.unique){
    const separe=(s,pas)=>{for(let i=0;i<60;i++,s+=pas){const e=ecartRetour(s);if(e===null||Math.abs(e)>2.8)break;}return s;};
    const sA=separe(gameState.unique.a,-4)-4,sB=separe(gameState.unique.b,4)+4;uniqueB=sB;
    notres.push(poser(gameState.aller,sA,{unique:true}));notres.sort((a,b)=>a.s-b.s);
    enFace.push(poser(gameState.retour,versRetour(sB),{unique:true}));
  }
  /* croisées de la ligne 2 : le signal d'une rue toute proche sert aussi pour la croisée */
  if(gameState.circ)for(const[ch,l]of[[gameState.aller,notres],[gameState.retour,enFace]]){for(const p of gameState.circ.passages(ch)){
    const g=l.find(g=>g.c&&Math.abs(g.s-p.sg)<16&&g.s<p.a-2);if(g){g.croisee=p;p.sg=g.s;}else l.push(poser(ch,p.sg,{croisee:p}));}l.sort((a,b)=>a.s-b.s);}
  signaux.push(...notres);
  const tous=notres.concat(enFace),nb=tous.length;

  /* 3. modèle : mât bleu nuit, caisson R17 à trois lanternes, aide à la conduite (« ! » bleu et losange orange), témoin de tension « 750 » ambre, « STOP » piétons R25 */
  const groupe=new THREE.Group();gameState.scene.add(groupe);
  const serie=(geo,m,n)=>{const im=new THREE.InstancedMesh(geo,m,n);im.frustumCulled=false;groupe.add(im);return im;};
  const corps=serie(BOITE,mat(0x151d33),nb*16),caissons=serie(BOITE,mat(0x0e1014),nb*4),
    verres=serie(new THREE.CircleGeometry(.5,18),new THREE.MeshBasicMaterial({color:0x44474e}),nb*3);
  const dessin=f=>new THREE.MeshBasicMaterial({map:toile(64,64,f),transparent:true,depthWrite:false});
  const fond2=(x,c)=>{x.fillStyle=c;};
  const barreH=dessin(x=>{fond2(x,"#fff");x.fillRect(6,24,52,16);}),barreV=dessin(x=>{fond2(x,"#fff");x.fillRect(24,6,16,52);});
  const excl=c=>x=>{fond2(x,c);x.fillRect(27,8,10,32);x.beginPath();x.arc(32,52,6,0,7);x.fill();};
  const losange=c=>x=>{fond2(x,c);for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++)if(Math.abs(i)+Math.abs(j)<=4){x.beginPath();x.arc(32+i*7,32+j*7,2.7,0,7);x.fill();}};
  const pieton=c=>x=>{fond2(x,c);x.beginPath();x.arc(32,9,5,0,7);x.fill();x.fillRect(29,15,6,15);x.fillRect(18,18,28,4);x.fillRect(25,29,5,13);x.fillRect(34,29,5,13);x.font="bold 19px sans-serif";x.textAlign="center";x.fillText("STOP",32,61);};
  const PLAN=new THREE.PlaneGeometry(1,1);
  const eteint=[serie(PLAN,dessin(excl("#3a404a")),nb),serie(PLAN,dessin(losange("#3a404a")),nb),serie(PLAN,dessin(pieton("#454b55")),nb)];
  const allume={barreH:serie(PLAN,barreH,nb),barreV:serie(PLAN,barreV,nb),excl:serie(PLAN,dessin(excl("#3fb0ff")),nb),losange:serie(PLAN,dessin(losange("#ff9d14")),nb),pieton:serie(PLAN,dessin(pieton("#ff3326")),nb)};
  /* lanternes éteintes : barre horizontale, point et barre verticale restent visibles en grisé */
  const sombres=[dessin(x=>{x.fillStyle="#1d1f24";x.fillRect(6,24,52,16);}),dessin(x=>{x.fillStyle="#1d1f24";x.beginPath();x.arc(32,32,14,0,7);x.fill();}),dessin(x=>{x.fillStyle="#1d1f24";x.fillRect(24,6,16,52);})].map(m=>serie(PLAN,m,nb));
  for(const n in allume)allume[n].renderOrder=1;   // toujours peints par-dessus les symboles éteints
  const tension=serie(PLAN,dessin(x=>{x.fillStyle="#0b0806";x.beginPath();x.arc(32,32,30,0,7);x.fill();x.fillStyle="#ffa012";x.font="bold 29px monospace";x.textAlign="center";x.textBaseline="middle";x.fillText("750",32,34);}),nb);
  const repere=new THREE.Object3D(),piece=new THREE.Object3D(),m5=new THREE.Matrix4(),rien=new THREE.Matrix4().makeScale(0,0,0);
  const place=(q,x,y,z,w,h,l)=>{repere.position.set(q.x,0,q.z);repere.rotation.set(0,Math.atan2(-q.ux,-q.uz),0);repere.updateMatrix();   // face à la rame qui arrive
    piece.position.set(x,y,z);piece.scale.set(w,h,l);piece.updateMatrix();return m5.multiplyMatrices(repere.matrix,piece.matrix);};
  const Y=[3.99,3.55,3.11];
  tous.forEach((q,i)=>{
    let k=i*16;const met=(x,y,z,w,h,l)=>corps.setMatrixAt(k++,place(q,x,y,z,w,h,l));
    met(0,.3,0,.26,.6,.26);met(0,2.25,0,.17,4.5,.17);
    for(const y of Y){met(0,y+.2,.45,.42,.035,.24);for(const x of[-.2,.2])met(x,y+.08,.4,.025,.22,.14);}
    met(.3,2.45,.02,.3,.07,.07);met(-.3,2.45,.02,.3,.07,.07);met(0,1.15,.09,.11,.3,.02);
    let j=i*4;const boit=(x,y,z,w,h,l)=>caissons.setMatrixAt(j++,place(q,x,y,z,w,h,l));
    boit(0,3.55,.2,.5,1.38,.24);boit(0,2.45,.18,.6,.5,.2);boit(.55,2.45,.14,.46,.46,.2);boit(-.55,2.45,.14,.42,.76,.2);
    Y.forEach((y,n)=>verres.setMatrixAt(i*3+n,place(q,0,y,.322,.38,.38,1)));
    Y.forEach((y,n)=>sombres[n].setMatrixAt(i,place(q,0,y,.326,.36,.36,1)));
    eteint[0].setMatrixAt(i,place(q,-.15,2.45,.285,.3,.42,1));eteint[1].setMatrixAt(i,place(q,.14,2.45,.285,.32,.44,1));eteint[2].setMatrixAt(i,place(q,-.55,2.45,.245,.38,.68,1));
    tension.setMatrixAt(i,place(q,.55,2.45,.245,.42,.42,1));
    if(q.unique){caissons.setMatrixAt(i*4+3,rien);eteint[2].setMatrixAt(i,rien);}
    for(const k2 in allume)allume[k2].setMatrixAt(i,rien);
    q.vu=null;
  });
  const POSE={barreH:[0,Y[0],.332,.36,.36],barreV:[0,Y[2],.332,.36,.36],excl:[-.15,2.45,.29,.3,.42],losange:[.14,2.45,.29,.32,.44],pieton:[-.55,2.45,.25,.38,.68]};
  let battement=0;
  function montrer(){
    const lent=battement%1<.55,vif=battement%.5<.28;let change=false;
    tous.forEach((q,i)=>{
      const etat={barreH:q.stop,barreV:!q.stop,excl:q.bientot&&vif,losange:q.losange,pieton:q.r25&&lent},cle=Object.values(etat).join();
      if(cle===q.vu)return;q.vu=cle;change=true;
      for(const n in allume){const[x,y,z,w,h]=POSE[n];allume[n].setMatrixAt(i,etat[n]?place(q,x,y,z,w,h,1):rien);}
    });
    if(change)for(const n in allume)allume[n].instanceMatrix.needsUpdate=true;
  }

  /* panneaux de vitesse : rectangle jaune, chiffres noirs, à chaque changement de limite */
  {let avant=null;
    for(let s=marque(0)+4;s<gameState.LONG-30;s+=5){const l=limiteVoie(s);if(l===avant)continue;avant=l;
      const q=poser(gameState.aller,s+3,{}),g=new THREE.Group();g.position.set(q.x,0,q.z);g.rotation.y=Math.atan2(-q.ux,-q.uz);
      boite(g,.08,2.3,.08,0,1.15,0,0x3b4046);boite(g,.46,.66,.05,0,2.55,0,0x141518);
      const face=new THREE.Mesh(PLAN,new THREE.MeshBasicMaterial({map:toile(64,96,x=>{x.fillStyle="#ffd21c";x.fillRect(0,0,64,96);x.fillStyle="#111";x.font="bold 46px sans-serif";x.textAlign="center";x.textBaseline="middle";x.fillText(String(l),32,50);})}));
      face.scale.set(.4,.6,1);face.position.set(0,2.55,.03);g.add(face);groupe.add(g);}}

  /* 4. logique : le signal passe à la barre verticale une fois la traversée sécurisée (feux routiers rouges depuis 2,5 s) */
  const occupeeParCroise=(des=gameState.unique.a-6)=>[0,LRAME/2,LRAME].some(d=>{const p=gameState.retour.pt(gameState.sCroise-d),r=gameState.aller.proche(p.x,p.z,4);return !!r&&r.s>des&&r.s<gameState.unique.b+6;});
  function maj(dt){
    battement=(battement+dt)%1;
    for(const g of notres){
      const passe=E.s>g.s+1;
      if(g.unique){
        g.occupe=!passe&&occupeeParCroise();g.stop=passe||g.occupe;g.demande=!passe&&g.s-E.s<250;g.losange=g.occupe&&g.demande;g.bloque=g.occupe?1:0;
        g.bientot=g.losange&&occupeeParCroise(gameState.unique.a+45)===false;continue;}
      const ferme=!!g.croisee&&!passe&&gameState.circ.ferme(g.croisee,"joueur");
      if(ferme&&!g.ferme&&!E.auto&&g.s-E.s<150&&E.s>g.s-150)dire("Croisée occupée : attendez au signal.");g.ferme=ferme;
      if(!g.c){g.stop=passe||ferme;g.demande=!passe&&g.s-E.s<250;g.losange=ferme&&g.demande;continue;}
      g.demande=!passe&&trafic.demande(g.c.a);
      if(g.demande||g.t>0&&!passe&&g.s-E.s<250)g.t+=dt;else g.t=0;
      const delai=g.bloque||2.5,ouvert=g.t>delai,avant=g.occupe;
      g.stop=!ouvert;g.losange=g.t>0&&!ouvert;g.bientot=g.losange&&g.t>delai-3;g.occupe=!!g.bloque&&g.losange&&!g.bientot;
      g.r25=trafic.demande(g.c.a);
      if(ferme){g.stop=true;g.losange=g.demande;g.bientot=false;}
      if(g.occupe&&!avant&&!E.auto)dire("Carrefour occupé : arrêtez-vous au signal.");
    }
    for(const g of enFace){
      const passe=gameState.sCroise>g.s+1;
      if(g.unique){g.stop=attendre()||E.s>gameState.unique.a-6&&E.s-LRAME<gameState.unique.b+6;g.losange=g.stop&&gameState.sCroise<g.s&&g.s-gameState.sCroise<250;g.bientot=false;continue;}
      const ferme=!!g.croisee&&!passe&&gameState.circ.ferme(g.croisee,"croise");
      if(!g.c){g.stop=passe||ferme;g.losange=ferme&&g.s-gameState.sCroise<250;continue;}
      const d=!passe&&trafic.demandeEnFace(g.sr);
      if(d||g.t>0&&!passe)g.t+=dt;else g.t=0;
      g.stop=!(g.t>2.5);g.losange=g.t>0&&g.stop;g.bientot=g.losange;g.r25=trafic.demandeEnFace(g.sr);if(ferme)g.stop=g.losange=true;
    }
    montrer();
  }
  /* à chaque départ, trois carrefours restent occupés quelques secondes de plus : il faut s'arrêter */
  function reset(k){
    for(const g of tous){g.t=0;g.bloque=0;g.stop=true;g.occupe=false;g.losange=false;g.demande=false;g.bientot=false;g.r25=false;}
    const libres=notres.filter(g=>!g.unique&&!g.croisee&&g.s>marque(k)+400&&gameState.sStop.every((x,i)=>Math.abs(marque(i)-g.s)>90));
    for(let n=0;n<3&&libres.length;n++)libres.splice(Math.random()*libres.length|0,1)[0].bloque=16;
    montrer();
  }
  reset(E.k);
  return{groupe,maj,reset,uniqueB,carrefours,liste:()=>notres.map(g=>({s:g.s,x:g.x,z:g.z,ux:g.ux,uz:g.uz,stop:g.stop,losange:g.losange,occupe:g.occupe,bientot:g.bientot,bloque:g.bloque,unique:!!g.unique,a:g.c?g.c.a:null})),
    enFace:()=>enFace.map(g=>({s:g.s,x:g.x,z:g.z,ux:g.ux,uz:g.uz,stop:g.stop,unique:!!g.unique}))};
}
await souffle(82,'Signalisation…');
gameState.sigTram=creerSignaux();
await souffle(90,'Ambiance…');
