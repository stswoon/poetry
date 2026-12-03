#!/bin/bash
# dense.sh name "t1,t2,…" crop(w:h:x:y) — ряд кадров, обрезка вокруг героев, лист 4 колонки
cd "$(dirname "$0")"
n=$1; times=$2; crop=$3
npx hyperframes@0.8.204 snapshot --at "$times" >/dev/null 2>&1
d=$(ls -td .hyperframes/artifacts/snapshots/*/ | head -1)
mkdir -p probe/dense; rm -f probe/dense/${n}_*.png
nt=$(echo "$times" | tr "," "\n" | wc -l); i=0; for f in $(ls "$d"frame-*.png | head -n $nt); do ffmpeg -loglevel error -y -i "$f" -vf "crop=$crop,scale=640:-2,drawtext=text='%{eif\:$i\:d}':x=8:y=8:fontsize=28:fontcolor=red" probe/dense/${n}_$(printf %02d $i).png 2>/dev/null || ffmpeg -loglevel error -y -i "$f" -vf "crop=$crop,scale=640:-2" probe/dense/${n}_$(printf %02d $i).png; i=$((i+1)); done
ffmpeg -loglevel error -y -pattern_type glob -i "probe/dense/${n}_*.png" -vf "tile=4x$(( (i+3)/4 ))" probe/dense/${n}_sheet.png
echo "probe/dense/${n}_sheet.png ($i)"
