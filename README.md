# Yanceva · 一站式 AI 工具箱

简体中文 · [English](README.en.md)

Yanceva 面向电商卖家、营销人员和求职者，将图片处理、内容写作、简历优化与法律文档起草整合在一个网站中。八个工具共用账号和积分余额，按次付费，支持中英文、深浅主题与桌面/移动布局。

**业务所需的所有 AI 工具，在同一个站点。**

品牌名称：**Yanceva** · 正式域名：[yanceva.com](https://yanceva.com)。仓库目录、包名、数据库示例和内部服务标识沿用 `novatools`，与网站品牌名称无关。

项目采用 **Next.js 前端 + Go API**，开发环境默认使用 SQLite，生产环境可连接京东云等外部 **MySQL 8.0.13+**。提供 Docker Compose 一键构建启动、Nginx 配置和数据库部署文档。

[功能介绍](#功能介绍) · [界面截图](#界面截图) · [本地运行](#本地运行) · [京东云部署](#京东云-mysql-部署) · [关键配置](#关键配置) · [常见问题](#常见问题) · [文档索引](#文档索引)

![Yanceva 桌面端中文首页](docs/screenshots/desktop-home-preview.jpg)

## 功能介绍

| 工具 | 主要用途 | 积分费用 | 英文页面路径 |
| --- | --- | --- | --- |
| AI 抠图去背景 | 上传 PNG、JPG、WebP，输出透明背景 PNG | 1 / 张 | `/remove-background` |
| 电商图片合规检查 | 按 Amazon、eBay、Etsy、Shopify 主图规则预检；支持背景和画布修复 | 检查 1，修复另收 1 | `/ecommerce-image-compliance` |
| AI 商务头像 | 上传 1–12 张参考照片，选择风格并生成 8 张头像；支持任务恢复 | 100 / 组 | `/ai-headshot` |
| AI 内容检测 | 估算 AI 写作倾向，展示逐句分析 | 1 / 千词 | `/ai-content-detector` |
| AI 文本人味化 | 按自然、随意、专业、学术语气改写文字，保留原意 | 2 / 千词 | `/humanize-text` |
| 营销文案生成 | 为 Instagram、TikTok、广告标题、产品描述、话题标签生成文案 | 1 / 次 | `/marketing-copy-generator` |
| 简历生成与 ATS 优化 | 根据真实经历生成简历，或结合职位描述优化；支持 Markdown 下载和打印 | 10 / 次 | `/resume-optimizer` |
| 隐私政策与服务条款 | 根据业务信息起草两份文档，可选择 GDPR、CCPA 章节 | 5 / 两份 | `/privacy-policy-generator` |

中文公开页面使用 `/zh` 前缀，例如 `/zh/remove-background`。图片上传限制为单张 10 MB、2500 万像素；文字计费中，中日韩字符逐字计算，不足千词按千词计。

### 账号、积分和支付

- 注册并验证邮箱后赠送 **15 积分**，用户中心展示余额、消耗记录和工具入口。
- 新注册初始余额为 **0**；验证链接 24 小时内有效，工作台可重发。赠分仅一次，旧账号补验证不重复领取。
- 积分包为 **$5.90 / 100 积分、$14.90 / 400 积分、$39 / 1500 积分**，无订阅。
- Creem 托管收银台与签名回调完成充值；到账、重复回调和退款回收在事务中处理。
- 工具技术失败会尝试退还本次扣费；退款写入失败会报告待处理状态。
- 服务启动和每 30 秒恢复中断任务、重试待退款记录；已完成的付费同步工具结果可从工作台下载 JSON。头像任务在后台继续生成，返回头像页查看图片。
- 文件、任务与积分账本按用户隔离，退出登录会持久化撤销对应会话。

## 界面截图

截图来自当前代码的本地隔离生产实例，采集于 **2026-12-09（北京时间）**。桌面视口为 **1440 × 1000**，移动视口为 **390 × 844**；长页面使用整页截图。移动截图为 Chrome 响应式布局，并非手机实机拍摄。界面使用虚构邮箱与独立临时数据库，未调用真实 AI、邮件或支付服务。

完整截图目录：[docs/screenshots](docs/screenshots/)。桌面/移动逐页对照见 [截图索引](docs/screenshots/README.md)。点击图片可查看原图。

### 移动端

| 首页 | 导航抽屉 | 登录 |
| --- | --- | --- |
| ![移动端首页](docs/screenshots/mobile-home-zh.jpg) | ![移动端导航抽屉](docs/screenshots/mobile-navigation.jpg) | ![移动端登录](docs/screenshots/mobile-login.jpg) |

<details>
<summary>首页、定价与注册登录：桌面 / 移动截图</summary>

| 页面 | 桌面端 | 移动端 |
| --- | --- | --- |
| 中文首页完整页面 | [查看截图](docs/screenshots/desktop-home-zh.jpg) | [查看长图](docs/screenshots/mobile-home-full.jpg) |
| 英文首页 | [查看截图](docs/screenshots/desktop-home-en.jpg) | [查看截图](docs/screenshots/mobile-home-en.jpg) |
| 积分定价 | ![桌面端定价](docs/screenshots/desktop-pricing.jpg) | ![移动端定价](docs/screenshots/mobile-pricing.jpg) |
| 注册 | ![桌面端注册](docs/screenshots/desktop-signup.jpg) | ![移动端注册](docs/screenshots/mobile-signup.jpg) |
| 登录 | ![桌面端登录](docs/screenshots/desktop-login.jpg) | ![移动端登录](docs/screenshots/mobile-login.jpg) |

</details>

<details>
<summary>八个工具：桌面 / 移动截图</summary>

| 工具 | 桌面端 | 移动端 |
| --- | --- | --- |
| AI 抠图去背景 | ![桌面端抠图](docs/screenshots/desktop-remove-background.jpg) | ![移动端抠图](docs/screenshots/mobile-remove-background.jpg) |
| 电商图片合规 | ![桌面端合规检查](docs/screenshots/desktop-compliance.jpg) | ![移动端合规检查](docs/screenshots/mobile-compliance.jpg) |
| AI 商务头像 | ![桌面端商务头像](docs/screenshots/desktop-headshot.jpg) | ![移动端商务头像](docs/screenshots/mobile-headshot.jpg) |
| AI 内容检测 | ![桌面端内容检测](docs/screenshots/desktop-detector.jpg) | ![移动端内容检测](docs/screenshots/mobile-detector.jpg) |
| AI 文本人味化 | ![桌面端文本改写](docs/screenshots/desktop-humanize.jpg) | ![移动端文本改写](docs/screenshots/mobile-humanize.jpg) |
| 营销文案 | ![桌面端营销文案](docs/screenshots/desktop-copy.jpg) | ![移动端营销文案](docs/screenshots/mobile-copy.jpg) |
| 简历与 ATS 优化 | ![桌面端简历优化](docs/screenshots/desktop-resume.jpg) | ![移动端简历优化](docs/screenshots/mobile-resume.jpg) |
| 隐私政策与服务条款 | ![桌面端法律文档](docs/screenshots/desktop-policy.jpg) | ![移动端法律文档](docs/screenshots/mobile-policy.jpg) |

</details>

<details>
<summary>用户中心与积分账单：桌面 / 移动截图</summary>

以下使用本机隔离实例的虚构演示账号，邮箱验证与一次性 15 积分赠送由真实 API 处理；验证令牌由截图夹具预置，未实际发信。账单保留“支付未配置”的真实状态，未发生充值。

| 页面 | 桌面端 | 移动端 |
| --- | --- | --- |
| 用户中心 | ![桌面端用户中心](docs/screenshots/desktop-dashboard.jpg) | ![移动端用户中心](docs/screenshots/mobile-dashboard.jpg) |
| 积分账单 | ![桌面端积分账单](docs/screenshots/desktop-billing.jpg) | ![移动端积分账单](docs/screenshots/mobile-billing.jpg) |

</details>

### 邮箱验证与结果找回

注册后进入工作台，先看到 0 积分和验证提示。打开验证链接、确认邮箱后，15 积分才会到账。下表展示这些状态的实际页面。

<details>
<summary>等待验证、验证成功、保存结果：桌面 / 移动截图</summary>

| 状态 | 桌面端 | 移动端 |
| --- | --- | --- |
| 工作台：等待验证 | ![桌面端待验证](docs/screenshots/desktop-dashboard-unverified.jpg) | ![移动端待验证](docs/screenshots/mobile-dashboard-unverified.jpg) |
| 验证邮箱页面 | ![桌面端邮箱验证](docs/screenshots/desktop-verify-email.jpg) | ![移动端邮箱验证](docs/screenshots/mobile-verify-email.jpg) |
| 验证完成 | ![桌面端验证成功](docs/screenshots/desktop-verify-email-success.jpg) | ![移动端验证成功](docs/screenshots/mobile-verify-email-success.jpg) |
| 工作台：保存结果下载 | ![桌面端结果找回](docs/screenshots/desktop-dashboard-results.jpg) | ![移动端结果找回](docs/screenshots/mobile-dashboard-results.jpg) |

</details>

“保存结果下载”使用独立展示账号，13 积分余额、一次 2 积分使用记录和示例结果由截图夹具写入，用于展示下载入口，不代表真实 AI 消费。其他工具截图展示输入界面和页面示例，不作为模型效果证明。

## 本地运行

需要 **Node.js 22.9+、pnpm 10、Go 1.26+**。

在**仓库根目录**执行；无需在 `src/` 或 `server/` 分别安装前端依赖：

```bash
pnpm install
cp .env.example .env.local
# 填写下文的邮箱验证配置，再启动。
nano .env.local
pnpm dev
```

浏览器打开 [http://localhost:3000](http://localhost:3000)。启动器同时运行 Next.js 和 Go，加载环境文件，并将 `DATA_DIR` 转为项目根目录下的绝对路径。前端默认监听 3000，Go 默认监听 `127.0.0.1:8080`，浏览器通过同源 `/api/*` 请求后端。

本地默认 `DB_DRIVER=sqlite`，数据库与图片位于 `data/`。新注册需配置 Resend 的 `RESEND_API_KEY` 和已验证域名的 `EMAIL_FROM`；未配置时关闭新注册，已有账号仍可登录。详见 [邮箱验证与任务补偿](docs/email-verification.zh-CN.md)。

首次使用时，先编辑 `.env.local`：

```dotenv
AUTH_SECRET=替换为至少32字符的随机密钥
NEXT_PUBLIC_SITE_URL=http://localhost:3000
RESEND_API_KEY=你的Resend发信密钥
EMAIL_FROM='Yanceva <verify@你的已验证域名>'
```

可执行 `openssl rand -hex 32` 生成登录密钥。`EMAIL_FROM` 必须使用 Resend 已验证的发信域名，不能随便填写一个邮箱。保存配置后重启 `pnpm dev`，再访问 `/signup` 注册，查看邮件并确认验证；未收到时登录工作台重发。已有配置文件不要重复执行复制命令覆盖。

没有 AI 密钥时，开发模式返回明确标记的演示结果，不扣积分；演示结果用于检查交互，不提供真实 AI 分析。生产模式下，未配置的工具返回 503 且不扣费；未配置 Creem 时关闭充值。

如需分别运行：

```bash
pnpm dev:api
pnpm dev:web
```

直接执行 Go 程序时需自行导出环境变量；它不会自动加载 dotenv 文件。

| 命令（仓库根目录执行） | 用途 |
| --- | --- |
| `pnpm dev` | 同时启动网页与 Go API，日常开发使用 |
| `pnpm dev:web` / `pnpm dev:api` | 分别启动网页或 API，排查问题使用 |
| `pnpm build` | 构建网页并生成 Go 可执行文件 |
| `pnpm start` | 启动已经构建的生产版本；不是开发命令 |
| `pnpm test:api` | 运行后端测试，默认使用临时 SQLite |
| `pnpm check:deploy` | 检查生产配置，缺失邮件、模型或支付配置会如实报告 |
| `pnpm check:seo` | 检查运行中站点的中英文公开页面及 SEO |

## 京东云 MySQL 部署

生产推荐路径：**Linux + Docker Compose + 宿主机 Nginx + 外部京东云 MySQL**。宿主机无需单独安装 Node.js、pnpm、Go 或 MySQL。

先准备 Linux 服务器、Docker / Compose v2.20+、京东云 MySQL 8.0.13+ 数据库及应用账号、域名解析和 HTTPS 证书。MySQL 账号需要 `SELECT、INSERT、UPDATE、DELETE、CREATE` 权限，并配置服务器白名单；网站对公网开放 80/443，内部 3000/8080 不直接暴露。

```bash
# 首次生成带中文备注的生产配置。
cp deploy/.env.production.example .env.production
chmod 600 .env.production

# 编辑域名、客服邮箱、AUTH_SECRET、Resend 和京东云 MySQL 连接信息。
nano .env.production

# 构建镜像、后台启动并等待健康检查。
bash deploy/start.sh
```

若直接运行脚本但尚无 `.env.production`，脚本会复制模板并提示填写后重试。MySQL 数据库需先在京东云创建，应用首次启动自动创建八张业务表。支持 TLS 和自定义 CA；已有 SQLite 数据不会自动迁移。

| 持久数据 | 保存位置 |
| --- | --- |
| 账号、邮箱验证、积分账本、会话撤销、任务/结果/补偿、文件索引、支付回调 | 京东云 MySQL |
| 上传图片和生成文件 | Docker 命名数据卷，容器内 `/app/data` |
| 域名、数据库账号、服务密钥 | 未提交 Git 的 `.env.production` |

当前运行一个应用容器、一个 Go API 实例；积分写入使用单连接串行事务，任务锁与限流仍位于单进程中。数据库和图片卷均需备份。

启动后访问正式 HTTPS 域名，依次验证：首页 → 注册 → 收到验证邮件 → 领取 15 积分 → 登录/退出 → 工具调用 → 账本与失败退款。收款前再完成 Creem 测试下单、回调到账、重复回调和退款验收。健康检查通过不能证明真实邮件、模型或收款已经可用。

详细步骤、白名单、权限、TLS、Nginx、更新、备份恢复和排错，请按 [京东云 MySQL 部署指南](docs/deployment-mysql.zh-CN.md) 操作。

直接在宿主机运行生产版本的命令仍可使用：

```bash
pnpm build
pnpm start
```

构建会输出 Next.js 产物和 `build/novatools-api`。Go 二进制需在目标操作系统/架构构建。

## 关键配置

本地开发填写 [.env.example](.env.example)，Docker 生产环境填写 [生产配置模板](deploy/.env.production.example)。所有具体字段均带备注。

| 配置 | 作用 |
| --- | --- |
| `AUTH_SECRET` | 至少 32 字符随机会话密钥，前后端保持一致 |
| `RESEND_API_KEY`、`EMAIL_FROM` | 验证邮件发信密钥和已验证域名的发件地址；未配置时关闭新注册 |
| `NEXT_PUBLIC_SITE_URL` | 浏览器实际访问的站点 origin；影响 SEO、回跳与跨域校验 |
| `NEXT_PUBLIC_SUPPORT_EMAIL` | 展示在网站上的真实支持邮箱 |
| `DB_DRIVER`、`MYSQL_*` | 选择数据库及配置 MySQL 地址、账号、密码、TLS / CA |
| `DATA_DIR` | 持久图片目录；SQLite 模式也在此保存数据库 |
| `GO_API_URL`、`GO_HOST`、`GO_PORT` | 前后端内部代理和监听地址 |
| `TRUSTED_PROXIES` | 可信转发来源，用于解析客户端 IP 和限流 |
| `OPENAI_API_KEY`、`OPENAI_BASE_URL` | OpenAI 兼容文本/视觉服务 |
| `TEXT_MODEL`、`VISION_MODEL` | 文本与视觉模型；视觉模型必须支持图片输入 |
| `REPLICATE_API_TOKEN` | 抠图与参考照片头像编辑服务 |
| `CREEM_*` | 三档积分商品、收银台与回调签名；先使用测试模式验收 |

`NEXT_PUBLIC_*` 和 API rewrite 地址影响构建输出，修改后需重新构建。Docker 启动脚本会执行构建。Creem 回调地址为 `https://你的域名/api/webhooks/creem`，订阅 `checkout.completed` 和 `refund.created`。

## 技术架构

| 部分 | 技术与职责 |
| --- | --- |
| Web 前端 | Next.js 16.5 App Router、React 19、TypeScript、Tailwind CSS 4、Radix UI |
| Go API | Go 1.26、Gin，处理账号、积分、任务、文件和支付业务 |
| 数据层 | SQLite 本地开发；MySQL 8 / InnoDB 外挂部署 |
| 会话 | bcrypt 密码散列、HS256 JWT、httpOnly Cookie、持久会话撤销 |
| 文本与视觉 | OpenAI 兼容接口；电商图片分析使用视觉模型 |
| 验证邮件 | Resend；哈希令牌、24 小时有效、登录后限流重发、验证后一次性赠分 |
| 图像处理 | Replicate 抠图、Flux Kontext 参考照片编辑、Go 图像预处理 |
| 支付 | Creem Checkout、签名 webhook、幂等到账和按比例退款回收 |
| 部署 | 多阶段 Docker 构建、Compose 健康检查、Nginx HTTPS 反向代理 |

```mermaid
flowchart LR
    Browser[桌面 / 移动浏览器] --> Nginx[Nginx / HTTPS]
    Nginx --> Web[Next.js 页面与 API 代理]
    Web --> API[Go / Gin API]
    API --> DB[(SQLite / 外部 MySQL)]
    API --> Files[持久图片目录 / Docker 数据卷]
    API --> AI[文本 / 视觉 / 图片服务]
    API --> Mail[Resend / 验证邮件]
    API --> Creem[Creem Checkout]
    Creem -->|签名回调| API
```

公开页面使用服务端 HTML 输出正文、步骤和 FAQ，配置中英文 canonical / hreflang、结构化数据、sitemap、robots 和分享图。登录注册及账号页面使用 noindex，业务访问权限仍由服务端校验。

## 目录结构

```text
novatools/
├── src/
│   ├── app/                  # 公开页面、账号页面与 /zh 中文路由
│   ├── components/           # 八个工具界面、公共布局与 UI 组件
│   ├── lib/                  # API 客户端、会话、多语言和 SEO
│   └── proxy.ts              # 页面会话检查和 URL 语言处理
├── server/
│   ├── cmd/api/              # Go API 入口
│   └── internal/             # 路由、AI、认证、积分、数据库与文件存储
├── public/                   # 品牌资源和工具 SVG 插画
├── scripts/                  # 前后端启动器、部署配置与 SEO 检查
├── deploy/                   # Dockerfile、Compose、启动脚本、Nginx 和配置模板
├── docs/                     # 部署、支付、流程说明和实际截图
└── .env.example              # 本地开发配置模板
```

前台工具和用户中心由 Next.js 渲染；Go 作为 API 服务提供业务接口。

## 检查与测试

```bash
pnpm exec tsc --noEmit
pnpm lint
pnpm test:api
node --test scripts/check-deploy.test.mjs

# Go 竞态检测与静态检查。
cd server
go test -race ./...
go vet ./...
```

后端集成测试覆盖注册登录、赠分、八个工具、用户权限、会话撤销、非法输入、余额不足、上游失败和退款，以及支付签名、重复回调、部分退款和乱序退款。积分测试覆盖并发扣费与重复退费。

设置 `NOVATOOLS_TEST_MYSQL_DSN` 后，同一组测试可运行在独立 MySQL 测试实例上。测试会创建并删除随机命名的测试数据库，请按 [英文技术说明](README.en.md#validation) 使用专用可丢弃实例。

```bash
# 面向正式环境值的完整配置检查。
pnpm check:deploy
# 对运行中的站点检查 24 个中英文公开页面及 SEO。
pnpm check:seo
```

## 当前边界

AI 检测与 ATS 分数是估算，生成的隐私政策和服务条款是待审阅草稿。演示输出不能替代真实模型效果验收。真实支付、退款和模型调用需使用自己的测试凭据完成验收。

邮箱验证、一次性验证后赠分和任务中断补偿已实现；需配置并实测发信。密码找回、上传保留/自动清理及完整退款对账尚未实现。现有图片生成/编辑业务还需按支付服务要求确认准入、补齐相应 Customer Credits、Moderation 与 AUP 等事项，详见下方支付文档。正式发布前还需填写真实经营资料和支持邮箱。

## 常见问题

| 问题 | 处理方式 |
| --- | --- |
| 应该运行哪个目录？ | 在仓库根目录执行 `pnpm dev`；`server/` 是 Go 源码目录，`src/` 是网页源码目录，不是两个独立前端 |
| 网页打开了，但接口失败？ | 确认 Go API 同时启动，8080 未被其他进程占用，`GO_API_URL` 指向正确地址。浏览器通过网页的 `/api/*` 访问，不直接请求 8080 |
| 为什么注册不可用？ | 配置 Resend key 与已验证域名发件地址，重启服务。未配置邮件时故意关闭新注册，避免用户无法验证 |
| 为什么注册后是 0 积分？ | 邮箱确认后才赠送 15 积分；链接过期可在工作台重发，间隔至少一分钟 |
| 为什么没有 AI 密钥也能演示？ | 仅开发模式提供带提示的演示结果且不扣费；生产模式会关闭未配置的工具 |
| 生成成功但网页断网，结果在哪里？ | 付费同步工具在工作台最近动态下载 JSON；头像返回头像页查看。中断未完成的同步任务由后台补偿退款 |
| 修改域名或客服邮箱后没生效？ | `NEXT_PUBLIC_*` 在构建时写入产物，修改后重新构建；Docker 重新运行 `bash deploy/start.sh` |
| 接 MySQL 后图片会自动存云库吗？ | 不会，MySQL 只保存文件索引，图片仍在 `DATA_DIR` / Docker 数据卷，必须一起备份 |

## 文档索引

| 文档 | 内容 |
| --- | --- |
| [邮箱验证与任务补偿](docs/email-verification.zh-CN.md) | Resend 配置、验证赠分、任务恢复与结果找回 |
| [部署复查记录](docs/deployment-readiness.zh-CN.md) | 启动问题修复、验证结果与正式运营前待办 |
| [京东云 MySQL 部署指南](docs/deployment-mysql.zh-CN.md) | 云库白名单、权限、TLS、一键部署、备份恢复与排错 |
| [部署与 SEO 验收](docs/deployment-seo.zh-CN.md) | Nginx / systemd、双语 SEO 与上线检查 |
| [Creem 设置](docs/creem-setup.zh-CN.md) | 商品、回调、测试模式与支付接入事项 |
| [业务流程检查](docs/flow-review.zh-CN.md) | 功能流程、上线缺项和验收范围 |
| [界面截图索引](docs/screenshots/README.md) | 桌面 / 移动页面截图与采集说明 |
| [English technical README](README.en.md) | 原有英文运行、配置和测试说明 |


商业部署 / 源码定制 / 私有化交付，请联系：QQ / 微信同号 467643531
