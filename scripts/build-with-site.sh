#!/usr/bin/env bash
# One Netlify site for the public site AND Hugin (feature 004).
#
#   Netlify "Base directory":  the Hugin folder (e.g. cms)
#   Build command:             bash scripts/build-with-site.sh
#   Publish directory:         build
#
# Environment (Netlify UI):
#   HUGIN_BASE_PATH   where the CMS lives, e.g. /admin or /studio
#   SITE_DIR          the public site's folder, relative to Hugin (default ../site)
#   SITE_BUILD        its build command (default "npm run build")
#   SITE_OUTPUT       its output folder, relative to SITE_DIR (default dist)
set -euo pipefail

SITE_DIR="${SITE_DIR:-../site}"
SITE_BUILD="${SITE_BUILD:-npm run build}"
SITE_OUTPUT="${SITE_OUTPUT:-dist}"

if [ -z "${HUGIN_BASE_PATH:-}" ]; then
  echo "[hugin] HUGIN_BASE_PATH must be set (e.g. /admin) to share a domain with the site" >&2
  exit 1
fi

echo "[hugin] building Hugin under $HUGIN_BASE_PATH"
npm run build                      # → build/<base>/… + .netlify/v1 (function)
node scripts/scope-netlify-function.mjs

echo "[hugin] building the public site in $SITE_DIR"
( cd "$SITE_DIR" && npm ci && eval "$SITE_BUILD" )

echo "[hugin] merging $SITE_DIR/$SITE_OUTPUT into build/"
cp -R "$SITE_DIR/$SITE_OUTPUT/." build/
