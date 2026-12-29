#!/bin/sh
# Captura las pantallas del sitio, dibuja los 1230 cuadros y arma el video. Necesita node con playwright, y ffmpeg.
set -e; cd "$(dirname "$0")"; mkdir -p pant o; node pantallas.js
for r in "0 308" "308 616" "616 924" "924 1230"; do node render.js $r & done; wait
ffmpeg -v error -y -framerate 60 -i o/%04d.jpg -f lavfi -i anullsrc=r=48000:cl=stereo -shortest -vf "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p" -c:v libx264 -preset fast -b:v 5600k -maxrate 11M -bufsize 16M -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 64k -movflags +faststart ../02-agenda-tu-cita.mp4
