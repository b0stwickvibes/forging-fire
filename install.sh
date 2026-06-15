#!/usr/bin/env bash
# Forging Fire installer — copies the engine + skills into ~/.claude
set -euo pipefail

SRC="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
DEST="${CLAUDE_HOME:-$HOME/.claude}"

echo "Installing Forging Fire into $DEST ..."
mkdir -p "$DEST/workflows" "$DEST/skills"

cp "$SRC/workflows/deep-swarm.js" "$DEST/workflows/deep-swarm.js"
cp -r "$SRC/skills/deep-swarm" "$DEST/skills/"
cp -r "$SRC/skills/deep-swarm-prime" "$DEST/skills/"

echo "Done. Installed:"
echo "  $DEST/workflows/deep-swarm.js"
echo "  $DEST/skills/deep-swarm/"
echo "  $DEST/skills/deep-swarm-prime/"
echo
echo "Next:"
echo "  1. Restart Claude Code so it discovers the new skills."
echo "  2. Make sure the agent names in your profile's expert_agents exist in YOUR Agent registry"
echo "     (mismatched names silently drop that gauntlet branch — see README)."
echo "  3. Try:  /deep-swarm-prime census   (safe, read-only)"
