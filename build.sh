#!/bin/sh
# Packs addon/ into dist/zotero-fwci.xpi: the manifest at the root, the same bytes for the same files.
set -e
cd "$(dirname "$0")"
mkdir -p dist
rm -f dist/zotero-fwci.xpi
cd addon
find . -type f ! -name ".*" -exec touch -t 202601010000 {} +
find . -type f ! -name ".*" | LC_ALL=C sort | zip -X -q -9 ../dist/zotero-fwci.xpi -@
