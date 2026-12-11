#!/usr/bin/env bash
# Combine the landing page and both app builds into one static site:
#   _site/        landing page
#   _site/pms/    Tidewater PMS
#   _site/lms/    Front Desk Academy
# Run after `npm run build`.
set -euo pipefail
cd "$(dirname "$0")/.."
rm -rf _site
mkdir -p _site
cp -R site/. _site/
cp -R pms/dist _site/pms
cp -R lms/dist _site/lms
touch _site/.nojekyll
echo "Site assembled in _site/"
