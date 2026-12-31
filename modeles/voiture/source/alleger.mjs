/* retire les faces invisibles du dehors, puis réunit les pièces par matière dans un .glb simple (positions, normales, index) */
/* taille : ce que les vues doivent couvrir (m) ; centre : mi-hauteur ; finesse : côté des vues en pixels ; nom : celui de l'objet
   decors : lettres et symboles plats plaqués sur la carrosserie, [{matiere, couleur, axe:"x"|"z", cote:1|-1, ecart, tris:[[a,b,hauteur],...]}], a : z (axe x) ou x (axe z) */
export function alleger(brut,{taille=5.2,centre=.8,finesse=720,nom="Voiture",decors=[]}={}){
  const n=brut.readUInt32LE(12),G=JSON.parse(brut.subarray(20,20+n)),bin=brut.subarray(28+n);
  const lire=i=>{const a=G.accessors[i],v=G.bufferViews[a.bufferView],T={5126:Float32Array,5125:Uint32Array,5123:Uint16Array}[a.componentType],l=a.count*{SCALAR:1,VEC3:3}[a.type],o=(v.byteOffset||0)+(a.byteOffset||0);
    if(v.byteStride&&v.byteStride!==T.BYTES_PER_ELEMENT*l/a.count)throw new Error("tampon entrelacé");return new T(bin.buffer.slice(bin.byteOffset+o,bin.byteOffset+o+l*T.BYTES_PER_ELEMENT));};
  const P=[],N=[],F=[];                                           // F : [a, b, c, matière]
  const voir=(i,m)=>{const q=G.nodes[i];if(q.matrix||q.rotation||q.scale)throw new Error("nœud transformé : "+q.name);const t=(q.translation||[0,0,0]).map((x,j)=>x+m[j]);
    if(q.mesh!==undefined)for(const p of G.meshes[q.mesh].primitives){const o=P.length/3,a=lire(p.attributes.POSITION),b=lire(p.attributes.NORMAL),x=lire(p.indices);
      for(let k=0;k<a.length;k++){P.push(a[k]+t[k%3]);N.push(b[k]);}for(let k=0;k<x.length;k+=3)F.push([x[k]+o,x[k+1]+o,x[k+2]+o,p.material]);}
    for(const c of q.children||[])voir(c,t);};
  for(const r of G.scenes[G.scene||0].nodes)voir(r,[0,0,0]);
  const caisse=F.length;
  for(const d of decors){
    let m=G.materials.findIndex(q=>q.name===d.matiere);if(m<0)m=G.materials.push({name:d.matiere,pbrMetallicRoughness:{baseColorFactor:[...d.couleur,1],metallicFactor:0,roughnessFactor:.45}})-1;
    const k=d.axe==="x"?0:2,h=2-k,deja=new Map(),nx=[0,0,0];nx[k]=d.cote;
    const plaquer=([a,y])=>{const c=a.toFixed(4)+","+y.toFixed(4);if(deja.has(c))return deja.get(c);let best=-9;
      for(let f=0;f<caisse;f++){const[i,j,l]=F[f].map(q=>q*3),x0=P[i+h],y0=P[i+1],x1=P[j+h],y1=P[j+1],x2=P[l+h],y2=P[l+1],D=(x1-x0)*(y2-y0)-(x2-x0)*(y1-y0);if(Math.abs(D)<1e-9)continue;
        const u=((a-x0)*(y2-y0)-(x2-x0)*(y-y0))/D,v=((x1-x0)*(y-y0)-(a-x0)*(y1-y0))/D;if(u<-1e-6||v<-1e-6||u+v>1.000001)continue;
        best=Math.max(best,d.cote*(P[i+k]+u*(P[j+k]-P[i+k])+v*(P[l+k]-P[i+k])));}
      if(best<-8)throw new Error("décor hors de la carrosserie : "+d.matiere+" "+c);
      const o=P.length/3,p=[0,y,0];p[h]=a;p[k]=d.cote*(best+(d.ecart||.005));P.push(...p);N.push(...nx);deja.set(c,o);return o;};
    for(const t of d.tris){const[a,b,c]=t.map(plaquer),q=(t[1][0]-t[0][0])*(t[2][1]-t[0][1])-(t[2][0]-t[0][0])*(t[1][1]-t[0][1]);F.push((q>0)===((k===2)===(d.cote>0))?[a,b,c,m]:[a,c,b,m]);}
  }
  /* chaque face est dessinée depuis 150 directions, du ras du sol au zénith ; ne reste que celle qui a eu au moins un pixel. Les vitres claires ne cachent rien */
  const clair=new Set(G.materials.flatMap((m,i)=>m.name==="Vitre"?[i]:[])),vues=new Uint8Array(F.length),C=finesse,prof=new Float32Array(C*C),qui=new Int32Array(C*C),S=C/taille,X=new Float32Array(P.length);
  for(let d=0;d<150;d++){
    const h=-.12+1.11*(d+.5)/150,r=Math.sqrt(1-h*h),a=d*2.39996,w=[r*Math.cos(a),h,r*Math.sin(a)],u=[-Math.sin(a),0,Math.cos(a)],v=[w[1]*u[2]-w[2]*u[1],w[2]*u[0]-w[0]*u[2],w[0]*u[1]-w[1]*u[0]];
    for(let i=0;i<P.length;i+=3){const x=P[i],y=P[i+1]-centre,z=P[i+2];X[i]=(x*u[0]+z*u[2])*S+C/2;X[i+1]=(x*v[0]+y*v[1]+z*v[2])*S+C/2;X[i+2]=x*w[0]+y*w[1]+z*w[2];}
    prof.fill(-9);qui.fill(-1);
    const tracer=(f,garder)=>{const[a,b,c]=F[f].map(i=>i*3),x0=X[a],y0=X[a+1],x1=X[b],y1=X[b+1],x2=X[c],y2=X[c+1],D=(x1-x0)*(y2-y0)-(x2-x0)*(y1-y0);
      if(garder&&Math.abs(D)<1e-9)return;
      const nx=(P[b+1]-P[a+1])*(P[c+2]-P[a+2])-(P[b+2]-P[a+2])*(P[c+1]-P[a+1]),ny=(P[b+2]-P[a+2])*(P[c]-P[a])-(P[b]-P[a])*(P[c+2]-P[a+2]),nz=(P[b]-P[a])*(P[c+1]-P[a+1])-(P[b+1]-P[a+1])*(P[c]-P[a]),face=nx*w[0]+ny*w[1]+nz*w[2]>0;
      for(let y=Math.max(0,Math.ceil(Math.min(y0,y1,y2)-.5));y<=Math.min(C-1,Math.max(y0,y1,y2)-.5);y++)for(let x=Math.max(0,Math.ceil(Math.min(x0,x1,x2)-.5));x<=Math.min(C-1,Math.max(x0,x1,x2)-.5);x++){
        const p=x+.5,q=y+.5,l1=((p-x0)*(y2-y0)-(x2-x0)*(q-y0))/D,l2=((x1-x0)*(q-y0)-(p-x0)*(y1-y0))/D;if(l1<0||l2<0||l1+l2>1)continue;
        const z=X[a+2]+l1*(X[b+2]-X[a+2])+l2*(X[c+2]-X[a+2]),k=y*C+x;
        if(!garder){if(face&&z>prof[k])vues[f]=1;}else if(z>prof[k]){prof[k]=z;qui[k]=face?f:-1;}}};
    for(let f=0;f<F.length;f++)if(!clair.has(F[f][3]))tracer(f,true);
    for(const f of qui)if(f>=0)vues[f]=1;
    for(let f=0;f<F.length;f++)if(clair.has(F[f][3])&&!vues[f])tracer(f,false);
  }
  /* réunion par matière, sommets identiques partagés */
  const bufs=[],vuesB=[],acc=[],prims=[];let o=0;
  const poser=(t,type,cible,extra)=>{const b=Buffer.from(t.buffer,t.byteOffset,t.byteLength),r=(4-b.length%4)%4;vuesB.push({buffer:0,byteOffset:o,byteLength:b.length,target:cible});bufs.push(b,Buffer.alloc(r));o+=b.length+r;
    return acc.push({bufferView:vuesB.length-1,componentType:t instanceof Float32Array?5126:t instanceof Uint16Array?5123:5125,count:t.length/(type==="VEC3"?3:1),type,...extra})-1;};
  const triangles={};
  G.materials.forEach((M,m)=>{const p=[],q=[],x=[],deja=new Map();
    F.forEach((f,i)=>{if(f[3]!==m||!vues[i])return;for(let j=0;j<3;j++){const s=f[j]*3,k=[P[s],P[s+1],P[s+2],N[s],N[s+1],N[s+2]].map(v=>Math.round(v*2e3)).join();
      if(!deja.has(k)){deja.set(k,p.length/3);p.push(P[s],P[s+1],P[s+2]);q.push(N[s],N[s+1],N[s+2]);}x.push(deja.get(k));}});
    if(!x.length)return;triangles[M.name]=(triangles[M.name]||0)+x.length/3;const mi=[0,1,2].map(j=>Math.min(...p.filter((_,i)=>i%3===j))),ma=[0,1,2].map(j=>Math.max(...p.filter((_,i)=>i%3===j)));
    prims.push({attributes:{POSITION:poser(new Float32Array(p),"VEC3",34962,{min:mi,max:ma}),NORMAL:poser(new Float32Array(q),"VEC3",34962)},indices:poser(p.length<196608?new Uint16Array(x):new Uint32Array(x),"SCALAR",34963),material:m});});
  let json=Buffer.from(JSON.stringify({asset:{version:"2.0",generator:"sculta-3d, alleger.mjs"},scene:0,scenes:[{nodes:[0]}],nodes:[{name:nom,mesh:0}],meshes:[{name:nom,primitives:prims}],materials:G.materials,accessors:acc,bufferViews:vuesB,buffers:[{byteLength:o}],...(G.extensionsUsed?{extensionsUsed:G.extensionsUsed}:{})}));
  json=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,32)]);const corps=Buffer.concat(bufs),tete=Buffer.alloc(20),milieu=Buffer.alloc(8);
  tete.write("glTF");tete.writeUInt32LE(2,4);tete.writeUInt32LE(28+json.length+corps.length,8);tete.writeUInt32LE(json.length,12);tete.write("JSON",16);milieu.writeUInt32LE(corps.length,0);milieu.write("BIN\0",4);
  return{glb:Buffer.concat([tete,json,milieu,corps]),bilan:{avant:F.length,apres:Object.values(triangles).reduce((a,b)=>a+b,0),...triangles}};
}
