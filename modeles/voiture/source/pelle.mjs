/* mini-pelle à cabine, d'après photos et cotes publiées (chenilles 1,99 × 0,30 m, largeur 1,50 m, hauteur 2,42 m), sans marque ni logo.
   node pelle.mjs [eco|standard] ; x droite, y avant, z haut ; bras posé devant la lame, godet au sol */
import {execFileSync} from "node:child_process";
import {mkdtempSync,readFileSync,writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {alleger} from "./alleger.mjs";
import {n4,pts,sens} from "./voiture.mjs";

const ICI=import.meta.dirname;
export function script(niveau){
  const fin=niveau==="standard",L=[],SEG=fin?20:9;
  const MAT={Orange:[[.90,.225,.045],0,.38],Noir:[[.030,.033,.038],0,.45],Plastique:[[.075,.082,.095],0,.65],Gomme:[[.085,.082,.079],0,.92],Chassis:[[.135,.145,.16],.1,.6],Metal:[[.62,.63,.65],.9,.2],Axe:[[.40,.38,.33],.7,.4],Godet:[[.30,.29,.275],.35,.55],
    Vitre:[[.02,.03,.04],0,.05],Vitre_sombre:[[.03,.042,.05],0,.05],Sellerie:[[.03,.03,.033],0,.8],Console:[[.20,.195,.19],0,.75],Gyro:[[.95,.30,.02],0,.2],Phares:[[.93,.95,1],0,.2],Catadioptre:[[.55,.012,.012],0,.3]};
  const piece=(nom,m,e,a=35)=>{const[c,metal,rug]=MAT[m];L.push(`${nom} = ${e} | smooth(${a}) | mat("${m}", color=(${c.join(",")}), metallic=${metal}, roughness=${rug})`);};
  const uni=l=>l.length>1?"union(["+l.join(",")+"])":l[0],deux=f=>uni([f(1),f(-1)]);
  const plan=(p,z0,z1)=>`extrude2d(${pts(sens(p))},${z0},${z1})`,face=(p,y0,y1)=>`extrude2d(${pts(sens(p))},${y0},${y1},plane="xz")`,cote=(p,x0,x1)=>`extrude2d(${pts(sens(p))},${n4(x0)},${n4(x1)},plane="yz")`;
  const bloc=(x0,x1,y0,y1,z0,z1,b=0)=>`(box(${n4(x1-x0)},${n4(y1-y0)},${n4(z1-z0)})${b?` | bevel(all,${b})`:""} | move(${n4((x0+x1)/2)},${n4((y0+y1)/2)},${n4((z0+z1)/2)}))`;
  const axe=(r,y,z,x0,x1,k=SEG)=>`(cyl(${r},${n4(x1-x0)},segs=${k},axis=x) | move(${n4((x0+x1)/2)},${y},${z}))`;
  const tube=(r,...p)=>`tube([${p.map(q=>`(${q.map(n4).join(",")})`).join(",")}],r=${r},segs=${fin?10:6})`;
  /* coins arrondis d'un contour */
  const rond=(p,r,n=fin?3:1)=>p.flatMap(([x,y],i)=>{const q=p.at(i-1),s=p[(i+1)%p.length],vers=([u,v])=>{const d=Math.hypot(u-x,v-y),k=Math.min(r,d*.45)/d;return[x+(u-x)*k,y+(v-y)*k];},a=vers(q),b=vers(s);
    return Array.from({length:n+1},(_,j)=>{const t=j/n;return[(1-t)**2*a[0]+2*t*(1-t)*x+t*t*b[0],(1-t)**2*a[1]+2*t*(1-t)*y+t*t*b[1]];});});

  /* ---------- chenilles ---------- */
  const YC=.745,ZC=.25,stade=(r,n)=>[...Array.from({length:n+1},(_,i)=>{const a=-Math.PI/2+Math.PI*i/n;return[YC+r*Math.cos(a),ZC+r*Math.sin(a)];}),...Array.from({length:n+1},(_,i)=>{const a=Math.PI/2+Math.PI*i/n;return[-YC+r*Math.cos(a),ZC+r*Math.sin(a)];})];
  const n=fin?12:6;
  L.push(`_bande = extrude2d(${pts(sens(stade(.232,n)))},-.15,.15,plane="yz") | cut(extrude2d(${pts(sens(stade(.200,n)))},-.3,.3,plane="yz"))`);
  const tour=4*YC+2*Math.PI*.232,N=fin?44:22,crampons=[];
  for(let i=0;i<N;i++)for(const c of fin?[1,-1]:[0]){let d=((i+(c<0?.5:0))/N)*tour,y,z,a;                    // crampons décalés d'un bord à l'autre
    if(d<2*YC){y=-YC+d;z=ZC-.232;a=0;}else if((d-=2*YC)<Math.PI*.232){a=d/.232;y=YC+.232*Math.sin(a);z=ZC-.232*Math.cos(a);}
    else if((d-=Math.PI*.232)<2*YC){y=YC-d;z=ZC+.232;a=Math.PI;}else{d-=2*YC;a=Math.PI+d/.232;y=-YC+.232*Math.sin(a);z=ZC-.232*Math.cos(a);}
    crampons.push(`(box(${fin?.165:.30},.052,.036) | rot(0,0,${c*14}) | rot(${n4(a*180/Math.PI)},0,0) | move(${n4(c*.0675)},${n4(y)},${n4(z)}))`);}
  L.push("_crampons = ["+crampons.join(",")+"]");
  piece("chenilles","Gomme",uni([1,-1].flatMap(s=>[`(_bande | move(${s*.6},0,0))`,...(fin?["","| rot(0,0,180)"]:[""]).slice(0,1).map(()=>`(union(_crampons) | move(${s*.6},0,0))`)])),20);
  piece("longerons","Chassis",deux(s=>uni([`(${cote(rond([[-.52,.17],[.56,.17],[.60,.24],[.60,.345],[.50,.385],[-.46,.385],[-.56,.33],[-.56,.22]],.03),s>0?.50:-.725,s>0?.725:-.50)})`,...(fin?[-.36,0,.36].map(y=>axe(.034,y,.165,s>0?.50:-.735,s>0?.735:-.50,10)):[])])));
  piece("galets","Chassis",deux(s=>uni([axe(.196,YC,ZC,s*.6-.10,s*.6+.10),axe(.196,-YC,ZC,s*.6-.10,s*.6+.10),...(fin?[-.45,-.15,.15,.45].map(y=>axe(.062,y,.112,s*.6-.09,s*.6+.09,10)):[])])));
  piece("moyeux","Plastique",deux(s=>uni([axe(.105,-YC,ZC,s>0?.6:-.742,s>0?.742:-.6),axe(.075,YC,ZC,s>0?.6:-.725,s>0?.725:-.6)])));
  piece("chassis","Chassis",uni([bloc(-.52,.52,-.32,.36,.27,.50,.03),`(cyl(.34,.14,segs=${fin?24:12}) | move(0,0,.55))`]));
  /* lame à l'avant */
  piece("bras_lame","Chassis",deux(s=>cote([[.25,.30],[.30,.42],[1.20,.40],[1.20,.27]],s>0?.24:-.32,s>0?.32:-.24)));
  const lame=[[1.33,.17],[1.25,.20],[1.215,.30],[1.215,.40],[1.25,.485],[1.30,.50],[1.285,.46],[1.255,.395],[1.255,.30],[1.285,.225],[1.34,.185]];
  piece("lame","Chassis",uni([cote(lame,-.75,.75),deux(s=>cote([[1.21,.19],[1.34,.17],[1.325,.50],[1.21,.50]],s>0?.735:-.75,s>0?.75:-.735))]),25);

  /* ---------- tourelle : arrière arrondi au rayon de 0,79 m ---------- */
  const K=fin?14:7,contour=(e=0,y=.62)=>{const r=.79-e,x=.68-e,a0=Math.atan2(-Math.sqrt(r*r-x*x),x),a1=-Math.PI-a0;return[[-x,y],[x,y],...Array.from({length:K+1},(_,i)=>{const a=a0+(a1-a0)*i/K;return[r*Math.cos(a),r*Math.sin(a)];})];};
  piece("dessous","Noir",plan(contour(.03),.585,.66));
  piece("bas_orange","Orange",`${plan(contour(0),.63,.80)} | bevel(all,.018)`);
  piece("plancher","Noir",plan(contour(.012),.79,.90));
  piece("contrepoids","Plastique",`${plan(contour(-.008,-.17),.60,1.02)} | bevel(all,${fin?".05,segs=2":".04"})`);
  piece("capot","Orange",`${plan(contour(.012,-.13),.99,1.42)} | bevel(all,${fin?".035,segs=2":".025"})`);
  piece("capot_droit","Orange",`${plan(rond([[.315,-.2],[.668,-.2],[.668,.44],[.58,.60],[.315,.60]],.06),.88,1.30)} | bevel(all,${fin?".03,segs=2":".02"})`);
  piece("dessus_capot","Noir",uni([plan(contour(.06,-.10),1.40,1.455),`${plan(rond([[.33,-.2],[.64,-.2],[.64,.42],[.56,.57],[.33,.57]],.05),1.28,1.325)}`]));
  piece("catadioptres","Catadioptre",`(${plan(contour(-.014,-.24),.9,.955)}) | intersect(${uni([bloc(.5,1,-.52,-.2,.8,1.1),bloc(-1,-.5,-.52,-.2,.8,1.1)])})`);
  if(fin){
    const o=(e,z0,z1)=>`(${plan(contour(e,-.13),z0,z1)} | cut(${plan(contour(e+.02,-.05),z0-.1,z1+.1)}))`;
    piece("joints","Noir",`${o(.009,1.01,1.40)} | intersect(${uni([bloc(-.335,-.327,-1,0,1,1.41),bloc(.327,.335,-1,0,1,1.41)])})`);
    piece("ouies","Noir",uni([0,1,2,3,4].map(i=>bloc(.655,.6735,.02,.30,1.0+i*.045,1.018+i*.045))));
    piece("grille_av","Noir",uni([0,1,2].map(i=>bloc(-.50,-.34,.60,.6235,.685+i*.026,.697+i*.026))));
    piece("echappement","Metal",`(cyl(.028,.10,segs=10,axis=y) | move(.36,-.72,.70))`);
  }

  /* ---------- cabine ---------- */
  const X0=-.665,X1=.30,cab=rond([[.665,.86],[.665,1.22],[.50,2.40],[-.50,2.40],[-.605,1.445],[-.20,1.43],[-.06,1.26],[-.06,.86]],.13),ouv=e=>{                        // e : recul du bord
    const porte=rond([[.61-e,.95+e],[.61-e,1.24],[.468-e,2.31-e],[.115+e,2.31-e],[.115+e,.95+e]],.07),ar=rond([[.065-e,2.31-e],[-.435+e,2.31-e],[-.525+e,1.52+e],[-.16,1.50+e],[.065-e,1.34+e]],.07);return[porte,ar];};
  const devant=e=>rond([[X0+.055+e,.96+e],[X1-.055-e,.96+e],[X1-.055-e,2.29-e],[X0+.055+e,2.29-e]],.07),lunette=e=>rond([[X0+.06+e,1.54+e],[X1-.06-e,1.54+e],[X1-.06-e,2.28-e],[X0+.06+e,2.28-e]],.08);
  const reduit=(p,k)=>p.map(([y,z])=>[.03+(y-.03)*k,1.64+(z-1.64)*k]);
  if(fin){
    const [P,A]=ouv(0);
    L.push(`_coque = ${cote(cab,X0,X1)} | bevel(all,.022)`,`_vide = ${cote(reduit(cab,.945),X0+.04,X1-.04)}`);
    piece("cabine","Noir",`_coque | cut([_vide,${cote(P,-1,1)},${cote(A,-1,1)},${face(devant(0),.3,1)},${face(lunette(0),-1,-.3)}])`);
    L.push(`_verre = ${cote(reduit(cab,.985),X0+.008,X1-.008)} | cut(${cote(reduit(cab,.972),X0+.014,X1-.014)})`);
    const [p,a]=ouv(-.004);
    piece("vitres","Vitre",`_verre | intersect(${uni([cote(p,-1,1),cote(a,-1,1)])}) | cut(${bloc(X0+.03,X1-.03,-1,1,.8,2.5)})`);
    piece("pare_brise","Vitre",`_verre | intersect(${face(devant(-.004),.35,1)}) | cut(${bloc(-1,1,-1,.42,.8,2.5)})`);
    piece("vitre_ar","Vitre",`_verre | intersect(${face(lunette(-.004),-1,-.38)})`);
    piece("traverses","Noir",uni([bloc(X0,X0+.03,.10,.625,1.40,1.47),bloc(X1-.03,X1,.10,.625,1.40,1.44),bloc(X0+.03,X1-.03,.60,.64,1.40,1.435)]));
    piece("poignee_porte","Plastique",uni([bloc(X0-.02,X0+.005,.48,.60,1.405,1.465,.008),...[1.12,2.12].map(z=>bloc(X0-.022,X0+.005,.05,.13,z,z+.07,.008))]));
    piece("main_courante","Noir",tube(.013,[X0-.015,.60,1.50],[X0-.06,.585,1.55],[X0-.06,.53,1.95],[X0-.015,.515,2.0]));
    piece("siege","Sellerie",uni([bloc(-.42,.06,-.22,.26,1.16,1.29,.045),`(box(.46,.12,.62) | bevel(all,.05) | rot(9,0,0) | move(-.18,-.24,1.56))`,`(box(.28,.09,.18) | bevel(all,.035) | move(-.18,-.30,1.94))`]));
    piece("socle_siege","Plastique",bloc(-.38,.02,-.15,.22,.89,1.18));
    piece("consoles","Console",deux(s=>uni([bloc(-.18+s*.30-.055,-.18+s*.30+.055,-.05,.32,1.24,1.40,.03),bloc(-.18+s*.30-.045,-.18+s*.30+.045,-.18,.06,1.44,1.49,.018)])));
    piece("manettes","Sellerie",uni([...[1,-1].map(s=>tube(.022,[-.18+s*.30,.25,1.38],[-.18+s*.30,.27,1.55])),...[1,-1].map(s=>tube(.012,[-.18+s*.06,.48,.90],[-.18+s*.06,.42,1.42])),...[1,-1].map(s=>tube(.02,[-.18+s*.06,.424,1.36],[-.18+s*.06,.408,1.47]))]));
  }else{
    piece("cabine","Noir",cote(cab,X0,X1));
    const [P,A]=ouv(0),bas=P.map(([y,z])=>[y,Math.min(z,1.40)]).filter((q,i,l)=>i===0||q[0]!==l[i-1][0]||q[1]!==l[i-1][1]);
    piece("vitres","Vitre_sombre",uni([cote(P,X0-.004,X1+.004),cote(A,X0-.004,X1+.004)]));
    L.push(`_avance = ${cote(cab.map(([y,z])=>[y+(y>0?.004:-.004),z]),X0,X1)}`);
    piece("pare_brise","Vitre_sombre",`_avance | intersect(${uni([face(devant(0),.45,1),face(lunette(0),-1,-.44)])})`);
    piece("traverse","Noir",bloc(X0-.008,X1+.008,.10,.66,1.40,1.46)+` | intersect(${cote(cab.map(([y,z])=>[y+(y>0?.010:0),z]),-1,1)})`);
  }
  piece("toit","Plastique",`${plan(rond([[X0+.07,-.42],[X1-.07,-.42],[X1-.07,.42],[X0+.07,.42]],.08),2.39,2.42)}`);
  piece("phare_support","Noir",uni([bloc(-.62,-.50,.47,.56,2.33,2.42,.012),bloc(.13,.25,.47,.56,2.33,2.42,.012)]));
  piece("phares","Phares",uni([bloc(-.607,-.513,.555,.567,2.343,2.407),bloc(.143,.237,.555,.567,2.343,2.407)]));
  piece("gyro_pied","Noir",uni([tube(.012,[-.55,-.45,2.36],[-.55,-.45,2.50]),`(cyl(.062,.035,segs=${SEG}) | move(-.55,-.45,2.505))`]));
  piece("gyrophare","Gyro",`(revolve([(0,0),(.058,0),(.056,.07),(.044,.125),(.02,.142),(0,.145)],segs=${SEG}) | move(-.55,-.45,2.522))`);
  piece("retros","Noir",uni([bloc(-.82,-.70,.60,.635,1.72,1.97,.012),tube(.010,[-.66,.53,2.10],[-.76,.60,2.10],[-.76,.60,1.95]),bloc(.34,.46,.60,.635,1.72,1.97,.012),tube(.010,[.29,.53,2.10],[.40,.60,2.10],[.40,.60,1.95])]));
  if(fin)piece("glaces","Metal",uni([bloc(-.81,-.71,.596,.602,1.732,1.958),bloc(.35,.45,.596,.602,1.732,1.958)]));

  /* ---------- bras ---------- */
  const X=.06,b=(p,w)=>cote(p,X-w/2,X+w/2);
  piece("pied_fleche","Chassis",uni([b([[.55,.62],[.55,.90],[.78,.96],[.80,.60]],.26),`(cyl(.085,.46,segs=${SEG}) | move(${X},.83,.77))`,...[-1,1].map(s=>cote([[.82,.60],[.84,.92],[.92,1.06],[1.02,1.05],[1.06,.94],[1.13,.72],[1.10,.60]],X+s*.095-.0175,X+s*.095+.0175))]));
  const fleche=rond([[.91,1.02],[1.20,1.70],[1.36,1.92],[1.56,2.03],[1.80,2.03],[2.44,1.86],[2.50,1.79],[2.45,1.71],[1.90,1.75],[1.70,1.70],[1.56,1.55],[1.05,.93],[.94,.92]],.05,fin?2:1);
  piece("fleche","Orange",`${b(fleche,.15)}${fin?" | bevel(all,.012)":""}`,25);
  if(fin)piece("renforts","Orange",uni([-1,1].map(s=>axe(.085,.985,.985,X+s*.078-.008,X+s*.078+.008)).concat([-1,1].map(s=>axe(.075,2.43,1.785,X+s*.08-.008,X+s*.08+.008)))));
  piece("chapes","Orange",uni([-1,1].flatMap(s=>[cote(rond([[1.50,1.95],[1.54,2.13],[1.64,2.13],[1.72,1.97]],.04),X+s*.055-.012,X+s*.055+.012),cote(rond([[1.48,1.62],[1.50,1.45],[1.60,1.43],[1.76,1.74]],.04),X+s*.055-.012,X+s*.055+.012),cote(rond([[2.50,1.80],[2.72,1.78],[2.72,1.68],[2.50,1.56]],.03),X+s*.050-.011,X+s*.050+.011)])));
  const bal=rond([[2.50,2.10],[2.58,2.10],[2.62,2.00],[2.59,1.70],[2.465,.69],[2.40,.62],[2.32,.64],[2.30,.72],[2.36,1.68],[2.42,1.92]],.035,fin?2:1);
  piece("balancier","Orange",`${b(bal,.115)}${fin?" | bevel(all,.010)":""}`,25);
  /* vérins : corps noirs, tiges chromées */
  const verin=(nom,a,c,k,r)=>{const m=[a[0]+(c[0]-a[0])*k,a[1]+(c[1]-a[1])*k],u=[a[0]+(c[0]-a[0])*(k+.03),a[1]+(c[1]-a[1])*(k+.03)];return[tube(r,[X,...a],[X,...m]),tube(n4(r*1.18),[X,...m],[X,...u]),tube(n4(r*.5),[X,...m],[X,...c])];};
  const V=[verin("fleche",[1.07,.70],[1.55,1.49],.62,.042),verin("balancier",[1.60,2.10],[2.545,2.065],.60,.040),verin("godet",[2.68,1.73],[2.575,.86],.66,.034)];
  piece("verins","Noir",uni(V.flatMap(v=>v.slice(0,2))));piece("tiges","Metal",uni(V.map(v=>v[2])));
  const ax=[[1.07,.70,.13],[.985,.985,.12],[1.55,1.49,.075],[1.60,2.10,.075],[2.545,2.065,.068],[2.43,1.785,.095],[2.68,1.73,.068],[2.575,.86,.085],[2.375,.69,.10],[2.52,.60,.10],[2.435,.93,.085]];
  piece("axes","Axe",uni(ax.map(([y,z,l])=>axe(.026,y,z,X-l,X+l,fin?12:6))));
  piece("biellettes","Chassis",uni([-1,1].flatMap(s=>[tube(.018,[X+s*.072,2.435,.93],[X+s*.072,2.575,.86]),tube(.018,[X+s*.050,2.575,.86],[X+s*.050,2.52,.60])])));
  if(fin)piece("flexibles","Plastique",uni([-1,1].flatMap(s=>[tube(.011,[X+s*.05,.80,1.0],[X+s*.10,.95,1.22],[X+s*.09,1.18,1.60],[X+s*.09,1.42,1.86],[X+s*.06,1.66,2.045]),tube(.010,[X+s*.03,1.95,2.03],[X+s*.075,2.25,1.95],[X+s*.085,2.62,1.93],[X+s*.05,2.70,1.72])])));
  /* godet ouvert vers la machine */
  const dos=[[2.34,.60],[2.56,.60],[2.63,.48],[2.64,.32],[2.57,.16],[2.42,.055],[2.22,.03],[2.00,.075]],int=[[2.02,.10],[2.22,.058],[2.41,.083],[2.545,.18],[2.61,.33],[2.60,.47],[2.54,.572],[2.34,.572]];
  piece("godet","Godet",uni([cote([...dos,...int],X-.23,X+.23),...[-1,1].map(s=>cote([[2.02,.09],[2.10,.26],[2.34,.60],...dos.slice(1,7)],X+s*.222-.010,X+s*.222+.010)),...[-1,1].map(s=>cote([[2.32,.72],[2.40,.75],[2.56,.66],[2.60,.56],[2.36,.56]],X+s*.078-.010,X+s*.078+.010)),
    ...[-1.5,-.5,.5,1.5].map(i=>`(${cote([[2.06,.105],[1.93,.055],[1.93,.045],[2.06,.045]],X+i*.13-.024,X+i*.13+.024)})`)]),25);
  return L.join("\n")+"\n";
}
if(process.argv[1]===import.meta.filename)for(const niveau of process.argv[2]?[process.argv[2]]:["eco","standard"]){
  const d=mkdtempSync(join(tmpdir(),"sculta-")),s=join(d,"pelle.sculta"),g=join(d,"brut.glb"),SCULTA=process.env.SCULTA?["node",[process.env.SCULTA]]:["npx",["-y","sculta-3d@0.6.0"]];
  writeFileSync(s,script(niveau));
  const r=execFileSync(SCULTA[0],[...SCULTA[1],"eval","--no-strict","--profile","visual","--scene","--out",g,s],{encoding:"utf8",maxBuffer:1e8});if(process.env.BAVARD)console.log(r);
  const{glb,bilan}=alleger(readFileSync(g),{taille:5.6,centre:1.3,nom:"Mini-pelle"});writeFileSync(join(ICI,"..","pelle-"+niveau+".glb"),glb);console.log(niveau,bilan);
}
