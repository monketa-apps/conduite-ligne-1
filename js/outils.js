/* outils communs : Three.js préparé, attente pendant le chargement, raccourcis */

/* rend la main au navigateur entre deux étapes de construction */
export const souffle=(part,texte)=>{const b=document.getElementById("chbarre"),t=document.getElementById("chtexte");if(b)b.style.width=part+"%";if(t&&texte)t.textContent=texte;
  if(part>3&&performance.now()-souffle.t<80)return;
  return new Promise(r=>{let fait=false;const fin=()=>{if(fait)return;fait=true;souffle.t=performance.now();r();};setTimeout(fin,60);requestAnimationFrame(()=>setTimeout(fin,0));});};
await souffle(3);
/* three r188 : copie modifiable du module ; couleurs non converties, comme en r128 */
export const THREE=Object.assign({},await import("three"));
export const T=THREE.TSL;
/* réglages communs à toute la scène : renvoyés à chaque image (sinon le décor immobile garde les anciennes valeurs) */
export const reglage=(v,type)=>T.uniform(v,type).setGroup(T.renderGroup);
THREE.ColorManagement.enabled=false;
/* les lots d'objets répétés sont écartés d'après la sphère de leur géométrie (voir borner), pas d'une sphère calculée une fois */
{const Lot=THREE.InstancedMesh;THREE.InstancedMesh=class extends Lot{constructor(...a){super(...a);this.boundingSphere=undefined;}};}
export const $=id=>document.getElementById(id);
export const V=(x,y,z)=>new THREE.Vector3(x,y,z);
let graine=7;export const alea=()=>(graine=(graine*16807)%2147483647)/2147483647;
