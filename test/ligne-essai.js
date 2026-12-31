/* une ligne minuscule et inventée, servie seulement pendant les essais : elle prouve que le jeu ne dépend plus de la ligne 1.
   Deux voies parallèles, une courbe de 60 m de rayon, 4 stations, une rue partagée, une rue qui traverse, 6 bâtiments, aucun ouvrage. */

/* l'axe de la voie aller tous les 2 m : tout droit vers l'est, un virage à droite de 45°, puis tout droit ; [x, z, direction] */
const AXE=[];{let x=0,z=0,a=0;for(let s=0;s<=1760;s+=2){AXE.push([x,z,a]);if(s>=1200&&a<Math.PI/4)a+=2/60;x+=2*Math.cos(a);z+=2*Math.sin(a);}}
/* point à l'abscisse s, écarté de d mètres vers la droite */
const p=(s,d=0)=>{const[x,z,a]=AXE[Math.round(s/2)];return[x-Math.sin(a)*d,z+Math.cos(a)*d];};
const suite=(s0,s1,d,pas=10)=>{const l=[];for(let s=s0;s0<s1?s<=s1:s>=s1;s+=s0<s1?pas:-pas)l.push(p(s,typeof d==="function"?d(s):d));return l;};
const code=(l,k)=>{const o=[];let x=0,y=0;for(const[a,b]of l){const u=Math.round(a*k),v=Math.round(b*k);o.push(u-x,v-y);x=u;y=v;}return o;};
const dm=l=>code(l,10),cm=l=>code(l,100);

const ST=[["Nord",40],["Commerce",420],["Place",860],["Sud",1500]],horaire=l=>l.map(([n],i)=>[n,i*90]);
const partage=s=>s<440?7:s<490?7-7*(s-440)/50:s<660?0:s<710?7*(s-660)/50:7;   // la file des voitures : à côté des rails, dessus de 490 à 660, puis à côté
const traverse=[p(1000,-120),p(1000,0),p(1000,120)];
const bloc=(s,d)=>[p(s,d),p(s+20,d),p(s+20,d+14),p(s,d+14)];

export const LIGNE={stops:horaire(ST).map(([n,t])=>({n,t}))};
export const ROUTE={trot:[],axes:[[6,0,dm(traverse)]],files:[[dm(suite(200,1100,partage)),[],0],[dm(traverse),[],0]],
  sol:[[dm([...suite(200,1100,-1.6),...suite(1100,200,9)])]],rives:[],tirets:[],bat:{}};
export const MONDE={main:cm(suite(0,1600,0,2)),ret:cm(suite(1600,0,-3.4,2)),st:ST.map(([,s])=>[s,1,2.8,0]),
  rues:[[0,6,0,dm(traverse)]],bat:[[9,0,300,30],[12,1,340,30],[18,0,640,40],[6,0,700,-40],[9,1,900,-40],[25,0,1300,40]].map(([h,st,s,d])=>[h,st,dm(bloc(s,d))]),
  res:{st:{},h:{"Nord|Sud":horaire(ST),"Sud|Nord":horaire(ST.slice().reverse())}},
  ...Object.fromEntries(["rails","eau","sol","parcs","toits","aires","quais","arbres","fer","coupe","passer","bois","herbe","fosse","creux","ponts","haies","parkings","terrains","stade"].map(k=>[k,[]]))};
export const FRACHON=null;
/* arrière-gare : l'aller rejoint la voie retour, où l'on change de cabine */
export const LIEUX={tranchee:null,talus:null,tremie:null,periph:null,
  partages:[{voie:"aller",autre:"retour",zones:[[500,650,560,600,480,670]]}],
  arriereGare:{repere:p(1740,-3.4),aller:[p(1620),p(1660,-3.4),p(1756,-3.4)],retour:[p(1756,-3.4),p(1660,-3.4),p(1620,-3.4)]}};
