#!/usr/bin/env bash
# 시각 회귀 + 렌더링 DOM 감사 실행 — CI 관문과 같은 Playwright 컨테이너 이미지(mcr.microsoft.com/playwright)
# 에서 렌더링해야 로컬과 CI의 픽셀이 일치한다. 사용법:
#   cd apps/web && bun run test:visual            비교 모드
#   cd apps/web && bun run test:visual:update     베이스라인 재생성(--update-snapshots)
# 요구사항: 호스트 bun(빌드), docker(정적 서버 및 스크린샷 촬영).
set -euo pipefail

root="$(cd "$(dirname "$0")/../../.." && pwd)"
image="mcr.microsoft.com/playwright:v1.65.1-noble"
mode="test"
if [ "${1:-}" = "--update" ]; then
  mode="test --update-snapshots"
fi

cd "$root"
bun install --frozen-lockfile

echo "== 웹 정적 export 빌드 =="
(cd apps/web && bun x next build)

echo "== Playwright 컨테이너에서 ${mode} 실행 =="
docker run --rm --user "$(id -u):$(id -g)" -e HOME=/tmp \
  -v "$root":/repo -w /repo/apps/web \
  "$image" \
  node ../../node_modules/@playwright/test/cli.js ${mode}
