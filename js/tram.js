/* modèles des rames : Citadis, TFS, Incentro, CAF */
import {gameState} from "./state.js";
import {LIGNE_CHOISIE,L1,cleLigne} from "./lignes.js";
import {THREE,V} from "./outils.js";
import {LRAME,cap,versRetour} from "./city-trace.js";
import {mat,laque,verre,boite} from "./textures.js";

/* ---------- la rame ---------- */
const ymm=[[-264.5,-177.5],[-174.5,-119.5],[-116.5,-44.5],[-41.5,41.5],[44.5,116.5],[119.5,174.5],[177.5,264.5]];
export const MODS=ymm.map(([a,b],i)=>({a:(a+264.5)*.087,b:(b+264.5)*.087,len:(b-a)*.087,bogie:i!==1&&i!==5,portes:i%2===0}));
const NEZ=2.0;

export function toile(w,h,f){const c=document.createElement("canvas");c.width=w;c.height=h;f(c.getContext("2d"),w,h);const t=new THREE.CanvasTexture(c);t.anisotropy=4;return t;}
function hexa(x,cx,cy,r){x.beginPath();for(let i=0;i<6;i++){const a=Math.PI/3*i;x.lineTo(cx+r*Math.cos(a),cy+r*Math.sin(a))}x.closePath();x.fill();}
const texNez=new Map();
const uneFois=(cle,f)=>{let t=texNez.get(cle);if(!t)texNez.set(cle,t=f());return t;};
const afficher=dest=>/^\d  /.test(dest)?dest:LIGNE_CHOISIE.n+"  "+dest;   // « 3  Neustrie » porte déjà son numéro
export function texFace(arriere,dest){return uneFois(['face',arriere,dest].join('|'),()=>texFaceNeuve(arriere,dest));}
function texFaceNeuve(arriere,dest){return toile(512,620,(x,w,h)=>{
  const Y=m=>h-(m-.25)/3.05*h;
  x.fillStyle="#eef0ee";x.fillRect(0,0,w,h);
  x.fillStyle="#123f34";x.fillRect(0,Y(1.55),w,h-Y(1.55));
  x.fillStyle="#0c1013";x.beginPath();x.moveTo(34,Y(1.55));x.lineTo(70,Y(2.9));x.quadraticCurveTo(256,Y(3.2),442,Y(2.9));x.lineTo(478,Y(1.55));x.closePath();x.fill();
  const gr=x.createLinearGradient(60,Y(3),420,Y(1.6));gr.addColorStop(0,"#34505f");gr.addColorStop(.5,"#17232b");gr.addColorStop(1,"#22343f");
  x.fillStyle=gr;x.beginPath();x.moveTo(62,Y(1.65));x.lineTo(92,Y(2.62));x.quadraticCurveTo(256,Y(2.8),420,Y(2.62));x.lineTo(450,Y(1.65));x.closePath();x.fill();
  x.strokeStyle="#4fe39a";x.lineWidth=13;x.beginPath();x.moveTo(72,Y(2.92));x.quadraticCurveTo(256,Y(3.22),440,Y(2.92));x.stroke();
  x.fillStyle="#ffc14d";x.font="700 40px 'Barlow Condensed',Arial";x.textAlign="center";x.fillText(afficher(dest),256,Y(2.72)+14,330);
  x.strokeStyle="#000";x.lineWidth=7;x.beginPath();x.moveTo(300,Y(1.62));x.lineTo(205,Y(2.35));x.stroke();
  x.fillStyle="#0c1013";x.fillRect(16,Y(1.4),480,Y(.85)-Y(1.4));
  x.fillStyle="#f1dfe0";
  for(let j=0;j<4;j++)for(let i=0;i<17;i++){const cx=66+i*24+(j%2)*12;if(cx>450)continue;hexa(x,cx,Y(1.31)+j*25,4+7*Math.abs(cx-256)/200);}
  x.fillStyle=arriere?"#ff3b30":"#fffbe8";for(const cx of[34,478])for(const m of[1.25,1.1,.97]){x.beginPath();x.arc(cx,Y(m),9,0,7);x.fill();}
  x.fillStyle="#0c1013";x.fillRect(0,Y(.42),w,h-Y(.42));
});}
/* joue blanche : avantADroite indique le sens de lecture */
function texJoue(avantADroite){return uneFois('joue|'+avantADroite,()=>texJoueNeuve(avantADroite));}
function texJoueNeuve(avantADroite){return toile(256,620,(x,w,h)=>{
  const Y=m=>h-(m-.25)/3.05*h,X=u=>avantADroite?u*w:(1-u)*w;
  const poly=(c,p)=>{x.fillStyle=c;x.beginPath();p.forEach(q=>x.lineTo(X(q[0]),Y(q[1])));x.closePath();x.fill()};
  poly("#eef0ee",[[0,.25],[1,.25],[1,3.3],[0,3.3]]);
  poly("#123f34",[[0,.25],[.42,.25],[.08,2.5],[0,2.5]]);
  poly("#0c1013",[[.3,1.75],[.92,1.75],[.8,2.85],[.14,2.85]]);
  poly("#0c1013",[[0,.25],[1,.25],[1,.42],[0,.42]]);
  x.fillStyle="#111";x.font="700 46px 'Barlow Condensed',Arial";x.textAlign="center";x.fillText("405",X(.68),Y(.75));
});}
const prof=[[.25,1.62],[.55,1.95],[.95,2.0],[1.4,1.85],[1.9,1.55],[2.45,1.15],[2.9,.72],[3.15,.42],[3.3,.14]];
function surface(lignes,cols,f,m){
  const v=[],uv=[],idx=[];
  for(let j=0;j<lignes;j++)for(let i=0;i<cols;i++){const r=f(i,j);v.push(r[0],r[1],r[2]);uv.push(r[3],r[4]);}
  for(let j=0;j<lignes-1;j++)for(let i=0;i<cols-1;i++){const a=j*cols+i,b=a+1,c=a+cols,d=c+1;idx.push(a,c,b,b,c,d);}
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(v,3));g.setAttribute("uv",new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
  m.side=THREE.DoubleSide;return new THREE.Mesh(g,m);
}
function nez(arriere,dest){
  const g=new THREE.Group(),vv=y=>(y-.25)/3.05,larg=y=>1.2-.07*Math.max(0,(y-1.5)/1.8);
  const fond=(y,d,u)=>-d*(1-.42*Math.pow(Math.abs(u),2.6));
  g.add(surface(prof.length,17,(i,j)=>{const u=i/8-1,[y,d]=prof[j];return[u*larg(y),y,fond(y,d,u),(1-u)/2,vv(y)]},new THREE.MeshPhongMaterial({map:texFace(arriere,dest),specular:0x555555,shininess:60,userData:{pbr:"tramBody"}})));
  for(const c of[1,-1]){
    g.add(surface(prof.length,6,(i,j)=>{const t=i/5,[y,d]=prof[j],zf=fond(y,d,1);return[c*(larg(y)+.04*Math.sin(t*Math.PI)),y,zf*t,c>0?t:1-t,vv(y)]},new THREE.MeshPhongMaterial({map:texJoue(c>0),specular:0x444444,shininess:40,userData:{pbr:"tramBody"}})));
  }
  g.add(surface(2,17,(i,j)=>{const u=i/8-1;return[u*larg(3.3),3.3,j?0:fond(3.3,.14,u),0,0]},new THREE.MeshPhongMaterial({color:0xeef0ee,userData:{pbr:"tramBody"}})));
  boite(g,2.3,.1,1.4,0,.42,-.7,0x14181b);
  return g;
}

/* ---------- toits et pantographes, aux cotes des maquettes au 1/87 (y vers l'arrière, longueur, largeur, hauteur en mm) ---------- */
const U=.087;                                             // 1 mm de maquette = 87 mm réels
/* ouïes d'un coffre : neuf fentes sur le dessus et sur chaque flanc, en une seule pièce */
const OUIES=(()=>{
  const v=[],n=[],uv=[],id=[];
  const fente=(p,q)=>{const k=v.length/3;p.forEach(a=>{v.push(...a);n.push(...q);uv.push(0,0);});id.push(k,k+1,k+2,k,k+2,k+3);};
  for(let i=0;i<9;i++){const a=-.44+i*.1,b=a+.045;
    fente([[-.4,.54,b],[.4,.54,b],[.4,.54,a],[-.4,.54,a]],[0,1,0]);
    fente([[.506,-.3,b],[.506,-.3,a],[.506,.3,a],[.506,.3,b]],[1,0,0]);fente([[-.506,-.3,a],[-.506,-.3,b],[-.506,.3,b],[-.506,.3,a]],[-1,0,0]);}
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(v,3));g.setAttribute("normal",new THREE.Float32BufferAttribute(n,3));g.setAttribute("uv",new THREE.Float32BufferAttribute(uv,2));g.setIndex(id);return g;
})();
function coffre(g,w,h,l,bas,z,c,creux){boite(g,w,h,l,0,bas+h/2,z,c);
  if(h>.18){const o=new THREE.Mesh(OUIES,mat(creux));o.scale.set(w,h,l);o.position.set(0,bas+h/2,z);g.add(o);}}
const TOIT_CIT={C:[[-16.3,13,17,2.9],[-4.4,8,14,2.1],[6.5,11,16,2.5],[16.4,6,12,1.7],[27.3,13,17,2.9]],
  P:[[-26.4,13,17,2.9],[-14.5,8,14,2.1],[-3.6,11,16,2.5],[6.3,6,12,1.7],[17.2,13,17,2.9],[29,7.8,14,2.1]],
  M:[[-31.9,13,17,2.9],[-20,8,14,2.1],[-9.1,11,16,2.5],[.8,6,12,1.7],[11.7,13,17,2.9],[23.6,8,14,2.1],[33.7,9.4,16,2.5]],
  S:[[-17.9,13,17,2.9],[14,8,14,2.1]]};
/* demi-pantographe : châssis sur isolateurs, bras, bielle, fourche et archet ; il touche le fil, à 5,55 m */
function pantographe(g,z,bas){
  const c=0x26292c,tige=(x0,y0,z0,x1,y1,z1,e)=>{const m=boite(g,e,Math.hypot(x1-x0,y1-y0,z1-z0),e,(x0+x1)/2,(y0+y1)/2,z+(z0+z1)/2,c);m.quaternion.setFromUnitVectors(V(0,1,0),V(x1-x0,y1-y0,z1-z0).normalize());};
  for(const s of[-1,1]){boite(g,.06,.06,1.22,s*.45,bas+.16,z,c);boite(g,.96,.06,.08,0,bas+.16,z+s*.5,c);for(const q of[-1,1])boite(g,.09,.14,.09,s*.45,bas+.07,z+q*.45,0x7d4a35);}
  const y0=bas+.2,yg=y0+(5.5-y0)*.47;
  tige(0,y0,-.43,0,yg,.52,.1);tige(.16,y0,-.17,.05,yg-.09,.48,.04);boite(g,.34,.07,.07,0,yg,z+.52,c);
  for(const s of[-1,1]){tige(s*.13,yg,.52,s*.3,5.44,-.17,.045);boite(g,1.5,.04,.06,0,5.53,z-.17+s*.14,0x3b3f42);tige(s*.74,5.53,-.17,s*.86,5.33,-.17,.05);boite(g,.05,.04,.34,s*.3,5.49,z-.17,c);}
}
var PORTES=false;
function creerRame(detail,dest){
  const rame={mods:[],soufflets:[],vantaux:[],nez:[],groupe:new THREE.Group()};
  MODS.forEach((m,i)=>{
    const g=new THREE.Group(),av=i===0,ar=i===6;
    let L=m.len,dz=0;if(av){L-=NEZ;dz=NEZ/2}if(ar){L-=NEZ;dz=-NEZ/2}
    const z0=dz-L/2,z1=dz+L/2;
    boite(g,2.3,.16,L,0,.45,dz,0x2b2f33);
    boite(g,2.4,.12,L,0,3.02,dz,0xeef0ee);for(const c of[-1,1])boite(g,.22,.2,L,c*1.06,3.15,dz,0xf1f2ef);
    for(const[y,ln,w,h]of TOIT_CIT[av||ar?"C":i===3?"M":m.portes?"P":"S"])coffre(g,w*U,h*U,ln*U,3.08,(ar?-y:y)*U,0x8f969b,0x4a5257);
    for(const c of[-1,1]){
      boite(g,.1,.24,L,c*1.16,2.86,dz,0x0c1013);
      boite(g,.08,.18,L,c*1.17,3.06,dz,0xeef0ee);
      /* travées : portes ou baies */
      const trous=m.trous;
      let z=z0;
      const paroi=(a,b)=>{if(b-a<.05)return;const c0=(a+b)/2,l=b-a;
        boite(g,.09,.95,l,c*1.17,.8,c0,laque);
        boite(g,.03,1.42,l,c*1.18,2.02,c0,verre);
        const n=Math.max(1,Math.round(l/1.35));for(let k=0;k<=n;k++)boite(g,.07,1.45,.09,c*1.17,2.02,a+.045+k*(l-.09)/n,0x0c1013);};
      for(const t of trous){
        paroi(z,t-.72);z=t+.72;
        if(detail||PORTES){
          for(const f of[-1,1]){const v=new THREE.Group();v.position.set(c*1.19,0,t+f*.36);
            boite(v,.04,2.3,.7,0,1.58,0,verre);
            for(const zz of[-.34,.34])boite(v,.06,2.34,.05,0,1.58,zz,0x0c1013);
            for(const yy of[.43,1.3,2.73])boite(v,.06,.07,.72,0,yy,0,0x0c1013);
            g.add(v);rame.vantaux.push({v,z:t+f*.36,f,c});}
        }else{boite(g,.04,2.3,1.4,c*1.19,1.58,t,verre);for(const zz of[-.72,0,.72])boite(g,.06,2.34,.06,c*1.19,1.58,t+zz,0x0c1013);}
        boite(g,.2,.06,1.44,c*1.2,.4,t,0x9aa3a7);
      }
      paroi(z,z1);
    }
    if(detail){
      boite(g,.62,.02,L-.2,0,.54,dz,0xc7a577);
      for(const{z,d}of m.rangs){
        for(const c of[-1,1]){
          boite(g,.74,.42,.5,c*.74,.74,z,0x343a40);
          boite(g,.76,.09,.52,c*.74,.99,z,0xd9bb8c);boite(g,.68,.04,.42,c*.74,1.05,z,0x1c2437);
          boite(g,.76,.8,.08,c*.74,1.42,z+.25*d,0xd9bb8c);
          for(const x of[-.18,.18])boite(g,.3,.62,.03,c*.74+x,1.45,z+.2*d,0x1c2437);
        }
      }
      for(let z=z0+.35;z<z1;z+=2.1)for(const c of[-.4,.4]){boite(g,.05,1.3,.05,c,1.2,z,0xc9d0d3);boite(g,.055,1.15,.055,c,2.4,z,0xc47a48);}
    }
    if(m.bogie){const zb=av?.9:ar?-.9:0;boite(g,1.9,.32,2.2,0,.27,zb,0x17191b);
      for(const x of[-.75,.75])for(const z of[-.7,.7]){const r=new THREE.Mesh(new THREE.CylinderGeometry(.31,.31,.12,14),mat(0x3a3d40));r.rotation.z=Math.PI/2;r.position.set(x,.33,zb+z);g.add(r);}
      for(const c of[-1,1])boite(g,.08,.36,2.6,c*1.17,.3,zb,laque);}
    if(i===1)pantographe(g,0,3.08);
    if(av||ar){
      const n=nez(ar,dest);n.position.z=av?z0:z1;if(ar)n.rotation.y=Math.PI;g.add(n);rame.nez.push(n);
      boite(g,2.3,2.5,.06,0,1.75,av?z0+.25:z1-.25,0x20262a).visible=!detail;
    }
    rame.mods.push(g);rame.groupe.add(g);
  });
  for(let i=0;i<6;i++){const s=new THREE.Group();
    boite(s,2.08,.1,1,0,.5,0,0x2b2f33);boite(s,2.1,.12,1,0,3.05,0,0x1c1f22);
    for(const c of[-1,1])for(let k=0;k<4;k++)boite(s,k%2?.12:.22,2.55,.25,c*(k%2?1.08:1.04),1.77,-.375+k*.25,0x1c1f22);
    rame.soufflets.push(s);rame.groupe.add(s);}
  for(const g of[...rame.mods,...rame.soufflets])g.userData.dessin=g.children.slice();   // remplacé par tram-citadis.js
  gameState.scene.add(rame.groupe);return rame;
}
/* ---------- la flotte : Citadis, TFS, Incentro, CAF (dimensions reprises des maquettes au 1/87) ---------- */
const serrer=(v,m=0,M=1)=>Math.max(m,Math.min(M,v)),ROUE=new THREE.CylinderGeometry(.31,.31,.12,14);
export const INFOS={
  citadis:{nom:"Citadis",num:"405",fiche:"7 caissons · 46 m"},
  tfs:{nom:"TFS",num:"302",fiche:"3 voitures · 39 m · années 1980"},
  incentro:{nom:"Incentro (Bombardier)",num:"361",fiche:"5 caissons · 36 m"},
  caf:{nom:"CAF Urbos 3",num:"387",fiche:"5 caissons · 38 m"}};
const PARC=LIGNE_CHOISIE.parc;   // en circulation, dans l'ordre où l'on en voit passer
export const TYPES_PARC=Object.keys(INFOS).filter(t=>PARC.includes(t));

/* ---- Citadis : on complète la description des caissons existants ---- */
MODS.forEach((m,i)=>{
  let L=m.len,dz=0;if(i===0){L-=NEZ;dz=NEZ/2}if(i===6){L-=NEZ;dz=-NEZ/2}
  /* portes et banquettes du modèle (modeles/citadis) ; la moitié arrière est l'avant retourné */
  const z0=dz-L/2,z1=dz+L/2,sg=i>3?-1:1,k=i>3?6-i:i,xs=[-.82,-.47,.47,.82];
  const trous=[[.0155,2.8355],[],[-1.932,1.932],[]][k].map(z=>z*sg),rangs=[[[1.11,1],[1.74,-1]],[[-1.16,1],[-.54,-1],[.54,1],[1.16,-1]],[],[[-1.16,1],[-.54,-1],[.54,1],[1.16,-1]]][k].map(([z,d])=>({z:z*sg,d:d*sg,xs,h:.14}));
  Object.assign(m,{z0,z1,trous,rangs,h:Math.min(2.5,m.len*.35),bout:i===0?"av":i===6?"ar":null,sol:()=>-.2,large:.1});
});

/* ---- les trois autres, en millimètres de maquette ---- */
const T3={
tfs:{W:13.2,top:35,gap:12,nl:24,yPlaf:2.95,toit:3.26,ordre:[["M",1],["R",1],["M",-1]],
  k:{M:{len:160,cab:1,doors:[[-50.5,9],[1,16],[55,16]],wins:[[-44,-27],[-25.5,-8.5],[11,27.5],[29,45],[65,76.5]],z:[20.6,33],
        rows:[[-39.3,1],[-14,-1],[15.9,1],[40,-1],[67.8,1],[78.7,-1]],xs:()=>[-.89,-.45,.89],allee:()=>.2,bog:[-35,86],haut:()=>true},
     R:{len:106,doors:[[-25.5,15],[25.5,15]],wins:[[-49.5,-35.5],[-16,-.9],[.9,16],[35.5,49.5]],z:[20.6,33],bas:[15.5,29],
        rows:[[-38.2,-1],[-12.6,1],[12.5,-1],[38,1]],xs:y=>Math.abs(y)>20?[-.83,.83]:[-.89,.45,.89],allee:y=>Math.abs(y)<17?-.2:0,bog:[],haut:y=>Math.abs(y)>34}}},
incentro:{W:13.8,top:32,gap:4.5,nl:30,yPlaf:2.68,toit:3.42,ordre:[["C",1],["S",1],["M",1],["S",-1],["C",-1]],
  k:{C:{len:96,cab:1,doors:[[-8,15]],wins:[[2,22.5],[24,45]],z:[15,29.4],rows:[[7,1],[19,-1],[31,1],[41,-1]],bog:[24],centre:[-8,13,36]},
     S:{len:80,pont:1,doors:[[23,17]],wins:[[-36,-14],[-12,12]],z:[15,29.4],rows:[[-31,1],[-20,-1],[-6,1],[5,-1]],bog:[],centre:[-25.5,0,23]},
     M:{len:46,doors:[],wins:[[-19,-1],[1,19]],z:[15,29.4],rows:[[-11,1],[11,-1]],bog:[0],centre:[0]}}},
caf:{W:13.8,top:32,gap:8,nl:27,yPlaf:2.68,toit:3.4,ordre:[["C",1],["S",1],["M",1],["S",-1],["C",-1]],
  k:{C:{len:84,cab:1,doors:[[-6,17]],paires:[[5,19,20.5,34.5]],z:[15.8,29.4],rows:[[8,1],[19,-1],[28,1],[37,-1]],bog:[20],centre:[-6,14,32]},
     S:{len:96,pont:1,doors:[[-33.5,17],[33,17]],paires:[[-17,-1.5,0,15]],z:[15.8,29.4],rows:[[-14,1],[-3,-1],[7,1],[16,-1]],bog:[],centre:[-33.5,0,33]},
     M:{len:46,doors:[],paires:[[-17,-.5,1,17]],z:[15.8,29.4],rows:[[-11,1],[11,-1]],bog:[0],centre:[0]}}}};
for(const d of Object.values(T3))for(const k of Object.values(d.k))if(k.paires)k.wins=k.paires.flatMap(p=>[[p[0],p[1]],[p[2],p[3]]]);

/* les caissons d'un type, de l'avant vers l'arrière */
function caissons(t){
  const d=T3[t];let a=0;
  return d.ordre.map(([nom,sg])=>{
    const k=d.k[nom],len=k.len*U,debut=k.cab?-k.len/2+d.nl:-k.len/2,za=sg*debut*U,zb=sg*k.len/2*U;
    const m={a,b:a+len,len,k,nom,sg,bogie:!k.pont,h:Math.min(4.6,len*.33),bout:k.cab?(sg>0?"av":"ar"):null,z0:Math.min(za,zb),z1:Math.max(za,zb),debut,
      trous:k.doors.map(([y])=>sg*y*U),rangs:k.rows.map(([y,face])=>({z:sg*y*U,d:-face*sg,xs:k.xs&&k.xs(y).map(x=>x*sg)})),allee:z=>k.allee?sg*k.allee(z/U*sg):0,
      sol:z=>k.haut&&k.haut(z/U*sg)?.38:0};
    a+=len+d.gap*U;return m;
  });
}

/* ---- textures peintes (coordonnées en millimètres de maquette) ---- */
function trace(x,pts){x.beginPath();pts.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.closePath();}
function poly(x,c,pts){x.fillStyle=c;trace(x,pts);x.fill();}
function rr(x,a,b,z0,z1,r=0){r=Math.min(r,(b-a)/2,(z1-z0)/2);x.beginPath();x.moveTo(a+r,z0);x.lineTo(b-r,z0);x.quadraticCurveTo(b,z0,b,z0+r);x.lineTo(b,z1-r);x.quadraticCurveTo(b,z1,b-r,z1);
  x.lineTo(a+r,z1);x.quadraticCurveTo(a,z1,a,z1-r);x.lineTo(a,z0+r);x.quadraticCurveTo(a,z0,a+r,z0);x.closePath();}
function aplat(x,c,a,b,z0,z1,r){x.fillStyle=c;rr(x,a,b,z0,z1,r);x.fill();}
function disque(x,c,y,z,r){x.fillStyle=c;x.beginPath();x.arc(y,z,r,0,7);x.fill();}
function trou(x,f){x.save();x.globalCompositeOperation="destination-out";x.fillStyle="#000";f();x.fill();x.restore();}

function peindreFlanc(x,t,k){
  const d=T3[t],y0=k.cab?-k.len/2+d.nl:-k.len/2,y1=k.len/2,libres=[];
  let cur=y0;for(const[p,w]of k.doors){libres.push([cur,p-w/2]);cur=p+w/2;}libres.push([cur,y1]);
  aplat(x,t==="caf"?"#f6f7f5":"#f1f2ef",y0-1,y1+1,0,40);
  const arches=k.bog.flatMap(b=>[b-9,b+9]);
  if(t==="tfs"){
    for(const[a,b]of libres){aplat(x,"#3b3f45",a,b,2.35,8.8);aplat(x,"#d6d9d5",a+.6,b-.6,9.6,12.2,.4);aplat(x,"#9da3a0",a+.6,b-.6,9.6,10.2,.2);aplat(x,"#3aa535",a,b,18.3,19.7);}
    if(k.cab){const a=20;poly(x,"#3aa535",[[a-4,18.4],[a+5,17.2],[a+13,15],[a+19,12.6],[a+16,12.4],[a+9,14.6],[a+1,16.9],[a-9,18.4]]);}
    for(const[s,e]of k.wins){const[z0,z1]=k.bas&&Math.abs(s+e)<20?k.bas:k.z;aplat(x,"#141619",s-.6,e+.6,z0-.6,z1+.6,1.9);trou(x,()=>rr(x,s,e,z0,z1,1.6));aplat(x,"#141619",s,e,z1-3.4,z1-2.8);}
    for(const[p,w]of k.doors)if(w>12)for(let j=0;j<5;j++)aplat(x,"#8d938f",p-4+1.7*j,p-3.2+1.7*j,33.8,34.7,.3);
    for(const b of k.bog){poly(x,"#33373c",[[b-10,3],[b+10,3],[b+9,8.2],[b-9,8.2]]);for(const s of[-7,7])trou(x,()=>{x.beginPath();x.arc(b+s,1.4,4.4,0,7);});}
  }else if(t==="incentro"){
    for(const[a,b]of libres){aplat(x,"#121417",a+(a===y0&&k.cab?0:1.4),b-1.4,13.9,30.6);aplat(x,"#3fb52f",a,b,12.3,13.7);aplat(x,"#34383e",a,b,2.35,7);}
    for(const[s,e]of k.wins)trou(x,()=>rr(x,s,e,15,29.4,1.4));
    for(const a of arches){const p=f=>[[a-7.2*f,2.35],[a+7.2*f,2.35],[a+5.6*f,10.4*f],[a+3.6*f,11.8*f],[a-3.6*f,11.8*f],[a-5.6*f,10.4*f]];poly(x,"#121417",p(1));poly(x,"#4c5158",p(.76));}
    if(k===d.k.S){const p=23;x.strokeStyle="#3fb52f";x.lineWidth=1.3;x.lineCap="round";x.beginPath();
      x.moveTo(p-35,17.2);x.bezierCurveTo(p-28,21,p-14,21.5,p-7,17);x.bezierCurveTo(p-2,13.5,p+2,9.5,p+7.6,6.2);x.stroke();}
  }else{
    for(const[a,b]of libres){aplat(x,"#35a93a",a,b,12.5,14);aplat(x,"#6d737b",a,b,2.35,8.3);}
    for(const q of k.paires){aplat(x,"#101215",q[0]-1.2,q[3]+1.2,14.6,31,1.4);}
    for(const[s,e]of k.wins)trou(x,()=>rr(x,s,e,15.8,29.4,1.1));
    for(const a of arches){const p=f=>[[a-7.2*f,2.4],[a+7.2*f,2.4],[a+6.2*f,6.6*f+.9],[a+4.4*f,8.4*f],[a-4.4*f,8.4*f],[a-6.2*f,6.6*f+.9]];poly(x,"#6d737b",p(1));poly(x,"#3d4147",p(.82));}
    if(k===d.k.S){const a=-23;x.fillStyle="#35a93a";x.beginPath();x.moveTo(a,14.6);x.bezierCurveTo(a+8,23,a+30,26,a+44,18.6);x.bezierCurveTo(a+30,22,a+12,21,a,14.6);x.fill();}
  }
  for(const[p,w]of k.doors)trou(x,()=>rr(x,p-w/2,p+w/2,4.9,t==="tfs"?33.2:t==="caf"?31:30.6,.6));
}
const texFlancs={};
function texFlanc(t,nom,sg,c){
  const cle=t+nom+sg+c;if(texFlancs[cle])return texFlancs[cle];
  const d=T3[t],k=d.k[nom],debut=k.cab?-k.len/2+d.nl:-k.len/2,z0=Math.min(sg*debut,sg*k.len/2),z1=Math.max(sg*debut,sg*k.len/2),L=z1-z0,H=d.top-2.35;
  const w=Math.min(1024,Math.round(L*7)),h=Math.round(H*7);
  const tex=toile(w,h,x=>{
    const kx=w/L,ky=h/H,al=(c>0?-1:1)*sg*kx,be=c>0?z1*kx:-z0*kx;
    x.setTransform(al,0,0,-ky,be,h+2.35*ky);peindreFlanc(x,t,k);
    x.setTransform(1,0,0,1,0,0);
    const num={incentro:["C",4.5],caf:["C",8]}[t];
    if(num&&nom===num[0]){x.fillStyle="#14171b";x.font="700 "+Math.round(3*ky)+"px 'Barlow Condensed',Arial";x.textAlign="center";x.textBaseline="middle";x.fillText(INFOS[t].num,al*num[1]+be,h-(9.6-2.35)*ky);}
  });
  return texFlancs[cle]=tex;
}

/* ---- les nez : vus de face (x, hauteur) et de côté (distance depuis la pointe, hauteur) ---- */
const vitreNez=x=>{const g=x.createLinearGradient(-9,32,7,14);g.addColorStop(0,"#3b5767");g.addColorStop(.5,"#152029");g.addColorStop(1,"#24384a");return g;};
function faceAvant(x,t,arriere){
  const W=T3[t].W,feu=(y,z,c,r)=>{disque(x,"#22262b",y,z,r*.62);disque(x,c==="p"?(arriere?"#ff3b30":"#fffbe8"):c,y,z,r*.5);};
  aplat(x,"#f4f5f2",-W-1,W+1,0,40);
  if(t==="tfs"){
    aplat(x,"#3b3f45",-W,W,0,7);
    poly(x,"#141619",[[-9.5,35],[9.5,35],[9.5,18.2],[8,15.6],[4,14.2],[-4,14.2],[-8,15.6],[-9.5,18.2]]);
    poly(x,vitreNez(x),[[-6.1,16.8],[6.1,16.8],[6.1,30],[5,31.2],[-5,31.2],[-6.1,30]]);
    for(const s of[-1,1])poly(x,"#22343f",[[s*7.2,17],[s*8.9,17],[s*8.6,33.6],[s*7.2,33.6]]);
    for(const s of[-1,1]){feu(s*5,12.3,"p",1.9);feu(s*5.6,9.4,"#f29a1d",1.9);feu(s*3.4,9.4,"#c0262d",1.9);feu(s*10,5.8,"#c0262d",1.9);}
    wiper(x,1.8,14.4,-4.4,23);return[-5.4,5.4,32.4,34,"#e8c53a"];
  }
  if(t==="incentro"){
    aplat(x,"#34383e",-W,W,0,6.6);
    poly(x,"#121417",[[-11,34.6],[11,34.6],[11.2,18],[9,14.4],[-9,14.4],[-11.2,18]]);
    poly(x,"#121417",[[-11.6,14.4],[11.6,14.4],[11,11],[-11,11]]);
    poly(x,vitreNez(x),[[-8.6,16.2],[8.6,16.2],[9.4,19],[9.2,28.6],[7.6,30.6],[-7.6,30.6],[-9.2,28.6],[-9.4,19]]);
    for(const s of[-1,1]){feu(s*10,12.8,"#c0262d",1.6);feu(s*8.3,12.8,"#f29a1d",1.5);feu(s*6.6,12.8,"p",1.5);feu(s*8.8,9.2,"#c0262d",1.5);}
    wiper(x,2.4,14.8,-5.2,24.5);return[-6.5,6.5,31.6,33.6,"#f2c53a"];
  }
  aplat(x,"#6d737b",-W,W,0,4.5);
  poly(x,"#101215",[[-7.8,34],[7.8,34],[10,23],[9.2,15.4],[7,14.6],[-7,14.6],[-9.2,15.4],[-10,23]]);
  poly(x,"#2c3036",[[-10.6,15],[-6.8,15],[-4.6,11],[4.6,11],[6.8,15],[10.6,15],[9.2,9.6],[6,8.6],[-6,8.6],[-9.2,9.6]]);
  poly(x,vitreNez(x),[[-8.2,16],[8.2,16],[9,22],[7,30],[-7,30],[-9,22]]);
  for(const s of[-1,1]){feu(s*8.8,13.6,"#c0262d",1.5);feu(s*7.6,12.2,"p",1.6);feu(s*5.9,11.9,"p",1.5);}
  wiper(x,2.6,14.6,-4.6,24);return[-5.6,5.6,30.8,32.6,"#ff8c1a"];
}
function wiper(x,a,b,c,d){x.strokeStyle="#000";x.lineWidth=.7;x.beginPath();x.moveTo(a,b);x.lineTo(c,d);x.stroke();}
function faceCote(x,t){
  aplat(x,"#f4f5f2",-3,40,0,40);
  if(t==="tfs"){
    aplat(x,"#3b3f45",-3,40,0,7);
    aplat(x,"#141619",7.5,21.2,18.3,32.2,2);aplat(x,vitreNez(x),8.2,20.5,19,31.5,1.6);
    poly(x,"#3aa535",[[1,35],[24,35],[24,33.8],[15,32.9],[7,30],[4,27],[1,27]]);
    poly(x,"#3aa535",[[1,18.6],[6,15],[12,15.6],[17,17.4],[24,18.3],[24,19.7],[14,19.7],[9,18.2],[1,20.5]]);
  }else if(t==="incentro"){
    aplat(x,"#34383e",-3,40,0,6.6);
    poly(x,"#121417",[[15.6,14.4],[30.2,14.4],[30.2,31.2],[19,31.2],[15.6,24]]);
    poly(x,vitreNez(x),[[17,16],[28.4,16],[28.4,29.6],[20,29.6],[17,24]]);
    poly(x,"#3fb52f",[[2,22],[8,21],[15,28],[23,32.2],[31,32.4],[31,33.6],[14,34.6],[8,32]]);
    aplat(x,"#3fb52f",-2,31,11.2,14);
  }else{
    aplat(x,"#6d737b",-3,40,0,4.5);
    poly(x,"#101215",[[9.6,16.2],[26.4,16.2],[26.4,30.8],[17.5,30.8]]);
    poly(x,vitreNez(x),[[11,17.5],[25,17.5],[25,29.5],[18,29.5]]);
    poly(x,"#35a93a",[[13,27.5],[18,31.3],[27.5,31.3],[27.5,33.4],[19,34.4],[13,31]]);
    poly(x,"#35a93a",[[8,16],[13,16],[27.5,14],[27.5,12.5],[17,10.6],[9,12.6]]);
  }
}
/* contours des nez : par niveau [hauteur, recul de la pointe, profondeur de la courbe, demi-largeur] */
const PROFILS={
  incentro:{N:2.5,n:[[2.35,3.5,9,13.8],[6.6,.5,11,13.8],[11,0,11.5,13.8],[14.5,.8,11.5,13.8],[22,3.5,11,13.8],[30,7.5,10,13.8],[32,9.2,10,13.8],[34.5,11.5,10,13],[36.2,14,10,11.6],[37.3,17.5,10,9.3]]},
  caf:{N:2.05,n:[[2.35,4,10,13.8],[4.5,.5,12,13.8],[9,0,13,13.8],[11.5,1,12.5,13.8],[13.5,3.5,11,13.8],[18,6,10.5,13.8],[24,8.5,10,13.8],[30,10,8.5,13.8],[33,12,8,13.8],[35,14,8,12.4],[36.5,17,8,9.8]]},
  /* TFS : facettes [hauteur, demi-largeur, recul, demi-méplat, demi-facette] */
  tfs:{f:[[2.35,13.2,3,6,10],[7,13.2,.2,6.6,10.4],[7.01,13.2,-.8,7.2,10.6],[12.2,13.2,-.8,7.2,10.6],[12.21,13.2,.3,7,9.8],[15.5,13.2,1.2,6.8,9.6],[35,13.2,3.6,6.6,9.4],[36.6,12.7,4.8,6.1,8.9],[37.8,11,8,5,8]]}};
function niveaux(t){
  const p=PROFILS[t],arr=T3[t].nl;
  if(p.f)return p.f.map(([z,w,yf,xc,xs])=>({z,pts:[[-w,arr],[-w,15],[-xs,yf+2.2],[-xc,yf],[0,yf],[xc,yf],[xs,yf+2.2],[w,15],[w,arr]]}));
  return p.n.map(([z,yt,d,w])=>{
    const ys=Math.min(arr-.3,yt+d),courbe=[];
    for(let i=0;i<=12;i++){const a=Math.PI/2*i/12,c=Math.pow(Math.cos(a),2/p.N),s=Math.pow(Math.max(0,Math.sin(a)),2/p.N);courbe.push([w*c,ys-(ys-yt)*s]);}
    const pts=[[-w,arr],...courbe.slice(0,-1).map(q=>[-q[0],q[1]]),[0,yt],...courbe.slice(0,-1).reverse(),[w,arr]];
    return{z,pts};});
}
const geoNez={};
/* la coque d'un nez : groupes 0 face, 1 flanc droit, 2 flanc gauche, 3 toit */
function geometrieNez(t){
  if(geoNez[t])return geoNez[t];
  const d=T3[t],niv=niveaux(t),n=niv[0].pts.length,pos=[],idx=[];
  for(const l of niv)for(const[x,y]of l.pts)pos.push(x/d.W*1.2,l.z*U,y*U);
  for(let j=0;j<niv.length-1;j++)for(let i=0;i<n-1;i++){const a=j*n+i,b=a+1,c=a+n,e=c+1;idx.push(a,c,b,b,c,e);}
  const haut=(niv.length-1)*n;
  for(let i=0;i<(n-1)>>1;i++){const a=haut+i,b=haut+i+1,c=haut+n-1-i,e=haut+n-2-i;idx.push(a,c,b,b,c,e);}
  let g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);
  if(t!=="tfs")g.computeVertexNormals();
  g=g.toNonIndexed();if(t==="tfs")g.computeVertexNormals();
  const P=g.attributes.position.array,N=g.attributes.normal.array,lots=[[[],[],[]],[[],[],[]],[[],[],[]],[[],[],[]]];
  for(let i=0;i<P.length;i+=9){
    const nx=(N[i]+N[i+3]+N[i+6])/3,ny=(N[i+1]+N[i+4]+N[i+7])/3,nz=(N[i+2]+N[i+5]+N[i+8])/3,cx=(P[i]+P[i+3]+P[i+6])/3,cy=(P[i+1]+P[i+4]+P[i+7])/3;
    const gr=Math.abs(ny)>.8&&cy>2.9?3:Math.abs(nz)>=Math.abs(nx)*.8?0:cx>0?1:2;
    for(let v=i;v<i+9;v+=3){
      const X=P[v]/1.2*d.W,Y=P[v+2]/U,Z=P[v+1]/U,l=lots[gr];
      l[0].push(P[v],P[v+1],P[v+2]);l[1].push(N[v],N[v+1],N[v+2]);
      l[2].push(gr===0?(d.W-X)/(2*d.W):gr===1?1-Y/d.nl:Y/d.nl,Z/40);
    }
  }
  const out=new THREE.BufferGeometry(),tout=k=>lots.flatMap(l=>l[k]);
  out.setAttribute("position",new THREE.Float32BufferAttribute(tout(0),3));out.setAttribute("normal",new THREE.Float32BufferAttribute(tout(1),3));out.setAttribute("uv",new THREE.Float32BufferAttribute(tout(2),2));
  let de=0;lots.forEach((l,i)=>{const nb=l[0].length/3;out.addGroup(de,nb,i);de+=nb;});
  return geoNez[t]=out;
}
const matsNez={};
export function materiauxNez(t,dest,arriere){
  const cle=t+dest+(arriere?1:0);if(matsNez[cle])return matsNez[cle];
  const d=T3[t],k=14;
  const face=toile(Math.round(2*d.W*k),40*k,(x,w,h)=>{
    x.setTransform(-k,0,0,-k,d.W*k,h);const[a,b,z0,z1,col]=faceAvant(x,t,arriere);
    aplat(x,"#0a0b0d",a-.3,b+.3,z0-.2,z1+.2,.4);x.setTransform(1,0,0,1,0,0);
    x.fillStyle=col;x.textAlign="center";x.textBaseline="middle";let taille=(z1-z0)*k*1.05;const txt=afficher(dest);
    do{x.font="700 "+taille+"px 'Barlow Condensed',Arial";taille-=1;}while(x.measureText(txt).width>(b-a)*k*.94&&taille>8);
    x.fillText(txt,w/2,h-(z0+z1)/2*k);
  });
  const cote3=droite=>toile(d.nl*k,40*k,(x,w,h)=>{
    x.setTransform(droite?-k:k,0,0,-k,droite?w:0,h);faceCote(x,t);
    if(t==="tfs"){x.setTransform(1,0,0,1,0,0);x.fillStyle="#14171b";x.font="700 "+3*k+"px 'Barlow Condensed',Arial";x.textAlign="center";x.textBaseline="middle";x.fillText(INFOS.tfs.num,droite?w-19.7*k:19.7*k,h-10*k);}
  });
  const p=map=>new THREE.MeshPhongMaterial({map,specular:0x444444,shininess:45,userData:{pbr:"tramBody"},side:THREE.DoubleSide});
  return matsNez[cle]=[p(face),p(cote3(true)),p(cote3(false)),new THREE.MeshPhongMaterial({color:0xf4f5f2,userData:{pbr:"tramBody"},side:THREE.DoubleSide})];
}
/* girouette à diodes des rames modelées ; celle de la Citadis est plus large */
const girouettes=new Map();
export function girouetteTFS(dest,large){
  const L=large?300:128,cle=dest+L;let m=girouettes.get(cle);if(m)return m;
  const t=toile(L*8,276,(x,w,h)=>{
    /* le texte est tracé en petit, une diode par point */
    const H=34,c=document.createElement("canvas");c.width=L;c.height=H;const y=c.getContext("2d",{willReadFrequently:true});y.fillStyle="#fff";y.textBaseline="middle";
    const txt=afficher(dest);let s=33;do y.font="700 "+s+"px 'Barlow Condensed',Arial";while(y.measureText(txt).width>L-4&&--s>12);
    y.textAlign="center";y.fillText(txt,L/2,H/2+1);const d=y.getImageData(0,0,L,H).data;
    x.fillStyle="#05080a";x.fillRect(0,0,w,h);x.fillStyle="#f5c33b";
    for(let j=0;j<H;j++)for(let i=0;i<L;i++)if(d[(j*L+i)*4+3]>110){x.beginPath();x.arc((i+.5)*8,(j+.5)*h/H,3.7,0,7);x.fill();}
  });
  t.flipY=false;t.needsUpdate=true;m=new THREE.MeshBasicMaterial({map:t});girouettes.set(cle,m);return m;
}
/* pare-brise de la Citadis modelée : profondeur, dans la voiture avant, au point (x, y) ; ajusté sur le modèle au millimètre près */
export const nezCitadis=(x,y)=>{const a=x*x;return-3.87503+.29623*a+.3235*y+.01054*y*y+.00131*a*y+.0452*a*a-.00011*a*y*y-.00185*y*y*y-.0008*a*a*y;};
/* recul de la face avant à une hauteur donnée (en mètres), pour poser feux et couronne */
export function reculNez(r,y){
  if(r.type==="citadis")return y>1.2?3.7845+nezCitadis(0,y):0;
  const niv=niveaux(r.type),z=y/U;let i=0;while(i<niv.length-2&&niv[i+1].z<z)i++;
  const m=l=>Math.min(...l.pts.map(p=>p[1])),a=niv[i],b=niv[i+1],u=serrer((z-a.z)/(b.z-a.z||1));
  return(m(a)+(m(b)-m(a))*u)*U;
}

/* ---- rétroviseurs de la TFS : ils s'escamotent dès que la rame prend de la vitesse ---- */
function retrosTFS(g,zPointe){
  return[-1,1].map(c=>{
    const b=new THREE.Group();b.position.set(c*1.1,2.55,zPointe+.85);g.add(b);
    const bras=boite(b,1,.05,.05,0,0,0,0xdfe2df),boitier=new THREE.Group();b.add(boitier);
    boite(boitier,.2,.56,.1,0,0,0,0xf4f5f2);boite(boitier,.16,.48,.02,0,0,.06,0x2b3d4c);
    return{b,c,bras,boitier};
  });
}
function plier(retros,f){
  for(const{c,bras,boitier,v:modele,plie}of retros){
    if(modele){modele.rotation.y=plie*f;continue;}
    const x=c*(.5-.46*f),y=-.34+.2*f,z=-.3+.36*f;
    boitier.position.set(x,y,z);boitier.scale.setScalar(1-.62*f);
    const v=V(x,y,z),l=v.length();bras.scale.x=l;bras.position.copy(v).multiplyScalar(.5);bras.quaternion.setFromUnitVectors(V(1,0,0),v.normalize());
    bras.visible=boitier.visible=f<.98;
  }
}

/* ---- une rame TFS, Incentro ou CAF ---- */
const COUL={
  tfs:{sol:0x4a4d52,coque:0x46bf35,tissu:0x1877a6,habillage:0xe3dab2,plafond:0x1d2b27,barre:0xc3c8cc,coffre:0x23262b},
  incentro:{sol:0x8b9096,coque:0x2b2f36,tissu:0x2456a8,habillage:0xece7b4,plafond:0xf7f8f6,barre:0xc3c8cc,coffre:0x1d1f23},
  caf:{sol:0x8b9096,coque:0x2b2f36,tissu:0x2456a8,habillage:0xece7b4,plafond:0xf7f8f6,barre:0xc3c8cc,coffre:0x1d1f23}};
const PLAQUE=new THREE.PlaneGeometry(1,1),matsFlanc={};
function vantail(rame,g,t,detail,c,z,l,f,coul){
  const v=new THREE.Group();v.position.set(c*1.19,0,z);g.add(v);
  const haut=t==="tfs"?2.87:t==="caf"?2.69:2.65,cadre=t==="tfs"?0xeef0ec:t==="caf"?0x33373d:0x121417;
  const p=(y0,y1,c2,dx=0,lz=l)=>boite(v,.045+dx,y1-y0,lz,0,(y0+y1)/2,0,c2);
  if(t==="tfs"){p(.43,.77,0x41464c);p(.77,1.35,cadre);p(1.04,1.13,0x3aa535,.008);p(1.35,2.68,verre);p(2.68,haut,cadre);for(const s of[-1,1])boite(v,.06,1.36,.07,0,2.02,s*(l/2-.035),0x15171a);p(1.33,1.4,0x15171a,.01);}
  else{p(.43,.62,cadre);p(.7,1.09,verre);p(1.09,1.31,cadre);p(1.31,2.56,verre);p(2.56,haut,cadre);for(const s of[-1,1])boite(v,.06,2.2,.08,0,1.52,s*(l/2-.04),cadre);}
  rame.vantaux.push({v,z,f,c,g:coul});
}
function creerModulaire(t,detail,dest){
  const d=T3[t],C=COUL[t],MODS_=caissons(t),rame={type:t,MODS:MODS_,mods:[],soufflets:[],vantaux:[],nez:[],retros:[],phares:[],groupe:new THREE.Group(),nl:d.nl*U,yPlaf:d.yPlaf,toit:d.toit};
  const haut=d.top*U;
  MODS_.forEach((m,i)=>{
    const g=new THREE.Group(),{z0,z1,sg,k}=m,L=z1-z0,zc=(z0+z1)/2,y2=v=>sg*v*U;
    boite(g,2.3,.16,L,0,.45,zc,0x2b2f33);
    for(const c of[-1,1]){
      const cle=t+m.nom+sg+c,mf=matsFlanc[cle]||(matsFlanc[cle]=new THREE.MeshPhongMaterial({map:texFlanc(t,m.nom,sg,c),alphaTest:.5,specular:0x333333,shininess:40,userData:{pbr:"tramBody"},side:THREE.DoubleSide}));
      const q=new THREE.Mesh(PLAQUE,mf);q.scale.set(L,(d.top-2.35)*U,1);q.rotation.y=c*Math.PI/2;q.position.set(c*1.2,(d.top+2.35)/2*U,zc);g.add(q);
      for(const[s,e]of k.wins){const[a,b]=k.bas&&Math.abs(s+e)<20?k.bas:k.z;boite(g,.02,(b-a)*U,(e-s)*U,c*1.185,(a+b)/2*U,y2((s+e)/2),verre);}
      /* habillage intérieur sous les vitres, entre les portes */
      let cur=m.debut;const trous=k.doors.slice().sort((a,b)=>a[0]-b[0]);
      for(const[p,w]of[...trous,[k.len/2,0]]){const a=cur,b=p-w/2;cur=p+w/2;if(b-a<2)continue;
        const bas=Math.min(k.z[0],k.bas?k.bas[0]:99)*U;boite(g,.03,bas-.55,(b-a)*U,c*1.165,(bas+.55)/2,y2((a+b)/2),C.habillage);}
      for(const[p,w]of k.doors){
        const zt=y2(p);
        if(!detail&&!PORTES){boite(g,.045,haut-.75,w*U,c*1.19,(haut+.45)/2-.1,zt,verre);for(const s of[-1,0,1])boite(g,.06,haut-.6,.07,c*1.19,(haut+.3)/2,zt+s*w*U/2,t==="incentro"?0x121417:0x33373d);}
        else if(w<12)vantail(rame,g,t,detail,c,zt,w*U,sg,w*U*.95);
        else for(const f of[-1,1])vantail(rame,g,t,detail,c,zt+f*w*U/4,w*U/2,f,w*U*.46);
        boite(g,.2,.06,w*U+.04,c*1.2,.4,zt,t==="caf"?0xf2c53a:0x9aa3a7);
      }
    }
    /* toit et équipements */
    const toit=(larg,h,y,coul,lon=L)=>boite(g,larg,h,lon,0,y,zc,coul);
    if(t==="tfs"){toit(2.42,.1,3.09,0xf1f2ef);toit(2.26,.08,3.18,0xf1f2ef,L-.04);
      for(const[y,ln,w,h]of m.nom==="M"?[[-53,20,17,2.6],[-30,12,14,1.8],[-14,22,16,2.4],[12,14,13,1.6],[62,14,15,2.2]]:[[-42,18,16,2.2],[-20,12,13,1.6],[-4,24,16,2.4],[24,16,14,1.8]])coffre(g,w*U,h*U,ln*U,3.22,y2(y+ln/2),0xc4c9c6,0x7b8280);}
    else if(t==="incentro"){toit(2.44,.12,2.84,0xf4f5f2);toit(2.22,.16,2.98,0xf4f5f2,L-.02);toit(1.78,.1,3.1,0xf4f5f2,L-.04);
      toit(1.39,.22,3.25,0xfafbf8,L-.44);for(let z=z0+.5;z<z1-.4;z+=.8)boite(g,.9,.02,.12,0,3.37,z,0x8d969b);}
    else{toit(2.44,.12,2.84,0xf6f7f5);toit(2.24,.14,2.97,0xf6f7f5,L-.02);
      const a=m.debut;for(const[y,ln,w,h]of{C:[[3,16,16,2.6],[22,9,13,1.8],[34,17,17,3]],S:[[4,18,16,2.6],[24,10,13,1.6],[60,14,15,3],[78,13,17,2.2]],M:[[5,14,17,2.8],[23,17,14,2]]}[m.nom])
        coffre(g,w*U,h*U,ln*U,3.04,y2(a+y+ln/2),0x3d4147,0x1f2225);}
    toit(2.16,.04,d.top===35?2.99:2.72,C.plafond,L-.1);
    /* plancher haut et marches de la TFS */
    if(k.haut){
      const planches=m.nom==="M"?[[m.debut,k.len/2]]:[[-k.len/2,-34],[34,k.len/2]];
      for(const[a,b]of planches){
        const trous=k.doors.filter(([p,w])=>p+w/2>a&&p-w/2<b);let cur=a;
        for(const[p,w]of[...trous,[b,0]]){const e=Math.min(b,p-w/2);if(e-cur>.5)boite(g,2.26,.4,(e-cur)*U,0,.73,y2((cur+e)/2),C.sol);
          if(w){boite(g,1.14,.4,w*U,0,.73,y2(p),C.sol);for(const c of[-1,1])for(const[x,h]of[[.67,.3],[.87,.2],[1.07,.1]]){boite(g,.2,h,w*U-.04,c*x,.53+h/2,y2(p),C.sol);boite(g,.04,.025,w*U-.04,c*(x+.085),.54+h,y2(p),0xf2c53a);}}
          cur=p+w/2;}
      }
      if(m.nom==="R")for(const s of[-1,1]){boite(g,.8,.27,.26,0,.665,y2(s*32.5),C.sol);boite(g,.8,.14,.26,0,.6,y2(s*29.5),C.sol);}
    }
    if(detail){
      if(!k.haut)boite(g,.62,.02,L-.2,0,.54,zc,C.sol);
      for(const{z,d:sens}of m.rangs){const s=m.sol(z);
        for(const c of[-1,1]){
          boite(g,.6,.4,.42,c*.74,.73+s,z,C.coffre);
          boite(g,.76,.09,.52,c*.74,.99+s,z,C.coque);boite(g,.68,.04,.42,c*.74,1.05+s,z,C.tissu);
          boite(g,.76,.78,.08,c*.74,1.42+s,z+.25*sens,C.coque);
          for(const x of[-.18,.18])boite(g,.3,.6,.03,c*.74+x,1.44+s,z+.2*sens,C.tissu);
          boite(g,.5,.045,.05,c*.74,1.87+s,z+.25*sens,0x9aa1a8);
        }}
      /* barres, cloisons de porte, composteurs */
      for(const[p,w]of k.doors)for(const s of[-1,1]){const y=p+s*(w/2+1.2);if(k.cab&&y<m.debut+8)continue;const h=m.sol(y2(y));
        for(const c of[-1,1]){boite(g,.05,2.2-h,.05,c*.55,1.65+h/2,y2(y),C.barre);boite(g,.5,.9,.03,c*.85,1.02+h,y2(y),t==="tfs"?0xe3dab2:0xbfe3ea);}}
      if(t==="tfs"){boite(g,.05,.05,L-.5,0,2.66,zc,C.barre);for(let z=z0+.6;z<z1;z+=2.4)boite(g,.04,.3,.04,0,2.83,z,C.barre);
        boite(g,.14,.2,.12,.1,1.6+m.sol(y2(0)),y2(0),0x46bf35);for(let z=z0+.3;z<z1-.2;z+=.16)boite(g,1.5,.012,.05,0,2.965,z,0x0c1411);}
      else{k.centre.forEach((y,n)=>{const z=y2(y);for(const s of[-.15,.15])boite(g,.04,1.2,.04,0,1.6,z+s,C.barre);boite(g,.05,.55,.05,0,.8,z,C.barre);boite(g,.05,.5,.05,0,2.45,z,C.barre);boite(g,.04,.04,.34,0,2.2,z,C.barre);boite(g,.04,.04,.34,0,1,z,C.barre);
          if(n%2===0)boite(g,.14,.2,.12,.12,1.5,z,0x56c23a);});
        for(const s of[-.4,.4]){boite(g,.04,.04,L-.5,s,2.5,zc,C.barre);for(let z=z0+.8;z<z1-.4;z+=1.4){boite(g,.02,.2,.02,s,2.37,z,0xf7f7f4);boite(g,.12,.03,.03,s,2.26,z,0xf7f7f4);}}}
    }
    for(const b of k.bog){const zb=y2(b);boite(g,1.9,.32,2,0,.27,zb,0x17191b);
      for(const x of[-.75,.75])for(const z of[-.66,.66]){const r=new THREE.Mesh(ROUE,mat(0x3a3d40));r.rotation.z=Math.PI/2;r.position.set(x,.33,zb+z);g.add(r);}}
    const py={tfs:[0,40],incentro:[1,8],caf:[3,8]}[t];
    if(i===py[0])pantographe(g,y2(py[1]),t==="tfs"?3.22:t==="incentro"?3.36:3.04);
    if(m.bout){
      const av=m.bout==="av",zp=av?-m.len/2:m.len/2,nez=new THREE.Mesh(geometrieNez(t),materiauxNez(t,dest,!av));
      nez.position.z=zp;if(!av)nez.rotation.y=Math.PI;g.add(nez);rame.nez.push(nez);
      boite(g,2.3,.16,d.nl*U-.3,0,.45,av?z0-d.nl*U/2+.15:z1+d.nl*U/2-.15,0x2b2f33);
      boite(g,2.3,haut-.55,.06,0,(haut+.55)/2,av?z0+.04:z1-.04,detail?C.habillage:0x20262a);
      if(detail){boite(g,.7,2.1,.02,0,1.6,av?z0+.08:z1-.08,0x5d636a);boite(g,.56,.8,.02,0,2.1,av?z0+.1:z1-.1,verre);}
      if(t==="tfs"){if(av){rame.retros=retrosTFS(g,zp);plier(rame.retros,0);}}
      else if(t==="incentro")for(const c of[-1,1]){boite(g,.1,.3,.14,c*1.25,2.35,av?zp+(d.nl-1)*U:zp-(d.nl-1)*U,0x121417);}
      else for(const c of[-1,1]){boite(g,.12,.24,.24,c*1.24,2.8,av?zp+24*U:zp-24*U,0xf4f5f2);}
    }
    rame.mods.push(g);rame.groupe.add(g);
  });
  /* soufflets */
  for(let i=0;i<MODS_.length-1;i++){const s=new THREE.Group(),coul=t==="tfs"?0x1b1d20:t==="incentro"?0xb8b2a0:0x4a4e55,h=t==="tfs"?3:2.72;
    boite(s,2.08,.1,1,0,.5,0,0x2b2f33);boite(s,2.14,.14,1,0,h,0,coul);
    for(const c of[-1,1]){for(let q=0;q<6;q++)boite(s,q%2?.1:.2,h-.55,1/6,c*(q%2?1.08:1.04),(h+.55)/2,-.5+(q+.5)/6,coul);
      if(t==="tfs")boite(s,.08,h-.5,.22,c*1.17,(h+.5)/2,0,0xf1f2ef);}
    if(t==="tfs")boite(s,2.34,.12,.22,0,h+.02,0,0xf1f2ef);
    rame.soufflets.push(s);rame.groupe.add(s);}
  if(t==="tfs")for(const i of[0,1]){const b=new THREE.Group();b.userData.art=i;boite(b,1.9,.3,1,0,.27,0,0x17191b);
    for(const x of[-.75,.75]){const r=new THREE.Mesh(ROUE,mat(0x3a3d40));r.rotation.z=Math.PI/2;r.position.set(x,.33,0);b.add(r);}rame.soufflets[i].add(b);}
  rame.phares={tfs:[[5,12.3],[8.6,5.8]],incentro:[[6.6,12.8],[8.8,9.2]],caf:[[7.6,12.2],[8.8,13.6]]}[t].map(([x,z])=>({x:x/d.W*1.2,y:z*U}));
  if(t==="tfs"){rame.pivots=[3.915,14.442,24.708,35.235];for(const g of[...rame.mods,...rame.soufflets])g.userData.dessin=g.children.slice();}   // remplacé par tram-tfs.js
  rame.long=MODS_[MODS_.length-1].b;gameState.scene.add(rame.groupe);return rame;
}



/* ---- les trois exemplaires de chaque type : la vôtre, celle d'en face, celle qui tombe en panne ---- */
function citadis(detail,dest){
  const r=creerRame(detail,dest);
  return Object.assign(r,{type:"citadis",MODS,retros:[],nl:NEZ,yPlaf:2.94,toit:3.2,long:LRAME,phares:[{x:.66,y:.93}]});
}
export const FLOTTE={joueur:{},face:{},panne:{},autres:{}},TOUTES=[],TFS_GAREES=[],CITADIS_GAREES=[];
for(const t of TYPES_PARC)for(const[role,dest]of[["joueur",LIGNE_CHOISIE.ouests[0]],["face",LIGNE_CHOISIE.nords[0]],["panne",LIGNE_CHOISIE.ouests[0]]]){
  PORTES=role==="face";
  const r=t==="citadis"?citadis(role==="joueur",dest):creerModulaire(t,role==="joueur",dest);
  r.role=role;r.vue={citadis:{i:3,x:.02,y:1.95,z:3.2},tfs:{i:1,x:.02,y:2.5,z:3.4},incentro:{i:3,x:.36,y:2.35,z:3},caf:{i:3,x:.36,y:2.35,z:3.3}}[t];
  FLOTTE[role][t]=r;TOUTES.push(r);gameState.scene.remove(r.groupe);
}
/* ligne 2 : les rames des lignes 3 et 1 que l'on croise au centre ; dests : destination affichée quand nous roulons dans un sens, puis dans l'autre */
if(LIGNE_CHOISIE.n===2)for(const[nom,t,dests]of[["l3f","tfs",["3  Neustrie","3  Marcel Paul"]],["l3d","incentro",["3  Marcel Paul","3  Neustrie"]],["l1o","citadis",["1  François Mitterrand","1  François Mitterrand"]],["l1e","caf",["1  Beaujoire","1  Beaujoire"]]]){
  PORTES=true;const r=t==="citadis"?citadis(false,dests[0]):creerModulaire(t,false,dests[0]);PORTES=false;
  r.role="autre";r.dests=dests;r.vue={i:0,x:9,z:9};FLOTTE.autres[nom]=r;TOUTES.push(r);gameState.scene.remove(r.groupe);
}
const DEPOTS={"dalby":[[2124.38,823.24,-0.9404,0.34],[2096.6,826.36,-0.9426,0.334],[2084.04,827.26,-0.9396,0.3422],[2075.56,837.34,-0.9416,0.3368],[2171.04,791.42,-0.9289,0.3703],[2207.46,766.2,0.9246,-0.381],[2215.73,769.92,-0.9254,0.3791]],"babi":[[609.76,-3300.57,0.9923,0.1238],[611.63,-3303.91,-0.9924,-0.1233],[608.53,-3296.88,0.9922,0.1246],[610.23,-3307.69,0.9924,0.1229],[609.9,-3293.2,-0.9922,-0.1247],[609.8,-3311.34,-0.9922,-0.1243],[608.44,-3289.54,-0.9921,-0.1251]]};
if(L1){ /* les rames en stationnement : de vrais modèles, figés, affichés seulement quand on est à portée */
  const TYPES=["citadis","incentro","citadis","tfs","citadis","caf","citadis"],avant=PORTES;PORTES=false;
  for(const nom in DEPOTS){
    const lot=new THREE.Group(),n=DEPOTS[nom].length,cx=DEPOTS[nom].reduce((a,d)=>a+d[0],0)/n,cz=DEPOTS[nom].reduce((a,d)=>a+d[1],0)/n;
    DEPOTS[nom].forEach(([x,z,ux,uz],i)=>{
      const t=TYPES[i%TYPES.length],r=t==="citadis"?citadis(false,"Dépôt"):creerModulaire(t,false,"Dépôt"),dl=r.MODS[r.MODS.length-1].b-r.MODS[0].a;
      placer(r,(r.MODS[0].a+r.MODS[r.MODS.length-1].b)/2,{pt:s=>new THREE.Vector3(x-cx+ux*s,0,z-cz+uz*s)});
      r.groupe.position.set(0,0,0);
      gameState.scene.remove(r.groupe);lot.add(r.groupe);({tfs:TFS_GAREES,citadis:CITADIS_GAREES})[t]?.push(r);
      gameState.GAREES.push([x,0,z,ux,uz,dl/2,.66]);
    });
    const fige=lot;(window.__depots||(window.__depots=[])).push(lot);
    const lod=new THREE.LOD();lod.position.set(cx,0,cz);lod.addLevel(fige,0);lod.addLevel(new THREE.Object3D(),950);lod.name="depot-"+nom;gameState.scene.add(lod);
  }
  PORTES=avant;
}
const RAME0=PARC.includes("citadis")?"citadis":"incentro";let choixRame=RAME0;try{const v=localStorage.getItem(cleLigne("tram-rame"))||localStorage.getItem("tram-rame");if(TYPES_PARC.includes(v))choixRame=v;}catch(e){}
gameState.rame=FLOTTE.joueur[choixRame];gameState.croise=FLOTTE.face[RAME0];gameState.panne=FLOTTE.panne[RAME0];
let file=[],nFile=0;
export function composerFile(){file=PARC.slice();file.splice(file.indexOf(gameState.rame.type),1);nFile=0;}
export function rameSuivante(){
  gameState.scene.remove(gameState.croise.groupe);gameState.croise=FLOTTE.face[file[nFile++%file.length]];gameState.scene.add(gameState.croise.groupe);
}
export function panneNouvelle(){
  gameState.scene.remove(gameState.panne.groupe);gameState.panne=FLOTTE.panne[PARC[Math.random()*PARC.length|0]];gameState.scene.add(gameState.panne.groupe);gameState.panne.groupe.visible=true;
}
gameState.scene.add(gameState.rame.groupe);gameState.scene.add(gameState.panne.groupe);gameState.panne.groupe.visible=false;composerFile();rameSuivante();
gameState.pliage=0;
export function animerRetros(dt){
  const veut=gameState.E.v>1.4?1:gameState.E.v<.7?0:gameState.pliage>.5?1:0;
  gameState.pliage=serrer(gameState.pliage+(veut?1:-1)*dt/1.1);
  if(gameState.rame.retros.length)plier(gameState.rame.retros,gameState.pliage);
  if(gameState.croise.retros.length)plier(gameState.croise.retros,1);
  gameState.majCabine(dt,gameState.pliage);
}
/* place la rame sur un chemin, avant à l'abscisse s */
export function placer(r,s,ch){
  const M=r.MODS,bout=[];
  const mettre=(i,c,f)=>{const g=r.mods[i],m=M[i];f.normalize();g.position.copy(c);g.rotation.order="YXZ";g.rotation.y=cap(f);g.rotation.x=Math.asin(f.y);
    bout[i]=[c.clone().addScaledVector(f,m.len/2),c.clone().addScaledVector(f,-m.len/2)];};
  if(r.pivots){                          /* TFS : ses bogies et ses deux articulations restent sur la voie, les voitures se tiennent entre eux */
    const[A,B,C,D]=r.pivots,j1=ch.pt(s-B);let q=C,j2=ch.pt(s-C);
    for(let k=0;k<3;k++){q+=C-B-j1.distanceTo(j2);j2=ch.pt(s-q);}      // la corde, pas l'arc : aucun jour entre les voitures dans une courbe serrée
    const P=[ch.pt(s-A),j1,j2,ch.pt(s-q-D+C)],bras=B-(M[0].a+M[0].b)/2;r.joints=[j1,j2];
    for(let i=0;i<3;i++){const f=P[i].clone().sub(P[i+1]).normalize();
      mettre(i,i===1?j1.clone().add(j2).multiplyScalar(.5):P[i?2:1].clone().addScaledVector(f,i?-bras:bras),f);}
  }else{
  M.forEach((m,i)=>{if(!m.bogie)return;const c=s-(m.a+m.b)/2,a=ch.pt(c+m.h),b=ch.pt(c-m.h),f=a.clone().sub(b);mettre(i,a.add(b).multiplyScalar(.5),f);});
  M.forEach((m,i)=>{if(m.bogie)return;const a=bout[i-1][1],b=bout[i+1][0];mettre(i,a.clone().add(b).multiplyScalar(.5),a.clone().sub(b));});
  r.joints=r.soufflets.map((o,i)=>bout[i][1].clone().add(bout[i+1][0]).multiplyScalar(.5));}
  if(r.modele){r.soufflets.forEach((o,i)=>{const a=r.mods[i].rotation,b=r.mods[i+1].rotation,lacet=Math.atan2(Math.sin(a.y-b.y),Math.cos(a.y-b.y));
    o.position.copy(r.joints[i]);o.rotation.order="YXZ";o.rotation.y=b.y+lacet/2;o.rotation.x=(a.x+b.x)/2;
    for(const p of o.userData.souples)p.morphTargetInfluences[0]=Math.max(-1,Math.min(1,lacet/.41888));});return;}
  r.soufflets.forEach((o,i)=>{const a=bout[i][1],b=bout[i+1][0],f=a.clone().sub(b);
    o.position.copy(a.clone().add(b).multiplyScalar(.5));const u=f.clone().normalize();o.rotation.order="YXZ";o.rotation.y=cap(u);o.rotation.x=Math.asin(u.y);o.scale.z=f.length()+.12;});
}
gameState.sCroise=versRetour(300);
