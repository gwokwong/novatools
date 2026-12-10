#!/usr/bin/env bash
set -euo pipefail

project_dir="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$project_dir"

if ! command -v docker >/dev/null 2>&1 || ! docker compose version >/dev/null 2>&1; then
  echo "请先安装 Docker Engine 和 Docker Compose v2，详见 docs/deployment-mysql.zh-CN.md。" >&2
  exit 1
fi
if [[ ! -f .env.production ]]; then
  cp deploy/.env.production.example .env.production
  chmod 600 .env.production
  echo "已生成 .env.production。请按中文备注填写域名、密钥、京东云 MySQL 信息，再运行本脚本。"
  exit 1
fi
chmod 600 .env.production
mkdir -p deploy/mysql-certs
docker info >/dev/null
compose=(docker compose --env-file .env.production -f deploy/compose.yaml)
"${compose[@]}" config --quiet
"${compose[@]}" build
# Optional AI/payment credentials may be filled later. Core deployment fields
# are mandatory; the API will block unconfigured tools in production.
"${compose[@]}" run --rm --no-deps app node scripts/check-deploy.mjs --startup
if ! "${compose[@]}" up --detach --no-build --wait --wait-timeout 120; then
  "${compose[@]}" logs --tail 80 app
  exit 1
fi
echo "Yanceva 已启动并通过健康检查。宿主机入口：http://127.0.0.1:3000；请按部署文档配置 Nginx / HTTPS。"
