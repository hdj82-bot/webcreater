#!/usr/bin/env bash
# Rebuild every desktop parallax layer from the scene plates and the Sunburst "clean" edits.
#   scenes 1, 2, 4, 5: object cut out by diffing against work/sN_clean_raw.png  (mid layer)
#   scenes 0, 3:       desk-counter band along the bottom edge                  (near layer)
# Outputs WebP layers in assets/layers/. Run from the repository root: bash tools/build-layers.sh
set -euo pipefail
P=~/.claude/skills/nano-banana-parallax/scripts/layer_pipeline.mjs

# Scene 1: navy chair. Navy fabric is picked up by hue (B-R), warm wall bits next to its foot are
# dropped, the armrest outline is forced in, and the desk leg the edit drew is carried to the floor.
node tools/cutout.mjs --name s1 --orig work/s1_scene_raw.png --clean work/s1_clean_raw.png \
  --roi 1250,1150,2400,2160 --cool-min 3 --cool-roi 1300,1200,1985,2160 \
  --warm-max=-15 --warm-roi 1250,1780,1520,2160 --fill-diff-roi 1440,1900,1520,2160 \
  --add-poly "1555,2160 1565,2060 1590,1995 1640,1950 1700,1924 2150,1921 2210,1931 2250,1960 2268,2010 2272,2160 2213,2160 2213,2060 2203,2022 2180,2003 1660,2003 1630,2020 1615,2070 1608,2160"

# Scene 2: student and the blanket chair.
node tools/cutout.mjs --name s2 --orig work/s2_scene_raw.png --clean work/s2_clean_raw.png --roi 2350,480,3840,2160

# Scene 4: student with the phone (the phone screen HTML moves with this layer).
node tools/cutout.mjs --name s4 --orig work/s4_scene_raw.png --clean work/s4_clean_raw.png --roi 0,0,2100,2160

# Scene 5: professor and chair, limited to their silhouette so the wall shadow, books and laptop stay put.
node tools/cutout.mjs --name s5 --orig work/s5_scene_raw.png --clean work/s5_clean_raw.png --roi 450,330,2680,2160 \
  --roi-poly "1250,575 1360,570 1480,598 1585,648 1645,725 1665,830 1695,960 1695,1060 1712,1180 1722,1330 1702,1420 1762,1480 1832,1600 1950,1622 2150,1617 2280,1562 2400,1538 2472,1640 2502,1760 2602,1845 2625,2000 2612,2160 800,2160 805,1580 838,1540 950,1495 955,1340 995,1285 1035,1195 1025,1000 1035,820 1085,695 1148,630"

# Scenes 0 and 3: the desk counter along the bottom edge.
node tools/cut-band.mjs s0
node tools/cut-band.mjs s3

mkdir -p assets/layers
node "$P" export-base --src work/s0_scene_raw.png --out assets/layers/s0-scene-3840.webp
node "$P" clean-rgba  --src work/s0_near.png --bleed 196,168,138 --out assets/layers/s0-near-3840.webp
node "$P" export-base --src work/s1_bg.png --out assets/layers/s1-scene-3840.webp
node "$P" clean-rgba  --src work/s1_fg.png --bleed 40,40,48 --out assets/layers/s1-mid-3840.webp
node "$P" export-base --src work/s2_bg.png --out assets/layers/s2-scene-3840.webp
node "$P" clean-rgba  --src work/s2_fg.png --bleed 40,38,48 --out assets/layers/s2-mid-3840.webp
node "$P" export-base --src work/s3_scene_raw.png --out assets/layers/s3-scene-3840.webp
node "$P" clean-rgba  --src work/s3_near.png --bleed 196,168,138 --out assets/layers/s3-near-3840.webp
node "$P" export-base --src work/s4_bg.png --out assets/layers/s4-scene-3840.webp
node "$P" clean-rgba  --src work/s4_fg.png --bleed 60,50,45 --out assets/layers/s4-mid-3840.webp
node "$P" export-base --src work/s5_bg.png --out assets/layers/s5-scene-3840.webp
node "$P" clean-rgba  --src work/s5_fg.png --bleed 45,40,45 --out assets/layers/s5-mid-3840.webp
for f in s0-near s1-mid s2-mid s3-near s4-mid s5-mid; do
  echo "== $f"; node "$P" inspect-alpha --src "assets/layers/$f-3840.webp"
done
