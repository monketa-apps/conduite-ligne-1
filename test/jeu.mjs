/* Contrôle avant publication : node test/jeu.mjs (il faut Node et Playwright : npm i -g playwright)
   un trajet complet, la reprise après une coupure en station et à l'arrière-gare, la vitesse du tram sur un appareil lent */
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {createServer} from "node:http";
import {createRequire} from "node:module";
import {readFileSync,readdirSync} from "node:fs";
const {chromium}=createRequire(import.meta.url)("playwright");
const RACINE=new URL("../",import.meta.url),lire=f=>readFileSync(new URL(f,RACINE));

const h=createHash("sha256");for(const f of readdirSync(new URL("js/",RACINE)).sort())h.update(f).update(lire("js/"+f));
const v=h.digest("hex").slice(0,8),page0=lire("index.html").toString(),modules=readdirSync(new URL("js/",RACINE));
assert.ok([...page0.matchAll(/\?v=(\w+)/g)].every(m=>m[1]===v),"js/ a changé : mettez ?v="+v+" partout dans index.html (sed -i 's/?v=\\w*/?v="+v+"/g' index.html)");
for(const f of modules)assert.ok(page0.includes('"./js/'+f+'":"./js/'+f+"?v="),f+" manque dans l'importmap de index.html");

const serveur=createServer((q,r)=>{const f=new URL(q.url,"http://x").pathname.slice(1)||"index.html";
  try{const c=lire(f);r.setHeader("content-type",f.endsWith(".js")?"text/javascript":"text/html");r.end(c);}catch{r.statusCode=404;r.end();}}).listen(0);
const adresse="http://localhost:"+serveur.address().port+"/";
const nav=await chromium.launch({args:["--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
const erreurs=[];
async function ouvrir(){
  const p=await nav.newPage({viewport:{width:400,height:240}});
  p.on("pageerror",e=>erreurs.push(e.message));p.on("console",m=>{if(m.type()==="error")erreurs.push(m.text());});p.on("requestfailed",q=>{if(q.url().includes("/js/"))erreurs.push(q.url());});
  if(process.env.THREE_LOCAL)await p.route("https://cdnjs.cloudflare.com/**",r=>r.fulfill({path:process.env.THREE_LOCAL+r.request().url().split("/").pop(),contentType:"text/javascript",headers:{"access-control-allow-origin":"*"}}));   // sans réseau
  await p.goto(adresse,{waitUntil:"commit"});await pret(p);return p;
}
async function pret(p){
  await p.waitForFunction(()=>{const c=document.getElementById("chtexte");return c?c.textContent.includes("échoué"):!!window.__jeu;},null,{timeout:60000});
  assert.ok(await p.evaluate(()=>!!window.__jeu&&!document.getElementById("chargement")),"chargement impossible : "+erreurs.join(" ; "));
}
const essais={
  async "trajet complet"(){
    const p=await ouvrir(),r=await p.evaluate(()=>{const{E,pas,partir}=__jeu;document.getElementById("imprevus").click();partir(0,1);E.auto=true;const vus=[];let vmax=0;
      for(let i=0;i<120000&&!E.manoeuvre;i++){pas(.05);vmax=Math.max(vmax,E.v*3.6);if(E.servi&&!vus.includes(E.k))vus.push(E.k);}return{vus:vus.length,total:__jeu.nomsActuels.length,vmax,score:E.score};});
    assert.equal(r.vus,r.total,"toutes les stations sont desservies");assert.ok(r.vmax<=70.5,"70 km/h au plus : "+r.vmax);assert.ok(r.score>0);
  },
  async "reprise en station"(){await reprise(3,E=>E.servi&&E.portes&&E.quai>5);},
  async "reprise à l'arrière-gare"(){await reprise(20,E=>E.manoeuvre&&E.v>2);},
  async "rames sous 25 000 triangles"(){
    const p=await ouvrir(),r=await p.evaluate(async()=>{const m=document.querySelector("script[type=importmap]"),v=JSON.parse(m.textContent).imports["./js/tram.js"];const{TOUTES}=await import(new URL(v,location));
      return TOUTES.map(q=>{let n=0;q.groupe.traverse(o=>{if(o.isMesh&&!o.isBatchedMesh){const g=o.geometry;n+=(g.index||g.attributes.position).count/3;}});return[q.type,n];});});
    assert.ok(r.length>=12);for(const[t,n]of r)assert.ok(n>2000&&n<25000,t+" : "+n+" triangles");
  },
  async "appareil lent"(){
    const p=await ouvrir(),r=await p.evaluate(async()=>{const{E,pas,partir}=__jeu;document.getElementById("prise").click();document.querySelector("#lignes button").click();document.querySelector("#departs button").click();document.getElementById("fgo").click();
      await new Promise(ok=>setTimeout(ok,5000));   // la mise en route (préparation de la cabine) a ses propres à-coups
      const fin=performance.now()+8000;const freiner=()=>{const t=performance.now()+200;while(performance.now()<t);if(performance.now()<fin)requestAnimationFrame(freiner);};
      const t=E.t,a=performance.now();freiner();await new Promise(ok=>setTimeout(ok,8000));return(E.t-t)/((performance.now()-a)/1000);});
    assert.ok(r>.85&&r<1.1,"le temps du jeu suit le temps réel : "+r.toFixed(2));
  }};
async function reprise(k,quand){
  const p=await ouvrir();
  const avant=await p.evaluate(([k,q])=>{const{E,pas,partir}=__jeu;quand=eval(q);partir(k,1);E.auto=true;for(let i=0;i<40000&&!quand(E);i++)pas(.05);
    const e={...E};sessionStorage.setItem("tram-coupure",JSON.stringify({n:1,t:Date.now(),partie:{tr:__jeu.trajet,r:__jeu.rame.type,sens:__jeu.sens,s:E.s,k:E.k,e}}));return e;},[k,String(quand)]);
  await p.reload();await pret(p);
  const apres=await p.evaluate(()=>{for(let i=0;i<60;i++)__jeu.pas(.05);return{...__jeu.E};});
  assert.ok(apres.score<=avant.score,"la station n'est pas comptée deux fois : "+avant.score+" puis "+apres.score);
  for(const c of["k","pax","servi","manoeuvre"])assert.equal(apres[c],avant[c],c);
}
const lancer=noms=>Promise.allSettled(noms.map(async n=>{try{await essais[n]();console.log("ok     "+n);}catch(e){console.log("ÉCHEC  "+n+" : "+e.message);throw e;}}));
const noms=Object.keys(essais),bilan=await lancer(noms.slice(0,-2));
for(const c of nav.contexts())await c.close();   // « appareil lent » mesure une durée : seul, sans autre page qui occupe la carte graphique
for(const n of noms.slice(-2))bilan.push(...await lancer([n]));
await nav.close();serveur.close();
assert.deepEqual(erreurs,[],"erreurs dans la page");
if(bilan.some(b=>b.status==="rejected"))process.exit(1);
