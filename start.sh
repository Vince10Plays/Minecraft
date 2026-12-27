#!/usr/bin/env bash
set -euo pipefail
PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$PROJECT_DIR"
PORT="${PORT:-3000}"
DIST_DIR="$PROJECT_DIR/dist"
DEPLOYMENT_DIR="${OPENCODE_WEB_DIR:-/home/runner/work/_temp/omgithub-web}"
DEPLOYMENT_FILE="$DEPLOYMENT_DIR/deployment-output.json"

/usr/bin/time -p mkdir -p "$DIST_DIR" "$DEPLOYMENT_DIR"
/usr/bin/time -p rm -f "$DIST_DIR/index.html" "$DIST_DIR/styles.css" "$DIST_DIR/game.js"
/usr/bin/time -p cp "$PROJECT_DIR/index.html" "$PROJECT_DIR/styles.css" "$PROJECT_DIR/game.js" "$DIST_DIR/"
/usr/bin/time -p node -e 'const fs=require("fs"); const data={project:process.argv[1],directory:process.argv[2]}; fs.writeFileSync(process.argv[3], JSON.stringify(data))' "$PROJECT_DIR" "$DIST_DIR" "$DEPLOYMENT_FILE"
# This game has no third-party dependencies; its static build is the source assets copied above.
cd "$DIST_DIR"
exec /usr/bin/time -p python3 -m http.server "$PORT" --bind 0.0.0.0
