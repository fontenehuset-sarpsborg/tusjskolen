#!/usr/bin/env bash
set -euo pipefail
site=https://fontenehuset-sarpsborg.github.io/tusjskolen
scratch=$(mktemp -d)
trap 'rm -rf "$scratch"' EXIT
model=$(node -p "require('./dist/models/latest.json').file")
for file in index.html tusjskolen.svg assets/app.js assets/ThreeScene.js assets/style.css lineart/original.webp models/latest.json "models/$model"; do
  for attempt in {1..12}; do
    if curl -fsSL --max-time 20 "$site/$file?build=${GITHUB_SHA:-local}-$attempt" -o "$scratch/download" &&
       cmp -s "$scratch/download" "dist/$file"; then
      echo "Verified $file"
      break
    fi
    if ((attempt == 12)); then echo "::error::Pages mismatch for $file"; exit 1; fi
    sleep 5
  done
done
