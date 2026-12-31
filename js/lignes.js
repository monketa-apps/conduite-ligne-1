/* les lignes du jeu, ce qui est propre à chacune, et celle qui est choisie ; ce fichier n'importe rien */

/* parc : les rames dans l'ordre où l'on en voit passer
   vitesses : sections à limite particulière [de, à, marge (m), km/h], la première qui convient l'emporte ; vmax ailleurs
   manif : les deux stations entre lesquelles une manifestation peut barrer la voie */
export const LIGNES=[
  {n:1,couleur:"#007a45",nom:"Babinière / Beaujoire – Jamet / F. Mitterrand",ouverte:true,
    nords:["Babinière","Beaujoire"],ouests:["Jamet","François Mitterrand"],
    parc:["incentro","citadis","caf","citadis","tfs","citadis","incentro","citadis","citadis"],
    manif:["Gare Nord","Médiathèque"],
    vitesses:[["Manufacture","Médiathèque",40,30],["Haluchère - Batignolles","Landreau",0,70]],vmax:50},
  {n:2,couleur:"#e30613",nom:"Gare de Pont-Rousseau – Orvault Grand Val",ouverte:true,cachee:true,   // pas finie : hors du menu, jouable par l'adresse ?ligne=2 pour les essais ; retirer « cachee » pour la publier
    nords:["Gare de Pont-Rousseau"],ouests:["Orvault Grand Val"],
    parc:["tfs","incentro","tfs","caf","tfs","incentro","tfs"],
    manif:["Hôtel Dieu","50 Otages"],vitesses:[],vmax:50},   // ses limites, mètre par mètre, sont dans ses données (MONDE.vit)
  {n:3,couleur:"#2581c4",nom:"Bientôt",ouverte:false}];

/* l'adresse (?ligne=1) passe avant le dernier choix enregistré */
const ouverte=n=>LIGNES.find(l=>l.ouverte&&String(l.n)===n);
let garde=null;try{garde=localStorage.getItem("tram-ligne");}catch(e){}
export const LIGNE_CHOISIE=ouverte(new URLSearchParams(location.search).get("ligne"))||ouverte(garde)||LIGNES[0];
export const L1=LIGNE_CHOISIE.n===1;   // les lieux modelés à la main de la ligne 1 ne se construisent que pour elle

/* réglage propre à une ligne : la ligne 1 garde les noms d'origine */
export const cleLigne=nom=>L1?nom:nom+"-"+LIGNE_CHOISIE.n;

/* une seule ligne en mémoire à la fois : en changer recharge la page, qui rouvre le menu au choix du départ */
export function changerLigne(n){
  try{localStorage.setItem("tram-ligne",n);sessionStorage.setItem("tram-menu","2");}catch(e){}
  const u=new URL(location.href);u.searchParams.set("ligne",n);location.href=u;
}
