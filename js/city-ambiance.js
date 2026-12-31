/* heure, météo, éclairage et Noël */
import {gameState} from "./state.js";
import {L1} from "./lignes.js";
import {THREE,T,$,V} from "./outils.js";
import {MONDE} from "./donnees.js";
import {lire,lireCm,COROLLES,VOIE,CUT,dansTalus,SOUT,profS,surAxe,relief,tranchee,RES,BR,procheReseau,point,TR,dansTranchee,tang,arret,iH,iCN} from "./city-trace.js";
import {sansRepetition,KCAB,KDED,dedans_,mat,verre,BOITE,POTEAUX,boite,SOLTEX,MAT,zones,NEIGE,MOUILLE,updateWeatherMaterials,majReflets} from "./textures.js";
import {profEau} from "./city-sol.js";
import {surLigne,enRoute} from "./city-voies.js";
import {hauteurBati} from "./city-batiments.js";
import {surQuai,TOUTES_FILES,arretsSur} from "./city-stations.js";
import {LOIRE} from "./city-decor.js";
import {couronnes,PORTEE} from "./city-arbres.js";
import {reculNez,TOUTES} from "./tram.js";
import {VUES,dire} from "./tram-conduite.js";
import {cab,poste,noir,montants,pluieVitre,enCabine,posteModele} from "./tram-cabine.js";
import {cv} from "./ui.js";
import {trafic} from "./traffic.js";

/* ---------- ambiance : heure, météo, Noël ---------- */
export const amb=(()=>{
  const HEURES={lever:"Lever",midi:"Midi",coucher:"Coucher",nuit:"Nuit"},METEOS={soleil:"Soleil",pluie:"Pluie",brouillard:"Brouillard",neige:"Neige"};
  const choix={h:"midi",m:"soleil",n:false,ah:true,am:true};
  try{const c=JSON.parse(localStorage.getItem("tram-ambiance"));if(c&&HEURES[c.h]&&METEOS[c.m])Object.assign(choix,c);}catch(e){}
  let g=987654;const hasard=()=>(g=(g*48271)%2147483647)/2147483647;
  const C=c=>new THREE.Color(c);

  /* les quatre moments : ciel (zénith, milieu, horizon), astre, lumières, teinte "temps couvert" */
  const H={
    lever:{z:0x2f4a8c,mi:0xc79ac2,ho:0xffb06a,astre:0xffe0a8,dir:[.96,.1,.25],lueur:1,nu:.5,nc:0xffb3a0,no:0x7d6a9e,
      hs:0xcdb6da,hg:0x4a4444,hi:.64,sc:0xffb680,si:.62,sd:[1,.42,.35],brume:0xe9b9a6,gris:[0x8d8494,0xd2bdb6,0xc3b8c8],fen:.3,lamp:.45,etoiles:.06},
    midi:{z:0x3f7fd0,mi:0x86b9e8,ho:0xc6def0,astre:0xfff8e6,dir:[.25,.8,.55],lueur:.45,nu:.32,nc:0xffffff,no:0xb9c6d6,
      hs:0xdcecff,hg:0x55604c,hi:.8,sc:0xfff2dc,si:.58,sd:[.4,1,.55],brume:0xa9c9e3,gris:[0x8e98a3,0xc4cacf,0xc4ced9],fen:0,lamp:0,etoiles:0},
    coucher:{z:0x1f2562,mi:0xb4477f,ho:0xff6a1f,astre:0xffc070,dir:[-.96,.075,.25],lueur:1.25,nu:.58,nc:0xff8a48,no:0x5b316a,
      hs:0xbfa6bc,hg:0x49464a,hi:.72,sc:0xff8540,si:.72,sd:[-1,.34,.35],brume:0xd8805e,gris:[0x756270,0xbf9a92,0xb09aac],fen:.5,lamp:.65,etoiles:.12},
    nuit:{z:0x030716,mi:0x0a1430,ho:0x223056,astre:0xdfe6f5,dir:[-.45,.42,-.79],lueur:.25,nu:.25,nc:0x2b375e,no:0x0c1230,
      hs:0x7f92c0,hg:0x343746,hi:.68,sc:0x93a9da,si:.17,sd:[-.45,.8,-.4],brume:0x16203a,gris:[0x161c2a,0x252d40,0x232d48],fen:1,lamp:1,etoiles:1}
  };

  /* ---- ciel ---- */
  const coul=()=>T.uniform(C(0)),U={zen:coul(),mil:coul(),hor:coul(),astre:coul(),dir:T.uniform(V(0,1,0)),lueur:T.uniform(1),disque:T.uniform(1),
    couv:T.uniform(.3),nc:coul(),no:coul(),etoiles:T.uniform(0),temps:T.uniform(0)};
  const couleurCiel=T.Fn(()=>{
    const{vec2,vec3,float,sin,fract,dot,floor,mix,max,pow,smoothstep,clamp,step,select,normalize}=T;
    const h2=p=>fract(sin(dot(p,vec2(127.1,311.7))).mul(43758.5453));
    const h3=p=>fract(sin(dot(p,vec3(12.9898,78.233,37.719))).mul(43758.5453));
    const br=p=>{const i=floor(p),f0=fract(p),f=f0.mul(f0).mul(f0.mul(-2).add(3));
      return mix(mix(h2(i),h2(i.add(vec2(1,0))),f.x),mix(h2(i.add(vec2(0,1))),h2(i.add(vec2(1,1))),f.x),f.y);};
    const fbm=p0=>{let p=p0,a=.5,t=float(0);for(let i=0;i<5;i++){t=t.add(br(p).mul(a));p=p.mul(2.03).add(vec2(17,9));a*=.5;}return t;};
    const d=normalize(T.positionLocal).toVar(),h=max(d.y,0).toVar();
    const c=mix(U.hor,U.mil,smoothstep(0,.16,h)).toVar();c.assign(mix(c,U.zen,smoothstep(.10,.62,h)));
    const sol=max(dot(d,normalize(U.dir)),0).toVar();
    const azim=max(dot(normalize(d.xz.add(vec2(1e-5))),normalize(U.dir.xz.add(vec2(1e-5)))),0);
    c.addAssign(U.astre.mul(U.lueur).mul(pow(azim,6).mul(smoothstep(0,.22,h).oneMinus()).mul(.28).add(pow(sol,10).mul(.30)).add(pow(sol,90).mul(.42))));
    T.If(U.etoiles.greaterThan(.01),()=>{const q=floor(d.mul(260)),e=step(.9965,h3(q));
      c.addAssign(vec3(e.mul(U.etoiles).mul(h3(q.add(7)).mul(.6).add(.4)).mul(smoothstep(.04,.25,h))));});
    const seuil=select(U.lueur.lessThan(.3),float(.99972),float(.99925));
    c.assign(mix(c,U.astre.mul(1.08),smoothstep(seuil,seuil.add(.00012),sol).mul(U.disque)));
    T.If(U.couv.greaterThan(.01).and(d.y.greaterThan(0)),()=>{
      const uv=d.xz.div(d.y.add(.16)).mul(1.15).add(vec2(U.temps.mul(.004),U.temps.mul(.0015)));
      const n=fbm(uv),m=smoothstep(float(.78).sub(U.couv.mul(.55)),float(1.02).sub(U.couv.mul(.45)),n).mul(smoothstep(.015,.11,d.y));
      const ec=clamp(pow(sol,3).mul(.8).add(fbm(uv.mul(2.7).add(3)).mul(.9)).sub(.25),0,1);
      const cn=mix(U.no,U.nc,ec).add(U.astre.mul(pow(sol,16)).mul(.25).mul(U.lueur));
      c.assign(mix(c,cn,m.mul(.92)));});
    return T.vec4(c,1);
  });
  const matCiel=new THREE.MeshBasicNodeMaterial({side:THREE.BackSide,depthWrite:false,depthTest:false,fog:false});
  matCiel.colorNode=couleurCiel();matCiel.userData.plat=true;
  const ciel=new THREE.Mesh(new THREE.SphereGeometry(1100,32,20),matCiel);
  ciel.frustumCulled=false;ciel.renderOrder=-100;gameState.scene.add(ciel);
  const hemi=gameState.scene.children.find(o=>o.isHemisphereLight);
  /* ce que renvoient vitres, rames et rails : le même ciel, au-dessus d'un sol à la couleur du moment */
  const miroir=new THREE.Scene(),solMiroir=new THREE.Mesh(new THREE.CircleGeometry(1000,24),new THREE.MeshBasicMaterial({fog:false}));
  solMiroir.rotation.x=-Math.PI/2;solMiroir.position.y=-25;miroir.add(new THREE.Mesh(ciel.geometry,matCiel),solMiroir);

  /* ---- neige posée et sol mouillé : retouche des matériaux du décor ---- */
  const faits=new Set();
  /* l'herbe suit la saison : hiver terne, printemps vif, été jauni, automne roux */
  const SAISON=[[.9,.93,.92],[1,1.05,.92],[1.1,1.03,.82],[1.08,.96,.82]][gameState.saison];
  const FLAQUES=SOLTEX,couleurSol=(genre,plat,base,SOLTEX,fin,sols,uv)=>T.Fn(()=>{
    const{vec3,vec4,float,mix,max,dot,smoothstep,step,floor,select,positionWorld,texture}=T;
    const c=base.toVar(),P=T.materialReference("solPart","float"),pl=smoothstep(.3,.75,plat).toVar();
    const M=positionWorld,g=floor(genre.add(.5)).toVar();if(fin)g.assign(select(g.equal(9),float(2),g));
    const est=v=>g.equal(float(v));
    const choisir=(defaut,paires)=>paires.reduce((r,[v,x])=>select(est(v),x,r),defaut);
    const ech=choisir(float(3),[[2,float(2.4)],[3,float(4.5)],[4,float(4)],[5,float(2)],[6,float(8)],[7,float(.9)],[8,float(4.5)]]);
    const amp=choisir(float(0),[[1,float(.7)],[2,float(.7)],[3,float(.4)],[4,float(.9)],[5,float(.85)],[6,float(.35)],[7,float(.6)],[8,float(.4)]]);
    const R=vec4(1,0,0,0),G=vec4(0,1,0,0),B=vec4(0,0,1,0),A=vec4(0,0,0,1);
    const canal=choisir(R,[[2,G],[4,B],[5,A],[7,A]]);
    const motif=dot(texture(SOLTEX,M.xz.div(ech)).sub(.50196),canal);
    const paves=uv&&sols&&sols.pave,uvP=paves&&T.uv(),voie=(paves?step(50,uvP.x).mul(pl):float(0)).toVar();
    const matiere=(sols?select(sols.ballast?est(4).or(est(5)):est(4),pl,float(0)):float(0)).toVar(),dessin=float(1).sub(voie.max(matiere));   // pavés des voies, ballast et gazon : leur propre image remplace le motif commun
    c.mulAssign(float(1).add(motif.mul(amp).mul(pl).mul(dessin)));
    if(paves)c.assign(mix(c,(sols.creux?texture(paves,uvP.div(2.4).add(sols.creux.xy)).grad(T.dFdx(uvP.div(2.4)),T.dFdy(uvP.div(2.4))):texture(paves,uvP.div(2.4))).rgb.mul(.92).mul(MOUILLE.mul(.2).oneMinus()),voie));
    if(sols){let t=sansRepetition(sols.herbe,sols.creux).rgb.mul(mix(vec3(1.1,1.03,.84),vec3(.9,.98,1.04),smoothstep(.34,.66,texture(SOLTEX,M.xz.div(43)).level(5).b)));   // le gazon n'a pas la même teinte partout
      if(sols.ballast)t=mix(t,sansRepetition(sols.ballast,sols.creux).rgb,select(est(5),float(1),float(0)));c.mulAssign(mix(vec3(1),t.mul(2),matiere));
      c.mulAssign(mix(vec3(1),t.mul(2).mul(vec3(.84,.97,.66)),select(est(6),pl.mul(smoothstep(.36,.6,texture(SOLTEX,M.xz.div(61)).level(5).b).mul(.4).add(.6)),float(0))));}   // terrain de fond : la même herbe, plus terne et moins verte par endroits
    if(sols&&sols.creux)c.mulAssign(sols.creux.z);
    if(fin&&!L1){   // grandes dalles de granit : rangs de 60 cm, joints alternés, dans l'axe de Commerce à Place du Cirque
      const d=T.vec2(M.x.mul(.96).add(M.z.mul(-.28)),M.x.mul(.28).add(M.z.mul(.96))),j=floor(d.x.div(.6)),u=d.y.div(1.1).add(j.mul(.5)),i=floor(u),a=T.fract(d.x.div(.6)),b=T.fract(u);
      const joint=smoothstep(.0,.035,T.min(a,a.oneMinus())).mul(smoothstep(.0,.02,T.min(b,b.oneMinus()))),ton=T.fract(T.sin(i.mul(12.9898).add(j.mul(78.233))).mul(43758.5453)).mul(.16).add(.92);
      c.mulAssign(select(est(8),mix(mix(float(.62),ton,joint),float(.97),max(pl.oneMinus(),smoothstep(14,55,T.positionView.length()))),float(1)));}
    if(fin)c.mulAssign(select(est(4).or(est(6)),vec3(...SAISON),vec3(1)));
    if(fin)c.mulAssign(mix(vec3(1),mix(vec3(.93,.97,1.03),vec3(1.05,1.01,.94),smoothstep(-.02,.16,motif)),select(est(2),pl.mul(smoothstep(-.3,-.12,motif)),float(0)).mul(dessin)));   /* granit gris-bleu ou beige */
    const a1=texture(FLAQUES,M.xz.div(277)).b;
    c.mulAssign(mix(vec3(1),vec3(.93,1,.87),smoothstep(.44,.60,a1).mul(pl).mul(select(est(6),float(1),float(0)))));
    c.mulAssign(float(1).sub(MOUILLE.mul(.3).mul(pl)));
    const fl=(fin?smoothstep(.52,.6,texture(FLAQUES,M.xz.div(29)).level(4).b):smoothstep(.54,.63,texture(SOLTEX,M.xz.div(29)).b)).mul(MOUILLE).mul(pl).mul(step(.5,g)).mul(step(M.y,.5)).mul(select(g.lessThan(7.5),float(1),float(0)));
    c.assign(mix(c,vec3(.34,.41,.50),fl.mul(.55)));
    c.assign(mix(c,vec3(.95,.975,1.04),NEIGE.mul(max(P,select(est(4),float(.86),float(0)))).mul(pl)));
    return c;
  })();
  gameState.SOL=b=>{
    const genre=b.geometry.hasAttribute("genre")?T.attribute("genre","float"):T.float(0);
    const ny=T.normalWorldGeometry.y,plat=b.object.isInstancedMesh?ny:T.abs(ny);
    T.diffuseColor.rgb.assign(couleurSol(genre,plat,T.diffuseColor.rgb,b.material.solTex||SOLTEX,!!b.material.solTex,b.material.sols,b.geometry.hasAttribute("uv")));
  };
  function retoucher(m,part){
    if(!m||!m.isMeshLambertMaterial||faits.has(m))return;faits.add(m);
    m.userData.part=part;m.solPart=part;gameState.RETOUCHE=retoucher;m.needsUpdate=true;
  }
  const reserves=new Set(),copies=new Map(),exclus=new Set([...TOUTES.map(r=>r.groupe),gameState.bord.sortants,trafic.groupe,trafic.mats2,gameState.sigTram.groupe,cab,ciel]);
  TOUTES_FILES.forEach(f=>f.forEach(p=>exclus.add(p)));
  for(const e of exclus)e.traverse(o=>{if(o.material)reserves.add(o.material);});
  gameState.scene.traverse(o=>{
    if(!o.material)return;let p=o;while(p){if(exclus.has(p))return;p=p.parent;}
    let m=o.material;if(reserves.has(m)){if(!copies.has(m))copies.set(m,m.clone());o.material=m=copies.get(m);}
    retoucher(m,m===MAT.rail||m===MAT.eau?0:m===MAT.lit?.45:m===MAT.route||m===MAT.passage?.4:m===MAT.aire?.72:1);
  });

  /* ---- images de base : halo rond, étoile ---- */
  function toileRonde(dur){const c=document.createElement("canvas");c.width=c.height=64;const x=c.getContext("2d"),gr=x.createRadialGradient(32,32,0,32,32,32);
    gr.addColorStop(0,"rgba(255,255,255,1)");gr.addColorStop(dur,"rgba(255,255,255,.55)");gr.addColorStop(1,"rgba(255,255,255,0)");x.fillStyle=gr;x.fillRect(0,0,64,64);return new THREE.CanvasTexture(c);}
  const rond=toileRonde(.35),net=toileRonde(.75);
  const CARRE=new THREE.PlaneGeometry(1,1);
  const matPoints=p=>{const m=new THREE.PointsNodeMaterial(p);m.positionNode=T.attribute("ipos","vec3");return m;};
  /* geo garde ses tableaux : position et couleur deviennent des attributs par copie */
  function nuage(geo,m){
    if(!geo.userData.q){const q=new THREE.BufferGeometry();q.setIndex(CARRE.index);q.setAttribute("position",CARRE.attributes.position);q.setAttribute("uv",CARRE.attributes.uv);
      const p=new THREE.InstancedBufferAttribute(geo.attributes.position.array,3);q.setAttribute("ipos",p);geo.setAttribute("position",p);
      if(geo.attributes.color)q.setAttribute("color",new THREE.InstancedBufferAttribute(geo.attributes.color.array,3));geo.userData.q=q;}
    const o=new THREE.Sprite(m);o.geometry=geo.userData.q;o.count=geo.attributes.position.count;o.frustumCulled=false;return o;
  }
  const HALO=matPoints({color:0xffd9a0,size:3.4,map:rond,transparent:true,depthWrite:false,opacity:.8});
  const TACHE=new THREE.MeshBasicMaterial({color:0xffc678,map:rond,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false,opacity:.3,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-4});
  const TETE=new THREE.MeshBasicMaterial({color:0x8a8f94}),MAT_POT=new THREE.MeshLambertMaterial({color:0x2b3134});
  function points(liste,m,couleurs){const geo=new THREE.BufferGeometry();geo.setAttribute("position",new THREE.Float32BufferAttribute(liste,3));
    if(couleurs)geo.setAttribute("color",new THREE.Float32BufferAttribute(couleurs,3));return nuage(geo,m);}

  /* ---- lampadaires : le long de la voie, des quais et des rues proches ---- */
  const lampes=[],prises=new Map();
  const libre=(x,z,d,bas)=>!hauteurBati(x,z)&&!profEau(x,z)&&(bas||Math.abs(relief(x,z))<.2)&&!surLigne(x,z,d);
  const couloirs=TR?[TR.A,TR.B].map(lireCm):[],surCouloir=(x,z)=>couloirs.some(p=>{for(let i=1;i<p.length;i++){const a=p[i-1],b=p[i],dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1)));if(Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t)<2.4)return true;}return false;});
  function lampe(x,z,h){if(surCouloir(x,z)||dansTalus(x,z,1.5)||COROLLES.flat().some(([u,v,R])=>Math.hypot(x-u,z-v)<R+.3))return;
    if(enRoute(x,z)){let ok=null;chercher:for(const r of[1,1.8,2.6,3.5,4.5,6])for(let a=0;a<12;a++){const u=x+Math.cos(a*Math.PI/6)*r,v=z+Math.sin(a*Math.PI/6)*r;if(!enRoute(u,v)&&!hauteurBati(u,v)&&!surLigne(u,v,2.6)){ok=[u,v];break chercher;}}
      if(!ok)return;[x,z]=ok;}const k=Math.floor(x/17)+","+Math.floor(z/17);if(prises.has(k))return;prises.set(k,1);lampes.push([x,z,h]);}
  for(let s=20;s<gameState.LONG;s+=31){const k=MONDE.st.findIndex(a=>Math.abs(a[0]-s)<30),off=k<0?5:gameState.cote[k]*(MONDE.st[k][2]+3.4),p=point(s,VOIE+off);if(libre(p.x,p.z,2.8,true)&&!dansTranchee(p.x,p.z,1.5))lampe(p.x,p.z,k<0?6.4:4.4);}
  for(const[c,w,,code]of MONDE.rues){
    if(c!==0)continue;const pts=lire(code);let d=8;
    for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(!l)continue;
      for(;d<l;d+=36){const x=a[0]+(b[0]-a[0])*d/l-(b[1]-a[1])/l*(w/2+.7),z=a[1]+(b[1]-a[1])*d/l+(b[0]-a[0])/l*(w/2+.7);
        if(procheReseau(x,z,120)&&libre(x,z,3.2))lampe(x,z,6.2);}
      d-=l;}
  }
  for(const[ch,cle]of[[BR.hA,0],[BR.tA,0]].filter(b=>b[0]))for(let s=20;s<ch.L;s+=31){const pres2=arretsSur(ch,cle).some(a=>Math.abs(a.s-s)<30),q=ch.pt(s,pres2?6.6:5);if(libre(q.x,q.z,2.8,true))lampe(q.x,q.z,pres2?4.4:6.4);}
  for(const[x,z,h]of LOIRE.lampes)lampe(x,z,h);
  for(let i=4;i<LOIRE.rue.length;i+=6){const a=LOIRE.rue[i-1],b=LOIRE.rue[i],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;lampe(b[0]-(b[1]-a[1])/l*4.3,b[1]+(b[0]-a[0])/l*4.3,6.2);}
  /* entre Manufacture et Gare Nord : deux rangées régulières le long du boulevard ; rien dans la trémie de la gare */
  if(L1){const trajet=(a,b)=>{const t=[a];let fin=a;for(let n=0;n<40&&fin[0]<b;n++){let mieux=null;for(const[c,w,,code]of MONDE.rues){if(c!==0)continue;const p=lire(code);
        for(const q of[p,p.slice().reverse()])if(Math.hypot(q[0][0]-fin[0],q[0][1]-fin[1])<1.5&&q[q.length-1][0]>fin[0]+1&&(!mieux||w>mieux.w))mieux={w,q};}
      if(!mieux)break;t.push(...mieux.q.slice(1));fin=t[t.length-1];}return t;};
    /* un lampadaire tous les 30 m le long d'une ligne, décalé de ec mètres du côté cote (-1 = nord, 1 = sud) */
    const rangee=(p,depart,ec,cote)=>{const o=[];let d=depart;for(let i=1;i<p.length;i++){const a=p[i-1],b=p[i],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);if(!l)continue;
        for(;d<l;d+=30){const sg=(dx>0?cote:-cote),e=ec(a[0]+dx*d/l),x=a[0]+dx*d/l-dz/l*e*sg,z=a[1]+dz*d/l+dx/l*e*sg;if(x<1350&&!hauteurBati(x,z))o.push([x,z,6.2]);}d-=l;}return o.map(([x,z,y])=>{if(!enRoute(x,z))return[x,z,y];for(const r of[1,1.8,2.6,3.5])for(let a=0;a<8;a++){const u=x+Math.cos(a*Math.PI/4)*r,v=z+Math.sin(a*Math.PI/4)*r;if(!enRoute(u,v)&&!hauteurBati(u,v)&&!surLigne(u,v,2.6))return[u,v,y];}return[x,z,y];});};
    const boulevard=[[1006,1103],[1101,1076],[1113,1073]].concat(trajet([1113,1073],1345).slice(1)),
      sud=[[1010,1117],[1019,1113],[1243,1051]];
    const zone=(x,z)=>x>998&&x<1352&&!surQuai({x,z})&&!!gameState.aller.proche(x,z,24);
    for(let i=lampes.length-1;i>=0;i--){const[x,z]=lampes[i];const[e,s]=surAxe(x,z);
      if(zone(x,z)||x>780&&x<1130&&e<SOUT.hw+.6&&profS(s)>.05&&(s<SOUT.a||s>SOUT.b))lampes.splice(i,1);}
    lampes.push(...rangee(boulevard,8,x=>x<1112?SOUT.hw+.9:4,-1),...rangee(sud,23,x=>2.3,1));
    window.__lampesGN=[boulevard.length,lampes.length];
  }
  const lots=new Map(),zLampes=[],DEBOUT=new THREE.Matrix4();
  for(const l of lampes){const k=Math.floor(l[0]/220)+","+Math.floor(l[1]/220);(lots.get(k)||lots.set(k,[]).get(k)).push(l);}
  const plat=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2);
  for(const liste of lots.values()){
    const gr=new THREE.Group(),n=liste.length,o=new THREE.Object3D();
    const pot=new THREE.InstancedMesh(BOITE,MAT_POT,n),tet=new THREE.InstancedMesh(BOITE,TETE,n),tac=new THREE.InstancedMesh(plat,TACHE,n),halo=[];
    liste.forEach(([x,z,h],i)=>{
      const y=tranchee(x,z);o.position.set(x,y+h/2,z);o.scale.set(.13,h,.13);o.updateMatrix();pot.setMatrixAt(i,o.matrix);
      o.position.set(x,y+h+.08,z);o.scale.set(.55,.18,.55);o.updateMatrix();tet.setMatrixAt(i,o.matrix);
      o.position.set(x,y+(surQuai({x,z})?.37:.09),z);o.scale.set(h*2.4,1,h*2.4);o.updateMatrix();tac.setMatrixAt(i,o.matrix);
      halo.push(x,y+h,z);});
    for(const m of[pot,tet,tac]){m.frustumCulled=false;gr.add(m);}
    const pts=points(halo,HALO);gr.add(pts);gr.userData={tac,pts};
    let cx=0,cz=0;for(const l of liste){cx+=l[0]/n;cz+=l[1]/n;}
    gameState.scene.add(gr);zones.push({o:gr,x:cx,z:cz,R:650});zLampes.push(gr);
    /* renversé par une rame : le lampadaire bascule et s'éteint */
    const m0=[pot,tet,tac].map(m=>m.instanceMatrix.array.slice()),A=new THREE.Matrix4(),RIEN=new THREE.Matrix4().makeScale(0,0,0),lueur=pts.geometry.attributes.ipos;
    liste.forEach(([x,z,h],i)=>{const y=tranchee(x,z);POTEAUX.push({x,y,z,butee:()=>1.52,poser(M){const debout=M.equals(DEBOUT);
      [pot,tet,tac].forEach((m,k)=>{A.fromArray(m0[k],i*16);m.setMatrixAt(i,k<2?A.premultiply(M):debout?A:RIEN);m.instanceMatrix.needsUpdate=true;});
      if(lueur){lueur.setY(i,debout?y+h:-90);lueur.needsUpdate=true;}}});});
  }
  retoucher(MAT_POT,1);
  { /* appliques sur les murs de la tranchée, sous le boulevard */
    const places=[];
    for(const rings of MONDE.coupe)for(const code of rings){const r=lire(code);let d=4;
      for(let i=0;i<r.length;i++){const p=r[i],n=r[(i+1)%r.length],l=Math.hypot(n[0]-p[0],n[1]-p[1]);if(!l)continue;
        for(;d<l;d+=9){const x=p[0]+(n[0]-p[0])*d/l,z=p[1]+(n[1]-p[1])*d/l,y=relief(x,z),v=gameState.aller.proche(x,z,25);if(y>-2.2||!v)continue;
          const q=gameState.aller.pt(v.s),dl=Math.hypot(q.x-x,q.z-z)||1;places.push([x,y,z,(q.x-x)/dl,(q.z-z)/dl]);}
        d-=l;}}
    if(places.length){
      const gr=new THREE.Group(),o=new THREE.Object3D(),halo=[],n=places.length;
      const tet=new THREE.InstancedMesh(BOITE,TETE,n),tac=new THREE.InstancedMesh(plat,TACHE,n);
      places.forEach(([x,y,z,ux,uz],i)=>{
        o.position.set(x+ux*.2,y+3,z+uz*.2);o.scale.set(.36,.22,.36);o.updateMatrix();tet.setMatrixAt(i,o.matrix);
        o.position.set(x+ux*1.6,y+.1,z+uz*1.6);o.scale.set(9,1,9);o.updateMatrix();tac.setMatrixAt(i,o.matrix);
        halo.push(x+ux*.35,y+3,z+uz*.35);});
      tet.frustumCulled=tac.frustumCulled=false;const pts=points(halo,HALO);gr.add(tet,tac,pts);gr.userData={tac,pts};
      gameState.scene.add(gr);zones.push({o:gr,x:CUT.x,z:CUT.z,R:650});zLampes.push(gr);
    }
  }

  /* ---- la rame de nuit : phares, feux, plafonniers, faisceau au sol ---- */
  const LUM=new THREE.MeshBasicMaterial({color:0xfff1d0}),PHARE=new THREE.MeshBasicMaterial({color:0xfffbe8}),FEU=new THREE.MeshBasicMaterial({color:0xff3b2f});
  const nuit=[],faisceaux=[],dedans=dedans_;
  const INTERIEUR=[0xc7a577,0x343a40,0xd9bb8c,0x1c2437,0xc9d0d3,0xc47a48,0x46bf35,0x1877a6,0xe3dab2,0x2b2f36,0x2456a8,0xece7b4,0x8b9096,0x4a4d52,0x23262b,0x1d1f23,0xc3c8cc,0x9aa1a8];
  for(const r of TOUTES)r.groupe.traverse(o=>{const m=o.material;
    if(!m||!m.isMeshLambertMaterial||!INTERIEUR.includes(m.color.getHex()))return;
    if(!dedans.has(m))dedans.set(m,m.clone());o.material=dedans.get(m);});
  const toileFaisceau=(()=>{const c=document.createElement("canvas");c.width=64;c.height=256;const x=c.getContext("2d");
    for(let y=0;y<256;y++){const t=y/255,w=10+22*(1-t),a=Math.pow(t,1.3)*Math.min(1,(1-t)*2.6)*Math.min(1,t*3),gr=x.createLinearGradient(32-w,0,32+w,0);
      gr.addColorStop(0,"rgba(255,255,255,0)");gr.addColorStop(.5,"rgba(255,255,255,"+a+")");gr.addColorStop(1,"rgba(255,255,255,0)");x.fillStyle=gr;x.fillRect(32-w,y,2*w,1);}
    return new THREE.CanvasTexture(c);})();
  const FAISCEAU=new THREE.MeshBasicMaterial({color:0xfff0c4,map:toileFaisceau,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false,opacity:.5,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-6,side:THREE.DoubleSide});
  for(const r of TOUTES){
    r.mods.forEach((g,i)=>{const m=r.MODS[i],len=m.len,nz=m.bout?r.nl:0;
      const droit=len-nz,centre3=m.bout==="av"?nz/2:m.bout==="ar"?-nz/2:0;
      for(const c of[-.5,.5]){const b=boite(g,.12,.03,droit*.72,c,r.yPlaf,centre3,LUM);nuit.push(b);}
      if(m.bout){const s=m.bout==="av"?-1:1;for(const{x,y}of r.phares)for(const c of[-1,1]){const b=boite(g,.2,.11,.06,c*x,y,s*(len/2-reculNez(r,y)+.02),s<0?PHARE:FEU);nuit.push(b);}}});
    if(r.role==="panne")continue;
    const f=new THREE.Mesh(new THREE.PlaneGeometry(9,30).rotateX(-Math.PI/2),FAISCEAU);f.visible=false;gameState.scene.add(f);faisceaux.push({r,f});
  }
  let eclaire=false;

  /* ---- pluie et neige qui tombent autour de la caméra ---- */
  const NP=2600,NF=3200,pluiePos=new Float32Array(NP*6),neigePos=new Float32Array(NF*3);
  const gouttes=[],flocons=[];
  for(let i=0;i<NP;i++)gouttes.push([hasard()*36-18,hasard()*16,hasard()*36-18]);
  for(let i=0;i<NF;i++)flocons.push([hasard()*40-20,hasard()*16,hasard()*40-20,hasard()*6.28]);
  const geoP=new THREE.BufferGeometry();geoP.setAttribute("position",new THREE.BufferAttribute(pluiePos,3));
  const geoF=new THREE.BufferGeometry();geoF.setAttribute("position",new THREE.BufferAttribute(neigePos,3));
  const MPLUIE=new THREE.LineBasicMaterial({color:0xb8c8dc,transparent:true,opacity:.55,depthWrite:false});
  const MNEIGE=matPoints({color:0xffffff,size:.11,map:net,transparent:true,depthWrite:false,opacity:.95});
  const pluie=new THREE.LineSegments(geoP,MPLUIE),neige=nuage(geoF,MNEIGE);
  pluie.frustumCulled=neige.frustumCulled=false;gameState.scene.add(pluie,neige);
  const inverses=Array.from({length:7},()=>new THREE.Matrix4()),q=V(0,0,0),regard=V(0,0,0),milieu=V(0,0,0);
  function dansRame(x,y,z){
    for(let i=0;i<gameState.rame.mods.length;i++){const g=gameState.rame.mods[i],m=gameState.rame.MODS[i],large=m.len>9?m.len*m.len/3:70,dx=x-g.position.x,dz=z-g.position.z;if(dx*dx+dz*dz>large||y>g.position.y+3.7)continue;
      q.set(x,y,z).applyMatrix4(inverses[i]);if(Math.abs(q.x)<1.4&&Math.abs(q.z)<m.len/2+(m.bout?.6:.1))return true;}
    return false;
  }
  const boucle=(v,c,d)=>c+((v-c+d/2)%d+d)%d-d/2;
  let toitH=null;
  function sousToit(x,y,z){if(!toitH){const w=window.__preau;if(!w)return false;const a=point(gameState.sStop[iH]+w[2]),b=point(gameState.sStop[iH]+w[3]);toitH={ax:a.x,az:a.z,dx:b.x-a.x,dz:b.z-a.z};}
    const t=((x-toitH.ax)*toitH.dx+(z-toitH.az)*toitH.dz)/(toitH.dx**2+toitH.dz**2);if(t<0||t>1||y>8.5)return false;return Math.hypot(x-toitH.ax-toitH.dx*t,z-toitH.az-toitH.dz*t)<12.5;}
  function tomber(liste,pos,dt,vitesse,flocon,t){
    gameState.camera.getWorldDirection(regard);milieu.copy(gameState.camera.position).addScaledVector(regard,13);
    const sol=Math.max(-6,Math.min(milieu.y-8,gameState.camera.position.y-4)),cote2=flocon?40:36;
    gameState.rame.mods.forEach((g,i)=>inverses[i].copy(g.matrixWorld).invert());
    for(let i=0;i<liste.length;i++){
      const p=liste[i];p[1]-=vitesse*dt*(flocon?.7+.6*((i%7)/7):1);if(p[1]<0)p[1]+=16;
      p[0]=boucle(p[0],milieu.x,cote2);p[2]=boucle(p[2],milieu.z,cote2);
      let x=p[0],y=p[1]+Math.max(sol,-.2),z=p[2];
      if(flocon){x+=Math.sin(t*.9+p[3])*.35;z+=Math.cos(t*.7+p[3]*2)*.35;}
      const cache=(x-gameState.camera.position.x)**2+(y-gameState.camera.position.y)**2+(z-gameState.camera.position.z)**2<5||dansRame(x,y,z)||sousToit(x,y,z);
      if(cache)y=-50;
      if(flocon){pos[i*3]=x;pos[i*3+1]=y;pos[i*3+2]=z;}
      else{pos[i*6]=x;pos[i*6+1]=y;pos[i*6+2]=z;pos[i*6+3]=x+.04;pos[i*6+4]=y+(cache?0:.55);pos[i*6+5]=z+.02;}
    }
  }

  /* ---- pare-brise : gouttes et essuie-glace (vue conducteur) ---- */
  const vitre=document.createElement("canvas");vitre.width=512;vitre.height=320;const vx=vitre.getContext("2d");
  const tVitre=new THREE.CanvasTexture(vitre);tVitre.minFilter=THREE.LinearFilter;
  const gVitre=new THREE.BufferGeometry();
  gVitre.setAttribute("position",new THREE.Float32BufferAttribute([-1.04,-.36,-1.56, 1.04,-.36,-1.56, .84,.92,-1.0, -1.04,-.36,-1.56, .84,.92,-1.0, -.84,.92,-1.0],3));
  gVitre.setAttribute("uv",new THREE.Float32BufferAttribute([0,0, 1,0, .9,1, 0,0, .9,1, .1,1],2));
  const parebrise=new THREE.Mesh(gVitre,new THREE.MeshBasicMaterial({map:tVitre,transparent:true,depthWrite:false,side:THREE.DoubleSide,fog:false}));
  parebrise.renderOrder=5;pluieVitre.add(parebrise);parebrise.visible=false;
  let phase=0,compte=0,attente=0;
  /* grand essuie-glace : une longue lame presque aussi haute que la vitre, qui va d'un montant à l'autre */
  const zv=y=>-1.545+(y+.36)/1.28*.56;   // profondeur du pare-brise à la hauteur y
  const NOIR=mat(noir),piece=()=>{const m=new THREE.Mesh(BOITE,NOIR);poste.add(m);return m;};
  const lame=piece(),support=piece(),bras1=piece(),bras2=piece();
  function tendre(m,ax,ay,bx,by,e,dz){const p=V(ax,ay,zv(ay)+dz),d=V(bx,by,zv(by)+dz).sub(p);m.scale.set(e,e,d.length());m.position.copy(p).addScaledVector(d,.5);m.quaternion.setFromUnitVectors(V(0,0,1),d.normalize());}
  const YB=-.32,YT=.86,XB=.98,XT=.8;    // u = -1 (montant gauche) à 1 (montant droit)
  function poserEssuie(u){
    const xb=u*XB,xt=u*XT,sur=t=>[xb+(xt-xb)*t,YB+(YT-YB)*t];
    tendre(lame,xb,YB,xt,YT,.022,.012);
    tendre(support,...sur(.22),...sur(.78),.012,.028);
    tendre(bras1,-.05,-.4,...sur(.5),.016,.034);
    tendre(bras2,.06,-.4,...sur(.36),.009,.03);
  }
  const balayage=p=>-.97*Math.cos(p);   // au repos : rangé contre le montant gauche
  poserEssuie(balayage(0));
  function goutte(x,y,r){
    if(choix.m==="neige"){vx.fillStyle="rgba(248,251,255,.62)";vx.beginPath();vx.arc(x,y,r,0,7);vx.fill();return;}
    vx.fillStyle="rgba(200,220,240,.16)";vx.beginPath();vx.ellipse(x,y,r*.8,r*1.15,0,0,7);vx.fill();
    vx.fillStyle="rgba(255,255,255,.5)";vx.fillRect(x-r*.45,y-r*.6,Math.max(1,r*.45),Math.max(1,r*.45));
    vx.strokeStyle="rgba(20,35,50,.3)";vx.lineWidth=.8;vx.beginPath();vx.ellipse(x,y,r*.8,r*1.15,0,.3,2.8);vx.stroke();}
  function essuyer(dt){
    const actif=choix.m==="pluie"||choix.m==="neige";
    const avant=phase,pas=dt*(choix.m==="pluie"?3:1.9);
    if(actif)phase+=pas;
    else if(phase){const suite=phase+pas;phase=Math.floor(suite/6.28319)>Math.floor(phase/6.28319)?0:suite;}  // finit sa course puis se range
    const p=posteModele(),k=p?-.53:1;if(p)p.essuyer(balayage(phase)*k);else poserEssuie(balayage(phase));
    parebrise.visible=actif&&enCabine;if(!parebrise.visible)return;
    attente+=dt*(choix.m==="pluie"?170:22);
    for(;attente>=1;attente--)goutte(Math.random()*512,Math.random()*320,choix.m==="pluie"?.9+Math.random()**3*2.6:.8+Math.random()*1.5);
    /* la lame nettoie toute la bande qu'elle vient de traverser */
    const u0=Math.min(balayage(avant)*k,balayage(phase)*k),u1=Math.max(balayage(avant)*k,balayage(phase)*k);
    const X=x=>256+x*245,Y=y=>(1-(y+.36)/1.28)*320;
    vx.globalCompositeOperation="destination-out";vx.fillStyle="#000";vx.beginPath();
    vx.moveTo(X(u0*XB-.04),Y(-.36));vx.lineTo(X(u1*XB+.04),Y(-.36));vx.lineTo(X(u1*XT+.04),Y(.89));vx.lineTo(X(u0*XT-.04),Y(.89));vx.closePath();vx.fill();
    if(++compte%8===0){vx.fillStyle="rgba(0,0,0,.09)";vx.fillRect(0,0,512,320);}
    vx.globalCompositeOperation="source-over";
    if(compte%2===0)tVitre.needsUpdate=true;
  }

/* ---- Noël : guirlandes, étoiles, sapins, chalets, rame décorée ---- */
  const NOEL=new THREE.Group();gameState.scene.add(NOEL);window.__noel=NOEL;
  const BULBE=matPoints({size:.27,map:net,vertexColors:true,transparent:true,depthWrite:false});
  const LUEUR=matPoints({size:1.05,map:rond,vertexColors:true,transparent:true,depthWrite:false,opacity:.35});
  const FIL=new THREE.LineBasicMaterial({color:0x26342c});
  const OR=0xffc34d,ROUGE=0xff4438,VERT=0x3fd66e,BLANC=0xfff3d6,BLEU=0x8fc4ff,GAMME=[OR,ROUGE,OR,VERT,OR,BLANC];
  const secteurs=new Map(),teinte2=C(0);
  function secteur(x,z){const k=Math.floor(x/220)+","+Math.floor(z/220);let s=secteurs.get(k);
    if(!s){secteurs.set(k,s={p:[],c:[],f:[],g:new THREE.Group(),x:(Math.floor(x/220)+.5)*220,z:(Math.floor(z/220)+.5)*220});NOEL.add(s.g);}return s;}
  function bulbe(x,y,z,c){const s=secteur(x,z);teinte2.set(c);s.p.push(x,y,z);s.c.push(teinte2.r,teinte2.g,teinte2.b);}
  function fil(a,b){secteur(a[0],a[2]).f.push(...a,...b);}
  const MATS_NOEL=c=>{const m=new THREE.MeshLambertMaterial({color:c});retoucher(m,.85);return m;};
  const sapinVert=MATS_NOEL(0x1f5a36),bois=MATS_NOEL(0x8a5a34),toitR=MATS_NOEL(0xb3342c),toitB=MATS_NOEL(0xeae6dd),VITRINE=new THREE.MeshBasicMaterial({color:0xffd27a}),ETOILE=new THREE.MeshBasicMaterial({color:0xffd23f});
  const paquets=[0xc0392b,0x1f6f4a,0x2b5fa8,0xd9a22b].map(c=>MATS_NOEL(c));

  function guirlande(s,ch=gameState.aller){
    const point=(u,dec)=>ch.pt(u,dec-VOIE),tang=u=>ch.pt(u+1.5).sub(ch.pt(u-1.5)).normalize();
    const a=point(s,VOIE-8),b=point(s,VOIE+5.2);if(a.y<-.2||hauteurBati(b.x,b.z)>0&&hauteurBati(a.x,a.z)>0)return;
    const N=24;let prec=null;
    for(let i=0;i<=N;i++){const t=i/N,x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t,y=7.5-4*t*(1-t)*.9,ici=[x,y,z];
      if(prec)fil(prec,ici);bulbe(x,y-.07,z,GAMME[i%GAMME.length]);prec=ici;}
    /* étoile suspendue au milieu */
    const m=point(s,VOIE-1.4),t=tang(s),nx=-t.z,nz=t.x;
    for(let i=0;i<10;i++){const an=i*Math.PI/5-Math.PI/2,an2=(i+1)*Math.PI/5-Math.PI/2,R=i%2?.22:.55,R2=(i+1)%2?.22:.55;
      for(const u of[0,.5]){const u1=Math.cos(an)*R*(1-u)+Math.cos(an2)*R2*u,v=-(Math.sin(an)*R*(1-u)+Math.sin(an2)*R2*u);
        bulbe(m.x+nx*u1,6.25+v,m.z+nz*u1,OR);}}
    fil([m.x,6.8,m.z],[m.x,6.62,m.z]);
    for(const p of[a,b])if(!hauteurBati(p.x,p.z)&&!profEau(p.x,p.z)){fil([p.x,0,p.z],[p.x,7.5,p.z]);}
  }
  const sDebut=L1?gameState.sStop[arret("Duchesse")]-70:1e9,sFin=L1?gameState.sStop[iCN]+60:-1e9;   // le centre, décoré sans interruption
  for(let s=sDebut;s<sFin;s+=19)guirlande(s);
  for(const ch of[BR.hA,BR.tA].filter(c=>c))for(const a of arretsSur(ch,0))if(RES.st[a.nom])for(const d of[-30,30])guirlande(a.s+d,ch);
  gameState.sStop.forEach(s=>{if(s<sDebut||s>sFin)for(const d of[-30,30])guirlande(s+d);});

  /* flocons lumineux accrochés aux lampadaires au bord de la voie */
  lampes.forEach(([x,z,h],i)=>{
    if(i%2||!gameState.aller.proche(x,z,12)||Math.abs(relief(x,z))>.2)return;const r=gameState.aller.proche(x,z,12),t=tang(r.s),nx=-t.z,nz=t.x,cote3=i%4?1:-1;
    for(let k=0;k<6;k++){const a=k*Math.PI/3;for(const d of[.16,.34,.52])bulbe(x+nx*Math.cos(a)*d*cote3,h-1.2+Math.sin(a)*d,z+nz*Math.cos(a)*d*cote3,d>.4?BLEU:BLANC);}
  });
  /* illuminations dans les arbres du centre */
  let na=0;
  for(const[x,y,z,w]of couronnes){const r=gameState.aller.proche(x,z,24);if(!r||r.s<sDebut-300||r.s>sFin+200||na>420)continue;na++;
    for(let i=0;i<26;i++){const u=hasard()*2-1,a=hasard()*6.283,q2=Math.sqrt(1-u*u);bulbe(x+q2*Math.cos(a)*w*1.03,y+u*w*1.12,z+q2*Math.sin(a)*w*1.03,na%3?OR:BLANC);}}

  /* recherche d'un emplacement dégagé près d'un arrêt */
  const occupes=[];
  function degage(x,z,R){
    for(const[dx,dz]of[[0,0],[R,0],[-R,0],[0,R],[0,-R]])if(hauteurBati(x+dx,z+dz)||profEau(x+dx,z+dz))return false;
    return !surLigne(x,z,R+3.2)&&relief(x,z)>-.1&&occupes.every(o=>Math.hypot(o[0]-x,o[1]-z)>o[2]+R+.6);
  }
  function placeLibre(s0,R,offs,portee){
    for(let ds=0;ds<portee;ds+=4)for(const sens of[1,-1])for(const off of offs){const p=point(s0+ds*sens,VOIE+off);if(degage(p.x,p.z,R)){occupes.push([p.x,p.z,R]);return{p,s:s0+ds*sens,off};}}
    return null;
  }
  const poseN=(geo,m,x,y,z,yaw,g)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.rotation.y=yaw||0;g.add(o);return o;};
  function sapin(x,z,H){
    const g=secteur(x,z).g;
    poseN(new THREE.CylinderGeometry(.35,.45,1.2,10),bois,x,.6,z,0,g);
    for(let i=0;i<4;i++){const r=H*(.30-i*.055),h=H*(.36-i*.035),y=.9+i*H*.185+h/2;poseN(new THREE.ConeGeometry(r,h,16),sapinVert,x,y,z,i*.4,g);}
    for(let i=0;i<260;i++){const t=i/260,a=t*Math.PI*17,y=1.1+t*(H*.86),r=H*.30*(1-t*.93)*(1-.18*((t*4.6)%1));bulbe(x+Math.cos(a)*r,y,z+Math.sin(a)*r,[OR,ROUGE,BLANC,OR,BLEU][i%5]);}
    const haut=.9+H*.93;poseN(new THREE.OctahedronGeometry(.62),ETOILE,x,haut+.35,z,0,g);
    for(let i=0;i<14;i++){const a=i*.449,rr=2.1+hasard()*1.3,c=.45+hasard()*.45,yaw=hasard()*3;
      poseN(BOITE,paquets[i%4],x+Math.cos(a)*rr,c/2,z+Math.sin(a)*rr,yaw,g).scale.set(c,c,c);
      poseN(BOITE,toitB,x+Math.cos(a)*rr,c/2,z+Math.sin(a)*rr,yaw,g).scale.set(c*1.02,c*1.02,c*.16);}
  }
  if(L1)for(const[nom,H]of[["Commerce",13],["Duchesse",11],["Bouffay",10],["Gare Nord",11],["Babinière",9],["Jamet",9]]){
    const e=placeLibre(gameState.sStop[arret(nom)]+14,3.6,[10,-12,13,-16,19,-22,26],110);if(e)sapin(e.p.x,e.p.z,H);
  }
  /* marché de Noël : chalets en bois près de Commerce et de Bouffay */
  const toitG=(()=>{const g=new THREE.BufferGeometry(),a=[-1.75,0,-1.45],b=[1.75,0,-1.45],c=[1.75,0,1.45],d=[-1.75,0,1.45],e=[-1.75,.95,0],f=[1.75,.95,0];
    g.setAttribute("position",new THREE.Float32BufferAttribute([...a,...e,...f,...a,...f,...b, ...d,...c,...f,...d,...f,...e, ...a,...d,...e, ...b,...f,...c],3));g.computeVertexNormals();return g;})();
  function chalet(e,i){
    const{p,s,off}=e,g=secteur(p.x,p.z).g,t=tang(s),sg=off>0?1:-1,fx=t.z*sg,fz=-t.x*sg,yaw=Math.atan2(fx,fz),ux=fz,uz=-fx; // façade tournée vers la voie
    const boiteN=(w,h,l,du,y,av,m)=>{poseN(BOITE,m,p.x+ux*du+fx*av,y,p.z+uz*du+fz*av,yaw,g).scale.set(w,h,l);};
    boiteN(3.1,2.3,2.2,0,1.15,-.15,bois);boiteN(2.5,1.05,.06,0,1.62,.98,VITRINE);boiteN(3.2,.12,.6,0,1.05,1.22,bois);
    for(const du of[-1.3,0,1.3])boiteN(.1,1.1,.1,du,1.6,1.02,bois);
    for(let k=0;k<6;k++)boiteN(.3,.3+hasard()*.25,.2,-1+k*.4,1.25,1.2,paquets[(k+i)%4]);
    poseN(toitG,i%2?toitR:toitB,p.x,2.3,p.z,yaw,g);
    for(let k=0;k<=14;k++){const du=-1.7+k*.243;bulbe(p.x+ux*du+fx*1.47,2.27-.12*Math.sin(k/14*Math.PI*3)**2,p.z+uz*du+fz*1.47,GAMME[k%GAMME.length]);}
  }
  let nc=0;
  if(L1)for(const[nom,n]of[["Commerce",11],["Bouffay",7],["Duchesse",3]])for(let i=0;i<n;i++){
    const e=placeLibre(gameState.sStop[arret(nom)]-34,2.3,[13,-13,17,-17,22,-22],150);if(e)chalet(e,nc++);
  }
  for(const s of secteurs.values()){
    if(s.p.length){const geo=new THREE.BufferGeometry();geo.setAttribute("position",new THREE.Float32BufferAttribute(s.p,3));geo.setAttribute("color",new THREE.Float32BufferAttribute(s.c,3));geo.computeBoundingSphere();
      s.g.add(nuage(geo,LUEUR),nuage(geo,BULBE));}
    if(s.f.length){const geo=new THREE.BufferGeometry();geo.setAttribute("position",new THREE.Float32BufferAttribute(s.f,3));geo.computeBoundingSphere();s.g.add(new THREE.LineSegments(geo,FIL));}
    zones.push({o:s.g,x:s.x,z:s.z,R:600});
  }
  /* la rame : guirlande de toit et couronne à l'avant ; voyageurs : bonnets rouges */
  const fetes=[];
  for(const r of TOUTES)r.mods.forEach((m,i)=>{
    const q=r.MODS[i],len=q.len,p=[],c=[];
    for(let z=-len/2+(q.bout==="av"?r.nl+.15:.2),k=0;z<len/2-(q.bout==="ar"?r.nl+.15:.1);z+=.34,k++)for(const x of[-1.25,1.25]){teinte2.set(GAMME[k%GAMME.length]);p.push(x,r.toit-.16-.07*(k%2),z);c.push(teinte2.r,teinte2.g,teinte2.b);}
    const geo=new THREE.BufferGeometry();geo.setAttribute("position",new THREE.Float32BufferAttribute(p,3));geo.setAttribute("color",new THREE.Float32BufferAttribute(c,3));
    const l=nuage(geo,LUEUR),b=nuage(geo,BULBE);m.add(l,b);fetes.push(l,b);
    if(q.bout==="av"){const cr=new THREE.Group();cr.position.set(0,1.42,-len/2+reculNez(r,1.42)-.09);
      cr.add(new THREE.Mesh(new THREE.TorusGeometry(.3,.085,8,22),sapinVert));
      for(let k=0;k<9;k++){const a=k*.7,pt=new THREE.Mesh(new THREE.SphereGeometry(.035,8,6),k%2?ETOILE:paquets[0]);pt.position.set(Math.cos(a)*.3,Math.sin(a)*.3,-.08);cr.add(pt);}
      for(const s of[-1,1]){const n=new THREE.Mesh(BOITE,paquets[0]);n.scale.set(.17,.09,.06);n.position.set(s*.09,-.31,-.09);n.rotation.z=s*.4;cr.add(n);}
      m.add(cr);fetes.push(cr);}
  });
  const bonnet=new THREE.ConeGeometry(.125,.26,12),blanc=new THREE.MeshLambertMaterial({color:0xf4f4f4}),rougeB=new THREE.MeshLambertMaterial({color:0xc0262b}),pompon=new THREE.SphereGeometry(.06,8,6);
  TOUTES_FILES.forEach(f=>f.forEach((pers,i)=>{if(i%2)return;
    const a=new THREE.Mesh(bonnet,rougeB);const h=pers.userData.sommet;a.position.y=h+.06;const b=new THREE.Mesh(pompon,blanc);b.position.y=h+.19;pers.add(a,b);fetes.push(a,b);}));

  function noel(actif,lam){NOEL.visible=actif;for(const o of fetes)o.visible=actif;LUEUR.opacity=.17+.17*lam;}
  function animerNoel(t){if(NOEL.visible)LUEUR.size=1.05+.14*Math.sin(t*2.6);}

  /* ---- application d'un choix ---- */
  const tmp=C(0),mel=(u,a,b,t)=>u.value.set(a).lerp(tmp.set(b),t);
  let vitrage=0,refletsVieux=true,attenteReflets=0;
  let cabMats=null;
  function appliquer(){
    MPLUIE.opacity=OP_PLUIE;MNEIGE.opacity=OP_NEIGE;
    const h=H[choix.h],m=choix.m,couvert=m==="soleil"?0:m==="pluie"?.82:m==="brouillard"?.96:.78;
    const gris=h.gris[m==="pluie"?0:m==="brouillard"?1:2];
    if(m==="soleil"){U.zen.value.set(h.z);U.mil.value.set(h.mi);U.hor.value.set(h.ho);U.nc.value.set(h.nc);U.no.value.set(h.no);}
    else{
      mel(U.zen,h.z,gris,m==="brouillard"?.72:couvert*.92);mel(U.mil,h.mi,gris,couvert);mel(U.hor,h.ho,gris,m==="brouillard"?1:couvert);
      mel(U.nc,h.nc,gris,.6);mel(U.no,h.no,gris,.65);U.nc.value.multiplyScalar(m==="pluie"?.98:1.06);U.no.value.multiplyScalar(m==="pluie"?.72:.9);
    }
    U.astre.value.set(h.astre);U.dir.value.set(...h.dir);
    U.lueur.value=h.lueur*(m==="soleil"?1:m==="brouillard"?.22:m==="neige"?.16:.1);
    U.disque.value=m==="soleil"?1:m==="brouillard"&&choix.h!=="midi"?.3:0;
    U.couv.value=m==="soleil"?h.nu:m==="pluie"?1:m==="neige"?.9:0;
    U.etoiles.value=m==="soleil"?h.etoiles:0;
    /* brume : couleur de l'horizon, distance selon le temps */
    const brume=gameState.scene.fog.color;
    if(m==="soleil")brume.set(h.brume);else brume.copy(U.hor.value);
    gameState.scene.background.copy(brume);
    const d={soleil:[220,900],pluie:[70,520],brouillard:[14,200],neige:[50,460]}[m];gameState.scene.fog.near=d[0];gameState.scene.fog.far=d[1];
    PORTEE.v=m==="brouillard"?.55:m==="soleil"?1:.8;
    hemi.color.set(h.hs);hemi.groundColor.set(h.hg);hemi.intensity=Math.PI*h.hi*(m==="pluie"?.9:1);
    if(m==="neige")hemi.groundColor.lerp(tmp.set(0xb8c2d8),choix.h==="nuit"?.25:.45);
    gameState.soleil.color.set(h.sc);gameState.soleil.intensity=Math.PI*h.si*(m==="soleil"?1:m==="pluie"?.28:m==="brouillard"?.3:.42);gameState.soleil.position.set(...h.sd);
    updateWeatherMaterials(m);refletsVieux=true;
    /* lumières de la ville et de la rame */
    const sombre=m==="soleil"?0:m==="brouillard"?.3:.22;
    const fen=Math.max(h.fen,sombre),lam=Math.max(h.lamp,sombre);
    MAT.mur.emissive.setScalar(fen*.95);
    const allume=lam>.05;
    TETE.color.set(allume?0xffe6b4:0x8a8f94);TACHE.opacity=.34*lam*(m==="brouillard"?.6:1);HALO.opacity=Math.min(.9,lam*(m==="brouillard"?.75:.85));HALO.size=m==="brouillard"?5.5:3.4;
    for(const z of zLampes){z.userData.tac.visible=z.userData.pts.visible=allume;}
    for(const b of nuit)b.visible=allume;
    eclaire=allume&&choix.h!=="midi"||m==="brouillard";
    FAISCEAU.opacity=choix.h==="nuit"?.55:.28;
    vitrage=allume?Math.min(1,lam+.2):0;
    if(!cabMats){cabMats=new Map();cab.traverse(o=>{const m=o.material;if(o.isBatchedMesh||!m||!m.isMeshLambertMaterial||m.map||m.emissiveMap||m===montants)return;if(!cabMats.has(m))cabMats.set(m,m.clone());o.material=cabMats.get(m);});}
    for(const m of cabMats.values())m.emissive.copy(m.color).multiplyScalar(choix.h==="nuit"?.3:choix.h==="midi"&&choix.m==="soleil"?.1:.2).addScalar(.05);
    KCAB.value=choix.h==="nuit"?.3:choix.h==="midi"&&choix.m==="soleil"?.1:.2;KDED.value=allume?.5*Math.min(1,lam+.15):0;
    for(const d of dedans.values())d.emissive.copy(d.color).multiplyScalar(allume?.5*Math.min(1,lam+.15):0);
    pluie.visible=m==="pluie";neige.visible=m==="neige";
    MPLUIE.color.set(choix.h==="nuit"?0x6f7f9c:choix.h==="coucher"?0xd9c0c0:0xc4d2e4);
    MNEIGE.color.set(choix.h==="nuit"?0xc9d3ea:0xffffff);
    if(m!=="pluie"&&m!=="neige")vx.clearRect(0,0,512,320),tVitre.needsUpdate=true;
    noel(choix.n,lam);
    boutons();
  }

  /* ---- menu ---- */
  function boutons(){
    for(const b of $("amb").querySelectorAll("button")){const k=b.dataset.k,v=b.dataset.v;if(!k)continue;const on=k==="h"||k==="m"?choix[k]===v:!!choix[k];b.classList.toggle("on",on);b.setAttribute("aria-pressed",on);
      if(k==="n")b.textContent=choix.n?"Noël : activé":"Noël : désactivé";}
  }
  /* ---- le temps s'écoule : 15 minutes de conduite par période, fondu sur les 90 dernières secondes ---- */
  const PERIODE=900,FONDU=90,ORDRE=["lever","midi","coucher","nuit"],CHANCES={soleil:.45,pluie:.25,brouillard:.22,neige:.08};
  const OP_PLUIE=MPLUIE.opacity,OP_NEIGE=MNEIGE.opacity;
  let chrono=0,suivant=null,pose=0,va=null,vb=null;
  const tirerMeteo=()=>{let r=Math.random();for(const[k,p]of Object.entries(CHANCES)){if((r-=p)<0)return k;}return"soleil";};
  const couleurs=()=>[U.zen.value,U.mil.value,U.hor.value,U.nc.value,U.no.value,U.astre.value,gameState.scene.fog.color,gameState.scene.background,hemi.color,hemi.groundColor,gameState.soleil.color,TETE.color,MAT.mur.emissive,MPLUIE.color,MNEIGE.color,...[...dedans.values()].map(d=>d.emissive)];
  const vecteurs=()=>[U.dir.value,gameState.soleil.position];
  const nombres=()=>[[U.lueur,"value"],[U.disque,"value"],[U.couv,"value"],[U.etoiles,"value"],[gameState.scene.fog,"near"],[gameState.scene.fog,"far"],[PORTEE,"v"],[hemi,"intensity"],[gameState.soleil,"intensity"],[NEIGE,"value"],[MOUILLE,"value"],[TACHE,"opacity"],[KDED,"value"],[HALO,"opacity"],[HALO,"size"],[FAISCEAU,"opacity"],[LUEUR,"opacity"]];
  const releve=()=>({c:couleurs().map(x=>x.clone()),v:vecteurs().map(x=>x.clone()),n:nombres().map(([o,k])=>o[k]),
    allume:!!(nuit.length&&nuit[0].visible),eclaire,vitrage,pluie:pluie.visible,neige:neige.visible});
  function preparer(cible){
    const h=choix.h,m=choix.m;choix.h=cible.h;choix.m=cible.m;appliquer();vb=releve();
    choix.h=h;choix.m=m;appliquer();va=releve();
  }
  function fondre(t){
    couleurs().forEach((x,i)=>x.copy(va.c[i]).lerp(vb.c[i],t));
    vecteurs().forEach((x,i)=>x.copy(va.v[i]).lerp(vb.v[i],t));U.dir.value.normalize();
    nombres().forEach(([o,k],i)=>{o[k]=va.n[i]+(vb.n[i]-va.n[i])*t;});
    const s=t<.5?va:vb;
    for(const z of zLampes)z.userData.tac.visible=z.userData.pts.visible=s.allume;
    for(const b of nuit)b.visible=s.allume;
    eclaire=s.eclaire;vitrage=va.vitrage+(vb.vitrage-va.vitrage)*t;
    pluie.visible=va.pluie||vb.pluie;MPLUIE.opacity=OP_PLUIE*((va.pluie?1-t:0)+(vb.pluie?t:0));
    neige.visible=va.neige||vb.neige;MNEIGE.opacity=OP_NEIGE*((va.neige?1-t:0)+(vb.neige?t:0));
  }
  function horloge(dt){
    if(dt<=0||!(choix.ah||choix.am))return;
    chrono+=dt;if(chrono<PERIODE-FONDU)return;
    if(!suivant){suivant={h:choix.ah?ORDRE[(ORDRE.indexOf(choix.h)+1)%4]:choix.h,m:choix.am?tirerMeteo():choix.m};preparer(suivant);pose=0;}
    if(chrono>=PERIODE){Object.assign(choix,suivant);suivant=null;chrono=0;appliquer();dire(HEURES[choix.h]+" · "+(choix.h==="nuit"&&choix.m==="soleil"?"Ciel dégagé":METEOS[choix.m])+".");}
    else if(chrono-pose>=.5){pose=chrono;fondre((chrono-(PERIODE-FONDU))/FONDU);refletsVieux=true;}
  }
  /* prise de service : période et météo tirées au sort, sauf réglage manuel */
  function service(){
    chrono=0;suivant=null;
    if(choix.ah)choix.h=ORDRE[Math.floor(Math.random()*ORDRE.length)];
    if(choix.am)choix.m=tirerMeteo();
    appliquer();
  }
  function choisir(o){
    if("h"in o)choix.ah=false;
    if("m"in o)choix.am=false;
    Object.assign(choix,o);
    if(o.am===true)choix.m=tirerMeteo();
    if(o.ah===true)chrono=0;
    suivant=null;
    try{localStorage.setItem("tram-ambiance",JSON.stringify(choix));}catch(e){}appliquer();
  }
  for(const[id,k,liste]of[["amb-h","h",HEURES],["amb-m","m",METEOS]])for(const[v,nom]of Object.entries(liste)){
    const b=document.createElement("button");b.textContent=nom;b.dataset.k=k;b.dataset.v=v;b.onclick=()=>choisir({[k]:v});$(id).appendChild(b);}
  for(const[id,k,nom]of[["amb-h","ah","Auto : change toutes les 15 min"],["amb-m","am","Aléatoire"]]){
    const b=document.createElement("button");b.textContent=nom;b.dataset.k=k;b.style.gridColumn="1/-1";b.style.flexBasis="100%";b.onclick=()=>choisir({[k]:true});$(id).prepend(b);}
  $("amb-n").onclick=()=>choisir({n:!choix.n});
  $("amb-ouvrir").onclick=()=>$("amb").classList.toggle("voir");
  $("amb-fermer").onclick=()=>$("amb").classList.remove("voir");
  cv.addEventListener("pointerdown",()=>$("amb").classList.remove("voir"));
  service();

  for(const o of nuit.concat(fetes))o.userData.vif=true;
  return{choisir,choix,horloge,service,miroir,
    maj(dt){
      attenteReflets-=dt;
      if(refletsVieux&&attenteReflets<=0){refletsVieux=false;attenteReflets=5;solMiroir.material.color.copy(hemi.groundColor).multiplyScalar(Math.min(1.2,hemi.intensity/Math.PI+.2));majReflets(miroir);}
      U.temps.value+=dt;ciel.position.copy(gameState.camera.position);
      /* vitres dorées vues de dehors, transparentes vues du siège voyageur */
      verre.emissive.set(0x6a5228).multiplyScalar(vitrage*(VUES[gameState.vue]==="voyageur"?.12:1));
      for(const{r,f}of faisceaux){f.visible=eclaire&&!!r.groupe.parent;if(!f.visible)continue;const g=r.mods[0],d=r.MODS[0].len/2+15;
        f.rotation.order="YXZ";f.rotation.y=g.rotation.y;f.rotation.x=g.rotation.x;
        f.position.set(g.position.x-Math.sin(g.rotation.y)*d,g.position.y+.11+Math.sin(g.rotation.x)*d,g.position.z-Math.cos(g.rotation.y)*d);}
      if(pluie.visible){tomber(gouttes,pluiePos,dt,13,false,0);geoP.attributes.position.needsUpdate=true;}
      if(neige.visible){tomber(flocons,neigePos,dt,1.25,true,U.temps.value);geoF.attributes.position.needsUpdate=true;}
      essuyer(dt);
      animerNoel(U.temps.value);
    }};
})();
