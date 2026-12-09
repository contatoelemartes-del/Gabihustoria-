#!/usr/bin/env bash
# Monta o vídeo de divulgação de "Sob Vigilância" (9:16, 45s) a partir de
# cenas/cena1.png ... cena6.png e audio/n1.mp3 ... n6.mp3.
# Cena que ainda não tem imagem vira um cartão "aguardando imagem".
# Uso: ./montar.sh   ->  gera sob-vigilancia-tiktok.mp4
set -euo pipefail
cd "$(dirname "$0")"

W=1080; H=1920; FPS=30
SERIF=/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf
SANS=/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT

# duração (s) de cada cena: 1..6, e 7 = título
DUR=(0 6 8 8 8 6 6 3)

# Movimento de câmera de cada cena (expressões do zoompan; N = nº de quadros)
# 1: desce do céu  2-4: aproximação lenta  5: foto congelada  6: sobe até a janela
ZOOM=(0 "1.45-0.3*on/N" "1.05+0.10*on/N" "1.05+0.10*on/N" "1.15+0.12*on/N" "1.08+0.04*on/N" "1.25-0.10*on/N")
YPOS=(0 "(ih-ih/zoom)*on/N" "ih/2-ih/zoom/2" "ih/2-ih/zoom/2" "ih/2-ih/zoom/2" "ih/2-ih/zoom/2" "(ih-ih/zoom)*(1-on/N)")

for i in 1 2 3 4 5 6; do
  d=${DUR[$i]}; n=$((d*FPS))
  img=cenas/cena$i.png
  if [[ ! -f $img ]]; then
    ffmpeg -v error -y -f lavfi -i "color=c=0x2b2420:s=${W}x${H}" -frames:v 1 \
      -vf "drawtext=fontfile=$SANS:text='Cena $i':fontcolor=white@0.8:fontsize=90:x=(w-text_w)/2:y=h/2-120,drawtext=fontfile=$SANS:text='aguardando imagem':fontcolor=white@0.5:fontsize=50:x=(w-text_w)/2:y=h/2" \
      "$TMP/ph$i.png"
    img=$TMP/ph$i.png
  fi
  vf="scale=$((W*2)):$((H*2)):force_original_aspect_ratio=increase,crop=$((W*2)):$((H*2)),"
  vf+="zoompan=z='${ZOOM[$i]//N/$n}':x='iw/2-iw/zoom/2':y='${YPOS[$i]//N/$n}':d=$n:s=${W}x${H}:fps=$FPS,"
  vf+="fade=in:st=0:d=0.4,fade=out:st=$(echo "$d-0.4" | bc):d=0.4"
  if [[ $i == 5 ]]; then   # flash da câmera descartável
    vf="${vf/fade=in:st=0:d=0.4/fade=in:st=0:d=0.5:color=white}"
  fi
  ffmpeg -v error -y -i "$img" -vf "$vf,format=yuv420p" -r $FPS "$TMP/c$i.mp4"
done

# neve caindo na cena 6 (Boston)
python3 - "$TMP/snow.png" $W $H <<'PY'
import random, sys
from PIL import Image, ImageDraw, ImageFilter
out, w, h = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
random.seed(7)
img = Image.new("RGB", (w, h), "black")
d = ImageDraw.Draw(img)
for _ in range(420):
    x, y, r = random.uniform(0, w), random.uniform(0, h), random.choice([2, 3, 3, 4, 5, 7])
    v = random.randint(150, 255)
    d.ellipse((x - r, y - r, x + r, y + r), fill=(v, v, v))
img.filter(ImageFilter.GaussianBlur(1.6)).save(out)
PY
ffmpeg -v error -y -i "$TMP/c6.mp4" -loop 1 -i "$TMP/snow.png" -filter_complex \
  "[1:v]scroll=vertical=-0.0016,crop=$W:$H:0:0,format=gbrp[s];[0:v]format=gbrp[b];[b][s]blend=all_mode=screen:shortest=1,format=yuv420p" \
  -t ${DUR[6]} -r $FPS "$TMP/c6s.mp4"
mv "$TMP/c6s.mp4" "$TMP/c6.mp4"

# cena 7: título
ffmpeg -v error -y -f lavfi -i "color=c=black:s=${W}x${H}:d=${DUR[7]}" -vf \
  "drawtext=fontfile=$SERIF:text='SOB VIGILÂNCIA':fontcolor=white:fontsize=112:x=(w-text_w)/2:y=h/2-110,\
drawtext=fontfile=$SERIF:text='Ela nunca soube da promessa.':fontcolor=white@0.85:fontsize=50:x=(w-text_w)/2:y=h/2+40,\
fade=in:st=0:d=0.8,format=yuv420p" -r $FPS "$TMP/c7.mp4"

: > "$TMP/list.txt"
for i in 1 2 3 4 5 6 7; do echo "file '$TMP/c$i.mp4'" >> "$TMP/list.txt"; done
ffmpeg -v error -y -f concat -safe 0 -i "$TMP/list.txt" -c copy "$TMP/video.mp4"

# Legendas: início, fim, texto (\n quebra a linha)
SUBS=(
  "1.0|4.4|Governador Valadares, 2006."
  "7.5|10.8|Ela tinha seis anos\nquando caiu na lama."
  "15.5|19.2|Ele tinha onze quando\napanhou no lugar dela."
  "23.5|24.9|— Doeu?"
  "25.1|26.0|— Não."
  "26.0|28.4|— Mentiroso."
  "31.5|35.0|Naquele dia,\nele fez uma promessa."
  "37.0|41.4|Vinte anos depois,\nele ainda cumpre."
)
dt=""; k=0
for s in "${SUBS[@]}"; do
  IFS='|' read -r a b t <<< "$s"
  printf '%b' "$t" > "$TMP/sub$k.txt"
  dt+="drawtext=fontfile=$SANS:textfile=$TMP/sub$k.txt:text_align=C:fontcolor=white:fontsize=62:line_spacing=14:"
  dt+="borderw=5:bordercolor=black@0.85:x=(w-text_w)/2:y=h*0.70:enable='between(t,$a,$b)',"
  k=$((k+1))
done
dt=${dt%,}

# Narração: cada fala no seu tempo (ms)
STARTS=(1000 7500 15500 23500 31500 37000)
af=""; mix=""
for i in 0 1 2 3 4 5; do
  af+="[$((i+1)):a]adelay=${STARTS[$i]}|${STARTS[$i]}[a$i];"; mix+="[a$i]"
done
ffmpeg -v error -y -i "$TMP/video.mp4" \
  -i audio/n1.mp3 -i audio/n2.mp3 -i audio/n3.mp3 -i audio/n4.mp3 -i audio/n5.mp3 -i audio/n6.mp3 \
  -filter_complex "${af}${mix}amix=inputs=6:normalize=0,apad[aout];[0:v]$dt[vout]" \
  -map "[vout]" -map "[aout]" -t 45 -c:v libx264 -preset medium -crf 19 -pix_fmt yuv420p \
  -c:a aac -b:a 192k -movflags +faststart sob-vigilancia-tiktok.mp4
echo "Pronto: $(pwd)/sob-vigilancia-tiktok.mp4"
