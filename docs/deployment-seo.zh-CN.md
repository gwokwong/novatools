# yanceva.com 部署与 SEO 验收

更新：2026-12-08。品牌为 Yanceva，主域名为 `https://yanceva.com`。本次只准备本地代码与配置，没有部署服务器、修改 DNS、提交搜索站长平台或发起真实支付。

## 当前判断

可以准备部署到测试服务器；**正式收费上线仍需完成真实 AI、支付、法律资料和运维验收**。配置检查通过仅代表变量齐全，不能证明密钥有效、生成质量合格或支付业务获准。

已确认的缺项：

| 优先级 | 项目 | 需要完成的工作 |
| --- | --- | --- |
| 上线前 | 真实模型 | 配置文本、视觉和 Replicate，分别跑真实输入；检查成本、质量、超时、退费。现有测试模拟上游，不是模型质量验收。 |
| 上线前 | 支付 | 三档独立测试产品、真实测试 checkout、到账与重放、取消、部分与全部退款；test/live 使用独立数据库。 |
| 上线前 | 图片业务 | 确认 Creem 接受头像业务；图片生成/编辑所需 Customer Credits、moderation 等尚未实现，详见 Creem 文档。不能仅填 key 就正式收款。 |
| 上线前 | 经营资料 | 真实可收信支持邮箱、经营者资料、司法辖区、正式隐私政策/服务条款与 AUP。现有法律页仍是模板，不应作为最终文件。 |
| 上线前 | 数据安全 | 独立持久目录、磁盘容量告警、离线备份与恢复演练；服务器只开放 80/443 及受限 SSH。 |
| 上线前 | 故障对账 | 同步工具进程中断后的扣费、退款写入失败没有完整自动恢复；建立待退款巡检与人工补偿流程，避免滚动更新时中断付费任务。 |
| 明确限制 | 账号 | 邮箱验证后赠分已实现，开放注册前需配置 Resend 并实测；密码找回尚未实现，多邮箱注册仍有滥用风险。详见 [邮箱验证](email-verification.zh-CN.md)。 |
| 明确限制 | 数据保留 | 上传保留/删除与定期清理尚未实现，人工处理删除请求并监控存储容量。 |

## 环境与部署

使用京东云 MySQL 和 Docker 一键启动时，请优先按 [京东云 MySQL 部署指南](deployment-mysql.zh-CN.md) 操作，使用 `deploy/.env.production.example` 填写配置。下面保留直接运行程序的部署方式。

单机 Linux、Nginx、Node.js 22.9+、pnpm 10、Go 1.26+，数据库可以是本地 SQLite 或外部 MySQL 8.0.13+。不要开启多进程 cluster、多个 Go 副本或把 SQLite 放在 NFS 上；MySQL 模式仍串行处理积分写入，头像任务锁和限流也仍位于单进程内。

将代码置于 `/srv/novatools`，持久数据置于 `/var/lib/novatools`，均由专用 `novatools` 用户管理。生产机不保留开发用 `.env.local`，不要上传本地测试数据库或 macOS 编译的 Go 二进制。安装依赖与编译要在目标 Linux/架构进行。

`/etc/novatools.env`（权限 600，属主与读取权限按服务账号设置）及构建环境使用同一组变量；不要把真实密钥写进本文或 Git：

```dotenv
NODE_ENV=production
NEXT_PUBLIC_SITE_URL=https://yanceva.com
NEXT_PUBLIC_SUPPORT_EMAIL=填写真实可收信邮箱
AUTH_SECRET=填写随机生成的至少32字符密钥
DATA_DIR=/var/lib/novatools
GO_HOST=127.0.0.1
GO_PORT=8080
GO_API_URL=http://127.0.0.1:8080
TRUSTED_PROXIES=127.0.0.1,::1
OPENAI_API_KEY=填写文本与视觉服务密钥
OPENAI_BASE_URL=https://api.openai.com/v1
TEXT_MODEL=填写已测试的文本模型
VISION_MODEL=填写已测试的视觉模型
REPLICATE_API_TOKEN=填写图像服务密钥
CREEM_TEST_MODE=true
CREEM_API_KEY=填写测试密钥
CREEM_WEBHOOK_SECRET=填写测试回调密钥
CREEM_PRODUCT_STARTER=填写100积分产品ID
CREEM_PRODUCT_PRO=填写400积分产品ID
CREEM_PRODUCT_BUSINESS=填写1500积分产品ID
# Search Console 的 HTML meta 验证码，可选；也可用 DNS TXT 验证。
GOOGLE_SITE_VERIFICATION=
```

确保构建 shell 已导出这些变量，或把相同内容放在不提交 Git 的 `.env.production.local`。单独执行 Go 二进制不会自动加载 dotenv。不要只在运行时修改 `NEXT_PUBLIC_*` 或 `GO_API_URL`，它们会影响构建输出，修改后必须重新构建。

```bash
pnpm install --frozen-lockfile
pnpm check:deploy
pnpm build
pnpm lint
cd server
go test -race ./...
go vet ./...
```

配置示例：[`deploy/nginx.conf`](../deploy/nginx.conf)、[`deploy/novatools.service`](../deploy/novatools.service)。先设置 A/AAAA DNS 并申请覆盖根域名及 www 的证书；证书存在后才加载该 HTTPS 配置。没有实际 IPv6 服务时不要设置错误的 AAAA 记录。调整 systemd 中 Node/pnpm 的安装路径并确认服务账户可执行，运行 `nginx -t` 后再重载。

Nginx 统一把 HTTP、www 永久重定向到 HTTPS 根域名，保留路径和查询参数。Next.js 3000 与 Go 8080 均放在防火墙内部，仅 Nginx 暴露公网；示例以 Nginx 是公网边缘为前提，直接覆盖外部伪造的 X-Forwarded-For。若前置 CDN，另行配置可信 real_ip 来源，不要无条件相信浏览器的转发头。图片 JSON 上限 170 MB，代理读超时 750 秒。

启用服务后检查日志、`/api/health`、注册/登录、上传、实际生成、余额和真实测试支付。不要运行 `next dev` 对外提供生产服务。切换正式密钥前备份并隔离测试账本。

SQLite 模式备份包含 `DATA_DIR` 下数据库与上传文件。最简单可靠的首次方案是在无进行中任务时短暂停服务，再复制整个数据目录并加密离机保存；在线备份 SQLite 需使用 SQLite backup API 或 `.backup`，不要只复制正在写入的 `app.db` 而漏掉 WAL。MySQL 模式需要另外备份云数据库，`DATA_DIR` 只包含文件。部署前保存前一版本构建与环境，数据库变更前另做备份。上线前演练恢复到独立目录，再核对账号、积分和文件。

## 已落地的 SEO / GEO

- 英文沿用 `/` 与 `/remove-background` 等现有 URL，中文为 `/zh`、`/zh/remove-background` 等。公开 URL 决定语言，不受 Cookie、Accept-Language 或外部伪造 locale header 影响。
- 中文使用实际页面路由并复用相同页面组件；生产验收发现的 rewrite 语言丢失问题已避开，不能只以开发服务器正常作为部署依据。
- 24 个公开语言 URL 各有 canonical、en / zh-CN / x-default hreflang；菜单、卡片和页脚保持当前语言，切换语言会切换 URL。
- 首页及八个工具有单独标题/描述，工具开头说明用途、输入限制、积分与结果边界；正文、步骤和 FAQ 通过服务端 HTML 输出，客户端组件也不等于仅客户端渲染。
- Organization / WebSite、各工具 WebApplication / BreadcrumbList / FAQPage JSON-LD，避免伪造评分、评价、认证或未提供的组织资料；JSON-LD 转义 `<`。这是语义描述，不能保证 Google 的富结果或 AI 引用。
- 双语 sitemap 只包含公开页面，不再每次请求制造“今天更新”的 lastmod。robots 允许公开页面，API 禁抓；登录/注册/账号布局使用 noindex，允许爬虫读取 noindex，鉴权仍由服务端执行。
- Open Graph / Twitter 标题、描述、语言、URL 与 1200×630 PNG 分享图；替换默认框架 favicon。
- 不阻拦通用搜索/检索爬虫。robots 是抓取提示，不是访问控制，也不能保证某个 AI 会采纳或引用本站。

参考文章：[Tim 聊AI、出海增长，小红书 SEO/GEO 案例](https://www.xiaohongshu.com/explore/6b0f958c000000002100d50d)。采用其中“可抓取、结论前置、适用 Schema、持续测量”的方法；没有照搬其 B2B 产品字段，也没有采信流量与排名保证。不添加批量低质量文章、虚构第三方背书或无依据的认证数据。

## 上线后的收录与效果测量

1. 用 Search Console 添加 `yanceva.com` 的 Domain property 并完成 DNS TXT 验证，提交 `https://yanceva.com/sitemap.xml`；Bing Webmaster Tools 同样提交。这里没有代为操作真实账户。
2. 使用 URL Inspection 分别检查英文和中文首页、八个工具页面，确认 200、可索引、用户声明 canonical 和 Google 选择 canonical；需要时请求索引。先查 robots、noindex、301/404，再查内容质量。
3. 用 Rich Results Test / Schema Markup Validator 验证公开 URL；软件/FAQ 语义有效不意味着符合所有富结果资格，普通工具站不应把 FAQ schema 当作富结果保证。
4. 建立按语言和落地页区分的 GSC 基线，记录曝光、点击、CTR、查询词和位置；新增站点不能根据几天数据断言成功或失败。用 PageSpeed Insights 检查真实部署，持续观察 LCP、INP、CLS 与服务器响应时间。
5. 按真实功能记录搜索意图：英文 background remover、Amazon product image checker、business headshot generator、AI text detector、text rewriter、marketing copy generator、ATS resume optimizer、privacy policy generator；中文使用对应工具词。不将这些候选词冒充做过搜索量或竞争度调研。
6. GEO 每次用同一批问题记录日期、语言、引擎、是否提及 Yanceva、引用 URL 和准确性；例如“如何检查 Amazon 主图”“How do I optimize a resume without inventing experience?”。不把单次回答当成稳定排名，也不自动发第三方帖子或购买外链。

```bash
# 先对运行中的本地/测试站验收
pnpm check:seo
# 服务器上线且 DNS/TLS 正常后，对真实站点运行
SEO_CHECK_URL=https://yanceva.com pnpm check:seo
```

脚本使用 Googlebot 请求读取 HTML，检查 24 个页面的语言、标题层级、描述、canonical、hreflang、OG、Twitter、JSON-LD、账户 noindex、sitemap、robots 和分享图。不会提交收录请求、登录账号、调用付费模型或支付。

本地已通过生产构建（含 Go 二进制）、TypeScript、ESLint、实际 `next start` 的 24 页 SEO 检查。浏览器已验证中英切换、中文菜单导航与 canonical；分享图已实际渲染。`check:deploy` 对当前未配置环境按预期失败，不代表已具备正式上线配置。Nginx/systemd 示例尚需在目标 Linux 检查，公网 DNS、证书、响应速度和收录状态尚未验收。

官方核验资料：[多语言网站](https://developers.google.com/search/docs/specialty/international/localized-versions)、[结构化数据总则](https://developers.google.com/search/docs/appearance/structured-data/sd-policies)、[FAQ 资格](https://developers.google.com/search/docs/appearance/structured-data/faqpage)、[robots 与 noindex](https://developers.google.com/search/docs/crawling-indexing/block-indexing)。
