/* regroupement des objets répétés en BatchedMesh */
import {gameState} from "./state.js";
import {THREE} from "./outils.js";
import {KCAB,KDED,dedans_,eclairer,verre} from "./textures.js";
import {gens,decors} from "./city-stations.js";
import {TOUTES} from "./tram.js";
import {cab,rayon} from "./tram-cabine.js";
import {descendus} from "./tram-service.js";

Object.assign(gameState,{lotir,lotirSignaux,delotir});   // appelées aussi par les modules chargés avant celui-ci

/* ---------- regroupement : BatchedMesh de three.js pour tout ce qui partage une matière ---------- */
const LOTS=[],MIROIR=new THREE.Matrix4().makeScale(-1,1,1),TMP=new THREE.Matrix4(),INV=new THREE.Matrix4(),TEINTES=new Map();
/* les matières qui ne diffèrent que par leur couleur n'en font qu'une : la couleur passe par instance (setColorAt) */
function matiere(o,classe){
  const m=o.material;
  if(!(m.isMeshLambertMaterial||m.isMeshPhongMaterial||m.isMeshBasicMaterial)||m.map||m.emissiveMap||m.transparent||m===verre||m.emissiveNode&&m.userData.part===undefined)return{cle:m.uuid,m,teinte:false};
  const k=classe==="cab"&&m.isMeshLambertMaterial?KCAB:classe==="ded"?KDED:null;
  const cle=[m.userData.part,m.type,k===KCAB?"cab":k===KDED?"ded":"",m.side,m.depthWrite,m.depthTest,m.polygonOffset,m.polygonOffsetFactor,m.polygonOffsetUnits,m.fog,m.vertexColors,m.flatShading,m.toneMapped,
    m.specular?m.specular.getHex():"",m.shininess,k?"":m.emissive?m.emissive.getHex()+":"+m.emissiveIntensity:""].join();
  let n=TEINTES.get(cle);
  if(!n){n=m.clone();n.color.set(0xffffff);if(m.userData.part!==undefined){delete n.userData.part;if(!k)gameState.RETOUCHE(n,m.userData.part);}
    if(k===KCAB)n.userData.pbr="cabDashboard";
    if(k){n.emissive.setScalar(k===KCAB?.05:0);if(n.emissive)eclairer(n,k);}
    TEINTES.set(cle,n);}
  return{cle,m:n,teinte:true};
}
function branche(o,racine){let p=o.parent;while(p&&p.parent&&p!==racine&&p.parent!==racine)p=p.parent;return p;}
function preparer(g,miroir){
  const c=g.clone();
  if(!c.index){const n=c.attributes.position.count,I=new(n>65535?Uint32Array:Uint16Array)(n);for(let i=0;i<n;i++)I[i]=i;c.setIndex(new THREE.BufferAttribute(I,1));}
  if(miroir){c.applyMatrix4(MIROIR);const a=c.index.array;for(let i=0;i<a.length;i+=3){const t=a[i+1];a[i+1]=a[i+2];a[i+2]=t;}}
  return c;
}
/* racine : repère du lot ; sources : branches à regrouper ; fixe : rien ne bouge, les originaux sont retirés */
function lotir(racine,sources,{fixe=false,exclus,classe,proche=false,centre,unBloc}={}){
  racine.updateWorldMatrix(true,false);
  const groupes=new Map();
  const voir=o=>{
    if(exclus&&exclus.has(o))return;
    if(o.isMesh&&!o.isInstancedMesh&&!o.isBatchedMesh&&!Array.isArray(o.material)&&o.layers.mask===1){
      const M=matiere(o,classe?classe(o):""),a=o.geometry.attributes;
      const cle=[M.cle,o.renderOrder,Object.keys(a).sort().map(n=>n+a[n].itemSize).join(),M.m.transparent&&!unBloc?branche(o,racine).uuid:""].join("|");
      if(!groupes.has(cle))groupes.set(cle,{M,l:[]});groupes.get(cle).l.push(o);
    }
    for(const c of o.children)voir(c);
  };
  for(const n of sources){n.updateWorldMatrix(true,true);voir(n);}
  for(const{M,l}of groupes.values()){
    if(l.length<2)continue;
    const repere=M.m.transparent&&!unBloc?branche(l[0],racine):racine,inv=new THREE.Matrix4().copy(repere.matrixWorld).invert();
    const geos=new Map(),pieces=l.map(o=>{const mir=o.matrixWorld.determinant()*repere.matrixWorld.determinant()<0,cle=o.geometry.uuid+(mir?"m":"");
      if(!geos.has(cle))geos.set(cle,{g:preparer(o.geometry,mir)});return{o,mir,cle};});
    let ns=0,ni=0;for(const{g}of geos.values()){ns+=g.attributes.position.count;ni+=g.index.count;}
    const b=new THREE.BatchedMesh(l.length,ns,ni,M.m);
    for(const e of geos.values()){e.id=b.addGeometry(e.g);e.g.dispose();}
    /* lot ramassé (une rame, la cabine) : three.js l'élimine d'un bloc, sans trier ni tester chaque pièce */
    b.sortObjects=!!M.m.transparent&&!proche;b.perObjectFrustumCulled=!proche;b.frustumCulled=false;b.renderOrder=l[0].renderOrder;b.matrixAutoUpdate=false;repere.add(b);
    if(!M.m.transparent)pieces.sort((a,b)=>a.cle<b.cle?-1:a.cle>b.cle?1:0);
    const items=pieces.map(({o,mir,cle})=>{
      const id=b.addInstance(geos.get(cle).id),m=new THREE.Matrix4().multiplyMatrices(inv,o.matrixWorld);if(mir)m.multiply(MIROIR);
      b.setMatrixAt(id,m);
      if(M.teinte)b.setColorAt(id,o.material.color);
      const it={id,m,mir,o,p:o.parent,w:o.matrixWorld.clone(),propre:true,v:true,c:M.teinte?o.material.color.clone():null};
      if(fixe){it.propre=o.visible;it.o=null;o.parent.remove(o);}else o.layers.set(31);
      return it;});
    /* pièces rangées par groupe parent : visibilité et position se calculent une fois par groupe, pas par pièce */
    const groupes=new Map();
    for(const it of items){let q=groupes.get(it.p);
      if(!q){q={p:it.p,v:true,rel:new THREE.Matrix4(),l:[]};if(!fixe&&it.p!==repere)q.rel.multiplyMatrices(inv,it.p.matrixWorld);groupes.set(it.p,q);}
      if(!fixe)it.loc=it.o.matrix.clone();q.l.push(it);}
    const parents=[...groupes.values()];
    if(proche&&repere!==cab){b.computeBoundingSphere();b.boundingSphere.radius+=1;b.frustumCulled=true;}
    /* décor fixe en petit lot : écarté d'un bloc par three.js, sa liste n'est plus renvoyée à chaque image */
    if(fixe&&!proche&&!b.sortObjects&&ns<=20000){b.perObjectFrustumCulled=false;b.computeBoundingSphere();b.frustumCulled=true;}
    if(centre){b.boundingSphere=new THREE.Sphere(new THREE.Vector3(),40);b.frustumCulled=true;}
    LOTS.push({b,racine:repere,items,fixe,parents,centre});
  }
}
/* moins que l'arrondi : la pièce n'a pas bougé */
function ecart(a,b){for(let k=0;k<16;k++)if(Math.abs(a.elements[k]-b.elements[k])>=2e-4)return true;return false;}
const CHAMP=new THREE.Frustum(),VUE=new THREE.Matrix4(),BOULE=new THREE.Sphere();
function lotirSignaux(){lotir(gameState.sigTram.groupe,gameState.sigTram.groupe.children.filter(c=>c.type==="Group"));}
function synchroLots(moteur,monde,oeil){
  if(oeil)CHAMP.setFromProjectionMatrix(VUE.multiplyMatrices(oeil.projectionMatrix,oeil.matrixWorldInverse),oeil.coordinateSystem);
  for(const L of LOTS){
    let vu=true;for(let p=L.racine;p;p=p.parent)if(!p.visible){vu=false;break;}
    if(!vu)continue;
    if(L.fixe){ /* rien ne bouge : seule la visibilité des groupes d'origine compte */
      for(const q of L.parents){let v=true,p=q.p;for(;v&&p&&p!==L.racine;p=p.parent)if(!p.visible)v=false;
        if(p!==L.racine)v=false; /* groupe retiré de la scène : ses pièces disparaissent avec lui */
        if(v!==q.v){q.v=v;for(const it of q.l)L.b.setVisibleAt(it.id,v&&it.propre);}}
      continue;
    }
    /* hors champ : three.js ne dessinera pas ce lot, inutile de le mettre à jour pour cette image */
    if(oeil&&L.b.frustumCulled&&!L.centre&&!CHAMP.intersectsSphere(BOULE.copy(L.b.boundingSphere).applyMatrix4(L.b.matrixWorld)))continue;
    if(L.centre){const e=L.centre.matrixWorld.elements;INV.copy(L.racine.matrixWorld).invert();L.b.boundingSphere.center.set(e[12],e[13],e[14]).applyMatrix4(INV);}
    let inverse=false;
    for(const q of L.parents){
      let v=true,bouge=false,p=q.p;for(;v&&p&&p!==L.racine;p=p.parent)if(!p.visible)v=false;
      if(p!==L.racine)v=false;
      if(v&&q.p!==L.racine){
        if(!inverse){INV.copy(L.racine.matrixWorld).invert();inverse=true;}
        TMP.multiplyMatrices(INV,q.p.matrixWorld);if(ecart(TMP,q.rel)){q.rel.copy(TMP);bouge=true;}
      }
      for(const it of q.l){
        const o=it.o,w=v&&it.propre&&o.visible&&o.parent===q.p;
        if(w!==it.v){it.v=w;L.b.setVisibleAt(it.id,w);}
        if(it.c&&!it.c.equals(o.material.color)){it.c.copy(o.material.color);L.b.setColorAt(it.id,it.c);}
        if(!v||(!bouge&&it.loc.equals(o.matrix)))continue; /* un groupe caché sera repositionné à son retour */
        it.loc.copy(o.matrix);TMP.multiplyMatrices(q.rel,o.matrix);if(it.mir)TMP.multiply(MIROIR);
        if(ecart(TMP,it.m)){it.m.copy(TMP);L.b.setMatrixAt(it.id,TMP);}
      }
    }
  }
}
/* rendre : les pièces redeviennent des objets ordinaires (une rame dont on change le modèle) */
function delotir(racine,rendre){
  for(let i=LOTS.length-1;i>=0;i--){let p=LOTS[i].racine;while(p&&p!==racine)p=p.parent;if(p){const{b,items}=LOTS[i];if(rendre){b.removeFromParent();for(const{o}of items)o.layers.set(0);}gameState.chauffe.then(()=>b.dispose());LOTS.splice(i,1);}}
}
{ const interieur=new Set(dedans_.values());
  const ded=o=>interieur.has(o.material)?"ded":"";
  /* un lot par voiture et par soufflet : le tram avance sans qu'aucune position soit renvoyée à la carte graphique */
  for(const r of TOUTES)for(const voiture of r.groupe.children.slice())if(!voiture.isMesh)lotir(voiture,[voiture],{classe:ded,proche:true,unBloc:true}); /* une voiture est un seul bloc, vitrages compris */
  lotir(cab,[cab],{classe:()=>"cab",proche:true});
  lotir(gameState.scene,decors.map(d=>d.g),{fixe:true});
  lotir(gameState.scene,gens.map(d=>d.g));
  lotir(window.__sortants,[window.__sortants]);lotir(descendus,[descendus]);
  /* panneaux de vitesse : un lot dans le groupe des signaux, refait avec lui à chaque changement de trajet */
  if(gameState.sigTram)lotirSignaux();
  /* personnes et panneaux posés un à un dans le décor, à n'importe quelle profondeur */
  {const seuls=[];gameState.scene.traverse(c=>{if(c.type==="Group"&&c.children.length===3&&c.children.every(m=>m.isMesh&&m.layers.mask&1&&/^(Box|Plane)Geometry$/.test(m.geometry.type)))seuls.push(c);});lotir(gameState.scene,seuls);}
  if(window.__noel)lotir(window.__noel,window.__noel.children.slice(),{fixe:true});
  for(const lot of window.__depots||[])lotir(lot,[lot],{fixe:true,proche:true});
  rayon.layers.enableAll();
  gameState.scene.onBeforeRender=synchroLots;window.__lotsPrets=true;
}
