/* relief du terrain (ligne 2) : modèle numérique de terrain de Nantes Métropole, préparé par outils/sol.py.
   Le jeu entier (conduite, circulation, ombres, commandes) reste calculé sur un monde plat ; la carte graphique monte ou descend
   chaque point, au dessin, de la hauteur du terrain sous lui. Sans données d'altitude (ligne 1), rien n'est touché. */
import {THREE,T} from "./outils.js";
import {LIEUX} from "./donnees.js";

const R=LIEUX.altitudes||null;
export const RELIEF=!!R;
const H=R&&new Float32Array(R.nx*R.nz);
if(R){let v=0;R.d.forEach((d,i)=>{v+=d;H[i]=R.base+v/20;});R.d=null;}
const borne=(v,n)=>Math.max(0,Math.min(n-1.0001,v));
/* deux triangles par case, comme les sols recoupés ci-dessous : deux couches posées l'une sur l'autre restent parallèles */
export function altitude(x,z){
  if(!R)return 0;
  const u=borne((x-R.x)/R.pas,R.nx),v=borne((z-R.z)/R.pas,R.nz),i=Math.floor(u),j=Math.floor(v),k=j*R.nx+i,p=u-i,q=v-j,a=H[k],d=H[k+R.nx+1];
  return p>=q?a+p*(H[k+1]-a)+q*(d-H[k+1]):a+q*(H[k+R.nx]-a)+p*(d-H[k+R.nx]);
}
/* socle d'un bâtiment : ses étages restent de niveau, à la hauteur h ; null ailleurs. net : y se compte depuis ce niveau, même au pied (js/facades.js) */
export const SOCLE={h:null,net:false};

/* recoupe un triangle de sol le long des plis du terrain ; un sommet : [x, y, z, u, v] */
const FAMILLES=R&&[p=>(p[0]-R.x)/R.pas,p=>(p[2]-R.z)/R.pas,p=>(p[0]-R.x-p[2]+R.z)/R.pas],BORNES=R&&[[0,R.nx-1],[0,R.nz-1],[1-R.nz,R.nx-1]];
export function decouper(tri,sortie){
  let lots=[tri];
  for(let n=0;n<3;n++){const f=FAMILLES[n],[min,max]=BORNES[n],suite=[];
    for(let r of lots){
      let g=r.map(f),k=Math.max(min,Math.ceil(Math.min(...g)+1e-5));const fin=Math.min(max,Math.floor(Math.max(...g)-1e-5));
      for(;k<=fin;k++){const avant=[],apres=[];
        for(let i=0;i<r.length;i++){const j=(i+1)%r.length,a=r[i],b=r[j],u=g[i]-k,v=g[j]-k;
          if(u<=0)avant.push(a);if(u>=0)apres.push(a);
          if(u*v<0){const t=u/(u-v),m=a.map((c,q)=>c+(b[q]-c)*t);avant.push(m);apres.push(m);}}
        if(avant.length>2)suite.push(avant);
        r=apres;g=r.map(f);if(r.length<3)break;}
      if(r.length>2)suite.push(r);}
    lots=suite;}
  for(const r of lots)for(let i=2;i<r.length;i++)sortie(r[0],r[i-1],r[i]);
}

/* incline la caméra comme le tram qui la porte, le temps d'une image ; rend de quoi la redresser */
const avant=new THREE.Vector3();
export function pencher(c){
  if(!R)return()=>{};
  c.updateMatrixWorld();const garde=c.quaternion.clone(),e=c.matrixWorld.elements,x=e[12],z=e[14];avant.set(-e[8],0,-e[10]).normalize();
  const D=8,pente=(u,v)=>(altitude(x+u*D,z+v*D)-altitude(x-u*D,z-v*D))/(2*D);
  c.rotateX(Math.atan(pente(avant.x,avant.z)));c.rotateZ(Math.atan(pente(-avant.z,avant.x)));c.updateMatrixWorld();
  return()=>{c.quaternion.copy(garde);c.updateMatrixWorld();};
}

if(R){
  const t=new THREE.DataTexture(H,R.nx,R.nz,THREE.RedFormat,THREE.FloatType);t.needsUpdate=true;
  const sousCamera=T.uniform(0).setGroup(T.renderGroup).onRenderUpdate(({camera:c},n)=>{n.value=altitude(c.matrixWorld.elements[12],c.matrixWorld.elements[14]);});
  const lire=(i,j)=>T.textureLoad(t,T.ivec2(i,j)).x;
  const hauteur=T.Fn(([p])=>{
    const g=p.sub(T.vec2(R.x,R.z)).div(R.pas).clamp(T.vec2(0),T.vec2(R.nx-1.0001,R.nz-1.0001)).toVar(),c=g.floor().toVar(),f=g.sub(c).toVar(),i=T.int(c.x).toVar(),j=T.int(c.y).toVar(),bas=f.x.greaterThanEqual(f.y).toVar();
    const a=lire(i,j).toVar(),d=lire(i.add(1),j.add(1)),m=lire(T.select(bas,i.add(1),i),T.select(bas,j,j.add(1))).toVar(),u=f.x.max(f.y),v=f.x.min(f.y);
    return a.add(u.mul(m.sub(a))).add(v.mul(d.sub(m)));
  });
  /* les ombres se calculent à plat (caméra orthographique du soleil) ; le ciel ne bouge pas */
  for(const C of[THREE.NodeMaterial,THREE.SpriteNodeMaterial,THREE.PointsNodeMaterial]){
    const plat=C.prototype.setupPositionView,vec4=C===THREE.SpriteNodeMaterial;
    C.prototype.setupPositionView=function(b){
      const v=plat.call(this,b);if(b.camera.isOrthographicCamera||this.userData.plat)return v;
      const monde=T.modelWorldMatrix.mul(T.vec4(vec4&&!this.positionNode?T.vec3(0):T.positionLocal,1)),h=T.cameraViewMatrix.mul(T.vec4(0,hauteur(monde.xz).sub(sousCamera),0,0));
      return vec4?v.add(h):v.add(h.xyz);
    };
  }
}
