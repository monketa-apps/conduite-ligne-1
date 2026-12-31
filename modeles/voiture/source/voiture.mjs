/* SUV compact, d'après photos (4,51 × 1,83 × 1,62 m), sans marque ni logo. node voiture.mjs [eco|standard]
   écrit le script Sculta-Pipe, le fait calculer par « npx -y sculta-3d », puis retire les faces que l'on ne peut pas voir (alleger.mjs).
   Repère Sculta : x à droite, y vers l'avant, z en haut, en mètres, sol à 0. Dans le .glb (et le jeu) : l'avant est vers -z. */
import {execFileSync} from "node:child_process";
import {mkdtempSync,readFileSync,writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {alleger} from "./alleger.mjs";

const ICI=import.meta.dirname,AV=1.325,AR=-1.342,ROUE=.355;                       // essieux et rayon des roues
export const n4=v=>+v.toFixed(4),pts=l=>"["+l.map(p=>"("+p.map(n4).join(",")+")").join(",")+"]";
/* courbe douce qui passe par des points [t, valeur], sans dépassement (Hermite monotone) */
export function courbe(P){
  const n=P.length,d=[],m=[];for(let i=0;i<n-1;i++)d.push((P[i+1][1]-P[i][1])/(P[i+1][0]-P[i][0]));
  for(let i=0;i<n;i++)m.push(i===0?d[0]:i===n-1?d[n-2]:d[i-1]*d[i]<=0?0:2*d[i-1]*d[i]/(d[i-1]+d[i]));
  return t=>{if(t<=P[0][0])return P[0][1];if(t>=P[n-1][0])return P[n-1][1];let i=0;while(t>P[i+1][0])i++;
    const h=P[i+1][0]-P[i][0],u=(t-P[i][0])/h,a=u*u,b=a*u;return(2*b-3*a+1)*P[i][1]+(b-2*a+u)*h*m[i]+(3*a-2*b)*P[i+1][1]+(b-a)*h*m[i+1];};
}
/* ---------- formes de la caisse ---------- */
const largeur=courbe([[-2.255,.68],[-2.24,.76],[-2.18,.83],[-2.05,.872],[-1.75,.903],[-1.34,.915],[-.95,.897],[-.6,.882],[.5,.880],[.9,.897],[1.325,.915],[1.7,.905],[1.93,.878],[2.08,.825],[2.18,.74],[2.23,.65],[2.255,.54]]);
const bas=courbe([[-2.255,.40],[-2.2,.33],[-2.0,.27],[-1.5,.215],[1.5,.2],[2.0,.215],[2.2,.25],[2.255,.33]]);
const haut=courbe([[-2.255,.90],[-2.24,1.0],[-2.18,1.075],[-2.0,1.108],[-1.5,1.10],[-.8,1.078],[0,1.066],[.9,1.062],[1.3,1.062],[1.65,1.050],[1.95,1.020],[2.1,.988],[2.19,.945],[2.235,.89],[2.255,.82]]);
const bombe=courbe([[-2.255,.02],[0,.02],[.9,.035],[1.6,.055],[2.0,.05],[2.255,.02]]);      // le milieu du capot, plus haut que ses bords
const nervure=courbe([[.95,0],[1.15,.020],[1.9,.018],[2.14,0]]);                            // les deux lignes du capot
const creux=courbe([[-1.05,0],[-.7,.034],[.45,.034],[.95,0]]);                               // portes creusées au-dessus du bas de caisse
const monte=courbe([[-1,.09],[.9,0]]);                                                      // ce creux remonte vers l'arrière
function coupe(y,fin){
  const W=largeur(y),b=bas(y),h=haut(y),H=h-b,B=bombe(y),c=creux(y);
  const e=monte(y),v=1-Math.min(1,Math.max(0,Math.abs(y)-1.9)/.3);                           // v : la nervure du flanc s'efface aux deux bouts
  /* demi-coupe de bas en haut ; le 1 marque les points gardés en éco */
  const demi=[[.70*W,b,1],[.90*W,b+.03*H],[.975*W,b+.13*H,1],[W,b+.20*H],[W-c*.15,b+(.27+e)*H,1],[W-c,b+(.32+e)*H,1],[W-c*.9,b+.50*H],[W-c*.45-.004*v,b+.62*H],[W+.003*v,b+.735*H,1],[W-.012-.006*v,b+.765*H],[.982*W,b+.86*H,1],[.970*W,b+.93*H],[.950*W,b+.975*H,1],[.915*W,h],[.68*W,h+B*.42,1],[.63*W,h+B*.52+nervure(y),1],[.45*W,h+B*.80+nervure(y)*.6],[.22*W,h+B*.96]];
  const g=demi.filter(p=>fin||p[2]).map(([x,z])=>[x,z]);
  return[...g,[0,h+B],...g.map(([x,z])=>[-x,z]).reverse()];
}
/* pavillon : le profil vu de côté, reculé sur les bords (pare-brise et lunette bombés), et les flancs inclinés */
const profil=courbe([[-2.24,1.0],[-2.16,1.15],[-2.06,1.31],[-1.97,1.43],[-1.89,1.488],[-1.75,1.522],[-1.4,1.567],[-.9,1.604],[-.35,1.618],[-.05,1.605],[.18,1.56],[.43,1.45],[.78,1.265],[1.16,1.055]]);
const flanc=z=>.812-.02*(z-1)-.36*Math.max(0,z-1)**1.4;
const pince=courbe([[-2.2,.90],[-1.9,.95],[-1.4,.985],[-.7,1],[.5,1],[1.15,.955]]);
function coupePavillon(y,fin,e=0){
  const k=pince(y),toit=x=>Math.max(.9,profil(y>0?y+.2*x*x:y-.10*x*x)-.035*x*x)-e,zc=toit(.6),f=z=>flanc(z)*k-e;
  const N=fin?5:3,cote=[];for(let i=0;i<=N;i++){const z=.88+(Math.max(.90,zc-.05)-.88)*i/N;cote.push([f(z),z]);}
  const x1=cote.at(-1)[0],d=[...cote,[x1-.022,Math.max(.91,toit(x1-.022)-.018)],...(fin?[.88,.7,.45,.22]:[.8,.4]).map(q=>[x1*q,Math.max(.92,toit(x1*q))])];
  return[...d,[0,Math.max(.925,toit(0))],...d.map(([x,z])=>[-x,z]).reverse()];
}
export const loft=(ys,f)=>"loft(["+ys.slice().sort((a,b)=>b-a).map(y=>"("+n4(-y)+","+pts(f(y))+")").join(",")+"]) | rot(90,0,0)";
export const miroir=l=>l.map(([x,z])=>[-x,z]).reverse();
export const sens=l=>{let a=0;l.forEach((p,i)=>{const q=l[(i+1)%l.length];a+=p[0]*q[1]-q[0]*p[1];});return a<0?l.slice().reverse():l;};

export function script(niveau){
  const fin=niveau==="standard",L=[],ajoute=(...l)=>L.push(...l),SEG=fin?28:14;
  /* découpe d'un contour vu de face (x, z) entre deux y, ou vu de côté (y, z) entre deux x */
  const face=(p,y0,y1)=>`extrude2d(${pts(sens(p))},${y0},${y1},plane="xz")`,cote=(p,x0,x1)=>`extrude2d(${pts(sens(p))},${x0},${x1},plane="yz")`;
  const deux=f=>"union(["+f(1)+","+f(-1)+"])",flancs=(p,x0=.3,x1=1.2)=>deux(s=>s>0?cote(p,x0,x1):cote(p,-x1,-x0)),faces=(p,y0,y1)=>deux(s=>face(s>0?p:miroir(p),y0,y1));
  const MAT={Peinture:[[.9,.9,.9],0,.3],Noir_brillant:[[.012,.013,.015],0,.12],Plastique:[[.035,.037,.04],0,.7],Pneu:[[.022,.022,.023],0,.9],Jante:[[.085,.088,.094],.5,.35],Jante_claire:[[.34,.35,.37],.85,.3],
    Metal:[[.42,.43,.45],.85,.35],Vitre:[[.02,.03,.04],0,.05],Vitre_sombre:[[.012,.016,.02],0,.05],Phares:[[.93,.95,1],0,.2],Optique:[[.03,.033,.04],.3,.12],Feux:[[.75,.02,.015],0,.25],Catadioptre:[[.32,.01,.01],0,.3],
    Plaque:[[.85,.85,.84],0,.5],Bleu:[[.02,.12,.62],.2,.35],Habitacle:[[.04,.042,.046],0,.85],Sellerie:[[.085,.088,.095],0,.9],Planche:[[.16,.155,.15],0,.85],Ecran:[[.05,.22,.75],0,.3],Ecran_rose:[[.62,.06,.42],0,.3]};
  const piece=(nom,m,e)=>{const[c,metal,rug]=MAT[m];ajoute(`${nom} = ${e} | smooth(${nom==="caisse"?20:fin?38:42}) | mat("${m}", color=(${c.join(",")}), metallic=${metal}, roughness=${rug})`);};
  /* coque : la caisse gonflée de e mètres ; une pièce posée dessus en épouse la forme */
  const coque=(e,b="_caisse")=>`(${b} | move(0,0,-.55) | scale(${n4(1+e/.9)},${n4(1+e/2.25)},${n4(1+e/.45)}) | move(0,0,.55))`;
  const coquePav=e=>`(_pav | move(0,0,-.95) | scale(${n4(1+e/.75)},${n4(1+e/1.9)},${n4(1+e/.6)}) | move(0,0,.95))`;
  const pose=(nom,m,e,...outils)=>piece(nom,m,coque(e)+outils.map(o=>` | intersect(${o})`).join(""));

  const ys=fin?[-2.255,-2.235,-2.2,-2.13,-2,-1.85,-1.6,-1.34,-1,-.6,0,.55,.9,1.1,1.325,1.55,1.75,1.92,2.04,2.13,2.19,2.23,2.255]:[-2.255,-2.2,-2.05,-1.7,-1.0,.0,.9,1.4,1.8,2.05,2.19,2.255];
  ajoute("_caisse = "+loft(ys,y=>coupe(y,fin)));
  const yp=fin?[-2.21,-2.14,-2.06,-1.97,-1.89,-1.80,-1.65,-1.3,-.9,-.45,-.1,.12,.3,.5,.7,.9,1.05,1.14]:[-2.185,-2.04,-1.90,-1.2,-.3,.15,.5,.85,1.14];
  ajoute("_pav = "+loft(yp,y=>coupePavillon(y,fin)));
  /* passages de roues */
  const cyl=(r,y,s,x0,x1,k=SEG)=>`cyl(${r},${n4(x1-x0)},segs=${k},axis=x) | move(${n4(s*(x0+x1)/2)},${y},${ROUE})`;
  ajoute("_passages = ["+[AV,AR].flatMap(y=>[1,-1].map(s=>cyl(.415,y,s,.60,1.1))).join(",")+"]");
  const cabine=`box(1.53,2.72,.8,at=(0,-.36,.86))`;
  piece("caisse","Peinture","_caisse | cut(_passages)"+(fin?` | cut(${cabine})`:""));

  /* ---------- vitrages (contours vus de côté, y et z, puis de face, x et z) ---------- */
  const vAv=[[.72,1.07],[.62,1.14],[.36,1.31],[.12,1.45],[-.06,1.505],[-.20,1.51],[-.20,1.07]],vAr=[[-.29,1.072],[-.29,1.51],[-.72,1.50],[-1.08,1.46],[-1.13,1.32],[-1.17,1.11],[-1.12,1.085]],vCu=[[-1.23,1.125],[-1.185,1.32],[-1.14,1.45],[-1.45,1.40],[-1.70,1.31],[-1.80,1.25],[-1.76,1.215]];
  const pb=[[-.76,1.06],[-.71,1.22],[-.64,1.39],[-.585,1.51],[-.3,1.555],[.3,1.555],[.585,1.51],[.64,1.39],[.71,1.22],[.76,1.06],[.4,1.04],[-.4,1.04]],lu=[[-.67,1.15],[-.63,1.25],[-.55,1.41],[-.3,1.435],[.3,1.435],[.55,1.41],[.63,1.25],[.67,1.15],[.4,1.115],[-.4,1.115]];
  const cotes=[vAv,vAr,vCu];
  if(fin){
    ajoute("_creux = "+loft(yp.slice(1,-1),y=>coupePavillon(y,true,.035))+" | move(0,0,-.012)");
    const baies="["+[...cotes.flatMap(p=>[cote(p,.3,1.2),cote(p,-1.2,-.3)]),face(pb,.02,1.3),face(lu,-2.4,-1.5)].join(",")+"]";
    ajoute("_baies = "+baies);
    piece("pavillon","Noir_brillant",`_pav | cut(_creux) | cut(_baies)`);
    ajoute(`_verre = ${coquePav(-.006)} | cut(${coquePav(-.016)})`);
    piece("vitres_cote","Vitre","_verre | intersect(union(["+cotes.slice(0,1).flatMap(p=>[cote(p,.3,1.2),cote(p,-1.2,-.3)]).join(",")+"]))");
    piece("pare_brise","Vitre",`_verre | intersect(${face(pb,.02,1.3)})`);
    piece("vitres_arriere","Vitre_sombre","_verre | intersect(union(["+[...cotes.slice(1).flatMap(p=>[cote(p,.3,1.2),cote(p,-1.2,-.3)]),face(lu,-2.4,-1.5)].join(",")+"]))");
  }else{
    piece("pavillon","Noir_brillant","_pav");
    piece("vitres_cote","Vitre_sombre",`${coquePav(.004)} | intersect(${flancs(vAv)})`);
    piece("vitres_arriere","Vitre_sombre",`${coquePav(.004)} | intersect(union([${flancs([[-.29,1.072],[-.29,1.51],[-1.08,1.46],[-1.70,1.31],[-1.80,1.24],[-1.15,1.09]])},${face(lu,-2.4,-1.5)}]))`);
    piece("pare_brise","Vitre_sombre",`${coquePav(.004)} | intersect(${face(pb,.02,1.3)})`);
  }

  /* ---------- habillage noir : arches, bas de caisse, boucliers ---------- */
  ajoute("_arches = union(["+[AV,AR].flatMap(y=>[1,-1].map(s=>cyl(.475,y,s,.55,1.1))).join(",")+"]) | cut(_passages)");
  piece("doublures","Plastique",`${coque(-.012)} | intersect(union([${[AV,AR].flatMap(y=>[1,-1].map(s=>cyl(.44,y,s,.57,1.1))).join(",")}])) | cut([${[AV,AR].flatMap(y=>[1,-1].map(s=>cyl(.411,y,s,.605,1.2))).join(",")}])`);
  pose("arches","Noir_brillant",.012,"_arches");
  pose("bas_de_caisse","Plastique",.012,flancs([[-1.0,.1],[1.0,.1],[.90,.36],[-.88,.395]],.5));
  pose("bouclier_av","Plastique",.010,face([[-1,.1],[1,.1],[1,.30],[.80,.31],[.62,.345],[-.62,.345],[-.80,.31],[-1,.30]],1.70,2.4));
  pose("bouclier_ar","Plastique",.010,face([[-1,.1],[1,.1],[1,.47],[.7,.50],[-.7,.50],[-1,.47]],-2.4,-1.72));

  /* ---------- face avant ---------- */
  const calandre=[[-.63,.860],[-.60,.755],[-.50,.670],[-.38,.630],[.38,.630],[.50,.670],[.60,.755],[.63,.860],[.60,.900],[-.60,.900]];
  pose("calandre","Noir_brillant",.006,face(calandre,1.9,2.4));
  pose("prise_air","Noir_brillant",.013,face([[-.60,.27],[.60,.27],[.64,.345],[.56,.395],[-.56,.395],[-.64,.345]],1.9,2.4));
  pose("ailettes","Metal",.014,faces([[.60,.40],[.70,.46],[.86,.485],[.90,.45],[.76,.42],[.66,.345]],1.7,2.4));
  pose("ouies","Plastique",.012,faces([[.665,.34],[.765,.415],[.92,.45],[.92,.30],[.70,.30]],1.76,2.4));
  /* optiques : fuseau noir qui remonte sur l'aile, deux traits de lumière et la virgule du bas */
  const optique=[[.585,.915],[.585,.825],[.70,.810],[.72,.735],[.70,.700],[.93,.745],[.95,.985],[.80,.950]],finPhare=[[2.4,.625],[2.4,1.075],[1.70,1.075],[1.62,.960],[1.80,.865],[1.88,.675]];
  pose("optiques","Optique",.009,faces(optique,1.5,2.4),flancs(finPhare,.4));
  pose("feux_jour","Phares",.013,"union(["+faces([[.61,.853],[.61,0.887],[.80,.847],[.93,.867],[.93,.890],[.80,.867]],1.72,2.4)+","+faces([[.725,.737],[.735,.715],[.93,.775],[.93,.800]],1.86,2.4)+(fin?","+[.63,.70,.77].map(x=>faces([[x,0.920],[x,0.887],[x+.045,0.891],[x+.045,0.925]],1.7,2.4)).join(","):"")+"])");
  if(fin){
    /* pavés de la calandre, en quinconce, et barrette supérieure */
    const paves=[];for(let j=0;j<4;j++)for(let i=0;i<15;i++){const x=-.56+i*.08+(j%2?.04:0),z=.670+j*.044;if(Math.abs(x)>.60-Math.max(0,.755-z)*1.5)continue;paves.push(`box(.034,.7,.026,at=(${n4(x)},2.1,${n4(z)}))`);}
    pose("paves","Jante",.012,"union(["+paves.join(",")+"])");
    pose("barrette","Metal",.013,face([[-.60,.847],[.60,.847],[.60,.861],[-.60,.861]],1.9,2.4));
    const grille=[];for(let j=0;j<2;j++)for(let i=0;i<13;i++)grille.push(`box(.04,.7,.02,at=(${n4(-.51+i*.08+(j?.04:0))},2.1,${n4(.305+j*.045)}))`);
    pose("paves_bas","Jante",.018,"union(["+grille.join(",")+"])");
    /* joints des ouvrants : portes, capot, hayon */
    const trait=(l,e=.004)=>l.slice(1).map((b,i)=>{const a=l[i],d=Math.hypot(b[0]-a[0],b[1]-a[1]),u=-(b[1]-a[1])/d*e,v=(b[0]-a[0])/d*e,p=(b[0]-a[0])/d*e*.7,q=(b[1]-a[1])/d*e*.7;return[[a[0]+u-p,a[1]+v-q],[b[0]+u+p,b[1]+v+q],[b[0]-u+p,b[1]-v+q],[a[0]-u-p,a[1]-v-q]];});
    const joints=[[[.80,1.06],[.835,.90],[.85,.72],[.845,.40]],[[-.245,1.07],[-.25,.40]],[[-1.17,1.09],[-1.165,.96],[-1.12,.87],[-1.0,.79],[-.90,.67],[-.85,.53],[-.835,.42]],[[1.0,1.040],[1.3,1.040],[1.52,1.030],[1.66,1.010]]].flatMap(l=>trait(l));
    pose("joints","Plastique",.0025,"union(["+joints.map(p=>flancs(p,.6)).join(",")+"])");
  }
  /* ---------- face arrière ---------- */
  pose("feux_noirs","Noir_brillant",.008,"union(["+[faces([[.20,.925],[.22,.855],[.70,.845],[.95,.830],[.95,.945],[.60,.940]],-2.4,-1.86),faces([[.70,.855],[.95,.855],[.95,.710],[.52,.720],[.55,.745],[.69,.765]],-2.4,-1.90)].join(",")+"])");
  pose("feux","Feux",.012,"union(["+[faces([[.23,.912],[.23,.898],[.95,.900],[.95,.918]],-2.4,-1.88),faces([[.56,.738],[.55,.727],[.95,.727],[.95,.745]],-2.4,-1.92),faces([[.765,.898],[.765,.745],[.79,.745],[.79,.898]],-2.4,-1.9)].join(",")+"])");
  pose("catadioptres","Catadioptre",.014,faces([[.62,.40],[.80,.415],[.80,.44],[.62,.425]],-2.4,-1.9));
  if(fin)pose("hayon","Plastique",.0025,"union(["+[faces([[.795,.66],[.803,.66],[.755,.53],[.747,.53]],-2.4,-2),face([[-.75,.528],[.75,.528],[.75,.535],[-.75,.535]],-2.4,-2)].join(",")+"])");

  /* ---------- plaques blanches à bandes bleues, sans inscription ---------- */
  piece("plaques","Plaque","union([box(.42,.02,.11,at=(0,2.278,.50)),box(.42,.02,.11,at=(0,-2.278,.68))])");
  piece("bandes","Bleu","union(["+[[2.279,.50],[-2.279,.68]].flatMap(([y,z])=>[-1,1].map(s=>`box(.045,.02,.11,at=(${s*.2325},${y},${z}))`)).join(",")+"])");
  piece("support_plaque","Plastique","union([box(.54,.05,.13,at=(0,2.25,.50)),box(.54,.05,.13,at=(0,-2.25,.68))])");

  /* ---------- rétroviseurs, poignées, toit ---------- */
  piece("retros","Noir_brillant",deux(s=>`(extrude2d(${pts(sens([[.875,.70],[.90,.625],[1.085,.61],[1.10,.635],[1.075,.70],[1.0,.745],[.92,.75]].map(([x,y])=>[s*x,y])))},1.045,1.19) | bevel(all,${fin?".028,segs=2":".025"}))`)+` | add(${deux(s=>`box(.12,.05,.03,at=(${s*.90},.70,1.055))`)})`);
  if(fin)piece("glaces_retro","Metal",deux(s=>`box(.13,.006,.095,at=(${s*.992},.612,1.117))`));
  if(fin)piece("filet_bleu","Bleu",`${coque(.014)} | intersect(${flancs([[-.86,.398],[.88,.363],[.88,.372],[-.86,.407]],.5)})`);   // seul rappel bleu de la photo, sans l'insigne
  const y0=fin?[-.10,-1.0]:[];if(fin)piece("poignees","Peinture","union(["+y0.flatMap(y=>[1,-1].map(s=>`(box(.03,.19,.03) | bevel(all,.008) | move(${s*.895},${y},.885))`)).join(",")+"])");
  /* le becquet suit le bombé du toit d'un bord à l'autre */
  const becquet=[-.57,-.5,-.35,0,.35,.5,.57].map(x=>{const b=-.10*x*x-(Math.abs(x)>.5?.022:0),r=.12*x*x+(Math.abs(x)>.5?.05:0);return`(${x},${pts(sens([[-1.76,1.505+b],[-1.90,1.484+b],[-2.045+r,1.462+b],[-2.05+r,1.446+b],[-1.94,1.415+b],[-1.76,1.42+b]]))})`;});
  piece("becquet","Noir_brillant",`loft([${becquet.join(",")}]) | rot(90,0,0) | rot(0,0,90)`);
  if(fin){
    piece("feu_stop","Feux","box(.36,.012,.018,at=(0,-2.043,1.453))");
    piece("barres","Noir_brillant",deux(s=>`tube([${[[.02,1.52],[-.12,1.59],[-.5,1.615],[-1.1,1.60],[-1.55,1.57],[-1.74,1.49]].map(([y,z])=>`(${s*.585},${y},${z})`).join(",")}],r=.014)`));
    piece("aileron","Noir_brillant",`extrude2d(${pts(sens([[-1.42,1.54],[-1.60,1.52],[-1.60,1.60],[-1.575,1.605]]))},-.014,.014,plane="yz")`);
    piece("essuie_glaces","Plastique",`union([tube([(-.62,.99,1.10),(-.05,1.08,1.095)],r=.009),tube([(.10,1.08,1.095),(.66,.97,1.10)],r=.009),tube([(0,-2.215,1.12),(.32,-2.145,1.20)],r=.010)])`);
  }

  /* ---------- roues ---------- */
  const k=fin?26:12,profilPneu=fin?[[.25,-.095],[.32,-.112],[.345,-.10],[ROUE,-.075],[ROUE,.075],[.345,.10],[.32,.112],[.25,.095]]:[[.25,-.10],[.335,-.108],[ROUE,-.08],[ROUE,.08],[.335,.108],[.25,.10]];
  ajoute(`_pneu = revolve(${pts(profilPneu)},segs=${k}) | cut(cyl(.25,.5,segs=${k})) | rot(0,90,0)`);
  const branche=fin?`extrude2d([(.045,-.030),(.10,-.022),(.245,-.062),(.248,-.030),(.12,-.002),(.12,.002),(.248,.030),(.245,.062),(.10,.022),(.045,.030)],.055,.092)`:`extrude2d([(.03,-.030),(.25,-.055),(.25,.055),(.03,.030)],.07,.09)`;
  ajoute(`_rayons = union([${[0,1,2,3,4].map(i=>`(${branche} | rot(0,0,${i*72+18}))`).join(",")},cyl(.055,.04,segs=${fin?12:8},at=(0,0,.075))]) | rot(0,90,0)`);
  ajoute(`_voile = cyl(.254,.05,segs=${k},axis=x)`);
  if(fin)ajoute(`_liseres = union([${[0,1,2,3,4].map(i=>`(extrude2d([(.13,.006),(.244,.034),(.242,.056),(.125,.020)],.088,.096) | rot(0,0,${i*72+18}))`).join(",")}]) | rot(0,90,0)`);
  const roue=p=>"union(["+[AV,AR].flatMap(y=>[1,-1].map(s=>`(${p} | rot(0,0,${s>0?0:180}) | move(${s*.795},${y},${ROUE}))`)).join(",")+"])";
  piece("pneus","Pneu",roue("_pneu"));piece("voiles","Plastique",roue("_voile"));piece("jantes","Jante",roue("_rayons"));if(fin)piece("liseres","Jante_claire",roue("_liseres"));

  /* ---------- habitacle, vu à travers les vitres (en éco elles sont opaques) ---------- */
  if(fin){
    piece("planche","Planche",`extrude2d(${pts(sens([[1.02,.96],[1.0,1.05],[.60,1.055],[.48,1.02],[.46,.965],[.60,.70],[1.0,.70]]))},-.74,.74,plane="yz")`);
    piece("compteurs","Ecran","box(.30,.012,.11,at=(-.36,.452,.99)) | rot(0,0,0)");
    piece("cadre_ecrans","Noir_brillant","union([box(.62,.02,.15,at=(-.30,.462,.985)),box(.21,.02,.30,at=(.02,.462,.94))])");
    piece("ecran","Ecran_rose","box(.17,.012,.22,at=(.02,.448,.95))");
    piece("volant","Habitacle","union([torus(.165,.017,segs=16,rings=6),box(.32,.045,.02),cyl(.06,.035,segs=8)]) | scale(1,.92,1) | rot(68,0,0) | move(-.36,.32,.94)");
    piece("garnitures","Habitacle",`${cabine} | cut(box(1.49,2.68,1.2,at=(0,-.36,.95))) | cut(_passages) | intersect(box(3,4,.62,at=(0,0,.74)))`);
    piece("console","Habitacle","union([box(.26,1.0,.28,at=(0,.05,.60)),box(1.40,2.5,.04,at=(0,-.45,.49))])");
    const siege=(x,y)=>`(box(.50,.50,.16) | bevel(all,.04) | move(${x},${y},.62)),(box(.48,.14,.58) | bevel(all,.045) | rot(14,0,0) | move(${x},${n4(y-.30)},.93)),(box(.25,.09,.17) | bevel(all,.03) | rot(10,0,0) | move(${x},${n4(y-.39)},1.27))`;
    piece("sieges","Sellerie",`union([${siege(-.36,-.12)},${siege(.36,-.12)},(box(1.30,.48,.16) | bevel(all,.04) | move(0,-.98,.64)),(box(1.28,.14,.52) | bevel(all,.045) | rot(16,0,0) | move(0,-1.28,.92)),${[-.42,0,.42].map(x=>`(box(.24,.09,.14) | bevel(all,.03) | move(${x},-1.37,1.21))`).join(",")}])`);
    piece("retro_int","Habitacle","box(.22,.02,.06,at=(0,.33,1.42))");
  }
  return L.join("\n")+"\n";
}
if(process.argv[1]===import.meta.filename)for(const niveau of process.argv[2]?[process.argv[2]]:["eco","standard"]){
  const d=mkdtempSync(join(tmpdir(),"sculta-")),s=join(d,"voiture.sculta"),g=join(d,"brut.glb"),SCULTA=process.env.SCULTA?["node",[process.env.SCULTA]]:["npx",["-y","sculta-3d@0.6.0"]];
  writeFileSync(s,script(niveau));
  const r=execFileSync(SCULTA[0],[...SCULTA[1],"eval","--no-strict","--profile","visual","--scene","--out",g,s],{encoding:"utf8",maxBuffer:1e8});if(process.env.BAVARD)console.log(r);
  const{glb,bilan}=alleger(readFileSync(g));writeFileSync(join(ICI,"..","voiture-"+niveau+".glb"),glb);console.log(niveau,bilan);
}
