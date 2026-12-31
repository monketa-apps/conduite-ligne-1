#!/bin/bash
# ./construire.sh <python avec bpy> <dossier de travail> <0|1|2> : rame, soufflets déformables, export .glb dans modeles/citadis
set -e -o pipefail
ici=$(cd "$(dirname "$0")" && pwd);outils=$ici/../../../.claude/skills/modele-rame-3d/scripts;n=(eco standard ultra);b=$2/citadis-${n[$3]}
[ -d "$ici/tex" ] || { mkdir "$ici/tex";"$1" "$ici/textures.py" "$ici"; }     # non versionnées : refaites à l'identique en 20 s
"$1" "$ici/rame.py" "$2" "$3"
"$1" "$outils/forme_courbe.py" "$b-droit.blend" "$ici/../rame.json" "$b.blend"
"$1" "$ici/../../tfs/source/exporter.py" "$b.blend" "$ici/../citadis-${n[$3]}.glb"
[ "$3" = 2 ] && "$1" "$ici/separer.py" "$ici/../citadis-ultra.glb" 4k || true
