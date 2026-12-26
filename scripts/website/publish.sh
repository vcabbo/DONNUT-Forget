#!/bin/bash
# Put the website online: sends the built folder to the gh-pages branch, which GitHub Pages shows.
#   scripts/website/publish.sh [built folder]
set -e
cd "$(dirname "$0")/../.."
OUT=$(realpath "${1:-dist}")
test -f "$OUT/levels/index.html" || { echo "Run scripts/website/build.sh first."; exit 1; }
FROM=$(git rev-parse --short HEAD)
export GIT_INDEX_FILE=$(mktemp -u)
git --work-tree="$OUT" add -A -f .
TREE=$(git write-tree)
rm -f "$GIT_INDEX_FILE"; unset GIT_INDEX_FILE
git fetch -q origin gh-pages 2>/dev/null && PARENT="-p $(git rev-parse FETCH_HEAD)" || PARENT=""
COMMIT=$(echo "Website from $FROM" | git commit-tree "$TREE" $PARENT)
git push origin "$COMMIT:refs/heads/gh-pages"
