#!/usr/bin/env bash
# Build the phpMyAdmin theme folder dist/vellum from theme/, the upstream bootstrap theme and Vellum.
set -euo pipefail
cd "$(dirname "$0")/.."

out=dist/vellum
upstream=upstream/bootstrap-5.2.3
vellum=node_modules/@claude177/vellum/dist

# Files are overwritten in place, never the folder replaced: the preview bind-mounts dist/vellum.
mkdir -p "$out"/css/fonts "$out"/js "$out"/img "$out"/jquery build
node scripts/gen-icons.mjs "$upstream/scss/_icons.scss" > build/_icons-tinted.scss
node scripts/gen-scheme.mjs node_modules/@claude177/vellum/src/css/themes/dark.css "${DEFAULT_SCHEME:-dark}" > build/_scheme.scss
npx sass --no-source-map --quiet-deps \
  --silence-deprecation=import,global-builtin,color-functions,if-function \
  --load-path=node_modules --load-path="$upstream/scss" --load-path=build \
  theme/scss/bootstrap.scss:build/bootstrap.css theme/scss/pma.scss:build/pma.css theme/scss/vellum.scss:build/vellum.css
node scripts/recolor.mjs build/pma.css > build/pma.recolored.css
version=$(node -p "require('./theme/theme.json').version")
banner="/*! Vellum for phpMyAdmin $version, GPL-2.0-or-later, https://github.com/lp177/pma-vellum (see NOTICE). Includes Bootstrap v5.3.8 (https://getbootstrap.com/), Copyright 2011-2025 The Bootstrap Authors, MIT License. */"
# The banner follows @charset, which must stay the first rule.
{ head -n1 build/bootstrap.css; echo "$banner"; tail -n +2 build/bootstrap.css; cat build/pma.recolored.css build/vellum.css; } > "$out/css/theme.css"
npx rtlcss "$out/css/theme.css" "$out/css/theme.rtl.css" >/dev/null 2>&1

cp -r "$upstream/img/." "$out/img/"
cp -r "$upstream/jquery/." "$out/jquery/"
cp "$vellum"/fonts/*.woff2 "$out/css/fonts/"
cp "$vellum/vellum.js" enhancer/vellum-pma.js "$out/js/"
cp theme/theme.json LICENSE NOTICE "$out/"
if [[ -f theme/screen.png ]]; then cp theme/screen.png "$out/"; fi
echo "built $out ($(du -sh "$out/css/theme.css" | cut -f1) css)"
