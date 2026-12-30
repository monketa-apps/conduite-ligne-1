/* node relever_scene.cjs <url locale> <sortie.json> [condition JS « scène prête »] [x0] [z0] : relève tous les maillages d'un jeu three.js en marche
   (sommets dans le monde moins x0 et z0, index, UV, couleurs de sommets, matières, textures PNG, une entrée par instance).
   Le jeu doit exposer ses scènes : dans une COPIE LOCALE de three.core, ajouter au constructeur de Scene « (globalThis.__sc??=[]).push(this); ». */
const {chromium}=require('playwright'),fs=require('fs');(async()=>{const[url,sortie,pret='true',ox=0,oz=0]=process.argv.slice(2);const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage({viewport:{width:320,height:200}});
await p.goto(url);await p.waitForFunction('globalThis.__sc&&('+pret+')',null,{timeout:80000});
const r=await p.evaluate(([ox,oz])=>{const out=[],mats={},s=__sc.at(-1);s.updateMatrixWorld(true);
const im=t=>{try{const i=t?.image;if(!i)return null;const c=document.createElement('canvas');c.width=Math.min(i.width,1024);c.height=Math.min(i.height,1024);c.getContext('2d').drawImage(i,0,0,c.width,c.height);return c.toDataURL('image/png')}catch(e){return 'ERR'+e}};
const w=(o,path,vis)=>{vis=vis&&o.visible;const P=path+'/'+(o.name||o.type[0]+(o.parent?o.parent.children.indexOf(o):0));
if(o.isMesh&&o.geometry?.attributes?.position){const e=o.matrixWorld.elements,a=o.geometry.attributes,n=a.position.count;const insts=o.isInstancedMesh?o.count:1;
for(let k=0;k<insts;k++){let M=o.matrixWorld;if(o.isInstancedMesh){const m=o.matrixWorld.clone();o.getMatrixAt(k,m);M=o.matrixWorld.clone().multiply(m)}
const v=o.position.clone(),mn=[1e9,1e9,1e9],mx=[-1e9,-1e9,-1e9],pos=[];for(let i=0;i<n;i++){v.fromBufferAttribute(a.position,i).applyMatrix4(M);const c=[v.x-ox,v.y,v.z-oz];pos.push(...c.map(x=>+x.toFixed(4)));for(let j=0;j<3;j++){mn[j]=Math.min(mn[j],c[j]);mx[j]=Math.max(mx[j],c[j])}}
const ml=Array.isArray(o.material)?o.material:[o.material];ml.forEach(m=>{if(!mats[m.uuid])mats[m.uuid]={type:m.type,name:m.name,c:m.color?.getHexString(),r:m.roughness,m:m.metalness,tr:m.transparent,op:m.opacity,side:m.side,vc:m.vertexColors,rep:m.map?.repeat?.toArray(),wrap:m.map?.wrapS,map:im(m.map),em:m.emissive?.getHexString()}});
out.push({P,vis,mn,mx,pos,idx:o.geometry.index?Array.from(o.geometry.index.array):null,uv:a.uv?Array.from(a.uv.array):null,col:a.color?[a.color.itemSize,...a.color.array]:null,mat:ml.map(m=>m.uuid),gr:o.geometry.groups,ud:Object.keys(o.userData),inst:insts>1?k:-1})}}
for(const c of o.children)w(c,P,vis)};w(s,'',true);return{out,mats}},[+ox,+oz]);
fs.writeFileSync(sortie,JSON.stringify(r));console.log(r.out.length,Object.keys(r.mats).length);await b.close()})()
