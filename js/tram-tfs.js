/* la rame TFS modelée dans Blender (modeles/tfs) : lue une fois le jeu lancé, au niveau de détail du profil graphique,
   elle prend la place du modèle dessiné par tram.js, qui reste en secours si le fichier n'arrive pas */
import {gameState} from "./state.js";
import {THREE,T} from "./outils.js";
import {ANISO,KDED,AMIS,BOITE,Standard,Verni,refleter} from "./textures.js";
import {TOUTES,TFS_GAREES,FLOTTE,girouetteTFS} from "./tram.js";
import {animerPortes} from "./tram-service.js";
import {creerPoste} from "./tram-tfs-cabine.js";

const NIVEAU={low:"eco",medium:"standard",high:"ultra"};
/* ce que la lumière du salon éclaire la nuit ; les lampes : plafonnier (la nuit seulement), phares et feux (toujours) */
const SALON=/^(Salon|Salon_inox|Salon_plafond|Salon_nez_marche|Habillage_creme|Sol|Portes_interieur)$/,LAMPE={Eclairage_plafond:.75,Phares:1,Feux_arriere:1};
const VITRE=/^(Vitres|Nez_vitrage)$/,GRANDE=/^(Salon|Nez_blanc|Nez_vert|Nez_gris|Tableau_de_bord)$/,PEINT=/^Nez_(blanc|vert)$/,MOBILE=/_(Porte|Marchepied)_\d+$|^Av_Manette$/;

/* ---------- lecture du .glb (glTF 2.0 sans compression) ---------- */
export function ouvrir(brut,dossier=""){
  const vue=new DataView(brut),n=vue.getUint32(12,true),G=JSON.parse(new TextDecoder().decode(new Uint8Array(brut,20,n))),base=28+n;
  const place=i=>{const v=G.bufferViews[i];return[base+(v.byteOffset||0),v.byteLength];};
  G.lire=i=>{const a=G.accessors[i],l=a.count*{SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type];if(a.bufferView===undefined)return new Float32Array(l);   // rien d'écrit : que des zéros
    const o=place(a.bufferView)[0]+(a.byteOffset||0);
    return a.componentType===5126?new Float32Array(brut,o,l):a.componentType===5123?new Uint16Array(brut,o,l):new Uint32Array(brut,o,l);};
  G.image=async i=>{const t=G.textures[i],im=G.images[t.source??t.extensions.EXT_texture_webp.source];let b;
    if(im.uri){const r=await fetch(dossier+im.uri);if(!r.ok)throw new Error(im.uri+" : "+r.status);b=await r.blob();}
    else{const[o,l]=place(im.bufferView);b=new Blob([new Uint8Array(brut,o,l)],{type:im.mimeType});}
    return createImageBitmap(b,{premultiplyAlpha:"none",colorSpaceConversion:"none"});};
  return G;
}
export const texel=v=>Math.round(255*Math.max(0,Math.min(1,v)));
const ecran=v=>v<=.0031308?v*12.92:1.055*Math.pow(v,1/2.4)-.055;   // couleurs linéaires du fichier → celles du jeu, non converties
/* toutes les images d'une même taille dans une seule texture à étages : une matière suffit pour toute la rame */
async function etages(G,images,cote){
  const c=document.createElement("canvas");c.width=c.height=cote;const x=c.getContext("2d",{willReadFrequently:true}),d=new Uint8Array(cote*cote*4*images.length);
  for(let k=0;k<images.length;k++){
    if(images[k]===null){x.fillStyle="#fff";x.fillRect(0,0,cote,cote);}
    else{const b=await G.image(images[k]);x.drawImage(b,0,0,cote,cote);b.close();}
    d.set(x.getImageData(0,0,cote,cote).data,k*cote*cote*4);
  }
  const t=new THREE.DataArrayTexture(d,cote,cote,images.length);
  t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=ANISO.n;t.needsUpdate=true;return t;
}
async function simple(G,i){const b=await G.image(i),t=new THREE.CanvasTexture(toileDe(b));b.close();t.flipY=false;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=16;return t;}
export function toileDe(b){const c=document.createElement("canvas");c.width=b.width;c.height=b.height;c.getContext("2d").drawImage(b,0,0);return c;}

/* ---------- matières : teinte (couleur, éclairage) et etat (étage, rugosité, métal, peinture) sont portés par les sommets ---------- */
function matiere(niveau,images,mr,relief){
  const{float,vec3,mix,step}=T,teinte=T.attribute("teinte","vec4"),etat=T.attribute("etat","vec4"),uv=T.uv();
  const m=new(niveau==="low"?THREE.MeshLambertMaterial:niveau==="high"&&mr?Verni:Standard)({side:THREE.DoubleSide});
  m.lotPBR="tfs";const c=teinte.rgb.mul(T.texture(images,uv).depth(etat.x.mul(255).add(.5).toInt()).rgb),l=teinte.a,nuit=step(.001,KDED);
  m.colorNode=T.vec4(c,1);
  m.emissiveNode=c.mul(step(.4,l).mul(step(l,.6)).mul(KDED).add(step(.6,l).mul(step(l,.9)).mul(nuit)).add(step(.9,l).mul(nuit.mul(.6).add(.4))));
  if(niveau!=="low"){
    m.metalnessNode=etat.z;m.roughnessNode=mr?mix(etat.y,T.texture(mr,uv).g,etat.w):etat.y;
    if(relief)m.normalNode=T.normalMap(mix(vec3(.5,.5,1),T.texture(relief,uv).rgb,etat.w),T.vec2(1,1));
    if(m.isMeshPhysicalNodeMaterial){m.clearcoatNode=etat.w.mul(.6);m.clearcoatRoughnessNode=float(.08);}
  }
  return m;
}
export function vitrage(niveau){
  const o={color:0x10181e,transparent:true,opacity:.45,depthWrite:false,side:THREE.DoubleSide,forceSinglePass:true};
  const m=niveau==="low"?new THREE.MeshPhongNodeMaterial({...o,specular:0xbfd8ea,shininess:120}):new Standard({...o,roughness:.05,metalness:0});
  m.emissiveNode=T.vec3(0);return m;   // marque la matière comme déjà réglée (voir lots.js)
}

/* ---------- géométrie : les maillages d'une voiture réunis par matière, portes et marchepieds à part ---------- */
/* l'essuie-glace du pare-brise, seul joint noir aussi en avant */
const ESSUIE=(x,y,z)=>z<-6.77&&y>1.2;
/* aspect(matière) : { lum : éclairage, e : [étage, rugosité, métal, peinture] }, de 0 à 255 */
export function reunir(G,morceaux,aspect){
  let ns=0,ni=0;for(const{p}of morceaux){ns+=G.accessors[p.attributes.POSITION].count;ni+=G.accessors[p.indices].count;}
  const P=new Float32Array(ns*3),N=new Float32Array(ns*3),U=new Float32Array(ns*2),C=new Uint8Array(ns*4),E=new Uint8Array(ns*4),I=new(ns>65535?Uint32Array:Uint16Array)(ni);
  const souple=morceaux.some(q=>q.p.targets),dP=souple&&new Float32Array(ns*3),dN=souple&&new Float32Array(ns*3);let s=0,k=0;
  for(const{p,o,tri}of morceaux){
    const a=p.attributes,pos=G.lire(a.POSITION),n=pos.length/3,vc=a.COLOR_0!==undefined&&G.lire(a.COLOR_0),M=G.materials[p.material],r=M.pbrMetallicRoughness,f=r.baseColorFactor||[1,1,1,1];
    for(let i=0;i<n;i++){for(let j=0;j<3;j++){P[(s+i)*3+j]=pos[i*3+j]+o[j];C[(s+i)*4+j]=texel(ecran(f[j]*(vc?vc[i*4+j]:1)));}}
    N.set(G.lire(a.NORMAL),s*3);if(a.TEXCOORD_0!==undefined)U.set(G.lire(a.TEXCOORD_0),s*2);
    if(p.targets){dP.set(G.lire(p.targets[0].POSITION),s*3);dN.set(G.lire(p.targets[0].NORMAL),s*3);}
    const{lum,e}=aspect(M,r);
    for(let i=s;i<s+n;i++){C[i*4+3]=lum;E.set(e,i*4);}
    const x=G.lire(p.indices);for(let i=0;i<x.length;i+=3)if(!tri||tri(P,s+x[i]))for(let j=0;j<3;j++)I[k++]=x[i+j]+s;
    s+=n;
  }
  const g=new THREE.BufferGeometry(),at=(t,n,norme)=>new THREE.BufferAttribute(t,n,norme);
  g.setAttribute("position",at(P,3));g.setAttribute("normal",at(N,3));g.setAttribute("uv",at(U,2));g.setAttribute("teinte",at(C,4,true));g.setAttribute("etat",at(E,4,true));g.setIndex(at(I.slice(0,k),1));
  if(souple){g.morphAttributes.position=[at(dP,3)];g.morphAttributes.normal=[at(dN,3)];g.morphTargetsRelative=true;}
  g.computeBoundingSphere();return g;
}
/* un rétroviseur par côté : les deux sont dans le même maillage */
function cotes(g){
  const p=g.attributes.position,x=g.index.array;
  const z=p.getZ(0)<0?-5.67:5.67;      // l'attache du bras, sur le côté de la cabine
  return[-1,1].map(c=>{const q=g.clone(),l=[];for(let i=0;i<x.length;i+=3)if(p.getX(x[i])*c>0)l.push(x[i],x[i+1],x[i+2]);q.setIndex(l);
    return{c,z,g:q.translate(-c*1.06,0,-z)};});
}
async function charger(niveau){
  const rep=await fetch("./modeles/tfs/tfs-"+NIVEAU[niveau]+".glb");if(!rep.ok)throw new Error("modèle TFS : "+rep.status);
  const G=ouvrir(await rep.arrayBuffer()),petites=[null],grandes=[];
  const etage=M=>{const t=M.pbrMetallicRoughness.baseColorTexture;if(!t||M.name==="Girouette")return 0;const l=GRANDE.test(M.name)?grandes:petites;let i=l.indexOf(t.index);if(i<0)i=l.push(t.index)-1;return i;};
  const classe=M=>VITRE.test(M.name)?"vitre":M.name==="Girouette"?"girouette":/^Retro_/.test(M.name)?"retro":GRANDE.test(M.name)?"grande":"petite";
  /* sous la caisse et dans le salon, le ciel ne se reflète presque pas */
  const aspect=(M,r)=>({lum:texel(LAMPE[M.name]||(SALON.test(M.name)?.5:0)),e:[etage(M),texel(r.roughnessFactor??1),texel((r.metallicFactor??1)*(/^(Salon|Dessous)/.test(M.name)?.3:1)),PEINT.test(M.name)&&r.metallicRoughnessTexture?255:0]});
  const pieces=[];
  for(const v of G.nodes.find(n=>n.name==="TFS").children){
    const voiture=G.nodes[v],fixes=new Map(),mobiles=[];
    const avant=voiture.name==="Voiture_avant",mettre=(l,c,q)=>{if(!l.has(c))l.set(c,[]);l.get(c).push(q);};
    const ranger=(l,p,o)=>{const M=G.materials[p.material],c=classe(M);
      if(avant&&M.name==="Nez_joint"){const e=(P,i)=>ESSUIE(P[i*3],P[i*3+1],P[i*3+2]);mettre(l,"essuie",{p,o,tri:e});mettre(l,c,{p,o,tri:(P,i)=>!e(P,i)});}
      else mettre(l,avant&&M.name==="Nez_vitrage"?"pare":c,{p,o});};
    const voir=(i,l,o)=>{const n=G.nodes[i],t=n.translation||[0,0,0],m=MOBILE.test(n.name);let q=o.map((x,j)=>x+t[j]);
      if(m){l=new Map();mobiles.push({nom:n.name,l,pos:q});q=[0,0,0];}
      if(n.mesh!==undefined)for(const p of G.meshes[n.mesh].primitives)ranger(l,p,q);
      for(const k of n.children||[])voir(k,l,q);};
    for(const k of voiture.children)voir(k,fixes,[0,0,0]);
    const geos=l=>Object.fromEntries([...l].map(([c,m])=>[c,reunir(G,m,aspect)]));
    pieces.push({nom:voiture.name,fixes:geos(fixes),mobiles:mobiles.map(m=>({nom:m.nom,pos:m.pos,geos:geos(m.l)}))});
    await new Promise(r=>setTimeout(r));   // le jeu continue de tourner
  }
  const blanc=G.materials.find(m=>m.name==="Nez_blanc"),mr=blanc.pbrMetallicRoughness.metallicRoughnessTexture,nt=blanc.normalTexture,low=niveau==="low";
  const tex={petites:await etages(G,petites,256),grandes:await etages(G,grandes,low?512:1024),mr:!low&&mr?await simple(G,mr.index):null,relief:!low&&nt?await simple(G,nt.index):null};
  const mats={petite:matiere(niveau,tex.petites),grande:matiere(niveau,tex.grandes,tex.mr,tex.relief),vitre:vitrage(niveau)};mats.retro=mats.essuie=mats.petite;mats.pare=mats.vitre;
  const par=n=>pieces.find(p=>p.nom===n);
  for(const p of pieces)if(p.fixes.retro){p.retros=cotes(p.fixes.retro);p.fixes.retro.dispose();delete p.fixes.retro;}
  const tdb=G.materials.find(m=>m.name==="Tableau_de_bord").pbrMetallicRoughness.baseColorTexture,b=await G.image(tdb.index),tableau=toileDe(b);b.close();
  return{niveau,tex,mats,poste:r=>creerPoste(r,tableau),voitures:["Voiture_avant","Voiture_centrale","Voiture_arriere"].map(par),soufflets:["Soufflet_1","Soufflet_2"].map(par)};
}
export function jeter(M){
  for(const p of[...M.voitures,...M.soufflets])for(const l of[p.fixes,...p.mobiles.map(m=>m.geos),(p.retros||[]).map(r=>r.g)])for(const g of Object.values(l))g.dispose();
  for(const m of Object.values(M.mats)){AMIS.delete(m);m.dispose();}for(const t of Object.values(M.tex))t?.dispose();
}

/* ---------- mise en place ---------- */
const piece=(g,geo,mat)=>{const o=new THREE.Mesh(geo,mat);o.castShadow=o.receiveShadow=!mat.transparent;o.matrixAutoUpdate=false;g.add(o);return o;};
function garnir(g,fixes,mats,mises){for(const[c,geo]of Object.entries(fixes))if(mats[c])mises.push(piece(g,geo,mats[c]));}
/* ce que tram.js, puis la nuit (city-ambiance.js), avaient posé ; voyageurs et décorations de Noël restent */
function vider(g){for(const o of g.children.slice())if(!o.userData.panne&&(g.userData.dessin?.includes(o)||o.isMesh&&!o.isInstancedMesh&&o.geometry===BOITE)){g.remove(o);o.traverse(e=>{for(const m of[].concat(e.material||[]))if(m.map)m.map.dispose();});}
  delete g.userData.dessin;}
export function habillerRame(r,M,garee){
  const nouvelles=r.nouvelles||[];if(!garee)gameState.delotir(r.groupe,true);
  for(const o of nouvelles){o.removeFromParent();if(o.userData.fondu)o.geometry.dispose();}r.nouvelles=[];
  if(garee&&!r.modele)for(const l of[r.mods,r.soufflets])l.forEach((g,i)=>{                 // au dépôt, l'ancien dessin est déjà fondu dans un lot : ses voitures cachées en disparaissent
    const n=new THREE.Group();n.position.copy(g.position);n.quaternion.copy(g.quaternion);g.parent.add(n);vider(g);g.visible=false;l[i]=n;});
  for(const g of[...r.mods,...r.soufflets])vider(g);
  const dest=r.nez[0]?.userData.dest,nez=[];r.vantaux=[];r.marches=[];r.retros=[];r.modele=true;
  M.voitures.forEach((p,i)=>{
    const g=r.mods[i],m=r.MODS[i];garnir(g,p.fixes,M.mats,r.nouvelles);
    if(p.fixes.girouette){const o=new THREE.Mesh(p.fixes.girouette,girouetteTFS(dest||"Dépôt",r.type==="citadis"));o.userData={dest,girouette:true};g.add(o);nez.push(o);r.nouvelles.push(o);}
    for(const q of p.mobiles){
      const v=new THREE.Group();v.position.set(...q.pos);for(const[c,geo]of Object.entries(q.geos))piece(v,geo,M.mats[c]);g.add(v);r.nouvelles.push(v);
      if(q.nom==="Av_Manette"){r.manette=v;continue;}
      const[x,,z]=q.pos,c=Math.sign(x);
      if(/March/.test(q.nom)){r.marches.push({v,c,glisse:M.glisse});continue;}
      const t=m.trous.reduce((a,b)=>Math.abs(b-z)<Math.abs(a-z)?b:a),seule=Math.abs(z-t)<.05,l=Math.max(...Object.values(q.geos).map(b=>{b.computeBoundingBox();return b.boundingBox.max.z-b.boundingBox.min.z;}));
      r.vantaux.push({v,z,c,f:seule?m.sg:Math.sign(z-t),g:l*(seule?.95:.92)});
    }
    for(const{c,z,g:geo}of p.retros||[]){const v=new THREE.Group();v.position.set(c*1.06,0,z);piece(v,geo,M.mats.petite);g.add(v);r.nouvelles.push(v);
      const o={v,plie:c*Math.sign(z)*.25};if(i)v.rotation.y=o.plie;else r.retros.push(o);}   // ceux de la cabine arrière restent repliés
  });
  M.soufflets.forEach((p,i)=>{const s=r.soufflets[i];s.scale.z=1;const l=[];garnir(s,p.fixes,M.mats,l);r.nouvelles.push(...l);s.userData.souples=l.filter(o=>o.geometry.morphAttributes.position);});
  r.nez=nez;
  if(garee){r.groupe.updateMatrixWorld(true);return;}
  animerPortes(r,1,0);
  const fixes=new Set(r.nouvelles.filter(o=>o.isMesh)),mien=r===FLOTTE.joueur[r.type];r.poste?.groupe.traverse(o=>fixes.add(o));if(mien)r.manette.children.forEach(o=>fixes.add(o));
  for(const g of[...r.mods,...r.soufflets])gameState.lotir(g,[g],{proche:true,unBloc:true,exclus:fixes});
  if(mien){r.pare=r.nouvelles.find(o=>o.geometry===M.voitures[0].fixes.pare);r.essuie=r.nouvelles.find(o=>o.geometry===M.voitures[0].fixes.essuie);(r.poste||=M.poste(r)).brancher(M);}
}
/* au dépôt rien ne bouge : toutes les rames d'un même dépôt fondues en un seul maillage par matière, donc un seul appel de dessin */
export function fondre(rames){
  for(const depot of new Set(rames.map(r=>r.groupe.parent))){
    const l=rames.filter(r=>r.groupe.parent===depot),par=new Map();depot.updateWorldMatrix(true,true);const inv=depot.matrixWorld.clone().invert();
    for(const r of l){for(const n of r.nouvelles){n.traverse(o=>{if(o.isMesh)(par.get(o.material)||par.set(o.material,[]).get(o.material)).push(o);});n.removeFromParent();}r.nouvelles=[];}
    for(const[m,pieces]of par){
      const geos=pieces.map(o=>o.geometry.clone().applyMatrix4(inv.clone().multiply(o.matrixWorld))),g=new THREE.BufferGeometry();
      for(const[n,a]of Object.entries(geos[0].attributes)){
        const t=new a.array.constructor(geos.reduce((s,q)=>s+q.attributes[n].array.length,0));let k=0;for(const q of geos){t.set(q.attributes[n].array,k);k+=q.attributes[n].array.length;}
        g.setAttribute(n,new THREE.BufferAttribute(t,a.itemSize,a.normalized));}
      const I=new Uint32Array(geos.reduce((s,q)=>s+q.index.count,0));let k=0,base=0;for(const q of geos){for(const i of q.index.array)I[k++]=i+base;base+=q.attributes.position.count;}
      g.setIndex(new THREE.BufferAttribute(I,1));const o=piece(depot,g,m);o.userData.fondu=true;l[0].nouvelles.push(o);
    }
    depot.updateMatrixWorld(true);
  }
}
let enPlace=null,tour=0;
/* appelé à chaque changement de profil graphique (low, medium, high) */
export async function choisirTFS(niveau){
  const moi=++tour;if(enPlace?.niveau===niveau)return;
  let M;try{M=await charger(niveau);}catch(e){console.warn("La TFS garde son modèle simple.",e);return;}
  if(moi!==tour){jeter(M);return;}
  if(niveau!=="low")for(const m of Object.values(M.mats)){AMIS.add(m);refleter(m);}
  const rames=TOUTES.filter(r=>r.type==="tfs"),ancien=enPlace;
  for(const r of rames)habillerRame(r,M);
  for(const r of TFS_GAREES)habillerRame(r,M,true);
  fondre(TFS_GAREES);
  enPlace=M;if(ancien)jeter(ancien);
  /* préparé d'avance par la carte graphique : pas d'à-coup à la première TFS croisée */
  for(const r of rames.slice(0,1)){try{await gameState.rendu.compileAsync(r.groupe,gameState.camera,gameState.scene);}catch(e){console.warn(e);}}
}
