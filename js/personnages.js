/* tous les personnages du jeu : quais, rames, imprévus, chantiers, pompiers. Huit modèles faits avec Sculta (modeles/personnages), en Standard et en Éco.
   Les membres plient dans la carte graphique d'après une pose par personne ; la marche se déduit du déplacement.
   Des volumes simples servent de secours si un fichier n'arrive pas */
import {gameState} from "./state.js";
import {THREE,T,reglage} from "./outils.js";
import {AMIS,Standard,refleter} from "./textures.js";

const groupe=new THREE.Group();gameState.scene.add(groupe);
export const clarte=reglage(.34);                          // lumière du salon sur les voyageurs à bord
const TAILLE={femme1:.97,femme2:.95,homme1:1.03,homme2:1.05,agee:.92,ado:.94,ouvrier:1.03,pompier:1.04},NOMS=Object.keys(TAILLE),CIVILS=6;
const HAUTS=[0xb0413e,0x2f5d8a,0x444a52,0xd09a3c,0x6d4c7d,0x2e6b57,0xc9c4b8,0x1f2a44,0x8a6a4a,0x9fb3c4],BAS=[0x2a2e35,0x2f3f5c,0x47556b,0x5b5146,0x1d1f24,0x7a7263];
const PEAUX=[0xd8a98a,0xc68e6c,0xe8c1a4,0x8d5a3b,0xb0785a,0x5f3c28],CHEVEUX=[0x2b1d14,0x5a3a22,0x151515,0xb8935a,0x7a4526],GRIS=[0xc9c7c2,0x9b9a98,0xe4e2dc];
/* par profil : portée (m) du modèle Standard et nombre au plus par modèle ; au-delà, l'Éco */
const PLAN={low:[["eco",280,256]],medium:[["standard",28,24],["eco",280,256]],high:[["standard",70,64],["eco",280,256]]};
const HANCHE=.92,GENOU=.48,EPAULE=1.39,COUDE=1.13,COU=1.47,POIGNET=.885,PAS=44;   // articulations communes aux huit modèles ; nombres par personne

/* écart des épaules, et longueurs du bras et de l'avant-bras */
const CARRURE={femme1:.163,femme2:.163,agee:.163,ado:.17},carrure=n=>CARRURE[NOMS[n]]||.186,LB=.2608,LA=.2473;

/* ---------- qui est où ---------- */
const libres=[],bords=[];let suite=1;
const tirer=l=>{suite=suite*48271%2147483647;return l[suite%l.length];},part=()=>(suite=suite*48271%2147483647)/2147483647;
function creer(modele){
  const n=modele?NOMS.indexOf(modele):part()*CIVILS|0;
  return{n,k:TAILLE[NOMS[n]]*(.975+part()*.05),c:[tirer(HAUTS),tirer(BAS),tirer(PEAUX),tirer(NOMS[n]==="agee"?GRIS:CHEVEUX)],pose:"debout",genre:part(),lum:0,phase:part()*6.28,marche:0,effort:0,m:new THREE.Matrix4(),x:NaN,z:0,d2:0};
}
/* le groupe porte la position : pieds à son origine, visage vers +z. ephemere : oublié dès que le groupe quitte la scène */
export function personnage(o,{modele,pose,ephemere=false,dos=false}={}){
  const p=creer(modele);if(pose)p.pose=pose;Object.assign(p,{o,ephemere,dos});o.userData.perso=p;o.userData.sommet=1.735*p.k;libres.push(p);return p;
}
/* voyageurs d'une rame : places dans l'ordre où elles se remplissent ; renvoie un objet dont n est le nombre de places occupées */
export function garnir(places){
  const b={n:places.length,l:places.map(({hote,x,y,z,yaw,assis})=>{const p=creer();p.pose=assis?"assis":p.genre<.35?"barre":"debout";p.lum=1;p.hote=hote;
    p.l=new THREE.Matrix4().makeRotationY(yaw).setPosition(x,assis?y+.6-HANCHE*p.k:y,z);return p;})};bords.push(b);return b;
}

/* ---------- poses : angles en radians, vers l'avant ---------- */
/* P : ce que reçoit la carte graphique (28 nombres), puis les angles des bras qui pendent ou balancent.
   Pour chaque bras : direction du bras, direction de l'avant-bras, rotation de la main (x, y, z d'un quaternion dont w >= 0) */
const P=new Float32Array(34),[HG,HD,GG,GD,PENCHE,LACET,TANGAGE,LUM,TEL,DOIGTS]=Array(10).keys(),BG=10,BD=19,EG=28,ED=29,CG=30,CD=31,ECG=32,ECD=33,ENVOI=P.subarray(0,28);
const G=1,D=-1;let XE=.186,dG=.35,dD=.35;const base=new THREE.Matrix4(),quat=new THREE.Quaternion(),vX=new THREE.Vector3(),vY=new THREE.Vector3(),vZ=new THREE.Vector3();
/* la main : doigts vers f, paume vers n (redressée d'équerre) */
function orienter(j,c,fx,fy,fz,nx,ny,nz){
  let l=Math.hypot(fx,fy,fz);fx/=l;fy/=l;fz/=l;l=nx*fx+ny*fy+nz*fz;nx-=l*fx;ny-=l*fy;nz-=l*fz;l=Math.hypot(nx,ny,nz);
  vX.set(-c*nx/l,-c*ny/l,-c*nz/l);vY.set(-fx,-fy,-fz);vZ.crossVectors(vX,vY);quat.setFromRotationMatrix(base.makeBasis(vX,vY,vZ));
  const w=quat.w<0?-1:1;P[j]=quat.x*w;P[j+1]=quat.y*w;P[j+2]=quat.z*w;
}
/* bras qui pend ou balance : angles vers l'avant, ec écarte l'avant-bras du corps */
function pendre(c,e,f,ec,j=c===G?BG:BD){
  const bx=c*(.078+ec*.3),bl=Math.hypot(bx,1),ax=c*(.074+ec),al=Math.hypot(ax,1),a=e+f+.12;
  P[j]=bx/bl;P[j+1]=-Math.cos(e)/bl;P[j+2]=Math.sin(e)/bl;P[j+3]=ax/al;P[j+4]=-Math.cos(a)/al;P[j+5]=Math.sin(a)/al;
  orienter(j+6,c,P[j+3],P[j+4],P[j+5],-c,0,0);
}
/* main posée quelque part : poignet w, doigts f, paume n, coude du côté de k. x compté vers l'extérieur du corps, donc les mêmes nombres pour les deux bras */
function tenir(c,wx,wy,wz,fx,fy,fz,nx,ny,nz,kx,ky,kz){
  const j=c===G?BG:BD;let dx=wx-XE,dy=wy-EPAULE,dz=wz+.01;const l=Math.hypot(dx,dy,dz),L=Math.max(.1,Math.min(LB+LA-.003,l));dx/=l;dy/=l;dz/=l;
  const a=(LB*LB-LA*LA+L*L)/(2*L),h=Math.sqrt(Math.max(0,LB*LB-a*a)),q=kx*dx+ky*dy+kz*dz;kx-=q*dx;ky-=q*dy;kz-=q*dz;const m=h/Math.hypot(kx,ky,kz);
  const ex=dx*a+kx*m,ey=dy*a+ky*m,ez=dz*a+kz*m;
  P[j]=c*ex/LB;P[j+1]=ey/LB;P[j+2]=ez/LB;P[j+3]=c*(dx*L-ex)/LA;P[j+4]=(dy*L-ey)/LA;P[j+5]=(dz*L-ez)/LA;
  orienter(j+6,c,c*fx,fy,fz,c*nx,ny,nz);
}
/* ce que fait une personne qui attend debout : part cumulée, attitude */
const ATTENTES=[[.24,"telephone"],[.35,"livre"],[.52,"dos"],[.64,"jointes"],[.76,"croises"],[.9,"poches"],[1,"ballants"]];
const GESTES={
  telephone(p,t){tenir(D,.115,1.182,.257,-.77,.384,.512,0,.8,-.6,.5,-1,-.3);dD=1.1;P[TEL]=1;P[TANGAGE]=.4;P[LACET]=-.05+.04*Math.sin(t*.4+p.phase);},
  livre(p,t){for(const c of[G,D])tenir(c,.182,1.148,.33,-.86,.3,.41,0,.8,-.6,.5,-1,-.4);dG=dD=.35;P[TEL]=2;P[TANGAGE]=.42;P[LACET]=.09*Math.sin(t*.9+p.phase);},
  /* une main tient l'autre poignet dans le dos */
  dos(){tenir(D,.05,.985,-.165,-.6,-.8,0,0,0,-1,.8,0,-1);tenir(G,.085,.965,-.2,-.86,-.5,.06,0,0,1,.8,0,-1);dG=.9;dD=.4;},
  jointes(){tenir(D,.075,.985,.17,-.62,-.78,.02,0,0,-1,.8,0,-.6);tenir(G,.075,1.0,.202,-.66,-.75,-.02,0,0,-1,.8,0,-.6);dG=.6;dD=.4;},
  /* avant-bras l'un sur l'autre, chaque main contre le bras opposé */
  croises(){tenir(D,.0,1.2,.18,-.93,.22,-.3,0,0,-1,1,-.6,.25);tenir(G,.01,1.125,.165,-.95,.12,-.3,0,0,-1,1,-.6,.25);dG=.3;dD=.75;},
  poches(){for(const c of[G,D])tenir(c,.128,.93,-.005,-.1,-.98,.1,-1,0,0,.8,0,-1);dG=dD=.2;}
};
const POSES={
  debout(p,t){P[EG]=P[ED]=.04;P[CG]=P[CD]=.2;P[LACET]=.5*Math.sin(t*.31+p.phase)*Math.sin(t*.17+p.phase*2);P[PENCHE]=.012*Math.sin(t*1.3+p.phase);
    if(p.n>=CIVILS)return;
    let a=ATTENTES.find(([part])=>p.genre<part)[1];const nom=NOMS[p.n];
    if(a==="dos"&&/homme2|ado/.test(nom))a="poches";else if(a==="poches"&&nom==="agee")a="jointes";   // sac à dos ; jupe sans poches
    const d=p.phase>3;if(p.phase%1<.6){P[d?HG:HD]=.16;P[d?GG:GD]=.26;}                               // appuyé sur une jambe
    return GESTES[a];},
  assis(p,t){P[HG]=1.4;P[HD]=1.38;P[GG]=P[GD]=1.36;P[LACET]=.4*Math.sin(t*.23+p.phase);
    return()=>{for(const c of[G,D])tenir(c,.115,.997,.15,-.12,-.13,1,0,-1,-.13,.6,-.1,-1);dG=dD=.3;if(p.genre>.6)GESTES.telephone(p,t);else if(p.genre<.12)GESTES.livre(p,t);};},
  barre(p,t){P[EG]=.04;P[CG]=.22;P[LACET]=.4*Math.sin(t*.27+p.phase);P[PENCHE]=.015*Math.sin(t*1.1+p.phase);
    return()=>{tenir(D,.15,1.82,.1,-.05,1,.15,0,-.15,1,.8,-.2,.5);dD=1.6;};},
  telephone(p,t){P[EG]=.04;P[CG]=.22;return GESTES.telephone;},
  manif(p,t){const u=Math.sin(t*3+p.phase);P[HG]=.3*Math.max(0,u);P[GG]=.6*Math.max(0,u);P[HD]=.3*Math.max(0,-u);P[GD]=.6*Math.max(0,-u);
    P[EG]=.15-.2*u;P[ED]=.15+.2*u;P[CG]=P[CD]=.5;P[LACET]=.3*Math.sin(t*.4+p.phase);
    if(p.genre<.35){P[ED]=2.45+.2*Math.sin(t*5+p.phase);P[CD]=.35;dD=1.8;}                   // poing levé
    else if(p.genre<.5)return()=>{const o=.05+.045*Math.sin(t*9+p.phase);for(const c of[G,D])tenir(c,.03+o,1.2,.25,-.1,.75,.62,-1,0,0,.7,-1,-.2);dG=dD=.15;};},   // il tape dans ses mains
  /* la hampe est à 8 cm à droite et 36 cm devant lui */
  porte(p,t){POSES.manif({phase:p.phase,genre:1},t);return()=>{tenir(D,.122,1.3,.29,0,.1,1,-1,0,0,.7,-1,-.2);tenir(G,-.038,1.08,.29,0,.1,1,-1,0,0,.8,-1,-.1);dG=dD=1.75;};},
  travail(p){P[PENCHE]=.2+p.effort;P[HG]=.3;P[GG]=.42;P[HD]=-.1;P[GD]=.12;P[TANGAGE]=.25;
    return()=>{tenir(D,.037,1.262,.172,0,-.1,1,0,-1,-.1,1,-.4,-.5);tenir(G,.06,1.03,.23,-.1,.25,.97,-1,0,0,.8,-.5,-.6);dG=dD=1.75;};},
  accroupi(p,t){const u=Math.sin(t*4+p.phase);P[HG]=1.5;P[GG]=1.6;P[HD]=-.08;P[GD]=1.62;P[PENCHE]=.5+.05*u;P[TANGAGE]=.35;
    return()=>{for(const c of[G,D])tenir(c,.085,1.06+.02*u*c,.3,-.15,-.6,.8,0,-.8,-.6,.8,0,-.4);};},
  brancard(){P[EG]=P[ED]=.12;P[CG]=P[CD]=.16;P[ECG]=P[ECD]=-.03;P[PENCHE]=.06;dG=dD=1.75;},
  chute(p){P[HG]=.55;P[GG]=1;P[HD]=.1;P[GD]=.35;P[EG]=1.3;P[CG]=.6;P[ED]=.5;P[CD]=.9;P[TANGAGE]=.2;}
};
const pas=new Float32Array(18);
const melange=(i,v,q)=>{P[i]+=(v-P[i])*q;};
function poser(p,t){
  P.fill(0);XE=carrure(p.n);dG=dD=.35;const geste=POSES[p.pose](p,t);P[LUM]=p.lum;if(NOMS[p.n]==="agee"&&p.pose!=="assis")P[PENCHE]+=.09;
  const q=p.marche;let g=p.pose!=="brancard"&&p.pose!=="porte",d=g;
  if(q>.01){const s=Math.sin(p.pas),c=Math.cos(p.pas);
    melange(HG,.06+.42*s,q);melange(HD,.06-.42*s,q);melange(GG,.12+.85*Math.max(0,c),q);melange(GD,.12+.85*Math.max(0,-c),q);
    melange(PENCHE,P[PENCHE]*.5+.05,q);melange(LACET,0,q*.7);
    pendre(G,-.4*s,.4,0);pendre(D,.4*s,.4,0);pas.set(P.subarray(BG,28));}
  pendre(G,P[EG],P[CG],P[ECG]);pendre(D,P[ED],P[CD],P[ECD]);geste?.(p,t);
  /* en marchant, les bras balancent ; on garde le téléphone, pas le livre */
  if(q>.01){if(P[TEL]===1)d=false;else if(q>.3)P[TEL]=0;for(let i=0;i<18;i++)if(i<9?g:d)melange(BG+i,pas[i],q);}
  P[DOIGTS]=Math.round(dG*50)*1000+Math.round(dD*50);
  /* le pied le plus bas touche le sol */
  return p.pose==="assis"?0:.92-Math.max(.44*Math.cos(P[HG])+.4*Math.cos(P[HG]-P[GG]),.44*Math.cos(P[HD])+.4*Math.cos(P[HD]-P[GD]))-.08;
}

/* ---------- matière : la carte graphique plie les membres, puis place la personne ---------- */
function matiere(nom){
  const{Fn,vec3,vec4,float,mix,smoothstep,step,attribute,varying}=T,a=(n,t="vec4")=>attribute(n,t);
  const m=nom==="low"?new THREE.MeshLambertMaterial():new Standard();
  /* autour de l'axe des x : un membre qui pend va vers l'avant */
  const tourner=(v,ang,y,z)=>{const c=ang.cos(),s=ang.sin(),dy=v.y.sub(y),dz=v.z.sub(z);return vec3(v.x,dy.mul(c).add(dz.mul(s)).add(y),dz.mul(c).sub(dy.mul(s)).add(z));};
  m.positionNode=Fn(()=>{
    const p=T.positionGeometry.toVar(),n=T.normalGeometry.toVar(),os=a("os"),A=a("poseA"),C=a("poseB"),D=a("poseC"),B0=a("bras0"),B1=a("bras1"),B2=a("bras2"),B3=a("bras3"),et=a("etat");
    const plier=(ang,y,z)=>{const g=ang.toVar();p.assign(tourner(p,g,y,z));n.assign(tourner(n,g,0,0));};
    const genre=os.w,jambe=step(genre,.1),bras=step(.4,genre),tete=float(1).sub(jambe).sub(bras),y0=T.positionGeometry.y;
    /* sans téléphone ni livre, l'objet est réduit à un point ; les deux suivent le buste */
    p.assign(mix(p,vec3(0,1.1,0),tete.mul(step(.25,os.x)).mul(step(.5,D.x.sub(mix(float(1),float(2),step(.75,os.x))).abs()))));
    /* jambes */
    {const g=mix(A.w,A.z,os.x),h=mix(A.y,A.x,os.x);plier(g.negate().mul(os.z).mul(jambe),float(GENOU),float(0));plier(h.mul(os.y).mul(jambe),float(HANCHE),float(0));}
    /* bras : doigts repliés vers la paume, puis bras et avant-bras couchés sur leur direction, puis la main posée */
    T.If(bras.greaterThan(.5),()=>{
      const c=os.x.mul(2).sub(1).toVar(),x=et.w.div(4).toVar(),gauche=os.x.greaterThan(.5);
      const du=T.select(gauche,vec3(D.z,D.w,B0.x),vec3(B1.w,B2.x,B2.y)).normalize().toVar(),df=T.select(gauche,B0.yzw,vec3(B2.z,B2.w,B3.x)).normalize().toVar();
      const qv=T.select(gauche,B1.xyz,B3.yzw).toVar(),qw=float(1).sub(qv.dot(qv)).max(0).sqrt().toVar();
      const k=T.select(gauche,D.y.div(1000).floor(),D.y.mod(1000)).div(50).div(.085).max(.01).toVar(),s=float(.8).sub(p.y).max(0),th=k.mul(s).toVar(),ct=th.cos().toVar(),st=th.sin().toVar(),xm=c.mul(x.add(.045)).toVar(),ecart=p.x.sub(xm).toVar();
      const nx=n.x.toVar(),ny=n.y.toVar();
      p.assign(T.select(p.y.lessThan(.8),vec3(xm.sub(c.mul(float(1).sub(ct)).div(k)).add(ecart.mul(ct)),float(.8).sub(st.div(k)).sub(c.mul(ecart).mul(st)),p.z),p));
      n.assign(vec3(nx.mul(ct).add(c.mul(ny).mul(st)),ny.mul(ct).sub(c.mul(nx).mul(st)),n.z));
      /* rotation la plus courte de r vers d */
      const arc=(v,r,d)=>{const u=r.cross(d).toVar(),co=r.dot(d);return v.mul(co).add(u.cross(v)).add(u.mul(u.dot(v)).div(co.add(1).max(.02)));};
      const S=vec3(c.mul(x),EPAULE,-.01),E0=vec3(c.mul(x.add(.0203)),COUDE,-.01),W0=vec3(c.mul(x.add(.0386)),POIGNET,.0194),e=S.add(du.mul(LB)).toVar();
      /* le bras tourne, puis l'avant-bras plie à partir de lui : le coude ne se vrille pas, même bras levé */
      const ru=vec3(c.mul(.0203),-.26,0).normalize().toVar(),rf=arc(vec3(c.mul(.0183),-.245,.0294).normalize(),ru,du).toVar(),ro=mix(du,rf,os.z).normalize().toVar(),di=mix(du,df,os.z).normalize().toVar();
      const coucher=v=>arc(arc(v,ru,du).toVar(),ro,di);
      const tq=v=>{const t=qv.cross(v).mul(2).toVar();return v.add(t.mul(qw)).add(qv.cross(t));};
      const main=smoothstep(.848,.882,y0).oneMinus().toVar(),v0=p.sub(W0).toVar(),n0=n.toVar();
      p.assign(mix(e.add(coucher(p.sub(E0))),e.add(df.mul(LA)).add(tq(v0)),main));n.assign(mix(coucher(n0),tq(n0),main));
    });
    /* tête : baissée, puis tournée */
    plier(C.z.negate().mul(tete).mul(os.y),COU,-.015);
    {const w=C.y.mul(tete).mul(os.y),cs=w.cos(),sn=w.sin(),dz=p.z.add(.015);
      const q=vec3(p.x.mul(cs).add(dz.mul(sn)),p.y,dz.mul(cs).sub(p.x.mul(sn)).sub(.015)).toVar(),nq=vec3(n.x.mul(cs).add(n.z.mul(sn)),n.y,n.z.mul(cs).sub(n.x.mul(sn))).toVar();p.assign(q);n.assign(nq);}
    plier(C.x.negate().mul(mix(float(1),smoothstep(.86,1.1,y0),jambe)),HANCHE,0);
    const L1=a("ligne1"),L2=a("ligne2"),L3=a("ligne3"),q=vec4(p,1);
    T.normalLocal.assign(vec3(L1.xyz.dot(n),L2.xyz.dot(n),L3.xyz.dot(n)).normalize());
    return vec3(L1.dot(q),L2.dot(q),L3.dot(q));
  })();
  /* zone 0 : couleur du modèle ; 1 à 4 : haut, bas, peau, cheveux, couleurs de la personne multipliées par la nuance du modèle */
  const etat=a("etat"),couleur=varying(Fn(()=>{const t=a("teinte"),c=a("couleurs"),z=t.w.mul(4);
    const v=mix(mix(c.x,c.y,step(1.5,z)),mix(c.z,c.w,step(3.5,z)),step(2.5,z)),r=v.div(65536).floor(),g=v.sub(r.mul(65536)).div(256).floor(),b=v.sub(r.mul(65536)).sub(g.mul(256));
    return t.rgb.mul(mix(vec3(1),vec3(r,g,b).div(255),step(.5,z)));})());
  m.colorNode=vec4(couleur,1);m.emissiveNode=couleur.mul(varying(a("poseB").w).mul(clarte).add(varying(etat.z).mul(.7)));
  if(nom!=="low"){m.roughnessNode=varying(etat.x);m.metalnessNode=varying(etat.y);}
  return m;
}

/* ---------- géométries ---------- */
const lisse=(a,b,v)=>{const t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t);},octet=v=>Math.round(255*Math.max(0,Math.min(1,v)));
/* articulation d'un sommet : côté (1 gauche), part de la hanche ou de l'épaule (ou du cou), part du genou ou du coude, genre (jambes, buste et jupe 0, tête .25, bras .5) ; téléphone et livre suivent le buste : genre .25, côté .5 et 1 */
function os(membre,x,y){
  const cote=/G$/.test(membre)?1:0;
  if(membre==="tel")return[.5,0,0,.25];if(membre==="outil")return[0,0,0,.25];if(membre==="livre")return[1,0,0,.25];
  if(membre==="tete"||membre==="cou")return[0,lisse(1.42,1.5,y),0,.25];
  if(membre==="torse"||membre==="jupe")return[lisse(-.1,.1,x),1-lisse(.72,.98,y),1-lisse(.42,.54,y),0];   // le bas du vêtement suit les cuisses
  if(membre.startsWith("jambe"))return[cote,1-lisse(.84,1.02,y),1-lisse(.41,.55,y),0];
  return[cote,1,1-lisse(1.07,1.19,y),.5];
}
function geometrie(large=.186){const P=[],N=[],C=[],E=[],O=[],I=[];return{
  sommet(membre,x,y,z,nx,ny,nz,c,zone,rug,met,lum){P.push(x,y,z);N.push(nx,ny,nz);C.push(...c.map(octet),octet(zone/4));E.push(octet(rug),octet(met),octet(lum),octet(large*4));O.push(...os(membre,x,y).map(octet));return P.length/3-1;},I,
  fin(){const g=new THREE.BufferGeometry(),at=(n,t,k,u)=>g.setAttribute(n,new THREE.BufferAttribute(t,k,u));
    at("position",new Float32Array(P),3);at("normal",new Float32Array(N),3);at("teinte",new Uint8Array(C),4,true);at("etat",new Uint8Array(E),4,true);at("os",new Uint8Array(O),4,true);g.setIndex(I);return g;}};}
/* téléphone tenu à droite et livre ouvert tenu à deux mains, devant la poitrine, inclinés vers le visage */
function ajouterObjets(G,i){
  const couv=[[.62,.16,.14],[.13,.25,.45],[.16,.36,.24],[.75,.55,.2],[.3,.18,.4],[.15,.15,.18]][i%6],v=new THREE.Vector3(),n=new THREE.Vector3(),e=new THREE.Euler(.927,0,0);
  const boite=(membre,w,h,l,dx,dy,dz,plie,x,y,z,teinte,lum=()=>0)=>{const b=new THREE.BoxGeometry(w,h,l),a=b.attributes,d=[];
    for(let k=0;k<a.position.count;k++){v.fromBufferAttribute(a.position,k);n.fromBufferAttribute(a.normal,k);const f=n.z<-.5;
      v.x+=dx;v.y+=dy;v.z+=dz;v.applyAxisAngle(AXE_Y,plie);n.applyAxisAngle(AXE_Y,plie);v.applyEuler(e);n.applyEuler(e);
      d.push(G.sommet(membre,v.x+x,v.y+y,v.z+z,n.x,n.y,n.z,teinte(f),0,.7,0,lum(f)));}
    for(const k of b.index.array)G.I.push(d[k]);b.dispose();};
  for(const c of[-1,1])boite("livre",.13,.19,.016,c*.065,0,0,c*.3,0,1.2,.36,f=>f?[.93,.9,.82]:couv);
  boite("tel",.072,.145,.009,0,0,0,0,-.05,1.25,.31,()=>[.05,.05,.06]);boite("tel",.064,.132,.002,0,0,-.005,0,-.05,1.25,.31,()=>[.75,.85,.95],f=>f?1:0);
}
const AXE_Y=new THREE.Vector3(0,1,0);
function volumes(){
  const G=geometrie(),bloc=(membre,w,h,l,x,y,z,zone)=>{const b=new THREE.BoxGeometry(w,h,l,1,/jambe|bras/.test(membre)?4:1,1),p=b.attributes.position,n=b.attributes.normal,d=[];
    for(let i=0;i<p.count;i++)d.push(G.sommet(membre,p.getX(i)+x,p.getY(i)+y,p.getZ(i)+z,n.getX(i),n.getY(i),n.getZ(i),[1,1,1],zone,.9,0,0));for(const i of b.index.array)G.I.push(d[i]);b.dispose();};
  bloc("torse",.36,.6,.22,0,1.16,0,1);bloc("tete",.16,.24,.2,0,1.6,0,3);bloc("tete",.18,.08,.22,0,1.71,-.01,4);
  for(const[c,k]of[["G",1],["D",-1]]){bloc("jambe"+c,.14,.9,.17,k*.09,.45,0,2);bloc("bras"+c,.09,.68,.1,k*.22,1.08,0,1);}
  return G.fin();
}
const ZONE={haut:1,haut_sombre:1,bas:2,peau:3,levres:3,cheveux:4},ecran=v=>v<=.0031308?v*12.92:1.055*Math.pow(v,1/2.4)-.055,LU={};
async function lire(fichier){
  return LU[fichier]||=(async()=>{
    const{ouvrir}=await import("./tram-tfs.js"),rep=await fetch("./modeles/personnages/personnages-"+fichier+".glb");if(!rep.ok)throw new Error("personnages : "+rep.status);
    const F=ouvrir(await rep.arrayBuffer()),faits=Object.fromEntries(NOMS.map((n,i)=>[n,geometrie(carrure(i))])),v=new THREE.Vector3(),q=new THREE.Vector3(),mx=new THREE.Matrix4(),nx=new THREE.Matrix3();
    for(const d of F.nodes){if(d.mesh===undefined)continue;
      const[nom,membre]=d.name.split("_"),G=faits[nom];if(membre==="tel")continue;mx.compose(new THREE.Vector3(...d.translation||[0,0,0]),new THREE.Quaternion(...d.rotation||[0,0,0,1]),new THREE.Vector3(...d.scale||[1,1,1]));nx.getNormalMatrix(mx);const envers=mx.determinant()<0;
      for(const p of F.meshes[d.mesh].primitives){
        const pos=F.lire(p.attributes.POSITION),nor=F.lire(p.attributes.NORMAL),M=F.materials[p.material],r=M.pbrMetallicRoughness,c=(r.baseColorFactor||[1,1,1]).slice(0,3).map(ecran),zone=ZONE[M.name]||0,ids=[];
        for(let i=0;i<pos.length;i+=3){v.fromArray(pos,i).applyMatrix4(mx);if(membre==="outil"){v.x+=.1;v.z-=.06;}q.fromArray(nor,i).applyMatrix3(nx).normalize();ids.push(G.sommet(membre,v.x,v.y,v.z,q.x,q.y,q.z,c,zone,r.roughnessFactor??1,r.metallicFactor??1,M.name==="ecran"?1:0));}
        const I=F.lire(p.indices);for(let i=0;i<I.length;i+=3)G.I.push(ids[I[i]],ids[I[i+(envers?2:1)]],ids[I[i+(envers?1:2)]]);
      }}
    NOMS.forEach((n,i)=>{if(i<CIVILS)ajouterObjets(faits[n],i);});
    return NOMS.map(n=>faits[n].fin());
  })().catch(e=>{delete LU[fichier];throw e;});
}

/* ---------- niveaux de détail ---------- */
let etages=[],mat=null,tour=0;const secours=volumes();
function etage(portee,max,geos){
  return{d2:portee*portee,max,lots:geos.map(g=>{
    const q=new THREE.InstancedBufferGeometry(),b=new THREE.InstancedInterleavedBuffer(new Float32Array(max*PAS),PAS).setUsage(THREE.DynamicDrawUsage);q.setIndex(g.index);for(const n in g.attributes)q.setAttribute(n,g.attributes[n]);
    ["ligne1","ligne2","ligne3","poseA","poseB","poseC","bras0","bras1","bras2","bras3","couleurs"].forEach((n,i)=>q.setAttribute(n,new THREE.InterleavedBufferAttribute(b,4,i*4)));
    q.instanceCount=0;const o=new THREE.Mesh(q,mat);o.frustumCulled=false;o.visible=false;o.castShadow=o.receiveShadow=true;groupe.add(o);return{o,b,n:0};})};
}
function monter(nom,modeles){
  for(const e of etages)for(const{o}of e.lots){groupe.remove(o);o.geometry.dispose();}
  if(mat){AMIS.delete(mat);mat.dispose();}
  mat=matiere(nom);if(nom!=="low"){AMIS.add(mat);refleter(mat);}
  etages=PLAN[nom].filter(([f])=>modeles[f]).map(([f,portee,max])=>etage(portee,max,modeles[f]));
  if(!modeles.eco)etages.push(etage(280,256,NOMS.map(()=>secours)));
}
/* appelé à chaque changement de profil graphique (low, medium, high) */
export async function choisirPersonnages(nom){
  const moi=++tour,modeles={};
  await Promise.all(PLAN[nom].map(([f])=>lire(f).then(g=>{modeles[f]=g;},e=>console.warn("Les personnages gardent une forme simple.",e))));
  if(moi!==tour)return;
  monter(nom,modeles);
  for(const e of etages)for(const{o}of e.lots){o.geometry.instanceCount=1;o.visible=true;}
  try{await gameState.rendu.compileAsync(groupe,gameState.camera,gameState.scene);}catch(e){console.warn(e);}
}

/* ---------- avant chaque image ---------- */
const enScene=o=>{let vu=true;for(;o.parent;o=o.parent)vu&&=o.visible;return o===gameState.scene?vu:null;};
const DEMI_TOUR=new THREE.Matrix4().makeRotationY(Math.PI),proches=[];let avant=0;
export function majPersonnages(portee){
  if(!etages.length)monter("low",{});
  const t0=performance.now(),dt=Math.min(.1,Math.max(.001,(t0-avant)/1000)),t=t0/1000,{x,z}=gameState.camera.position,R=(260*portee)**2;avant=t0;proches.length=0;
  for(let i=libres.length-1;i>=0;i--){const p=libres[i],vu=enScene(p.o);
    if(vu===null&&p.ephemere){libres.splice(i,1);continue;}
    if(!vu){p.x=NaN;continue;}
    p.o.updateWorldMatrix(true,false);p.m.copy(p.o.matrixWorld);const e=p.m.elements;p.d2=(e[12]-x)**2+(e[14]-z)**2;
    /* la marche suit la distance parcourue ; un saut (nouveau trajet) ne compte pas */
    const l=Math.hypot(e[12]-p.x,e[14]-p.z),v=l/dt;p.x=e[12];p.z=e[14];
    const marche=p.pose!=="chute"&&l<2&&v>.25;p.marche+=((marche?1:0)-p.marche)*Math.min(1,dt*9);if(marche)p.pas=(p.pas||0)+l*4.1/p.k;
    if(p.d2<R){if(p.dos)p.m.multiply(DEMI_TOUR);proches.push(p);}}
  let hote=null,vu=false;
  for(const b of bords)for(let i=0;i<b.n;i++){const p=b.l[i];
    if(p.hote!==hote){hote=p.hote;vu=enScene(hote);if(vu)hote.updateWorldMatrix(true,false);}
    if(!vu)continue;p.m.multiplyMatrices(hote.matrixWorld,p.l);const e=p.m.elements;p.d2=(e[12]-x)**2+(e[14]-z)**2;if(p.d2<R)proches.push(p);}
  proches.sort((a,b)=>a.d2-b.d2);
  for(const e of etages)for(const l of e.lots)l.n=0;
  for(const p of proches){
    const e=etages.find(e=>p.d2<e.d2&&e.lots[p.n].n<e.max);if(!e)continue;
    const l=e.lots[p.n],a=l.b.array,j=l.n++*PAS,m=p.m.elements,k=p.k,bas=poser(p,t)*k;
    for(let i=0;i<3;i++){for(let c=0;c<3;c++)a[j+i*4+c]=m[c*4+i]*k;a[j+i*4+3]=m[12+i]-bas*m[4+i];}
    a.set(ENVOI,j+12);for(let i=0;i<4;i++)a[j+40+i]=p.c[i];
  }
  for(const e of etages)for(const{o,b,n}of e.lots){o.geometry.instanceCount=n;o.visible=n>0;if(n){b.clearUpdateRanges();b.addUpdateRange(0,n*PAS);b.needsUpdate=true;}}
}
/* contrôle : combien à chaque niveau */
export const comptesPersonnages=()=>({libres:libres.length,bord:bords.reduce((s,b)=>s+b.n,0),niveaux:etages.map(e=>e.lots.map(l=>l.n))});
