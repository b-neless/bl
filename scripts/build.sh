#!/usr/bin/env bash
# Build BL: type-check, bundle the web app, then (optionally) the Windows launcher.
set -euo pipefail
cd "$(dirname "$0")/.."
ESBUILD="${ESBUILD:-node_modules/esbuild/bin/esbuild}"
VERSION="$(node -p "require('./package.json').version")"
TSC="${TSC:-tsc}"
PY="$(command -v python3 || command -v python)"
echo "== type-check"; $TSC -p tsconfig.json --noEmit
echo "== bundle web app"
rm -rf dist/web && mkdir -p dist/web
"$ESBUILD" src/ui/main.ts --bundle --format=esm --target=es2022 --minify --sourcemap=linked --legal-comments=none --define:BL_VERSION="\"$VERSION\"" --outfile=dist/web/app.js
cp web/index.html web/styles.css web/icon.svg web/icon-256.png dist/web/
if [[ "${1:-web}" == "all" ]]; then
  echo "== Windows launcher"
  rm -rf launcher/app && mkdir -p launcher/app && cp dist/web/index.html dist/web/styles.css dist/web/icon.svg dist/web/icon-256.png dist/web/app.js launcher/app/
  node scripts/make-resources.mjs "$VERSION"
  mkdir -p dist/win
  # Game builds (no installer code) and the installer build (-tags installer).
  # Symbols are kept (no -s -w): stripped Go GUI binaries are a common antivirus false-positive trigger.
  LDF="-H windowsgui -X main.version=$VERSION"
  ( cd launcher
    for ARCH in amd64 arm64; do
      SUF=""; [[ "$ARCH" == arm64 ]] && SUF="-arm64"
      GOOS=windows GOARCH=$ARCH CGO_ENABLED=0 go build -trimpath -buildvcs=false -ldflags "$LDF" -o "../dist/win/BL$SUF.exe" .
      GOOS=windows GOARCH=$ARCH CGO_ENABLED=0 go build -trimpath -buildvcs=false -tags installer -ldflags "$LDF" -o "../dist/win/BL-Setup$SUF.exe" .
      cp "../dist/win/BL$SUF.exe" "../dist/win/BL-Portable$SUF.exe"
    done
    CGO_ENABLED=0 go build -trimpath -buildvcs=false -o ../dist/bl-linux . )
  ( cd dist/win && sha256sum *.exe > SHA256SUMS.txt )
  "$PY" scripts/inspect-pe.py dist/win/BL.exe
  ls -la dist/win
fi
echo "== done"
