#!/bin/bash
# tile9.sh out.png f1..f9 — лист 3×3 (640×360)
o=$1; shift
args=(); fl=""; i=0
for f in "$@"; do args+=(-i "$f"); fl="$fl[$i]scale=640:360[v$i];"; i=$((i+1)); done
while [ $i -lt 9 ]; do args+=(-f lavfi -i color=c=black:s=640x360:d=1); fl="$fl[$i]scale=640:360[v$i];"; i=$((i+1)); done
ffmpeg -loglevel error -y "${args[@]}" -filter_complex "${fl}[v0][v1][v2]hstack=3[a];[v3][v4][v5]hstack=3[b];[v6][v7][v8]hstack=3[c];[a][b][c]vstack=3" -frames:v 1 "$o"
