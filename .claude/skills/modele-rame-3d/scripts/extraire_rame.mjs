/* node extraire_rame.mjs <type> <dossier de sortie> <node_modules contenant three@0.188> : tire une rame du jeu de conduite.
   Écrit <type>.glb (nommé, à l'échelle, sans voyageurs ni décorations) et rame.json (articulations, longueur) prêt pour les contrôles. */
import {createServer} from "node:http";import {readFileSync,writeFileSync} from "node:fs";import {createRequire} from "node:module";
const {chromium}=createRequire(import.meta.url)("playwright"),JEU=new URL("../../../../",import.meta.url);
const [type,DOS,NM]=process.argv.slice(2);
const srv=createServer((q,r)=>{const f=new URL(q.url,"http://x").pathname.slice(1)||"index.html";
  try{const c=readFileSync(f.startsWith("node_modules/")?NM+"/"+f.slice(13):new URL(f,JEU));r.setHeader("content-type",f.endsWith(".js")?"text/javascript":"text/html");r.end(c);}catch{r.statusCode=404;r.end();}}).listen(0);
const nav=await chromium.launch({args:["--use-angle=swiftshader","--enable-unsafe-swiftshader"]}),p=await nav.newPage({viewport:{width:400,height:240}});
p.on("pageerror",e=>console.log("ERREUR",e.message));
await p.goto("http://localhost:"+srv.address().port+"/",{waitUntil:"commit"});await p.waitForFunction(()=>!!window.__jeu,null,{timeout:90000});
const r=await p.evaluate(async type=>{
  const imp=JSON.parse(document.querySelector("script[type=importmap]").textContent).imports,mod=f=>import(new URL(imp["./js/"+f],location));
  const{THREE}=await mod("outils.js"),{FLOTTE}=await mod("tram.js"),{verre}=await mod("textures.js"),A="/node_modules/three/examples/jsm/",{GLTFExporter}=await import(A+"exporters/GLTFExporter.js"),{mergeGeometries}=await import(A+"utils/BufferGeometryUtils.js");
  const NOMS={"2b2f33":"Chassis","eef0ec":"Portes_blanc","f1f2ef":"Toit_blanc","3aa535":"Vert_livree","41464c":"Bas_de_porte","15171a":"Joints_noirs","9aa3a7":"Seuils","e3dab2":"Habillage_creme","1d2b27":"Plafond","4a4d52":"Sol","f2c53a":"Nez_de_marche","23262b":"Sieges_socle","46bf35":"Sieges_coque","1877a6":"Sieges_tissu","9aa1a8":"Sieges_poignee","c3c8cc":"Barres","0c1411":"Plafond_grilles","17191b":"Bogies","3a3d40":"Roues","c4c9c6":"Coffres_toit","7b8280":"Coffres_toit_grilles","1b1d20":"Soufflet","5d636a":"Porte_cabine","dfe2df":"Retro_bras","f4f5f2":"Retro_boitier","2b3d4c":"Retro_miroir","26292c":"Pantographe_bras","7d4a35":"Pantographe_isolateurs","3b3f42":"Pantographe_archet","fff1d0":"Eclairage_plafond","fffbe8":"Phares","ff3b2f":"Feux_arriere"};
  const lin=THREE.LinearSRGBColorSpace,hx=c=>c.material.color?.getHexString(lin),mats=new Map(),inconnus=new Set();
  const DECO=["1f5a36","c0392b","ffd23f"],garde=c=>c.isMesh&&!c.isBatchedMesh&&!c.isInstancedMesh&&!DECO.includes(hx(c));   // ni voyageurs (instanciés) ni décorations de saison
  const matiere=(m,nom)=>{const hex=m.color.getHexString(lin);let cle=nom||(m===verre?"Vitres":m.map?null:NOMS[hex]);if(!cle){inconnus.add(hex);cle="Couleur_"+hex;}
    if(mats.has(cle))return mats.get(cle);const n=new THREE.MeshStandardMaterial({name:cle,side:m.side,map:m.map||null,alphaTest:m.alphaTest,roughness:m.isMeshPhongMaterial?.35:.75,metalness:0});
    n.color.copy(m.color).convertSRGBToLinear();   // le jeu garde ses couleurs en sRGB, glTF les veut linéaires
    if(m===verre){n.transparent=true;n.opacity=m.opacity;n.roughness=.05;}mats.set(cle,n);return n;};
  const geo=(o,M,a=0,b=Infinity)=>{let g=o.geometry.clone();for(const k of Object.keys(g.attributes))if(!["position","normal","uv"].includes(k))g.deleteAttribute(k);if(g.index)g=g.toNonIndexed();
    if(b<Infinity)for(const k of Object.keys(g.attributes)){const t=g.attributes[k];g.setAttribute(k,new THREE.Float32BufferAttribute(t.array.slice(a*t.itemSize,b*t.itemSize),t.itemSize));}
    if(!g.attributes.uv)g.setAttribute("uv",new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count*2),2));g.clearGroups();g.applyMatrix4(M);
    if(M.determinant()<0)for(const t of Object.values(g.attributes))for(let i=0;i<t.count;i+=3)for(let c=0;c<t.itemSize;c++){const j=(i+1)*t.itemSize+c,k=j+t.itemSize,x=t.array[j];t.array[j]=t.array[k];t.array[k]=x;}   // pièce en miroir : on retourne ses faces
    return g;};
  const fusion=(liste,racine,prefixe,noeud)=>{racine.updateMatrixWorld(true);const inv=racine.matrixWorld.clone().invert(),par=new Map();
    for(const[o,nom]of liste){const M=inv.clone().multiply(o.matrixWorld),l=Array.isArray(o.material)?(o.geometry.groups.length?o.geometry.groups:[{materialIndex:0,start:0,count:Infinity}]).map(g=>[o.material[g.materialIndex],g.start,g.start+g.count,Array.isArray(nom)?nom[g.materialIndex]:nom&&nom+"_"+g.materialIndex]):[[o.material,0,Infinity,nom]];
      for(const[m,a,b,nn]of l){if(!m||b-a<=0)continue;const n=matiere(m,nn);(par.get(n)||par.set(n,[]).get(n)).push(geo(o,M,a,b));}}
    for(const[m,l]of par){if(m.map)m.map.name=m.name;const q=new THREE.Mesh(mergeGeometries(l),m);q.name=prefixe+"_"+m.name;noeud.add(q);}};
  const pieces=o=>{const l=[];o.traverse(c=>{if(garde(c))l.push([c]);});return l;},src=FLOTTE.joueur[type],N=src.mods.length,rame=new THREE.Group();rame.name="Rame";
  /* le jeu a pu placer la rame sur la voie : on la remet droite */
  src.groupe.position.set(0,0,0);src.groupe.rotation.set(0,0,0);
  const P=i=>N===3?["Av","Ce","Ar"][i]:i===0?"Av":i===N-1?"Ar":"C"+(i+1),nom=i=>N===3?"Voiture_"+["avant","centrale","arriere"][i]:"Caisson_"+(i+1),art=[];
  src.mods.forEach((g,i)=>{const m=src.MODS[i],n=new THREE.Group();n.name=nom(i);n.position.z=(m.a+m.b)/2;rame.add(n);g.position.set(0,0,0);g.rotation.set(0,0,0);g.updateMatrixWorld(true);
    const caisse=[],roues=[];let porte=0,retro=0,autre=0;
    for(const c of g.children){if(c.isMesh&&!garde(c)||!c.isMesh&&!pieces(c).length)continue;
      if(src.nez.includes(c)){const e=new THREE.Group();e.name=P(i)+"_Nez";n.add(e);fusion([[c,P(i)+"_Nez_peint"]],g,P(i),e);}
      else if(c.isMesh)c.geometry.type==="CylinderGeometry"?roues.push([c]):caisse.push([c,!Array.isArray(c.material)&&c.material.map?"Flanc_"+P(i)+(c.position.x>0?"_droit":"_gauche"):undefined]);
      else{const v=src.vantaux.some(v=>v.v===c),rt=(src.retros||[]).some(r=>r.b===c),e=new THREE.Group();e.name=P(i)+(v?"_Porte_"+(++porte):rt?"_Retro_"+(++retro):"_Groupe_"+(++autre));e.position.copy(c.position);e.quaternion.copy(c.quaternion);n.add(e);fusion(pieces(c),c,e.name,e);}}
    fusion(caisse,g,P(i),n);if(roues.length)fusion(roues,g,P(i)+"_Roues",n);});
  src.soufflets.forEach((s,i)=>{const a=src.MODS[i].b,b=src.MODS[i+1].a,n=new THREE.Group();n.name="Soufflet_"+(i+1);n.position.z=(a+b)/2;rame.add(n);art.push({z:+((a+b)/2).toFixed(3),avant:nom(i),soufflet:n.name,arriere:nom(i+1)});
    s.position.set(0,0,0);s.rotation.set(0,0,0);s.scale.set(1,1,b-a+.12);for(const c of s.children)if(c.userData.art!==undefined)c.scale.z=1/(b-a+.12);const h=new THREE.Group();h.add(s);fusion(pieces(s),h,"S"+(i+1),n);});
  let tri=0;const vus={};rame.updateMatrixWorld(true);rame.traverse(o=>{if(o.isMesh){tri+=o.geometry.attributes.position.count/3;if(vus[o.name])o.name+="_"+(++vus[o.name]);else vus[o.name]=1;}});
  const bb=new THREE.Box3().setFromObject(rame),glb=new Uint8Array(await new GLTFExporter().parseAsync(rame,{binary:true}));let s="";for(let i=0;i<glb.length;i+=32768)s+=String.fromCharCode(...glb.subarray(i,i+32768));
  return{b64:btoa(s),tri,inconnus:[...inconnus],min:bb.min.toArray(),max:bb.max.toArray(),art,mods:src.MODS.map(m=>[+m.a.toFixed(3),+m.b.toFixed(3),!!m.bogie])};},type);
writeFileSync(DOS+"/"+type+".glb",Buffer.from(r.b64,"base64"));delete r.b64;const L=+r.mods.at(-1)[1].toFixed(3);
writeFileSync(DOS+"/rame.json",JSON.stringify({longueur:L,demi_largeur:1.2,cabine:2.1,sol:[[0,L,.35]],articulations:r.art,lacet_max:16,pente_max:1.6,lacet_forme:24,soufflet_y:[.6,3.05],vitres:["Vitres"],dessous:"_Chassis$|_Roues|_Bogies$",souples:"_(Soufflet|Sol|Salon_creme)$"},null,1));
console.log(type,JSON.stringify(r));console.log("À relever sur le modèle puis à corriger dans rame.json : demi_largeur, sol, soufflet_y, lacet_max (node angles_voies.mjs).");await nav.close();srv.close();
