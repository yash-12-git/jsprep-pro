#!/bin/sh
# Renders the cheat sheets' print view to public/*-interview-cheatsheet.pdf,
# which the "Download PDF" buttons link to. Run it with the dev server up
# (yarn dev) after editing a cheat sheet, and commit the PDFs.
#
#   sh scripts/render-cheatsheet-pdfs.sh [base url, default http://localhost:3000]

cd "$(dirname "$0")/.." || exit 1
BASE="${1:-http://localhost:3000}"
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
PROFILE="$(mktemp -d)"   # a throwaway profile, so your own Chrome isn't touched

for name in javascript react; do
  "$CHROME" --headless=new --disable-gpu --no-first-run --user-data-dir="$PROFILE" \
    --virtual-time-budget=15000 --no-pdf-header-footer \
    --print-to-pdf="public/$name-interview-cheatsheet.pdf" \
    "$BASE/$name-interview-cheatsheet" 2>/dev/null
  echo "public/$name-interview-cheatsheet.pdf"
done
rm -rf "$PROFILE"
