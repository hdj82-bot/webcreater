#!/usr/bin/env bash
# Rebuild the page's scene plates (WebP) from the confirmed Sunburst photos in work/.
#   cover: plate + the desk-counter band along the bottom edge, which rises over the students
#   in / post / pre / cycle: plate only (the motion is in the projected screens and the diagram)
# Run from the repository root: bash tools/build-plates.sh
set -euo pipefail
P=~/.claude/skills/nano-banana-parallax/scripts/layer_pipeline.mjs
mkdir -p assets/layers

node "$P" export-base --src work/s0_scene_raw.png --out assets/layers/s0-scene-3840.webp
node tools/cut-band.mjs s0
node "$P" clean-rgba --src work/s0_near.png --bleed 196,168,138 --out assets/layers/s0-near-3840.webp

for s in in post pre cycle; do
  node "$P" export-base --src "work/${s}_scene_raw.png" --out "assets/layers/${s}-scene-3840.webp"
done
node tools/export-mobile.mjs s0 in post pre cycle
