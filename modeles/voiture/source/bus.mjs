/* bus standard au gaz, trois portes, d'après photos et cotes (11,985 × 2,55 × 2,99 m), sans marque ni logo. node bus.mjs [eco|standard]
   même repère et mêmes outils que voiture.mjs. L'arrière n'était pas sur les photos : il est vraisemblable, pas relevé */
import {execFileSync} from "node:child_process";
import {mkdtempSync,readFileSync,writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {alleger} from "./alleger.mjs";
import {n4,pts,courbe,loft,miroir,sens} from "./voiture.mjs";
import {texte} from "./pompiers.mjs";

const ICI=import.meta.dirname,AV=3.29,AR=-2.70,ROUE=.48,BOUT=5.99;
/* ---------- formes de la caisse ---------- */
const largeur=courbe([[-5.99,1.12],[-5.96,1.19],[-5.88,1.245],[-5.7,1.27],[4.9,1.27],[5.3,1.255],[5.55,1.215],[5.72,1.15],[5.85,1.06],[5.93,.96],[5.99,.80]]);
const bas=courbe([[-5.99,.40],[-5.6,.33],[-4,.29],[4.5,.27],[5.7,.27],[5.99,.31]]);
const profil=courbe([[-5.99,2.40],[-5.96,2.52],[-5.86,2.62],[-5.6,2.67],[5.0,2.70],[5.30,2.70],[5.50,2.67],[5.62,2.60],[5.70,2.48],[5.78,2.15],[5.86,1.70],[5.93,1.22],[5.97,.98],[5.99,.80]]);
const penche=courbe([[.3,.992],[.5,1],[1.1,1],[1.8,.988],[2.4,.965],[2.7,.95]]),rond=courbe([[-5.99,.10],[-5.6,.15],[5.2,.15],[5.65,.09],[5.99,.05]]),recul=courbe([[5.0,0],[5.4,.05],[5.99,.05]]);
const toit=(x,y)=>profil(y+recul(y)*x*x)-.015*x*x;
function coupe(y,fin,e=0){
  const W=largeur(y)-e,b=bas(y),r=rond(y),h0=toit(W*.93,y)-e,f=z=>W*penche(z),Z=fin?[.42,.62,.85,1.05,1.3,1.6,1.9,2.15,2.35,2.5]:[.6,1.05,1.7,2.35],ht=h0-r*.9,n=Z.length;
  const d=[[f(b)*.96,b],...Z.map((z,i)=>{const v=Math.max(b+.02+.008*i,Math.min(z,ht-(n-i)*.012));return[f(v),v];})],xe=f(ht),der=d.at(-1)[1];
  for(const[a,c]of fin?[[0,0],[.06,.42],[.3,.78],[.75,.97]]:[[0,0],[.35,.8]]){const x=xe-a*r;d.push([x,Math.max(der+.006+.004*c,ht+(toit(x,y)-e-ht)*c)]);}
  for(const q of fin?[.8,.5,.25]:[.6]){const x=xe*q;d.push([x,Math.max(der+.012,toit(x,y)-e)]);}
  return[...d,[0,Math.max(der+.013,toit(0,y)-e)],...d.map(([x,z])=>[-x,z]).reverse()];
}
/* les girouettes restent vides ; seule la plaque porte un texte */
export const decors=niveau=>niveau!=="standard"?[]:[[-1,.475],[1,.60]].map(([c,z])=>({matiere:"Encre",couleur:[.02,.02,.022],axe:"z",cote:c,tris:texte("BU-044-NT",.072,.8,"sans").map(t=>t.map(([u,v])=>[c*u,z+v]))}));
export function script(niveau){
  const fin=niveau==="standard",L=[],ajoute=(...l)=>L.push(...l),SEG=fin?30:14;
  const face=(p,y0,y1)=>`extrude2d(${pts(sens(p))},${y0},${y1},plane="xz")`,cote=(p,x0,x1)=>`extrude2d(${pts(sens(p))},${x0},${x1},plane="yz")`;
  const uni=l=>l.length>1?"union(["+l.join(",")+"])":l[0],deux=f=>uni([f(1),f(-1)]),droite=(p,x0=.95)=>cote(p,x0,1.6),gauche=(p,x0=.95)=>cote(p,-1.6,-x0),flancs=(p,x0)=>uni([droite(p,x0),gauche(p,x0)]),faces=(p,y0,y1)=>deux(s=>face(s>0?p:miroir(p),y0,y1));
  const r4=(a,b,c,d)=>[[a,c],[b,c],[b,d],[a,d]],arrondi=(a,b,c,d,r=.05)=>[[a+r,c],[b-r,c],[b,c+r],[b,d-r],[b-r,d],[a+r,d],[a,d-r],[a,c+r]];
  const MAT={Blanc:[[.86,.86,.85],0,.3],Gris:[[.42,.44,.46],.3,.45],Vert:[[.13,.60,.12],0,.4],Noir_brillant:[[.012,.013,.015],0,.12],Plastique:[[.035,.037,.04],0,.7],Pneu:[[.022,.022,.023],0,.9],Jante:[[.55,.56,.58],.35,.45],Metal:[[.42,.43,.45],.85,.35],
    Vitre:[[.02,.03,.04],0,.05],Vitre_sombre:[fin?[.012,.016,.02]:[.035,.048,.058],0,.05],Montant:[[.008,.008,.009],0,.6],Phares:[[.93,.95,1],0,.2],Optique:[[.10,.11,.12],.5,.15],Feux:[[.75,.02,.015],0,.25],Feu_blanc:[[.75,.75,.74],0,.2],Clignotant:[[.85,.30,.02],0,.25],Plaque:[[.85,.85,.84],0,.5],Bleu:[[.02,.12,.62],.2,.35],
    Habitacle:[[.10,.105,.11],0,.85],Sol:[[.16,.165,.17],0,.9],Sellerie:[[.05,.22,.12],0,.9],Barres:[[.80,.62,.04],0,.45],Plafond:[[.55,.56,.56],0,.8]};
  const piece=(nom,m,e,a=fin?32:42)=>{const[c,metal,rug]=MAT[m];ajoute(`${nom} = ${e} | smooth(${a}) | mat("${m}", color=(${c.join(",")}), metallic=${metal}, roughness=${rug})`);};
  const coque=e=>`(_caisse | move(0,0,-1.5) | scale(${n4(1+e/1.25)},${n4(1+e/5.95)},${n4(1+e/1.2)}) | move(0,0,1.5))`;
  const pose=(nom,m,e,...outils)=>piece(nom,m,`${coque(e)} | cut(${coque(-.04)})`+outils.map(o=>` | intersect(${o})`).join(""));

  const ys=fin?[-5.99,-5.97,-5.93,-5.86,-5.75,-5.6,-3,0,3,4.9,5.15,5.3,5.42,5.5,5.57,5.62,5.66,5.70,5.74,5.78,5.82,5.86,5.90,5.93,5.96,5.98,5.99]:[-5.99,-5.93,-5.75,-5.5,0,4.9,5.3,5.5,5.62,5.70,5.78,5.87,5.94,5.99];
  ajoute("_caisse = "+loft(ys,y=>coupe(y,fin)));
  const cyl=(r,y,s,x0,x1,k=SEG)=>`cyl(${r},${n4(x1-x0)},segs=${k},axis=x) | move(${n4(s*(x0+x1)/2)},${y},${ROUE})`,roues4=f=>[AV,AR].flatMap(y=>[1,-1].map(s=>f(y,s)));
  ajoute("_passages = ["+roues4((y,s)=>cyl(.57,y,s,.80,1.6)).join(",")+"]");

  /* ---------- baies : [de, à] le long du bus ; les portes sont à droite ---------- */
  const B0=1.12,B1=2.36,baie=([a,b],z0=B0,z1=B1)=>arrondi(b,a,z0,z1);
  const bg=[[3.80,2.60],[2.50,1.20],[1.10,-.20],[-.30,-1.60],[-1.70,-3.0],[-3.10,-4.40]],bd=[[3.92,2.32],[2.22,1.10],[-.50,-2.05],[-2.15,-3.62]],portes=[[5.28,4.06],[.95,-.35],[-3.78,-5.0]];
  const cond=[[5.22,1.22],[4.95,1.14],[4.0,1.14],[4.0,B1],[5.30,B1]],fond=arrondi(-5.55,-4.50,B0,B1);
  const vantaux=portes.flatMap(([a,b])=>{const m=(a+b)/2;return[[a-.07,m+.035],[m-.035,b+.07]];});
  const pb=[[-1.10,1.12],[-.6,1.0],[.6,1.0],[1.10,1.12],[1.13,1.4],[1.09,2.30],[1.02,2.36],[-1.02,2.36],[-1.09,2.30],[-1.13,1.4]];
  const noirAv=[[-1.4,1.08],[-1.05,.98],[-.55,.80],[.55,.80],[1.05,.98],[1.4,1.08],[1.4,2.64],[-1.4,2.64]];
  const PB=face(pb,5.2,6.4),lun=arrondi(-.92,.92,1.62,2.16,.08);
  const BAIES=[...bg.map(b=>gauche(baie(b))),gauche(cond),...bd.map(b=>droite(baie(b))),...vantaux.map(b=>droite(baie(b,.48,2.32))),PB];
  /* bandeau noir continu autour des vitres, portes comprises */
  const bandeau=[flancs(r4(-5.70,4.9,1.07,2.50)),flancs([[4.9,1.07],[5.35,1.12],[5.75,1.12],[5.75,2.64],[4.9,2.50]],.9),...portes.map(([a,b])=>droite(r4(b,a,.36,2.4))),face(noirAv,5.3,6.4)];
  ajoute("_bande = "+uni(bandeau));
  if(fin){
    ajoute("_vide = "+loft([-5.0,-3,0,3,4.9,5.3,5.42,5.5,5.57,5.62,5.66,5.70,5.74,5.78],y=>coupe(y,true,.06))+" | intersect(box(3,12,2.06,at=(0,0,1.43)))");
    ajoute(`_baies = [${BAIES.join(",")}]`);
    piece("caisse","Blanc","_caisse | cut(_passages) | cut(_vide) | cut(_bande) | cut(_baies)",24);
    piece("vitres","Vitre",`${coque(-.012)} | cut(${coque(-.024)}) | intersect(union(_baies))`);
  }else piece("caisse","Blanc","_caisse | cut(_passages)",30);
  piece("bandeau",fin?"Noir_brillant":"Montant",`${coque(.004)} | cut(${coque(-.07)}) | intersect(_bande)`+(fin?" | cut(_baies)":""));   // il remplace la tôle blanche à cet endroit
  if(!fin)pose("vitres","Vitre_sombre",.010,uni([...bg.map(b=>gauche(baie(b))),gauche(cond),...bd.map(b=>droite(baie(b))),...vantaux.map(b=>droite(baie(b,.48,2.32))),PB]));
  pose("vitres_fond","Vitre_sombre",.010,uni([gauche(fond),droite(arrondi(-5.6,-5.12,B0,B1)),face(lun,-6.4,-5.6)]));
  if(fin){pose("montants","Plastique",.012,uni([...vantaux.flatMap(([a,b])=>[droite(r4(b,b+.03,.46,2.34)),droite(r4(a-.03,a,.46,2.34))]),...bg.slice(0,5).map(([a,b])=>gauche(r4(b+.05,a-.05,1.90,1.925)))]));
    pose("barres_portes","Barres",.02,uni(vantaux.map(([a,b],i)=>{const y=i%2?a-.09:b+.09;return droite(r4(y-.016,y+.016,.95,1.45));})));}

  /* ---------- gris : bas de caisse et bouclier ; vert : la vague entre les roues ---------- */
  const horsPortes=" | cut(["+portes.map(([a,b])=>droite(r4(b-.02,a+.02,.36,2.4),.7)).join(",")+"])";
  pose("bas","Gris",.012,uni([flancs(r4(-6.2,5.45,.1,.44)),face(r4(-1.4,1.4,.1,.47),-6.4,-5.5)])+" | cut(_passages)");
  pose("bouclier","Gris",.016,face([[-1.4,.1],[1.4,.1],[1.4,.70],[1.16,.70],[.82,.64],[.55,.58],[-.55,.58],[-.82,.64],[-1.16,.70],[-1.4,.70]],5.40,6.4));
  const vague=courbe([[-1.98,1.02],[-1.55,.80],[-.9,.66],[.2,.60],[1.3,.66],[2.0,.80],[2.62,1.02]]),pasV=fin?14:7,V=[];for(let i=0;i<=pasV;i++)V.push(-1.98+4.6*i/pasV);
  const bandeV=[...V.map(y=>[y,vague(y)]),...V.slice().reverse().map(y=>[y,Math.min(1.045,vague(y)+.02+.045*Math.sin(Math.PI*(y+1.98)/4.6))])];
  pose("vague","Vert",.010,flancs(bandeV)+horsPortes);
  if(fin)pose("filet","Vert",.010,flancs(bandeV.map(([y,z])=>[y*.93+.02,z-.075+(z>.95?-.02:0)]).filter(([,z])=>z<.92))+horsPortes);
  pose("panneau","Noir_brillant",.006,gauche(r4(-.72,1.28,.54,1.07)));if(fin)pose("cadre","Gris",.009,gauche(r4(-.75,1.31,.51,1.07))+` | cut(${gauche(r4(-.70,1.26,.56,1.09),.5)})`);
  piece("doublures","Plastique",`${coque(-.012)} | intersect(${uni(roues4((y,s)=>cyl(.60,y,s,.74,1.5)))}) | cut([${roues4((y,s)=>cyl(.566,y,s,.805,1.6)).join(",")}])`);

  /* ---------- avant ---------- */
  pose("optiques","Optique",.018,faces([[.74,.665],[1.12,.74],[1.4,.76],[1.4,.93],[1.16,.93],[.80,.80]],5.62,6.4));
  pose("phares","Phares",.024,deux(s=>uni([[.865,.755,.045],[1.0,.80,.050],[1.105,.835,.036]].map(([x,z,r])=>`cyl(${r},1.4,segs=${fin?20:10},axis=y) | move(${s*x},5.7,${z})`))));
  if(fin)pose("feux_jour","Phares",.024,faces([[.80,.695],[1.12,.755],[1.12,.77],[.80,.71]],5.2,6.4));
  pose("clignotants_av","Clignotant",.024,faces([[1.17,.85],[1.4,.86],[1.4,.89],[1.17,.88]],5.72,6.4));
  if(fin){pose("joint_face","Plastique",.006,face([[-1.0,.625],[1.0,.625],[1.0,.633],[-1.0,.633]],5.3,6.4));pose("antibrouillards","Metal",.022,deux(s=>`cyl(.05,1.4,segs=18,axis=y) | move(${s*.86},5.7,.47)`));}
  piece("plaques","Plaque","union([box(.52,.02,.11,at=(0,6.018,.475)),box(.52,.02,.11,at=(0,-6.018,.60))])");piece("bandes","Bleu","union([box(.04,.024,.11,at=(.24,6.018,.475)),box(.04,.024,.11,at=(-.24,-6.018,.60))])");
  piece("support_plaque","Plastique","union([box(.56,.05,.14,at=(0,5.985,.475)),box(.56,.05,.14,at=(0,-5.985,.60))])");
  if(fin)piece("essuie","Plastique","union([tube([(-.75,5.965,1.04),(-.10,5.925,1.28)],r=.013),tube([(.75,5.965,1.04),(.10,5.925,1.10)],r=.013)])");
  /* rétroviseurs pendus à l'angle du toit */
  piece("retros","Plastique",deux(s=>`(box(.17,.13,.40) | bevel(all,${fin?".04,segs=2":".03"}) | move(${s*1.40},5.72,2.02))`)+` | add(${deux(s=>`tube([(${s*1.10},5.45,2.45),(${s*1.32},5.62,2.42),(${s*1.40},5.72,2.18)],r=.03,segs=${fin?8:5})`)})`);
  if(fin)piece("glaces_retro","Metal",deux(s=>`box(.13,.006,.32,at=(${s*1.40},5.653,2.02))`));

  /* ---------- arrière : grille du moteur, feux ronds en colonne ---------- */
  pose("capot_ar","Noir_brillant",.006,face(arrondi(-.86,.86,.78,1.42,.05),-6.4,-5.6));
  pose("grille_ar","Plastique",.014,uni(Array.from({length:fin?9:4},(_,i)=>face(r4(-.80,.80,.82+i*(fin?.065:.145),(fin?.85:.90)+i*(fin?.065:.145)),-6.4,-5.6))));
  const colonne=(l,r=.052)=>uni(l.map(z=>deux(s=>`cyl(${r},1.2,segs=${fin?18:9},axis=y) | move(${s*1.03},-5.7,${z})`)));
  pose("fond_feux","Optique",.010,faces(arrondi(.94,1.12,.76,1.46,.04),-6.4,-5.6));
  pose("feux","Feux",.018,uni([colonne([.83,.96,1.39]),face(r4(-.30,.30,2.27,2.295),-6.4,-5.6)]));pose("feu_recul","Feu_blanc",.018,colonne([1.10]));pose("clignotants_ar","Clignotant",.018,colonne([1.245]));
  pose("girouette_ar","Noir_brillant",.007,face(arrondi(-.80,-.44,2.19,2.41,.03),-6.4,-5.6));

  /* ---------- toit : carénage des bouteilles de gaz, puis climatisation ---------- */
  const bosse=(p,l,k)=>"loft(["+p.slice().reverse().map(([y,h])=>{const b=2.55,H=Math.max(.03,h-b),w=l;return`(${n4(-y)},${pts(sens([[w,b],[w,b+H*.45],[w-.10*Math.min(1,H/.3),b+H*.86],[w-.30*Math.min(1,H/.3),b+H],[-w+.30*Math.min(1,H/.3),b+H],[-w+.10*Math.min(1,H/.3),b+H*.86],[-w,b+H*.45],[-w,b]]))})`;}).join(",")+"]) | rot(90,0,0)";
  piece("carenage","Blanc",bosse([[.35,2.66],[.60,2.76],[1.05,2.92],[1.5,2.985],[4.0,2.991],[4.45,2.95],[4.85,2.82],[5.12,2.68]],1.06),28);
  piece("clim","Blanc",bosse([[-5.0,2.66],[-4.85,2.80],[-4.6,2.86],[-3.0,2.86],[-2.7,2.80],[-2.5,2.66]],.88),28);
  if(fin){piece("grilles_toit","Plastique",`union([${[-3.3,-3.8,-4.3].map(y=>`cyl(.19,.02,segs=20,at=(0,${y},2.868))`).join(",")},box(.7,.9,.10,at=(0,-1.2,2.72)),${[-.55,.55].flatMap(x=>[4.2,2.8,1.6].map(y=>`cyl(.022,.012,segs=8,at=(${x},${y},2.993))`)).join(",")}])`);
    piece("trappes","Blanc","union([(box(.75,.75,.09) | bevel(all,.02) | move(0,-.3,2.72)),(box(.75,.75,.09) | bevel(all,.02) | move(0,-1.75,2.72))])");
    piece("reperes","Clignotant",deux(s=>uni([4.55,1.8,-.95,-4.6].map(y=>`box(.02,.09,.035,at=(${s*1.282},${y},.50))`))));}

  /* ---------- roues ---------- */
  const k=fin?30:12,pp=fin?[[.29,-.13],[.42,-.145],[.465,-.13],[ROUE,-.11],[ROUE,.11],[.465,.13],[.42,.145],[.29,.13]]:[[.29,-.13],[.45,-.14],[ROUE,-.11],[ROUE,.11],[.45,.14],[.29,.13]];
  ajoute(`_pneu = revolve(${pts(pp)},segs=${k}) | cut(cyl(.29,.6,segs=${k})) | rot(0,90,0)`);
  ajoute(`_jante = revolve(${pts([[.001,.05],[.10,.05],[.12,.02],[.20,.0],[.255,.03],[.285,.125],[.297,.125],[.297,-.02],[.001,-.02]])},segs=${k}) | add(cyl(.085,.10,segs=${fin?14:8},at=(0,0,.06)))${fin?` | add(union([${Array.from({length:10},(_,i)=>`cyl(.013,.035,segs=6,at=(${n4(.165*Math.cos(i*Math.PI/5))},${n4(.165*Math.sin(i*Math.PI/5))},.025))`).join(",")}]))`:""} | rot(0,90,0)`);
  const roue=p=>uni(roues4((y,s)=>`(${p} | rot(0,0,${s>0?0:180}) | move(${s*1.105},${y},${ROUE}))`));
  piece("pneus","Pneu",roue("_pneu"));piece("jantes","Jante",roue("_jante"));

  /* ---------- salon ---------- */
  if(fin){
    piece("sol","Sol","box(2.36,10.4,.02,at=(0,.3,.415))");piece("plafond","Plafond","box(2.2,10.2,.02,at=(0,.2,2.44))");
    piece("coffres","Habitacle",`union([${roues4((y,s)=>`box(.56,1.24,.66,at=(${s*.93},${y},.74))`).join(",")},box(2.36,.05,2.0,at=(0,-5.02,1.42))])`);
    const siege=(x,y,z,r=1)=>`box(.42,.42,.08,at=(${x},${y},${z})),(box(.42,.06,.62) | rot(${r*9},0,0) | move(${x},${n4(y-r*.23)},${n4(z+.33)}))`,S=[];
    for(const[y,z]of[[2.35,.86],[1.55,.86],[.75,.86],[-.05,.86],[-.85,.86],[-1.65,.86],[-2.55,1.16],[-3.35,1.16],[-4.45,1.0]])S.push(siege(-.98,y,z),siege(-.53,y,z));
    for(const[y,z]of[[2.0,.86],[-.95,.86],[-1.75,.86],[-2.60,1.16],[-3.35,1.16]])S.push(siege(.98,y,z),siege(.53,y,z));
    piece("sieges","Sellerie","union(["+S.join(",")+"])");
    piece("barres","Barres",`union([${[[.35,3.9],[.35,1.25],[.35,-.5],[-.28,1.15],[-.28,-.45],[.35,-3.6],[-.28,-3.0],[-.28,2.75]].map(([x,y])=>`cyl(.018,2.0,segs=6,at=(${x},${y},1.43))`).join(",")},${[.35,-.28].map(x=>`box(.03,7.6,.03,at=(${x},.1,2.05))`).join(",")}])`);
    /* poste de conduite, à gauche */
    piece("poste","Habitacle",`union([extrude2d(${pts(sens([[5.72,.98],[5.66,1.12],[5.25,1.10],[5.12,1.02],[5.20,.60],[5.70,.60]]))},-1.10,1.10,plane="yz"),box(.95,.04,1.0,at=(-.68,3.98,.92)),box(.50,.50,.10,at=(-.68,4.50,.98)),(box(.48,.10,.72) | rot(8,0,0) | move(-.68,4.24,1.36)),(torus(.22,.018,segs=18,rings=6) | rot(28,0,0) | move(-.68,5.02,1.20)),cyl(.03,.5,segs=8,at=(-.68,5.08,.95))])`);
  }
  return L.join("\n")+"\n";
}
if(process.argv[1]===import.meta.filename)for(const niveau of process.argv[2]?[process.argv[2]]:["eco","standard"]){
  const d=mkdtempSync(join(tmpdir(),"sculta-")),s=join(d,"bus.sculta"),g=join(d,"brut.glb"),SCULTA=process.env.SCULTA?["node",[process.env.SCULTA]]:["npx",["-y","sculta-3d@0.6.0"]];
  writeFileSync(s,script(niveau));
  const r=execFileSync(SCULTA[0],[...SCULTA[1],"eval","--no-strict","--profile","visual","--scene","--out",g,s],{encoding:"utf8",maxBuffer:1e8});if(process.env.BAVARD)console.log(r);
  const{glb,bilan}=alleger(readFileSync(g),{taille:12.8,centre:1.5,finesse:1440,nom:"Bus",decors:decors(niveau)});writeFileSync(join(ICI,"..","bus-"+niveau+".glb"),glb);console.log(niveau,bilan);
}
