/* ligne 2 : abords de la voie, halle de Pirmil, croisée de Commerce et monuments vus depuis le tram */
import {gameState} from "./state.js";
import {THREE} from "./outils.js";
import {MONDE,LIEUX} from "./donnees.js";
import {lire,lireCm,chemin,ASPHALTE,cap} from "./city-trace.js";
import {quad,tri,bloc3,poutre,tour,parois,surfacePlane,centre,dans} from "./textures.js";
import {profEau,surPont} from "./city-sol.js";
import {enRoute,distVoie,surFerG} from "./city-voies.js";
import {hauteurBati,poser,panneau,declarer} from "./city-batiments.js";
import {surQuai,decors} from "./city-stations.js";
import {halle,repere} from "./city-abris.js";

const A=gameState.aller,P=(s,e,y)=>{const p=A.pt(s,e,y);return[p.x,p.y,p.z];};
/* objets fins, masqués au loin */
const groupe=(s,R=600)=>{const g=new THREE.Group();gameState.scene.add(g);decors.push({g,c:A.pt(s),R});return g;};

/* ---------- sol minéral de part et d'autre de la voie, et sa bordure de pierre ---------- */
for(const[a,b,large,col]of LIEUX.abords)for(const ch of[gameState.aller,gameState.retour]){
  const PASS=6;                    // chaque voie borde le sol à sa droite
  const t=s=>{const p=A.pt(s),v=ch===A?{s}:ch.proche(p.x,p.z,30);return v?v.s:null;};
  for(let s=a;s<b;s+=PASS){let u=t(s),v=t(Math.min(b,s+PASS));if(u===null||v===null||Math.abs(v-u)>20)continue;if(v<u)[u,v]=[v,u];
    const q=(w,o)=>{const p=ch.pt(w,o,-.045);return[p.x,p.y,p.z];},libre=(o0,o1)=>[[u,o0],[u,o1],[v,o0],[v,o1],[(u+v)/2,(o0+o1)/2]].every(([w,o])=>{const p=q(w,o);return!profEau(p[0],p[2])&&!surPont(p[0],p[2]);});
    let o0=1.45,debut=o0;const pas=large>8?6:large;
    for(;o0<large;o0+=pas){if(!libre(o0,o0+pas)){if(o0>debut)quad("parc",q(u,debut),q(u,o0),q(v,o0),q(v,debut),col);debut=o0+pas;}}
    if(o0>debut)quad("parc",q(u,debut),q(u,o0),q(v,o0),q(v,debut),col);
    for(let w=u;w<v-.1;w+=3){const m=ch.pt(w+1.5,1.62),f=Math.min(v,w+3);if(ASPHALTE(m.x,m.z,.1)||enRoute(m.x,m.z,-.1)||surQuai(m)||surPont(m.x,m.z))continue;
      quad("lit",[...q(w,1.5)].map((x,i)=>i===1?.012:x),[...q(w,1.74)].map((x,i)=>i===1?.012:x),[...q(f,1.74)].map((x,i)=>i===1?.012:x),[...q(f,1.5)].map((x,i)=>i===1?.012:x),0xb9b4a6);}
  }
}
/* ---------- Pirmil ---------- */
for(const h of LIEUX.halles)halle(h,groupe((h.s0+h.s1)/2));
{ /* local en panneaux de métal gris clair et totem vert vif, au bout des quais ; bus à l'arrêt de l'autre côté */
  const r=repere(A,729,1);r.bloc(0,6.3,1.64,2.4,2.6,2.4,0xc3c8ca);r.bloc(0,6.3,2.99,2.6,.1,2.6,0x8f979a);for(const y of[1.2,2.1])r.bloc(0,6.3,y,2.43,.04,2.43,0x9aa2a5);
  for(const[s,c,e]of[[664,1,2.9],[721,-1,6.6]]){const t=repere(A,s,c);t.bloc(0,e,1.45,.2,2.2,.62,0x38a848);t.bloc(0,e,1.75,.22,.8,.5,0x1a211f);}
  for(const[s,c,e]of[[676,1,10.1],[700,1,10.1],[690,-1,13.9]]){const t=repere(A,s,c),bout=t.en(0,e,0);if(hauteurBati(bout[0],bout[2]))continue;
    t.bloc(0,e,1.75,2.5,2.7,12,0xf1f2ef);t.bloc(0,e,2.05,2.54,1.15,11.6,0x1d272c);t.bloc(0,e,.62,2.53,.45,12.02,0x2f9a55);t.bloc(0,e,3.2,2.2,.25,9,0xd9dcda);
    for(const d of[-3.6,3.4])t.bloc(d,e,.48,2.4,.95,1,0x141617);}
  /* abris vitrés sous la halle */
  for(const[c,e]of[[1,6.4],[-1,10]])for(const s of[672,708]){const t=repere(A,s,c);
    for(const d of[-2.4,0,2.4])poutre(t.en(d,e+.9,.34),t.en(d,e+.9,2.6),.07,0x8c9598);t.bloc(0,e+.3,2.62,1.7,.07,5.2,0x59666a);
    quad("verre",t.en(-2.4,e+.9,.5),t.en(2.4,e+.9,.5),t.en(2.4,e+.9,2.45),t.en(-2.4,e+.9,2.45),0xb9d4cc);t.bloc(0,e+.55,.8,.4,.07,2.6,0x3a4448);}
}
/* ---------- Commerce : portique de la croisée, quatre hauts mâts doubles reliés par des poutres (photo de 2021) ---------- */
{ const g=0x8b9296,libre=p=>!enRoute(p.x,p.z,.3)&&!surFerG(p.x,p.z,2.1)&&distVoie(p.x,p.z)>2.1&&!hauteurBati(p.x,p.z);
  const mats=[[2946,1],[2974,1],[2974,-1],[2946,-1]].map(([s,c])=>{
    for(let d=0;d<14;d+=.7)for(const u of[0,1,-1,2,-2,4,-4,6,-6]){const p=A.pt(s+u,c>0?6+d:-9-d);if(libre(p))return p;}return null;});
  mats.forEach((p,i)=>{if(!p)return;const q=mats[(i+1)%4];
    for(const k of[-.22,.22])poutre([p.x+k,0,p.z],[p.x+k,13,p.z],.2,g);for(let y=1;y<13;y+=1.5)poutre([p.x-.22,y,p.z],[p.x+.22,y,p.z],.08,g);
    if(q)for(const y of[10.6,11.4])poutre([p.x,y,p.z],[q.x,y,q.z],.16,g);});
  for(const[i,j]of[[0,2],[1,3]])if(mats[i]&&mats[j])poutre([mats[i].x,10.5,mats[i].z],[mats[j].x,10.5,mats[j].z],.04,0x3a4042);
}
/* bornes basses en demi-disque et lampadaires cannelés, de Commerce à Place du Cirque (photos de 2023 et 2026) */
for(let s=3110;s<3290;s+=2.4){const p=A.pt(s,6.4);if(enRoute(p.x,p.z,.2)||surQuai(p)||hauteurBati(p.x,p.z))continue;const r=repere(A,s,1);
  for(let k=0;k<5;k++){const a=k*Math.PI/5,b=(k+1)*Math.PI/5,q=(t,l)=>r.en(.34*Math.cos(t),6.4+l,.02+.52*Math.sin(t));quad("plat",q(a,-.07),q(b,-.07),q(b,.07),q(a,.07),0x26292b);
    for(const l of[-.07,.07])tri("plat",r.en(0,6.4+l,.02),q(a,l),q(b,l),0x1e2123);}}
for(let s=2992;s<3560;s+=26){const e=[7.2,6.2,8.4,9.6].find(e=>{const p=A.pt(s,e);return!enRoute(p.x,p.z,.3)&&!hauteurBati(p.x,p.z)&&distVoie(p.x,p.z)>2.4;});if(!e)continue;
  const p=A.pt(s,e);tour(p.x,p.z,.14,.1,0,7.2,0x8d9497,8);tour(p.x,p.z,.1,.62,7.2,7.75,0x9ea5a8,10);tour(p.x,p.z,.62,.6,7.75,7.82,0xe9ecea,10);}
/* barrière basse entre les voies, à quai (photo de 2020) */
for(let s=3006;s<3078;s+=2){const m=A.pt(s+1,-1.75);if(distVoie(m.x,m.z)<1.4)continue;poutre(P(s,-1.75,.05),P(s,-1.75,.75),.07,0x23282a);for(const y of[.4,.72])poutre(P(s,-1.75,y),P(s+2,-1.75,y),.05,0x23282a);}

/* station Commerce de la ligne 1 : quais, sol, abris verts et voyageurs, que les rames animées desservent (circulation.js) */
{ const D=LIEUX.circulation,voie=l=>chemin(l.flatMap(i=>lireCm(MONDE.rails[i])),true),G=0x8e8d8a,VERT=0x1f4a3c;
  for(const[ch,fin]of[[voie(D.L1O),D.quaiO],[voie(D.L1E),D.quaiE]]){
    const q=(s,o,y)=>{const p=ch.pt(s,o,y);return[p.x,p.y,p.z];},m=ch.proche(...fin,8).s,c0=ch.proche(...D.commerce,40).s;
    for(let s=Math.max(0,c0-420);s<c0+400&&s<ch.L-6;s+=6)for(const[a,b]of[[1.4,7],[7,13],[13,20],[20,30],[-1.75,-1.4]]){const p=ch.pt(s+3,(a+b)/2);if(profEau(p.x,p.z))continue;quad("parc",q(s,a,-.045),q(s,b,-.045),q(s+6,b,-.045),q(s+6,a,-.045),Math.abs(s-c0)<260?G:0x99958b);}
    /* caténaire : un poteau de côté tous les 35 m */
    let haut=null;for(let s=Math.max(4,c0-400);s<c0+400&&s<ch.L-6;s+=35){if(Math.abs(s-c0)<16)continue;
      const o=[2.3,3,5].find(o=>{const p=ch.pt(s,o);return!enRoute(p.x,p.z,.3)&&distVoie(p.x,p.z)>2.1&&!hauteurBati(p.x,p.z);}),h=q(s,0,5.75);
      if(o){poutre(q(s,o,0),q(s,o,7.2),.18,0x1b2021);poutre(q(s,o,6.4),q(s,-.2,6.4),.08,0x1b2021);}
      if(haut)poutre(haut,h,.03,0x1c2123);haut=h;}
    const s0=m-90,s1=m+1.5;
    for(let s=s0;s<s1-.1;s+=3){const e=Math.min(s1,s+3);quad("lit",q(s,1.32,.32),q(s,4.6,.32),q(e,4.6,.32),q(e,1.32,.32),G);quad("lit",q(s,1.4,.33),q(s,1.75,.33),q(e,1.75,.33),q(e,1.4,.33),0xe6e4dc);
      for(const o of[1.32,4.6])quad("plat",q(s,o,-.05),q(e,o,-.05),q(e,o,.32),q(s,o,.32),0x5a5c56);}
    for(const s of[s0,s1])quad("plat",q(s,1.32,-.05),q(s,4.6,-.05),q(s,4.6,.32),q(s,1.32,.32),0x5a5c56);
    const r0=k=>repere(ch,k,1);
    for(const s of[m-78,m-57,m-34,m-12]){const r=r0(s);r.bloc(0,3.5,2.72,1.9,.14,8.6,VERT);r.bloc(0,3.5,2.6,1.7,.1,8.2,0xdfe6e0);
      for(const d of[-3.9,-1.3,1.3,3.9])poutre(r.en(d,4.25,.32),r.en(d,4.25,2.65),.09,VERT);quad("verre",r.en(-3.9,4.25,.5),r.en(3.9,4.25,.5),r.en(3.9,4.25,2.5),r.en(-3.9,4.25,2.5),0xb9d4cc);r.bloc(0,3.9,.78,.42,.08,4.4,VERT);r.bloc(0,3.9,.52,.12,.44,3.6,0x2a302e);}
    let n=0;for(let s=m-84;s<m-2;s+=6.3){const r=r0(s+Math.sin(++n*7.3)*2),o=2.2+Math.abs(Math.sin(n*3.1));
      r.bloc(0,o,.63,.22,.62,.3,0x2a2e35);r.bloc(0,o,1.32,.28,.75,.42,[0xb0413e,0x2f5d8a,0x444a52,0xd09a3c,0x6d4c7d,0x2e6b57][n%6]);r.bloc(0,o,1.84,.26,.28,.26,0xd8a98a);}
    const p=r0(m-1);poutre(p.en(0,4.3,.32),p.en(0,4.3,2.7),.08,0x1d211f);poser(panneau("Commerce",1.5,.34,"#0d6b63","#ffffff"),...p.en(0,4.3,2.9),p.yaw,groupe(2990));
  }
}
/* Pont-Rousseau : dalles de béton entre les trois voies */
for(let s=0;s<60;s+=5)quad("parc",P(s,-10,-.045),P(s,-1.4,-.045),P(s+5,-1.4,-.045),P(s+5,-10,-.045),0xa7a194);

/* ---------- monuments ---------- */
const bati=(test)=>MONDE.bat.map(([h,,c])=>({h,r:lire(c)})).filter(test);
const local=r=>{const c=centre(r),v=A.proche(c[0],c[1],400);if(!v)return null;const p=A.pt(v.s),q=A.pt(v.s+1);return{s:v.s,e:(c[0]-p.x)*-(q.z-p.z)+(c[1]-p.z)*(q.x-p.x),c};};
{ /* Tour Bretagne : prisme brun, arêtes claires, couronne noire, bloc blanc et antennes ; palissade de bois au pied */
  const t=bati(b=>b.h>=100)[0];
  if(t){const{r,h}=t,c=centre(r),g=k=>r.map(p=>[c[0]+(p[0]-c[0])*k,c[1]+(p[1]-c[1])*k]);
    parois("plat",g(1.012),0,h-7,0x4a3b30);for(let y=4;y<h-8;y+=3.7)parois("plat",g(1.016),y,y+1.5,0x1f2326);
    parois("plat",g(.95),h-7,h+3,0x17191b);surfacePlane("plat",[g(.95)],h+3,0x2a2d2f);
    for(const p of g(1.03))poutre([p[0],0,p[1]],[p[0],h-6,p[1]],.8,0xd8d2c4);
    parois("plat",g(.5),h+3,h+9,0xf0f0ec);surfacePlane("plat",[g(.5)],h+9,0xd0d2d0);
    for(const[x,z,y]of[[0,0,144],[2.5,1,134],[-2,2,130]])poutre([c[0]+x,h+9,c[1]+z],[c[0]+x,y,c[1]+z],.35,0xc9cdd0);
    const pied=g(1.3);for(let i=0;i<pied.length;i++){const a=pied[i],b=pied[(i+1)%pied.length],L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.ceil(L/2);
      for(let k=0;k<n;k++){const p=f=>[a[0]+(b[0]-a[0])*f/n,a[1]+(b[1]-a[1])*f/n],u=p(k),v=p(k+1),m=[(u[0]+v[0])/2,(u[1]+v[1])/2];if(enRoute(...m,.4)||hauteurBati(...m)||distVoie(...m)<4)continue;
        quad("plat",[u[0],0,u[1]],[v[0],0,v[1]],[v[0],2.4,v[1]],[u[0],2.4,u[1]],k%2?0xa98a5e:0x9b7c52);}}}
}
{ /* basilique Saint-Nicolas : flèche de pierre à 100 m */
  const l=bati(b=>b.h>14).map(b=>({...b,l:local(b.r)})).filter(b=>b.l&&Math.abs(b.l.s-3210)<60&&b.l.e>-130&&b.l.e<-50).sort((a,b)=>b.h-a.h)[0];
  if(l){const[x,z]=l.l.c;tour(x,z,5.4,5,0,44,0xd8cfb8,8);for(const a of[.4,1.97,3.54,5.11])tour(x+4.4*Math.cos(a),z+4.4*Math.sin(a),1.1,0,44,56,0xcfc6ae,6);tour(x,z,4.6,.25,44,99,0xcfc6ae,8);poutre([x,99,z],[x,104,z],.3,0x3a3a36);}
}
{ /* Monument aux 50 Otages : cinq lances de cuivre sur un socle de granit, au bord de l'Erdre */
  const s=3818,e=26,r=repere(A,s,1);
  r.bloc(0,e,.35,5,.7,9,0x7d838c);
  [-3,-1.5,0,1.5,3].forEach((d,i)=>{const h=[11.5,12.8,13.5,12.8,11.5][i],a=r.en(d,e,.7),b=r.en(d,e,h),c=r.en(d,e,h-2.6);poutre(a,c,.34,0x6f9a86);poutre(c,b,.2,0x7fae98);});
  for(const d of[-4,4]){const p=r.en(d,e-1.2,0);tour(p[0],p[2],.5,.32,.7,2.6,0x6a8f7c,8);tour(p[0],p[2],.26,.2,2.6,3.1,0x6a8f7c,8);}
}
{ /* château d'eau du Bout des Landes : fût évasé, cuve plus large */
  const c=MONDE.bat.map(([h,,k])=>({h,r:lire(k)})).find(b=>{const q=centre(b.r);return Math.hypot(q[0]+1964,q[1]+3970)<25;});
  if(c){const[x,z]=centre(c.r),R=Math.hypot(c.r[0][0]-x,c.r[0][1]-z);tour(x,z,R*.5,R*.42,0,40,0xd3cfc4,20);tour(x,z,R*.42,R,40,47,0xcac6ba,24);tour(x,z,R,R,47,56,0xdcd8cd,24);tour(x,z,R*1.03,R*1.03,56,58,0xb4b0a4,24);}
}
{ /* pont Général-de-la-Motte-Rouge : arc métallique sous le tablier */
  const a=[142.8,-55.8],b=[214.4,11.1],L=Math.hypot(b[0]-a[0],b[1]-a[1]),ux=(b[0]-a[0])/L,uz=(b[1]-a[1])/L,q=(d,l,y)=>[a[0]+ux*d-uz*l,y,a[1]+uz*d+ux*l],col=0x5f7468;
  for(const l of[-5.6,-1.9,1.9,5.6])for(let k=0;k<16;k++){const f=i=>L*.08+L*.84*i/16,y=i=>-5.2+4.1*(1-((i-8)/8)**2);poutre(q(f(k),l,y(k)),q(f(k+1),l,y(k+1)),.45,col);if(k)poutre(q(f(k),l,y(k)),q(f(k),l,-.9),.18,col);}
  for(const l of[-6.2,6.2]){for(const[y,e]of[[.1,.12],[1.1,.1]])poutre(q(0,l,y),q(L,l,y),e,0x39423f);for(let d=0;d<L;d+=1.5)poutre(q(d,l,0),q(d,l,1.1),.05,0x39423f);
    quad("plat",q(0,l,-.95),q(L,l,-.95),q(L,l,0),q(0,l,0),col);}
}
/* ---------- pont routier de Pirmil : treillis vert pâle sous la chaussée, à l'ouest du tram (photo de 2014) ---------- */
{ const V=0x9fb8a2,e0=10.5,e1=26,s0=966,s1=1184,n=5,T=(s1-s0)/n;
  for(const e of[e0,e1])for(let t=0;t<n;t++)for(let k=0;k<10;k++){const s=i=>s0+t*T+T*i/10,y=i=>-4.8+2.9*(1-((i-5)/5)**2);
    poutre(P(s(k),e,y(k)),P(s(k+1),e,y(k+1)),.32,V);poutre(P(s(k),e,y(k)),P(s(k),e,-1.1),.18,V);poutre(P(s(k),e,k%2?y(k):-1.1),P(s(k+1),e,k%2?-1.1:y(k+1)),.14,V);
    poutre(P(s(k),e,-1),P(s(k+1),e,-1),.3,V);}
  for(let t=1;t<n;t++){const r=repere(A,s0+t*T,1);r.bloc(0,(e0+e1)/2,-3.4,17,4.4,3.4,0xa8a294);}
}
/* ---------- la Petite Gare de Pont-Rousseau : un étage, crème, chaînages de brique, ardoise, portes bleues (photo de 2009) ---------- */
{ const r=[[426.6,3839.9],[428.8,3821],[420.7,3820.1],[418.5,3839]],h=7.2,c=centre(r),m=(a,b,f)=>[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f];
  const g=k=>r.map(p=>[c[0]+(p[0]-c[0])*k,c[1]+(p[1]-c[1])*k]),R=g(1.02);
  parois("plat",R,0,h,0xeae0c6);parois("plat",g(1.025),0,.8,0x9d968a);parois("plat",g(1.03),3.6,3.85,0xb5664a);
  for(const p of R)for(let y=.8;y<h;y+=.8)bloc3("plat",p[0],y+.2,p[1],.8,.42,.8,.11,y%1.6<.8?0xb5664a:0xe6dfcf);
  const f0=m(R[0],R[3],.5),f1=m(R[1],R[2],.5),H=h+3;
  for(const[a,b]of[[R[0],R[1]],[R[3],R[2]]]){quad("plat",[a[0],h,a[1]],[b[0],h,b[1]],[f1[0],H,f1[1]],[f0[0],H,f0[1]],0x4a525c);
    const L=Math.hypot(b[0]-a[0],b[1]-a[1]),nx=(b[1]-a[1])/L,nz=-(b[0]-a[0])/L,s=dans(R,(a[0]+b[0])/2+nx,(a[1]+b[1])/2+nz)?-1:1,yaw=Math.atan2(b[0]-a[0],b[1]-a[1]);
    for(let i=0;i<5;i++){const p=m(a,b,(i+.5)/5),x=p[0]+nx*s*.06,z=p[1]+nz*s*.06;
      bloc3("plat",x,5.3,z,.14,1.7,1.25,yaw,0xb5664a);bloc3("plat",x,5.3,z,.18,1.45,1,yaw,0x3a454d);
      quad("plat",...[[-.55,.8],[.55,.8],[.55,3.1],[-.55,3.1]].map(([d,y])=>[x+(b[0]-a[0])/L*d+nx*s*.05,y,z+(b[1]-a[1])/L*d+nz*s*.05]),i%2?0x3a454d:0x2f6da8);}}
  for(const[a,b,f]of[[R[0],R[3],f0],[R[1],R[2],f1]])tri("plat",[a[0],h,a[1]],[b[0],h,b[1]],[f[0],H,f[1]],0xeae0c6);
  for(const f of[.12,.88]){const p=m(f0,f1,f);bloc3("plat",p[0],H+.5,p[1],.8,1.8,1.3,0,0xa9583e);}
}
/* ---------- Orvault : heurtoirs rayés au bout des deux voies, local noir à lames sous les arbres (photos de 2012) ---------- */
{ const s=A.L-3;for(const e of[0,-2.9]){const r=repere(A,s,1);for(const d of[-1,1])poutre(r.en(0,e+d*.8,0),r.en(0,e+d*.8,1.1),.12,0x3a3f41);
    for(let k=0;k<6;k++)r.bloc(0,e-1+k*.4+.2-.2,1,.4,.22,.12,k%2?0xc0262d:0xf2f2ee);}
  let p=null;for(let d=5;d<16&&!p;d++){const q=A.pt(11778,-d-3);if(!enRoute(q.x,q.z,1.6)&&distVoie(q.x,q.z)>3.4&&!hauteurBati(q.x,q.z))p=q;}
  if(p){const v=repere({pt:(s,o=0,y=0)=>{const q=A.pt(11778+s,o,y),z=A.pt(11778);q.x+=p.x-z.x;q.z+=p.z-z.z;return q;}},3,1);
    v.bloc(0,0,1.25,2.2,2.5,2.6,0x18201e);for(let y=.2;y<2.4;y+=.17)v.bloc(0,0,y,2.28,.06,2.68,0x35423e);
    for(const c of[-1,1])quad("plat",v.en(-1.6,c*1.5,2.45),v.en(1.6,c*1.5,2.45),v.en(1.6,0,3.4),v.en(-1.6,0,3.4),0x202a27);for(const d of[-1.5,1.5])tri("plat",v.en(d,-1.4,2.5),v.en(d,1.4,2.5),v.en(d,0,3.35),0x18201e);}
}
