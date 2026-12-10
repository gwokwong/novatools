# Yanceva

[简体中文](README.md) · English

[Desktop and mobile screenshots](docs/screenshots/README.md) are included in the Chinese project overview.

The screenshot set was refreshed on **2026-12-09 (Asia/Shanghai)**: 41 images from an isolated production build, at 1440×1000 desktop and 390×844 mobile viewports. It includes all eight tools, registration, verification before/after, dashboard, saved-result downloads and billing. Accounts and saved-result usage are documented fixtures; no real email, AI or payment requests were made. See the [Chinese setup guide](README.md#本地运行) for the complete startup, mail configuration and troubleshooting walkthrough.

Yanceva is a credit-based AI toolbox with a Next.js frontend and Go API. Eight tools share one account, wallet and Creem checkout. The interface supports English/Chinese, dark/light themes and mobile layouts.

**Every AI tool your business needs, on one site.**

Brand: **Yanceva** · Domain: [yanceva.com](https://yanceva.com). Repository, package, database examples and internal service identifiers retain `novatools`.

**京东云 MySQL 部署：** [中文部署文档](docs/deployment-mysql.zh-CN.md) · [逐项注释的生产配置](deploy/.env.production.example) · 一键构建启动：`bash deploy/start.sh`。使用外部 MySQL 8.0.13+；图片由 Docker 数据卷持久化。

| Tool | Page | Credits |
|---|---|---|
| Background remover | `/remove-background` | 1 / image |
| Marketplace image compliance | `/ecommerce-image-compliance` | 1 / check + 1 / fix |
| AI business headshot | `/ai-headshot` | 100 / 8 images |
| AI content detector | `/ai-content-detector` | 1 / 1,000 words |
| Natural text rewriting | `/humanize-text` | 2 / 1,000 words |
| Marketing copy | `/marketing-copy-generator` | 1 / run |
| Resume generation & ATS optimization | `/resume-optimizer` | 10 / run |
| Privacy policy & terms | `/privacy-policy-generator` | 5 / both documents |

New accounts receive 15 credits after verifying their email. Credit packs: $5.90 / 100, $14.90 / 400, $39 / 1,500. CJK characters count individually for word-based billing. Failed operations refund their debit once.

## Stack

- Frontend: Next.js 16.5 App Router, React, TypeScript and Tailwind 4.
- API: Go 1.26+, Gin, SQLite or external MySQL 8, bcrypt passwords and HS256 httpOnly session cookies.
- Text/vision AI: an OpenAI-compatible endpoint; image audits require a vision-capable model.
- Image AI: Replicate background removal and Flux Kontext reference-photo editing for headshots.
- Payments: Creem checkout with signed webhooks, idempotent credit grants and proportional refund clawbacks.
- Artwork: eight local SVG illustrations in `public/tool-icons/`, shared across navigation, tool cards and page headers.

Protected APIs verify the signed, expiring cookie against an existing account and a persistent logout revocation list. Files, portrait jobs and credit history are scoped to the authenticated user. Browser writes require an origin matching `NEXT_PUBLIC_SITE_URL`; Creem webhooks use signature verification separately. Set the public URL to the exact browser origin, including a non-default port when applicable.

## Run locally

Requires Node.js 22.9+ (with `process.loadEnvFile`), pnpm 10 and Go 1.26+.

```bash
pnpm install
cp .env.example .env.local
pnpm dev
```

Open http://localhost:3000. `pnpm dev` starts both Next.js and Go. The Go API defaults to port 8080 on `127.0.0.1`, so only Next.js can reach it; `/api/*` is forwarded through Next.js so browsers use the same origin. The launcher loads environment files for both processes and resolves `DATA_DIR` from the repository root. The API proxy accepts up to 170 MB of JSON (including base64 image overhead) and waits up to 12 minutes for image processing; match these limits in the deployment reverse proxy.

To run separately:

```bash
pnpm dev:api
pnpm dev:web
```

`pnpm dev:api` loads `.env.local`. When running Go directly, export the environment and use an absolute `DATA_DIR` so the same SQLite database is used.

Without provider keys, development tools return explicitly labelled demonstration results without charging credits. These previews exercise storage and page interactions; they do not provide actual AI analysis or generation. In production, unconfigured tools return 503 before charging credits. Checkout remains unavailable until Creem is configured. New registrations require `RESEND_API_KEY` and a valid `EMAIL_FROM` on a verified Resend domain; without them signup is disabled, including in development. Existing accounts can still sign in. See [email verification and task recovery (中文)](docs/email-verification.zh-CN.md).

## Configure providers

Set these in `.env.local` for development, or export them in the deployed environment:

- `AUTH_SECRET`: a random secret of at least 32 characters, identical for Next.js and Go. Required in production.
- `NEXT_PUBLIC_SITE_URL`: the public HTTPS site URL. It is inlined at build time, so set it for `pnpm build`.
- `NEXT_PUBLIC_SUPPORT_EMAIL`: a real support mailbox, matching Creem Business Details. Inlined at build time and shown in the footer and legal pages.
- `DATA_DIR`: the persistent upload directory (also stores the database in SQLite mode); defaults to `./data`.
- `DB_DRIVER`: `sqlite` (development default) or `mysql`. For MySQL set `MYSQL_HOST`, `MYSQL_PORT` (3306 by default), `MYSQL_DATABASE`, `MYSQL_USER`, `MYSQL_PASSWORD`, `MYSQL_TLS` (`true` by default), and optionally `MYSQL_TLS_CA`. Create the database first; the API creates its eight tables. TLS verifies the certificate and hostname. Existing SQLite data is not automatically migrated.
- `GO_PORT` / `GO_API_URL`: Go listener port and internal API URL. Next.js compiles rewrites at build time; use the same URL for build and runtime. Defaults: `8080` / `http://127.0.0.1:8080`.
- `GO_HOST`: the address Go listens on; `127.0.0.1` by default. Set `0.0.0.0` only when Next.js reaches Go over a container or private network, and keep the port off the public interface.
- `TRUSTED_PROXIES`: the peers (IPs or CIDRs, comma-separated) whose `X-Forwarded-For` identifies the client; `127.0.0.1,::1` by default, i.e. Next.js. Add the proxy/container subnet when it sits on another host. Sign-up and sign-in are limited per client address, sign-in also per account, and signed-in routes per user, so visitors sharing an address never spend each other's budget. The reverse proxy must set `X-Forwarded-For` from the real client: one passed through unchanged from the browser would let callers pick their own limit bucket.
- `OPENAI_API_KEY`, `OPENAI_BASE_URL`, `TEXT_MODEL`, `VISION_MODEL`: text/vision provider configuration.
- `REPLICATE_API_TOKEN`: enables actual background removal and headshot generation.

The headshot service transforms uploaded reference photos into eight portraits. It persists each completed image and resumes unfinished jobs automatically on startup and through a background worker. No custom face model is trained. Any technical generation failure refunds the full job charge.

## Creem setup

Current launch gaps, personal-account site fields and test steps: [Creem setup (中文)](docs/creem-setup.zh-CN.md) and [flow review (中文)](docs/flow-review.zh-CN.md). The local ledger below is not yet the Customer Credits generation-wallet integration required by Creem's current image/video rules.

1. Create three one-time Creem products matching the credit packs.
2. Set `CREEM_API_KEY` and `CREEM_PRODUCT_STARTER`, `CREEM_PRODUCT_PRO`, `CREEM_PRODUCT_BUSINESS`.
3. Create a webhook for `https://YOUR-DOMAIN/api/webhooks/creem`, subscribed to `checkout.completed` and `refund.created`; set `CREEM_WEBHOOK_SECRET`.
4. Use test credentials with `CREEM_TEST_MODE=true` first. After verifying the complete payment flow, switch to live credentials and `CREEM_TEST_MODE=false`.

Checkout metadata records the user and pack. Credits are granted only by a verified webhook matching the configured product, currency, quantity, payment status and environment, using the server's pack catalog rather than an incoming credit amount. Event records, ledger changes and balances commit in one database transaction. Duplicate events/checkouts/refunds cannot grant or revoke twice. Partial refunds revoke credits proportionally, capped at the original purchase; balances may become negative if purchased credits were already spent. Refunds arriving before their purchase remain retryable.

Local tests use simulated provider responses and signed webhook fixtures; a real Creem test-mode checkout still requires your account credentials.

## Build and deploy

For Docker with an external JD Cloud MySQL instance, follow [京东云 MySQL 部署指南](docs/deployment-mysql.zh-CN.md). This path builds both services in Docker and does not require Node.js or Go on the host. Run only one API instance: credit writes are serialized through one connection, and job locks and rate limits remain in memory.

Deployment checklist, yanceva.com nginx/systemd examples and bilingual SEO acceptance: [部署与 SEO（中文）](docs/deployment-seo.zh-CN.md). English public URLs keep their existing paths; Chinese URLs use `/zh` and `/zh/...`. Run `pnpm check:deploy` against production environment values, then `pnpm check:seo` against a running instance. These do not replace actual AI/payment acceptance.

```bash
pnpm build
pnpm start
```

The build creates Next.js output and `build/novatools-api`. Start launches both production services and stops the other process if either exits. Build the Go binary on the target OS/architecture. Put Next.js behind an HTTPS reverse proxy that sets `X-Forwarded-For` (for example nginx's `$proxy_add_x_forwarded_for`), keep the Go API on an internal network, and persist/back up `DATA_DIR`.

For independently supervised processes, start `build/novatools-api` and `pnpm exec next start` separately with the same environment. Direct binary execution reads exported environment variables; it does not load dotenv files.

Existing `data/app.db` and uploads from the previous TypeScript API remain usable: Go uses the same schema, bcrypt hashes and session claims. Business APIs now live entirely in `server/`; Next.js renders pages and forwards API requests.

## Validation

```bash
pnpm exec tsc --noEmit
pnpm lint
pnpm test:api
node --test scripts/check-deploy.test.mjs
cd server && go test -race ./...
```

Go integration tests cover registration/login, signup credits, all eight tools, file/job/credit ownership, rejected sessions, persistent logout revocation, deleted accounts, cross-origin writes, invalid inputs, insufficient credits, provider failures and refunds, checkout requests, signed/replayed payment events, partial refunds and refunds arriving before purchases. Credit tests also cover concurrent spending and duplicate refunds. Rate limiting is covered per client address, per account and per user, including that an untrusted caller cannot choose its own bucket with a forwarded header.

The same integration tests can run against a dedicated MySQL test server by setting `NOVATOOLS_TEST_MYSQL_DSN`, for example `root:LOCAL_TEST_PASSWORD@tcp(127.0.0.1:13316)/?tls=false`, then running `go test -race ./...` from `server/`. Tests create and drop randomly named `novatools_test_*` databases and need corresponding privileges; use a local disposable instance. Production application credentials only need access to the configured application database.

## Remaining production work

Creem Customer Credits generation wallets, Moderation API and an AUP are not implemented; current Creem rules require them for image generation/editing. Confirm headshot eligibility with Creem before enabling paid access. Email verification and one-time bonus grants are implemented through Resend; actual delivery needs deployment acceptance. Interrupted paid runs and pending refunds have durable recovery records, and completed synchronous results can be downloaded from the dashboard. Password recovery, upload retention/cleanup, full refund reconciliation and operational monitoring remain unimplemented. AI detection/ATS scores are estimates; generated legal documents are drafts. Replace the site's placeholder business/contact details before publishing and run actual provider/payment tests.

Deployment fixes and launch gaps: [deployment readiness review (中文)](docs/deployment-readiness.zh-CN.md).
