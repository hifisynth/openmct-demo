#!/usr/bin/env bash
# Build the instrumented Open MCT demo by cloning scottbell/openmct-quickstart at
# a pinned commit and layering HiFiSynth's Grafana instrumentation on top.
# We overlay (not vendor) so the upstream app stays updatable and we own only the
# telemetry additions.
set -euo pipefail
cd "$(dirname "$0")"

UPSTREAM_REPO="https://github.com/scottbell/openmct-quickstart.git"
UPSTREAM_SHA="$(cat .upstream-sha)"
DEST="${1:-openmct-quickstart}"

if [ -e "$DEST" ]; then
  echo "error: '$DEST' already exists — remove it or pass a different target dir." >&2
  exit 1
fi

echo "▶ cloning $UPSTREAM_REPO"
git clone "$UPSTREAM_REPO" "$DEST"
echo "▶ pinning to $UPSTREAM_SHA"
git -C "$DEST" fetch --depth 1 origin "$UPSTREAM_SHA" 2>/dev/null || true
git -C "$DEST" checkout -q "$UPSTREAM_SHA" 2>/dev/null || \
  echo "  (pinned SHA unavailable — continuing on default branch; patch may need --3way)"

echo "▶ copying overlay files (observability/, k6/)"
cp -r overlay/. "$DEST"/

echo "▶ applying instrumentation patch (index.html, docker-compose.yml, yamcs/Dockerfile, apache conf)"
PATCH="$PWD/patches/instrumentation.patch"
if git -C "$DEST" apply --3way "$PATCH" 2>/dev/null; then
  echo "  patch applied cleanly"
else
  echo "  git apply failed; trying patch(1) fallback"
  ( cd "$DEST" && patch -p1 < "$PATCH" )
fi

cat <<EOF

✓ Instrumented Open MCT ready in ./$DEST

  cd $DEST
  docker compose up --build

Then:
  Open MCT   http://localhost:8040   (login testuser / NasaIsCool!)
  Grafana    http://localhost:3000   → "Open MCT — Telemetry (RED + Frontend + Logs)"

See README.md for how this feeds the HiFiSynth loop.
EOF
