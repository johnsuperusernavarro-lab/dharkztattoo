#!/bin/sh
# Captura las tomas 3D, dibuja los 1200 cuadros y arma el video. Necesita node con playwright, y ffmpeg.
set -e; cd "$(dirname "$0")"; mkdir -p f o
if [ "$1" != cuadros ]; then for g in "A F" "B C" "D G" "H"; do node captura.js $g & done; wait; fi
for i in 0 1 2 3; do node render.js $((i*300)) $((i*300+300)) & done; wait
ffmpeg -v error -y -framerate 60 -i o/%04d.jpg -f lavfi -i anullsrc=r=48000:cl=stereo -shortest -vf "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p" -c:v libx264 -preset fast -b:v 5600k -maxrate 11M -bufsize 16M -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 64k -movflags +faststart ../01-pruebatelo.mp4
