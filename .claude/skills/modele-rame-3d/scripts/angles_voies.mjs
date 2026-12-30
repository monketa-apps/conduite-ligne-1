/* node angles_voies.mjs [type...] : fait rouler les rames du jeu sur toutes les voies ; donne, par articulation, le plus grand lacet, la plus grande pente et l'étirement. */
import {createServer} from "node:http";import {readFileSync,writeFileSync} from "node:fs";import {createRequire} from "node:module";
const {chromium}=createRequire(import.meta.url)("playwright"),JEU=new URL("../../../../",import.meta.url);
const srv=createServer((q,r)=>{const f=new URL(q.url,"http://x").pathname.slice(1)||"index.html";try{const c=readFileSync(new URL(f,JEU));r.setHeader("content-type",f.endsWith(".js")?"text/javascript":"text/html");r.end(c);}catch{r.statusCode=404;r.end();}}).listen(0);
const nav=await chromium.launch({args:["--use-angle=swiftshader","--enable-unsafe-swiftshader"]}),p=await nav.newPage({viewport:{width:400,height:240}});p.on("pageerror",e=>console.log("ERREUR",e.message));
await p.goto("http://localhost:"+srv.address().port+"/",{waitUntil:"commit"});await p.waitForFunction(()=>!!window.__jeu,null,{timeout:90000});
const r=await p.evaluate(async types=>{const imp=JSON.parse(document.querySelector("script[type=importmap]").textContent).imports,mod=f=>import(new URL(imp["./js/"+f],location));
  const T=await mod("city-trace.js"),{FLOTTE,placer}=await mod("tram.js"),g=(await mod("state.js")).gameState,deg=180/Math.PI,out=[];
  for(const t of types.length?types:Object.keys(FLOTTE.joueur)){const R=FLOTTE.joueur[t],L=R.MODS.at(-1).b,n=R.mods.length-1,o={type:t,longueur:+L.toFixed(2),lacet:Array(n).fill(0),pente:Array(n).fill(0),jour:R.MODS.slice(1).map((m,i)=>+(m.a-R.MODS[i].b).toFixed(3)),jourMin:Array(n).fill(9),jourMax:Array(n).fill(0)};
    for(const ch of new Set([g.aller,g.retour,...T.RESEAU])){const fin=(ch.P.length-1)*T.PAS;for(let s=L+.2;s<fin;s+=.5){placer(R,s,ch);
      for(let i=0;i<n;i++){const a=R.mods[i],b=R.mods[i+1],y=Math.abs((((a.rotation.y-b.rotation.y)*deg+540)%360+360)%360-180),q=Math.abs(a.rotation.x-b.rotation.x)*deg;
        const bout=(m,k,sg)=>{const v=m.position.clone().set(0,0,sg*R.MODS[k].len/2).applyEuler(m.rotation).add(m.position);return v;},d=Math.min(...[-1,1].flatMap(u=>[-1,1].map(w=>bout(a,i,u).distanceTo(bout(b,i+1,w)))));
        o.lacet[i]=Math.max(o.lacet[i],y);o.pente[i]=Math.max(o.pente[i],q);o.jourMin[i]=Math.min(o.jourMin[i],d);o.jourMax[i]=Math.max(o.jourMax[i],d);}}}
    for(const k of["lacet","pente"])o[k]=o[k].map(x=>+x.toFixed(1));for(const k of["jourMin","jourMax"])o[k]=o[k].map(x=>+x.toFixed(3));out.push(o);}return out;},process.argv.slice(2));
for(const o of r)console.log(JSON.stringify(o));await nav.close();srv.close();
