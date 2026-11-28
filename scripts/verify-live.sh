#!/bin/sh
# verify-live.sh <folder> <base-url> : every file in <folder> must byte-match what <base-url> serves.
set -u
FOLDER="$1"; BASE="${2%/}"
fail=0; total=0
cd "$FOLDER" || exit 1
find . -type f | sed 's|^\./||' | while read -r path; do
  url="$BASE/$path"; [ "$path" = "index.html" ] && url="$BASE/"
  lh=$(curl -sfSL --max-time 20 "$url" | sha256sum | cut -d' ' -f1)
  fh=$(sha256sum "$path" | cut -d' ' -f1)
  if [ "$lh" != "$fh" ]; then echo "MISMATCH $FOLDER/$path"; fi
done
echo "verify-live done for $FOLDER (any MISMATCH lines above mean live != folder)"
