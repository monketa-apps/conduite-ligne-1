/* La ligne 1 a-t-elle changé ? node test/empreinte.mjs <dossier de référence> [eco|standard|ultra]
   Compare le décor, la conduite et les images de ce dossier à ceux du dépôt, hasard et date figés.
   Dossier de référence : git archive <commit> index.html js | tar -x -C <dossier> */
import {createServer} from "node:http";
import {createRequire} from "node:module";
import {createHash} from "node:crypto";
import {readFileSync,writeFileSync,mkdtempSync,existsSync} from "node:fs";
import {tmpdir} from "node:os";
import {join,resolve} from "node:path";
const {chromium}=createRequire(import.meta.url)("playwright");
const ref=process.argv[2],profils=process.argv[3]?[process.argv[3]]:["eco","standard","ultra"],ici=resolve(import.meta.dirname,"..");
if(!ref)throw new Error("dossier de référence manquant");

const TRAJETS=["Babinière|Jamet|1","Babinière|Jamet|2","Beaujoire|François Mitterrand|1","Beaujoire|François Mitterrand|2"];
const LIEUX=[["Babinière|Jamet|1",["Babinière","Haluchère","Gare Nord","Commerce","Gare Maritime","Jamet"]],["Beaujoire|François Mitterrand|1",["Lauriers"]]];

/* dans la page, avant le jeu : même hasard, même date, et plus aucune image dès que le jeu est prêt (on les demande une par une) */
function figer(profil){
  let g=1;window.__graine=()=>{g=1;};Math.random=()=>(g=(g*48271)%2147483647)/2147483647;
  const D=Date,t0=D.UTC(2026,5,15,10);window.Date=class extends D{constructor(...a){a.length?super(...a):super(t0);}static now(){return t0;}};
  try{localStorage.setItem("tram-graph",profil);}catch(e){}
  const raf=window.requestAnimationFrame.bind(window);let jeu,suite=[];
  window.requestAnimationFrame=f=>jeu?suite.push(f):raf(f);
  Object.defineProperty(window,"__jeu",{get:()=>jeu,set(v){jeu=v;}});
  let t=1e9;window.__image=()=>{const l=suite;suite=[];t+=1e4;for(const f of l)f(t);};
}
async function mesurer({TRAJETS,LIEUX}){
  const imp=JSON.parse(document.querySelector("script[type=importmap]").textContent).imports,mod=n=>import(new URL(imp["./js/"+n+".js"],location));
  const{gameState}=await mod("state"),{limiteVoie}=await mod("tram-conduite"),{scene}=gameState,j=window.__jeu,E=j.E;
  const condense=v=>{const u=v.byteLength%4?new Uint8Array(v.buffer,v.byteOffset,v.byteLength):new Uint32Array(v.buffer,v.byteOffset,v.byteLength/4);let a=2166136261,b=5381;for(let i=0;i<u.length;i++){a=Math.imul(a^u[i],16777619);b=(Math.imul(b,33)+u[i])|0;}return(a>>>0).toString(36)+(b>>>0).toString(36);};
  const memo=new Map(),une=(o,f)=>{if(!memo.has(o))memo.set(o,f());return memo.get(o);};
  const image=t=>t&&une(t,()=>{const c=t.image;if(!c||!c.getContext||c.width*c.height>5e5)return c?c.width+"x"+c.height:"";const x=c.getContext("2d");return x?condense(x.getImageData(0,0,c.width,c.height).data):"";});
  const matiere=m=>une(m,()=>[m.type,m.color&&m.color.getHex(),m.opacity,m.transparent,m.side,m.roughness,m.metalness,image(m.map),image(m.normalMap),image(m.roughnessMap)].join());
  const geo=g=>une(g,()=>Object.keys(g.attributes).sort().map(k=>k+condense((g.attributes[k].data||g.attributes[k]).array)).join()+(g.index?condense(g.index.array):""));
  /* les matières détaillées du standard et de l'ultra arrivent après le démarrage */
  const{choisirMatieres}=await mod("textures"),fin=performance.now()+9e4;
  while(!j.matieres||j.matieres!=="low"&&choisirMatieres.vers!==null){if(performance.now()>fin)throw new Error("matières jamais posées");await new Promise(r=>setTimeout(r,200));}
  await new Promise(r=>setTimeout(r,600));await gameState.chauffe;   // la cabine se prépare 0,3 s après le démarrage
  __graine();j.choisirTrajet(TRAJETS[0]);__image();scene.updateMatrixWorld(true);
  const decor=[];scene.traverse(o=>{decor.push([o.type,o.name,o.visible,condense(new Float32Array(o.matrixWorld.elements)),o.geometry?geo(o.geometry):"",o.instanceMatrix?condense(o.instanceMatrix.array):"",o.instanceColor?condense(o.instanceColor.array):"",o.material?[].concat(o.material).map(matiere).join("/"):""].join(" "));});
  const conduite=[];
  for(const cle of TRAJETS){__graine();j.choisirTrajet(cle);E.auto=true;const n=(x,d=3)=>x.toFixed(d);
    conduite.push(cle+" "+gameState.noms.join()+" "+gameState.sStop.map(x=>n(x)).join()+" "+gameState.cote.join());
    for(let s=0;s<gameState.LONG;s++)conduite.push(cle+" "+s+" m : "+limiteVoie(s)+" km/h");
    for(let i=0;i<12000;i++){j.pas(.05);if(i%20===0)conduite.push(cle+" "+i/20+" s : "+[n(E.s),n(E.v),E.score,E.pax,n(gameState.sCroise)].join());}}
  const images={},v=document.getElementById("v");
  for(const[cle,noms]of LIEUX){__graine();j.choisirTrajet(cle);
    for(const nom of noms)for(const vue of[0,1]){__graine();j.partir(gameState.noms.findIndex(x=>x.startsWith(nom)),1);j.vue=vue;for(let i=0;i<3;i++)__image();const u=v.toDataURL();if(u.length<2e4)throw new Error("image vide : "+nom);images[nom+" "+["suivi","conducteur"][vue]]=u;}}
  return{decor,conduite,images};
}
async function relever(nav,dossier,profil){
  const serveur=createServer((q,r)=>{const f=new URL(q.url,"http://x").pathname.slice(1)||"index.html";
    try{const c=readFileSync(join(dossier,f));r.setHeader("content-type",f.endsWith(".js")?"text/javascript":"text/html");r.end(c);}catch{r.statusCode=404;r.end();}}).listen(0);
  const c=await nav.newContext({viewport:{width:640,height:360}}),p=await c.newPage(),erreurs=[];p.on("pageerror",e=>erreurs.push(e.message));
  await p.addInitScript(figer,profil);
  await p.goto("http://localhost:"+serveur.address().port+"/",{waitUntil:"commit"});
  await p.waitForFunction(()=>window.__jeu&&!document.getElementById("chargement"),null,{timeout:120000,polling:300}).catch(()=>{throw new Error(dossier+" ne démarre pas : "+erreurs.join(" ; "));});
  const r=await p.evaluate(mesurer,{TRAJETS,LIEUX});await c.close();serveur.close();return r;
}
/* la référence ne change pas : ses relevés sont gardés à côté d'elle, tant que cet essai ne change pas non plus */
async function reference(profil){
  const f=join(resolve(ref),"empreinte-"+profil+"-"+createHash("sha256").update(readFileSync(import.meta.filename)).digest("hex").slice(0,8)+".json");
  if(existsSync(f))return JSON.parse(readFileSync(f));
  const r=await relever(nav,resolve(ref),profil);writeFileSync(f,JSON.stringify(r));return r;
}
const nav=await chromium.launch({args:["--use-angle=swiftshader","--enable-unsafe-swiftshader"]});let ecarts=0;
for(const profil of profils){
  const[a,b]=await Promise.all([reference(profil),relever(nav,ici,profil)]),dire=t=>{ecarts++;console.log("ÉCART  "+profil+" : "+t);};
  for(const k of["decor","conduite"]){const n=Math.max(a[k].length,b[k].length),l=[];for(let i=0;i<n;i++)if(a[k][i]!==b[k][i])l.push(i);
    if(l.length)dire(k+", "+l.length+" sur "+n+"\n  avant : "+String(a[k][l[0]]).slice(0,300)+"\n  après : "+String(b[k][l[0]]).slice(0,300));}
  const l=Object.keys(a.images).filter(k=>a.images[k]!==b.images[k]);
  if(l.length){const d=mkdtempSync(join(tmpdir(),"empreinte-"));for(const k of l)for(const[q,r]of[["avant",a],["apres",b]])writeFileSync(join(d,k+" "+q+".png"),Buffer.from(r.images[k].split(",")[1],"base64"));dire("images "+l.join(", ")+" → "+d);}
  if(!ecarts)console.log("identique  "+profil+" ("+a.decor.length+" objets, "+a.conduite.length+" relevés, "+Object.keys(a.images).length+" images)");
  if(process.env.IMAGES)for(const k in b.images)writeFileSync(join(process.env.IMAGES,profil+" "+k+".png"),Buffer.from(b.images[k].split(",")[1],"base64"));
}
await nav.close();process.exit(ecarts?1:0);
