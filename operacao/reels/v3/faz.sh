#!/bin/bash
# filme completo: ./faz.sh saida.mp4   (antes: voz.py e planos.py)
set -e; npx esbuild src.js --bundle --minify --outfile=filme.js --log-level=error; python3 planos.py; python3 render.py sfx; python3 som.py
D=$(python3 -c "import json;print(json.load(open('saida/sfx.json'))['dur'])"); N=$(python3 -c "print(int($D*30))"); H=$((N/2))
if [ "$2" != "som" ]; then python3 render.py video 0 $H saida/a.mp4 & A=$!; python3 render.py video $H $N saida/b.mp4 & B=$!; wait $A; wait $B
printf "file a.mp4\nfile b.mp4\n" > saida/l.txt; ffmpeg -y -v error -f concat -i saida/l.txt -c copy saida/v.mp4; fi
MIX="[1:a]apad,asplit=3[v][k1][k2];[2:a]volume=0.5[m];[3:a]volume=0.62[e];[m][k1]sidechaincompress=threshold=0.035:ratio=5:attack=8:release=170[md];[e][k2]sidechaincompress=threshold=0.09:ratio=2.2:attack=4:release=90[ed];[md][ed][v]amix=inputs=3:normalize=0:duration=longest"
A="-i saida/v.mp4 -i saida/voz.wav -i saida/musica.wav -i saida/efeitos.wav"
G=$(ffmpeg -hide_banner $A -filter_complex "$MIX,ebur128[a]" -map "[a]" -t $D -f null - 2>&1 | grep "I:" | tail -1 | awk '{print -14-$2}')
ffmpeg -y -v error $A -filter_complex "$MIX,volume=${G}dB,alimiter=limit=0.86:level=0:attack=3:release=60[a]" -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 256k -ar 48000 -t $D -movflags +faststart "$1"; echo "ok $1 ganho $G"
