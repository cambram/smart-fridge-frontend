#!/usr/bin/env bash
# Build the frontend here and copy dist/ to the Pi. The Pi never builds (1 GB RAM).
# Rerunning always ends in the same state: the new build is copied beside the live one, then swapped in.
# Backend deploy is separate: see SETUP_GUIDE "Everyday deploys".
set -euo pipefail
cd "$(dirname "$0")"

npm run build
ssh fridge 'rm -rf ~/fridge-web.new && mkdir ~/fridge-web.new'
scp -r dist/. fridge:~/fridge-web.new/
ssh fridge 'rm -rf ~/fridge-web.old; [ -d ~/fridge-web ] && mv ~/fridge-web ~/fridge-web.old; mv ~/fridge-web.new ~/fridge-web'
echo "Deployed to fridge:~/fridge-web (no restart needed)"
