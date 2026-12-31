/* fourgonnette vitrée, d'après photos : 5,08 × 1,96 × 1,97 m, sans marque ni logo ; peinte par le jeu. node camionnette.mjs [eco|standard]
   même repère et mêmes outils que voiture.mjs */
import {execFileSync} from "node:child_process";
import {mkdtempSync,readFileSync,writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {alleger} from "./alleger.mjs";
import {n4,pts,courbe,loft,miroir,sens} from "./voiture.mjs";

const ICI=import.meta.dirname,AV=1.59,AR=-1.508,ROUE=.34;
/* ---------- formes de la caisse ---------- */
const largeur=courbe([[-2.54,.86],[-2.52,.90],[-2.44,.935],[-2.2,.955],[-1.5,.968],[.9,.965],[1.59,.965],[1.95,.93],[2.18,.865],[2.34,.775],[2.45,.665],[2.51,.56],[2.54,.45]]);
const bas=courbe([[-2.54,.36],[-2.4,.28],[-2,.25],[1.6,.23],[2.2,.21],[2.54,.26]]);
const profil=courbe([[-2.54,.95],[-2.525,1.22],[-2.49,1.52],[-2.45,1.73],[-2.40,1.84],[-2.30,1.90],[-2.0,1.935],[-.9,1.963],[0,1.955],[.35,1.925],[.62,1.865],[.82,1.785],[1.05,1.65],[1.35,1.44],[1.62,1.265],[1.76,1.185],[1.90,1.145],[2.12,1.09],[2.30,1.02],[2.40,.955],[2.47,.87],[2.52,.74],[2.54,.60]]);
const penche=courbe([[.23,.955],[.36,.985],[.52,1],[.95,1],[1.10,.988],[1.30,.960],[1.50,.925],[1.70,.885],[1.85,.85]]);
const rond=courbe([[-2.54,.06],[-2.3,.085],[.3,.085],[.9,.06],[1.7,.05],[2.54,.06]]),recul=courbe([[-2.54,-.05],[-2.2,-.04],[-1.5,0],[.0,0],[.6,.14],[1.7,.20],[2.54,.12]]);
const creux=courbe([[-1.0,0],[-.7,.034],[.6,.034],[1.05,0]]);                                              // portes creusées sous la ligne de poignées
const toit=(x,y)=>profil(y+recul(y)*x*x)-.03*x*x;
function coupe(y,fin,e=0){
  const W=largeur(y)-e,b=bas(y),r=rond(y),h0=toit(W*.90,y)-e,c=creux(y),f=z=>W*penche(z)-(z>.5&&z<.86?c*Math.sin(Math.PI*(z-.5)/.36):0);
  const Z=fin?[.30,.38,.5,.6,.72,.86,.98,1.08,1.2,1.35,1.5,1.65,1.76]:[.42,.72,1.0,1.3,1.6],ht=h0-r*.9,n=Z.length;
  const d=[[f(b)*.92,b],...Z.map((z,i)=>{const v=Math.max(b+.015+.006*i,Math.min(z,ht-(n-i)*.010));return[f(v),v];})],xe=f(ht),der=d.at(-1)[1];
  for(const[a,k]of fin?[[0,0],[.06,.42],[.3,.78],[.75,.97]]:[[0,0],[.35,.8]]){const x=xe-a*r;d.push([x,Math.max(der+.005+.004*k,ht+(toit(x,y)-e-ht)*k)]);}
  for(const q of fin?[.84,.64,.42,.2]:[.6]){const x=xe*q;d.push([x,Math.max(der+.011,toit(x,y)-e)]);}
  return[...d,[0,Math.max(der+.012,toit(0,y)-e)],...d.map(([x,z])=>[-x,z]).reverse()];
}
export function script(niveau){
  const fin=niveau==="standard",L=[],ajoute=(...l)=>L.push(...l),SEG=fin?28:14;
  const face=(p,y0,y1)=>`extrude2d(${pts(sens(p))},${y0},${y1},plane="xz")`,cote=(p,x0,x1)=>`extrude2d(${pts(sens(p))},${x0},${x1},plane="yz")`;
  const uni=l=>l.length>1?"union(["+l.join(",")+"])":l[0],deux=f=>uni([f(1),f(-1)]),flancs=(p,x0=.55,x1=1.3)=>deux(s=>s>0?cote(p,x0,x1):cote(p,-x1,-x0)),faces=(p,y0,y1)=>deux(s=>face(s>0?p:miroir(p),y0,y1));
  const r4=(a,b,c,d)=>[[a,c],[b,c],[b,d],[a,d]];
  const MAT={Peinture:[[.9,.9,.9],0,.3],Noir_brillant:[[.012,.013,.015],0,.12],Plastique:[[.065,.068,.073],0,.7],Pneu:[[.022,.022,.023],0,.9],Jante:[[.50,.51,.53],.55,.35],Metal:[[.55,.56,.58],.85,.25],Vitre:[[.02,.03,.04],0,.05],Vitre_sombre:[[.012,.016,.02],0,.05],
    Phares:[[.93,.95,1],0,.2],Optique:[[.07,.075,.085],.4,.12],Feux:[[.75,.02,.015],0,.25],Catadioptre:[[.32,.01,.01],0,.3],Feu_blanc:[[.75,.75,.74],0,.2],Plaque:[[.85,.85,.84],0,.5],Bleu:[[.02,.12,.62],.2,.35],Habitacle:[[.04,.042,.046],0,.85],Sellerie:[[.085,.088,.095],0,.9],Planche:[[.12,.12,.125],0,.85]};
  const piece=(nom,m,e,a=fin?38:42)=>{const[c,metal,rug]=MAT[m];ajoute(`${nom} = ${e} | smooth(${a}) | mat("${m}", color=(${c.join(",")}), metallic=${metal}, roughness=${rug})`);};
  const coque=e=>`(_caisse | move(0,0,-1.0) | scale(${n4(1+e/.93)},${n4(1+e/2.5)},${n4(1+e/.9)}) | move(0,0,1.0))`;
  const pose=(nom,m,e,...outils)=>piece(nom,m,`${coque(e)} | cut(${coque(-.03)})`+outils.map(o=>` | intersect(${o})`).join(""));

  const ys=fin?[-2.54,-2.53,-2.51,-2.48,-2.44,-2.39,-2.3,-2.0,-1.5,-1.0,-.7,0,.3,.5,.65,.8,.95,1.1,1.25,1.4,1.52,1.62,1.70,1.78,1.88,2.0,2.12,2.22,2.31,2.38,2.44,2.48,2.51,2.53,2.54]:[-2.54,-2.51,-2.45,-2.35,-2,-.7,.3,.65,.9,1.2,1.5,1.7,1.9,2.15,2.34,2.45,2.515,2.54];
  ajoute("_caisse = "+loft(ys,y=>coupe(y,fin)));
  const cyl=(r,y,s,x0,x1,k=SEG)=>`cyl(${r},${n4(x1-x0)},segs=${k},axis=x) | move(${n4(s*(x0+x1)/2)},${y},${ROUE})`,roues4=f=>[AV,AR].flatMap(y=>[1,-1].map(s=>f(y,s)));
  ajoute("_passages = ["+roues4((y,s)=>cyl(.405,y,s,.62,1.2)).join(",")+"]");

  /* ---------- vitrages ---------- */
  const vP=[[1.335,1.12],[1.30,1.20],[1.10,1.36],[.88,1.52],[.66,1.655],[.52,1.70],[.38,1.705],[.335,1.66],[.335,1.12],[.40,1.075],[1.0,1.075]];
  const v2=[[.10,1.72],[.13,1.68],[.13,1.20],[.08,1.10],[.0,1.075],[-.955,1.075],[-.955,1.72]],v3=[[-.975,1.72],[-.975,1.075],[-1.70,1.075],[-1.82,1.12],[-1.92,1.24],[-1.96,1.42],[-1.955,1.68],[-1.92,1.72]];
  const pb=[[-.80,1.20],[-.76,1.36],[-.705,1.56],[-.655,1.72],[-.60,1.775],[-.3,1.80],[.3,1.80],[.60,1.775],[.655,1.72],[.705,1.56],[.76,1.36],[.80,1.20],[.5,1.165],[-.5,1.165]],PB=face(pb,.4,2.1);
  const lu=[[-.76,1.20],[-.745,1.45],[-.70,1.70],[-.66,1.735],[.66,1.735],[.70,1.70],[.745,1.45],[.76,1.20],[.70,1.14],[.35,1.09],[-.35,1.09],[-.70,1.14]];
  if(fin){
    ajoute("_creux = "+loft(ys.filter(y=>y>.1&&y<1.75),y=>coupe(y,true,.045))+" | intersect(box(3,1.38,1.2,at=(0,.93,1.40)))");
    ajoute(`_baies = [${flancs(vP)},${PB}]`);
    piece("caisse","Peinture","_caisse | cut(_passages) | cut(_creux) | cut(_baies)",22);
    ajoute(`_verre = ${coque(-.007)} | cut(${coque(-.018)})`);
    piece("vitres_porte","Vitre",`_verre | intersect(${flancs(vP)})`);piece("pare_brise","Vitre",`_verre | intersect(${PB})`);
    pose("tour_porte","Noir_brillant",.004,`${flancs(vP.map(([y,z])=>[y+(y>.8?.03:-.022),z+(z>1.4?.022:-.022)]))} | cut(${flancs(vP.map(([y,z])=>[y+(y>.8?-.010:.008),z+(z>1.4?-.008:.008)]),.5,1.4)})`);
    piece("garnitures","Habitacle",`_creux | cut(${coque(-.062)}) | cut(_baies)`);   // l'habitacle reste sombre quelle que soit la peinture
    pose("montant_vitre","Noir_brillant",.004,flancs(r4(.855,.885,1.075,1.54)));
  }else{piece("caisse","Peinture","_caisse | cut(_passages)",30);pose("vitres_porte","Vitre_sombre",.005,flancs(vP));pose("pare_brise","Vitre_sombre",.005,PB);}
  pose("vitres_arriere","Vitre_sombre",.005,uni([flancs(v2),flancs(v3),face(lu,-3,-2.2)]));
  if(fin)pose("vantail","Noir_brillant",.008,uni([flancs(r4(-.68,-.67,1.16,1.62)),flancs(r4(-.30,-.29,1.16,1.62)),flancs(r4(-.68,-.29,1.61,1.62)),flancs(r4(-.68,-.29,1.16,1.17))]));

  /* ---------- plastique : bas des portes, boucliers ---------- */
  pose("bas_portes","Plastique",.010,flancs([[-1.02,.36],[1.02,.36],[.98,.47],[.90,.52],[.78,.545],[-1.02,.565]])+" | cut(_passages)");
  pose("bas_caisse","Plastique",.006,flancs(r4(-1.1,1.15,.1,.30))+" | cut(_passages)");
  piece("doublures","Plastique",`${coque(-.012)} | intersect(${uni(roues4((y,s)=>cyl(.43,y,s,.56,1.1)))}) | cut([${roues4((y,s)=>cyl(.401,y,s,.625,1.2)).join(",")}])`);
  pose("bouclier_av","Plastique",.012,uni([face([[-1.1,.1],[1.1,.1],[1.1,.33],[-1.1,.33]],1.98,2.8),face([[-1.1,.30],[1.1,.30],[1.1,.60],[.93,.60],[.80,.625],[.66,.60],[.58,.535],[-.58,.535],[-.66,.60],[-.80,.625],[-.93,.60],[-1.1,.60]],1.98,2.8)]));
  pose("prise_air","Noir_brillant",.016,face([[-.60,.315],[.60,.315],[.54,.455],[-.54,.455]],2.0,2.8));
  if(fin)pose("lames_bas","Plastique",.021,uni([.345,.385,.425].map(z=>face(r4(-.6,.6,z,z+.013),2,2.8))));
  pose("niches","Noir_brillant",.016,faces([[.66,.345],[.84,.40],[.83,.52],[.71,.52],[.63,.42]],2,2.8));pose("virgules","Metal",.021,faces([[.615,.425],[.665,.335],[.84,.375],[.84,.392],[.675,.36],[.64,.435]],2,2.8));
  pose("antibrouillards","Phares",.021,deux(s=>`cyl(.030,1.2,segs=${fin?16:8},axis=y) | move(${s*.765},2.3,.455)`));
  pose("bouclier_ar","Plastique",.016,uni([face(r4(-1.1,1.1,.1,.475),-2.9,-2.1)])+" | cut(_passages)");
  piece("marchepied","Plastique",`box(1.56,.12,.10,at=(0,-2.555,.43)) | bevel(all,.02)`);
  pose("catadioptres","Catadioptre",.020,faces(r4(.80,.90,.395,.425),-2.9,-2.2));

  /* ---------- calandre sans insigne : cadre et barres chromés ---------- */
  const cal=[[-.60,.965],[-.565,.80],[-.47,.665],[.47,.665],[.565,.80],[.60,.965]],dedans=[[-.59,.98],[-.545,.805],[-.455,.685],[.455,.685],[.545,.805],[.59,.98]];
  pose("cadre_calandre","Metal",.012,`${face(cal,2,2.8)} | cut(${face(dedans,1.9,2.9)})`);
  pose("calandre","Noir_brillant",.007,face(dedans.map(([x,z])=>[x,Math.min(z,.985)]),2,2.8));
  const barres=[[.735,.485],[.815,.535],[.905,.565]];
  pose("barres_calandre","Metal",.017,uni(barres.map(([z,w])=>face(r4(-w,w,z,z+.020),2,2.8))));
  if(fin)pose("lames","Plastique",.012,uni([.695,.715,.765,.785,.845,.865,.885,.935,.955].map(z=>face(r4(-.56,.56,z,z+.008),2,2.8))),face(dedans,2,2.8));
  /* phares : barre lumineuse et griffes sur l'aile */
  const ph=[[.585,.965],[.575,.85],[.60,.80],[.70,.765],[.84,.79],[1.1,.83],[1.1,1.055],[.80,1.02]],pc=[[2.8,.70],[2.8,1.03],[2.2,1.05],[1.93,1.075],[1.955,.98],[2.04,.84],[2.12,.74]];
  pose("optiques","Optique",.008,faces(ph,1.8,2.8),flancs(pc,.4));
  pose("feux_jour","Phares",.013,uni([`${faces([[.60,.945],[.60,.922],[.80,.972],[1.1,1.005],[1.1,1.035],[.80,.998]],1.99,2.8)}`,...(fin?[.80,.835,.87,.905,.94]:[.84,.90]).map(z=>`(${flancs([[2.045+(z-.8)*-.35,z+.032],[2.045+(z-.8)*-.35,z+.015],[2.20,z],[2.20,z+.017]],.4)})`),faces([[.70,.785],[.84,.805],[.84,.825],[.70,.805]],2.2,2.8)]));
  pose("projecteurs","Feu_blanc",.012,deux(s=>uni([[.68,.86,.040],[.775,.875,.035]].map(([x,z,r])=>`cyl(${r},1.2,segs=${fin?18:8},axis=y) | move(${s*x},2.4,${z})`))));

  /* ---------- arrière ---------- */
  pose("feux","Feux",.012,uni([faces([[.825,.90],[1.1,.90],[1.1,1.43],[.82,1.43],[.80,1.40],[.80,.92]],-2.9,-2.36),faces(r4(.845,1.1,.70,.765),-2.9,-2.36)]));
  pose("feux_blancs","Feu_blanc",.018,uni([faces(r4(.825,.895,1.16,1.29),-2.9,-2.42),faces(r4(.855,.925,.605,.69),-2.9,-2.42)]));if(fin)pose("feux_vifs","Catadioptre",.017,faces(r4(.915,1.1,.92,1.41),-2.9,-2.37));
  piece("feu_stop","Feux",`box(.22,.05,.045,at=(0,-2.41,1.835))`);
  pose("bandeau_ar","Plastique",.020,face(r4(-.66,.66,.665,.735),-2.9,-2.3));
  piece("poignee_ar","Plastique",`(box(.40,.05,.055) | bevel(all,.015) | move(0,-2.545,.845)),(box(.10,.055,.12) | bevel(all,.02) | move(0,-2.545,.82))`.replace(/^(.*)$/,"union([$1])"));
  if(fin){piece("essuie_ar","Plastique","tube([(-.02,-2.565,1.03),(.10,-2.56,1.10),(.52,-2.545,1.17)],r=.012)");
    /* joints des ouvrants et rail de la porte coulissante */
    pose("joints","Plastique",.0025,uni([flancs(r4(.255,.262,.30,1.78)),flancs(r4(.20,.207,.30,1.78)),flancs(r4(-.970,-.963,.57,1.84)),flancs(r4(-.970,.207,1.835,1.842)),flancs([[1.385,1.12],[1.392,1.12],[1.355,.86],[1.13,.56],[1.10,.30],[1.093,.30],[1.123,.565],[1.348,.86]]),faces(r4(.780,.787,.50,1.70),-2.9,-2.40)]));
    pose("rail","Plastique",.008,flancs(r4(-2.10,-.98,.965,.985)));
    piece("essuie_av","Plastique","union([tube([(-.60,1.735,1.215),(-.08,1.80,1.205)],r=.011),tube([(.05,1.80,1.205),(.62,1.72,1.215)],r=.011)])");
    piece("antenne","Plastique","tube([(0,.52,1.90),(0,.30,2.10)],r=.007,segs=5)");}
  piece("plaques","Plaque","union([box(.52,.02,.11,at=(0,2.563,.575)),box(.52,.02,.11,at=(0,-2.585,.575))])");piece("bandes","Bleu","union([box(.04,.024,.11,at=(.24,2.563,.575)),box(.04,.024,.11,at=(-.24,-2.585,.575))])");
  piece("support_plaque","Plastique","union([box(.55,.05,.135,at=(0,2.535,.575)),box(.55,.05,.135,at=(0,-2.555,.575))])");
  piece("poignees","Plastique",deux(s=>uni([.39,.08].map(y=>`(box(.045,.19,.04) | bevel(all,.01) | move(${s*.968},${y},.90))`))));
  piece("retros","Noir_brillant",deux(s=>`(box(.19,.13,.20) | bevel(all,${fin?".045,segs=2":".035"}) | move(${s*1.09},1.20,1.19))`)+` | add(${deux(s=>`box(.14,.07,.05,at=(${s*.96},1.23,1.13))`)})`);
  if(fin)piece("glaces_retro","Metal",deux(s=>`box(.14,.006,.145,at=(${s*1.09},1.132,1.19))`));

  /* ---------- roues ---------- */
  const k=fin?26:12,pp=fin?[[.215,-.095],[.30,-.112],[.33,-.10],[ROUE,-.075],[ROUE,.075],[.33,.10],[.30,.112],[.215,.095]]:[[.215,-.10],[.32,-.108],[ROUE,-.075],[ROUE,.075],[.32,.108],[.215,.10]];
  ajoute(`_pneu = revolve(${pts(pp)},segs=${k}) | cut(cyl(.215,.5,segs=${k})) | rot(0,90,0)`);
  ajoute(`_enjo = union([${[0,1,2,3,4,5,6].map(i=>`(extrude2d([(.03,-.020),(.12,-.026),(.206,-.052),(.206,.052),(.12,.026),(.03,.020)],.055,.090) | rot(0,0,${n4(i*360/7)}))`).join(",")},cyl(.058,.045,segs=${fin?14:8},at=(0,0,.076))${fin?`,(cyl(.217,.05,segs=${k},at=(0,0,.070)) | cut(cyl(.200,.2,segs=${k})))`:""}]) | rot(0,90,0)`);
  ajoute(`_voile = cyl(.217,.05,segs=${k},axis=x) | move(.015,0,0)`);
  const roue=p=>uni(roues4((y,s)=>`(${p} | rot(0,0,${s>0?0:180}) | move(${s*.835},${y},${ROUE}))`));
  piece("pneus","Pneu",roue("_pneu"));piece("voiles","Plastique",roue("_voile"));piece("jantes","Jante",roue("_enjo"));

  if(fin){
    piece("planche","Planche",`extrude2d(${pts(sens([[1.60,1.10],[1.56,1.18],[1.20,1.20],[1.08,1.14],[1.08,.86],[1.55,.82]]))},-.82,.82,plane="yz")`);
    piece("volant","Habitacle","union([torus(.185,.017,segs=18,rings=6),box(.35,.05,.02),cyl(.065,.04,segs=8)]) | rot(42,0,0) | move(-.42,.98,1.20)");
    piece("cloison","Habitacle",`${coque(-.05)} | intersect(box(3,.03,1.1,at=(0,.322,1.35)))`);
    const siege=x=>`(box(.48,.46,.14) | bevel(all,.04) | move(${x},.72,.90)),(box(.47,.13,.56) | bevel(all,.045) | rot(10,0,0) | move(${x},.48,1.18)),(box(.25,.09,.17) | bevel(all,.03) | move(${x},.43,1.52))`;
    piece("sieges","Sellerie",`union([${siege(-.42)},${siege(.42)}])`);
    piece("retro_int","Habitacle","box(.20,.02,.06,at=(0,.92,1.63))");
  }
  return L.join("\n")+"\n";
}
if(process.argv[1]===import.meta.filename)for(const niveau of process.argv[2]?[process.argv[2]]:["eco","standard"]){
  const d=mkdtempSync(join(tmpdir(),"sculta-")),s=join(d,"camionnette.sculta"),g=join(d,"brut.glb"),SCULTA=process.env.SCULTA?["node",[process.env.SCULTA]]:["npx",["-y","sculta-3d@0.6.0"]];
  writeFileSync(s,script(niveau));
  const r=execFileSync(SCULTA[0],[...SCULTA[1],"eval","--no-strict","--profile","visual","--scene","--out",g,s],{encoding:"utf8",maxBuffer:1e8});if(process.env.BAVARD)console.log(r);
  const{glb,bilan}=alleger(readFileSync(g),{taille:5.9,centre:1,nom:"Camionnette"});writeFileSync(join(ICI,"..","camionnette-"+niveau+".glb"),glb);console.log(niveau,bilan);
}
