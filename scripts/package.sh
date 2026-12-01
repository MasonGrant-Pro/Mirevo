#!/bin/sh
# Builds dist/mirevo-<version>.zip for the Chrome Web Store: only the files the
# extension needs, without the manifest's key (the store refuses one).
# To keep Mirevo's ID, the very first upload must also carry the private key:
#   scripts/package.sh --first-upload   (writes to ~/.mirevo, never into the repo)
set -eu
cd "$(dirname "$0")/.."
version=$(sed -n 's/.*"version": "\(.*\)".*/\1/p' manifest.json)
work=$(mktemp -d)
cp -R newtab.html help.html background.js css js icons "$work"
find "$work" -name .DS_Store -delete
grep -v '^  "key":' manifest.json > "$work/manifest.json"
mkdir -p dist
out="$PWD/dist/mirevo-$version.zip"
if [ "${1:-}" = "--first-upload" ]; then
  out="$HOME/.mirevo/mirevo-$version-first-upload-PRIVATE.zip"
  cp "$HOME/.mirevo/extension-key.pem" "$work/key.pem"
fi
[ ! -e "$out" ] || { echo "Already there, move it first: $out"; exit 1; }
(cd "$work" && zip -qrX "$out" .)
[ "${1:-}" != "--first-upload" ] || chmod 600 "$out"
rm -f "$work/key.pem"
echo "$out"
