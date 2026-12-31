/* version vue de loin (au-delà du modèle éco) de chaque véhicule, tirée de son modèle éco : même forme et mêmes couleurs, écart de quelques centimètres.
   npm i meshoptimizer, puis : MESHOPT=<dossier du paquet> node loin.mjs [écart en m] */
import {readFileSync,writeFileSync} from "node:fs";
const {MeshoptSimplifier:M}=await import((process.env.MESHOPT||"meshoptimizer")+(process.env.MESHOPT?"/index.js":""));await M.ready;
const ECART=+process.argv[2]||.05,PLI=Math.cos(40*Math.PI/180);
/* vitres, puis feux, plaques et jantes sont plaqués à quelques millimètres de la carrosserie : on les écarte un peu pour qu'ils restent devant une fois simplifiés */
const COUCHE=n=>/^(Peinture|Blanc|Vert|Rouge|Orange|Pneu|Gomme|Chassis|Grille|Habitacle)$/.test(n)?0:/^(Noir|Noir_brillant|Vitre_sombre|Plastique|Gris|Montant)$/.test(n)?.02:.035;
for(const nom of["voiture","compacte","camionnette","bus","car","pompiers","pelle"]){
  const brut=readFileSync(new URL("../"+nom+"-eco.glb",import.meta.url)),n=brut.readUInt32LE(12),G=JSON.parse(brut.subarray(20,20+n)),bin=brut.subarray(28+n);
  const lire=i=>{const a=G.accessors[i],v=G.bufferViews[a.bufferView],T={5126:Float32Array,5125:Uint32Array,5123:Uint16Array}[a.componentType],o=bin.byteOffset+(v.byteOffset||0)+(a.byteOffset||0);return new T(bin.buffer.slice(o,o+a.count*(a.type==="VEC3"?3:1)*T.BYTES_PER_ELEMENT));};
  const bufs=[],vues=[],acc=[],prims=[];let o=0,total=0;
  const poser=(t,type,cible,extra)=>{const b=Buffer.from(t.buffer,t.byteOffset,t.byteLength),r=(4-b.length%4)%4;vues.push({buffer:0,byteOffset:o,byteLength:b.length,target:cible});bufs.push(b,Buffer.alloc(r));o+=b.length+r;
    return acc.push({bufferView:vues.length-1,componentType:t instanceof Float32Array?5126:5123,count:t.length/(type==="VEC3"?3:1),type,...extra})-1;};
  for(const p of G.meshes[0].primitives){
    const P=lire(p.attributes.POSITION),x=lire(p.indices),deja=new Map(),pos=[],de=[];
    for(let i=0;i<P.length;i+=3){const k=[P[i],P[i+1],P[i+2]].map(v=>Math.round(v*1e3)).join();if(!deja.has(k)){deja.set(k,pos.length/3);pos.push(P[i],P[i+1],P[i+2]);}de.push(deja.get(k));}
    const pts=new Float32Array(pos),I=new Uint32Array(x).map(i=>de[i]).filter((_,k,t)=>{const j=k-k%3;return t[j]!==t[j+1]&&t[j]!==t[j+2]&&t[j+1]!==t[j+2];});
    const[J]=M.simplify(I,pts,3,3,ECART,["ErrorAbsolute","Prune"]);if(!J.length)continue;
    const haut=COUCHE(nom==="bus"&&G.materials[p.material].name==="Vert"?"Filet":G.materials[p.material].name);
    if(haut){const s=new Float32Array(pts.length);for(let k=0;k<J.length;k+=3){const[a,b,c]=[J[k]*3,J[k+1]*3,J[k+2]*3],u=[0,1,2].map(j=>pts[b+j]-pts[a+j]),v=[0,1,2].map(j=>pts[c+j]-pts[a+j]),w=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];for(const i of[a,b,c])for(let j=0;j<3;j++)s[i+j]+=w[j];}
      for(let i=0;i<s.length;i+=3){const l=Math.hypot(s[i],s[i+1],s[i+2]);if(l)for(let j=0;j<3;j++)pts[i+j]+=s[i+j]/l*haut;}}
    /* normales refaites : lisses sauf sur les arêtes vives */
    const nf=[],par=new Map();for(let k=0;k<J.length;k+=3){const[a,b,c]=[J[k]*3,J[k+1]*3,J[k+2]*3],u=[0,1,2].map(j=>pts[b+j]-pts[a+j]),v=[0,1,2].map(j=>pts[c+j]-pts[a+j]);nf.push([u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]);for(let j=0;j<3;j++)(par.get(J[k+j])||par.set(J[k+j],[]).get(J[k+j])).push(k/3);}
    const uni=v=>{const l=Math.hypot(...v)||1;return v.map(c=>c/l);},q=[],nn=[],ix=[],vus=new Map();
    for(let k=0;k<J.length;k++){const f=uni(nf[k/3|0]),s=[0,0,0];for(const g of par.get(J[k])){const h=uni(nf[g]);if(h[0]*f[0]+h[1]*f[1]+h[2]*f[2]>PLI)for(let j=0;j<3;j++)s[j]+=nf[g][j];}
      const N=uni(s),i=J[k]*3,c=i+","+N.map(v=>v.toFixed(2));if(!vus.has(c)){vus.set(c,q.length/3);q.push(pts[i],pts[i+1],pts[i+2]);nn.push(...N);}ix.push(vus.get(c));}
    total+=ix.length/3;const e=f=>[0,1,2].map(j=>f(...q.filter((_,i)=>i%3===j)));
    prims.push({attributes:{POSITION:poser(new Float32Array(q),"VEC3",34962,{min:e(Math.min),max:e(Math.max)}),NORMAL:poser(new Float32Array(nn),"VEC3",34962)},indices:poser(new Uint16Array(ix),"SCALAR",34963),material:p.material});
  }
  let json=Buffer.from(JSON.stringify({asset:{version:"2.0",generator:"loin.mjs"},scene:0,scenes:[{nodes:[0]}],nodes:[{name:nom,mesh:0}],meshes:[{name:nom,primitives:prims}],materials:G.materials,accessors:acc,bufferViews:vues,buffers:[{byteLength:o}]}));
  json=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,32)]);const corps=Buffer.concat(bufs),t=Buffer.alloc(20),m=Buffer.alloc(8);
  t.write("glTF");t.writeUInt32LE(2,4);t.writeUInt32LE(28+json.length+corps.length,8);t.writeUInt32LE(json.length,12);t.write("JSON",16);m.writeUInt32LE(corps.length,0);m.write("BIN\0",4);
  writeFileSync(new URL("../"+nom+"-loin.glb",import.meta.url),Buffer.concat([t,json,m,corps]));console.log(nom,total,"triangles",(28+json.length+corps.length)/1024|0,"ko");
}
