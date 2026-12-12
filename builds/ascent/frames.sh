#!/bin/zsh
# Cut each source/clips/0N.mp4 into WebP frames at 1440px (frames/0N/f_001.webp ...) and write frames/manifest.json with real counts
set -euo pipefail
cd "${0:A:h}"
for clip in source/clips/*.mp4; do
  n=${clip:t:r}; out=frames/$n; tmp=$(mktemp -d)
  ffmpeg -nostdin -loglevel error -y -i "$clip" -vf "fps=24,scale=1440:-2" -frames:v 145 "$tmp/f_%03d.png"
  mkdir -p "$out"; for f in "$tmp"/f_*.png; do cwebp -quiet -q 72 "$f" -o "$out/${f:t:r}.webp"; done
  rm -rf "$tmp"; count=$(ls "$out" | wc -l | tr -d ' ')
  echo "$n: $count frames, $(du -sh "$out" | cut -f1)"; (( count >= 96 )) || echo "WARN $n has only $count frames (clip under 4s?)"
done
# manifest: {"01": 120, ...}
print -n '{' > frames/manifest.json; first=1
for d in frames/*(/); do (( first )) || print -n ',' >> frames/manifest.json; first=0; print -n "\"${d:t}\": $(ls $d | wc -l | tr -d ' ')" >> frames/manifest.json; done
print '}' >> frames/manifest.json; cat frames/manifest.json
