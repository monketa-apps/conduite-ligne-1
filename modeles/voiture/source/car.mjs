/* car de tourisme de 13,1 m, vert et noir, sans marque ni logo. node car.mjs [eco|standard]
   d'après deux photos d'Anthony Levrot (Wikimedia Commons, Saint-Denis, 2024.01.06, vue avant et vue arrière) ;
   le côté droit et ses portes n'y sont pas : ils sont vraisemblables, pas relevés. Même repère et mêmes outils que voiture.mjs */
import {execFileSync} from "node:child_process";
import {mkdtempSync,readFileSync,writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {alleger} from "./alleger.mjs";
import {n4,pts,courbe,loft,miroir,sens} from "./voiture.mjs";
import {texte} from "./pompiers.mjs";

const ICI=import.meta.dirname,AV=3.95,AR=-3.15,ROUE=.51;
/* ---------- formes de la caisse ---------- */
const largeur=courbe([[-6.55,1.17],[-6.52,1.215],[-6.42,1.255],[-6.2,1.275],[5.6,1.275],[5.95,1.262],[6.2,1.225],[6.36,1.165],[6.46,1.08],[6.52,.98],[6.55,.88]]);
const bas=courbe([[-6.55,.46],[-6.2,.40],[-5,.32],[5.2,.29],[6.2,.29],[6.55,.33]]);
const profil=courbe([[-6.55,3.02],[-6.53,3.20],[-6.45,3.33],[-6.25,3.40],[-5.5,3.42],[5.0,3.42],[5.5,3.41],[5.78,3.38],[5.93,3.33],[6.02,3.24],[6.09,3.02],[6.20,2.45],[6.32,1.85],[6.42,1.37],[6.49,1.18],[6.53,1.10],[6.55,1.05]]);
const penche=courbe([[.3,.992],[.5,1],[1.5,1],[2.2,.988],[2.8,.965],[3.4,.935]]),rond=courbe([[-6.55,.10],[-6.2,.16],[5.4,.16],[5.95,.09],[6.55,.05]]),recul=courbe([[5.3,0],[5.7,.05],[6.55,.05]]);
const toit=(x,y)=>profil(y+recul(y)*x*x)-.02*x*x;
function coupe(y,fin,e=0){
  const W=largeur(y)-e,b=bas(y),r=rond(y),h0=toit(W*.92,y)-e,f=z=>W*penche(z),Z=fin?[.44,.7,1.0,1.3,1.6,1.9,2.2,2.5,2.8,3.05,3.2]:[.6,1.3,2.1,2.7,3.1],ht=h0-r*.9,n=Z.length;
  const d=[[f(b)*.96,b],...Z.map((z,i)=>{const v=Math.max(b+.02+.008*i,Math.min(z,ht-(n-i)*.012));return[f(v),v];})],xe=f(ht),der=d.at(-1)[1];
  for(const[a,c]of fin?[[0,0],[.06,.42],[.3,.78],[.75,.97]]:[[0,0],[.35,.8]]){const x=xe-a*r;d.push([x,Math.max(der+.006+.004*c,ht+(toit(x,y)-e-ht)*c)]);}
  for(const q of fin?[.8,.5,.25]:[.6]){const x=xe*q;d.push([x,Math.max(der+.012,toit(x,y)-e)]);}
  return[...d,[0,Math.max(der+.013,toit(0,y)-e)],...d.map(([x,z])=>[-x,z]).reverse()];
}
/* plaque et pastilles de vitesse */
const ecrit=(t,h,k,c,x,z)=>({matiere:"Encre",couleur:[.02,.02,.022],axe:"z",cote:c,tris:texte(t,h,k,"sans").map(q=>q.map(([u,v])=>[c*(u+x),z+v]))});
export const decors=niveau=>niveau!=="standard"?[]:[ecrit("CA-044-NT",.072,.8,-1,0,.475),ecrit("CA-044-NT",.072,.8,1,0,.86),ecrit("90",.10,.8,1,-.79,1.22),ecrit("100",.085,.75,1,-.79,.98)];
export function script(niveau){
  const fin=niveau==="standard",L=[],ajoute=(...l)=>L.push(...l),SEG=fin?30:14;
  const face=(p,y0,y1)=>`extrude2d(${pts(sens(p))},${y0},${y1},plane="xz")`,cote=(p,x0,x1)=>`extrude2d(${pts(sens(p))},${x0},${x1},plane="yz")`;
  const uni=l=>l.length>1?"union(["+l.join(",")+"])":l[0],deux=f=>uni([f(1),f(-1)]),droite=(p,x0=.9)=>cote(p,x0,1.6),gauche=(p,x0=.9)=>cote(p,-1.6,-x0),flancs=(p,x0)=>uni([droite(p,x0),gauche(p,x0)]),faces=(p,y0,y1)=>deux(s=>face(s>0?p:miroir(p),y0,y1));
  const r4=(a,b,c,d)=>[[a,c],[b,c],[b,d],[a,d]],arrondi=(a,b,c,d,r=.05)=>[[a+r,c],[b-r,c],[b,c+r],[b,d-r],[b-r,d],[a+r,d],[a,d-r],[a,c+r]];
  const MAT={Vert:[[.27,.74,.022],0,.3],Noir_brillant:[[.014,.015,.018],0,.12],Plastique:[[.035,.037,.04],0,.7],Gris:[[.11,.115,.125],.1,.5],Pneu:[[.022,.022,.023],0,.9],Jante:[[.70,.69,.66],.15,.45],Metal:[[.55,.56,.58],.85,.3],
    Vitre:[[.02,.03,.04],0,.05],Vitre_sombre:[fin?[.018,.023,.030]:[.035,.048,.058],0,.05],Phares:[[.93,.95,1],0,.2],Optique:[[.07,.075,.085],.4,.12],Feux:[[.75,.02,.015],0,.25],Feu_blanc:[[.75,.75,.74],0,.2],Clignotant:[[.85,.30,.02],0,.25],Plaque:[[.85,.85,.84],0,.5],Bleu:[[.02,.12,.62],.2,.35],
    Habitacle:[[.07,.073,.08],0,.85],Sol:[[.13,.135,.14],0,.9],Sellerie:[[.13,.14,.16],0,.9],Repose:[[.16,.42,.05],0,.85],Plafond:[[.42,.43,.44],0,.8]};
  const piece=(nom,m,e,a=fin?32:42)=>{const[c,metal,rug]=MAT[m];ajoute(`${nom} = ${e} | smooth(${a}) | mat("${m}", color=(${c.join(",")}), metallic=${metal}, roughness=${rug})`);};
  const coque=e=>`(_caisse | move(0,0,-1.8) | scale(${n4(1+e/1.25)},${n4(1+e/6.5)},${n4(1+e/1.6)}) | move(0,0,1.8))`;
  const pose=(nom,m,e,...outils)=>piece(nom,m,`${coque(e)} | cut(${coque(-.04)})`+outils.map(o=>` | intersect(${o})`).join(""));

  const ys=fin?[-6.55,-6.54,-6.52,-6.48,-6.42,-6.32,-6.2,-5.9,-3,0,3,5.2,5.5,5.68,5.8,5.89,5.95,6.0,6.04,6.08,6.13,6.18,6.24,6.30,6.36,6.41,6.46,6.49,6.52,6.54,6.55]:[-6.55,-6.51,-6.40,-6.1,0,5.3,5.75,5.95,6.05,6.14,6.25,6.36,6.46,6.52,6.55];
  ajoute("_caisse = "+loft(ys,y=>coupe(y,fin)));
  const cyl=(r,y,s,x0,x1,k=SEG)=>`cyl(${r},${n4(x1-x0)},segs=${k},axis=x) | move(${n4(s*(x0+x1)/2)},${y},${ROUE})`,roues4=f=>[AV,AR].flatMap(y=>[1,-1].map(s=>f(y,s)));
  ajoute("_passages = ["+roues4((y,s)=>cyl(.60,y,s,.80,1.6)).join(",")+"]");

  /* ---------- vert : flancs jusqu'aux vitres, arrondis vers l'arrière, avant et capot moteur ; tout le reste est noir ---------- */
  const CEINT=2.08,arc=Array.from({length:(fin?9:4)+1},(_,i)=>{const a=Math.PI/2*i/(fin?9:4);return[-5.30-.66*Math.sin(a),1.40+.68*Math.cos(a)];});
  const flanc=[[6.9,.1],[6.9,1.20],[5.62,1.20],[5.42,1.30],[5.10,CEINT],...arc,[-5.96,.1]];
  const dosV=[[-.90,.62],[-.72,.62],[-.66,.70],[.66,.70],[.72,.62],[.90,.62],[.90,2.06],[-.90,2.06]];
  ajoute(`_vert = ${uni([flancs(flanc),face(r4(-1.3,1.3,.1,1.20),5.4,6.9),face(dosV,-6.9,-6.1)])}`);
  const pb=[[-1.05,1.40],[1.05,1.40],[1.15,1.47],[1.16,1.70],[1.115,2.88],[1.07,3.02],[.98,3.07],[-.98,3.07],[-1.07,3.02],[-1.115,2.88],[-1.16,1.70],[-1.15,1.47]],PB=face(pb,5.6,6.9);
  const cond=[[5.98,1.62],[5.90,2.45],[5.82,2.86],[5.24,2.86],[5.24,1.86],[5.36,1.62]];
  if(fin){
    ajoute("_vide = "+loft([2.0,3,5.2,5.5,5.68,5.8,5.89,5.95,6.0,6.04,6.08,6.13,6.18],y=>coupe(y,true,.06))+" | intersect(box(3,12,2.2,at=(0,0,2.18)))");
    ajoute(`_baies = [${gauche(cond)},${droite(cond)},${PB}]`);
    piece("caisse","Noir_brillant","_caisse | cut(_passages) | cut(_vide) | cut(_vert) | cut(_baies)",24);
    piece("vitres","Vitre",`${coque(-.012)} | cut(${coque(-.024)}) | intersect(union(_baies))`);
  }else{piece("caisse","Noir_brillant","_caisse | cut(_passages) | cut(_vert)",30);pose("vitres","Vitre_sombre",.008,uni([PB,flancs(cond)]));}
  piece("vert","Vert",`${coque(.003)} | cut(${coque(-.055)}) | intersect(_vert) | cut(_passages)`,24);
  /* grandes vitres teintées, bord à bord */
  const V=[5.12,3.78,2.42,1.06,-.30,-1.66,-3.02,-4.38,-5.92];
  pose("baies","Vitre_sombre",.007,flancs(r4(-5.92,5.12,2.12,3.17)));
  pose("montants","Plastique",.009,uni(V.slice(1,-1).map(y=>flancs(r4(y-.011,y+.011,2.12,3.17)))));
  pose("lunette","Vitre_sombre",.008,face(arrondi(-.98,.98,2.24,3.12,.06),-6.9,-6.2));

  /* ---------- soutes, portes, repères ---------- */
  if(fin){
    const trait=(y,a,b)=>r4(y-.004,y+.004,a,b),filets=[r4(-5.95,5.42,1.300,1.308),...[5.12,2.85,1.35,-.35,-2.25].map(y=>trait(y,.3,1.30)),trait(-4.05,.3,1.30)];
    pose("joints","Plastique",.007,flancs(filets[0]));
    pose("joints_soutes","Plastique",.007,uni(filets.slice(1).map(p=>flancs(p)))+" | cut(_passages)");
    /* portes, côté trottoir */
    pose("joints_portes","Plastique",.0085,uni([droite(trait(5.16,.36,2.9)),droite(trait(6.08,.36,1.6)),...[-.62,-1.55].map(y=>droite(trait(y,.42,2.1))),droite(r4(-1.55,-.62,2.095,2.103))]));
    pose("vitre_porte","Vitre_sombre",.008,droite(arrondi(-1.49,-.68,1.36,2.03,.05)));
    pose("poignees","Plastique",.014,uni([flancs(arrondi(2.02,2.16,.86,1.12,.02)),gauche(arrondi(.42,.56,.86,1.12,.02)),flancs(arrondi(-1.98,-1.74,1.02,1.20,.02))]));
    pose("reperes","Clignotant",.016,uni([2.3,.7,-1.4,-4.4,-5.8].map(y=>flancs(r4(y-.05,y+.05,.66,.70)))));
    pose("rampe","Metal",.009,gauche(r4(-6.32,-6.10,1.22,1.62)));pose("rampe_lames","Plastique",.012,uni([0,1,2,3,4,5].map(i=>gauche(r4(-6.30+i*.035,-6.285+i*.035,1.24,1.60)))));
  }

  /* ---------- avant ---------- */
  const sourire=[[-.64,1.00],[-.60,.92],[-.48,.835],[-.28,.80],[.28,.80],[.48,.835],[.60,.92],[.64,1.00]];
  pose("bouche","Noir_brillant",.008,face(sourire,5.9,6.9));
  if(fin)pose("lames","Plastique",.013,uni([.835,.875,.915,.955].map(z=>face(r4(-.62,.62,z,z+.014),5.9,6.9))),face(sourire,5.9,6.9));
  pose("optiques","Optique",.010,faces([[.76,.87],[.80,.83],[1.4,.83],[1.4,1.03],[.80,1.01],[.76,.97]],6.27,6.9));
  pose("phares","Phares",.018,deux(s=>uni([[.85,.925,.050],[.985,.93,.062]].map(([x,z,r])=>`cyl(${r},1.6,segs=${fin?20:10},axis=y) | move(${s*x},6.2,${z})`))));
  pose("clignotants_av","Clignotant",.018,faces(r4(1.085,1.4,.895,.955),6.33,6.9));
  pose("antibrouillards","Metal",.012,deux(s=>`cyl(.062,1.4,segs=${fin?18:9},axis=y) | move(${s*.93},6.2,.60)`));if(fin)pose("antibrouillards_verre","Phares",.017,deux(s=>`cyl(.042,1.4,segs=16,axis=y) | move(${s*.93},6.2,.60)`));
  if(fin)pose("joints_face","Plastique",.006,uni([face(r4(-.72,.72,.555,.562),5.9,6.9),faces(r4(.716,.724,.30,1.06),5.9,6.9),face(r4(-1.3,1.3,1.055,1.062),5.6,6.9)])+` | cut(${face(sourire,5.8,6.95)})`);
  pose("bas_av","Plastique",.006,face(r4(-1.4,1.4,.2,.355),6.0,6.9));
  piece("plaques","Plaque","union([box(.52,.02,.11,at=(0,6.578,.475)),box(.52,.02,.11,at=(0,-6.578,.86))])");piece("bandes","Bleu","union([box(.04,.024,.11,at=(.24,6.578,.475)),box(.04,.024,.11,at=(-.24,-6.578,.86))])");
  piece("support_plaque","Plastique","union([box(.56,.05,.14,at=(0,6.545,.475)),box(.56,.05,.14,at=(0,-6.545,.86))])");
  if(fin)piece("essuie","Plastique","union([tube([(-.95,6.43,1.36),(-.15,6.44,1.50)],r=.014),tube([(.95,6.43,1.36),(.10,6.44,1.52)],r=.014),tube([(.95,6.43,1.36),(.55,6.44,1.47)],r=.018)])");
  piece("retros","Plastique",deux(s=>`(box(.20,.15,.62) | bevel(all,${fin?".05,segs=2":".035"}) | move(${s*1.47},6.16,2.50))`)+` | add(${deux(s=>`tube([(${s*1.10},5.80,3.05),(${s*1.34},6.05,3.06),(${s*1.47},6.16,2.78)],r=.035,segs=${fin?8:5})`)})`);
  if(fin)piece("glaces_retro","Metal",deux(s=>`box(.15,.006,.52,at=(${s*1.47},6.083,2.50))`));

  /* ---------- arrière ---------- */
  pose("feux","Feux",.012,uni([faces(arrondi(.99,1.10,.98,1.22,.015),-6.9,-6.1),faces(arrondi(.99,1.10,.66,.76,.015),-6.9,-6.1),faces(r4(.70,.96,3.20,3.25),-6.9,-6.2)]));
  pose("clignotants_ar","Clignotant",.012,faces(arrondi(.99,1.10,.87,.97,.015),-6.9,-6.1));pose("feux_recul","Feu_blanc",.012,faces(arrondi(.99,1.10,.77,.86,.015),-6.9,-6.1));
  if(fin)pose("joints_ar","Plastique",.007,uni([face(r4(-.90,.90,1.735,1.743),-6.9,-6.1),...[r4(-.715,-.707,.74,1.66),r4(.735,.743,.74,1.66),r4(-.715,.743,.74,.748),r4(-.715,.743,1.652,1.66)].map(p=>face(p,-6.9,-6.1))]));
  pose("grille_ar","Plastique",.007,face(r4(.50,.70,.80,1.58),-6.9,-6.1));pose("lames_ar","Metal",.012,uni((fin?[0,1,2,3]:[0,2]).map(i=>face(r4(.515+i*.047,.540+i*.047,.82,1.56),-6.9,-6.1))));
  if(fin){pose("pastilles","Plaque",.009,uni([1.22,.98].map(z=>`cyl(.105,1,segs=20,axis=y) | move(-.79,-6.4,${z})`)));piece("attelage","Plastique","union([box(.14,.16,.10,at=(0,-6.56,.50)),(sphere(.035) | move(0,-6.64,.56))])");}
  piece("doublures","Plastique",`${coque(-.012)} | intersect(${uni(roues4((y,s)=>cyl(.63,y,s,.74,1.5)))}) | cut([${roues4((y,s)=>cyl(.596,y,s,.805,1.6)).join(",")}])`);

  /* ---------- toit ---------- */
  const bosse=(p,l)=>"loft(["+p.slice().reverse().map(([y,h])=>{const b=3.25,H=Math.max(.03,h-b),k=Math.min(1,H/.3);return`(${n4(-y)},${pts(sens([[l,b],[l,b+H*.55],[l-.10*k,b+H*.88],[l-.28*k,b+H],[-l+.28*k,b+H],[-l+.10*k,b+H*.88],[-l,b+H*.55],[-l,b]]))})`;}).join(",")+"]) | rot(90,0,0)";
  piece("clim","Gris",bosse([[-.7,3.40],[-.4,3.50],[0,3.58],[2.6,3.60],[3.1,3.55],[3.6,3.40]],.92),28);
  if(fin){piece("ventilateurs","Plastique",`union([${[.4,1.1,1.8,2.5].map(y=>`cyl(.20,.02,segs=20,at=(0,${y},3.602))`).join(",")}])`);piece("trappes","Gris","union([(box(.75,.75,.09) | bevel(all,.02) | move(0,-2.4,3.43)),(box(.75,.75,.09) | bevel(all,.02) | move(0,4.5,3.43))])");}

  /* ---------- roues : enjoliveurs clairs, moyeu noir ---------- */
  const k=fin?30:12,pp=fin?[[.30,-.13],[.44,-.15],[.49,-.135],[ROUE,-.11],[ROUE,.11],[.49,.135],[.44,.15],[.30,.13]]:[[.30,-.13],[.48,-.14],[ROUE,-.11],[ROUE,.11],[.48,.14],[.30,.13]];
  ajoute(`_pneu = revolve(${pts(pp)},segs=${k}) | cut(cyl(.30,.6,segs=${k})) | rot(0,90,0)`);
  ajoute(`_jante = revolve(${pts([[.001,.07],[.13,.07],[.22,.045],[.27,.09],[.295,.128],[.307,.128],[.307,-.02],[.001,-.02]])},segs=${k})${fin?` | cut([${Array.from({length:16},(_,i)=>`(box(.055,.016,.05) | move(.205,0,.075) | rot(0,0,${i*22.5}))`).join(",")}])`:""} | rot(0,90,0)`);
  ajoute(`_moyeu = cyl(.085,.11,segs=${fin?16:8},axis=x) | move(.06,0,0)`);
  const roue=p=>uni(roues4((y,s)=>`(${p} | rot(0,0,${s>0?0:180}) | move(${s*1.105},${y},${ROUE}))`));
  piece("pneus","Pneu",roue("_pneu"));piece("jantes","Jante",roue("_jante"));piece("moyeux","Plastique",roue("_moyeu"));

  /* ---------- poste de conduite et premiers rangs, vus par le pare-brise ---------- */
  if(fin){
    piece("garnitures","Habitacle",`_vide | cut(${coque(-.078)} | intersect(box(3,12,2.15,at=(0,0,2.18)))) | cut(_baies)`);
    piece("sol","Sol","union([box(2.36,2.9,.05,at=(0,3.5,1.42)),box(2.3,1.2,.04,at=(0,5.5,1.10))])");piece("plafond","Plafond","_vide | intersect(box(3,12,.10,at=(0,0,3.16)))");piece("dessous_planche","Habitacle","_vide | intersect(box(3,1,.28,at=(0,6.17,1.22)))");piece("pare_soleil","Habitacle","_vide | intersect(box(3,.05,.32,at=(0,5.93,3.10)))");piece("fond_salon","Habitacle","box(2.4,.04,2.0,at=(0,2.06,2.25))");
    piece("porte_bagages","Habitacle",deux(s=>`(box(.55,3.0,.26) | bevel(all,.05) | move(${s*.86},3.6,3.02))`));
    const siege=(x,y,z)=>`(box(.44,.44,.13) | bevel(all,.04) | move(${x},${y},${z+.42})),(box(.44,.12,.74) | bevel(all,.045) | rot(9,0,0) | move(${x},${n4(y-.24)},${z+.82}))`,tete=(x,y,z)=>`(box(.36,.03,.17) | rot(9,0,0) | move(${x},${n4(y-.228)},${z+1.10}))`,P=[];
    for(const y of[4.55,3.75,2.95])for(const x of[-.92,-.46,.46,.92])P.push([x,y,1.42]);
    piece("sieges","Sellerie",`union([${[...P,[-.62,5.18,1.10]].map(p=>siege(...p)).join(",")}])`);piece("repose_tetes","Repose",`union([${P.map(p=>tete(...p)).join(",")}])`);
    piece("poste","Habitacle",`union([extrude2d(${pts(sens([[6.28,1.36],[6.10,1.42],[5.86,1.46],[5.72,1.36],[5.76,1.12],[6.28,1.12]]))},-1.08,1.08,plane="yz"),(torus(.22,.018,segs=18,rings=6) | rot(30,0,0) | move(-.62,5.66,1.62)),(cyl(.03,.4,segs=8) | rot(30,0,0) | move(-.62,5.74,1.46))])`);
  }
  return L.join("\n")+"\n";
}
if(process.argv[1]===import.meta.filename)for(const niveau of process.argv[2]?[process.argv[2]]:["eco","standard"]){
  const d=mkdtempSync(join(tmpdir(),"sculta-")),s=join(d,"car.sculta"),g=join(d,"brut.glb"),SCULTA=process.env.SCULTA?["node",[process.env.SCULTA]]:["npx",["-y","sculta-3d@0.6.0"]];
  writeFileSync(s,script(niveau));
  const r=execFileSync(SCULTA[0],[...SCULTA[1],"eval","--no-strict","--profile","visual","--scene","--out",g,s],{encoding:"utf8",maxBuffer:1e8});if(process.env.BAVARD)console.log(r);
  const{glb,bilan}=alleger(readFileSync(g),{taille:14,centre:1.8,finesse:1440,nom:"Car",decors:decors(niveau)});writeFileSync(join(ICI,"..","car-"+niveau+".glb"),glb);console.log(niveau,bilan);
}
