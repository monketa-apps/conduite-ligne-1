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
async function ouvrir(suite="",avant,preparer){
  const p=await nav.newPage({viewport:{width:400,height:240}});
  p.on("pageerror",e=>erreurs.push(e.stack||e.message));p.on("console",m=>{if(m.type()==="error")erreurs.push(m.text());});p.on("requestfailed",q=>{if(q.url().includes("/js/"))erreurs.push(q.url());});
  if(process.env.THREE_LOCAL)await p.route("https://cdnjs.cloudflare.com/**",r=>r.fulfill({path:process.env.THREE_LOCAL+r.request().url().split("/").pop(),contentType:"text/javascript",headers:{"access-control-allow-origin":"*"}}));   // sans réseau
  if(preparer)await preparer(p);
  if(avant)await p.addInitScript(avant);
  await p.goto(adresse+suite,{waitUntil:"commit"});await pret(p);return p;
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
  async "ligne 2 : relief"(){
    const p=await ouvrir("?ligne=2"),r=await p.evaluate(async()=>{
      const imp=JSON.parse(document.querySelector("script[type=importmap]").textContent).imports,m=f=>import(new URL(imp["./js/"+f],location));
      const{altitude,decouper}=await m("relief.js"),{gameState:g}=await m("state.js"),VOIE=g.aller;
      /* un sol recoupé garde sa surface et suit le terrain partout, pas seulement à ses coins */
      const p0=VOIE.pt(5000),aire=(a,b,c)=>Math.abs((b[0]-a[0])*(c[2]-a[2])-(b[2]-a[2])*(c[0]-a[0]))/2,t=[[p0.x-90,0,p0.z-70,0,0],[p0.x+130,0,p0.z+10,1,0],[p0.x-20,0,p0.z+140,0,1]];
      let s=0,n=0,ecart=0;decouper(t,(...q)=>{n++;s+=aire(...q);const moy=f=>q.reduce((u,v)=>u+f(v),0)/3;ecart=Math.max(ecart,Math.abs(altitude(moy(v=>v[0]),moy(v=>v[2]))-moy(v=>altitude(v[0],v[2]))));});
      let pente=0,travers=0,haut=-1e9,bas=1e9;for(let u=20;u<VOIE.L-20;u+=20){const a=VOIE.pt(u-10),b=VOIE.pt(u+10),h=altitude(b.x,b.z)-altitude(a.x,a.z),nx=-(b.z-a.z)/20,nz=(b.x-a.x)/20,c=VOIE.pt(u),y=altitude(c.x,c.z);
        pente=Math.max(pente,Math.abs(h)/20);travers=Math.max(travers,Math.abs(altitude(c.x+nx*3,c.z+nz*3)-altitude(c.x-nx*3,c.z-nz*3))/6);haut=Math.max(haut,y);bas=Math.min(bas,y);}
      return{ds:Math.abs(s-aire(...t)),n,ecart,pente,travers,haut,bas};});
    assert.ok(r.n>5&&r.ds<.01&&r.ecart<1e-3,"sols recoupés : "+JSON.stringify(r));
    assert.ok(r.pente<.075&&r.travers<.05&&r.haut-r.bas>30,"profil de la voie : "+JSON.stringify(r));
  },
  async "ligne 2 : quai de deux rames et croisée"(){
    const p=await ouvrir("?ligne=2"),r=await p.evaluate(async()=>{
      const imp=JSON.parse(document.querySelector("script[type=importmap]").textContent).imports,{gameState:g}=await import(new URL(imp["./js/state.js"],location)),{reserver}=await import(new URL(imp["./js/circulation.js"],location));
      const{E,pas,partir}=__jeu,C=g.circ,[T3F,T3D,T1O,T1E]=C.TRAMS,o={};if(document.getElementById("imprevus").textContent.includes("oui"))document.getElementById("imprevus").click();
      const seul=()=>{for(const t of C.TRAMS){t.actif=false;t.delai=1e9;t.r.groupe.visible=false;}};
      /* premier arrivé, premier servi ; à égalité le plus proche ; deux voies sans conflit ensemble */
      const x=C.CROISEES[0],[A,O,W]=[C.L3N,C.L1O,C.L1E],sg=c=>x.sur.get(c).sg,rame=(id,ch,d,plus)=>({id,ch,s:sg(ch)-d,v:0,long:46,quai:false,prochain:1e9,...plus}),pris=()=>[...x.pris.keys()].join();
      const vider=()=>{x.pris.clear();x.attente.clear();};vider();
      reserver(x,[rame("a",A,1),rame("b",O,.5)],1);o.egalite=pris();vider();
      reserver(x,[rame("a",A,1)],1);reserver(x,[rame("a",A,1),rame("b",O,.2)],2);o.premier=pris();vider();
      reserver(x,[rame("b",O,1),rame("c",W,1)],1);o.ensemble=pris();vider();
      reserver(x,[rame("a",A,1,{quai:true}),rame("b",O,1)],1);o.portes=pris();
      reserver(x,[rame("a",A,1),rame("b",O,1)],2);o.attend=pris();reserver(x,[rame("a",A,1),rame("b",O,-90)],3);reserver(x,[rame("a",A,1),rame("b",O,-90)],3);o.libere=pris();vider();
      /* une rame de la ligne 3 en tête à Hôtel Dieu puis à Commerce : la nôtre s'arrête 2 m derrière et dessert la station une seule fois */
      for(const[nom,sens]of[["Hôtel Dieu",1],["Commerce",1],["Hôtel Dieu",2],["Commerce",2]]){
        partir(0,sens);const k=g.noms.indexOf(nom);partir(k-1,sens);seul();E.auto=true;E.servi=true;E.k=k;E.servi=false;E.s=g.sStop[k]-150;E.v=6;
        const ch=sens===1?C.L3N:C.L3S,m=g.aller.pt(g.sStop[k]+23),s=ch.proche(m.x,m.z,2).s;C.lancer(T3D,ch,s);T3D.quai=true;
        let arrets=[],ouvert=false,ecart=99;for(let i=0;i<4000&&E.k===k;i++){if(T3D.quai&&!arrets.length)T3D.t=Math.min(T3D.t,5);pas(.05);if(E.portes&&!ouvert)arrets.push(Math.round(g.sStop[k]+23-E.s));ouvert=E.portes;if(T3D.actif&&T3D.quai)ecart=Math.min(ecart,T3D.s-46-(ch.proche(g.aller.pt(E.s).x,g.aller.pt(E.s).z,3)?.s??-99));}
        o[nom+sens]=[arrets.join(),E.k===k+1,Math.round(ecart),E.score>0];}
      /* la croisée est prise par la ligne 1 : le pilote attend au signal, sans le franchir ; puis il passe */
      for(const sens of[1,2]){partir(0,sens);const k=g.noms.indexOf(sens===1?"Hôtel Dieu":"Commerce");partir(k,sens);seul();E.auto=true;const c=x.sur.get(g.aller);
        const a=x.sur.get(C.L1O);C.lancer(T1O,C.L1O,a.sg+4);let smax=0,score=E.score;
        for(let i=0;i<2400;i++){T1O.s=a.sg+4;T1O.v=0;pas(.05);smax=Math.max(smax,E.s);}
        const signal=__jeu.signaux.find(q=>q.croisee&&q.croisee.x===x);o["ferme"+sens]=[smax<=signal.s,signal.stop,E.v<.1,E.portes];
        for(let i=0;i<3000&&E.s<c.b+60;i++)pas(.05);o["passe"+sens]=[E.s>c.b+50,E.deraille,E.score>=score];}
      /* signal fermé franchi à la main : la pénalité habituelle */
      {partir(0,1);partir(g.noms.indexOf("Hôtel Dieu"),1);seul();E.auto=false;const a=x.sur.get(C.L1O);C.lancer(T1O,C.L1O,a.sg+4);const q=__jeu.signaux.find(q=>q.croisee&&q.croisee.x===x);E.servi=true;E.k=g.noms.indexOf("Commerce");E.servi=false;E.s=q.s-3;E.v=3;const s0=E.score;for(let i=0;i<60;i++){T1O.s=a.sg+4;T1O.v=0;E.cmd=.3;pas(.05);}o.franchi=E.score-s0<=-200;}
      return o;});
    assert.deepEqual([r.egalite,r.premier,r.ensemble,r.portes,r.attend,r.libere],["b","a","b,c","b","b","a"]);
    for(const n of["Hôtel Dieu1","Commerce1","Hôtel Dieu2","Commerce2"]){assert.equal(r[n][0],"48",n+" : "+r[n]);assert.ok(r[n][1]&&r[n][2]>=1&&r[n][3],n+" : "+r[n]);}
    for(const s of[1,2]){assert.deepEqual(r["ferme"+s],[true,true,true,false],"signal fermé, sens "+s);assert.deepEqual(r["passe"+s],[true,false,true],"signal ouvert, sens "+s);}
    assert.ok(r.franchi,"franchir le signal fermé coûte 200 points");
  },
  async "ligne 2 : les trams du centre ne se touchent pas"(){
    const p=await ouvrir("?ligne=2"),r=await p.evaluate(async()=>{
      const imp=JSON.parse(document.querySelector("script[type=importmap]").textContent).imports,{gameState:g}=await import(new URL(imp["./js/state.js"],location));
      const{E,pas,partir}=__jeu,C=g.circ,vus=new Set(),chocs=[];if(document.getElementById("imprevus").textContent.includes("oui"))document.getElementById("imprevus").click();
      const corps=(ch,s,L)=>{const l=[];for(let k=0;k<=L;k+=3)l.push(ch.pt(s-k));return l;};let franchis=0,fin=0;
      for(const sens of[1,2]){partir(0,sens);partir(sens===1?0:14,sens);C.lancer(C.TRAMS[1],sens===1?C.L3N:C.L3S,60);E.auto=true;const but=sens===1?4300:g.LONG-60;
        for(let i=0;i<36000&&E.s<but&&!E.fini&&!E.deraille;i++){const avant=E.score;pas(.05);if(avant-E.score===200)franchis++;
          if(i%10)continue;const l=[["nous",g.aller,E.s,g.rame.long],["en face",g.retour,g.sCroise,g.croise.long],...C.TRAMS.filter(t=>t.actif).map(t=>(vus.add(t.id),[t.id,t.ch,t.s,t.long]))].map(a=>[a[0],corps(a[1],a[2],a[3])]);
          for(let a=0;a<l.length;a++)for(let b=a+1;b<l.length;b++){if(l[a][1][8].distanceTo(l[b][1][8])>60)continue;if(l[a][1].some(p=>l[b][1].some(q=>p.distanceTo(q)<1.9)))chocs.push(l[a][0]+"/"+l[b][0]+" en "+Math.round(E.s));}}
        if(E.s>=but||E.fini)fin++;}
      return{vus:[...vus].sort().join(),chocs:chocs.slice(0,5),franchis,fin};});
    assert.deepEqual(r,{vus:"l1e,l1o,l3d,l3f",chocs:[],franchis:0,fin:2});
  },
  async "reprise en station"(){await reprise(3,E=>E.servi&&E.portes&&E.quai>1);},
  async "reprise à l'arrière-gare"(){await reprise(20,E=>E.manoeuvre&&E.v>2);},
  async "ligne 2 : collisions en chaîne"(){
    const p=await ouvrir("?ligne=2"),r=await p.evaluate(async()=>{
      const imp=JSON.parse(document.querySelector("script[type=importmap]").textContent).imports,m=f=>import(new URL(imp["./js/"+f],location));
      const{gameState:g}=await m("state.js"),{courbes,versRetour}=await m("city-trace.js"),{placer}=await m("tram.js"),{POTEAUX}=await m("textures.js"),{E,pas,partir}=__jeu;
      if(document.getElementById("imprevus").textContent.includes("oui"))document.getElementById("imprevus").click();
      const z=courbes(g.aller).find(z=>Math.abs(z.a-593)<3),mil=(z.a+z.b)/2,plat=g.scene.children.filter(o=>o.isBatchedMesh).map(o=>o.geometry.attributes.position),avant=plat.map(a=>a.array.slice());
      const change=()=>plat.reduce((n,a,i)=>n+a.array.reduce((s,v,k)=>s+(v!==avant[i][k]),0),0);
      const poser=()=>{placer(g.rame,E.s,g.aller);placer(g.croise,g.sCroise,g.retour);g.accident.poser();};
      /* distance entre les axes des caisses des deux rames */
      const ecart=()=>{const l=r=>r.mods.flatMap((o,i)=>{const L=r.MODS[i].len/2,q=[];for(let k=-L;k<=L;k++)q.push([o.position.x+Math.sin(o.rotation.y)*k,o.position.z+Math.cos(o.rotation.y)*k]);return q;}),B=l(g.croise);return Math.min(...l(g.rame).map(a=>Math.min(...B.map(b=>Math.hypot(a[0]-b[0],a[1]-b[1])))));};
      partir(0,g.sens);E.auto=false;E.s=mil-20;E.k=g.sStop.findIndex(s=>s>mil+60);E.servi=true;
      for(let i=0;i<300&&!E.deraille;i++){E.v=58/3.6;g.placerCroise(versRetour(mil)-10);g.sCroise=versRetour(mil)-10;g.Q.quai=false;g.Q.v=8;pas(1/60);}
      /* une vraie voiture de la circulation, mise sur le passage de la rame */
      const vrai=g.trafic.aPortee,auto=vrai(E.s,0,1e9)[0],q=g.aller.pt(E.s+5),b=g.aller.pt(E.s+6);let prise=false;
      g.trafic.aPortee=()=>{if(prise||!auto)return[];return[{a:auto.a,p:{x:q.x,y:q.y,z:q.z,dx:b.x-q.x,dz:b.z-q.z}}];};const ote=g.trafic.enlever;g.trafic.enlever=a=>{prise=true;return ote(a);};
      let mini=99,n=0;for(;n<600&&!document.getElementById("perte").open;n++){pas(1/60);poser();mini=Math.min(mini,ecart());}
      g.trafic.aPortee=vrai;g.trafic.enlever=ote;
      const c=g.accident.bilan(),o={mini,n,rames:c.rames,poteaux:c.poteaux.length,vehicules:c.vehicules,change:change(),roulis:Math.max(...g.croise.mods.map(m=>Math.abs(m.rotation.z))),texte:document.getElementById("perte-txt").textContent,face:g.croise,total:POTEAUX.length};
      const face=g.croise;document.getElementById("recommencer").click();poser();o.apres=[change(),g.accident.bilan(),Math.max(...face.mods.map(m=>Math.abs(m.rotation.z)))];delete o.face;return o;});
    assert.ok(r.mini>2.4,"les rames ne se traversent pas : "+JSON.stringify(r));assert.ok(r.rames===1&&r.roulis>.1&&r.texte.includes("autre rame"),"la rame d'en face déraille : "+JSON.stringify(r));
    assert.ok(r.poteaux>0&&r.change>0&&r.vehicules===1&&r.n<600&&r.total>500,JSON.stringify(r));assert.deepEqual(r.apres,[0,null,0],"tout est remis en place");
  },
  async "courbes et accidents"(){
    const p=await ouvrir(),r=await p.evaluate(async()=>{const{E,pas,evt}=__jeu,imp=JSON.parse(document.querySelector("script[type=importmap]").textContent).imports;
      const{courbes,vitesseCourbe}=await import(new URL(imp["./js/city-trace.js"],location)),{gameState}=await import(new URL(imp["./js/state.js"],location));
      const seuils=[19,20,24,25,49,50,99,100].map(vitesseCourbe);
      __jeu.choisirTrajet("Beaujoire|François Mitterrand|1");E.auto=false;const zones=courbes(gameState.aller).map(z=>[z.r,z.vmax]),virage=courbes(gameState.aller).find(z=>z.vmax===25);
      /* roule à vitesse constante jusqu'à l'accident, au plus 20 s */
      const rouler=(type,s,kmh)=>{__jeu.partir(0,1);evt.forcer(type,s,{dir:[1,0]});E.s=s-45;E.k=gameState.sStop.findIndex(x=>x>s+60);E.servi=true;
        for(let i=0;i<1200&&!E.deraille&&!E.secours&&!evt.liste().some(e=>e.choc);i++){E.v=(typeof kmh==="function"?kmh(E.s):kmh)/3.6;pas(1/60);}return E.deraille?"déraille":E.secours?"secours":evt.liste().some(e=>e.choc)?"choc":"rien";};
      /* dans la courbe : points perdus jusqu'à 10 km/h de trop, déraillement au milieu seulement, rien si on a freiné avant ou accéléré après */
      const milieu=(virage.a+virage.b)/2,courbe=v=>{const q=rouler("travaux",virage.a,v);return[q,E.score,E.s-milieu];};
      const o={seuils,zones,c25:courbe(25),c35:courbe(35),c36:courbe(36),freine:courbe(s=>s<milieu-3?45:35),sortie:courbe(s=>s<milieu+3?35:45),lent:rouler("travaux",virage.a,25),vite:rouler("travaux",virage.a,45)};
      for(let i=0;i<600&&!document.getElementById("perte").open;i++)pas(1/30);o.fenetre=document.getElementById("perte").open;document.getElementById("recommencer").click();o.apres=[E.deraille,document.getElementById("perte").open,E.v];
      for(const t of["voiture","panne"])for(const v of[17,23])o[t+v]=rouler(t,4362,v);
      for(const t of["manif","pieton"]){o[t]=rouler(t,4362,20);while(E.v>0)pas(1/60);E.cmd=1;const s=E.s;let d=0;while(E.secours>0){pas(.05);d+=.05;}o[t+"Attente"]=Math.round(d);o[t+"Bouge"]=E.s-s;}
      return o;});
    assert.deepEqual(r.seuils,[10,15,15,25,25,40,40,99]);assert.ok(r.zones.length>5&&r.zones.every(z=>z[0]>30),"rayons plausibles : "+JSON.stringify(r.zones));
    assert.ok(r.c25[0]==="rien"&&r.c35[0]==="rien"&&r.c35[1]<r.c25[1],"10 km/h de trop : des points en moins "+JSON.stringify([r.c25,r.c35]));
    assert.ok(r.c36[0]==="déraille"&&r.c36[2]>=0&&r.c36[2]<1,"déraille au milieu : "+r.c36);assert.deepEqual([r.freine[0],r.sortie[0]],["rien","rien"]);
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
  async "rames sous 25 000 triangles"(){   // les rames dessinées par le code ; les rames modelées sont comptées plus bas
    const p=await ouvrir("",null,p=>p.route("**/modeles/**",r=>r.fulfill({body:"rien"}))),r=await p.evaluate(async()=>{const m=document.querySelector("script[type=importmap]"),v=JSON.parse(m.textContent).imports["./js/tram.js"];const{TOUTES}=await import(new URL(v,location));
      return TOUTES.map(q=>{let n=0;q.groupe.traverse(o=>{if(o.isMesh&&!o.isBatchedMesh){const g=o.geometry;n+=(g.index||g.attributes.position).count/3;}});return[q.type,n];});});
    assert.ok(r.length>=12);for(const[t,n]of r)assert.ok(n>2000&&n<25000,t+" : "+n+" triangles");
  },
  async "façades"(){   // un mur mitoyen disparaît, un mur sur rue ou plus haut que son voisin reste ; chaque commerce a son mur
    const p=await ouvrir("?ligne=1"),r=await p.evaluate(async()=>{const imp=JSON.parse(document.querySelector("script[type=importmap]").textContent).imports,mod=n=>import(new URL(imp["./js/"+n+".js"],location));
      const{mitoyen,murCache}=await mod("facades"),{FACADES}=await mod("ligne1-facades"),{MONDE}=await mod("donnees"),{lire}=await mod("city-trace"),X=5e4,a=[[X,0],[X+10,0],[X+10,10],[X,10]],b=[[X+10,0],[X+20,0],[X+20,10],[X+10,10]];
      mitoyen(a,12);mitoyen(b,9);
      return{murs:[murCache(b,3,9),murCache(a,1,12),murCache(a,0,12)],perdus:Object.entries(FACADES.commerces).filter(([n,l])=>!FACADES.infos[n]||l.some(c=>c[0]>=lire(MONDE.bat[n][2]).length)).length};});
    assert.deepEqual(r,{murs:[true,false,false],perdus:0});
    const{FACADES:F}=await import("../js/ligne2-facades.js"),{MONDE:M}=await import("../js/ligne2-donnees.js");   // ligne 2 : le CHU est bien le CHU, chaque commerce a son mur
    assert.equal(F.infos[4131][0],"s");assert(Object.entries(F.commerces).every(([n,l])=>F.infos[n]&&l.every(c=>c[0]<M.bat[n][2].length/2)));
  },
  async "végétation : distances par profil"(){   // l'Ultra porte plus loin ; loin de tout, plus rien n'est dessiné
    const p=await ouvrir(),r=await p.evaluate(async()=>{const imp=JSON.parse(document.querySelector("script[type=importmap]").textContent).imports,mod=n=>import(new URL(imp["./js/"+n+".js"],location));
      const V=await mod("vegetation"),{gameState}=await mod("state"),{couronnes}=await mod("city-arbres"),avant=gameState.camera,c=gameState.camera=avant.clone();
      const compter=(x,z,profil)=>{c.position.set(x,3,z);c.updateMatrixWorld();V.choisirVegetation(profil);V.majVegetation(1);return Object.values(V.comptesVegetation().formes).reduce((a,b)=>a+b,0);};
      const[x,,z]=couronnes[0],l=[compter(x,z,"eco"),compter(x,z,"ultra"),compter(1e5,1e5,"ultra")];gameState.camera=avant;V.choisirVegetation("eco");return l;});
    assert.ok(r[0]>0&&r[1]>r[0]&&r[2]===0,JSON.stringify(r));
  },
  async "rames TFS modelées"(){   // chaque profil a son fichier ; toutes les TFS le reçoivent, et le précédent est libéré ; au dépôt, une seule TFS, fondue par matière
    const p=await ouvrir();await p.waitForFunction(()=>__jeu.FLOTTE.joueur.tfs.modele,null,{timeout:60000});   // le jeu a fini son propre choix
    for(const[profil,max]of[["low",31000],["medium",65000],["low",31000]]){
      await p.evaluate(async profil=>{const imp=JSON.parse(document.querySelector("script[type=importmap]").textContent).imports,mod=n=>import(new URL(imp["./js/"+n+".js"],location));
        await(await mod("tram-tfs")).choisirTFS(profil);},profil);
      const r=await p.evaluate(async()=>{const imp=JSON.parse(document.querySelector("script[type=importmap]").textContent).imports,{TOUTES,TFS_GAREES}=await import(new URL(imp["./js/tram.js"],location));
        return[...TOUTES.filter(q=>q.type==="tfs"),...TFS_GAREES].map(q=>{let n=0;for(const v of[...q.mods,...q.soufflets,...q.nouvelles.filter(o=>o.userData.fondu)])v.traverse(o=>{if(o.isMesh&&!o.isBatchedMesh)n+=(o.geometry.index||o.geometry.attributes.position).count/3;});
          return{n,modele:!!q.modele,portes:q.vantaux.length,marches:q.marches.length,nez:q.nez.map(z=>z.userData.dest||"Dépôt")};});});
      assert.ok(r.length>4);for(const q of r)assert.ok(q.modele&&q.portes===28&&q.marches===16&&q.nez.length===2&&q.n>20000&&q.n<max,profil+" : "+JSON.stringify(q));
    }
  },
  async "cabine de la TFS modelée"(){   // chaque touche du pupitre agit, la manette se prend, et la cabine suit la rame choisie
    const p=await ouvrir();await p.waitForFunction(()=>__jeu.FLOTTE.joueur.tfs.poste,null,{timeout:60000});
    const r=await p.evaluate(async()=>{const imp=JSON.parse(document.querySelector("script[type=importmap]").textContent).imports,mod=n=>import(new URL(imp["./js/"+n+".js"],location));
      const{gameState}=await mod("state"),C=await mod("tram-cabine"),{E}=__jeu,o={},$=i=>document.getElementById(i);let gong=0;gameState.evt.gong=()=>{gong++;};
      const voir=()=>{gameState.vue=0;$("cam").click();gameState.cadrer();},vue=()=>[C.cab.visible,gameState.rame.mods[0].visible,!!C.posteModele()];
      __jeu.choisirRame("tfs");__jeu.partir(3,1);voir();o.tfs=vue();
      const etat=()=>[E.auto,E.urg,E.portes,$("tps").textContent,gameState.vue,$("panneau").open,JSON.stringify(gameState.libre),gong].join(),l=[];C.posteModele().groupe.traverse(z=>{if(z.userData.eclat)l.push(z);});
      o.muettes=l.filter(z=>{E.auto=false;E.urg=false;E.portes=false;E.v=0;const a=etat();z.userData.action();const b=etat();if($("panneau").open)$("fermer").click();voir();return a===b;}).length;o.touches=l.length;
      E.auto=false;E.urg=false;const place=c=>{E.cmd=c;gameState.majCabine(.05,0);return gameState.rame.manette.position.z;};o.manette=[place(1)<place(0),place(0)<place(-1)];
      const w=C.posteModele().prise.getWorldPosition(gameState.camera.position.clone());gameState.camera.lookAt(w);gameState.camera.clearViewOffset();gameState.camera.updateProjectionMatrix();gameState.camera.updateMatrixWorld();o.prise=C.saisir(innerWidth/2,innerHeight/2);
      __jeu.choisirRame("caf");voir();o.caf=vue();__jeu.choisirRame("tfs");voir();o.retour=vue();return o;});
    assert.deepEqual(r,{tfs:[false,true,true],muettes:2,touches:18,manette:[true,true],prise:true,caf:[true,false,false],retour:[false,true,true]});   // les deux rangées du clavier ne changent que l'afficheur
  },
  async "rames Citadis modelées"(){   // toutes les Citadis reçoivent le modèle de leur profil ; en Éco, celles du dépôt gardent le dessin simple
    const p=await ouvrir();await p.waitForFunction(()=>__jeu.FLOTTE.joueur.tfs.fichier||__jeu.FLOTTE.joueur.tfs.modele,null,{timeout:60000});
    for(const[profil,fichier,max]of[["low","eco",34000],["medium","standard",86000],["low","eco",34000]]){
      const r=await p.evaluate(async profil=>{const imp=JSON.parse(document.querySelector("script[type=importmap]").textContent).imports,mod=n=>import(new URL(imp["./js/"+n+".js"],location));
        await(await mod("tram-citadis")).choisirCitadis(profil);const{TOUTES}=await mod("tram");
        return TOUTES.filter(q=>q.type==="citadis").map(q=>{let n=0;for(const v of[...q.mods,...q.soufflets])v.traverse(o=>{if(o.isMesh&&!o.isBatchedMesh)n+=(o.geometry.index||o.geometry.attributes.position).count/3;});return{n,f:q.fichier,portes:q.vantaux.length,marches:q.marches.length,places:q.vantaux.every(o=>Math.abs(o.f)===1&&isFinite(o.v.position.z)&&o.g>.5)};});},profil);
      assert.ok(r.length>1);for(const q of r)assert.ok(q.places&&q.f===fichier&&q.portes===32&&q.marches===16&&q.n>20000&&q.n<max,profil+" : "+JSON.stringify(q));
    }
  },
  async "cabine de la Citadis modelée"(){
    const p=await ouvrir();await p.waitForFunction(()=>__jeu.FLOTTE.joueur.citadis.poste,null,{timeout:60000});
    const r=await p.evaluate(async()=>{const imp=JSON.parse(document.querySelector("script[type=importmap]").textContent).imports,mod=n=>import(new URL(imp["./js/"+n+".js"],location));
      const{gameState}=await mod("state"),C=await mod("tram-cabine"),{E}=__jeu,o={},$=i=>document.getElementById(i);let gong=0;gameState.evt.gong=()=>{gong++;};
      const voir=()=>{gameState.vue=0;$("cam").click();gameState.cadrer();};__jeu.choisirRame("citadis");__jeu.partir(3,1);voir();o.vue=[C.cab.visible,gameState.rame.mods[0].visible,!!C.posteModele()];
      const etat=()=>[E.auto,E.urg,E.portes,$("tps").textContent,gameState.vue,$("panneau").open,JSON.stringify(gameState.libre),gong].join(),l=[];C.posteModele().groupe.traverse(z=>{if(z.userData.eclat)l.push(z);});
      o.muettes=l.filter(z=>{E.auto=false;E.urg=false;E.portes=false;E.v=0;const a=etat();z.userData.action();const b=etat();if($("panneau").open)$("fermer").click();voir();return a===b;}).length;o.touches=l.length;
      E.auto=false;E.urg=false;const place=c=>{E.cmd=c;gameState.majCabine(.05,0);return gameState.rame.manette.rotation.x;};o.manette=[place(1)<place(0),place(0)<place(-1)];
      const w=C.posteModele().prise.getWorldPosition(gameState.camera.position.clone());gameState.camera.lookAt(w);gameState.camera.clearViewOffset();gameState.camera.updateProjectionMatrix();gameState.camera.updateMatrixWorld();o.prise=C.saisir(innerWidth/2,innerHeight/2);
      __jeu.choisirRame("tfs");voir();o.tfs=gameState.rame.type;__jeu.choisirRame("citadis");voir();o.retour=!!C.posteModele();return o;});
    assert.deepEqual(r,{vue:[false,true,true],muettes:0,touches:11,manette:[true,true],prise:true,tfs:"tfs",retour:true});
  },
  async "rames : graphismes changés pendant un chargement"(){   // Standard puis Éco avant que la rame Standard n'arrive : tout reste en Éco
    let lacher;const attente=new Promise(r=>lacher=r);
    const p=await ouvrir("",()=>localStorage.setItem("tram-graph","eco"),p=>p.route("**/citadis-standard.glb",async r=>{await attente;await r.fulfill({body:"rien"});}));
    const J=f=>p.waitForFunction(f,null,{timeout:60000});await J(()=>__jeu.FLOTTE.joueur.citadis.fichier==="eco"&&__jeu.FLOTTE.joueur.tfs.modele);
    const demande=p.waitForRequest("**/citadis-standard.glb",{timeout:60000}),tfs=[];p.on("request",q=>{if(/tfs-standard/.test(q.url()))tfs.push(q.url());});
    await p.evaluate(()=>document.getElementById("graph").click());await demande;
    await p.evaluate(()=>{const b=document.getElementById("graph");while(!b.textContent.includes("Éco (batterie)"))b.click();});
    const fini=p.waitForResponse("**/citadis-standard.glb");lacher();await fini;await p.waitForTimeout(4000);
    assert.equal(await p.evaluate(()=>__jeu.FLOTTE.joueur.citadis.fichier),"eco");assert.deepEqual(tfs,[],"l'ancien choix ne continue pas");
  },
  async "choix de la ligne"(){
    const bloque=()=>{Storage.prototype.getItem=Storage.prototype.setItem=Storage.prototype.removeItem=()=>{throw new Error("stockage bloqué");};};
    for(const[q,a]of[["?ligne=7"],["?ligne=3"],["?ligne=abc",bloque],["",()=>localStorage.setItem("tram-ligne","3")]]){const p=await ouvrir(q,a);
      assert.equal(await p.evaluate(()=>__jeu.trajet),"Babinière|Jamet|1",q);
      assert.deepEqual(await p.$$eval("#lignes button",l=>l.map(b=>b.disabled)),[false,false,true]);await p.close();}
  },
  async "réglages enregistrés"(){
    for(const[tr,r,attendu]of[["Orvault|Pont-Rousseau|1","zzz",["Babinière|Jamet|1","citadis"]],["n'importe quoi","citadis",["Babinière|Jamet|1","citadis"]],["Beaujoire|François Mitterrand|2","tfs",["Beaujoire|François Mitterrand|2","tfs"]]]){
      const p=await ouvrir("","localStorage.setItem('tram-trajet',"+JSON.stringify(tr)+");localStorage.setItem('tram-rame','"+r+"')");
      assert.deepEqual(await p.evaluate(()=>[__jeu.trajet,__jeu.rame.type]),attendu,tr);assert.ok(await p.evaluate(()=>__jeu.sStopActuel===__jeu.TABLES[__jeu.sens].sStop),"trajet installé : "+tr);await p.close();}
  },
  async "données de la ligne 2"(){
    const{LIGNE,MONDE}=await import("../js/ligne2-donnees.js"),{LIEUX}=await import("../js/ligne2-lieux.js");
    const long=c=>{let l=0,pas=0;for(let i=2;i<c.length;i+=2){const d=Math.hypot(c[i],c[i+1])/100;l+=d;pas=Math.max(pas,d);}return[l,pas];};
    assert.equal(LIGNE.stops.length,25);assert.deepEqual(Object.values(MONDE.res.h).map(h=>h.length),[25,25]);
    for(const[voie,st,vit]of[[MONDE.main,MONDE.st,MONDE.vit[0]],[MONDE.ret,MONDE.st2,MONDE.vit[1]]]){
      const[L]=long(voie);assert.ok(L>11700&&L<12000,"longueur : "+L);assert.equal(st.length,25);
      st.forEach(([s,cote,,,a,b],i)=>{assert.ok(b-a>40&&b-a<95,"longueur du quai "+i+" : "+(b-a));assert.ok(!i||s>st[i-1][0]+200,"ordre des quais");assert.ok(s+23<L&&Math.abs(cote)===1);});
      assert.ok(vit[0][0]===0&&vit.every(([s,v],i)=>v>=10&&v<=50&&(!i||s>vit[i-1][0])),"limites : "+JSON.stringify(vit));}
    assert.deepEqual([12,18,19].map(k=>[MONDE.st[k][1],MONDE.st2[24-k][1]]),[[-1,-1],[-1,-1],[-1,-1]],"quais centraux : portes à gauche");
    assert.equal(LIEUX.partages.length,2);
    /* le jeu range chaque morceau de chaussée dans une case de 200 m : plus grand, il deviendrait introuvable (ni rails encastrés, ni feux) */
    const{ROUTE}=await import("../js/ligne2-donnees.js"),points=c=>{const o=[];let x=0,z=0;for(let i=0;i<c.length;i+=2)o.push([x+=c[i]/100,z+=c[i+1]/100]);return o;};
    for(const[bord]of ROUTE.sol){const p=points(bord.map(v=>v*10));for(const k of[0,1]){const l=p.map(q=>q[k]);assert.ok(Math.max(...l)-Math.min(...l)<=200.5,"morceau de chaussée trop grand : "+(Math.max(...l)-Math.min(...l)));}}
    assert.ok(ROUTE.files.every(f=>f[1].length),"une voiture arrivée au bout d'une rue sans suite continuerait tout droit");
    /* deux rames se croisent sans se toucher */
    const aller=points(MONDE.main),retour=points(MONDE.ret);let s=0;
    aller.forEach((p,i)=>{if(i)s+=Math.hypot(p[0]-aller[i-1][0],p[1]-aller[i-1][1]);if(s<110||s>11760)return;
      const d=Math.min(...retour.slice(1).map((b,j)=>{const a=retour[j],dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dz)/(dx*dx+dz*dz)));return Math.hypot(p[0]-a[0]-dx*t,p[1]-a[1]-dz*t);}));assert.ok(d>3,"voies trop proches à "+Math.round(s)+" m : "+d);});
  },
  async "trajet de la ligne 2"(){
    const p=await ouvrir("?ligne=2","localStorage.setItem('tram-rame','caf')"),r=await p.evaluate(async()=>{const imp=JSON.parse(document.querySelector("script[type=importmap]").textContent).imports;
      const{TOUTES}=await import(new URL(imp["./js/tram.js"],location)),{LIGNES}=await import(new URL(imp["./js/lignes.js"],location)),noms={};
      const{MONDE,LIGNE}=await import(new URL(imp["./js/donnees.js"],location));noms.manif=LIGNES[1].manif.every(n=>LIGNE.stops.some(s=>s.n===n));
      const{E,pas,partir}=__jeu,o={rame:__jeu.rame.type,types:[...new Set(TOUTES.filter(t=>t.role!=="autre").map(t=>t.type))].sort(),noms,sens:[]};document.getElementById("imprevus").click();partir(0,1);E.auto=true;
      for(const sens of[1,2]){const vus=[];let trop=0,ecart=0;for(let i=0;i<70000&&(sens===1?__jeu.sens===1:!E.fini);i++){pas(.05);
          const l=MONDE.vit[sens-1];let v=50;for(const[s,k]of l)if(s<=E.s)v=k;if(__jeu.sens===sens)trop=Math.max(trop,E.v*3.6-v);
          if(E.servi&&!E.manoeuvre&&!vus.includes(E.k)){vus.push(E.k);ecart=Math.max(ecart,Math.abs(E.s-__jeu.marque(E.k)));}}
        o.sens.push([vus.length,Math.round(trop)<3||trop,ecart<2]);}
      return o;});
    assert.deepEqual(r,{rame:"caf",types:["caf","incentro","tfs"],noms:{manif:true},sens:[[25,true,true],[25,true,true]]});
  },
  async "ligne d'essai"(){
    const demandes=[],p=await ouvrir("?ligne=9","localStorage.setItem('tram-rame','citadis');localStorage.setItem('tram-rame-9','citadis');const f=CanvasRenderingContext2D.prototype.fillText;window.ecrits=[];CanvasRenderingContext2D.prototype.fillText=function(t,...a){ecrits.push(String(t));return f.call(this,t,...a);}",ligneEssai(demandes));
    const n9=await p.evaluate(()=>[document.title,document.getElementById("pastille").textContent,ecrits.filter(t=>/^1( |$)/.test(t)).length,ecrits.some(t=>/^9 .*Sud/.test(t))]);
    assert.deepEqual(n9,["Conduite de la ligne 9","9",0,true],"numéro de ligne : page, bandeau, girouettes");
    assert.ok(!demandes.some(u=>/ligne1-/.test(u)),"rien de la ligne 1 n'est chargé");
    const r=await p.evaluate(async()=>{const imp=JSON.parse(document.querySelector("script[type=importmap]").textContent).imports,mod=n=>import(new URL(imp["./js/"+n+".js"],location));
      const{gameState}=await mod("state"),{courbes,dansPartage,PARTAGES}=await mod("city-trace"),{TOUTES,panneNouvelle}=await mod("tram"),{E,pas,partir,evt,rameSuivante,trafic}=__jeu;
      const o={trajet:__jeu.trajet,rame:__jeu.rame.type,cle:localStorage.getItem("tram-rame"),noms:gameState.noms,menu:document.getElementById("fliste").textContent,types:[...new Set(TOUTES.map(t=>t.type))],vues:[],sens:[],partages:PARTAGES.length};
      for(let i=0;i<30;i++){rameSuivante();panneNouvelle();o.vues.push(gameState.croise.type,gameState.panne.type);}
      document.getElementById("imprevus").click();partir(0,1);E.auto=true;
      for(const sens of[1,2]){const vus=[],zones=courbes(gameState.aller);let vmax=0,virage=0,i=0;
        for(;i<60000&&(sens===1?__jeu.sens===1:!E.manoeuvre);i++){pas(.05);if(__jeu.sens!==sens)break;vmax=Math.max(vmax,E.v*3.6);if(E.servi&&!vus.includes(E.k))vus.push(E.k);
          if(zones.some(z=>z.r>50&&z.r<70&&E.s>z.a&&E.s<z.b))virage=Math.max(virage,E.v*3.6);}
        o.sens.push({vus,vmax,virage,zones:zones.map(z=>[Math.round(z.r),z.vmax]),fin:__jeu.sens});}
      return o;});
    assert.deepEqual([r.trajet,r.rame,r.cle,r.partages],["Nord|Sud|1","incentro","citadis",1]);
    assert.ok(!/citadis/i.test(r.menu+r.types+r.vues),"aucun Citadis : "+r.menu+r.types+r.vues);
    assert.deepEqual(r.sens.map(s=>s.vus),[[0,1,2,3],[0,1,2,3]],JSON.stringify(r.sens));
    for(const s of r.sens)assert.ok(s.vmax<=50.5&&s.vmax>40&&s.virage<=40.5&&s.virage>10,"vitesses : "+JSON.stringify(s));
    /* une voiture emprunte les rails du tronçon partagé */
    assert.ok(await p.evaluate(async()=>{const imp=JSON.parse(document.querySelector("script[type=importmap]").textContent).imports,{dansPartage}=await import(new URL(imp["./js/city-trace.js"],location)),{gameState}=await import(new URL(imp["./js/state.js"],location));
      __jeu.partir(2,2);__jeu.E.auto=false;   // rame déjà sortie du tronçon : la voie est libre
     
      __jeu.camera.position.set(560,12,0);
      for(let i=0;i<6000;i++){__jeu.pas(.05);if(__jeu.trafic.voitures().some(q=>dansPartage(q[0],q[2])&&gameState.retour.proche(q[0],q[2],1.5)))return true;}return false;}),"une voiture passe sur la voie partagée");
    await p.evaluate(async()=>{const imp=JSON.parse(document.querySelector("script[type=importmap]").textContent).imports,{gameState}=await import(new URL(imp["./js/state.js"],location));
      for(const v of[1,2,3,4,0]){__jeu.vue=v;for(let i=0;i<5;i++){__jeu.pas(.05);gameState.cadrer();}}});   // toutes les vues, cabine comprise
    /* une voiture regardée au bout d'une rue sans suite ne fait pas planter le jeu */
    await p.evaluate(()=>{const c=__jeu.camera;for(let i=0;i<8000;i++){if(!(i%400))c.position.set(1050,12,0);__jeu.pas(.05);}});
    /* de la ligne d'essai à la ligne 1, par le menu */
    const n=await p.$$eval("#lignes button",l=>{document.getElementById("prise").click();return l.map(b=>b.textContent);});assert.equal(n.length,4);
    await Promise.all([p.waitForURL(/ligne=1/),p.evaluate(()=>document.querySelectorAll("#lignes button")[1].click())]);await pret(p);
    assert.equal(await p.evaluate(()=>__jeu.trajet),"Babinière|Jamet|1");
    assert.ok(await p.evaluate(()=>document.getElementById("departs").offsetParent!==null),"le menu rouvre au choix du départ");await p.close();
    await reprise(2,E=>E.servi&&E.portes&&E.quai>1,"?ligne=9",ligneEssai());
  },
  async "carte graphique perdue"(){   // la ligne choisie entre-temps dans un autre onglet ne prend pas la place de la partie en cours
    const p=await ouvrir("?ligne=1",null,ligneEssai());
    await p.evaluate(()=>{const $=i=>document.getElementById(i);$("prise").click();document.querySelectorAll("#lignes button")[1].click();document.querySelector("#departs button").click();$("fgo").click();__jeu.partir(5,1);history.replaceState(null,"","/");localStorage.setItem("tram-ligne","9");});
    await Promise.all([p.waitForNavigation({waitUntil:"commit",timeout:20000}),p.evaluate(()=>{__jeu.rendu.onDeviceLost({api:"WebGL",message:"essai",reason:null});})]);await pret(p);
    assert.deepEqual(await p.evaluate(()=>[__jeu.trajet,__jeu.E.k,document.getElementById("flotte").open]),["Babinière|Jamet|1",5,false]);
    erreurs.splice(erreurs.findIndex(e=>e.includes("Message: essai")),1);   // celle-ci est voulue
  },
  async "fichier manquant"(){   // l'écran de chargement dit l'échec au lieu de rester figé
    for(const f of["state.js","lignes.js","ligne1-lieux.js"]){const p=await nav.newPage();await p.route("**/js/"+f+"*",r=>r.abort());await p.goto(adresse,{waitUntil:"commit"});
      await p.waitForFunction(()=>document.getElementById("chtexte")?.textContent.includes("échoué"),null,{timeout:15000}).catch(()=>assert.fail("écran figé sans "+f));await p.close();}
  },
  async "appareil lent"(){
    const p=await ouvrir(),r=await p.evaluate(async()=>{const{E,pas,partir}=__jeu;document.getElementById("prise").click();document.querySelector("#lignes button").click();document.querySelector("#departs button").click();document.getElementById("fgo").click();
      await new Promise(ok=>setTimeout(ok,5000));   // la mise en route (préparation de la cabine) a ses propres à-coups
      const fin=performance.now()+8000;const freiner=()=>{const t=performance.now()+200;while(performance.now()<t);if(performance.now()<fin)requestAnimationFrame(freiner);};
      const t=E.t,a=performance.now();freiner();await new Promise(ok=>setTimeout(ok,8000));return(E.t-t)/((performance.now()-a)/1000);});
    assert.ok(r>.85&&r<1.1,"le temps du jeu suit le temps réel : "+r.toFixed(2));
  }};
/* le jeu avec la ligne inventée de ligne-essai.js, numéro 9 ; « demandes » reçoit les adresses servies */
const ESSAI='{n:9,couleur:"#e30613",nom:"Essai",ouverte:true,nords:["Nord"],ouests:["Sud"],parc:["incentro","tfs"],vitesses:[],vmax:50},';
const ligneEssai=(demandes=[])=>async p=>{
  p.on("request",q=>demandes.push(q.url()));
  const js=body=>({body,contentType:"text/javascript"});
  await p.route("**/js/lignes.js*",r=>r.fulfill(js(lire("js/lignes.js").toString().replace("export const LIGNES=[","$&"+ESSAI))));
  await p.route("**/js/ligne9-*.js*",r=>r.fulfill(js(lire("test/ligne-essai.js").toString())));
};
async function reprise(k,quand,suite="",preparer){
  const p=await ouvrir(suite,null,preparer);
  const avant=await p.evaluate(([k,q])=>{const{E,pas,partir}=__jeu;quand=eval(q);partir(k,1);E.auto=true;for(let i=0;i<40000&&!quand(E);i++)pas(.05);
    const e={...E};sessionStorage.setItem("tram-coupure",JSON.stringify({n:1,t:Date.now(),partie:{n:+(new URLSearchParams(location.search).get("ligne")||1),tr:__jeu.trajet,r:__jeu.rame.type,sens:__jeu.sens,s:E.s,k:E.k,e}}));return e;},[k,String(quand)]);
  await p.reload();await pret(p);
  const apres=await p.evaluate(()=>{for(let i=0;i<60;i++)__jeu.pas(.05);return{...__jeu.E};});
  assert.ok(apres.score<=avant.score,"la station n'est pas comptée deux fois : "+avant.score+" puis "+apres.score);
  for(const c of["k","pax","servi","manoeuvre"])assert.equal(apres[c],avant[c],c);
}
const lancer=noms=>Promise.allSettled(noms.map(async n=>{const t=Date.now();try{await essais[n]();console.log("ok     "+n+" ("+Math.round((Date.now()-t)/1000)+" s)");}catch(e){console.log("ÉCHEC  "+n+" : "+e.message);throw e;}}));
const noms=Object.keys(essais).filter(n=>n.includes(process.argv[2]||"")),bilan=[];
/* en lots, pour ne pas surcharger la machine ; « appareil lent » passe seul : il mesure une durée */
for(const lot of[noms.filter(n=>/trajet|reprise|courbes/.test(n)),noms.filter(n=>/choix|fichier|quai entier|tunnel/.test(n)),noms.filter(n=>/rames|cabine/.test(n)),noms.filter(n=>!/trajet|reprise|courbes|choix|rames|fichier|quai entier|tunnel|cabine|lent/.test(n)),noms.filter(n=>/lent/.test(n))]){
  bilan.push(...await lancer(lot));for(const c of nav.contexts())await c.close();}
await nav.close();serveur.close();
assert.deepEqual(erreurs,[],"erreurs dans la page");
if(bilan.some(b=>b.status==="rejected"))process.exit(1);
