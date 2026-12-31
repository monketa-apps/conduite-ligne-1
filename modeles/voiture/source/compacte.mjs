/* berline compacte à cinq portes, d'après photos (Wikimedia Commons, 2021-2022) et cotes publiées (4,367 × 1,852 × 1,441 m, empattement 2,675 m),
   sans marque ni logo ; peinte par le jeu. node compacte.mjs [eco|standard] ; même repère et mêmes outils que voiture.mjs */
import {execFileSync} from "node:child_process";
import {mkdtempSync,readFileSync,writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {alleger} from "./alleger.mjs";
import {n4,pts,courbe,loft,miroir,sens} from "./voiture.mjs";

const ICI=import.meta.dirname,AV=1.28,AR=-1.395,ROUE=.328,B=2.1835;
/* ---------- formes de la caisse ---------- */
const largeur=courbe([[-B,.64],[-2.165,.735],[-2.10,.81],[-1.95,.868],[-1.7,.91],[-1.395,.926],[-1.0,.910],[-.6,.897],[.5,.895],[.9,.908],[1.28,.922],[1.6,.907],[1.82,.868],[1.98,.795],[2.09,.69],[2.15,.59],[B,.47]]);
const bas=courbe([[-B,.34],[-2.1,.28],[-1.9,.23],[-1.4,.19],[1.5,.175],[1.95,.18],[2.12,.19],[B,.24]]);
const haut=courbe([[-B,.86],[-2.165,.935],[-2.10,.98],[-1.95,1.005],[-1.5,1.005],[-.8,.982],[0,.955],[.9,.932],[1.28,.917],[1.6,.888],[1.85,.848],[2.02,.803],[2.11,.755],[2.16,.70],[B,.64]]);
const bombe=courbe([[-B,.01],[0,.02],[.9,.035],[1.6,.055],[2.0,.045],[B,.015]]),nervure=courbe([[.95,0],[1.15,.018],[1.85,.016],[2.08,0]]);
const creux=courbe([[-1.05,0],[-.7,.036],[.45,.036],[.92,0]]),monte=courbe([[-1,.10],[.9,0]]);
function coupe(y,fin){
  const W=largeur(y),b=bas(y),h=haut(y),H=h-b,O=bombe(y),c=creux(y),e=monte(y),v=1-Math.min(1,Math.max(0,Math.abs(y)-1.8)/.3);
  const demi=[[.70*W,b,1],[.90*W,b+.03*H],[.975*W,b+.13*H,1],[W,b+.20*H],[W-c*.15,b+(.27+e)*H,1],[W-c,b+(.33+e)*H,1],[W-c*.9,b+.52*H],[W-c*.4-.004*v,b+.66*H],[W+.004*v,b+.78*H,1],[W-.010-.006*v,b+.81*H],[.978*W,b+.89*H,1],[.960*W,b+.95*H],[.935*W,b+.985*H,1],[.90*W,h],[.68*W,h+O*.42,1],[.63*W,h+O*.52+nervure(y),1],[.45*W,h+O*.80+nervure(y)*.6],[.22*W,h+O*.96]];
  const g=demi.filter(p=>fin||p[2]).map(([x,z])=>[x,z]);
  return[...g,[0,h+O],...g.map(([x,z])=>[-x,z]).reverse()];
}
/* pavillon, peint lui aussi */
const profil=courbe([[-2.10,.93],[-2.02,1.025],[-1.90,1.13],[-1.76,1.235],[-1.64,1.305],[-1.52,1.340],[-1.2,1.383],[-.8,1.420],[-.3,1.441],[.02,1.427],[.26,1.385],[.50,1.30],[.80,1.145],[1.12,.94]]);
const flanc=z=>.822-.03*(z-.93)-.50*Math.max(0,z-.93)**1.3,pince=courbe([[-2.1,.86],[-1.9,.905],[-1.6,.95],[-1.2,.985],[-.7,1],[.5,1],[1.12,.955]]);
function coupePavillon(y,fin,e=0){
  const k=pince(y),toit=x=>Math.max(.80,profil(y>0?y+.2*x*x:y-.12*x*x)-.040*x*x)-e,zc=toit(.6),f=z=>flanc(z)*k-e;
  const N=fin?5:3,cote=[];for(let i=0;i<=N;i++){const z=.78+(Math.max(.80,zc-.05)-.78)*i/N;cote.push([f(z),z]);}
  const x1=cote.at(-1)[0],d=[...cote,[x1-.022,Math.max(.81,toit(x1-.022)-.018)],...(fin?[.88,.7,.45,.22]:[.8,.4]).map(q=>[x1*q,Math.max(.82,toit(x1*q))])];
  return[...d,[0,Math.max(.825,toit(0))],...d.map(([x,z])=>[-x,z]).reverse()];
}
export function script(niveau){
  const fin=niveau==="standard",L=[],ajoute=(...l)=>L.push(...l),SEG=fin?28:14;
  const face=(p,y0,y1)=>`extrude2d(${pts(sens(p))},${y0},${y1},plane="xz")`,cote=(p,x0,x1)=>`extrude2d(${pts(sens(p))},${x0},${x1},plane="yz")`;
  const uni=l=>l.length>1?"union(["+l.join(",")+"])":l[0],deux=f=>uni([f(1),f(-1)]),flancs=(p,x0=.3,x1=1.2)=>deux(s=>s>0?cote(p,x0,x1):cote(p,-x1,-x0)),faces=(p,y0,y1)=>deux(s=>face(s>0?p:miroir(p),y0,y1)),r4=(a,b,c,d)=>[[a,c],[b,c],[b,d],[a,d]];
  const MAT={Peinture:[[.9,.9,.9],0,.3],Noir_brillant:[[.012,.013,.015],0,.12],Plastique:[[.035,.037,.04],0,.7],Pneu:[[.022,.022,.023],0,.9],Jante:[[.045,.048,.052],.5,.35],Jante_claire:[[.74,.75,.77],.35,.3],
    Metal:[[.55,.56,.58],.85,.28],Vitre:[[.02,.03,.04],0,.05],Vitre_sombre:[[.012,.016,.02],0,.05],Phares:[[.93,.95,1],0,.2],Optique:[[.06,.065,.075],.4,.12],Feu_blanc:[[.75,.76,.78],.2,.15],Feux:[[.75,.02,.015],0,.25],Catadioptre:[[.42,.012,.012],0,.3],
    Plaque:[[.85,.85,.84],0,.5],Bleu:[[.02,.12,.62],.2,.35],Habitacle:[[.04,.042,.046],0,.85],Sellerie:[[.075,.078,.085],0,.9],Planche:[[.12,.12,.125],0,.85],Ecran:[[.05,.22,.75],0,.3]};
  const piece=(nom,m,e,a)=>{const[c,metal,rug]=MAT[m];ajoute(`${nom} = ${e} | smooth(${a??(nom==="caisse"?20:fin?38:42)}) | mat("${m}", color=(${c.join(",")}), metallic=${metal}, roughness=${rug})`);};
  const coque=e=>`(_caisse | move(0,0,-.52) | scale(${n4(1+e/.9)},${n4(1+e/2.18)},${n4(1+e/.42)}) | move(0,0,.52))`,coquePav=e=>`(_pav | move(0,0,-.85) | scale(${n4(1+e/.75)},${n4(1+e/1.8)},${n4(1+e/.55)}) | move(0,0,.85))`;
  const pose=(nom,m,e,...outils)=>piece(nom,m,coque(e)+outils.map(o=>` | intersect(${o})`).join(""));

  const ys=fin?[-B,-2.17,-2.14,-2.08,-1.97,-1.83,-1.6,-1.395,-1.05,-.6,0,.55,.9,1.1,1.28,1.5,1.68,1.84,1.96,2.04,2.10,2.145,2.17,B]:[-B,-2.13,-2.0,-1.7,-1.0,0,.9,1.35,1.7,1.93,2.07,2.15,B];
  ajoute("_caisse = "+loft(ys,y=>coupe(y,fin)));
  const yp=fin?[-2.07,-2.0,-1.91,-1.82,-1.73,-1.64,-1.53,-1.25,-.85,-.4,-.05,.14,.32,.5,.7,.9,1.03,1.10]:[-2.06,-1.88,-1.66,-1.15,-.3,.12,.46,.82,1.10];
  ajoute("_pav = "+loft(yp,y=>coupePavillon(y,fin)));
  const cyl=(r,y,s,x0,x1,k=SEG)=>`cyl(${r},${n4(x1-x0)},segs=${k},axis=x) | move(${n4(s*(x0+x1)/2)},${y},${ROUE})`,roues4=f=>[AV,AR].flatMap(y=>[1,-1].map(s=>f(y,s)));
  ajoute("_passages = ["+roues4((y,s)=>cyl(.378,y,s,.60,1.1)).join(",")+"]");
  const cabine=`box(1.53,2.62,.8,at=(0,-.38,.80))`;
  piece("caisse","Peinture","_caisse | cut(_passages)"+(fin?` | cut(${cabine})`:""));

  /* ---------- vitrages ---------- */
  const vAv=[[.70,.962],[.60,1.035],[.36,1.185],[.14,1.290],[-.06,1.338],[-.215,1.343],[-.215,.982]],vAr=[[-.305,.985],[-.305,1.342],[-.68,1.328],[-.90,1.300],[-.985,1.0]],vCu=[[-1.015,1.002],[-.932,1.293],[-1.03,1.262],[-1.12,1.19],[-1.185,1.085],[-1.165,1.03]];
  const tour=[[.80,.93],[.60,1.062],[.35,1.215],[.13,1.318],[-.07,1.364],[-.30,1.368],[-.70,1.353],[-.95,1.320],[-1.06,1.282],[-1.16,1.20],[-1.228,1.085],[-1.20,1.0],[-1.10,.965],[-.2,.93]];
  const pb=[[-.77,.955],[-.70,1.09],[-.62,1.23],[-.555,1.335],[-.3,1.368],[.3,1.368],[.555,1.335],[.62,1.23],[.70,1.09],[.77,.955],[.4,.925],[-.4,.925]],lu=[[-.60,1.045],[-.565,1.13],[-.50,1.265],[-.3,1.285],[.3,1.285],[.50,1.265],[.565,1.13],[.60,1.045],[.4,1.015],[-.4,1.015]];
  const tourLu=[[-.715,.99],[-.675,1.08],[-.575,1.27],[-.54,1.33],[.54,1.33],[.575,1.27],[.675,1.08],[.715,.99]],PB=face(pb,.12,1.3),LU=face(lu,-2.4,-1.50);
  ajoute(`_tour = ${uni([flancs(tour,.45),face(tourLu,-2.4,-1.58)])}`);
  if(fin){
    ajoute("_creux = "+loft(yp.slice(1,-1),y=>coupePavillon(y,true,.035))+" | move(0,0,-.012)");
    ajoute("_baies = ["+[...[vAv,vAr,vCu].flatMap(p=>[cote(p,.3,1.2),cote(p,-1.2,-.3)]),PB,LU].join(",")+"]");
    piece("pavillon","Peinture","_pav | cut(_creux) | cut(_tour) | cut(_baies)");
    piece("garnitures_toit","Habitacle",`_creux | cut(${coquePav(-.048)} | move(0,0,-.012)) | cut(_baies)`);
    ajoute(`_verre = ${coquePav(-.006)} | cut(${coquePav(-.016)})`);
    piece("vitres_cote","Vitre",`_verre | intersect(${flancs(vAv)})`);piece("pare_brise","Vitre",`_verre | intersect(${PB})`);
    piece("vitres_arriere","Vitre_sombre",`_verre | intersect(${uni([flancs(vAr),flancs(vCu),LU])})`);
  }else{
    piece("pavillon","Peinture","_pav");
    piece("vitres","Vitre_sombre",`${coquePav(.007)} | intersect(${uni([flancs(vAv),flancs(vAr),flancs(vCu),PB,LU])})`);
  }
  piece("tour_vitres","Noir_brillant",fin?`${coquePav(.002)} | cut(_creux) | intersect(_tour) | cut(_baies)`:`${coquePav(.004)} | intersect(_tour)`);

  /* ---------- bas de caisse, passages de roues ---------- */
  piece("doublures","Plastique",`${coque(-.012)} | intersect(${uni(roues4((y,s)=>cyl(.402,y,s,.57,1.1)))}) | cut([${roues4((y,s)=>cyl(.374,y,s,.605,1.2)).join(",")}])`);
  pose("bas_de_caisse","Plastique",.006,flancs(r4(-.98,.88,.1,.232),.5));
  /* ---------- avant ---------- */
  pose("levre","Plastique",.012,face([[-1,.1],[1,.1],[1,.215],[.70,.235],[-.70,.235],[-1,.215]],1.62,2.4));
  const calandre=[[-.565,.735],[-.545,.690],[-.39,.505],[-.34,.482],[.34,.482],[.39,.505],[.545,.690],[.565,.735],[.50,.752],[-.50,.752]];
  pose("calandre","Noir_brillant",.007,face(calandre,1.8,2.4));
  pose("prise_air","Noir_brillant",.009,face([[-.66,.250],[.66,.250],[.56,.385],[.43,.425],[-.43,.425],[-.56,.385]],1.8,2.4));
  pose("ouies","Plastique",.007,faces([[.775,.29],[.93,.29],[.93,.545],[.865,.505],[.80,.42]],1.74,2.4));
  /* optiques effilées, et le trait de lumière vertical qui descend vers l'intérieur */
  pose("optiques","Optique",.008,faces([[.555,.735],[.565,.700],[.655,.655],[.80,.70],[1,.75],[1,.90],[.80,.825],[.68,.775]],1.86,2.4),flancs([[2.4,.62],[2.4,.80],[1.98,.812],[1.70,.872],[1.62,.880],[1.74,.800],[1.88,.70]],.4));
  pose("crocs","Noir_brillant",.009,faces([[.772,.705],[.845,.735],[.750,.425],[.722,.405],[.708,.445]],1.7,2.4));
  pose("feux_jour","Phares",.014,uni([faces([[.795,.700],[.822,.708],[.738,.450],[.722,.440]],1.7,2.4),faces([[.60,.735],[.60,.722],[.80,.778],[.87,.805],[.87,.818],[.80,.792]],1.88,2.4)]));
  pose("projecteurs","Feu_blanc",.012,uni((fin?[[.665,.700],[.725,.722],[.785,.745]]:[[.69,.71],[.77,.74]]).map(([x,z])=>deux(s=>`box(.040,.8,.030,at=(${s*x},2.1,${z}))`))));
  if(fin){
    const t=[],u=[];for(let j=0;j<7;j++)for(let i=-9;i<=9;i++){const x=i*.056+(j%2?.028:0),z=.512+j*.034;if(Math.abs(x)>.355+Math.max(0,z-.505)*.9)continue;t.push(`box(.040,.7,.009,at=(${n4(x)},2.1,${n4(z)}))`);}
    pose("mailles","Metal",.011,uni(t));for(const z of[.290,.330,.370])u.push(face(r4(-.56,.56,z,z+.010),1.8,2.4));pose("lames","Plastique",.014,uni(u));
    pose("ecailles","Metal",.012,faces([[.545,.690],[.60,.665],[.60,.655],[.532,.674]],1.8,2.4));
    const trait=(l,e=.0038)=>l.slice(1).map((b,i)=>{const a=l[i],d=Math.hypot(b[0]-a[0],b[1]-a[1]),u=-(b[1]-a[1])/d*e,v=(b[0]-a[0])/d*e,p=(b[0]-a[0])/d*e*.7,q=(b[1]-a[1])/d*e*.7;return[[a[0]+u-p,a[1]+v-q],[b[0]+u+p,b[1]+v+q],[b[0]-u+p,b[1]-v+q],[a[0]-u-p,a[1]-v-q]];});
    const joints=[[[.785,.93],[.80,.80],[.795,.60],[.765,.27]],[[-.262,.955],[-.27,.27]],[[-1.13,.98],[-1.155,.90],[-1.10,.79],[-1.0,.66],[-.93,.50],[-.895,.30]],[[1.0,.915],[1.3,.900],[1.6,.868],[1.80,.838]],[[-1.42,.93],[-1.42,.80],[-1.62,.80],[-1.62,.93],[-1.42,.93]]].flatMap(l=>trait(l));
    pose("joints","Plastique",.0025,uni(joints.map(p=>flancs(p,.6))));
  }
  /* ---------- arrière : bandeau noir d'un feu à l'autre, trois griffes rouges ---------- */
  pose("bandeau_ar","Noir_brillant",.007,uni([face(r4(-.50,.50,.872,.922),-2.4,-1.9),faces([[.40,.872],[.62,.862],[.95,.885],[.95,.965],[.60,.958],[.46,.922],[.40,.922]],-2.4,-1.70)]));
  pose("feux","Feux",.012,uni([...[.50,.60,.70].map(x=>faces([[x,.878],[x+.022,.878],[x+.075,.944],[x+.053,.944]],-2.4,-1.8)),faces([[.50,.946],[.95,.952],[.95,.944],[.50,.938]],-2.4,-1.76),face(r4(-.42,.42,.893,.900),-2.4,-1.9)]));
  pose("bouclier_ar","Noir_brillant",.009,face([[-1,.1],[1,.1],[1,.262],[.86,.29],[.735,.50],[.68,.535],[-.68,.535],[-.735,.50],[-.86,.29],[-1,.262]],-2.4,-1.66)+" | cut(_passages)");
  pose("filet_ar","Metal",.012,uni([face(r4(-.68,.68,.533,.543),-2.4,-1.9),faces([[.68,.533],[.68,.543],[.742,.506],[.735,.497]],-2.4,-1.9)]));
  pose("diffuseur","Plastique",.014,face([[-.60,.1],[.60,.1],[.50,.300],[-.50,.300]],-2.4,-1.9));
  pose("sorties","Metal",.017,faces([[.44,.262],[.74,.285],[.79,.325],[.70,.318],[.46,.296]],-2.4,-1.8));
  pose("catadioptres","Catadioptre",.015,faces([[.74,.405],[.83,.335],[.86,.36],[.79,.455],[.745,.47]],-2.4,-1.97));
  if(fin)pose("hayon","Plastique",.0025,uni([faces([[.735,.862],[.742,.862],[.665,.605],[.658,.605]],-2.4,-1.95),face(r4(-.662,.662,.603,.610),-2.4,-1.95)]));

  /* ---------- plaques blanches à bandes bleues, sans inscription ---------- */
  piece("plaques","Plaque",`union([box(.42,.02,.11,at=(0,${B+.022},.345)),box(.42,.02,.11,at=(0,${-B-.022},.445))])`);
  piece("bandes","Bleu",uni([[B+.023,.345],[-B-.023,.445]].flatMap(([y,z])=>[-1,1].map(s=>`box(.045,.02,.11,at=(${s*.2325},${n4(y)},${z}))`))));
  piece("support_plaque","Plastique",`union([box(.54,.06,.13,at=(0,${B-.01},.345)),box(.54,.06,.13,at=(0,${-B+.01},.445))])`);

  /* ---------- rétroviseurs, poignées, toit ---------- */
  piece("retros","Noir_brillant",deux(s=>`(extrude2d(${pts(sens([[.895,.66],[.92,.585],[1.02,.572],[1.03,.60],[1.01,.66],[.97,.70],[.92,.705]].map(([x,y])=>[s*x,y])))},.965,1.095) | bevel(all,${fin?".028,segs=2":".025"}))`)+` | add(${deux(s=>`box(.13,.05,.03,at=(${s*.90},.655,.975))`)})`);
  if(fin){piece("glaces_retro","Metal",deux(s=>`box(.09,.006,.085,at=(${s*.970},.573,1.03))`));
    piece("poignees","Peinture",uni([-.11,-1.02+.06].flatMap(y=>[1,-1].map(s=>`(box(.03,.19,.03) | bevel(all,.008) | move(${s*.898},${y},.845))`))));}
  const becquet=[-.545,-.48,-.33,0,.33,.48,.545].map(x=>{const b=-.10*x*x-(Math.abs(x)>.5?.016:0),r=.12*x*x+(Math.abs(x)>.5?.05:0);return`(${x},${pts(sens([[-1.40,1.366+b],[-1.58,1.344+b],[-1.765+r,1.318+b],[-1.772+r,1.302+b],[-1.67,1.272+b],[-1.40,1.29+b]]))})`;});
  piece("becquet","Peinture",`loft([${becquet.join(",")}]) | rot(90,0,0) | rot(0,0,90)`);
  if(fin){
    piece("feu_stop","Feux","box(.30,.012,.014,at=(0,-1.766,1.309))");
    piece("aileron","Noir_brillant",`extrude2d(${pts(sens([[-1.22,1.385],[-1.42,1.365],[-1.42,1.445],[-1.395,1.45]]))},-.014,.014,plane="yz")`);
    piece("essuie_glaces","Plastique","union([tube([(-.62,.94,.985),(-.05,1.03,.975)],r=.009),tube([(.10,1.03,.975),(.66,.92,.985)],r=.009),tube([(0,-2.045,1.025),(.30,-1.965,1.095)],r=.010)])");
  }

  /* ---------- roues bicolores à cinq branches vrillées ---------- */
  const k=fin?26:12,pp=fin?[[.232,-.095],[.295,-.110],[.318,-.10],[ROUE,-.075],[ROUE,.075],[.318,.10],[.295,.110],[.232,.095]]:[[.232,-.10],[.31,-.106],[ROUE,-.08],[ROUE,.08],[.31,.106],[.232,.10]];
  ajoute(`_pneu = revolve(${pts(pp)},segs=${k}) | cut(cyl(.232,.5,segs=${k})) | rot(0,90,0)`);
  const cinq=(p,z0,z1)=>uni([0,1,2,3,4].map(i=>`(extrude2d(${pts(sens(p))},${z0},${z1}) | rot(0,0,${i*72+18}))`));
  ajoute(`_rayons = union([${cinq([[.03,-.030],[.12,-.040],[.228,-.075],[.231,.040],[.12,.022],[.03,.030]],.050,.086)},cyl(.050,.04,segs=${fin?12:8},at=(0,0,.070))]) | rot(0,90,0)`);
  ajoute(`_clairs = ${cinq([[.05,.002],[.13,-.012],[.226,-.050],[.229,.026],[.13,.014],[.05,.024]],.084,.091)} | rot(0,90,0)`);
  ajoute(`_voile = cyl(.236,.05,segs=${k},axis=x)`);
  const roue=p=>uni(roues4((y,s)=>`(${p} | rot(0,0,${s>0?0:180}) | move(${s*.805},${y},${ROUE}))`));
  piece("pneus","Pneu",roue("_pneu"));piece("voiles","Plastique",roue("_voile"));piece("jantes","Jante",roue("_rayons"));piece("liseres","Jante_claire",roue("_clairs"));

  /* ---------- habitacle ---------- */
  if(fin){
    piece("planche","Planche",`extrude2d(${pts(sens([[.98,.86],[.96,.93],[.60,.965],[.46,.94],[.44,.87],[.58,.62],[.96,.62]]))},-.74,.74,plane="yz")`);
    piece("ecrans","Ecran","union([box(.24,.012,.07,at=(-.36,.452,.955)),box(.24,.012,.10,at=(.05,.430,.88))])");piece("cadre_ecrans","Noir_brillant","union([box(.34,.03,.11,at=(-.36,.466,.95)),box(.27,.02,.17,at=(.05,.442,.86))])");
    piece("volant","Habitacle","union([torus(.155,.018,segs=16,rings=6),box(.30,.06,.02),cyl(.06,.035,segs=8)]) | scale(1,.88,1) | rot(66,0,0) | move(-.36,.32,.84)");
    piece("garnitures","Habitacle",`${cabine} | cut(box(1.49,2.58,1.2,at=(0,-.38,.90))) | cut(_passages) | intersect(box(3,4,.56,at=(0,0,.66)))`);
    piece("console","Habitacle","union([box(.26,1.0,.28,at=(0,.05,.54)),box(1.40,2.5,.04,at=(0,-.45,.43))])");
    const siege=(x,y)=>`(box(.50,.50,.16) | bevel(all,.04) | move(${x},${y},.53)),(box(.48,.14,.56) | bevel(all,.045) | rot(16,0,0) | move(${x},${n4(y-.30)},.82)),(box(.25,.09,.16) | bevel(all,.03) | rot(10,0,0) | move(${x},${n4(y-.40)},1.14))`;
    piece("sieges","Sellerie",`union([${siege(-.36,-.10)},${siege(.36,-.10)},(box(1.28,.46,.16) | bevel(all,.04) | move(0,-.93,.55)),(box(1.24,.14,.48) | bevel(all,.045) | rot(18,0,0) | move(0,-1.20,.80)),${[-.40,0,.40].map(x=>`(box(.24,.09,.12) | bevel(all,.03) | move(${x},-1.29,1.07))`).join(",")}])`);
    piece("retro_int","Habitacle","box(.22,.02,.06,at=(0,.32,1.27))");
  }
  return L.join("\n")+"\n";
}
if(process.argv[1]===import.meta.filename)for(const niveau of process.argv[2]?[process.argv[2]]:["eco","standard"]){
  const d=mkdtempSync(join(tmpdir(),"sculta-")),s=join(d,"compacte.sculta"),g=join(d,"brut.glb"),SCULTA=process.env.SCULTA?["node",[process.env.SCULTA]]:["npx",["-y","sculta-3d@0.6.0"]];
  writeFileSync(s,script(niveau));
  const r=execFileSync(SCULTA[0],[...SCULTA[1],"eval","--no-strict","--profile","visual","--scene","--out",g,s],{encoding:"utf8",maxBuffer:1e8});if(process.env.BAVARD)console.log(r);
  const{glb,bilan}=alleger(readFileSync(g),{nom:"Compacte"});writeFileSync(join(ICI,"..","compacte-"+niveau+".glb"),glb);console.log(niveau,bilan);
}
