/* menu de prise de service */
import {gameState} from "./state.js";
import {$} from "./outils.js";
import {LIGNES,LIGNE_CHOISIE,changerLigne} from "./lignes.js";
import {RES} from "./city-trace.js";
import {ouvrirDialogue} from "./ui.js";
import {amb} from "./city-ambiance.js";
import {NORDS,OUESTS,PARCOURS,composer,choisirTrajet} from "./tram-service.js";

/* ---------- menu : prise de service → ligne → départ → rame ---------- */
gameState.enService=false;
function etape(n,premiere){
  const f=$("flotte");if(premiere!==undefined)f.dataset.debut=premiere;
  for(const d of f.querySelectorAll(".etape"))d.classList.toggle("voir",+d.dataset.e===n);
  f.dataset.etape=n;$("retour").hidden=n<=+f.dataset.debut;$("reprendre").hidden=!gameState.enService;f.scrollTop=0;
  if(f.open)f.querySelector(".etape.voir button:not(:disabled)").focus({preventScroll:true});
}
export function ouvrirMenu(n){etape(n,n);ouvrirDialogue("flotte");}
function marquerDepart(){for(const b of $("departs").children)b.classList.toggle("on",b.dataset.c===gameState.nord+"|"+gameState.ouest+"|"+gameState.sens);}
export function preparerMenu(){
  for(const l of LIGNES)if(!l.cachee){const b=document.createElement("button");b.disabled=!l.ouverte;b.dataset.l=l.n;
    b.innerHTML='<i style="background:'+l.couleur+'">'+l.n+'</i><span>'+l.nom+'</span>';
    b.onclick=()=>{if(l!==LIGNE_CHOISIE)return changerLigne(l.n);marquerDepart();etape(2);};$("lignes").appendChild(b);}
  for(const[N,O]of PARCOURS)for(const d of[1,2]){
    const cle=N+"|"+O+"|"+d,de=d===1?N:O,vers=d===1?O:N,b=document.createElement("button");b.dataset.c=cle;
    b.innerHTML='<b>'+de+' → '+vers+'</b><span>'+RES.h[de===N?N+"|"+O:O+"|"+N].length+' stations</span>';
    b.onclick=()=>{choisirTrajet(cle);gameState.enService=false;marquerDepart();etape(3);};$("departs").appendChild(b);}
  $("prise").onclick=()=>etape(1);
  $("retour").onclick=()=>etape(+$("flotte").dataset.etape-1);
  $("reprendre").onclick=()=>{gameState.enService=true;$("flotte").close();};
  $("fgo").onclick=()=>{amb.service();gameState.enService=true;$("flotte").close();};
  $("changer").onclick=()=>{$("panneau").close();ouvrirMenu(1);};
}
composer(NORDS[0],OUESTS[0]);
{const el=$('prochain');const aj=()=>{el.style.fontSize='';let f=parseFloat(getComputedStyle(el).fontSize);while(el.scrollWidth>el.clientWidth+1&&f>13)el.style.fontSize=(--f)+'px';};
new MutationObserver(aj).observe(el,{childList:true,characterData:true,subtree:true});addEventListener('resize',aj);}
