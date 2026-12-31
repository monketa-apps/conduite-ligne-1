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
  async "courbes et accidents"(){
    const p=await ouvrir(),r=await p.evaluate(async()=>{const{E,pas,evt}=__jeu,imp=JSON.parse(document.querySelector("script[type=importmap]").textContent).imports;
      const{courbes,vitesseCourbe}=await import(new URL(imp["./js/city-trace.js"],location)),{gameState}=await import(new URL(imp["./js/state.js"],location));
      const seuils=[19,20,24,25,49,50,99,100].map(vitesseCourbe);
      __jeu.choisirTrajet("Beaujoire|François Mitterrand|1");E.auto=false;const zones=courbes(gameState.aller).map(z=>[z.r,z.vmax]),virage=courbes(gameState.aller).find(z=>z.vmax===25);
      /* roule à vitesse constante jusqu'à l'accident, au plus 20 s */
      const rouler=(type,s,kmh)=>{__jeu.partir(0,1);evt.forcer(type,s,{dir:[1,0]});E.s=s-45;E.k=gameState.sStop.findIndex(x=>x>s+60);E.servi=true;
        for(let i=0;i<1200&&!E.deraille&&!E.secours&&!evt.liste().some(e=>e.choc);i++){E.v=kmh/3.6;pas(1/60);}return E.deraille?"déraille":E.secours?"secours":evt.liste().some(e=>e.choc)?"choc":"rien";};
      const o={seuils,zones,lent:rouler("travaux",virage.a,25),vite:rouler("travaux",virage.a,45)};
      for(let i=0;i<600&&!document.getElementById("perte").open;i++)pas(1/30);o.fenetre=document.getElementById("perte").open;document.getElementById("recommencer").click();o.apres=[E.deraille,document.getElementById("perte").open,E.v];
      for(const t of["voiture","panne"])for(const v of[17,23])o[t+v]=rouler(t,4362,v);
      for(const t of["manif","pieton"]){o[t]=rouler(t,4362,20);while(E.v>0)pas(1/60);E.cmd=1;const s=E.s;let d=0;while(E.secours>0){pas(.05);d+=.05;}o[t+"Attente"]=Math.round(d);o[t+"Bouge"]=E.s-s;}
      return o;});
    assert.deepEqual(r.seuils,[10,15,15,25,25,40,40,99]);assert.ok(r.zones.length>5&&r.zones.every(z=>z[0]>30),"rayons plausibles : "+JSON.stringify(r.zones));
    assert.deepEqual([r.lent,r.vite,r.fenetre,r.apres],["rien","déraille",true,[false,false,0]]);
    assert.deepEqual([r.voiture17,r.voiture23,r.panne17,r.panne23],["choc","déraille","choc","déraille"]);
    for(const t of["manif","pieton"])assert.ok(r[t]==="secours"&&r[t+"Attente"]===120&&r[t+"Bouge"]<.2,t+" : "+JSON.stringify(r));
  },
  async "un quai entier à chaque arrêt"(){
    const p=await ouvrir(),r=await p.evaluate(async()=>{const imp=JSON.parse(document.querySelector("script[type=importmap]").textContent).imports,mod=n=>import(new URL(imp["./js/"+n+".js"],location));
      const{GARES,surQuai}=await mod("city-stations"),{enRoute}=await mod("city-voies"),{BR}=await mod("city-trace"),{gameState:g}=await mod("state"),mal=[];
      for(const[nom,q]of Object.entries(GARES))for(const[sens,voies]of[["A",[g.aller,BR.hA,BR.tA]],["R",[g.retour,BR.hR,BR.tR]]]){
        if(nom==="Chantiers Navals")continue;   // ses quais sont dessinés à part
        const{p,cd}=q[sens],[ch,v]=voies.map(c=>[c,c.proche(p.x,p.z,6)]).filter(x=>x[1]).sort((a,b)=>a[1].d-b[1].d)[0];
        for(let d=-22;d<=22;d++){const a=ch.pt(v.s+d,cd*3);if(!surQuai(a)||enRoute(a.x,a.z,0)){mal.push(nom+" "+sens);break;}}}
      return mal;});
    assert.deepEqual(r,[],"arrêts sans quai le long de la rame");
  },
  async "la route du tunnel de Gare Nord va jusqu'au giratoire Carnot"(){
    const p=await ouvrir(),r=await p.evaluate(async()=>{const imp=JSON.parse(document.querySelector("script[type=importmap]").textContent).imports,mod=n=>import(new URL(imp["./js/"+n+".js"],location));
      const{ROUTE:{files}}=await mod("donnees"),{lire,ASPHALTE,profTunnel}=await mod("city-trace"),F=files.map(([c,suites,genre])=>({p:lire(c),suites,genre})),mal=[];
      const tunnel=F.map((f,i)=>i).filter(i=>F[i].p.some((a,k)=>k&&[.2,.5,.8].some(t=>{const b=F[i].p[k-1];return profTunnel(b[0]+(a[0]-b[0])*t,b[1]+(a[1]-b[1])*t)>5;})&&Math.abs(a[0]-F[i].p[k-1][0])>Math.abs(a[1]-F[i].p[k-1][1])));
      const anneau=q=>Math.hypot(q[0]-702.5,q[1]-1280.4)<17;
      if(tunnel.length!==2)mal.push("files du tunnel : "+tunnel);
      for(const i of tunnel){const apres=F[i].suites.map(j=>F[j]),avant=F.filter(f=>f.suites.includes(i)),bouts=apres.map(f=>f.p.at(-1)).concat(avant.map(f=>f.p[0]));
        if(!bouts.some(anneau))mal.push(i+" n'atteint pas le giratoire");if(apres.concat(avant).some(f=>f.genre===2))mal.push(i+" finit en demi-tour");
        for(const f of apres)if(Math.hypot(f.p[0][0]-F[i].p.at(-1)[0],f.p[0][1]-F[i].p.at(-1)[1])>.3)mal.push(i+" coupée");
        for(const q of F[i].p)if(q[0]<795&&!ASPHALTE(...q))mal.push("sans chaussée en "+q);}
      return mal;});
    assert.deepEqual(r,[]);
  },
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
const noms=Object.keys(essais),bilan=await lancer(noms.slice(0,-3));
for(const c of nav.contexts())await c.close();   // « appareil lent » mesure une durée : seul, sans autre page qui occupe la carte graphique
for(const n of noms.slice(-3))bilan.push(...await lancer([n]));
await nav.close();serveur.close();
assert.deepEqual(erreurs,[],"erreurs dans la page");
if(bilan.some(b=>b.status==="rejected"))process.exit(1);
