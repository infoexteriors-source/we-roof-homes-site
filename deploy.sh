#!/bin/zsh
# The only way to deploy weroofhomes.com (Tegora rule, 2026-12-10).
# Eric's GitHub repo must always match the live site, so this refuses to deploy
# anything that is not committed AND pushed to origin/main first.
set -e
cd "${0:A:h}"

if [[ -n "$(git status --porcelain)" ]]; then
  echo "STOP: uncommitted changes. Commit them first:"; git status --short | head -20; exit 1
fi
git fetch -q origin main
if [[ "$(git rev-parse HEAD)" != "$(git rev-parse origin/main)" ]]; then
  echo "STOP: this commit is not on Eric's GitHub main."
  echo "Push it first:  git push origin HEAD:main"; exit 1
fi

npm test
npx vinext build
T=$(npx wrangler auth token | tail -1 | tr -d '[:space:]')
CLOUDFLARE_API_TOKEN="$T" CLOUDFLARE_ACCOUNT_ID=05eb1f649b1c97655bf18c51ed9df442 npx vinext-cloudflare deploy
echo "Deployed $(git rev-parse --short HEAD) (same commit as GitHub main)."
