/* lieux remarquables et décor */
import {gameState} from "./state.js";
import {L1} from "./lignes.js";
import {souffle,THREE,V} from "./outils.js";
import {ROUTE,MONDE} from "./donnees.js";
import {couvert,lire,lireCm,ASPHALTE,VOIE,talus,PERIPH,relief,RESEAU,procheReseau,point,tang,cap,arret,iH,iCN,ecartRetour} from "./city-trace.js";
import {BOITE,trottoir,tri,quad,surfacePlane,bloc3,poutre,tour,trait,dans,centre,aire} from "./textures.js";
import {yEau,eaux,profEau,surTremie,PASSAGES} from "./city-sol.js";
import {surFerG,voies,surLigne,enRoute,distVoie} from "./city-voies.js";
import {declarer,hauteurBati,panneau,poser} from "./city-batiments.js";
import {surQuai,decors} from "./city-stations.js";

/* ---------- haies taillées, parkings, terrains de sport et stade de la Beaujoire ---------- */
{ /* haies */
  for(const code of MONDE.haies){const l=lire(code);
    for(let i=1;i<l.length;i++){const a=l[i-1],b=l[i],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<.5)continue;
      const n=Math.ceil(L/3);
      for(let k=0;k<n;k++){const x=a[0]+(b[0]-a[0])*(k+.5)/n,z=a[1]+(b[1]-a[1])*(k+.5)/n;
        if(procheReseau(x,z,2.2)||hauteurBati(x,z)||Math.abs(relief(x,z))>.2)continue;
        bloc3("plat",x,.5,z,.8,1,L/n+.1,Math.atan2(b[0]-a[0],b[1]-a[1]),0x3f6b2f);}}}
}
{ /* voirie : lignes blanches sur les rues ; aucun passage ni cheminement en travers des rues et des voies */
  const BLANC=0xe9e9e2,voies=[],G=new Map(),C=30;
  const ajoute=(pts,w,id)=>{for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz);if(L<.3)continue;
    const s={a,b,L,ux:dx/L,uz:dz/L,w,id};for(let x=Math.floor((Math.min(a[0],b[0])-w)/C);x<=Math.floor((Math.max(a[0],b[0])+w)/C);x++)for(let z=Math.floor((Math.min(a[1],b[1])-w)/C);z<=Math.floor((Math.max(a[1],b[1])+w)/C);z++){const k=x*65536+z;let l=G.get(k);if(!l)G.set(k,l=[]);l.push(s);}}};
  let n=0;
  for(const[c,w,,l]of MONDE.rues)if(c===0){const p=lire(l);ajoute(p,w,n++);}
  for(const r of PASSAGES)ajoute(r.p,r.w,n++);
  for(const p of PERIPH.ext){voies.push({p,w:6.2});ajoute(p,6.2,n++);}
  /* la chaussée qui passe sous le point (x,z), à part la rue « moi » */
  const rue=(x,z,marge,moi,ux,uz)=>{for(const s of G.get(Math.floor(x/C)*65536+Math.floor(z/C))||[]){if(s.id===moi)continue;const t=(x-s.a[0])*s.ux+(z-s.a[1])*s.uz;if(t<0||t>s.L)continue;
    const d=Math.abs((x-s.a[0])*s.uz-(z-s.a[1])*s.ux);if(d>s.w/2+marge)continue;if(moi!==null&&ux!==null&&Math.abs(s.ux*ux+s.uz*uz)>.96&&d<1.2)continue;return s;}return null;};
  const libre=(x,z)=>Math.abs(talus(x,z))<.2&&!procheReseau(x,z,2)&&!surFerG(x,z,1.6)&&!surTremie(x,z);
  const peint=(x,z,dx,dz,lg,la,y,col=BLANC,m="lit")=>{const nx=-dz,nz=dx,q=(u,v)=>[x+dx*u+nx*v,y,z+dz*u+nz*v];quad(m,q(-lg/2,-la/2),q(lg/2,-la/2),q(lg/2,la/2),q(-lg/2,la/2),col);};
  /* trait continu découpé en n pas : les pas libres qui se suivent sont peints d'un seul tenant, 40 m au plus */
  const continu=(x0,z0,ux,uz,pas,n,la,plus,ok,y=-.004,col,lot)=>{const maxi=Math.max(1,Math.floor(40/pas));let k0=-1;
    for(let k=0;k<=n;k++){const m=(k+.5)*pas,bon=k<n&&ok(x0+ux*m,z0+uz*m);
      if(k0>=0&&(!bon||k-k0>=maxi)){const c=(k0+k)/2*pas;peint(x0+ux*c,z0+uz*c,ux,uz,(k-k0)*pas+plus,la,y,col,lot);k0=-1;}
      if(bon&&k0<0)k0=k;}};
  /* lignes : axe en pointillés si la rue a deux files, rives continues */
  gameState.CALQUE="on";
  voies.forEach((v,id)=>{if(v.w<3)return;let cumul=0;
    for(let i=1;i<v.p.length;i++){const a=v.p[i-1],b=v.p[i],dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz);if(L<.3)continue;const ux=dx/L,uz=dz/L,nb=Math.ceil(L/1.5),pas=L/nb;
      for(const o of[-(v.w/2-.3),v.w/2-.3])continu(a[0]-uz*o,a[1]+ux*o,ux,uz,pas,nb,.13,.05,(x,z)=>libre(x,z)&&!rue(x,z,.1,id,null,null));
      if(v.w>=5)for(let d=Math.ceil((cumul-1.5)/7)*7+1.5-cumul;d<L;d+=7){if(d<0)continue;const x=a[0]+ux*d,z=a[1]+uz*d;if(libre(x,z)&&!rue(x,z,.1,id,ux,uz))peint(x,z,ux,uz,3,.15,-.004);}
      cumul+=L;}});
  const marque_=(a,b,la)=>{const dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz);if(L<.2)return;const ux=dx/L,uz=dz/L,nb=Math.ceil(L/3),pas=L/nb;
    continu(a[0],a[1],ux,uz,pas,nb,la,.03,(x,z)=>libre(x,z)&&!(window.BITUME&&BITUME(x,z)));};
  for(const code of ROUTE.rives){const p=lire(code);for(let i=1;i<p.length;i++)marque_(p[i-1],p[i],.13);}
  {const p=lire(ROUTE.tirets);for(let i=0;i+1<p.length;i+=2)marque_(p[i],p[i+1],.15);}
  /* traces de roulement : deux bandes assombries par file de voitures (pas au-dessus du tunnel de Gare Nord) */
  for(const[code,,genre]of ROUTE.files){if(genre)continue;const p=lire(code);
    for(let i=1;i<p.length;i++){const a=p[i-1],b=p[i],dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz);if(L<.3)continue;const ux=dx/L,uz=dz/L,nb=Math.ceil(L/4);
      for(const o of[-.78,.78])continu(a[0]-uz*o,a[1]+ux*o,ux,uz,L/nb,nb,.46,.05,(x,z)=>libre(x,z)&&!(Math.abs(dx)>Math.abs(dz)&&couvert(x,z)),-.0065,0x393b3e,"aire");}}
  gameState.CALQUE=null;
  /* cheminements et trottoirs : seuls restent les tronçons qui ne coupent ni une rue ni les voies */
  const coupe=(x,z,ux,uz)=>{const r=rue(x,z,.5,null,null,null);
    if(r&&(Math.abs(r.ux*ux+r.uz*uz)<.87||Math.abs((x-r.a[0])*r.uz-(z-r.a[1])*r.ux)<=r.w/2))return true;
    for(const c of RESEAU){const v=c.proche(x,z,3.6);if(!v)continue;const p=c.pt(v.s-1),q=c.pt(v.s+1),dx=q.x-p.x,dz=q.z-p.z,L=Math.hypot(dx,dz)||1;
      if(Math.abs(c.pt(v.s).y)<.5&&(Math.abs((dx*ux+dz*uz)/L)<.87||v.d<2))return true;}
    return false;};
  const d0=L1?gameState.sStop[arret("Duchesse")]-60:1e9,d1=L1?gameState.sStop[arret("Médiathèque")]+60:-1e9;
  const VERTS=MONDE.herbe.map(r=>lire(r)).concat(MONDE.bois.map(r=>lire(r)),MONDE.parcs.map(r=>lire(r[0]))).map(r=>({r,x0:Math.min(...r.map(p=>p[0])),x1:Math.max(...r.map(p=>p[0])),z0:Math.min(...r.map(p=>p[1])),z1:Math.max(...r.map(p=>p[1]))}));
  const VCASES=new Map();for(const v of VERTS)for(let i=Math.floor(v.x0/60);i<=Math.floor(v.x1/60);i++)for(let j=Math.floor(v.z0/60);j<=Math.floor(v.z1/60);j++){const k=i*65536+j;(VCASES.get(k)||VCASES.set(k,[]).get(k)).push(v);}
  const auVert=(x,z)=>(VCASES.get(Math.floor(x/60)*65536+Math.floor(z/60))||[]).some(v=>x>=v.x0&&x<=v.x1&&z>=v.z0&&z<=v.z1&&dans(v.r,x,z));
  for(const[c,w,pont,l]of MONDE.rues){if(c!==1||pont)continue;const p=lire(l),E=[];
    {let L=0,D=0,n=0,N=0;for(let i=1;i<p.length;i++){const a=p[i-1],b=p[i],d=Math.hypot(b[0]-a[0],b[1]-a[1]);L+=d;
        for(let k=.5;k<d;k+=3){const x=a[0]+(b[0]-a[0])*k/d,z=a[1]+(b[1]-a[1])*k/d;N++;if(auVert(x,z))n++;if(hauteurBati(x,z))D++;}}
      if(L<14||!N||n<N*.5||D)continue;}
    for(let i=1;i<p.length;i++){const a=p[i-1],b=p[i],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(!L)continue;const ux=(b[0]-a[0])/L,uz=(b[1]-a[1])/L,nb=Math.ceil(L/.25);
      for(let k=E.length?1:0;k<=nb;k++){const x=a[0]+ux*L*k/nb,z=a[1]+uz*L*k/nb;E.push({x,z,ux,uz,e:coupe(x,z,ux,uz)?1:0});}}
    if(E.length<2)continue;
    const m=E[E.length>>1],v=gameState.aller.proche(m.x,m.z,120),teinte0=v&&v.s>d0&&v.s<d1?0x99948b:0x99948a;
    const A=E[0],Z=E[E.length-1],avant=coupe(A.x-A.ux*2,A.z-A.uz*2,A.ux,A.uz),apres=coupe(Z.x+Z.ux*2,Z.z+Z.uz*2,Z.ux,Z.uz);
    let i=0;while(i<E.length){let j=i;while(j+1<E.length&&E[j+1].e===E[i].e)j++;
      const lot=E.slice(i,Math.min(E.length,j+2)).map(q=>[q.x,q.z]);
      if(lot.length>1){
        /* un petit bout resté entre la rue et les voies, ou au bord de l'une d'elles, part aussi */
        const bout=E[i].e===0&&(j-i)*.25<8&&(i>0||avant||j<E.length-1||apres);
        if(E[i].e===0&&!bout)trottoir(lot,w,teinte0);
        else{gameState.CALQUE="off";trait(lot,w,-.015,teinte0,"aire");gameState.CALQUE=null;}}
      i=j+1;}
  }
}
{ /* parkings : bitume, places marquées et voitures en rang */
  const teintes=[0xb7babd,0xf1f1ee,0x2a2d31,0x8f2b26,0x27496f,0x6d7176,0xd8d8d4,0x3c5a46];
  let g=4021;const h=()=>(g=(g*48271)%2147483647)/2147483647;let total=0;
  for(const codes of MONDE.parkings){
    const rings=codes.map(lire),r=rings[0];surfacePlane("aire",rings,-.026,0x55585c);
    let ux=1,uz=0,lm=0;for(let i=0;i<r.length;i++){const a=r[i],b=r[(i+1)%r.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l>lm){lm=l;ux=(b[0]-a[0])/l;uz=(b[1]-a[1])/l;}}
    const us=r.map(p=>p[0]*ux+p[1]*uz),vs=r.map(p=>-p[0]*uz+p[1]*ux),u0=Math.min(...us),u1=Math.max(...us),v0=Math.min(...vs),v1=Math.max(...vs);
    const dedans=(x,z)=>dans(r,x,z)&&!rings.slice(1).some(t=>dans(t,x,z));
    let rang=0;
    for(let v=v0+2.8;v<v1-2;v+=rang++%2?11:5.2){
      for(let u=u0+1.6;u<u1-1.4;u+=2.6){
        const x=u*ux-v*uz,z=u*uz+v*ux;
        if(![[0,0],[2,0],[-2,0],[0,2],[0,-2]].every(([a,b])=>dedans(x+a,z+b))||procheReseau(x,z,4)||hauteurBati(x,z))continue;
        trait([[x-ux*1.3+uz*2.3,z-uz*1.3-ux*2.3],[x-ux*1.3-uz*2.3,z-uz*1.3+ux*2.3]],.1,-.02,0xd9d9d4,"aire");
        if(h()>.55||total>2600)continue;total++;
        const yaw=Math.atan2(-uz,ux),c=teintes[h()*teintes.length|0];
        bloc3("plat",x,.62,z,1.7,.62,3.9,yaw,c);bloc3("plat",x,1.15,z,1.55,.46,2,yaw,0x1f2a33);bloc3("plat",x,1.42,z,1.5,.08,1.8,yaw,c);
        for(const d of[-1.25,1.25])bloc3("plat",x-uz*d,.3,z+ux*d,1.8,.52,.6,yaw,0x141516);
      }
    }
  }
}
for(const codes of MONDE.terrains){const rings=codes.map(lire),r=rings[0];surfacePlane("parc",rings,-.031,0x4f8a3c);
  trait(r.concat([r[0]]),.14,-.02,0xe8eee4,"aire");}
for(const codes of MONDE.stade){ /* stade de la Beaujoire : gradins, toiture ondulée, pylônes */
  const r0=codes.map(lire)[0],c=centre(r0),r=[];
  for(let i=0;i<r0.length;i++){const a=r0[i],b=r0[(i+1)%r0.length],n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/9));for(let k=0;k<n;k++)r.push([a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n]);}
  const vers=(p,f)=>[c[0]+(p[0]-c[0])*f,c[1]+(p[1]-c[1])*f];
  declarer(r0,16);
  surfacePlane("parc",[r.map(p=>vers(p,.52))],.05,0x3f8a35);
  for(let i=0;i<r.length;i++){const a=r[i],b=r[(i+1)%r.length],y=k=>17+3.6*Math.sin(k/r.length*Math.PI*8)**2,q=(p,f,h)=>{const v=vers(p,f);return[v[0],h,v[1]];};
    quad("plat",q(a,1,0),q(b,1,0),q(b,.99,y(i+1)-6),q(a,.99,y(i)-6),i%3?0xc9ccd0:0x9aa1a8);
    quad("plat",q(a,.62,1.2),q(b,.62,1.2),q(b,.95,12),q(a,.95,12),i%2?0x2e6a3c:0xc7a62a);
    quad("plat",q(a,1.04,y(i)),q(b,1.04,y(i+1)),q(b,.74,y(i+1)-3),q(a,.74,y(i)-3),0xeef1f4);
    if(i%3===0)poutre(q(a,.99,0),q(a,1.02,y(i)),.6,0x5b6269);
  }
  for(let k=0;k<4;k++){const p=vers(r[Math.round((k+.5)*r.length/4)%r.length],1.07);poutre([p[0],0,p[1]],[p[0],34,p[1]],.8,0x8d9499);bloc3("plat",p[0],35,p[1],5,2.4,1,Math.atan2(c[0]-p[0],c[1]-p[1]),0xf4f6f8);}
}



/* ---------- Haluchère : grande toiture de bois en V, mât à horloge ---------- */
if(L1)(function(){
  const s=gameState.sStop[iH],e=ecartRetour(s),mil=(e!==null&&Math.abs(e)<12?e:-3.4)/2,cd=gameState.cote[iH];
  const en=(d,lat,y)=>{const p=point(s+d,VOIE+mil+lat,y);return[p.x,p.y,p.z];};
  const haut=u=>6.3+2.4*Math.pow(Math.abs(u)/11,1.15),fer=0x2b3136;
  let D0=-22,D1=22;
  for(let d=-90;d<=90;d+=.5)for(const c of[-1,1])if(surQuai(point(s+d,VOIE+mil+c*(Math.abs(mil)+3.3)))){D0=Math.min(D0,d-.5);D1=Math.max(D1,d+.5);}
  const NB=Math.ceil((D1-D0)/5.5),T0=(D0+D1-NB*5.5)/2,T1=T0+NB*5.5,NP=Math.ceil((T1-T0-6)/13);
  window.__preau=[D0,D1,T0,T1];
  for(let d=T0;d<T1-.1;d+=5.5)for(let i=-10;i<10;i++){
    const u=i*1.1,v=u+1.1;
    quad("plat",en(d,u,haut(u)),en(d,v,haut(v)),en(d+5.5,v,haut(v)),en(d+5.5,u,haut(u)),(i+20)%2?0xf0b56c:0xd2995a);
  }
  for(let d=T0+.4;d<T1-2.4;d+=2.75)for(const c of[-1,1])for(let u=1.6;u<10;u+=2.1){ // champ photovoltaïque
    const a=c*u,b=c*(u+1.9),y=v=>haut(v)+.09;
    quad("plat",en(d,a,y(a)),en(d,b,y(b)),en(d+2.5,b,y(b)),en(d+2.5,a,y(a)),0x27456e);
    poutre(en(d,a,y(a)),en(d+2.5,a,y(a)),.06,0xb9c3cc);
  }
  for(let d=T0;d<T1-.1;d+=5.5){
    for(const u of[-11,0,11])poutre(en(d,u,haut(u)-.05),en(d+5.5,u,haut(u)-.05),u?.45:.6,u?0x6d4a2a:fer);
    for(const c of[-1,1])poutre(en(d,0,haut(0)-.15),en(d,c*11,haut(11)-.15),.22,0x7a532e);
  }
  for(const d of Array.from({length:NP+1},(_,i)=>T0+3+i*(T1-T0-6)/NP))for(const c of[-1,1]){
    const pied=en(d,c*8.6,0);if(enRoute(pied[0],pied[2]))continue;
    poutre(en(d,c*8.6,.3),en(d+1.2,c*6.8,haut(6.8)-.2),.3,fer);poutre(en(d,c*8.6,.3),en(d-1,c*10,haut(10)-.2),.2,fer);
  }
  for(const c of[-1,1])for(let d=-18;d<18;d+=3){
    quad("verre",en(d,c*9.4,.45),en(d+2.9,c*9.4,.45),en(d+2.9,c*9.4,3.1),en(d,c*9.4,3.1),0xbcd6de);
    poutre(en(d,c*9.4,.34),en(d,c*9.4,3.15),.08,fer);
  }
  for(const c of[-1,1])for(const d of[-12,0,12]){
    const p=en(d,c*9.3,1.9);
    poser(panneau("1",2,2,"","rgba(255,255,255,.85)"),p[0],p[1],p[2],cap(tang(s+d))+Math.PI/2,decors[iH].g);
  }
  const m=en(3,cd*7,0);poutre(m,[m[0],11.5,m[2]],.32,0xd5d8da);
  const cadran=new THREE.CanvasTexture((()=>{const c=document.createElement("canvas");c.width=c.height=128;const x=c.getContext("2d");
    x.fillStyle="#fff";x.strokeStyle="#1d2226";x.lineWidth=8;x.beginPath();x.arc(64,64,58,0,7);x.fill();x.stroke();
    x.lineWidth=7;x.beginPath();x.moveTo(64,22);x.lineTo(64,64);x.lineTo(94,78);x.stroke();return c;})());
  for(const a of[0,Math.PI/2])poser(new THREE.Mesh(new THREE.CircleGeometry(.85,28),new THREE.MeshBasicMaterial({map:cadran,side:THREE.DoubleSide})),m[0],10.4,m[2],a);
})();

/* ---------- pont en arc sur l'Erdre ---------- */
if(L1)(function(){
  let s0=null,s1=null;
  for(let s=0;s<gameState.sStop[3]+600;s+=2){const p=point(s);if(profEau(p.x,p.z)===9){if(s0===null)s0=s;s1=s;}else if(s0!==null)break;}
  if(s0===null)return;
  const e=ecartRetour((s0+s1)/2)||-3.4,pt=(s,off,y)=>{const p=point(s,VOIE+off,y);return[p.x,p.y,p.z];};
  let g=Math.min(0,e)-3,d=Math.max(0,e)+3;
  {const m=(s0+s1)/2,a=pt(m,0,0),b=pt(m,10,0),nx=(b[0]-a[0])/10,nz=(b[2]-a[2])/10;       // la voie du tram-train, à côté, tient sur le même tablier
    for(const v of MONDE.fer.map(lireCm))for(let i=1;i<v.length;i++){const p=v[i-1],q=v[i],ex=q[0]-p[0],ez=q[1]-p[1],den=nx*ez-nz*ex;if(!den)continue;
      const o=((p[0]-a[0])*ez-(p[1]-a[2])*ex)/den,u=((p[0]-a[0])*nz-(p[1]-a[2])*nx)/den;
      if(u>=0&&u<=1&&Math.abs(o)<8){g=Math.min(g,o-2.2);d=Math.max(d,o+2.2);}}}
  const beton=0xc4c0b6,L=s1-s0,arc=s=>-6.4+5*4*Math.max(0,Math.min(1,(s-s0)/L))*(1-Math.max(0,Math.min(1,(s-s0)/L)));
  for(let s=s0-10;s<s1+10;s+=4){
    quad("plat",pt(s,g,-.06),pt(s,d,-.06),pt(s+4,d,-.06),pt(s+4,g,-.06),0x8f8b82);
    for(const o of[g,d]){quad("plat",pt(s,o,-1.1),pt(s+4,o,-1.1),pt(s+4,o,-.03),pt(s,o,-.03),beton);
      poutre(pt(s,o,0),pt(s,o,1.1),.08,0x454b4f);poutre(pt(s,o,1.1),pt(s+4,o,1.1),.1,0x454b4f);}
  }
  for(let s=s0;s<s1;s+=4){
    const t=Math.min(s1,s+4),a=arc(s),b=arc(t);
    for(const o of[g+.6,d-.6])quad("plat",pt(s,o,a-.9),pt(t,o,b-.9),pt(t,o,b+.2),pt(s,o,a+.2),0xb5b1a7);
    quad("plat",pt(s,g+.6,a-.9),pt(s,d-.6,a-.9),pt(t,d-.6,b-.9),pt(t,g+.6,b-.9),0xa39f96);
  }
  for(let s=s0+6;s<s1-4;s+=10)for(const o of[g+1,d-1])poutre(pt(s,o,arc(s)),pt(s,o,-1),.7,beton);
})();

/* ---------- quai de Loire sur pilotis, vers Chantiers Navals ---------- */
if(L1)(function(){
  const q=point(gameState.sStop[iCN]),bas=yEau(4),bois=0x8d6b47;
  for(const e of eaux){if(e.d!==4)continue;
    const nord=(a,b)=>{const x=(a[0]+b[0])/2,z=(a[1]+b[1])/2,kx=Math.cos(47.228*Math.PI/180)*111320,x0=(-1.573381+1.555)*kx,z0=(47.228-47.207066)*110540,x1=(-1.561086+1.555)*kx,z1=(47.228-47.211098)*110540,l=Math.hypot(x1-x0,z1-z0),ux=(x1-x0)/l,uz=(z1-z0)/l,u=(x-x0)*ux+(z-z0)*uz,v=-(x-x0)*uz+(z-z0)*ux;return u>-70&&u<930&&v<150;};
    const r=e.r[0];
    for(let i=0;i<r.length;i++){
      const a=r[i],b=r[(i+1)%r.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);
      if(l<3||nord(a,b)||Math.hypot((a[0]+b[0])/2-q.x,(a[1]+b[1])/2-q.z)>330)continue;
      const tx=(b[0]-a[0])/l,tz=(b[1]-a[1])/l;let nx=-tz,nz=tx;
      if(!dans(r,(a[0]+b[0])/2+nx,(a[1]+b[1])/2+nz)){nx=-nx;nz=-nz;}
      const p=(d,o,y)=>[a[0]+tx*d+nx*o,y,a[1]+tz*d+nz*o];
      quad("plat",p(0,0,0),p(l,0,0),p(l,6,0),p(0,6,0),bois);
      quad("plat",p(0,6,-.35),p(l,6,-.35),p(l,6,0),p(0,6,0),0x6d5034);
      for(let d=1;d<l;d+=3.5){poutre(p(d,5.7,bas),p(d,5.7,0),.35,0x5d452e);poutre(p(d,.3,bas),p(d,5.7,-.3),.18,0x6d5034);
        poutre(p(d,5.8,0),p(d,5.8,1.05),.08,0x2b2e30);}
      poutre(p(0,5.8,1.05),p(l,5.8,1.05),.09,0x2b2e30);
    }
  }
})();

await souffle(48,'Bords de Loire…');
/* ---------- bord de Loire entre Gare Maritime et Médiathèque (d'après les vues aériennes) ---------- */
if(!L1)window.BITUME=()=>false;
export const LOIRE=!L1?{lampes:[],couronnes:[],rue:[]}:(function(){
  const kx=Math.cos(47.228*Math.PI/180)*111320,XZ=(la,lo)=>[(lo+1.555)*kx,-(la-47.228)*110540];
  const P0=XZ(47.207066,-1.573381),P1=XZ(47.211098,-1.561086);
  let ux=P1[0]-P0[0],uz=P1[1]-P0[1];{const l=Math.hypot(ux,uz);ux/=l;uz/=l;}
  /* repère du quai : u le long de la Loire depuis Gare Maritime, v vers le fleuve */
  const W=(u,v)=>[P0[0]+u*ux-v*uz,P0[1]+u*uz+v*ux];
  const P=(u,v,y)=>{const q=W(u,v);return[q[0],y,q[1]];};
  const loc=(x,z)=>{const dx=x-P0[0],dz=z-P0[1];return[dx*ux+dz*uz,-dx*uz+dz*ux];};
  const YU=Math.atan2(ux,uz);        // direction « le long »
  let graine=20261225;const hasard=()=>(graine=(graine*16807)%2147483647)/2147483647;
  const lampes=[];

  /* bord de l'eau, mesuré sur la carte */
  const bords=new Map();
  const bord=u=>{const k=Math.round(u);let v=bords.get(k);if(v===undefined){v=null;for(let t=28;t<140;t+=.25){const q=W(k,t);if(profEau(q[0],q[1])){v=t;break;}}bords.set(k,v);}return v;};
  /* écartement des voies */
  const voie=[];
  for(const ch of[gameState.aller,gameState.retour])for(let s=0;s<ch.L;s+=3){const q=ch.pt(s),[u,v]=loc(q.x,q.z);if(u<-60||u>1000||v<-40||v>60)continue;
    const k=Math.round(u/10),e=voie[k+10]||(voie[k+10]=[v,v]);e[0]=Math.min(e[0],v);e[1]=Math.max(e[1],v);}
  const rails=u=>{const k=Math.floor(u/10),f=u/10-k,a=voie[k+10]||[7,10],b=voie[k+11]||a;return[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f];};
  const profil=(pts,u)=>{if(u<=pts[0][0])return pts[0][1];for(let i=1;i<pts.length;i++)if(u<=pts[i][0]){const[a,b]=[pts[i-1],pts[i]];return a[1]+(b[1]-a[1])*(u-a[0])/(b[0]-a[0]);}return pts[pts.length-1][1];};
  /* axe de la rue côté Loire (voies de bus) : deux grandes droites raccordées par une courbe douce, sans à-coups */
  const AXE=[[60,29.45],[220,16.7],[300,15.8],[812,28.4],[860,29.6]];
  const vR=u=>{let t=0;for(let k=-30;k<=30;k+=5)t+=profil(AXE,u+k);return t/13;};
  /* ruban entre deux courbes v1(u) et v2(u) */
  function nappe(u0,u1,v1,v2,y,col,m="aire",pas=4){
    for(let u=u0;u<u1-.01;u+=pas){const w=Math.min(u1,u+pas),a=v1(u),b=v2(u),c=v2(w),d=v1(w);
      if(a===null||b===null||c===null||d===null||b<=a&&c<=d)continue;
      quad(m,P(u,a,y),P(u,Math.max(a,b),y),P(w,Math.max(d,c),y),P(w,d,y),typeof col==="function"?col(u):col);}
  }
  const rect=(u0,u1,v0,v1,y,col,m="lit")=>quad(m,P(u0,v0,y),P(u0,v1,y),P(u1,v1,y),P(u1,v0,y),col);
  const bloc=(u,v,y,larg,h,lon,col,angle=0,m="plat")=>{const q=W(u,v);bloc3(m,q[0],y,q[1],larg,h,lon,YU+angle,col);};   // lon le long du quai
  const barre=(a,b,e,col)=>poutre(P(...a),P(...b),e,col);

  /* ---- la rue, ses marquages et sa bordure ---- */
  const R=3.5,U0=104,U1=812;
  window.BITUME=(x,z)=>{const[u,v]=loc(x,z);return u>U0-2&&u<U1+2&&v>vR(u)-R-.3&&v<vR(u)+R+(u>188&&u<507||u>548&&u<566?9.6:.6);};
  nappe(U0,U1,u=>rails(u)[1]+1.7,u=>vR(u)-R,-.01,0x96938a);
  nappe(U0,U1,u=>vR(u)-R,u=>vR(u)+R,-.003,0x50545a,"route",3);
  for(const d of[-R+.3,R-.43])nappe(U0,U1,u=>vR(u)+d,u=>vR(u)+d+.13,.004,0xdcdcd4,"lit");
  for(let u=U0+2;u<U1-3;u+=7)nappe(u,u+3,a=>vR(a)-.075,a=>vR(a)+.075,.004,0xdcdcd4,"lit");
  
  const marque=(txt,u,v)=>{const q=W(u,v),t=panneau(txt,2.4,1.5,null,"#e8e8e0");
    t.rotation.set(-Math.PI/2,0,YU+Math.PI,"YXZ");t.rotation.set(-Math.PI/2,Math.atan2(-ux,-uz),0,"YXZ");t.position.set(q[0],.012,q[1]);gameState.scene.add(t);decors.push({g:t,c:{x:q[0],z:q[1]},R:260});};
  for(const u of[178,292,322,372,468,600,690])marque("BUS",u,vR(u));
  for(const u of[240,420,640])for(let k=0;k<6;k++){const a=u+k*2.4,v=vR(a)+1.3;barre([a,v-1,.01],[a+1.2,v,.01],.14,0xd9b82e);barre([a+1.2,v,.01],[a+2.4,v-1,.01],.14,0xd9b82e);}
  for(const u of[]){const v=vR(u);
    for(let d=-1.5;d<=1.5;d+=1)rect(u-2,u+2,v+d-.25,v+d+.25,.008,0xe6e6de);
    for(let d=rails(u)[0]-3.5;d<=rails(u)[1]+1;d+=1.2)rect(u-2,u+2,d-.3,d+.3,.055,0xe0dfd6);}
  rect(338,342,vR(340)+R,bord(340)-6,.003,0xb59a72,"aire");

  /* ---- arbres ---- */
  const troncs=[],houppiers=[],couronnes=[],verts=[0x41652d,0x4c7533,0x567f38,0x3c5c2a,0x648a3c];
  const arbre=(u,v,w=2.6,h=3)=>{const q=W(u,v);if(hauteurBati(q[0],q[1])||profEau(q[0],q[1])||surLigne(q[0],q[1],3.5))return;
    troncs.push({p:V(q[0],h/2,q[1]),w:.3,h,l:.3,c:0x6a5440});couronnes.push([q[0],h+w*.7,q[1],w]);
    houppiers.push({p:V(q[0],h+w*.62,q[1]),w,h:w*.86,l:w,r:hasard()*6,c:verts[hasard()*5|0]});
    for(let k=0;k<2;k++)houppiers.push({p:V(q[0]+(hasard()-.5)*w*1.1,h+w*(.35+hasard()*.5),q[1]+(hasard()-.5)*w*1.1),w:w*.62,h:w*.55,l:w*.62,r:hasard()*6,c:verts[hasard()*5|0]});};
  const buissons=[],buisson=(u,v,r,c)=>{const q=W(u,v);if(distVoie(q[0],q[1])<r+1.25){hasard();return;}buissons.push({p:V(q[0],r*.55,q[1]),w:r,h:r*.75,l:r,r:hasard()*6,c});};

  /* ---- voitures et car garés ---- */
  const caisses=[],vitres=[],toits=[],roues=[];
  const teintes=[0xf2f2ef,0xe4e4e2,0x6d7278,0x222428,0x9aa1a7,0xc0392b,0x2b5fa8,0xf4f4f2,0x3a4048,0x3f7d5a];
  function auto(u,v,cap,col,fourgon){   // cap : 0 le long du quai, PI/2 perpendiculaire
    const q=W(u,v),yaw=YU+cap,co=Math.cos(yaw),si=Math.sin(yaw);
    const at=(dx,y,dz,w,h,l,c)=>({p:V(q[0]+dx*co+dz*si,y,q[1]-dx*si+dz*co),w,h,l,r:yaw,c});
    caisses.push(at(0,.68,0,1.78,.62,fourgon?4.7:4.1,col));
    vitres.push(at(0,1.23,fourgon?1.15:-.25,1.6,.5,fourgon?1.3:2.1,0x1b2a35));
    toits.push(at(0,fourgon?1.45:1.52,fourgon?-.55:-.3,fourgon?1.8:1.62,fourgon?1:.1,fourgon?3.2:1.6,col));
    for(const x of[-.82,.82])for(const z of[-1.35,1.35])roues.push(at(x,.31,z,.24,.62,.62,0x141516));
  }
  const surRue=(u,v,d=3.4)=>{const q=W(u,v);return MONDE.rues.some(r=>{if(r[0]!==0)return false;const p=r.pts||(r.pts=lire(r[3]));
    for(let i=1;i<p.length;i++){const a=p[i-1],b=p[i],dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((q[0]-a[0])*dx+(q[1]-a[1])*dz)/(dx*dx+dz*dz||1)));if(Math.hypot(q[0]-a[0]-dx*t,q[1]-a[1]-dz*t)<d)return true;}return false;});};
  const libre=(u,v,d)=>{const q=W(u,v);return!hauteurBati(q[0],q[1])&&!profEau(q[0],q[1])&&!surRue(u,v,d);};

  /* ---- bande de stationnement entre la rue et la promenade ---- */
  const pied=u=>u>=112&&u<190,pont=u=>u>=505&&u<550;
  const vP=u=>Math.min(vR(u)+R+9.4,(bord(u)??90)-9);
  for(const[a,b]of[[190,505],[550,564]]){
    nappe(a,b,u=>vR(u)+R,vP,-.002,0x595c61,"route");
    nappe(a,b,u=>vR(u)+R,u=>vR(u)+R+.45,.012,0xc9c6bc,"lit");
    for(let u=a+1;u<b;u+=2.6){const v=vR(u)+R+.8;
      bloc(u,v-.55,.4,.14,.8,.14,0x2a2e31);
      if(Math.abs(u-340)>4)barre([u,v+.5,.012],[u+1.7,v+5,.012],.11,0xd4d4cc);}
  }
  for(let u=193;u<503;u+=3.1){if(Math.abs(u-340)<6||hasard()<.28)continue;auto(u,vR(u)+R+3.4,.36,teintes[hasard()*10|0],hasard()<.12);}
  for(const[a,b]of[[196,232],[252,300],[368,422],[466,500],[550,562]])
    for(let u=a;u<=b;u+=4.6){const v=vP(u)-1.2;arbre(u,v+(hasard()-.5),2.3+hasard()*.9,2.2);buisson(u+2.3,v,1.1,0x52753a);}

  /* ---- parking du car, près de Gare Maritime ---- */
  const dalle=(u0,u1,v0,v1,col,y=-.012)=>nappe(u0,u1,typeof v0==="function"?v0:()=>v0,typeof v1==="function"?v1:()=>v1,y,col,"route");
  dalle(-24,100,u=>Math.max(38,rails(u)[1]+9),u=>(bord(u)??120)-12.5,0x5d6065,-.031);
  for(const[dv,u0,u1]of[[16.5,-22,70],[23,-22,74],[35,-18,56],[41.5,-14,40]])
    for(let u=u0;u<u1;u+=2.75){const v=(bord(u)??120)-dv;if(v<36||!libre(u,v,3.6))continue;
      rect(u-1.45,u-1.29,v-2.5,v+2.5,-.018,0xe8e8e2);rect(u-1.37,u+1.37,v-2.56,v-2.42,-.018,0xe8e8e2);if(hasard()<.74&&(Math.abs(u-48)>10.5||Math.abs(v-((bord(48)??95)-29))>6.5))auto(u,v,Math.PI/2+(hasard()-.5)*.05,teintes[hasard()*10|0],hasard()<.08);}
  {const u=48,v=(bord(48)??95)-29,a=-.35,q=W(u,v),yaw=YU+a,co=Math.cos(yaw),si=Math.sin(yaw);   // le car de tourisme
    const b=(dz,y,w,h,l,c,dx=0)=>bloc3("plat",q[0]+dx*co+dz*si,y,q[1]-dx*si+dz*co,w,h,l,yaw,c);
    b(0,1.05,2.55,1.2,12,0xb53a2a);b(0,2.2,2.5,1.1,11.6,0x1d2b36);b(0,2.95,2.55,.42,12,0xc4432c);b(-3,3.25,1.8,.18,2.4,0xd8d8d2);b(0,1.5,2.58,.22,12.02,0xe9a92a);
    for(const z of[-4.2,3.3,4.6])for(const x of[-1.22,1.22])b(z,.5,.3,1,1,0x141516,x);}
  for(const[a,b]of[[-20,-4],[14,34],[50,72],[86,98]])for(let u=a;u<=b;u+=4.4){const v=(bord(u)??110)-9.5-hasard()*1.5;arbre(u,v,2.2+hasard()*1.3,1.8);buisson(u+2,v+1.4,1.2,hasard()<.3?0x8a6a3c:0x52753a);}

  {const u=48,v=(bord(48)??95)-29,q=W(u,v),yaw=YU-.35,co=Math.cos(yaw),si=Math.sin(yaw);   // l'emplacement du car, peint en jaune
    const B=(dx,dz)=>[q[0]+dx*co+dz*si,.03,q[1]-dx*si+dz*co];
    for(const[m,n]of[[[-2.3,-7.2],[2.3,-7.2]],[[2.3,-7.2],[2.3,7.2]],[[2.3,7.2],[-2.3,7.2]],[[-2.3,7.2],[-2.3,-7.2]]])poutre(B(...m),B(...n),.24,0xf2c53a);}
  {const bordP=u=>Math.max(38,rails(u)[1]+9);                 // bordure claire, entrées et panneaux P
    
    for(const[u,v]of[[-20,bordP(-20)+1],[40,bordP(40)+1],[96,bordP(96)+1]]){const q=W(u,v);poutre([q[0],0,q[1]],[q[0],3.8,q[1]],.16,0x4a5056);
      poser(panneau("P  GARE MARITIME",5.6,1.15,"#1d4f9c","#ffffff"),q[0],4.3,q[1],Math.atan2(ux,uz)+Math.PI/2);
      poser(panneau("P",1.5,1.5,"#1d4f9c","#ffffff"),q[0],5.7,q[1],Math.atan2(ux,uz));}}
  /* ---- la guinguette 40 Pieds ---- */
  const loin=u=>Math.min((bord(u)??70)-11.5,u<150?vR(u)+R+27:vR(u)+R+27-(u-150)*.42);
  nappe(112,190,u=>vR(u)+R,loin,-.002,0xb4a488);
  {const v=40,u=118.5;      // le conteneur blanc de 40 pieds et son inscription
    bloc(u,v,1.45,12.2,2.9,2.5,0xeceae4);bloc(u,v,2.97,12.3,.12,2.6,0x5b6066);
    for(let d=-5.6;d<=5.7;d+=.55)bloc(u+1.28,v+d,1.45,.09,2.7,.06,0xd5d3cc);
    const t=panneau("40 PIEDS",9,2.1,"#f4f3ee","#16181b"),q=W(u-1.3,v+.3);poser(t,q[0],1.6,q[1],Math.atan2(-ux,-uz));decors.push({g:t,c:{x:q[0],z:q[1]},R:420});}
  const auvent=(u,v,larg,lon,col,h=2.9)=>{bloc(u,v,h,larg,.16,lon,col);for(const i of[-1,1])for(const j of[-1,1])bloc(u+i*(lon/2-.3),v+j*(larg/2-.3),h/2,.14,h,.14,0x3d4246);};
  auvent(129,33,6.5,9,0xf1f0ea);bloc(130,30.6,1.1,1.6,2.2,7,0x2e3438);bloc(128,34.6,.55,.7,1.1,5,0x7a5a3a);      // bar et comptoir
  auvent(166,30,4,5,0xb4503c,2.6);bloc(166,29,1,1.8,2,3.6,0x6b4c34);
  auvent(155,39,3.2,4.5,0xf1f0ea,2.5);
  for(const[u,v]of[[134,42],[139,36],[143,47],[146,39],[150,33],[152,45],[160,36],[163,42],[170,34],[137,49]]){
    if(v>loin(u)-2)continue;const q=W(u,v);tour(q[0],q[1],1.45,.04,2.15,2.65,0xf3f2ec,8);bloc(u,v,1.1,.07,2.2,.07,0x555a5e);
    bloc(u,v,.72,.95,.08,.95,0x8d6a47);bloc(u,v,.36,.1,.72,.1,0x4a3a2a);
    for(const[du,dv]of[[-1,0],[1,0],[0,1]])bloc(u+du,v+dv,.24,.5,.48,.5,[0x2f7d8a,0xc9772f,0x8d6a47][hasard()*3|0]);
    lampes.push([q[0]+1.2,q[1]+1,2.8]);}
  for(let u=124;u<=184;u+=4.6+hasard()*2.4)arbre(u,vR(u)+R+2.2+hasard()*2.6,1.5+hasard()*1.7,1.5+hasard()*.8);
  for(let u=134;u<=176;u+=4+hasard()*3){const v=loin(u)-1.8-hasard()*2.4;arbre(u,v,1.6+hasard()*1.8,1.5+hasard()*.9);buisson(u+2.4,v+.8,1+hasard()*.6,0x4f7436);}
  for(let u=122;u<=188;u+=2.3){const v=loin(u)-.3;bloc(u,v,.3,.9,.6,1.3,hasard()<.5?0xb9b4a8:0x9d998f,hasard());}
  for(let u=190;u>=178;u-=2.4)bloc(u,vR(u)+R+2,.55,.12,1.1,2.2,0x6d4f35);
  {const u=105,v=52,a=.5;   // conteneur peint
    bloc(u,v,1.35,2.5,2.6,6.1,0x2b64b8,a);bloc(u,v,2.72,2.6,.12,6.2,0x23282e,a);
    const co=Math.cos(a),si=Math.sin(a);
    for(let k=0;k<14;k++){const d=(hasard()-.5)*5.4,c=hasard()<.5?1:-1;bloc(u+d*co+c*1.28*si,v-d*si+c*1.28*co,.5+hasard()*1.7,.06,.3+hasard()*.8,.4+hasard(),[0xe2458a,0x31b6a0,0xf0c33c,0xf4f4f0,0x7a3fb0][k%5],a);}}
  bloc(108,70,1.3,2.6,2.6,5.6,0x8b9298,.1);bloc(108,70,2.65,2.7,.14,5.7,0x50565c,.1);   // billetterie du navire-musée

  /* ---- promenade, piste, bande ocre et quai de pierre ---- */
  const vMin=u=>pied(u)?loin(u):u<112?(bord(u)??120)-12.5:u<190?loin(u):u<564?vP(u):vR(u)+R;
  const rive=d=>u=>{const b=bord(u);return b===null?null:b-d;};
  for(const[a,b]of[[-30,112],[112,190],[190,564]])nappe(a,b,vMin,rive(5.6),-.001,0xa8a498,"aire",3);
  for(const[a,b]of[[-30,564]]){
    nappe(a,b,u=>Math.max(vMin(u)+.2,(bord(u)??120)-9),rive(8.85),.003,0xe4e2d8,"lit",3);
    nappe(a,b,rive(5.6),rive(2.9),.002,u=>(u/3|0)%2?0xb28a55:0xa9834f,"parc",3);
    nappe(a,b,rive(2.9),rive(0),.004,0x9b968b,"aire",3);
  }
  const pierre=(a,b,col)=>{for(let u=a;u<b;u+=3){const w=Math.min(b,u+3),p=bord(u),q=bord(w);if(p===null||q===null||Math.abs(p-q)>5)continue;
    quad("plat",P(u,p,0),P(w,q,0),P(w,q+1.9,-2.55),P(u,p+1.9,-2.55),col(u));
    quad("plat",P(u,p+1.9,-2.55),P(w,q+1.9,-2.55),P(w,q+2.2,-2.85),P(u,p+2.2,-2.85),0x55584a);}};
  pierre(-30,564,u=>(u/3|0)%2?0x8f897c:0x87816f);
  for(let u=-28;u<564;u+=1.5){const b=bord(u);if(b===null)continue;bloc(u,b-.35,.12,.55,.24,1.15,(u/1.5|0)%3?0xa9a498:0x99948a);
    if((u/1.5|0)%2)barre([u,b-2.8,.014],[u,b-.7,.014],.09,0x6f6a60);
    if(hasard()<.16)buisson(u,b-3-hasard()*2,.35+hasard()*.3,0x7d7a3e);}
  for(let u=-20;u<560;u+=28){const b=bord(u);if(b!==null&&!pont(u)){const q=W(u,b-6.2);lampes.push([q[0],q[1],4.6]);}}

  /* ---- pontons, pieux d'amarrage et bateaux ---- */
  const pieux=[],pieu=(u,v,h=4.4)=>{const q=W(u,v);pieux.push({p:V(q[0],-2.85+h/2,q[1]),w:.34,h,l:.34,c:0x23272a});};
  const ponton=(u0,v0,u1,v1,larg,dessus)=>{   // tablier flottant, à fleur d'eau
    const n=Math.ceil((u1-u0)/6);
    for(let i=0;i<n;i++){const a=u0+(u1-u0)*i/n,b=u0+(u1-u0)*(i+1)/n,c=v0+(v1-v0)*i/n,d=v0+(v1-v0)*(i+1)/n,y=-2.15;
      quad("plat",P(a,c-larg/2,y),P(a,c+larg/2,y),P(b,d+larg/2,y),P(b,d-larg/2,y),dessus);
      for(const s of[-1,1])quad("plat",P(a,c+s*larg/2,-2.85),P(b,d+s*larg/2,-2.85),P(b,d+s*larg/2,y),P(a,c+s*larg/2,y),0x3b4044);
      if(i%2===0){pieu(a+1,c-larg/2-.45);pieu(a+1,c+larg/2+.45);}}
  };
  const passerelle=(ua,va,ub,vb,larg=1.8)=>{const ya=.08,yb=-2.12,du=ub-ua,dv=vb-va,l=Math.hypot(du,dv)||1,nu=-dv/l*larg/2,nv=du/l*larg/2;
    quad("plat",P(ua+nu,va+nv,ya),P(ua-nu,va-nv,ya),P(ub-nu,vb-nv,yb),P(ub+nu,vb+nv,yb),0x6c7277);
    for(const s of[-1,1]){barre([ua+s*nu,va+s*nv,ya+1],[ub+s*nu,vb+s*nv,yb+1],.1,0xb9bfc4);
      for(let t=0;t<=1.001;t+=.125)barre([ua+du*t+s*nu,va+dv*t+s*nv,ya+(yb-ya)*t],[ua+du*t+s*nu,va+dv*t+s*nv,ya+(yb-ya)*t+1],.07,0xb9bfc4);}};
  function bateau(u,v,lon,larg,coque,bande,cabine,angle=0){
    const c=Math.cos(angle),s=Math.sin(angle),q=(a,o,y)=>P(u+a*c-o*s,v+a*s+o*c,y),h=lon/2,l=larg/2;
    const c0=[[-h,-l],[h*.55,-l],[h,0],[h*.55,l],[-h,l]];
    for(let i=0;i<5;i++){const a=c0[i],b=c0[(i+1)%5];
      quad("plat",q(a[0]*.94,a[1]*.9,-2.85),q(b[0]*.94,b[1]*.9,-2.85),q(b[0],b[1],-1.75),q(a[0],a[1],-1.75),coque);
      quad("plat",q(a[0],a[1],-1.75),q(b[0],b[1],-1.75),q(b[0],b[1],-1.5),q(a[0],a[1],-1.5),bande);}
    for(const[i,j,k]of[[0,1,2],[0,2,3],[0,3,4]])tri("plat",q(c0[i][0],c0[i][1],-1.5),q(c0[j][0],c0[j][1],-1.5),q(c0[k][0],c0[k][1],-1.5),0xd9d7cf);
    if(cabine){const b=(a0,a1,o,y0,y1,col)=>{const pts=[[a0,-o],[a1,-o],[a1,o],[a0,o]];
        for(let i=0;i<4;i++){const m=pts[i],n=pts[(i+1)%4];quad("plat",q(m[0],m[1],y0),q(n[0],n[1],y0),q(n[0],n[1],y1),q(m[0],m[1],y1),col);}
        quad("plat",q(a0,-o,y1),q(a1,-o,y1),q(a1,o,y1),q(a0,o,y1),col);};
      b(-h*.7,h*.45,l*.78,-1.5,-.95,0xf3f3ef);b(-h*.68,h*.43,l*.76,-.95,-.25,0x24384a);b(-h*.75,h*.48,l*.86,-.25,-.02,0xf5f5f1);
      b(-h*.15,h*.15,l*.35,0,.45,0x2b64b8);}
  }
  const vb=(u,d)=>(bord(u)??50)+d;
  /* ponton à platelage rose et catamaran */
  ponton(200,vb(200,8),298,vb(298,8),3.8,0xb26c60);
  passerelle(240,vb(240,-.3),224,vb(224,7.2));
  bateau(208,vb(208,13),12,4.2,0xf1f1ec,0x2b64b8,true,.02);
  {const u=270,v=vb(270,14);
    for(const d of[-2.4,2.4])bateau(u,v+d,12,1.6,0xf4f4f0,0x3a4a5a,false,.05);
    rect(u-3.5,u+2.5,v-2.4,v+2.4,-1.45,0xe8e6de);bloc(u-1.5,v,-1.05,3.2,.8,3,0xf0efe9);bloc(u-1.5,v,-.9,3.25,.3,3.05,0x24384a);
    barre([u+1,v,-1.5],[u+1,v,13],.22,0xd9dadc);barre([u+1,v,.2],[u-5,v,.2],.16,0xd9dadc);barre([u+1,v,13],[u+6,v,-1.5],.05,0x6a7075);barre([u-4.6,v,.45],[u+.6,v,.45],.5,0x2f5d8a);}
  /* grand ponton de la navette avant le pont Anne-de-Bretagne */
  ponton(322,vb(322,8.5),396,vb(396,8.5),3.4,0xaa8a80);
  ponton(394,vb(394,9.5),468,vb(468,9.5),9,0x565c62);
  ponton(462,vb(462,12),466,vb(466,12),3,0x4a5056);
  nappe(461,465.5,u=>vb(463,13),u=>vb(463,27),-2.14,0x4a5056,"plat",2);
  for(const d of[13.5,20,26.5]){pieu(460.3,vb(463,d));pieu(466.2,vb(463,d));}
  for(const d of[16,25])bloc(463.2,vb(463,d),-1.8,.7,.7,.7,0xd9b32a);
  for(let u=398;u<462;u+=2){for(const d of[6,13])barre([u,vb(u,d),-2.15],[u,vb(u,d),-1.15],.07,0x9aa1a7);}
  for(const d of[6,13])barre([398,vb(398,d),-1.15],[460,vb(460,d),-1.15],.09,0x9aa1a7);
  bloc(399,vb(399,10),-1,3.4,2.3,6,0x8f969c);bloc(399,vb(399,10),.22,3.8,.16,6.4,0xd5d8da);
  passerelle(430,vb(430,-.3),412,vb(412,6.5),2.2);passerelle(340,vb(340,-.3),355,vb(355,7.6),1.4);
  bateau(424,vb(424,17.6),14,5,0xf3f4f2,0x1f78b4,true,.01);
  bateau(352,vb(352,12),6.5,2.4,0xf1f1ee,0x8a3030,false,.04);
  for(const u of[170,190,486,498]){pieu(u,vb(u,6),3.6);}
  for(const u of[398,430,462]){const q=W(u,vb(u,5.2));lampes.push([q[0],q[1],3]);}

  /* ---- le Maillé-Brézé, navire-musée : silhouette simplifiée, sans armement, sur son emprise de la carte ---- */
  {const A=[41,116],B=[163,68],L=Math.hypot(B[0]-A[0],B[1]-A[1]),du=(B[0]-A[0])/L,dv=(B[1]-A[1])/L,C=[(A[0]+B[0])/2,(A[1]+B[1])/2];
    const q=(t,o,y)=>P(C[0]+du*t-dv*o,C[1]+dv*t+du*o,y);            // t vers la proue, o en travers
    const forme=[[-63,3.4],[-52,5],[-34,6.2],[-4,6.4],[22,5.9],[42,4.4],[54,2.5],[64,.15]];
    const pontY=t=>t>-6?2.3+Math.max(0,t-30)*.028:.9,gris=0x8b949a,fonce=0x6c757c;
    const coupes=[-63,-58,-52,-46,-40,-34,-27,-20,-13,-6,-5.9,0,7,14,22,27,32,37,42,46,50,54,57,60,62,64],tranches=coupes.slice(1).map((b,i)=>[coupes[i],b]);
    const demi=t=>profil(forme,t);
    for(const[a,b]of tranches){const ya=pontY(a),yb=pontY(b),wa=demi(a),wb=demi(b);
      for(const s of[-1,1]){
        quad("plat",q(a,s*wa*.86,-2.85),q(b,s*wb*.86,-2.85),q(b,s*wb*.9,-2.15),q(a,s*wa*.9,-2.15),0x5a2723);
        quad("plat",q(a,s*wa*.9,-2.15),q(b,s*wb*.9,-2.15),q(b,s*wb,yb),q(a,s*wa,ya),gris);
        barre([C[0]+du*a-dv*s*wa,C[1]+dv*a+du*s*wa,ya+1],[C[0]+du*b-dv*s*wb,C[1]+dv*b+du*s*wb,yb+1],.08,0xc9ced2);}
      quad("lit",q(a,-wa,ya),q(a,wa,ya),q(b,wb,yb),q(b,-wb,yb),fonce);}
    quad("plat",q(-63,-3.4,-2.15),q(-63,3.4,-2.15),q(-63,3.4,.9),q(-63,-3.4,.9),gris);
    for(let t=-60;t<58;t+=3.4)for(const s of[-1,1]){const w=demi(t)*.985;bloc(C[0]+du*t-dv*s*w,C[1]+dv*t+du*s*w,-.5,.1,.3,.32,0x1c2226,Math.atan2(-dv,du));}
    const cap2=Math.atan2(-dv,du);    // cap du navire par rapport au quai
    const pave=(t,y,larg,h,lon,col,o=0)=>bloc(C[0]+du*t-dv*o,C[1]+dv*t+du*o,y+h/2,larg,h,lon,col,cap2);
    pave(-22,.9,8,2.6,30,0x98a1a7);pave(-46,.9,7,2.4,12,0x98a1a7);pave(4,2.3,8.6,2.7,18,0x98a1a7);
    pave(20,2.4,9,3.4,13,0xa2abb0);pave(22,5.8,7,2.4,8,0xa2abb0);pave(22,8.2,5,1,5,0x8b949a);
    for(const s of[-1,1]){pave(22,6.9,.1,.8,7.6,0x1c2a36,s*3.55);}pave(26.05,6.9,6.6,.8,.1,0x1c2a36);
    for(const t of[5,-19]){pave(t,t>0?5:3.5,3.6,4.6,5.2,0x9aa3a9);pave(t,t>0?9.6:8.1,3.8,.7,5.4,0x25292d);}
    const mature=(t,y0,y1)=>{const p=(o,d,y)=>[C[0]+du*(t+d)-dv*o,C[1]+dv*(t+d)+du*o,y];
      for(const[o,d]of[[-1.6,-1.6],[1.6,-1.6],[0,1.8]])barre(p(o,d,y0),p(o*.15,d*.15,y1),.22,0x737c83);
      barre(p(0,0,y1),p(0,0,y1+4),.14,0x737c83);barre(p(-3.4,0,y1-.6),p(3.4,0,y1-.6),.14,0x737c83);barre(p(-2,0,y1+1.6),p(2,0,y1+1.6),.1,0x737c83);};
    mature(14,5,19);mature(-9,3.5,15);
    for(const t of[-6,-32])for(const s of[-1,1]){pave(t,3.5,1.6,.9,5.5,0xe6e4dc,s*4.6);}                // canots
    const nom=panneau("D 627",5,2,null,"#f2f4f4"),p=q(40,-demi(40)-.12,.5);
    poser(nom,p[0],p[1],p[2],Math.atan2(du*uz+dv*ux,-(du*ux-dv*uz)));decors.push({g:nom,c:{x:p[0],z:p[2]},R:420});
    for(const t of[-50,-20,8,34]){const b=[C[0]+du*t+dv*demi(t),C[1]+dv*t-du*demi(t)],r=bord(b[0]);if(r!==null)barre([b[0],r-.3,.5],[b[0],b[1],.3],.09,0x35393c);}   // amarres
    {const t=-12,b=[C[0]+du*t+dv*demi(t),C[1]+dv*t-du*demi(t)],r=bord(b[0]-6);if(r!==null){const h=[b[0],b[1],1],bas=[b[0]-6,r-.4,.1];
      const n=[-(h[1]-bas[1]),h[0]-bas[0]],l=Math.hypot(...n);n[0]*=.8/l;n[1]*=.8/l;
      quad("plat",P(bas[0]+n[0],bas[1]+n[1],bas[2]),P(bas[0]-n[0],bas[1]-n[1],bas[2]),P(h[0]-n[0],h[1]-n[1],h[2]),P(h[0]+n[0],h[1]+n[1],h[2]),0x6c7277);
      for(const s of[-1,1])barre([bas[0]+s*n[0],bas[1]+s*n[1],bas[2]+1],[h[0]+s*n[0],h[1]+s*n[1],h[2]+1],.1,0xd8dbde);}}}

  /* ---- pont Anne-de-Bretagne : tablier peint et piles ---- */
  const axe=[[525,40],[536,72],[541,102],[551,190]].map(([u,v])=>W(u,v));
  trait(axe,10,.006,0x8f9296,"aire");
  for(const o of[-5,5])trait(axe,.3,.45,0x565b60,"plat",o);
  {let k=0;const teint=[0xc97b4a,0x4a8fa8,0xd4b24a,0x8a6aa8,0x5a9a6a];
    for(let v=52;v<180;v+=4.2){const u=profil([[40,525],[72,536],[102,541],[190,551]].map(([a,b])=>[a,b]),v);
      rect(u-3.6+hasard()*4,u+.6+hasard()*3,v,v+1.4+hasard()*2,.012,teint[k++%5]);}}
  for(const[u,v]of[[540,92],[546,146]]){bloc(u,v,-1.85,3.4,2.1,11,0x8d8a82,.02);bloc(u,v,-.75,3.8,.2,11.6,0xa9a59b,.02);}

  /* ---- mémorial de l'abolition de l'esclavage : esplanade, verrières, garde-corps, escalier, grands arbres ---- */
  const vM=u=>vR(u)+R+11.5;
  nappe(564,782,u=>vR(u)+R,vM,-.0015,0x8c8a70,"parc",3);
  nappe(564,782,vM,rive(.15),.006,0x8f918e,"aire",3);
  for(let u=568;u<778;u+=2.1){const b=bord(u);if(b===null)continue;
    for(let v=vM(u)+1.3;v<b-2.2;v+=1.7)if(hasard()<.2&&!(u>749&&u<771))rect(u,u+.5,v,v+.5,.016,hasard()<.5?0xa9d4df:0xcfe6ea);
    barre([u,b-.25,0],[u,b-.25,1.1],.09,0x4a5056);
    const c=bord(u+2.1);if(c!==null&&Math.abs(c-b)<4)for(const h of[1.1,.62])barre([u,b-.25,h],[u+2.1,c-.25,h],.07,0x5a6066);}
  for(let u=564;u<782;u+=3){const b=bord(u),c=bord(u+3);if(b===null||c===null||Math.abs(b-c)>5)continue;
    quad("plat",P(u,b+.02,.02),P(u+3,c+.02,.02),P(u+3,c+.02,-2.85),P(u,b+.02,-2.85),(u/3|0)%2?0x9d9c94:0x97968e);
    if(u>590&&u<740&&(u/3|0)%2)quad("plat",P(u+.3,b+.1,-.75),P(u+2.7,c+.1,-.75),P(u+2.7,c+.1,-1.9),P(u+.3,b+.1,-1.9),0x22282c);}
  {const v=vM(760)+4;      // l'escalier qui descend au mémorial
    rect(752,770,v,v+5.4,.02,0x2e3236);
    for(let k=0;k<11;k++)rect(753+k*.9,753.55+k*.9,v+.4,v+5,.03,[0xc2c1bb,0x8d8c86][k%2]);
    for(const o of[v,v+5.4]){barre([752,o,1.05],[770,o,1.05],.1,0x454b50);for(let u=752;u<=770;u+=3)barre([u,o,0],[u,o,1.05],.09,0x454b50);}
    barre([770,v,1.05],[770,v+5.4,1.05],.1,0x454b50);}
  for(let u=568;u<=750;u+=6.4){arbre(u+hasard(),vR(u)+R+3.2+hasard()*1.4,3.3+hasard()*1.3,3+hasard()*.8);arbre(u+3.2-hasard(),vR(u)+R+8+hasard()*1.6,3.4+hasard()*1.4,3.2+hasard());}
  for(let u=572;u<=746;u+=14){const q=W(u,vM(u)+6);lampes.push([q[0],q[1],3.4]);}

  /* ---- au-delà du mémorial : quai et végétation de rive ---- */
  for(const[a,b]of[[782,905]]){nappe(a,b,rive(5.6),rive(2.9),.002,0xae8752,"parc",3);nappe(a,b,rive(2.9),rive(0),.004,0x9b968b,"aire",3);pierre(a,b,u=>(u/3|0)%2?0x8f897c:0x87816f);}
  for(let u=784;u<880;u+=5.5){const b=bord(u);if(b!==null&&libre(u,b-6,3.5))arbre(u,b-6-hasard()*3,2.6+hasard()*1.4,2);}

  /* ---- massifs fleuris jaunes de part et d'autre des voies, îlots du rond-point ---- */
  const ilot=(u0,u1,v0,v1,col)=>{rect(u0,u1,v0-.18,v1+.18,.02,0xc8c5ba);rect(u0+.2,u1-.2,v0,v1,.035,col);};
  for(let u=798;u<840;u+=10){
    for(const v of[rails(u)[0]-3.2,rails(u)[1]+3]){if(surRue(u+4,v,2.4)||Math.abs(v-vR(u))<R+1)continue;ilot(u,u+8,v-.9,v+.9,0x7d7448);
      for(let d=.8;d<8;d+=1.35){const j=hasard()<.6;for(let m=0;m<(j?5:1);m++)buisson(u+d+(hasard()-.5)*.9,v+(hasard()-.5)*.9,j?.16+hasard()*.08:.45+hasard()*.2,j?0xd9b92a:0x5d7d38);}}}
  for(const s of[-1,1]){const pts=[],vc=18.5,uc=87.5,rb=s<0?3.4:3;
    for(let a=.12;a<=Math.PI-.12;a+=Math.PI/14){const u=uc-Math.cos(a)*9,v=vc+s*Math.sin(a)*9;pts.push(s<0?[u,Math.min(v,rails(u)[0]-2)]:[u,Math.max(v,rails(u)[1]+2)]);}
    for(let i=1;i<pts.length-1;i++)tri("parc",P(pts[0][0],pts[0][1],.012),P(pts[i][0],pts[i][1],.012),P(pts[i+1][0],pts[i+1][1],.012),0x8a8a4c);
    for(let k=0;k<12;k++){const u=81+hasard()*13,v=vc+s*(rb+hasard()*3.4);buisson(u,v,.4+hasard()*.5,[0x6a7a34,0xa08a4a,0x52753a][hasard()*3|0]);}}

  const feuillage=new THREE.MeshLambertMaterial({color:0xffffff}),peint=new THREE.MeshLambertMaterial({color:0xffffff}),boule=new THREE.IcosahedronGeometry(1,1);
  inst(BOITE,troncs,feuillage);inst(boule,houppiers,feuillage);inst(new THREE.IcosahedronGeometry(1,0),buissons,feuillage);
  inst(BOITE,caisses,peint);inst(BOITE,toits,peint);inst(BOITE,vitres,peint);inst(BOITE,roues,peint);
  inst(new THREE.CylinderGeometry(1,1,1,10),pieux,peint);
  /* la rue, pour la circulation et l'éclairage */
  const rue=[];for(let u=98;u<=812;u+=6)rue.push(W(u,vR(u)));
  return{lampes,couronnes,rue,W,loc};
})();

/* ---------- dépôts de Babinière et Dalby : rames garées ---------- */
const DALBY=point(5850,VOIE+40);
function garer(lots,cx,cz,R,mini,maxi,loin,ecart,dessin){
  let n=0;const pris=[];
  for(const v of lots){
    if(n>=maxi)break;
    let best=null;
    for(let i=1;i<v.length;i++){const a=v[i-1],b=v[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l>(best?best.l:mini))best={a,b,l};}
    if(!best)continue;
    const f=.25+(n*.19)%.5,x=best.a[0]+(best.b[0]-best.a[0])*f,z=best.a[1]+(best.b[1]-best.a[1])*f;
    if(Math.hypot(x-cx,z-cz)>R||surLigne(x,z,loin)||hauteurBati(x,z)||pris.some(p=>Math.hypot(p[0]-x,p[1]-z)<ecart))continue;
    pris.push([x,z]);n++;dessin(x,z,Math.atan2(best.b[0]-best.a[0],best.b[1]-best.a[1]),n);
  }
}
if(L1){const c=point(6150,VOIE-60);garer(MONDE.fer.map(lireCm),c.x,c.z,520,30,16,20,9,(x,z,yaw,n)=>{
  const col=[0x3f4a55,0x26303a,0x8a9298,0x2f4f6f][n%4];
  bloc3("plat",x,2.2,z,2.8,2.6,26,yaw,col);bloc3("plat",x,2.6,z,2.86,.8,24,yaw,0x141a1f);bloc3("plat",x,3.65,z,2.5,.35,25,yaw,0x6f777d);bloc3("plat",x,.6,z,2.4,.6,22,yaw,0x1b1d1f);
});}
/* verrières en bandes sur les toits du dépôt de Dalby */
if(L1)for(const[h,,code]of MONDE.bat){
  const r=lire(code),c=centre(r);if(aire(r)<700||Math.hypot(c[0]-DALBY.x,c[1]-DALBY.z)>240)continue;
  surfacePlane("plat",[r],h+.12,0x6f757a);
  let a=r[0],b=r[1],l=0;
  for(let i=0;i<r.length;i++){const p=r[i],q=r[(i+1)%r.length],d=Math.hypot(q[0]-p[0],q[1]-p[1]);if(d>l){l=d;a=p;b=q;}}
  const tx=(b[0]-a[0])/l,tz=(b[1]-a[1])/l,yaw=Math.atan2(tx,tz);
  for(let u=-60;u<=60;u+=11)for(let v=-60;v<=60;v+=3){
    const x=c[0]+tx*v-tz*u,z=c[1]+tz*v+tx*u;
    if([-1.4,1.4].every(e=>dans(r,x+tx*e,z+tz*e)))bloc3("plat",x,h+.3,z,2,.35,3.05,yaw,0xc3d0d8);
  }
}

/* ---------- passerelle piétonne près du dépôt de Dalby ---------- */
if(L1)(function(){
  const pts=[].concat(...MONDE.passer.map(lire)).filter((p,i,t)=>!i||Math.hypot(p[0]-t[i-1][0],p[1]-t[i-1][1])>.3),H=7.2;
  const autres=MONDE.fer.map(lireCm).concat(voies);
  const libre=(x,z)=>!surLigne(x,z,3)&&!autres.some(v=>v.some(p=>Math.abs(p[0]-x)<2.5&&Math.abs(p[1]-z)<2.5));
  const troncon=(a,b,ya,yb)=>{
    const l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(!l)return;const nx=-(b[1]-a[1])/l*1.2,nz=(b[0]-a[0])/l*1.2;
    quad("plat",[a[0]-nx,ya,a[1]-nz],[a[0]+nx,ya,a[1]+nz],[b[0]+nx,yb,b[1]+nz],[b[0]-nx,yb,b[1]-nz],0xa7a49c);
    for(const o of[-1,1]){const A=[a[0]+nx*o,a[1]+nz*o],B=[b[0]+nx*o,b[1]+nz*o];
      quad("plat",[A[0],ya-.45,A[1]],[B[0],yb-.45,B[1]],[B[0],yb,B[1]],[A[0],ya,A[1]],0x7c8589);
      poutre([A[0],ya+1.1,A[1]],[B[0],yb+1.1,B[1]],.09,0x3a4245);
      for(let d=0;d<l;d+=2){const f=d/l,x=A[0]+(B[0]-A[0])*f,z=A[1]+(B[1]-A[1])*f,y=ya+(yb-ya)*f;poutre([x,y,z],[x,y+1.1,z],.06,0x3a4245);}}
  };
  let reste=0;
  for(let i=1;i<pts.length;i++){
    const a=pts[i-1],b=pts[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);troncon(a,b,H,H);
    for(let d=0;d<l;d+=1){const x=a[0]+(b[0]-a[0])*d/l,z=a[1]+(b[1]-a[1])*d/l;if(++reste>13&&libre(x,z)){poutre([x,0,z],[x,H-.3,z],.7,0xb5b1a7);reste=0;}}
  }
  for(const[a,b]of[[pts[0],pts[1]],[pts[pts.length-1],pts[pts.length-2]]]){ // escaliers
    const l=Math.hypot(a[0]-b[0],a[1]-b[1]),f=[a[0]+(a[0]-b[0])/l*13,a[1]+(a[1]-b[1])/l*13];
    troncon(a,f,H,.1);poutre([a[0],0,a[1]],[a[0],H-.3,a[1]],.7,0xb5b1a7);
  }
})();
export function inst(geo,liste,m){
  if(geo.type==="IcosahedronGeometry")liste=liste.filter(e=>e.p.y>9||!ASPHALTE(e.p.x,e.p.z,Math.min(.9,e.w*.5))&&!surFerG(e.p.x,e.p.z,Math.min(2.4,e.w*.7)+.6));
  else liste=liste.filter(e=>!(e.w<.5&&e.h>1.2&&e.p.y<4&&surFerG(e.p.x,e.p.z,2)));
  if(!liste.length)return;
  const im=new THREE.InstancedMesh(geo,m,liste.length),o=new THREE.Object3D(),c=new THREE.Color();
  liste.forEach((e,i)=>{o.position.copy(e.p);o.rotation.set(0,e.r||0,0);o.scale.set(e.w,e.h,e.l);o.updateMatrix();im.setMatrixAt(i,o.matrix);im.setColorAt(i,c.set(e.c))});
  im.frustumCulled=false;gameState.scene.add(im);
}
