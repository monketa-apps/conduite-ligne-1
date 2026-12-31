/* Les personnages du jeu, modelés avec Sculta : node genere.mjs [dossier d'aperçus]
   Écrit les scripts Sculta-Pipe (personnages-<niveau>.sculta) puis ../personnages-standard.glb et ../personnages-eco.glb.
   Repère de Sculta : z en haut, le visage vers -y, la gauche du personnage vers +x ; en mètres, tous mesurent 1,72 m, js/personnages.js donne à chacun sa taille.
   Nom d'une pièce : <modèle>_<membre>_<n°> ; js/personnages.js en déduit l'articulation. Matières haut, bas, peau, cheveux : couleur choisie par le jeu. */
import {writeFileSync} from "node:fs";
import {execFileSync} from "node:child_process";
import {fileURLToPath} from "node:url";
const ici=fileURLToPath(new URL(".",import.meta.url)),SCULTA=["-y","sculta-3d@0.6.0","eval","--scene","--smooth","62"];

const MODELES="femme1 femme2 homme1 homme2 agee ado ouvrier pompier".split(" ");
const COUL={haut:[1,1,1],haut_sombre:[.72,.72,.72],bas:[1,1,1],bas_sombre:[.7,.7,.7],peau:[1,1,1],levres:[.8,.52,.5],cheveux:[1,1,1],
  blanc:[.93,.93,.92],noir:[.09,.09,.1],cuir:[.2,.13,.09],semelle:[.86,.86,.84],basket:[.8,.81,.83],oeil:[.13,.09,.07],metal:[.72,.74,.77],ecran:[.75,.88,1],
  sac:[.17,.2,.26],sacmain:[.45,.22,.14],collant:[.13,.12,.14],orange:[1,.42,.06],bande:[.93,.95,.9],jaune:[.95,.9,.16],marine:[.1,.13,.21],casque:[.98,.97,.93],argent:[.8,.82,.85],visiere:[.16,.15,.13],gant:[.28,.28,.27],bois:[.55,.36,.2],acier:[.42,.44,.47],chemise:[.86,.9,.95]};

function modele(nom,std,out){
  const f=v=>+v.toFixed(4);let n=0;
  const S=(a,b)=>std?a:b;
  /* anneau : centre, demi-largeur, rayon avant, rayon arrière, puissance (2 : ellipse ; plus : plus carré) */
  const anneau=(N,[cx,cy,rx,av,ar=av,p=2.3])=>Array.from({length:N},(_,i)=>{const a=(i+.5)/N*2*Math.PI,c=Math.cos(a),s=Math.sin(a),q=2/p,u=Math.sign(c)*Math.abs(c)**q,v=Math.sign(s)*Math.abs(s)**q;
    return`(${f(cx+rx*u)},${f(cy+(v<0?av:ar)*v)})`;});
  const pose=(membre,mat,geo)=>out.push(`${nom}_${membre}_${n++} = ${geo} | mat("${mat}", color=(${COUL[mat].join(", ")}), roughness=${/casque|argent|metal|visiere|ecran/.test(mat)?.25:/peau|levres|oeil/.test(mat)?.6:/noir|cuir|sacmain|acier/.test(mat)?.5:.88}, metallic=${/argent|metal|acier/.test(mat)?.8:0})`);
  /* sections : [z, cx, cy, rx, avant, arrière, puissance] */
  const tube=(membre,mat,N,l)=>pose(membre,mat,`loft([${l.map(([z,...a])=>`(${f(z)}, [${anneau(N,a).join(",")}])`).join(", ")}])`);
  const pave=(membre,mat,w,d,h,x,y,z,rx=0,ry=0,rz=0)=>pose(membre,mat,`box(${f(w)}, ${f(d)}, ${f(h)})${rx||ry||rz?` | rot(${rx}, ${ry}, ${rz})`:""} | move(${f(x)}, ${f(y)}, ${f(z)})`);
  const boule=(membre,mat,rx,ry,rz,x,y,z,seg=8,ring=5)=>pose(membre,mat,`sphere(1, segs=${seg}, rings=${ring}) | scale(${f(rx)}, ${f(ry)}, ${f(rz)}) | move(${f(x)}, ${f(y)}, ${f(z)})`);
  const cotes=g=>{g(1,"G");g(-1,"D");};
  const garde=(l,...i)=>std?l:l.filter((_,j)=>i.includes(j));   // l'éco ne garde que les sections utiles à la silhouette
  const femme=/femme|agee/.test(nom),L=femme?.93:nom==="ado"?.92:1;

  /* ---- tête ---- */
  const tete=garde([[1.482,0,-.052,.02,.022,.02],[1.497,0,-.03,.043,.058,.035],[1.525,0,-.008,.058,.088,.055],[1.56,0,0,.068,.092,.08],[1.6,0,0,.0745,.09,.093],[1.64,0,0,.0755,.092,.097],[1.68,0,0,.069,.083,.088],[1.706,0,.002,.05,.06,.066],[1.721,0,.004,.022,.028,.03]],0,2,4,6,8);
  tube("tete","peau",S(16,8),tete.map(([z,cx,cy,rx,a,r])=>[z,cx,cy,rx*(femme?.95:1),a,r,2.2]));
  tube("cou","peau",S(10,6),[[1.38,0,.018,femme?.05:.06,.055],[1.45,0,.016,femme?.046:.055,.05],[1.53,0,.012,femme?.045:.053,.05]]);
  if(std){
    pose("tete","peau",`loft([(${f(1.553)}, [(${f(-.016)},${f(-.08)}),(${f(-.012)},${f(-.108)}),(${f(.012)},${f(-.108)}),(${f(.016)},${f(-.08)})]), (${f(1.566)}, [(${f(-.014)},${f(-.08)}),(${f(-.008)},${f(-.115)}),(${f(.008)},${f(-.115)}),(${f(.014)},${f(-.08)})]), (${f(1.612)}, [(${f(-.008)},${f(-.08)}),(${f(-.005)},${f(-.093)}),(${f(.005)},${f(-.093)}),(${f(.008)},${f(-.08)})])])`);
    cotes(c=>{boule("tete","blanc",.0145,.008,.0085,c*.029,-.083,1.607,8,4);boule("tete","oeil",.0072,.005,.0078,c*.029,-.0895,1.607,6,3);
      pave("tete","cheveux",.03,.008,femme?.005:.0075,c*.03,-.088,1.63,0,c*5,-c*14);boule("tete","peau",.01,.019,.03,c*.076,.008,1.595,6,4);});
    boule("tete","levres",.021,.007,femme?.0085:.006,0,-.0885,1.531,8,3);
  }else cotes(c=>pave("tete","oeil",.02,.006,.012,c*.029,-.0855,1.607));

  /* ---- cheveux ---- */
  const calotte=(ep,bas,front=1.655,dessus=0)=>{const e=ep;   // bas : nuque ; le devant ne descend que jusqu'à la racine des cheveux
    tube("tete","cheveux",S(14,8),[...(bas<1.6?garde([[bas,0,.055,.05,.02,.045],[1.585,0,.045,.078+e*.5,.03,.054+e]],0,1):[]),...garde([[1.625,0,.03,.0775+e*.6,.07,.069+e],[front,0,0,.0765+e,.091+e*.6,.095+e],[1.69,0,0,.068+e,.083+e,.088+e],[1.717+dessus,0,.002,.05+e*.7,.06+e,.064+e],[1.733+dessus,0,.004,.02,.026,.028]],1,2,4)].map(s=>[...s,2.2]));};
  if(nom==="femme1"){calotte(.013,1.545);                     // cheveux longs sur les épaules
    tube("tete","cheveux",S(12,7),garde([[1.33,0,.075,.062,.018,.026],[1.4,0,.072,.085,.026,.035],[1.5,0,.058,.09,.032,.045],[1.6,0,.045,.09,.035,.06],[1.66,0,.03,.08,.04,.07]],0,2,4));}
  else if(nom==="femme2"){calotte(.01,1.53);                   // queue-de-cheval
    tube("tete","cheveux",S(8,5),garde([[1.4,0,.15,.012,.012],[1.45,0,.152,.026,.024],[1.55,0,.142,.032,.028],[1.62,0,.12,.026,.024],[1.65,0,.1,.018,.018]],0,2,4));}
  else if(nom==="homme1")calotte(.011,1.525,1.665,.006);
  else if(nom==="homme2"){calotte(.007,1.53,1.66);             // barbe
    tube("tete","cheveux",S(14,8),garde([[1.468,0,-.055,.022,.026,.022],[1.487,0,-.03,.049,.069,.03],[1.515,0,-.012,.063,.0895,.03],[1.543,0,-.004,.0685,.0855,.02],[1.575,0,.0,.0745,.03,.015]],0,2,4));
    if(std)boule("tete","cheveux",.026,.008,.005,0,-.093,1.545,8,3);}
  else if(nom==="agee"){calotte(.018,1.525,1.658,.006);
    if(std){for(const[x,y,z,r]of[[.05,-.055,1.68,.034],[-.05,-.055,1.68,.034],[0,-.062,1.695,.036],[.075,.01,1.655,.03],[-.075,.01,1.655,.03],[.06,.07,1.63,.036],[-.06,.07,1.63,.036],[0,.09,1.65,.042]])boule("tete","cheveux",r,r,r*.85,x,y,z,7,4);
      cotes(c=>{pose("tete","metal",`torus(${f(.021)}, ${f(.0022)}, segs=12, rings=3) | rot(90, 0, 0) | move(${f(c*.029)}, ${f(-.103)}, ${f(1.605)})`);pave("tete","metal",.003,.1,.004,c*.077,-.052,1.612,0,0,0);});pave("tete","metal",.02,.003,.003,0,-.104,1.609);}
    else pave("tete","metal",.1,.004,.004,0,-.1,1.62);}
  else if(nom==="ado"){calotte(.009,1.53,1.655);               // casquette
    tube("tete","sac",S(14,8),garde([[1.648,0,0,.087,.104,.106],[1.69,0,0,.083,.098,.101],[1.722,0,.002,.062,.074,.078],[1.738,0,.004,.025,.03,.032]],0,1,3));
    tube("tete","sac",S(10,6),[[1.646,0,-.1,.066,.078,.02],[1.655,0,-.1,.066,.075,.02]]);}
  else if(nom==="ouvrier"){calotte(.005,1.535,1.65);
    tube("tete","casque",S(16,8),garde([[1.655,0,0,.105,.128,.122],[1.664,0,0,.105,.126,.12],[1.668,0,0,.094,.108,.11],[1.715,0,0,.087,.1,.103],[1.755,0,0,.062,.072,.075],[1.775,0,0,.025,.03,.03]],0,3,5));
    if(std){pave("tete","casque",.022,.085,.02,0,0,1.767);cotes(c=>pave("tete","noir",.004,.012,.14,c*.074,-.03,1.585,14,0,0));}}
  else if(nom==="pompier"){                                    // casque argenté à visière, couvre-nuque
    tube("tete","argent",S(16,8),garde([[1.575,0,.05,.096,.03,.082],[1.63,0,.03,.102,.07,.1],[1.652,0,0,.105,.122,.125],[1.7,0,0,.1,.115,.12],[1.748,0,.002,.075,.088,.092],[1.775,0,.004,.03,.036,.038]],0,2,3,5));
    tube("tete","visiere",S(14,8),[[1.632,0,-.02,.1,.105,.02],[1.67,0,-.018,.104,.112,.02],[1.708,0,-.012,.1,.107,.02]]);
    if(std){pave("tete","argent",.018,.1,.024,0,.004,1.768);tube("tete","marine",12,[[1.47,0,.05,.075,.02,.055],[1.6,0,.04,.09,.02,.085]]);cotes(c=>pave("tete","noir",.004,.012,.12,c*.07,-.035,1.565,18,0,0));}
    else tube("tete","marine",6,[[1.47,0,.05,.075,.02,.055],[1.6,0,.04,.09,.02,.085]]);}

  /* ---- buste ---- */
  const tenue={ouvrier:"orange",pompier:"marine"}[nom]||"haut",N=S(16,8);
  const ample={homme2:.012,ado:.014,ouvrier:.014,pompier:.02,agee:.01}[nom]||0,A=v=>v+ample;
  const basVeste={femme1:.92,femme2:.93,homme1:.84,homme2:.88,agee:.86,ado:.85,ouvrier:.83,pompier:.76}[nom];
  const buste=femme?[[basVeste,0,.005,A(.165),A(.105),A(.12)],[.98,0,0,A(.148),A(.098),A(.104)],[1.08,0,0,A(.132),A(.09),A(.09)],[1.17,0,0,A(.143),A(.1),A(.095)],[1.255,0,0,A(.158),A(.128),A(.1)],[1.32,0,.004,A(.162),A(.112),A(.102)],[1.385,0,.01,A(.17),A(.08),A(.09)],[1.418,0,.014,A(.145),A(.06),A(.072)],[1.448,0,.016,.075,.055,.056]]
    :[[basVeste,0,0,A(.166*L),A(.108),A(.118)],[.98,0,0,A(.162*L),A(.106),A(.108)],[1.08,0,0,A(.16*L),A(.106),A(.1)],[1.18,0,0,A(.172*L),A(.112),A(.104)],[1.27,0,0,A(.185*L),A(.12),A(.11)],[1.34,0,.004,A(.192*L),A(.11),A(.11)],[1.395,0,.01,A(.192*L),A(.082),A(.095)],[1.43,0,.014,A(.162*L),A(.062),A(.077)],[1.466,0,.016,.082,.06,.062]];
  const forme=garde(buste,0,2,4,6,7,8);
  tube(nom==="pompier"||nom==="homme1"||nom==="ouvrier"?"jupe":"torse",tenue,N,forme.map(s=>[...s.slice(0,6),2.5]));
  /* bandes réfléchissantes et détails de face : anneaux un rien plus larges que le vêtement */
  const taille2=z=>{let i=1;while(i<forme.length-1&&forme[i][0]<z)i++;const a=forme[i-1],b=forme[i],t=Math.max(0,Math.min(1,(z-a[0])/(b[0]-a[0])));return a.map((v,j)=>v+(b[j]-v)*t);};
  const ceinture=(mat,z,h,e=.005,membre="torse")=>{const g=z=>{const s=taille2(z);return[z,s[1],s[2],s[3]+e,s[4]+e,s[5]+e,2.5];};tube(membre,mat,N,[g(z-h/2),g(z+h/2)]);};
  const col=(mat,e=.012,h=.05)=>tube("torse",mat,S(12,7),[[1.43,0,.012,.075+e,.062+e,.062+e],[1.45+h*.5,0,.016,.062+e,.056+e,.056+e],[1.45+h,0,.02,.06+e,.052+e,.055+e]]);
  const bordure=(mat,x0,l0,z0,z1,saillie=.004,x1=x0,l1=l0)=>{   // bande verticale qui suit le devant du buste, de z0 (x0, largeur l0) à z1 (x1, l1)
    const P=[z0,...forme.map(s=>s[0]).filter(z=>z>z0+.01&&z<z1-.01),z1],l=P.map(z=>{const s=taille2(z),t=(z-z0)/(z1-z0),x=x0+(x1-x0)*t,u=Math.min(.97,Math.abs(x)/s[3]);return[z,s[2]-s[4]*(1-u**2.5)**(1/2.5),x,l0+(l1-l0)*t];});
    pose("torse",mat,`loft([${l.map(([z,y,x,w])=>`(${f(z)}, [(${f(x-w/2)},${f(y+.02)}),(${f(x-w/2)},${f(y-saillie)}),(${f(x+w/2)},${f(y-saillie)}),(${f(x+w/2)},${f(y+.02)})])`).join(", ")}])`);};
  if(nom==="femme1"){                                          // manteau long ceinturé, col, sac à main
    tube("jupe","haut",N,garde([[.56,0,.0,.195,.145,.15],[.7,0,.0,.185,.135,.145],[.84,0,.002,.176,.12,.132],[.93,0,.004,.168,.108,.122]],0,2,3).map(s=>[...s,2.4]));
    ceinture("haut_sombre",1.075,.04,.007);col("haut_sombre",.014,.045);if(std){bordure("haut_sombre",.012,.006,.98,1.4,.005);for(const z of[1.0,1.15,1.24,1.33])cotes(c=>{const s=taille2(z);boule("torse","noir",.008,.004,.008,c*.035,s[2]-s[4]-.001,z,6,3);});}
    tube("torse","sacmain",S(10,6),[[.83,-.225,.0,.035,.095,.095,3],[.93,-.222,.0,.04,.1,.1,3],[1.0,-.218,.0,.02,.085,.085,3]]);
    pose("torse","sacmain",`tube([(${f(-.2)},${f(-.07)},${f(.99)}),(${f(-.19)},${f(-.1)},${f(1.2)}),(${f(-.13)},${f(-.045)},${f(1.435)}),(${f(-.13)},${f(.06)},${f(1.435)}),(${f(-.19)},${f(.09)},${f(1.2)}),(${f(-.2)},${f(.07)},${f(.99)})], r=${f(.007)})${S("",` | decimate(0.3)`)}`);}
  if(nom==="femme2"){                                          // blouson court, fermeture éclair
    ceinture("haut_sombre",.945,.04,.004);col("haut_sombre",.01,.04);if(std)bordure("metal",0,.008,.95,1.43,.004);}
  if(nom==="homme1"){                                          // veste ouverte sur chemise
    bordure("chemise",0,.012,1.12,1.446,.004,0,.12);if(std){cotes(c=>bordure("haut_sombre",c*.012,.02,1.11,1.44,.008,c*.066,.036));bordure("marine",0,.016,1.14,1.43,.009,0,.028);}
    col("chemise",.004,.04);cotes(c=>{if(std)pave("torse","haut_sombre",.075,.006,.012,c*.095,-.104,1.0,0,0,c*12);});}
  if(nom==="homme2"||nom==="ado"){                             // sweat à capuche et sac à dos
    tube("torse","haut_sombre",S(12,7),garde([[1.38,0,.075,.1,.03,.055],[1.42,0,.055,.115,.1,.075],[1.455,0,.045,.1,.085,.07],[1.48,0,.045,.08,.06,.055]],0,1,3));
    ceinture("haut_sombre",basVeste+.03,.05,.004);
    if(std){pose("torse","haut_sombre",`loft([(${f(1.0)}, [(${f(-.1)},${f(-.06)}),(${f(-.1)},${f(-.122-ample*.3)}),(${f(.1)},${f(-.122-ample*.3)}),(${f(.1)},${f(-.06)})]), (${f(1.13)}, [(${f(-.065)},${f(-.06)}),(${f(-.065)},${f(-.123-ample*.3)}),(${f(.065)},${f(-.123-ample*.3)}),(${f(.065)},${f(-.06)})])])`);
      cotes(c=>pave("torse","blanc",.005,.005,.11,c*.03,-.122-ample*.6,1.36,-9,0,0));}
    tube("torse","sac",S(12,7),garde([[1.0,0,.175,.115,.07,.06,3],[1.04,0,.18,.135,.075,.085,3],[1.24,0,.18,.135,.075,.085,3],[1.37,0,.165,.115,.06,.065,3],[1.41,0,.155,.07,.04,.035,3]],0,2,4));
    if(std)tube("torse","noir",10,[[1.03,0,.24,.09,.02,.04,3],[1.18,0,.245,.09,.02,.035,3]]);
    cotes(c=>bordure("sac",c*.115,.034,1.06,1.4,.007));}
  if(nom==="agee"){                                            // gilet long, corsage, jupe
    bordure("chemise",0,.05,.9,1.436,.004,0,.09);if(std){cotes(c=>bordure("haut_sombre",c*.03,.012,.88,1.436,.007,c*.05,.012));for(const z of[1.0,1.1,1.2,1.3])boule("torse","blanc",.007,.004,.007,.045,taille2(z)[2]-taille2(z)[4]-.007,z,6,3);}
    col("chemise",.006,.03);
    tube("jupe","bas",N,garde([[.42,0,.0,.2,.15,.155],[.6,0,.0,.19,.142,.15],[.78,0,.0,.178,.125,.138],[.92,0,.0,.158,.108,.118]],0,2,3).map(s=>[...s,2.3]));}
  if(nom==="ouvrier"){ceinture("bande",1.0,.05,.004);ceinture("bande",1.16,.05,.004);cotes(c=>bordure("bande",c*.105,.045,1.19,1.41,.004));if(std)bordure("noir",0,.007,.86,1.42,.003);col("orange",.01,.035);
    tube("torse","marine",S(12,7),[[1.44,0,.014,.07,.06,.06],[1.47,0,.016,.064,.056,.056]]);
    /* la pelle, tenue devant lui */
    const P=[[-.13,-.3,1.22],[.17,-.62,.2]],d=P[1].map((v,i)=>v-P[0][i]);
    pose("outil","bois",`tube([(${P[0].map(f)}),(${P[1].map(f)})], r=${f(.017)})${S("",` | decimate(0.3)`)}`);
    pose("outil","acier",`loft([(${f(.0)}, [${anneau(S(10,6),[.225,-.685,.05,.012,.012,3]).join(",")}]), (${f(.1)}, [${anneau(S(10,6),[.2,-.655,.1,.014,.014,3]).join(",")}]), (${f(.25)}, [${anneau(S(10,6),[.155,-.605,.095,.016,.016,3]).join(",")}])])`);
    pave("outil","bois",.12,.03,.03,-.137,-.293,1.24,0,15,0);}
  if(nom==="pompier"){ceinture("jaune",.84,.05,.005,"jupe");ceinture("argent",.84,.018,.007,"jupe");ceinture("jaune",1.22,.05,.005);ceinture("argent",1.22,.018,.007);ceinture("noir",1.03,.045,.006);if(std)pave("torse","argent",.05,.012,.045,0,-.13,1.03);col("marine",.014,.055);}

  /* ---- jambes et chaussures ---- */
  const pantalon={ouvrier:"marine",pompier:"marine",femme1:"collant",agee:"collant"}[nom]||"bas",fin=/femme1|agee/.test(nom),F=fin?.8:femme?.93:nom==="ado"?.95:nom==="pompier"?1.12:1;
  cotes((c,m)=>{
    const j=garde([[.075,c*.088,.014,.05*F,.056*F,.05*F],[.16,c*.088,.014,.05*F,.054*F,.056*F],[.32,c*.088,.012,.056*F,.056*F,.07*F],[.45,c*.087,.002,.056*F,.062*F,.058*F],[.5,c*.087,0,.06*F,.066*F,.06*F],[.66,c*.086,0,.073*F,.08*F,.08*F],[.82,c*.08,.002,.082*F,.09*F,.097*F],[.93,c*.07,.0,.07*F,.08*F,.085*F]],0,2,4,7);
    tube("jambe"+m,pantalon,S(12,6),j);
    const botte=nom==="ouvrier"||nom==="pompier"||nom==="femme1",cuir={femme2:"basket",ado:"basket",homme2:"basket",homme1:"cuir"}[nom]||"noir",sem=cuir==="basket"?"semelle":"noir";
    /* pied : talon vers +y, pointe vers -y, un peu ouverte */
    const X=c*.091,pied=garde([[.0,X,-.05,.044,.122,.098,2.4],[.022,X,-.05,.047,.127,.1,2.4],[.05,X,-.045,.046,.12,.098,2.3],[.08,X,-.02,.042,.09,.076,2.2],[.115,X,.016,.044,.05,.046,2]],0,2,4);
    if(std){tube("jambe"+m,sem,12,[pied[0],pied[1]].map((s,i)=>[s[0],s[1],s[2],s[3]+.002,s[4]+.002,s[5]+.002,s[6]]));tube("jambe"+m,cuir,12,pied.slice(1));}
    else tube("jambe"+m,cuir,6,pied);
    if(botte)tube("jambe"+m,cuir,S(12,6),[[.09,c*.088,.014,.053*F+.004,.06*F+.004,.055*F+.004],[.3,c*.088,.013,.058*F+.006,.058*F+.006,.072*F+.006]]);
    if(nom==="ouvrier"||nom==="pompier"){const z=.4;tube("jambe"+m,nom==="ouvrier"?"bande":"jaune",S(12,6),[[z-.025,c*.088,.006,.056*F+.007,.059*F+.007,.065*F+.007],[z+.025,c*.088,.003,.056*F+.007,.062*F+.007,.061*F+.007]]);}
    if(std&&cuir==="basket")pave("jambe"+m,"blanc",.03,.05,.004,X,-.085,.079,-27,0,0);
  });

  /* ---- bras et mains : épaule à 1,40 m, coude à 1,13 m ---- */
  const B=(femme?.9:nom==="ado"?.92:1)*(1+ample*6),xE=femme?.163:nom==="ado"?.17:.186;
  cotes((c,m)=>{
    const x=z=>c*(xE+(1.4-z)*.075),y=z=>z>1.13?.01:.01-(1.13-z)*.12;
    const s=garde([[.885,.031,.032],[.96,.034,.035],[1.06,.04,.041],[1.13,.042,.044],[1.2,.045,.048],[1.3,.05,.055],[1.355,.052,.058],[1.395,.046,.053],[1.422,.026,.034]],0,3,6,8);
    tube("bras"+m,tenue,S(10,6),s.map(([z,rx,ry])=>[z,x(Math.min(z,1.4))-(z>1.4?c*(z-1.4)*.8:0),y(z),rx*B,ry*B]));
    const main=nom==="ouvrier"||nom==="pompier"?"gant":"peau";
    const h=garde([[.715,.012,.02],[.745,.017,.034],[.8,.02,.042],[.845,.019,.036],[.9,.021,.025]],0,2,4);
    tube("bras"+m,main,S(8,5),h.map(([z,rx,ry])=>[z,x(z)-c*.004,y(z)-.004,rx,ry]));
    if(std){tube("bras"+m,main,6,[[.775,x(.78),y(.78)-.05,.009,.011],[.81,x(.8),y(.8)-.046,.011,.013],[.85,x(.85),y(.85)-.028,.011,.014]]);
      if(!/ouvrier|pompier/.test(nom))tube("bras"+m,"haut_sombre",10,[[.878,x(.88),y(.88),.031*B+.004,.032*B+.004],[.905,x(.905),y(.905),.032*B+.004,.033*B+.004]]);}
    if(nom==="ouvrier"||nom==="pompier")tube("bras"+m,nom==="ouvrier"?"bande":"jaune",S(10,6),[[1.0,x(1),y(1),.037*B+.005,.038*B+.005],[1.045,x(1.045),y(1.045),.039*B+.005,.04*B+.005]]);
  });
  /* le téléphone, dans la main droite : caché par le jeu quand elle est vide ; écran tourné vers le visage une fois l'avant-bras levé */
  if(!/ouvrier|pompier/.test(nom)){const x=-(xE+.63*.075)+.03,y=.01-.35*.12-.012;pave("tel","noir",.009,.072,.145,x-.0,y-.0,.755);pave("tel","ecran",.003,.064,.13,x+.006,y,.755);}
}

const apercu=process.argv[2];
for(const[fichier,std]of[["standard",true],["eco",false]]){
  const tout=[];for(const nom of MODELES)modele(nom,std,tout);
  writeFileSync(ici+"personnages-"+fichier+".sculta",tout.join("\n")+"\n");
  const o=execFileSync("npx",[...SCULTA,"--no-strict","--out",ici+"../personnages-"+fichier+".glb",ici+"personnages-"+fichier+".sculta"],{encoding:"utf8",maxBuffer:1e8});
  for(const l of o.split("\n"))if(/WT=(?!ok)|ERR|WARN|NM=[1-9]/.test(l))console.log(l.slice(0,250));
  if(apercu)for(const nom of MODELES){const u=[];modele(nom,std,u);
    writeFileSync(apercu+"/"+nom+".sculta",u.join("\n"));execFileSync("npx",[...SCULTA,"--no-strict","--size","900","--render",apercu+"/"+nom+"-"+fichier+".png",apercu+"/"+nom+".sculta"],{maxBuffer:1e8});}
}
