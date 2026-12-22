#!/usr/bin/env bash
# One-command install of the read-only `wf-check` CLI (no server, Docker,
# npm install, LLM key or vault migration required — only Node.js >= 18).
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
PREFIX="${1:-${HOME}/.local/bin}"
TARGET="${PREFIX}/wf-check"

if ! command -v node >/dev/null 2>&1; then
  echo "ERROR: Node.js >= 18 is required to run wf-check." >&2
  exit 1
fi

mkdir -p "${PREFIX}"
cat > "${TARGET}" <<EOF
#!/usr/bin/env bash
exec node "${REPO_ROOT}/bin/wf-check.mjs" "\$@"
EOF
chmod +x "${TARGET}"
echo "Installed: ${TARGET}"
echo "Run: wf-check /path/to/your/obsidian-vault"
case ":${PATH}:" in
  *":${PREFIX}:"*) ;;
  *) echo "Hint: add ${PREFIX} to PATH (export PATH=\"${PREFIX}:\$PATH\")" ;;
esac
