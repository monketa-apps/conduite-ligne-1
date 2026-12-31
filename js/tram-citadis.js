/* la rame Citadis modelée dans Blender (modeles/citadis) : lue une fois le jeu lancé, elle prend la place du modèle dessiné par tram.js,
   qui reste en secours si un fichier n'arrive pas. Votre rame a le niveau du profil graphique ; en Ultra, les autres sont en Standard */
import {gameState} from "./state.js";
import {LIGNE_CHOISIE} from "./lignes.js";
import {THREE,T} from "./outils.js";
import {ANISO,KDED,AMIS,Verni,refleter} from "./textures.js";
import {TOUTES,CITADIS_GAREES,FLOTTE,nezCitadis} from "./tram.js";
import {ouvrir,reunir,texel,vitrage,jeter,habillerRame,fondre} from "./tram-tfs.js";
import {creerPoste,annoncer} from "./tram-citadis-cabine.js";

const DOSSIER="./modeles/citadis/",PLAN={low:["eco","eco"],medium:["standard","standard"],high:["standard","ultra"]};   // les autres rames, puis la vôtre
const SALON=/^(Salon_|Habillage_creme|Sol$|Allee_bois|Sieges_bois|Velours)/,VERNI=/^Caisse_/,MAT=/^(Caisse_verte|Bande_vitree)$/;   // MAT : le ciel s'y reflète peu, sinon le vert foncé et le noir pâlissent
const LAMPE={Eclairage_plafond:.75,Phares:1,Feux_arriere:1,Bandeau_lumineux:1,Portes_diodes:1,Feux_lateraux:1,Tableau_de_bord:1};
const MOBILE=/_(Porte|Marchepied)_\d+$|^Av_Manette$/,BLEU=[.0137,.1470,1,1];                       // bandeau du nez : vert sur la ligne 1, bleu sur la ligne 3
const souffle=()=>new Promise(r=>setTimeout(r));                                                  // le jeu continue de tourner

/* Éco et Standard : toutes les images dans une texture à étages, la rugosité dans la transparence ; l'étage 0 est blanc */
async function etages(G,liste,cote){
  const c=document.createElement("canvas");c.width=c.height=cote;const x=c.getContext("2d",{willReadFrequently:true}),n=cote*cote*4,d=new Uint8Array(n*(liste.length+1)).fill(255);
  const lire=async i=>{const b=await G.image(i);x.drawImage(b,0,0,cote,cote);b.close();return x.getImageData(0,0,cote,cote).data;};
  for(let k=0;k<liste.length;k++){
    const{couleur,rug}=liste[k],o=(k+1)*n;d.set(await lire(couleur),o);
    if(rug!==undefined){const r=await lire(rug);for(let i=0;i<n;i+=4)d[o+i+3]=r[i+1];}
    await souffle();
  }
  const t=new THREE.DataArrayTexture(d,cote,cote,liste.length+1);
  t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=ANISO.n;t.needsUpdate=true;return t;
}
/* Ultra : l'image 4K part telle quelle vers la carte graphique, puis elle est libérée */
async function plein(G,i,format=THREE.RGBAFormat){
  const b=await G.image(i),t=new THREE.Texture(b);t.format=format;t.flipY=false;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=16;t.needsUpdate=true;t.onUpdate=()=>{t.onUpdate=null;b.close();};return t;
}
/* le salon garde un peu de lumière le jour, sinon son plafond prend la teinte du sol
   teinte (couleur, éclairage) et etat (étage, rugosité, métal, rugosité lue dans l'image et reflet) sont portés par les sommets */
function matiere(niveau,{etages,image,relief,force,verni}){
  const{vec3,mix,step,max}=T,teinte=T.attribute("teinte","vec4"),etat=T.attribute("etat","vec4"),uv=T.uv();
  const m=new(niveau==="low"?THREE.MeshLambertMaterial:Verni)({side:THREE.DoubleSide});m.lotPBR="citadis"+(relief?relief.uuid:"");
  const q=etages?T.texture(etages,uv).depth(etat.x.mul(255).add(.5).toInt()):image?T.texture(image,uv):T.vec4(1),c=teinte.rgb.mul(q.rgb),l=teinte.a,nuit=step(.001,KDED);
  m.colorNode=T.vec4(c,1);
  m.emissiveNode=c.mul(step(.4,l).mul(step(l,.6)).mul(max(KDED,.2)).add(step(.6,l).mul(step(l,.9)).mul(nuit)).add(step(.9,l).mul(nuit.mul(.6).add(.4))));
  if(niveau==="low")return m;
  m.metalnessNode=etat.z;m.roughnessNode=mix(etat.y,q.a,step(.5,etat.w));const net=T.float(1).sub(step(.1,etat.w).mul(step(etat.w,.9)).mul(.7));m.specularIntensityNode=net;
  if(relief){const p=T.texture(relief,uv).rg,d=p.mul(2).sub(1);m.normalNode=T.normalMap(vec3(p,max(d.dot(d).oneMinus(),0).sqrt().mul(.5).add(.5)),T.vec2(force,-force));}   // v descend dans les images glTF
  if(verni){m.clearcoatNode=net.mul(net).mul(.6);m.clearcoatRoughnessNode=T.float(.05);}
  return m;
}
async function charger(fichier){
  const rep=await fetch(DOSSIER+"citadis-"+fichier+".glb");if(!rep.ok)throw new Error("modèle Citadis : "+rep.status);
  const G=ouvrir(await rep.arrayBuffer(),DOSSIER),ultra=fichier==="ultra",niveau={eco:"low",standard:"medium",ultra:"high"}[fichier];
  if(LIGNE_CHOISIE.n===3)G.materials.find(m=>m.name==="Bandeau_lumineux").pbrMetallicRoughness.baseColorFactor=BLEU;
  const SEULES={Marquages:"marque",Ecrans:"ecran",Girouette:"girouette",Vitres:"vitre",Nez_vitrage:"vitre"},liste=[],lots=new Map();
  /* le fichier décrit parfois deux fois la même image : on ne la charge qu'une fois */
  const image=i=>G.textures[i].source??G.textures[i].extensions.EXT_texture_webp.source,seule=t=>t&&G.textures.findIndex((_,j)=>image(j)===image(t.index));
  /* chaque matière du fichier : sa classe (un maillage par voiture) et son étage */
  const ranges=new Map(G.materials.map(M=>{
    const r=M.pbrMetallicRoughness,b=seule(r.baseColorTexture);if(SEULES[M.name])return[M,{classe:SEULES[M.name],etage:0}];
    if(ultra){const n=M.normalTexture?.scale&&{index:seule(M.normalTexture),scale:M.normalTexture.scale},classe="m"+[b,n?.index,VERNI.test(M.name)].join();lots.set(classe,{b,n,verni:VERNI.test(M.name)});return[M,{classe,etage:0,rug:b!==undefined&&!!G.textures[b].extensions}];}
    const rug=seule(r.metallicRoughnessTexture);if(b===undefined)return[M,{classe:"corps",etage:0}];
    let i=liste.findIndex(q=>q.couleur===b);if(i<0)i=liste.push({couleur:b,rug})-1;return[M,{classe:"corps",etage:i+1,rug:rug!==undefined}];
  }));
  const aspect=(M,r)=>{const q=ranges.get(M);return{lum:texel(LAMPE[M.name]||(SALON.test(M.name)?.5:0)),e:[q.etage,texel(r.roughnessFactor??1),texel((r.metallicFactor??1)*(/^(Salon|Dessous|Aluminium)/.test(M.name)?.25:1)),MAT.test(M.name)?(q.rug?191:64):q.rug?255:0]};};
  const pieces=[];
  for(const v of G.nodes.find(n=>n.name==="Citadis").children){
    const voiture=G.nodes[v],fixes=new Map(),mobiles=[],avant=voiture.name==="Caisson_1";
    const voir=(i,l,o)=>{const n=G.nodes[i],t=n.translation||[0,0,0];let q=o.map((x,j)=>x+t[j]);
      if(MOBILE.test(n.name)){l=new Map();mobiles.push({nom:n.name,l,pos:q});q=[0,0,0];}
      if(n.mesh!==undefined)for(const p of G.meshes[n.mesh].primitives){const M=G.materials[p.material],c=avant&&/Essuie/.test(n.name)?"essuie":avant&&M.name==="Nez_vitrage"?"pare":ranges.get(M).classe;if(!l.has(c))l.set(c,[]);l.get(c).push({p,o:q});}
      for(const k of n.children||[])voir(k,l,q);};
    for(const k of voiture.children)voir(k,fixes,[0,0,0]);
    const geos=l=>Object.fromEntries([...l].map(([c,m])=>[c,reunir(G,m,aspect)]));
    pieces.push({nom:voiture.name,fixes:geos(fixes),mobiles:mobiles.map(m=>({nom:m.nom,pos:m.pos,geos:geos(m.l)}))});await souffle();
  }
  const de=nom=>G.materials.find(m=>m.name===nom).pbrMetallicRoughness.baseColorTexture.index,tex={},mats={vitre:vitrage(niveau)};mats.pare=mats.vitre;
  if(ultra){
    const prise=async(i,f)=>tex[i]||=await plein(G,i,f);
    for(const[c,{b,n,verni}]of lots)mats[c]=matiere(niveau,{image:b!==undefined&&await prise(b),relief:n&&await prise(n.index,THREE.RGFormat),force:n?.scale,verni});
    mats.essuie=mats[ranges.get(G.materials.find(m=>m.name==="Joints")).classe];
  }else{tex.etages=await etages(G,liste,fichier==="eco"?512:1024);mats.corps=mats.essuie=matiere(niveau,{etages:tex.etages});}
  tex.marque=await plein(G,de("Marquages"));mats.marque=new THREE.MeshLambertMaterial({map:tex.marque,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
  /* écrans du salon : l'image du modèle, redessinée à chaque arrêt avec la vraie suite du trajet */
  const b=await G.image(de("Ecrans")),toile=document.createElement("canvas");toile.width=fichier==="eco"?1024:2048;toile.height=toile.width*.625;toile.getContext("2d").drawImage(b,0,0,toile.width,toile.height);b.close();
  tex.ecran=new THREE.CanvasTexture(toile);tex.ecran.flipY=false;tex.ecran.anisotropy=8;mats.ecran=new THREE.MeshBasicMaterial({map:tex.ecran});
  const par=n=>pieces.find(p=>p.nom===n);
  return{fichier,niveau,tex,mats,glisse:true,poste:creerPoste,voitures:[1,2,3,4,5,6,7].map(i=>par("Caisson_"+i)),soufflets:[1,2,3,4,5,6].map(i=>par("Soufflet_"+i))};
}

const MODELES=new Map(),MIENNE=FLOTTE.joueur.citadis,AUTRES=TOUTES.filter(r=>r.type==="citadis"&&r!==MIENNE);let tour=0;
async function habiller(rames,fichier,moi,garee){
  if(rames.every(r=>r.fichier===fichier))return true;
  if(!MODELES.has(fichier)){const M=await charger(fichier);if(moi!==tour||MODELES.has(fichier))jeter(M);else{MODELES.set(fichier,M);if(fichier!=="eco")for(const m of Object.values(M.mats))if(!m.isMeshLambertMaterial&&!m.isMeshBasicMaterial){AMIS.add(m);refleter(m);}}}
  if(moi!==tour)return false;const M=MODELES.get(fichier);
  for(const r of rames){habillerRame(r,M,garee);r.fichier=fichier;}
  if(garee)fondre(rames);
  /* feux de détresse de la rame en panne : posés sur le nouveau nez */
  for(const r of rames)for(const g of r.mods)for(const o of g.children)if(o.userData.panne){const s=Math.sign(o.position.z);o.position.z=-s*(nezCitadis(o.position.x,Math.min(2.8,o.position.y))-.03);}
  annoncer([...MODELES.values()]);
  /* préparé d'avance par la carte graphique : pas d'à-coup au premier passage */
  if(!garee)try{await gameState.rendu.compileAsync(rames[0].groupe,gameState.camera,gameState.scene);}catch(e){console.warn(e);}
  return moi===tour;
}
/* appelé à chaque changement de profil graphique (low, medium, high) ou de rame */
export async function choisirCitadis(niveau){
  if(!MIENNE&&!AUTRES.length)return;const moi=++tour,[autres,voulu]=PLAN[niveau];
  /* la 4K occupe environ 1 Go de mémoire graphique : seulement si vous la conduisez, et ni sur un téléphone ni sur un PC de moins de 8 Go */
  const mien=voulu==="ultra"&&(gameState.rame!==MIENNE||gameState.TACTILE||(navigator.deviceMemory||8)<8)?"standard":voulu;
  try{
    if(!MIENNE){await habiller(AUTRES,"eco",moi);return;}   // ligne 2 : la seule Citadis est celle de la ligne 1, croisée à Commerce
    if(!await habiller(MIENNE.fichier?AUTRES:[MIENNE,...AUTRES],autres,moi))return;
    if(!await habiller([MIENNE],mien,moi))return;
    if(niveau!=="low"&&!await habiller(CITADIS_GAREES,"eco",moi,true))return;       // au dépôt, l'Éco suffit ; sur téléphone, le modèle simple y reste
  }catch(e){console.warn("La Citadis garde son modèle précédent.",e);if(moi!==tour)return;}
  const utiles=new Set([MIENNE,...AUTRES,...CITADIS_GAREES].map(r=>r.fichier));
  for(const[f,M]of MODELES)if(!utiles.has(f)){MODELES.delete(f);jeter(M);}
}
