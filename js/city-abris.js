/* abris, garde-corps et panneaux des stations, posés là où la carte les relève (toutes les lignes sauf la 1, modelée à part) */
import {gameState} from "./state.js";
import {LIGNE_CHOISIE,L1} from "./lignes.js";
import {THREE} from "./outils.js";
import {MONDE,LIEUX} from "./donnees.js";
import {lire,cap} from "./city-trace.js";
import {quad,tri,bloc3,poutre,centre} from "./textures.js";
import {panneau,poser} from "./city-batiments.js";
import {enRoute} from "./city-voies.js";

const NOIR=0x1c2523,LAME=0x33413d,FOND=0x111816,VITRE=0xb9d4cc,SARCELLE="#0f5f60",METAL=0x9aa1a4;

/* chaque toit de la carte posé sur un quai : sa voie, sa place le long d'elle, ses bords proche (f) et loin (b) */
export const ABRIS=L1?[]:MONDE.toits.map(code=>{
  const r=lire(code),c=centre(r);let ch=null,v=null;
  for(const k of[gameState.aller,gameState.retour]){const p=k.proche(c[0],c[1],8);if(p&&(!v||p.d<v.d)){ch=k;v=p;}}
  if(!v||v.d>7.5)return null;
  const o=ch.pt(v.s),a=ch.pt(v.s-2),e=ch.pt(v.s+2),n=Math.hypot(e.x-a.x,e.z-a.z)||1,tx=(e.x-a.x)/n,tz=(e.z-a.z)/n;
  const l=r.map(p=>[(p[0]-o.x)*tx+(p[1]-o.z)*tz,-(p[0]-o.x)*tz+(p[1]-o.z)*tx]),d=l.map(p=>p[0]),t=l.map(p=>p[1]),cd=Math.sign(t.reduce((x,y)=>x+y,0));
  const f=Math.min(...t.map(Math.abs)),b=Math.max(...t.map(Math.abs)),mil=(Math.min(...d)+Math.max(...d))/2;
  if(f>5)return null;
  return{code,ch,s:v.s+mil,sA:(gameState.aller.proche(c[0],c[1],20)||v).s,cd,L:Math.max(...d)-Math.min(...d),f,b};
}).filter(a=>a);
/* le toit de cette rame de quai est-il dessiné ici ? */
export const abriPose=code=>(LIEUX.toitsModeles||[]).some(([x,z,r])=>{const c=centre(lire(code));return Math.hypot(c[0]-x,c[1]-z)<r;})||ABRIS.some(a=>a.code===code)||(LIEUX.halles||[]).some(h=>{const c=centre(lire(code)),p=gameState.aller.proche(c[0],c[1],20);return p&&p.s>h.s0&&p.s<h.s1;});
/* du bord des rails au dos de l'abri : la largeur du quai, faute de contour sur la carte */
export function largeurQuai(ch,s0,s1,cd,nom,sens){
  const q=(LIEUX.quais||{})[nom];if(q)return q[sens==="A"?0:1];
  const l=ABRIS.filter(a=>a.ch===ch&&a.cd===cd&&a.s>s0-4&&a.s<s1+4).map(a=>a.b);
  return Math.max(3.9,Math.min(5.4,...l.length?[Math.max(...l)+.45]:[4.1]));
}

const TEX=new Map();
/* panneau de station : le nom en blanc sur vert canard, puis les lignes et leurs directions sur fond blanc */
function enseigne(nom,dest){
  const cle=nom+"|"+dest;
  if(!TEX.has(cle)){const c=document.createElement("canvas");c.width=384;c.height=148;const x=c.getContext("2d"),h=dest.length>1?34:46;
    x.fillStyle="#1b2624";x.fillRect(0,0,384,148);x.fillStyle=SARCELLE;x.fillRect(6,6,372,64);x.fillStyle="#fff";x.fillRect(6,70,372,72);
    x.textBaseline="middle";x.fillStyle="#fff";x.textAlign="center";let t=46;do{x.font="700 "+t+"px 'Barlow Condensed',Arial";t-=2;}while(x.measureText(nom).width>352);x.fillText(nom,192,40);
    x.textAlign="left";dest.forEach(([n,ou],i)=>{const y=(dest.length>1?90:106)+i*34;x.fillStyle=n===3?"#2581c4":"#e30613";x.fillRect(16,y-h/2+3,h-6,h-6);x.fillStyle="#fff";x.font="700 "+(h-12)+"px Arial";x.textAlign="center";x.fillText(n,16+(h-6)/2,y+1);
      x.textAlign="left";x.fillStyle="#16201c";x.font="600 "+(h-8)+"px 'Barlow Condensed',Arial";x.fillText(ou,22+h,y+1,320-h);});
    TEX.set(cle,new THREE.CanvasTexture(c));}
  const g=new THREE.PlaneGeometry(2.1,.81),m=new THREE.MeshBasicMaterial({map:TEX.get(cle)}),a=new THREE.Mesh(g,m),b=new THREE.Mesh(g,m);b.rotation.y=Math.PI;b.position.z=-.06;a.add(b);return a;
}
let cadran=null;
export function horloge(){
  if(!cadran){const c=document.createElement("canvas");c.width=c.height=128;const x=c.getContext("2d");x.fillStyle="#20282a";x.beginPath();x.arc(64,64,62,0,7);x.fill();x.fillStyle="#f6f6f2";x.beginPath();x.arc(64,64,54,0,7);x.fill();
    x.strokeStyle="#15191a";for(let i=0;i<12;i++){const a=i*Math.PI/6;x.lineWidth=i%3?3:6;x.beginPath();x.moveTo(64+44*Math.cos(a),64+44*Math.sin(a));x.lineTo(64+51*Math.cos(a),64+51*Math.sin(a));x.stroke();}
    x.lineWidth=7;x.beginPath();x.moveTo(64,64);x.lineTo(64+28*Math.cos(-.5),64+28*Math.sin(-.5));x.stroke();x.lineWidth=5;x.beginPath();x.moveTo(64,64);x.lineTo(64,22);x.stroke();cadran=new THREE.CanvasTexture(c);}
  const g=new THREE.CircleGeometry(.36,20),m=new THREE.MeshBasicMaterial({map:cadran,transparent:true}),a=new THREE.Mesh(g,m),b=new THREE.Mesh(g,m);b.rotation.y=Math.PI;b.position.z=-.05;a.add(b);return a;
}
/* repère local, droit, d'un objet long de moins de 20 m : d le long de la voie, l en s'en éloignant */
export function repere(ch,s,cd){
  const o=ch.pt(s),a=ch.pt(s-2),e=ch.pt(s+2),n=Math.hypot(e.x-a.x,e.z-a.z)||1,tx=(e.x-a.x)/n,tz=(e.z-a.z)/n,yaw=cap({x:tx,z:tz});
  const en=(d,l,y)=>[o.x+tx*d-tz*l*cd,o.y+y,o.z+tz*d+tx*l*cd];
  return{en,yaw,face:yaw-cd*Math.PI/2,bloc:(d,l,y,w,h,L,col)=>{const p=en(d,l,y);bloc3("plat",p[0],p[1],p[2],w,h,L,yaw,col);}};
}
/* paroi à lames horizontales, visible des deux côtés */
function lames(en,a,b,y0,y1){
  quad("plat",en(...a,y0),en(...b,y0),en(...b,y1),en(...a,y1),FOND);
  const vx=Math.abs(b[0]-a[0])>Math.abs(b[1]-a[1])?[0,.045]:[.045,0];
  for(let y=y0+.03;y<y1-.05;y+=.15)quad("plat",en(a[0]-vx[0],a[1]-vx[1],y),en(b[0]-vx[0],b[1]-vx[1],y),en(b[0]+vx[0],b[1]+vx[1],y+.09),en(a[0]+vx[0],a[1]+vx[1],y+.09),LAME);
}
/* verrière à deux pans, faîte en travers de la voie : verre et petits bois */
function verriere(en,w,y0,y1,l0,l1){
  const n=3;
  for(const c of[-1,1]){
    quad("verre",en(c*w,l0,y0),en(0,l0,y1),en(0,l1,y1),en(c*w,l1,y0),VITRE);
    for(let i=0;i<=n;i++){const l=l0+(l1-l0)*i/n;poutre(en(c*w,l,y0),en(0,l,y1),.05,NOIR);}
    for(const k of[0,.5])poutre(en(c*w*(1-k),l0,y0+(y1-y0)*k),en(c*w*(1-k),l1,y0+(y1-y0)*k),.05,NOIR);
  }
  poutre(en(0,l0,y1),en(0,l1,y1),.07,NOIR);
  for(const l of[l0,l1])tri("verre",en(-w,l,y0),en(w,l,y0),en(0,l,y1),VITRE);
}
/* modèle courant : caisson noir-vert à lames, toit plat débordant, verrière surélevée au milieu, enseigne au sommet (photos de 2024 et 2026) */
function abriLames(a,nom,dest,groupe,central){
  const{en,yaw,face,bloc}=repere(a.ch,a.s,a.cd),L=a.L,m=L/2,b=central?(a.f+a.b)/2:a.b,f=a.f+.15,arr=central?a.b-.15:b,w=1.55;
  for(const c of[-1,1]){lames(en,[c*m,b],[c*w,b],.45,2.5);lames(en,[c*m,central?a.f+.5:f+.55],[c*m,arr],.45,2.5);
    bloc(c*(m+w)/2,(f+arr)/2,2.6,arr-f+.35,.1,m-w+.15,NOIR);
    for(const d of[m,(m+w)/2,w])poutre(en(c*d,b,.34),en(c*d,b,2.6),.08,NOIR);
    for(const d of[m,w])poutre(en(c*d,f+.3,.34),en(c*d,f+.3,2.6),.07,NOIR);
    if(central)for(const d of[m,w])poutre(en(c*d,arr-.3,.34),en(c*d,arr-.3,2.6),.07,NOIR);}
  /* au milieu, le pignon pointu monte jusqu'à la verrière */
  lames(en,[-w,b],[w,b],.45,2.6);tri("plat",en(-w,b,2.6),en(w,b,2.6),en(0,b,3.6),central?NOIR:LAME);
  verriere(en,w,2.65,3.6,f-.05,arr+.05);verriere(en,.8,3.45,4,f+.35,arr-.35);
  for(const l of[f-.05,arr+.05])poutre(en(-w,l,2.65),en(w,l,2.65),.08,NOIR);
  for(const c of[-.75,.75])poutre(en(c,(f+arr)/2,3.5),en(c,(f+arr)/2,4.15),.05,NOIR);
  poser(enseigne(nom,dest),...en(0,(f+arr)/2,4.5),face,groupe);
  for(const c of central?[-1,1]:[-1]){                      // de chaque côté du mur sur un quai central
    const l=k=>b+c*k;
    for(const d of[-.55,.95]){bloc(d,l(.36),.8,.42,.07,1.3,0x9c4a2a);bloc(d,l(.13),1.12,.06,.5,1.3,0x9c4a2a);}
    bloc(.2,l(.36),.56,.3,.42,2.6,FOND);
    bloc(-(m+w)/2,l(.07),1.6,.05,1.3,1.1,0x2a3331);bloc(-(m+w)/2,l(.11),1.6,.03,1.12,.94,0xdfe6dd);        // le plan du réseau
    bloc((w+m)/2,l(.4),1.3,.62,1.92,.85,0x161d1c);bloc((w+m)/2,l(.73),1.72,.03,.36,.5,0x5d7377);           // le distributeur
  }
}
/* centre-ville : toit fin gris clair, montants de métal, parois de verre, banc sombre (photos de 2020 et 2022) */
function abriVerre(a,sombre){
  const{en,bloc}=repere(a.ch,a.s,a.cd),m=a.L/2,b=a.b-.12,f=a.f+.45,col=sombre?NOIR:METAL;
  bloc(0,(a.f+a.b)/2,2.82,a.b-a.f+.3,.09,a.L+.3,sombre?NOIR:0xc6cac8);bloc(0,(a.f+a.b)/2,2.74,a.b-a.f,.05,a.L,sombre?FOND:0x8f9697);
  for(const d of[-m+.15,0,m-.15])poutre(en(d,b,.34),en(d,b,2.75),.09,col);
  for(const d of[-m+.15,m-.15]){poutre(en(d,f,.34),en(d,f,2.75),.08,col);quad("verre",en(d,b,.5),en(d,f+.5,.5),en(d,f+.5,2.5),en(d,b,2.5),0x8fc4b8);}
  quad("verre",en(-m+.15,b,.5),en(m-.15,b,.5),en(m-.15,b,2.5),en(-m+.15,b,2.5),0x8fc4b8);
  bloc(0,b-.35,.8,.42,.08,a.L*.55,0x2b2f31);for(const d of[-1,1])bloc(d*a.L*.22,b-.35,.57,.34,.42,.08,0x2b2f31);
}
/* longue couverture sans murs, posée sur une file de poteaux (Le Cardo, terminus de Pont-Rousseau) */
function couverture(a,nom,dest,groupe){
  const pt=(d,l,y)=>{const p=a.ch.pt(a.s+d,a.cd*l,y);return[p.x,p.y,p.z];},m=a.L/2,mil=(a.f+a.b)/2+.25,n=Math.round(a.L/7.5);
  for(let i=0;i<n;i++){const d0=-m+a.L*i/n,d1=-m+a.L*(i+1)/n;
    quad("plat",pt(d0,a.f,3.42),pt(d0,a.b,3.3),pt(d1,a.b,3.3),pt(d1,a.f,3.42),0xb9bfbf);
    quad("plat",pt(d0,a.f,3.28),pt(d0,a.b,3.16),pt(d1,a.b,3.16),pt(d1,a.f,3.28),0x6d7577);
    for(const[l,y]of[[a.f,3.35],[a.b,3.23]])poutre(pt(d0,l,y),pt(d1,l,y),.17,0x39444a);
    for(let k=1;k<4;k++){const d=d0+(d1-d0)*k/4;poutre(pt(d,a.f,3.24),pt(d,a.b,3.12),.07,0x4a565b);}}
  for(let i=0;i<=n;i++){const d=-m+.3+(a.L-.6)*i/n;poutre(pt(d,mil,.34),pt(d,mil,3.2),.15,0x39444a);poutre(pt(d,a.f,3.25),pt(d,a.b,3.13),.12,0x39444a);
    poutre(pt(d,mil,2.5),pt(d,a.f+.25,3.2),.07,0x39444a);}
  for(const d of[-m*.62,0,m*.62]){const r=repere(a.ch,a.s+d,a.cd);
    poser(enseigne(nom,dest),...r.en(0,a.f+.55,2.66),r.yaw,groupe);
    r.bloc(3.2,mil+.45,.8,.42,.07,2,0x9c4a2a);for(const e of[-.8,.8])r.bloc(3.2+e,mil+.45,.57,.34,.42,.08,NOIR);}
  const r=repere(a.ch,a.s+m*.3,a.cd);r.bloc(0,mil+.5,1.3,.62,1.92,.85,0x161d1c);
}
/* barrière noire à croisillons, au dos du quai */
function barriere(ch,cd,l,s0,s1,libre){
  const pt=(s,y)=>{const p=ch.pt(s,cd*l,y);return[p.x,p.y,p.z];},fin=(a,b,e)=>quad("plat",a,b,[b[0],b[1]+e,b[2]],[a[0],a[1]+e,a[2]],NOIR);
  for(let s=s0;s+1.9<=s1;s+=1.9){const m=pt(s+.95,0);if(!libre(s+.95)||enRoute(m[0],m[2],.4))continue;
    fin(pt(s,.5),pt(s+1.9,.5),.05);fin(pt(s,1.27),pt(s+1.9,1.27),.07);fin(pt(s,.5),pt(s+1.9,1.27),.045);fin(pt(s,1.27),pt(s+1.9,.5),.045);
    poutre(pt(s,.34),pt(s,1.38),.07,NOIR);poutre(pt(s+1.9,.34),pt(s+1.9,1.38),.07,NOIR);}
}
/* tout ce que porte un quai */
export function equiper({ch,cd,s0,s1,dehors,nom,sens,central,groupe,rang}){
  const tronc=LIGNE_CHOISIE.n===2&&rang>0&&rang<8,vers=sens==="A"?["Orvault Grand Val","Marcel Paul"]:["Gare de Pont-Rousseau","Neustrie"];
  const dest=[[LIGNE_CHOISIE.n,vers[0]]];if(tronc)dest.push([3,vers[1]]);
  const ici=a=>{if(ch===gameState.aller)return a.sA;const c=centre(lire(a.code)),v=ch.proche(c[0],c[1],20);return v?v.s:-1e9;};
  const siens=ABRIS.filter(a=>central?ici(a)>s0-6&&ici(a)<s1+6:a.ch===ch&&a.cd===cd&&a.s>s0-6&&a.s<s1+6);
  for(const a of siens){
    if(a.L>19)couverture(a,nom,dest,groupe);
    else if(a.L>8)abriLames(a,nom,dest,groupe,central);
    else abriVerre(a,central);
  }
  const ville=(LIEUX.ouverts||[]).includes(nom);
  if(!central&&!ville)barriere(ch,cd,dehors-.12,s0+1,s1-1,s=>!siens.some(a=>Math.abs(a.s-s)<a.L/2+.9));
  /* le nom sur un petit panneau, aux deux bouts du quai */
  const l=central?dehors/2+.75:dehors-.5;
  for(const s of[s0+5,s1-9]){if(siens.some(a=>Math.abs(a.s-s)<a.L/2+1.2))continue;const r=repere(ch,s,cd),p=r.en(0,l,0);if(enRoute(p[0],p[2],.3))continue;
    poutre(r.en(0,l,.34),r.en(0,l,2.7),.08,NOIR);poser(panneau(nom,1.5,.34,SARCELLE,"#ffffff"),...r.en(0,l,2.9),r.yaw,groupe);}
  /* en ville, le distributeur se dresse seul sur le quai */
  if(ville&&!(LIEUX.halles||[]).some(h=>h.nom===nom)&&siens.length&&siens[0].L<8){const r=repere(ch,siens[0].s+siens[0].L/2+2.2,cd);r.bloc(0,siens[0].b-.4,1.35,.6,2,.9,0x1b3330);
    const t=repere(ch,siens[0].s-siens[0].L/2-1.4,cd),q=siens[0].b-.6;poutre(t.en(0,q,.34),t.en(0,q,3.05),.09,NOIR);poser(enseigne(nom,dest),...t.en(0,q,3.4),t.yaw,groupe);}
}
/* grande halle d'une station : trois bandes de tôle ondulée le long des voies, les deux de côté relevées vers l'extérieur ; les poteaux percent le toit */
export function halle(h,groupe){
  const ch=gameState.aller,P=(s,e,y)=>{const p=ch.pt(s,e,y);return[p.x,p.y,p.z];};
  const toit=(s0,s1,e0,y0,e1,y1)=>{const n=Math.round((s1-s0)/.84),pas=(s1-s0)/n;
    for(let i=0;i<n;i++){const a=s0+i*pas,b=a+pas,panneau4=Math.floor(i/n*4)!==Math.floor((i+1)/n*4),clair=i%13===6;
      const o=i%2?.09:0,q=i%2?0:.09;
      quad("plat",P(a,e0,y0+o),P(a,e1,y1+o),P(b,e1,y1+q),P(b,e0,y0+q),clair?0xe3ebe8:i%2?0xb9bfc1:0xa9b0b3);
      quad("plat",P(a,e0,y0+o-.12),P(a,e1,y1+o-.12),P(b,e1,y1+q-.12),P(b,e0,y0+q-.12),clair?0x9fb0ac:i%2?0x4e5659:0x3c4447);
      if(panneau4||!i)poutre(P(i?b:a,e0,y0-.2),P(i?b:a,e1,y1-.2),.2,0x39423f);}
    poutre(P(s1,e0,y0-.2),P(s1,e1,y1-.2),.2,0x39423f);
    for(const[e,y]of[[e0,y0],[(e0+e1)/2,(y0+y1)/2],[e1,y1]])for(let s=s0;s<s1-.1;s+=(s1-s0)/8)poutre(P(s,e,y-.2),P(s+(s1-s0)/8,e,y-.2),.17,0x39423f);};
  const{s0,s1,gauche,milieu,droite}=h;
  toit(s0,s1,droite[0],5.4,droite[1],6.1);toit(s0,s1,gauche[1],5.4,gauche[0],6.1);toit(milieu[2],milieu[3],milieu[0],4.75,milieu[1],4.75);
  const TUBE=0xb4bcc0;let k=0;
  for(const[e0,e1]of[droite,[gauche[1],gauche[0]]]){const c=Math.sign(e1-e0);
    for(let i=0;i<8;i++)for(const u of[.55,5.1]){const s=s0+2+(s1-s0-4)*i/7,e=e0+c*u,haut=[10.4,9.1,9.8,8.6][k++%4],p=P(s,e,0);if(enRoute(p[0],p[2],0))continue;
      poutre(P(s,e,.3),P(s,e,5.8),.2,TUBE);poutre(P(s,e,5.8),P(s,e,haut),.08,0xcfd5d7);}
    for(const f of[.12,.5,.88]){const s=s0+(s1-s0)*f,r=repere(ch,s,1),e=e0+c*1.7;
      poser(panneau(h.nom,2.4,.62,"#1f3b33","#ffffff"),...r.en(0,e,3.75),r.yaw,groupe);for(const d of[-.9,.9])poutre(r.en(0,e+d,4.05),r.en(0,e+d,5.35),.04,0x39423f);
      if(f!==.5)poser(horloge(),...r.en(0,e+c*1.75,3.75),r.yaw,groupe);}}
}
