#!/bin/bash
# ./faz.sh narracao.wav saida.mp4   (qualquer voz: gratuita ou ElevenLabs)
set -e; python3 voz.py "$1" narr.txt saida ${DRAMAS:-}; python3 -c "open('dados.js','w').write('const PAL='+open('saida/palavras.json').read())"
python3 ren.py sfx; python3 som.py; [ "$3" = quadros ] && { python3 ren.py q; python3 folha.py 40 10 190; exit; }
D=$(python3 -c "import json;print(json.load(open('saida/sfx.json'))['dur'])"); N=$(python3 -c "print(int($D*30))"); H=$((N/2))
python3 ren.py v 0 $H saida/a.mp4 & A=$!; python3 ren.py v $H $N saida/b.mp4 & B=$!; wait $A; wait $B
printf "file a.mp4\nfile b.mp4\n" > saida/l.txt; ffmpeg -y -v error -f concat -i saida/l.txt -c copy saida/v.mp4
MIX="[1:a]apad,asplit=3[v][k1][k2];[2:a]volume=0.42[m];[3:a]volume=0.6[e];[m][k1]sidechaincompress=threshold=0.035:ratio=5:attack=8:release=170[md];[e][k2]sidechaincompress=threshold=0.09:ratio=2.2:attack=4:release=90[ed];[md][ed][v]amix=inputs=3:normalize=0:duration=longest"
I="-i saida/v.mp4 -i saida/voz.wav -i saida/musica.wav -i saida/efeitos.wav"
G=$(ffmpeg -hide_banner $I -filter_complex "$MIX,ebur128[a]" -map "[a]" -t $D -f null - 2>&1 | grep "I:" | tail -1 | awk '{print -14-$2}')
ffmpeg -y -v error $I -filter_complex "$MIX,volume=${G}dB,alimiter=limit=0.86:level=0:attack=3:release=60[a]" -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 256k -ar 48000 -t $D -movflags +faststart "$2"; echo "ok $2 $D s"
