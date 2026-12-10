# 京东云 MySQL 部署指南

适用：一台 Linux 应用服务器 + Docker Engine / Compose v2.20+ + 宿主机 Nginx + 你已有的京东云 MySQL 8.0.13+。推荐京东云 MySQL 8.0。数据库不在应用容器中启动。

项目已增加 MySQL 驱动、InnoDB 表结构、重复键处理和支付/退出登录 SQL 兼容。开发环境仍默认使用 SQLite。MySQL 模式首次启动会在指定数据库中创建 8 张业务表，**不会创建数据库，也不会自动迁移原 SQLite 数据**。

## 1. 连接关系与数据位置

```text
浏览器 → HTTPS / Nginx → 宿主机 127.0.0.1:3000
                           └─ Docker: Next.js → Go API 127.0.0.1:8080
                                               ├─ 京东云 MySQL
                                               └─ Docker 数据卷 /app/data
```

MySQL 保存账号、积分账本、订单回调、登录撤销记录、任务和文件索引。图片实体保存在 `app_data` 数据卷。数据库与文件必须一起备份。

目前只运行 **一个应用容器、一个 Go API 实例**。积分事务使用单连接串行写入，头像任务锁和限流在内存中；接上 MySQL 后仍不支持多副本/cluster 部署。

## 2. 先准备京东云 MySQL

在京东云 RDS 控制台完成：

| 配置 | 填写说明 |
| --- | --- |
| 版本 | MySQL 8.0.13+；不要直接使用 MySQL 5.7 或 MariaDB 替代 |
| 数据库 | 新建 `novatools`，字符集 `utf8mb4`，排序规则 `utf8mb4_bin` |
| 账号 | 新建 `novatools_app`，仅授权这个数据库；应用不使用 root |
| 权限 | `SELECT, INSERT, UPDATE, DELETE, CREATE`；首次启动需要建表权限 |
| 连接地址 | 同 VPC/有私网路由时优先内网域名；填写实例连接信息中提供的真实域名 |
| 白名单 | 允许应用服务器访问数据库的源 IP。容器通常经宿主机 SNAT，私网连接一般填写服务器内网 IP；公网连接填写实际出口公网 IP |
| 端口 | 通常是 3306，以实例实际配置为准 |
| TLS | 推荐在实例开启 SSL；应用 `MYSQL_TLS=true` 会校验证书和主机名 |
| 备份 | 开启实例自动备份，按业务需要设置保留周期与时间点恢复 |

控制台不能选择数据库排序规则时，可由有权限的管理账号执行：

```sql
CREATE DATABASE novatools CHARACTER SET utf8mb4 COLLATE utf8mb4_bin;
-- 已建库时仅修改默认字符集，不会自动转换已有表。
-- ALTER DATABASE novatools CHARACTER SET utf8mb4 COLLATE utf8mb4_bin;
```

应用账号权限也可由管理员执行 `GRANT SELECT, INSERT, UPDATE, DELETE, CREATE ON novatools.* TO 'novatools_app'@'已创建账号的来源范围';`；京东云账号管理规则以控制台为准。

若需要京东云 CA，下载证书后放在项目的 `deploy/mysql-certs/ca.pem`，配置 `MYSQL_TLS_CA=/app/mysql-certs/ca.pem`。证书目录会以只读方式挂载；CA 是公开证书，可用 `chmod 644 deploy/mysql-certs/ca.pem` 确保容器能读取。使用实例域名连接，不要随意换成与证书不匹配的 IP；应用没有跳过 TLS 校验的选项。如果实例未启用 SSL 且明确使用可信私网，可显式设置 `MYSQL_TLS=false`。

## 3. 准备服务器

建议至少 2 核 / 4 GB 内存，留出前端构建和镜像存储空间；内存不足时可在构建机生成镜像再传入服务器。将代码放在例如 `/srv/novatools`。不要上传本机的 `.env.local`、`node_modules`、`.next`、`build` 或测试数据。

宿主机需要：

- Docker Engine 和 Compose v2.20+：[Docker 官方安装说明](https://docs.docker.com/engine/install/)。
- Nginx、域名 DNS 解析、HTTPS 证书。Debian/Ubuntu 可用 `sudo apt install nginx certbot python3-certbot-nginx` 安装代理和证书工具。
- 执行部署的账号有 Docker 权限；应用不需要在宿主机安装 Node.js、pnpm、Go、MySQL。

确认工具可用：

```bash
docker version
docker compose version
cd /srv/novatools
```

构建过程需要访问 Docker 镜像仓库、npm、Go 模块代理和 Debian 软件源；镜像构建完成后，生产启动直接调用镜像内的 Next.js，不再联网下载 pnpm。实际 AI / 支付及 Resend 验证邮件仍需访问相应服务。

应用服务器只需向公网提供 80/443 及受限的管理入口。3000 只绑定宿主机回环地址，8080 仅在容器内监听；不需要在应用服务器开放 3306。

## 4. 填写配置

```bash
cp deploy/.env.production.example .env.production
chmod 600 .env.production
openssl rand -hex 32
nano .env.production
```

将随机字符串填入 `AUTH_SECRET`，并逐项填写模板中的中文备注。后续更新保留原密钥，避免所有用户被登出。MySQL 密码可以包含 `@`、`:` 等字符，应用会正确构造连接串；含 `#`、`$`、空格时请用单引号包住值，不要在 shell 中 `source` 此文件。

| 变量 | 是否必填 | 填写内容 |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | 是 | 实际 HTTPS 域名，例如 `https://yanceva.com` |
| `NEXT_PUBLIC_SUPPORT_EMAIL` | 是 | 真实可收信邮箱，替换模板邮箱 |
| `AUTH_SECRET` | 是 | 至少 32 字符的随机字符串 |
| `RESEND_API_KEY / EMAIL_FROM` | 开放新注册时 | Resend 发信 key、已验证域名的发件邮箱；未配置时关闭注册，见 [邮箱验证](email-verification.zh-CN.md) |
| `MYSQL_HOST / PORT` | 是 | 京东云连接域名 / 端口 |
| `MYSQL_DATABASE / USER / PASSWORD` | 是 | 上一步创建的库、应用账号及密码 |
| `MYSQL_TLS / MYSQL_TLS_CA` | 按实例 | true/false；如需自定义 CA，填写容器内证书路径 |
| `OPENAI_API_KEY / BASE_URL / TEXT_MODEL / VISION_MODEL` | 启用文本和视觉功能时 | 使用实际可调用的服务与模型；VISION_MODEL 必须支持图片 |
| `REPLICATE_API_TOKEN` | 启用图片功能时 | Replicate token |
| `CREEM_*` | 启用充值时 | API key、webhook 密钥与 3 个独立商品 ID；先保持测试模式 |
| `GOOGLE_SITE_VERIFICATION` | 否 | Search Console 的 HTML meta 验证码 |

Compose 会固定 `DB_DRIVER=mysql`、容器内 `DATA_DIR=/app/data` 和 Next.js → Go 内部地址，保持模板值即可。配置和证书不会进入构建上下文；数据库密码、AI 和支付密钥只在运行时传入容器。

## 5. 一键构建并启动

```bash
bash deploy/start.sh
```

首次未准备 `.env.production` 时，脚本会自动复制模板并退出，填写后重新运行即可。脚本依次检查 Docker/Compose、构建 Linux 镜像、校验必填配置和应用用户对图片目录的实际写权限、后台启动，并等待健康检查通过。MySQL 连接或建表失败时 Go 不会启动成功，脚本会显示最近日志，不会假报成功。

启动必填配置与完整上线配置分开校验：AI 和支付密钥可暂时留空以先部署站点；生产中未配置的工具返回 503 且不扣积分，充值入口保持关闭。正式启用这些功能前必须补齐相应密钥并完成真实测试。

本机检查：

```bash
curl --fail http://127.0.0.1:3000/api/health
docker compose --env-file .env.production -f deploy/compose.yaml ps
docker compose --env-file .env.production -f deploy/compose.yaml logs --tail 100 app
```

健康接口会在 2 秒超时内探测数据库；数据库不可用时返回 503。HTTP 200 证明应用/API 与数据库当前可用，不代表 AI 密钥有效、图片目录始终可写或真实支付已验收。`mockText` / `mockImage` 只反映对应密钥是否配置，不验证密钥有效性；生产环境缺少密钥时禁用工具。

## 6. Nginx / 域名 / HTTPS

现有 [`deploy/nginx.conf`](../deploy/nginx.conf) 已按 `yanceva.com` 准备。如果使用其他域名，替换全部 `yanceva.com`、`www.yanceva.com` 和证书路径。配置保留 170 MB 上传上限及 750 秒图片处理超时，不要换回默认小上传限制。

1. 将域名 A 记录指向服务器公网 IP；只有正确配置了 IPv6 才添加 AAAA 记录。
2. 放行 80/443。先用临时 HTTP Nginx 站点完成证书签发，再加载最终配置；最终配置引用的证书文件必须先存在。
3. Debian/Ubuntu 可先配置 `server_name 你的域名 www.你的域名;` 的 HTTP 站点，再执行 `sudo certbot --nginx -d 你的域名 -d www.你的域名`。两条域名都要正确解析。
4. 使用正式配置代理到 `http://127.0.0.1:3000`，运行 `sudo nginx -t && sudo systemctl reload nginx`，并检查证书自动续期任务。
5. Nginx 示例覆盖浏览器传入的 `X-Forwarded-For`。前置 CDN 时按 CDN 的真实 IP 文档配置可信来源，同时核对 CDN 的上传大小、长请求超时与缓存规则：头像最多 12 张图片，请求上限 170 MB，图片处理可能持续数分钟。不要缓存 `/api/*`、用户中心或账单。

Docker 路径不需要再启用 `deploy/novatools.service`；该文件仅供不用 Docker、直接运行程序时选择。不要同时启动两套应用占用同一个 3000 端口。

## 7. 更新、停止和日志

更新代码或修改 `.env.production` 后，重新运行即可：

```bash
bash deploy/start.sh
```

脚本每次都构建前端，因此公开域名、邮箱等编译时变量会同步更新。构建失败时不会替换原来的运行容器。最终容器替换仍可能中断进行中的请求，应在没有付费生成任务时更新。

```bash
# 实时日志；Ctrl+C 只退出日志查看。
docker compose --env-file .env.production -f deploy/compose.yaml logs -f --tail 100 app
# 停止，保留数据。
docker compose --env-file .env.production -f deploy/compose.yaml stop app
# 启动已有镜像，不重新构建。
docker compose --env-file .env.production -f deploy/compose.yaml up -d --wait
# 完整配置验收；缺少 AI / 支付配置会报告 FAIL。
docker compose --env-file .env.production -f deploy/compose.yaml exec -T app node scripts/check-deploy.mjs
# 验证运行中站点的双语 SEO。
docker compose --env-file .env.production -f deploy/compose.yaml exec -T app node scripts/check-seo.mjs
```

容器设置了异常重启与日志轮转。Docker 的 `restart: unless-stopped` 只在进程退出后重启，不会因健康状态变为 unhealthy 自动重启；应另配外部健康监控与告警。使用 Docker Compose 后无需额外设置后台 nohup；确保 Docker 服务开机启动。`down` 会保留命名卷，**不要使用 `down -v`**，后者会删除图片数据。

## 8. 备份和恢复

先等生成任务完成并暂停写入；在京东云创建数据库备份/快照，再保存图片卷和配置文件。数据库备份应覆盖全部 8 张表（包括验证与任务补偿记录），不能只导出 users。云数据库备份不包含图片实体。

```bash
docker compose --env-file .env.production -f deploy/compose.yaml stop app
docker compose --env-file .env.production -f deploy/compose.yaml run --rm --no-deps -T --entrypoint tar app -czf - -C /app/data . > novatools-files.tar.gz
docker compose --env-file .env.production -f deploy/compose.yaml up -d --wait
```

将图片备份、加密保存的 `.env.production`、CA 证书与对应代码版本放在独立位置。恢复时先将云数据库恢复到独立库，停止应用，将 `MYSQL_DATABASE` 指向恢复库，并恢复同一时间点的图片：

```bash
docker compose --env-file .env.production -f deploy/compose.yaml stop app
# 在目标空卷或确认好的恢复卷执行，避免把不同版本图片混在一起。
docker compose --env-file .env.production -f deploy/compose.yaml run --rm --no-deps -T --entrypoint tar app -xzf - -C /app/data < novatools-files.tar.gz
bash deploy/start.sh
```

首次正式上线前演练恢复并核对账号、积分、任务和文件。原 SQLite 用户若需要迁到 MySQL，应另行做数据导入、账本核对及图片目录迁移；直接切换驱动会连接到新的空库。

## 9. 常见错误

| 日志 / 现象 | 检查项 |
| --- | --- |
| `connect to MySQL` 超时 | 连接地址、VPC/路由、白名单、3306 和服务器实际出口 IP |
| `Access denied` | 应用账号、密码、允许登录的来源范围及该库权限；含特殊字符的配置是否加了引号 |
| `Unknown database` | 先在京东云创建 `MYSQL_DATABASE`，应用不会自动建库 |
| `initialize MySQL schema` | MySQL 版本至少 8.0.13、CREATE 权限；已存在表时检查是否为本项目兼容结构 |
| `x509` / TLS 失败 | 实例 SSL、连接域名、CA 文件、容器内路径和证书读取权限 |
| 413 / 大图上传失败 | Nginx 的 `client_max_body_size 170m` 是否实际生效 |
| 图片任务超时 | Nginx 代理超时、上游服务与 API 日志 |
| 跨域写入被拒绝 | 浏览器地址必须与 `NEXT_PUBLIC_SITE_URL` 的协议、域名和端口完全相同 |
| 容器健康但某工具 503 | 该类 AI 服务尚未配置；充值也需要完整 Creem 配置 |
| `address already in use` | 宿主机已有程序占用 3000，避免同时运行 pnpm dev / systemd 版本 |
| 构建内存不足或被 killed | 增加构建可用内存，或在同架构构建机预构建镜像 |
| 下载 Go 模块超时 | `GO_MODULE_PROXY` 默认使用 `https://goproxy.cn,direct`；按服务器网络改为可访问的 Go 模块代理后重新运行脚本，保留 go.sum 校验 |

## 10. 本地验证记录

2026-12-08，已使用隔离的 MySQL 8 实例和 Linux Docker 镜像验证：

- MySQL 与 SQLite 两种后端的全量 Go 测试及竞态检测通过，Go 静态检查通过。
- 前端 TypeScript、ESLint 与 Docker 中的生产构建通过。
- 按本文最小权限创建的应用账号可自动建表、注册赠分、读取积分和撤销登录；含 `# @ : $` 的密码可正确读取。
- Compose 后台启动与健康检查通过，未配置 AI 时生产接口返回 503 且不扣费。
- 24 个中英文公开页面、登录页 noindex、sitemap、robots、结构化数据与分享图检查通过。
- 容器重启后，MySQL 账号、会话、积分及图片卷内容保留；文件卷备份可恢复到新卷。

部署前复查、代码修复及仍需完成的运营事项见 [部署复查记录](deployment-readiness.zh-CN.md)。

真实京东云实例的网络、账号、SSL/CA、域名证书和真实 AI/支付需要填写实际配置后验收。其他上线事项继续参考 [`Creem 设置`](creem-setup.zh-CN.md) 和 [`部署与 SEO 验收`](deployment-seo.zh-CN.md)。本指南不代表已经连接或部署到你的京东云账号。
