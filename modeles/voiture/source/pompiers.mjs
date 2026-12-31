/* ambulance des pompiers (VSAV), d'après photos : fourgon 5,55 × 2,07 × 2,49 m, sans marque ni logo. node pompiers.mjs [eco|standard]
   même repère et mêmes outils que voiture.mjs */
import {execFileSync} from "node:child_process";
import {mkdtempSync,readFileSync,writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {alleger} from "./alleger.mjs";
import {n4,pts,courbe,loft,miroir,sens} from "./voiture.mjs";

const ICI=import.meta.dirname,AV=1.93,AR=-1.752,ROUE=.345,LETTRES=JSON.parse(readFileSync(join(ICI,"lettres.json")));
/* ---------- formes de la caisse ---------- */
const largeur=courbe([[-2.774,.955],[-2.75,.99],[-2.66,1.018],[-2.4,1.03],[1.3,1.03],[1.93,1.012],[2.3,.965],[2.5,.905],[2.64,.81],[2.72,.70],[2.774,.52]]);
const bas=courbe([[-2.774,.40],[-2.6,.33],[-2.2,.29],[1.8,.27],[2.4,.24],[2.774,.27]]);
const profil=courbe([[-2.774,2.10],[-2.755,2.28],[-2.70,2.375],[-2.6,2.42],[-2.2,2.455],[-.6,2.47],[.1,2.44],[.45,2.375],[.75,2.28],[1.0,2.165],[1.16,2.06],[1.5,1.75],[1.80,1.47],[1.93,1.365],[2.05,1.30],[2.25,1.225],[2.45,1.135],[2.6,1.045],[2.68,.96],[2.735,.86],[2.774,.70]]);
const penche=courbe([[.3,.955],[.42,.99],[.62,1],[1.2,1],[1.45,.992],[1.7,.972],[1.95,.944],[2.15,.914],[2.35,.872],[2.5,.83]]);       // flancs inclinés vers le haut
const rond=courbe([[-2.774,.10],[.6,.10],[1.2,.055],[1.9,.045],[2.774,.05]]);                                                           // rayon de l'arête du toit, puis du capot
const recul=courbe([[-2.774,0],[.2,0],[.8,.13],[1.8,.17],[2.774,.12]]);                                                               // pare-brise et capot bombés vus de dessus
const toit=(x,y)=>profil(y+recul(y)*x*x)-.035*x*x;
function coupe(y,fin,e=0){
  const W=largeur(y)-e,b=bas(y),r=rond(y),h0=toit(W*.93,y)-e,f=z=>W*penche(z);
  const Z=fin?[.36,.44,.58,.78,1.0,1.2,1.38,1.56,1.74,1.92,2.08,2.2]:[.44,.8,1.2,1.6,2.0],ht=h0-r*.9,n=Z.length;
  const d=[[f(b)*.9,b],...Z.map((z,i)=>{const v=Math.max(b+.02+.008*i,Math.min(z,ht-(n-i)*.012));return[f(v),v];})];
  const xe=f(ht),der=d.at(-1)[1];
  const coin=fin?[[0,0],[.06,.42],[.3,.78],[.75,.97]]:[[0,0],[.35,.8]];
  for(const[a,c]of coin){const x=xe-a*r;d.push([x,Math.max(der+.006+.004*c,ht+(toit(x,y)-e-ht)*c)]);}
  for(const q of fin?[.82,.62,.4,.2]:[.6]){const x=xe*q;d.push([x,Math.max(der+.012,toit(x,y)-e)]);}
  return[...d,[0,Math.max(der+.013,toit(0,y)-e)],...d.map(([x,z])=>[-x,z]).reverse()];
}
/* ---------- textes : triangles centrés en (0,0), lettres de hauteur h, resserrées de k ---------- */
export function texte(t,h,k=1,police="serif"){
  const L=LETTRES[police],tris=[];let x=0;for(const c of t){const[a,T]=L[c];for(let i=0;i<T.length;i+=6)tris.push([0,2,4].map(j=>[(x+T[i+j])*h*k,(T[i+j+1]-.5)*h]));x+=a;}
  return tris.map(q=>q.map(([a,b])=>[a-x*h*k/2,b]));
}
const rect=(u0,u1,v0,v1)=>[[[u0,v0],[u1,v0],[u1,v1]],[[u0,v0],[u1,v1],[u0,v1]]];
export function decors(niveau){
  const fin=niveau==="standard",l=[],BLANC=[.86,.86,.85],ROUGE=[.60,.008,.012],NOIR=[.02,.02,.022];
  /* sur les deux flancs : u va dans le sens de lecture, v vers le haut */
  const flanc=(matiere,couleur,y,z,tris)=>{for(const c of[1,-1])l.push({matiere,couleur,axe:"x",cote:c,tris:tris.map(t=>t.map(([u,v])=>[-(y+c*u),z+v]))});};
  const bout=(matiere,couleur,c,x,z,tris,envers,ecart)=>l.push({matiere,couleur,ecart,axe:"z",cote:c,tris:tris.map(t=>t.map(([u,v])=>[x+(envers?-1:1)*c*u,z+v]))});
  flanc("Blanc",BLANC,-.80,2.12,texte("SAPEURS-POMPIERS",.17,.86));
  bout("Rouge",ROUGE,-1,0,2.215,texte("URGENCE",.12,1.1),true,.022);                      // à l'envers, pour être lu dans un rétroviseur
  if(fin){
    flanc("Blanc",BLANC,-.80,1.13,texte("VÉHICULE DE SECOURS ET D'ASSISTANCE AUX VICTIMES",.085,.66));
    /* 112 et 18 dans leur cadre */
    const c=.012;flanc("Blanc",BLANC,.17,1.56,[...rect(-.10,.10,.20,.20+c),...rect(-.10,.10,-.20-c,-.20),...rect(-.10,-.10+c,-.20,.20),...rect(.10-c,.10,-.20,.20),
      ...texte("112",.10,.85,"sans").map(t=>t.map(([a,b])=>[a,b+.125])),...texte("18",.12,.9,"sans").map(t=>t.map(([a,b])=>[a,b-.115])),
      ...rect(-.055,.055,.012,.034),...rect(-.055,-.025,-.022,.012),...rect(.025,.055,-.022,.012)]);
    bout("Blanc",BLANC,1,.50,.985,[...texte("SAPEURS",.05,.8).map(t=>t.map(([a,b])=>[a,b+.035])),...texte("POMPIERS",.05,.8).map(t=>t.map(([a,b])=>[a,b-.035]))]);
    bout("Encre",NOIR,1,-.42,.835,texte("VSAV 44",.075,.85,"sans"));bout("Encre",NOIR,-1,0,.60,texte("VSAV 44",.075,.85,"sans"));
  }
  return l;
}

export function script(niveau){
  const fin=niveau==="standard",L=[],ajoute=(...l)=>L.push(...l),SEG=fin?28:14;
  const face=(p,y0,y1)=>`extrude2d(${pts(sens(p))},${y0},${y1},plane="xz")`,cote=(p,x0,x1)=>`extrude2d(${pts(sens(p))},${x0},${x1},plane="yz")`;
  const uni=l=>l.length>1?"union(["+l.join(",")+"])":l[0],deux=f=>uni([f(1),f(-1)]),flancs=(p,x0=.3,x1=1.3)=>deux(s=>s>0?cote(p,x0,x1):cote(p,-x1,-x0)),faces=(p,y0,y1)=>deux(s=>face(s>0?p:miroir(p),y0,y1));
  const r4=(a,b,c,d)=>[[a,c],[b,c],[b,d],[a,d]],arrondi=(a,b,c,d,r=.06)=>[[a+r,c],[b-r,c],[b-r*.3,c+r*.3],[b,c+r],[b,d-r],[b-r*.3,d-r*.3],[b-r,d],[a+r,d],[a+r*.3,d-r*.3],[a,d-r],[a,c+r],[a+r*.3,c+r*.3]];
  const MAT={Rouge:[[.60,.008,.012],0,.3],Blanc:[[.86,.86,.85],0,.35],Jaune:[[.92,.80,.01],0,.4],Noir_brillant:[[.012,.013,.015],0,.12],Plastique:[[.035,.037,.04],0,.7],Pneu:[[.022,.022,.023],0,.9],Jante:[[.42,.43,.45],.6,.35],
    Metal:[[.42,.43,.45],.85,.35],Vitre:[[.02,.03,.04],0,.05],Vitre_sombre:[[.012,.016,.02],0,.05],Depoli:[[.62,.68,.67],0,.45],Phares:[[.93,.95,1],0,.2],Optique:[[.50,.53,.56],.55,.18],Grille:[[.10,.105,.11],.2,.45],Feux:[[.75,.02,.015],0,.25],Feu_blanc:[[.75,.75,.74],0,.2],Clignotant:[[.85,.30,.02],0,.25],
    Plaque:[[.85,.85,.84],0,.5],Bleu:[[.02,.12,.62],.2,.35],Gyro_g:[[.02,.16,.95],0,.15],Gyro_d:[[.02,.16,.95],0,.15],Ambre:[[.85,.33,.02],0,.25],Habitacle:[[.04,.042,.046],0,.85],Sellerie:[[.085,.088,.095],0,.9],Planche:[[.12,.12,.125],0,.85]};
  const piece=(nom,m,e,a=fin?38:42)=>{const[c,metal,rug]=MAT[m];ajoute(`${nom} = ${e} | smooth(${a}) | mat("${m}", color=(${c.join(",")}), metallic=${metal}, roughness=${rug})`);};
  const coque=(e,b="_caisse")=>`(${b} | move(0,0,-1.3) | scale(${n4(1+e/1.0)},${n4(1+e/2.75)},${n4(1+e/1.1)}) | move(0,0,1.3))`;
  const pose=(nom,m,e,...outils)=>piece(nom,m,coque(e)+outils.map(o=>` | intersect(${o})`).join(""));

  const ys=fin?[-2.774,-2.76,-2.73,-2.68,-2.58,-2.4,-1.75,-1,-.3,.1,.3,.5,.7,.88,1.02,1.12,1.22,1.36,1.5,1.62,1.72,1.8,1.87,1.93,1.99,2.05,2.13,2.23,2.34,2.45,2.54,2.62,2.68,2.72,2.75,2.774]:[-2.774,-2.72,-2.5,-1,.2,.6,1.0,1.2,1.5,1.8,1.95,2.1,2.35,2.55,2.68,2.774];
  ajoute("_caisse = "+loft(ys,y=>coupe(y,fin)));const sousBouclier="box(1.32,.4,.30,at=(0,2.80,.615))";   // la tôle rouge ne dépasse pas du bouclier blanc
  const cyl=(r,y,s,x0,x1,k=SEG)=>`cyl(${r},${n4(x1-x0)},segs=${k},axis=x) | move(${n4(s*(x0+x1)/2)},${y},${ROUE})`,roues4=f=>[AV,AR].flatMap(y=>[1,-1].map(s=>f(y,s)));
  ajoute("_passages = ["+roues4((y,s)=>cyl(.415,y,s,.66,1.3)).join(",")+"]");

  /* ---------- vitrages ---------- */
  const vPorte=[[1.61,1.36],[1.60,1.47],[1.40,1.68],[1.17,1.90],[1.02,2.01],[.93,2.03],[.90,1.98],[.90,1.40],[.94,1.345]],vCell=arrondi(-1.62,-.72,1.40,1.96);
  const pb=[[-.84,1.36],[-.80,1.60],[-.735,1.88],[-.69,2.04],[-.4,2.085],[.4,2.085],[.69,2.04],[.735,1.88],[.80,1.60],[.84,1.36],[.5,1.325],[-.5,1.325]];
  const vG=arrondi(-.86,-.09,1.30,2.02,.09),vD=[[.22,1.24],[.78,1.24],[.85,1.30],[.86,1.95],[.79,2.02],[.15,2.02],[.09,1.96],[.09,1.45]];
  const grand=(p,e)=>{const cx=(Math.min(...p.map(q=>q[0]))+Math.max(...p.map(q=>q[0])))/2,cz=(Math.min(...p.map(q=>q[1]))+Math.max(...p.map(q=>q[1])))/2;return p.map(([a,b])=>[a+Math.sign(a-cx)*e,b+Math.sign(b-cz)*e]);};
  const PB=face(pb,.7,2.3);
  if(fin){
    /* la cabine est creuse, derrière un pare-brise et des vitres de porte transparents */
    ajoute("_creux = "+loft(ys.filter(y=>y>.4&&y<2.0),y=>coupe(y,true,.05))+` | intersect(box(3,1.18,1.5,at=(0,1.33,1.60)))`);
    ajoute(`_baies = [${flancs(vPorte,.6)},${PB}]`);
    piece("caisse","Rouge",`_caisse | cut(_passages) | cut(${sousBouclier}) | cut(_creux) | cut(_baies)`,24);
    ajoute(`_verre = ${coque(-.008)} | cut(${coque(-.02)})`);
    piece("vitres_porte","Vitre",`_verre | intersect(${flancs(vPorte,.6)})`);
    piece("pare_brise","Vitre",`_verre | intersect(${PB})`);
  }else{
    piece("caisse","Rouge",`_caisse | cut(_passages) | cut(${sousBouclier})`,30);
    pose("vitres_porte","Vitre_sombre",.006,flancs(vPorte,.6));pose("pare_brise","Vitre_sombre",.006,PB);
  }
  if(fin)pose("tours","Noir_brillant",.007,uni([flancs(grand(vCell,.045),.6),face(grand(vG,.035),-3,-2.4),face(grand(vD,.035),-3,-2.4)]));
  pose("vitres_cellule","Vitre_sombre",.011,uni([flancs(vCell,.6),face(vG,-3,-2.4),face(vD,-3,-2.4)]));
  pose("depolis","Depoli",.014,uni([flancs(arrondi(-1.585,-.755,1.44,1.70,.04),.6),face(arrondi(-.82,-.13,1.36,1.70,.05),-3,-2.4),face([[.26,1.28],[.76,1.28],[.82,1.33],[.82,1.70],[.13,1.70],[.13,1.47]],-3,-2.4)]));

  /* ---------- blanc : casquette du toit, boucliers ---------- */
  const casque=[[-3,2.33],[.62,2.33],[.80,2.27],[.86,2.10],[1.14,2.05],[1.4,2.05],[1.4,2.7],[-3,2.7]];
  pose("toit","Blanc",.004,cote(casque,-1.3,1.3),`box(3,8,3,at=(0,1.29,2))`);
  pose("bouclier_av","Blanc",.018,face([[-1.1,.1],[1.1,.1],[1.1,.70],[.90,.72],[.66,.80],[.515,.765],[-.515,.765],[-.66,.80],[-.90,.72],[-1.1,.70]],1.9,2.9),"box(3,2,2,at=(0,3.33,.5)) | cut(_passages)");
  pose("coins_ar","Blanc",.016,faces([[.80,.1],[1.2,.1],[1.2,.745],[.95,.745],[.88,.60]],-3,-2.32));
  /* ---------- noir : bandeaux des flancs, bas des portes arrière, marchepied ---------- */
  pose("bandeaux","Plastique",.018,`${flancs(r4(-2.33,1.36,.60,.75),.6)} | cut([${roues4((y,s)=>cyl(.47,y,s,.5,1.4)).join(",")}])`);
  pose("bas_portes_ar","Plastique",.012,face(r4(-.86,.86,.52,.70),-3,-2.5));
  piece("marchepied","Plastique","box(1.62,.16,.12,at=(0,-2.76,.43)) | bevel(all,.02)");
  piece("doublures","Plastique",`${coque(-.012)} | intersect(${uni(roues4((y,s)=>cyl(.44,y,s,.60,1.2)))}) | cut([${roues4((y,s)=>cyl(.411,y,s,.665,1.4)).join(",")}])`);

  /* ---------- jaune : filets, bandes de l'arrière et du capot ---------- */
  const t=.055;
  pose("filets","Jaune",.0045,uni([flancs(r4(-2.60,2.36,1.0-t/2,1.0+t/2),.6),flancs(r4(-2.60,.80,2.27-t/2,2.27+t/2),.86),flancs(r4(.745,.80,1.0,2.29),.86),flancs(r4(-2.60,-2.545,1.0,2.29),.6)])+` | cut(box(3,.9,.4,at=(0,2.62,1.0))) | cut(${coque(-.02)})`);
  const pas=.27,bande=.135,chev=[];
  for(let i=-3;i<12;i++){const z=.42+i*pas*1.0;for(const s of[1,-1]){const p=[[0,z+.96],[0,z+.96+bande*1.25],[.96,z+bande*1.25],[.96,z]];chev.push(face(s>0?p:miroir(p),-3,-2.55));}}
  pose("chevrons","Jaune",.0045,uni(chev),`${face(r4(-.90,.90,.71,2.30),-3,-2.55)} | cut([${fin?face(r4(.27,.73,.905,1.065),-3.1,-2.4)+",":""}${face(grand(vG,.035),-3.1,-2.4)},${face(grand(vD,.035),-3.1,-2.4)}])`);
  const cap=[];for(const s of[1,-1])for(let i=0;i<4;i++){const x=.07+i*.165,p=[[x,1.0],[x+.085,1.0],[x+.055,1.15],[x-.03,1.15]];cap.push(face(s>0?p:miroir(p),2.2,2.9));}
  pose("bandes_capot","Jaune",.0045,uni(cap),face([[-.62,1.10],[-.50,1.035],[.50,1.035],[.62,1.10],[.62,1.13],[-.62,1.13]],2.2,2.9));

  /* ---------- face avant ---------- */
  const cal=[[-.57,1.025],[-.53,.80],[-.50,.74],[.50,.74],[.53,.80],[.57,1.025]];
  pose("calandre","Noir_brillant",.008,face(cal,2.3,2.9));
  const bars=[];for(let j=0;j<4;j++){const z=.785+j*.066,w=.49+j*.022;bars.push(face(r4(-w,w,z,z+.028),2.3,2.9));}
  pose("barres_calandre","Grille",.016,uni(bars));
  if(fin){const v=[];for(let j=0;j<4;j++)for(let i=-3;i<=3;i++)v.push(face(r4(i*.13+(j%2?.03:-.03)-.022,i*.13+(j%2?.03:-.03)+.022,.745+j*.066,.79+j*.066),2.3,2.9));pose("croisillons","Grille",.013,uni(v),face(cal,2.3,2.9));}
  pose("prise_air","Noir_brillant",.022,face([[-.44,.36],[.44,.36],[.50,.46],[-.50,.46]],2.3,2.9));
  if(fin)pose("lames_bas","Blanc",.026,uni([-3,-2,-1,0,1,2,3].map(i=>face(r4(i*.125-.012,i*.125+.012,.36,.46),2.3,2.9))));
  /* grands phares qui remontent sur l'aile */
  const ph=[[.575,.80],[.66,.795],[.90,.80],[1.0,.90],[1.0,1.30],[.86,1.23],[.68,1.08],[.60,.98]],phc=[[2.9,.70],[2.9,1.12],[2.45,1.15],[2.13,1.25],[2.10,1.21],[2.28,.98],[2.40,.80]];
  pose("optiques","Optique",.009,faces(ph,1.9,2.9),flancs(phc,.4));
  if(fin)pose("tour_optiques","Noir_brillant",.006,faces(grand(ph,.010),1.9,2.9),flancs(grand(phc,.010),.4));
  pose("phares","Phares",.013,deux(s=>uni([[.70,.895,.068],[.835,.965,.055]].map(([x,z,r])=>`cyl(${r},1.2,segs=${fin?20:10},axis=y) | move(${s*x},2.5,${z})`))));
  pose("clignotants_av","Clignotant",.013,faces([[.78,1.075],[.84,1.06],[.90,1.13],[.88,1.17]],1.9,2.9));
  if(fin)pose("antibrouillards","Metal",.022,deux(s=>`cyl(.055,1.4,segs=18,axis=y) | move(${s*.70},2.5,.49)`));
  /* ---------- face arrière : feux en colonne, poignées, plaque ---------- */
  const fx=(a,b)=>uni([faces(r4(.905,1.2,a,b),-3,-2.58)]);
  pose("feux_noirs","Noir_brillant",.010,fx(.70,1.27));pose("feux","Feux",.015,uni([fx(1.13,1.255),fx(.715,.80)]));pose("feux_blancs","Feu_blanc",.015,uni([fx(.815,.90),fx(1.03,1.115)]));pose("clignotants_ar","Clignotant",.015,fx(.915,1.015));
  piece("plaques","Plaque","union([box(.52,.02,.11,at=(-.42,-2.793,.835)),box(.52,.02,.11,at=(0,2.803,.60))])");
  piece("bandes","Bleu","union([box(.04,.024,.11,at=(-.66,-2.793,.835)),box(.04,.024,.11,at=(.24,2.803,.60))])");
  piece("support_plaque","Plastique","union([box(.62,.04,.07,at=(-.42,-2.785,.945)),box(.56,.06,.14,at=(-.42,-2.755,.835)),box(.56,.08,.14,at=(0,2.758,.60)),box(.22,.05,.05,at=(.17,-2.785,1.115))])");
  if(fin){
    /* joints des ouvrants, rail de la porte coulissante, charnières */
    pose("joints","Plastique",.003,uni([flancs(r4(.845,.853,.33,2.30),.6),flancs(r4(-.56,-.552,.33,2.38),.6),flancs(r4(1.70,1.708,.80,1.33),.6),flancs(r4(-2.02,-2.012,1.28,2.38),.6),face(r4(-.005,.005,.50,2.36),-3,-2.5),faces(r4(.895,.903,.70,2.36),-3,-2.5)])+` | cut([${flancs(grand(vCell,.045),.5,1.4)}])`);
    pose("rail","Plastique",.012,flancs(r4(-2.05,-.58,1.265,1.30),.6));
    piece("charnieres","Rouge",deux(s=>uni([1.62,1.33,2.12].map(z=>`(box(.05,.08,.07) | bevel(all,.01) | move(${s*.985},-2.735,${z}))`))));
    pose("trappe","Rouge",.004,cote(arrondi(.92,1.08,.98,1.0,.004),-1.3,-.6));
  }
  piece("poignees","Plastique",deux(s=>uni([.97,.62].map(y=>`(box(.05,.19,.04) | bevel(all,.01) | move(${s*1.035},${y},1.075))`))));
  /* quatre aérateurs noirs par flanc */
  const ouies=[[.60,1.83],[.60,.86],[-.24,1.83],[-.24,.86]].map(([y,z])=>[y,z]);
  pose("ouies","Plastique",.022,flancs2(ouies.map(([y,z])=>r4(y-.095,y+.095,z-.065,z+.065))));
  if(fin)pose("lamelles","Noir_brillant",.030,flancs2(ouies.flatMap(([y,z])=>[-.045,-.015,.015,.045].map(d=>r4(y-.085,y+.085,z+d-.006,z+d+.006)))));
  function flancs2(l){return uni(l.map(p=>flancs(p,.6)));}

  /* ---------- rétroviseurs ---------- */
  piece("retros","Plastique",deux(s=>`(box(.17,.13,.36) | bevel(all,${fin?".04,segs=2":".03"}) | move(${s*1.20},1.52,1.50))`)+` | add(${deux(s=>`(box(.20,.07,.10) | move(${s*1.05},1.56,1.40))`)})`);
  if(fin){piece("glaces_retro","Metal",deux(s=>`box(.13,.006,.28,at=(${s*1.20},1.452,1.51))`));piece("rappels","Clignotant",deux(s=>`(box(.035,.07,.075) | bevel(all,.012) | move(${s*1.275},1.545,1.375))`));}

  /* ---------- toit : deux feux bleus et la sirène à l'avant, rampe à l'arrière ---------- */
  const feu=(s,m)=>{piece("gyro_"+(s<0?"g":"d"),m,`union([(cyl(.065,.15,segs=${fin?20:10}) | bevel(top,.02) | move(${s*.60},.30,2.53)),(box(.24,.25,.11) | bevel(all,.03) | move(${s*.68},-2.48,2.565))])`);};feu(-1,"Gyro_g");feu(1,"Gyro_d");
  piece("socles","Blanc",`union([${[-.60,.60].map(x=>`cyl(.085,.06,segs=${fin?20:10},at=(${x},.30,2.44))`).join(",")},(box(.36,.34,.17) | bevel(all,.03) | move(0,.42,2.50)),(box(.13,.13,.12) | bevel(all,.02) | move(0,-.35,2.52)),(box(.55,.60,.06) | bevel(all,.02) | move(0,-1.15,2.49))])`);
  piece("pavillon_sirene","Plastique",`cyl(.06,.02,segs=${fin?18:10},axis=y,at=(0,.595,2.505))`);
  piece("rampe","Ambre","box(1.10,.21,.075,at=(0,-2.48,2.565))");
  piece("rampe_socle","Plastique",`union([box(1.56,.18,.035,at=(0,-2.48,2.505)),box(.08,.14,.12,at=(-.55,-2.48,2.45)),box(.08,.14,.12,at=(.55,-2.48,2.45))${fin?","+[-.33,-.11,.11,.33].map(x=>`box(.02,.225,.085,at=(${x},-2.48,2.565))`).join(","):""}])`);

  /* ---------- roues ---------- */
  const k=fin?28:12,pp=fin?[[.215,-.10],[.30,-.115],[.335,-.10],[ROUE,-.08],[ROUE,.08],[.335,.10],[.30,.115],[.215,.10]]:[[.215,-.10],[.325,-.108],[ROUE,-.08],[ROUE,.08],[.325,.108],[.215,.10]];
  ajoute(`_pneu = revolve(${pts(pp)},segs=${k}) | cut(cyl(.215,.5,segs=${k})) | rot(0,90,0)`);
  /* enjoliveur : disque bombé à six branches */
  ajoute(`_enjo = union([${[0,1,2,3,4,5].map(i=>`(extrude2d([(.03,-.028),(.13,-.040),(.212,-.072),(.212,.072),(.13,.040),(.03,.028)],.060,.094) | rot(0,0,${i*60}))`).join(",")},cyl(.06,.05,segs=${fin?14:8},at=(0,0,.078))${fin?`,(cyl(.217,.05,segs=${k},at=(0,0,.075)) | cut(cyl(.196,.2,segs=${k})))`:""}]) | rot(0,90,0)`);
  ajoute(`_voile = cyl(.217,.05,segs=${k},axis=x) | move(.02,0,0)`);
  const roue=p=>uni(roues4((y,s)=>`(${p} | rot(0,0,${s>0?0:180}) | move(${s*.885},${y},${ROUE}))`));
  piece("pneus","Pneu",roue("_pneu"));piece("voiles","Plastique",roue("_voile"));piece("jantes","Jante",roue("_enjo"));

  if(fin){
    pose("essuie","Plastique",.012,face([[-.62,1.335],[-.10,1.40],[-.10,1.415],[-.62,1.352]],1.6,2.3)+` | add(${face([[.02,1.335],[.60,1.40],[.60,1.415],[.02,1.352]],1.6,2.3)})`);
    piece("planche","Planche",`extrude2d(${pts(sens([[1.90,1.20],[1.86,1.33],[1.45,1.36],[1.34,1.30],[1.34,1.0],[1.85,.90]]))},-.88,.88,plane="yz")`);
    piece("cloison","Habitacle",`${coque(-.05)} | intersect(box(3,.03,1.5,at=(0,.78,1.60)))`);
    piece("volant","Habitacle","union([torus(.20,.018,segs=18,rings=6),box(.38,.05,.02),cyl(.07,.04,segs=8)]) | rot(38,0,0) | move(-.45,1.24,1.36)");
    const siege=x=>`(box(.50,.48,.16) | bevel(all,.04) | move(${x},1.10,1.02)),(box(.48,.13,.62) | bevel(all,.045) | rot(8,0,0) | move(${x},.90,1.36)),(box(.26,.09,.19) | bevel(all,.03) | move(${x},.87,1.76))`;
    piece("sieges","Sellerie",`union([${siege(-.45)},${siege(.45)}])`);
  }
  return L.join("\n")+"\n";
}
if(process.argv[1]===import.meta.filename)for(const niveau of process.argv[2]?[process.argv[2]]:["eco","standard"]){
  const d=mkdtempSync(join(tmpdir(),"sculta-")),s=join(d,"pompiers.sculta"),g=join(d,"brut.glb"),SCULTA=process.env.SCULTA?["node",[process.env.SCULTA]]:["npx",["-y","sculta-3d@0.6.0"]];
  writeFileSync(s,script(niveau));
  const r=execFileSync(SCULTA[0],[...SCULTA[1],"eval","--no-strict","--profile","visual","--scene","--out",g,s],{encoding:"utf8",maxBuffer:1e8});if(process.env.BAVARD)console.log(r);
  const{glb,bilan}=alleger(readFileSync(g),{taille:6.6,centre:1.25,nom:"Pompiers",decors:decors(niveau)});writeFileSync(join(ICI,"..","pompiers-"+niveau+".glb"),glb);console.log(niveau,bilan);
}
