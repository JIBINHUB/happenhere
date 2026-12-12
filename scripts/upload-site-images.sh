#!/usr/bin/env bash
# Copies the website's own photos (site-images/) into Leaf Storage, the brittix-images bucket, under site/.
# Usage: scripts/upload-site-images.sh --local    (the bucket `next dev` uses on this computer)
#        scripts/upload-site-images.sh --remote   (the live bucket; run with the Brittix Cloudflare login:
#        XDG_CONFIG_HOME="$HOME/.brittix-cloudflare" scripts/upload-site-images.sh --remote)
set -euo pipefail
cd "$(dirname "$0")/.."
where="${1:---local}"
find site-images -type f \( -name '*.jpg' -o -name '*.webp' -o -name '*.png' \) | sort | while read -r f; do
  key="site/${f#site-images/}"
  case "$f" in *.webp) type=image/webp ;; *.png) type=image/png ;; *) type=image/jpeg ;; esac
  npx wrangler r2 object put "brittix-images/$key" --file="$f" --content-type="$type" "$where" >/dev/null
  echo "$key"
done
