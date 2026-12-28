#!/usr/bin/env bash
# Owner operation for a new, already-public project. Skip existing rules.
set -euo pipefail
repo=${1:?Provide the exact owner/repo}
[[ "$repo" =~ ^[a-zA-Z0-9-]+/[A-Za-z0-9_.-]+$ ]]
[[ "$(gh api "repos/$repo" --jq '.visibility')" == public ]]
[[ "$(gh api "repos/$repo" --jq '.permissions.admin')" == true ]]
gh repo edit "$repo" --enable-issues --enable-discussions --enable-squash-merge
gh api -X PUT "repos/$repo/vulnerability-alerts"
gh api -X PUT "repos/$repo/private-vulnerability-reporting"
if ! gh api "repos/$repo/pages" --silent 2>/dev/null;then
 gh api -X POST "repos/$repo/pages" -f build_type=workflow --silent
fi
[[ "$(gh api "repos/$repo/pages" --jq '.build_type')" == workflow ]] || exit 1
gh variable set GUIDA_PAGES --repo "$repo" --body enabled
if [[ "$(gh api "repos/$repo/branches/main" --jq '.protected')" == false ]];then
 gh api -X PUT "repos/$repo/branches/main/protection" --silent --input - <<'JSON'
{"required_status_checks":{"strict":true,"contexts":["Course, web and MCP","Android checks and packages"]},"enforce_admins":true,"required_pull_request_reviews":null,"restrictions":null,"allow_force_pushes":false,"allow_deletions":false}
JSON
fi
gh api "repos/$repo/pages" --jq '{html_url,build_type,status}'
