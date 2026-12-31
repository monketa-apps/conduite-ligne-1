/* Ce qu'OpenStreetMap sait des façades d'un secteur -> js/ligne<n>-facades.js : usage, étages, toit de chaque bâtiment, et commerces à leur vraie place.
     node outils/facades.mjs 1 export.json [autre.json…]
   Exports : https://www.openstreetmap.org/api/0.6/map.json?bbox=ouest,sud,est,nord (petites cases). Seuls les bâtiments retrouvés dans ces exports prennent les nouvelles façades. */
import {readFileSync,writeFileSync} from "node:fs";
const[n,...fichiers]=process.argv.slice(2),{MONDE}=await import(`../js/ligne${n}-donnees.js`);
const KX=Math.cos(47.228*Math.PI/180)*111320,xz=p=>[(p.lon+1.555)*KX,(47.228-p.lat)*110540];
const lire=c=>{const r=[];let x=0,z=0;for(let i=0;i<c.length;i+=2)r.push([(x+=c[i])/10,(z+=c[i+1])/10]);return r;};
const centre=r=>[0,1].map(k=>r.reduce((s,p)=>s+p[k],0)/r.length);
const dans=(r,x,z)=>{let o=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const[a,b]=r[i],[c,d]=r[j];if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)o=!o;}return o;};
const N=new Map(),W=new Map(),R=[];
for(const f of fichiers)for(const e of JSON.parse(readFileSync(f)).elements){if(e.type==="node")N.set(e.id,e);else if(e.type==="way")W.set(e.id,e);else R.push(e);}
const contour=w=>w&&w.nodes.every(i=>N.has(i))?w.nodes.slice(0,-1).map(i=>xz(N.get(i))):null;
const osm=[];
for(const w of W.values())if(w.tags?.building){const r=contour(w);if(r)osm.push([w.tags,r]);}
for(const e of R)if(e.tags?.building)for(const m of e.members)if(m.role==="outer"){const r=contour(W.get(m.ref));if(r)osm.push([e.tags,r]);}
/* usage en une lettre : a immeuble, h maison, o bureaux, c commerce, i industrie, p public, s hôpital, y non précisé */
const USAGES={apartments:"a",residential:"a",dormitory:"a",house:"h",detached:"h",semidetached_house:"h",terrace:"h",office:"o",commercial:"o",hotel:"a",retail:"c",supermarket:"c",industrial:"i",warehouse:"i",garage:"i",garages:"i",hospital:"s",school:"p",university:"o",college:"p",public:"p",civic:"p",government:"p"};
const bat=MONDE.bat.map(([h,,c])=>({h,r:lire(c)})),infos={},commerces={};
const milieux=osm.map(([t,r])=>[t,r,centre(r)]);
bat.forEach((b,i)=>{const c=centre(b.r);let m=null,d=4;for(const[t,r,q]of milieux){const e=Math.hypot(q[0]-c[0],q[1]-c[1]);if(e<d){d=e;m=t;}}
  if(!m)for(const[t,r]of milieux)if(dans(r,...c)){m=t;break;}
  if(m)infos[i]=[USAGES[m.building]||"y",parseInt(m["building:levels"])||0,m["roof:shape"]==="flat"?0:m["roof:shape"]?1:2];});   // toit : 0 plat, 1 à pans, 2 non précisé
/* enseignes, dans l'ordre de la peinture (js/textures.js, facadePBR) */
const ENSEIGNES=["bakery|pastry|confectionery","pharmacy|chemist","cafe","restaurant","bar|pub","bank|estate_agent|insurance|money_transfer","clothes|shoes|fashion|boutique|bag|jewelry","hairdresser|beauty|cosmetics|perfumery|massage|tattoo","optician|hearing_aids","supermarket|convenience|greengrocer|butcher|cheese|deli|wine|alcohol","fast_food","books|stationery|newsagent|art|music|games|comics|toys","florist|garden_centre|gift","mobile_phone|electronics|computer|hifi","furniture|interior_decoration|houseware|antiques"];
const enseigne=t=>{const k=t.shop||t.amenity,i=ENSEIGNES.findIndex(e=>e.split("|").includes(k));return i>=0?i:t.shop&&t.shop!=="vacant"?15:-1;};
let poses=0,perdus=0;
for(const e of N.values()){const k=e.tags?enseigne(e.tags):-1;if(k<0)continue;const[x,z]=xz(e);let m=null;
  for(const i in infos){const{r}=bat[i];if(Math.hypot(r[0][0]-x,r[0][1]-z)>150)continue;const dedans=dans(r,x,z);
    for(let j=0;j<r.length;j++){const a=r[j],b=r[(j+1)%r.length],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);if(l<3)continue;
      const t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/l/l)),d=Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t)+(dedans?0:3);if(d>(dedans?18:9)||m&&d>=m.d)continue;
      let nx=dz/l,nz=-dx/l;const cx=(a[0]+b[0])/2,cz=(a[1]+b[1])/2;if(dans(r,cx+nx*.2,cz+nz*.2)){nx=-nx;nz=-nz;}
      const px=a[0]+dx*t,pz=a[1]+dz*t;if([.4,3].some(q=>bat.some(o=>Math.abs(o.r[0][0]-px)<200&&dans(o.r,px+nx*q,pz+nz*q))))continue;   // sur une cour étroite ou un mitoyen
      m={i,j,t,d};}}
  if(m){(commerces[m.i]||=[]).push([m.j,+m.t.toFixed(2),k]);poses++;}else perdus++;}
for(const l of Object.values(commerces))l.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
writeFileSync(new URL(`../js/ligne${n}-facades.js`,import.meta.url),`/* usage, étages et commerces relevés sur OpenStreetMap (© contributeurs OpenStreetMap, ODbL). Produit par outils/facades.mjs : ne pas modifier à la main */
/* infos : numéro du bâtiment -> [usage, étages (0 : inconnu), toit (0 plat, 1 à pans, 2 inconnu)] ; commerces : numéro -> [côté, place le long du côté, enseigne] */
export const FACADES=${JSON.stringify({infos,commerces})};
`);
console.log(Object.keys(infos).length,"bâtiments,",poses,"commerces placés,",perdus,"trop loin");
