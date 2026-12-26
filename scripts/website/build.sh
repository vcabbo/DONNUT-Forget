#!/bin/bash
# Build the whole website: the app, and the page with all levels.
#   scripts/website/build.sh [folder on the web] [output folder]
# Then: scripts/website/publish.sh
set -e
cd "$(dirname "$0")/../.."
FOLDER=${1:-/DONNUT-Forget} # the same capital letters as the repository name on GitHub, or nothing is found
OUT=${2:-dist}
CI=1 WEBSITE_FOLDER=$FOLDER EXPO_PUBLIC_LEVELS_PAGE=1 npx expo export -p web --clear --output-dir "$OUT"
python3 scripts/website/finish.py "$OUT" "https://vcabbo.github.io$FOLDER"
